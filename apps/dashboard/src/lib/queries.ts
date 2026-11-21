import {
  createApplication,
  createCustomer,
  generateKey,
  getApplicationDashboard,
  getActivePublicKey,
  listEditions,
  listApplications,
  listApplicationDashboards,
  listApplicationInstances,
  listCompanyDepartments,
  listCompanyEmployees,
  listCustomers,
  listKeysByApplication,
  listLicensesByApplication,
  listPlans,
  revokeKey,
  listOrgApplications,
  listRecentAudit,
  listReleases,
  listTrialDevices,
  listUsers,
  updateCustomer,
  updateKey,
  updatePlan,
  type Application,
  type ApplicationDashboard,
  type ApplicationEdition,
  type ApplicationInstanceSummary,
  type ApplicationKeyView,
  type ApplicationCustomer,
  type ApplicationPlan,
  type AuditEvent,
  type Department,
  type Employee,
  type Customer,
  type License,
  type Release,
  type TrialDeviceDto,
  type User,
  type GenerateKeyRequest,
  type GeneratedKeyResponse,
  type RevokeKeyRequest,
  type UpdateApplicationKeyRequest,
} from '@mulverse/sdk';
import { queryOptions, type QueryClient } from '@tanstack/svelte-query';
import { extractErrorMessage } from './api';

export type DashboardResource =
  | 'applications'
  | 'customers'
  | 'departments'
  | 'employees'
  | 'plans'
  | 'licenses'
  | 'keys'
  | 'releases'
  | 'trials'
  | 'users'
  | 'audit'
  | 'settings'
  | 'overview'
  | 'company';

export type DashboardRecord = Record<string, unknown>;

export type ApplicationInstance = {
  id: string;
  customerId: string;
  customerName: string;
  environment: string | null;
  status: string;
};

export const dashboardQueryKeys = {
  all: ['dashboard'] as const,
  applications: () => ['dashboard', 'applications'] as const,
  applicationDashboards: () => ['dashboard', 'application-dashboards'] as const,
  applicationInstances: (applicationId: string) =>
    ['dashboard', 'applications', applicationId, 'instances'] as const,
  resource: (resource: DashboardResource, applicationId: string) =>
    ['dashboard', 'resource', resource, applicationId] as const,
  instanceResource: (resource: DashboardResource, applicationId: string, instanceId: string) =>
    ['dashboard', 'resource', resource, applicationId, instanceId] as const,
  overview: (applicationId: string) => ['dashboard', 'overview', applicationId] as const,
  applicationKeyOptions: (applicationId: string) =>
    ['dashboard', 'applications', applicationId, 'key-options'] as const,
};

async function unwrap<T>(request: Promise<{ data?: T; error?: unknown }>, label: string): Promise<T> {
  const response = await request;
  if (response.error) throw new Error(extractErrorMessage(response.error, label));
  if (response.data === undefined) throw new Error(label);
  return response.data;
}

function records<T extends object>(items: T[]): DashboardRecord[] {
  return items.map((item) => item as DashboardRecord);
}

async function fetchApplicationInstances(applicationId: string): Promise<ApplicationInstance[]> {
  const instances = await unwrap<ApplicationInstanceSummary[]>(
    listApplicationInstances({ path: { id: applicationId } }),
    'Could not load application instances.',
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
  instanceId = '',
): Promise<DashboardRecord[]> {
  switch (resource) {
    case 'applications':
      return records(await unwrap<Application[]>(listApplications({}), 'Could not load applications.'));
    case 'customers': {
      const customers = await unwrap<Customer[]>(listCustomers({}), 'Could not load customers.');
      if (!applicationId) return records(customers);
      const relationships = await Promise.all(customers.map(async (customer) => {
        const attached = await unwrap<ApplicationCustomer[]>(
          listOrgApplications({ path: { id: customer.id } }),
          `Could not load applications for ${customer.name}.`,
        );
        return attached
          .filter((relationship) =>
            relationship.application_id === applicationId
            && (!instanceId || relationship.id === instanceId),
          )
          .map((relationship) => ({
            ...customer,
            status: relationship.status,
            created_at: relationship.created_at,
            relationship_id: relationship.id,
          }));
      }));
      return relationships.flat();
    }
    case 'departments':
      return records(await unwrap<Department[]>(
        listCompanyDepartments({}),
        'Could not load departments.',
      ));
    case 'plans':
      if (!applicationId) return [];
      return records(await unwrap<ApplicationPlan[]>(
        listPlans({ path: { application_id: applicationId } }),
        'Could not load plans.',
      ));
    case 'licenses':
      if (!applicationId) return [];
      return records(await unwrap<License[]>(
        listLicensesByApplication({ path: { application_id: applicationId } }),
        'Could not load licenses.',
      ));
    case 'keys':
      if (!applicationId) return [];
      return records(await unwrap<ApplicationKeyView[]>(
        listKeysByApplication({ path: { application_id: applicationId } }),
        'Could not load application keys.',
      ));
    case 'releases':
      if (!applicationId) return [];
      return records(await unwrap<Release[]>(
        listReleases({ path: { application_id: applicationId } }),
        'Could not load releases.',
      ));
    case 'trials': {
      const response = await unwrap<{ devices: TrialDeviceDto[] }>(
        listTrialDevices({}),
        'Could not load trial devices.',
      );
      return records(response.devices);
    }
    case 'employees':
      return records(await unwrap<Employee[]>(listCompanyEmployees({}), 'Could not load internal team members.'));
    case 'company':
      return fetchResource('employees', applicationId);
    case 'users':
      return records(await unwrap<User[]>(listUsers({}), 'Could not load team members.'));
    case 'audit':
      return records(await unwrap<AuditEvent[]>(listRecentAudit({}), 'Could not load audit events.'));
    case 'overview':
      return fetchResource('applications', applicationId);
    case 'settings':
      return [];
  }
}

export function applicationsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.applications(),
    queryFn: () => fetchResource('applications', ''),
  });
}

