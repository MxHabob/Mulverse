import {
  createApplication,
  attachApplicationToOrg,
  createCompanyDepartment,
  createCompanyEmployee,
  createCompanyRole,
  createChannel,
  createCustomer,
  createCustomerRole,
  createEndpoint,
  createEdition,
  createEntitlement,
  createLimit,
  createLicense,
  createPlan,
  createRelease,
  createUser,
  deactivateActivation,
  deleteApplication,
  deleteCompanyDepartment,
  deleteCompanyEmployee,
  deleteCompanyRole,
  deleteCustomer,
  deleteEdition,
  deleteEntitlement,
  deleteLimit,
  deletePlan,
  deleteUser,
  deleteRole,
  generateKey,
  generateKeysBatch,
  getApplicationDashboard,
  getActivePublicKey,
  getCompanyDepartmentResources,
  getFleetOverview,
  getLicenseDetails,
  getOrganizationOverview,
  getPlan,
  issueApiKey,
  listAllDeployments,
  listApiKeys,
  listCompanyRoles,
  listOrgApplications,
  listEndpoints,
  listDeployments,
  listEntitlements,
  listEditions,
  listChannels,
  listApplications,
  listApplicationDashboards,
  listApplicationInstances,
  listCompanyDepartments,
  listCompanyEmployees,
  listCustomers,
  getCustomer,
  listMembers,
  listInvitations,
  listCustomerRoles,
  listPermissions,
  listApplicationCustomers,
  listKeysByApplication,
  listLicensesByApplication,
  listLimits,
  listPlans,
  reactivateLicense,
  revokeApiKey,
  revokeKey,
  revokeLicense,
  renewLicense,
  suspendLicense,
  listActivationsByLicense,
  listRecentAudit,
  listReleases,
  listArtifacts,
  listTrialDevices,
  listUsers,
  inviteMember,
  revokeInvitation,
  listMemberRoles,
  assignMemberRole,
  removeMemberRole,
  publishRelease,
  restoreRelease,
  withdrawRelease,
  updateApplication,
  updateCompanyDepartment,
  updateCompanyDepartmentResources,
  updateCompanyEmployee,
  updateCompanyRole,
  updateCurrentUser,
  updateCustomer,
  updateDeployment,
  updateEndpoint,
  updateEdition,
  updateKey,
  updateLicense,
  updatePlan,
  updateRole,
  updateTrialDeviceCustomer,
  updateTrialDeviceStatus,
  updateUser,
  createPermission,
  deletePermission,
  listCompanyRolePermissions,
  setCompanyRolePermissions,
  getEditorialOverview,
  adminListMediaCategories,
  adminListMediaTags,
  adminListEditorialPosts,
  adminGetEditorialPost,
  adminCreateEditorialPost,
  adminUpdateEditorialPost,
  adminDeleteEditorialPost,
  adminListEditorialPostRevisions,
  adminListMediaAssets,
  adminCreateMediaAsset,
  adminUpdateMediaAsset,
  adminDeleteMediaAsset,
  adminListJobPostings,
  adminCreateJobPosting,
  adminUpdateJobPosting,
  adminDeleteJobPosting,
  adminListJobApplications,
  adminUpdateJobApplication,
  adminListContactInquiries,
  adminUpdateContactInquiry,
  type Application,
  type ApplicationDeployment,
  type Activation,
  type ApplicationDashboard,
  type ApplicationEdition,
  type ApplicationInstanceSummary,
  type ApplicationKeyView,
  type ApplicationCustomer,
  type ApplicationPlan,
  type EntitlementDefinition,
  type LimitDefinition,
  type ReleaseChannel,
  type AuditEvent,
  type DeploymentEndpoint,
  type Department,
  type DepartmentResources,
  type Employee,
  type FleetApplicationSummary,
  type FleetCustomerItem,
  type FleetInstallationItem,
  type FleetOverviewResponse,
  type FleetSummary,
  type GeneratedServiceApiKey,
  type ServiceApiKeyInfo,
  type OrganizationOverview,
  type Customer,
  type License,
  type LicenseDetails,
  type Release,
  type ReleaseArtifact,
  type TrialDeviceDto,
  type User,
  type Role,
  type Permission,
  type CustomerMembership,
  type CustomerInvitation,
  type InviteMemberRequest,
  type CreateRoleRequest,
  type UpdateRoleRequest,
  type GenerateKeyRequest,
  type GenerateKeysBatchRequest,
  type GeneratedKeyResponse,
  type RevokeKeyRequest,
  type RevokeLicenseRequest,
  type RenewLicenseRequest,
  type UpdateApplicationKeyRequest,
  type CreateDepartmentRequest,
  type CreateCompanyRoleRequest,
  type CreateDeploymentEndpointRequest,
  type CreateEditionRequest,
  type CreateEntitlementRequest,
  type CreateLimitRequest,
  type CreateChannelRequest,
  type CreateEmployeeRequest,
  type CreateLicenseRequest,
  type CreatePlanRequest,
  type CreateReleaseRequest,
  type CreateUserRequest,
  type UpdateApplicationRequest,
  type UpdateDepartmentRequest,
  type UpdateDepartmentResourcesRequest,
  type UpdateDeploymentEndpointRequest,
  type UpdateDeploymentRequest,
  type UpdateEditionRequest,
  type UpdateEmployeeRequest,
  type UpdateLicenseRequest,
  type UpdatePlanRequest,
  type UpdateTrialCustomerRequest,
  type UpdateTrialStatusRequest,
  type UpdateUserRequest,
  type CreatePermissionRequest,
  type EditorialOverviewDto,
  type EditorialPost,
  type EditorialPostRevision,
  type MediaCategory,
  type MediaTag,
  type MediaAsset,
  type CreateEditorialPostRequest,
  type UpdateEditorialPostRequest,
  type CreateMediaAssetRequest,
  type UpdateMediaAssetRequest,
  type JobPosting,
  type JobApplication,
  type CreateJobPostingRequest,
  type UpdateJobPostingRequest,
  type UpdateJobApplicationRequest,
  type ContactInquiry,
  type UpdateContactInquiryRequest,
} from "@mulverse/sdk";
import { queryOptions, type QueryClient } from "@tanstack/svelte-query";
import { extractErrorMessage } from "./api";

export type DashboardResource =
  | "applications"
  | "customers"
  | "fleet"
  | "departments"
  | "employees"
  | "plans"
  | "editions"
  | "entitlements"
  | "limits"
  | "licenses"
  | "keys"
  | "releases"
  | "trials"
  | "users"
  | "roles"
  | "deployments"
  | "integrations"
  | "audit"
  | "settings"
  | "overview"
  | "editor"
  | "company";

export type DashboardRecord = Record<string, unknown>;

export type ApplicationInstance = {
  id: string;
  customerId: string;
  customerName: string;
  environment: string | null;
  status: string;
};

