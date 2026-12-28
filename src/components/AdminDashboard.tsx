import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Ban,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  Headphones,
  ImagePlus,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { GpayLogo } from './GpayLogo';
import {
  AppNotification,
  approveEcoinSubmission,
  approveUpgradeSubmission,
  approveVerificationSubmission,
  checkIsCurrentUserAdmin,
  CommunityLinks,
  CompanyBankDetails,
  compressSupportImage,
  declineEcoinSubmission,
  declineUpgradeSubmission,
  declineVerificationSubmission,
  DEFAULT_COMMUNITY_LINKS,
  DEFAULT_COMPANY_BANK,
  DEFAULT_ECOIN_PRICES,
  deleteNotification,
  deleteSupportMessage,
  deleteSupportThread,
  EcoinPrices,
  EcoinSubmission,
  getAllNotifications,
  getCommunityLinks,
  getCompanyBankDetails,
  getEcoinPrices,
  getRegisteredUserAmounts,
  RegisteredUserAmount,
  saveCommunityLinks,
  saveCompanyBankDetails,
  saveEcoinPrices,
  sendAdminSupportReply,
  sendNotification,
  setUserBanStatus,
  subscribeAllNotifications,
  subscribeAllSupportThreads,
  subscribeCommunityLinks,
  subscribeCompanyBankDetails,
  subscribeEcoinPrices,
  subscribeEcoinSubmissions,
  subscribeRegisteredUserAmounts,
  subscribeUpgradeSubmissions,
  subscribeVerificationSubmissions,
  SupportThread,
  UpgradeSubmission,
  VerificationSubmission,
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
  const [verificationSubmissions, setVerificationSubmissions] = useState<
    VerificationSubmission[]
  >([]);
  const [verificationTableMissing, setVerificationTableMissing] = useState(false);
  const [supportThreads, setSupportThreads] = useState<SupportThread[]>([]);
  const [isSupportPageOpen, setIsSupportPageOpen] = useState(false);
  const [selectedThreadUserId, setSelectedThreadUserId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyImageUrl, setReplyImageUrl] = useState<string | null>(null);
  const [replyImageName, setReplyImageName] = useState<string | null>(null);
  const [isCompressingReplyImage, setIsCompressingReplyImage] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [confirmDeleteThread, setConfirmDeleteThread] = useState<SupportThread | null>(null);
  const replyFileInputRef = useRef<HTMLInputElement | null>(null);
  const adminChatEndRef = useRef<HTMLDivElement | null>(null);
  const [userSummary, setUserSummary] = useState<{
    totalUsers: number;
    totalBalance: number;
    users: RegisteredUserAmount[];
  }>({ totalUsers: 0, totalBalance: 0, users: [] });
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'payments' | 'saved' | 'notifications' | 'bank' | 'groups' | 'users'
  >('payments');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsTableMissing, setNotificationsTableMissing] = useState(false);
  const [notifMode, setNotifMode] = useState<'global' | 'user'>('global');
  const [notifUserSearch, setNotifUserSearch] = useState('');
  const [selectedNotifUser, setSelectedNotifUser] = useState<RegisteredUserAmount | null>(null);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifFilter, setNotifFilter] = useState<'all' | 'global' | 'user'>('all');
  const [notifHistorySearch, setNotifHistorySearch] = useState('');
  const [usersTabSearch, setUsersTabSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminAccessState, setAdminAccessState] = useState<{
    checked: boolean;
    isAdmin: boolean;
    email: string | null;
  }>({ checked: false, isAdmin: true, email: null });

  const isSupportPageOpenRef = useRef(isSupportPageOpen);
  const selectedThreadUserIdRef = useRef(selectedThreadUserId);
  isSupportPageOpenRef.current = isSupportPageOpen;
  selectedThreadUserIdRef.current = selectedThreadUserId;

  useEffect(() => {
    const handlePopState = () => {
      const state = window.history.state as {
        evermoreView?: string;
        adminSupportPage?: boolean;
        adminSupportThreadId?: string | null;
      } | null;
      if (state?.evermoreView !== 'admin') return;
      if (state.adminSupportThreadId) {
        setIsSupportPageOpen(true);
        setSelectedThreadUserId(state.adminSupportThreadId);
      } else if (state.adminSupportPage) {
        setIsSupportPageOpen(true);
        setSelectedThreadUserId(null);
      } else if (isSupportPageOpenRef.current || selectedThreadUserIdRef.current) {
        setSelectedThreadUserId(null);
        setIsSupportPageOpen(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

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
    const unsubVerification = subscribeVerificationSubmissions((items, meta) => {
      setVerificationSubmissions(items);
      if (meta) setVerificationTableMissing(meta.tableMissing);
    });
    const unsubSupport = subscribeAllSupportThreads((threads) => {
      setSupportThreads(threads);
    });
    const unsubUsers = subscribeRegisteredUserAmounts((summary) => {
      setUserSummary(summary);
    });
    const unsubNotifications = subscribeAllNotifications((items, meta) => {
      setNotifications(items);
      setNotificationsTableMissing(meta.tableMissing);
    });

    return () => {
      unsubBank();
      unsubPrices();
      unsubLinks();
      unsubEcoin();
      unsubUpgrade();
      unsubVerification();
      unsubSupport();
      unsubUsers();
      unsubNotifications();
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
      const [adminCheck, bank, prices, links, summary, notifRes] = await Promise.all([
        checkIsCurrentUserAdmin(),
        getCompanyBankDetails(),
        getEcoinPrices(),
        getCommunityLinks(),
        getRegisteredUserAmounts(),
        getAllNotifications(),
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
      setNotifications(notifRes.items);
      setNotificationsTableMissing(notifRes.tableMissing);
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

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = notifTitle.trim();
    const cleanMessage = notifMessage.trim();
    if (!cleanTitle || !cleanMessage) {
      showNotice('Please enter both a title and a message.');
      return;
    }
    if (notifMode === 'user' && !selectedNotifUser) {
      showNotice('Search and select a user to send a direct notification.');
      return;
    }

    setBusyId('send-notification');
    try {
      const created = await sendNotification({
        targetType: notifMode,
        targetUserId: notifMode === 'user' ? selectedNotifUser?.id : undefined,
        targetUserName: notifMode === 'user' ? selectedNotifUser?.name : undefined,
        targetUserEmail: notifMode === 'user' ? selectedNotifUser?.email : undefined,
        title: cleanTitle,
        message: cleanMessage,
      });
      setNotifications((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      setNotificationsTableMissing(false);
      setNotifTitle('');
      setNotifMessage('');
      if (notifMode === 'user') {
        showNotice(`Notification sent to ${selectedNotifUser?.name || 'user'}.`);
      } else {
        showNotice('Global notification sent to all EverMore users.');
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'NOTIFICATIONS_TABLE_MISSING') {
        setNotificationsTableMissing(true);
        showNotice('Run the notifications table SQL in Supabase SQL Editor first.');
      } else {
        showNotice('Failed to send notification. Check Supabase RLS policies and admin role.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteNotification = async (notif: AppNotification) => {
    setBusyId(`del-notif-${notif.id}`);
    try {
      await deleteNotification(notif.id);
      setNotifications((prev) => prev.filter((item) => item.id !== notif.id));
      showNotice('Notification message deleted.');
    } catch {
      showNotice('Failed to delete notification. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenNotifyForUser = (target: RegisteredUserAmount) => {
    setNotifMode('user');
    setSelectedNotifUser(target);
    setNotifUserSearch('');
    setActiveTab('notifications');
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

  const handleApproveVerification = async (submission: VerificationSubmission) => {
    setBusyId(submission.id);
    try {
      const { updatedWithdrawalsCount } = await approveVerificationSubmission(submission);
      showNotice(
        updatedWithdrawalsCount > 0
          ? `Account verified! ${submission.userName}'s pending withdrawal now shows Successful.`
          : `Account verified! ${submission.userName} can now make withdrawals.`
      );
    } catch {
      showNotice('Failed to approve account verification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineVerification = async (id: string) => {
    setBusyId(id);
    try {
      await declineVerificationSubmission(id);
      showNotice('Verification receipt declined.');
    } catch {
      showNotice('Failed to decline verification receipt.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBanFromUpload = async (
    userId: string,
    userName: string,
    submissionId: string,
    kind: 'ecoin' | 'upgrade' | 'verification'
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
          : kind === 'upgrade'
          ? declineUpgradeSubmission(submissionId)
          : declineVerificationSubmission(submissionId),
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

  const clearReplyAttachment = () => {
    setReplyImageUrl(null);
    setReplyImageName(null);
    if (replyFileInputRef.current) {
      replyFileInputRef.current.value = '';
    }
  };

  const openSupportPage = () => {
    setIsSupportPageOpen(true);
    setSelectedThreadUserId(null);
    setReplyText('');
    clearReplyAttachment();
    try {
      window.history.pushState(
        { evermoreView: 'admin', adminSupportPage: true, adminSupportThreadId: null },
        ''
      );
    } catch {
      // ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeSupportPage = () => {
    if (window.history.state?.adminSupportPage && !window.history.state?.adminSupportThreadId) {
      window.history.back();
    } else {
      setSelectedThreadUserId(null);
      setIsSupportPageOpen(false);
      setReplyText('');
      clearReplyAttachment();
    }
  };

  const openSupportThread = (userId: string) => {
    setIsSupportPageOpen(true);
    setSelectedThreadUserId(userId);
    setReplyText('');
    clearReplyAttachment();
    try {
      window.history.pushState(
        { evermoreView: 'admin', adminSupportPage: true, adminSupportThreadId: userId },
        ''
      );
    } catch {
      // ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeSupportThread = () => {
    if (window.history.state?.adminSupportThreadId) {
      window.history.back();
    } else {
      setSelectedThreadUserId(null);
      setReplyText('');
      clearReplyAttachment();
    }
  };

  const handleReplyImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotice('Please select a picture or screenshot (JPG, PNG, WEBP).');
      e.target.value = '';
      return;
    }
    setIsCompressingReplyImage(true);
    try {
      const compressed = await compressSupportImage(file);
      if (!compressed) {
        showNotice('Image is too large or could not be processed. Try a smaller screenshot.');
        clearReplyAttachment();
        return;
      }
      setReplyImageUrl(compressed);
      setReplyImageName(file.name);
    } finally {
      setIsCompressingReplyImage(false);
    }
  };

  const handleSendSupportReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!selectedThreadUserId || (!trimmed && !replyImageUrl)) return;
    setBusyId(`reply-${selectedThreadUserId}`);
    try {
      await sendAdminSupportReply(
        selectedThreadUserId,
        trimmed,
        replyImageUrl
          ? { imageUrl: replyImageUrl, imageName: replyImageName || 'screenshot.jpg' }
          : undefined
      );
      setReplyText('');
      clearReplyAttachment();
      showNotice(replyImageUrl ? 'Screenshot reply sent to user.' : 'Reply sent to user.');
    } catch {
      showNotice('Failed to send reply. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteThread = async () => {
    if (!confirmDeleteThread) return;
    const target = confirmDeleteThread;
    setBusyId(`delete-thread-${target.userId}`);
    try {
      await deleteSupportThread(target.userId);
      setSupportThreads((prev) => prev.filter((t) => t.userId !== target.userId));
      if (selectedThreadUserIdRef.current === target.userId) {
        closeSupportThread();
      }
      setConfirmDeleteThread(null);
      showNotice(`Conversation with ${target.userName} deleted.`);
    } catch {
      showNotice('Failed to delete conversation. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteSingleMessage = async (userId: string, messageId: string) => {
    setBusyId(`del-msg-${messageId}`);
    try {
      const threadEmptied = await deleteSupportMessage(userId, messageId);
      if (threadEmptied) {
        setSupportThreads((prev) => prev.filter((t) => t.userId !== userId));
        if (selectedThreadUserIdRef.current === userId) {
          closeSupportThread();
        }
        showNotice('Message deleted and empty conversation removed.');
      } else {
        setSupportThreads((prev) =>
          prev.map((t) => {
            if (t.userId !== userId) return t;
            const remaining = t.messages.filter((m) => m.id !== messageId);
            const lastMsg = remaining[remaining.length - 1];
            return {
              ...t,
              messages: remaining,
              awaitingAdminReply: lastMsg ? lastMsg.sender === 'user' : false,
            };
          })
        );
        showNotice('Message deleted.');
      }
    } catch {
      showNotice('Failed to delete message. Check Supabase RLS policies and admin role.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingEcoinSubmissions = submissions.filter((s) => s.status === 'pending');
  const pendingUpgradeSubmissions = upgradeSubmissions.filter(
    (u) => u.status === 'pending'
  );
  const pendingVerificationSubmissions = verificationSubmissions.filter(
    (v) => v.status === 'pending'
  );
  const savedEcoinSubmissions = submissions.filter((s) => s.status !== 'pending');
  const savedUpgradeSubmissions = upgradeSubmissions.filter(
    (u) => u.status !== 'pending'
  );
  const savedVerificationSubmissions = verificationSubmissions.filter(
    (v) => v.status !== 'pending'
  );

  const pendingCount =
    pendingEcoinSubmissions.length +
    pendingUpgradeSubmissions.length +
    pendingVerificationSubmissions.length;
  const savedCount =
    savedEcoinSubmissions.length +
    savedUpgradeSubmissions.length +
    savedVerificationSubmissions.length;
  const awaitingSupportCount = supportThreads.filter((t) => t.awaitingAdminReply).length;
  const selectedThread =
    supportThreads.find((t) => t.userId === selectedThreadUserId) || null;

  useEffect(() => {
    if (isSupportPageOpen && selectedThread) {
      adminChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isSupportPageOpen, selectedThread?.userId, selectedThread?.messages.length]);

  // Dedicated full-screen Support Chat Page (opens as a new page from Admin Dashboard)
  if (isSupportPageOpen) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f6f3ff] dark:bg-[#0f051d] text-[#1e1b4b] dark:text-white transition-colors duration-200">
        {statusBanner && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-xl bg-[#7c3aed] text-white px-4 py-2.5 shadow-lg flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* Dedicated Support Page Header */}
        <header className="sticky top-0 z-30 bg-white dark:bg-[#150829] border-b border-purple-100 dark:border-[#2d1650]">
          <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={selectedThread ? closeSupportThread : closeSupportPage}
                aria-label={selectedThread ? 'Back to support inbox' : 'Back to admin dashboard'}
                className="w-9 h-9 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center hover:bg-[#e9d5ff] cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white truncate">
                  {selectedThread ? selectedThread.userName : 'Support Chat Center'}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd] truncate">
                  {selectedThread
                    ? selectedThread.userEmail ||
                      (selectedThread.awaitingAdminReply
                        ? 'Waiting for your reply'
                        : 'Replied — user can send next message')
                    : `${supportThreads.length} conversation${supportThreads.length === 1 ? '' : 's'} · ${awaitingSupportCount} awaiting reply`}
                </p>
              </div>
            </div>

            {selectedThread ? (
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                    selectedThread.awaitingAdminReply
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      : 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                  }`}
                >
                  {selectedThread.awaitingAdminReply ? 'Awaiting Reply' : 'Replied'}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteThread(selectedThread)}
                  disabled={busyId === `delete-thread-${selectedThread.userId}`}
                  aria-label="Delete conversation"
                  title="Delete conversation"
                  className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/80 disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={closeSupportPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold cursor-pointer shrink-0"
              >
                <span>Admin Home</span>
              </button>
            )}
          </div>
        </header>

        {!selectedThread ? (
          <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 space-y-3">
            {supportThreads.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] py-16 px-5 text-center space-y-2">
                <div className="w-11 h-11 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mx-auto">
                  <Headphones className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-[#1e1b4b] dark:text-white">
                  No Support Messages Yet
                </p>
                <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
                  User support conversations and screenshots will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {supportThreads.map((thread) => {
                  const lastMsg = thread.messages[thread.messages.length - 1];
                  const lastPreview = lastMsg
                    ? `${lastMsg.sender === 'admin' ? 'You: ' : ''}${
                        lastMsg.imageUrl ? '📷 ' : ''
                      }${lastMsg.text || (lastMsg.imageUrl ? 'Sent a screenshot' : '')}`
                    : 'No messages yet';
                  return (
                    <div
                      key={thread.userId}
                      className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#17092e] border border-purple-200/80 dark:border-[#331860] hover:border-[#7c3aed] transition-colors flex items-center justify-between gap-2.5 shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => openSupportThread(thread.userId)}
                        className="flex-1 text-left flex items-center gap-3 min-w-0 cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#7c3aed] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                          {thread.userName.trim().slice(0, 2).toUpperCase() || 'EM'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                            {thread.userName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd] truncate mt-0.5">
                            {lastPreview}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                            thread.awaitingAdminReply
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              : 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                          }`}
                        >
                          {thread.awaitingAdminReply ? 'Awaiting Reply' : 'Replied'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteThread(thread)}
                          disabled={busyId === `delete-thread-${thread.userId}`}
                          aria-label={`Delete conversation with ${thread.userName}`}
                          title="Delete conversation"
                          className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        ) : (
          <div className="flex-1 flex flex-col max-w-2xl w-full mx-auto">
            {/* Full-Page Scrollable Chat Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {selectedThread.messages.map((msg) => {
                const isAdmin = msg.sender === 'admin';
                const timeLabel = new Date(msg.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed space-y-2 ${
                        isAdmin
                          ? 'bg-[#7c3aed] text-white rounded-br-sm'
                          : 'bg-white dark:bg-[#220e42] border border-purple-100 dark:border-[#331860] text-[#1e1b4b] dark:text-white rounded-bl-sm'
                      }`}
                    >
                      {msg.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImageUrl(msg.imageUrl!)}
                          className="block rounded-xl overflow-hidden border border-black/10 dark:border-white/15 cursor-pointer bg-black/5"
                        >
                          <img
                            src={msg.imageUrl}
                            alt={msg.imageName || 'Support screenshot'}
                            className="max-h-60 w-full object-contain rounded-xl"
                          />
                        </button>
                      )}
                      {msg.text && (
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 px-1">
                      <span className="text-[10px] text-slate-400 dark:text-[#b794f4]">
                        {isAdmin ? 'EverMore Support' : selectedThread.userName} · {timeLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSingleMessage(selectedThread.userId, msg.id)}
                        disabled={busyId === `del-msg-${msg.id}`}
                        aria-label="Delete message"
                        title="Delete message"
                        className="p-0.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {busyId === `del-msg-${msg.id}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
              <div ref={adminChatEndRef} />
            </div>

            {/* Sticky Bottom Admin Reply Composer with Screenshot Attachment */}
            <div className="sticky bottom-0 z-20 bg-white dark:bg-[#150829] border-t border-purple-100 dark:border-[#2d1650] px-4 py-3 space-y-2.5">
              <input
                ref={replyFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleReplyImageChange}
                className="hidden"
              />

              {replyImageUrl && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860]">
                  <img
                    src={replyImageUrl}
                    alt="Screenshot preview before sending"
                    className="w-14 h-14 rounded-lg object-cover border border-purple-200 dark:border-[#331860] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[#1e1b4b] dark:text-white truncate">
                      {replyImageName || 'Screenshot ready'}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-[#c4b5fd]">
                      Screenshot attached — tap Send to deliver to user
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearReplyAttachment}
                    aria-label="Remove attached screenshot"
                    className="w-7 h-7 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendSupportReply} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    busyId === `reply-${selectedThread.userId}` || isCompressingReplyImage
                  }
                  onClick={() => replyFileInputRef.current?.click()}
                  aria-label="Attach screenshot to send to user"
                  title="Send screenshot to user"
                  className="w-10 h-10 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#e9d5ff] disabled:opacity-50 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  {isCompressingReplyImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    replyImageUrl
                      ? 'Add an optional caption...'
                      : `Reply to ${selectedThread.userName}...`
                  }
                  className="flex-1 px-3.5 py-2.5 rounded-full bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs focus:outline-none focus:border-[#7c3aed]"
                />
                <button
                  type="submit"
                  disabled={
                    busyId === `reply-${selectedThread.userId}` ||
                    isCompressingReplyImage ||
                    (!replyText.trim() && !replyImageUrl)
                  }
                  className="px-4 py-2.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {busyId === `reply-${selectedThread.userId}` ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Full-Size Screenshot Lightbox */}
        {lightboxImageUrl && (
          <div
            onClick={() => setLightboxImageUrl(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full bg-[#150829] rounded-2xl p-2.5 border border-purple-500/30 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxImageUrl(null)}
                aria-label="Close image preview"
                className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-[#1e1b4b] shadow-lg flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={lightboxImageUrl}
                alt="Full size support screenshot"
                className="w-full max-h-[80vh] object-contain rounded-xl"
              />
            </div>
          </div>
        )}

        {/* Delete Conversation Confirmation Modal */}
        {confirmDeleteThread && (
          <div
            onClick={() => {
              if (!busyId) setConfirmDeleteThread(null);
            }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#17092e] border border-purple-200 dark:border-[#31175c] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                    Delete Conversation?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#c4b5fd] mt-1 leading-relaxed">
                    This will permanently delete all support chat messages and screenshots with{' '}
                    <span className="font-bold text-[#1e1b4b] dark:text-white">
                      {confirmDeleteThread.userName}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busyId === `delete-thread-${confirmDeleteThread.userId}`}
                  onClick={() => setConfirmDeleteThread(null)}
                  className="py-2.5 rounded-full border border-purple-200 dark:border-[#331860] text-[#7c3aed] dark:text-[#c084fc] font-bold text-xs cursor-pointer hover:bg-purple-50 dark:hover:bg-[#220e42] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === `delete-thread-${confirmDeleteThread.userId}`}
                  onClick={handleConfirmDeleteThread}
                  className="py-2.5 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {busyId === `delete-thread-${confirmDeleteThread.userId}` ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Delete Chat</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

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
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-xl bg-purple-100/70 dark:bg-[#17092e] border border-purple-200/70 dark:border-[#31175c]">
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
            onClick={openSupportPage}
            className="py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b] dark:hover:text-white"
          >
            Support ({awaitingSupportCount})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'notifications'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Notify ({notifications.length})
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
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b]'
            }`}
          >
            Users ({userSummary.totalUsers})
          </button>
        </div>

        {/* TAB: Send Notifications (Global & Direct User Search) + Delete Messages */}
        {activeTab === 'notifications' && (() => {
          const userQuery = notifUserSearch.trim().toLowerCase();
          const matchingUsers = userSummary.users
            .filter((u) => {
              if (!userQuery) return true;
              return (
                u.name.toLowerCase().includes(userQuery) ||
                (u.email || '').toLowerCase().includes(userQuery) ||
                (u.referralCode || '').toLowerCase().includes(userQuery)
              );
            })
            .slice(0, 8);

          const historyQuery = notifHistorySearch.trim().toLowerCase();
          const filteredNotifications = notifications.filter((item) => {
            if (notifFilter !== 'all' && item.targetType !== notifFilter) return false;
            if (!historyQuery) return true;
            return (
              item.title.toLowerCase().includes(historyQuery) ||
              item.message.toLowerCase().includes(historyQuery) ||
              (item.targetUserName || '').toLowerCase().includes(historyQuery) ||
              (item.targetUserEmail || '').toLowerCase().includes(historyQuery)
            );
          });

          return (
            <div className="space-y-4">
              {notificationsTableMissing && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 p-3.5 text-xs text-amber-950 dark:text-amber-100 space-y-1">
                  <p className="font-extrabold">Notifications Table Not Created in Supabase Yet</p>
                  <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                    Run the notifications SQL script in your Supabase SQL Editor so global and
                    direct notifications sync securely in real time.
                  </p>
                </div>
              )}

              {/* Composer Card */}
              <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#7c3aed]" />
                    <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                      Send Notification Message
                    </h2>
                  </div>
                </div>

                {/* Audience Switch */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200/80 dark:border-[#331860]">
                  <button
                    type="button"
                    onClick={() => setNotifMode('global')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      notifMode === 'global'
                        ? 'bg-[#7c3aed] text-white shadow-xs'
                        : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b] dark:hover:text-white'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>All Users (Global)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifMode('user')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      notifMode === 'user'
                        ? 'bg-[#7c3aed] text-white shadow-xs'
                        : 'text-slate-600 dark:text-[#c4b5fd] hover:text-[#1e1b4b] dark:hover:text-white'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Specific User</span>
                  </button>
                </div>

                {/* User Search & Picker (Direct mode) */}
                {notifMode === 'user' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100">
                      Search &amp; Select User
                    </label>

                    {selectedNotifUser ? (
                      <div className="p-3 rounded-xl bg-[#f3e8ff] dark:bg-[#220e42] border border-purple-200 dark:border-[#3b1c6e] flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#7c3aed] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                            {selectedNotifUser.name.trim().slice(0, 2).toUpperCase() || 'EM'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                              {selectedNotifUser.name}
                            </p>
                            <p className="text-[11px] text-slate-600 dark:text-[#c4b5fd] truncate">
                              {selectedNotifUser.email || selectedNotifUser.referralCode || 'Selected user'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedNotifUser(null)}
                          aria-label="Change selected user"
                          className="px-2.5 py-1 rounded-full bg-white dark:bg-[#17092e] text-[#7c3aed] dark:text-[#c084fc] text-[11px] font-bold hover:bg-purple-50 cursor-pointer shrink-0 inline-flex items-center gap-1"
                        >
                          <X className="w-3 h-3" />
                          <span>Change</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="relative">
                          <Search className="w-4 h-4 text-[#7c3aed] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={notifUserSearch}
                            onChange={(e) => setNotifUserSearch(e.target.value)}
                            placeholder="Search by user name, email, or referral code..."
                            className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                          />
                        </div>

                        {matchingUsers.length === 0 ? (
                          <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd] px-1">
                            No matching registered users found.
                          </p>
                        ) : (
                          <div className="max-h-48 overflow-y-auto rounded-xl border border-purple-100 dark:border-[#31175c] divide-y divide-purple-100 dark:divide-[#2a134f] bg-[#faf7ff] dark:bg-[#110622]">
                            {matchingUsers.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  setSelectedNotifUser(u);
                                  setNotifUserSearch('');
                                }}
                                className="w-full px-3 py-2.5 text-left hover:bg-[#f3e8ff] dark:hover:bg-[#220e42] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#1e1b4b] dark:text-white truncate">
                                    {u.name}
                                  </p>
                                  <p className="text-[10.5px] text-slate-500 dark:text-[#c4b5fd] truncate">
                                    {u.email || 'No email'}
                                    {u.referralCode ? ` · ${u.referralCode}` : ''}
                                  </p>
                                </div>
                                <span className="font-mono-num text-[11px] font-bold text-[#7c3aed] dark:text-[#c084fc] shrink-0">
                                  ₦{u.balance.toLocaleString('en-NG')}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <form onSubmit={handleSendNotification} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                      Notification Title
                    </label>
                    <input
                      type="text"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder={
                        notifMode === 'global'
                          ? 'e.g. Important EverMore Announcement'
                          : 'e.g. Account Update or Payment Notice'
                      }
                      maxLength={120}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                      Message
                    </label>
                    <textarea
                      rows={3}
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      placeholder={
                        notifMode === 'global'
                          ? 'Write a notification message for all registered users...'
                          : `Write a private notification for ${selectedNotifUser?.name || 'the selected user'}...`
                      }
                      maxLength={1500}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed] resize-y"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      busyId === 'send-notification' ||
                      !notifTitle.trim() ||
                      !notifMessage.trim() ||
                      (notifMode === 'user' && !selectedNotifUser)
                    }
                    className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-[0_4px_14px_rgba(124,58,237,0.3)] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {busyId === 'send-notification' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>
                      {notifMode === 'global'
                        ? 'Send Global Notification to All Users'
                        : selectedNotifUser
                        ? `Send Notification to ${selectedNotifUser.name}`
                        : 'Select a User to Send Notification'}
                    </span>
                  </button>
                </form>
              </section>

              {/* Sent Notifications History with Delete */}
              <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#7c3aed]" />
                    <span>Sent Notifications ({notifications.length})</span>
                  </h3>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#f3e8ff] dark:bg-[#220e42]">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'global', label: 'Global' },
                        { id: 'user', label: 'Direct' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setNotifFilter(f.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                          notifFilter === f.id
                            ? 'bg-white dark:bg-[#7c3aed] text-[#7c3aed] dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-[#c4b5fd]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {notifications.length > 0 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={notifHistorySearch}
                      onChange={(e) => setNotifHistorySearch(e.target.value)}
                      placeholder="Filter sent messages by title, content, or user..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs focus:outline-none focus:border-[#7c3aed]"
                    />
                  </div>
                )}

                {filteredNotifications.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                    {notifications.length === 0
                      ? 'No notifications sent yet.'
                      : 'No notifications match your current filter.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredNotifications.map((item) => {
                      const timeLabel = new Date(item.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const isDeleting = busyId === `del-notif-${item.id}`;
                      return (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#31175c] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.targetType === 'global' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc] text-[10px] font-extrabold">
                                    <Globe className="w-3 h-3" />
                                    <span>Global · All Users</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-[10px] font-extrabold">
                                    <User className="w-3 h-3" />
                                    <span>
                                      To: {item.targetUserName || 'User'}
                                      {item.targetUserEmail ? ` (${item.targetUserEmail})` : ''}
                                    </span>
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 dark:text-[#b794f4]">
                                  {timeLabel}
                                </span>
                              </div>
                              <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white break-words">
                                {item.title}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDeleteNotification(item)}
                              aria-label="Delete notification message"
                              title="Delete notification"
                              className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              {isDeleting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <p className="text-xs text-slate-600 dark:text-purple-100/85 whitespace-pre-wrap break-words leading-relaxed">
                            {item.message}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          );
        })()}

        {/* TAB 1: Pending Verification, Upgrade & Ecoin Payment Approvals */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            {/* Account Verification (₦12,600) Payment Proofs */}
            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Pending Account Verifications (₦12,600)</span>
                </h2>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  {pendingVerificationSubmissions.length} pending
                </span>
              </div>

              {verificationTableMissing ? (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 p-3 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                  Run the <code className="font-mono font-bold">verification_submissions</code>{' '}
                  SQL migration in Supabase SQL Editor to enable live Account Verification receipt
                  approvals.
                </div>
              ) : pendingVerificationSubmissions.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  No pending account verification receipts right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingVerificationSubmissions.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-emerald-200 dark:border-emerald-900/60 p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white">
                            {item.userName} ·{' '}
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ₦{item.amount.toLocaleString('en-NG')}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#b794f4] mt-0.5">
                            Withdrawal Account Verification · Receipt: {item.receiptName}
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
                            alt={`Verification receipt ${item.receiptName}`}
                            referrerPolicy="no-referrer"
                            className="max-h-48 w-auto object-contain"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() => handleApproveVerification(item)}
                          className="py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() => handleDeclineVerification(item.id)}
                          className="py-2 rounded-full border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60 font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id || busyId === `ban-${item.id}`}
                          onClick={() =>
                            handleBanFromUpload(
                              item.userId,
                              item.userName,
                              item.id,
                              'verification'
                            )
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
                Saved Account Verification Records ({savedVerificationSubmissions.length})
              </h3>
              {savedVerificationSubmissions.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  No approved or declined verification uploads saved yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {savedVerificationSubmissions.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                          {item.userName} ·{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">
                            ₦{item.amount.toLocaleString('en-NG')}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#b794f4] truncate">
                          Account Verification · {item.receiptName}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 ${
                          item.status === 'approved'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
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

        {/* TAB 4: Registered Users (Search, Notify, Ban/Unban) */}
        {activeTab === 'users' && (() => {
          const q = usersTabSearch.trim().toLowerCase();
          const filteredUsers = userSummary.users.filter((u) => {
            if (!q) return true;
            return (
              u.name.toLowerCase().includes(q) ||
              (u.email || '').toLowerCase().includes(q) ||
              (u.referralCode || '').toLowerCase().includes(q)
            );
          });
          return (
            <section className="rounded-2xl bg-white dark:bg-[#17092e] border border-purple-100 dark:border-[#31175c] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#7c3aed]" />
                  <span>Registered Users</span>
                </h2>
                <span className="text-xs font-bold text-[#7c3aed] dark:text-[#c084fc]">
                  {q ? `${filteredUsers.length} of ${userSummary.totalUsers}` : `Total: ${userSummary.totalUsers}`}
                </span>
              </div>

              {userSummary.users.length > 0 && (
                <div className="relative">
                  <Search className="w-4 h-4 text-[#7c3aed] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={usersTabSearch}
                    onChange={(e) => setUsersTabSearch(e.target.value)}
                    placeholder="Search user by name, email, or referral code..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs focus:outline-none focus:border-[#7c3aed]"
                  />
                </div>
              )}

              {filteredUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-[#c4b5fd]">
                  {userSummary.users.length === 0
                    ? 'No registered users yet.'
                    : 'No users match your search.'}
                </div>
              ) : (
                <div className="divide-y divide-purple-100 dark:divide-[#2a134f] text-xs">
                  {filteredUsers.map((u, idx) => (
                    <div
                      key={u.id}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-[#1e1b4b] dark:text-white truncate">
                            #{idx + 1} · {u.name}
                          </span>
                          {u.isAccountVerified && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
                              Verified
                            </span>
                          )}
                          {u.isBanned && (
                            <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-[10px] font-extrabold shrink-0">
                              Banned
                            </span>
                          )}
                        </div>
                        {(u.email || u.referralCode) && (
                          <p className="text-[10.5px] text-slate-500 dark:text-[#c4b5fd] truncate mt-0.5">
                            {u.email || ''}
                            {u.referralCode ? `${u.email ? ' · ' : ''}${u.referralCode}` : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                          ₦{u.balance.toLocaleString('en-NG')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenNotifyForUser(u)}
                          title={`Send notification to ${u.name}`}
                          className="px-2.5 py-1 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#e9d5ff] dark:hover:bg-[#32175c] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Bell className="w-3 h-3" />
                          <span>Notify</span>
                        </button>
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
          );
        })()}
      </main>
    </div>
  );
};
