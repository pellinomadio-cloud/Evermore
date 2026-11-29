import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Menu,
  X,
  ShieldCheck,
  TrendingUp,
  Smartphone,
} from 'lucide-react';
import { GpayLogo } from './GpayLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onLogin,
  darkMode,
  onToggleDarkMode,
}) => {
  const [showInstallCard, setShowInstallCard] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7ff] dark:bg-[#0f051d] text-[#1e1b4b] dark:text-white transition-colors duration-200 selection:bg-[#7c3aed] selection:text-white">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#140826]/95 backdrop-blur-md border-b border-purple-100 dark:border-[#2d1650]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Zone 1: Brand */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="focus:outline-none"
          >
            <GpayLogo size="sm" lightText={darkMode} />
          </a>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-[#c4b5fd]">
            <a
              href="#features"
              className="hover:text-[#7c3aed] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#earnings"
              className="hover:text-[#7c3aed] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Daily Earnings
            </a>
            <a
              href="#security"
              className="hover:text-[#7c3aed] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Security
            </a>
            {!showInstallCard && (
              <button
                type="button"
                onClick={() => setShowInstallCard(true)}
                className="hover:text-[#7c3aed] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Install App
              </button>
            )}
          </nav>

          {/* Zone 3: Compact Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="pill" className="hidden sm:inline-flex" />

            <button
              type="button"
              onClick={onLogin}
              className="px-3.5 py-1.5 rounded-full border border-[#7c3aed] dark:border-[#9333ea] bg-purple-50/80 dark:bg-[#1f0d3d] text-[#7c3aed] dark:text-[#c084fc] text-xs font-semibold hover:bg-purple-100 dark:hover:bg-[#2e1459] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle color theme"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-8 h-8 rounded-full border border-purple-200/80 dark:border-[#331a5c] bg-[#f5f0ff] dark:bg-[#1a0b33] flex items-center justify-center hover:border-[#7c3aed]/60 transition-colors shrink-0 cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="12" cy="12" r="5.5" className="fill-[#f59e0b]" />
                <path
                  d="M12 2V4.5M12 19.5V22M4.93 4.93L6.7 6.7M17.3 17.3L19.07 19.07M2 12H4.5M19.5 12H22M4.93 19.07L6.7 17.3M17.3 6.7L19.07 4.93"
                  stroke="#ea580c"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="w-8 h-8 rounded-full border border-purple-200/80 dark:border-[#331a5c] bg-[#f5f0ff] dark:bg-[#1a0b33] flex items-center justify-center text-[#1e1b4b] dark:text-white hover:border-[#7c3aed]/60 transition-colors shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Slide-down Drawer Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-purple-100 dark:border-[#2d1650] bg-white dark:bg-[#16082b] px-5 py-4 shadow-xl"
          >
            <div className="max-w-5xl mx-auto flex flex-col gap-2">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-xs font-medium text-slate-700 dark:text-purple-100/90 hover:text-[#7c3aed]"
              >
                Platform Features
              </a>
              <a
                href="#earnings"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-xs font-medium text-slate-700 dark:text-purple-100/90 hover:text-[#7c3aed]"
              >
                Daily Earnings &amp; Returns
              </a>
              <a
                href="#security"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-xs font-medium text-slate-700 dark:text-purple-100/90 hover:text-[#7c3aed]"
              >
                Bank-Grade Security
              </a>
              <div className="pt-2.5 mt-1 border-t border-purple-100 dark:border-[#2d1650] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGetStarted();
                  }}
                  className="px-4 py-2 rounded-full bg-[#7c3aed] text-white font-bold text-xs hover:bg-[#6d28d9] transition-colors cursor-pointer"
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogin();
                  }}
                  className="px-4 py-2 rounded-full border border-[#7c3aed] text-[#7c3aed] dark:text-[#c084fc] font-semibold text-xs hover:bg-purple-500/10 transition-colors cursor-pointer"
                >
                  Login to Account
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </header>

      {/* Hero Section */}
      <main id="top" className="relative flex-1 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute -top-24 right-0 w-[400px] h-[400px] rounded-full bg-[#7c3aed]/12 dark:bg-[#7c3aed]/25 blur-[110px]" />
          <div className="absolute top-1/3 -left-24 w-[320px] h-[320px] rounded-full bg-[#a855f7]/10 dark:bg-[#9333ea]/20 blur-[100px]" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-12">
          <div className="max-w-2xl mx-auto text-center relative z-10">
            {/* Hero Display Typography */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10"
            >
              <p className="text-lg sm:text-xl font-medium text-[#312e81] dark:text-white leading-snug tracking-tight mb-0.5">
                Your Trusted
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.08] tracking-tight text-[#1e1b4b] dark:text-white text-balance">
                Financial{' '}
                <span className="text-[#7c3aed] dark:text-[#a855f7]">
                  Partner
                </span>
              </h1>

              <p className="mt-3.5 mx-auto text-sm sm:text-base leading-relaxed text-slate-600 dark:text-[#c4b5fd] max-w-md font-normal">
                Earn daily, manage payments, and grow your money securely with
                EverMore&apos;s trusted fintech platform.
              </p>

              {/* Compact Get Started Button */}
              <div className="relative mt-6 mb-8 inline-block">
                <div
                  aria-hidden="true"
                  className="cta-glow pointer-events-none absolute -inset-2.5 rounded-full bg-[#7c3aed]/25 blur-lg"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-full border border-[#7c3aed]/20"
                />

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onGetStarted}
                  className="relative z-10 bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-sm pl-5 pr-1.5 py-1.5 rounded-full inline-flex items-center gap-3 shadow-[0_6px_22px_rgba(124,58,237,0.4)] transition-colors cursor-pointer"
                >
                  <span className="whitespace-nowrap">Get Started</span>
                  <span className="w-8 h-8 rounded-full bg-[#a78bfa]/40 flex items-center justify-center shrink-0">
                    <ArrowRight className="w-4 h-4 text-white stroke-[2.5]" />
                  </span>
                </motion.button>
              </div>
            </motion.div>

            {/* Compact Install EverMore Card */}
            {showInstallCard && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 max-w-[380px] mx-auto text-left rounded-2xl bg-gradient-to-b from-[#8b5cf6] to-[#6d28d9] p-4 sm:p-5 text-white shadow-[0_14px_35px_rgba(109,40,217,0.3)] border border-[#c084fc]/35"
              >
                <div className="flex items-center gap-3 mb-4">
                  <img
                    src="/pwa-192x192.png"
                    alt="EverMore App Icon"
                    className="w-11 h-11 rounded-xl shadow-md border border-white/30 shrink-0"
                  />
                  <div>
                    <h2 className="text-base font-bold leading-snug text-white">
                      Install EverMore
                    </h2>
                    <p className="text-xs text-purple-100/95 leading-snug mt-0.5">
                      Get faster access &amp; offline support
                    </p>
                  </div>
                </div>

                <PWAInstallButton variant="card" />

                <button
                  type="button"
                  onClick={() => setShowInstallCard(false)}
                  className="w-full mt-2.5 pt-0.5 text-center text-xs font-semibold text-white/95 hover:text-white transition-colors cursor-pointer"
                >
                  Got It
                </button>
              </motion.div>
            )}
          </div>

          {/* Compact Feature Grid Below the Fold */}
          <section id="features" className="mt-10 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <motion.div
                id="earnings"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="w-9 h-9 rounded-xl bg-[#7c3aed]/15 text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mb-3">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#1e1b4b] dark:text-white mb-1">
                  01. Earn Daily Returns
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
                  Put your idle funds to work and watch your balance grow every
                  single day with transparent, automated daily payouts.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="w-9 h-9 rounded-xl bg-[#7c3aed]/15 text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mb-3">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#1e1b4b] dark:text-white mb-1">
                  02. Seamless Payments
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
                  Send money to any bank in Nigeria, top up airtime and mobile
                  data, and settle utility bills within seconds.
                </p>
              </motion.div>

              <motion.div
                id="security"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md sm:col-span-2 lg:col-span-1"
              >
                <div className="w-9 h-9 rounded-xl bg-[#7c3aed]/15 text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mb-3">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#1e1b4b] dark:text-white mb-1">
                  03. Simple 4-Digit Security
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
                  Sign up in seconds with just your name, email, and a secure
                  4-digit PIN. Built for speed, simplicity, and peace of mind.
                </p>
              </motion.div>
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-purple-100 dark:border-[#241042] bg-white dark:bg-[#0f051d] py-5 px-6 text-center text-[11px] text-slate-500 dark:text-[#a78bfa]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <GpayLogo size="sm" lightText={darkMode} />
          <p>© {new Date().getFullYear()} EverMore Financial Technologies. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};
