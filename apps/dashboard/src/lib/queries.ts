import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { extractErrorMessage, platformAdminRequest } from './api';
import { useAuthStore } from './store';
import {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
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
  listOrganizations,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  listOrgProducts,
  attachProductToOrg,
  listMembers,
  inviteMember,
  listLicensesByProduct,
  listLicensesByOrg,
  createLicense,
  getLicenseDetails,
  updateLicense,
  renewLicense,
  revokeLicense,
  suspendLicense,
  listKeysByOrg,
  listKeysByProduct,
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
  listOrganizationEmployees as listEmployees,
  createOrganizationEmployee as createEmployee,
  listOrganizationDepartments as listDepartments,
  listOrganizationRoles as listRoles,
  createOrganizationRole as createRole,
  updateRole,
  deleteRole,
  listPermissions,
  listRecentAudit,
  getActivePublicKey,
  type CreateProductRequest,
  type UpdateProductRequest,
  type CreateEditionRequest,
  type UpdateEditionRequest,
  type CreatePlanRequest,
  type UpdatePlanRequest,
  type CreateEntitlementRequest,
  type CreateLimitRequest,
  type UpdateEntitlementRequest,
  type CreateOrganizationRequest,
  type UpdateOrganizationRequest,
  type UpdateProductKeyRequest,
  type AttachProductRequest,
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
  type Organization,
  type ProductOrganization,
} from '@mulverse/sdk';

// Query Keys
export const queryKeys = {
  publicKey: ['publicKey'] as const,
  products: ['products'] as const,
  product: (id: string) => ['products', id] as const,
  editions: (productId: string) => ['products', productId, 'editions'] as const,
  plans: (productId: string) => ['products', productId, 'plans'] as const,
  entitlements: (productId: string) => ['products', productId, 'entitlements'] as const,
  limits: (productId: string) => ['products', productId, 'limits'] as const,
  channels: (productId: string) => ['products', productId, 'channels'] as const,
  releases: (productId: string) => ['products', productId, 'releases'] as const,
  artifacts: (releaseId: string) => ['releases', releaseId, 'artifacts'] as const,
  productKeys: ['productKeys'] as const,
  keysByProduct: (productId: string, orgId = 'all') =>
    ['productKeys', 'product', productId, 'organization', orgId] as const,
  licenses: ['licenses'] as const,
  licensesByProduct: (productId: string, orgId = 'all') =>
    ['licenses', 'product', productId, 'organization', orgId] as const,
  licensesByOrg: (orgId: string) => ['licenses', 'organization', orgId] as const,
  licenseDetails: (licenseId: string) => ['licenses', licenseId, 'details'] as const,
  organizations: ['organizations'] as const,
  organizationProducts: (orgId: string) => ['organizations', orgId, 'products'] as const,
  productOrganizations: (productId: string) => ['products', productId, 'organizations'] as const,
  organizationMembers: (orgId: string) => ['organizations', orgId, 'members'] as const,
  employees: (orgId: string) => ['organizations', orgId, 'employees'] as const,
  departments: (orgId: string) => ['organizations', orgId, 'departments'] as const,
  roles: (orgId: string) => ['organizations', orgId, 'roles'] as const,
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
  organization_id: null;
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
  organization_id: null;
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
  organization_id: null;
  product_id: null;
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
  product_ids: string[];
  organization_ids: string[];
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
    onSuccess: () => {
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
      product_ids,
      organization_ids,
    }: {
      departmentId: string;
      product_ids: string[];
      organization_ids: string[];
    }) =>
      companyRequest<DepartmentResources>(
        `/company/departments/${departmentId}/resources`,
        {
          method: 'PUT',
          body: JSON.stringify({ product_ids, organization_ids }),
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

export const useDeleteOrganizationMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteOrganization({ path: { id } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to delete organization'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.organizations });
      qc.invalidateQueries({ queryKey: queryKeys.licenses });
      qc.invalidateQueries({ queryKey: queryKeys.productKeys });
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

export const useUpdateKeyMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateProductKeyRequest }) => {
      const resp = await updateKey({ path: { id }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to update product key'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.productKeys });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Products & Catalog Queries & Mutations
// ==========================================
export const useProductsQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: async () => {
      const resp = await listProducts({});
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load products'));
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

export const useCreateProductMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateProductRequest) => {
      const resp = await createProduct({ body });
      if (resp.error) throw new Error('Failed to create product');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateRoleMutation = (orgId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ roleId, body }: { roleId: string; body: UpdateRoleRequest }) => {
      const resp = await updateRole({ path: { id: orgId, role_id: roleId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to update role'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.roles(orgId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDeleteRoleMutation = (orgId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (roleId: string) => {
      const resp = await deleteRole({ path: { id: orgId, role_id: roleId } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to delete role'));
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.roles(orgId) });
      qc.invalidateQueries({ queryKey: queryKeys.organizationMembers(orgId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateProductMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateProductRequest }) => {
      const resp = await updateProduct({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update product');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDeleteProductMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteProduct({ path: { id } });
      if (resp.error) throw new Error('Failed to delete product');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useEditionsQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.editions(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const resp = await listEditions({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load editions'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useCreateEditionMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateEditionRequest) => {
      const resp = await createEdition({ path: { product_id: productId }, body });
      if (resp.error) throw new Error('Failed to create edition');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.editions(productId) });
    },
  });
};

export const useUpdateEditionMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateEditionRequest }) => {
      const resp = await updateEdition({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update edition');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.editions(productId) });
    },
  });
};

export const useDeleteEditionMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteEdition({ path: { id } });
      if (resp.error) throw new Error('Failed to delete edition');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.editions(productId) });
    },
  });
};

export const usePlansQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.plans(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const resp = await listPlans({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load plans'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useCreatePlanMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreatePlanRequest) => {
      const resp = await createPlan({ path: { product_id: productId }, body });
      if (resp.error) throw new Error('Failed to create plan');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.plans(productId) });
    },
  });
};

