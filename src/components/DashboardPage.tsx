import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Ban,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Cpu,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Gauge,
  Gift,
  Globe,
  Headphones,
  History,
  Home,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Pickaxe,
  PlayCircle,
  Receipt,
  Rocket,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Upload,
  User,
  UserPlus,
  Users,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { GpayLogo } from './GpayLogo';
import { UserAccount } from './AuthPage';
import { PWAInstallButton } from './PWAInstallButton';
import { CompanyPaymentView } from './CompanyPaymentView';
import {
  ACCOUNT_VERIFICATION_FEE,
  AccountTier,
  addEcoinSubmission,
  addUpgradeSubmission,
  addVerificationSubmission,
  AppNotification,
  CommunityLinks,
  CompanyBankDetails,
  compressReceiptFile,
  compressSupportImage,
  DEFAULT_COMMUNITY_LINKS,
  DEFAULT_COMPANY_BANK,
  DEFAULT_ECOIN_PRICES,
  EARNING_UPGRADE_CAP,
  EcoinPrices,
  EcoinSubmission,
  generateReferralCode,
  getActiveEcoinCodes,
  getCompanyBankDetails,
  getConsumedEcoinSet,
  getEcoinPrices,
  getEcoinSubmissionById,
  getLocalDateKey,
  getUpgradeSubmissionById,
  getUserPendingEcoinSubmission,
  getUserPendingUpgradeSubmission,
  getUserPendingVerificationSubmission,
  getVerificationSubmissionById,
  isUnlimitedEcoinCode,
  loadCachedWallet,
  loadConsumedSingleUseEcoins,
  processWithdrawalWithEcoin,
  recordConsumedSingleUseEcoin,
  REFERRAL_REWARD_AMOUNT,
  saveCachedSession,
  saveCachedWallet,
  sendUserSupportMessage,
  subscribeCommunityLinks,
  subscribeCompanyBankDetails,
  subscribeEcoinPrices,
  subscribeUserNotifications,
  subscribeUserPendingEcoinSubmission,
  subscribeUserPendingUpgradeSubmission,
  subscribeUserPendingVerificationSubmission,
  subscribeUserSupportThread,
  subscribeUserUnlimitedEcoinCodes,
  subscribeUserWallet,
  SupportThread,
  TransactionEntry,
  updateUserWallet,
  UpgradeSubmission,
  UpgradeTier,
  VERIFICATION_WINDOW_MS,
  VerificationSubmission,
  verifyAdminAccessKey,
} from '../utils/evermoreStore';

const ACCOUNT_TIER_RANK: Record<AccountTier, number> = {
  Starter: 0,
  Silver: 1,
  'Gold VIP': 2,
  'Platinum Pro': 3,
  'Diamond Elite': 4,
  'Royal Apex': 5,
};

const TIER_MINING_CONFIG: Record<
  AccountTier,
  { maxBlocksPerDay: number; rewardPerBlock: number; baseHashRate: number; aiTrainingReward: number }
> = {
  Starter: { maxBlocksPerDay: 15, rewardPerBlock: 1500, baseHashRate: 2.67, aiTrainingReward: 0 },
  Silver: { maxBlocksPerDay: 25, rewardPerBlock: 3000, baseHashRate: 3.54, aiTrainingReward: 0 },
  'Gold VIP': { maxBlocksPerDay: 40, rewardPerBlock: 5000, baseHashRate: 4.82, aiTrainingReward: 8500 },
  'Platinum Pro': { maxBlocksPerDay: 55, rewardPerBlock: 8500, baseHashRate: 6.75, aiTrainingReward: 15000 },
  'Diamond Elite': { maxBlocksPerDay: 75, rewardPerBlock: 15000, baseHashRate: 9.4, aiTrainingReward: 25000 },
  'Royal Apex': { maxBlocksPerDay: 100, rewardPerBlock: 25000, baseHashRate: 14.2, aiTrainingReward: 40000 },
};

const NEXT_UPGRADE_HINT: Record<AccountTier, string | null> = {
  Starter: 'Silver earns ₦3,000/block · Gold VIP earns ₦5,000/block · up to ₦25,000/block on Royal Apex',
  Silver: 'Upgrade to Gold VIP (₦5,000/block) or higher tiers up to Royal Apex (₦25,000/block)',
  'Gold VIP': 'Upgrade to Platinum Pro (₦8,500/block · 55 blocks/day) for faster earnings',
  'Platinum Pro': 'Upgrade to Diamond Elite (₦15,000/block · 75 blocks/day) for higher rewards',
  'Diamond Elite': 'Upgrade to Royal Apex (₦25,000/block · 100 blocks/day) for maximum rewards',
  'Royal Apex': null,
};

interface UpgradePlanOption {
  tier: UpgradeTier;
  title: string;
  fee: number;
  badge?: string;
  accent: 'slate' | 'purple' | 'indigo' | 'teal' | 'amber';
  benefits: string[];
}

const UPGRADE_PLAN_OPTIONS: UpgradePlanOption[] = [
  {
    tier: 'Silver',
    title: 'Silver Tier',
    fee: 25000,
    accent: 'slate',
    benefits: [
      'Boosts mining to +₦3,000/block · 25 blocks/day (up to ₦75,000/day)',
      'Faster 3.54 MH/s mining hash rate',
      'Removes ₦600,800 Starter earning cap permanently',
      'Unlocks Watch to Earn, Airtime & Data purchases',
    ],
  },
  {
    tier: 'Gold VIP',
    title: 'Gold VIP Tier',
    fee: 50000,
    badge: 'Popular',
    accent: 'purple',
    benefits: [
      'Boosts mining to +₦5,000/block · 40 blocks/day (up to ₦200,000/day)',
      'Unlocks daily AI Model Training (+₦8,500/day)',
      '4.82 MH/s mining speed & priority Ecoin review',
      'Includes Watch to Earn, Airtime/Data & no earning cap',
    ],
  },
  {
    tier: 'Platinum Pro',
    title: 'Platinum Pro Tier',
    fee: 100000,
    accent: 'indigo',
    benefits: [
      'Boosts mining to +₦8,500/block · 55 blocks/day (up to ₦467,500/day)',
      'Upgraded AI Model Training reward (+₦15,000/day)',
      'High-speed 6.75 MH/s mining node & fast-track payouts',
      'Priority VIP support plus all Silver & Gold VIP unlocks',
    ],
  },
  {
    tier: 'Diamond Elite',
    title: 'Diamond Elite Tier',
    fee: 200000,
    badge: 'Best Value',
    accent: 'teal',
    benefits: [
      'Boosts mining to +₦15,000/block · 75 blocks/day (up to ₦1,125,000/day)',
      'High-yield AI Model Training reward (+₦25,000/day)',
      'Turbo 9.40 MH/s mining node & express withdrawal queue',
      'Dedicated VIP support & zero earning limits',
    ],
  },
  {
    tier: 'Royal Apex',
    title: 'Royal Apex Tier',
    fee: 350000,
    badge: 'Max Rewards',
    accent: 'amber',
    benefits: [
      'Maximum mining at +₦25,000/block · 100 blocks/day (up to ₦2,500,000/day)',
      'Maximum AI Model Training reward (+₦40,000/day)',
      'Ultra 14.20 MH/s flagship node & fastest Ecoin/payout clearance',
      'All EverMore VIP privileges, priority support & unlimited earning',
    ],
  },
];

interface DashboardPageProps {
  user: UserAccount;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout: () => void;
  onOpenAdminDashboard: () => void;
}

type SubPageType =
  | 'home'
  | 'withdraw'
  | 'ecoin'
  | 'ecoin_payment'
  | 'groups'
  | 'earn'
  | 'airtime'
  | 'data'
  | 'support'
  | 'upgrade'
  | 'upgrade_payment'
  | 'verify_account'
  | 'watch_earn'
  | 'history'
  | 'invite'
  | 'more'
  | 'notifications'
  | 'help';

const BLOCK_MINING_DURATION_MS = 6000;

