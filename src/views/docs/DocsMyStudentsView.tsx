import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Edit2,
  Inbox,
  Mail,
  Phone,
  Search,
  Send,
  Users,
} from 'lucide-react';
import {
  DocsStudentRecord,
  fetchUpgradFinanceBatches,
  updateCommonProfileSection,
} from '../../services/presumeApi';
import {
  computeSectionCounts,
  getApprovalStatus,
  getOfferLettersStatus,
  isStudentDropped,
  SectionFilterKey,
  SectionHeaderCards,
  StudentDropToggleButton,
} from '../../components/common/SectionHeaderCards';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { usePersistedSelectedStudent, useSessionState } from '../../hooks/useSessionState';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import {
  batchLabel,
  countryFlag,
  getConsultancyTheme,
} from '../../utils/docsHelpers';
import { ProfileEditField, ProfileEditModal } from '../../components/modals/ProfileEditModal';

const statusTone = (status: string) => {
  const s = (status || '').toLowerCase();
  if (s.includes('approv') || s.includes('verif')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s.includes('received') || s.includes('upload')) return 'bg-blue-50 text-[#087cf5] border-blue-200';
  if (s.includes('review')) return 'bg-amber-50 text-amber-700 border-amber-200';
  if (s.includes('re-upload') || s.includes('reupload')) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (s.includes('application')) return 'bg-violet-50 text-violet-700 border-violet-200';
  return 'bg-slate-50 text-slate-600 border-slate-200';
};

const isApproved = (status?: string) => /approv|verif/i.test(status || '');

function classifyStudentPaymentOrDrop(
  st: DocsStudentRecord,
  paidBatches: Set<number>
): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  const appr = st.rawProfile?.approval;
  if (appr) {
    const schedule = String(appr.payment_schedule || '').toLowerCase();
    const balanceRaw = String(appr.balance ?? '').trim();
    const paidRaw = String(appr.amount_paid ?? '').trim();
    const balanceNum = balanceRaw ? Number(balanceRaw.replace(/[^0-9.]/g, '')) : NaN;
    const paidNum = paidRaw ? Number(paidRaw.replace(/[^0-9.]/g, '')) : 0;

    if (Number.isFinite(balanceNum) && balanceNum > 0) return 'pending';
    if (
      /fully paid|paid|settled|received/i.test(schedule) ||
      (Number.isFinite(balanceNum) && balanceNum === 0 && paidNum > 0)
    ) {
      return 'done';
    }
  }
  if (st.batchNumber != null && paidBatches.has(Number(st.batchNumber))) {
    return 'done';
  }
  return 'pending';
}

type EnrolledCardFilter = 'all' | 'shortlisting_approved' | 'application_start' | 'offer_received';

function isEnrolledShortlistingApproved(st: DocsStudentRecord): boolean {
  return getApprovalStatus(st) === 'done';
}

function isEnrolledApplicationStarted(st: DocsStudentRecord): boolean {
  if (isStudentDropped(st)) return false;
  return (
    st.stageNumber >= 5 ||
    (st.applications || []).length > 0 ||
    st.overallStatus === 'Applications Closed' ||
    getOfferLettersStatus(st) === 'done'
  );
}

function isEnrolledOfferReceived(st: DocsStudentRecord): boolean {
  return getOfferLettersStatus(st) === 'done';
}