export const dashboardQueryKeys = {
  all: ["dashboard"] as const,
  applications: () => ["dashboard", "applications"] as const,
  applicationDashboards: () => ["dashboard", "application-dashboards"] as const,
  applicationInstances: (applicationId: string) =>
    ["dashboard", "applications", applicationId, "instances"] as const,
  resource: (resource: DashboardResource, applicationId: string) =>
    ["dashboard", "resource", resource, applicationId] as const,
  instanceResource: (
    resource: DashboardResource,
    applicationId: string,
    instanceId: string,
  ) => ["dashboard", "resource", resource, applicationId, instanceId] as const,
  overview: (applicationId: string) =>
    ["dashboard", "overview", applicationId] as const,
  organizationOverview: () => ["dashboard", "organization-overview"] as const,
  fleet: (applicationId?: string) =>
    ["dashboard", "fleet", applicationId ?? "all"] as const,
  deployments: () => ["dashboard", "deployments"] as const,
  companyRoles: () => ["dashboard", "company-roles"] as const,
  companyRolePermissions: (roleId: string) =>
    ["dashboard", "company-roles", roleId, "permissions"] as const,
  editorialOverview: () => ["dashboard", "editorial", "overview"] as const,
  editorialCategories: () => ["dashboard", "editorial", "categories"] as const,
  editorialTags: () => ["dashboard", "editorial", "tags"] as const,
  editorialPosts: () => ["dashboard", "editorial", "posts"] as const,
  editorialPost: (id: string) =>
    ["dashboard", "editorial", "posts", id] as const,
  editorialPostRevisions: (id: string) =>
    ["dashboard", "editorial", "posts", id, "revisions"] as const,
  mediaAssets: () => ["dashboard", "media-assets"] as const,
  jobPostings: () => ["dashboard", "careers", "jobs"] as const,
  jobApplications: () => ["dashboard", "careers", "applications"] as const,
  contactInquiries: () => ["dashboard", "inquiries"] as const,
  departmentResources: (departmentId: string) =>
    ["dashboard", "company-departments", departmentId, "resources"] as const,
  applicationKeyOptions: (applicationId: string) =>
    ["dashboard", "applications", applicationId, "key-options"] as const,
  resourceCreateOptions: (resource: DashboardResource, applicationId: string) =>
    ["dashboard", "resource-create-options", resource, applicationId] as const,
  licenseDetails: (id: string) => ["dashboard", "licenses", id] as const,
  planDetails: (id: string) => ["dashboard", "plans", id] as const,
  releaseArtifacts: (id: string) =>
    ["dashboard", "releases", id, "artifacts"] as const,
  customerAccess: (id: string) =>
    ["dashboard", "customers", id, "access"] as const,
  membershipRoles: (customerId: string, membershipId: string) =>
    [
      "dashboard",
      "customers",
      customerId,
      "members",
      membershipId,
      "roles",
    ] as const,
};

async function unwrap<T>(
  request: Promise<{ data?: T; error?: unknown }>,
  label: string,
): Promise<T> {
  const response = await request;
  if (response.error)
    throw new Error(extractErrorMessage(response.error, label));
  if (response.data === undefined) throw new Error(label);
  return response.data;
}

async function expectSuccess(
  request: Promise<{ error?: unknown }>,
  label: string,
): Promise<void> {
  const response = await request;
  if (response.error)
    throw new Error(extractErrorMessage(response.error, label));
}

function records<T extends object>(items: T[]): DashboardRecord[] {
  return items.map((item) => item as DashboardRecord);
}

async function fetchApplicationInstances(
  applicationId: string,
): Promise<ApplicationInstance[]> {
  const instances = await unwrap<ApplicationInstanceSummary[]>(
    listApplicationInstances({ path: { id: applicationId } }),
    "Could not load application instances.",
  );
  return instances.map((instance) => ({
    id: instance.id,
    customerId: instance.customer_id,
    customerName: instance.customer_name,
    environment: instance.environment?.trim() || null,
    status: instance.status,
  }));
}

export function applicationInstancesQueryOptions(applicationId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.applicationInstances(applicationId),
    queryFn: () => fetchApplicationInstances(applicationId),
    enabled: Boolean(applicationId),
  });
}

async function fetchResource(
  resource: DashboardResource,
  applicationId: string,
  instanceId = "",
): Promise<DashboardRecord[]> {
  const instanceCustomer = instanceId
    ? (
        await unwrap<ApplicationCustomer[]>(
          listApplicationCustomers({ path: { application_id: applicationId } }),
          "Could not load application customers.",
        )
      ).find((relationship) => relationship.id === instanceId)
    : undefined;
  if (instanceId && !instanceCustomer) return [];

  switch (resource) {
    case "applications":
      return records(
        await unwrap<Application[]>(
          listApplications({}),
          "Could not load applications.",
        ),
      );
    case "customers": {
      const customers = await unwrap<Customer[]>(
        listCustomers({}),
        "Could not load customers.",
      );
      if (!applicationId) return records(customers);
      const relationships = instanceCustomer
        ? [instanceCustomer]
        : await unwrap<ApplicationCustomer[]>(
            listApplicationCustomers({
              path: { application_id: applicationId },
            }),
            "Could not load customers for this application.",
          );
      const customersById = new Map(
        customers.map((customer) => [customer.id, customer]),
      );
      return relationships
        .filter((relationship) => !instanceId || relationship.id === instanceId)
        .flatMap((relationship) => {
          const customer = customersById.get(relationship.customer_id);
          return customer
            ? [
                {
                  ...customer,
                  status: relationship.status,
                  created_at: relationship.created_at,
                  relationship_id: relationship.id,
                },
              ]
            : [];
        });
    }
    case "departments":
      return records(
        await unwrap<Department[]>(
          listCompanyDepartments({}),
          "Could not load departments.",
        ),
      );
    case "plans": {
      if (!applicationId || instanceId) return [];
      const plans = await unwrap<ApplicationPlan[]>(
        listPlans({ path: { application_id: applicationId } }),
        "Could not load plans.",
      );
      return records(
        plans.map((plan) => ({
          ...plan,
          entitlements_count: plan.entitlements.length,
          limits_count: plan.limits.length,
        })),
      );
    }
    case "editions":
      if (!applicationId || instanceId) return [];
      return records(
        await unwrap<ApplicationEdition[]>(
          listEditions({ path: { application_id: applicationId } }),
          "Could not load editions.",
        ),
      );
    case "entitlements":
      if (!applicationId || instanceId) return [];
      return records(
        await unwrap<EntitlementDefinition[]>(
          listEntitlements({ path: { application_id: applicationId } }),
          "Could not load entitlement definitions.",
        ),
      );
    case "limits":
      if (!applicationId || instanceId) return [];
      return records(
        await unwrap<LimitDefinition[]>(
          listLimits({ path: { application_id: applicationId } }),
          "Could not load limit definitions.",
        ),
      );
    case "licenses":
      if (!applicationId) return [];
      {
        const licenses = await unwrap<License[]>(
          listLicensesByApplication({
            path: { application_id: applicationId },
          }),
          "Could not load licenses.",
        );
        return records(
          instanceId
            ? licenses.filter(
                (license) => license.application_customer_id === instanceId,
              )
            : licenses,
        );
      }
    case "keys":
      if (!applicationId) return [];
      {
        const keys = await unwrap<ApplicationKeyView[]>(
          listKeysByApplication({ path: { application_id: applicationId } }),
          "Could not load application keys.",
        );
        return records(
          instanceId
            ? keys.filter(
                (key) =>
                  key.issued_to_customer_id === instanceCustomer?.customer_id,
              )
            : keys,
        );
      }
    case "releases":
      if (!applicationId || instanceId) return [];
      return records(
        await unwrap<Release[]>(
          listReleases({ path: { application_id: applicationId } }),
          "Could not load releases.",
        ),
      );
    case "trials": {
      const response = await unwrap<{ devices: TrialDeviceDto[] }>(
        listTrialDevices({
          query: applicationId ? { application_id: applicationId } : {},
        }),
        "Could not load trial devices.",
      );
      return records(
        instanceId
          ? response.devices.filter(
              (device) => device.customer_id === instanceCustomer?.customer_id,
            )
          : response.devices,
      );
    }
    case "employees":
      return records(
        await unwrap<Employee[]>(
          listCompanyEmployees({}),
          "Could not load internal team members.",
        ),
      );
    case "company":
      return fetchResource("employees", applicationId);
    case "users":
      return records(
        await unwrap<User[]>(listUsers({}), "Could not load team members."),
      );
    case "audit":
      return records(
        await unwrap<AuditEvent[]>(
          listRecentAudit({}),
          "Could not load audit events.",
        ),
      );
    case "overview":
      return fetchResource("applications", applicationId);
    case "settings":
    case "deployments":
      return records(
        await unwrap<ApplicationDeployment[]>(
          listAllDeployments(),
          "Could not load deployments.",
        ),
      );
    case "roles":
      return records(
        await unwrap<Role[]>(
          listCompanyRoles(),
          "Could not load company roles.",
        ),
      );
    default:
      return [];
  }
}

