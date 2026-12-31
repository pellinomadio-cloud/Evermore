import { formatSupabaseError, isSupabaseSchemaMissingError, supabase } from '../supabase';

export type Unsubscribe = () => void;

export interface TransactionEntry {
  id: string;
  title: string;
  amount: number;
  type: 'credit' | 'debit';
  date: string;
  consumedEcoinCode?: string;
  reference?: string;
  status?: 'Successful' | 'Pending' | 'Failed';
  category?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  ecoinCode?: string;
  recipientPhone?: string;
  network?: string;
  verificationExpiresAt?: number;
  failureReason?: string;
}

const USED_ECOIN_CACHE_PREFIX = 'evermore_used_single_ecoins_v1_';

export function isUnlimitedEcoinCode(
  code: string,
  unlimitedApprovedCodes?: Iterable<string>
): boolean {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return false;
  if (normalized.startsWith('ECU-')) return true;
  if (!unlimitedApprovedCodes) return false;
  for (const item of unlimitedApprovedCodes) {
    if (item.trim().toUpperCase() === normalized) return true;
  }
  return false;
}

export function loadConsumedSingleUseEcoins(uid: string): string[] {
  if (typeof window === 'undefined' || !uid) return [];
  try {
    const raw = window.localStorage.getItem(`${USED_ECOIN_CACHE_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim().toUpperCase())
          .filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

export function recordConsumedSingleUseEcoin(uid: string, code: string): string[] {
  const normalized = code.trim().toUpperCase();
  const existing = loadConsumedSingleUseEcoins(uid);
  if (!normalized || existing.includes(normalized)) return existing;
  const next = [...existing, normalized];
  if (typeof window !== 'undefined' && uid) {
    try {
      window.localStorage.setItem(`${USED_ECOIN_CACHE_PREFIX}${uid}`, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function getConsumedEcoinSet(
  transactions: readonly TransactionEntry[],
  extraConsumedCodes: readonly string[] = []
): Set<string> {
  const consumed = new Set<string>();
  for (const tx of transactions) {
    if (typeof tx.consumedEcoinCode === 'string' && tx.consumedEcoinCode.trim()) {
      consumed.add(tx.consumedEcoinCode.trim().toUpperCase());
    }
  }
  for (const code of extraConsumedCodes) {
    if (code.trim()) {
      consumed.add(code.trim().toUpperCase());
    }
  }
  return consumed;
}

export function getActiveEcoinCodes(
  purchasedCodes: readonly string[],
  transactions: readonly TransactionEntry[],
  unlimitedApprovedCodes?: ReadonlySet<string> | readonly string[],
  extraConsumedCodes: readonly string[] = []
): string[] {
  const consumed = getConsumedEcoinSet(transactions, extraConsumedCodes);
  return purchasedCodes.filter((code) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return false;
    if (isUnlimitedEcoinCode(normalized, unlimitedApprovedCodes)) return true;
    return !consumed.has(normalized);
  });
}

export type UpgradeTier =
  | 'Silver'
  | 'Gold VIP'
  | 'Platinum Pro'
  | 'Diamond Elite'
  | 'Royal Apex';

export type AccountTier = 'Starter' | UpgradeTier;

const VALID_UPGRADE_TIERS: readonly UpgradeTier[] = [
  'Silver',
  'Gold VIP',
  'Platinum Pro',
  'Diamond Elite',
  'Royal Apex',
];

export function parseUpgradeTier(raw: unknown): UpgradeTier {
  if (typeof raw === 'string' && (VALID_UPGRADE_TIERS as readonly string[]).includes(raw)) {
    return raw as UpgradeTier;
  }
  return 'Silver';
}

export function parseAccountTier(raw: unknown): AccountTier {
  if (typeof raw === 'string' && (VALID_UPGRADE_TIERS as readonly string[]).includes(raw)) {
    return raw as UpgradeTier;
  }
  return 'Starter';
}

export interface UserWalletData {
  uid: string;
  name: string;
  email: string;
  balance: number;
  invitesCount: number;
  checkInCount: number;
  earnedTotal: number;
  purchasedCodes: string[];
  unseenApprovedCodes: string[];
  lastClaimDate: string | null;
  transactions: TransactionEntry[];
  watchedVideoIds: string[];
  accountTier: AccountTier;
  referralCode: string;
  referredBy: string | null;
  isBanned?: boolean;
  bannedReason?: string | null;
  isAccountVerified?: boolean;
  isAdmin?: boolean;
  createdAt: string;
}

export interface CompanyBankDetails {
  bankName: string;
  accountNumber: string;
  accountName: string;
  updatedAt?: string;
}

export interface CommunityLinks {
  telegramUrl: string;
  whatsappUrl: string;
  updatedAt?: string;
}

export interface EcoinPrices {
  standardPrice: number;
  proPrice: number;
  updatedAt?: string;
}

export interface EcoinSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  plan: 'standard' | 'pro';
  amount: number;
  receiptName: string;
  receiptPreviewUrl?: string;
  status: 'pending' | 'approved' | 'declined';
  ecoinCode?: string;
  createdAt: string;
}

export interface UpgradeSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  tier: UpgradeTier;
  amount: number;
  receiptName: string;
  receiptPreviewUrl?: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

export interface VerificationSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  receiptName: string;
  receiptPreviewUrl?: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

export interface RegisteredUserAmount {
  id: string;
  name: string;
  email?: string;
  referralCode?: string;
  accountTier?: string;
  balance: number;
  isBanned?: boolean;
  isAccountVerified?: boolean;
}

export interface AppNotification {
  id: string;
  targetType: 'global' | 'user';
  targetUserId: string | null;
  targetUserName?: string | null;
  targetUserEmail?: string | null;
  title: string;
  message: string;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'admin';
  text: string;
  imageUrl?: string;
  imageName?: string;
  createdAt: string;
}

export interface SupportThread {
  userId: string;
  userName: string;
  userEmail: string;
  messages: SupportMessage[];
  awaitingAdminReply: boolean;
  lastMessageAt: string;
}

export const DEFAULT_COMPANY_BANK: CompanyBankDetails = {
  bankName: 'Moniepoint MFB',
  accountNumber: '8104927361',
  accountName: 'EverMore Technologies Ltd',
};

export const DEFAULT_COMMUNITY_LINKS: CommunityLinks = {
  telegramUrl: '',
  whatsappUrl: '',
};

export const DEFAULT_ECOIN_PRICES: EcoinPrices = {
  standardPrice: 5500,
  proPrice: 10000,
};

export const REFERRAL_REWARD_AMOUNT = 3500;
export const REGISTRATION_WELCOME_BONUS = 140600;
export const EARNING_UPGRADE_CAP = 600800;
export const ACCOUNT_VERIFICATION_FEE = 12600;
export const VERIFICATION_WINDOW_MS = 20 * 60 * 1000;

let channelCounter = 0;
function nextChannelName(prefix: string): string {
  channelCounter += 1;
  return `${prefix}-${Date.now()}-${channelCounter}`;
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function toTransactions(value: unknown): TransactionEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' ? item.id : `tx-${idx}`,
      title: typeof item.title === 'string' ? item.title : 'Transaction',
      amount: toSafeNumber(item.amount, 0),
      type: item.type === 'debit' ? 'debit' : 'credit',
      date: typeof item.date === 'string' ? item.date : '',
      ...(typeof item.consumedEcoinCode === 'string' && item.consumedEcoinCode.trim()
        ? { consumedEcoinCode: item.consumedEcoinCode.trim().toUpperCase() }
        : {}),
      ...(typeof item.reference === 'string' && item.reference.trim()
        ? { reference: item.reference.trim() }
        : {}),
      ...(item.status === 'Successful' || item.status === 'Pending' || item.status === 'Failed'
        ? { status: item.status }
        : {}),
      ...(typeof item.category === 'string' && item.category.trim()
        ? { category: item.category.trim() }
        : {}),
      ...(typeof item.bankName === 'string' && item.bankName.trim()
        ? { bankName: item.bankName.trim() }
        : {}),
      ...(typeof item.accountNumber === 'string' && item.accountNumber.trim()
        ? { accountNumber: item.accountNumber.trim() }
        : {}),
      ...(typeof item.accountName === 'string' && item.accountName.trim()
        ? { accountName: item.accountName.trim() }
        : {}),
      ...(typeof item.ecoinCode === 'string' && item.ecoinCode.trim()
        ? { ecoinCode: item.ecoinCode.trim().toUpperCase() }
        : {}),
      ...(typeof item.recipientPhone === 'string' && item.recipientPhone.trim()
        ? { recipientPhone: item.recipientPhone.trim() }
        : {}),
      ...(typeof item.network === 'string' && item.network.trim()
        ? { network: item.network.trim() }
        : {}),
      ...(typeof item.verificationExpiresAt === 'number' &&
      Number.isFinite(item.verificationExpiresAt)
        ? { verificationExpiresAt: item.verificationExpiresAt }
        : typeof item.verificationExpiresAt === 'string' &&
          Number.isFinite(Number(item.verificationExpiresAt)) &&
          Number(item.verificationExpiresAt) > 0
        ? { verificationExpiresAt: Number(item.verificationExpiresAt) }
        : {}),
      ...(typeof item.failureReason === 'string' && item.failureReason.trim()
        ? { failureReason: item.failureReason.trim() }
        : {}),
    }));
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateReferralCode(uid: string): string {
  const cleanHex = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (cleanHex.length >= 6) {
    return `EM-${cleanHex.slice(0, 6)}`;
  }
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  const partA = hash.toString(36).toUpperCase().padStart(4, 'X').slice(0, 4);
  const partB = cleanHex.slice(0, 2).padEnd(2, 'M');
  return `EM-${partA}${partB}`;
}

/**
 * Derives a >= 6 character Supabase Auth password from the user's 4-digit PIN.
 */
export function deriveAuthPassword(pin: string): string {
  return `EM#${pin.trim()}`;
}

// Legacy alias kept for compatibility
export const deriveFirebaseAuthPassword = deriveAuthPassword;

export interface CachedUserSession {
  uid: string;
  name: string;
  email: string;
  balance: number;
  createdAt: string;
}

const SESSION_CACHE_KEY = 'evermore_active_session_v1';
const LEGACY_SESSION_CACHE_KEY = 'incomepro_active_session_v1';
const WALLET_CACHE_PREFIX = 'evermore_wallet_snapshot_v1_';
const PENDING_SYNC_PREFIX = 'evermore_pending_profile_sync_v1_';
let pendingRegistrationName: string | null = null;
let registrationInProgress = false;

function markPendingProfileSync(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${PENDING_SYNC_PREFIX}${uid}`, '1');
  } catch {
    // ignore storage errors
  }
}

function hasPendingProfileSync(uid: string): boolean {
  if (typeof window === 'undefined' || !uid) return false;
  try {
    return window.localStorage.getItem(`${PENDING_SYNC_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

function clearPendingProfileSync(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.removeItem(`${PENDING_SYNC_PREFIX}${uid}`);
  } catch {
    // ignore storage errors
  }
}

export function setRegistrationState(inProgress: boolean, name?: string): void {
  registrationInProgress = inProgress;
  pendingRegistrationName = inProgress && name ? name.trim() : null;
}

export function isRegistrationInProgress(): boolean {
  return registrationInProgress;
}

export function getPendingRegistrationName(): string | null {
  return pendingRegistrationName;
}

export function loadCachedSession(): CachedUserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(SESSION_CACHE_KEY) ||
      window.localStorage.getItem(LEGACY_SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedUserSession>;
    if (
      typeof parsed.uid === 'string' &&
      parsed.uid &&
      typeof parsed.email === 'string' &&
      parsed.email
    ) {
      return {
        uid: parsed.uid,
        name:
          typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name
            : parsed.email.split('@')[0],
        email: parsed.email,
        balance: typeof parsed.balance === 'number' ? parsed.balance : 0,
        createdAt:
          typeof parsed.createdAt === 'string'
            ? parsed.createdAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedSession(session: CachedUserSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(session));
    window.localStorage.removeItem(LEGACY_SESSION_CACHE_KEY);
  } catch {
    // ignore storage quota errors
  }
}

export function clearCachedSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_CACHE_KEY);
    window.localStorage.removeItem(LEGACY_SESSION_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadCachedWallet(uid: string): UserWalletData | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${WALLET_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserWalletData>;
    if (parsed.uid !== uid) return null;
    return {
      uid,
      name: typeof parsed.name === 'string' ? parsed.name : 'User',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      balance: typeof parsed.balance === 'number' ? parsed.balance : 0,
      invitesCount: typeof parsed.invitesCount === 'number' ? parsed.invitesCount : 0,
      checkInCount: typeof parsed.checkInCount === 'number' ? parsed.checkInCount : 0,
      earnedTotal: typeof parsed.earnedTotal === 'number' ? parsed.earnedTotal : 0,
      purchasedCodes: Array.isArray(parsed.purchasedCodes) ? parsed.purchasedCodes : [],
      unseenApprovedCodes: Array.isArray(parsed.unseenApprovedCodes)
        ? parsed.unseenApprovedCodes
        : [],
      lastClaimDate: typeof parsed.lastClaimDate === 'string' ? parsed.lastClaimDate : null,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      watchedVideoIds: Array.isArray(parsed.watchedVideoIds) ? parsed.watchedVideoIds : [],
      accountTier: parseAccountTier(parsed.accountTier),
      referralCode:
        typeof parsed.referralCode === 'string' && parsed.referralCode.trim()
          ? parsed.referralCode.trim().toUpperCase()
          : generateReferralCode(uid),
      referredBy: typeof parsed.referredBy === 'string' ? parsed.referredBy : null,
      isBanned: Boolean(parsed.isBanned),
      bannedReason: typeof parsed.bannedReason === 'string' ? parsed.bannedReason : null,
      isAccountVerified: Boolean(parsed.isAccountVerified),
      isAdmin: Boolean(parsed.isAdmin),
      createdAt:
        typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCachedWallet(wallet: UserWalletData): void {
  if (typeof window === 'undefined' || !wallet.uid) return;
  try {
    window.localStorage.setItem(
      `${WALLET_CACHE_PREFIX}${wallet.uid}`,
      JSON.stringify(wallet)
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function compressReceiptFile(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('image/')) return undefined;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve(undefined);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.65);
        resolve(compressed.length < 600_000 ? compressed : undefined);
      };
      img.onerror = () => resolve(undefined);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export async function compressSupportImage(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('image/')) return undefined;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve(undefined);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let compressed = canvas.toDataURL('image/jpeg', 0.68);
        if (compressed.length >= 380_000) {
          compressed = canvas.toDataURL('image/jpeg', 0.45);
        }
        resolve(compressed.length < 480_000 ? compressed : undefined);
      };
      img.onerror = () => resolve(undefined);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

// ==================== ROW MAPPERS ====================

function mapProfileRow(row: Record<string, unknown>, fallbackName = 'User', fallbackEmail = ''): UserWalletData {
  const uid = typeof row.id === 'string' ? row.id : '';
  const refCode =
    typeof row.referral_code === 'string' && row.referral_code.trim()
      ? row.referral_code.trim().toUpperCase()
      : generateReferralCode(uid);
  const accountTier: AccountTier = parseAccountTier(row.account_tier);

  return {
    uid,
    name: typeof row.name === 'string' && row.name.trim() ? row.name : fallbackName,
    email: typeof row.email === 'string' && row.email.trim() ? row.email : fallbackEmail,
    balance: toSafeNumber(row.balance, 0),
    invitesCount: toSafeNumber(row.invites_count, 0),
    checkInCount: toSafeNumber(row.check_in_count, 0),
    earnedTotal: toSafeNumber(row.earned_total, 0),
    purchasedCodes: toStringArray(row.purchased_codes),
    unseenApprovedCodes: toStringArray(row.unseen_approved_codes),
    lastClaimDate: typeof row.last_claim_date === 'string' ? row.last_claim_date : null,
    transactions: toTransactions(row.transactions),
    watchedVideoIds: toStringArray(row.watched_video_ids),
    accountTier,
    referralCode: refCode,
    referredBy: typeof row.referred_by === 'string' ? row.referred_by : null,
    isBanned: Boolean(row.is_banned),
    bannedReason: typeof row.banned_reason === 'string' ? row.banned_reason : null,
    isAccountVerified: Boolean(row.is_account_verified),
    isAdmin: Boolean(row.is_admin),
    createdAt:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapEcoinSubmissionRow(row: Record<string, unknown>): EcoinSubmission {
  const status =
    row.status === 'approved' || row.status === 'declined' ? row.status : 'pending';
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: typeof row.user_name === 'string' ? row.user_name : 'User',
    userEmail: typeof row.user_email === 'string' ? row.user_email : '',
    plan: row.plan === 'pro' ? 'pro' : 'standard',
    amount: toSafeNumber(row.amount, 0),
    receiptName: typeof row.receipt_name === 'string' ? row.receipt_name : 'receipt',
    receiptPreviewUrl:
      typeof row.receipt_preview_url === 'string' ? row.receipt_preview_url : undefined,
    status,
    ecoinCode: typeof row.ecoin_code === 'string' ? row.ecoin_code : undefined,
    createdAt:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapUpgradeSubmissionRow(row: Record<string, unknown>): UpgradeSubmission {
  const status =
    row.status === 'approved' || row.status === 'declined' ? row.status : 'pending';
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: typeof row.user_name === 'string' ? row.user_name : 'User',
    userEmail: typeof row.user_email === 'string' ? row.user_email : '',
    tier: parseUpgradeTier(row.tier),
    amount: toSafeNumber(row.amount, 0),
    receiptName: typeof row.receipt_name === 'string' ? row.receipt_name : 'receipt',
    receiptPreviewUrl:
      typeof row.receipt_preview_url === 'string' ? row.receipt_preview_url : undefined,
    status,
    createdAt:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapVerificationSubmissionRow(
  row: Record<string, unknown>
): VerificationSubmission {
  const status =
    row.status === 'approved' || row.status === 'declined' ? row.status : 'pending';
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: typeof row.user_name === 'string' ? row.user_name : 'User',
    userEmail: typeof row.user_email === 'string' ? row.user_email : '',
    amount: toSafeNumber(row.amount, ACCOUNT_VERIFICATION_FEE),
    receiptName: typeof row.receipt_name === 'string' ? row.receipt_name : 'receipt',
    receiptPreviewUrl:
      typeof row.receipt_preview_url === 'string' ? row.receipt_preview_url : undefined,
    status,
    createdAt:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapSupportThreadRow(row: Record<string, unknown>): SupportThread {
  const rawMessages = Array.isArray(row.messages) ? row.messages : [];
  const messages: SupportMessage[] = rawMessages
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .map((m, idx) => {
      const rawImg = typeof m.imageUrl === 'string' ? m.imageUrl.trim() : '';
      const safeImageUrl =
        rawImg.startsWith('data:image/') || rawImg.startsWith('https://')
          ? rawImg
          : undefined;
      return {
        id: typeof m.id === 'string' ? m.id : `msg-${idx}`,
        sender: m.sender === 'admin' ? 'admin' : 'user',
        text: typeof m.text === 'string' ? m.text : '',
        ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
        ...(typeof m.imageName === 'string' && m.imageName.trim()
          ? { imageName: m.imageName.trim() }
          : {}),
        createdAt:
          typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
      };
    });

  const lastMessage = messages[messages.length - 1];
  const awaitingAdminReply =
    typeof row.awaiting_admin_reply === 'boolean'
      ? row.awaiting_admin_reply
      : lastMessage?.sender === 'user';

  return {
    userId: String(row.user_id || ''),
    userName: typeof row.user_name === 'string' ? row.user_name : 'User',
    userEmail: typeof row.user_email === 'string' ? row.user_email : '',
    messages,
    awaitingAdminReply,
    lastMessageAt:
      typeof row.last_message_at === 'string'
        ? row.last_message_at
        : lastMessage?.createdAt || new Date().toISOString(),
  };
}

// ==================== USER WALLET & PROFILE ====================

function createWelcomeBonusTransaction(uid: string): TransactionEntry {
  const cleanUid = uid.replace(/[^a-zA-Z0-9]/g, '');
  const nowStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    id: `tx-welcome-${cleanUid.slice(0, 10) || Date.now()}`,
    reference: `EMR-WLCM${(cleanUid.slice(0, 4) || '0001').toUpperCase()}`,
    status: 'Successful',
    category: 'Welcome Bonus',
    title: 'Registration Welcome Bonus',
    amount: REGISTRATION_WELCOME_BONUS,
    type: 'credit',
    date: `Today, ${nowStr}`,
  };
}

export async function ensureUserWallet(
  uid: string,
  name: string,
  email: string,
  options?: { isNewRegistration?: boolean }
): Promise<UserWalletData> {
  const cleanName = name.trim() || email.split('@')[0] || 'User';
  const cleanEmail = email.trim().toLowerCase();
  const isNewRegistration = Boolean(options?.isNewRegistration);

  const buildFallbackWallet = (): UserWalletData => {
    const cached = loadCachedWallet(uid);
    if (cached) {
      return {
        ...cached,
        name: cached.name || cleanName,
        email: cached.email || cleanEmail,
      };
    }
    const startingBalance = isNewRegistration ? REGISTRATION_WELCOME_BONUS : 0;
    const startingTransactions = isNewRegistration
      ? [createWelcomeBonusTransaction(uid)]
      : [];
    const fallback: UserWalletData = {
      uid,
      name: cleanName,
      email: cleanEmail,
      balance: startingBalance,
      invitesCount: 0,
      checkInCount: 0,
      earnedTotal: startingBalance,
      purchasedCodes: [],
      unseenApprovedCodes: [],
      lastClaimDate: null,
      transactions: startingTransactions,
      watchedVideoIds: [],
      accountTier: 'Starter',
      referralCode: generateReferralCode(uid),
      referredBy: null,
      isBanned: false,
      bannedReason: null,
      isAccountVerified: false,
      isAdmin: false,
      createdAt: new Date().toISOString(),
    };
    if (isNewRegistration) {
      saveCachedWallet(fallback);
    }
    return fallback;
  };

  const applyWelcomeBonusIfMissing = async (
    wallet: UserWalletData
  ): Promise<UserWalletData> => {
    if (!isNewRegistration) return wallet;
    const hasWelcomeBonusTx = wallet.transactions.some(
      (tx) =>
        tx.id.startsWith('tx-welcome-') ||
        tx.category === 'Welcome Bonus' ||
        tx.title.toLowerCase().includes('welcome bonus')
    );
    const isFreshZeroAccount =
      wallet.balance === 0 &&
      wallet.earnedTotal === 0 &&
      wallet.transactions.length === 0;

    if (hasWelcomeBonusTx || !isFreshZeroAccount) {
      return wallet;
    }

    const welcomeTx = createWelcomeBonusTransaction(uid);
    const nextTransactions = [welcomeTx, ...wallet.transactions].slice(0, 50);
    const { error: bonusErr } = await supabase
      .from('profiles')
      .update({
        balance: REGISTRATION_WELCOME_BONUS,
        earned_total: REGISTRATION_WELCOME_BONUS,
        transactions: nextTransactions,
      })
      .eq('id', uid);

    if (bonusErr) {
      return wallet;
    }

    const updated: UserWalletData = {
      ...wallet,
      balance: REGISTRATION_WELCOME_BONUS,
      earnedTotal: REGISTRATION_WELCOME_BONUS,
      transactions: nextTransactions,
    };
    saveCachedWallet(updated);
    return updated;
  };

  const { data: existing, error: selectErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', uid)
    .maybeSingle();

  if (selectErr) {
    if (isSupabaseSchemaMissingError(selectErr)) {
      console.warn(
        'Supabase table public.profiles is not created yet. Run supabase/schema.sql in your Supabase SQL Editor.'
      );
      return buildFallbackWallet();
    }
    throw formatSupabaseError(selectErr, 'Could not load user profile from Supabase.');
  }

  if (existing) {
    const mapped = mapProfileRow(existing as Record<string, unknown>, cleanName, cleanEmail);
    // Sync user's full name if the DB trigger defaulted it to email prefix
    if (
      cleanName &&
      cleanName !== cleanEmail.split('@')[0] &&
      mapped.name === cleanEmail.split('@')[0]
    ) {
      void supabase.from('profiles').update({ name: cleanName }).eq('id', uid);
      mapped.name = cleanName;
    }

    // If rewards were claimed locally before supabase/schema.sql was run, sync them up once
    if (hasPendingProfileSync(uid)) {
      const cached = loadCachedWallet(uid);
      const cloudIsEmpty =
        mapped.balance === 0 &&
        mapped.earnedTotal === 0 &&
        mapped.checkInCount === 0 &&
        mapped.transactions.length === 0;
      if (
        cached &&
        cloudIsEmpty &&
        (cached.balance > 0 || cached.earnedTotal > 0 || cached.transactions.length > 0)
      ) {
        const { error: syncErr } = await supabase
          .from('profiles')
          .update({
            balance: cached.balance,
            check_in_count: cached.checkInCount,
            earned_total: cached.earnedTotal,
            last_claim_date: cached.lastClaimDate,
            transactions: cached.transactions,
            watched_video_ids: cached.watchedVideoIds,
          })
          .eq('id', uid);
        if (!syncErr) {
          clearPendingProfileSync(uid);
          return {
            ...mapped,
            balance: cached.balance,
            checkInCount: cached.checkInCount,
            earnedTotal: cached.earnedTotal,
            lastClaimDate: cached.lastClaimDate,
            transactions: cached.transactions,
            watchedVideoIds: cached.watchedVideoIds,
          };
        }
      } else {
        clearPendingProfileSync(uid);
      }
    }

    const withBonus = await applyWelcomeBonusIfMissing(mapped);
    saveCachedWallet(withBonus);
    return withBonus;
  }

  const initialBalance = isNewRegistration ? REGISTRATION_WELCOME_BONUS : 0;
  const initialTransactions: TransactionEntry[] = isNewRegistration
    ? [createWelcomeBonusTransaction(uid)]
    : [];

  const initialRow = {
    id: uid,
    name: cleanName,
    email: cleanEmail,
    balance: initialBalance,
    invites_count: 0,
    check_in_count: 0,
    earned_total: initialBalance,
    purchased_codes: [] as string[],
    unseen_approved_codes: [] as string[],
    last_claim_date: null as string | null,
    transactions: initialTransactions,
    watched_video_ids: [] as string[],
    account_tier: 'Starter' as const,
    referral_code: generateReferralCode(uid),
    referred_by: null as string | null,
    is_banned: false,
    banned_reason: null as string | null,
    is_admin: false,
  };

  const { data: inserted, error: insertErr } = await supabase
    .from('profiles')
    .insert(initialRow)
    .select('*')
    .single();

  if (insertErr) {
    if (isSupabaseSchemaMissingError(insertErr)) {
      return buildFallbackWallet();
    }
    // Handle concurrent creation by DB trigger (unique violation 23505)
    if ((insertErr as { code?: string }).code === '23505') {
      const { data: refetched } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();
      if (refetched) {
        const mappedRefetched = mapProfileRow(
          refetched as Record<string, unknown>,
          cleanName,
          cleanEmail
        );
        const withBonus = await applyWelcomeBonusIfMissing(mappedRefetched);
        saveCachedWallet(withBonus);
        return withBonus;
      }
    }
    throw formatSupabaseError(insertErr, 'Could not initialize user profile in Supabase.');
  }

  const createdWallet = mapProfileRow(
    inserted as Record<string, unknown>,
    cleanName,
    cleanEmail
  );
  saveCachedWallet(createdWallet);
  return createdWallet;
}

export function subscribeUserWallet(
  uid: string,
  onData: (wallet: UserWalletData) => void
): Unsubscribe {
  let active = true;

  const fetchWallet = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (!active || error || !data) return;
    const mapped = mapProfileRow(data as Record<string, unknown>);
    if (
      hasPendingProfileSync(uid) &&
      mapped.balance === 0 &&
      mapped.earnedTotal === 0 &&
      mapped.checkInCount === 0 &&
      mapped.transactions.length === 0
    ) {
      const cached = loadCachedWallet(uid);
      if (cached && (cached.balance > 0 || cached.earnedTotal > 0 || cached.transactions.length > 0)) {
        return;
      }
    }
    onData(mapped);
  };

  void fetchWallet();

  const channel = supabase
    .channel(nextChannelName(`profile-${uid}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'profiles',
        filter: `id=eq.${uid}`,
      },
      (payload) => {
        if (!active) return;
        if (payload.new && typeof payload.new === 'object' && 'id' in payload.new) {
          onData(mapProfileRow(payload.new as Record<string, unknown>));
        } else {
          void fetchWallet();
        }
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function checkIsCurrentUserAdmin(): Promise<{
  isAdmin: boolean;
  email: string | null;
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { isAdmin: false, email: null };
  const { data } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle();
  return {
    isAdmin: Boolean((data as { is_admin?: boolean } | null)?.is_admin),
    email: user.email ?? null,
  };
}

export async function verifyAdminAccessKey(
  rawKey: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter the admin access key.' };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return { ok: false, error: 'Please sign in to your account first.' };
  }

  const { data, error } = await supabase.rpc('verify_evermore_admin_key', {
    p_key: trimmed,
  });

  if (error) {
    const code = (error as { code?: string }).code || '';
    const msg = error.message || '';
    if (
      code === 'PGRST202' ||
      code === '42883' ||
      msg.toLowerCase().includes('could not find the function') ||
      msg.toLowerCase().includes('does not exist')
    ) {
      return {
        ok: false,
        error:
          'Admin verification SQL is not installed in Supabase yet. Run the admin auth SQL in Supabase SQL Editor first.',
      };
    }
    if (msg.toLowerCase().includes('too many failed attempts')) {
      return { ok: false, error: msg };
    }
    return {
      ok: false,
      error: formatSupabaseError(error, 'Could not verify admin key.').message,
    };
  }

  if (data === true) {
    return { ok: true };
  }

  return { ok: false, error: 'Invalid key.' };
}

export async function setUserBanStatus(
  uid: string,
  isBanned: boolean,
  reason?: string
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({
      is_banned: isBanned,
      banned_reason: isBanned
        ? reason?.trim() || 'Your account has been suspended by EverMore administration.'
        : null,
    })
    .eq('id', uid);

  if (error) {
    throw formatSupabaseError(error, 'Failed to update user ban status.');
  }
}

export async function applyReferralReward(
  _newUserUid: string,
  newUserName: string,
  rawReferralCode: string
): Promise<boolean> {
  const cleaned = rawReferralCode.trim().toUpperCase();
  if (!cleaned) return false;

  try {
    const { data, error } = await supabase.rpc('apply_referral_reward', {
      p_referral_code: cleaned,
      p_new_user_name: newUserName.trim() || 'New Member',
    });
    if (error) {
      console.warn('Could not apply referral reward:', error.message);
      return false;
    }
    return Boolean(data);
  } catch (error) {
    console.warn('Could not apply referral reward:', error);
    return false;
  }
}

export async function updateUserWallet(
  uid: string,
  updates: Partial<Omit<UserWalletData, 'uid' | 'createdAt'>>,
  fallbackProfile?: {
    name: string;
    email: string;
    accountTier?: AccountTier;
    createdAt?: string;
    referralCode?: string;
  }
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (updates.name !== undefined) dbPatch.name = updates.name;
  if (updates.email !== undefined) dbPatch.email = updates.email;
  if (updates.balance !== undefined) dbPatch.balance = updates.balance;
  if (updates.invitesCount !== undefined) dbPatch.invites_count = updates.invitesCount;
  if (updates.checkInCount !== undefined) dbPatch.check_in_count = updates.checkInCount;
  if (updates.earnedTotal !== undefined) dbPatch.earned_total = updates.earnedTotal;
  if (updates.purchasedCodes !== undefined) dbPatch.purchased_codes = updates.purchasedCodes;
  if (updates.unseenApprovedCodes !== undefined) {
    dbPatch.unseen_approved_codes = updates.unseenApprovedCodes;
  }
  if (updates.lastClaimDate !== undefined) dbPatch.last_claim_date = updates.lastClaimDate;
  if (updates.transactions !== undefined) dbPatch.transactions = updates.transactions;
  if (updates.watchedVideoIds !== undefined) dbPatch.watched_video_ids = updates.watchedVideoIds;
  if (updates.accountTier !== undefined) dbPatch.account_tier = updates.accountTier;
  if (updates.referralCode !== undefined) dbPatch.referral_code = updates.referralCode;
  if (updates.referredBy !== undefined) dbPatch.referred_by = updates.referredBy;
  if (updates.isBanned !== undefined) dbPatch.is_banned = updates.isBanned;
  if (updates.bannedReason !== undefined) dbPatch.banned_reason = updates.bannedReason;

  if (Object.keys(dbPatch).length === 0) return;

  const persistLocallyForPendingSchema = () => {
    const cached = loadCachedWallet(uid);
    const merged: UserWalletData = {
      uid,
      name:
        updates.name ??
        cached?.name ??
        fallbackProfile?.name?.trim() ??
        fallbackProfile?.email?.split('@')[0] ??
        'User',
      email:
        updates.email ??
        cached?.email ??
        fallbackProfile?.email?.trim().toLowerCase() ??
        '',
      balance: updates.balance ?? cached?.balance ?? 0,
      invitesCount: updates.invitesCount ?? cached?.invitesCount ?? 0,
      checkInCount: updates.checkInCount ?? cached?.checkInCount ?? 0,
      earnedTotal: updates.earnedTotal ?? cached?.earnedTotal ?? 0,
      purchasedCodes: updates.purchasedCodes ?? cached?.purchasedCodes ?? [],
      unseenApprovedCodes: updates.unseenApprovedCodes ?? cached?.unseenApprovedCodes ?? [],
      lastClaimDate:
        updates.lastClaimDate !== undefined
          ? updates.lastClaimDate
          : cached?.lastClaimDate ?? null,
      transactions: updates.transactions ?? cached?.transactions ?? [],
      watchedVideoIds: updates.watchedVideoIds ?? cached?.watchedVideoIds ?? [],
      accountTier:
        updates.accountTier ?? cached?.accountTier ?? fallbackProfile?.accountTier ?? 'Starter',
      referralCode:
        updates.referralCode ??
        cached?.referralCode ??
        fallbackProfile?.referralCode ??
        generateReferralCode(uid),
      referredBy:
        updates.referredBy !== undefined ? updates.referredBy : cached?.referredBy ?? null,
      isBanned: updates.isBanned ?? cached?.isBanned ?? false,
      bannedReason:
        updates.bannedReason !== undefined
          ? updates.bannedReason
          : cached?.bannedReason ?? null,
      isAccountVerified: updates.isAccountVerified ?? cached?.isAccountVerified ?? false,
      isAdmin: cached?.isAdmin ?? false,
      createdAt:
        cached?.createdAt ?? fallbackProfile?.createdAt ?? new Date().toISOString(),
    };
    saveCachedWallet(merged);
    markPendingProfileSync(uid);
  };

  const { data, error } = await supabase
    .from('profiles')
    .update(dbPatch)
    .eq('id', uid)
    .select('id');

  if (!error && Array.isArray(data) && data.length > 0) {
    clearPendingProfileSync(uid);
    return;
  }

  if (error && isSupabaseSchemaMissingError(error)) {
    console.warn(
      'Supabase table public.profiles is not created yet; saved wallet update locally until supabase/schema.sql is run.'
    );
    persistLocallyForPendingSchema();
    return;
  }

  // If the profile row didn't exist yet, create it with fallbackProfile and apply the patch
  if (!error && (!data || data.length === 0) && fallbackProfile) {
    const insertPayload = {
      id: uid,
      name: fallbackProfile.name.trim() || fallbackProfile.email.split('@')[0] || 'User',
      email: fallbackProfile.email.trim().toLowerCase(),
      referral_code: fallbackProfile.referralCode || generateReferralCode(uid),
      account_tier: 'Starter',
      is_admin: false,
      is_banned: false,
      ...dbPatch,
    };
    const { error: insertErr } = await supabase.from('profiles').insert(insertPayload);
    if (!insertErr) {
      clearPendingProfileSync(uid);
      return;
    }
    if (isSupabaseSchemaMissingError(insertErr)) {
      persistLocallyForPendingSchema();
      return;
    }
    // If row was concurrently created (23505), retry normal update
    if ((insertErr as { code?: string }).code === '23505') {
      const { error: retryErr } = await supabase
        .from('profiles')
        .update(dbPatch)
        .eq('id', uid);
      if (!retryErr) {
        clearPendingProfileSync(uid);
        return;
      }
      throw formatSupabaseError(retryErr, 'Failed to sync wallet update.');
    }
    throw formatSupabaseError(insertErr, 'Failed to sync wallet update.');
  }

  if (error) {
    throw formatSupabaseError(error, 'Failed to update user wallet.');
  }
}

// ==================== COMPANY BANK DETAILS ====================

function parseCompanyBank(raw: unknown): CompanyBankDetails {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    bankName:
      typeof data.bankName === 'string' && data.bankName.trim()
        ? data.bankName
        : DEFAULT_COMPANY_BANK.bankName,
    accountNumber:
      typeof data.accountNumber === 'string' && data.accountNumber.trim()
        ? data.accountNumber
        : DEFAULT_COMPANY_BANK.accountNumber,
    accountName:
      typeof data.accountName === 'string' && data.accountName.trim()
        ? data.accountName
        : DEFAULT_COMPANY_BANK.accountName,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
  };
}

export async function getCompanyBankDetails(): Promise<CompanyBankDetails> {
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('value, updated_at')
      .eq('key', 'company_bank')
      .maybeSingle();
    if (error || !data) return DEFAULT_COMPANY_BANK;
    return parseCompanyBank(data.value);
  } catch {
    return DEFAULT_COMPANY_BANK;
  }
}

export function subscribeCompanyBankDetails(
  onData: (details: CompanyBankDetails) => void
): Unsubscribe {
  let active = true;
  const load = async () => {
    const details = await getCompanyBankDetails();
    if (active) onData(details);
  };
  void load();

  const channel = supabase
    .channel(nextChannelName('config-bank'))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_config',
        filter: 'key=eq.company_bank',
      },
      (payload) => {
        if (!active) return;
        const nextRow = payload.new as { value?: unknown } | undefined;
        if (nextRow?.value) {
          onData(parseCompanyBank(nextRow.value));
        } else {
          void load();
        }
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function saveCompanyBankDetails(
  details: CompanyBankDetails
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase.from('app_config').upsert(
    {
      key: 'company_bank',
      value: {
        bankName: details.bankName.trim(),
        accountNumber: details.accountNumber.trim(),
        accountName: details.accountName.trim(),
        updatedAt: now,
      },
      updated_at: now,
    },
    { onConflict: 'key' }
  );
  if (error) {
    throw formatSupabaseError(error, 'Failed to save company bank details.');
  }
}

// ==================== ECOIN PRICING ====================

function parseEcoinPrices(raw: unknown): EcoinPrices {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const standard = toSafeNumber(data.standardPrice, DEFAULT_ECOIN_PRICES.standardPrice);
  const pro = toSafeNumber(data.proPrice, DEFAULT_ECOIN_PRICES.proPrice);
  return {
    standardPrice: standard > 0 ? standard : DEFAULT_ECOIN_PRICES.standardPrice,
    proPrice: pro > 0 ? pro : DEFAULT_ECOIN_PRICES.proPrice,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
  };
}

export async function getEcoinPrices(): Promise<EcoinPrices> {
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ecoin_prices')
      .maybeSingle();
    if (error || !data) return DEFAULT_ECOIN_PRICES;
    return parseEcoinPrices(data.value);
  } catch {
    return DEFAULT_ECOIN_PRICES;
  }
}

export function subscribeEcoinPrices(
  onData: (prices: EcoinPrices) => void
): Unsubscribe {
  let active = true;
  const load = async () => {
    const prices = await getEcoinPrices();
    if (active) onData(prices);
  };
  void load();

  const channel = supabase
    .channel(nextChannelName('config-prices'))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_config',
        filter: 'key=eq.ecoin_prices',
      },
      (payload) => {
        if (!active) return;
        const nextRow = payload.new as { value?: unknown } | undefined;
        if (nextRow?.value) {
          onData(parseEcoinPrices(nextRow.value));
        } else {
          void load();
        }
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function saveEcoinPrices(prices: EcoinPrices): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase.from('app_config').upsert(
    {
      key: 'ecoin_prices',
      value: {
        standardPrice: Math.round(prices.standardPrice),
        proPrice: Math.round(prices.proPrice),
        updatedAt: now,
      },
      updated_at: now,
    },
    { onConflict: 'key' }
  );
  if (error) {
    throw formatSupabaseError(error, 'Failed to save Ecoin prices.');
  }
}

// ==================== COMMUNITY CHANNEL LINKS ====================

function parseCommunityLinks(raw: unknown): CommunityLinks {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    telegramUrl: typeof data.telegramUrl === 'string' ? data.telegramUrl : '',
    whatsappUrl: typeof data.whatsappUrl === 'string' ? data.whatsappUrl : '',
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
  };
}

export async function getCommunityLinks(): Promise<CommunityLinks> {
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'community_links')
      .maybeSingle();
    if (error || !data) return DEFAULT_COMMUNITY_LINKS;
    return parseCommunityLinks(data.value);
  } catch {
    return DEFAULT_COMMUNITY_LINKS;
  }
}

export function subscribeCommunityLinks(
  onData: (links: CommunityLinks) => void
): Unsubscribe {
  let active = true;
  const load = async () => {
    const links = await getCommunityLinks();
    if (active) onData(links);
  };
  void load();

  const channel = supabase
    .channel(nextChannelName('config-links'))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_config',
        filter: 'key=eq.community_links',
      },
      (payload) => {
        if (!active) return;
        const nextRow = payload.new as { value?: unknown } | undefined;
        if (nextRow?.value) {
          onData(parseCommunityLinks(nextRow.value));
        } else {
          void load();
        }
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function saveCommunityLinks(links: CommunityLinks): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase.from('app_config').upsert(
    {
      key: 'community_links',
      value: {
        telegramUrl: links.telegramUrl.trim(),
        whatsappUrl: links.whatsappUrl.trim(),
        updatedAt: now,
      },
      updated_at: now,
    },
    { onConflict: 'key' }
  );
  if (error) {
    throw formatSupabaseError(error, 'Failed to save community links.');
  }
}

// ==================== ECOIN SUBMISSIONS ====================

export async function addEcoinSubmission(submission: EcoinSubmission): Promise<void> {
  const { error } = await supabase.from('ecoin_submissions').insert({
    id: submission.id,
    user_id: submission.userId,
    user_name: submission.userName,
    user_email: submission.userEmail,
    plan: submission.plan,
    amount: submission.amount,
    receipt_name: submission.receiptName,
    receipt_preview_url: submission.receiptPreviewUrl ?? null,
    status: 'pending',
    created_at: submission.createdAt,
  });

  if (error) {
    throw formatSupabaseError(error, 'Failed to submit Ecoin payment receipt.');
  }
}

export async function getEcoinSubmissionById(
  submissionId: string
): Promise<EcoinSubmission | null> {
  const { data, error } = await supabase
    .from('ecoin_submissions')
    .select('*')
    .eq('id', submissionId)
    .maybeSingle();

  if (error) {
    throw formatSupabaseError(error, 'Failed to check Ecoin submission status.');
  }
  return data ? mapEcoinSubmissionRow(data as Record<string, unknown>) : null;
}

export function subscribeEcoinSubmissions(
  onData: (items: EcoinSubmission[]) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const { data, error } = await supabase
      .from('ecoin_submissions')
      .select('*')
      .order('created_at', { ascending: false });
    if (!active || error || !data) return;
    onData(data.map((row) => mapEcoinSubmissionRow(row as Record<string, unknown>)));
  };

  void load();

  const channel = supabase
    .channel(nextChannelName('ecoin-submissions-all'))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'ecoin_submissions' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function getUserPendingEcoinSubmission(
  userId: string
): Promise<EcoinSubmission | null> {
  try {
    const { data, error } = await supabase
      .from('ecoin_submissions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return mapEcoinSubmissionRow(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function subscribeUserPendingEcoinSubmission(
  userId: string,
  onData: (pending: EcoinSubmission | null) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const pending = await getUserPendingEcoinSubmission(userId);
    if (active) onData(pending);
  };

  void load();

  const channel = supabase
    .channel(nextChannelName(`ecoin-pending-${userId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'ecoin_submissions',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function getUserUnlimitedEcoinCodes(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('ecoin_submissions')
      .select('ecoin_code')
      .eq('user_id', userId)
      .eq('plan', 'pro')
      .eq('status', 'approved');
    if (error || !data) return [];
    return data
      .map((row) =>
        typeof (row as Record<string, unknown>).ecoin_code === 'string'
          ? String((row as Record<string, unknown>).ecoin_code).trim().toUpperCase()
          : ''
      )
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function subscribeUserUnlimitedEcoinCodes(
  userId: string,
  onData: (codes: string[]) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const codes = await getUserUnlimitedEcoinCodes(userId);
    if (active) onData(codes);
  };

  void load();

  const channel = supabase
    .channel(nextChannelName(`ecoin-unlimited-${userId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'ecoin_submissions',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function processWithdrawalWithEcoin(params: {
  uid: string;
  ecoinCode: string;
  isUnlimited: boolean;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  nextBalance: number;
  nextTransactions: TransactionEntry[];
  nextPurchasedCodes: string[];
  nextUnseenApprovedCodes: string[];
  fallbackProfile?: {
    name: string;
    email: string;
    accountTier?: AccountTier;
    createdAt?: string;
    referralCode?: string;
  };
}): Promise<{
  balance: number;
  purchasedCodes: string[];
  unseenApprovedCodes: string[];
  transactions: TransactionEntry[];
  isUnlimited: boolean;
  isAccountVerified?: boolean;
  withdrawalStatus?: 'Pending' | 'Successful';
}> {
  const normalizedCode = params.ecoinCode.trim().toUpperCase();

  // 1. Try atomic server-side RPC first (enforces single-use consumption directly in Postgres)
  const { data: rpcData, error: rpcError } = await supabase.rpc('process_withdrawal_with_ecoin', {
    p_ecoin_code: normalizedCode,
    p_amount: params.amount,
    p_bank_name: params.bankName,
    p_account_number: params.accountNumber,
    p_account_name: params.accountName,
  });

  if (!rpcError && rpcData && typeof rpcData === 'object') {
    const row = rpcData as Record<string, unknown>;
    const rawStatus = row.withdrawalStatus;
    const withdrawalStatus =
      rawStatus === 'Pending' || rawStatus === 'Successful' ? rawStatus : undefined;
    return {
      balance: toSafeNumber(row.balance, params.nextBalance),
      purchasedCodes: toStringArray(row.purchasedCodes),
      unseenApprovedCodes: toStringArray(row.unseenApprovedCodes),
      transactions: toTransactions(row.transactions),
      isUnlimited: Boolean(row.isUnlimited),
      isAccountVerified:
        typeof row.isAccountVerified === 'boolean' ? row.isAccountVerified : undefined,
      withdrawalStatus,
    };
  }

  // If the RPC explicitly rejected the withdrawal (invalid/used code or insufficient balance), surface it
  const rpcErrMsg = (rpcError?.message || '').toLowerCase();
  const isMissingRpc =
    rpcError?.code === '42883' ||
    rpcError?.code === 'PGRST202' ||
    rpcErrMsg.includes('could not find the function') ||
    rpcErrMsg.includes('does not exist');

  if (rpcError && !isMissingRpc) {
    throw formatSupabaseError(rpcError, 'Withdrawal could not be processed.');
  }

  // 2. Graceful fallback when live Supabase hasn't run the new RPC SQL yet:
  // Always persist consumed single-use code inside the transaction entry AND try updating purchased_codes.
  try {
    await updateUserWallet(
      params.uid,
      {
        balance: params.nextBalance,
        transactions: params.nextTransactions,
        unseenApprovedCodes: params.nextUnseenApprovedCodes,
        ...(!params.isUnlimited ? { purchasedCodes: params.nextPurchasedCodes } : {}),
      },
      params.fallbackProfile
    );
  } catch (err) {
    const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
    const isCodeGuardBlocked =
      errMsg.includes('ecoin codes can only be issued') || errMsg.includes('permission denied');
    if (!params.isUnlimited && isCodeGuardBlocked) {
      // Old trigger blocks direct purchased_codes edits; persist balance + transactions (which carries consumedEcoinCode)
      await updateUserWallet(
        params.uid,
        {
          balance: params.nextBalance,
          transactions: params.nextTransactions,
          unseenApprovedCodes: params.nextUnseenApprovedCodes,
        },
        params.fallbackProfile
      );
    } else {
      throw err;
    }
  }

  const fallbackStatus = params.nextTransactions[0]?.status === 'Pending' ? 'Pending' : 'Successful';
  return {
    balance: params.nextBalance,
    purchasedCodes: params.nextPurchasedCodes,
    unseenApprovedCodes: params.nextUnseenApprovedCodes,
    transactions: params.nextTransactions,
    isUnlimited: params.isUnlimited,
    withdrawalStatus: fallbackStatus,
  };
}

export async function approveEcoinSubmission(
  submission: EcoinSubmission
): Promise<string> {
  const prefix = submission.plan === 'pro' ? 'ECU' : 'EC';
  const code = `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;

  const { error: subErr } = await supabase
    .from('ecoin_submissions')
    .update({ status: 'approved', ecoin_code: code })
    .eq('id', submission.id);

  if (subErr) {
    throw formatSupabaseError(subErr, 'Failed to approve Ecoin submission.');
  }

  if (submission.userId) {
    const { data: profile, error: fetchErr } = await supabase
      .from('profiles')
      .select('purchased_codes, unseen_approved_codes')
      .eq('id', submission.userId)
      .maybeSingle();

    if (fetchErr) {
      throw formatSupabaseError(fetchErr, 'Approved submission, but failed to fetch user profile.');
    }

    const existingPurchased = toStringArray(
      (profile as Record<string, unknown> | null)?.purchased_codes
    );
    const existingUnseen = toStringArray(
      (profile as Record<string, unknown> | null)?.unseen_approved_codes
    );

    const nextPurchased = existingPurchased.includes(code)
      ? existingPurchased
      : [...existingPurchased, code];
    const nextUnseen = existingUnseen.includes(code)
      ? existingUnseen
      : [...existingUnseen, code];

    const { error: profileErr } = await supabase
      .from('profiles')
      .update({
        purchased_codes: nextPurchased,
        unseen_approved_codes: nextUnseen,
      })
      .eq('id', submission.userId);

    if (profileErr) {
      throw formatSupabaseError(profileErr, 'Approved submission, but failed to credit Ecoin code.');
    }
  }

  return code;
}

export async function declineEcoinSubmission(submissionId: string): Promise<void> {
  const { error } = await supabase
    .from('ecoin_submissions')
    .update({ status: 'declined' })
    .eq('id', submissionId);

  if (error) {
    throw formatSupabaseError(error, 'Failed to decline Ecoin submission.');
  }
}

// ==================== ACCOUNT UPGRADE SUBMISSIONS ====================

export async function addUpgradeSubmission(
  submission: UpgradeSubmission
): Promise<void> {
  const { error } = await supabase.from('upgrade_submissions').insert({
    id: submission.id,
    user_id: submission.userId,
    user_name: submission.userName,
    user_email: submission.userEmail,
    tier: submission.tier,
    amount: submission.amount,
    receipt_name: submission.receiptName,
    receipt_preview_url: submission.receiptPreviewUrl ?? null,
    status: 'pending',
    created_at: submission.createdAt,
  });

  if (error) {
    throw formatSupabaseError(error, 'Failed to submit upgrade payment receipt.');
  }
}

export async function getUpgradeSubmissionById(
  submissionId: string
): Promise<UpgradeSubmission | null> {
  const { data, error } = await supabase
    .from('upgrade_submissions')
    .select('*')
    .eq('id', submissionId)
    .maybeSingle();

  if (error) {
    throw formatSupabaseError(error, 'Failed to check upgrade submission status.');
  }
  return data ? mapUpgradeSubmissionRow(data as Record<string, unknown>) : null;
}

export function subscribeUpgradeSubmissions(
  onData: (items: UpgradeSubmission[]) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const { data, error } = await supabase
      .from('upgrade_submissions')
      .select('*')
      .order('created_at', { ascending: false });
    if (!active || error || !data) return;
    onData(data.map((row) => mapUpgradeSubmissionRow(row as Record<string, unknown>)));
  };

  void load();

  const channel = supabase
    .channel(nextChannelName('upgrade-submissions-all'))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'upgrade_submissions' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function getUserPendingUpgradeSubmission(
  userId: string
): Promise<UpgradeSubmission | null> {
  try {
    const { data, error } = await supabase
      .from('upgrade_submissions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return mapUpgradeSubmissionRow(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function subscribeUserPendingUpgradeSubmission(
  userId: string,
  onData: (pending: UpgradeSubmission | null) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const pending = await getUserPendingUpgradeSubmission(userId);
    if (active) onData(pending);
  };

  void load();

  const channel = supabase
    .channel(nextChannelName(`upgrade-pending-${userId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'upgrade_submissions',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function approveUpgradeSubmission(
  submission: UpgradeSubmission
): Promise<UpgradeTier> {
  const { error: subErr } = await supabase
    .from('upgrade_submissions')
    .update({ status: 'approved' })
    .eq('id', submission.id);

  if (subErr) {
    throw formatSupabaseError(subErr, 'Failed to approve upgrade submission.');
  }

  if (submission.userId) {
    const { error: profileErr } = await supabase
      .from('profiles')
      .update({ account_tier: submission.tier })
      .eq('id', submission.userId);

    if (profileErr) {
      throw formatSupabaseError(profileErr, 'Approved submission, but failed to update user tier.');
    }
  }

  return submission.tier;
}

export async function declineUpgradeSubmission(submissionId: string): Promise<void> {
  const { error } = await supabase
    .from('upgrade_submissions')
    .update({ status: 'declined' })
    .eq('id', submissionId);

  if (error) {
    throw formatSupabaseError(error, 'Failed to decline upgrade submission.');
  }
}

// ==================== ACCOUNT VERIFICATION SUBMISSIONS (₦12,600) ====================

export async function addVerificationSubmission(
  submission: VerificationSubmission
): Promise<void> {
  const { error } = await supabase.from('verification_submissions').insert({
    id: submission.id,
    user_id: submission.userId,
    user_name: submission.userName,
    user_email: submission.userEmail,
    amount: submission.amount,
    receipt_name: submission.receiptName,
    receipt_preview_url: submission.receiptPreviewUrl ?? null,
    status: 'pending',
    created_at: submission.createdAt,
  });

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      throw new Error('VERIFICATION_TABLE_MISSING');
    }
    throw formatSupabaseError(error, 'Failed to submit verification payment receipt.');
  }
}

export async function getVerificationSubmissionById(
  submissionId: string
): Promise<VerificationSubmission | null> {
  const { data, error } = await supabase
    .from('verification_submissions')
    .select('*')
    .eq('id', submissionId)
    .maybeSingle();

  if (error) {
    if (isSupabaseSchemaMissingError(error)) return null;
    throw formatSupabaseError(error, 'Failed to check verification submission status.');
  }
  return data ? mapVerificationSubmissionRow(data as Record<string, unknown>) : null;
}

export function subscribeVerificationSubmissions(
  onData: (items: VerificationSubmission[], meta?: { tableMissing: boolean }) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const { data, error } = await supabase
      .from('verification_submissions')
      .select('*')
      .order('created_at', { ascending: false });
    if (!active) return;
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        onData([], { tableMissing: true });
      }
      return;
    }
    onData(
      (data || []).map((row) => mapVerificationSubmissionRow(row as Record<string, unknown>)),
      { tableMissing: false }
    );
  };

  void load();

  const channel = supabase
    .channel(nextChannelName('verification-submissions-all'))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'verification_submissions' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function getUserPendingVerificationSubmission(
  userId: string
): Promise<VerificationSubmission | null> {
  try {
    const { data, error } = await supabase
      .from('verification_submissions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return mapVerificationSubmissionRow(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function subscribeUserPendingVerificationSubmission(
  userId: string,
  onData: (pending: VerificationSubmission | null) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const pending = await getUserPendingVerificationSubmission(userId);
    if (active) onData(pending);
  };

  void load();

  const channel = supabase
    .channel(nextChannelName(`verification-pending-${userId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'verification_submissions',
        filter: `user_id=eq.${userId}`,
      },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function approveVerificationSubmission(
  submission: VerificationSubmission
): Promise<{ updatedWithdrawalsCount: number }> {
  const { error: subErr } = await supabase
    .from('verification_submissions')
    .update({ status: 'approved' })
    .eq('id', submission.id);

  if (subErr) {
    throw formatSupabaseError(subErr, 'Failed to approve account verification.');
  }

  let updatedWithdrawalsCount = 0;

  if (submission.userId) {
    const { data: profile, error: fetchErr } = await supabase
      .from('profiles')
      .select('transactions')
      .eq('id', submission.userId)
      .maybeSingle();

    if (fetchErr) {
      throw formatSupabaseError(
        fetchErr,
        'Approved verification, but failed to load user transactions.'
      );
    }

    const existingTransactions = toTransactions(
      (profile as Record<string, unknown> | null)?.transactions
    );

    const nextTransactions = existingTransactions.map((tx) => {
      if (tx.status === 'Pending') {
        updatedWithdrawalsCount += 1;
        const { verificationExpiresAt: _dropExpiry, failureReason: _dropReason, ...rest } = tx;
        return {
          ...rest,
          status: 'Successful' as const,
        };
      }
      return tx;
    });

    const { error: profileErr } = await supabase
      .from('profiles')
      .update({
        is_account_verified: true,
        transactions: nextTransactions,
      })
      .eq('id', submission.userId);

    if (profileErr) {
      throw formatSupabaseError(
        profileErr,
        'Approved verification, but failed to mark account verified in profiles.'
      );
    }
  }

  return { updatedWithdrawalsCount };
}

export async function declineVerificationSubmission(
  submissionId: string
): Promise<void> {
  const { error } = await supabase
    .from('verification_submissions')
    .update({ status: 'declined' })
    .eq('id', submissionId);

  if (error) {
    throw formatSupabaseError(error, 'Failed to decline verification submission.');
  }
}

// ==================== REGISTERED USER AMOUNTS (ADMIN VIEW) ====================

export async function getRegisteredUserAmounts(): Promise<{
  totalUsers: number;
  totalBalance: number;
  users: RegisteredUserAmount[];
}> {
  let rows: Record<string, unknown>[] | null = null;

  const primary = await supabase
    .from('profiles')
    .select('id, name, email, referral_code, account_tier, balance, is_banned, is_account_verified')
    .order('created_at', { ascending: false });

  if (primary.error) {
    const code = (primary.error as { code?: string }).code || '';
    const msg = (primary.error.message || '').toLowerCase();
    if (code === '42703' || msg.includes('is_account_verified')) {
      const fallback = await supabase
        .from('profiles')
        .select('id, name, email, referral_code, account_tier, balance, is_banned')
        .order('created_at', { ascending: false });
      if (fallback.error) {
        throw formatSupabaseError(fallback.error, 'Failed to load registered users.');
      }
      rows = (fallback.data || []) as Record<string, unknown>[];
    } else {
      throw formatSupabaseError(primary.error, 'Failed to load registered users.');
    }
  } else {
    rows = (primary.data || []) as Record<string, unknown>[];
  }

  const users: RegisteredUserAmount[] = (rows || []).map((row, index) => ({
    id: String(row.id),
    name: typeof row.name === 'string' && row.name.trim() ? row.name : `Member #${index + 1}`,
    email: typeof row.email === 'string' ? row.email : '',
    referralCode: typeof row.referral_code === 'string' ? row.referral_code : '',
    accountTier: typeof row.account_tier === 'string' ? row.account_tier : 'Starter',
    balance: toSafeNumber(row.balance, 0),
    isBanned: Boolean(row.is_banned),
    isAccountVerified: Boolean(row.is_account_verified),
  }));

  const totalBalance = users.reduce((sum, u) => sum + u.balance, 0);
  return {
    totalUsers: users.length,
    totalBalance,
    users,
  };
}

export function subscribeRegisteredUserAmounts(
  onData: (summary: {
    totalUsers: number;
    totalBalance: number;
    users: RegisteredUserAmount[];
  }) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    try {
      const summary = await getRegisteredUserAmounts();
      if (active) onData(summary);
    } catch {
      // Ignore quietly if non-admin or offline
    }
  };

  void load();

  const channel = supabase
    .channel(nextChannelName('profiles-summary-all'))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'profiles' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

// ==================== SUPPORT CHAT THREADS ====================

export function subscribeUserSupportThread(
  userId: string,
  onData: (thread: SupportThread | null) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const { data, error } = await supabase
      .from('support_threads')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!active || error) return;
    const mapped = data ? mapSupportThreadRow(data as Record<string, unknown>) : null;
    onData(mapped && mapped.messages.length > 0 ? mapped : null);
  };

  void load();

  const channel = supabase
    .channel(nextChannelName(`support-user-${userId}`))
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'support_threads',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        if (!active) return;
        if (payload.eventType === 'DELETE') {
          onData(null);
          return;
        }
        if (payload.new && typeof payload.new === 'object' && 'user_id' in payload.new) {
          const mapped = mapSupportThreadRow(payload.new as Record<string, unknown>);
          onData(mapped.messages.length > 0 ? mapped : null);
        } else {
          void load();
        }
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export function subscribeAllSupportThreads(
  onData: (threads: SupportThread[]) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const { data, error } = await supabase
      .from('support_threads')
      .select('*')
      .order('last_message_at', { ascending: false });
    if (!active || error || !data) return;
    onData(
      data
        .map((row) => mapSupportThreadRow(row as Record<string, unknown>))
        .filter((thread) => thread.messages.length > 0)
    );
  };

  void load();

  const channel = supabase
    .channel(nextChannelName('support-threads-all'))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'support_threads' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function sendUserSupportMessage(
  userId: string,
  userName: string,
  userEmail: string,
  text: string,
  attachment?: { imageUrl: string; imageName?: string }
): Promise<void> {
  const trimmed = text.trim();
  const safeImageUrl =
    attachment?.imageUrl && attachment.imageUrl.startsWith('data:image/')
      ? attachment.imageUrl
      : undefined;
  if (!trimmed && !safeImageUrl) return;

  const { data: existingRow, error: fetchErr } = await supabase
    .from('support_threads')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    throw formatSupabaseError(fetchErr, 'Failed to load support conversation.');
  }

  const now = new Date().toISOString();
  const newMessage: SupportMessage = {
    id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    sender: 'user',
    text: trimmed,
    ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
    ...(safeImageUrl && attachment?.imageName
      ? { imageName: attachment.imageName.trim() }
      : {}),
    createdAt: now,
  };

  if (!existingRow) {
    const { error: insertErr } = await supabase.from('support_threads').insert({
      user_id: userId,
      user_name: userName.trim() || 'User',
      user_email: userEmail.trim().toLowerCase(),
      messages: [newMessage],
      awaiting_admin_reply: true,
      last_message_at: now,
    });
    if (insertErr) {
      throw formatSupabaseError(insertErr, 'Failed to send support message.');
    }
    return;
  }

  const existing = mapSupportThreadRow(existingRow as Record<string, unknown>);
  const lastMessage = existing.messages[existing.messages.length - 1];
  if (existing.awaitingAdminReply || lastMessage?.sender === 'user') {
    throw new Error('AWAITING_SUPPORT_REPLY');
  }

  const { error: updateErr } = await supabase
    .from('support_threads')
    .update({
      user_name: userName.trim() || existing.userName,
      user_email: userEmail.trim().toLowerCase() || existing.userEmail,
      messages: [...existing.messages, newMessage],
      awaiting_admin_reply: true,
      last_message_at: now,
    })
    .eq('user_id', userId);

  if (updateErr) {
    throw formatSupabaseError(updateErr, 'Failed to send support message.');
  }
}

export async function sendAdminSupportReply(
  userId: string,
  text: string,
  attachment?: { imageUrl: string; imageName?: string }
): Promise<void> {
  const trimmed = text.trim();
  const safeImageUrl =
    attachment?.imageUrl && attachment.imageUrl.startsWith('data:image/')
      ? attachment.imageUrl
      : undefined;
  if (!trimmed && !safeImageUrl) return;

  const { data: existingRow, error: fetchErr } = await supabase
    .from('support_threads')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    throw formatSupabaseError(fetchErr, 'Failed to load support thread.');
  }
  if (!existingRow) return;

  const existing = mapSupportThreadRow(existingRow as Record<string, unknown>);
  const now = new Date().toISOString();
  const replyMessage: SupportMessage = {
    id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    sender: 'admin',
    text: trimmed,
    ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
    ...(safeImageUrl && attachment?.imageName
      ? { imageName: attachment.imageName.trim() }
      : {}),
    createdAt: now,
  };

  const { error: updateErr } = await supabase
    .from('support_threads')
    .update({
      messages: [...existing.messages, replyMessage],
      awaiting_admin_reply: false,
      last_message_at: now,
    })
    .eq('user_id', userId);

  if (updateErr) {
    throw formatSupabaseError(updateErr, 'Failed to send support reply.');
  }
}

export async function deleteSupportMessage(
  userId: string,
  messageId: string
): Promise<boolean> {
  const { data: existingRow, error: fetchErr } = await supabase
    .from('support_threads')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    throw formatSupabaseError(fetchErr, 'Failed to load support thread.');
  }
  if (!existingRow) return true;

  const existing = mapSupportThreadRow(existingRow as Record<string, unknown>);
  const nextMessages = existing.messages.filter((m) => m.id !== messageId);

  if (nextMessages.length === 0) {
    await deleteSupportThread(userId);
    return true;
  }

  const lastRemaining = nextMessages[nextMessages.length - 1];
  const { error: updateErr } = await supabase
    .from('support_threads')
    .update({
      messages: nextMessages,
      awaiting_admin_reply: lastRemaining?.sender === 'user',
      last_message_at: lastRemaining?.createdAt || new Date().toISOString(),
    })
    .eq('user_id', userId);

  if (updateErr) {
    throw formatSupabaseError(updateErr, 'Failed to delete chat message.');
  }
  return false;
}

export async function deleteSupportThread(userId: string): Promise<void> {
  const { data, error } = await supabase
    .from('support_threads')
    .delete()
    .eq('user_id', userId)
    .select('user_id');

  if (!error && Array.isArray(data) && data.length > 0) {
    return;
  }

  // Fallback if DELETE RLS policy hasn't been added yet: clear the conversation via admin UPDATE
  const { error: clearErr } = await supabase
    .from('support_threads')
    .update({
      messages: [],
      awaiting_admin_reply: false,
      last_message_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  if (clearErr) {
    throw formatSupabaseError(
      error || clearErr,
      'Failed to delete support conversation.'
    );
  }
}

// ==================== ADMIN & USER NOTIFICATIONS ====================

function mapNotificationRow(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id ?? ''),
    targetType: row.target_type === 'user' ? 'user' : 'global',
    targetUserId: typeof row.target_user_id === 'string' ? row.target_user_id : null,
    targetUserName: typeof row.target_user_name === 'string' ? row.target_user_name : null,
    targetUserEmail: typeof row.target_user_email === 'string' ? row.target_user_email : null,
    title: typeof row.title === 'string' && row.title.trim() ? row.title : 'Notification',
    message: typeof row.message === 'string' ? row.message : '',
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

export async function getUserNotifications(userId: string): Promise<AppNotification[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .or(`target_type.eq.global,target_user_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return [];
    }
    return [];
  }

  return (data || []).map((row) => mapNotificationRow(row as Record<string, unknown>));
}

export function subscribeUserNotifications(
  userId: string,
  onData: (items: AppNotification[]) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    const items = await getUserNotifications(userId);
    if (active) onData(items);
  };

  void load();

  const channel = supabase
    .channel(nextChannelName(`notifications-user-${userId}`))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function getAllNotifications(): Promise<{
  items: AppNotification[];
  tableMissing: boolean;
}> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { items: [], tableMissing: true };
    }
    throw formatSupabaseError(error, 'Failed to load notifications.');
  }

  return {
    items: (data || []).map((row) => mapNotificationRow(row as Record<string, unknown>)),
    tableMissing: false,
  };
}

export function subscribeAllNotifications(
  onData: (items: AppNotification[], meta: { tableMissing: boolean }) => void
): Unsubscribe {
  let active = true;

  const load = async () => {
    try {
      const res = await getAllNotifications();
      if (active) onData(res.items, { tableMissing: res.tableMissing });
    } catch {
      // Ignore quietly if non-admin or offline
    }
  };

  void load();

  const channel = supabase
    .channel(nextChannelName('notifications-all'))
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications' },
      () => {
        if (active) void load();
      }
    )
    .subscribe();

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function sendNotification(params: {
  targetType: 'global' | 'user';
  targetUserId?: string;
  targetUserName?: string;
  targetUserEmail?: string;
  title: string;
  message: string;
}): Promise<AppNotification> {
  const cleanTitle = params.title.trim();
  const cleanMessage = params.message.trim();
  if (!cleanTitle || !cleanMessage) {
    throw new Error('Please enter both a notification title and message.');
  }
  if (params.targetType === 'user' && !params.targetUserId) {
    throw new Error('Please select a user to notify.');
  }

  const now = new Date().toISOString();
  const id = `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const rowPayload = {
    id,
    target_type: params.targetType,
    target_user_id: params.targetType === 'user' ? params.targetUserId! : null,
    target_user_name:
      params.targetType === 'user' ? params.targetUserName?.trim() || 'User' : null,
    target_user_email:
      params.targetType === 'user'
        ? params.targetUserEmail?.trim().toLowerCase() || null
        : null,
    title: cleanTitle,
    message: cleanMessage,
    created_at: now,
  };

  const { data, error } = await supabase
    .from('notifications')
    .insert(rowPayload)
    .select('*')
    .single();

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      throw new Error('NOTIFICATIONS_TABLE_MISSING');
    }
    throw formatSupabaseError(error, 'Failed to send notification.');
  }

  return mapNotificationRow(data as Record<string, unknown>);
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId);

  if (error) {
    throw formatSupabaseError(error, 'Failed to delete notification.');
  }
}
