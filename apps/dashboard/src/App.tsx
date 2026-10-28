import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { Toaster } from '@mulverse/ui/components/sonner';
import { ErrorBoundary } from './components/common/error-boundary';
import { SheetsRenderer } from './components/sheets/sheets-renderer';
import { ProtectedRoute } from './components/auth/protected-route';
import { DashboardLayout } from './components/layout/dashboard-layout';
import { LoginPage } from './components/pages/login-page';
import { AcceptInvitationPage } from './components/pages/accept-invitation-page';
import { ApplicationRouteBoundary } from './components/pages/application-route-boundary';
import { ApplicationOverviewPage } from './components/pages/application-overview-page';
import { ApplicationCustomersPage } from './components/pages/application-customers-page';
import { ApplicationsPage } from './components/pages/applications-page';
import { ApplicationPlansPage } from './components/pages/application-plans-page';
import { LicensesPage } from './components/pages/licenses-page';
import { TrialsPage } from './components/pages/trials-page';
import { KeysPage } from './components/pages/keys-page';
import { ReleasesPage } from './components/pages/releases-page';
import { IdentityPage } from './components/pages/identity-page';
import { AuditPage } from './components/pages/audit-page';
import { SettingsPage } from './components/pages/settings-page';
import { CompanyManagementPage } from './components/pages/company-management-page';
import { NotFoundPage } from './components/pages/not-found-page';
import { useAuthStore, usePlatformStore } from './lib/store';

const LegacyIdentityRedirect: React.FC = () => {
  const [searchParams] = useSearchParams();
  const legacyTabs: Record<string, string> = {
    customers: '/customers',
    applications: '/customers/applications',
    members: '/customers/access',
    users: '/access/users',
    employees: '/customers/employees',
    rbac: '/customers/roles',
  };
  const tab = searchParams.get('tab') || 'customers';
  return <Navigate to={legacyTabs[tab] || '/customers'} replace />;
};

const LegacyApplicationRedirect: React.FC<{ section?: string }> = ({ section }) => {
  const selectedApplicationId = usePlatformStore((state) => state.selectedApplicationId);
  const target = selectedApplicationId
    ? `/applications/${encodeURIComponent(selectedApplicationId)}${section ? `/${section}` : ''}`
    : '/applications';
  return <Navigate to={target} replace />;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

const AuthQueryCacheSync: React.FC = () => {
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.clear();
  }, [queryClient, token]);

  return null;
};

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthQueryCacheSync />
        <BrowserRouter>
          <NuqsAdapter>
            <Routes>
              {/* Public Authentication Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/accept-invitation" element={<AcceptInvitationPage />} />

              {/* Protected Dashboard Routes */}
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<Navigate to="/applications" replace />} />
                <Route path="/applications" element={<ApplicationsPage />} />
                <Route path="/applications/:applicationId" element={<ApplicationRouteBoundary />}>
                  <Route index element={<ApplicationOverviewPage />} />
                  <Route path="customers" element={<ApplicationCustomersPage />} />
                  <Route path="plans" element={<ApplicationPlansPage />} />
                  <Route path="licenses" element={<LicensesPage />} />
                  <Route path="activations" element={<Navigate to="../licenses" replace />} />
                  <Route path="keys" element={<KeysPage />} />
                  <Route path="releases" element={<ReleasesPage />} />
                  <Route path="trials" element={<TrialsPage />} />
                </Route>
                <Route path="/overview" element={<Navigate to="/applications" replace />} />
                <Route path="/applications" element={<Navigate to="/applications" replace />} />
                <Route path="/licenses" element={<LegacyApplicationRedirect section="licenses" />} />
                <Route path="/activations" element={<LegacyApplicationRedirect section="licenses" />} />
                <Route path="/trials" element={<TrialsPage />} />
                <Route path="/keys" element={<LegacyApplicationRedirect section="keys" />} />
                <Route path="/releases" element={<LegacyApplicationRedirect section="releases" />} />
                <Route path="/identity" element={<LegacyIdentityRedirect />} />
                <Route path="/customers" element={<IdentityPage />} />
                <Route path="/customers/applications" element={<IdentityPage />} />
                <Route path="/customers/access" element={<IdentityPage />} />
                <Route path="/customers/employees" element={<IdentityPage />} />
                <Route path="/customers/roles" element={<IdentityPage />} />
                <Route path="/customers" element={<Navigate to="/customers" replace />} />
                <Route path="/customers/applications" element={<Navigate to="/customers/applications" replace />} />
                <Route path="/customers/access" element={<Navigate to="/customers/access" replace />} />
                <Route path="/customers/users" element={<Navigate to="/access/users" replace />} />
                <Route path="/access/users" element={<IdentityPage />} />
                <Route path="/customers/employees" element={<Navigate to="/customers/employees" replace />} />
                <Route path="/customers/roles" element={<Navigate to="/customers/roles" replace />} />
                <Route path="/company" element={<CompanyManagementPage />} />
                <Route path="/audit" element={<AuditPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/account" element={<Navigate to="/settings" replace />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
            <SheetsRenderer />    
            <Toaster />
          </NuqsAdapter>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