export function applicationDashboardsQueryOptions() {
  return queryOptions({
    queryKey: dashboardQueryKeys.applicationDashboards(),
    queryFn: () => unwrap<ApplicationDashboard[]>(
      listApplicationDashboards({}),
      'Could not load application dashboards.',
    ),
  });
}

export function resourceQueryOptions(
  resource: DashboardResource,
  applicationId: string,
  instanceId = '',
) {
  return queryOptions({
    queryKey: instanceId
      ? dashboardQueryKeys.instanceResource(resource, applicationId, instanceId)
      : dashboardQueryKeys.resource(resource, applicationId),
    queryFn: () => fetchResource(resource, applicationId, instanceId),
  });
}

export function applicationKeysQueryOptions(applicationId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.resource('keys', applicationId),
    queryFn: () => unwrap<ApplicationKeyView[]>(
      listKeysByApplication({ path: { application_id: applicationId } }),
      'Could not load application keys.',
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
    'Could not load application dashboard.',
  );
}

export function applicationOverviewQueryOptions(applicationId: string, instanceId = '') {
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
          'Could not load application editions.',
        ),
        unwrap<ApplicationPlan[]>(
          listPlans({ path: { application_id: applicationId } }),
          'Could not load application plans.',
        ),
      ]);
      return { editions, plans };
    },
  });
}

async function generateApplicationKeyRecord(
  applicationId: string,
  input: GenerateKeyRequest,
): Promise<GeneratedKeyResponse> {
  return unwrap(
    generateKey({ path: { application_id: applicationId }, body: input }),
    'Could not generate an application key.',
  );
}

async function updateApplicationKeyRecord(
  id: string,
  input: UpdateApplicationKeyRequest,
): Promise<ApplicationKeyView> {
  return unwrap(updateKey({ path: { id }, body: input }), 'Could not update the application key.');
}

async function revokeApplicationKeyRecord(
  id: string,
  input: RevokeKeyRequest,
): Promise<ApplicationKeyView> {
  return unwrap(revokeKey({ path: { id }, body: input }), 'Could not revoke the application key.');
}

function invalidateApplicationKeys(queryClient: QueryClient, applicationId: string): void {
  void queryClient.invalidateQueries({
    queryKey: dashboardQueryKeys.resource('keys', applicationId),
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

export function updateApplicationKeyMutationOptions(
  queryClient: QueryClient,
  applicationId: string,
) {
  return {
    mutationFn: ({ id, input }: { id: string; input: UpdateApplicationKeyRequest }) =>
      updateApplicationKeyRecord(id, input),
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
      body: { ...input, application_type: 'web_application' },
    }),
    'Could not create application.',
  );
}

async function createCustomerRecord(input: { name: string; slug: string }): Promise<Customer> {
  return unwrap(createCustomer({ body: input }), 'Could not create customer.');
}

async function updateResourceCell(
  resource: DashboardResource,
  id: string,
  field: string,
  value: unknown,
): Promise<void> {
  const text = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
  if (!id) throw new Error('Cannot save a record without an ID.');
  if (!text) throw new Error('This field cannot be empty.');

  if (resource === 'customers' && field === 'name') {
    await unwrap(updateCustomer({ path: { id }, body: { name: text } }), 'Could not update customer name.');
    return;
  }
  if (resource === 'customers' && field === 'slug') {
    await unwrap(updateCustomer({ path: { id }, body: { slug: text } }), 'Could not update customer slug.');
    return;
  }
  if (resource === 'plans' && field === 'name') {
    await unwrap(updatePlan({ path: { id }, body: { name: text } }), 'Could not update plan name.');
    return;
  }
  throw new Error('This field cannot be edited here.');
}

async function checkPlatformConnection(): Promise<void> {
  await unwrap(getActivePublicKey({}), 'Could not connect to the platform.');
}

export function createApplicationMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createApplicationRecord,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all }),
  };
}

export function createCustomerMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: createCustomerRecord,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all }),
  };
}

export function updateResourceCellMutationOptions(
  queryClient: QueryClient,
  resource: DashboardResource,
  applicationId: string,
) {
  return {
    mutationFn: ({ id, field, value }: { id: string; field: string; value: unknown }) =>
      updateResourceCell(resource, id, field, value),
    onSuccess: () => queryClient.invalidateQueries({
      queryKey: dashboardQueryKeys.resource(resource, applicationId),
    }),
  };
}

export function platformConnectionMutationOptions() {
  return { mutationFn: checkPlatformConnection };
}
