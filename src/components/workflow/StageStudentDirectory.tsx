import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Search,
  Users,
} from 'lucide-react';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { PipelineStage, Student } from '../../types/crm';

interface StageStudentDirectoryProps {
  stageNumber: number;
  stageId:
    | 'students'
    | 'documentation'
    | 'shortlisting'
    | 'student-approval'
    | 'applications'
    | 'offer-letters'
    | 'final-university';
  title: string;
  subtitle: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  onSelectStudent: (student: Student) => void;
  headerAction?: React.ReactNode;
}

const STAGE_ORDER: PipelineStage[] = [
  'registered',
  'counselling',
  'enrolled',
  'documentation',
  'shortlisting',
  'student_approval',
  'application',
  'offer_received',
  'final_university',
  'scholarship',
  'pre_enrolment',
  'dov_cimea',
  'visa_process',
  'pre_departure',
  'completed',
];

const STAGE_KEY_BY_ROUTE: Record<StageStudentDirectoryProps['stageId'], PipelineStage> = {
  students: 'registered',
  documentation: 'documentation',
  shortlisting: 'shortlisting',
  'student-approval': 'student_approval',
  applications: 'application',
  'offer-letters': 'offer_received',
  'final-university': 'final_university',
};

const PIPELINE_STEPS: { id: StageStudentDirectoryProps['stageId']; num: string; label: string }[] = [
  { id: 'students', num: '01', label: 'My Students' },
  { id: 'documentation', num: '02', label: 'Documentation' },
  { id: 'shortlisting', num: '03', label: 'Shortlisting' },
  { id: 'student-approval', num: '04', label: 'Approval' },
  { id: 'applications', num: '05', label: 'Applications' },
  { id: 'offer-letters', num: '06', label: 'Offer Letters' },
  { id: 'final-university', num: '07', label: 'Final University' },
];

