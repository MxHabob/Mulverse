import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { extractErrorMessage, platformAdminRequest } from './api';
import { useAuthStore } from './store';
import {
  listApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  listEditions,
  createEdition,
  updateEdition,
  deleteEdition,
  listPlans,
  createPlan,
  updatePlan,
  deletePlan,
  listEntitlements,
  createEntitlement,
  updateEntitlement,
  deleteEntitlement,
  listLimits,
  createLimit,
  listCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  listOrgApplications,
  attachApplicationToOrg,
  listMembers,
  inviteMember,
  listLicensesByApplication,
  listLicensesByCustomer,
  createLicense,
  getLicenseDetails,
  updateLicense,
  renewLicense,
  revokeLicense,
  suspendLicense,
  listKeysByCustomer,
  listKeysByApplication,
  generateKey,
  updateKey,
  revokeKey,
  listChannels,
  createChannel,
  listReleases,
  createRelease,
  publishRelease,
  withdrawRelease,
  addArtifact,
  listArtifacts,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  listCustomerEmployees,
  createCustomerEmployee,
  listCustomerDepartments,
  listCustomerRoles,
  createCustomerRole,
  updateRole,
  deleteRole,
  listPermissions,
  listRecentAudit,
  getActivePublicKey,
  type CreateApplicationRequest,
  type UpdateApplicationRequest,
  type CreateEditionRequest,
  type UpdateEditionRequest,
  type CreatePlanRequest,
  type UpdatePlanRequest,
  type CreateEntitlementRequest,
  type CreateLimitRequest,
  type UpdateEntitlementRequest,
  type CreateCustomerRequest,
  type UpdateCustomerRequest,
  type UpdateApplicationKeyRequest,
  type AttachApplicationRequest,
  type CreateLicenseRequest,
  type UpdateLicenseRequest,
  type GenerateKeyRequest,
  type CreateChannelRequest,
  type CreateReleaseRequest,
  type CreateArtifactRequest,
  type CreateUserRequest,
  type UpdateUserRequest,
  type CreateEmployeeRequest,
  type CreateRoleRequest,
  type UpdateRoleRequest,
} from '@mulverse/sdk';

// Query Keys
export const queryKeys = {
  publicKey: ['publicKey'] as const,
  applications: ['applications'] as const,
  application: (id: string) => ['applications', id] as const,
  editions: (applicationId: string) => ['applications', applicationId, 'editions'] as const,
  plans: (applicationId: string) => ['applications', applicationId, 'plans'] as const,
  entitlements: (applicationId: string) => ['applications', applicationId, 'entitlements'] as const,
  limits: (applicationId: string) => ['applications', applicationId, 'limits'] as const,
  channels: (applicationId: string) => ['applications', applicationId, 'channels'] as const,
  releases: (applicationId: string) => ['applications', applicationId, 'releases'] as const,
  artifacts: (releaseId: string) => ['releases', releaseId, 'artifacts'] as const,
  applicationKeys: ['applicationKeys'] as const,
  keysByApplication: (applicationId: string, customerId = 'all') =>
    ['applicationKeys', 'application', applicationId, 'customer', customerId] as const,
  licenses: ['licenses'] as const,
  licensesByApplication: (applicationId: string, customerId = 'all') =>
    ['licenses', 'application', applicationId, 'customer', customerId] as const,
  licensesByCustomer: (customerId: string) => ['licenses', 'customer', customerId] as const,
  licenseDetails: (licenseId: string) => ['licenses', licenseId, 'details'] as const,
  customers: ['customers'] as const,
  customerApplications: (customerId: string) => ['customers', customerId, 'applications'] as const,
  applicationCustomers: (applicationId: string) => ['applications', applicationId, 'customers'] as const,
  customerMembers: (customerId: string) => ['customers', customerId, 'members'] as const,
  employees: (customerId: string) => ['customers', customerId, 'employees'] as const,
  departments: (customerId: string) => ['customers', customerId, 'departments'] as const,
  roles: (customerId: string) => ['customers', customerId, 'roles'] as const,
  permissions: ['permissions'] as const,
  users: ['users'] as const,
  audit: ['audit'] as const,
  companyDepartments: ['company', 'departments'] as const,
  companyDepartmentResources: (departmentId: string) =>
    ['company', 'departments', departmentId, 'resources'] as const,
  companyEmployees: ['company', 'employees'] as const,
  companyRoles: ['company', 'roles'] as const,
};