export const DocsMyStudentsView: React.FC<{ mode?: 'total' | 'enrolled' }> = ({
  mode = 'total',
}) => {
  const { students: allStudents, batchOptions, refreshProfiles } = useDocsPortal();
  const isEnrolledMode = mode === 'enrolled';

  const students = useMemo(
    () =>
      isEnrolledMode
        ? allStudents.filter((st) => Boolean(st.isEnrolled))
        : allStudents,
    [allStudents, isEnrolledMode]
  );

  const [selectedBatch, setSelectedBatch] = useSessionState<string>('upgrad_students_batch_v1', 'all');
  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const [enrolledFilter, setEnrolledFilter] = useState<EnrolledCardFilter>('all');
  const [paidBatches, setPaidBatches] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const [country, setCountry] = useSessionState('upgrad_students_country_v1', 'All');
  const [stage, setStage] = useSessionState('upgrad_students_stage_v1', 'All');
  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    isEnrolledMode ? 'enrolled_students' : 'students',
    students
  );
  const [editModalOpen, setEditModalOpen] = useState(false);

  const loadBatchPayments = useCallback(async () => {
    try {
      const fin = await fetchUpgradFinanceBatches();
      const paid = new Set<number>();
      for (const s of fin.statuses || []) {
        if (/paid|received|settled/i.test(String(s.status || ''))) {
          paid.add(Number(s.batchNumber));
        }
      }
      setPaidBatches(paid);
    } catch {
      // Keep prior paid batch state on error
    }
  }, []);

  useEffect(() => {
    void loadBatchPayments();
    const onRefresh = () => void loadBatchPayments();
    window.addEventListener('upgrad-data-changed', onRefresh);
    return () => window.removeEventListener('upgrad-data-changed', onRefresh);
  }, [loadBatchPayments]);

  const activeStudent = useMemo(
    () =>
      selectedStudent
        ? students.find((s) => s.id === selectedStudent.id) || selectedStudent
        : null,
    [selectedStudent, students]
  );

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    activeStudent?.id,
    'enrolled'
  );

  const baseStudents = students;

  const batchTabs = useMemo(() => {
    const nums = Array.from(
      new Set([
        ...batchOptions.map((b) => Number(b.batchNumber)),
        ...baseStudents.map((st) => Number(st.batchNumber)).filter((n) => Number.isInteger(n) && n >= 1),
      ])
    ).sort((a, b) => a - b);

    return nums.map((num) => ({
      num,
      label: batchLabel(num, batchOptions),
      count: baseStudents.filter((st) => Number(st.batchNumber) === num).length,
    }));
  }, [batchOptions, baseStudents]);

  const batchFilteredStudents = useMemo(() => {
    if (selectedBatch === 'all') return baseStudents;
    const bNum = Number(selectedBatch);
    return baseStudents.filter((st) => Number(st.batchNumber) === bNum);
  }, [baseStudents, selectedBatch]);

  const countries = useMemo(
    () => Array.from(new Set(batchFilteredStudents.map((st) => st.country).filter(Boolean))).sort(),
    [batchFilteredStudents]
  );

  const stages = useMemo(
    () => Array.from(new Set(batchFilteredStudents.map((st) => st.currentStage).filter(Boolean))).sort(),
    [batchFilteredStudents]
  );

  const paymentCounts = useMemo(
    () =>
      computeSectionCounts(batchFilteredStudents, (st) =>
        classifyStudentPaymentOrDrop(st, paidBatches)
      ),
    [batchFilteredStudents, paidBatches]
  );

  const enrolledCounts = useMemo(() => {
    const shortlistingApproved = batchFilteredStudents.filter(isEnrolledShortlistingApproved).length;
    const applicationStart = batchFilteredStudents.filter(isEnrolledApplicationStarted).length;
    const offerReceived = batchFilteredStudents.filter(isEnrolledOfferReceived).length;
    return {
      all: batchFilteredStudents.length,
      shortlistingApproved,
      applicationStart,
      offerReceived,
    };
  }, [batchFilteredStudents]);

  const filtered = useMemo(
    () =>
      batchFilteredStudents.filter((st) => {
        if (isEnrolledMode) {
          if (enrolledFilter === 'shortlisting_approved' && !isEnrolledShortlistingApproved(st)) {
            return false;
          }
          if (enrolledFilter === 'application_start' && !isEnrolledApplicationStarted(st)) {
            return false;
          }
          if (enrolledFilter === 'offer_received' && !isEnrolledOfferReceived(st)) {
            return false;
          }
        } else if (
          statusFilter !== 'all' &&
          classifyStudentPaymentOrDrop(st, paidBatches) !== statusFilter
        ) {
          return false;
        }
        const q = search.trim().toLowerCase();
        const matchesSearch =
          !q ||
          st.name.toLowerCase().includes(q) ||
          st.studentId.toLowerCase().includes(q) ||
          (st.leadId || '').toLowerCase().includes(q) ||
          st.email.toLowerCase().includes(q) ||
          st.phone.includes(q) ||
          st.preferredCourse.toLowerCase().includes(q);
        const matchesCountry = country === 'All' || st.country === country;
        const matchesStage = stage === 'All' || st.currentStage === stage;
        return matchesSearch && matchesCountry && matchesStage;
      }),
    [batchFilteredStudents, isEnrolledMode, enrolledFilter, statusFilter, paidBatches, search, country, stage]
  );

  const docProgress = (st: DocsStudentRecord) => {
    const docs = st.documents || [];
    const approved = docs.filter((d) => isApproved(d.status)).length;
    const total = Math.max(16, docs.length || 16);
    return { approved, total, percent: Math.round((approved / total) * 100) };
  };

  const editFields: ProfileEditField[] = [
    { key: 'name', label: 'Full Name', required: true },
    { key: 'phone', label: 'Mobile Number', type: 'tel', required: true },
    { key: 'email', label: 'Email Address', type: 'email' },
    { key: 'country', label: 'Target Country' },
    { key: 'preferred_course', label: 'Preferred Course' },
    { key: 'intake', label: 'Target Intake' },
    { key: 'budget', label: 'Budget' },
    { key: 'target_university', label: 'Target University' },
    { key: 'address', label: 'City / Address', fullWidth: true },
  ];

  // Detail View for a Stage-1 / Enrolled Student
  if (activeStudent) {
    const raw = activeStudent.rawProfile;
    return (
      <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedStudent(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#e2e8f0] bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-[#101d37] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Back to {isEnrolledMode ? 'Total Enrolled Students' : 'Total Students'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isUnlocked}
              onClick={() => setEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#087cf5] hover:bg-[#006ee6] text-white text-[11.5px] font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              title={isUnlocked ? 'Edit basic profile details' : 'Locked — click Request Edit below'}
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-slate-200 text-slate-400 text-[11.5px] font-semibold cursor-not-allowed"
            >
              <span>Move to University Shortlisting</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <UpgradSectionLockBanner
          studentId={activeStudent.id}
          studentName={activeStudent.name}
          section="enrolled"
          sectionLabel={isEnrolledMode ? 'Total Enrolled Students' : 'Total Students'}
          lockState={lockState}
          onRefresh={refreshLock}
        />

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <StudentAvatar
                name={activeStudent.name}
                src={activeStudent.avatar}
                className="w-14 h-14 rounded-full border-2 border-violet-200 text-base shrink-0"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#101d37]">{activeStudent.name}</h2>
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                    upGrad
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-bold">
                    {activeStudent.leadStatus}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  ID: {activeStudent.studentId}
                  {activeStudent.leadId ? ` · Lead: ${activeStudent.leadId}` : ''}
                  {activeStudent.batchNumber ? ` · ${batchLabel(activeStudent.batchNumber, batchOptions)}` : ''}
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {activeStudent.email || '-'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {activeStudent.phone || '-'}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right text-[11px]">
              <div className="text-slate-400 uppercase text-[9.5px] font-bold">Current Stage</div>
              <div className="font-bold text-[#101d37]">{activeStudent.currentStage}</div>
              <div className="text-slate-500">Status: {activeStudent.overallStatus}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-400">Study Preferences</div>
              <div>
                <span className="text-slate-500">Country:</span>{' '}
                <strong className="text-[#101d37]">
                  {countryFlag(activeStudent.country)} {activeStudent.country}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Course:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.preferredCourse}</strong>
              </div>
              <div>
                <span className="text-slate-500">Intake:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.intake}</strong>
              </div>
              <div>
                <span className="text-slate-500">Budget:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.budget || '-'}</strong>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-400">Academic Summary</div>
              <div>
                <span className="text-slate-500">Highest Degree:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.academic.highestQualification}</strong>
              </div>
              <div>
                <span className="text-slate-500">University:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.academic.university}</strong>
              </div>
              <div>
                <span className="text-slate-500">Score:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.academic.cgpa}</strong>
              </div>
              <div>
                <span className="text-slate-500">English Test:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.academic.englishTest}</strong>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-400">Ownership &amp; Address</div>
              <div>
                <span className="text-slate-500">Counsellor:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.counsellor}</strong>
              </div>
              <div>
                <span className="text-slate-500">Enrollment:</span>{' '}
                <strong className="text-[#101d37]">
                  {activeStudent.isEnrolled ? 'Enrolled' : 'Pre-Enrolment Lead'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Address:</span>{' '}
                <strong className="text-[#101d37]">{activeStudent.address}</strong>
              </div>
            </div>
          </div>
        </div>

        <ProfileEditModal
          isOpen={editModalOpen}
          title="Edit Student Profile"
          studentName={activeStudent.name}
          country={activeStudent.country}
          disabled={!isUnlocked}
          fields={editFields}
          initialValues={raw}
          onClose={() => setEditModalOpen(false)}
          onSave={async (values) => {
            await updateCommonProfileSection(activeStudent.id, 'profile', values, 'enrolled');
            await refreshProfiles();
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3.5 select-none">
      {/* Header / Batch Switcher + Scope Toggle */}
      <div className="bg-white border border-[#e5edf5] rounded-[8px] p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <button
            type="button"
            onClick={() => setSelectedBatch('all')}
            className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors cursor-pointer ${
              selectedBatch === 'all'
                ? 'bg-[#087cf5] text-white shadow-xs'
                : 'bg-slate-50 text-[#52627a] hover:bg-slate-100 hover:text-[#101d37]'
            }`}
          >
            {isEnrolledMode ? 'All Enrolled' : 'All Students'} ({baseStudents.length})
          </button>
          {batchTabs.map((b) => {
            const active = selectedBatch === String(b.num);
            return (
              <button
                key={b.num}
                type="button"
                onClick={() => setSelectedBatch(String(b.num))}
                className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#087cf5] text-white shadow-xs'
                    : 'bg-slate-50 text-[#52627a] hover:bg-slate-100 hover:text-[#101d37]'
                }`}
              >
                {b.label} ({b.count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-rose-100 text-rose-800 border-rose-200">
            upGrad
          </span>
        </div>
      </div>

      {/* KPI Filter Cards */}
      {isEnrolledMode ? (
        <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-2.5">
          {[
            {
              key: 'all' as const,
              label: 'Total Enrollment',
              value: enrolledCounts.all,
              hint: 'All Enrolled Profiles',
              icon: Users,
              iconTone: 'bg-blue-50 text-[#087cf5]',
              hintTone: 'text-[#087cf5]',
              valueTone: 'text-[#101d37]',
              activeBorder: 'border-[#087cf5] ring-2 ring-[#087cf5]/15',
            },
            {
              key: 'shortlisting_approved' as const,
              label: 'Shortlisting Approved',
              value: enrolledCounts.shortlistingApproved,
              hint: 'Shortlist & Agreement Confirmed',
              icon: CheckCircle2,
              iconTone: 'bg-emerald-50 text-emerald-600',
              hintTone: 'text-emerald-600',
              valueTone: 'text-emerald-700',
              activeBorder: 'border-emerald-500 ring-2 ring-emerald-100',
            },
            {
              key: 'application_start' as const,
              label: 'Application Start',
              value: enrolledCounts.applicationStart,
              hint: 'Applications Initiated / Submitted',
              icon: Send,
              iconTone: 'bg-violet-50 text-violet-600',
              hintTone: 'text-violet-600',
              valueTone: 'text-[#101d37]',
              activeBorder: 'border-violet-500 ring-2 ring-violet-100',
            },
            {
              key: 'offer_received' as const,
              label: 'Offer Letter Received',
              value: enrolledCounts.offerReceived,
              hint: 'Admission Offers Won',
              icon: Award,
              iconTone: 'bg-amber-50 text-amber-600',
              hintTone: 'text-amber-600',
              valueTone: 'text-emerald-700',
              activeBorder: 'border-amber-500 ring-2 ring-amber-100',
            },
          ].map((card) => {
            const Icon = card.icon;
            const isActive = enrolledFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() =>
                  setEnrolledFilter(
                    isActive && card.key !== 'all' ? 'all' : card.key
                  )
                }
                className={`text-left rounded-[10px] border bg-white px-3.5 py-3 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isActive
                    ? card.activeBorder
                    : 'border-[#e5edf5] hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    {card.label}
                  </div>
                  <div className={`text-[22px] font-extrabold leading-tight mt-0.5 ${card.valueTone}`}>
                    {card.value}
                  </div>
                  <div className={`text-[10.5px] font-semibold mt-0.5 truncate ${card.hintTone}`}>
                    {card.hint}
                  </div>
                </div>
                <div
                  className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${card.iconTone}`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <SectionHeaderCards
          totalLabel="Total Students"
          doneLabel="Payments Received"
          pendingLabel="Payments Pending"
          droppedLabel="Dropped"
          doneHint="Payment Received"
          pendingHint="Payment Pending"
          droppedHint="Dropped / Inactive"
          counts={paymentCounts}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />
      )}

      {/* Filters Bar */}
      <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2.5 shadow-xs flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            maxLength={100}
            value={search}
            onChange={(e) => setSearch(e.target.value.slice(0, 100))}
            placeholder="Search by student name, ID, mobile, email or course..."
            className="w-full pl-9 pr-3 py-2 rounded-[7px] border border-[#e2e8f0] bg-[#f8fafc] text-[12px] text-[#101d37] outline-none focus:border-[#087cf5] focus:bg-white"
          />
        </div>

        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="px-2.5 py-2 rounded-[7px] border border-[#e2e8f0] bg-white text-[11.5px] font-semibold text-[#101d37] outline-none"
        >
          <option value="All">All Destination Countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {countryFlag(c)} {c}
            </option>
          ))}
        </select>

        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="px-2.5 py-2 rounded-[7px] border border-[#e2e8f0] bg-white text-[11.5px] font-semibold text-[#101d37] outline-none"
        >
          <option value="All">All Stages</option>
          {stages.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Student Table */}
      <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-2.5 w-8">#</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Student &amp; File ID</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Consultancy</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Destination &amp; University</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Program</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Document Health</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Current Stage</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Lock / Request Edit</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length > 0 ? (
                filtered.map((st, idx) => {
                  const progress = docProgress(st);
                  const cTheme = getConsultancyTheme('upGrad');
                  return (
                    <tr
                      key={st.id}
                      onClick={() => setSelectedStudent(st)}
                      className="hover:bg-violet-50/40 cursor-pointer transition-colors group"
                    >
                      <td className="py-2.5 px-2.5 align-middle text-[#64748b]">{idx + 1}</td>
                      <td className="py-2.5 px-2.5 align-middle min-w-[175px]">
                        <div className="flex items-center gap-2">
                          <StudentAvatar
                            name={st.name}
                            src={st.avatar}
                            className="w-8 h-8 aspect-square rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[#101d37] group-hover:text-violet-700 transition-colors whitespace-nowrap">
                              {st.name}
                            </div>
                            <div className="text-[10px] text-[#64748b] font-medium whitespace-nowrap">
                              ID: <span className="font-semibold text-slate-700">{st.studentId}</span>
                              {st.leadId ? ` • ${st.leadId}` : ''}
                            </div>
                            <div className="text-[10px] text-[#64748b] whitespace-nowrap">{st.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${cTheme.pill}`}
                          >
                            <Building2 className="w-3 h-3 shrink-0" />
                            <span>upGrad</span>
                          </span>
                          {st.batchNumber && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                              {batchLabel(st.batchNumber, batchOptions)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 align-middle min-w-[125px] whitespace-nowrap">
                        <div className="font-medium text-[#101d37] flex items-center gap-1.5">
                          <span>{countryFlag(st.country)}</span>
                          <span>{st.country || '-'}</span>
                        </div>
                        <div className="text-[10px] text-[#64748b] mt-0.5">
                          {st.targetUniversity && st.targetUniversity !== '-'
                            ? st.targetUniversity
                            : 'University not finalized'}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 align-middle min-w-[155px] max-w-[210px]">
                        <div className="font-medium text-[#101d37] truncate" title={st.preferredCourse || '-'}>
                          {st.preferredCourse || '-'}
                        </div>
                        <div className="text-[10px] text-[#64748b] mt-0.5 whitespace-nowrap">{st.intake || '-'}</div>
                      </td>
                      <td className="py-2.5 px-2.5 align-middle min-w-[115px] whitespace-nowrap">
                        <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-700">
                          <span>
                            {progress.approved}/{progress.total} Dossiers
                          </span>
                          <span className="text-violet-700">{progress.percent}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-violet-500 transition-all"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 align-middle min-w-[140px]">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${statusTone(
                            st.currentStage
                          )}`}
                        >
                          {st.overallStatus || st.currentStage || 'New Lead'}
                        </span>
                        <div className="text-[10px] text-[#64748b] mt-1 whitespace-nowrap">{st.currentStage || '-'}</div>
                      </td>
                      <td className="py-2.5 px-2.5 align-middle whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <QuickRequestEditBadge
                          studentId={st.id}
                          studentName={st.name}
                          section="enrolled"
                          sectionLabel={isEnrolledMode ? 'Total Enrolled Students' : 'Total Students'}
                          lockState={st.upgradLocks?.enrolled}
                          onRequested={() => void refreshProfiles()}
                        />
                      </td>
                      <td className="py-2.5 px-2.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <StudentDropToggleButton
                            student={st}
                            section="enrolled"
                            onUpdated={refreshProfiles}
                          />
                          <button
                            onClick={() => setSelectedStudent(st)}
                            className="min-w-[120px] px-3 py-1.5 rounded-[6px] bg-violet-600 hover:bg-violet-700 text-white font-semibold text-[11px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs cursor-pointer"
                          >
                            <span>Open Profile</span>
                            <ArrowRight className="w-3 h-3 shrink-0" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    <Inbox className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No students found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      No student records match your current search or filter criteria.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-3.5 py-2.5 bg-[#f8fafc] border-t border-[#e5edf5] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748b]">
          <span>
            Showing <span className="font-bold text-violet-700">{filtered.length}</span> of{' '}
            <span className="font-bold text-[#101d37]">{batchFilteredStudents.length}</span> upGrad student files
          </span>
          <span className="flex items-center gap-1.5 text-emerald-600 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
            Live Records
          </span>
        </div>
      </div>
    </div>
  );
};
