import React, { useState } from 'react';
import { UpGradWorkflowProvider, useUpGradWorkflow } from './context/UpGradWorkflowContext';
import { DocsPortalProvider } from './context/DocsPortalContext';
import { LoginView } from './views/LoginView';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { RegisterStudentModal } from './components/modals/RegisterStudentModal';
import { DocsDashboardView } from './views/docs/DocsDashboardView';
import { DocsMyStudentsView } from './views/docs/DocsMyStudentsView';
import { DocsUniversityShortlistingView } from './views/docs/DocsUniversityShortlistingView';
import { DocsProfileApprovalView } from './views/docs/DocsProfileApprovalView';
import { DocsDocumentationView } from './views/docs/DocsDocumentationView';
import { DocsApplicationsView } from './views/docs/DocsApplicationsView';
import { DocsApplicationsProgressView } from './views/docs/DocsApplicationsProgressView';
import { DocsActivityHistoryView } from './views/docs/DocsActivityHistoryView';
import { DocsOfferLettersView } from './views/docs/DocsOfferLettersView';
import { DocsFinalUniversityView } from './views/docs/DocsFinalUniversityView';
import { DocsFinancePaymentsView } from './views/docs/DocsFinancePaymentsView';
import { CommunicationView } from './views/CommunicationView';
import { TasksView } from './views/TasksView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import {
  ScholarshipView,
  PreEnrolmentView,
  DovCimeaView,
  VisaProcessView,
  PreDepartureView,
} from './views/WorkflowStageViews';

const AppContent: React.FC = () => {
  const { isAuthenticated, currentRoute, routeRevision } = useUpGradWorkflow();
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Dedicated Login Window if not authenticated
  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <DocsPortalProvider enabled={isAuthenticated}>
      <div className="min-h-screen w-full bg-[#f4f8fc] flex font-sans antialiased text-[#101d37] overflow-x-clip">
        {/* 1. Left Navigation Sidebar (sticky on md+, slide-over drawer on narrow screens) */}
        <Sidebar
          onOpenRegisterModal={() => setShowRegisterModal(true)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        {/* 2. Main Workstation Area (fluid width from 80% to 150% zoom) */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen w-full">
          {/* Top Header */}
          <Header
            onOpenRegisterModal={() => setShowRegisterModal(true)}
            onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          />

          {/* Dynamic Route View */}
          <main key={`${currentRoute}-${routeRevision}`} className="flex-1 w-full min-w-0 pb-10">
            {currentRoute === 'dashboard' && <DocsDashboardView />}
            {currentRoute === 'students' && <DocsMyStudentsView mode="total" />}
            {currentRoute === 'enrolled-students' && <DocsMyStudentsView mode="enrolled" />}
            {(currentRoute === 'shortlisting' || currentRoute === 'university-shortlisting') && (
              <DocsUniversityShortlistingView />
            )}
            {currentRoute === 'student-approval' && <DocsProfileApprovalView />}
            {currentRoute === 'documentation' && <DocsDocumentationView />}
            {currentRoute === 'applications' && <DocsApplicationsView />}
            {currentRoute === 'applications-progress' && <DocsApplicationsProgressView />}
            {currentRoute === 'offer-letters' && <DocsOfferLettersView />}
            {currentRoute === 'final-university' && <DocsFinalUniversityView />}
            {currentRoute === 'scholarship' && <ScholarshipView />}
            {currentRoute === 'pre-enrolment' && <PreEnrolmentView />}
            {currentRoute === 'dov-cimea' && <DovCimeaView />}
            {currentRoute === 'visa-process' && <VisaProcessView />}
            {currentRoute === 'pre-departure' && <PreDepartureView />}
            {currentRoute === 'tasks' && <TasksView />}
            {currentRoute === 'communication' && <CommunicationView />}
            {currentRoute === 'activity-history' && <DocsActivityHistoryView />}
            {currentRoute === 'reports' && <ReportsView />}
            {(currentRoute === 'finance' || currentRoute === 'finance-payments') && (
              <DocsFinancePaymentsView />
            )}
            {currentRoute === 'settings' && <SettingsView />}
          </main>
        </div>
      </div>

      <RegisterStudentModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
      />
    </DocsPortalProvider>
  );
};

export const App: React.FC = () => {
  return (
    <UpGradWorkflowProvider>
      <AppContent />
    </UpGradWorkflowProvider>
  );
};

export default App;