export function applicationsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.applications(),
    queryFn: () => fetchResource("applications", ""),
  });
}

export function applicationDashboardsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.applicationDashboards(),
    queryFn: () =>
      unwrap<ApplicationDashboard[]>(
        listApplicationDashboards({}),
        "Could not load application dashboards.",
      ),
  });
}

export function resourceQueryOptions(
  resource: DashboardResource,
  applicationId: string,
  instanceId = "",
) {
  return queryOptions({
    queryKey: instanceId
      ? dashboardQueryKeys.instanceResource(resource, applicationId, instanceId)
      : dashboardQueryKeys.resource(resource, applicationId),
    queryFn: () => fetchResource(resource, applicationId, instanceId),
  });
}

export function releaseArtifactsQueryOptions(releaseId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.releaseArtifacts(releaseId),
    queryFn: () =>
      unwrap<ReleaseArtifact[]>(
        listArtifacts({ path: { id: releaseId } }),
        "Could not load release artifacts.",
      ),
    enabled: Boolean(releaseId),
  });
}

export type CustomerAccessData = {
  customer: Customer;
  members: CustomerMembership[];
  invitations: CustomerInvitation[];
  roles: Role[];
  permissions: Permission[];
  users: User[];
};

export function customerAccessQueryOptions(customerId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.customerAccess(customerId),
    enabled: Boolean(customerId),
    queryFn: async (): Promise<CustomerAccessData> => {
      const [customer, members, invitations, roles, permissions, users] =
        await Promise.all([
          unwrap<Customer>(
            getCustomer({ path: { id: customerId } }),
            "Could not load customer.",
          ),
          unwrap<CustomerMembership[]>(
            listMembers({ path: { id: customerId } }),
            "Could not load customer members.",
          ),
          unwrap<CustomerInvitation[]>(
            listInvitations({ path: { id: customerId } }),
            "Could not load customer invitations.",
          ),
          unwrap<Role[]>(
            listCustomerRoles({ path: { id: customerId } }),
            "Could not load customer roles.",
          ),
          unwrap<Permission[]>(
            listPermissions({}),
            "Could not load available permissions.",
          ),
          unwrap<User[]>(
            listUsers({ query: { limit: 500, offset: 0 } }),
            "Could not load users.",
          ),
        ]);
      return { customer, members, invitations, roles, permissions, users };
    },
  });
}

export function membershipRolesQueryOptions(
  customerId: string,
  membershipId: string,
) {
  return queryOptions({
    queryKey: dashboardQueryKeys.membershipRoles(customerId, membershipId),
    enabled: Boolean(customerId && membershipId),
    queryFn: () =>
      unwrap<Role[]>(
        listMemberRoles({
          path: { id: customerId, membership_id: membershipId },
        }),
        "Could not load member roles.",
      ),
  });
}

export function applicationKeysQueryOptions(applicationId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.resource("keys", applicationId),
    queryFn: () =>
      unwrap<ApplicationKeyView[]>(
        listKeysByApplication({ path: { application_id: applicationId } }),
        "Could not load application keys.",
      ),
    enabled: Boolean(applicationId),
  });
}

export type ApplicationOverviewData = ApplicationDashboard;

async function fetchApplicationOverview(
  applicationId: string,
  instanceId: string,
): Promise<ApplicationOverviewData> {
  return unwrap<ApplicationDashboard>(
    getApplicationDashboard({
      path: { id: applicationId },
      query: instanceId ? { instance_id: instanceId } : {},
    }),
    "Could not load application dashboard.",
  );
}

export function applicationOverviewQueryOptions(
  applicationId: string,
  instanceId = "",
) {
  return queryOptions({
    queryKey: [...dashboardQueryKeys.overview(applicationId), instanceId],
    queryFn: () => fetchApplicationOverview(applicationId, instanceId),
    enabled: Boolean(applicationId),
  });
}

export function applicationKeyOptionsQueryOptions(applicationId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.applicationKeyOptions(applicationId),
    enabled: Boolean(applicationId),
    queryFn: async () => {
      const [editions, plans] = await Promise.all([
        unwrap<ApplicationEdition[]>(
          listEditions({ path: { application_id: applicationId } }),
          "Could not load application editions.",
        ),
        unwrap<ApplicationPlan[]>(
          listPlans({ path: { application_id: applicationId } }),
          "Could not load application plans.",
        ),
      ]);
      return { editions, plans };
    },
  });
}

export type ResourceCreateOptions = {
  departments: Department[];
  users: User[];
  customers: Customer[];
  keys: ApplicationKeyView[];
  editions: ApplicationEdition[];
  entitlements: EntitlementDefinition[];
  limits: LimitDefinition[];
  plans: ApplicationPlan[];
  channels: ReleaseChannel[];
};

