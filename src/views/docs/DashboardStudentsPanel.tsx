import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import { DocsStudentRecord } from '../../services/presumeApi';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';

type FilterTabId =
  | 'all'
  | 'enrolled'
  | 'docs'
  | 'shortlist'
  | 'approval'
  | 'applications'
  | 'offers';

type ProfileTabId = 'summary' | 'academics' | 'documents' | 'universities' | 'notes';

interface DashboardStudentsPanelProps {
  students: DocsStudentRecord[];
  onOpenStudentAtStage: (student: DocsStudentRecord) => void;
  leftBottom?: React.ReactNode;
  rightBottom?: React.ReactNode;
}

const EXPECTED_DOCS = 16;

const isDocApproved = (status?: string) => /approv|verif/i.test(status || '');

function getDocsStats(st: DocsStudentRecord) {
  const docs = Array.isArray(st.documents) ? st.documents : [];
  const total = docs.length > 0 ? Math.max(docs.length, EXPECTED_DOCS) : EXPECTED_DOCS;
  const verified = docs.filter((d) => isDocApproved(d.status)).length;
  const percent = Math.min(100, Math.round((verified / total) * 100));
  return { verified, total, percent };
}

function getStageSlug(stageNumber: number): string {
  const stage = Math.max(1, Number(stageNumber) || 1);
  if (stage >= 7) return 'final_university';
  if (stage === 6) return 'offer_letter';
  if (stage === 5) return 'applications';
  if (stage === 4) return 'documentation';
  if (stage === 3) return 'student_approval';
  if (stage === 2) return 'shortlisting';
  return 'enrolled';
}