export interface CompanyDepartment {
  id: string;
  customer_id: null;
  parent_department_id: string | null;
  name: string;
  code: string;
  description: string | null;
  status: 'active' | 'disabled';
  created_at: string;
  updated_at: string;
}

export interface CompanyEmployee {
  id: string;
  customer_id: null;
  user_id: string | null;
  department_id: string | null;
  manager_id: string | null;
  employee_number: string;
  first_name: string;
  last_name: string;
  job_title: string;
  work_email: string;
  work_phone: string | null;
  employment_type: string;
  employment_status: string;
  hire_date: string;
  termination_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyRole {
  id: string;
  customer_id: null;
  application_id: null;
  department_id: string;
  name: string;
  slug: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface DepartmentResources {
  department_id: string;
  application_ids: string[];
  customer_ids: string[];
}

const companyRequest = <T,>(path: string, init?: RequestInit) =>
  platformAdminRequest<T>(path, useAuthStore.getState().token, init);

export const useCompanyDepartmentsQuery = () =>
  useQuery({
    queryKey: queryKeys.companyDepartments,
    queryFn: () => companyRequest<CompanyDepartment[]>('/company/departments'),
  });

export const useCompanyEmployeesQuery = () =>
  useQuery({
    queryKey: queryKeys.companyEmployees,
    queryFn: () => companyRequest<CompanyEmployee[]>('/company/employees'),
  });

export const useCompanyRolesQuery = () =>
  useQuery({
    queryKey: queryKeys.companyRoles,
    queryFn: () => companyRequest<CompanyRole[]>('/company/roles'),
  });

export const useCompanyDepartmentResourcesQuery = (departmentId?: string | null) =>
  useQuery({
    queryKey: queryKeys.companyDepartmentResources(departmentId ?? ''),
    queryFn: () =>
      companyRequest<DepartmentResources>(`/company/departments/${departmentId}/resources`),
    enabled: !!departmentId,
  });

export const useCreateCompanyDepartmentMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; code: string; description?: string }) =>
      companyRequest<CompanyDepartment>('/company/departments', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (department) => {
      qc.setQueryData<CompanyDepartment[]>(queryKeys.companyDepartments, (departments = []) => {
        if (departments.some((item) => item.id === department.id)) return departments;
        return [...departments, department].sort((left, right) => left.name.localeCompare(right.name));
      });
      qc.invalidateQueries({ queryKey: queryKeys.companyDepartments });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateCompanyDepartmentResourcesMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      departmentId,
      application_ids,
      customer_ids,
    }: {
      departmentId: string;
      application_ids: string[];
      customer_ids: string[];
    }) =>
      companyRequest<DepartmentResources>(
        `/company/departments/${departmentId}/resources`,
        {
          method: 'PUT',
          body: JSON.stringify({ application_ids, customer_ids }),
        },
      ),
    onSuccess: (resources) => {
      qc.setQueryData(
        queryKeys.companyDepartmentResources(resources.department_id),
        resources,
      );
    },
  });
};

export const useCreateCompanyEmployeeMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateEmployeeRequest) =>
      companyRequest<CompanyEmployee>('/company/employees', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.companyEmployees });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useCreateCompanyRoleMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      department_id: string;
      name: string;
      slug: string;
      description?: string;
      permission_ids: string[];
    }) =>
      companyRequest<CompanyRole>('/company/roles', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.companyRoles });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDeleteCustomerMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteCustomer({ path: { id } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to delete customer'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customers });
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.applicationKeys });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Cryptographic Authority Queries
// ==========================================
export const usePublicKeyQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.publicKey,
    queryFn: async () => {
      const resp = await getActivePublicKey({});
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to load the authority public key'));
      }
      return resp.data ?? null;
    },
    enabled,
    staleTime: 60 * 1000,
    retry: 1,
  });
};

export const useUpdateApplicationKeyMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateApplicationKeyRequest }) => {
      const resp = await updateKey({ path: { id }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to update application key'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.applicationKeys });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Applications & Catalog Queries & Mutations
// ==========================================
export const useApplicationsQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.applications,
    queryFn: async () => {
      const resp = await listApplications({});
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load applications'));
      return resp.data ?? [];
    },
    enabled,
  });
};

