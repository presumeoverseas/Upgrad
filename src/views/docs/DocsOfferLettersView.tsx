import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CurrencyAmountInput } from '../../components/common/CurrencyAmountInput';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { usePersistedSelectedStudent, useSessionState } from '../../hooks/useSessionState';
import {
  DocsStudentRecord,
  updateCommonProfileSection,
} from '../../services/presumeApi';
import {
  countryFlag,
  formatDisplayAmount,
  inferDefaultCurrency,
} from '../../utils/docsHelpers';

export const DocsOfferLettersView: React.FC = () => {
  const { students: allStudents, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode } = useUpGradWorkflow();

  const [scope, setScope] = useSessionState<'stage' | 'all'>('upgrad_offers_scope_v1', 'stage');
  const stageStudents = useMemo(
    () => allStudents.filter((st) => Math.max(1, Number(st.stageNumber) || 1) === 6),
    [allStudents]
  );
  const students = scope === 'stage' ? stageStudents : allStudents.filter((st) => st.stageNumber <= 7);

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'offer_letters',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [offerForm, setOfferForm] = useState({
    university_name: '',
    offer_type: 'Unconditional Offer',
    received_date: new Date().toISOString().slice(0, 10),
    conditions: '',
    deposit_amount: '',
    deposit_deadline: '',
    seat_confirmed: false,
    status: 'Received',
  });

  const activeStudent = useMemo(
    () =>
      selectedStudent
        ? allStudents.find((s) => s.id === selectedStudent.id) || selectedStudent
        : null,
    [selectedStudent, allStudents]
  );

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    activeStudent?.id,
    'offer_letters'
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const directoryStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (st) =>
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        st.preferredCourse.toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !isUnlocked) return;
    try {
      await updateCommonProfileSection(activeStudent.id, 'offers', offerForm, 'offer_letters');
      await refreshProfiles();
      setShowAddModal(false);
      showToast('Offer letter recorded.');
    } catch (err: any) {
      showToast(err?.message || 'Could not record offer letter.');
    }
  };

  const toggleDepositConfirmed = async (offer: any) => {
    if (!activeStudent || !isUnlocked) return;
    try {
      await updateCommonProfileSection(
        activeStudent.id,
        'offers',
        {
          id: offer.id,
          seat_confirmed: !offer.seatConfirmed,
          status: !offer.seatConfirmed ? 'Seat Secured' : 'Received',
        },
        'offer_letters'
      );
      await refreshProfiles();
      showToast('Offer deposit status updated.');
    } catch (err: any) {
      showToast(err?.message || 'Could not update offer.');
    }
  };

  if (!activeStudent) {
    return (
      <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3 select-none">
        <div className="bg-white border border-[#e5edf5] rounded-[8px] p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <button
              onClick={() => setScope('stage')}
              className={`px-3 py-1.5 rounded-[5px] font-semibold cursor-pointer ${
                scope === 'stage' ? 'bg-[#087cf5] text-white shadow-xs' : 'bg-slate-50 text-[#52627a]'
              }`}
            >
              Stage 6 · Offer Letter Received ({stageStudents.length})
            </button>
            <button
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-[5px] font-semibold cursor-pointer ${
                scope === 'all' ? 'bg-[#087cf5] text-white shadow-xs' : 'bg-slate-50 text-[#52627a]'
              }`}
            >
              All upGrad Profiles ({allStudents.filter((s) => s.stageNumber <= 7).length})
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37]">Official Offer Letters Received</h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Track admission offers, conditions, and tuition deposit deadlines.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold">
            {directoryStudents.length} student(s)
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2.5 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className="w-full pl-9 pr-3 py-2 rounded-[7px] border border-[#e2e8f0] bg-[#f8fafc] text-[12px] outline-none"
            />
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8fafc] text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">University &amp; Offer</th>
                <th className="py-2.5 px-3">Deposit</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directoryStudents.map((st, idx) => {
                const firstOffer = st.offers[0];
                return (
                  <tr key={st.id} onClick={() => setSelectedStudent(st)} className="hover:bg-emerald-50/30 cursor-pointer">
                    <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar name={st.name} src={st.avatar} className="w-9 h-9 rounded-full border border-slate-200 text-[10px]" />
                        <div>
                          <div className="font-bold text-[#101d37]">{st.name}</div>
                          <div className="text-[10px] text-slate-500">{st.studentId} · {countryFlag(st.country)} {st.country}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#101d37]">{firstOffer?.university || 'Pending Offer Entry'}</div>
                      <div className="text-[10px] text-slate-500">{firstOffer?.type || st.preferredCourse}</div>
                    </td>
                    <td className="py-3 px-3">
                      {firstOffer?.depositAmount ? formatDisplayAmount(firstOffer.depositAmount, st.country, 'deposit_amount') : '-'}
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <QuickRequestEditBadge
                        studentId={st.id}
                        studentName={st.name}
                        section="offer_letters"
                        sectionLabel="Offer Letter Received"
                        lockState={st.upgradLocks?.offer_letters}
                        onRequested={() => void refreshProfiles()}
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(st);
                        }}
                        className="px-2.5 py-1 rounded-[5px] bg-[#087cf5] hover:bg-[#006ee6] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Open Offer Letter <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {directoryStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-[11.5px]">
                    No upGrad students currently in Offer Letter Received. Switch to "All upGrad Profiles" above to inspect others.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3 pb-8 select-none">
      {toast && (
        <div className="fixed top-16 right-5 z-[70] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white border border-[#e2e8f0] rounded-[10px] px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedStudent(null)} className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-[16px] font-bold text-[#101d37]">Official Offer Letters Received</h2>
            <p className="text-[11px] text-slate-500">
              {activeStudent.name} · {activeStudent.studentId} · {countryFlag(activeStudent.country)} {activeStudent.country}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={!isUnlocked}
            onClick={() => {
              setOfferForm({
                university_name: activeStudent.targetUniversity && activeStudent.targetUniversity !== '-' ? activeStudent.targetUniversity : '',
                offer_type: 'Unconditional Offer',
                received_date: new Date().toISOString().slice(0, 10),
                conditions: '',
                deposit_amount: '',
                deposit_deadline: '',
                seat_confirmed: false,
                status: 'Received',
              });
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" /> Record Offer Letter
          </button>
          <button
            type="button"
            disabled
            className="px-3 py-1.5 rounded-[6px] bg-slate-200 text-slate-400 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
          >
            <span>Confirm Final University</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <UpgradSectionLockBanner
        studentId={activeStudent.id}
        studentName={activeStudent.name}
        section="offer_letters"
        sectionLabel="Offer Letter Received"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      {/* Offers Grid */}
      {activeStudent.offers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeStudent.offers.map((offer, idx) => (
            <div key={offer.id || idx} className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold text-[#101d37]">{offer.university}</h3>
                    <p className="text-[11px] text-slate-500">{activeStudent.preferredCourse} · Received {offer.date}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  /uncond/i.test(offer.type) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {/uncond/i.test(offer.type) ? <CheckCircle className="w-3 h-3" /> : <HelpCircle className="w-3 h-3" />}
                  {offer.type}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <div className="text-[9.5px] uppercase text-slate-400 font-bold">Deposit Amount</div>
                  <div className="font-bold text-[#101d37] mt-0.5">
                    {formatDisplayAmount(offer.depositAmount, activeStudent.country, 'deposit_amount')}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <div className="text-[9.5px] uppercase text-slate-400 font-bold">Deposit Deadline</div>
                  <div className="font-bold text-[#101d37] mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" /> {offer.depositDeadline || '-'}
                  </div>
                </div>
              </div>

              {offer.conditions && offer.conditions.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900">
                  <div className="font-bold mb-1 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Offer Conditions</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {offer.conditions.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${
                  offer.seatConfirmed ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-50 text-[#087cf5]'
                }`}>
                  {offer.seatConfirmed ? 'Seat Confirmed' : offer.status}
                </span>
                <button
                  disabled={!isUnlocked}
                  onClick={() => void toggleDepositConfirmed(offer)}
                  className="px-3 py-1 rounded-[5px] bg-[#087cf5] text-white text-[11px] font-semibold disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {offer.seatConfirmed ? 'Mark Pending' : 'Confirm Seat Deposit'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-10 text-center text-slate-400">
          <Award className="w-9 h-9 mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">No offer letters recorded yet for {activeStudent.name}</p>
        </div>
      )}

      {showAddModal && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleSaveOffer} className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">Record Offer Letter</h3>
              <button type="button" onClick={() => setShowAddModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="block text-slate-500 mb-1">University Name *</span>
                <input required value={offerForm.university_name} onChange={(e) => setOfferForm((p) => ({ ...p, university_name: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Offer Type</span>
                <select value={offerForm.offer_type} onChange={(e) => setOfferForm((p) => ({ ...p, offer_type: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white">
                  <option>Unconditional Offer</option>
                  <option>Conditional Offer</option>
                </select>
              </label>
              <div className="block">
                <span className="block text-slate-500 mb-1">Deposit Amount</span>
                <CurrencyAmountInput value={offerForm.deposit_amount} onChange={(v) => setOfferForm((p) => ({ ...p, deposit_amount: v }))} defaultCurrency={inferDefaultCurrency(activeStudent.country, 'deposit_amount')} />
              </div>
              <label className="block">
                <span className="block text-slate-500 mb-1">Deposit Deadline</span>
                <input value={offerForm.deposit_deadline} onChange={(e) => setOfferForm((p) => ({ ...p, deposit_deadline: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Conditions</span>
                <textarea rows={2} value={offerForm.conditions} onChange={(e) => setOfferForm((p) => ({ ...p, conditions: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white rounded text-xs font-bold">Save Offer</button>
            </div>
          </form>
        </ModalOverlay>
      )}
    </div>
  );
};