function getPipelineBadge(st: DocsStudentRecord): { label: string; cls: string } {
  if (st.overallStatus === 'Completed') {
    return {
      label: 'Final University Locked',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  const stage = Math.max(1, Number(st.stageNumber) || 1);
  if (stage >= 7) {
    return {
      label: 'Final University Selection',
      cls: 'bg-purple-50 text-purple-700 border-purple-200',
    };
  }
  if (stage === 6) {
    return {
      label: 'Offer Letter Received',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (stage === 5) {
    return {
      label:
        st.overallStatus === 'Applications Closed'
          ? 'Applications Progress'
          : 'Application In Process',
      cls: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    };
  }
  if (stage === 4) {
    return {
      label: 'Documentation In Progress',
      cls: 'bg-violet-50 text-violet-700 border-violet-200',
    };
  }
  if (stage === 3) {
    return {
      label: 'Awaiting Student Approval',
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    };
  }
  if (stage === 2) {
    return {
      label: 'Shortlisting In Progress',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    label: 'Enrolled (New Profile)',
    cls: 'bg-rose-50 text-rose-700 border-rose-200',
  };
}

function getPrimaryActionLabel(st: DocsStudentRecord): string {
  const stage = Math.max(1, Number(st.stageNumber) || 1);
  if (stage >= 7) return 'Open Final University';
  if (stage === 6) return 'Open Offer Letters';
  if (stage === 5) return 'Open Submit Applications';
  if (stage === 4) return 'Open Documentation';
  if (stage === 3) return 'Student Confirmed → Open Approval';
  if (stage === 2) return 'Open University Shortlisting';
  return 'Open Student Profile';
}

function formatFollowUpDate(raw?: string): string {
  const s = (raw || '').trim();
  if (!s || s === '-') return 'Not Scheduled';
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return s;
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const PIPELINE_STEPS = [
  { num: 1, label: 'Enrolled' },
  { num: 2, label: 'Shortlist' },
  { num: 3, label: 'Approval' },
  { num: 4, label: 'Docs' },
  { num: 5, label: 'Apply' },
  { num: 6, label: 'Offer' },
  { num: 7, label: 'Final' },
];

export const DashboardStudentsPanel: React.FC<DashboardStudentsPanelProps> = ({
  students,
  onOpenStudentAtStage,
  leftBottom,
  rightBottom,
}) => {
  const { navigate } = useUpGradWorkflow();

  const [filterTab, setFilterTab] = useState<FilterTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [selectedId, setSelectedId] = useState<string>('');
  const [profileTab, setProfileTab] = useState<ProfileTabId>('summary');

  const stageCounts = useMemo(() => {
    const sNum = (st: DocsStudentRecord) => Math.max(1, Number(st.stageNumber) || 1);
    return {
      all: students.length,
      enrolled: students.filter((st) => sNum(st) === 1).length,
      docs: students.filter((st) => sNum(st) === 4).length,
      shortlist: students.filter((st) => sNum(st) === 2).length,
      approval: students.filter((st) => sNum(st) === 3).length,
      applications: students.filter((st) => sNum(st) === 5).length,
      offers: students.filter((st) => sNum(st) >= 6).length,
    };
  }, [students]);

  const countries = useMemo(
    () => Array.from(new Set(students.map((st) => st.country).filter(Boolean))).sort(),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((st) => {
      const stage = Math.max(1, Number(st.stageNumber) || 1);
      if (filterTab === 'enrolled' && stage !== 1) return false;
      if (filterTab === 'docs' && stage !== 4) return false;
      if (filterTab === 'shortlist' && stage !== 2) return false;
      if (filterTab === 'approval' && stage !== 3) return false;
      if (filterTab === 'applications' && stage !== 5) return false;
      if (filterTab === 'offers' && stage < 6) return false;

      if (countryFilter !== 'ALL' && st.country !== countryFilter) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        (st.leadId || '').toLowerCase().includes(q) ||
        (st.phone || '').toLowerCase().includes(q) ||
        (st.email || '').toLowerCase().includes(q) ||
        (st.preferredCourse || '').toLowerCase().includes(q) ||
        (st.country || '').toLowerCase().includes(q)
      );
    });
  }, [students, filterTab, searchQuery, countryFilter]);

  useEffect(() => {
    if (filteredStudents.length === 0) return;
    if (!selectedId || !filteredStudents.some((st) => st.id === selectedId)) {
      setSelectedId(filteredStudents[0].id);
    }
  }, [filteredStudents, selectedId]);

  const activeStudent = useMemo(
    () =>
      filteredStudents.find((st) => st.id === selectedId) ||
      students.find((st) => st.id === selectedId) ||
      filteredStudents[0] ||
      students[0] ||
      null,
    [filteredStudents, students, selectedId]
  );

  const tabs: Array<{ id: FilterTabId; label: string; count: number }> = [
    { id: 'all', label: 'All Leads', count: stageCounts.all },
    { id: 'enrolled', label: 'Enrolled', count: stageCounts.enrolled },
    { id: 'docs', label: 'Docs', count: stageCounts.docs },
    { id: 'shortlist', label: 'Shortlist', count: stageCounts.shortlist },
    { id: 'approval', label: 'Approval', count: stageCounts.approval },
    { id: 'applications', label: 'Applications', count: stageCounts.applications },
    { id: 'offers', label: 'Offers', count: stageCounts.offers },
  ];

  const activeStage = activeStudent ? Math.max(1, Number(activeStudent.stageNumber) || 1) : 1;
  const activePercent = Math.min(100, Math.round((activeStage / 7) * 100));
  const rawShortlists = activeStudent?.rawProfile?.shortlists || [];
  const rawTests = activeStudent?.rawProfile?.test_scores || [];
  const rawAcademic = activeStudent?.rawProfile?.academic || {};

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start w-full min-w-0">
      {/* Left Column: Students Table/Kanban + Document Health/Destination Mix/Recent Activity */}
      <div className="xl:col-span-8 min-w-0 w-full space-y-3.5">
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 space-y-3">
          {/* Top Stage Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => {
              const active = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 rounded-[8px] text-[11.5px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#087cf5] text-white shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {/* Search + Country + Table/Kanban Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[180px] max-w-[280px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by name, mobile, course..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-[8px] border border-slate-200 bg-slate-50/70 text-[12px] text-[#101d37] focus:outline-none focus:border-[#087cf5] focus:bg-white"
                />
              </div>

              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-[8px] border border-slate-200 bg-white text-[12px] font-medium text-[#101d37] focus:outline-none focus:border-[#087cf5]"
              >
                <option value="ALL">All Countries</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-[11px] text-slate-400 font-medium">
                Showing {filteredStudents.length} of {students.length}
              </span>
              <div className="inline-flex rounded-[8px] border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white text-[#101d37] shadow-xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('kanban')}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold cursor-pointer ${
                    viewMode === 'kanban'
                      ? 'bg-white text-[#101d37] shadow-xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Kanban
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Body: Table or Kanban */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 uppercase text-[9.5px] tracking-wider">
                <tr>
                  <th className="py-2 px-2 w-7">#</th>
                  <th className="py-2 px-2">Student Name</th>
                  <th className="py-2 px-2">Country &amp; Course</th>
                  <th className="py-2 px-2 whitespace-nowrap">Academics &amp; Test</th>
                  <th className="py-2 px-2 whitespace-nowrap">Docs Progress</th>
                  <th className="py-2 px-2 whitespace-nowrap">Pipeline Status</th>
                  <th className="py-2 px-2 whitespace-nowrap">Next Follow-Up</th>
                  <th className="py-2 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st, idx) => {
                  const isSelected = activeStudent?.id === st.id;
                  const docs = getDocsStats(st);
                  const badge = getPipelineBadge(st);
                  const cgpaText = st.academic.cgpa && st.academic.cgpa !== '-' ? st.academic.cgpa : '-';
                  const englishText =
                    st.academic.englishTest && st.academic.englishTest !== '-'
                      ? st.academic.englishTest
                      : '-';

                  return (
                    <tr
                      key={st.id}
                      onClick={() => {
                        setSelectedId(st.id);
                        setProfileTab('summary');
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#eef4ff]' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2.5 px-2 text-slate-400 font-semibold">{idx + 1}</td>
                      <td className="py-2.5 px-2 max-w-[170px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <StudentAvatar
                            name={st.name}
                            src={st.avatar}
                            className="w-7 h-7 rounded-full border border-slate-200 text-[10px] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[#101d37] truncate text-[11.5px]">{st.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {st.phone || '-'} · {st.leadId || st.studentId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 max-w-[140px]">
                        <div className="font-semibold text-[#101d37] text-[11.5px]">{st.country || '-'}</div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {st.preferredCourse || '-'}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="font-bold text-[#101d37] text-[11px]">{cgpaText}</div>
                        <div className="text-[10px] text-[#087cf5] font-semibold">
                          {englishText}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="w-[88px] space-y-1">
                          <div className="flex items-center justify-between text-[9.5px]">
                            <span className="font-semibold text-[#101d37]">
                              {docs.verified}/{docs.total}
                            </span>
                            <span className="text-slate-500 font-semibold">{docs.percent}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                docs.percent === 100
                                  ? 'bg-emerald-500'
                                  : docs.percent >= 50
                                  ? 'bg-[#087cf5]'
                                  : docs.percent > 0
                                  ? 'bg-amber-500'
                                  : 'bg-slate-300'
                              }`}
                              style={{ width: `${docs.percent}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="font-bold text-[#087cf5] text-[10.5px]">
                          {formatFollowUpDate(st.nextFollowUp)}
                        </div>
                        <div className="text-[9.5px] text-slate-400">
                          {st.counsellor || 'Assigned Counsellor'}
                        </div>
                      </td>
                      <td
                        className="py-2.5 px-2 whitespace-nowrap text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-0.5">
                          <a
                            href={st.phone ? `tel:${st.phone}` : undefined}
                            onClick={(e) => {
                              if (!st.phone) e.preventDefault();
                            }}
                            title={st.phone ? `Call ${st.phone}` : 'No phone'}
                            className="p-1 rounded-md text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => navigate('communication', st.id)}
                            title="Communications / Messages"
                            className="p-1 rounded-md text-teal-600 hover:bg-teal-50 transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('documentation', st.id)}
                            title="Open Documentation"
                            className="p-1 rounded-md text-violet-600 hover:bg-violet-50 transition-colors cursor-pointer"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenStudentAtStage(st)}
                            title="Open Active Stage / Shortlisting"
                            className="p-1 rounded-md text-[#087cf5] hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400 text-[12px]">
                      No upGrad students match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-slate-50/40">
            {filteredStudents.map((st) => {
              const isSelected = activeStudent?.id === st.id;
              const badge = getPipelineBadge(st);
              const docs = getDocsStats(st);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(st.id);
                    setProfileTab('summary');
                  }}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer bg-white ${
                    isSelected
                      ? 'border-[#087cf5] ring-2 ring-blue-100'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <StudentAvatar
                      name={st.name}
                      src={st.avatar}
                      className="w-8 h-8 rounded-full border border-slate-200 text-[10px]"
                    />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[#101d37] truncate">
                        {st.name}
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate">
                        {st.country} · {st.preferredCourse}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-[10.5px] text-slate-500 font-semibold">
                      {docs.verified}/{docs.total} Docs
                    </span>
                  </div>
                </button>
              );
            })}
            {filteredStudents.length === 0 && (
              <div className="col-span-full py-10 text-center text-slate-400 text-[12px]">
                No upGrad students match the current filter.
              </div>
            )}
          </div>
        )}

        {/* Footer Bar */}
        <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-600">
              Showing {filteredStudents.length} of {students.length} Students
            </span>
            <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-semibold text-[10px]">
              {stageCounts.docs} in Docs Review
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[10px]">
              {stageCounts.offers} Offers Won
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate('students')}
            className="text-[#087cf5] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Full Student Database</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        </div>
        {leftBottom}
      </div>

      {/* Right Column: Side Opened Student Profile + Right Widgets */}
      <div className="xl:col-span-4 min-w-0 w-full space-y-3.5">
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-xs overflow-hidden">
        {!activeStudent ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            Select a student from the list to preview their profile and quick actions.
          </div>
        ) : (
          <div className="p-4 space-y-3.5">
            {/* Student Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <StudentAvatar
                  name={activeStudent.name}
                  src={activeStudent.avatar}
                  className="w-11 h-11 rounded-full border border-slate-200 text-xs shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-[14.5px] font-bold text-[#101d37] truncate">
                      {activeStudent.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                      {getStageSlug(activeStage)}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-semibold text-slate-500 truncate mt-0.5">
                    ID: {activeStudent.leadId || activeStudent.studentId}
                  </div>
                  <div className="text-[10.5px] text-slate-500 truncate">
                    {activeStudent.phone || '-'} · {activeStudent.email || '-'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {activeStudent.phone && (
                  <a
                    href={`tel:${activeStudent.phone}`}
                    className="p-1.5 rounded-lg border border-slate-200 text-emerald-600 hover:bg-emerald-50"
                    title="Call Student"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => navigate('communication', activeStudent.id)}
                  className="p-1.5 rounded-lg border border-slate-200 text-[#087cf5] hover:bg-blue-50 cursor-pointer"
                  title="Communications"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </button>
                {activeStudent.email && (
                  <a
                    href={`mailto:${activeStudent.email}`}
                    className="p-1.5 rounded-lg border border-slate-200 text-violet-600 hover:bg-violet-50"
                    title="Send Email"
                  >
                    <Mail className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Pipeline Stage Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                <span className="text-slate-400">Pipeline Stage</span>
                <span className="text-[#087cf5]">{activeStudent.currentStage}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#087cf5] transition-all"
                  style={{ width: `${activePercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[9.5px]">
                {PIPELINE_STEPS.map((step) => {
                  const isCurrentOrDone = activeStage >= step.num;
                  const isExact = activeStage === step.num;
                  return (
                    <span
                      key={step.num}
                      className={
                        isExact
                          ? 'font-bold text-[#087cf5]'
                          : isCurrentOrDone
                          ? 'font-semibold text-slate-600'
                          : 'text-slate-400'
                      }
                    >
                      {step.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Profile Detail Tabs */}
            <div className="flex items-center gap-3 border-b border-slate-200 text-[11.5px] overflow-x-auto">
              {[
                { id: 'summary', label: 'Summary' },
                { id: 'academics', label: 'Academics & Test' },
                { id: 'documents', label: 'Documents' },
                { id: 'universities', label: 'Universities' },
                { id: 'notes', label: 'Notes' },
              ].map((t) => {
                const active = profileTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProfileTab(t.id as ProfileTabId)}
                    className={`pb-2 whitespace-nowrap font-semibold border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#087cf5] text-[#087cf5]'
                        : 'border-transparent text-slate-500 hover:text-[#101d37]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Contents */}
            {profileTab === 'summary' && (
              <div className="space-y-3">
                {/* Target Study Plan Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Target Study Plan
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[9.5px] font-bold text-[#101d37] uppercase">
                      {activeStudent.courseLevel || 'UpGrad Program'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] text-slate-400">Destination</div>
                      <div className="font-bold text-[#101d37]">{activeStudent.country || '-'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Intake / Budget</div>
                      <div className="font-bold text-[#101d37]">
                        {activeStudent.intake}
                        {activeStudent.budget && activeStudent.budget !== '-'
                          ? ` · ${activeStudent.budget}`
                          : ''}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400">Program</div>
                    <div className="font-bold text-[#101d37]">
                      {activeStudent.preferredCourse || '-'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">Graduation</span>
                      <span className="text-[11px] font-bold text-[#087cf5] truncate">
                        {activeStudent.academic.cgpa || '-'}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">English Test</span>
                      <span className="text-[11px] font-bold text-emerald-700 truncate">
                        {activeStudent.academic.englishTest || '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Section Jump */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quick Section Jump
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                    {[
                      { label: 'Documentation', route: 'documentation' },
                      { label: 'Shortlisting', route: 'shortlisting' },
                      { label: 'Approval', route: 'student-approval' },
                      { label: 'Submit Apps', route: 'applications' },
                    ].map((sec) => (
                      <button
                        key={sec.route}
                        type="button"
                        onClick={() => navigate(sec.route, activeStudent.id)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-[#101d37] cursor-pointer"
                      >
                        <span>{sec.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Follow-up Box */}
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 flex items-start gap-2 text-[11px]">
                  <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-bold text-amber-900">
                      Follow-up:{' '}
                      {activeStudent.nextFollowUp && activeStudent.nextFollowUp !== '-'
                        ? activeStudent.nextFollowUp
                        : 'Pending Schedule'}
                    </div>
                    <div className="text-amber-800 truncate">
                      {activeStudent.rawProfile?.documentation_notes ||
                        `Counsellor: ${activeStudent.counsellor}`}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {profileTab === 'academics' && (
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-[#101d37]">Academic Background</div>
                  <div>
                    <span className="text-slate-500">Degree:</span>{' '}
                    <strong>{activeStudent.academic.highestQualification}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">University:</span>{' '}
                    <strong>{activeStudent.academic.university}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Score / CGPA:</span>{' '}
                    <strong>{activeStudent.academic.cgpa}</strong> · Year:{' '}
                    {activeStudent.academic.passingYear}
                  </div>
                  <div>
                    <span className="text-slate-500">12th / 10th:</span>{' '}
                    {rawAcademic.twelfth_percentage || '-'} / {rawAcademic.tenth_percentage || '-'}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-bold text-[#101d37]">Test Scores ({rawTests.length})</div>
                  {rawTests.length > 0 ? (
                    rawTests.map((t: any, i: number) => (
                      <div key={t.id || i} className="flex justify-between">
                        <span>{t.test_type}</span>
                        <strong>{t.overall_score || '-'}</strong>
                      </div>
                    ))
                  ) : (
                    <div className="text-slate-400">English Test: {activeStudent.academic.englishTest}</div>
                  )}
                </div>
              </div>
            )}

            {profileTab === 'documents' && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {activeStudent.documents.length > 0 ? (
                  activeStudent.documents.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200/80"
                    >
                      <span className="font-medium text-[#101d37] truncate">{doc.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold shrink-0">
                        {doc.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-slate-400">
                    No student checklist documents uploaded yet.
                  </div>
                )}
              </div>
            )}

            {profileTab === 'universities' && (
              <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                {rawShortlists.length > 0 ? (
                  rawShortlists.map((u: any, idx: number) => (
                    <div
                      key={u.id || idx}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#101d37] truncate">{u.university_name}</div>
                        <div className="text-[10.5px] text-slate-500 truncate">{u.course_name}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold shrink-0">
                        {u.status || 'Shortlisted'}
                      </span>
                    </div>
                  ))
                ) : activeStudent.applications.length > 0 ? (
                  activeStudent.applications.map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#101d37] truncate">{a.university}</div>
                        <div className="text-[10.5px] text-slate-500 truncate">{a.program}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold shrink-0">
                        {a.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-slate-400">
                    No shortlisted universities or applications yet.
                  </div>
                )}
              </div>
            )}

            {profileTab === 'notes' && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {activeStudent.timeline.length > 0 ? (
                  activeStudent.timeline.slice(0, 6).map((t, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="font-semibold text-[#101d37]">{t.text}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {t.time} · {t.team}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-slate-400">
                    No timeline notes recorded yet.
                  </div>
                )}
              </div>
            )}

            {/* Bottom Primary CTA & Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenStudentAtStage(activeStudent)}
                className="w-full py-2.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <CheckSquare className="w-4 h-4" />
                <span>{getPrimaryActionLabel(activeStudent)}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => navigate('tasks', activeStudent.id)}
                  className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>Schedule Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeStudent.email) {
                      window.location.href = `mailto:${activeStudent.email}`;
                    } else {
                      navigate('communication', activeStudent.id);
                    }
                  }}
                  className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  <span>Send Email</span>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
        {rightBottom}
      </div>
    </div>
  );
};