export const useUpdatePlanMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdatePlanRequest }) => {
      const resp = await updatePlan({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update plan');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.plans(productId) });
    },
  });
};

export const useDeletePlanMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deletePlan({ path: { id } });
      if (resp.error) throw new Error('Failed to delete plan');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.plans(productId) });
    },
  });
};

export const useEntitlementsQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.entitlements(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const resp = await listEntitlements({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load entitlements'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useCreateEntitlementMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateEntitlementRequest) => {
      const resp = await createEntitlement({ path: { product_id: productId }, body });
      if (resp.error) throw new Error('Failed to create entitlement');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.entitlements(productId) });
    },
  });
};

export const useUpdateEntitlementMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateEntitlementRequest }) => {
      const resp = await updateEntitlement({ path: { id }, body });
      if (resp.error) throw new Error('Failed to update entitlement');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.entitlements(productId) });
    },
  });
};

export const useDeleteEntitlementMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const resp = await deleteEntitlement({ path: { id } });
      if (resp.error) throw new Error('Failed to delete entitlement');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.entitlements(productId) });
    },
  });
};

export const useLimitsQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.limits(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const resp = await listLimits({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load limits'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useCreateLimitMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLimitRequest) => {
      const resp = await createLimit({ path: { product_id: productId }, body });
      if (resp.error) throw new Error('Failed to create limit');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.limits(productId) });
    },
  });
};

// ==========================================
// Organizations Queries & Mutations
// ==========================================
export const useOrganizationsQuery = (enabled = true) => {
  return useQuery({
    queryKey: queryKeys.organizations,
    queryFn: async () => {
      const resp = await listOrganizations({});
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load organizations'));
      return resp.data ?? [];
    },
    enabled,
  });
};

export const useCreateOrganizationMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateOrganizationRequest) => {
      const resp = await createOrganization({ body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to create organization'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.organizations });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useUpdateOrganizationMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateOrganizationRequest }) => {
      const resp = await updateOrganization({ path: { id }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to update organization'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.organizations });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useOrganizationProductsQuery = (orgId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.organizationProducts(orgId ?? ''),
    queryFn: async () => {
      if (!orgId) return [];
      const resp = await listOrgProducts({ path: { id: orgId } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to load organization products'));
      }
      return resp.data ?? [];
    },
    enabled: !!orgId && enabled,
  });
};

export const useProductOrganizationsQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.productOrganizations(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const organizationsResponse = await listOrganizations({});
      if (organizationsResponse.error) {
        throw new Error(extractErrorMessage(organizationsResponse.error, 'Failed to load customers'));
      }

      const organizations = organizationsResponse.data ?? [];
      const relationships = await Promise.all(
        organizations.map(async (organization) => {
          const response = await listOrgProducts({ path: { id: organization.id } });
          if (response.error) {
            throw new Error(extractErrorMessage(response.error, `Failed to load application deployments for ${organization.name}`));
          }
          return (response.data ?? [])
            .filter((relationship) => relationship.product_id === productId)
            .map((relationship) => ({ organization, relationship }));
        }),
      );
      return relationships.flat();
    },
    enabled: !!productId,
  });
};

export const useAttachProductToOrganizationMutation = (orgId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: AttachProductRequest) => {
      const resp = await attachProductToOrg({ path: { id: orgId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to attach product to organization'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.organizationProducts(orgId) });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useOrganizationMembersQuery = (orgId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.organizationMembers(orgId ?? ''),
    queryFn: async () => {
      if (!orgId) return [];
      const resp = await listMembers({ path: { id: orgId } });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to load organization members'));
      }
      return resp.data ?? [];
    },
    enabled: !!orgId && enabled,
  });
};

