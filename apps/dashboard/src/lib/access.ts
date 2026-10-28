import { useQuery } from '@tanstack/react-query';
import { platformAdminRequest } from './api';
import { useAuthStore } from './store';

export const accessPermissions = {
  analyticsRead: 'analytics:read',
  productsRead: 'products:read',
  productsWrite: 'products:write',
  releasesRead: 'releases:read',
  releasesWrite: 'releases:write',
  releasesPublish: 'releases:publish',
  organizationsRead: 'organizations:read',
  organizationsManage: 'organizations:manage',
  membersRead: 'members:read',
  membersManage: 'members:manage',
  usersRead: 'users:read',
  usersManage: 'users:manage',
  employeesRead: 'employees:read',
  employeesManage: 'employees:manage',
  organizationRolesRead: 'organization_roles:read',
  organizationRolesManage: 'organization_roles:manage',
  companyRead: 'company:read',
  companyManage: 'company:manage',
  companyRolesManage: 'company_roles:manage',
  licensesRead: 'licenses:read',
  licensesWrite: 'licenses:write',
  keysRead: 'keys:read',
  keysGenerate: 'keys:generate',
  keysRevoke: 'keys:revoke',
  trialsRead: 'trials:read',
  trialsManage: 'trials:manage',
  deploymentsRead: 'deployments:read',
  deploymentsManage: 'deployments:manage',
  auditRead: 'audit:read',
  settingsRead: 'settings:read',
  signingRead: 'signing:read',
  rbacManage: 'rbac:manage',
} as const;

export type AccessPermission = (typeof accessPermissions)[keyof typeof accessPermissions];

export interface AccessContext {
  is_platform_owner: boolean;
  permissions: AccessPermission[];
  organization_ids: string[];
  product_ids: string[];
}

export const accessQueryKey = ['access', 'me'] as const;

export const useAccessContextQuery = () => {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: accessQueryKey,
    queryFn: () => platformAdminRequest<AccessContext>('/access/me', token),
    enabled: Boolean(token),
    staleTime: 30_000,
  });
};

export const canAccess = (
  access: AccessContext | undefined,
  permission: AccessPermission,
): boolean => Boolean(
  access && (access.is_platform_owner || access.permissions.includes(permission)),
);
