import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { Toaster } from '@mulverse/ui/components/sonner';
import { ErrorBoundary } from './components/common/error-boundary';
import { SheetsRenderer } from './components/sheets/sheets-renderer';
import { ProtectedRoute } from './components/auth/protected-route';
import { DashboardLayout } from './components/layout/dashboard-layout';
import { LoginPage } from './components/pages/login-page';
import { AcceptInvitationPage } from './components/pages/accept-invitation-page';
import { OverviewPage } from './components/pages/overview-page';
import { ProductsPage } from './components/pages/products-page';
import { LicensesPage } from './components/pages/licenses-page';
import { TrialsPage } from './components/pages/trials-page';
import { KeysPage } from './components/pages/keys-page';
import { ReleasesPage } from './components/pages/releases-page';
import { IdentityPage } from './components/pages/identity-page';
import { AuditPage } from './components/pages/audit-page';
import { SettingsPage } from './components/pages/settings-page';
import { CompanyManagementPage } from './components/pages/company-management-page';
import { NotFoundPage } from './components/pages/not-found-page';

const LegacyIdentityRedirect: React.FC = () => {
  const [searchParams] = useSearchParams();
  const legacyTabs: Record<string, string> = {
    organizations: '/organizations',
    products: '/organizations/products',
    members: '/organizations/access',
    users: '/organizations/users',
    employees: '/organizations/employees',
    rbac: '/organizations/roles',
  };
  const tab = searchParams.get('tab') || 'organizations';
  return <Navigate to={legacyTabs[tab] || '/organizations'} replace />;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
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
                <Route path="/" element={<Navigate to="/overview" replace />} />
                <Route path="/overview" element={<OverviewPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/licenses" element={<LicensesPage />} />
                <Route path="/activations" element={<Navigate to="/licenses" replace />} />
                <Route path="/trials" element={<TrialsPage />} />
                <Route path="/keys" element={<KeysPage />} />
                <Route path="/releases" element={<ReleasesPage />} />
                <Route path="/identity" element={<LegacyIdentityRedirect />} />
                <Route path="/organizations" element={<IdentityPage />} />
                <Route path="/organizations/products" element={<IdentityPage />} />
                <Route path="/organizations/access" element={<IdentityPage />} />
                <Route path="/organizations/users" element={<IdentityPage />} />
                <Route path="/organizations/employees" element={<IdentityPage />} />
                <Route path="/organizations/roles" element={<IdentityPage />} />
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
