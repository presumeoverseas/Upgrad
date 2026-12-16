import React, { useMemo } from 'react';
import {
  Activity,
  Award,
  Calendar,
  FileCheck2,
  FileText,
  Globe,
  GraduationCap,
  Plane,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { DocsStudentRecord } from '../../services/presumeApi';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { countryFlag } from '../../utils/docsHelpers';
import { DashboardStudentsPanel } from './DashboardStudentsPanel';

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

export const DocsDashboardView: React.FC = () => {
  const { students: allStudents, loading, error, setSelectedStudentId, refreshProfiles } = useDocsPortal();
  const { navigate } = useUpGradWorkflow();

  const students = useMemo(() => allStudents, [allStudents]);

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
    const totalTeamMembers = 0; // Connected once upGrad team accounts are linked
    const totalEnrolled = students.filter((st) => st.isEnrolled || stageNum(st) >= 1).length;
    const shortlistedStudents = students.filter(
      (st) => (st.rawProfile?.shortlists || []).length > 0 || stageNum(st) === 2
    ).length;
    const offerLetterReceived = students.filter(
      (st) =>
        (st.offers || []).length > 0 ||
        (st.applications || []).some((a) => /offer|accept/i.test(a.status || '')) ||
        stageNum(st) === 6
    ).length;
    const scholarshipSubmissions = students.filter((st) => {
      const s = st.rawProfile?.scholarship;
      return (
        Boolean(s && (s.status || s.scholarship_name || s.application_deadline)) ||
        stageNum(st) === 8
      );
    }).length;
    const preEnrollmentsSubmitted = students.filter((st) => {
      const pe = st.rawProfile?.pre_enrolment;
      return (
        Boolean(
          pe &&
            (pe.status ||
              pe.universitaly_summary_code ||
              pe.university_validation_status)
        ) || stageNum(st) === 9
      );
    }).length;
    const visaFilling = students.filter((st) => {
      const v = st.rawProfile?.visa;
      return (
        Boolean(v && (v.decision || v.vfs_reference_no || v.vfs_center || v.appointment_date)) ||
        stageNum(st) === 11
      );
    }).length;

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
      total: students.length,
      totalTeamMembers,
      totalEnrolled,
      shortlistedStudents,
      offerLetterReceived,
      scholarshipSubmissions,
      preEnrollmentsSubmitted,
      visaFilling,
      docs: totals,
      docsPercent: totals.expected
        ? Math.min(100, Math.round((totals.approved / totals.expected) * 100))
        : 0,
      studentsWithNoDocs: students.filter((st) => (st.documents || []).length === 0).length,
      studentsWithPendingDocs: students.filter((st) => docSummary(st).pending > 0).length,
    };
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

  const kpis = [
    {
      label: 'Total Team Member',
      value: metric.totalTeamMembers,
      icon: Users,
      iconTone: 'bg-[#eef4ff] text-[#2563eb]',
      hintTone: 'text-[#2563eb]',
      valueTone: 'text-[#101d37]',
      borderTone: 'border-slate-200 hover:border-blue-400',
      hint: 'Connect later',
      route: 'settings',
    },
    {
      label: 'Total Enrolled Students',
      value: metric.totalEnrolled,
      icon: UserCheck,
      iconTone: 'bg-emerald-50 text-emerald-600',
      hintTone: 'text-emerald-600',
      valueTone: 'text-[#101d37]',
      borderTone: 'border-slate-200 hover:border-emerald-300',
      hint: '↑ Active pipeline',
      route: 'students',
    },
    {
      label: 'Shortlisted Students',
      value: metric.shortlistedStudents,
      icon: GraduationCap,
      iconTone: 'bg-amber-50 text-amber-600',
      hintTone: 'text-amber-600',
      valueTone: 'text-[#101d37]',
      borderTone: 'border-slate-200 hover:border-amber-300',
      hint: 'Enrolled & picked',
      route: 'shortlisting',
    },
    {
      label: 'Offer Letter Received',
      value: metric.offerLetterReceived,
      icon: Award,
      iconTone: 'bg-emerald-50 text-emerald-600',
      hintTone: 'text-emerald-600',
      valueTone: 'text-emerald-600',
      borderTone: 'border-slate-200 hover:border-emerald-300',
      hint: 'Offers Won',
      route: 'offer-letters',
    },
    {
      label: 'Scholarship Submissions',
      value: metric.scholarshipSubmissions,
      icon: Sparkles,
      iconTone: 'bg-rose-50 text-rose-500',
      hintTone: 'text-rose-500',
      valueTone: 'text-[#101d37]',
      borderTone: 'border-slate-200 hover:border-rose-300',
      hint: 'Aid Dossiers',
      route: 'scholarship',
    },
    {
      label: 'Pre-Enrollments Submitted',
      value: metric.preEnrollmentsSubmitted,
      icon: FileText,
      iconTone: 'bg-purple-50 text-purple-600',
      hintTone: 'text-purple-600',
      valueTone: 'text-[#101d37]',
      borderTone: 'border-slate-200 hover:border-purple-300',
      hint: 'Universitaly',
      route: 'pre-enrolment',
    },
    {
      label: 'Visa Filling',
      value: metric.visaFilling,
      icon: Plane,
      iconTone: 'bg-cyan-50 text-cyan-600',
      hintTone: 'text-cyan-600',
      valueTone: 'text-[#101d37]',
      borderTone: 'border-slate-200 hover:border-cyan-300',
      hint: 'Active Filing',
      route: 'visa-process',
    },
  ];

  if (loading && allStudents.length === 0) {
    return (
      <div className="p-4 sm:p-6 w-full min-w-0">
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center text-slate-500">
          <FileCheck2 className="w-7 h-7 mx-auto mb-2 text-violet-500 animate-pulse" />
          <p className="text-sm font-semibold text-[#101d37]">Loading upGrad student profiles…</p>
          <p className="text-xs mt-1">Syncing directly from PresumeData student_profile databases.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3.5 select-none">
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5 text-xs text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => void refreshProfiles()} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-[repeat(auto-fit,minmax(145px,1fr))] gap-2.5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.route)}
              className={`text-left rounded-[12px] border bg-white px-3 py-2.5 shadow-xs transition-all hover:shadow-sm cursor-pointer min-w-0 ${kpi.borderTone}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 ${kpi.iconTone}`}
                >
                  <Icon className="w-[17px] h-[17px]" strokeWidth={1.9} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`text-[18px] font-extrabold leading-none ${kpi.valueTone}`}>
                    {kpi.value}
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-500 mt-1 leading-tight truncate" title={kpi.label}>
                    {kpi.label}
                  </div>
                  <div className={`text-[10px] font-bold mt-0.5 truncate ${kpi.hintTone}`}>
                    {kpi.hint}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Unified 12-Col Dashboard Grid (Students List + Cards flush underneath) */}
      <DashboardStudentsPanel
        students={students}
        onOpenStudentAtStage={openStudentAtStage}
        leftBottom={
          <>
            {/* Document health + countries */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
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
          </>
        }
        rightBottom={
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3.5">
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
                  { label: 'Total Students', route: 'students', icon: Users },
                  { label: 'Enrolled Students', route: 'enrolled-students', icon: UserCheck },
                  { label: 'Shortlisting', route: 'shortlisting', icon: GraduationCap },
                  { label: 'Shortlisting Approval', route: 'student-approval', icon: UserCheck },
                  { label: 'Documentation', route: 'documentation', icon: FileCheck2 },
                  { label: 'Submit Applications', route: 'applications', icon: Send },
                  { label: 'Applications Progress', route: 'applications-progress', icon: TrendingUp },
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
          </>
        }
      />
    </div>
  );
};
