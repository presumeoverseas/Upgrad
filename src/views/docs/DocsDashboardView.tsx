import React, { useMemo } from 'react';
import {
  Activity,
  AlertCircle,
  Award,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  Globe,
  GraduationCap,
  Layers,
  PieChart,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { DocsStudentRecord } from '../../services/presumeApi';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { countryFlag } from '../../utils/docsHelpers';

const EXPECTED_DOCS = 16;

const isApprovedDoc = (status?: string) => /approv|verif/i.test(status || '');
const isPendingDoc = (status?: string) =>
  !status || /pending|re-upload|reupload|missing/i.test(status || '');

const docSummary = (student: DocsStudentRecord) => {
  const docs = Array.isArray(student.documents) ? student.documents : [];
  const approved = docs.filter((doc) => isApprovedDoc(doc.status)).length;
  const pending = Math.max(0, EXPECTED_DOCS - docs.filter((doc) => !isPendingDoc(doc.status)).length);
  const received = docs.filter((doc) => !isPendingDoc(doc.status) && !isApprovedDoc(doc.status)).length;
  return {
    approved,
    pending,
    received,
    expected: EXPECTED_DOCS,
    percent: Math.min(100, Math.round((approved / EXPECTED_DOCS) * 100)),
  };
};

const stageGroup = (student: DocsStudentRecord) => {
  const stage = Math.max(1, Number(student.stageNumber) || 1);
  if (stage >= 7) return 'Final University';
  if (stage === 6) return 'Offer Letter Received';
  if (stage === 5) return 'Application';
  if (stage === 4) return 'Documentation';
  if (stage === 3) return 'Profile Approval';
  if (stage === 2) return 'University Shortlisting';
  return 'My Students (Enrolled / Lead)';
};

const appStatusBucket = (status?: string) => {
  const value = (status || '').toLowerCase();
  if (value.includes('offer') || value.includes('accept')) return 'Offer';
  if (value.includes('submit') || value.includes('review') || value.includes('evaluat')) return 'Submitted';
  if (value.includes('draft')) return 'Draft';
  return 'Preparing';
};

export const DocsDashboardView: React.FC = () => {
  const { students: allStudents, loading, error, setSelectedStudentId, refreshProfiles } = useDocsPortal();
  const { navigate } = useUpGradWorkflow();

  const students = useMemo(
    () => allStudents.filter((st) => Math.max(1, Number(st.stageNumber) || 1) <= 7),
    [allStudents]
  );

  const completedStudents = useMemo(
    () => allStudents.filter((st) => Math.max(1, Number(st.stageNumber) || 1) >= 5 && Math.max(1, Number(st.stageNumber) || 1) <= 7),
    [allStudents]
  );

  const openStudentAtStage = (student: DocsStudentRecord) => {
    const id = student.studentId || student.id;
    setSelectedStudentId(id);
    const stage = Math.max(1, Number(student.stageNumber) || 1);
    if (stage >= 7) navigate('final-university', student.id);
    else if (stage === 6) navigate('offer-letters', student.id);
    else if (stage === 5) navigate('applications', student.id);
    else if (stage === 4) navigate('documentation', student.id);
    else if (stage === 3) navigate('student-approval', student.id);
    else if (stage === 2) navigate('shortlisting', student.id);
    else navigate('students', student.id);
  };

  const metric = useMemo(() => {
    const stageNum = (st: DocsStudentRecord) => Math.max(1, Number(st.stageNumber) || 1);
    const total = students.length;
    const inEnrolled = students.filter((st) => stageNum(st) === 1).length;
    const inShortlisting = students.filter((st) => stageNum(st) === 2).length;
    const inApproval = students.filter((st) => stageNum(st) === 3).length;
    const inDocumentation = students.filter((st) => stageNum(st) === 4).length;
    const inApplications = students.filter((st) => stageNum(st) === 5).length;
    const inOfferLetters = students.filter((st) => stageNum(st) === 6).length;
    const inFinalUniversity = students.filter((st) => stageNum(st) === 7).length;
    const documentationCompleted = completedStudents.length;
    const withApplications = completedStudents.filter((st) => (st.applications || []).length > 0).length;
    const withOffers = completedStudents.filter((st) => (st.offers || []).length > 0).length;

    const docs = students.map(docSummary);
    const totals = docs.reduce(
      (acc, item) => ({
        approved: acc.approved + item.approved,
        received: acc.received + item.received,
        pending: acc.pending + item.pending,
        expected: acc.expected + item.expected,
      }),
      { approved: 0, received: 0, pending: 0, expected: 0 }
    );

    return {
      total,
      inEnrolled,
      inShortlisting,
      inApproval,
      inDocumentation,
      inApplications,
      inOfferLetters,
      inFinalUniversity,
      documentationCompleted,
      withApplications,
      withOffers,
      docs: totals,
      docsPercent: totals.expected
        ? Math.min(100, Math.round((totals.approved / totals.expected) * 100))
        : 0,
      studentsWithNoDocs: students.filter((st) => (st.documents || []).length === 0).length,
      studentsWithPendingDocs: students.filter((st) => docSummary(st).pending > 0).length,
    };
  }, [students, completedStudents]);

  const pipeline = useMemo(() => {
    const groups = [
      { label: 'My Students (Enrolled / Lead)', color: 'bg-slate-500', soft: 'bg-slate-50 text-slate-700 border-slate-200' },
      { label: 'University Shortlisting', color: 'bg-amber-500', soft: 'bg-amber-50 text-amber-700 border-amber-200' },
      { label: 'Profile Approval', color: 'bg-indigo-500', soft: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
      { label: 'Documentation', color: 'bg-violet-500', soft: 'bg-violet-50 text-violet-700 border-violet-200' },
      { label: 'Application', color: 'bg-blue-500', soft: 'bg-blue-50 text-[#087cf5] border-blue-200' },
      { label: 'Offer Letter Received', color: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      { label: 'Final University', color: 'bg-purple-500', soft: 'bg-purple-50 text-purple-700 border-purple-200' },
    ];
    const counts = groups.map((group) => ({
      ...group,
      count: students.filter((st) => stageGroup(st) === group.label).length,
    }));
    const max = Math.max(1, ...counts.map((item) => item.count));
    return { counts, max };
  }, [students]);

  const countries = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach((st) => {
      const key = st.country || 'Not specified';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count);
  }, [students]);

  const intakes = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach((st) => {
      const key = st.intake || 'Not specified';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([intake, count]) => ({ intake, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [students]);

  const applicationBuckets = useMemo(() => {
    const buckets = { 'No Applications': 0, Draft: 0, Submitted: 0, Preparing: 0, Offer: 0 };
    completedStudents.forEach((st) => {
      const apps = st.applications || [];
      if (apps.length === 0) {
        buckets['No Applications'] += 1;
        return;
      }
      apps.forEach((app) => {
        const bucket = appStatusBucket(app.status);
        buckets[bucket as keyof typeof buckets] += 1;
      });
    });
    return buckets;
  }, [completedStudents]);

  const attention = useMemo(() => {
    const pendingDocs = students
      .filter((st) => st.stageNumber === 4)
      .map((st) => ({ student: st, docs: docSummary(st) }))
      .filter((item) => item.docs.pending > 0)
      .sort((a, b) => b.docs.pending - a.docs.pending)
      .slice(0, 4);

    const shortlistPending = students.filter((st) => (st.stageNumber || 1) === 2).slice(0, 4);
    const readyForApplications = students
      .filter((st) => st.stageNumber === 5 && (st.applications || []).length === 0)
      .slice(0, 3);

    return { pendingDocs, shortlistPending, readyForApplications };
  }, [students]);

  const activities = useMemo(() => {
    const rows: Array<{ student: string; text: string; time: string; team: string; color: string }> = [];
    students.forEach((st) => {
      (st.timeline || []).forEach((item) => {
        rows.push({
          student: st.name,
          text: item.text,
          time: item.time,
          team: item.team,
          color: item.dotColor || 'bg-violet-500',
        });
      });
    });
    return rows.slice(0, 8);
  }, [students]);

  const counsellors = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach((st) => {
      const key = st.counsellor || 'Unassigned';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [students]);

  const completionConversions = [
    {
      label: 'Shortlist → Documentation',
      value: metric.total
        ? Math.round(((metric.inDocumentation + metric.documentationCompleted) / metric.total) * 100)
        : 0,
      color: 'bg-violet-500',
    },
    {
      label: 'Documentation → Applications',
      value: metric.total
        ? Math.round((metric.withApplications / Math.max(1, metric.documentationCompleted)) * 100)
        : 0,
      color: 'bg-blue-500',
    },
    {
      label: 'Applications → Offers',
      value: metric.withApplications ? Math.round((metric.withOffers / metric.withApplications) * 100) : 0,
      color: 'bg-emerald-500',
    },
  ];

  const kpis = [
    {
      label: 'upGrad Profiles',
      value: metric.total,
      icon: Users,
      tone: 'bg-violet-50 text-violet-700 border-violet-200',
      hint: 'Registered for upGrad (Stages 1–7)',
    },
    {
      label: 'Shortlist & Approval',
      value: metric.inShortlisting + metric.inApproval,
      icon: GraduationCap,
      tone: 'bg-amber-50 text-amber-700 border-amber-200',
      hint: 'Awaiting shortlist or profile approval',
    },
    {
      label: 'In Documentation',
      value: metric.inDocumentation,
      icon: FileCheck2,
      tone: 'bg-blue-50 text-[#087cf5] border-blue-200',
      hint: 'Dossiers being verified',
    },
    {
      label: 'Application Stage',
      value: metric.inApplications,
      icon: Send,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      hint: 'University filings in progress',
    },
    {
      label: 'Offer Letters',
      value: metric.inOfferLetters,
      icon: Award,
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      hint: 'At offer review stage',
    },
    {
      label: 'Final University',
      value: metric.inFinalUniversity,
      icon: Building2,
      tone: 'bg-purple-50 text-purple-700 border-purple-200',
      hint: 'At final choice confirmation',
    },
  ];

  if (loading && allStudents.length === 0) {
    return (
      <div className="p-4 sm:p-6 max-w-[1536px] mx-auto">
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center text-slate-500">
          <FileCheck2 className="w-7 h-7 mx-auto mb-2 text-violet-500 animate-pulse" />
          <p className="text-sm font-semibold text-[#101d37]">Loading upGrad student profiles…</p>
          <p className="text-xs mt-1">Syncing directly from PresumeData student_profile databases.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3.5 select-none">
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5 text-xs text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => void refreshProfiles()} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      {/* Hero */}
      <div className="relative overflow-hidden bg-white border border-violet-200 rounded-xl p-4 sm:p-5 shadow-xs">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-600 via-purple-500 to-indigo-600" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-violet-100 border border-violet-200 text-violet-700 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold leading-tight text-[#101d37]">
                  Document &amp; Application Command Center
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  upGrad
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                Overview of student enrollment, university shortlisting, profile approval, documentation, applications, offers, and final university placements.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-[10.5px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date().toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span className="w-1 h-1 rounded-full bg-slate-300" />
                <span>{metric.docsPercent}% document completion across upGrad students</span>
                <span className="w-1 h-1 rounded-full bg-slate-300" />
                <span className="text-violet-700 font-semibold">
                  {metric.studentsWithPendingDocs} students need document follow-up
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
            {[
              { label: 'My Students', value: metric.inEnrolled, route: 'students' },
              { label: 'Shortlist', value: metric.inShortlisting, route: 'shortlisting' },
              { label: 'Profile Approval', value: metric.inApproval, route: 'student-approval' },
              { label: 'Applications', value: metric.inApplications, route: 'applications' },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => navigate(item.route)}
                className="bg-violet-50/70 hover:bg-violet-100 border border-violet-200 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer"
              >
                <span className="text-[9.5px] text-violet-700 uppercase tracking-wider block truncate">
                  {item.label}
                </span>
                <span className="text-lg font-black text-[#101d37] leading-tight">{item.value}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={`rounded-[10px] border bg-white p-3 shadow-xs ${kpi.tone}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider opacity-80 block truncate">
                    {kpi.label}
                  </span>
                  <div className="text-2xl font-black text-[#101d37] mt-1 leading-none">{kpi.value}</div>
                  <p className="text-[9.5px] opacity-70 mt-1 leading-tight">{kpi.hint}</p>
                </div>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/70 shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main analysis grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        <div className="xl:col-span-8 space-y-3">
          {/* Pipeline */}
          <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-violet-600" /> Pipeline Distribution
                </h3>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  Where every upGrad-registered student currently sits in the Presume+CRM workflow.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                {metric.total} upGrad students
              </span>
            </div>

            <div className="space-y-2.5">
              {pipeline.counts.map((group) => (
                <div key={group.label}>
                  <div className="flex items-center justify-between text-[10.5px] mb-1">
                    <span className="font-semibold text-[#101d37]">{group.label}</span>
                    <span className={`px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${group.soft}`}>
                      {group.count} student{group.count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${group.color} transition-all`}
                      style={{ width: `${Math.round((group.count / pipeline.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100">
              {completionConversions.map((item) => (
                <div key={item.label} className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <div className="flex items-center justify-between text-[9.5px] text-slate-500 font-semibold uppercase tracking-wider">
                    <span>{item.label}</span>
                    <TrendingUp className="w-3 h-3 text-slate-400" />
                  </div>
                  <div className="text-xl font-black text-[#101d37] mt-1">{item.value}%</div>
                  <div className="h-1.5 rounded-full bg-white border border-slate-200 mt-1 overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Document health + countries */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-violet-600" /> Document Health
                </h3>
                <button
                  onClick={() => navigate('documentation')}
                  className="text-[10px] font-semibold text-violet-700 hover:underline cursor-pointer"
                >
                  Open queue
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative w-[92px] h-[92px] shrink-0">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="#8b5cf6"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={`${(metric.docsPercent / 100) * 314} 314`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-black text-[#101d37]">{metric.docsPercent}%</span>
                    <span className="text-[8.5px] text-slate-500 uppercase tracking-wider">approved</span>
                  </div>
                </div>
                <div className="flex-1 space-y-1.5 text-[10.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Approved
                    </span>
                    <span className="font-bold text-[#101d37]">{metric.docs.approved}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Received
                    </span>
                    <span className="font-bold text-[#101d37]">{metric.docs.received}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400" /> Pending
                    </span>
                    <span className="font-bold text-rose-600">{metric.docs.pending}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1.5">
                    <span className="text-slate-500">Students with no uploads</span>
                    <span className="font-bold text-[#101d37]">{metric.studentsWithNoDocs}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-violet-600" /> Destination Mix
                </h3>
                <span className="text-[10px] text-slate-500">{countries.length} countries</span>
              </div>
              <div className="space-y-2">
                {countries.slice(0, 6).map((item) => (
                  <div key={item.country}>
                    <div className="flex items-center justify-between text-[10.5px] mb-1">
                      <span className="font-semibold text-[#101d37] flex items-center gap-1.5">
                        <span>{countryFlag(item.country)}</span> {item.country}
                      </span>
                      <span className="text-slate-500 font-semibold">{item.count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                        style={{ width: `${Math.round((item.count / Math.max(1, metric.total)) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
                {countries.length === 0 && (
                  <p className="text-[11px] text-slate-400 text-center py-4">No countries recorded yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Recent activity */}
          <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-violet-600" /> Recent Activity
              </h3>
            </div>
            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
              {activities.map((item, index) => (
                <div key={index} className="flex items-start gap-2.5 py-1.5 border-b border-slate-50 last:border-0">
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${item.color}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-[#101d37] leading-snug">
                      <span className="font-bold">{item.student}</span> — {item.text}
                    </div>
                    <div className="text-[9.5px] text-slate-400 mt-0.5">
                      {item.time} · {item.team}
                    </div>
                  </div>
                </div>
              ))}
              {activities.length === 0 && (
                <p className="text-[11px] text-slate-400 text-center py-6">
                  Activity will appear here as upGrad students move through Presume+CRM.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="xl:col-span-4 space-y-3">
          <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-500" /> Action Center
              </h3>
              <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                {attention.pendingDocs.length + attention.shortlistPending.length + attention.readyForApplications.length} items
              </span>
            </div>

            <div className="space-y-2">
              {attention.pendingDocs.map(({ student, docs }) => (
                <div key={student.id} className="rounded-lg border border-rose-100 bg-rose-50/50 p-2.5">
                  <div className="flex items-center gap-2">
                    <StudentAvatar
                      name={student.name}
                      src={student.avatar}
                      className="w-7 h-7 rounded-full border border-white shrink-0 text-[9px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-[#101d37] truncate">{student.name}</div>
                      <div className="text-[9.5px] text-rose-700">{docs.pending} pending documents</div>
                    </div>
                    <button
                      onClick={() => openStudentAtStage(student)}
                      className="px-2 py-1 rounded bg-white border border-rose-200 text-rose-600 text-[9.5px] font-bold hover:bg-rose-100 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}

              {attention.shortlistPending.length > 0 && (
                <button
                  onClick={() => navigate('shortlisting')}
                  className="w-full rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 text-left hover:bg-amber-50 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#101d37] flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-amber-600" /> Shortlist in progress
                    </span>
                    <span className="text-[10px] font-bold text-amber-700">{attention.shortlistPending.length}</span>
                  </div>
                  <div className="text-[9.5px] text-amber-700 mt-0.5">
                    {attention.shortlistPending.map((st) => st.name).slice(0, 2).join(', ')}
                    {attention.shortlistPending.length > 2 ? '…' : ''}
                  </div>
                </button>
              )}

              {attention.readyForApplications.length > 0 && (
                <button
                  onClick={() => navigate('applications')}
                  className="w-full rounded-lg border border-blue-200 bg-blue-50/60 p-2.5 text-left hover:bg-blue-50 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#101d37] flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5 text-[#087cf5]" /> In application stage
                    </span>
                    <span className="text-[10px] font-bold text-[#087cf5]">
                      {attention.readyForApplications.length}
                    </span>
                  </div>
                </button>
              )}

              {attention.pendingDocs.length === 0 &&
                attention.shortlistPending.length === 0 &&
                attention.readyForApplications.length === 0 && (
                  <div className="py-6 text-center text-[11px] text-emerald-700">
                    <CheckCircle2 className="w-6 h-6 mx-auto mb-1 text-emerald-500" />
                    Nothing urgent right now.
                  </div>
                )}
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-violet-600" /> Application Outcomes
              </h3>
              <button
                onClick={() => navigate('applications')}
                className="text-[10px] font-semibold text-violet-700 hover:underline cursor-pointer"
              >
                Open
              </button>
            </div>
            <div className="space-y-2">
              {[
                { label: 'No Applications', value: applicationBuckets['No Applications'], color: 'bg-slate-400' },
                { label: 'Draft', value: applicationBuckets.Draft, color: 'bg-amber-500' },
                { label: 'Preparing', value: applicationBuckets.Preparing, color: 'bg-indigo-400' },
                { label: 'Submitted / Review', value: applicationBuckets.Submitted, color: 'bg-blue-500' },
                { label: 'Offer', value: applicationBuckets.Offer, color: 'bg-emerald-500' },
              ].map((item) => {
                const totalApps = Object.values(applicationBuckets).reduce((a, b) => a + b, 0) || 1;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-[10.5px] mb-1">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${item.color}`} /> {item.label}
                      </span>
                      <span className="font-bold text-[#101d37]">{item.value}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${Math.round((item.value / totalApps) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
            <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
              <h3 className="text-[12.5px] font-bold text-[#101d37] flex items-center gap-1.5 mb-2">
                <Calendar className="w-4 h-4 text-violet-600" /> Intake Mix
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {intakes.map((item) => (
                  <span
                    key={item.intake}
                    className="px-2 py-1 rounded-lg bg-violet-50 border border-violet-200 text-[10px] font-semibold text-violet-700"
                  >
                    {item.intake} · {item.count}
                  </span>
                ))}
                {intakes.length === 0 && <span className="text-[11px] text-slate-400">No intake data.</span>}
              </div>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
              <h3 className="text-[12.5px] font-bold text-[#101d37] flex items-center gap-1.5 mb-2">
                <UserCheck className="w-4 h-4 text-violet-600" /> Assigned Officers
              </h3>
              <div className="space-y-1.5">
                {counsellors.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-[9px] font-bold flex items-center justify-center shrink-0">
                      {item.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <span className="text-[10.5px] text-slate-700 truncate flex-1">{item.name}</span>
                    <span className="text-[10px] font-bold text-[#101d37]">{item.count}</span>
                  </div>
                ))}
                {counsellors.length === 0 && (
                  <p className="text-[11px] text-slate-400">No assignments yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs">
            <h3 className="text-[12.5px] font-bold text-[#101d37] flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4 text-violet-600" /> Quick Navigation
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'My Students', route: 'students', icon: Users },
                { label: 'Shortlisting', route: 'shortlisting', icon: GraduationCap },
                { label: 'Profile Approval', route: 'student-approval', icon: UserCheck },
                { label: 'Documentation', route: 'documentation', icon: FileCheck2 },
                { label: 'Applications', route: 'applications', icon: Send },
                { label: 'Offer Letters', route: 'offer-letters', icon: Award },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.route)}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-violet-200 bg-violet-50/60 hover:bg-violet-100 text-violet-800 text-[10.5px] font-semibold transition-colors cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{action.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
