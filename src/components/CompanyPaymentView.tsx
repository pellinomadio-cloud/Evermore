import React, { useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { CompanyBankDetails } from '../utils/evermoreStore';

interface CompanyPaymentViewProps {
  planLabel: string;
  planSubtext: string;
  amount: number;
  companyBank: CompanyBankDetails;
  isLoading: boolean;
  status: 'idle' | 'pending' | 'approved' | 'declined';
  hasPendingSubmission: boolean;
  pendingReceiptName?: string;
  pendingNote?: string;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  proofFileName: string | null;
  proofPreviewUrl?: string;
  proofLocalUrl: string | null;
  proofMeta: { size: number; isPdf: boolean } | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearProof: () => void;
  onSubmitPayment: (e: React.FormEvent) => void;
  onCheckApproval: () => void;
  onRetryDeclined: () => void;
  onCopyField: (label: string, value: string) => void;
  approvedContent?: React.ReactNode;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const CompanyPaymentView: React.FC<CompanyPaymentViewProps> = ({
  planLabel,
  planSubtext,
  amount,
  companyBank,
  isLoading,
  status,
  hasPendingSubmission,
  pendingReceiptName,
  pendingNote,
  fileInputRef,
  proofFileName,
  proofPreviewUrl,
  proofLocalUrl,
  proofMeta,
  onFileChange,
  onClearProof,
  onSubmitPayment,
  onCheckApproval,
  onRetryDeclined,
  onCopyField,
  approvedContent,
}) => {
  const [copiedKey, setCopiedKey] = useState<'account' | 'amount' | null>(null);

  const triggerCopy = (key: 'account' | 'amount', label: string, value: string) => {
    onCopyField(label, value);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  if (isLoading) {
    return (
      <section className="rounded-3xl bg-white dark:bg-[#17092e] border border-slate-200/80 dark:border-[#31175c] p-6 sm:p-8 shadow-sm">
        <div className="py-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#f3e8ff] dark:bg-[#261147] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#1e1b4b] dark:text-white">
              Preparing Payment Details
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#c4b5fd]">
              Loading EverMore bank account for {planLabel} · ₦{amount.toLocaleString('en-NG')}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'pending' || hasPendingSubmission) {
    return (
      <section className="rounded-3xl bg-white dark:bg-[#17092e] border border-slate-200/80 dark:border-[#31175c] p-6 sm:p-8 shadow-sm text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <div className="space-y-1.5 max-w-sm mx-auto">
          <h2 className="text-base sm:text-lg font-bold text-[#1e1b4b] dark:text-white">
            Waiting for Confirmation
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
            Your receipt <strong className="text-[#1e1b4b] dark:text-white">{proofFileName || pendingReceiptName}</strong>{' '}
            for <strong className="text-[#1e1b4b] dark:text-white">{planLabel}</strong> (₦{amount.toLocaleString('en-NG')}) is under review.
            {pendingNote ? ` ${pendingNote}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onCheckApproval}
          className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-[0.99] text-white font-semibold text-sm transition-all cursor-pointer"
        >
          Check Approval Status
        </button>
      </section>
    );
  }

  if (status === 'declined') {
    return (
      <section className="rounded-3xl bg-white dark:bg-[#17092e] border border-slate-200/80 dark:border-[#31175c] p-6 sm:p-8 shadow-sm text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <XCircle className="w-7 h-7" />
        </div>
        <div className="space-y-1.5 max-w-sm mx-auto">
          <h2 className="text-base sm:text-lg font-bold text-[#1e1b4b] dark:text-white">
            Payment Receipt Declined
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#c4b5fd] leading-relaxed">
            We could not verify your uploaded receipt. Please upload a clear transfer screenshot or PDF and submit again.
          </p>
        </div>
        <button
          type="button"
          onClick={onRetryDeclined}
          className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-[0.99] text-white font-semibold text-sm transition-all cursor-pointer"
        >
          Upload New Receipt
        </button>
      </section>
    );
  }

  if (status === 'approved' && approvedContent) {
    return (
      <section className="rounded-3xl bg-white dark:bg-[#17092e] border border-slate-200/80 dark:border-[#31175c] p-6 sm:p-8 shadow-sm">
        {approvedContent}
      </section>
    );
  }

  return (
    <section className="rounded-3xl bg-white dark:bg-[#17092e] border border-slate-200/80 dark:border-[#31175c] shadow-sm overflow-hidden">
      {/* Calm Amount Focal Header */}
      <div className="px-5 sm:px-7 pt-6 pb-5 text-center border-b border-slate-100 dark:border-[#2a134f]">
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500 dark:text-[#c4b5fd]">
          <span>{planLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{planSubtext}</span>
        </div>

        <p className="mt-2 font-mono-num tabular-nums text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1e1b4b] dark:text-white">
          ₦{amount.toLocaleString('en-NG')}
        </p>

        <div className="mt-2.5 flex items-center justify-center">
          <button
            type="button"
            onClick={() => triggerCopy('amount', 'Amount', String(amount))}
            className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#7c3aed] dark:text-[#c084fc] hover:bg-[#f3e8ff] dark:hover:bg-[#241042] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedKey === 'amount' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400">Amount copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy exact amount</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main 2-Step Checkout Body */}
      <div className="p-5 sm:p-7 space-y-6">
        {/* Step 1: Company Bank Account */}
        <div className="space-y-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-[#1e1b4b] dark:text-white">
              1. Transfer to Company Account
            </h2>
            <span className="text-xs text-slate-400 dark:text-[#b794f4]">Bank transfer</span>
          </div>

          <div className="rounded-2xl bg-slate-50/90 dark:bg-[#110622] border border-slate-200/80 dark:border-[#31175c] divide-y divide-slate-200/70 dark:divide-[#271149]">
            {/* Bank Name */}
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500 dark:text-[#b794f4]">
                Bank Name
              </span>
              <span className="text-sm font-semibold text-[#1e1b4b] dark:text-white text-right inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-[#a78bfa] shrink-0" />
                <span>{companyBank.bankName}</span>
              </span>
            </div>

            {/* Account Number (Most Prominent Row + Dedicated Copy Button) */}
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-[#b794f4]">
                  Account Number
                </p>
                <p className="font-mono-num tabular-nums text-lg sm:text-xl font-extrabold tracking-wide text-[#1e1b4b] dark:text-white mt-0.5">
                  {companyBank.accountNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerCopy('account', 'Account Number', companyBank.accountNumber)
                }
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                  copiedKey === 'account'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white'
                }`}
              >
                {copiedKey === 'account' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Account Name */}
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500 dark:text-[#b794f4] shrink-0">
                Account Name
              </span>
              <span className="text-sm font-semibold text-[#1e1b4b] dark:text-white text-right">
                {companyBank.accountName}
              </span>
            </div>
          </div>

          <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-[#c4b5fd] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Transfer the exact amount shown above so our team can approve your payment quickly.
            </span>
          </p>
        </div>

        {/* Hairline Section Divider */}
        <div className="border-t border-slate-100 dark:border-[#2a134f]" />

        {/* Step 2: Upload Payment Receipt */}
        <form onSubmit={onSubmitPayment} className="space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-[#1e1b4b] dark:text-white">
              2. Upload Transfer Receipt
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
              Add a screenshot or PDF of your completed transfer before submitting.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={onFileChange}
            className="hidden"
          />

          {!proofFileName ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[124px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#3b1c6e] hover:border-[#7c3aed] dark:hover:border-[#a855f7] bg-slate-50/70 dark:bg-[#110622] px-5 py-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-[#241042] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#1e1b4b] dark:text-white">
                  Tap to select payment receipt
                </p>
                <p className="text-xs text-slate-500 dark:text-[#b794f4]">
                  JPG, PNG, or PDF
                </p>
              </div>
            </button>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-[#3b1c6e] bg-slate-50/80 dark:bg-[#110622] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-[#1e1b4b] dark:text-white truncate">
                    Receipt preview
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-[#241042] border border-slate-200 dark:border-[#3b1c6e] text-xs font-semibold text-[#7c3aed] dark:text-[#c084fc] hover:bg-purple-50 dark:hover:bg-[#31175c] transition-colors cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={onClearProof}
                    aria-label="Remove uploaded receipt"
                    className="min-h-[34px] min-w-[34px] rounded-lg bg-white dark:bg-red-950/40 border border-slate-200 dark:border-red-900/50 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {proofLocalUrl || proofPreviewUrl ? (
                <div className="rounded-xl overflow-hidden bg-white dark:bg-[#0b0416] border border-slate-200/70 dark:border-[#2d1650]">
                  <img
                    src={proofLocalUrl || proofPreviewUrl}
                    alt="Uploaded payment receipt preview"
                    className="w-full max-h-64 object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-white dark:bg-[#17092e] border border-slate-200/70 dark:border-[#2d1650] p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-[#241042] text-[#7c3aed] dark:text-[#c084fc] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1e1b4b] dark:text-white truncate">
                      {proofFileName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#c4b5fd]">
                      {proofMeta?.isPdf ? 'PDF document' : 'Receipt file'}
                      {proofMeta ? ` · ${formatFileSize(proofMeta.size)}` : ''}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#c4b5fd] px-0.5">
                <span className="truncate">{proofFileName}</span>
                {proofMeta && (
                  <span className="shrink-0 font-mono-num tabular-nums">
                    {formatFileSize(proofMeta.size)}
                  </span>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] py-3 px-6 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] active:scale-[0.99] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer"
          >
            Submit Payment for Approval
          </button>
        </form>
      </div>
    </section>
  );
};