const STAGE_BADGE_MAP: Record<PipelineStage, { label: string; cls: string }> = {
  registered: { label: '01 · Registered', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  counselling: { label: '01 · Counselling', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  enrolled: { label: '01 · Enrolled', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  documentation: { label: '02 · Documentation', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  shortlisting: { label: '03 · Shortlisting', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  student_approval: { label: '04 · Student Approval', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  application: { label: '05 · Applications', cls: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  offer_received: { label: '06 · Offer Received', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  final_university: { label: '07 · Final University', cls: 'bg-blue-50 text-blue-800 border-blue-300' },
  scholarship: { label: '08 · Scholarship', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  pre_enrolment: { label: '09 · Pre-Enrolment', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  dov_cimea: { label: '10 · DoV / CIMEA', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  visa_process: { label: '11 · Visa Process', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  pre_departure: { label: '12 · Pre-Departure', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  completed: { label: 'Completed Abroad', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
};

export const StageStudentDirectory: React.FC<StageStudentDirectoryProps> = ({
  stageNumber,
  stageId,
  title,
  subtitle,
  icon: Icon,
  iconColor,
  iconBg,
  onSelectStudent,
  headerAction,
}) => {
  const { students, selectedStudent, navigate } = useUpGradWorkflow();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'current' | 'completed'>('all');

  const targetStageKey = STAGE_KEY_BY_ROUTE[stageId];
  const targetStageIdx = STAGE_ORDER.indexOf(targetStageKey);

  const isInThisStage = (s: Student) => {
    if (stageId === 'students') {
      return ['registered', 'counselling', 'enrolled'].includes(s.stage);
    }
    return s.stage === targetStageKey;
  };

  const isPastThisStage = (s: Student) => {
    const idx = STAGE_ORDER.indexOf(s.stage);
    if (stageId === 'students') {
      return idx > STAGE_ORDER.indexOf('enrolled');
    }
    return idx > targetStageIdx;
  };

  const counts = useMemo(() => {
    return {
      all: students.length,
      current: students.filter(isInThisStage).length,
      completed: students.filter(isPastThisStage).length,
    };
  }, [students, stageId]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (filterMode === 'current' && !isInThisStage(s)) return false;
      if (filterMode === 'completed' && !isPastThisStage(s)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.leadId.toLowerCase().includes(q) ||
          s.mobile.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.countryInterest.toLowerCase().includes(q) ||
          s.courseInterest.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, filterMode, searchQuery, stageId]);

  const getStageSummary = (s: Student): { primary: string; secondary: string; pillCls: string } => {
    if (stageId === 'students') {
      return {
        primary: `${s.graduationDegree || 'Academic Profile'}`,
        secondary: `${s.testType || 'English'}: ${s.overallBand || 'Pending'}`,
        pillCls: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    }
    if (stageId === 'documentation') {
      const total = s.documents?.length || 0;
      const approved = s.documents?.filter((d) => d.status === 'Approved').length || 0;
      return {
        primary: `${approved}/${total} Docs Approved`,
        secondary: approved === total && total > 0 ? 'Ready for Shortlisting' : 'Verification Pending',
        pillCls:
          approved === total && total > 0
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-purple-50 text-purple-700 border-purple-200',
      };
    }
    if (stageId === 'shortlisting') {
      const count = s.shortlistedUniversities?.length || 0;
      return {
        primary: `${count} Shortlisted`,
        secondary: count > 0 ? s.shortlistedUniversities[0].name : 'No university shortlisted',
        pillCls: count > 0 ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-600 border-slate-200',
      };
    }
    if (stageId === 'student-approval') {
      const approvedCount = s.approvedUniversities?.length || 0;
      return {
        primary: approvedCount > 0 ? `${approvedCount} Approved` : s.studentApprovalStatus || 'Pending Review',
        secondary: s.studentApprovalDate ? `Approved ${s.studentApprovalDate}` : 'Awaiting student consent',
        pillCls:
          approvedCount > 0
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-amber-50 text-amber-700 border-amber-200',
      };
    }
    if (stageId === 'applications') {
      const appCount = s.applications?.length || 0;
      const offers = s.applications?.filter((a) => a.currentStep === 6).length || 0;
      return {
        primary: `${appCount} Application${appCount === 1 ? '' : 's'}`,
        secondary: offers > 0 ? `${offers} Offer Issued` : appCount > 0 ? s.applications[0].status : 'No applications yet',
        pillCls: appCount > 0 ? 'bg-cyan-50 text-cyan-700 border-cyan-200' : 'bg-slate-100 text-slate-600 border-slate-200',
      };
    }
    if (stageId === 'offer-letters') {
      const offersCount = s.offerLetters?.length || 0;
      const accepted = s.offerLetters?.filter((o) => o.status === 'Accepted').length || 0;
      return {
        primary: `${offersCount} Offer Letter${offersCount === 1 ? '' : 's'}`,
        secondary: accepted > 0 ? 'Offer Accepted' : offersCount > 0 ? s.offerLetters![0].universityName : 'No offers recorded',
        pillCls:
          accepted > 0
            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
            : offersCount > 0
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-slate-600 border-slate-200',
      };
    }
    // final-university
    const fc = s.finalUniversityChoice;
    return {
      primary: fc?.universityName || 'Not Confirmed Yet',
      secondary: fc ? `Deposit: ${fc.depositStatus}${fc.depositAmount ? ` (${fc.depositAmount})` : ''}` : 'Confirm final university & deposit',
      pillCls: fc ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200',
    };
  };

  return (
    <div className="p-3 sm:p-5 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-[#101d37]">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-2xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0 border border-slate-100`}>
              <Icon className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 uppercase tracking-wider">
                  Stage {String(stageNumber).padStart(2, '0')} · Select Student
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {students.length} Total Students on Disk
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">{title}</h1>
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">{headerAction}</div>
        </div>

        {/* 7-Step Core Pipeline Switcher (My Students -> Final University) */}
        <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1">
          {PIPELINE_STEPS.map((step, index) => {
            const isActive = step.id === stageId;
            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  onClick={() => navigate(step.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-[#07182c] text-white shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
                >
                  <span className={`text-[10px] font-extrabold ${isActive ? 'text-sky-300' : 'text-slate-400'}`}>
                    {step.num}
                  </span>
                  <span>{step.label}</span>
                </button>
                {index < PIPELINE_STEPS.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All Students (${counts.all})` },
            { id: 'current', label: `In This Stage (${counts.current})` },
            { id: 'completed', label: `Promoted Past (${counts.completed})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#087cf5] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student by name, ID, mobile, course..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087cf5]/20"
          />
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-extrabold text-slate-800">
              {students.length === 0 ? 'No Student Profiles Found on Disk' : 'No Matching Students'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {students.length === 0
                ? 'Register a new student to create their profile in CRMDATA and start moving through the workflow stages.'
                : 'Try switching to "All Students" or clearing your search query.'}
            </p>
            {filterMode !== 'all' && students.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setSearchQuery('');
                }}
                className="mt-2 px-4 py-2 rounded-xl bg-[#087cf5] text-white text-xs font-bold cursor-pointer"
              >
                Show All Students ({students.length})
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Student Profile</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Study Target</th>
                  <th className="py-3 px-4">Current Pipeline Stage</th>
                  <th className="py-3 px-4">Stage Progress</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st) => {
                  const stageBadge = STAGE_BADGE_MAP[st.stage] || {
                    label: st.statusText || st.stage,
                    cls: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  const stageSummary = getStageSummary(st);
                  const isPreviouslySelected = selectedStudent?.id === st.id;

                  return (
                    <tr
                      key={st.id}
                      onClick={() => onSelectStudent(st)}
                      className={`hover:bg-blue-50/40 transition-colors cursor-pointer group ${
                        isPreviouslySelected ? 'bg-blue-50/25' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={st.avatar || '/avatars/rahul.png'}
                            alt={st.name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-extrabold text-slate-900 group-hover:text-[#087cf5] text-[13px] leading-tight flex items-center gap-1.5">
                              <span>{st.name}</span>
                              {isPastThisStage(st) && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {st.leadId}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{st.mobile}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {st.email || '—'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-[#087cf5] shrink-0" />
                          <span>{st.countryInterest || 'Not Set'}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {st.courseInterest || 'Course pending'} &bull; {st.intake || 'Intake TBD'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10.5px] font-bold border whitespace-nowrap ${stageBadge.cls}`}
                        >
                          {stageBadge.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold border ${stageSummary.pillCls}`}
                        >
                          {stageSummary.primary}
                        </span>
                        <div className="text-[10.5px] text-slate-500 mt-0.5 truncate max-w-[190px]">
                          {stageSummary.secondary}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStudent(st);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#087cf5] hover:bg-[#066ee0] text-white text-[11.5px] font-bold shadow-xs transition-all cursor-pointer"
                        >
                          <span>Open Profile</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