export function resourceCreateOptionsQueryOptions(
  resource: DashboardResource,
  applicationId: string,
) {
  return queryOptions({
    queryKey: dashboardQueryKeys.resourceCreateOptions(resource, applicationId),
    enabled:
      ["employees", "plans", "licenses", "releases", "trials"].includes(
        resource,
      ) &&
      (!["plans", "licenses", "releases"].includes(resource) ||
        Boolean(applicationId)),
    queryFn: async (): Promise<ResourceCreateOptions> => {
      const empty: ResourceCreateOptions = {
        departments: [],
        users: [],
        customers: [],
        keys: [],
        editions: [],
        entitlements: [],
        limits: [],
        plans: [],
        channels: [],
      };
      if (resource === "employees") {
        const [departments, users, employees] = await Promise.all([
          unwrap<Department[]>(
            listCompanyDepartments({}),
            "Could not load departments.",
          ),
          unwrap<User[]>(
            listUsers({ query: { limit: 500, offset: 0 } }),
            "Could not load platform users.",
          ),
          unwrap<Employee[]>(
            listCompanyEmployees({}),
            "Could not load employees.",
          ),
        ]);
        const linkedUserIds = new Set(
          employees
            .map((employee) => employee.user_id)
            .filter((id): id is string => Boolean(id)),
        );
        return {
          ...empty,
          departments,
          users: users.filter(
            (user) =>
              user.status !== "deactivated" && !linkedUserIds.has(user.id),
          ),
        };
      }

      if (resource === "trials") {
        const customers = await unwrap<Customer[]>(
          listCustomers({}),
          "Could not load customers.",
        );
        if (!applicationId) return { ...empty, customers };
        const relationships = await unwrap<ApplicationCustomer[]>(
          listApplicationCustomers({ path: { application_id: applicationId } }),
          "Could not load customers for this application.",
        );
        const activeCustomerIds = new Set(
          relationships
            .filter((item) => item.status === "active")
            .map((item) => item.customer_id),
        );
        return {
          ...empty,
          customers: customers.filter(
            (customer) =>
              customer.status === "active" &&
              activeCustomerIds.has(customer.id),
          ),
        };
      }
      if (resource === "plans") {
        const [editions, entitlements, limits] = await Promise.all([
          unwrap<ApplicationEdition[]>(
            listEditions({ path: { application_id: applicationId } }),
            "Could not load application editions.",
          ),
          unwrap<EntitlementDefinition[]>(
            listEntitlements({ path: { application_id: applicationId } }),
            "Could not load entitlement definitions.",
          ),
          unwrap<LimitDefinition[]>(
            listLimits({ path: { application_id: applicationId } }),
            "Could not load limit definitions.",
          ),
        ]);
        return {
          ...empty,
          editions,
          entitlements,
          limits,
        };
      }
      if (resource === "licenses") {
        const [
          customers,
          keys,
          editions,
          plans,
          entitlements,
          limits,
          relationships,
        ] = await Promise.all([
          unwrap<Customer[]>(listCustomers({}), "Could not load customers."),
          unwrap<ApplicationKeyView[]>(
            listKeysByApplication({ path: { application_id: applicationId } }),
            "Could not load application keys.",
          ),
          unwrap<ApplicationEdition[]>(
            listEditions({ path: { application_id: applicationId } }),
            "Could not load application editions.",
          ),
          unwrap<ApplicationPlan[]>(
            listPlans({ path: { application_id: applicationId } }),
            "Could not load application plans.",
          ),
          unwrap<EntitlementDefinition[]>(
            listEntitlements({ path: { application_id: applicationId } }),
            "Could not load entitlement definitions.",
          ),
          unwrap<LimitDefinition[]>(
            listLimits({ path: { application_id: applicationId } }),
            "Could not load limit definitions.",
          ),
          unwrap<ApplicationCustomer[]>(
            listApplicationCustomers({
              path: { application_id: applicationId },
            }),
            "Could not load customers for this application.",
          ),
        ]);
        const activeCustomerIds = new Set(
          relationships
            .filter((item) => item.status === "active")
            .map((item) => item.customer_id),
        );
        return {
          ...empty,
          customers: customers.filter(
            (customer) =>
              customer.status === "active" &&
              activeCustomerIds.has(customer.id),
          ),
          keys,
          editions,
          plans,
          entitlements,
          limits,
        };
      }
      if (resource === "releases") {
        return {
          ...empty,
          channels: await unwrap<ReleaseChannel[]>(
            listChannels({ path: { application_id: applicationId } }),
            "Could not load release channels.",
          ),
        };
      }
      return empty;
    },
  });
}

export function licenseDetailsQueryOptions(id: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.licenseDetails(id),
    enabled: Boolean(id && id !== "00000000-0000-0000-0000-000000000000"),
    queryFn: () =>
      unwrap<LicenseDetails>(
        getLicenseDetails({ path: { id } }),
        "Could not load license details.",
      ),
  });
}

export function licenseActivationsQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["dashboard", "licenses", id, "activations"] as const,
    enabled: Boolean(id && id !== "00000000-0000-0000-0000-000000000000"),
    queryFn: () =>
      unwrap<Activation[]>(
        listActivationsByLicense({ path: { id } }),
        "Could not load license activations.",
      ),
  });
}

export function planDetailsQueryOptions(id: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.planDetails(id),
    enabled: Boolean(id && id !== "00000000-0000-0000-0000-000000000000"),
    queryFn: () =>
      unwrap<ApplicationPlan>(
        getPlan({ path: { id } }),
        "Could not load plan details.",
      ),
  });
}

async function generateApplicationKeyRecord(
  applicationId: string,
  input: GenerateKeyRequest,
): Promise<GeneratedKeyResponse> {
  return unwrap(
    generateKey({ path: { application_id: applicationId }, body: input }),
    "Could not generate an application key.",
  );
}

async function generateApplicationKeysBatchRecord(
  applicationId: string,
  input: GenerateKeysBatchRequest,
): Promise<GeneratedKeyResponse[]> {
  return unwrap(
    generateKeysBatch({ path: { application_id: applicationId }, body: input }),
    "Could not generate application keys.",
  );
}

async function updateApplicationKeyRecord(
  id: string,
  input: UpdateApplicationKeyRequest,
): Promise<ApplicationKeyView> {
  return unwrap(
    updateKey({ path: { id }, body: input }),
    "Could not update the application key.",
  );
}

async function revokeApplicationKeyRecord(
  id: string,
  input: RevokeKeyRequest,
): Promise<ApplicationKeyView> {
  return unwrap(
    revokeKey({ path: { id }, body: input }),
    "Could not revoke the application key.",
  );
}

function invalidateApplicationKeys(
  queryClient: QueryClient,
  applicationId: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: dashboardQueryKeys.resource("keys", applicationId),
  });
}

export function generateApplicationKeyMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: GenerateKeyRequest) =>
      generateApplicationKeyRecord(applicationId, input),
    onSuccess: () => invalidateApplicationKeys(queryClient, applicationId),
  };
}

export function generateApplicationKeysBatchMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: GenerateKeysBatchRequest) =>
      generateApplicationKeysBatchRecord(applicationId, input),
    onSuccess: () => invalidateApplicationKeys(queryClient, applicationId),
  };
}

export function updateApplicationKeyMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateApplicationKeyRequest;
    }) => updateApplicationKeyRecord(id, input),
    onSuccess: () => invalidateApplicationKeys(queryClient, applicationId),
  };
}

export function revokeApplicationKeyMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: ({ id, input }: { id: string; input: RevokeKeyRequest }) =>
      revokeApplicationKeyRecord(id, input),
    onSuccess: () => invalidateApplicationKeys(queryClient, applicationId),
  };
}

async function createApplicationRecord(input: {
  name: string;
  slug: string;
  stable_key: string;
  description?: string;
}): Promise<Application> {
  return unwrap(
    createApplication({
      body: { ...input, application_type: "web_application" },
    }),
    "Could not create application.",
  );
}

async function createCustomerRecord(input: {
  name: string;
  slug: string;
}): Promise<Customer> {
  return unwrap(createCustomer({ body: input }), "Could not create customer.");
}

