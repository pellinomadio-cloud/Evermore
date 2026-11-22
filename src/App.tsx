/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, analyticsPromise } from './firebase';
import {
  clearCachedSession,
  ensureUserWallet,
  getPendingRegistrationName,
  isRegistrationInProgress,
  loadCachedSession,
  saveCachedSession,
} from './utils/evermoreStore';
import { LandingPage } from './components/LandingPage';
import { AuthPage, UserAccount } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { AdminDashboard } from './components/AdminDashboard';
import { OfflineIndicator } from './components/OfflineIndicator';

type ViewState = 'landing' | 'register' | 'login' | 'dashboard' | 'admin';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [initialReferralCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('ref') || '').trim().toUpperCase();
  });
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() =>
    loadCachedSession()
  );
  const [view, setView] = useState<ViewState>(() => {
    const cached = loadCachedSession();
    if (cached) return 'dashboard';
    if (typeof window === 'undefined') return 'landing';
    const params = new URLSearchParams(window.location.search);
    return params.get('ref')?.trim() ? 'register' : 'landing';
  });
  const [authReady, setAuthReady] = useState<boolean>(() => Boolean(loadCachedSession()));

  useEffect(() => {
    void analyticsPromise;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && firebaseUser.email) {
        // Wait for AuthPage's registration handler to finish applying displayName and referral bonus
        if (isRegistrationInProgress()) {
          setAuthReady(true);
          return;
        }

        const cached = loadCachedSession();
        const fallbackName =
          getPendingRegistrationName() ||
          firebaseUser.displayName ||
          (cached && cached.uid === firebaseUser.uid ? cached.name : '') ||
          firebaseUser.email.split('@')[0];

        const fallbackAccount: UserAccount = {
          uid: firebaseUser.uid,
          name: fallbackName,
          email: firebaseUser.email,
          balance: cached && cached.uid === firebaseUser.uid ? cached.balance : 0,
          createdAt:
            cached && cached.uid === firebaseUser.uid
              ? cached.createdAt
              : firebaseUser.metadata.creationTime || new Date().toISOString(),
        };

        // Immediately route any signed-in user to their dashboard (never landing page)
        setCurrentUser((prev) =>
          prev && prev.uid === firebaseUser.uid ? prev : fallbackAccount
        );
        setView((prev) => (prev === 'admin' ? 'admin' : 'dashboard'));
        setAuthReady(true);

        try {
          const wallet = await ensureUserWallet(
            firebaseUser.uid,
            fallbackName,
            firebaseUser.email
          );
          const syncedAccount: UserAccount = {
            uid: wallet.uid,
            name: wallet.name,
            email: wallet.email,
            balance: wallet.balance,
            createdAt: wallet.createdAt,
          };
          saveCachedSession(syncedAccount);
          setCurrentUser(syncedAccount);
          setView((prev) => (prev === 'admin' ? 'admin' : 'dashboard'));
        } catch (err) {
          console.error('Failed to sync user wallet:', err);
          // Keep user signed into their dashboard using cached/fallback profile
          saveCachedSession(fallbackAccount);
        }
      } else {
        clearCachedSession();
        setCurrentUser(null);
        setView((prev) => {
          if (prev === 'dashboard' || prev === 'admin') {
            return initialReferralCode ? 'register' : 'landing';
          }
          return prev;
        });
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [initialReferralCode]);

  const handleAuthSuccess = (user: UserAccount) => {
    saveCachedSession(user);
    setCurrentUser(user);
    setDarkMode(false);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    clearCachedSession();
    try {
      await signOut(auth);
    } catch {
      // ignore signOut errors
    }
    setCurrentUser(null);
    setDarkMode(false);
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#faf7ff] dark:bg-[#0f051d] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-3 border-purple-200 border-t-[#7c3aed] animate-spin" />
      </div>
    );
  }

  if (view === 'admin') {
    return (
      <>
        <AdminDashboard
          darkMode={darkMode}
          onExit={() => {
            setView(currentUser ? 'dashboard' : 'landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (view === 'register' || view === 'login') {
    return (
      <>
        <AuthPage
          initialMode={view}
          initialReferralCode={initialReferralCode}
          darkMode={darkMode}
          onBack={() => setView('landing')}
          onSuccess={handleAuthSuccess}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (view === 'dashboard' && currentUser) {
    return (
      <>
        <DashboardPage
          user={currentUser}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onLogout={handleLogout}
          onOpenAdminDashboard={() => {
            setView('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      <LandingPage
        onGetStarted={() => {
          setView('register');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogin={() => {
          setView('login');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />
      <OfflineIndicator />
    </>
  );
}
