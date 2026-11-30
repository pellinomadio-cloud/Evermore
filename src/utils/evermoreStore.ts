import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export interface TransactionEntry {
  id: string;
  title: string;
  amount: number;
  type: 'credit' | 'debit';
  date: string;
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
  accountTier: 'Starter' | 'Silver' | 'Gold VIP';
  referralCode: string;
  referredBy: string | null;
  isBanned?: boolean;
  bannedReason?: string | null;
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
  tier: 'Silver' | 'Gold VIP';
  amount: number;
  receiptName: string;
  receiptPreviewUrl?: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

export interface RegisteredUserAmount {
  id: string;
  name: string;
  balance: number;
  isBanned?: boolean;
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'admin';
  text: string;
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
export const EARNING_UPGRADE_CAP = 600800;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateReferralCode(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  const partA = hash.toString(36).toUpperCase().padStart(4, 'X').slice(0, 4);
  const partB = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase().padEnd(2, 'M');
  return `EM-${partA}${partB}`;
}

export function deriveFirebaseAuthPassword(pin: string): string {
  return `EM#${pin.trim()}`;
}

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
let pendingRegistrationName: string | null = null;
let registrationInProgress = false;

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
      accountTier:
        parsed.accountTier === 'Silver' || parsed.accountTier === 'Gold VIP'
          ? parsed.accountTier
          : 'Starter',
      referralCode:
        typeof parsed.referralCode === 'string' && parsed.referralCode.trim()
          ? parsed.referralCode.trim().toUpperCase()
          : generateReferralCode(uid),
      referredBy: typeof parsed.referredBy === 'string' ? parsed.referredBy : null,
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

// ==================== USER WALLET & PROFILE ====================

export async function ensureUserWallet(
  uid: string,
  name: string,
  email: string
): Promise<UserWalletData> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      const existingReferralCode =
        typeof data.referralCode === 'string' && data.referralCode.trim()
          ? data.referralCode.trim().toUpperCase()
          : generateReferralCode(uid);
      if (typeof data.referralCode !== 'string' || !data.referralCode.trim()) {
        updateDoc(userRef, { referralCode: existingReferralCode }).catch(() => {});
      }
      return {
        uid,
        name: typeof data.name === 'string' ? data.name : name,
        email: typeof data.email === 'string' ? data.email : email,
        balance: typeof data.balance === 'number' ? data.balance : 0,
        invitesCount: typeof data.invitesCount === 'number' ? data.invitesCount : 0,
        checkInCount: typeof data.checkInCount === 'number' ? data.checkInCount : 0,
        earnedTotal: typeof data.earnedTotal === 'number' ? data.earnedTotal : 0,
        purchasedCodes: Array.isArray(data.purchasedCodes) ? data.purchasedCodes : [],
        unseenApprovedCodes: Array.isArray(data.unseenApprovedCodes)
          ? data.unseenApprovedCodes
          : [],
        lastClaimDate: typeof data.lastClaimDate === 'string' ? data.lastClaimDate : null,
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        watchedVideoIds: Array.isArray(data.watchedVideoIds) ? data.watchedVideoIds : [],
        accountTier:
          data.accountTier === 'Silver' || data.accountTier === 'Gold VIP'
            ? data.accountTier
            : 'Starter',
        referralCode: existingReferralCode,
        referredBy: typeof data.referredBy === 'string' ? data.referredBy : null,
        isBanned: Boolean(data.isBanned),
        bannedReason: typeof data.bannedReason === 'string' ? data.bannedReason : null,
        createdAt:
          typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
      };
    }

    const initialWallet: UserWalletData = {
      uid,
      name: name.trim() || email.split('@')[0] || 'User',
      email: email.trim().toLowerCase(),
      balance: 0,
      invitesCount: 0,
      checkInCount: 0,
      earnedTotal: 0,
      purchasedCodes: [],
      unseenApprovedCodes: [],
      lastClaimDate: null,
      transactions: [],
      watchedVideoIds: [],
      accountTier: 'Starter',
      referralCode: generateReferralCode(uid),
      referredBy: null,
      isBanned: false,
      bannedReason: null,
      createdAt: new Date().toISOString(),
    };

    await setDoc(userRef, initialWallet);
    return initialWallet;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeUserWallet(
  uid: string,
  onData: (wallet: UserWalletData) => void
): Unsubscribe {
  const userPath = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onData({
        uid,
        name: typeof data.name === 'string' ? data.name : 'User',
        email: typeof data.email === 'string' ? data.email : '',
        balance: typeof data.balance === 'number' ? data.balance : 0,
        invitesCount: typeof data.invitesCount === 'number' ? data.invitesCount : 0,
        checkInCount: typeof data.checkInCount === 'number' ? data.checkInCount : 0,
        earnedTotal: typeof data.earnedTotal === 'number' ? data.earnedTotal : 0,
        purchasedCodes: Array.isArray(data.purchasedCodes) ? data.purchasedCodes : [],
        unseenApprovedCodes: Array.isArray(data.unseenApprovedCodes)
          ? data.unseenApprovedCodes
          : [],
        lastClaimDate: typeof data.lastClaimDate === 'string' ? data.lastClaimDate : null,
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        watchedVideoIds: Array.isArray(data.watchedVideoIds) ? data.watchedVideoIds : [],
        accountTier:
          data.accountTier === 'Silver' || data.accountTier === 'Gold VIP'
            ? data.accountTier
            : 'Starter',
        referralCode:
          typeof data.referralCode === 'string' && data.referralCode.trim()
            ? data.referralCode.trim().toUpperCase()
            : generateReferralCode(uid),
        referredBy: typeof data.referredBy === 'string' ? data.referredBy : null,
        isBanned: Boolean(data.isBanned),
        bannedReason: typeof data.bannedReason === 'string' ? data.bannedReason : null,
        createdAt:
          typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  );
}

export async function setUserBanStatus(
  uid: string,
  isBanned: boolean,
  reason?: string
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      isBanned,
      bannedReason: isBanned
        ? reason?.trim() || 'Your account has been suspended by EverMore administration.'
        : null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function applyReferralReward(
  newUserUid: string,
  newUserName: string,
  rawReferralCode: string
): Promise<boolean> {
  const cleaned = rawReferralCode.trim().toUpperCase();
  if (!cleaned) return false;

  const candidateCodes =
    cleaned.startsWith('EM-') || cleaned.startsWith('IP-')
      ? [cleaned]
      : [cleaned, `EM-${cleaned}`, `IP-${cleaned}`];

  try {
    const newUserRef = doc(db, 'users', newUserUid);
    const newUserSnap = await getDoc(newUserRef);
    if (newUserSnap.exists() && newUserSnap.data().referredBy) {
      return false;
    }

    let matchedReferrer: { id: string; data: Record<string, unknown> } | null = null;
    for (const code of candidateCodes) {
      const q = query(collection(db, 'users'), where('referralCode', '==', code));
      const snap = await getDocs(q);
      const found = snap.docs.find((d) => d.id !== newUserUid);
      if (found) {
        matchedReferrer = { id: found.id, data: found.data() as Record<string, unknown> };
        break;
      }
    }

    if (!matchedReferrer) {
      return false;
    }

    const refData = matchedReferrer.data;
    const prevBalance = typeof refData.balance === 'number' ? refData.balance : 0;
    const referrerTier =
      refData.accountTier === 'Silver' || refData.accountTier === 'Gold VIP'
        ? refData.accountTier
        : 'Starter';
    if (referrerTier === 'Starter' && prevBalance >= EARNING_UPGRADE_CAP) {
      return false;
    }
    const prevEarned = typeof refData.earnedTotal === 'number' ? refData.earnedTotal : 0;
    const prevInvites = typeof refData.invitesCount === 'number' ? refData.invitesCount : 0;
    const prevTransactions = Array.isArray(refData.transactions)
      ? (refData.transactions as TransactionEntry[])
      : [];

    const referralTx: TransactionEntry = {
      id: `tx-ref-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: `Referral Bonus (${newUserName.trim() || 'New Member'})`,
      amount: REFERRAL_REWARD_AMOUNT,
      type: 'credit',
      date: new Date().toLocaleString('en-NG', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const referrerCode =
      typeof refData.referralCode === 'string' ? refData.referralCode : candidateCodes[0];

    await Promise.all([
      updateDoc(doc(db, 'users', matchedReferrer.id), {
        balance: prevBalance + REFERRAL_REWARD_AMOUNT,
        earnedTotal: prevEarned + REFERRAL_REWARD_AMOUNT,
        invitesCount: prevInvites + 1,
        transactions: [referralTx, ...prevTransactions].slice(0, 50),
      }),
      updateDoc(newUserRef, {
        referredBy: referrerCode,
      }),
    ]);

    return true;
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
    accountTier?: 'Starter' | 'Silver' | 'Gold VIP';
    createdAt?: string;
    referralCode?: string;
  }
): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, updates);
  } catch (error) {
    const code = (error as { code?: string })?.code || '';
    const msg = error instanceof Error ? error.message : String(error);
    const isNotFound =
      code === 'not-found' ||
      msg.toLowerCase().includes('no document to update') ||
      msg.toLowerCase().includes('not-found');

    if (isNotFound && fallbackProfile) {
      try {
        const baseWallet: UserWalletData = {
          uid,
          name: fallbackProfile.name.trim() || fallbackProfile.email.split('@')[0] || 'User',
          email: fallbackProfile.email.trim().toLowerCase(),
          balance: 0,
          invitesCount: 0,
          checkInCount: 0,
          earnedTotal: 0,
          purchasedCodes: [],
          unseenApprovedCodes: [],
          lastClaimDate: null,
          transactions: [],
          watchedVideoIds: [],
          accountTier: fallbackProfile.accountTier || 'Starter',
          referralCode: fallbackProfile.referralCode || generateReferralCode(uid),
          referredBy: null,
          createdAt: fallbackProfile.createdAt || new Date().toISOString(),
          ...updates,
        };
        await setDoc(userRef, baseWallet, { merge: true });
        return;
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.WRITE, userPath);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

// ==================== COMPANY BANK DETAILS ====================

export async function getCompanyBankDetails(): Promise<CompanyBankDetails> {
  const path = 'appConfig/companyBank';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'companyBank'));
    if (!snap.exists()) return DEFAULT_COMPANY_BANK;
    const data = snap.data();
    return {
      bankName: data.bankName || DEFAULT_COMPANY_BANK.bankName,
      accountNumber: data.accountNumber || DEFAULT_COMPANY_BANK.accountNumber,
      accountName: data.accountName || DEFAULT_COMPANY_BANK.accountName,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    console.warn('Using default company bank details:', error);
    return DEFAULT_COMPANY_BANK;
  }
}

export function subscribeCompanyBankDetails(
  onData: (details: CompanyBankDetails) => void
): Unsubscribe {
  const path = 'appConfig/companyBank';
  return onSnapshot(
    doc(db, 'appConfig', 'companyBank'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_COMPANY_BANK);
        return;
      }
      const data = snap.data();
      onData({
        bankName: data.bankName || DEFAULT_COMPANY_BANK.bankName,
        accountNumber: data.accountNumber || DEFAULT_COMPANY_BANK.accountNumber,
        accountName: data.accountName || DEFAULT_COMPANY_BANK.accountName,
        updatedAt: data.updatedAt,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveCompanyBankDetails(
  details: CompanyBankDetails
): Promise<void> {
  const path = 'appConfig/companyBank';
  try {
    await setDoc(doc(db, 'appConfig', 'companyBank'), {
      bankName: details.bankName.trim(),
      accountNumber: details.accountNumber.trim(),
      accountName: details.accountName.trim(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== ECOIN PRICING ====================

export async function getEcoinPrices(): Promise<EcoinPrices> {
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'ecoinPrices'));
    if (!snap.exists()) return DEFAULT_ECOIN_PRICES;
    const data = snap.data();
    return {
      standardPrice:
        typeof data.standardPrice === 'number' && data.standardPrice > 0
          ? data.standardPrice
          : DEFAULT_ECOIN_PRICES.standardPrice,
      proPrice:
        typeof data.proPrice === 'number' && data.proPrice > 0
          ? data.proPrice
          : DEFAULT_ECOIN_PRICES.proPrice,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
    };
  } catch (error) {
    console.warn('Using default Ecoin prices:', error);
    return DEFAULT_ECOIN_PRICES;
  }
}

export function subscribeEcoinPrices(
  onData: (prices: EcoinPrices) => void
): Unsubscribe {
  const path = 'appConfig/ecoinPrices';
  return onSnapshot(
    doc(db, 'appConfig', 'ecoinPrices'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_ECOIN_PRICES);
        return;
      }
      const data = snap.data();
      onData({
        standardPrice:
          typeof data.standardPrice === 'number' && data.standardPrice > 0
            ? data.standardPrice
            : DEFAULT_ECOIN_PRICES.standardPrice,
        proPrice:
          typeof data.proPrice === 'number' && data.proPrice > 0
            ? data.proPrice
            : DEFAULT_ECOIN_PRICES.proPrice,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveEcoinPrices(prices: EcoinPrices): Promise<void> {
  const path = 'appConfig/ecoinPrices';
  try {
    await setDoc(doc(db, 'appConfig', 'ecoinPrices'), {
      standardPrice: Math.round(prices.standardPrice),
      proPrice: Math.round(prices.proPrice),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== COMMUNITY CHANNEL LINKS ====================

export async function getCommunityLinks(): Promise<CommunityLinks> {
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'communityLinks'));
    if (!snap.exists()) return DEFAULT_COMMUNITY_LINKS;
    const data = snap.data();
    return {
      telegramUrl: typeof data.telegramUrl === 'string' ? data.telegramUrl : '',
      whatsappUrl: typeof data.whatsappUrl === 'string' ? data.whatsappUrl : '',
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
    };
  } catch (error) {
    console.warn('Using default community links:', error);
    return DEFAULT_COMMUNITY_LINKS;
  }
}

export function subscribeCommunityLinks(
  onData: (links: CommunityLinks) => void
): Unsubscribe {
  const path = 'appConfig/communityLinks';
  return onSnapshot(
    doc(db, 'appConfig', 'communityLinks'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_COMMUNITY_LINKS);
        return;
      }
      const data = snap.data();
      onData({
        telegramUrl: typeof data.telegramUrl === 'string' ? data.telegramUrl : '',
        whatsappUrl: typeof data.whatsappUrl === 'string' ? data.whatsappUrl : '',
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveCommunityLinks(links: CommunityLinks): Promise<void> {
  const path = 'appConfig/communityLinks';
  try {
    await setDoc(doc(db, 'appConfig', 'communityLinks'), {
      telegramUrl: links.telegramUrl.trim(),
      whatsappUrl: links.whatsappUrl.trim(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== ECOIN SUBMISSIONS ====================

export async function addEcoinSubmission(submission: EcoinSubmission): Promise<void> {
  const path = `ecoinSubmissions/${submission.id}`;
  const payload: Record<string, unknown> = {
    id: submission.id,
    userId: submission.userId,
    userName: submission.userName,
    userEmail: submission.userEmail,
    plan: submission.plan,
    amount: submission.amount,
    receiptName: submission.receiptName,
    status: submission.status,
    createdAt: submission.createdAt,
  };
  if (submission.receiptPreviewUrl) {
    payload.receiptPreviewUrl = submission.receiptPreviewUrl;
  }

  try {
    await setDoc(doc(db, 'ecoinSubmissions', submission.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getEcoinSubmissionById(
  submissionId: string
): Promise<EcoinSubmission | null> {
  const path = `ecoinSubmissions/${submissionId}`;
  try {
    const snap = await getDoc(doc(db, 'ecoinSubmissions', submissionId));
    return snap.exists() ? (snap.data() as EcoinSubmission) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeEcoinSubmissions(
  onData: (items: EcoinSubmission[]) => void
): Unsubscribe {
  const path = 'ecoinSubmissions';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as EcoinSubmission));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserPendingEcoinSubmission(
  userId: string,
  onData: (pending: EcoinSubmission | null) => void
): Unsubscribe {
  const path = 'ecoinSubmissions';
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const pendingItems = snapshot.docs
        .map((d) => d.data() as EcoinSubmission)
        .filter((item) => item.status === 'pending')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(pendingItems[0] || null);
    },
    (error) => {
      console.warn('Pending Ecoin subscription error:', error);
    }
  );
}

export async function getUserPendingEcoinSubmission(
  userId: string
): Promise<EcoinSubmission | null> {
  try {
    const q = query(collection(db, 'ecoinSubmissions'), where('userId', '==', userId));
    const snap = await getDocs(q);
    const pendingItems = snap.docs
      .map((d) => d.data() as EcoinSubmission)
      .filter((item) => item.status === 'pending')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return pendingItems[0] || null;
  } catch {
    return null;
  }
}

export async function approveEcoinSubmission(
  submission: EcoinSubmission
): Promise<string> {
  const path = `ecoinSubmissions/${submission.id}`;
  const code = `EC-${Math.floor(100000 + Math.random() * 900000)}`;
  try {
    await updateDoc(doc(db, 'ecoinSubmissions', submission.id), {
      status: 'approved',
      ecoinCode: code,
    });
    if (submission.userId) {
      await updateDoc(doc(db, 'users', submission.userId), {
        purchasedCodes: arrayUnion(code),
        unseenApprovedCodes: arrayUnion(code),
      });
    }
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function declineEcoinSubmission(submissionId: string): Promise<void> {
  const path = `ecoinSubmissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'ecoinSubmissions', submissionId), {
      status: 'declined',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== ACCOUNT UPGRADE SUBMISSIONS ====================

export async function addUpgradeSubmission(
  submission: UpgradeSubmission
): Promise<void> {
  const path = `upgradeSubmissions/${submission.id}`;
  const payload: Record<string, unknown> = {
    id: submission.id,
    userId: submission.userId,
    userName: submission.userName,
    userEmail: submission.userEmail,
    tier: submission.tier,
    amount: submission.amount,
    receiptName: submission.receiptName,
    status: submission.status,
    createdAt: submission.createdAt,
  };
  if (submission.receiptPreviewUrl) {
    payload.receiptPreviewUrl = submission.receiptPreviewUrl;
  }

  try {
    await setDoc(doc(db, 'upgradeSubmissions', submission.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getUpgradeSubmissionById(
  submissionId: string
): Promise<UpgradeSubmission | null> {
  const path = `upgradeSubmissions/${submissionId}`;
  try {
    const snap = await getDoc(doc(db, 'upgradeSubmissions', submissionId));
    return snap.exists() ? (snap.data() as UpgradeSubmission) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeUpgradeSubmissions(
  onData: (items: UpgradeSubmission[]) => void
): Unsubscribe {
  const path = 'upgradeSubmissions';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as UpgradeSubmission));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserPendingUpgradeSubmission(
  userId: string,
  onData: (pending: UpgradeSubmission | null) => void
): Unsubscribe {
  const path = 'upgradeSubmissions';
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const pendingItems = snapshot.docs
        .map((d) => d.data() as UpgradeSubmission)
        .filter((item) => item.status === 'pending')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(pendingItems[0] || null);
    },
    (error) => {
      console.warn('Pending Upgrade subscription error:', error);
    }
  );
}

export async function getUserPendingUpgradeSubmission(
  userId: string
): Promise<UpgradeSubmission | null> {
  try {
    const q = query(collection(db, 'upgradeSubmissions'), where('userId', '==', userId));
    const snap = await getDocs(q);
    const pendingItems = snap.docs
      .map((d) => d.data() as UpgradeSubmission)
      .filter((item) => item.status === 'pending')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return pendingItems[0] || null;
  } catch {
    return null;
  }
}

export async function approveUpgradeSubmission(
  submission: UpgradeSubmission
): Promise<'Silver' | 'Gold VIP'> {
  const path = `upgradeSubmissions/${submission.id}`;
  try {
    await updateDoc(doc(db, 'upgradeSubmissions', submission.id), {
      status: 'approved',
    });
    if (submission.userId) {
      await updateDoc(doc(db, 'users', submission.userId), {
        accountTier: submission.tier,
      });
    }
    return submission.tier;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function declineUpgradeSubmission(submissionId: string): Promise<void> {
  const path = `upgradeSubmissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'upgradeSubmissions', submissionId), {
      status: 'declined',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ==================== REGISTERED USER AMOUNTS (AMOUNTS ONLY, NO PII) ====================

export async function getRegisteredUserAmounts(): Promise<{
  totalUsers: number;
  totalBalance: number;
  users: RegisteredUserAmount[];
}> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, path));
    const users: RegisteredUserAmount[] = snap.docs.map((d, index) => {
      const data = d.data();
      return {
        id: d.id,
        name: typeof data.name === 'string' ? data.name : `Member #${index + 1}`,
        balance: typeof data.balance === 'number' ? data.balance : 0,
        isBanned: Boolean(data.isBanned),
      };
    });
    const totalBalance = users.reduce((sum, u) => sum + u.balance, 0);
    return {
      totalUsers: users.length,
      totalBalance,
      users,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeRegisteredUserAmounts(
  onData: (summary: {
    totalUsers: number;
    totalBalance: number;
    users: RegisteredUserAmount[];
  }) => void
): Unsubscribe {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const users: RegisteredUserAmount[] = snapshot.docs.map((d, index) => {
        const data = d.data();
        return {
          id: d.id,
          name: typeof data.name === 'string' ? data.name : `Member #${index + 1}`,
          balance: typeof data.balance === 'number' ? data.balance : 0,
          isBanned: Boolean(data.isBanned),
        };
      });
      const totalBalance = users.reduce((sum, u) => sum + u.balance, 0);
      onData({
        totalUsers: users.length,
        totalBalance,
        users,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ==================== SUPPORT CHAT THREADS ====================

function mapSupportThread(userId: string, data: Record<string, unknown>): SupportThread {
  const rawMessages = Array.isArray(data.messages) ? data.messages : [];
  const messages: SupportMessage[] = rawMessages
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .map((m, idx) => ({
      id: typeof m.id === 'string' ? m.id : `msg-${idx}`,
      sender: m.sender === 'admin' ? 'admin' : 'user',
      text: typeof m.text === 'string' ? m.text : '',
      createdAt:
        typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
    }));

  const lastMessage = messages[messages.length - 1];
  const awaitingAdminReply =
    typeof data.awaitingAdminReply === 'boolean'
      ? data.awaitingAdminReply
      : lastMessage?.sender === 'user';

  return {
    userId,
    userName: typeof data.userName === 'string' ? data.userName : 'User',
    userEmail: typeof data.userEmail === 'string' ? data.userEmail : '',
    messages,
    awaitingAdminReply,
    lastMessageAt:
      typeof data.lastMessageAt === 'string'
        ? data.lastMessageAt
        : lastMessage?.createdAt || new Date().toISOString(),
  };
}

export function subscribeUserSupportThread(
  userId: string,
  onData: (thread: SupportThread | null) => void
): Unsubscribe {
  const path = `supportThreads/${userId}`;
  return onSnapshot(
    doc(db, 'supportThreads', userId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapSupportThread(userId, snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeAllSupportThreads(
  onData: (threads: SupportThread[]) => void
): Unsubscribe {
  const path = 'supportThreads';
  const q = query(collection(db, path), orderBy('lastMessageAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) =>
          mapSupportThread(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendUserSupportMessage(
  userId: string,
  userName: string,
  userEmail: string,
  text: string
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;
  const path = `supportThreads/${userId}`;
  const ref = doc(db, 'supportThreads', userId);
  try {
    const snap = await getDoc(ref);
    const now = new Date().toISOString();
    const newMessage: SupportMessage = {
      id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sender: 'user',
      text: trimmed,
      createdAt: now,
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        userId,
        userName: userName.trim() || 'User',
        userEmail: userEmail.trim().toLowerCase(),
        messages: [newMessage],
        awaitingAdminReply: true,
        lastMessageAt: now,
      });
      return;
    }

    const existing = mapSupportThread(userId, snap.data() as Record<string, unknown>);
    const lastMessage = existing.messages[existing.messages.length - 1];
    if (existing.awaitingAdminReply || lastMessage?.sender === 'user') {
      throw new Error('AWAITING_SUPPORT_REPLY');
    }

    await updateDoc(ref, {
      userName: userName.trim() || existing.userName,
      userEmail: userEmail.trim().toLowerCase() || existing.userEmail,
      messages: [...existing.messages, newMessage],
      awaitingAdminReply: true,
      lastMessageAt: now,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'AWAITING_SUPPORT_REPLY') {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendAdminSupportReply(
  userId: string,
  text: string
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;
  const path = `supportThreads/${userId}`;
  const ref = doc(db, 'supportThreads', userId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const existing = mapSupportThread(userId, snap.data() as Record<string, unknown>);
    const now = new Date().toISOString();
    const replyMessage: SupportMessage = {
      id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sender: 'admin',
      text: trimmed,
      createdAt: now,
    };

    await updateDoc(ref, {
      messages: [...existing.messages, replyMessage],
      awaitingAdminReply: false,
      lastMessageAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