async function updateCustomerRecord(
  id: string,
  input: {
    name: string;
    slug: string;
    status: "active" | "suspended" | "terminated";
  },
): Promise<Customer> {
  return unwrap(
    updateCustomer({ path: { id }, body: input }),
    "Could not update customer.",
  );
}

async function createDepartmentRecord(
  input: CreateDepartmentRequest,
): Promise<Department> {
  return unwrap(
    createCompanyDepartment({ body: input }),
    "Could not create department.",
  );
}

async function createChannelRecord(
  applicationId: string,
  input: CreateChannelRequest,
): Promise<ReleaseChannel> {
  return unwrap(
    createChannel({ path: { application_id: applicationId }, body: input }),
    "Could not create release channel.",
  );
}

async function createEmployeeRecord(
  input: CreateEmployeeRequest,
): Promise<Employee> {
  return unwrap(
    createCompanyEmployee({ body: input }),
    "Could not create employee.",
  );
}

async function createUserRecord(input: CreateUserRequest): Promise<User> {
  return unwrap(createUser({ body: input }), "Could not create user.");
}

async function createPlanRecord(
  applicationId: string,
  input: CreatePlanRequest,
): Promise<ApplicationPlan> {
  return unwrap(
    createPlan({ path: { application_id: applicationId }, body: input }),
    "Could not create plan.",
  );
}

async function createEntitlementRecord(
  applicationId: string,
  input: CreateEntitlementRequest,
): Promise<EntitlementDefinition> {
  return unwrap(
    createEntitlement({ path: { application_id: applicationId }, body: input }),
    "Could not create entitlement definition.",
  );
}

async function createLimitRecord(
  applicationId: string,
  input: CreateLimitRequest,
): Promise<LimitDefinition> {
  return unwrap(
    createLimit({ path: { application_id: applicationId }, body: input }),
    "Could not create limit definition.",
  );
}

async function updatePlanRecord(
  id: string,
  input: UpdatePlanRequest,
): Promise<ApplicationPlan> {
  return unwrap(
    updatePlan({ path: { id }, body: input }),
    "Could not update plan.",
  );
}

async function createLicenseRecord(
  input: CreateLicenseRequest,
): Promise<LicenseDetails> {
  return unwrap(
    createLicense({
      body: {
        ...input,
        edition_id: input.edition_id || undefined,
        plan_id: input.plan_id || undefined,
      },
    }),
    "Could not create license.",
  );
}

async function createReleaseRecord(
  applicationId: string,
  input: CreateReleaseRequest,
): Promise<Release> {
  return unwrap(
    createRelease({ path: { application_id: applicationId }, body: input }),
    "Could not create release.",
  );
}

async function updateUserRecord(
  id: string,
  input: UpdateUserRequest,
): Promise<User> {
  return unwrap(
    updateUser({ path: { id }, body: input }),
    "Could not update user.",
  );
}

async function updateApplicationRecord(
  id: string,
  input: UpdateApplicationRequest,
): Promise<Application> {
  return unwrap(
    updateApplication({ path: { id }, body: input }),
    "Could not update application.",
  );
}

async function updateLicenseRecord(
  id: string,
  input: UpdateLicenseRequest,
): Promise<LicenseDetails> {
  return unwrap(
    updateLicense({
      path: { id },
      body: {
        ...input,
        edition_id: input.edition_id || undefined,
        plan_id: input.plan_id || undefined,
        max_version: input.max_version?.trim() || undefined,
        min_version: input.min_version?.trim() || undefined,
      },
    }),
    "Could not update license.",
  );
}

async function suspendLicenseRecord(id: string): Promise<License> {
  return unwrap(suspendLicense({ path: { id } }), "Could not suspend license.");
}

async function revokeLicenseRecord(
  id: string,
  input: RevokeLicenseRequest,
): Promise<License> {
  return unwrap(
    revokeLicense({ path: { id }, body: input }),
    "Could not revoke license.",
  );
}

async function renewLicenseRecord(
  id: string,
  input: RenewLicenseRequest,
): Promise<License> {
  return unwrap(
    renewLicense({ path: { id }, body: input }),
    "Could not renew license.",
  );
}

async function updateTrialCustomerRecord(
  id: string,
  input: UpdateTrialCustomerRequest,
): Promise<TrialDeviceDto> {
  return unwrap(
    updateTrialDeviceCustomer({ path: { id }, body: input }),
    "Could not update trial customer.",
  );
}

async function updateTrialStatusRecord(
  id: string,
  input: UpdateTrialStatusRequest,
): Promise<TrialDeviceDto> {
  return unwrap(
    updateTrialDeviceStatus({ path: { id }, body: input }),
    "Could not update trial status.",
  );
}

async function deleteDashboardRecord(
  resource:
    | "applications"
    | "customers"
    | "plans"
    | "editions"
    | "users"
    | "entitlements"
    | "limits"
    | "departments"
    | "employees",
  id: string,
  applicationId: string,
): Promise<void> {
  if (!id) throw new Error("Cannot delete a record without an ID.");
  if (resource === "customers" && applicationId) {
    throw new Error(
      "Customers cannot be deleted from an application resource list.",
    );
  }
  if (resource === "applications") {
    const response = await deleteApplication({ path: { id } });
    if (response.error)
      throw new Error(
        extractErrorMessage(response.error, "Could not delete application."),
      );
    return;
  }
  if (resource === "customers") {
    await unwrap(
      deleteCustomer({ path: { id } }),
      "Could not delete customer.",
    );
    return;
  }
  if (resource === "plans") {
    const response = await deletePlan({ path: { id } });
    if (response.error)
      throw new Error(
        extractErrorMessage(response.error, "Could not delete plan."),
      );
    return;
  }
  if (resource === "editions") {
    await expectSuccess(
      deleteEdition({ path: { id } }),
      "Could not delete edition.",
    );
    return;
  }
  if (resource === "entitlements") {
    await expectSuccess(
      deleteEntitlement({ path: { id } }),
      "Could not delete entitlement.",
    );
    return;
  }
  if (resource === "limits") {
    await expectSuccess(
      deleteLimit({ path: { id } }),
      "Could not delete usage limit.",
    );
    return;
  }
  if (resource === "departments") {
    await expectSuccess(
      deleteCompanyDepartment({ path: { id } }),
      "Could not delete department.",
    );
    return;
  }
  if (resource === "employees") {
    await expectSuccess(
      deleteCompanyEmployee({ path: { id } }),
      "Could not delete employee.",
    );
    return;
  }
  await expectSuccess(deleteUser({ path: { id } }), "Could not delete user.");
}