export const useDeleteUserMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteUser({ path: { id } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to deactivate user'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useCreateApplicationMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateApplicationRequest) => {
      const resp = await createApplication({ body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to create application'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.applications });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateRoleMutation = (customerId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ roleId, body }: { roleId: string; body: UpdateRoleRequest }) => {
      const resp = await updateRole({ path: { id: customerId, role_id: roleId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to update role'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.roles(customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDeleteRoleMutation = (customerId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (roleId: string) => {
      const resp = await deleteRole({ path: { id: customerId, role_id: roleId } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to delete role'));
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.roles(customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.customerMembers(customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateApplicationMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateApplicationRequest }) => {
      const resp = await updateApplication({ path: { id }, body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to update application'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.applications });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDeleteApplicationMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteApplication({ path: { id } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to delete application'));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.applications });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useEditionsQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.editions(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const resp = await listEditions({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load editions'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useCreateEditionMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateEditionRequest) => {
      const resp = await createEdition({ path: { application_id: applicationId }, body });
      if (resp.error) throw new Error('Failed to create edition');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.editions(applicationId) });
    },
  });
};

export const useUpdateEditionMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateEditionRequest }) => {
      const resp = await updateEdition({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update edition');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.editions(applicationId) });
    },
  });
};

export const useDeleteEditionMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteEdition({ path: { id } });
      if (resp.error) throw new Error('Failed to delete edition');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.editions(applicationId) });
    },
  });
};

export const usePlansQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.plans(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const resp = await listPlans({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load plans'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useCreatePlanMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreatePlanRequest) => {
      const resp = await createPlan({ path: { application_id: applicationId }, body });
      if (resp.error) throw new Error('Failed to create plan');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.plans(applicationId) });
    },
  });
};

export const useUpdatePlanMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdatePlanRequest }) => {
      const resp = await updatePlan({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update plan');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.plans(applicationId) });
    },
  });
};

export const useDeletePlanMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deletePlan({ path: { id } });
      if (resp.error) throw new Error('Failed to delete plan');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.plans(applicationId) });
    },
  });
};

export const useEntitlementsQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.entitlements(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const resp = await listEntitlements({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load entitlements'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useCreateEntitlementMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateEntitlementRequest) => {
      const resp = await createEntitlement({ path: { application_id: applicationId }, body });
      if (resp.error) throw new Error('Failed to create entitlement');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.entitlements(applicationId) });
    },
  });
};

export const useUpdateEntitlementMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateEntitlementRequest }) => {
      const resp = await updateEntitlement({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update entitlement');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.entitlements(applicationId) });
    },
  });
};

export const useDeleteEntitlementMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteEntitlement({ path: { id } });
      if (resp.error) throw new Error('Failed to delete entitlement');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.entitlements(applicationId) });
    },
  });
};

export const useLimitsQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.limits(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const resp = await listLimits({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load limits'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useCreateLimitMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLimitRequest) => {
      const resp = await createLimit({ path: { application_id: applicationId }, body });
      if (resp.error) throw new Error('Failed to create limit');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.limits(applicationId) });
    },
  });
};

// ==========================================
// Customers Queries & Mutations
// ==========================================
export const useCustomersQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.customers,
    queryFn: async () => {
      const resp = await listCustomers({});
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load customers'));
      return resp.data ?? [];
    },
    enabled,
  });
};

export const useCreateCustomerMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateCustomerRequest) => {
      const resp = await createCustomer({ body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to create customer'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customers });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateCustomerMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateCustomerRequest }) => {
      const resp = await updateCustomer({ path: { id }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to update customer'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customers });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useCustomerApplicationsQuery = (customerId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.customerApplications(customerId ?? ''),
    queryFn: async () => {
      if (!customerId) return [];
      const resp = await listOrgApplications({ path: { id: customerId } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to load customer applications'));
      }
      return resp.data ?? [];
    },
    enabled: !!customerId && enabled,
  });
};

export const useApplicationCustomersQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.applicationCustomers(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const customersResponse = await listCustomers({});
      if (customersResponse.error) {
        throw new Error(extractErrorMessage(customersResponse.error, 'Failed to load customers'));
      }

      const customers = customersResponse.data ?? [];
      const relationships = await Promise.all(
        customers.map(async (customer) => {
          const response = await listOrgApplications({ path: { id: customer.id } });
          if (response.error) {
            throw new Error(extractErrorMessage(response.error, `Failed to load applications for ${customer.name}`));
          }
          return (response.data ?? [])
            .filter((relationship) => relationship.application_id === applicationId)
            .map((relationship) => ({ customer, relationship }));
        }),
      );
      return relationships.flat();
    },
    enabled: !!applicationId,
  });
};

