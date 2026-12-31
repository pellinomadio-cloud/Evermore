/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from './supabase';
import {
  applyReferralReward,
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

function getMetadataString(user: SupabaseUser, key: string): string {
  const meta = user.user_metadata;
  if (meta && typeof meta === 'object' && typeof meta[key] === 'string') {
    return (meta[key] as string).trim();
  }
  return '';
}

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

  const viewRef = useRef<ViewState>(view);
  const currentUserRef = useRef<UserAccount | null>(currentUser);
  viewRef.current = view;
  currentUserRef.current = currentUser;

  // Handle phone/browser Back button for top-level views (Admin -> Dashboard, Auth -> Landing)
  useEffect(() => {
    const handlePopState = () => {
      if (viewRef.current === 'admin') {
        if (window.history.state?.evermoreView === 'admin') {
          return;
        }
        setView(currentUserRef.current ? 'dashboard' : 'landing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (viewRef.current === 'login' || viewRef.current === 'register') {
        setView('landing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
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
    let active = true;

    const syncAuthenticatedUser = async (supaUser: SupabaseUser | null) => {
      if (!active) return;

      if (supaUser && supaUser.email) {
        // Wait for AuthPage's registration handler to finish applying profile & referral bonus
        if (isRegistrationInProgress()) {
          setAuthReady(true);
          return;
        }

        const cached = loadCachedSession();
        const metaName = getMetadataString(supaUser, 'full_name');
        const fallbackName =
          getPendingRegistrationName() ||
          metaName ||
          (cached && cached.uid === supaUser.id ? cached.name : '') ||
          supaUser.email.split('@')[0];

        const fallbackAccount: UserAccount = {
          uid: supaUser.id,
          name: fallbackName,
          email: supaUser.email,
          balance: cached && cached.uid === supaUser.id ? cached.balance : 0,
          createdAt:
            cached && cached.uid === supaUser.id
              ? cached.createdAt
              : supaUser.created_at || new Date().toISOString(),
        };

        // Immediately route any signed-in user to their dashboard (never landing page)
        setCurrentUser((prev) =>
          prev && prev.uid === supaUser.id ? prev : fallbackAccount
        );
        setView((prev) => (prev === 'admin' ? 'admin' : 'dashboard'));
        setAuthReady(true);

        try {
          const hasPendingWelcomeBonus =
            supaUser.user_metadata?.pending_welcome_bonus === true;
          const wallet = await ensureUserWallet(
            supaUser.id,
            fallbackName,
            supaUser.email,
            { isNewRegistration: hasPendingWelcomeBonus }
          );
          if (hasPendingWelcomeBonus) {
            void supabase.auth.updateUser({ data: { pending_welcome_bonus: false } });
          }

          // Apply any deferred referral code stored in user metadata (e.g. after email verification)
          const pendingRef = getMetadataString(supaUser, 'pending_referral_code');
          if (pendingRef && !wallet.referredBy) {
            await applyReferralReward(supaUser.id, wallet.name, pendingRef);
          }

          if (!active) return;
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
          console.warn('Could not sync user profile with Supabase yet:', err);
          if (!active) return;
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
    };

    // Restore persistent Supabase session on initial app load
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        void syncAuthenticatedUser(data.session?.user ?? null);
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });

    // Listen to Supabase auth state changes (sign in, sign out, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncAuthenticatedUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [initialReferralCode]);

  const handleAuthSuccess = (user: UserAccount) => {
    saveCachedSession(user);
    setCurrentUser(user);
    setDarkMode(false);
    setView('dashboard');
    try {
      window.history.replaceState({ evermoreNav: true, subPage: 'home' }, '');
    } catch {
      // ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    clearCachedSession();
    try {
      await supabase.auth.signOut();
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
            if (window.history.state?.evermoreView === 'admin') {
              window.history.back();
            } else {
              setView(currentUser ? 'dashboard' : 'landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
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
          onBack={() => {
            if (window.history.state?.evermoreView === view) {
              window.history.back();
            } else {
              setView('landing');
            }
          }}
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
            try {
              window.history.pushState({ evermoreView: 'admin' }, '');
            } catch {
              // ignore history errors
            }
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
          try {
            window.history.pushState({ evermoreView: 'register' }, '');
          } catch {
            // ignore history errors
          }
          setView('register');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogin={() => {
          try {
            window.history.pushState({ evermoreView: 'login' }, '');
          } catch {
            // ignore history errors
          }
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
