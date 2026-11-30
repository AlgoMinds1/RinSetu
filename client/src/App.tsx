import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RequireRole } from './components/auth/RequireRole';
import { PortalPlaceholder } from './components/layout/PortalPlaceholder';
import { LandingPage } from './pages/public/LandingPage';
import { DesignSystemPage } from './pages/public/DesignSystemPage';
import { LoginPage } from './pages/public/LoginPage';
import { SignupPage } from './pages/public/SignupPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { AwaitingApprovalPage } from './pages/public/AwaitingApprovalPage';
import { ForbiddenPage, NotFoundPage } from './pages/public/ErrorPages';
import { AgentPortalLayout } from './pages/agent/AgentPortal';
import { AgentWorklistPage } from './pages/agent/AgentWorklistPage';
import { AgentCaseDetailPage } from './pages/agent/AgentCaseDetailPage';
import { AgentMapPage } from './pages/agent/AgentMapPage';
import { AgentActivityPage } from './pages/agent/AgentActivityPage';
import { AgentProfilePage } from './pages/agent/AgentProfilePage';
import { L2PortalLayout } from './pages/l2/L2Portal';
import { L1PortalLayout } from './pages/l1/L1Portal';
import { UsersPage } from './pages/l1/UsersPage';
import { CsvUploadPage } from './pages/l1/CsvUploadPage';
import { CasesListPage } from './pages/shared/CasesListPage';
import { CaseDetailPage } from './pages/shared/CaseDetailPage';
import { AllocationPage } from './pages/shared/AllocationPage';
import { MessagesPage } from './pages/shared/MessagesPage';
import { ExecutivePortalLayout } from './pages/executive/ExecutivePortal';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/design" element={<DesignSystemPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/awaiting-approval" element={<AwaitingApprovalPage />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route
          path="/b/:token"
          element={<PortalPlaceholder title="Borrower Verification" description="Tokenised borrower verification flow." />}
        />

        {/* Agent Portal */}
        <Route
          path="/agent"
          element={
            <RequireRole allowed={['agent']}>
              <AgentPortalLayout />
            </RequireRole>
          }
        >
          <Route index element={<AgentWorklistPage />} />
          <Route path="cases/:id" element={<AgentCaseDetailPage />} />
          <Route path="map" element={<AgentMapPage />} />
          <Route path="activity" element={<AgentActivityPage />} />
          <Route path="profile" element={<AgentProfilePage />} />
        </Route>

        {/* L2 Manager Portal */}
        <Route
          path="/l2"
          element={
            <RequireRole allowed={['l2_manager']}>
              <L2PortalLayout />
            </RequireRole>
          }
        >
          <Route index element={<PortalPlaceholder title="L2 Overview" description="Team metrics and recent activity." />} />
          <Route path="cases" element={<CasesListPage basePath="/l2" />} />
          <Route path="cases/:id" element={<CaseDetailPage backTo="/l2/cases" />} />
          <Route path="allocation" element={<AllocationPage />} />
          <Route path="team" element={<PortalPlaceholder title="Team" description="Active agents and daily visits." />} />
          <Route path="map" element={<PortalPlaceholder title="Visits Map" description="Field check-in markers." />} />
          <Route path="promises" element={<PortalPlaceholder title="Promises" description="Due, kept, and broken promises." />} />
          <Route path="disputes" element={<PortalPlaceholder title="Disputes" description="Borrower-flagged mismatches." />} />
          <Route path="messages" element={<MessagesPage />} />
        </Route>

        {/* L1 Manager Portal */}
        <Route
          path="/l1"
          element={
            <RequireRole allowed={['l1_manager']}>
              <L1PortalLayout />
            </RequireRole>
          }
        >
          <Route index element={<PortalPlaceholder title="L1 Overview" description="Portfolio health and escalations." />} />
          <Route path="cases" element={<CasesListPage basePath="/l1" />} />
          <Route path="cases/:id" element={<CaseDetailPage backTo="/l1/cases" />} />
          <Route path="upload" element={<CsvUploadPage />} />
          <Route path="allocation" element={<AllocationPage />} />
          <Route path="team" element={<PortalPlaceholder title="Team" description="Agent workload and visits." />} />
          <Route path="map" element={<PortalPlaceholder title="Visits Map" description="Field check-in markers." />} />
          <Route path="promises" element={<PortalPlaceholder title="Promises" description="Promise-to-pay tracker." />} />
          <Route path="disputes" element={<PortalPlaceholder title="Disputes" description="Borrower disputes queue." />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="rules" element={<PortalPlaceholder title="Scoring Rules" description="Weights and contact window." />} />
          <Route path="escalations" element={<PortalPlaceholder title="Escalations" description="Escalated cases and defaults." />} />
          <Route path="audit" element={<PortalPlaceholder title="Audit Log" description="Immutable action history." />} />
        </Route>

        {/* Executive Portal */}
        <Route
          path="/executive"
          element={
            <RequireRole allowed={['executive']}>
              <ExecutivePortalLayout />
            </RequireRole>
          }
        >
          <Route index element={<PortalPlaceholder title="Executive Dashboard" description="View-only portfolio analytics." />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
