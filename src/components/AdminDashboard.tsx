import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Headphones,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { GpayLogo } from './GpayLogo';
import {
  approveEcoinSubmission,
  approveUpgradeSubmission,
  checkIsCurrentUserAdmin,
  CommunityLinks,
  CompanyBankDetails,
  declineEcoinSubmission,
  declineUpgradeSubmission,
  DEFAULT_COMMUNITY_LINKS,
  DEFAULT_COMPANY_BANK,
  DEFAULT_ECOIN_PRICES,
  EcoinPrices,
  EcoinSubmission,
  getCommunityLinks,
  getCompanyBankDetails,
  getEcoinPrices,
  getRegisteredUserAmounts,
  RegisteredUserAmount,
  saveCommunityLinks,
  saveCompanyBankDetails,
  saveEcoinPrices,
  sendAdminSupportReply,
  setUserBanStatus,
  subscribeAllSupportThreads,
  subscribeCommunityLinks,
  subscribeCompanyBankDetails,
  subscribeEcoinPrices,
  subscribeEcoinSubmissions,
  subscribeRegisteredUserAmounts,
  subscribeUpgradeSubmissions,
  SupportThread,
  UpgradeSubmission,
} from '../utils/evermoreStore';

interface AdminDashboardProps {
  darkMode: boolean;
  onExit: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  darkMode,
  onExit,
}) => {
  const [bankDetails, setBankDetails] = useState<CompanyBankDetails>(DEFAULT_COMPANY_BANK);
  const [ecoinPriceInputs, setEcoinPriceInputs] = useState<{
    standardPrice: string;
    proPrice: string;
  }>({
    standardPrice: String(DEFAULT_ECOIN_PRICES.standardPrice),
    proPrice: String(DEFAULT_ECOIN_PRICES.proPrice),
  });
  const [communityLinks, setCommunityLinks] = useState<CommunityLinks>(DEFAULT_COMMUNITY_LINKS);
  const [submissions, setSubmissions] = useState<EcoinSubmission[]>([]);
  const [upgradeSubmissions, setUpgradeSubmissions] = useState<UpgradeSubmission[]>([]);
  const [supportThreads, setSupportThreads] = useState<SupportThread[]>([]);
  const [selectedThreadUserId, setSelectedThreadUserId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [userSummary, setUserSummary] = useState<{
    totalUsers: number;
    totalBalance: number;
    users: RegisteredUserAmount[];
  }>({ totalUsers: 0, totalBalance: 0, users: [] });
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'payments' | 'saved' | 'support' | 'bank' | 'groups' | 'users'
  >('payments');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminAccessState, setAdminAccessState] = useState<{
    checked: boolean;
    isAdmin: boolean;
    email: string | null;
  }>({ checked: false, isAdmin: true, email: null });

  useEffect(() => {
    void checkIsCurrentUserAdmin().then((res) => {
      setAdminAccessState({ checked: true, isAdmin: res.isAdmin, email: res.email });
    });
    const unsubBank = subscribeCompanyBankDetails((details) => {
      setBankDetails(details);
    });
    const unsubPrices = subscribeEcoinPrices((prices: EcoinPrices) => {
      setEcoinPriceInputs({
        standardPrice: String(prices.standardPrice),
        proPrice: String(prices.proPrice),
      });
    });
    const unsubLinks = subscribeCommunityLinks((links) => {
      setCommunityLinks(links);
    });
    const unsubEcoin = subscribeEcoinSubmissions((items) => {
      setSubmissions(items);
    });
    const unsubUpgrade = subscribeUpgradeSubmissions((items) => {
      setUpgradeSubmissions(items);
    });
    const unsubSupport = subscribeAllSupportThreads((threads) => {
      setSupportThreads(threads);
    });
    const unsubUsers = subscribeRegisteredUserAmounts((summary) => {
      setUserSummary(summary);
    });

    return () => {
      unsubBank();
      unsubPrices();
      unsubLinks();
      unsubEcoin();
      unsubUpgrade();
      unsubSupport();
      unsubUsers();
    };
  }, []);

  const showNotice = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleManualRefresh = async () => {
    try {
      const [adminCheck, bank, prices, links, summary] = await Promise.all([
        checkIsCurrentUserAdmin(),
        getCompanyBankDetails(),
        getEcoinPrices(),
        getCommunityLinks(),
        getRegisteredUserAmounts(),
      ]);
      setAdminAccessState({
        checked: true,
        isAdmin: adminCheck.isAdmin,
        email: adminCheck.email,
      });
      setBankDetails(bank);
      setEcoinPriceInputs({
        standardPrice: String(prices.standardPrice),
        proPrice: String(prices.proPrice),
      });
      setCommunityLinks(links);
      setUserSummary(summary);
      showNotice('Synced with Supabase.');
    } catch {
      showNotice('Sync check failed. Confirm your Supabase RLS policies and admin role.');
    }
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !bankDetails.bankName.trim() ||
      !bankDetails.accountNumber.trim() ||
      !bankDetails.accountName.trim()
    ) {
      return;
    }
    setBusyId('save-bank');
    try {
      await saveCompanyBankDetails({
        bankName: bankDetails.bankName.trim(),
        accountNumber: bankDetails.accountNumber.trim(),
        accountName: bankDetails.accountName.trim(),
      });
      showNotice('Company bank account details saved to Supabase.');
    } catch {
      showNotice('Failed to save bank details. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCommunityLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('save-links');
    try {
      await saveCommunityLinks({
        telegramUrl: communityLinks.telegramUrl.trim(),
        whatsappUrl: communityLinks.whatsappUrl.trim(),
      });
      showNotice('Telegram & WhatsApp channel links saved to Supabase.');
    } catch {
      showNotice('Failed to save channel links. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEcoinPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    const standardPrice = Number(ecoinPriceInputs.standardPrice);
    const proPrice = Number(ecoinPriceInputs.proPrice);
    if (!standardPrice || standardPrice <= 0 || !proPrice || proPrice <= 0) {
      showNotice('Please enter valid Ecoin prices greater than 0.');
      return;
    }
    setBusyId('save-prices');
    try {
      await saveEcoinPrices({ standardPrice, proPrice });
      showNotice('Ecoin prices updated in Supabase.');
    } catch {
      showNotice('Failed to save Ecoin prices. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (submission: EcoinSubmission) => {
    setBusyId(submission.id);
    try {
      const code = await approveEcoinSubmission(submission);
      showNotice(`Payment approved! Ecoin code ${code} issued to user.`);
    } catch {
      showNotice('Failed to approve Ecoin payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (id: string) => {
    setBusyId(id);
    try {
      await declineEcoinSubmission(id);
      showNotice('Payment declined.');
    } catch {
      showNotice('Failed to decline payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveUpgrade = async (submission: UpgradeSubmission) => {
    setBusyId(submission.id);
    try {
      const tier = await approveUpgradeSubmission(submission);
      showNotice(`Upgrade approved! User upgraded to ${tier} tier.`);
    } catch {
      showNotice('Failed to approve upgrade payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineUpgrade = async (id: string) => {
    setBusyId(id);
    try {
      await declineUpgradeSubmission(id);
      showNotice('Upgrade payment declined.');
    } catch {
      showNotice('Failed to decline upgrade payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBanFromUpload = async (
    userId: string,
    userName: string,
    submissionId: string,
    kind: 'ecoin' | 'upgrade'
  ) => {
    setBusyId(`ban-${submissionId}`);
    try {
      await Promise.all([
        setUserBanStatus(
          userId,
          true,
          'Your account has been banned by administration following a payment upload review.'
        ),
        kind === 'ecoin'
          ? declineEcoinSubmission(submissionId)
          : declineUpgradeSubmission(submissionId),
      ]);
      showNotice(`${userName} has been banned and their upload was declined.`);
    } catch {
      showNotice('Failed to ban user account. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUserBan = async (targetUser: RegisteredUserAmount) => {
    setBusyId(`user-ban-${targetUser.id}`);
    const nextBanned = !targetUser.isBanned;
    try {
      await setUserBanStatus(
        targetUser.id,
        nextBanned,
        nextBanned
          ? 'Your account has been suspended by EverMore administration.'
          : undefined
      );
      showNotice(
        nextBanned
          ? `${targetUser.name} has been banned.`
          : `${targetUser.name} has been unbanned.`
      );
    } catch {
      showNotice('Failed to update user ban status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSendSupportReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThreadUserId || !replyText.trim()) return;
    setBusyId(`reply-${selectedThreadUserId}`);
    try {
      await sendAdminSupportReply(selectedThreadUserId, replyText);
      setReplyText('');
      showNotice('Reply sent to user.');
    } catch {
      showNotice('Failed to send reply. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingEcoinSubmissions = submissions.filter((s) => s.status === 'pending');
  const pendingUpgradeSubmissions = upgradeSubmissions.filter(
    (u) => u.status === 'pending'
  );
  const savedEcoinSubmissions = submissions.filter((s) => s.status !== 'pending');
  const savedUpgradeSubmissions = upgradeSubmissions.filter(
    (u) => u.status !== 'pending'
  );

  const pendingCount =
    pendingEcoinSubmissions.length + pendingUpgradeSubmissions.length;
  const savedCount =
    savedEcoinSubmissions.length + savedUpgradeSubmissions.length;
  const awaitingSupportCount = supportThreads.filter((t) => t.awaitingAdminReply).length;
  const selectedThread =
    supportThreads.find((t) => t.userId === selectedThreadUserId) || null;

  return (
    <div className="min-h-screen bg-[#f6f3ff] dark:bg-[#0f051d] text-[#1e1b4b] dark:text-white pb-16 transition-colors duration-200">
      {statusBanner && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-xl bg-[#7c3aed] text-white px-4 py-2.5 shadow-lg flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#150829] border-b border-purple-100 dark:border-[#2d1650]">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <GpayLogo size="sm" lightText={darkMode} />
            <span className="text-xs font-bold text-[#7c3aed] dark:text-[#c084fc] border-l border-purple-200 dark:border-[#331860] pl-2.5">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setActiveTab((prev) => (prev === 'saved' ? 'payments' : 'saved'))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'saved'
                  ? 'bg-[#1e1b4b] text-white dark:bg-[#a855f7]'
                  : 'bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#e9d5ff]'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Saved ({savedCount})</span>
            </button>
            <button
              type="button"
              onClick={handleManualRefresh}
              aria-label="Refresh admin data"
              className="w-8 h-8 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center hover:bg-[#e9d5ff] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to App</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-5 space-y-4">
        {adminAccessState.checked && !adminAccessState.isAdmin && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 p-3.5 text-xs text-amber-950 dark:text-amber-100 space-y-1">
            <p className="font-extrabold">Admin Database Role Required in Supabase</p>
            <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
              Your signed-in account ({adminAccessState.email || 'current user'}) does not have{' '}
              <code className="font-mono font-bold">is_admin = true</code> in{' '}
              <code className="font-mono font-bold">public.profiles</code> yet. Run the admin grant SQL
              in your Supabase SQL Editor so Row Level Security allows admin reads and approvals.
            </p>
          </div>
        )}

        {/* Top Metrics Strip */}
        <section className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-3.5">
            <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd]">
              Registered Users
            </p>
            <p className="font-mono-num text-xl font-extrabold text-[#7c3aed] dark:text-[#a855f7] mt-0.5">
              {userSummary.totalUsers}
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-3.5">
            <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd]">
              Pending Approvals
            </p>
            <p className="font-mono-num text-xl font-extrabold text-[#1e1b4b] dark:text-white mt-0.5">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-3.5">
            <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd]">
              Total User Balance
            </p>
            <p className="font-mono-num text-lg sm:text-xl font-extrabold text-[#7c3aed] dark:text-[#a855f7] mt-0.5 truncate">
              ₦{userSummary.totalBalance.toLocaleString('en-NG')}
            </p>
          </div>
        </section>

        {/* Segmented Tab Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 rounded-xl bg-purple-100/70 dark:bg-[#17092e] border border-purple-200/70 dark:border-[#31175c]">
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'payments'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Payments ({pendingCount})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('support')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'support'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Support ({awaitingSupportCount})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'bank'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Bank &amp; Prices
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('groups')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'groups'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Group Links
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`col-span-2 sm:col-span-1 py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Users ({userSummary.totalUsers})
          </button>
        </div>

        {/* TAB 1: Pending Ecoin & Account Upgrade Payment Approvals ONLY */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#7c3aed]" />
                  <span>Pending Upgrade Payment Proofs</span>
                </h2>
                <span className="text-[11px] font-bold text-[#7c3aed] dark:text-[#c084fc]">
                  {pendingUpgradeSubmissions.length} pending
                </span>
              </div>

              {pendingUpgradeSubmissions.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  No pending upgrade payment receipts right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingUpgradeSubmissions.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white">
                            {item.userName} ·{' '}
                            <span className="text-[#7c3aed] dark:text-[#c084fc]">
                              ₦{item.amount.toLocaleString('en-NG')}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#b794f4] mt-0.5">
                            Upgrade Tier: {item.tier} · Receipt: {item.receiptName}
                          </p>
                        </div>

                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                          <Clock className="w-3 h-3" />
                          <span>Pending</span>
                        </span>
                      </div>

                      {item.receiptPreviewUrl && (
                        <div className="rounded-lg overflow-hidden border border-purple-200/70 dark:border-[#2d1554] bg-white dark:bg-[#0f051d] max-h-48 flex items-center justify-center">
                          <img
                            src={item.receiptPreviewUrl}
                            alt={`Upgrade receipt ${item.receiptName}`}
                            referrerPolicy="no-referrer"
                            className="max-h-48 w-auto object-contain"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() => handleApproveUpgrade(item)}
                          className="py-2 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() => handleDeclineUpgrade(item.id)}
                          className="py-2 rounded-full border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60 font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() =>
                            handleBanFromUpload(item.userId, item.userName, item.id, 'upgrade')
                          }
                          className="py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Ban User</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#7c3aed]" />
                  <span>Pending Ecoin Payment Proofs</span>
                </h2>
                <span className="text-[11px] font-bold text-[#7c3aed] dark:text-[#c084fc]">
                  {pendingEcoinSubmissions.length} pending
                </span>
              </div>

              {pendingEcoinSubmissions.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  No pending Ecoin payment receipts right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingEcoinSubmissions.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white">
                            {item.userName} ·{' '}
                            <span className="text-[#7c3aed] dark:text-[#c084fc]">
                              ₦{item.amount.toLocaleString('en-NG')}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#b794f4] mt-0.5">
                            Plan: {item.plan === 'standard' ? 'Standard Ecoin' : 'VIP Unlimited'} · Receipt: {item.receiptName}
                          </p>
                        </div>

                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                          <Clock className="w-3 h-3" />
                          <span>Pending</span>
                        </span>
                      </div>

                      {item.receiptPreviewUrl && (
                        <div className="rounded-lg overflow-hidden border border-purple-200/70 dark:border-[#2d1554] bg-white dark:bg-[#0f051d] max-h-48 flex items-center justify-center">
                          <img
                            src={item.receiptPreviewUrl}
                            alt={`Payment receipt ${item.receiptName}`}
                            referrerPolicy="no-referrer"
                            className="max-h-48 w-auto object-contain"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() => handleApprove(item)}
                          className="py-2 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() => handleDecline(item.id)}
                          className="py-2 rounded-full border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60 font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() =>
                            handleBanFromUpload(item.userId, item.userName, item.id, 'ecoin')
                          }
                          className="py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Ban User</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* SAVED UPLOADS VIEW (Approved & Declined Records Archived Away from Main Queue) */}
        {activeTab === 'saved' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Archive className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                  Saved Approved &amp; Declined Uploads ({savedCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('payments')}
                className="text-xs font-bold text-[#7c3aed] dark:text-[#c084fc] hover:underline cursor-pointer"
              >
                ← Back to Pending
              </button>
            </div>

            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#b794f4]">
                Saved Upgrade Records ({savedUpgradeSubmissions.length})
              </h3>
              {savedUpgradeSubmissions.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  No approved or declined upgrade uploads saved yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {savedUpgradeSubmissions.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                          {item.userName} ·{' '}
                          <span className="text-[#7c3aed] dark:text-[#c084fc]">
                            ₦{item.amount.toLocaleString('en-NG')}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#b794f4] truncate">
                          {item.tier} Tier · {item.receiptName}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 ${
                          item.status === 'approved'
                            ? 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                            : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {item.status === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{item.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#b794f4]">
                Saved Ecoin Records ({savedEcoinSubmissions.length})
              </h3>
              {savedEcoinSubmissions.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  No approved or declined Ecoin uploads saved yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {savedEcoinSubmissions.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                          {item.userName} ·{' '}
                          <span className="text-[#7c3aed] dark:text-[#c084fc]">
                            ₦{item.amount.toLocaleString('en-NG')}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#b794f4] truncate">
                          {item.plan === 'standard' ? 'Standard Ecoin' : 'VIP Unlimited'}
                          {item.ecoinCode ? ` · Code: ${item.ecoinCode}` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 ${
                          item.status === 'approved'
                            ? 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                            : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {item.status === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{item.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: Support Chat Inbox & Replies */}
        {activeTab === 'support' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
            {!selectedThread ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-[#7c3aed]" />
                    <span>Support Messages</span>
                  </h2>
                  <span className="text-xs font-bold text-[#7c3aed] dark:text-[#c084fc]">
                    {awaitingSupportCount} awaiting reply
                  </span>
                </div>

                {supportThreads.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                    No user support messages yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {supportThreads.map((thread) => {
                      const lastMsg = thread.messages[thread.messages.length - 1];
                      return (
                        <button
                          key={thread.userId}
                          type="button"
                          onClick={() => {
                            setSelectedThreadUserId(thread.userId);
                            setReplyText('');
                          }}
                          className="w-full text-left p-3.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] hover:border-[#7c3aed] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                              {thread.userName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd] truncate mt-0.5">
                              {lastMsg
                                ? `${lastMsg.sender === 'admin' ? 'You: ' : ''}${lastMsg.text}`
                                : 'No messages yet'}
                            </p>
                          </div>
                          <span
                            className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                              thread.awaitingAdminReply
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                : 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                            }`}
                          >
                            {thread.awaitingAdminReply ? 'Awaiting Reply' : 'Replied'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-purple-100 dark:border-[#2a134f]">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedThreadUserId(null);
                        setReplyText('');
                      }}
                      className="w-8 h-8 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center hover:bg-[#e9d5ff] cursor-pointer shrink-0"
                      aria-label="Back to support inbox"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                        {selectedThread.userName}
                      </p>
                      <p className="text-[10.5px] text-slate-500 dark:text-[#b794f4]">
                        {selectedThread.awaitingAdminReply
                          ? 'Waiting for your reply'
                          : 'Replied — user can send next message'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                      selectedThread.awaitingAdminReply
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                    }`}
                  >
                    {selectedThread.awaitingAdminReply ? 'Awaiting Reply' : 'Replied'}
                  </span>
                </div>

                {/* Chat Messages */}
                <div className="h-72 overflow-y-auto space-y-2.5 pr-1">
                  {selectedThread.messages.map((msg) => {
                    const isAdmin = msg.sender === 'admin';
                    const timeLabel = new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isAdmin ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                            isAdmin
                              ? 'bg-[#7c3aed] text-white rounded-br-sm'
                              : 'bg-[#f3e8ff] dark:bg-[#220e42] text-[#1e1b4b] dark:text-white rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-[#b794f4] mt-1 px-1">
                          {isAdmin ? 'EverMore Support' : selectedThread.userName} · {timeLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Admin Reply Form */}
                <form
                  onSubmit={handleSendSupportReply}
                  className="pt-2 border-t border-purple-100 dark:border-[#2a134f] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${selectedThread.userName}...`}
                    required
                    className="flex-1 px-3.5 py-2.5 rounded-full bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs focus:outline-none focus:border-[#7c3aed]"
                  />
                  <button
                    type="submit"
                    disabled={
                      busyId === `reply-${selectedThread.userId}` || !replyText.trim()
                    }
                    className="px-4 py-2.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: Set Company Bank Account Details & Ecoin Prices */}
        {activeTab === 'bank' && (
          <div className="space-y-4">
            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                  Ecoin Code Pricing
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
                Set the prices shown to users when purchasing Standard Ecoin or VIP
                Unlimited codes.
              </p>

              <form onSubmit={handleSaveEcoinPrices} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                      Standard Ecoin Price (₦)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="1"
                      value={ecoinPriceInputs.standardPrice}
                      onChange={(e) =>
                        setEcoinPriceInputs((prev) => ({
                          ...prev,
                          standardPrice: e.target.value,
                        }))
                      }
                      placeholder="5500"
                      required
                      className="font-mono-num w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                      VIP Unlimited Price (₦)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="1"
                      value={ecoinPriceInputs.proPrice}
                      onChange={(e) =>
                        setEcoinPriceInputs((prev) => ({
                          ...prev,
                          proPrice: e.target.value,
                        }))
                      }
                      placeholder="10000"
                      required
                      className="font-mono-num w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'save-prices'}
                  className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer"
                >
                  {busyId === 'save-prices' ? 'Saving...' : 'Save Ecoin Prices'}
                </button>
              </form>
            </section>

            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#7c3aed]" />
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                  Company Receiving Account Details
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
                Whatever account details you save here will immediately sync across
                Supabase to all users on the Ecoin and Upgrade payment pages.
              </p>

              <form onSubmit={handleSaveBank} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankDetails.bankName}
                    onChange={(e) =>
                      setBankDetails((prev) => ({ ...prev, bankName: e.target.value }))
                    }
                    placeholder="e.g. Moniepoint MFB"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={bankDetails.accountNumber}
                    onChange={(e) =>
                      setBankDetails((prev) => ({
                        ...prev,
                        accountNumber: e.target.value.replace(/\D/g, ''),
                      }))
                    }
                    placeholder="10-digit account number"
                    required
                    className="font-mono-num w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                    Account Name
                  </label>
                  <input
                    type="text"
                    value={bankDetails.accountName}
                    onChange={(e) =>
                      setBankDetails((prev) => ({
                        ...prev,
                        accountName: e.target.value,
                      }))
                    }
                    placeholder="e.g. EverMore Technologies Ltd"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'save-bank'}
                  className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer"
                >
                  {busyId === 'save-bank' ? 'Saving...' : 'Save Company Account Details'}
                </button>
              </form>
            </section>
          </div>
        )}

        {/* TAB 3: Set Telegram & WhatsApp Group Channel Links */}
        {activeTab === 'groups' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#7c3aed]" />
              <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                Telegram &amp; WhatsApp Channel Links
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
              Set the official Telegram and WhatsApp channel links shown to users on the
              Groups page. Changes sync across Supabase immediately.
            </p>

            <form onSubmit={handleSaveCommunityLinks} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-[#7c3aed]" />
                  <span>Telegram Channel Link</span>
                </label>
                <input
                  type="text"
                  value={communityLinks.telegramUrl}
                  onChange={(e) =>
                    setCommunityLinks((prev) => ({
                      ...prev,
                      telegramUrl: e.target.value,
                    }))
                  }
                  placeholder="https://t.me/yourchannel"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-[#7c3aed]" />
                  <span>WhatsApp Channel Link</span>
                </label>
                <input
                  type="text"
                  value={communityLinks.whatsappUrl}
                  onChange={(e) =>
                    setCommunityLinks((prev) => ({
                      ...prev,
                      whatsappUrl: e.target.value,
                    }))
                  }
                  placeholder="https://whatsapp.com/channel/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                />
              </div>

              <button
                type="submit"
                disabled={busyId === 'save-links'}
                className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer"
              >
                {busyId === 'save-links' ? 'Saving...' : 'Save Channel Links'}
              </button>
            </form>
          </section>
        )}

        {/* TAB 4: Registered User Amounts (Amounts Only, Not Personal Data) */}
        {activeTab === 'users' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#7c3aed]" />
                <span>Registered User Amounts</span>
              </h2>
              <span className="text-xs font-bold text-[#7c3aed] dark:text-[#c084fc]">
                Total: {userSummary.totalUsers}
              </span>
            </div>

            {userSummary.users.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                No registered users yet.
              </div>
            ) : (
              <div className="divide-y divide-purple-100 dark:divide-[#2a134f] text-xs">
                {userSummary.users.map((u, idx) => (
                  <div
                    key={u.id}
                    className="py-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-semibold text-[#1e1b4b] dark:text-white truncate">
                        #{idx + 1} · {u.name}
                      </span>
                      {u.isBanned && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-[10px] font-extrabold shrink-0">
                          Banned
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono-num font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                        ₦{u.balance.toLocaleString('en-NG')}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === `user-ban-${u.id}`}
                        onClick={() => handleToggleUserBan(u)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                          u.isBanned
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100'
                        }`}
                      >
                        {u.isBanned ? 'Unban' : 'Ban'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