async function updateResourceCell(
  resource: DashboardResource,
  id: string,
  field: string,
  value: unknown,
): Promise<void> {
  const text =
    typeof value === "string" ? value.trim() : String(value ?? "").trim();
  if (!id) throw new Error("Cannot save a record without an ID.");
  if (!text) throw new Error("This field cannot be empty.");

  if (resource === "customers" && field === "name") {
    await unwrap(
      updateCustomer({ path: { id }, body: { name: text } }),
      "Could not update customer name.",
    );
    return;
  }
  if (resource === "customers" && field === "slug") {
    await unwrap(
      updateCustomer({ path: { id }, body: { slug: text } }),
      "Could not update customer slug.",
    );
    return;
  }
  if (resource === "customers" && field === "status") {
    if (text !== "active" && text !== "suspended" && text !== "terminated") {
      throw new Error("Choose a valid customer status.");
    }
    await unwrap(
      updateCustomer({ path: { id }, body: { status: text } }),
      "Could not update customer status.",
    );
    return;
  }
  if (resource === "plans" && field === "name") {
    await unwrap(
      updatePlan({ path: { id }, body: { name: text } }),
      "Could not update plan name.",
    );
    return;
  }
  if (resource === "plans" && field === "display_order") {
    const displayOrder = typeof value === "number" ? value : Number(text);
    if (!Number.isInteger(displayOrder) || displayOrder < 0) {
      throw new Error("Order must be a non-negative whole number.");
    }
    await unwrap(
      updatePlan({ path: { id }, body: { display_order: displayOrder } }),
      "Could not update plan order.",
    );
    return;
  }
  if (resource === "plans" && field === "status") {
    if (text !== "active" && text !== "deprecated" && text !== "disabled") {
      throw new Error("Choose a valid plan status.");
    }
    await unwrap(
      updatePlan({ path: { id }, body: { status: text } }),
      "Could not update plan status.",
    );
    return;
  }
  if (resource === "users" && field === "first_name") {
    await updateUserRecord(id, { first_name: text });
    return;
  }
  if (resource === "users" && field === "status") {
    if (
      text !== "active" &&
      text !== "invited" &&
      text !== "suspended" &&
      text !== "deactivated"
    ) {
      throw new Error("Choose a valid user status.");
    }
    await updateUserRecord(id, { status: text });
    return;
  }
  throw new Error("This field cannot be edited here.");
}

async function checkPlatformConnection(): Promise<void> {
  await unwrap(getActivePublicKey({}), "Could not connect to the platform.");
}

export function createApplicationMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createApplicationRecord,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all }),
  };
}

export function createCustomerMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createCustomerRecord,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all }),
  };
}

export function updateCustomerMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: {
        name: string;
        slug: string;
        status: "active" | "suspended" | "terminated";
      };
    }) => updateCustomerRecord(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all }),
  };
}

function invalidateDashboard(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
}

export function createDepartmentMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createDepartmentRecord,
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createChannelMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: CreateChannelRequest) =>
      createChannelRecord(applicationId, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createEmployeeMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createEmployeeRecord,
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createUserMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createUserRecord,
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createPlanMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: CreatePlanRequest) =>
      createPlanRecord(applicationId, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createEntitlementMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: CreateEntitlementRequest) =>
      createEntitlementRecord(applicationId, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createLimitMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: CreateLimitRequest) =>
      createLimitRecord(applicationId, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createCustomerRoleMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: (input: CreateRoleRequest) =>
      unwrap<Role>(
        createCustomerRole({ path: { id: customerId }, body: input }),
        "Could not create customer role.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.customerAccess(customerId),
      }),
  };
}

export function updateCustomerRoleMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateRoleRequest }) =>
      unwrap<Role>(
        updateRole({ path: { id: customerId, role_id: id }, body: input }),
        "Could not update customer role.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.customerAccess(customerId),
      }),
  };
}

export function deleteCustomerRoleMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: (roleId: string) =>
      expectSuccess(
        deleteRole({ path: { id: customerId, role_id: roleId } }),
        "Could not delete customer role.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.customerAccess(customerId),
      }),
  };
}

export function inviteCustomerMemberMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: (input: InviteMemberRequest) =>
      unwrap(
        inviteMember({ path: { id: customerId }, body: input }),
        "Could not invite customer member.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.customerAccess(customerId),
      }),
  };
}

export function revokeCustomerInvitationMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: (invitationId: string) =>
      expectSuccess(
        revokeInvitation({
          path: { id: customerId, invitation_id: invitationId },
        }),
        "Could not revoke customer invitation.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.customerAccess(customerId),
      }),
  };
}

export function assignMemberRoleMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: ({
      membershipId,
      roleId,
    }: {
      membershipId: string;
      roleId: string;
    }) =>
      expectSuccess(
        assignMemberRole({
          path: { id: customerId, membership_id: membershipId },
          body: { role_id: roleId },
        }),
        "Could not assign role to member.",
      ),
    onSuccess: (_data: unknown, variables: { membershipId: string }) => {
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.membershipRoles(
          customerId,
          variables.membershipId,
        ),
      });
    },
  };
}

export function removeMemberRoleMutationOptions(
  queryClient: QueryClient,
  customerId: string,
) {
  return {
    mutationFn: ({
      membershipId,
      roleId,
    }: {
      membershipId: string;
      roleId: string;
    }) =>
      expectSuccess(
        removeMemberRole({
          path: {
            id: customerId,
            membership_id: membershipId,
            role_id: roleId,
          },
        }),
        "Could not remove role from member.",
      ),
    onSuccess: (_data: unknown, variables: { membershipId: string }) => {
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.membershipRoles(
          customerId,
          variables.membershipId,
        ),
      });
    },
  };
}

export function updatePlanMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdatePlanRequest }) =>
      updatePlanRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createLicenseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createLicenseRecord,
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createReleaseMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: CreateReleaseRequest) =>
      createReleaseRecord(applicationId, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function publishReleaseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, artifactIds }: { id: string; artifactIds: string[] }) =>
      unwrap(
        publishRelease({
          path: { id },
          body: { artifact_ids: artifactIds },
        }),
        "Could not publish release.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function withdrawReleaseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap(withdrawRelease({ path: { id } }), "Could not withdraw release."),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function restoreReleaseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap(restoreRelease({ path: { id } }), "Could not restore release."),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateTrialCustomerMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateTrialCustomerRequest;
    }) => updateTrialCustomerRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateTrialStatusMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateTrialStatusRequest;
    }) => updateTrialStatusRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateLicenseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateLicenseRequest }) =>
      updateLicenseRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function suspendLicenseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: suspendLicenseRecord,
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function revokeLicenseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: RevokeLicenseRequest }) =>
      revokeLicenseRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function renewLicenseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: RenewLicenseRequest }) =>
      renewLicenseRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateApplicationMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateApplicationRequest;
    }) => updateApplicationRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function deleteResourceMutationOptions(
  queryClient: QueryClient,
  resource:
    | "applications"
    | "customers"
    | "plans"
    | "editions"
    | "users"
    | "entitlements"
    | "limits"
    | "departments"
    | "employees",
  applicationId: string,
) {
  return {
    mutationFn: (id: string) =>
      deleteDashboardRecord(resource, id, applicationId),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateResourceCellMutationOptions(
  queryClient: QueryClient,
  resource: DashboardResource,
  applicationId: string,
) {
  return {
    mutationFn: ({
      id,
      field,
      value,
    }: {
      id: string;
      field: string;
      value: unknown;
    }) => updateResourceCell(resource, id, field, value),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.resource(resource, applicationId),
      }),
  };
}

export function platformConnectionMutationOptions() {
  return { mutationFn: checkPlatformConnection };
}

export function organizationOverviewQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.organizationOverview(),
    queryFn: () =>
      unwrap<OrganizationOverview>(
        getOrganizationOverview(),
        "Could not load organization overview.",
      ),
  });
}

