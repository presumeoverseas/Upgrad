import React, { useState } from 'react';
import { UpGradWorkflowProvider, useUpGradWorkflow } from './context/UpGradWorkflowContext';
import { DocsPortalProvider } from './context/DocsPortalContext';
import { LoginView } from './views/LoginView';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { DocsDashboardView } from './views/docs/DocsDashboardView';
import { DocsMyStudentsView } from './views/docs/DocsMyStudentsView';
import { DocsUniversityShortlistingView } from './views/docs/DocsUniversityShortlistingView';
import { DocsProfileApprovalView } from './views/docs/DocsProfileApprovalView';
import { DocsDocumentationView } from './views/docs/DocsDocumentationView';
import { DocsApplicationsView } from './views/docs/DocsApplicationsView';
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
  const { isAuthenticated, currentRoute } = useUpGradWorkflow();
  const [, setShowRegisterModal] = useState(false);

  // Dedicated Login Window if not authenticated
  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <DocsPortalProvider enabled={isAuthenticated}>
      <div className="min-h-screen bg-[#f4f8fc] flex font-sans antialiased text-[#101d37]">
        {/* 1. Left Navigation Sidebar */}
        <Sidebar onOpenRegisterModal={() => setShowRegisterModal(true)} />

        {/* 2. Main Workstation Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen">
          {/* Top Header */}
          <Header onOpenRegisterModal={() => setShowRegisterModal(true)} />

          {/* Dynamic Route View */}
          <main className="flex-1 pb-12 overflow-y-auto">
            {currentRoute === 'dashboard' && <DocsDashboardView />}
            {currentRoute === 'students' && <DocsMyStudentsView />}
            {(currentRoute === 'shortlisting' || currentRoute === 'university-shortlisting') && (
              <DocsUniversityShortlistingView />
            )}
            {currentRoute === 'student-approval' && <DocsProfileApprovalView />}
            {currentRoute === 'documentation' && <DocsDocumentationView />}
            {currentRoute === 'applications' && <DocsApplicationsView />}
            {currentRoute === 'offer-letters' && <DocsOfferLettersView />}
            {currentRoute === 'final-university' && <DocsFinalUniversityView />}
            {currentRoute === 'scholarship' && <ScholarshipView />}
            {currentRoute === 'pre-enrolment' && <PreEnrolmentView />}
            {currentRoute === 'dov-cimea' && <DovCimeaView />}
            {currentRoute === 'visa-process' && <VisaProcessView />}
            {currentRoute === 'pre-departure' && <PreDepartureView />}
            {currentRoute === 'tasks' && <TasksView />}
            {currentRoute === 'communication' && <CommunicationView />}
            {currentRoute === 'reports' && <ReportsView />}
            {(currentRoute === 'finance' || currentRoute === 'finance-payments') && (
              <DocsFinancePaymentsView />
            )}
            {currentRoute === 'settings' && <SettingsView />}
          </main>
        </div>
      </div>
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
