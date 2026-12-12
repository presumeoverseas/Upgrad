import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  LockKeyhole,
  Send,
  ShieldAlert,
  UnlockKeyhole,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../common/ModalOverlay';
import {
  requestUpgradSectionUnlock,
  UpgradSectionKey,
  UpgradSectionLockState,
} from '../../services/presumeApi';

interface UpgradSectionLockBannerProps {
  studentId: string;
  studentName: string;
  section: UpgradSectionKey;
  sectionLabel: string;
  lockState: UpgradSectionLockState | null;
  onRefresh: () => Promise<any>;
  compact?: boolean;
}

export const UpgradSectionLockBanner: React.FC<UpgradSectionLockBannerProps> = ({
  studentId,
  studentName,
  section,
  sectionLabel,
  lockState,
  onRefresh,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUnlocked = Boolean(lockState?.unlocked);
  const pendingReq = lockState?.request;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await requestUpgradSectionUnlock(studentId, section, reason.trim());
      setReason('');
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Could not send edit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        {isUnlocked ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
            <UnlockKeyhole className="w-3.5 h-3.5" />
            <span>Unlocked</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={Boolean(pendingReq)}
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[11.5px] font-bold transition-colors ${
              pendingReq
                ? 'bg-amber-100 text-amber-800 border border-amber-200 cursor-not-allowed'
                : 'bg-[#087cf5] hover:bg-[#006ee6] text-white shadow-xs cursor-pointer'
            }`}
          >
            {pendingReq ? (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>Edit Requested</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Request Edit</span>
              </>
            )}
          </button>
        )}
      </div>

      {modalOpen && (
        <ModalOverlay className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <div>
                  <h3 className="text-[14px] font-bold text-[#101d37]">
                    Request Edit Access
                  </h3>
                  <p className="text-[10.5px] text-slate-500">
                    {studentName} · {sectionLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-3 text-[11px] text-blue-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  This request will be sent to the Admin Panel for approval. Once unlocked, you can
                  update this section until it is locked again.
                </span>
              </div>

              <div>
                <label className="block font-semibold text-[#101d37] mb-1">
                  What changes are needed? <span className="text-rose-500">*</span>
                </label>
                <textarea
                  autoFocus
                  required
                  rows={4}
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe the edit required in this section..."
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs outline-none focus:border-[#087cf5]"
                />
                <div className="text-right text-[10px] text-slate-400 mt-1">
                  {reason.length}/1000
                </div>
              </div>

              {error && (
                <div className="rounded-md bg-rose-50 border border-rose-200 p-2 text-[11px] text-rose-700 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !reason.trim()}
                className="px-4 py-1.5 rounded-lg bg-[#087cf5] hover:bg-[#006ee6] text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Sending…' : 'Send Request to Admin'}
              </button>
            </div>
          </form>
        </ModalOverlay>
      )}
    </>
  );
};

export const QuickRequestEditBadge: React.FC<{
  studentId: string;
  studentName: string;
  section: UpgradSectionKey;
  sectionLabel: string;
  lockState?: UpgradSectionLockState | null;
  onRequested?: () => void;
}> = ({ studentId, studentName, section, sectionLabel, lockState, onRequested }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUnlocked = Boolean(lockState?.unlocked);
  const pendingReq = lockState?.request;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await requestUpgradSectionUnlock(studentId, section, reason.trim());
      setReason('');
      setModalOpen(false);
      onRequested?.();
    } catch (err: any) {
      setError(err?.message || 'Could not send edit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isUnlocked) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
        <UnlockKeyhole className="w-3 h-3" />
        <span>Unlocked</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={Boolean(pendingReq)}
        onClick={(e) => {
          e.stopPropagation();
          setError(null);
          setModalOpen(true);
        }}
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-[5px] text-[10.5px] font-semibold border transition-colors ${
          pendingReq
            ? 'bg-amber-50 text-amber-700 border-amber-200 cursor-not-allowed'
            : 'bg-white hover:bg-blue-50 text-[#087cf5] border-blue-200 cursor-pointer'
        }`}
        title={pendingReq ? 'Edit request pending Admin approval' : `Request Admin unlock for ${sectionLabel}`}
      >
        {pendingReq ? <Clock className="w-3 h-3" /> : <LockKeyhole className="w-3 h-3" />}
        <span>{pendingReq ? 'Edit Requested' : 'Request Edit'}</span>
      </button>

      {modalOpen && (
        <ModalOverlay className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <div>
                  <h3 className="text-[14px] font-bold text-[#101d37]">Request Edit Access</h3>
                  <p className="text-[10.5px] text-slate-500">
                    {studentName} · {sectionLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#101d37] mb-1">
                  What changes are needed? <span className="text-rose-500">*</span>
                </label>
                <textarea
                  autoFocus
                  required
                  rows={4}
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe the edit required in this section..."
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs outline-none focus:border-[#087cf5]"
                />
              </div>
              {error && (
                <div className="rounded-md bg-rose-50 border border-rose-200 p-2 text-[11px] text-rose-700 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !reason.trim()}
                className="px-4 py-1.5 rounded-lg bg-[#087cf5] hover:bg-[#006ee6] text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Sending…' : 'Send Request to Admin'}
              </button>
            </div>
          </form>
        </ModalOverlay>
      )}
    </>
  );
};
