import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Edit2,
  Inbox,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  DocsStudentRecord,
  updateCommonProfileSection,
} from '../../services/presumeApi';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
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
  groupByUpgradBatch,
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

export const DocsMyStudentsView: React.FC = () => {
  const { students, batchOptions, refreshProfiles } = useDocsPortal();
  const { navigate } = useUpGradWorkflow();

  const [scope, setScope] = useSessionState<'all' | 'stage1'>('upgrad_students_scope_v1', 'all');
  const [search, setSearch] = useState('');
  const [country, setCountry] = useSessionState('upgrad_students_country_v1', 'All');
  const [stage, setStage] = useSessionState('upgrad_students_stage_v1', 'All');
  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent('students', students);
  const [editModalOpen, setEditModalOpen] = useState(false);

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

  const baseStudents = useMemo(() => {
    const upToFinal = students.filter((st) => Math.max(1, Number(st.stageNumber) || 1) <= 7);
    if (scope === 'stage1') {
      return upToFinal.filter((st) => (st.stageNumber || 1) === 1);
    }
    return upToFinal;
  }, [students, scope]);

  const countries = useMemo(
    () => Array.from(new Set(baseStudents.map((st) => st.country).filter(Boolean))).sort(),
    [baseStudents]
  );

  const stages = useMemo(
    () => Array.from(new Set(baseStudents.map((st) => st.currentStage).filter(Boolean))).sort(),
    [baseStudents]
  );

  const filtered = useMemo(
    () =>
      baseStudents.filter((st) => {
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
    [baseStudents, search, country, stage]
  );

  const stats = useMemo(() => {
    const total = baseStudents.length;
    const completed = baseStudents.filter((st) => st.stageNumber >= 5).length;
    const inProgress = total - completed;
    const withUploads = baseStudents.filter((st) =>
      (st.documents || []).some((d) => !/pending/i.test(d.status || ''))
    ).length;
    return { total, completed, inProgress, withUploads };
  }, [baseStudents]);

  const docProgress = (st: DocsStudentRecord) => {
    const docs = st.documents || [];
    const approved = docs.filter((d) => isApproved(d.status)).length;
    const total = Math.max(16, docs.length || 16);
    return { approved, total, percent: Math.round((approved / total) * 100) };
  };

  const openStudentAtStage = (st: DocsStudentRecord) => {
    const s = Math.max(1, Number(st.stageNumber) || 1);
    if (s >= 7) navigate('final-university', st.id);
    else if (s === 6) navigate('offer-letters', st.id);
    else if (s === 5) navigate('applications', st.id);
    else if (s === 4) navigate('documentation', st.id);
    else if (s === 3) navigate('student-approval', st.id);
    else if (s === 2) navigate('shortlisting', st.id);
    else setSelectedStudent(st);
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
      <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedStudent(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#e2e8f0] bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-[#101d37] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My Students</span>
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
          sectionLabel="My Students (Enrolled)"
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
    <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3.5 select-none">
      {/* Header / Scope Toggle */}
      <div className="bg-white border border-[#e5edf5] rounded-[8px] p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <button
            onClick={() => setScope('all')}
            className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors cursor-pointer ${
              scope === 'all'
                ? 'bg-[#087cf5] text-white shadow-xs'
                : 'bg-slate-50 text-[#52627a] hover:bg-slate-100 hover:text-[#101d37]'
            }`}
          >
            All upGrad Profiles ({students.filter((st) => st.stageNumber <= 7).length})
          </button>
          <button
            onClick={() => setScope('stage1')}
            className={`px-3 py-1.5 rounded-[5px] font-semibold transition-colors cursor-pointer ${
              scope === 'stage1'
                ? 'bg-[#087cf5] text-white shadow-xs'
                : 'bg-slate-50 text-[#52627a] hover:bg-slate-100 hover:text-[#101d37]'
            }`}
          >
            Stage 1 · New &amp; Enrolled ({students.filter((st) => (st.stageNumber || 1) === 1).length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-rose-100 text-rose-800 border-rose-200">
            upGrad
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-blue-50/70 border border-blue-200 rounded-[9px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Total upGrad</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-[#101d37] mt-1">{stats.total}</div>
          <p className="text-[10.5px] text-blue-700/80 mt-0.5">All upGrad-registered profiles</p>
        </div>
        <div className="bg-amber-50/70 border border-amber-200 rounded-[9px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">In Progress</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-[#101d37] mt-1">{stats.inProgress}</div>
          <p className="text-[10.5px] text-amber-700/80 mt-0.5">Shortlisting &amp; Verification</p>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-[9px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">With Uploads</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-[#101d37] mt-1">{stats.withUploads}</div>
          <p className="text-[10.5px] text-emerald-700/80 mt-0.5">At least one document received</p>
        </div>
        <div className="bg-violet-50/70 border border-violet-200 rounded-[9px] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700">Completion</span>
            <ShieldCheck className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl font-black text-[#101d37] mt-1">
            {stats.total ? Math.round((stats.completed / stats.total) * 100) : 0}%
          </div>
          <p className="text-[10.5px] text-violet-700/80 mt-0.5">Dossiers forwarded to Application</p>
        </div>
      </div>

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
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Student &amp; File ID</th>
                <th className="py-2.5 px-3">Consultancy</th>
                <th className="py-2.5 px-3">Destination &amp; University</th>
                <th className="py-2.5 px-3">Program</th>
                <th className="py-2.5 px-3">Document Health</th>
                <th className="py-2.5 px-3">Current Stage</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length > 0 ? (
                groupByUpgradBatch(filtered)
                  .filter((group) => group.students.length > 0)
                  .map((group) => (
                    <React.Fragment key={group.batch ?? 'unassigned'}>
                      <tr className="bg-blue-50">
                        <th colSpan={9} className="px-3 py-2 text-blue-900">
                          {batchLabel(group.batch, batchOptions)} · {group.students.length} students
                        </th>
                      </tr>
                      {group.students.map((st, idx) => {
                        const progress = docProgress(st);
                        const cTheme = getConsultancyTheme('upGrad');
                        return (
                          <tr
                            key={st.id}
                            onClick={() => openStudentAtStage(st)}
                            className="hover:bg-violet-50/40 cursor-pointer transition-colors group"
                          >
                            <td className="py-3 px-3 text-[#64748b]">{idx + 1}</td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2.5">
                                <StudentAvatar
                                  name={st.name}
                                  src={st.avatar}
                                  className="w-9 h-9 aspect-square rounded-full object-cover border border-slate-200 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-[#101d37] group-hover:text-violet-700 transition-colors">
                                    {st.name}
                                  </div>
                                  <div className="text-[10px] text-[#64748b] font-medium">
                                    ID: <span className="font-semibold text-slate-700">{st.studentId}</span>
                                    {st.leadId ? ` • ${st.leadId}` : ''}
                                  </div>
                                  <div className="text-[10px] text-[#64748b]">{st.phone}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cTheme.pill}`}
                              >
                                <Building2 className="w-3 h-3 shrink-0" />
                                <span>upGrad</span>
                              </span>
                            </td>
                            <td className="py-3 px-3">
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
                            <td className="py-3 px-3">
                              <div className="font-medium text-[#101d37]">{st.preferredCourse || '-'}</div>
                              <div className="text-[10px] text-[#64748b] mt-0.5">{st.intake || '-'}</div>
                            </td>
                            <td className="py-3 px-3 min-w-[130px]">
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
                            <td className="py-3 px-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusTone(
                                  st.currentStage
                                )}`}
                              >
                                {st.overallStatus || st.currentStage || 'New Lead'}
                              </span>
                              <div className="text-[10px] text-[#64748b] mt-1">{st.currentStage || '-'}</div>
                            </td>
                            <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                              <QuickRequestEditBadge
                                studentId={st.id}
                                studentName={st.name}
                                section="enrolled"
                                sectionLabel="My Students (Enrolled)"
                                lockState={st.upgradLocks?.enrolled}
                                onRequested={() => void refreshProfiles()}
                              />
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openStudentAtStage(st);
                                }}
                                className="px-2.5 py-1 rounded-[5px] bg-violet-600 hover:bg-violet-700 text-white font-semibold text-[11px] transition-colors inline-flex items-center gap-1 shadow-xs cursor-pointer"
                              >
                                <span>
                                  {st.stageNumber >= 7
                                    ? 'Final University'
                                    : st.stageNumber === 6
                                      ? 'Offer Letter'
                                      : st.stageNumber === 5
                                        ? 'Applications'
                                        : st.stageNumber === 4
                                          ? 'Documentation'
                                          : st.stageNumber === 3
                                            ? 'Profile Approval'
                                            : st.stageNumber === 2
                                              ? 'Shortlisting'
                                              : 'View Profile'}
                                </span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))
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
            <span className="font-bold text-[#101d37]">{baseStudents.length}</span> upGrad student files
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