export const useInviteOrganizationMemberMutation = (orgId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { email: string; role_id: string; invited_by: string }) => {
      const resp = await inviteMember({ path: { id: orgId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to invite organization member'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.organizationMembers(orgId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Licenses Queries & Mutations
// ==========================================
export const useLicensesByProductQuery = (
  productId?: string | null,
  organizationId?: string | null,
) => {
  return useQuery({
    queryKey: queryKeys.licensesByProduct(productId ?? '', organizationId ?? 'all'),
    queryFn: async () => {
      if (!productId) return [];
      if (organizationId) {
        const resp = await listLicensesByOrg({ path: { id: organizationId } });
        if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load licenses'));
        return (resp.data ?? []).filter((license) => license.product_id === productId);
      }
      const resp = await listLicensesByProduct({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load licenses'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useLicensesByOrgQuery = (orgId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.licensesByOrg(orgId ?? ''),
    queryFn: async () => {
      if (!orgId) return [];
      const resp = await listLicensesByOrg({ path: { id: orgId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load licenses'));
      return resp.data ?? [];
    },
    enabled: !!orgId && enabled,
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
// Product Keys Queries & Mutations
// ==========================================
export const useKeysByProductQuery = (
  productId?: string | null,
  organizationId?: string | null,
) => {
  return useQuery({
    queryKey: queryKeys.keysByProduct(productId ?? '', organizationId ?? 'all'),
    queryFn: async () => {
      if (!productId) return [];
      if (organizationId) {
        const resp = await listKeysByOrg({ path: { id: organizationId } });
        if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load product keys'));
        return (resp.data ?? []).filter((key) => key.product_id === productId);
      }
      const resp = await listKeysByProduct({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load product keys'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useGenerateKeyMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: GenerateKeyRequest) => {
      const resp = await generateKey({ path: { product_id: productId }, body });
      if (resp.error) {
        throw new Error(extractErrorMessage(resp.error, 'Failed to generate product key'));
      }
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.productKeys });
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
      qc.invalidateQueries({ queryKey: queryKeys.productKeys });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

// ==========================================
// Releases & Channels Queries & Mutations
// ==========================================
export const useChannelsQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.channels(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const resp = await listChannels({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load release channels'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useCreateChannelMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateChannelRequest) => {
      const resp = await createChannel({ path: { product_id: productId }, body });
      if (resp.error) throw new Error('Failed to create channel');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.channels(productId) });
    },
  });
};

export const useReleasesQuery = (productId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.releases(productId ?? ''),
    queryFn: async () => {
      if (!productId) return [];
      const resp = await listReleases({ path: { product_id: productId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load releases'));
      return resp.data ?? [];
    },
    enabled: !!productId,
  });
};

export const useCreateReleaseMutation = (productId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateReleaseRequest) => {
      const resp = await createRelease({ path: { product_id: productId }, body });
      if (resp.error) throw new Error('Failed to create release');
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.releases(productId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const usePublishReleaseMutation = (productId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) => {
      const resp = await publishRelease({ path: { id: releaseId } });
      if (resp.error) throw new Error('Failed to publish release');
      return resp.data;
    },
    onSuccess: () => {
      if (productId) qc.invalidateQueries({ queryKey: queryKeys.releases(productId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useWithdrawReleaseMutation = (productId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) => {
      const resp = await withdrawRelease({ path: { id: releaseId } });
      if (resp.error) throw new Error('Failed to withdraw release');
      return resp.data;
    },
    onSuccess: () => {
      if (productId) qc.invalidateQueries({ queryKey: queryKeys.releases(productId) });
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

export const useEmployeesQuery = (orgId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.employees(orgId ?? ''),
    queryFn: async () => {
      if (!orgId) return [];
      const resp = await listEmployees({ path: { id: orgId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load organization employees'));
      return resp.data ?? [];
    },
    enabled: !!orgId && enabled,
  });
};

export const useCreateEmployeeMutation = (orgId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateEmployeeRequest) => {
      const resp = await createEmployee({ path: { id: orgId }, body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to create employee'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employees(orgId) });
      qc.invalidateQueries({ queryKey: queryKeys.audit });
    },
  });
};

export const useDepartmentsQuery = (orgId?: string | null) => {
  return useQuery({
    queryKey: queryKeys.departments(orgId ?? ''),
    queryFn: async () => {
      if (!orgId) return [];
      const resp = await listDepartments({ path: { id: orgId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load organization departments'));
      return resp.data ?? [];
    },
    enabled: !!orgId,
  });
};

export const useRolesQuery = (orgId?: string | null, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.roles(orgId ?? ''),
    queryFn: async () => {
      if (!orgId) return [];
      const resp = await listRoles({ path: { id: orgId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load organization roles'));
      return resp.data ?? [];
    },
    enabled: !!orgId && enabled,
  });
};

export const useCreateRoleMutation = (orgId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateRoleRequest) => {
      const resp = await createRole({ path: { id: orgId }, body });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to create role'));
      return resp.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.roles(orgId) });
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
