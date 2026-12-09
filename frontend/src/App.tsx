import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { useThemeStore } from '@/store/themeStore';
import { ProtectedRoute, RoleGuard } from '@/components/shared/RoleGuard';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterOrgPage } from '@/pages/public/RegisterOrgPage';
import { AcceptInvitePage } from '@/pages/public/AcceptInvitePage';
import { OverviewPage } from '@/pages/dashboard/OverviewPage';
import { AIInsightsPage } from '@/pages/dashboard/AIInsightsPage';
import { HRMSPage } from '@/pages/dashboard/HRMSPage';
import { ProjectsPage } from '@/pages/dashboard/ProjectsPage';
import { FinancePage } from '@/pages/dashboard/FinancePage';
import { CRMPage } from '@/pages/dashboard/CRMPage';
import { UsersRolesPage } from '@/pages/admin/UsersRolesPage';
import { AuditLogsPage, OrgSettingsPage } from '@/pages/admin/AuditAndSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterOrgPage />} />
          <Route path="/accept-invite" element={<AcceptInvitePage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/overview" replace />} />
            <Route path="overview" element={<OverviewPage />} />
            <Route path="ai-insights" element={<AIInsightsPage />} />
            <Route
              path="hrms"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN', 'HR_MANAGER']}>
                  <HRMSPage />
                </RoleGuard>
              }
            />
            <Route
              path="projects"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN', 'PROJECT_MANAGER']}>
                  <ProjectsPage />
                </RoleGuard>
              }
            />
            <Route
              path="finance"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN', 'FINANCE_MANAGER']}>
                  <FinancePage />
                </RoleGuard>
              }
            />
            <Route
              path="crm"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN', 'CRM_MANAGER']}>
                  <CRMPage />
                </RoleGuard>
              }
            />
            <Route
              path="admin/users"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN']}>
                  <UsersRolesPage />
                </RoleGuard>
              }
            />
            <Route
              path="admin/audit-logs"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN']}>
                  <AuditLogsPage />
                </RoleGuard>
              }
            />
            <Route
              path="admin/settings"
              element={
                <RoleGuard allowedRoles={['SUPER_ADMIN']}>
                  <OrgSettingsPage />
                </RoleGuard>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}

export default App;
