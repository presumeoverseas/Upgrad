import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  GraduationCap,
  Lock,
  Printer,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CounsellorFilterHeader } from '../../components/common/CounsellorFilterHeader';
import { matchesCounsellorFilter } from '../../constants/counsellors';
import {
  computeSectionCounts,
  getFinalUniversityStatus,
  SectionFilterKey,
  SectionHeaderCards,
  StudentDropToggleButton,
} from '../../components/common/SectionHeaderCards';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { usePersistedSelectedStudent, useSessionState } from '../../hooks/useSessionState';
import {
  addProfileTimelineActivity,
  CommonStudentProfile,
  DocsStudentRecord,
  fetchCommonProfileById,
  updateCommonProfileSection,
} from '../../services/presumeApi';
import { countryFlag, formatDisplayAmount } from '../../utils/docsHelpers';
import { normalizeApplicationStage } from './DocsApplicationsProgressView';

export const DocsFinalUniversityView: React.FC = () => {
  const { students: allStudents, selectedCounsellor, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode } = useUpGradWorkflow();

  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const counsellorStudents = useMemo(
    () => allStudents.filter((st) => matchesCounsellorFilter(st, selectedCounsellor)),
    [allStudents, selectedCounsellor]
  );
  const finalCounts = useMemo(
    () => computeSectionCounts(counsellorStudents, getFinalUniversityStatus),
    [counsellorStudents]
  );

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'final_university',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [liveProfile, setLiveProfile] = useState<CommonStudentProfile | null>(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closingProfile, setClosingProfile] = useState(false);

  const activeStudent = useMemo(
    () =>
      selectedStudent
        ? allStudents.find((s) => s.id === selectedStudent.id) || selectedStudent
        : null,
    [selectedStudent, allStudents]
  );

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    activeStudent?.id,
    'final_university'
  );

  const loadLiveProfile = async (id: string) => {
    try {
      const p = await fetchCommonProfileById(id);
      setLiveProfile(p);
    } catch {
      setLiveProfile(null);
    }
  };

  useEffect(() => {
    if (!activeStudent?.id) {
      setLiveProfile(null);
      return;
    }
    void loadLiveProfile(activeStudent.id);
  }, [activeStudent?.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const options = useMemo(() => {
    if (!activeStudent) return [];
    const byName = new Map<
      string,
      {
        id: string;
        name: string;
        country: string;
        course: string;
        depositAmount: string;
        deadline: string;
        seatConfirmed: boolean;
      }
    >();

    for (let idx = 0; idx < activeStudent.offers.length; idx++) {
      const o = activeStudent.offers[idx];
      const key = o.university.trim().toLowerCase();
      byName.set(key, {
        id: o.id || `offer-${idx}`,
        name: o.university,
        country: activeStudent.country,
        course: activeStudent.preferredCourse || '-',
        depositAmount: o.depositAmount || '-',
        deadline: o.depositDeadline || '-',
        seatConfirmed: Boolean(o.seatConfirmed),
      });
    }

    for (let idx = 0; idx < activeStudent.applications.length; idx++) {
      const a = activeStudent.applications[idx];
      if (normalizeApplicationStage(a.status) === 'Offer Letter Received') {
        const key = a.university.trim().toLowerCase();
        if (!byName.has(key)) {
          byName.set(key, {
            id: a.id || `app-${idx}`,
            name: a.university,
            country: activeStudent.country,
            course: a.program || activeStudent.preferredCourse || '-',
            depositAmount: '-',
            deadline: '-',
            seatConfirmed: false,
          });
        }
      }
    }

    if (byName.size > 0) return Array.from(byName.values());

    if (activeStudent.applications.length > 0) {
      return activeStudent.applications.map((a, idx) => ({
        id: a.id || `app-${idx}`,
        name: a.university,
        country: activeStudent.country,
        course: a.program || activeStudent.preferredCourse || '-',
        depositAmount: '-',
        deadline: '-',
        seatConfirmed: false,
      }));
    }
    return [];
  }, [activeStudent]);

  const savedFinal = liveProfile?.final_university || activeStudent?.rawProfile?.final_university;
  const isProfileClosed =
    activeStudent?.overallStatus === 'Completed' || liveProfile?.overall_status === 'Completed';
  const selectedUniversity =
    savedFinal?.university_name ||
    (activeStudent?.targetUniversity && activeStudent.targetUniversity !== '-'
      ? activeStudent.targetUniversity
      : options[0]?.name || 'Pending University Selection');

  const depositStatus =
    savedFinal?.deposit_status ||
    (options.some((o) => o.seatConfirmed) ? 'Deposit Verified' : 'Pending Transfer');

  const handleSelectFinalUniversity = async (uniName: string, course: string, depositAmount: string) => {
    if (!activeStudent || !isUnlocked || isProfileClosed) return;
    try {
      await updateCommonProfileSection(
        activeStudent.id,
        'final_university',
        {
          target_university: uniName,
          university_name: uniName,
          course,
          deposit_amount: depositAmount,
        },
        'final_university'
      );
      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      showToast(`Selected ${uniName} as final university.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not update final university.');
    }
  };

  const handleVerifyDeposit = async () => {
    if (!activeStudent || !isUnlocked || isProfileClosed) return;
    try {
      await updateCommonProfileSection(
        activeStudent.id,
        'final_university',
        {
          university_name: selectedUniversity,
          target_university: selectedUniversity,
          deposit_status: 'Deposit Verified',
        },
        'final_university'
      );
      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      showToast('Tuition deposit marked as Verified.');
    } catch (err: any) {
      showToast(err?.message || 'Could not verify deposit.');
    }
  };

  const handleCloseProfile = async () => {
    if (
      !activeStudent ||
      !isUnlocked ||
      isProfileClosed ||
      !selectedUniversity ||
      selectedUniversity === 'Pending University Selection'
    ) {
      return;
    }
    setClosingProfile(true);
    try {
      const selectedOpt = options.find(
        (o) => o.name.trim().toLowerCase() === selectedUniversity.trim().toLowerCase()
      );
      const matchingOffer = activeStudent.offers.find(
        (o) => o.university.trim().toLowerCase() === selectedUniversity.trim().toLowerCase()
      );

      if (matchingOffer?.id) {
        await updateCommonProfileSection(
          activeStudent.id,
          'offers',
          {
            id: matchingOffer.id,
            seat_confirmed: true,
            status: 'Final University Locked',
          },
          'final_university'
        );
      } else {
        await updateCommonProfileSection(
          activeStudent.id,
          'offers',
          {
            university_name: selectedUniversity,
            offer_type: 'Unconditional Offer',
            received_date: new Date().toISOString().slice(0, 10),
            seat_confirmed: true,
            status: 'Final University Locked',
          },
          'final_university'
        );
      }

      await updateCommonProfileSection(
        activeStudent.id,
        'final_university',
        {
          university_name: selectedUniversity,
          target_university: selectedUniversity,
          course: selectedOpt?.course || activeStudent.preferredCourse || '',
          deposit_amount:
            selectedOpt?.depositAmount && selectedOpt.depositAmount !== '-'
              ? selectedOpt.depositAmount
              : savedFinal?.deposit_amount || '',
          deposit_status:
            depositStatus === 'Deposit Verified' ? 'Deposit Verified' : 'Seat Confirmed',
          notes: `Profile closed and locked for ${selectedUniversity}.`,
        },
        'final_university'
      );

      await updateCommonProfileSection(
        activeStudent.id,
        'profile',
        {
          stage_number: 7,
          current_stage: 'Final University Selection',
          overall_status: 'Completed',
          target_university: selectedUniversity,
        },
        'final_university'
      );

      await addProfileTimelineActivity(
        activeStudent.id,
        'Profile Closed — Completed',
        `Final university confirmed and locked as ${selectedUniversity}.`,
        'final_university'
      );

      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      setShowCloseModal(false);
      showToast(`Profile completed and locked for ${selectedUniversity}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not close profile.');
    } finally {
      setClosingProfile(false);
    }
  };

  const directoryStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return counsellorStudents.filter((st) => {
      if (statusFilter !== 'all' && getFinalUniversityStatus(st) !== statusFilter) return false;
      return (
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        st.preferredCourse.toLowerCase().includes(q) ||
        (st.counsellor || '').toLowerCase().includes(q)
      );
    });
  }, [counsellorStudents, search, statusFilter]);

  useEffect(() => {
    if (
      activeStudent &&
      selectedCounsellor !== 'ALL' &&
      !matchesCounsellorFilter(activeStudent, selectedCounsellor)
    ) {
      setSelectedStudent(null);
    }
  }, [selectedCounsellor, activeStudent, setSelectedStudent]);

  if (!activeStudent) {
    return (
      <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 select-none">
        <CounsellorFilterHeader students={allStudents} />

        <SectionHeaderCards
          totalLabel="Total Final Uni Students"
          doneLabel="Finalized / Closed"
          pendingLabel="Pending"
          droppedLabel="Dropped"
          counts={finalCounts}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37]">Final University &amp; Seat Confirmation</h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Track finalized university choices and tuition deposit confirmation status.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10.5px] font-bold">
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
                <th className="py-2.5 px-3">Counsellor</th>
                <th className="py-2.5 px-3">Final University</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directoryStudents.map((st, idx) => {
                const finalState = getFinalUniversityStatus(st);
                return (
                  <tr key={st.id} onClick={() => setSelectedStudent(st)} className="hover:bg-purple-50/30 cursor-pointer">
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
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-bold whitespace-nowrap">
                        {st.counsellor}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#101d37]">
                      {st.rawProfile?.final_university?.university_name || st.targetUniversity || 'Pending Selection'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          finalState === 'done'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : finalState === 'dropped'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {finalState === 'done' ? 'Finalized' : finalState === 'dropped' ? 'Dropped' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <QuickRequestEditBadge
                          studentId={st.id}
                          studentName={st.name}
                          section="final_university"
                          sectionLabel="Final University"
                          lockState={st.upgradLocks?.final_university}
                          onRequested={() => void refreshProfiles()}
                        />
                        <StudentDropToggleButton
                          student={st}
                          section="final_university"
                          restoreStatus="Offer Received"
                          onUpdated={refreshProfiles}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(st);
                        }}
                        className="px-2.5 py-1 rounded-[5px] bg-purple-600 hover:bg-purple-700 text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Open Final Choice <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {directoryStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-[11.5px]">
                    No students match the selected filter.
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
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 pb-8 select-none">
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
            <h2 className="text-[16px] font-bold text-[#101d37]">Final University &amp; Seat Confirmation</h2>
            <p className="text-[11px] text-slate-500">
              {activeStudent.name} · {activeStudent.studentId} · {countryFlag(activeStudent.country)} {activeStudent.country}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isProfileClosed ? (
            <span className="px-3 py-1.5 rounded-[6px] bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Profile Completed &amp; Locked
            </span>
          ) : (
            <button
              type="button"
              disabled={
                !isUnlocked ||
                closingProfile ||
                !selectedUniversity ||
                selectedUniversity === 'Pending University Selection'
              }
              onClick={() => setShowCloseModal(true)}
              className="px-3.5 py-1.5 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Close Profile</span>
            </button>
          )}
        </div>
      </div>

      {isProfileClosed && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-[13.5px] font-bold text-emerald-900">
                Completed — Final University Locked ({selectedUniversity})
              </div>
              <p className="text-[11.5px] text-emerald-800 mt-0.5">
                This student profile is locked as Completed. Review the full start-to-end admission summary below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-[11.5px] font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Summary
          </button>
        </div>
      )}

      <UpgradSectionLockBanner
        studentId={activeStudent.id}
        studentName={activeStudent.name}
        section="final_university"
        sectionLabel="Final University"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start min-w-0">
        <div className="xl:col-span-8 min-w-0 w-full space-y-3.5">
          <div className="bg-white rounded-[9px] border border-[#e5edf5] p-4 shadow-xs space-y-3">
            <h3 className="text-[13.5px] font-bold text-[#101d37]">University Offer Options</h3>
            {options.length > 0 ? (
              <div className="space-y-2.5">
                {options.map((opt) => {
                  const isWinning = opt.name === selectedUniversity;
                  return (
                    <div
                      key={opt.id}
                      className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
                        isWinning ? 'border-purple-300 bg-purple-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-[13px] text-[#101d37]">{opt.name}</div>
                        <div className="text-[11px] text-slate-500">{opt.course} · {opt.country}</div>
                        <div className="text-[10.5px] text-slate-500 mt-1">
                          Deposit: <strong>{formatDisplayAmount(opt.depositAmount, opt.country, 'deposit_amount')}</strong> · Deadline: {opt.deadline}
                        </div>
                      </div>
                      {isWinning ? (
                        <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 text-[11px] font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Winning Choice
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!isUnlocked || isProfileClosed}
                          onClick={() => void handleSelectFinalUniversity(opt.name, opt.course, opt.depositAmount)}
                          className="px-3 py-1 rounded bg-purple-600 text-white text-[11px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Set as Final
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No offer or application options recorded yet.</p>
            )}
          </div>

          <div className="bg-white rounded-[9px] border border-[#e5edf5] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-[13.5px] font-bold text-[#101d37] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-600" /> Seat Reservation &amp; Deposit
              </h3>
              <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                depositStatus === 'Deposit Verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {depositStatus}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Verify university seat deposit once payment receipt is confirmed.</span>
              <button
                type="button"
                disabled={!isUnlocked || isProfileClosed || depositStatus === 'Deposit Verified'}
                onClick={() => void handleVerifyDeposit()}
                className="px-3 py-1.5 rounded-[5px] bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Verify Deposit &amp; Confirm Seat
              </button>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 min-w-0 w-full bg-white rounded-[9px] border border-[#e5edf5] p-4 shadow-xs space-y-2.5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="font-bold text-[#101d37]">Final Choice Summary</h3>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              isProfileClosed ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
            }`}>
              {isProfileClosed ? 'COMPLETED' : 'STAGE 7'}
            </span>
          </div>
          <div className="flex justify-between"><span className="text-slate-500">University:</span><strong>{selectedUniversity}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Course:</span><strong>{activeStudent.preferredCourse}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Deposit Status:</span><strong className="text-emerald-700">{depositStatus}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Profile Status:</span><strong>{isProfileClosed ? 'Completed' : activeStudent.overallStatus}</strong></div>
          {!isProfileClosed && (
            <button
              type="button"
              disabled={
                !isUnlocked ||
                closingProfile ||
                !selectedUniversity ||
                selectedUniversity === 'Pending University Selection'
              }
              onClick={() => setShowCloseModal(true)}
              className="w-full mt-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" /> Close Profile &amp; Mark Completed
            </button>
          )}
        </div>
      </div>

      {/* End-to-End Application Summary */}
      <div className="bg-white rounded-[10px] border border-[#e2e8f0] p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-purple-600" />
            <h3 className="text-[14px] font-bold text-[#101d37]">
              End-to-End Student Application Summary
            </h3>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
            isProfileClosed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
          }`}>
            {isProfileClosed ? 'Completed Profile Record' : 'Live Journey Snapshot'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div className="font-bold text-[#101d37] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#087cf5]" /> Student &amp; Program
            </div>
            <div><span className="text-slate-500">Name:</span> <strong>{activeStudent.name}</strong> ({activeStudent.studentId})</div>
            <div><span className="text-slate-500">Contact:</span> {activeStudent.email} · {activeStudent.phone}</div>
            <div><span className="text-slate-500">Destination:</span> {activeStudent.country} · {activeStudent.intake}</div>
            <div><span className="text-slate-500">Counsellor:</span> {activeStudent.counsellor}</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div className="font-bold text-[#101d37] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-600" /> Academics &amp; Tests
            </div>
            <div><span className="text-slate-500">Qualification:</span> {activeStudent.academic.highestQualification}</div>
            <div><span className="text-slate-500">Previous Institution:</span> {activeStudent.academic.university}</div>
            <div><span className="text-slate-500">Score / CGPA:</span> {activeStudent.academic.cgpa}</div>
            <div><span className="text-slate-500">English Test:</span> {activeStudent.academic.englishTest}</div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 space-y-1.5">
            <div className="font-bold text-emerald-900 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-600" /> Final Locked Decision
            </div>
            <div><span className="text-emerald-700">Final University:</span> <strong>{selectedUniversity}</strong></div>
            <div><span className="text-emerald-700">Program:</span> {savedFinal?.course || activeStudent.preferredCourse}</div>
            <div><span className="text-emerald-700">Deposit Status:</span> <strong>{depositStatus}</strong></div>
            <div><span className="text-emerald-700">Overall Outcome:</span> <strong>{isProfileClosed ? 'Completed' : activeStudent.currentStage}</strong></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-slate-200 space-y-2">
            <div className="font-bold text-[#101d37]">
              Applications &amp; Offers Journey ({(liveProfile?.applications || activeStudent.applications).length} apps · {(liveProfile?.offers || activeStudent.offers).length} offers)
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {(liveProfile?.applications || activeStudent.applications).map((a: any) => (
                <div key={a.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-50">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#101d37] truncate">{a.university_name || a.university}</div>
                    <div className="text-[10.5px] text-slate-500 truncate">{a.program_name || a.program}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold shrink-0">
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg border border-slate-200 space-y-2">
            <div className="font-bold text-[#101d37] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" /> Key Timeline Milestones
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {activeStudent.timeline.slice(0, 8).map((ev, i) => (
                <div key={i} className="px-2.5 py-1.5 rounded bg-slate-50">
                  <div className="font-semibold text-[#101d37]">{ev.text}</div>
                  <div className="text-[10px] text-slate-400">{ev.time} · {ev.team}</div>
                </div>
              ))}
              {activeStudent.timeline.length === 0 && (
                <div className="text-slate-400">No timeline milestones recorded yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showCloseModal && (
        <ModalOverlay className="fixed inset-0 z-[75] bg-slate-900/50 flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-emerald-50">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-700" />
                <h3 className="text-[14px] font-bold text-[#101d37]">Close Profile &amp; Lock Final University</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-[12.5px] text-slate-700">
              <p>
                Lock <strong>{selectedUniversity}</strong> as the final university for{' '}
                <strong>{activeStudent.name}</strong> and mark this student profile as{' '}
                <strong>Completed</strong>?
              </p>
              <p className="text-[11.5px] text-slate-500">
                This will confirm the selected offer, mark the profile Completed, and freeze final university editing while preserving the full start-to-end summary.
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={closingProfile}
                onClick={() => setShowCloseModal(false)}
                className="px-3.5 py-1.5 border border-slate-300 bg-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={closingProfile}
                onClick={handleCloseProfile}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {closingProfile ? 'Closing…' : 'Confirm & Close Profile'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
};
