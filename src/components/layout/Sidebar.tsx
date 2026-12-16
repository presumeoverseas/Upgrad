import React from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  FileCheck2,
  GraduationCap,
  CheckSquare,
  Send,
  Activity,
  Award,
  Building2,
  Sparkles,
  Monitor,
  FileText,
  Plane,
  Compass,
  History,
  MessageSquare,
  BarChart3,
  CreditCard,
  Settings,
  X,
} from 'lucide-react';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { useDocsPortal } from '../../context/DocsPortalContext';
import {
  getApplicationsProgressStatus,
  getApprovalStatus,
  getDocumentationStatus,
  getFinalUniversityStatus,
  getOfferLettersStatus,
  getShortlistingStatus,
  getSubmitApplicationsStatus,
  isStudentDropped,
} from '../common/SectionHeaderCards';

interface SidebarProps {
  onOpenRegisterModal: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const { currentRoute, navigate, tasks } = useUpGradWorkflow();
  const { students } = useDocsPortal();

  const handleNavClick = (route: Parameters<typeof navigate>[0]) => {
    navigate(route);
    onCloseMobile?.();
  };

  const stageCount = (num: number) =>
    students.filter((s) => Math.max(1, Number(s.stageNumber) || 1) === num).length;

  const enrolledStudentsCount = students.filter(
    (s) => Boolean(s.isEnrolled) && !isStudentDropped(s)
  ).length;
  const shortlistingCount = students.filter((s) => getShortlistingStatus(s) === 'done').length;
  const approvalCount = students.filter((s) => getApprovalStatus(s) === 'done').length;
  const pendingDocsCount = students.filter((s) => getDocumentationStatus(s) === 'done').length;
  const applicationsCount = students.filter((s) => getSubmitApplicationsStatus(s) === 'done').length;
  const applicationsProgressCount = students.filter(
    (s) => getApplicationsProgressStatus(s) === 'done'
  ).length;
  const offersCount = students.filter((s) => getOfferLettersStatus(s) === 'done').length;
  const finalUniCount = students.filter((s) => getFinalUniversityStatus(s) === 'done').length;

  const scholarshipCount = stageCount(8);
  const visaCount = stageCount(11);

  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  const mainLifecycleNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'students', label: 'Total Students', icon: Users, badge: students.length },
    {
      id: 'enrolled-students',
      label: 'Total Enrolled Students',
      icon: UserCheck,
      badge: enrolledStudentsCount,
    },
    { id: 'shortlisting', label: 'University Shortlisting', icon: GraduationCap, badge: shortlistingCount },
    { id: 'student-approval', label: 'Shortlisting Approval', icon: CheckSquare, badge: approvalCount },
    { id: 'documentation', label: 'Documentation', icon: FileCheck2, badge: pendingDocsCount },
    { id: 'applications', label: 'Submit Applications', icon: Send, badge: applicationsCount },
    {
      id: 'applications-progress',
      label: 'Applications Progress',
      icon: Activity,
      badge: applicationsProgressCount,
    },
    { id: 'offer-letters', label: 'Offer Letter Received', icon: Award, badge: offersCount },
    { id: 'final-university', label: 'Final University', icon: Building2, badge: finalUniCount },
    { id: 'scholarship', label: 'Scholarship', icon: Sparkles, badge: scholarshipCount },
    { id: 'pre-enrolment', label: 'Pre-Enrolment', icon: Monitor },
    { id: 'dov-cimea', label: 'DoV / CIMEA', icon: FileText },
    { id: 'visa-process', label: 'Visa Process', icon: Plane, badge: visaCount },
    { id: 'pre-departure', label: 'Pre-Departure & Arrival', icon: Compass },
  ];

  const secondaryNav = [
    { id: 'activity-history', label: 'Activity History', icon: History },
    { id: 'tasks', label: 'Tasks & Follow-ups', icon: CheckSquare, badge: pendingTasksCount },
    { id: 'communication', label: 'Communications', icon: MessageSquare },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'finance', label: 'Finance & Payments', icon: CreditCard },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] md:hidden"
          onClick={() => onCloseMobile?.()}
        />
      )}
      <aside
        className={`w-60 md:w-48 lg:w-52 xl:w-56 2xl:w-60 bg-[#07182c] text-slate-300 flex flex-col shrink-0 h-screen fixed md:sticky top-0 left-0 select-none border-r border-[#152e4d] z-50 md:z-30 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-3 lg:p-3.5 border-b border-[#132c4a] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#087cf5] to-blue-400 flex items-center justify-center text-white shadow-md shadow-blue-950/40 shrink-0">
              <GraduationCap className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="overflow-hidden min-w-0">
              <div className="font-extrabold text-white text-[13px] tracking-tight leading-tight flex items-center gap-1.5 truncate">
                <span>Presume</span>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-red-600/30 text-red-300 border border-red-500/30 shrink-0">
                  upGrad
                </span>
              </div>
              <div className="text-[9.5px] text-slate-400 font-medium truncate leading-tight mt-0.5">
                Overseas Education (OPC) Pvt. Ltd.
              </div>
            </div>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="md:hidden p-1 rounded-md text-slate-400 hover:text-white hover:bg-[#152e4d]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

      {/* Scrollable Navigation Area */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-2 space-y-0.5">
        {/* Main Lifecycle Navigation */}
        <div className="space-y-0.5">
          {mainLifecycleNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#087cf5] text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-[#0f2a4a]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1.5">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#8ca0ba]'}`} />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                      isActive ? 'bg-white text-[#087cf5]' : 'bg-[#15345a] text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Divider */}
        <div className="my-2 border-t border-[#132c4a]" />

        {/* Secondary Management Navigation */}
        <div className="space-y-0.5 pb-2">
          {secondaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#087cf5] text-white font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-[#0f2a4a]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1.5">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#8ca0ba]'}`} />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                      isActive ? 'bg-white text-[#087cf5]' : 'bg-[#15345a] text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Portal Footer */}
      <div className="p-3 border-t border-[#132c4a] bg-[#051426] shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="w-7 h-7 rounded-full bg-[#e11d48] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
            UG
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-semibold text-white truncate leading-tight">
              upGrad Portal
            </div>
            <div className="text-[9.5px] text-slate-400 truncate leading-tight">
              Documentation &amp; Admissions
            </div>
          </div>
        </div>
      </div>
    </aside>
    </>
  );
};