function generateBlockHash(): string {
  const chars = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < 10; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const NIGERIAN_BANKS = [
  'Access Bank',
  'Citibank Nigeria',
  'Ecobank Nigeria',
  'Fidelity Bank',
  'First Bank of Nigeria',
  'First City Monument Bank (FCMB)',
  'Globus Bank',
  'Guaranty Trust Bank (GTBank)',
  'Heritage Bank',
  'Keystone Bank',
  'Kuda Bank',
  'Moniepoint MFB',
  'OPay',
  'PalmPay',
  'Polaris Bank',
  'Providus Bank',
  'Stanbic IBTC Bank',
  'Standard Chartered Bank',
  'Sterling Bank',
  'SunTrust Bank',
  'Titan Trust Bank',
  'Union Bank of Nigeria',
  'United Bank for Africa (UBA)',
  'Unity Bank',
  'Wema Bank',
  'Zenith Bank',
];

interface WithdrawalTestimonyItem {
  id: string;
  userName: string;
  location: string;
  type: 'withdrawal' | 'ecoin';
  amount?: number;
  ecoinPlan?: 'standard' | 'pro';
  bankOrLabel: string;
  quote: string;
}

const WITHDRAWAL_DAY_TESTIMONIES: WithdrawalTestimonyItem[] = [
  {
    id: 'test-1',
    userName: 'Chidinma Okafor',
    location: 'Lagos',
    type: 'withdrawal',
    amount: 185000,
    bankOrLabel: 'OPay',
    quote: 'Just withdrew ₦185,000 into my OPay account! Alert dropped fast today.',
  },
  {
    id: 'test-2',
    userName: 'Ibrahim Musa',
    location: 'Abuja',
    type: 'ecoin',
    ecoinPlan: 'standard',
    bankOrLabel: 'Standard Ecoin',
    quote: 'Bought my Standard Ecoin code and got approved in minutes — ready to cash out!',
  },
  {
    id: 'test-3',
    userName: 'Tunde Adeyemi',
    location: 'Ibadan',
    type: 'withdrawal',
    amount: 320500,
    bankOrLabel: 'GTBank',
    quote: 'EverMore payout day never disappoints! ₦320,500 received in my GTBank.',
  },
  {
    id: 'test-4',
    userName: 'Blessing Eze',
    location: 'Port Harcourt',
    type: 'ecoin',
    ecoinPlan: 'pro',
    bankOrLabel: 'VIP Unlimited Ecoin',
    quote: 'Just purchased VIP Unlimited Ecoin for priority withdrawal today!',
  },
  {
    id: 'test-5',
    userName: 'Sadiq Bello',
    location: 'Kano',
    type: 'withdrawal',
    amount: 142000,
    bankOrLabel: 'Moniepoint MFB',
    quote: 'Cashed out all my earnings today — ₦142,000 landed in Moniepoint ASAP.',
  },
  {
    id: 'test-6',
    userName: 'Funke Ogunleye',
    location: 'Abeokuta',
    type: 'ecoin',
    ecoinPlan: 'standard',
    bankOrLabel: 'Standard Ecoin',
    quote: 'Got my Ecoin withdrawal code approved right away so I can withdraw today.',
  },
  {
    id: 'test-7',
    userName: 'Emeka Nwosu',
    location: 'Enugu',
    type: 'withdrawal',
    amount: 475000,
    bankOrLabel: 'Zenith Bank',
    quote: 'Withdrew ₦475,000 straight to Zenith Bank! Keep earning daily on EverMore.',
  },
  {
    id: 'test-8',
    userName: 'Amina Yusuf',
    location: 'Kaduna',
    type: 'withdrawal',
    amount: 215000,
    bankOrLabel: 'Kuda Bank',
    quote: 'My Kuda alert of ₦215,000 just entered! Withdraw while today’s window is live.',
  },
  {
    id: 'test-9',
    userName: 'Samuel Olawale',
    location: 'Benin City',
    type: 'ecoin',
    ecoinPlan: 'pro',
    bankOrLabel: 'VIP Unlimited Ecoin',
    quote: 'Unlocked VIP Unlimited Ecoin today — smooth approval and instant withdrawal!',
  },
  {
    id: 'test-10',
    userName: 'Grace Danjuma',
    location: 'Jos',
    type: 'withdrawal',
    amount: 268000,
    bankOrLabel: 'Access Bank',
    quote: '₦268,000 withdrawn successfully to Access Bank! Thank you EverMore.',
  },
];

const TESTIMONY_POPUP_INTERVAL_MS = 120_000; // Every 2 minutes
const TESTIMONY_POPUP_VISIBLE_MS = 9_500;

function createTransactionEntry(
  title: string,
  amount: number,
  type: 'credit' | 'debit',
  meta?: Partial<Omit<TransactionEntry, 'id' | 'title' | 'amount' | 'type' | 'date'>>
): TransactionEntry {
  const nowMs = Date.now();
  const rand = Math.floor(100 + Math.random() * 900);
  return {
    id: `tx-${nowMs}-${rand}`,
    reference: `EMR-${String(nowMs).slice(-6)}${String(rand).slice(0, 2)}`,
    status: 'Successful',
    title,
    amount,
    type,
    date: new Date().toLocaleString('en-NG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    ...meta,
  };
}

function getReceiptReference(tx: TransactionEntry): string {
  if (tx.reference && tx.reference.trim()) return tx.reference.trim().toUpperCase();
  const digits = tx.id.replace(/\D/g, '');
  if (digits.length >= 8) return `EMR-${digits.slice(-8)}`;
  const clean = tx.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `EMR-${(clean || '00000001').slice(-8).padStart(8, '0')}`;
}

function inferTransactionCategory(tx: TransactionEntry): string {
  if (tx.category && tx.category.trim()) return tx.category.trim();
  const t = tx.title.toLowerCase();
  if (t.includes('withdraw')) return 'Bank Withdrawal';
  if (t.includes('block mined') || t.includes('mining')) return 'Block Mining Reward';
  if (t.includes('daily') || t.includes('check-in')) return 'Daily Check-in Bonus';
  if (t.includes('ai training')) return 'AI Model Training Reward';
  if (t.includes('referral') || t.includes('invite')) return 'Referral Bonus';
  if (t.includes('watch') || t.includes('video')) return 'Watch to Earn Reward';
  if (t.includes('airtime')) return 'Airtime Top-Up';
  if (t.includes('data')) return 'Mobile Data Purchase';
  return tx.type === 'credit' ? 'Wallet Credit' : 'Wallet Debit';
}

function normalizeChannelUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  darkMode,
  onToggleDarkMode,
  onLogout,
  onOpenAdminDashboard,
}) => {
  const initialCachedWallet = loadCachedWallet(user.uid);
  const [subPage, setSubPage] = useState<SubPageType>('home');
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState(false);
  const [showKeyPrompt, setShowKeyPrompt] = useState(false);
  const [accessKeyInput, setAccessKeyInput] = useState('');
  const [accessKeyError, setAccessKeyError] = useState('');
  const [isVerifyingAccessKey, setIsVerifyingAccessKey] = useState(false);
  const [balance, setBalance] = useState<number>(
    initialCachedWallet?.balance ?? user.balance ?? 0
  );
  const [displayBalance, setDisplayBalance] = useState<number>(
    initialCachedWallet?.balance ?? user.balance ?? 0
  );
  const [balanceDelta, setBalanceDelta] = useState<number | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);
  const [nextClaimCountdown, setNextClaimCountdown] = useState<string>('');
  const [currencyView, setCurrencyView] = useState<'NGN' | 'ECOIN'>('NGN');
  const [hideBalance, setHideBalance] = useState(false);
  const [invitesCount, setInvitesCount] = useState(
    initialCachedWallet?.invitesCount ?? 0
  );
  const [referralCode, setReferralCode] = useState<string>(
    () => initialCachedWallet?.referralCode || generateReferralCode(user.uid)
  );
  const [checkInCount, setCheckInCount] = useState(
    initialCachedWallet?.checkInCount ?? 0
  );
  const [earnedTotal, setEarnedTotal] = useState(
    initialCachedWallet?.earnedTotal ?? 0
  );

  // Purchased Ecoin withdrawal codes owned by this user
  const [purchasedCodes, setPurchasedCodes] = useState<string[]>(
    initialCachedWallet?.purchasedCodes ?? []
  );
  const [unseenApprovedCodes, setUnseenApprovedCodes] = useState<string[]>(
    initialCachedWallet?.unseenApprovedCodes ?? []
  );
  const [transactions, setTransactions] = useState<TransactionEntry[]>(
    initialCachedWallet?.transactions ?? []
  );
  const [watchedVideoIds, setWatchedVideoIds] = useState<string[]>(
    initialCachedWallet?.watchedVideoIds ?? []
  );
  const [accountTier, setAccountTier] = useState<AccountTier>(
    initialCachedWallet?.accountTier ?? 'Starter'
  );
  const [isAccountVerified, setIsAccountVerified] = useState<boolean>(
    Boolean(initialCachedWallet?.isAccountVerified)
  );
  const [activeWatchVideo, setActiveWatchVideo] = useState<{
    id: string;
    title: string;
    reward: number;
  } | null>(null);
  const [watchSecondsLeft, setWatchSecondsLeft] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedReceiptTx, setSelectedReceiptTx] = useState<TransactionEntry | null>(null);
  const [transferSuccessPopup, setTransferSuccessPopup] = useState<{
    heading: string;
    subtitle: string;
    amount: number;
    recipientLabel: string;
    recipientDetail: string;
    note?: string;
    transaction: TransactionEntry;
  } | null>(null);
  const [transferProcessingPopup, setTransferProcessingPopup] = useState<{
    amount: number;
    recipientLabel: string;
    recipientDetail: string;
    ecoinCode: string;
    isUnlimited: boolean;
    expiresAt: number;
    transaction: TransactionEntry;
  } | null>(null);
  const [verificationNow, setVerificationNow] = useState<number>(() => Date.now());
  const processingExpiredIdsRef = useRef<Set<string>>(new Set());

  // Daily Block Mining State (persisted per user/day across reloads)
  const blocksMinedStorageKey = `evermore_blocks_mined_${user.uid}_${getLocalDateKey()}`;
  const [blocksMinedToday, setBlocksMinedToday] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const raw = window.localStorage.getItem(
        `evermore_blocks_mined_${user.uid}_${getLocalDateKey()}`
      );
      const parsed = raw ? Number(raw) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
    } catch {
      return 0;
    }
  });
  const [isMiningBlock, setIsMiningBlock] = useState(false);
  const [blockProgress, setBlockProgress] = useState(0);
  const [miningHash, setMiningHash] = useState<string>('0x8add161170');
  const [miningHashRate, setMiningHashRate] = useState<string>('2.67');
  const [isCreditingBlock, setIsCreditingBlock] = useState(false);
  const miningIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const latestWalletStateRef = useRef({
    balance,
    earnedTotal,
    transactions,
    blocksMinedToday,
  });
  latestWalletStateRef.current = {
    balance,
    earnedTotal,
    transactions,
    blocksMinedToday,
  };

  // VIP AI Training State (2-minute automated training session for Gold VIP & higher)
  const hasAiTrainingAccess = ACCOUNT_TIER_RANK[accountTier] >= ACCOUNT_TIER_RANK['Gold VIP'];
  const AI_TRAINING_REWARD = TIER_MINING_CONFIG[accountTier].aiTrainingReward || 8500;
  const AI_TRAINING_DURATION_SECS = 120;
  const aiTrainingSessionKey = `evermore_ai_training_active_${user.uid}`;
  const aiTrainingClaimedKey = `evermore_ai_training_claimed_${user.uid}_${getLocalDateKey()}`;
  const [activeAiTraining, setActiveAiTraining] = useState<{
    startedAt: number;
    endsAt: number;
    durationSeconds: number;
    reward: number;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(`evermore_ai_training_active_${user.uid}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        startedAt: number;
        endsAt: number;
        durationSeconds: number;
        reward: number;
      };
      if (parsed && typeof parsed.endsAt === 'number') return parsed;
      return null;
    } catch {
      return null;
    }
  });
  const [aiTrainingNow, setAiTrainingNow] = useState<number>(() => Date.now());
  const [aiTrainingClaimedToday, setAiTrainingClaimedToday] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return (
        window.localStorage.getItem(
          `evermore_ai_training_claimed_${user.uid}_${getLocalDateKey()}`
        ) === 'true'
      );
    } catch {
      return false;
    }
  });
  const [isClaimingAiTraining, setIsClaimingAiTraining] = useState(false);

  // Withdraw Page Form State (Account Number -> Select Bank -> Account Name -> Ecoin Code)
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState('');
  const [withdrawBank, setWithdrawBank] = useState('');
  const [withdrawAccountName, setWithdrawAccountName] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawEcoinCode, setWithdrawEcoinCode] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [unlimitedApprovedCodes, setUnlimitedApprovedCodes] = useState<string[]>([]);
  const [consumedSingleUseCodes, setConsumedSingleUseCodes] = useState<string[]>(() =>
    loadConsumedSingleUseEcoins(user.uid)
  );

  // Buy Ecoin & Payment Proof State
  const [companyBank, setCompanyBank] = useState<CompanyBankDetails>(DEFAULT_COMPANY_BANK);
  const [ecoinPrices, setEcoinPrices] = useState<EcoinPrices>(DEFAULT_ECOIN_PRICES);
  const [communityLinks, setCommunityLinks] = useState<CommunityLinks>(DEFAULT_COMMUNITY_LINKS);
  const [selectedEcoinPlan, setSelectedEcoinPlan] = useState<'standard' | 'pro'>('standard');
  const [isLoadingPaymentPage, setIsLoadingPaymentPage] = useState(false);
  const [paymentProofFile, setPaymentProofFile] = useState<string | null>(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState<string | undefined>(undefined);
  const [paymentProofLocalUrl, setPaymentProofLocalUrl] = useState<string | null>(null);
  const [paymentProofMeta, setPaymentProofMeta] = useState<{
    size: number;
    isPdf: boolean;
  } | null>(null);
  const ecoinFileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [paymentApprovalStatus, setPaymentApprovalStatus] = useState<
    'idle' | 'pending' | 'approved' | 'declined'
  >('idle');
  const [newlyGeneratedCode, setNewlyGeneratedCode] = useState<string | null>(null);
  const [lastClaimDate, setLastClaimDate] = useState<string | null>(
    initialCachedWallet?.lastClaimDate ?? null
  );

  // Upgrade Plan Payment & Approval State
  const [selectedUpgradePlan, setSelectedUpgradePlan] = useState<{
    tier: UpgradeTier;
    fee: number;
  }>({ tier: 'Silver', fee: 25000 });
  const [isLoadingUpgradePayment, setIsLoadingUpgradePayment] = useState(false);
  const [upgradeProofFile, setUpgradeProofFile] = useState<string | null>(null);
  const [upgradeProofPreview, setUpgradeProofPreview] = useState<string | undefined>(undefined);
  const [upgradeProofLocalUrl, setUpgradeProofLocalUrl] = useState<string | null>(null);
  const [upgradeProofMeta, setUpgradeProofMeta] = useState<{
    size: number;
    isPdf: boolean;
  } | null>(null);
  const upgradeFileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeUpgradeSubId, setActiveUpgradeSubId] = useState<string | null>(null);
  const [upgradeApprovalStatus, setUpgradeApprovalStatus] = useState<
    'idle' | 'pending' | 'approved' | 'declined'
  >('idle');

  // Account Verification Payment (₦12,600) & Approval State
  const [isLoadingVerificationPayment, setIsLoadingVerificationPayment] = useState(false);
  const [verificationProofFile, setVerificationProofFile] = useState<string | null>(null);
  const [verificationProofPreview, setVerificationProofPreview] = useState<string | undefined>(
    undefined
  );
  const [verificationProofLocalUrl, setVerificationProofLocalUrl] = useState<string | null>(null);
  const [verificationProofMeta, setVerificationProofMeta] = useState<{
    size: number;
    isPdf: boolean;
  } | null>(null);
  const verificationFileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeVerificationSubId, setActiveVerificationSubId] = useState<string | null>(null);
  const [verificationApprovalStatus, setVerificationApprovalStatus] = useState<
    'idle' | 'pending' | 'approved' | 'declined'
  >('idle');
  const [pendingVerificationSub, setPendingVerificationSub] =
    useState<VerificationSubmission | null>(null);

  useEffect(() => {
    return () => {
      if (paymentProofLocalUrl) URL.revokeObjectURL(paymentProofLocalUrl);
    };
  }, [paymentProofLocalUrl]);

  useEffect(() => {
    return () => {
      if (upgradeProofLocalUrl) URL.revokeObjectURL(upgradeProofLocalUrl);
    };
  }, [upgradeProofLocalUrl]);

  useEffect(() => {
    return () => {
      if (verificationProofLocalUrl) URL.revokeObjectURL(verificationProofLocalUrl);
    };
  }, [verificationProofLocalUrl]);

  // Pending upload locks, ban status, and online connectivity state
  const [pendingEcoinSub, setPendingEcoinSub] = useState<EcoinSubmission | null>(null);
  const [pendingUpgradeSub, setPendingUpgradeSub] = useState<UpgradeSubmission | null>(null);
  const [isBanned, setIsBanned] = useState<boolean>(Boolean(initialCachedWallet?.isBanned));
  const [bannedReason, setBannedReason] = useState<string | null>(
    initialCachedWallet?.bannedReason ?? null
  );
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const isOnlineRef = useRef<boolean>(isOnline);
  isOnlineRef.current = isOnline;

  // Utility / Service Pages Form State
  const [serviceNetwork, setServiceNetwork] = useState('MTN');
  const [servicePhone, setServicePhone] = useState('');
  const [serviceAmount, setServiceAmount] = useState('');
  const [serviceStatus, setServiceStatus] = useState<string | null>(null);
  const [supportMessage, setSupportMessage] = useState('');
  const [supportImageUrl, setSupportImageUrl] = useState<string | null>(null);
  const [supportImageName, setSupportImageName] = useState<string | null>(null);
  const [isCompressingSupportImage, setIsCompressingSupportImage] = useState(false);
  const [supportLightboxUrl, setSupportLightboxUrl] = useState<string | null>(null);
  const [supportThread, setSupportThread] = useState<SupportThread | null>(null);
  const [isSendingSupport, setIsSendingSupport] = useState(false);
  const supportLastReadStorageKey = `evermore_support_last_read_${user.uid}`;
  const [lastSeenSupportAdminAt, setLastSeenSupportAdminAt] = useState<string>(() => {
    try {
      return localStorage.getItem(`evermore_support_last_read_${user.uid}`) || '';
    } catch {
      return '';
    }
  });
  const [adminNotifications, setAdminNotifications] = useState<AppNotification[]>([]);
  const notifLastReadStorageKey = `evermore_notif_last_read_${user.uid}`;
  const [lastSeenNotificationAt, setLastSeenNotificationAt] = useState<string>(() => {
    try {
      return localStorage.getItem(`evermore_notif_last_read_${user.uid}`) || '';
    } catch {
      return '';
    }
  });
  const prevLatestNotifIdRef = useRef<string | null>(null);
  const supportChatEndRef = useRef<HTMLDivElement | null>(null);
  const supportFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      setLastSeenSupportAdminAt(localStorage.getItem(supportLastReadStorageKey) || '');
      setLastSeenNotificationAt(localStorage.getItem(notifLastReadStorageKey) || '');
    } catch {
      setLastSeenSupportAdminAt('');
      setLastSeenNotificationAt('');
    }
  }, [supportLastReadStorageKey, notifLastReadStorageKey]);

  // Track browser online / offline status
  useEffect(() => {
    const handleOnline = () => {
      isOnlineRef.current = true;
      setIsOnline(true);
    };
    const handleOffline = () => {
      isOnlineRef.current = false;
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Real-time Supabase subscriptions for user wallet, pending uploads, company bank, community links, and support chat
  useEffect(() => {
    const unsubWallet = subscribeUserWallet(user.uid, (wallet) => {
      setBalance(wallet.balance);
      setInvitesCount(wallet.invitesCount);
      setReferralCode(wallet.referralCode || generateReferralCode(user.uid));
      setCheckInCount(wallet.checkInCount);
      setEarnedTotal(wallet.earnedTotal);
      setPurchasedCodes(wallet.purchasedCodes);
      setUnseenApprovedCodes(wallet.unseenApprovedCodes);
      setLastClaimDate(wallet.lastClaimDate);
      setTransactions(wallet.transactions);
      setWatchedVideoIds(wallet.watchedVideoIds);
      setAccountTier(wallet.accountTier);
      setIsAccountVerified(Boolean(wallet.isAccountVerified));
      setIsBanned(Boolean(wallet.isBanned));
      setBannedReason(wallet.bannedReason ?? null);
      saveCachedWallet(wallet);
      saveCachedSession({
        uid: wallet.uid,
        name: wallet.name,
        email: wallet.email,
        balance: wallet.balance,
        createdAt: wallet.createdAt,
      });
    });

    const unsubPendingEcoin = subscribeUserPendingEcoinSubmission(user.uid, (pending) => {
      setPendingEcoinSub(pending);
      if (pending) {
        setActiveSubmissionId(pending.id);
        setPaymentProofFile(pending.receiptName);
        setSelectedEcoinPlan(pending.plan);
      }
    });

    const unsubPendingUpgrade = subscribeUserPendingUpgradeSubmission(user.uid, (pending) => {
      setPendingUpgradeSub(pending);
      if (pending) {
        setActiveUpgradeSubId(pending.id);
        setUpgradeProofFile(pending.receiptName);
        setSelectedUpgradePlan({ tier: pending.tier, fee: pending.amount });
      }
    });

    const unsubPendingVerification = subscribeUserPendingVerificationSubmission(
      user.uid,
      (pending) => {
        setPendingVerificationSub(pending);
        if (pending) {
          setActiveVerificationSubId(pending.id);
          setVerificationProofFile(pending.receiptName);
          setVerificationApprovalStatus('pending');
        }
      }
    );

    const unsubBank = subscribeCompanyBankDetails((details) => {
      setCompanyBank(details);
    });

    const unsubPrices = subscribeEcoinPrices((prices) => {
      setEcoinPrices(prices);
    });

    const unsubLinks = subscribeCommunityLinks((links) => {
      setCommunityLinks(links);
    });

    const unsubSupport = subscribeUserSupportThread(user.uid, (thread) => {
      setSupportThread(thread);
    });

    const unsubNotifications = subscribeUserNotifications(user.uid, (items) => {
      setAdminNotifications(items);
    });

    const unsubUnlimitedEcoins = subscribeUserUnlimitedEcoinCodes(user.uid, (codes) => {
      setUnlimitedApprovedCodes(codes);
    });

    setConsumedSingleUseCodes(loadConsumedSingleUseEcoins(user.uid));

    return () => {
      unsubWallet();
      unsubPendingEcoin();
      unsubPendingUpgrade();
      unsubPendingVerification();
      unsubBank();
      unsubPrices();
      unsubLinks();
      unsubSupport();
      unsubNotifications();
      unsubUnlimitedEcoins();
    };
  }, [user.uid]);

  // Smooth animated balance count-up/down using requestAnimationFrame
  const prevBalanceRef = useRef<number>(displayBalance);
  useEffect(() => {
    const startVal = prevBalanceRef.current;
    const endVal = balance;
    if (startVal === endVal) return;

    const diff = endVal - startVal;
    const duration = 550;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(startVal + diff * eased);
      setDisplayBalance(current);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevBalanceRef.current = endVal;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      prevBalanceRef.current = endVal;
    };
  }, [balance]);

  // Live countdown to next local midnight bonus
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 0);
      const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
      const hrs = String(Math.floor(diffMs / 3600000)).padStart(2, '0');
      const mins = String(Math.floor((diffMs % 3600000) / 60000)).padStart(2, '0');
      const secs = String(Math.floor((diffMs % 60000) / 1000)).padStart(2, '0');
      setNextClaimCountdown(`${hrs}:${mins}:${secs}`);
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (subPage === 'support' || subPage === 'help') {
      supportChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [subPage, supportThread?.messages.length]);

  const firstName = user.name.trim().split(/\s+/)[0] || 'User';
  const greetingText = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const walletFallbackProfile = {
    name: user.name,
    email: user.email,
    accountTier,
    createdAt: user.createdAt,
    referralCode,
  };

  const persistLocalWalletSnapshot = (overrides: {
    balance?: number;
    invitesCount?: number;
    checkInCount?: number;
    earnedTotal?: number;
    purchasedCodes?: string[];
    unseenApprovedCodes?: string[];
    lastClaimDate?: string | null;
    transactions?: TransactionEntry[];
    watchedVideoIds?: string[];
    accountTier?: AccountTier;
    isAccountVerified?: boolean;
  }) => {
    const nextBalance = overrides.balance ?? balance;
    saveCachedWallet({
      uid: user.uid,
      name: user.name,
      email: user.email,
      balance: nextBalance,
      invitesCount: overrides.invitesCount ?? invitesCount,
      checkInCount: overrides.checkInCount ?? checkInCount,
      earnedTotal: overrides.earnedTotal ?? earnedTotal,
      purchasedCodes: overrides.purchasedCodes ?? purchasedCodes,
      unseenApprovedCodes: overrides.unseenApprovedCodes ?? unseenApprovedCodes,
      lastClaimDate:
        overrides.lastClaimDate !== undefined ? overrides.lastClaimDate : lastClaimDate,
      transactions: overrides.transactions ?? transactions,
      watchedVideoIds: overrides.watchedVideoIds ?? watchedVideoIds,
      accountTier: overrides.accountTier ?? accountTier,
      referralCode,
      referredBy: null,
      isBanned,
      bannedReason,
      isAccountVerified:
        overrides.isAccountVerified !== undefined
          ? overrides.isAccountVerified
          : isAccountVerified,
      createdAt: user.createdAt,
    });
    saveCachedSession({
      uid: user.uid,
      name: user.name,
      email: user.email,
      balance: nextBalance,
      createdAt: user.createdAt,
    });
  };

  const subPageRef = useRef<SubPageType>(subPage);
  const isLeftDrawerOpenRef = useRef<boolean>(isLeftDrawerOpen);
  const showKeyPromptRef = useRef<boolean>(showKeyPrompt);
  subPageRef.current = subPage;
  isLeftDrawerOpenRef.current = isLeftDrawerOpen;
  showKeyPromptRef.current = showKeyPrompt;

  // Ensure phone/browser Back button always returns to Dashboard home from any opened page or drawer
  useEffect(() => {
    try {
      const currentState = window.history.state as { evermoreNav?: boolean; subPage?: string } | null;
      if (!currentState?.evermoreNav) {
        window.history.replaceState({ evermoreNav: true, subPage: 'home' }, '');
      }
    } catch {
      // ignore history errors
    }

    const handlePopState = () => {
      if (showKeyPromptRef.current) {
        setShowKeyPrompt(false);
      }
      if (isLeftDrawerOpenRef.current) {
        setIsLeftDrawerOpen(false);
      }
      if (subPageRef.current !== 'home') {
        setWithdrawError('');
        setWithdrawSuccess('');
        setServiceStatus(null);
        setSubPage('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openLeftDrawer = () => {
    if (!isLeftDrawerOpenRef.current && subPageRef.current === 'home') {
      try {
        const currentState = window.history.state as { overlay?: string } | null;
        if (currentState?.overlay !== 'drawer') {
          window.history.pushState({ evermoreNav: true, subPage: 'home', overlay: 'drawer' }, '');
        }
      } catch {
        // ignore history errors
      }
    }
    setIsLeftDrawerOpen(true);
  };

  const closeLeftDrawer = () => {
    setIsLeftDrawerOpen(false);
    try {
      const currentState = window.history.state as { overlay?: string } | null;
      if (currentState?.overlay === 'drawer') {
        window.history.back();
      }
    } catch {
      // ignore history errors
    }
  };

  const isOnlineOnlyPage = (p: SubPageType) =>
    p === 'ecoin' ||
    p === 'ecoin_payment' ||
    p === 'upgrade' ||
    p === 'upgrade_payment' ||
    p === 'verify_account';

  // Kick user back to Dashboard home if connection drops while on Ecoin, Upgrade, or Verification pages
  useEffect(() => {
    if (!isOnline && isOnlineOnlyPage(subPage)) {
      setSubPage('home');
      setToastMessage('You are offline. Payment and Verification pages require an internet connection.');
    }
  }, [isOnline, subPage]);

  // Keep open Transaction Receipt modal synced live if admin approves or a pending withdrawal updates
  useEffect(() => {
    if (!selectedReceiptTx) return;
    const updated = transactions.find((item) => item.id === selectedReceiptTx.id);
    if (
      updated &&
      (updated.status !== selectedReceiptTx.status ||
        updated.failureReason !== selectedReceiptTx.failureReason)
    ) {
      setSelectedReceiptTx(updated);
    }
  }, [transactions, selectedReceiptTx]);

  // Live 1-second timer for pending withdrawal verification countdowns
  const pendingVerificationWithdrawals = transactions.filter(
    (tx) => tx.status === 'Pending' && typeof tx.verificationExpiresAt === 'number'
  );
  const hasActivePendingWithdrawals =
    pendingVerificationWithdrawals.length > 0 || Boolean(transferProcessingPopup);

  useEffect(() => {
    if (!hasActivePendingWithdrawals) return;
    setVerificationNow(Date.now());
    const id = window.setInterval(() => {
      setVerificationNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasActivePendingWithdrawals]);

  // Automatically fail & refund pending withdrawals if 20-minute verification window expires
  // (Single-use Ecoin code stays permanently consumed/gone; pauses while an uploaded receipt awaits admin review)
  useEffect(() => {
    if (isAccountVerified) return;
    if (pendingVerificationSub || verificationApprovalStatus === 'pending') return;

    const expired = transactions.filter(
      (tx) =>
        tx.status === 'Pending' &&
        typeof tx.verificationExpiresAt === 'number' &&
        verificationNow >= tx.verificationExpiresAt &&
        !processingExpiredIdsRef.current.has(tx.id)
    );
    if (expired.length === 0) return;

    const expiredIds = new Set(expired.map((tx) => tx.id));
    expired.forEach((tx) => processingExpiredIdsRef.current.add(tx.id));

    const refundTotal = expired.reduce((sum, tx) => sum + tx.amount, 0);
    const refundEntries: TransactionEntry[] = expired.map((tx) =>
      createTransactionEntry('Withdrawal Refund (Verification Expired)', tx.amount, 'credit', {
        category: 'Withdrawal Refund',
        status: 'Successful',
        bankName: tx.bankName,
        accountNumber: tx.accountNumber,
        accountName: tx.accountName,
      })
    );

    const updatedExisting: TransactionEntry[] = transactions.map((tx) => {
      if (!expiredIds.has(tx.id)) return tx;
      const { verificationExpiresAt: _dropExpiry, ...rest } = tx;
      return {
        ...rest,
        status: 'Failed' as const,
        failureReason:
          'Account verification was not completed within 20 minutes. Amount has been refunded to your balance; the Ecoin code used is gone.',
      };
    });

    const nextTransactions = [...refundEntries, ...updatedExisting].slice(0, 50);
    const nextBalance = balance + refundTotal;

    setBalance(nextBalance);
    setTransactions(nextTransactions);
    persistLocalWalletSnapshot({
      balance: nextBalance,
      transactions: nextTransactions,
    });

    if (
      transferProcessingPopup &&
      expiredIds.has(transferProcessingPopup.transaction.id)
    ) {
      setTransferProcessingPopup(null);
    }

    showToast(
      `Verification expired (20 mins). Withdrawal failed, ₦${refundTotal.toLocaleString('en-NG')} refunded to your balance, and the Ecoin code used is gone.`
    );

    void updateUserWallet(
      user.uid,
      {
        balance: nextBalance,
        transactions: nextTransactions,
      },
      walletFallbackProfile
    ).catch(() => {
      // Local cache already preserved; will sync on next update
    });
  }, [
    verificationNow,
    transactions,
    isAccountVerified,
    pendingVerificationSub,
    verificationApprovalStatus,
    balance,
    transferProcessingPopup,
    user.uid,
  ]);

  // Auto-refresh Ecoin / Upgrade / Verification status if admin approves or declines while user is on the waiting screen
  useEffect(() => {
    if (
      subPage === 'ecoin_payment' &&
      paymentApprovalStatus === 'pending' &&
      !pendingEcoinSub &&
      activeSubmissionId
    ) {
      void getEcoinSubmissionById(activeSubmissionId).then((match) => {
        if (!match) return;
        if (match.status === 'approved' && match.ecoinCode) {
          setNewlyGeneratedCode(match.ecoinCode);
          setPaymentApprovalStatus('approved');
        } else if (match.status === 'declined') {
          setPaymentApprovalStatus('declined');
        }
      });
    }
  }, [subPage, paymentApprovalStatus, pendingEcoinSub, activeSubmissionId]);

  useEffect(() => {
    if (
      subPage === 'upgrade_payment' &&
      upgradeApprovalStatus === 'pending' &&
      !pendingUpgradeSub &&
      activeUpgradeSubId
    ) {
      void getUpgradeSubmissionById(activeUpgradeSubId).then((match) => {
        if (!match) return;
        if (match.status === 'approved') {
          setAccountTier(match.tier);
          setUpgradeApprovalStatus('approved');
        } else if (match.status === 'declined') {
          setUpgradeApprovalStatus('declined');
        }
      });
    }
  }, [subPage, upgradeApprovalStatus, pendingUpgradeSub, activeUpgradeSubId]);

  useEffect(() => {
    if (subPage === 'verify_account' && isAccountVerified && verificationApprovalStatus !== 'approved') {
      setVerificationApprovalStatus('approved');
      return;
    }
    if (
      subPage === 'verify_account' &&
      verificationApprovalStatus === 'pending' &&
      !pendingVerificationSub &&
      activeVerificationSubId
    ) {
      void getVerificationSubmissionById(activeVerificationSubId).then((match) => {
        if (!match) return;
        if (match.status === 'approved') {
          setIsAccountVerified(true);
          setVerificationApprovalStatus('approved');
        } else if (match.status === 'declined') {
          setVerificationApprovalStatus('declined');
        }
      });
    }
  }, [
    subPage,
    isAccountVerified,
    verificationApprovalStatus,
    pendingVerificationSub,
    activeVerificationSubId,
  ]);

  const navigateTo = (page: SubPageType) => {
    if (!isOnlineRef.current && isOnlineOnlyPage(page)) {
      showToast('You are offline. Connect to the internet to open Ecoin or Upgrade pages.');
      return;
    }

    setWithdrawError('');
    setWithdrawSuccess('');
    setServiceStatus(null);

    if (page === 'home') {
      if (subPageRef.current !== 'home') {
        try {
          const currentState = window.history.state as {
            evermoreNav?: boolean;
            subPage?: string;
          } | null;
          if (currentState?.evermoreNav && currentState.subPage && currentState.subPage !== 'home') {
            window.history.back();
            return;
          }
        } catch {
          // fallback below
        }
        setSubPage('home');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      const currentState = window.history.state as {
        evermoreNav?: boolean;
        subPage?: string;
        overlay?: string;
      } | null;
      if (subPageRef.current === 'home' && currentState?.overlay !== 'drawer') {
        window.history.pushState({ evermoreNav: true, subPage: page }, '');
      } else {
        window.history.replaceState({ evermoreNav: true, subPage: page }, '');
      }
    } catch {
      // ignore history errors
    }

    setSubPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const todayKey = getLocalDateKey();
  const alreadyClaimedToday = lastClaimDate === todayKey;
  const requiresUpgradeToEarn =
    accountTier === 'Starter' && balance >= EARNING_UPGRADE_CAP;

  const promptUpgradeForEarning = () => {
    showToast(
      `Your balance has reached ₦${EARNING_UPGRADE_CAP.toLocaleString('en-NG')}. Upgrade your account to continue earning.`
    );
    navigateTo('upgrade');
  };

  const handleDailyClaim = async () => {
    if (isClaiming) return;
    if (requiresUpgradeToEarn) {
      promptUpgradeForEarning();
      return;
    }
    if (alreadyClaimedToday) {
      showToast("You've already claimed today's ₦450 bonus. Come back tomorrow!");
      return;
    }

    const reward = 450;
    const prevState = {
      balance,
      checkInCount,
      earnedTotal,
      lastClaimDate,
      transactions,
    };
    const nextBalance = balance + reward;
    const nextCheckIn = checkInCount + 1;
    const nextEarned = earnedTotal + reward;
    const entry = createTransactionEntry('Daily Check-in Bonus', reward, 'credit');
    const nextTransactions = [entry, ...transactions].slice(0, 50);

    setIsClaiming(true);
    try {
      await updateUserWallet(
        user.uid,
        {
          balance: nextBalance,
          checkInCount: nextCheckIn,
          earnedTotal: nextEarned,
          lastClaimDate: todayKey,
          transactions: nextTransactions,
        },
        walletFallbackProfile
      );

      setBalance(nextBalance);
      setCheckInCount(nextCheckIn);
      setEarnedTotal(nextEarned);
      setLastClaimDate(todayKey);
      setTransactions(nextTransactions);
      persistLocalWalletSnapshot({
        balance: nextBalance,
        checkInCount: nextCheckIn,
        earnedTotal: nextEarned,
        lastClaimDate: todayKey,
        transactions: nextTransactions,
      });
      setBalanceDelta(reward);
      setTimeout(() => setBalanceDelta(null), 2200);
      showToast('+₦450 daily bonus saved to your EverMore balance!');
    } catch (err) {
      setBalance(prevState.balance);
      setCheckInCount(prevState.checkInCount);
      setEarnedTotal(prevState.earnedTotal);
      setLastClaimDate(prevState.lastClaimDate);
      setTransactions(prevState.transactions);
      const errText = err instanceof Error ? err.message : '';
      if (errText.toLowerCase().includes('permission') || errText.toLowerCase().includes('row-level security')) {
        showToast('Save blocked by Supabase RLS policies. Please run the EverMore SQL setup.');
      } else {
        showToast('Could not save reward to Supabase. Check your connection and try again.');
      }
    } finally {
      setIsClaiming(false);
    }
  };

  // Tier-based Block Mining Config (Upgrading increases both daily blocks & reward per block)
  const miningTierConfig = TIER_MINING_CONFIG[accountTier];

  const remainingBlocksToday = Math.max(
    0,
    miningTierConfig.maxBlocksPerDay - blocksMinedToday
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(blocksMinedStorageKey);
      const parsed = raw ? Number(raw) : 0;
      setBlocksMinedToday(Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0);
    } catch {
      setBlocksMinedToday(0);
    }
  }, [blocksMinedStorageKey]);

  useEffect(() => {
    return () => {
      if (miningIntervalRef.current) {
        clearInterval(miningIntervalRef.current);
        miningIntervalRef.current = null;
      }
    };
  }, []);

  const formatCountdownMMSS = (totalSeconds: number) => {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const creditCompletedBlock = async (rewardAmount: number, maxBlocks: number) => {
    setIsCreditingBlock(true);
    const snapshot = latestWalletStateRef.current;
    const nextBlocksCount = Math.min(maxBlocks, snapshot.blocksMinedToday + 1);
    const nextBalance = snapshot.balance + rewardAmount;
    const nextEarned = snapshot.earnedTotal + rewardAmount;
    const entry = createTransactionEntry(
      `Block Mined (#${nextBlocksCount}/${maxBlocks})`,
      rewardAmount,
      'credit'
    );
    const nextTransactions = [entry, ...snapshot.transactions].slice(0, 50);

    try {
      await updateUserWallet(
        user.uid,
        {
          balance: nextBalance,
          earnedTotal: nextEarned,
          transactions: nextTransactions,
        },
        walletFallbackProfile
      );

      setBalance(nextBalance);
      setEarnedTotal(nextEarned);
      setTransactions(nextTransactions);
      setBlocksMinedToday(nextBlocksCount);
      persistLocalWalletSnapshot({
        balance: nextBalance,
        earnedTotal: nextEarned,
        transactions: nextTransactions,
      });
      try {
        window.localStorage.setItem(blocksMinedStorageKey, String(nextBlocksCount));
      } catch {
        // ignore storage errors
      }

      setBalanceDelta(rewardAmount);
      setTimeout(() => setBalanceDelta(null), 2200);
      showToast(
        `Block #${nextBlocksCount} mined! +₦${rewardAmount.toLocaleString('en-NG')} added to your balance.`
      );
    } catch (err) {
      const errText = err instanceof Error ? err.message : '';
      if (
        errText.toLowerCase().includes('permission') ||
        errText.toLowerCase().includes('row-level security')
      ) {
        showToast('Save blocked by Supabase RLS policies. Please run the EverMore SQL setup.');
      } else {
        showToast('Could not save mined block reward. Check your connection and try again.');
      }
    } finally {
      setIsCreditingBlock(false);
      setIsMiningBlock(false);
      setBlockProgress(0);
    }
  };

  const handleStartBlockMining = () => {
    if (requiresUpgradeToEarn) {
      promptUpgradeForEarning();
      return;
    }
    if (remainingBlocksToday <= 0) {
      showToast('Daily block limit reached! Upgrade to mine more blocks.');
      return;
    }
    if (isMiningBlock || isCreditingBlock) return;

    const rewardAmount = miningTierConfig.rewardPerBlock;
    const maxBlocks = miningTierConfig.maxBlocksPerDay;
    const baseRate = miningTierConfig.baseHashRate;
    const startedAt = Date.now();

    setIsMiningBlock(true);
    setBlockProgress(3);
    setMiningHash(generateBlockHash());
    setMiningHashRate(baseRate.toFixed(2));

    if (miningIntervalRef.current) {
      clearInterval(miningIntervalRef.current);
    }

    let tickCount = 0;
    miningIntervalRef.current = setInterval(() => {
      tickCount += 1;
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, Math.round((elapsed / BLOCK_MINING_DURATION_MS) * 100));
      setBlockProgress(Math.max(3, pct));

      if (tickCount % 3 === 0) {
        setMiningHash(generateBlockHash());
        const jitter = (Math.random() - 0.5) * 0.48;
        setMiningHashRate(Math.max(1.2, baseRate + jitter).toFixed(2));
      }

      if (elapsed >= BLOCK_MINING_DURATION_MS) {
        if (miningIntervalRef.current) {
          clearInterval(miningIntervalRef.current);
          miningIntervalRef.current = null;
        }
        setBlockProgress(100);
        void creditCompletedBlock(rewardAmount, maxBlocks);
      }
    }, 100);
  };

  // Live ticker for Gold VIP AI Training session
  useEffect(() => {
    if (!activeAiTraining) return;
    setAiTrainingNow(Date.now());
    const interval = setInterval(() => {
      setAiTrainingNow(Date.now());
    }, 500);
    return () => clearInterval(interval);
  }, [activeAiTraining]);

  const aiTrainingRemainingMs = activeAiTraining
    ? Math.max(0, activeAiTraining.endsAt - aiTrainingNow)
    : 0;
  const aiTrainingRemainingSecs = Math.ceil(aiTrainingRemainingMs / 1000);
  const aiTrainingTotalMs = activeAiTraining
    ? activeAiTraining.durationSeconds * 1000
    : AI_TRAINING_DURATION_SECS * 1000;
  const aiTrainingElapsedMs = activeAiTraining
    ? Math.min(aiTrainingTotalMs, Math.max(0, aiTrainingNow - activeAiTraining.startedAt))
    : 0;
  const aiTrainingProgress = activeAiTraining ? aiTrainingElapsedMs / aiTrainingTotalMs : 0;
  const isAiTrainingComplete = Boolean(activeAiTraining && aiTrainingRemainingMs <= 0);
  const liveAiTrainingReward = activeAiTraining
    ? isAiTrainingComplete
      ? activeAiTraining.reward
      : Math.floor(activeAiTraining.reward * aiTrainingProgress)
    : 0;

  const handleStartAiTraining = () => {
    if (!hasAiTrainingAccess) {
      showToast(
        'AI Training requires Gold VIP or a higher tier. Upgrade your account to start AI Training.'
      );
      navigateTo('upgrade');
      return;
    }
    if (activeAiTraining) {
      showToast('Your AI Training session is already in progress.');
      return;
    }
    if (aiTrainingClaimedToday) {
      showToast("You've already completed today's AI Training session. Come back tomorrow!");
      return;
    }
    const now = Date.now();
    const session = {
      startedAt: now,
      endsAt: now + AI_TRAINING_DURATION_SECS * 1000,
      durationSeconds: AI_TRAINING_DURATION_SECS,
      reward: AI_TRAINING_REWARD,
    };
    setActiveAiTraining(session);
    setAiTrainingNow(now);
    try {
      window.localStorage.setItem(aiTrainingSessionKey, JSON.stringify(session));
    } catch {
      // ignore storage errors
    }
    showToast(
      `AI Training started! Complete the 2-minute training cycle to claim ₦${AI_TRAINING_REWARD.toLocaleString('en-NG')}.`
    );
  };

  const handleClaimAiTrainingReward = async () => {
    if (!hasAiTrainingAccess) {
      showToast('AI Training requires Gold VIP or a higher tier.');
      navigateTo('upgrade');
      return;
    }
    if (!activeAiTraining || !isAiTrainingComplete || isClaimingAiTraining) return;

    const reward = activeAiTraining.reward;
    const nextBalance = balance + reward;
    const nextEarned = earnedTotal + reward;
    const entry = createTransactionEntry(`${accountTier} AI Training Reward`, reward, 'credit');
    const nextTransactions = [entry, ...transactions].slice(0, 50);

    setIsClaimingAiTraining(true);
    try {
      await updateUserWallet(
        user.uid,
        {
          balance: nextBalance,
          earnedTotal: nextEarned,
          transactions: nextTransactions,
        },
        walletFallbackProfile
      );

      setBalance(nextBalance);
      setEarnedTotal(nextEarned);
      setTransactions(nextTransactions);
      persistLocalWalletSnapshot({
        balance: nextBalance,
        earnedTotal: nextEarned,
        transactions: nextTransactions,
      });

      setAiTrainingClaimedToday(true);
      setActiveAiTraining(null);
      try {
        window.localStorage.removeItem(aiTrainingSessionKey);
        window.localStorage.setItem(aiTrainingClaimedKey, 'true');
      } catch {
        // ignore storage errors
      }

      setBalanceDelta(reward);
      setTimeout(() => setBalanceDelta(null), 2200);
      showToast(`+₦${reward.toLocaleString('en-NG')} ${accountTier} AI Training reward added!`);
    } catch (err) {
      const errText = err instanceof Error ? err.message : '';
      if (errText.toLowerCase().includes('permission') || errText.toLowerCase().includes('row-level security')) {
        showToast('Save blocked by Supabase RLS policies. Please run the EverMore SQL setup.');
      } else {
        showToast('Could not save AI Training reward. Please try again.');
      }
    } finally {
      setIsClaimingAiTraining(false);
    }
  };

  // Watch to Earn countdown timer
  useEffect(() => {
    if (!activeWatchVideo) return;
    if (requiresUpgradeToEarn) {
      setActiveWatchVideo(null);
      return;
    }
    if (watchSecondsLeft <= 0) {
      const completed = activeWatchVideo;
      setActiveWatchVideo(null);
      if (!watchedVideoIds.includes(completed.id)) {
        const nextWatched = [...watchedVideoIds, completed.id];
        const nextBalance = balance + completed.reward;
        const nextEarned = earnedTotal + completed.reward;
        const entry = createTransactionEntry(
          `Watch to Earn: ${completed.title}`,
          completed.reward,
          'credit'
        );
        const nextTransactions = [entry, ...transactions].slice(0, 50);

        void updateUserWallet(
          user.uid,
          {
            watchedVideoIds: nextWatched,
            balance: nextBalance,
            earnedTotal: nextEarned,
            transactions: nextTransactions,
          },
          walletFallbackProfile
        )
          .then(() => {
            setWatchedVideoIds(nextWatched);
            setBalance(nextBalance);
            setEarnedTotal(nextEarned);
            setTransactions(nextTransactions);
            persistLocalWalletSnapshot({
              watchedVideoIds: nextWatched,
              balance: nextBalance,
              earnedTotal: nextEarned,
              transactions: nextTransactions,
            });
            setBalanceDelta(completed.reward);
            setTimeout(() => setBalanceDelta(null), 2200);
            showToast(`+₦${completed.reward.toLocaleString('en-NG')} earned from watching!`);
          })
          .catch(() => {
            showToast('Could not save Watch to Earn reward to Supabase.');
          });
      }
      return;
    }
    const timer = setTimeout(() => {
      setWatchSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [
    activeWatchVideo,
    watchSecondsLeft,
    watchedVideoIds,
    balance,
    earnedTotal,
    transactions,
    user.uid,
  ]);

  const handleStartPurchaseCoin = (plan?: 'standard' | 'pro') => {
    if (!isOnlineRef.current) {
      showToast('You are offline. Connect to the internet to open the Ecoin page.');
      return;
    }
    if (pendingEcoinSub) {
      setSelectedEcoinPlan(pendingEcoinSub.plan);
      setActiveSubmissionId(pendingEcoinSub.id);
      setPaymentProofFile(pendingEcoinSub.receiptName);
      setPaymentApprovalStatus('pending');
      setIsLoadingPaymentPage(false);
      navigateTo('ecoin_payment');
      showToast(
        'You already have a pending Ecoin payment. Wait for approval or decline before uploading again.'
      );
      return;
    }
    if (plan) {
      setSelectedEcoinPlan(plan);
    }
    setIsLoadingPaymentPage(true);
    setPaymentProofFile(null);
    setPaymentProofPreview(undefined);
    setPaymentProofLocalUrl(null);
    setPaymentProofMeta(null);
    if (ecoinFileInputRef.current) ecoinFileInputRef.current.value = '';
    setActiveSubmissionId(null);
    setPaymentApprovalStatus('idle');
    setNewlyGeneratedCode(null);
    navigateTo('ecoin_payment');
    void getCompanyBankDetails().then((details) => setCompanyBank(details));
    void getEcoinPrices().then((prices) => setEcoinPrices(prices));
    setTimeout(() => {
      setIsLoadingPaymentPage(false);
    }, 1200);
  };

  const handleCopyPaymentField = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast(`Copied ${label}: ${value}`);
  };

  const handleClearPaymentProof = () => {
    setPaymentProofFile(null);
    setPaymentProofPreview(undefined);
    setPaymentProofLocalUrl(null);
    setPaymentProofMeta(null);
    if (ecoinFileInputRef.current) {
      ecoinFileInputRef.current.value = '';
    }
  };

  const handleUploadProofChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      setPaymentProofFile(file.name);
      setPaymentProofMeta({ size: file.size, isPdf });
      setPaymentProofLocalUrl(isImage ? URL.createObjectURL(file) : null);
      setPaymentProofPreview(undefined);
      const compressed = await compressReceiptFile(file);
      setPaymentProofPreview(compressed);
    }
  };

  const handleSubmitPaymentForApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnlineRef.current) {
      showToast('You are offline. Connect to the internet to submit payment.');
      return;
    }
    const existingPending =
      pendingEcoinSub || (await getUserPendingEcoinSubmission(user.uid));
    if (existingPending) {
      setPendingEcoinSub(existingPending);
      setActiveSubmissionId(existingPending.id);
      setPaymentProofFile(existingPending.receiptName);
      setPaymentApprovalStatus('pending');
      showToast(
        'You already have a pending Ecoin payment. Wait until it is approved or declined before uploading again.'
      );
      return;
    }
    if (!paymentProofFile) {
      showToast('Please upload your payment receipt first.');
      return;
    }
    const submissionId = `sub-${Date.now()}`;
    const activeEcoinPrice =
      selectedEcoinPlan === 'standard'
        ? ecoinPrices.standardPrice
        : ecoinPrices.proPrice;
    try {
      await addEcoinSubmission({
        id: submissionId,
        userId: user.uid,
        userName: user.name,
        userEmail: user.email,
        plan: selectedEcoinPlan,
        amount: activeEcoinPrice,
        receiptName: paymentProofFile,
        receiptPreviewUrl: paymentProofPreview,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      setActiveSubmissionId(submissionId);
      setPaymentApprovalStatus('pending');
      showToast('Payment receipt submitted for approval.');
    } catch {
      showToast('Failed to submit receipt. Check your connection and try again.');
    }
  };

  const handleCheckCompanyApproval = async () => {
    const targetId = activeSubmissionId || pendingEcoinSub?.id;
    if (!targetId) return;
    try {
      const match = await getEcoinSubmissionById(targetId);
      if (!match) return;

      if (match.status === 'approved' && match.ecoinCode) {
        setPurchasedCodes((prev) =>
          prev.includes(match.ecoinCode!) ? prev : [match.ecoinCode!, ...prev]
        );
        setNewlyGeneratedCode(match.ecoinCode);
        setPaymentApprovalStatus('approved');
        showToast(`Approved! Your Ecoin code is ${match.ecoinCode}`);
      } else if (match.status === 'declined') {
        setPaymentApprovalStatus('declined');
        showToast('Payment was declined. You can now upload a new receipt.');
      } else {
        showToast('Still pending review. Please check back shortly.');
      }
    } catch {
      showToast('Could not check status right now.');
    }
  };

  const handleStartUpgradePayment = (tier: UpgradeTier, fee: number) => {
    if (!isOnlineRef.current) {
      showToast('You are offline. Connect to the internet to open the Upgrade page.');
      return;
    }
    if (pendingUpgradeSub) {
      setSelectedUpgradePlan({ tier: pendingUpgradeSub.tier, fee: pendingUpgradeSub.amount });
      setActiveUpgradeSubId(pendingUpgradeSub.id);
      setUpgradeProofFile(pendingUpgradeSub.receiptName);
      setUpgradeApprovalStatus('pending');
      setIsLoadingUpgradePayment(false);
      navigateTo('upgrade_payment');
      showToast(
        'You already have a pending upgrade payment. Wait for approval or decline before uploading again.'
      );
      return;
    }
    setSelectedUpgradePlan({ tier, fee });
    setIsLoadingUpgradePayment(true);
    setUpgradeProofFile(null);
    setUpgradeProofPreview(undefined);
    setUpgradeProofLocalUrl(null);
    setUpgradeProofMeta(null);
    if (upgradeFileInputRef.current) upgradeFileInputRef.current.value = '';
    setActiveUpgradeSubId(null);
    setUpgradeApprovalStatus('idle');
    navigateTo('upgrade_payment');
    void getCompanyBankDetails().then((details) => setCompanyBank(details));
    setTimeout(() => {
      setIsLoadingUpgradePayment(false);
    }, 1200);
  };

  const handleClearUpgradeProof = () => {
    setUpgradeProofFile(null);
    setUpgradeProofPreview(undefined);
    setUpgradeProofLocalUrl(null);
    setUpgradeProofMeta(null);
    if (upgradeFileInputRef.current) {
      upgradeFileInputRef.current.value = '';
    }
  };

  const handleUpgradeProofChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      setUpgradeProofFile(file.name);
      setUpgradeProofMeta({ size: file.size, isPdf });
      setUpgradeProofLocalUrl(isImage ? URL.createObjectURL(file) : null);
      setUpgradeProofPreview(undefined);
      const compressed = await compressReceiptFile(file);
      setUpgradeProofPreview(compressed);
    }
  };

  const handleSubmitUpgradeForApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnlineRef.current) {
      showToast('You are offline. Connect to the internet to submit payment.');
      return;
    }
    const existingPending =
      pendingUpgradeSub || (await getUserPendingUpgradeSubmission(user.uid));
    if (existingPending) {
      setPendingUpgradeSub(existingPending);
      setActiveUpgradeSubId(existingPending.id);
      setUpgradeProofFile(existingPending.receiptName);
      setSelectedUpgradePlan({ tier: existingPending.tier, fee: existingPending.amount });
      setUpgradeApprovalStatus('pending');
      showToast(
        'You already have a pending upgrade payment. Wait until it is approved or declined before uploading again.'
      );
      return;
    }
    if (!upgradeProofFile) {
      showToast('Please upload your payment receipt first.');
      return;
    }
    const submissionId = `upg-${Date.now()}`;
    try {
      await addUpgradeSubmission({
        id: submissionId,
        userId: user.uid,
        userName: user.name,
        userEmail: user.email,
        tier: selectedUpgradePlan.tier,
        amount: selectedUpgradePlan.fee,
        receiptName: upgradeProofFile,
        receiptPreviewUrl: upgradeProofPreview,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      setActiveUpgradeSubId(submissionId);
      setUpgradeApprovalStatus('pending');
      showToast('Upgrade payment submitted for approval.');
    } catch {
      showToast('Failed to submit upgrade receipt. Check your connection and try again.');
    }
  };

  const handleCheckUpgradeApproval = async () => {
    const targetId = activeUpgradeSubId || pendingUpgradeSub?.id;
    if (!targetId) return;
    try {
      const match = await getUpgradeSubmissionById(targetId);
      if (!match) return;

      if (match.status === 'approved') {
        const entry = createTransactionEntry(
          `Upgraded to ${match.tier} Tier`,
          match.amount,
          'debit'
        );
        const nextTransactions = [entry, ...transactions].slice(0, 50);
        setAccountTier(match.tier);
        setTransactions(nextTransactions);
        setUpgradeApprovalStatus('approved');
        void updateUserWallet(user.uid, {
          transactions: nextTransactions,
        });
        showToast(`Approved! Your account is now ${match.tier} Tier.`);
      } else if (match.status === 'declined') {
        setUpgradeApprovalStatus('declined');
        showToast('Upgrade payment was declined. You can now upload a new receipt.');
      } else {
        showToast('Still pending review. Please check back shortly.');
      }
    } catch {
      showToast('Could not check status right now.');
    }
  };

  // ==================== ACCOUNT VERIFICATION (₦12,600) HANDLERS ====================
  const handleOpenVerifyAccount = () => {
    if (!isOnlineRef.current) {
      showToast('You are offline. Connect to the internet to verify your account.');
      return;
    }
    setTransferProcessingPopup(null);
    setSelectedReceiptTx(null);

    if (isAccountVerified) {
      setVerificationApprovalStatus('approved');
      setIsLoadingVerificationPayment(false);
      navigateTo('verify_account');
      return;
    }

    if (pendingVerificationSub) {
      setActiveVerificationSubId(pendingVerificationSub.id);
      setVerificationProofFile(pendingVerificationSub.receiptName);
      setVerificationApprovalStatus('pending');
      setIsLoadingVerificationPayment(false);
      navigateTo('verify_account');
      return;
    }

    setIsLoadingVerificationPayment(true);
    setVerificationProofFile(null);
    setVerificationProofPreview(undefined);
    setVerificationProofLocalUrl(null);
    setVerificationProofMeta(null);
    if (verificationFileInputRef.current) verificationFileInputRef.current.value = '';
    setActiveVerificationSubId(null);
    setVerificationApprovalStatus('idle');
    navigateTo('verify_account');
    void getCompanyBankDetails().then((details) => setCompanyBank(details));
    setTimeout(() => {
      setIsLoadingVerificationPayment(false);
    }, 900);
  };

  const handleClearVerificationProof = () => {
    setVerificationProofFile(null);
    setVerificationProofPreview(undefined);
    setVerificationProofLocalUrl(null);
    setVerificationProofMeta(null);
    if (verificationFileInputRef.current) {
      verificationFileInputRef.current.value = '';
    }
  };

  const handleVerificationProofChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      setVerificationProofFile(file.name);
      setVerificationProofMeta({ size: file.size, isPdf });
      setVerificationProofLocalUrl(isImage ? URL.createObjectURL(file) : null);
      setVerificationProofPreview(undefined);
      const compressed = await compressReceiptFile(file);
      setVerificationProofPreview(compressed);
    }
  };

  const handleSubmitVerificationForApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnlineRef.current) {
      showToast('You are offline. Connect to the internet to submit verification payment.');
      return;
    }
    const existingPending =
      pendingVerificationSub || (await getUserPendingVerificationSubmission(user.uid));
    if (existingPending) {
      setPendingVerificationSub(existingPending);
      setActiveVerificationSubId(existingPending.id);
      setVerificationProofFile(existingPending.receiptName);
      setVerificationApprovalStatus('pending');
      showToast(
        'You already have a pending verification receipt. Please wait for admin approval.'
      );
      return;
    }
    if (!verificationProofFile) {
      showToast('Please upload your ₦12,600 transfer receipt first.');
      return;
    }

    const submissionId = `ver-${Date.now()}`;
    try {
      await addVerificationSubmission({
        id: submissionId,
        userId: user.uid,
        userName: user.name,
        userEmail: user.email,
        amount: ACCOUNT_VERIFICATION_FEE,
        receiptName: verificationProofFile,
        receiptPreviewUrl: verificationProofPreview,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      setActiveVerificationSubId(submissionId);
      setVerificationApprovalStatus('pending');
      showToast(
        'Verification receipt submitted! Once admin approves, your transfer will show Successful.'
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'VERIFICATION_TABLE_MISSING') {
        showToast(
          'Account verification database table is not set up yet. Ask admin to run the verification SQL in Supabase.'
        );
      } else {
        showToast('Failed to submit verification receipt. Check your connection and try again.');
      }
    }
  };

  const handleCheckVerificationApproval = async () => {
    if (isAccountVerified) {
      setVerificationApprovalStatus('approved');
      showToast('Your account is verified and your withdrawal is now Successful!');
      return;
    }
    const targetId = activeVerificationSubId || pendingVerificationSub?.id;
    if (!targetId) return;
    try {
      const match = await getVerificationSubmissionById(targetId);
      if (!match) return;

      if (match.status === 'approved') {
        setIsAccountVerified(true);
        setVerificationApprovalStatus('approved');
        showToast('Verification approved! Your withdrawal now shows Successful in History.');
      } else if (match.status === 'declined') {
        setVerificationApprovalStatus('declined');
        showToast('Verification receipt was declined. Please upload a clear transfer receipt.');
      } else {
        showToast('Still pending admin confirmation. Please check back shortly.');
      }
    } catch {
      showToast('Could not check verification status right now.');
    }
  };

  const handleAccessKeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifyingAccessKey) return;
    setIsVerifyingAccessKey(true);
    setAccessKeyError('');
    try {
      const result = await verifyAdminAccessKey(accessKeyInput);
      if (result.ok) {
        setShowKeyPrompt(false);
        setAccessKeyInput('');
        setAccessKeyError('');
        onOpenAdminDashboard();
      } else {
        setAccessKeyError(result.error || 'Invalid key.');
      }
    } catch {
      setAccessKeyError('Could not verify key. Check your internet connection.');
    } finally {
      setIsVerifyingAccessKey(false);
    }
  };

  // Withdrawals are open every day (24/7)
  const isWithdrawalDay = true;

  // Daily live testimony popup showing every 2 minutes on the dashboard
  const [activeTestimony, setActiveTestimony] = useState<WithdrawalTestimonyItem | null>(
    null
  );
  const testimonyIndexRef = useRef<number>(
    Math.floor(Math.random() * WITHDRAWAL_DAY_TESTIMONIES.length)
  );

  useEffect(() => {
    let hideTimeout: ReturnType<typeof setTimeout> | null = null;

    const triggerNextTestimony = () => {
      const nextItem =
        WITHDRAWAL_DAY_TESTIMONIES[
          testimonyIndexRef.current % WITHDRAWAL_DAY_TESTIMONIES.length
        ];
      testimonyIndexRef.current += 1;
      setActiveTestimony(nextItem);

      if (hideTimeout) clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        setActiveTestimony((curr) => (curr?.id === nextItem.id ? null : curr));
      }, TESTIMONY_POPUP_VISIBLE_MS);
    };

    const initialTimeout = setTimeout(triggerNextTestimony, 4_000);
    const repeatInterval = setInterval(
      triggerNextTestimony,
      TESTIMONY_POPUP_INTERVAL_MS
    );

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(repeatInterval);
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, []);

  const consumedEcoinSet = getConsumedEcoinSet(transactions, consumedSingleUseCodes);
  const activeEcoinCodes = getActiveEcoinCodes(
    purchasedCodes,
    transactions,
    unlimitedApprovedCodes,
    consumedSingleUseCodes
  );
  const activeUnseenApprovedCodes = unseenApprovedCodes.filter((code) => {
    const normalized = code.trim().toUpperCase();
    return (
      isUnlimitedEcoinCode(normalized, unlimitedApprovedCodes) ||
      !consumedEcoinSet.has(normalized)
    );
  });
  const hasUnlimitedEcoin = activeEcoinCodes.some((code) =>
    isUnlimitedEcoinCode(code, unlimitedApprovedCodes)
  );

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isWithdrawing) return;
    setWithdrawError('');
    setWithdrawSuccess('');

    const cleanAcctNo = withdrawAccountNumber.replace(/\D/g, '');
    if (cleanAcctNo.length !== 10) {
      setWithdrawError('Please enter a valid 10-digit bank account number.');
      return;
    }
    if (!withdrawBank) {
      setWithdrawError('Please select your bank.');
      return;
    }
    if (!withdrawAccountName.trim()) {
      setWithdrawError('Please enter the account holder name.');
      return;
    }

    const enteredCode = withdrawEcoinCode.trim().toUpperCase();
    if (!enteredCode) {
      setWithdrawError(
        'Ecoin code is required. You cannot withdraw without entering a purchased Ecoin code.'
      );
      return;
    }

    const isUnlimited = isUnlimitedEcoinCode(enteredCode, unlimitedApprovedCodes);

    if (!isUnlimited && consumedEcoinSet.has(enteredCode)) {
      setWithdrawError(
        'This single-use Ecoin code has already been used. Please purchase a new Ecoin code (or VIP Unlimited for unlimited withdrawals).'
      );
      return;
    }

    // Strict check: user must have an active (unused or unlimited) purchased Ecoin code
    const matchedCode = activeEcoinCodes.find(
      (code) => code.trim().toUpperCase() === enteredCode
    );
    if (!matchedCode) {
      setWithdrawError(
        'Withdrawal blocked: You do not have a valid unused Ecoin code. Please purchase an Ecoin code first to unlock withdrawal.'
      );
      return;
    }

    const amountNum = withdrawAmount ? Number(withdrawAmount) : balance;
    if (!amountNum || amountNum <= 0) {
      setWithdrawError('Please enter a valid withdrawal amount.');
      return;
    }
    if (amountNum > balance) {
      setWithdrawError(
        `Insufficient balance. Your available balance is ₦${balance.toLocaleString('en-NG')}.`
      );
      return;
    }

    const nextBalance = balance - amountNum;
    const verificationExpiresAt = isAccountVerified
      ? undefined
      : Date.now() + VERIFICATION_WINDOW_MS;
    const baseEntry = createTransactionEntry(`Withdrawal to ${withdrawBank}`, amountNum, 'debit', {
      status: isAccountVerified ? 'Successful' : 'Pending',
      category: 'Bank Withdrawal',
      bankName: withdrawBank,
      accountNumber: cleanAcctNo,
      accountName: withdrawAccountName.trim(),
      ecoinCode: enteredCode,
      ...(verificationExpiresAt ? { verificationExpiresAt } : {}),
    });
    const entry: TransactionEntry = isUnlimited
      ? baseEntry
      : { ...baseEntry, consumedEcoinCode: enteredCode };
    const nextTransactions = [entry, ...transactions].slice(0, 50);
    const nextPurchasedCodes = isUnlimited
      ? purchasedCodes
      : purchasedCodes.filter((code) => code.trim().toUpperCase() !== enteredCode);
    const nextUnseenApprovedCodes = isUnlimited
      ? unseenApprovedCodes
      : unseenApprovedCodes.filter((code) => code.trim().toUpperCase() !== enteredCode);

    setIsWithdrawing(true);
    try {
      const result = await processWithdrawalWithEcoin({
        uid: user.uid,
        ecoinCode: enteredCode,
        isUnlimited,
        amount: amountNum,
        bankName: withdrawBank,
        accountNumber: cleanAcctNo,
        accountName: withdrawAccountName.trim(),
        nextBalance,
        nextTransactions,
        nextPurchasedCodes,
        nextUnseenApprovedCodes,
        fallbackProfile: walletFallbackProfile,
      });

      const finalIsUnlimited = result.isUnlimited;
      const resolvedVerified =
        typeof result.isAccountVerified === 'boolean'
          ? result.isAccountVerified
          : isAccountVerified;
      const isPendingVerification =
        !resolvedVerified || result.withdrawalStatus === 'Pending';

      const finalPurchasedCodes = finalIsUnlimited
        ? result.purchasedCodes
        : result.purchasedCodes.filter((code) => code.trim().toUpperCase() !== enteredCode);
      const finalUnseenCodes = finalIsUnlimited
        ? result.unseenApprovedCodes
        : result.unseenApprovedCodes.filter((code) => code.trim().toUpperCase() !== enteredCode);

      if (!finalIsUnlimited) {
        const updatedConsumed = recordConsumedSingleUseEcoin(user.uid, enteredCode);
        setConsumedSingleUseCodes(updatedConsumed);
      }

      const recipientFullName = withdrawAccountName.trim();
      const computedExpiresAt =
        result.transactions[0]?.verificationExpiresAt ||
        verificationExpiresAt ||
        Date.now() + VERIFICATION_WINDOW_MS;

      let finalTransactions = result.transactions;
      const topTx = finalTransactions[0];
      if (isPendingVerification && topTx && topTx.status !== 'Pending') {
        const patchedTop: TransactionEntry = {
          ...topTx,
          status: 'Pending',
          verificationExpiresAt: computedExpiresAt,
        };
        finalTransactions = [patchedTop, ...finalTransactions.slice(1)];
        void updateUserWallet(
          user.uid,
          { transactions: finalTransactions },
          walletFallbackProfile
        ).catch(() => {});
      }

      setBalance(result.balance);
      setTransactions(finalTransactions);
      setPurchasedCodes(finalPurchasedCodes);
      setUnseenApprovedCodes(finalUnseenCodes);

      persistLocalWalletSnapshot({
        balance: result.balance,
        transactions: finalTransactions,
        purchasedCodes: finalPurchasedCodes,
        unseenApprovedCodes: finalUnseenCodes,
        isAccountVerified: resolvedVerified,
      });

      const completedTx: TransactionEntry = {
        ...entry,
        ...(finalTransactions[0] || {}),
        status: isPendingVerification ? 'Pending' : 'Successful',
        ...(isPendingVerification ? { verificationExpiresAt: computedExpiresAt } : {}),
        bankName: finalTransactions[0]?.bankName || withdrawBank,
        accountNumber: finalTransactions[0]?.accountNumber || cleanAcctNo,
        accountName: finalTransactions[0]?.accountName || recipientFullName,
        ecoinCode: finalTransactions[0]?.ecoinCode || enteredCode,
      };

      if (isPendingVerification) {
        setWithdrawSuccess(
          `Transfer of ₦${amountNum.toLocaleString('en-NG')} to ${recipientFullName} (${withdrawBank}) is processing. Verify your account (₦${ACCOUNT_VERIFICATION_FEE.toLocaleString('en-NG')}) within 20 minutes to complete this withdrawal.`
        );
        setTransferProcessingPopup({
          amount: amountNum,
          recipientLabel: recipientFullName,
          recipientDetail: `${withdrawBank} · ${cleanAcctNo}`,
          ecoinCode: enteredCode,
          isUnlimited: finalIsUnlimited,
          expiresAt: computedExpiresAt,
          transaction: completedTx,
        });
      } else {
        setWithdrawSuccess(
          finalIsUnlimited
            ? `Withdrawal of ₦${amountNum.toLocaleString('en-NG')} to ${recipientFullName} (${withdrawBank} - ${cleanAcctNo}) has been approved! Your VIP Unlimited Ecoin (${enteredCode}) remains active for unlimited future withdrawals.`
            : `Withdrawal of ₦${amountNum.toLocaleString('en-NG')} to ${recipientFullName} (${withdrawBank} - ${cleanAcctNo}) has been approved! Single-use Ecoin ${enteredCode} has been redeemed — purchase a new Ecoin or VIP Unlimited for your next withdrawal.`
        );
        setTransferSuccessPopup({
          heading: 'Transfer Successful',
          subtitle: 'Your bank withdrawal was completed',
          amount: amountNum,
          recipientLabel: recipientFullName,
          recipientDetail: `${withdrawBank} · ${cleanAcctNo}`,
          note: finalIsUnlimited
            ? `VIP Unlimited Ecoin (${enteredCode}) remains active for unlimited withdrawals.`
            : `Single-use Ecoin (${enteredCode}) has been redeemed.`,
          transaction: completedTx,
        });
      }

      setWithdrawAccountNumber('');
      setWithdrawBank('');
      setWithdrawAccountName('');
      setWithdrawAmount('');
      setWithdrawEcoinCode('');
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to sync withdrawal to Supabase. Please try again.';
      setWithdrawError(msg);
      showToast(msg);
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleServiceSubmit = (serviceLabel: string) => async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountTier === 'Starter') {
      setServiceStatus('Please upgrade your account before purchasing Airtime or Data.');
      return;
    }
    const num = Number(serviceAmount);
    if (!num || num <= 0) return;
    if (num > balance) {
      setServiceStatus(
        `Insufficient balance (₦${balance.toLocaleString('en-NG')}). Claim daily rewards first.`
      );
      return;
    }

    const nextBalance = balance - num;
    const entry = createTransactionEntry(`${serviceLabel} (${serviceNetwork})`, num, 'debit', {
      category: serviceLabel,
      network: serviceNetwork,
      ...(servicePhone.trim() ? { recipientPhone: servicePhone.trim() } : {}),
    });
    const nextTransactions = [entry, ...transactions].slice(0, 50);

    const cleanPhone = servicePhone.trim();
    setBalance(nextBalance);
    setTransactions(nextTransactions);
    setServiceStatus(
      `${serviceLabel} of ₦${num.toLocaleString('en-NG')} for ${cleanPhone || 'your account'} (${serviceNetwork}) was completed!`
    );
    setTransferSuccessPopup({
      heading: 'Transfer Successful',
      subtitle: `${serviceLabel} completed`,
      amount: num,
      recipientLabel: cleanPhone || user.name,
      recipientDetail: `${serviceNetwork} · ${serviceLabel}`,
      transaction: entry,
    });
    setServiceAmount('');
    setServicePhone('');

    try {
      await updateUserWallet(
        user.uid,
        {
          balance: nextBalance,
          transactions: nextTransactions,
        },
        walletFallbackProfile
      );
      persistLocalWalletSnapshot({
        balance: nextBalance,
        transactions: nextTransactions,
      });
    } catch {
      showToast('Failed to sync purchase to Supabase.');
    }
  };

  const referralLink = `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;

  const handleCopyInviteLink = () => {
    navigator.clipboard?.writeText(referralLink).catch(() => {});
    showToast(
      `Referral link copied! Earn ₦${REFERRAL_REWARD_AMOUNT.toLocaleString('en-NG')} for every friend who signs up.`
    );
  };

  const handleCopyReferralCode = () => {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    showToast(`Referral code copied: ${referralCode}`);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Copied Ecoin code: ${code}`);
  };

  const handleCopyReceiptDetails = (tx: TransactionEntry) => {
    const ref = getReceiptReference(tx);
    const category = inferTransactionCategory(tx);
    const rawStatus = tx.status ?? 'Successful';
    const statusLabel = rawStatus === 'Pending' ? 'Transfer Processing' : rawStatus;
    const sign = tx.type === 'credit' ? '+' : '-';
    const lines = [
      'EVERMORE TRANSACTION RECEIPT',
      `Status: ${statusLabel}`,
      `Amount: ${sign}₦${tx.amount.toLocaleString('en-NG')}`,
      `Description: ${tx.title}`,
      `Category: ${category}`,
      `Reference: ${ref}`,
      `Date: ${tx.date || 'N/A'}`,
      `Account Holder: ${user.name} (${user.email})`,
    ];
    if (tx.bankName) lines.push(`Recipient Bank: ${tx.bankName}`);
    if (tx.accountName) lines.push(`Account Name: ${tx.accountName}`);
    if (tx.accountNumber) lines.push(`Account Number: ${tx.accountNumber}`);
    if (tx.ecoinCode || tx.consumedEcoinCode) {
      lines.push(`Ecoin Code: ${tx.ecoinCode || tx.consumedEcoinCode}`);
    }
    if (tx.network) lines.push(`Network: ${tx.network}`);
    if (tx.recipientPhone) lines.push(`Recipient Phone: ${tx.recipientPhone}`);
    if (tx.failureReason) lines.push(`Reason: ${tx.failureReason}`);

    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    showToast(`Receipt details copied (${ref}).`);
  };

  const handleDownloadReceiptImage = (tx: TransactionEntry) => {
    try {
      const ref = getReceiptReference(tx);
      const category = inferTransactionCategory(tx);
      const rawStatus = tx.status ?? 'Successful';
      const statusLabel = rawStatus === 'Pending' ? 'Processing' : rawStatus;
      const isCredit = tx.type === 'credit';
      const rows: Array<[string, string]> = [
        ['Status', statusLabel],
        ['Reference', ref],
        ['Transaction Type', isCredit ? 'Wallet Credit' : 'Wallet Debit'],
        ['Category', category],
        ['Description', tx.title],
        ['Date & Time', tx.date || 'N/A'],
        ['Account Holder', user.name],
      ];
      if (tx.bankName) rows.push(['Recipient Bank', tx.bankName]);
      if (tx.accountName) rows.push(['Account Name', tx.accountName]);
      if (tx.accountNumber) rows.push(['Account Number', tx.accountNumber]);
      if (tx.ecoinCode || tx.consumedEcoinCode) {
        rows.push(['Ecoin Code', tx.ecoinCode || tx.consumedEcoinCode || '']);
      }
      if (tx.network) rows.push(['Network', tx.network]);
      if (tx.recipientPhone) rows.push(['Recipient Phone', tx.recipientPhone]);

      const width = 760;
      const height = 390 + rows.length * 52;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        showToast('Could not generate receipt image.');
        return;
      }

      // Background
      ctx.fillStyle = '#f8f5ff';
      ctx.fillRect(0, 0, width, height);

      // Card container
      const pad = 32;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, 28);
      ctx.fill();
      ctx.stroke();

      // Header band
      const grad = ctx.createLinearGradient(pad, pad, width - pad, pad + 130);
      grad.addColorStop(0, '#7c3aed');
      grad.addColorStop(1, '#5b21b6');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(pad, pad, width - pad * 2, 130, [28, 28, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('EverMore', pad + 32, pad + 56);

      ctx.fillStyle = '#e9d5ff';
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.fillText('Official Transaction Receipt', pad + 32, pad + 84);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 14px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(ref, width - pad - 32, pad + 62);

      // Hero Amount
      ctx.textAlign = 'center';
      ctx.fillStyle = isCredit ? '#059669' : '#1e1b4b';
      ctx.font = '800 44px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(
        `${isCredit ? '+' : '-'}₦${tx.amount.toLocaleString('en-NG')}`,
        width / 2,
        pad + 205
      );

      // Status pill
      ctx.fillStyle =
        rawStatus === 'Pending'
          ? '#fffbeb'
          : rawStatus === 'Failed'
          ? '#fef2f2'
          : '#ecfdf5';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 84, pad + 222, 168, 32, 16);
      ctx.fill();
      ctx.fillStyle =
        rawStatus === 'Pending'
          ? '#b45309'
          : rawStatus === 'Failed'
          ? '#b91c1c'
          : '#047857';
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      const statusSymbol =
        rawStatus === 'Pending' ? '• ' : rawStatus === 'Failed' ? '✕ ' : '✓ ';
      ctx.fillText(`${statusSymbol}${statusLabel}`, width / 2, pad + 243);

      // Dashed divider
      ctx.strokeStyle = '#d8b4fe';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(pad + 32, pad + 278);
      ctx.lineTo(width - pad - 32, pad + 278);
      ctx.stroke();
      ctx.setLineDash([]);

      // Detail rows
      let y = pad + 320;
      for (const [label, value] of rows) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b';
        ctx.font = '600 15px system-ui, -apple-system, sans-serif';
        ctx.fillText(label, pad + 36, y);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#1e1b4b';
        ctx.font = '700 15px system-ui, -apple-system, sans-serif';
        const displayVal = value.length > 34 ? `${value.slice(0, 31)}...` : value;
        ctx.fillText(displayVal, width - pad - 36, y);

        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad + 36, y + 16);
        ctx.lineTo(width - pad - 36, y + 16);
        ctx.stroke();
        y += 52;
      }

      // Footer note
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12px system-ui, -apple-system, sans-serif';
      ctx.fillText('Generated securely by EverMore Wallet', width / 2, height - pad - 18);

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `EverMore-Receipt-${ref}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Receipt saved to your device.');
    } catch {
      showToast('Could not save receipt image. Use Copy Details instead.');
    }
  };

  const handleDismissApprovedCodePopup = () => {
    setUnseenApprovedCodes([]);
    void updateUserWallet(user.uid, { unseenApprovedCodes: [] }, walletFallbackProfile);
  };

  const handleUseApprovedCodeForWithdraw = () => {
    const latestCode = activeUnseenApprovedCodes[activeUnseenApprovedCodes.length - 1] || '';
    setUnseenApprovedCodes([]);
    void updateUserWallet(user.uid, { unseenApprovedCodes: [] }, walletFallbackProfile);
    if (latestCode) {
      setWithdrawEcoinCode(latestCode);
    }
    navigateTo('withdraw');
  };

  const supportMessages = supportThread?.messages ?? [];
  const lastSupportMsg = supportMessages[supportMessages.length - 1];
  const isAwaitingSupportReply = Boolean(
    supportThread?.awaitingAdminReply || lastSupportMsg?.sender === 'user'
  );
  const adminSupportMessages = supportMessages.filter((msg) => msg.sender === 'admin');
  const latestAdminSupportMessageAt =
    adminSupportMessages.length > 0
      ? adminSupportMessages[adminSupportMessages.length - 1].createdAt
      : '';
  const unreadAdminSupportCount = (() => {
    if (subPage === 'support' || subPage === 'help') return 0;
    if (adminSupportMessages.length === 0) return 0;
    const lastSeenMs = lastSeenSupportAdminAt ? new Date(lastSeenSupportAdminAt).getTime() : 0;
    return adminSupportMessages.filter((msg) => {
      const msgMs = new Date(msg.createdAt).getTime();
      return Number.isFinite(msgMs) && msgMs > lastSeenMs;
    }).length;
  })();

  useEffect(() => {
    if (
      (subPage === 'support' || subPage === 'help') &&
      latestAdminSupportMessageAt &&
      latestAdminSupportMessageAt !== lastSeenSupportAdminAt
    ) {
      const latestMs = new Date(latestAdminSupportMessageAt).getTime();
      const seenMs = lastSeenSupportAdminAt ? new Date(lastSeenSupportAdminAt).getTime() : 0;
      if (Number.isFinite(latestMs) && latestMs > seenMs) {
        setLastSeenSupportAdminAt(latestAdminSupportMessageAt);
        try {
          localStorage.setItem(supportLastReadStorageKey, latestAdminSupportMessageAt);
        } catch {
          // Ignore storage quota errors
        }
      }
    }
  }, [subPage, latestAdminSupportMessageAt, lastSeenSupportAdminAt, supportLastReadStorageKey]);

  const latestNotificationAt =
    adminNotifications.length > 0 ? adminNotifications[0].createdAt : '';
  const unreadNotificationCount = (() => {
    if (subPage === 'notifications') return 0;
    if (adminNotifications.length === 0) return 0;
    const lastSeenMs = lastSeenNotificationAt ? new Date(lastSeenNotificationAt).getTime() : 0;
    return adminNotifications.filter((item) => {
      const itemMs = new Date(item.createdAt).getTime();
      return Number.isFinite(itemMs) && itemMs > lastSeenMs;
    }).length;
  })();

  useEffect(() => {
    if (
      subPage === 'notifications' &&
      latestNotificationAt &&
      latestNotificationAt !== lastSeenNotificationAt
    ) {
      const latestMs = new Date(latestNotificationAt).getTime();
      const seenMs = lastSeenNotificationAt ? new Date(lastSeenNotificationAt).getTime() : 0;
      if (Number.isFinite(latestMs) && latestMs > seenMs) {
        setLastSeenNotificationAt(latestNotificationAt);
        try {
          localStorage.setItem(notifLastReadStorageKey, latestNotificationAt);
        } catch {
          // Ignore storage quota errors
        }
      }
    }
  }, [subPage, latestNotificationAt, lastSeenNotificationAt, notifLastReadStorageKey]);

  useEffect(() => {
    const latest = adminNotifications[0];
    if (!latest) {
      prevLatestNotifIdRef.current = null;
      return;
    }
    if (prevLatestNotifIdRef.current === null) {
      prevLatestNotifIdRef.current = latest.id;
      return;
    }
    if (prevLatestNotifIdRef.current !== latest.id) {
      prevLatestNotifIdRef.current = latest.id;
      if (subPage !== 'notifications') {
        showToast(`New notification: ${latest.title}`);
      }
    }
  }, [adminNotifications, subPage]);

  const clearSupportAttachment = () => {
    setSupportImageUrl(null);
    setSupportImageName(null);
    if (supportFileInputRef.current) {
      supportFileInputRef.current.value = '';
    }
  };

  const handleSupportImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isAwaitingSupportReply) {
      showToast('Please wait for EverMore Support to reply before uploading another picture.');
      e.target.value = '';
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select a screenshot or picture (JPG, PNG, WEBP).');
      e.target.value = '';
      return;
    }
    setIsCompressingSupportImage(true);
    try {
      const compressed = await compressSupportImage(file);
      if (!compressed) {
        showToast('Picture is too large or could not be processed. Try a smaller screenshot.');
        clearSupportAttachment();
        return;
      }
      setSupportImageUrl(compressed);
      setSupportImageName(file.name);
    } finally {
      setIsCompressingSupportImage(false);
    }
  };

  const handleSendSupportMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = supportMessage.trim();
    if ((!trimmed && !supportImageUrl) || isSendingSupport || isCompressingSupportImage) return;
    if (isAwaitingSupportReply) {
      showToast(
        'Please wait for EverMore Support to reply before sending another message or picture.'
      );
      return;
    }

    setIsSendingSupport(true);
    try {
      await sendUserSupportMessage(
        user.uid,
        user.name,
        user.email,
        trimmed,
        supportImageUrl
          ? { imageUrl: supportImageUrl, imageName: supportImageName || 'screenshot.jpg' }
          : undefined
      );
      setSupportMessage('');
      clearSupportAttachment();
    } catch (err) {
      if (err instanceof Error && err.message === 'AWAITING_SUPPORT_REPLY') {
        showToast('Please wait for EverMore Support to reply first.');
      } else {
        showToast('Could not send message. Check your connection.');
      }
    } finally {
      setIsSendingSupport(false);
    }
  };

  // Sub-page title lookup
  const pageTitleMap: Record<Exclude<SubPageType, 'home'>, string> = {
    withdraw: 'Withdraw Funds',
    ecoin: 'Buy Ecoin Code',
    ecoin_payment: 'Complete Ecoin Payment',
    groups: 'EverMore Earner Groups',
    earn: 'Mine',
    airtime: 'Buy Airtime',
    data: 'Buy Data Bundle',
    support: 'Support Center',
    upgrade: 'Upgrade Account',
    upgrade_payment: 'Complete Upgrade Payment',
    verify_account: 'Account Verification',
    watch_earn: 'Watch to Earn',
    history: 'Transaction History',
    invite: 'Invite Friends & Earn',
    more: 'More Options & Account',
    notifications: 'Notifications',
    help: 'Help & Customer Care',
  };

  const completedDailyMilestones =
    (alreadyClaimedToday ? 1 : 0) + Math.min(3, watchedVideoIds.length);
  const dailyProgressPct = Math.round((completedDailyMilestones / 4) * 100);

  if (isBanned) {
    return (
      <div className="min-h-screen bg-[#f6f3ff] dark:bg-[#0f051d] text-[#1e1b4b] dark:text-white flex items-center justify-center p-5">
        <div className="max-w-sm w-full rounded-2xl bg-white dark:bg-[#17092e] border border-red-200 dark:border-red-900/60 shadow-xl p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <Ban className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-red-600 dark:text-red-400">
              Account Banned
            </h1>
            <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
              {bannedReason ||
                'Your EverMore account has been suspended by the administrator due to a policy or payment verification violation.'}
            </p>
          </div>
          <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 px-3.5 py-2.5 text-[11px] text-red-700 dark:text-red-300">
            Signed in as <strong className="break-all">{user.email}</strong>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f3ff] dark:bg-[#0f051d] text-[#1e1b4b] dark:text-white pb-24 transition-colors duration-200">
      {/* Animated Toast Notification Banner */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-xl bg-[#4c1d95] dark:bg-[#7c3aed] text-white px-4 py-2.5 shadow-xl border border-white/15 flex items-center gap-2.5 text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-purple-200" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Withdrawal-Day Live Testimony Popup (Every 2 Minutes on Dashboard) */}
      <AnimatePresence>
        {isWithdrawalDay && subPage === 'home' && activeTestimony && (
          <motion.div
            key={activeTestimony.id}
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-40 max-w-sm w-[92%] rounded-2xl bg-white/95 dark:bg-[#1b0b36]/95 backdrop-blur-md shadow-[0_14px_38px_rgba(76,29,149,0.26)] border overflow-hidden ${
              activeTestimony.type === 'withdrawal'
                ? 'border-emerald-300/90 dark:border-emerald-700/70'
                : 'border-purple-300/90 dark:border-purple-600/70'
            }`}
          >
            <div
              className={`h-1 w-full ${
                activeTestimony.type === 'withdrawal'
                  ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#facc15]'
              }`}
            />
            <div className="p-3.5 flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-extrabold text-xs shadow-sm ${
                  activeTestimony.type === 'withdrawal'
                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300'
                    : 'bg-[#f3e8ff] dark:bg-[#2a124e] text-[#7c3aed] dark:text-[#d8b4fe]'
                }`}
              >
                {activeTestimony.type === 'withdrawal' ? (
                  <ArrowUpRight className="w-5 h-5" />
                ) : (
                  <Coins className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white truncate">
                      {activeTestimony.userName}
                    </p>
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        activeTestimony.type === 'withdrawal'
                          ? 'text-emerald-500'
                          : 'text-[#7c3aed] dark:text-[#c084fc]'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTestimony(null)}
                    aria-label="Close testimony"
                    className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-purple-50 dark:hover:bg-[#2a124e] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                  <span
                    className={`font-mono-num text-[11px] font-extrabold ${
                      activeTestimony.type === 'withdrawal'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#7c3aed] dark:text-[#c084fc]'
                    }`}
                  >
                    {activeTestimony.type === 'withdrawal'
                      ? `Withdrew ₦${(activeTestimony.amount ?? 0).toLocaleString('en-NG')}`
                      : `Bought ${activeTestimony.bankOrLabel} (₦${(
                          activeTestimony.ecoinPlan === 'pro'
                            ? ecoinPrices.proPrice
                            : ecoinPrices.standardPrice
                        ).toLocaleString('en-NG')})`}
                  </span>
                  <span className="text-[10px] text-slate-400">•</span>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-[#c4b5fd]">
                    {activeTestimony.type === 'withdrawal'
                      ? `${activeTestimony.bankOrLabel} · ${activeTestimony.location}`
                      : activeTestimony.location}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-purple-100/90 mt-1 leading-snug">
                  &ldquo;{activeTestimony.quote}&rdquo;
                </p>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-400 dark:text-purple-300/70">
                    Verified payout day activity · Just now
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const target =
                        activeTestimony.type === 'withdrawal' ? 'withdraw' : 'ecoin';
                      setActiveTestimony(null);
                      navigateTo(target);
                    }}
                    className={`text-[11px] font-extrabold cursor-pointer hover:underline ${
                      activeTestimony.type === 'withdrawal'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#7c3aed] dark:text-[#c084fc]'
                    }`}
                  >
                    {activeTestimony.type === 'withdrawal'
                      ? 'Withdraw Now →'
                      : 'Buy Ecoin →'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#150829]/90 backdrop-blur-md border-b border-purple-100 dark:border-[#2d1650]">
        <div
          className={`${
            subPage === 'home' ? 'max-w-md md:max-w-3xl lg:max-w-5xl' : 'max-w-md md:max-w-2xl'
          } mx-auto px-4 h-14 flex items-center justify-between gap-3 transition-[max-width] duration-200`}
        >
          {subPage === 'home' ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={openLeftDrawer}
                aria-label="Open menu drawer"
                className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center cursor-pointer focus:outline-none rounded-xl"
              >
                <GpayLogo size="sm" iconOnly />
              </motion.button>
              <div className="leading-tight truncate">
                <p className="text-[11px] text-[#6b6684] dark:text-[#c4b5fd] font-medium truncate">
                  {greetingText}, {firstName}
                </p>
                <p className="text-[15px] font-extrabold tracking-tight text-[#1e1b4b] dark:text-white">
                  Ever<span className="text-[#7c3aed] dark:text-[#a855f7]">More</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => navigateTo('home')}
                className="w-9 h-9 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center hover:bg-[#e9d5ff] transition-colors cursor-pointer shrink-0"
                aria-label="Back to Dashboard"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
              </motion.button>
              <h1 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white truncate">
                {pageTitleMap[subPage]}
              </h1>
            </div>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => navigateTo('help')}
              className="relative min-h-[40px] px-2.5 rounded-xl flex items-center gap-1.5 text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#f3e8ff]/70 dark:hover:bg-[#220e42] transition-colors cursor-pointer"
              aria-label={
                unreadAdminSupportCount > 0
                  ? `Help and Support (${unreadAdminSupportCount} unread)`
                  : 'Help and Support'
              }
            >
              <Headphones className="w-4 h-4 stroke-[2.2]" />
              <span className="text-xs font-bold whitespace-nowrap">Help</span>
              {unreadAdminSupportCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-sm">
                  {unreadAdminSupportCount > 9 ? '9+' : unreadAdminSupportCount}
                </span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onToggleDarkMode}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] border border-purple-200/80 dark:border-[#3b1c6e] flex items-center justify-center hover:border-[#7c3aed]/50 transition-colors cursor-pointer"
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
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => navigateTo('notifications')}
              aria-label={
                unreadNotificationCount > 0
                  ? `Notifications (${unreadNotificationCount} unread)`
                  : 'Notifications'
              }
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#4c4669] dark:text-purple-100 hover:bg-[#f3e8ff]/70 dark:hover:bg-[#220e42] hover:text-[#7c3aed] transition-colors cursor-pointer relative"
            >
              <Bell className="w-5 h-5 stroke-[2]" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-[#150829]">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>
      </header>

      {/* Moving Yellow News Ticker on Dashboard Home */}
      {subPage === 'home' && (
        <div
          role="region"
          aria-label="Daily withdrawal announcement"
          className="evermore-marquee-wrap overflow-hidden bg-gradient-to-r from-[#facc15] via-[#fef08a] to-[#f59e0b] border-b border-amber-500/60 shadow-[0_3px_14px_rgba(245,158,11,0.28)] text-[#1e1b4b]"
        >
          <div className="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto flex items-center">
            <div className="shrink-0 pl-3 pr-2.5 py-2 z-10 flex items-center gap-1.5 border-r bg-[#facc15] border-amber-600/30">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-[#4c1d95] to-[#7c3aed] text-[#fef08a] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                <Sparkles className="w-3 h-3" />
                <span>Payout Live</span>
              </span>
            </div>
            <div className="flex-1 overflow-hidden py-2">
              <div className="evermore-marquee-track text-xs font-extrabold tracking-tight text-[#1e1b4b]">
                <span className="inline-flex items-center gap-6 pr-8 whitespace-nowrap">
                  <span>
                    WITHDRAWALS ARE LIVE EVERY DAY! Make your withdrawal ASAP and withdraw all your earnings straight to your bank account now!
                  </span>
                  <span aria-hidden="true" className="text-[#7c3aed]">★</span>
                  <span>
                    DAILY PAYOUT WINDOW OPEN NOW — Cash out all your EverMore earnings ASAP any day of the week!
                  </span>
                  <span aria-hidden="true" className="text-[#7c3aed]">★</span>
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex items-center gap-6 pr-8 whitespace-nowrap"
                >
                  <span>
                    WITHDRAWALS ARE LIVE EVERY DAY! Make your withdrawal ASAP and withdraw all your earnings straight to your bank account now!
                  </span>
                  <span className="text-[#7c3aed]">★</span>
                  <span>
                    DAILY PAYOUT WINDOW OPEN NOW — Cash out all your EverMore earnings ASAP any day of the week!
                  </span>
                  <span className="text-[#7c3aed]">★</span>
                </span>
              </div>
            </div>
            <div className="shrink-0 pl-2 pr-3 py-1.5 bg-[#f59e0b]/95 z-10 border-l border-amber-600/30">
              <button
                type="button"
                onClick={() => navigateTo('withdraw')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1e1b4b] hover:bg-[#312e81] text-[#fef08a] text-[10px] font-extrabold uppercase tracking-wide shadow-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>Withdraw</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main
        className={`${
          subPage === 'home' ? 'max-w-md md:max-w-3xl lg:max-w-5xl' : 'max-w-md md:max-w-2xl'
        } mx-auto px-3.5 sm:px-5 pt-3 sm:pt-5`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={subPage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3.5"
          >
            {/* ==================== HOME DASHBOARD VIEW ==================== */}
            {subPage === 'home' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-5 items-start">
                {/* LEFT / PRIMARY COLUMN */}
                <div className="lg:col-span-7 space-y-3.5">
                  {/* 1. Compact Luminous EverMore Balance Card */}
                  <motion.section
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#6d28d9] via-[#7c3aed] to-[#4c1d95] p-3.5 sm:p-4 text-white shadow-[0_10px_26px_rgba(109,40,217,0.24)]"
                  >
                    {/* Subtle Ambient Light Sheen */}
                    <div
                      aria-hidden="true"
                      className="balance-card-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-white/10 blur-2xl"
                    />

                    {/* Card Top Metadata Row */}
                    <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-purple-100/90 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-200 shrink-0" />
                        <span>EverMore Vault</span>
                        <span aria-hidden="true" className="opacity-60">·</span>
                        <span>{accountTier}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Segmented Currency Switch */}
                        <div className="inline-flex items-center p-0.5 rounded-lg bg-white/15 backdrop-blur-xs">
                          <button
                            type="button"
                            onClick={() => setCurrencyView('NGN')}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                              currencyView === 'NGN'
                                ? 'bg-white text-[#6d28d9] shadow-xs'
                                : 'text-purple-100 hover:text-white'
                            }`}
                          >
                            NGN
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurrencyView('ECOIN')}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                              currencyView === 'ECOIN'
                                ? 'bg-white text-[#6d28d9] shadow-xs'
                                : 'text-purple-100 hover:text-white'
                            }`}
                          >
                            Ecoin
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setHideBalance((prev) => !prev)}
                          aria-label="Toggle balance visibility"
                          className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          {hideBalance ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Balance Value + Daily Claim CTA */}
                    <div className="relative z-10 flex flex-wrap items-end justify-between gap-2.5 my-0.5">
                      <div className="relative">
                        <p className="text-[11px] text-purple-100/85 font-medium">
                          Available Balance
                        </p>
                        <div className="relative inline-flex items-baseline gap-2 mt-0.5">
                          <p className="font-mono-num text-2xl sm:text-[28px] font-extrabold text-white leading-none tracking-tight">
                            {hideBalance
                              ? '••••••••'
                              : currencyView === 'NGN'
                              ? `₦${displayBalance.toLocaleString('en-NG')}`
                              : hasUnlimitedEcoin
                              ? 'Unlimited Ecoin'
                              : `${activeEcoinCodes.length} Ecoin`}
                          </p>

                          <AnimatePresence>
                            {balanceDelta !== null && (
                              <motion.span
                                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                                animate={{ opacity: 1, y: -6, scale: 1 }}
                                exit={{ opacity: 0, y: -18 }}
                                transition={{ duration: 0.3 }}
                                className="font-mono-num text-xs font-extrabold text-amber-200 whitespace-nowrap"
                              >
                                +₦{balanceDelta.toLocaleString('en-NG')}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>

                        {requiresUpgradeToEarn ? (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-amber-200 font-semibold">
                            <Crown className="w-3 h-3 text-amber-300 shrink-0" />
                            <span>
                              ₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')} limit reached — upgrade to earn
                            </span>
                          </div>
                        ) : (
                          alreadyClaimedToday && (
                            <div className="mt-1.5 flex items-center gap-1 text-[10.5px] text-purple-100/85 font-medium">
                              <Clock className="w-3 h-3 text-purple-200 shrink-0" />
                              <span>
                                Next bonus in{' '}
                                <span className="font-mono-num font-bold text-white">
                                  {nextClaimCountdown}
                                </span>
                              </span>
                            </div>
                          )
                        )}
                      </div>

                      {requiresUpgradeToEarn ? (
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => navigateTo('upgrade')}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-[11.5px] sm:text-xs inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer bg-amber-300 hover:bg-amber-200 text-[#2e1065] shadow-[0_6px_14px_rgba(15,5,29,0.22)]"
                        >
                          <Crown className="w-3.5 h-3.5 stroke-[2.2]" />
                          <span className="whitespace-nowrap">Upgrade to Earn</span>
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileHover={{ scale: alreadyClaimedToday ? 1 : 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          disabled={isClaiming}
                          onClick={handleDailyClaim}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-[11.5px] sm:text-xs inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer disabled:opacity-75 ${
                            alreadyClaimedToday
                              ? 'bg-white/15 text-purple-100 border border-white/20'
                              : 'bg-white text-[#6d28d9] hover:bg-purple-50 shadow-[0_6px_14px_rgba(15,5,29,0.2)]'
                          }`}
                        >
                          {isClaiming ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : alreadyClaimedToday ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Gift className="w-3.5 h-3.5 stroke-[2.2]" />
                          )}
                          <span className="whitespace-nowrap">
                            {isClaiming
                              ? 'Saving...'
                              : alreadyClaimedToday
                              ? 'Claimed Today'
                              : 'Claim +₦450'}
                          </span>
                        </motion.button>
                      )}
                    </div>

                    {requiresUpgradeToEarn && (
                      <div className="relative z-10 mt-2.5 rounded-xl bg-amber-400/15 border border-amber-300/35 px-3 py-2 flex items-center justify-between gap-2.5">
                        <p className="text-[11px] text-amber-100 leading-snug">
                          You have hit <strong className="text-white">₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')}</strong>. Upgrade your Starter account to resume earning.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigateTo('upgrade')}
                          className="shrink-0 text-[11px] font-extrabold text-amber-200 underline underline-offset-2 hover:text-white cursor-pointer"
                        >
                          Upgrade
                        </button>
                      </div>
                    )}

                    {/* Compact 3-Metric Hairline Strip */}
                    <div className="relative z-10 mt-2.5 pt-2.5 border-t border-white/15 grid grid-cols-3 divide-x divide-white/15">
                      <button
                        type="button"
                        onClick={() => navigateTo('invite')}
                        className="text-left pr-2 hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <p className="text-[10px] text-purple-200/85">Referrals</p>
                        <p className="font-mono-num text-xs sm:text-sm font-extrabold text-white mt-0.5 truncate">
                          {invitesCount}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={handleDailyClaim}
                        className="text-left px-2.5 hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <p className="text-[10px] text-purple-200/85">Check-ins</p>
                        <p className="font-mono-num text-xs sm:text-sm font-extrabold text-white mt-0.5 truncate">
                          {checkInCount}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateTo('history')}
                        className="text-left pl-2.5 hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <p className="text-[10px] text-purple-200/85">Total Earned</p>
                        <p className="font-mono-num text-xs sm:text-sm font-extrabold text-white mt-0.5 truncate">
                          ₦{earnedTotal.toLocaleString('en-NG')}
                        </p>
                      </button>
                    </div>
                  </motion.section>

                  {/* 2. Four Tactile Quick Action Buttons */}
                  <section className="grid grid-cols-4 gap-2 py-0.5">
                    {[
                      {
                        label: 'Buy Ecoin',
                        page: 'ecoin' as SubPageType,
                        icon: CreditCard,
                      },
                      {
                        label: 'Groups',
                        page: 'groups' as SubPageType,
                        icon: Building2,
                      },
                      {
                        label: 'Withdraw',
                        page: 'withdraw' as SubPageType,
                        icon: TrendingUp,
                      },
                      {
                        label: 'Mine',
                        page: 'earn' as SubPageType,
                        icon: Pickaxe,
                      },
                    ].map((action, idx) => {
                      const IconComp = action.icon;
                      return (
                        <motion.button
                          key={action.label}
                          type="button"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: 0.04 + idx * 0.035,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => navigateTo(action.page)}
                          className="flex flex-col items-center group cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded-xl bg-[#7c3aed] group-hover:bg-[#6d28d9] text-white flex items-center justify-center shadow-[0_5px_14px_rgba(124,58,237,0.24)] transition-colors">
                            <IconComp className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
                          </div>
                          <span className="mt-1 text-[11px] sm:text-xs font-semibold text-[#1e1b4b] dark:text-[#e9d5ff] whitespace-nowrap">
                            {action.label}
                          </span>
                        </motion.button>
                      );
                    })}
                  </section>

                  {/* 3. Eight-Service Grid Compact White Card (Prominent Above the Fold) */}
                  <motion.section
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-2xl bg-white dark:bg-[#17092e] p-4 shadow-[0_4px_18px_rgba(124,58,237,0.05)] border border-purple-100 dark:border-[#31175c]"
                  >
                    <h2 className="text-xs font-extrabold text-slate-500 dark:text-[#b794f4] mb-3">
                      Services &amp; Tools
                    </h2>
                    <div className="grid grid-cols-4 gap-y-3.5 gap-x-2">
                      {[
                        { label: 'Airtime', icon: Smartphone, onClick: () => navigateTo('airtime') },
                        { label: 'Data', icon: Wifi, onClick: () => navigateTo('data') },
                        { label: 'Support', icon: Headphones, onClick: () => navigateTo('support') },
                        { label: 'Upgrade', icon: Crown, onClick: () => navigateTo('upgrade') },
                        { label: 'Watch', icon: PlayCircle, onClick: () => navigateTo('watch_earn') },
                        { label: 'History', icon: History, onClick: () => navigateTo('history') },
                        { label: 'Refer', icon: UserPlus, onClick: () => navigateTo('invite') },
                      ].map((svc) => {
                        const IconComp = svc.icon;
                        const showUnreadSupportBadge =
                          svc.label === 'Support' && unreadAdminSupportCount > 0;
                        return (
                          <motion.button
                            key={svc.label}
                            type="button"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.94 }}
                            onClick={svc.onClick}
                            className="flex flex-col items-center group cursor-pointer"
                          >
                            <div className="relative w-11 h-11 rounded-xl bg-[#f3e8ff] dark:bg-[#261147] group-hover:bg-[#e9d5ff] dark:group-hover:bg-[#32175c] flex items-center justify-center text-[#7c3aed] dark:text-[#c084fc] transition-colors">
                              <IconComp className="w-4 h-4 stroke-[2]" />
                              {showUnreadSupportBadge && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-md ring-2 ring-white dark:ring-[#17092e]">
                                  {unreadAdminSupportCount > 9 ? '9+' : unreadAdminSupportCount}
                                </span>
                              )}
                            </div>
                            <span className="mt-1.5 text-xs font-medium text-[#4c4669] dark:text-[#c4b5fd] whitespace-nowrap">
                              {svc.label}
                            </span>
                          </motion.button>
                        );
                      })}

                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={openLeftDrawer}
                        className="flex flex-col items-center group cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-xl bg-[#f3e8ff] dark:bg-[#261147] group-hover:bg-[#e9d5ff] dark:group-hover:bg-[#32175c] flex flex-col items-center justify-center text-[#7c3aed] dark:text-[#c084fc] transition-colors">
                          <MoreHorizontal className="w-4 h-4 stroke-[2.5] mt-0.5" />
                          <ChevronDown className="w-3 h-3 text-[#7c3aed] dark:text-[#c084fc] -mb-1.5 mt-0.5 stroke-[2.5]" />
                        </div>
                        <span className="mt-1.5 text-xs font-medium text-[#4c4669] dark:text-[#c4b5fd] whitespace-nowrap">
                          More
                        </span>
                      </motion.button>
                    </div>
                  </motion.section>
                </div>

                {/* RIGHT / SECONDARY COLUMN */}
                <div className="lg:col-span-5 space-y-3.5">
                  {/* 4. Dynamic Daily Earning Progress Card */}
                  <motion.section
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-2xl bg-white dark:bg-[#17092e] p-4 border border-purple-100 dark:border-[#31175c] shadow-[0_4px_18px_rgba(124,58,237,0.05)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center shrink-0">
                          <Flame className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="text-xs sm:text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                            Daily Earning Progress
                          </h2>
                          <p className="text-[11px] text-slate-500 dark:text-[#b794f4]">
                            {completedDailyMilestones} of 4 milestones completed
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                        {dailyProgressPct}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-purple-100 dark:bg-[#261147] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${dailyProgressPct}%` }}
                        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#a855f7]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigateTo('watch_earn')}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#331860] hover:border-[#7c3aed]/50 text-left transition-colors cursor-pointer"
                      >
                        <p className="text-[11px] font-bold text-[#1e1b4b] dark:text-white">
                          Watch to Earn
                        </p>
                        <p className="text-[10.5px] text-[#7c3aed] dark:text-[#c084fc] font-semibold">
                          Up to +₦6,000
                        </p>
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigateTo('invite')}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#331860] hover:border-[#7c3aed]/50 text-left transition-colors cursor-pointer"
                      >
                        <p className="text-[11px] font-bold text-[#1e1b4b] dark:text-white">
                          Refer &amp; Earn
                        </p>
                        <p className="text-[10.5px] text-[#7c3aed] dark:text-[#c084fc] font-semibold">
                          +₦{REFERRAL_REWARD_AMOUNT.toLocaleString('en-NG')} / friend
                        </p>
                      </motion.button>
                    </div>
                  </motion.section>

                  {/* 5. Live Recent Activity Preview Card */}
                  <motion.section
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-2xl bg-white dark:bg-[#17092e] p-4 border border-purple-100 dark:border-[#31175c] shadow-[0_4px_18px_rgba(124,58,237,0.05)]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                        Recent Activity
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigateTo('history')}
                        className="inline-flex items-center gap-0.5 text-xs font-bold text-[#7c3aed] dark:text-[#c084fc] hover:underline cursor-pointer"
                      >
                        <span>View All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {transactions.length === 0 ? (
                      <div className="py-4 text-center space-y-2">
                        <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
                          No transactions yet. Claim your daily ₦450 bonus or refer a friend to get started.
                        </p>
                        {!alreadyClaimedToday && !requiresUpgradeToEarn && (
                          <button
                            type="button"
                            onClick={handleDailyClaim}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] text-xs font-bold hover:bg-[#e9d5ff] transition-colors cursor-pointer"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>Claim Today&apos;s Bonus</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y divide-purple-100/80 dark:divide-[#2a134f]">
                        {transactions.slice(0, 3).map((tx) => {
                          const isCredit = tx.type === 'credit';
                          const isPending = tx.status === 'Pending';
                          const isFailed = tx.status === 'Failed';
                          const remainingSecs =
                            isPending && tx.verificationExpiresAt
                              ? Math.max(0, Math.ceil((tx.verificationExpiresAt - verificationNow) / 1000))
                              : null;
                          return (
                            <button
                              key={tx.id}
                              type="button"
                              onClick={() => setSelectedReceiptTx(tx)}
                              className="w-full text-left py-2.5 px-1.5 -mx-1.5 first:pt-1.5 last:pb-1 rounded-xl hover:bg-purple-50/70 dark:hover:bg-[#220e42]/70 active:scale-[0.99] transition-all flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                    isPending
                                      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                                      : isFailed
                                      ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                                      : isCredit
                                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-purple-50 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc]'
                                  }`}
                                >
                                  {isPending ? (
                                    <Clock className="w-4 h-4 stroke-[2.2]" />
                                  ) : isFailed ? (
                                    <XCircle className="w-4 h-4 stroke-[2.2]" />
                                  ) : isCredit ? (
                                    <ArrowDownLeft className="w-4 h-4 stroke-[2.2]" />
                                  ) : (
                                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#1e1b4b] dark:text-white truncate">
                                    {tx.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-[#b794f4] mt-0.5 flex items-center gap-1.5 flex-wrap">
                                    <span>{tx.date}</span>
                                    {isPending ? (
                                      <span className="font-bold text-amber-600 dark:text-amber-400">
                                        · Processing
                                        {remainingSecs !== null && !pendingVerificationSub
                                          ? ` (${formatCountdownMMSS(remainingSecs)})`
                                          : ''}
                                      </span>
                                    ) : isFailed ? (
                                      <span className="font-bold text-red-600 dark:text-red-400">
                                        · Failed
                                      </span>
                                    ) : (
                                      <span>· Tap for receipt</span>
                                    )}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <p
                                  className={`font-mono-num text-xs sm:text-sm font-extrabold ${
                                    isFailed
                                      ? 'text-red-600 dark:text-red-400 line-through opacity-80'
                                      : isPending
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : isCredit
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-[#1e1b4b] dark:text-purple-100'
                                  }`}
                                >
                                  {isCredit ? '+' : '-'}₦
                                  {tx.amount.toLocaleString('en-NG')}
                                </p>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#a78bfa]" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </motion.section>

                  {/* 6. Compact Bottom Telecom Promo Banner Card */}
                  <motion.section
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -2 }}
                    onClick={() => navigateTo('airtime')}
                    className="rounded-2xl bg-gradient-to-b from-[#f3e8ff] to-[#e9d5ff] dark:from-[#210d40] dark:to-[#150829] border border-purple-200 dark:border-[#31175c] pt-3.5 px-4 pb-0 overflow-hidden cursor-pointer shadow-xs"
                  >
                    <p className="text-center text-xs sm:text-sm font-bold text-[#7c3aed] dark:text-[#c084fc] mb-3">
                      Top up airtime &amp; data easily and stay connected.
                    </p>

                    <div className="flex items-end justify-between gap-2">
                      <div className="relative w-32 h-24 shrink-0 flex items-end">
                        <div className="w-11 h-18 rounded-md bg-[#1e1b4b] text-white p-1.5 shadow-sm transform -rotate-24 translate-x-1 translate-y-1.5 border border-white/10 flex flex-col justify-between">
                          <span className="text-[9px] font-black text-purple-300">9</span>
                          <span className="text-[6px] text-purple-200">9mobile</span>
                        </div>
                        <div className="w-11 h-18 rounded-md bg-[#7c3aed] text-white p-1.5 shadow-sm transform -rotate-12 -translate-x-3 translate-y-1 border border-white/20 flex flex-col justify-between">
                          <span className="text-[9px] font-extrabold">glo</span>
                          <span className="text-[6px] text-white/80">Data</span>
                        </div>
                        <div className="w-11 h-18 rounded-md bg-[#dc2626] text-white p-1.5 shadow-sm transform -rotate-3 -translate-x-7 translate-y-1 border border-white/20 flex flex-col justify-between">
                          <span className="text-[8px] font-bold">airtel</span>
                          <span className="text-[6px] text-white/80">Top-up</span>
                        </div>
                        <div className="w-12 h-18 rounded-md bg-[#facc15] text-slate-900 p-1.5 shadow-sm transform rotate-12 -translate-x-11 translate-y-1.5 border border-white/40 flex flex-col justify-between">
                          <span className="px-1 py-0.5 rounded-full bg-[#0284c7] text-white text-[7px] font-black italic text-center">
                            MTN
                          </span>
                          <div className="w-full h-4 rounded-xs bg-[#7c3aed]/90" />
                        </div>
                      </div>

                      <div className="w-36 bg-white dark:bg-[#1b0b36] rounded-t-xl border-t-3 border-x-3 border-[#1e1b4b] p-2.5 shadow-md transform rotate-2 translate-y-1">
                        <div className="flex items-center gap-1 text-[9px] font-bold text-[#7c3aed] dark:text-[#c084fc] mb-1.5">
                          <span>←</span>
                          <span>Airtime</span>
                        </div>
                        <div className="space-y-1">
                          <div className="h-4 rounded-xs bg-[#faf7ff] dark:bg-[#110622] px-1.5 flex items-center text-[7px] text-slate-400">
                            Phone number
                          </div>
                          <div className="h-4 rounded-xs bg-[#faf7ff] dark:bg-[#110622] px-1.5 flex items-center justify-between text-[7px] text-slate-400">
                            <span>Select network</span>
                            <span className="w-2 h-2 rounded-xs bg-[#7c3aed]" />
                          </div>
                          <div className="h-4 rounded-xs bg-[#faf7ff] dark:bg-[#110622] px-1.5 flex items-center text-[7px] text-slate-400">
                            Amount
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.section>
                </div>
              </div>
            )}

        {/* ==================== WITHDRAW PAGE ==================== */}
        {subPage === 'withdraw' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-purple-100 dark:border-[#2a134f]">
              <div>
                <p className="text-xs text-[#6b6684] dark:text-[#c4b5fd]">
                  Available Balance
                </p>
                <p className="font-mono-num text-xl font-extrabold text-[#7c3aed] dark:text-[#a855f7]">
                  ₦{balance.toLocaleString('en-NG')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('ecoin')}
                className="px-3 py-1.5 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] text-xs font-bold hover:bg-[#e9d5ff] cursor-pointer"
              >
                Buy Ecoin Code →
              </button>
            </div>

            {/* Everyday Withdrawal Schedule Status */}
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3.5 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-100">
              <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">Withdrawals Are Open Every Day — Cash Out ASAP</p>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-200/90 mt-0.5">
                  Daily payouts are active 7 days a week. Enter your bank details and valid Ecoin code below to withdraw all your earnings now.
                </p>
              </div>
            </div>

            {!isAccountVerified && pendingVerificationWithdrawals.length > 0 && (() => {
              const firstPending = pendingVerificationWithdrawals[0];
              const secsLeft = firstPending.verificationExpiresAt
                ? Math.max(0, Math.ceil((firstPending.verificationExpiresAt - verificationNow) / 1000))
                : 0;
              return (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 p-3.5 space-y-2.5 text-xs text-amber-950 dark:text-amber-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-extrabold">Transfer Processing — Verification Required</p>
                        <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 mt-0.5 leading-relaxed">
                          {pendingVerificationSub
                            ? 'Your ₦12,600 verification receipt is under admin review. Once approved, your withdrawal will show Successful.'
                            : 'Complete your ₦12,600 account verification before the 20-minute timer ends, or your withdrawal will fail (refunded to balance, and the used Ecoin code is gone).'}
                        </p>
                      </div>
                    </div>
                    {!pendingVerificationSub && (
                      <span className="font-mono-num tabular-nums text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-200/70 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 shrink-0">
                        {formatCountdownMMSS(secsLeft)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenVerifyAccount}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer transition-colors"
                  >
                    {pendingVerificationSub ? 'Check Verification Status' : 'Proceed to Verify (₦12,600)'}
                  </button>
                </div>
              );
            })()}

            {withdrawError && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 p-3.5 text-xs text-red-700 dark:text-red-300 space-y-2">
                <div className="flex items-start gap-2 font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                  <span>{withdrawError}</span>
                </div>
                {withdrawError.toLowerCase().includes('ecoin') && (
                  <button
                    type="button"
                    onClick={() => navigateTo('ecoin')}
                    className="inline-block font-bold text-[#7c3aed] dark:text-[#c084fc] underline cursor-pointer"
                  >
                    Click here to Purchase an Ecoin Code
                  </button>
                )}
              </div>
            )}

            {withdrawSuccess && (
              <div className="rounded-xl bg-purple-50 dark:bg-[#220e42] border border-purple-200 dark:border-[#3b1c6e] p-3.5 text-xs text-[#4c1d95] dark:text-purple-200 font-medium">
                {withdrawSuccess}
              </div>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-3.5" noValidate>
              {/* 1. Account Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={withdrawAccountNumber}
                  onChange={(e) => {
                    setWithdrawAccountNumber(e.target.value.replace(/\D/g, ''));
                    if (withdrawError) setWithdrawError('');
                  }}
                  placeholder="Enter 10-digit account number"
                  required
                  className="font-mono-num w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                />
              </div>

              {/* 2. Select Bank */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                  Select Bank
                </label>
                <select
                  value={withdrawBank}
                  onChange={(e) => {
                    setWithdrawBank(e.target.value);
                    if (withdrawError) setWithdrawError('');
                  }}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                >
                  <option value="">-- Choose your bank --</option>
                  {NIGERIAN_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Account Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  value={withdrawAccountName}
                  onChange={(e) => {
                    setWithdrawAccountName(e.target.value);
                    if (withdrawError) setWithdrawError('');
                  }}
                  placeholder="Enter account holder full name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                />
              </div>

              {/* Withdrawal Amount */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                  Amount to Withdraw (₦)
                </label>
                <input
                  type="number"
                  min="100"
                  value={withdrawAmount}
                  onChange={(e) => {
                    setWithdrawAmount(e.target.value);
                    if (withdrawError) setWithdrawError('');
                  }}
                  placeholder="Enter withdrawal amount"
                  required
                  className="font-mono-num w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                />
              </div>

              {/* 4. Enter Ecoin Code */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100">
                    Enter Ecoin Code
                  </label>
                  <button
                    type="button"
                    onClick={() => navigateTo('ecoin')}
                    className="text-[11px] font-bold text-[#7c3aed] dark:text-[#c084fc] hover:underline cursor-pointer"
                  >
                    Need Ecoin Code? Buy Here
                  </button>
                </div>

                {activeEcoinCodes.length > 0 && (
                  <div className="mb-2.5 p-3 rounded-xl bg-[#f3e8ff]/80 dark:bg-[#220e42] border border-purple-200 dark:border-[#3b1c6e] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold text-[#7c3aed] dark:text-[#c084fc] flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Your Available Ecoin{activeEcoinCodes.length > 1 ? ' Codes' : ' Code'}
                        </span>
                      </p>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-[#c4b5fd]">
                        Copy or tap Use
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {activeEcoinCodes.map((code) => {
                        const isApplied =
                          withdrawEcoinCode.trim().toUpperCase() === code.trim().toUpperCase();
                        const isCodeUnlimited = isUnlimitedEcoinCode(code, unlimitedApprovedCodes);
                        return (
                          <div
                            key={code}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white dark:bg-[#150829] border border-purple-200/80 dark:border-[#331860]"
                          >
                            <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono-num text-xs font-extrabold tracking-wider text-[#1e1b4b] dark:text-white truncate">
                                {code}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase tracking-wide ${
                                  isCodeUnlimited
                                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-purple-100 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc]'
                                }`}
                              >
                                {isCodeUnlimited ? 'Unlimited' : '1-Time Use'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyCode(code)}
                                className="px-2.5 py-1 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#e9d5ff] dark:hover:bg-[#32175c] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setWithdrawEcoinCode(code.toUpperCase());
                                  if (withdrawError) setWithdrawError('');
                                  showToast(`Ecoin code ${code} applied.`);
                                }}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  isApplied
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white'
                                }`}
                              >
                                {isApplied && <CheckCircle2 className="w-3 h-3" />}
                                <span>{isApplied ? 'Using' : 'Use'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#7c3aed] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={withdrawEcoinCode}
                    onChange={(e) => {
                      setWithdrawEcoinCode(e.target.value.toUpperCase());
                      if (withdrawError) setWithdrawError('');
                    }}
                    placeholder="Enter purchased Ecoin code (e.g. EC-123456)"
                    required
                    className="font-mono-num w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm uppercase tracking-wider focus:outline-none focus:border-[#7c3aed]"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#b794f4] mt-1">
                  Standard Ecoin codes can only be used once and disappear after withdrawal.{' '}
                  <strong className="text-[#7c3aed] dark:text-[#c084fc]">VIP Unlimited Ecoin</strong>{' '}
                  allows unlimited withdrawals.
                </p>
              </div>

              <button
                type="submit"
                disabled={isWithdrawing}
                className="w-full py-3 rounded-full font-bold text-xs sm:text-sm transition-all mt-2 bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-[0.99] text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {isWithdrawing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Withdrawal...</span>
                  </>
                ) : (
                  <span>Withdraw Now</span>
                )}
              </button>
            </form>
          </section>
        )}

        {/* ==================== BUY ECOIN PAGE (SELECT PLAN ONLY) ==================== */}
        {subPage === 'ecoin' && isOnline && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-4">
            <div className="p-3.5 rounded-xl bg-[#f3e8ff] dark:bg-[#220e42] border border-purple-200 dark:border-[#3b1c6e]">
              <h2 className="text-sm font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                Purchase Ecoin Withdrawal Code
              </h2>
              <p className="text-xs text-slate-600 dark:text-purple-100/90 mt-1 leading-relaxed">
                Select an Ecoin plan below to get your payment details and activate
                withdrawals.
              </p>
            </div>

            {pendingEcoinSub && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                    <p className="font-extrabold">
                      Pending Ecoin Payment Under Review
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-200/90 mt-0.5">
                      Receipt <strong>{pendingEcoinSub.receiptName}</strong> (₦
                      {pendingEcoinSub.amount.toLocaleString('en-NG')}) is awaiting admin
                      review. You cannot upload another Ecoin payment until it is approved
                      or declined.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartPurchaseCoin(pendingEcoinSub.plan)}
                  className="w-full py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-amber-950 font-extrabold text-xs cursor-pointer"
                >
                  View / Check Approval Status
                </button>
              </div>
            )}

            {activeEcoinCodes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-purple-200">
                  Your Available Ecoin Codes ({activeEcoinCodes.length}):
                </p>
                <div className="space-y-1.5">
                  {activeEcoinCodes.map((code) => {
                    const isCodeUnlimited = isUnlimitedEcoinCode(code, unlimitedApprovedCodes);
                    return (
                      <div
                        key={code}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span className="font-mono-num font-bold text-[#7c3aed] dark:text-[#c084fc]">
                            {code}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase tracking-wide ${
                              isCodeUnlimited
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                : 'bg-purple-100 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc]'
                            }`}
                          >
                            {isCodeUnlimited ? 'Unlimited' : '1-Time Use'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(code)}
                            className="text-slate-500 hover:text-[#7c3aed] font-semibold cursor-pointer"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setWithdrawEcoinCode(code);
                              navigateTo('withdraw');
                            }}
                            className="text-[#7c3aed] dark:text-[#c084fc] font-bold hover:underline cursor-pointer"
                          >
                            Use to Withdraw →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-2">
                  Select Plan
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(pendingEcoinSub)}
                    onClick={() => handleStartPurchaseCoin('standard')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      pendingEcoinSub
                        ? 'opacity-55 cursor-not-allowed border-purple-200 dark:border-[#331860] bg-[#faf7ff] dark:bg-[#110622]'
                        : selectedEcoinPlan === 'standard'
                          ? 'border-[#7c3aed] bg-[#f3e8ff] dark:bg-[#261147] cursor-pointer'
                          : 'border-purple-200 dark:border-[#331860] bg-[#faf7ff] dark:bg-[#110622] cursor-pointer'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1e1b4b] dark:text-white">
                      Standard Ecoin
                    </p>
                    <p className="font-mono-num text-base font-extrabold text-[#7c3aed] dark:text-[#c084fc] mt-1">
                      ₦{ecoinPrices.standardPrice.toLocaleString('en-NG')}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-purple-200/70 mt-0.5">
                      1-Time Use (1 Withdrawal)
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(pendingEcoinSub)}
                    onClick={() => handleStartPurchaseCoin('pro')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      pendingEcoinSub
                        ? 'opacity-55 cursor-not-allowed border-purple-200 dark:border-[#331860] bg-[#faf7ff] dark:bg-[#110622]'
                        : selectedEcoinPlan === 'pro'
                          ? 'border-[#7c3aed] bg-[#f3e8ff] dark:bg-[#261147] cursor-pointer'
                          : 'border-purple-200 dark:border-[#331860] bg-[#faf7ff] dark:bg-[#110622] cursor-pointer'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1e1b4b] dark:text-white">
                      VIP Unlimited
                    </p>
                    <p className="font-mono-num text-base font-extrabold text-[#7c3aed] dark:text-[#c084fc] mt-1">
                      ₦{ecoinPrices.proPrice.toLocaleString('en-NG')}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-purple-200/70 mt-0.5">
                      Unlimited Withdrawals
                    </p>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={Boolean(pendingEcoinSub)}
                onClick={() => handleStartPurchaseCoin(selectedEcoinPlan)}
                className={`w-full py-3 rounded-full font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 ${
                  pendingEcoinSub
                    ? 'bg-purple-200 dark:bg-[#261147] text-purple-600 dark:text-purple-300 cursor-not-allowed'
                    : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer'
                }`}
              >
                <span>
                  {pendingEcoinSub
                    ? 'Awaiting Review of Current Upload'
                    : `Purchase Coin (₦${(selectedEcoinPlan === 'standard'
                        ? ecoinPrices.standardPrice
                        : ecoinPrices.proPrice
                      ).toLocaleString('en-NG')})`}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* ==================== ECOIN COMPANY PAYMENT & UPLOAD PAGE ==================== */}
        {subPage === 'ecoin_payment' && isOnline && (
          <CompanyPaymentView
            planLabel={selectedEcoinPlan === 'standard' ? 'Standard Ecoin' : 'VIP Unlimited Ecoin'}
            planSubtext={
              selectedEcoinPlan === 'standard'
                ? '1-Time Withdrawal Code'
                : 'Unlimited Withdrawals'
            }
            amount={
              selectedEcoinPlan === 'standard'
                ? ecoinPrices.standardPrice
                : ecoinPrices.proPrice
            }
            companyBank={companyBank}
            isLoading={isLoadingPaymentPage}
            status={paymentApprovalStatus}
            hasPendingSubmission={Boolean(pendingEcoinSub)}
            pendingReceiptName={pendingEcoinSub?.receiptName}
            pendingNote="You cannot upload another receipt until this payment is approved or declined."
            fileInputRef={ecoinFileInputRef}
            proofFileName={paymentProofFile}
            proofPreviewUrl={paymentProofPreview}
            proofLocalUrl={paymentProofLocalUrl}
            proofMeta={paymentProofMeta}
            onFileChange={handleUploadProofChange}
            onClearProof={handleClearPaymentProof}
            onSubmitPayment={handleSubmitPaymentForApproval}
            onCheckApproval={handleCheckCompanyApproval}
            onRetryDeclined={() => {
              handleClearPaymentProof();
              setPaymentApprovalStatus('idle');
            }}
            onCopyField={handleCopyPaymentField}
            approvedContent={
              newlyGeneratedCode ? (
                <div className="text-center py-2 space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-[#1e1b4b] dark:text-white">
                      Payment Approved
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-[#c4b5fd]">
                      Your Ecoin withdrawal code is ready to use:
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-[#110622] border border-slate-200 dark:border-[#331860] rounded-2xl px-4 py-3.5">
                    <span className="font-mono-num tabular-nums text-lg font-extrabold tracking-wider text-[#7c3aed] dark:text-[#c084fc]">
                      {newlyGeneratedCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(newlyGeneratedCode)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-3.5 py-2 rounded-xl cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawEcoinCode(newlyGeneratedCode);
                      navigateTo('withdraw');
                    }}
                    className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-semibold text-sm cursor-pointer transition-colors"
                  >
                    Go to Withdraw Page
                  </button>
                </div>
              ) : undefined
            }
          />
        )}

        {/* ==================== UTILITY PAGES (AIRTIME / DATA) ==================== */}
        {(subPage === 'airtime' || subPage === 'data') && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-4">
            {accountTier === 'Starter' ? (
              <div className="text-center py-4 space-y-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mx-auto">
                  <Crown className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                    Upgrade Required for {subPage === 'airtime' ? 'Airtime' : 'Data'}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
                    Your account is currently on the <strong>Starter</strong> tier.
                    Please upgrade your account to Silver or a higher VIP tier to buy{' '}
                    {subPage === 'airtime' ? 'Airtime' : 'Data'}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('upgrade')}
                  className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs sm:text-sm shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer"
                >
                  Upgrade Account Now
                </button>
              </div>
            ) : (
              <>
                {serviceStatus && (
                  <div className="p-3 rounded-xl bg-[#f3e8ff] dark:bg-[#220e42] text-xs font-semibold text-[#7c3aed] dark:text-[#c084fc]">
                    {serviceStatus}
                  </div>
                )}

                <form
                  onSubmit={handleServiceSubmit(pageTitleMap[subPage])}
                  className="space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1.5">
                      Select Network / Provider
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['MTN', 'Airtel', 'Glo', '9mobile'].map((provider) => (
                        <button
                          key={provider}
                          type="button"
                          onClick={() => setServiceNetwork(provider)}
                          className={`py-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            serviceNetwork === provider
                              ? 'bg-[#7c3aed] text-white border-[#7c3aed]'
                              : 'bg-[#faf7ff] dark:bg-[#110622] text-slate-700 dark:text-purple-100 border-purple-200 dark:border-[#331860]'
                          }`}
                        >
                          {provider}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={servicePhone}
                      onChange={(e) => setServicePhone(e.target.value)}
                      placeholder="0803 000 0000"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-purple-100 mb-1">
                      Amount (₦)
                    </label>
                    <input
                      type="number"
                      min="50"
                      value={serviceAmount}
                      onChange={(e) => setServiceAmount(e.target.value)}
                      placeholder="Enter amount in Naira"
                      required
                      className="font-mono-num w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    Continue &amp; Pay
                  </button>
                </form>
              </>
            )}
          </section>
        )}

        {/* ==================== UPGRADE PAGE ==================== */}
        {subPage === 'upgrade' && isOnline && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-4">
            <div className="p-3.5 rounded-xl bg-[#f3e8ff] dark:bg-[#220e42] flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd]">
                  Current Account Tier
                </p>
                <h2 className="text-sm font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                  {accountTier} Member
                </h2>
                <p className="text-[11px] font-semibold text-slate-600 dark:text-[#d8b4fe] mt-0.5">
                  Mining: +₦{miningTierConfig.rewardPerBlock.toLocaleString('en-NG')}/block ·{' '}
                  {miningTierConfig.maxBlocksPerDay} blocks/day
                </p>
              </div>
              <Crown className="w-6 h-6 text-[#7c3aed] dark:text-[#c084fc] shrink-0" />
            </div>

            {pendingUpgradeSub && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                    <p className="font-extrabold">
                      Pending {pendingUpgradeSub.tier} Upgrade Under Review
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-200/90 mt-0.5">
                      Receipt <strong>{pendingUpgradeSub.receiptName}</strong> (₦
                      {pendingUpgradeSub.amount.toLocaleString('en-NG')}) is awaiting admin
                      review. You cannot upload another upgrade payment until it is approved
                      or declined.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleStartUpgradePayment(pendingUpgradeSub.tier, pendingUpgradeSub.amount)
                  }
                  className="w-full py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-amber-950 font-extrabold text-xs cursor-pointer"
                >
                  View / Check Approval Status
                </button>
              </div>
            )}

            {requiresUpgradeToEarn && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                  <p className="font-extrabold">
                    Earning Paused at ₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')}
                  </p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-200/90 mt-0.5">
                    Your Starter balance has hit the ₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')} limit. Upgrade to any plan below to remove the cap and boost your daily mining and bonus earnings.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3.5">
              {UPGRADE_PLAN_OPTIONS.map((plan) => {
                const planRank = ACCOUNT_TIER_RANK[plan.tier];
                const currentRank = ACCOUNT_TIER_RANK[accountTier];
                const isCurrent = accountTier === plan.tier;
                const isLowerTier = planRank < currentRank;
                const isBlockedByPending = Boolean(pendingUpgradeSub);
                const isDisabled = isCurrent || isLowerTier || isBlockedByPending;
                const planStats = TIER_MINING_CONFIG[plan.tier];
                const maxDailyMining = planStats.rewardPerBlock * planStats.maxBlocksPerDay;

                const cardAccentClasses =
                  plan.accent === 'amber'
                    ? 'bg-gradient-to-br from-[#fffbeb] via-[#faf5ff] to-[#f3e8ff] dark:from-[#261508] dark:via-[#1b0b33] dark:to-[#140729] border-amber-300 dark:border-amber-600/60 shadow-sm'
                    : plan.accent === 'teal'
                    ? 'bg-gradient-to-br from-[#f0fdfa] via-[#faf7ff] to-[#f5f3ff] dark:from-[#082224] dark:via-[#160a2c] dark:to-[#110622] border-teal-300 dark:border-teal-600/60 shadow-sm'
                    : plan.accent === 'indigo'
                    ? 'bg-gradient-to-br from-[#eef2ff] via-[#faf7ff] to-[#f5f3ff] dark:from-[#121138] dark:via-[#15092b] dark:to-[#110622] border-indigo-200 dark:border-indigo-700/60'
                    : plan.accent === 'purple'
                    ? 'bg-[#faf7ff] dark:bg-[#140729] border-purple-300 dark:border-[#5b21b6] shadow-xs'
                    : 'bg-[#faf7ff] dark:bg-[#110622] border-purple-200 dark:border-[#331860]';

                const badgeClasses =
                  plan.accent === 'amber'
                    ? 'bg-amber-500 text-amber-950'
                    : plan.accent === 'teal'
                    ? 'bg-[#0d827c] text-white'
                    : 'bg-[#7c3aed] text-white';

                const ctaClasses = isDisabled
                  ? 'bg-purple-100 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] cursor-not-allowed opacity-75'
                  : plan.accent === 'amber'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-amber-950 shadow-sm cursor-pointer'
                  : plan.accent === 'teal'
                  ? 'bg-gradient-to-r from-[#0e8c85] to-[#0a6d68] hover:from-[#0c7e78] hover:to-[#085f5a] text-white shadow-sm cursor-pointer'
                  : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white cursor-pointer';

                return (
                  <div
                    key={plan.tier}
                    className={`p-4 rounded-2xl border space-y-3 ${cardAccentClasses}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                            {plan.title}
                          </p>
                          {plan.badge && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide uppercase ${badgeClasses}`}
                            >
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-[#c4b5fd]">
                          Up to ₦{maxDailyMining.toLocaleString('en-NG')}/day from mining
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-extrabold text-[#7c3aed] dark:text-[#c084fc] shrink-0">
                        ₦{plan.fee.toLocaleString('en-NG')}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-white/80 dark:bg-[#0f051d]/70 border border-purple-100 dark:border-[#31175c] px-2.5 py-2">
                        <p className="text-[10px] text-slate-500 dark:text-[#b794f4] font-semibold">
                          Per Block
                        </p>
                        <p className="font-mono-num text-xs font-extrabold text-[#1e1b4b] dark:text-white mt-0.5">
                          +₦{planStats.rewardPerBlock.toLocaleString('en-NG')}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/80 dark:bg-[#0f051d]/70 border border-purple-100 dark:border-[#31175c] px-2.5 py-2">
                        <p className="text-[10px] text-slate-500 dark:text-[#b794f4] font-semibold">
                          Daily Limit
                        </p>
                        <p className="font-mono-num text-xs font-extrabold text-[#1e1b4b] dark:text-white mt-0.5">
                          {planStats.maxBlocksPerDay} blocks
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/80 dark:bg-[#0f051d]/70 border border-purple-100 dark:border-[#31175c] px-2.5 py-2">
                        <p className="text-[10px] text-slate-500 dark:text-[#b794f4] font-semibold">
                          AI Bonus
                        </p>
                        <p className="font-mono-num text-xs font-extrabold text-[#1e1b4b] dark:text-white mt-0.5">
                          {planStats.aiTrainingReward > 0
                            ? `+₦${planStats.aiTrainingReward.toLocaleString('en-NG')}`
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <ul className="space-y-1.5">
                      {plan.benefits.map((benefit) => (
                        <li
                          key={benefit}
                          className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-[#d8b4fe] leading-relaxed"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#7c3aed] dark:text-[#c084fc] shrink-0 mt-0.5" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleStartUpgradePayment(plan.tier, plan.fee)}
                      className={`w-full py-2.5 rounded-full font-extrabold text-xs transition-colors ${ctaClasses}`}
                    >
                      {isCurrent
                        ? 'Active Plan'
                        : isLowerTier
                          ? 'Included in Your Plan'
                          : isBlockedByPending
                            ? 'Awaiting Review of Current Upload'
                            : `Upgrade to ${plan.title}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== UPGRADE COMPANY PAYMENT & UPLOAD PAGE ==================== */}
        {subPage === 'upgrade_payment' && isOnline && (
          <CompanyPaymentView
            planLabel={`${pendingUpgradeSub?.tier || selectedUpgradePlan.tier} Tier`}
            planSubtext="Account Upgrade"
            amount={pendingUpgradeSub?.amount || selectedUpgradePlan.fee}
            companyBank={companyBank}
            isLoading={isLoadingUpgradePayment}
            status={upgradeApprovalStatus}
            hasPendingSubmission={Boolean(pendingUpgradeSub)}
            pendingReceiptName={pendingUpgradeSub?.receiptName}
            pendingNote="You cannot upload another upgrade receipt until this payment is approved or declined."
            fileInputRef={upgradeFileInputRef}
            proofFileName={upgradeProofFile}
            proofPreviewUrl={upgradeProofPreview}
            proofLocalUrl={upgradeProofLocalUrl}
            proofMeta={upgradeProofMeta}
            onFileChange={handleUpgradeProofChange}
            onClearProof={handleClearUpgradeProof}
            onSubmitPayment={handleSubmitUpgradeForApproval}
            onCheckApproval={handleCheckUpgradeApproval}
            onRetryDeclined={() => {
              handleClearUpgradeProof();
              setUpgradeApprovalStatus('idle');
            }}
            onCopyField={handleCopyPaymentField}
            approvedContent={
              <div className="text-center py-2 space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-bold text-[#1e1b4b] dark:text-white">
                    Account Upgraded to {accountTier}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#c4b5fd]">
                    Your higher mining rate and tier benefits are now active on your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('earn')}
                  className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-semibold text-sm cursor-pointer transition-colors"
                >
                  Start Mining Now
                </button>
              </div>
            }
          />
        )}

        {/* ==================== ACCOUNT VERIFICATION (₦12,600) PAYMENT PAGE ==================== */}
        {subPage === 'verify_account' && isOnline && (
          <div className="space-y-4">
            {!isAccountVerified && verificationApprovalStatus !== 'approved' && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 p-4 space-y-2 text-xs text-amber-950 dark:text-amber-100">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold">
                    <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Complete Account Verification</span>
                  </div>
                  {pendingVerificationWithdrawals[0]?.verificationExpiresAt &&
                    !pendingVerificationSub &&
                    verificationApprovalStatus !== 'pending' && (
                      <span className="font-mono-num tabular-nums font-extrabold px-2.5 py-1 rounded-lg bg-amber-200/80 dark:bg-amber-900/70 text-amber-950 dark:text-amber-100">
                        {formatCountdownMMSS(
                          Math.max(
                            0,
                            Math.ceil(
                              (pendingVerificationWithdrawals[0].verificationExpiresAt -
                                verificationNow) /
                                1000
                            )
                          )
                        )}{' '}
                        left
                      </span>
                    )}
                </div>
                <p className="text-[11.5px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  {pendingVerificationSub || verificationApprovalStatus === 'pending'
                    ? 'Your ₦12,600 verification receipt has been received and is awaiting admin approval. Once approved, your withdrawal will immediately show Successful in Transaction History.'
                    : 'Pay ₦12,600 into the EverMore company account below and upload your transfer receipt to verify your account for withdrawals. If you fail to verify within 20 minutes, your pending withdrawal will show Failed, the amount will be refunded to your balance, and the Ecoin code you used will be gone.'}
                </p>
              </div>
            )}

            <CompanyPaymentView
              planLabel="Account Verification"
              planSubtext="One-Time Withdrawal Verification"
              amount={ACCOUNT_VERIFICATION_FEE}
              companyBank={companyBank}
              isLoading={isLoadingVerificationPayment}
              status={isAccountVerified ? 'approved' : verificationApprovalStatus}
              hasPendingSubmission={Boolean(pendingVerificationSub) && !isAccountVerified}
              pendingReceiptName={pendingVerificationSub?.receiptName}
              pendingNote="Once admin approves your verification receipt, your pending withdrawal will automatically change to Successful in Transaction History."
              fileInputRef={verificationFileInputRef}
              proofFileName={verificationProofFile}
              proofPreviewUrl={verificationProofPreview}
              proofLocalUrl={verificationProofLocalUrl}
              proofMeta={verificationProofMeta}
              onFileChange={handleVerificationProofChange}
              onClearProof={handleClearVerificationProof}
              onSubmitPayment={handleSubmitVerificationForApproval}
              onCheckApproval={handleCheckVerificationApproval}
              onRetryDeclined={() => {
                handleClearVerificationProof();
                setVerificationApprovalStatus('idle');
              }}
              onCopyField={handleCopyPaymentField}
              approvedContent={
                <div className="text-center py-2 space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base sm:text-lg font-bold text-[#1e1b4b] dark:text-white">
                      Account Verified Successfully
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
                      Your account is now verified for withdrawals. Your transfer now shows{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">Successful</strong>{' '}
                      in Transaction History.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('history')}
                      className="min-h-[48px] py-3 px-4 rounded-xl border border-purple-200 dark:border-[#3b1c6e] text-[#7c3aed] dark:text-[#c084fc] hover:bg-purple-50 dark:hover:bg-[#220e42] font-semibold text-sm cursor-pointer transition-colors"
                    >
                      View History
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('withdraw')}
                      className="min-h-[48px] py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer transition-colors"
                    >
                      Withdraw Now
                    </button>
                  </div>
                </div>
              }
            />
          </div>
        )}

        {/* ==================== WATCH TO EARN PAGE ==================== */}
        {subPage === 'watch_earn' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-4">
            {accountTier === 'Starter' ? (
              <div className="text-center py-4 space-y-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mx-auto">
                  <Crown className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                    Upgrade Required to Open Watch to Earn
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
                    Your account is currently on the <strong>Starter</strong> tier.
                    Please upgrade your account to Silver or a higher VIP tier to unlock
                    Watch to Earn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('upgrade')}
                  className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs sm:text-sm shadow-[0_4px_14px_rgba(124,58,237,0.3)] cursor-pointer"
                >
                  Upgrade Account Now
                </button>
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-[#f3e8ff] dark:bg-[#220e42]">
                  <h2 className="text-sm font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                    Watch Videos &amp; Earn Instant Rewards
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-[#c4b5fd] mt-1">
                    Watch short featured clips below for 5 seconds to add Naira
                    rewards to your balance.
                  </p>
                </div>

                {activeWatchVideo && (
                  <div className="p-4 rounded-xl bg-[#1e1b4b] text-white space-y-2.5 text-center">
                    <PlayCircle className="w-8 h-8 text-[#c084fc] mx-auto animate-pulse" />
                    <p className="text-xs font-bold">{activeWatchVideo.title}</p>
                    <p className="text-[11px] text-purple-200">
                      Watching... Reward unlocks in{' '}
                      <span className="font-mono-num font-extrabold text-white">
                        {watchSecondsLeft}s
                      </span>
                    </p>
                  </div>
                )}

                <div className="space-y-2.5">
                  {[
                    { id: 'vid-1', title: 'EverMore Wallet Intro', duration: '5s', reward: 1500 },
                    { id: 'vid-2', title: 'Partner Brand Spotlight', duration: '5s', reward: 2000 },
                    { id: 'vid-3', title: 'Daily Cashback Promo Clip', duration: '5s', reward: 2500 },
                  ].map((video) => {
                    const alreadyWatched = watchedVideoIds.includes(video.id);
                    const isWatching = activeWatchVideo?.id === video.id;
                    return (
                      <div
                        key={video.id}
                        className="p-3.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#1e1b4b] dark:text-white">
                            {video.title}
                          </p>
                          <p className="text-[11px] text-[#7c3aed] dark:text-[#c084fc] font-semibold mt-0.5">
                            +₦{video.reward.toLocaleString('en-NG')} · {video.duration}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyWatched || Boolean(activeWatchVideo)}
                          onClick={() => {
                            setActiveWatchVideo({
                              id: video.id,
                              title: video.title,
                              reward: video.reward,
                            });
                            setWatchSecondsLeft(5);
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                            alreadyWatched
                              ? 'bg-purple-100 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc]'
                              : isWatching
                              ? 'bg-[#6d28d9] text-white'
                              : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white cursor-pointer'
                          }`}
                        >
                          {alreadyWatched ? 'Earned' : isWatching ? 'Watching...' : 'Watch'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {/* ==================== HISTORY PAGE ==================== */}
        {subPage === 'history' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                Recent Activity
              </h2>
              <span className="text-[11px] font-bold text-[#7c3aed] dark:text-[#c084fc]">
                {transactions.length} {transactions.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {!isAccountVerified && pendingVerificationWithdrawals.length > 0 && (() => {
              const firstPending = pendingVerificationWithdrawals[0];
              const secsLeft = firstPending.verificationExpiresAt
                ? Math.max(0, Math.ceil((firstPending.verificationExpiresAt - verificationNow) / 1000))
                : 0;
              return (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 p-3.5 space-y-2 text-xs text-amber-950 dark:text-amber-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>Withdrawal Pending Verification</span>
                    </span>
                    {!pendingVerificationSub && (
                      <span className="font-mono-num tabular-nums font-extrabold text-amber-800 dark:text-amber-200">
                        {formatCountdownMMSS(secsLeft)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                    {pendingVerificationSub
                      ? 'Your ₦12,600 verification payment is awaiting admin approval. Once approved, your transfer will show Successful.'
                      : 'Verify your account (₦12,600) before the 20-minute window expires, or the transfer will show Failed, refund to your balance, and your Ecoin code will be gone.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenVerifyAccount}
                    className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer transition-colors"
                  >
                    {pendingVerificationSub ? 'Check Verification Status' : 'Proceed to Verify'}
                  </button>
                </div>
              );
            })()}

            {transactions.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <History className="w-7 h-7 text-purple-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-[#c4b5fd]">
                  No transactions yet.
                </p>
                <p className="text-[11px] text-slate-400 dark:text-[#b794f4]">
                  Claim your daily bonus or watch videos to see your history here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500 dark:text-[#b794f4]">
                  Tap any transaction below to view or save its receipt.
                </p>
                <div className="divide-y divide-purple-100 dark:divide-[#2a134f]">
                  {transactions.map((tx) => {
                    const isCredit = tx.type === 'credit';
                    const isPending = tx.status === 'Pending';
                    const isFailed = tx.status === 'Failed';
                    const remainingSecs =
                      isPending && tx.verificationExpiresAt
                        ? Math.max(0, Math.ceil((tx.verificationExpiresAt - verificationNow) / 1000))
                        : null;
                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => setSelectedReceiptTx(tx)}
                        className="w-full text-left py-3 px-2 -mx-2 rounded-xl hover:bg-purple-50/80 dark:hover:bg-[#220e42]/80 active:scale-[0.99] transition-all flex items-center justify-between gap-2.5 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              isPending
                                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                                : isFailed
                                ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                                : isCredit
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                                : 'bg-purple-50 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc]'
                            }`}
                          >
                            {isPending ? (
                              <Clock className="w-4 h-4 stroke-[2.2]" />
                            ) : isFailed ? (
                              <XCircle className="w-4 h-4 stroke-[2.2]" />
                            ) : isCredit ? (
                              <ArrowDownLeft className="w-4 h-4 stroke-[2.2]" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#1e1b4b] dark:text-white truncate">
                              {tx.title}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500 dark:text-[#b794f4] mt-0.5">
                              <span>{tx.date}</span>
                              {isPending ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                                  Processing
                                  {remainingSecs !== null && !pendingVerificationSub
                                    ? ` · ${formatCountdownMMSS(remainingSecs)}`
                                    : ''}
                                </span>
                              ) : isFailed ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold text-[10px]">
                                  Failed · Refunded
                                </span>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  · Successful
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`font-mono-num font-extrabold ${
                              isFailed
                                ? 'text-red-600 dark:text-red-400 line-through opacity-80'
                                : isPending
                                ? 'text-amber-600 dark:text-amber-400'
                                : isCredit
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isCredit ? '+' : '-'}₦
                            {tx.amount.toLocaleString('en-NG')}
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#a78bfa]" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ==================== MINE PAGE ==================== */}
        {subPage === 'earn' && (() => {
          const ringRadius = 102;
          const ringCircumference = 2 * Math.PI * ringRadius;
          const dailyProgressPct = Math.min(
            100,
            Math.round((blocksMinedToday / miningTierConfig.maxBlocksPerDay) * 100)
          );
          // Match the vibrant purple-to-blue arc around the dial
          const visualArcFraction = isMiningBlock
            ? Math.max(0.18, blockProgress / 100)
            : isCreditingBlock
            ? 1
            : remainingBlocksToday === 0
            ? 1
            : 0.58;
          const ringDashOffset = ringCircumference * (1 - visualArcFraction);

          return (
            <section className="space-y-4">
              {requiresUpgradeToEarn ? (
                <div className="rounded-3xl bg-white dark:bg-[#17092e] p-6 shadow-md border border-purple-100 dark:border-[#31175c] text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                    <Crown className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base sm:text-lg font-extrabold text-[#1e1b4b] dark:text-white">
                      Account Upgrade Required to Continue Mining
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-[#c4b5fd] leading-relaxed max-w-md mx-auto">
                      Your dashboard balance has reached{' '}
                      <strong className="text-[#1e1b4b] dark:text-white">
                        ₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')}
                      </strong>{' '}
                      on a Starter account. Upgrade to <strong>Silver</strong>,{' '}
                      <strong>Gold VIP</strong>, or a higher VIP tier to mine more blocks daily and unlock higher rewards per block.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigateTo('upgrade')}
                    className="w-full min-h-[48px] py-3 rounded-2xl bg-gradient-to-r from-[#0e8c85] to-[#0a6d68] hover:from-[#0c7e78] hover:to-[#085f5a] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                    <span>Upgrade to mine more</span>
                  </motion.button>
                </div>
              ) : (
                <>
                  {/* Top Deep Teal Available Balance Banner */}
                  <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0f8a83] via-[#0c726d] to-[#06524e] px-5 py-5 text-white shadow-[0_14px_30px_rgba(12,114,109,0.28)]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/10"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-16 right-8 w-40 h-40 rounded-full bg-teal-300/10"
                    />
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold tracking-wider uppercase text-teal-100/85">
                          Available Balance
                        </p>
                        <p className="font-mono-num text-2xl sm:text-[28px] font-extrabold text-white tracking-tight mt-0.5 truncate">
                          ₦
                          {displayBalance.toLocaleString('en-NG', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                      <div className="px-3.5 py-2 rounded-full bg-white/12 border border-white/25 text-white font-mono-num text-xs font-bold whitespace-nowrap shrink-0 backdrop-blur-xs">
                        +₦{miningTierConfig.rewardPerBlock.toLocaleString('en-NG')} / block
                      </div>
                    </div>
                  </div>

                  {/* Center Mining Console Card */}
                  <div className="rounded-[28px] bg-white dark:bg-[#17092e] border border-slate-100 dark:border-[#31175c] shadow-[0_12px_32px_rgba(15,23,42,0.06)] px-5 pt-7 pb-6 space-y-6">
                    {/* Interactive Circular Mining Dial */}
                    <div className="flex flex-col items-center justify-center">
                      <motion.button
                        type="button"
                        whileTap={{ scale: isMiningBlock || isCreditingBlock ? 1 : 0.96 }}
                        onClick={handleStartBlockMining}
                        aria-label={
                          isMiningBlock
                            ? `Mining block ${blockProgress}%`
                            : remainingBlocksToday > 0
                            ? 'Tap to mine a new block'
                            : 'Daily block limit reached'
                        }
                        className="relative w-[228px] h-[228px] rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0d827c]/40 cursor-pointer select-none"
                      >
                        <svg
                          viewBox="0 0 228 228"
                          className="absolute inset-0 w-full h-full -rotate-90"
                          aria-hidden="true"
                        >
                          <defs>
                            <linearGradient id="mineRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#9333ea" />
                              <stop offset="50%" stopColor="#6366f1" />
                              <stop offset="100%" stopColor="#3b82f6" />
                            </linearGradient>
                          </defs>
                          <circle
                            cx="114"
                            cy="114"
                            r={ringRadius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="12"
                            className="text-slate-100 dark:text-[#261147]"
                          />
                          <circle
                            cx="114"
                            cy="114"
                            r={ringRadius}
                            fill="none"
                            stroke="url(#mineRingGradient)"
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={ringDashOffset}
                            style={{ transition: 'stroke-dashoffset 120ms linear' }}
                          />
                        </svg>

                        {/* Inner Translucent Teal Disc */}
                        <div className="relative w-[178px] h-[178px] rounded-full bg-gradient-to-b from-[#45c4bc] via-[#2ea9a1] to-[#218f88] dark:from-[#167b75] dark:via-[#0f5e59] dark:to-[#0a4440] border-2 border-[#7fe0d9]/80 dark:border-teal-400/35 shadow-[inset_0_4px_18px_rgba(255,255,255,0.45),0_10px_24px_rgba(13,148,136,0.2)] flex flex-col items-center justify-center text-center px-4 overflow-hidden">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute top-3 inset-x-5 h-px bg-white/45 rounded-full"
                          />
                          {isMiningBlock || isCreditingBlock ? (
                            <>
                              <span className="font-mono-num text-[40px] leading-none font-black text-white tracking-tight drop-shadow-xs">
                                {blockProgress}%
                              </span>
                              <span className="text-[11px] font-bold tracking-[0.22em] text-white/95 uppercase mt-1.5">
                                {isCreditingBlock ? 'CREDITING...' : 'MINING...'}
                              </span>
                              <span className="font-mono-num text-[11px] text-white/90 mt-2">
                                {miningHash}
                              </span>
                              <span className="font-mono-num text-[11px] font-semibold text-white/90 mt-0.5">
                                {miningHashRate} MH/s
                              </span>
                            </>
                          ) : remainingBlocksToday > 0 ? (
                            <>
                              <span className="font-mono-num text-[34px] leading-none font-black text-white tracking-tight drop-shadow-xs">
                                MINE
                              </span>
                              <span className="text-[11px] font-bold tracking-[0.18em] text-white/95 uppercase mt-1.5">
                                TAP TO START
                              </span>
                              <span className="font-mono-num text-[11px] text-white/90 mt-2">
                                +₦{miningTierConfig.rewardPerBlock.toLocaleString('en-NG')} / block
                              </span>
                              <span className="font-mono-num text-[11px] font-semibold text-white/90 mt-0.5">
                                {miningTierConfig.baseHashRate.toFixed(2)} MH/s
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="font-mono-num text-[36px] leading-none font-black text-white tracking-tight">
                                100%
                              </span>
                              <span className="text-[11px] font-bold tracking-[0.16em] text-white/95 uppercase mt-1.5">
                                DAILY LIMIT
                              </span>
                              <span className="text-[11px] text-white/90 mt-2">
                                Upgrade to mine more
                              </span>
                            </>
                          )}
                        </div>
                      </motion.button>
                    </div>

                    {/* Blocks Mined Today Progress Bar */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-slate-700 dark:text-purple-100">
                          <Layers className="w-4 h-4 text-[#0d827c] dark:text-teal-400 shrink-0" />
                          <span className="text-xs sm:text-sm font-semibold">
                            Blocks mined today
                          </span>
                        </div>
                        <span className="font-mono-num text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                          {blocksMinedToday} / {miningTierConfig.maxBlocksPerDay}
                        </span>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-[#261147] overflow-hidden">
                        <div
                          style={{ width: `${dailyProgressPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-[#0e8f88] to-[#0a6d68] transition-all duration-300"
                        />
                      </div>

                      <p className="text-xs text-center text-slate-500 dark:text-[#c4b5fd] pt-0.5">
                        {isMiningBlock
                          ? 'Mining a new block...'
                          : isCreditingBlock
                          ? 'Crediting reward to your balance...'
                          : remainingBlocksToday === 0
                          ? 'You have mined all available blocks for today.'
                          : 'Tap the mining dial or rocket button to mine a new block.'}
                      </p>
                    </div>

                    {/* Full-Width Solid Teal Upgrade CTA */}
                    <div className="space-y-2">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigateTo('upgrade')}
                        className="w-full min-h-[50px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#0e8c85] to-[#0a6d68] hover:from-[#0c7e78] hover:to-[#085f5a] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(12,114,109,0.28)] cursor-pointer transition-all"
                      >
                        <Crown className="w-4 h-4 fill-current shrink-0" />
                        <span>
                          {accountTier === 'Royal Apex'
                            ? 'Royal Apex Max Mining Active'
                            : 'Upgrade to mine more'}
                        </span>
                      </motion.button>
                      <p className="text-[11px] text-center text-slate-500 dark:text-[#c4b5fd]">
                        {NEXT_UPGRADE_HINT[accountTier]
                          ? `${accountTier} active (₦${miningTierConfig.rewardPerBlock.toLocaleString('en-NG')}/block) · ${NEXT_UPGRADE_HINT[accountTier]}`
                          : `Royal Apex active · Earning maximum ₦${miningTierConfig.rewardPerBlock.toLocaleString('en-NG')}/block (${miningTierConfig.maxBlocksPerDay} blocks/day)`}
                      </p>
                    </div>
                  </div>

                  {/* Two Side-by-Side Stat Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white dark:bg-[#17092e] border border-slate-100 dark:border-[#31175c] p-4 shadow-xs space-y-2">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-[#c4b5fd]">
                        <Coins className="w-4 h-4 text-[#0d827c] dark:text-teal-400 shrink-0" />
                        <span className="text-[11px] font-bold tracking-wider uppercase">
                          Per Block
                        </span>
                      </div>
                      <p className="font-mono-num text-base sm:text-lg font-extrabold text-[#1e1b4b] dark:text-white truncate">
                        +₦{miningTierConfig.rewardPerBlock.toLocaleString('en-NG')}
                        <span className="text-xs font-semibold text-slate-400 dark:text-[#b794f4] ml-1">
                          NGN
                        </span>
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-[#17092e] border border-slate-100 dark:border-[#31175c] p-4 shadow-xs space-y-2">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-[#c4b5fd]">
                        <Gauge className="w-4 h-4 text-[#0d827c] dark:text-teal-400 shrink-0" />
                        <span className="text-[11px] font-bold tracking-wider uppercase">
                          Remaining
                        </span>
                      </div>
                      <p className="font-mono-num text-base sm:text-lg font-extrabold text-[#1e1b4b] dark:text-white">
                        {remainingBlocksToday}
                        <span className="text-xs font-semibold text-slate-400 dark:text-[#b794f4] ml-1.5">
                          blocks
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Bottom Center Circular Rocket Action Button */}
                  <div className="flex justify-center -mt-1 pb-1">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.93 }}
                      onClick={
                        remainingBlocksToday > 0
                          ? handleStartBlockMining
                          : () => navigateTo('upgrade')
                      }
                      aria-label={
                        remainingBlocksToday > 0
                          ? 'Mine next block'
                          : 'Upgrade to mine more blocks'
                      }
                      className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0f8a83] to-[#075e59] hover:from-[#0c7a74] hover:to-[#054e4a] text-white shadow-[0_10px_24px_rgba(12,114,109,0.38)] ring-4 ring-white dark:ring-[#0f051d] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      {isMiningBlock || isCreditingBlock ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <Rocket className="w-6 h-6" />
                      )}
                    </motion.button>
                  </div>
                </>
              )}

            {/* VIP Exclusive AI Training Card (Gold VIP & Above) */}
            <div className="rounded-2xl bg-white dark:bg-[#17092e] p-4 sm:p-5 shadow-sm border border-purple-100 dark:border-[#31175c] space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#f59e0b] to-[#d97706] text-white flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(245,158,11,0.3)]">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                        AI Model Training
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                        <Crown className="w-3 h-3" />
                        <span>{hasAiTrainingAccess ? `${accountTier} Tier` : 'Gold VIP & Above'}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#c4b5fd] mt-0.5 leading-relaxed">
                      Run a 2-minute automated EverMore AI training session and earn{' '}
                      <strong className="text-[#7c3aed] dark:text-[#c084fc]">
                        +₦{AI_TRAINING_REWARD.toLocaleString('en-NG')}
                      </strong>{' '}
                      daily directly to your wallet.
                    </p>
                  </div>
                </div>
              </div>

              {!hasAiTrainingAccess ? (
                <div className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200/80 dark:border-[#331860] p-3.5 space-y-3">
                  <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-[#c4b5fd]">
                    <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Your current account tier is <strong>{accountTier}</strong>. Upgrade to{' '}
                      <strong className="text-[#1e1b4b] dark:text-white">Gold VIP or higher</strong>{' '}
                      (up to +₦40,000/day on Royal Apex) to unlock and start AI Training.
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleStartAiTraining}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:from-[#6d28d9] hover:to-[#5b21b6] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Crown className="w-4 h-4 text-amber-300" />
                    <span>Start AI Training (Gold VIP+ Required)</span>
                  </motion.button>
                </div>
              ) : activeAiTraining ? (
                <div className="rounded-2xl bg-gradient-to-br from-[#1e1b4b] to-[#4c1d95] p-4 text-white space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-amber-300">
                        {isAiTrainingComplete ? 'AI Training Complete' : 'AI Training Running'}
                      </p>
                      <p className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                        EverMore Neural Node · {accountTier}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10.5px] text-purple-200">
                        {isAiTrainingComplete ? 'Ready' : 'Remaining'}
                      </p>
                      <p className="font-mono-num text-base font-extrabold text-white">
                        {formatCountdownMMSS(aiTrainingRemainingSecs)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-purple-200">Training Reward</span>
                      <span className="font-mono-num text-lg font-extrabold text-amber-300">
                        ₦{liveAiTrainingReward.toLocaleString('en-NG')} / ₦{activeAiTraining.reward.toLocaleString('en-NG')}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                      <motion.div
                        animate={{ width: `${Math.round(aiTrainingProgress * 100)}%` }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-purple-300"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-purple-200">
                      <span>{Math.round(aiTrainingProgress * 100)}% trained</span>
                      <span>2-minute cycle</span>
                    </div>
                  </div>

                  {isAiTrainingComplete ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={isClaimingAiTraining}
                      onClick={handleClaimAiTrainingReward}
                      className="w-full min-h-[44px] py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#1e1b4b] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                    >
                      {isClaimingAiTraining ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>
                        {isClaimingAiTraining
                          ? 'Crediting Reward...'
                          : `Claim ₦${activeAiTraining.reward.toLocaleString('en-NG')} AI Training Reward`}
                      </span>
                    </motion.button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 py-1 text-xs font-semibold text-purple-100">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                      <span>Training AI model weights... please wait</span>
                    </div>
                  )}
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: aiTrainingClaimedToday ? 1 : 1.01 }}
                  whileTap={{ scale: aiTrainingClaimedToday ? 1 : 0.97 }}
                  disabled={aiTrainingClaimedToday}
                  onClick={handleStartAiTraining}
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                    aiTrainingClaimedToday
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 cursor-default'
                      : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white shadow-sm cursor-pointer'
                  }`}
                >
                  {aiTrainingClaimedToday ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>AI Training Completed Today</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Start AI Training (+₦{AI_TRAINING_REWARD.toLocaleString('en-NG')})</span>
                    </>
                  )}
                </motion.button>
              )}
            </div>
          </section>
          );
        })()}

        {/* ==================== GROUPS PAGE ==================== */}
        {subPage === 'groups' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-3.5">
            <p className="text-xs text-slate-600 dark:text-[#c4b5fd]">
              Join official EverMore channels on Telegram and WhatsApp to get daily
              Ecoin updates, announcements, and community support:
            </p>
            {[
              {
                key: 'telegram',
                title: 'EverMore Official Telegram Channel',
                subtitle: 'Official announcements & daily updates',
                url: normalizeChannelUrl(communityLinks.telegramUrl),
                icon: Send,
              },
              {
                key: 'whatsapp',
                title: 'EverMore Official WhatsApp Channel',
                subtitle: 'Verified community alerts & payouts',
                url: normalizeChannelUrl(communityLinks.whatsappUrl),
                icon: MessageCircle,
              },
            ].map((grp) => {
              const IconComp = grp.icon;
              return (
                <div
                  key={grp.key}
                  className="p-3.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#2a134f] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center shrink-0">
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1e1b4b] dark:text-white truncate">
                        {grp.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#b794f4] truncate">
                        {grp.url ? grp.url : grp.subtitle}
                      </p>
                    </div>
                  </div>
                  {grp.url ? (
                    <a
                      href={grp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold shrink-0 inline-flex items-center gap-1"
                    >
                      <span>Join</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        showToast('Channel link has not been configured yet.')
                      }
                      className="px-3.5 py-1.5 rounded-full bg-purple-100 dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] text-xs font-bold cursor-pointer shrink-0"
                    >
                      Pending
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* ==================== INVITE FRIENDS / REFERRAL PAGE ==================== */}
        {subPage === 'invite' && (
          <section className="space-y-4">
            {requiresUpgradeToEarn && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Crown className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                    <p className="font-extrabold">
                      Referral Earnings Paused at ₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')}
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-200/90 mt-0.5">
                      Your Starter account balance has reached ₦{EARNING_UPGRADE_CAP.toLocaleString('en-NG')}. Upgrade your account to continue receiving ₦{REFERRAL_REWARD_AMOUNT.toLocaleString('en-NG')} referral bonuses.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('upgrade')}
                  className="px-4 py-2 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                >
                  Upgrade Account
                </button>
              </div>
            )}
            <div className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mx-auto">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#1e1b4b] dark:text-white">
                  Refer Friends &amp; Earn ₦
                  {REFERRAL_REWARD_AMOUNT.toLocaleString('en-NG')} Per Referral
                </h2>
                <p className="text-xs text-slate-600 dark:text-[#c4b5fd] mt-1 leading-relaxed">
                  Share your unique referral code or link. Whenever a friend
                  creates an EverMore account using your code, ₦
                  {REFERRAL_REWARD_AMOUNT.toLocaleString('en-NG')} is credited
                  instantly to your wallet balance.
                </p>
              </div>

              {/* Live Referral Stats */}
              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#331860] p-3.5">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-[#b794f4]">
                    Total Referrals
                  </p>
                  <p className="text-lg font-extrabold text-[#1e1b4b] dark:text-white font-mono-num mt-0.5">
                    {invitesCount}
                  </p>
                </div>
                <div className="rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#331860] p-3.5">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-[#b794f4]">
                    Referral Earnings
                  </p>
                  <p className="text-lg font-extrabold text-[#7c3aed] dark:text-[#c084fc] font-mono-num mt-0.5">
                    ₦
                    {(invitesCount * REFERRAL_REWARD_AMOUNT).toLocaleString(
                      'en-NG'
                    )}
                  </p>
                </div>
              </div>

              {/* Unique Referral Code */}
              <div className="text-left space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#b794f4]">
                  Your Referral Code
                </p>
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860]">
                  <span className="text-sm font-extrabold tracking-widest font-mono-num text-[#1e1b4b] dark:text-white">
                    {referralCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyReferralCode}
                    className="px-3 py-1.5 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Code</span>
                  </button>
                </div>
              </div>

              {/* Direct Referral Link */}
              <div className="text-left space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#b794f4]">
                  Your Referral Link
                </p>
                <div className="p-3 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs font-mono-num text-[#7c3aed] dark:text-[#c084fc] truncate">
                  {referralLink}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="w-full py-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Referral Link</span>
              </button>
            </div>

            {/* How It Works */}
            <div className="rounded-2xl bg-white dark:bg-[#17092e] p-4 shadow-sm border border-purple-100 dark:border-[#31175c] space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#1e1b4b] dark:text-white uppercase tracking-wider">
                How Referral Rewards Work
              </h3>
              <ol className="space-y-2 text-xs text-slate-600 dark:text-[#c4b5fd]">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] font-bold text-[11px] flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Copy and share your referral code or link with friends.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] font-bold text-[11px] flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Your friend registers on EverMore using your link or enters
                    your code on the registration page.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] font-bold text-[11px] flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    You automatically receive ₦
                    {REFERRAL_REWARD_AMOUNT.toLocaleString('en-NG')} in your
                    wallet balance and transaction history.
                  </span>
                </li>
              </ol>
            </div>
          </section>
        )}

        {/* ==================== SUPPORT / HELP CHAT PAGE ==================== */}
        {(subPage === 'support' || subPage === 'help') && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] shadow-md border border-purple-100 dark:border-[#31175c] overflow-hidden flex flex-col">
            {/* Chat Header */}
            <div className="px-4 py-3.5 bg-[#faf7ff] dark:bg-[#110622] border-b border-purple-100 dark:border-[#2a134f] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#7c3aed] text-white flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-extrabold text-[#1e1b4b] dark:text-white">
                    EverMore Support
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd]">
                    24/7 Customer Care Chat
                  </p>
                </div>
              </div>
              <span
                className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${
                  isAwaitingSupportReply
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                    : 'bg-purple-100 dark:bg-purple-900/50 text-[#7c3aed] dark:text-[#c084fc]'
                }`}
              >
                {isAwaitingSupportReply ? 'Awaiting Reply' : 'Online'}
              </span>
            </div>

            {/* Chat Thread Messages */}
            <div className="h-80 overflow-y-auto p-4 space-y-3 bg-[#fcfaff] dark:bg-[#130726]">
              {/* Welcome Message */}
              <div className="flex flex-col items-start">
                <div className="max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#f3e8ff] dark:bg-[#220e42] text-[#1e1b4b] dark:text-white text-xs leading-relaxed">
                  Hi {firstName}! Welcome to EverMore Support. Send us a message
                  below and our team will reply to you directly in this chat.
                </div>
                <span className="text-[10px] text-slate-400 dark:text-[#b794f4] mt-1 px-1">
                  EverMore Support
                </span>
              </div>

              {supportMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                const timeLabel = new Date(msg.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed space-y-2 ${
                        isUser
                          ? 'bg-[#7c3aed] text-white rounded-br-sm'
                          : 'bg-[#f3e8ff] dark:bg-[#220e42] text-[#1e1b4b] dark:text-white rounded-bl-sm'
                      }`}
                    >
                      {msg.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setSupportLightboxUrl(msg.imageUrl!)}
                          className="block rounded-xl overflow-hidden border border-black/10 dark:border-white/15 cursor-pointer bg-black/5"
                        >
                          <img
                            src={msg.imageUrl}
                            alt={msg.imageName || 'Support screenshot'}
                            className="max-h-56 w-full object-contain rounded-xl"
                          />
                        </button>
                      )}
                      {msg.text && (
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 dark:text-[#b794f4] mt-1 px-1">
                      {isUser ? 'You' : 'EverMore Support'} · {timeLabel}
                    </span>
                  </div>
                );
              })}
              <div ref={supportChatEndRef} />
            </div>

            {/* Turn-Taking Lock Banner + Single-Picture Preview + Chat Composer */}
            <div className="p-3 bg-white dark:bg-[#17092e] border-t border-purple-100 dark:border-[#2a134f] space-y-2">
              {isAwaitingSupportReply && (
                <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Waiting for a response from EverMore Support before you can send another message or screenshot.
                  </span>
                </div>
              )}

              <input
                ref={supportFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSupportImageChange}
                className="hidden"
              />

              {supportImageUrl && !isAwaitingSupportReply && (
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860]">
                  <img
                    src={supportImageUrl}
                    alt="Screenshot preview before sending"
                    className="w-12 h-12 rounded-lg object-cover border border-purple-200 dark:border-[#331860] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[#1e1b4b] dark:text-white truncate">
                      {supportImageName || 'Screenshot attached'}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-[#c4b5fd]">
                      1 picture attached · Ready to send
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearSupportAttachment}
                    aria-label="Remove attached picture"
                    className="w-7 h-7 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendSupportMessage} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    isAwaitingSupportReply || isSendingSupport || isCompressingSupportImage
                  }
                  onClick={() => supportFileInputRef.current?.click()}
                  aria-label="Upload screenshot or picture"
                  title="Attach 1 screenshot or picture"
                  className="w-10 h-10 rounded-full bg-[#f3e8ff] dark:bg-[#220e42] text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#e9d5ff] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  {isCompressingSupportImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  disabled={isAwaitingSupportReply || isSendingSupport}
                  placeholder={
                    isAwaitingSupportReply
                      ? 'Waiting for support reply...'
                      : supportImageUrl
                      ? 'Add a message with your picture (optional)...'
                      : 'Type your message to EverMore Support...'
                  }
                  className="flex-1 px-3.5 py-2.5 rounded-full bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs focus:outline-none focus:border-[#7c3aed] disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled={
                    isAwaitingSupportReply ||
                    isSendingSupport ||
                    isCompressingSupportImage ||
                    (!supportMessage.trim() && !supportImageUrl)
                  }
                  aria-label="Send support message"
                  className="w-10 h-10 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  {isSendingSupport ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </div>

            {supportLightboxUrl && (
              <div
                onClick={() => setSupportLightboxUrl(null)}
                className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-w-lg w-full bg-[#150829] rounded-2xl p-2.5 border border-purple-500/30 shadow-2xl"
                >
                  <button
                    type="button"
                    onClick={() => setSupportLightboxUrl(null)}
                    aria-label="Close image preview"
                    className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-[#1e1b4b] shadow-lg flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <img
                    src={supportLightboxUrl}
                    alt="Full size support screenshot"
                    className="w-full max-h-[80vh] object-contain rounded-xl"
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {/* ==================== NOTIFICATIONS PAGE ==================== */}
        {subPage === 'notifications' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-3">
            {adminNotifications.map((item) => {
              const dateLabel = new Date(item.createdAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#f3e8ff]/75 dark:bg-[#220e42] border border-purple-200/80 dark:border-[#3b1c6e] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        item.targetType === 'global'
                          ? 'bg-purple-100 dark:bg-purple-900/60 text-[#7c3aed] dark:text-[#c084fc]'
                          : 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                      }`}
                    >
                      {item.targetType === 'global' ? (
                        <>
                          <Globe className="w-3 h-3" />
                          <span>EverMore Announcement</span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-3 h-3" />
                          <span>Message For You</span>
                        </>
                      )}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-[#b794f4] shrink-0">
                      {dateLabel}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-[#1e1b4b] dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-purple-100/85 whitespace-pre-wrap break-words leading-relaxed">
                    {item.message}
                  </p>
                </div>
              );
            })}

            <div className="p-3.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-100 dark:border-[#2a134f]">
              <p className="text-xs font-bold text-[#7c3aed] dark:text-[#c084fc]">
                Account Secured &amp; Active
              </p>
              <p className="text-xs text-slate-600 dark:text-purple-100/80 mt-1">
                Welcome to EverMore, {user.name}! Claim your daily +₦450
                check-in bonus and purchase your Ecoin code whenever you are
                ready to withdraw.
              </p>
            </div>
          </section>
        )}

        {/* ==================== MORE / ACCOUNT PAGE ==================== */}
        {subPage === 'more' && (
          <section className="rounded-2xl bg-white dark:bg-[#17092e] p-5 shadow-md border border-purple-100 dark:border-[#31175c] space-y-4">
            <div className="space-y-1 text-xs">
              <p className="text-slate-500 dark:text-[#b794f4]">Account Holder</p>
              <p className="font-bold text-sm text-[#1e1b4b] dark:text-white">
                {user.name}
              </p>
              <p className="text-slate-500 dark:text-[#b794f4] pt-2">
                Registered Email
              </p>
              <p className="font-bold text-sm text-[#1e1b4b] dark:text-white">
                {user.email}
              </p>
            </div>

            <div className="pt-3 border-t border-purple-100 dark:border-[#2a134f] space-y-2">
              <PWAInstallButton variant="drawer" />
              <button
                type="button"
                onClick={() => navigateTo('withdraw')}
                className="w-full py-2.5 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] font-bold text-xs cursor-pointer"
              >
                Go to Withdraw Page
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full py-2.5 rounded-full border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out of EverMore</span>
              </button>
            </div>
          </section>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Left-Side Slide-Out Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-200 ${
          isLeftDrawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isLeftDrawerOpen}
      >
        {/* Backdrop */}
        <div
          onClick={closeLeftDrawer}
          className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
        />

        {/* Slide Panel from Left */}
        <aside
          className={`relative h-full w-72 max-w-[82vw] bg-white dark:bg-[#150829] border-r border-purple-100 dark:border-[#2d1650] shadow-2xl flex flex-col transform transition-transform duration-200 ease-out ${
            isLeftDrawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Drawer Top Header */}
          <div className="px-4 py-4 border-b border-purple-100 dark:border-[#2d1650] flex items-center justify-between">
            <GpayLogo size="sm" lightText={darkMode} />
            <button
              type="button"
              onClick={closeLeftDrawer}
              aria-label="Close drawer"
              className="w-8 h-8 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center hover:bg-[#e9d5ff] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* User Profile & Balance Summary */}
          <div className="px-4 py-4 bg-[#faf7ff] dark:bg-[#1b0b36] border-b border-purple-100 dark:border-[#2d1650]">
            <p className="text-sm font-extrabold text-[#1e1b4b] dark:text-white truncate">
              {user.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd] truncate">
              {user.email}
            </p>
            <div className="mt-2.5 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-[#b794f4]">Balance</span>
              <span className="font-mono-num font-extrabold text-[#7c3aed] dark:text-[#a855f7]">
                ₦{balance.toLocaleString('en-NG')}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 text-xs font-semibold">
            {[
              { label: 'Dashboard Home', page: 'home' as SubPageType, icon: Home },
              { label: 'Buy Ecoin Code', page: 'ecoin' as SubPageType, icon: CreditCard },
              { label: 'Withdraw Funds', page: 'withdraw' as SubPageType, icon: TrendingUp },
              { label: 'Upgrade Account', page: 'upgrade' as SubPageType, icon: Crown },
              { label: 'Watch to Earn', page: 'watch_earn' as SubPageType, icon: PlayCircle },
              { label: 'History', page: 'history' as SubPageType, icon: History },
              { label: 'Mine', page: 'earn' as SubPageType, icon: Pickaxe },
              { label: 'Earner Groups', page: 'groups' as SubPageType, icon: Building2 },
              { label: 'Airtime & Data', page: 'airtime' as SubPageType, icon: Smartphone },
              { label: 'Invite Friends', page: 'invite' as SubPageType, icon: UserPlus },
              { label: 'Account Profile', page: 'more' as SubPageType, icon: User },
              { label: 'Support & Help', page: 'help' as SubPageType, icon: Headphones },
            ].map((item) => {
              const IconComp = item.icon;
              const isActive = subPage === item.page;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    if (item.page === 'home' && subPageRef.current === 'home') {
                      closeLeftDrawer();
                    } else {
                      setIsLeftDrawerOpen(false);
                      navigateTo(item.page);
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc]'
                      : 'text-[#4c4669] dark:text-[#c4b5fd] hover:bg-[#faf7ff] dark:hover:bg-[#1d0c38]'
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.page === 'help' && unreadAdminSupportCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none flex items-center justify-center">
                      {unreadAdminSupportCount > 9 ? '9+' : unreadAdminSupportCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Drawer Footer: Install App + Logout + Silent Red Dot at the bottom */}
          <div className="p-3 border-t border-purple-100 dark:border-[#2d1650] space-y-2.5">
            <PWAInstallButton
              variant="drawer"
              onBeforeOpenGuide={() => setIsLeftDrawerOpen(false)}
            />

            <button
              type="button"
              onClick={() => {
                setIsLeftDrawerOpen(false);
                onLogout();
              }}
              className="w-full py-2.5 rounded-full border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>

            <div className="flex justify-center pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setIsLeftDrawerOpen(false);
                  setAccessKeyInput('');
                  setAccessKeyError('');
                  setShowKeyPrompt(true);
                }}
                className="w-2.5 h-2.5 rounded-full bg-red-500 hover:bg-red-600 transition-colors cursor-pointer"
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Approved Ecoin Purchase Popup Notification */}
      {activeUnseenApprovedCodes.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#17092e] border border-purple-200 dark:border-[#31175c] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                    Ecoin Purchase Approved!
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#c4b5fd]">
                    Your pending Ecoin code is ready to use.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissApprovedCodePopup}
                aria-label="Close approval notification"
                className="w-7 h-7 rounded-full bg-[#f3e8ff] dark:bg-[#261147] flex items-center justify-center text-[#7c3aed] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              {activeUnseenApprovedCodes.map((code) => {
                const isCodeUnlimited = isUnlimitedEcoinCode(code, unlimitedApprovedCodes);
                return (
                  <div
                    key={code}
                    className="p-3 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#b794f4]">
                        {isCodeUnlimited ? 'VIP Unlimited Ecoin' : '1-Time Use Ecoin'}
                      </p>
                      <p className="font-mono-num text-base font-extrabold text-[#7c3aed] dark:text-[#c084fc]">
                        {code}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(code)}
                      className="px-3 py-1.5 rounded-full bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#e9d5ff] cursor-pointer shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDismissApprovedCodePopup}
                className="py-2.5 rounded-full border border-purple-200 dark:border-[#331860] text-[#7c3aed] dark:text-[#c084fc] font-bold text-xs cursor-pointer hover:bg-purple-50 dark:hover:bg-[#220e42]"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleUseApprovedCodeForWithdraw}
                className="py-2.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs cursor-pointer shadow-[0_4px_12px_rgba(124,58,237,0.3)]"
              >
                Go to Withdraw
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Silent Key Verification Modal */}
      {showKeyPrompt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#17092e] border border-purple-200 dark:border-[#31175c] rounded-2xl max-w-xs w-full p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#1e1b4b] dark:text-white">
                Enter Access Key
              </h3>
              <button
                type="button"
                onClick={() => setShowKeyPrompt(false)}
                className="w-7 h-7 rounded-full bg-[#f3e8ff] dark:bg-[#261147] flex items-center justify-center text-[#7c3aed] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {accessKeyError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                {accessKeyError}
              </p>
            )}

            <form onSubmit={handleAccessKeySubmit} className="space-y-3">
              <input
                type="password"
                value={accessKeyInput}
                onChange={(e) => {
                  setAccessKeyInput(e.target.value);
                  if (accessKeyError) setAccessKeyError('');
                }}
                placeholder="Enter key"
                autoFocus
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf7ff] dark:bg-[#110622] border border-purple-200 dark:border-[#331860] text-xs sm:text-sm focus:outline-none focus:border-[#7c3aed]"
              />
              <button
                type="submit"
                disabled={isVerifyingAccessKey}
                className="w-full py-2.5 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white font-bold text-xs cursor-pointer"
              >
                {isVerifyingAccessKey ? 'Verifying...' : 'Continue'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Receipt Modal */}
      <AnimatePresence>
        {selectedReceiptTx && (() => {
          const tx = selectedReceiptTx;
          const isCredit = tx.type === 'credit';
          const receiptRef = getReceiptReference(tx);
          const category = inferTransactionCategory(tx);
          const status = tx.status ?? 'Successful';
          const usedCode = tx.ecoinCode || tx.consumedEcoinCode;

          return (
            <motion.div
              key="tx-receipt-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedReceiptTx(null)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            >
              <motion.div
                key="tx-receipt-card"
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#17092e] border border-purple-200 dark:border-[#331860] shadow-2xl overflow-hidden my-auto"
              >
                {/* Receipt Brand Header */}
                <div className="bg-gradient-to-r from-[#7c3aed] to-[#5b21b6] px-5 py-4 text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold tracking-tight leading-tight">
                        EverMore Receipt
                      </p>
                      <p className="text-[10.5px] text-purple-100/90 truncate">
                        Official Transaction Record
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedReceiptTx(null)}
                    aria-label="Close transaction receipt"
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Hero Amount & Status */}
                <div className="px-5 pt-5 pb-4 text-center space-y-2">
                  {status === 'Pending' ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Transfer Processing</span>
                    </div>
                  ) : status === 'Failed' ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 text-[11px] font-extrabold">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Failed</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{status}</span>
                    </div>
                  )}
                  <p
                    className={`font-mono-num text-3xl font-extrabold tracking-tight ${
                      status === 'Failed'
                        ? 'text-red-600 dark:text-red-400'
                        : status === 'Pending'
                        ? 'text-amber-600 dark:text-amber-400'
                        : isCredit
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#1e1b4b] dark:text-white'
                    }`}
                  >
                    {isCredit ? '+' : '-'}₦{tx.amount.toLocaleString('en-NG')}
                  </p>
                  <p className="text-xs font-bold text-slate-700 dark:text-purple-100">
                    {tx.title}
                  </p>
                  {status === 'Pending' && (
                    <div className="mt-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed text-left">
                      {pendingVerificationSub
                        ? 'Your ₦12,600 verification receipt is awaiting admin approval. Once approved, this transfer will show Successful.'
                        : 'Verify your account (₦12,600) within 20 minutes to complete this withdrawal, otherwise it will fail, refund to your balance, and the Ecoin code used will be gone.'}
                    </div>
                  )}
                  {status === 'Failed' && tx.failureReason && (
                    <div className="mt-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 p-2.5 text-[11px] text-red-700 dark:text-red-300 leading-relaxed text-left">
                      {tx.failureReason}
                    </div>
                  )}
                </div>

                {/* Perforated Divider */}
                <div className="relative flex items-center px-4">
                  <div className="w-full border-t-2 border-dashed border-purple-200 dark:border-[#331860]" />
                </div>

                {/* Receipt Key-Value Rows */}
                <div className="px-5 py-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-[#b794f4]">Reference ID</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(receiptRef).catch(() => {});
                        showToast(`Reference copied: ${receiptRef}`);
                      }}
                      className="font-mono-num font-bold text-[#7c3aed] dark:text-[#c084fc] inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>{receiptRef}</span>
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-[#b794f4]">Transaction Type</span>
                    <span
                      className={`font-bold ${
                        isCredit
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[#1e1b4b] dark:text-white'
                      }`}
                    >
                      {isCredit ? 'Credit (Inflow)' : 'Debit (Outflow)'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-[#b794f4]">Category</span>
                    <span className="font-bold text-[#1e1b4b] dark:text-white text-right">
                      {category}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-[#b794f4]">Date &amp; Time</span>
                    <span className="font-semibold text-[#1e1b4b] dark:text-white text-right">
                      {tx.date || 'Completed'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-[#b794f4]">Account Holder</span>
                    <span className="font-bold text-[#1e1b4b] dark:text-white text-right truncate max-w-[190px]">
                      {user.name}
                    </span>
                  </div>

                  {tx.bankName && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Recipient Bank</span>
                      <span className="font-bold text-[#1e1b4b] dark:text-white text-right">
                        {tx.bankName}
                      </span>
                    </div>
                  )}

                  {tx.accountName && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Account Name</span>
                      <span className="font-bold text-[#1e1b4b] dark:text-white text-right truncate max-w-[190px]">
                        {tx.accountName}
                      </span>
                    </div>
                  )}

                  {tx.accountNumber && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Account Number</span>
                      <span className="font-mono-num font-bold text-[#1e1b4b] dark:text-white text-right">
                        {tx.accountNumber}
                      </span>
                    </div>
                  )}

                  {usedCode && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Ecoin Code</span>
                      <span className="font-mono-num font-bold text-[#7c3aed] dark:text-[#c084fc] text-right">
                        {usedCode}
                      </span>
                    </div>
                  )}

                  {tx.network && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Network</span>
                      <span className="font-bold text-[#1e1b4b] dark:text-white text-right">
                        {tx.network}
                      </span>
                    </div>
                  )}

                  {tx.recipientPhone && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Phone Number</span>
                      <span className="font-mono-num font-bold text-[#1e1b4b] dark:text-white text-right">
                        {tx.recipientPhone}
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="px-5 pb-5 pt-1 space-y-2">
                  {status === 'Pending' && !isAccountVerified && (
                    <button
                      type="button"
                      onClick={handleOpenVerifyAccount}
                      className="w-full py-2.5 px-4 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        {pendingVerificationSub
                          ? 'Check Verification Status'
                          : 'Proceed to Verify (₦12,600)'}
                      </span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyReceiptDetails(tx)}
                      className="py-2.5 px-3 rounded-full border border-purple-200 dark:border-[#331860] text-[#7c3aed] dark:text-[#c084fc] hover:bg-purple-50 dark:hover:bg-[#220e42] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadReceiptImage(tx)}
                      className="py-2.5 px-3 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-[0_4px_12px_rgba(124,58,237,0.3)] cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save Receipt</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedReceiptTx(null)}
                    className="w-full py-2 rounded-full text-slate-500 dark:text-[#b794f4] hover:text-[#1e1b4b] dark:hover:text-white font-semibold text-xs cursor-pointer transition-colors"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Green Transfer Successful Popup Modal */}
      <AnimatePresence>
        {transferSuccessPopup && (
          <motion.div
            key="transfer-success-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTransferSuccessPopup(null)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              key="transfer-success-card"
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141a18] border border-emerald-200 dark:border-emerald-800/70 shadow-2xl overflow-hidden"
            >
              {/* Vivid Green Success Header */}
              <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-green-600 px-6 pt-7 pb-6 text-center text-white space-y-3">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.06, type: 'spring', stiffness: 320, damping: 20 }}
                  className="w-16 h-16 rounded-full bg-white text-emerald-600 shadow-lg flex items-center justify-center mx-auto"
                >
                  <CheckCircle2 className="w-10 h-10 stroke-[2.4]" />
                </motion.div>

                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold tracking-tight">
                    {transferSuccessPopup.heading}
                  </h3>
                  <p className="text-xs font-medium text-emerald-50/95">
                    {transferSuccessPopup.subtitle}
                  </p>
                </div>

                <p className="font-mono-num tabular-nums text-3xl font-extrabold tracking-tight pt-1">
                  ₦{transferSuccessPopup.amount.toLocaleString('en-NG')}
                </p>
              </div>

              {/* Clean Transfer Summary */}
              <div className="p-5 space-y-4">
                <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-100 dark:border-emerald-900/60 divide-y divide-emerald-100 dark:divide-emerald-900/50 text-xs">
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-emerald-200/75">Recipient</span>
                    <span className="font-bold text-slate-900 dark:text-white text-right truncate max-w-[190px]">
                      {transferSuccessPopup.recipientLabel}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-emerald-200/75">Details</span>
                    <span className="font-semibold text-slate-800 dark:text-emerald-100 text-right truncate max-w-[190px]">
                      {transferSuccessPopup.recipientDetail}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-emerald-200/75">Reference</span>
                    <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-300 text-right">
                      {getReceiptReference(transferSuccessPopup.transaction)}
                    </span>
                  </div>
                </div>

                {transferSuccessPopup.note && (
                  <p className="text-xs text-center text-emerald-800 dark:text-emerald-200 leading-relaxed">
                    {transferSuccessPopup.note}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const tx = transferSuccessPopup.transaction;
                      setTransferSuccessPopup(null);
                      setSelectedReceiptTx(tx);
                    }}
                    className="min-h-[46px] py-2.5 px-4 rounded-xl border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>View Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransferSuccessPopup(null)}
                    className="min-h-[46px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-[0_6px_16px_rgba(5,150,105,0.3)] cursor-pointer transition-all"
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transfer Processing & Account Verification Required Modal */}
      <AnimatePresence>
        {transferProcessingPopup && (() => {
          const secsLeft = Math.max(
            0,
            Math.ceil((transferProcessingPopup.expiresAt - verificationNow) / 1000)
          );
          return (
            <motion.div
              key="transfer-processing-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTransferProcessingPopup(null)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            >
              <motion.div
                key="transfer-processing-card"
                initial={{ opacity: 0, scale: 0.92, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#17092e] border border-amber-200 dark:border-amber-800/70 shadow-2xl overflow-hidden my-auto"
              >
                {/* Processing Amber Header */}
                <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-orange-600 px-6 pt-6 pb-5 text-center text-white space-y-2.5">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.05, type: 'spring', stiffness: 300, damping: 20 }}
                    className="w-15 h-15 rounded-full bg-white text-amber-600 shadow-lg flex items-center justify-center mx-auto"
                  >
                    <Clock className="w-8 h-8 stroke-[2.4]" />
                  </motion.div>

                  <div className="space-y-0.5">
                    <h3 className="text-xl font-extrabold tracking-tight">
                      Transfer Processing
                    </h3>
                    <p className="text-xs font-medium text-amber-50/95">
                      Account verification required to complete withdrawal
                    </p>
                  </div>

                  <p className="font-mono-num tabular-nums text-3xl font-extrabold tracking-tight">
                    ₦{transferProcessingPopup.amount.toLocaleString('en-NG')}
                  </p>

                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/20 text-white text-xs font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Time remaining:</span>
                    <span className="font-mono-num tabular-nums font-extrabold">
                      {formatCountdownMMSS(secsLeft)}
                    </span>
                  </div>
                </div>

                {/* Details + 20-Minute Warning + Proceed to Verify */}
                <div className="p-5 space-y-4">
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#110622] border border-slate-200/80 dark:border-[#31175c] divide-y divide-slate-200/70 dark:divide-[#2a134f] text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Recipient</span>
                      <span className="font-bold text-[#1e1b4b] dark:text-white text-right truncate max-w-[190px]">
                        {transferProcessingPopup.recipientLabel}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Bank Details</span>
                      <span className="font-semibold text-slate-700 dark:text-purple-100 text-right truncate max-w-[190px]">
                        {transferProcessingPopup.recipientDetail}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-[#b794f4]">Verification Fee</span>
                      <span className="font-mono-num font-extrabold text-amber-700 dark:text-amber-300">
                        ₦{ACCOUNT_VERIFICATION_FEE.toLocaleString('en-NG')} (One-Time)
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-red-50/90 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 p-3.5 space-y-1.5 text-xs text-red-900 dark:text-red-200">
                    <p className="font-extrabold flex items-center gap-1.5 text-red-700 dark:text-red-300">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>Important 20-Minute Notice</span>
                    </p>
                    <p className="text-[11.5px] leading-relaxed">
                      You need to verify your account to start making withdrawals. If you fail to
                      complete verification within <strong>20 minutes</strong>, this withdrawal
                      will show <strong>Failed</strong>, the amount will be{' '}
                      <strong>refunded to your balance</strong>, and{' '}
                      <strong>
                        {transferProcessingPopup.isUnlimited
                          ? 'your withdrawal request will be cancelled'
                          : `the Ecoin code you used (${transferProcessingPopup.ecoinCode}) is gone`}
                      </strong>
                      .
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleOpenVerifyAccount}
                      className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-[0.99] text-white font-bold text-sm shadow-[0_6px_16px_rgba(124,58,237,0.3)] inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Proceed to Verify</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransferProcessingPopup(null)}
                      className="w-full py-2 rounded-xl text-slate-500 dark:text-[#b794f4] hover:text-[#1e1b4b] dark:hover:text-white font-semibold text-xs cursor-pointer transition-colors"
                    >
                      Close for Now
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Compact Floating Purple Chat Button */}
      <button
        type="button"
        onClick={() => navigateTo('help')}
        aria-label={
          unreadAdminSupportCount > 0
            ? `Open Live Support Page (${unreadAdminSupportCount} unread)`
            : 'Open Live Support Page'
        }
        className="fixed bottom-5 right-5 z-40 w-11 h-11 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-95 text-white shadow-[0_6px_18px_rgba(124,58,237,0.4)] flex items-center justify-center transition-all cursor-pointer"
      >
        <MessageCircle className="w-5 h-5 stroke-[2.2]" />
        {unreadAdminSupportCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-md ring-2 ring-white dark:ring-[#0f051d]">
            {unreadAdminSupportCount > 9 ? '9+' : unreadAdminSupportCount}
          </span>
        )}
      </button>
    </div>
  );
};