export function deploymentsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.deployments(),
    queryFn: () =>
      unwrap<ApplicationDeployment[]>(
        listAllDeployments(),
        "Could not load deployments.",
      ),
  });
}

export function updateDeploymentMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateDeploymentRequest;
    }) =>
      unwrap<ApplicationDeployment>(
        updateDeployment({ path: { id }, body: input }),
        "Could not update deployment.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function companyRolesDataQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.companyRoles(),
    queryFn: async () => {
      const [roles, departments, permissions] = await Promise.all([
        unwrap<Role[]>(listCompanyRoles(), "Could not load company roles."),
        unwrap<Department[]>(
          listCompanyDepartments(),
          "Could not load company departments.",
        ),
        unwrap<Permission[]>(listPermissions(), "Could not load permissions."),
      ]);
      return { roles, departments, permissions };
    },
  });
}

export function createCompanyRoleMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: CreateCompanyRoleRequest) =>
      unwrap<Role>(
        createCompanyRole({ body: input }),
        "Could not create company role.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateCompanyRoleMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateRoleRequest }) =>
      unwrap<Role>(
        updateCompanyRole({ path: { id }, body: input }),
        "Could not update company role.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function deleteCompanyRoleMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      expectSuccess(
        deleteCompanyRole({ path: { id } }),
        "Could not delete company role.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function companyDepartmentResourcesQueryOptions(departmentId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.departmentResources(departmentId),
    queryFn: async () => {
      const [resources, applications, customers] = await Promise.all([
        unwrap<DepartmentResources>(
          getCompanyDepartmentResources({ path: { id: departmentId } }),
          "Could not load department resources.",
        ),
        unwrap<Application[]>(
          listApplications(),
          "Could not load applications.",
        ),
        unwrap<Customer[]>(listCustomers(), "Could not load customers."),
      ]);
      return { resources, applications, customers };
    },
    enabled: Boolean(departmentId),
  });
}

export function updateCompanyDepartmentResourcesMutationOptions(
  queryClient: QueryClient,
) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateDepartmentResourcesRequest;
    }) =>
      unwrap<DepartmentResources>(
        updateCompanyDepartmentResources({ path: { id }, body: input }),
        "Could not update department resources.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateCompanyDepartmentMutationOptions(
  queryClient: QueryClient,
) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateDepartmentRequest;
    }) =>
      unwrap<Department>(
        updateCompanyDepartment({ path: { id }, body: input }),
        "Could not update department.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateCompanyEmployeeMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateEmployeeRequest }) =>
      unwrap<Employee>(
        updateCompanyEmployee({ path: { id }, body: input }),
        "Could not update employee.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateUserMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateUserRequest }) =>
      updateUserRecord(id, input),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateCurrentUserMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: UpdateUserRequest) =>
      unwrap<User>(
        updateCurrentUser({ body: input }),
        "Could not update profile.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function orgApplicationsQueryOptions(customerId: string) {
  return queryOptions({
    queryKey: ["dashboard", "customers", customerId, "applications"] as const,
    queryFn: () =>
      unwrap<ApplicationCustomer[]>(
        listOrgApplications({ path: { id: customerId } }),
        "Could not load customer applications.",
      ),
    enabled: Boolean(customerId),
  });
}

export function serviceApiKeysQueryOptions(
  customerId: string,
  applicationCustomerId: string,
) {
  return queryOptions({
    queryKey: [
      "dashboard",
      "service-keys",
      customerId,
      applicationCustomerId,
    ] as const,
    queryFn: () =>
      unwrap<ServiceApiKeyInfo[]>(
        listApiKeys({
          path: {
            customer_id: customerId,
            application_customer_id: applicationCustomerId,
          },
        }),
        "Could not load service API keys.",
      ),
    enabled: Boolean(customerId && applicationCustomerId),
  });
}

export function attachApplicationMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      customerId,
      applicationId,
      environment,
    }: {
      customerId: string;
      applicationId: string;
      environment?: string;
    }) =>
      unwrap<ApplicationCustomer>(
        attachApplicationToOrg({
          path: { id: customerId },
          body: {
            application_id: applicationId,
            environment: environment || null,
          },
        }),
        "Could not attach application.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function issueServiceApiKeyMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      customerId,
      applicationCustomerId,
      name,
      licenseId,
      scopes,
    }: {
      customerId: string;
      applicationCustomerId: string;
      name?: string;
      licenseId?: string | null;
      scopes?: string[];
    }) =>
      unwrap<GeneratedServiceApiKey>(
        issueApiKey({
          path: {
            customer_id: customerId,
            application_customer_id: applicationCustomerId,
          },
          body: {
            name: name?.trim() || undefined,
            license_id: licenseId || undefined,
            scopes: scopes && scopes.length > 0 ? scopes : undefined,
          } as never,
        }),
        "Could not issue service API key.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function revokeServiceApiKeyMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      expectSuccess(
        revokeApiKey({ path: { id } }),
        "Could not revoke service API key.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function reactivateLicenseMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap<License>(
        reactivateLicense({ path: { id } }),
        "Could not reactivate license.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function deactivateActivationMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap<Activation>(
        deactivateActivation({ path: { id } }),
        "Could not deactivate device.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function deploymentEndpointsQueryOptions(deploymentId: string) {
  return queryOptions({
    queryKey: ["dashboard", "deployments", deploymentId, "endpoints"] as const,
    queryFn: () =>
      unwrap<DeploymentEndpoint[]>(
        listEndpoints({ path: { id: deploymentId } }),
        "Could not load deployment endpoints.",
      ),
    enabled: Boolean(deploymentId),
  });
}

export function createDeploymentEndpointMutationOptions(
  queryClient: QueryClient,
) {
  return {
    mutationFn: ({
      deploymentId,
      input,
    }: {
      deploymentId: string;
      input: CreateDeploymentEndpointRequest;
    }) =>
      unwrap<DeploymentEndpoint>(
        createEndpoint({ path: { id: deploymentId }, body: input }),
        "Could not create deployment endpoint.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateDeploymentEndpointMutationOptions(
  queryClient: QueryClient,
) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateDeploymentEndpointRequest;
    }) =>
      unwrap<DeploymentEndpoint>(
        updateEndpoint({ path: { id }, body: input }),
        "Could not update deployment endpoint.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function createEditionMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: (input: CreateEditionRequest) =>
      unwrap<ApplicationEdition>(
        createEdition({ path: { application_id: applicationId }, body: input }),
        "Could not create edition.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export function updateEditionMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateEditionRequest }) =>
      unwrap<ApplicationEdition>(
        updateEdition({ path: { id }, body: input }),
        "Could not update edition.",
      ),
    onSuccess: () => invalidateDashboard(queryClient),
  };
}

export type {
  FleetApplicationSummary,
  FleetCustomerItem,
  FleetInstallationItem,
  FleetOverviewResponse,
  FleetSummary,
};

export function fleetOverviewQueryOptions(
  token: string | null,
  applicationId?: string,
) {
  return queryOptions({
    queryKey: dashboardQueryKeys.fleet(applicationId),
    enabled: Boolean(token),
    queryFn: () =>
      unwrap<FleetOverviewResponse>(
        getFleetOverview({
          query: applicationId ? { application_id: applicationId } : undefined,
        }),
        "Could not load fleet overview.",
      ),
  });
}

