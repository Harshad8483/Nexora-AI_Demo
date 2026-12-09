export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  HR_MANAGER = 'HR_MANAGER',
  PROJECT_MANAGER = 'PROJECT_MANAGER',
  FINANCE_MANAGER = 'FINANCE_MANAGER',
  CRM_MANAGER = 'CRM_MANAGER',
}

export const INVITABLE_ROLES: UserRole[] = [
  UserRole.HR_MANAGER,
  UserRole.PROJECT_MANAGER,
  UserRole.FINANCE_MANAGER,
  UserRole.CRM_MANAGER,
];

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.HR_MANAGER]: 'HR Manager',
  [UserRole.PROJECT_MANAGER]: 'Project Manager',
  [UserRole.FINANCE_MANAGER]: 'Finance Manager',
  [UserRole.CRM_MANAGER]: 'CRM Manager',
};

export const ROLE_ALLOWED_DOMAINS: Record<UserRole, string[]> = {
  [UserRole.SUPER_ADMIN]: ['OVERVIEW', 'HRMS', 'PROJECTS', 'FINANCE', 'CRM', 'AI', 'ADMIN'],
  [UserRole.HR_MANAGER]: ['OVERVIEW', 'HRMS', 'AI'],
  [UserRole.PROJECT_MANAGER]: ['OVERVIEW', 'PROJECTS', 'AI'],
  [UserRole.FINANCE_MANAGER]: ['OVERVIEW', 'FINANCE', 'AI'],
  [UserRole.CRM_MANAGER]: ['OVERVIEW', 'CRM', 'AI'],
};
