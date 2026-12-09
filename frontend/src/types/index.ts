export type UserRole =
  | 'SUPER_ADMIN'
  | 'HR_MANAGER'
  | 'PROJECT_MANAGER'
  | 'FINANCE_MANAGER'
  | 'CRM_MANAGER';

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  HR_MANAGER: 'HR Manager',
  PROJECT_MANAGER: 'Project Manager',
  FINANCE_MANAGER: 'Finance Manager',
  CRM_MANAGER: 'CRM Manager',
};

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  organizationId: string;
}

export interface OrganizationInfo {
  id: string;
  name: string;
  industrySector: string;
  currency: string;
  fiscalYearStart?: string;
  settings?: {
    aiInsightsEnabled: boolean;
    autoRiskAlerts: boolean;
    budgetAlertThresholdPct: number;
    overloadThresholdPct: number;
  };
}