// ─── Permissions & Role Permissions ──────────────────────────────────────────

export function createPermissionMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: CreatePermissionRequest) =>
      unwrap<Permission>(
        createPermission({ body: input }),
        "Could not create permission.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.companyRoles(),
      }),
  };
}

export function deletePermissionMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap<unknown>(
        deletePermission({ path: { id } }),
        "Could not delete permission.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.companyRoles(),
      }),
  };
}

export function companyRolePermissionsQueryOptions(roleId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.companyRolePermissions(roleId),
    enabled: Boolean(roleId),
    queryFn: () =>
      unwrap<Permission[]>(
        listCompanyRolePermissions({ path: { id: roleId } }),
        "Could not load role permissions.",
      ),
  });
}

export function setCompanyRolePermissionsMutationOptions(
  queryClient: QueryClient,
) {
  return {
    mutationFn: ({
      roleId,
      permissionIds,
    }: {
      roleId: string;
      permissionIds: string[];
    }) =>
      unwrap<Permission[]>(
        setCompanyRolePermissions({
          path: { id: roleId },
          body: { permission_ids: permissionIds },
        }),
        "Could not update role permissions.",
      ),
    onSuccess: (_data: Permission[], variables: { roleId: string }) => {
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.companyRolePermissions(variables.roleId),
      });
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.companyRoles(),
      });
    },
  };
}

// ─── Editorial Studio & Media Library ────────────────────────────────────────

export function editorialOverviewQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.editorialOverview(),
    queryFn: () =>
      unwrap<EditorialOverviewDto>(
        getEditorialOverview(),
        "Could not load editorial overview.",
      ),
  });
}

export function editorialCategoriesQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.editorialCategories(),
    queryFn: () =>
      unwrap<MediaCategory[]>(
        adminListMediaCategories(),
        "Could not load media categories.",
      ),
  });
}

export function editorialTagsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.editorialTags(),
    queryFn: () =>
      unwrap<MediaTag[]>(adminListMediaTags(), "Could not load media tags."),
  });
}

export function editorialPostsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.editorialPosts(),
    queryFn: () =>
      unwrap<EditorialPost[]>(
        adminListEditorialPosts(),
        "Could not load editorial posts.",
      ),
  });
}

export function editorialPostQueryOptions(id: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.editorialPost(id),
    enabled: Boolean(id && id !== "00000000-0000-0000-0000-000000000000"),
    queryFn: () =>
      unwrap<EditorialPost>(
        adminGetEditorialPost({ path: { id } }),
        "Could not load editorial post.",
      ),
  });
}

export function editorialPostRevisionsQueryOptions(id: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.editorialPostRevisions(id),
    enabled: Boolean(id && id !== "00000000-0000-0000-0000-000000000000"),
    queryFn: () =>
      unwrap<EditorialPostRevision[]>(
        adminListEditorialPostRevisions({ path: { id } }),
        "Could not load post revisions.",
      ),
  });
}

export function createEditorialPostMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: CreateEditorialPostRequest) =>
      unwrap<EditorialPost>(
        adminCreateEditorialPost({ body: input }),
        "Could not create editorial post.",
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialPosts(),
      });
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialOverview(),
      });
    },
  };
}

export function updateEditorialPostMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateEditorialPostRequest;
    }) =>
      unwrap<EditorialPost>(
        adminUpdateEditorialPost({ path: { id }, body: input }),
        "Could not update editorial post.",
      ),
    onSuccess: (updated: EditorialPost) => {
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialPosts(),
      });
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialPost(updated.id),
      });
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialPostRevisions(updated.id),
      });
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialOverview(),
      });
    },
  };
}

export function deleteEditorialPostMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap<unknown>(
        adminDeleteEditorialPost({ path: { id } }),
        "Could not delete editorial post.",
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialPosts(),
      });
      void queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.editorialOverview(),
      });
    },
  };
}

export function mediaAssetsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.mediaAssets(),
    queryFn: () =>
      unwrap<MediaAsset[]>(
        adminListMediaAssets(),
        "Could not load media assets.",
      ),
  });
}

export function createMediaAssetMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: CreateMediaAssetRequest) =>
      unwrap<MediaAsset>(
        adminCreateMediaAsset({ body: input }),
        "Could not create media asset.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.mediaAssets(),
      }),
  };
}

export function updateMediaAssetMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateMediaAssetRequest;
    }) =>
      unwrap<MediaAsset>(
        adminUpdateMediaAsset({ path: { id }, body: input }),
        "Could not update media asset.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.mediaAssets(),
      }),
  };
}

export function deleteMediaAssetMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap<unknown>(
        adminDeleteMediaAsset({ path: { id } }),
        "Could not delete media asset.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.mediaAssets(),
      }),
  };
}

// ─── Careers & Inquiries ─────────────────────────────────────────────────────

export function jobPostingsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.jobPostings(),
    queryFn: () =>
      unwrap<JobPosting[]>(
        adminListJobPostings(),
        "Could not load job postings.",
      ),
  });
}

export function createJobPostingMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: CreateJobPostingRequest) =>
      unwrap<JobPosting>(
        adminCreateJobPosting({ body: input }),
        "Could not create job posting.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.jobPostings(),
      }),
  };
}

export function updateJobPostingMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateJobPostingRequest;
    }) =>
      unwrap<JobPosting>(
        adminUpdateJobPosting({ path: { id }, body: input }),
        "Could not update job posting.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.jobPostings(),
      }),
  };
}

export function deleteJobPostingMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (id: string) =>
      unwrap<unknown>(
        adminDeleteJobPosting({ path: { id } }),
        "Could not delete job posting.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.jobPostings(),
      }),
  };
}

export function jobApplicationsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.jobApplications(),
    queryFn: () =>
      unwrap<JobApplication[]>(
        adminListJobApplications({ path: { job_posting_id: null } }),
        "Could not load job applications.",
      ),
  });
}

export function updateJobApplicationMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateJobApplicationRequest;
    }) =>
      unwrap<JobApplication>(
        adminUpdateJobApplication({ path: { id }, body: input }),
        "Could not update job application.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.jobApplications(),
      }),
  };
}

export function companyEmployeesQueryOptions() {
  return queryOptions({
    queryKey: ["dashboard", "company-employees"] as const,
    queryFn: () =>
      unwrap<Employee[]>(
        listCompanyEmployees(),
        "Could not load company employees.",
      ),
  });
}

export function companyDepartmentsQueryOptions() {
  return queryOptions({
    queryKey: ["dashboard", "company-departments"] as const,
    queryFn: () =>
      unwrap<Department[]>(
        listCompanyDepartments(),
        "Could not load company departments.",
      ),
  });
}

export function contactInquiriesQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.contactInquiries(),
    queryFn: () =>
      unwrap<ContactInquiry[]>(
        adminListContactInquiries(),
        "Could not load contact inquiries.",
      ),
  });
}

export function updateContactInquiryMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateContactInquiryRequest;
    }) =>
      unwrap<ContactInquiry>(
        adminUpdateContactInquiry({ path: { id }, body: input }),
        "Could not update contact inquiry.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.contactInquiries(),
      }),
  };
}