export const useAttachApplicationToCustomerMutation = (customerId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: AttachApplicationRequest) => {
      const resp = await attachApplicationToOrg({ path: { id: customerId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to attach application to customer'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerApplications(customerId) });
      qc.invalidateQueries({ queryKey: ['applications'] });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useCustomerMembersQuery = (customerId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.customerMembers(customerId ?? ''),
    queryFn: async () => {
      if (!customerId) return [];
      const resp = await listMembers({ path: { id: customerId } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to load customer members'));
      }
      return resp.data ?? [];
    },
    enabled: !!customerId && enabled,
  });
};

export const useInviteCustomerMemberMutation = (customerId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { email: string; role_id: string; invited_by: string }) => {
      const resp = await inviteMember({ path: { id: customerId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to invite customer member'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerMembers(customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Licenses Queries & Mutations
// ==========================================
export const useLicensesByApplicationQuery = (
  applicationId?: string | null,
  customerId?: string | null,
) => {
  return useQuery({
    queryKey: queryKeys.licensesByApplication(applicationId ?? '', customerId ?? 'all'),
    queryFn: async () => {
      if (!applicationId) return [];
      if (customerId) {
        const resp = await listLicensesByCustomer({ path: { id: customerId } });
        if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load licenses'));
        return (resp.data ?? []).filter((license) => license.application_id === applicationId);
      }
      const resp = await listLicensesByApplication({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load licenses'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useLicensesByCustomerQuery = (customerId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.licensesByCustomer(customerId ?? ''),
    queryFn: async () => {
      if (!customerId) return [];
      const resp = await listLicensesByCustomer({ path: { id: customerId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load licenses'));
      return resp.data ?? [];
    },
    enabled: !!customerId && enabled,
  });
};

export const useCreateLicenseMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLicenseRequest) => {
      const resp = await createLicense({ body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to create license'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useLicenseDetailsQuery = (licenseId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.licenseDetails(licenseId ?? ''),
    queryFn: async () => {
      if (!licenseId) return null;
      const resp = await getLicenseDetails({ path: { id: licenseId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load license details'));
      return resp.data ?? null;
    },
    enabled: !!licenseId,
  });
};

export const useUpdateLicenseMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ licenseId, body }: { licenseId: string; body: UpdateLicenseRequest }) => {
      const resp = await updateLicense({ path: { id: licenseId }, body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to update license'));
      return resp.data;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.licenseDetails(variables.licenseId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useRenewLicenseMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      licenseId,
      newValidUntil,
    }: {
      licenseId: string;
      newValidUntil: string;
    }) => {
      if (!licenseId) throw new Error('License ID is required');
      const resp = await renewLicense({
        path: { id: licenseId },
        body: { new_valid_until: newValidUntil },
      });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to renew license'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useRevokeLicenseMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      licenseId,
      reason,
    }: {
      licenseId: string;
      reason: string;
    }) => {
      if (!licenseId) throw new Error('License ID is required');
      const resp = await revokeLicense({
        path: { id: licenseId },
        body: { reason },
      });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to revoke license'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useSuspendLicenseMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (licenseId: string) => {
      if (!licenseId) throw new Error('License ID is required');
      const resp = await suspendLicense({ path: { id: licenseId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to suspend license'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Application Keys Queries & Mutations
// ==========================================
export const useKeysByApplicationQuery = (
  applicationId?: string | null,
  customerId?: string | null,
) => {
  return useQuery({
    queryKey: queryKeys.keysByApplication(applicationId ?? '', customerId ?? 'all'),
    queryFn: async () => {
      if (!applicationId) return [];
      if (customerId) {
        const resp = await listKeysByCustomer({ path: { id: customerId } });
        if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load application keys'));
        return (resp.data ?? []).filter((key) => key.application_id === applicationId);
      }
      const resp = await listKeysByApplication({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load application keys'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useGenerateKeyMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: GenerateKeyRequest) => {
      const resp = await generateKey({ path: { application_id: applicationId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to generate application key'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.applicationKeys });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useRevokeKeyMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ keyId, reason }: { keyId: string; reason: string }) => {
      const resp = await revokeKey({ path: { id: keyId }, body: { reason } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to revoke key'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.applicationKeys });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Releases & Channels Queries & Mutations
// ==========================================
export const useChannelsQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.channels(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const resp = await listChannels({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load release channels'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useCreateChannelMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateChannelRequest) => {
      const resp = await createChannel({ path: { application_id: applicationId }, body });
      if (resp.error) throw new Error('Failed to create channel');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.channels(applicationId) });
    },
  });
};

export const useReleasesQuery = (applicationId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.releases(applicationId ?? ''),
    queryFn: async () => {
      if (!applicationId) return [];
      const resp = await listReleases({ path: { application_id: applicationId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load releases'));
      return resp.data ?? [];
    },
    enabled: !!applicationId,
  });
};

export const useCreateReleaseMutation = (applicationId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateReleaseRequest) => {
      const resp = await createRelease({ path: { application_id: applicationId }, body });
      if (resp.error) throw new Error('Failed to create release');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.releases(applicationId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const usePublishReleaseMutation = (applicationId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) => {
      const resp = await publishRelease({ path: { id: releaseId } });
      if (resp.error) throw new Error('Failed to publish release');
      return resp.data;
    },
    onSuccess: () => {
      if (applicationId) qc.invalidateQueries({ queryKey: queryKeys.releases(applicationId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useWithdrawReleaseMutation = (applicationId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) => {
      const resp = await withdrawRelease({ path: { id: releaseId } });
      if (resp.error) throw new Error('Failed to withdraw release');
      return resp.data;
    },
    onSuccess: () => {
      if (applicationId) qc.invalidateQueries({ queryKey: queryKeys.releases(applicationId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useArtifactsQuery = (releaseId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.artifacts(releaseId ?? ''),
    queryFn: async () => {
      if (!releaseId) return [];
      const resp = await listArtifacts({ path: { id: releaseId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load release artifacts'));
      return resp.data ?? [];
    },
    enabled: !!releaseId,
  });
};

export const useAddArtifactMutation = (releaseId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateArtifactRequest) => {
      const resp = await addArtifact({ path: { id: releaseId }, body });
      if (resp.error) throw new Error('Failed to attach artifact');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.artifacts(releaseId) });
    },
  });
};

// ==========================================
// Identity, Users, RBAC Queries & Mutations
// ==========================================
export const useUsersQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: async () => {
      const resp = await listUsers({ query: { limit: 50, offset: 0 } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load users'));
      return resp.data ?? [];
    },
    enabled,
  });
};

export const useCreateUserMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateUserRequest) => {
      const resp = await createUser({ body });
      if (resp.error) throw new Error('Failed to create user');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateUserMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateUserRequest }) => {
      const resp = await updateUser({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update user');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useEmployeesQuery = (customerId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.employees(customerId ?? ''),
    queryFn: async () => {
      if (!customerId) return [];
      const resp = await listCustomerEmployees({ path: { id: customerId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load customer employees'));
      return resp.data ?? [];
    },
    enabled: !!customerId && enabled,
  });
};

export const useCreateEmployeeMutation = (customerId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateEmployeeRequest) => {
      const resp = await createCustomerEmployee({ path: { id: customerId }, body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to create employee'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employees(customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDepartmentsQuery = (customerId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.departments(customerId ?? ''),
    queryFn: async () => {
      if (!customerId) return [];
      const resp = await listCustomerDepartments({ path: { id: customerId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load customer departments'));
      return resp.data ?? [];
    },
    enabled: !!customerId,
  });
};

export const useRolesQuery = (customerId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.roles(customerId ?? ''),
    queryFn: async () => {
      if (!customerId) return [];
      const resp = await listCustomerRoles({ path: { id: customerId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load customer roles'));
      return resp.data ?? [];
    },
    enabled: !!customerId && enabled,
  });
};

export const useCreateRoleMutation = (customerId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateRoleRequest) => {
      const resp = await createCustomerRole({ path: { id: customerId }, body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to create role'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.roles(customerId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const usePermissionsQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.permissions,
    queryFn: async () => {
      const resp = await listPermissions({});
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load permissions'));
      return resp.data ?? [];
    },
    enabled,
  });
};

// ==========================================
// Audit Trail Queries
// ==========================================
export const useAuditQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.audit,
    queryFn: async () => {
      const resp = await listRecentAudit({ query: { limit: 50, offset: 0 } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load recent audit events'));
      return resp.data ?? [];
    },
    enabled,
  });
};
