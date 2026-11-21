import {
  createApplication,
  createCustomer,
  getActivePublicKey,
  listApplications,
  listCompanyDepartments,
  listCompanyEmployees,
  listCustomers,
  listKeysByApplication,
  listLicensesByApplication,
  listPlans,
  listOrgApplications,
  listRecentAudit,
  listReleases,
  listTrialDevices,
  listUsers,
  updateCustomer,
  updatePlan,
  type Application,
  type ApplicationKey,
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

export const dashboardQueryKeys = {
  all: ['dashboard'] as const,
  applications: () => ['dashboard', 'applications'] as const,
  resource: (resource: DashboardResource, applicationId: string) =>
    ['dashboard', 'resource', resource, applicationId] as const,
  overview: (applicationId: string) => ['dashboard', 'overview', applicationId] as const,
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

async function fetchResource(
  resource: DashboardResource,
  applicationId: string,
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
          .filter((relationship) => relationship.application_id === applicationId)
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
      return records(await unwrap<ApplicationKey[]>(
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

export function resourceQueryOptions(resource: DashboardResource, applicationId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.resource(resource, applicationId),
    queryFn: () => fetchResource(resource, applicationId),
  });
}

export type ApplicationOverviewData = {
  application: Application;
  counts: Record<'customers' | 'plans' | 'licenses' | 'keys' | 'releases', number | null>;
  hasPartialData: boolean;
};

async function fetchApplicationOverview(applicationId: string): Promise<ApplicationOverviewData> {
  const application = (await unwrap<Application[]>(
    listApplications({}),
    'Could not load applications.',
  )).find((item) => item.id === applicationId);
  if (!application) throw new Error('Application not found.');

  const resources = ['customers', 'plans', 'licenses', 'keys', 'releases'] as const;
  const results = await Promise.allSettled(
    resources.map((resource) => fetchResource(resource, applicationId)),
  );
  const counts = Object.fromEntries(
    resources.map((resource, index) => {
      const result = results[index];
      return [resource, result?.status === 'fulfilled' ? result.value.length : null];
    }),
  ) as ApplicationOverviewData['counts'];
  return {
    application,
    counts,
    hasPartialData: results.some((result) => result.status === 'rejected'),
  };
}

export function applicationOverviewQueryOptions(applicationId: string) {
  return queryOptions({
    queryKey: dashboardQueryKeys.overview(applicationId),
    queryFn: () => fetchApplicationOverview(applicationId),
    enabled: Boolean(applicationId),
  });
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
