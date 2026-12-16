import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CounsellorFilterHeader } from '../../components/common/CounsellorFilterHeader';
import { matchesCounsellorFilter } from '../../constants/counsellors';
import {
  computeSectionCounts,
  getApprovalStatus,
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
  CommonStudentProfile,
  DocsStudentRecord,
  fetchCommonProfileById,
  updateCommonProfileSection,
} from '../../services/presumeApi';
import { countryFlag, formatDisplayAmount } from '../../utils/docsHelpers';

interface ApprovalRow {
  id: string;
  university: string;
  program: string;
  country: string;
  tuition: string;
  credits: string;
  status: string;
}

const JOURNEY = [
  'Lead',
  'Counselling',
  'Enrolled',
  'University Shortlisting',
  'Shortlisting Approval',
  'Documentation',
  'Application',
];

export const DocsProfileApprovalView: React.FC = () => {
  const { students: allStudents, selectedCounsellor, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode } = useUpGradWorkflow();

  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const counsellorStudents = useMemo(
    () => allStudents.filter((st) => matchesCounsellorFilter(st, selectedCounsellor)),
    [allStudents, selectedCounsellor]
  );
  const approvalCounts = useMemo(
    () => computeSectionCounts(counsellorStudents, getApprovalStatus),
    [counsellorStudents]
  );

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'approval',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [rows, setRows] = useState<ApprovalRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [comments, setComments] = useState('');
  const [activeTab, setActiveTab] = useSessionState<'Recommended' | 'Selected' | 'Not Selected'>('upgrad_approval_tab_v1', 'Recommended');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (
      selectedStudent &&
      selectedCounsellor !== 'ALL' &&
      !matchesCounsellorFilter(selectedStudent, selectedCounsellor)
    ) {
      setSelectedStudent(null);
    }
  }, [selectedCounsellor, selectedStudent, setSelectedStudent]);

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    selectedStudent?.id,
    'student_approval'
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!selectedStudent) {
      setRows([]);
      setSelectedIds(new Set());
      setComments('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchCommonProfileById(selectedStudent.id)
      .then((profile: CommonStudentProfile | null) => {
        if (cancelled) return;
        const shortlists = (profile?.shortlists || []).filter(
          (row) => (row.status || '').toLowerCase() !== 'removed'
        );
        const mapped: ApprovalRow[] = shortlists.map((row) => ({
          id: row.id,
          university: row.university_name,
          program: row.program_name,
          country: row.country || selectedStudent.country,
          tuition: row.tuition_fee || '-',
          credits: row.cfu_credits || '-',
          status: row.status || 'Shortlisted',
        }));
        setRows(mapped);
        setSelectedIds(
          new Set(
            mapped
              .filter((row) => /^selected/i.test(row.status.trim()))
              .map((row) => row.id)
          )
        );
        setComments(profile?.approval?.student_signature_note || '');
      })
      .catch(() => {
        if (!cancelled) showToast('Could not load the student shortlist.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedStudent?.id]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (activeTab === 'Selected' && !selectedIds.has(row.id)) return false;
      if (activeTab === 'Not Selected' && selectedIds.has(row.id)) return false;
      if (!q) return true;
      return `${row.university} ${row.program} ${row.country}`.toLowerCase().includes(q);
    });
  }, [rows, selectedIds, activeTab, search]);

  const selectedRows = rows.filter((row) => selectedIds.has(row.id));
  const awaiting = Math.max(0, rows.length - selectedRows.length);

  const toggleRow = (id: string) => {
    if (!isUnlocked) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllRows = () => {
    if (!isUnlocked) return;
    const allFilteredIds = filteredRows.map((r) => r.id);
    const allSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) allFilteredIds.forEach((id) => next.delete(id));
      else allFilteredIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const saveSelection = async () => {
    if (!selectedStudent || !isUnlocked) return;
    if (rows.length === 0) {
      showToast('No university shortlist found for this student.');
      return;
    }
    setSaving(true);
    try {
      for (const row of rows) {
        await updateCommonProfileSection(
          selectedStudent.id,
          'shortlists',
          {
            id: row.id,
            university_name: row.university,
            program_name: row.program,
            country: row.country,
            tuition_fee: row.tuition,
            cfu_credits: row.credits,
            status: selectedIds.has(row.id) ? 'Selected by Student' : 'Not Selected',
          },
          'student_approval'
        );
      }
      const chosen = rows.filter((row) => selectedIds.has(row.id));
      await updateCommonProfileSection(
        selectedStudent.id,
        'approval',
        {
          student_signature_note: comments,
          choice_1_university: chosen[0]?.university || '',
          choice_2_university: chosen[1]?.university || '',
        },
        'student_approval'
      );
      await refreshProfiles();
      showToast('Profile approval selection saved.');
    } catch (err: any) {
      showToast(err?.message || 'Could not save the profile approval selection.');
    } finally {
      setSaving(false);
    }
  };

  // Directory
  if (!selectedStudent) {
    return (
      <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 select-none">
        {toast && (
          <div className="fixed top-16 right-5 z-[60] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl">
            {toast}
          </div>
        )}

        <CounsellorFilterHeader students={allStudents} />

        <SectionHeaderCards
          totalLabel="Total Approval Students"
          doneLabel="Approval Done"
          pendingLabel="Pending"
          droppedLabel="Dropped"
          counts={approvalCounts}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37] leading-tight">
                Shortlisting Approval for University Options
              </h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Review shortlisted university choices &amp; student approval status. Use Request Edit to request an Admin unlock.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold">
            {counsellorStudents.filter((st) => {
              if (statusFilter !== 'all' && getApprovalStatus(st) !== statusFilter) return false;
              const q = search.trim().toLowerCase();
              return !q || st.name.toLowerCase().includes(q) || st.studentId.toLowerCase().includes(q) || st.preferredCourse.toLowerCase().includes(q) || (st.counsellor || '').toLowerCase().includes(q);
            }).length} student(s)
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2.5 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student by name, ID or course..."
              className="w-full pl-9 pr-3 py-2 rounded-[7px] border border-[#e2e8f0] bg-[#f8fafc] text-[12px] outline-none focus:border-[#087cf5] focus:bg-white"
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
                <th className="py-2.5 px-3">Destination &amp; Course</th>
                <th className="py-2.5 px-3">Intake</th>
                <th className="py-2.5 px-3">Approval Status</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {counsellorStudents
                .filter((st) => {
                  if (statusFilter !== 'all' && getApprovalStatus(st) !== statusFilter) return false;
                  const q = search.trim().toLowerCase();
                  return (
                    !q ||
                    st.name.toLowerCase().includes(q) ||
                    st.studentId.toLowerCase().includes(q) ||
                    st.preferredCourse.toLowerCase().includes(q) ||
                    (st.counsellor || '').toLowerCase().includes(q)
                  );
                })
                .map((st, index) => {
                  const status = getApprovalStatus(st);
                  return (
                    <tr
                      key={st.id}
                      onClick={() => setSelectedStudent(st)}
                      className="hover:bg-emerald-50/30 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3 text-slate-500">{index + 1}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar name={st.name} src={st.avatar} className="w-9 h-9 rounded-full border border-slate-200 text-[10px]" />
                          <div>
                            <div className="font-bold text-[#101d37]">{st.name}</div>
                            <div className="text-[10px] text-slate-500">{st.studentId} · {st.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-bold whitespace-nowrap">
                          {st.counsellor}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[#101d37] font-medium">{countryFlag(st.country)} {st.country}</div>
                        <div className="text-[10px] text-slate-500">{st.preferredCourse}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{st.intake}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                            status === 'done'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : status === 'dropped'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {status === 'done' ? 'Approved' : status === 'dropped' ? 'Dropped' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <QuickRequestEditBadge
                            studentId={st.id}
                            studentName={st.name}
                            section="student_approval"
                            sectionLabel="Shortlisting Approval"
                            lockState={st.upgradLocks?.student_approval}
                            onRequested={() => void refreshProfiles()}
                          />
                          <StudentDropToggleButton
                            student={st}
                            section="student_approval"
                            restoreStatus="Approval"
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
                          className="px-2.5 py-1 rounded-[5px] bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          Open Approval <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              {allStudents.filter((st) => statusFilter === 'all' || getApprovalStatus(st) === statusFilter).length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 text-[11.5px]">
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
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedStudent(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#e2e8f0] bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-[#101d37] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Shortlisting Approval Directory
          </button>
          <span className="text-[11px] text-slate-500 hidden sm:flex items-center gap-1">
            Home <ChevronRight className="w-3 h-3" /> Shortlisting Approval <ChevronRight className="w-3 h-3" />
            <span className="font-semibold text-[#101d37]">{selectedStudent.name}</span>
          </span>
        </div>
      </div>

      {/* Lock Banner */}
      <UpgradSectionLockBanner
        studentId={selectedStudent.id}
        studentName={selectedStudent.name}
        section="student_approval"
        sectionLabel="Shortlisting Approval"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      {/* Student banner + journey */}
      <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <StudentAvatar name={selectedStudent.name} src={selectedStudent.avatar} className="w-14 h-14 rounded-full border-2 border-emerald-200 shrink-0 text-base" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[17px] font-bold text-[#101d37]">{selectedStudent.name}</h2>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[9.5px] font-bold">
                  upGrad
                </span>
              </div>
              <div className="text-[10.5px] text-slate-500">Lead ID: {selectedStudent.leadId || '-'}</div>
              <div className="flex flex-wrap gap-3 text-[10.5px] text-slate-600 mt-1">
                <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {selectedStudent.email}</span>
                <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {selectedStudent.phone}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-[11px]">
            <div>
              <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Country Interest</span>
              <span className="font-semibold text-[#101d37]">{countryFlag(selectedStudent.country)} {selectedStudent.country}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Course Interest</span>
              <span className="font-semibold text-[#101d37]">{selectedStudent.preferredCourse}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Intake</span>
              <span className="font-semibold text-[#101d37]">{selectedStudent.intake}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#101d37]">Student Journey</span>
            <span className="text-[10px] text-slate-500">Current: Shortlisting Approval</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {JOURNEY.map((step, index) => {
              const currentIndex = JOURNEY.indexOf('Shortlisting Approval');
              const done = index < currentIndex;
              const active = index === currentIndex;
              return (
                <React.Fragment key={step}>
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full border text-[9.5px] font-semibold ${
                    active ? 'bg-emerald-600 text-white border-emerald-600' : done ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}>
                    {done ? <Check className="w-3 h-3" /> : <span>{index + 1}</span>}
                    <span>{step}</span>
                  </div>
                  {index < JOURNEY.length - 1 && <ChevronRight className="w-3 h-3 text-slate-300" />}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(175px,1fr))] gap-2.5">
        {[
          { label: 'Recommended Universities', value: rows.length, icon: GraduationCap, tone: 'bg-blue-50 text-[#087cf5] border-blue-200' },
          { label: 'Selected by Student', value: selectedRows.length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          { label: 'Awaiting Approval', value: awaiting, icon: Clock, tone: 'bg-amber-50 text-amber-700 border-amber-200' },
          { label: 'Ready for Documentation', value: selectedRows.length, icon: Send, tone: 'bg-violet-50 text-violet-700 border-violet-200' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white border border-[#e2e8f0] rounded-[9px] p-3 shadow-xs flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${kpi.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xl font-black text-[#101d37] leading-none">{kpi.value}</div>
                <div className="text-[9.5px] text-slate-500 mt-1">{kpi.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start min-w-0">
        <div className="xl:col-span-8 min-w-0 w-full space-y-3">
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
            <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                {[
                  { id: 'Recommended', label: `Recommended (${rows.length})` },
                  { id: 'Selected', label: `Selected (${selectedRows.length})` },
                  { id: 'Not Selected', label: `Not Selected (${awaiting})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-3 py-1.5 rounded-[5px] ${
                      activeTab === tab.id ? 'bg-[#087cf5] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  maxLength={100}
                  value={search}
                  onChange={(e) => setSearch(e.target.value.slice(0, 100))}
                  placeholder="Search university..."
                  className="pl-8 pr-2.5 py-1.5 border border-slate-300 rounded-[6px] text-[10.5px] w-[170px] focus:outline-none focus:border-[#087cf5]"
                />
              </div>
            </div>

            {filteredRows.length > 0 && (
              <div className="bg-[#f8fafc] px-3 py-2 border-b border-slate-200 flex items-center justify-between text-[11px] font-medium text-slate-500">
                <label className={`flex items-center gap-2 select-none ${isUnlocked ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}>
                  <input
                    type="checkbox"
                    disabled={!isUnlocked}
                    checked={filteredRows.length > 0 && filteredRows.every((r) => selectedIds.has(r.id))}
                    onChange={handleSelectAllRows}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <span className="font-semibold text-slate-700">Select All ({filteredRows.length})</span>
                </label>
                {selectedRows.length > 0 && (
                  <span className="text-[10.5px] text-emerald-600 font-medium">{selectedRows.length} selected</span>
                )}
              </div>
            )}

            <div className="divide-y divide-slate-100">
              {loading && <div className="p-6 text-center text-[11px] text-slate-400">Loading shortlist…</div>}
              {!loading && filteredRows.length === 0 && (
                <div className="p-8 text-center text-[11.5px] text-slate-400">No university options in this selection.</div>
              )}
              {filteredRows.map((row) => {
                const isSelected = selectedIds.has(row.id);
                return (
                  <div key={row.id} className="p-3 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-emerald-50/30">
                    <input
                      type="checkbox"
                      disabled={!isUnlocked}
                      checked={isSelected}
                      onChange={() => toggleRow(row.id)}
                      className="w-4 h-4 rounded border-slate-300 shrink-0 disabled:opacity-50"
                    />
                    <div className="flex items-center gap-2.5 min-w-[180px] flex-1">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-bold text-[#101d37] truncate">{row.university}</div>
                        <div className="text-[9.5px] text-slate-500">{row.country}</div>
                      </div>
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <div className="text-[9px] uppercase text-slate-400">Course</div>
                      <div className="text-[10.5px] text-slate-700 truncate">{row.program}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-slate-400">Tuition</div>
                      <div className="text-[10.5px] font-semibold text-[#101d37]">{formatDisplayAmount(row.tuition, row.country, 'tuition_fee')}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-slate-400">Credits</div>
                      <div className="text-[10.5px] text-slate-700">{row.credits}</div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[9.5px] font-bold ${
                      isSelected ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}>
                      {isSelected ? 'Selected' : 'Not Selected'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="p-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <span className="text-[10.5px] text-slate-500">
                {selectedRows.length} of {rows.length} university option(s) selected.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => void saveSelection()}
                  disabled={!isUnlocked || saving}
                  className="px-3 py-1.5 rounded-[6px] border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[10.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Check className="w-3 h-3" /> {saving ? 'Saving…' : 'Save Selection'}
                </button>
                <button
                  type="button"
                  disabled
                  className="px-3 py-1.5 rounded-[6px] bg-slate-200 text-slate-400 text-[10.5px] font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
                >
                  <span>Forward to Documentation</span> <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Decision summary */}
        <div className="xl:col-span-4 min-w-0 w-full space-y-3">
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-3.5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[12.5px] font-bold text-[#101d37] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600" /> Shortlisting Approval Summary
              </h3>
              <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${
                selectedRows.length > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {selectedRows.length > 0 ? 'Selection Received' : 'Awaiting Selection'}
              </span>
            </div>
            <div className="space-y-1.5 text-[10.5px]">
              {[
                ['Student Name', selectedStudent.name],
                ['Lead ID', selectedStudent.leadId || '-'],
                ['Selected Universities', `${selectedRows.length} out of ${rows.length}`],
                ['Overall Status', selectedRows.length ? 'Selection Recorded' : 'Awaiting Selection'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-2 border-b border-slate-50 pb-1 last:border-0">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-[#101d37] text-right">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-3.5 shadow-xs">
            <h3 className="text-[12.5px] font-bold text-[#101d37] flex items-center gap-1.5 mb-2">
              <MessageSquare className="w-4 h-4 text-[#087cf5]" /> Approval Comments
            </h3>
            <textarea
              rows={3}
              maxLength={1000}
              disabled={!isUnlocked}
              value={comments}
              onChange={(e) => setComments(e.target.value.slice(0, 1000))}
              placeholder={isUnlocked ? "Add the student's final selection notes..." : 'Locked — Request Edit to update comments'}
              className="w-full px-2.5 py-2 border border-slate-300 rounded-[6px] text-[10.5px] focus:outline-none focus:border-[#087cf5] disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-3.5 shadow-xs">
            <h3 className="text-[12.5px] font-bold text-[#101d37] flex items-center gap-1.5 mb-2">
              <Activity className="w-4 h-4 text-[#087cf5]" /> Activity Timeline
            </h3>
            <div className="space-y-2 max-h-[220px] overflow-y-auto">
              {(selectedStudent.timeline || []).slice(0, 6).map((item, index) => (
                <div key={index} className="flex items-start gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${item.dotColor || 'bg-[#087cf5]'}`} />
                  <div>
                    <div className="text-[10.5px] text-slate-700">{item.text}</div>
                    <div className="text-[9px] text-slate-400">{item.time} · {item.team}</div>
                  </div>
                </div>
              ))}
              {(selectedStudent.timeline || []).length === 0 && (
                <p className="text-[10.5px] text-slate-400">No activity yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
