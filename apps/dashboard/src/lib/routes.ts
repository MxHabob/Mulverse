import type { DashboardResource } from '#lib/dashboard-api.js';

export type PageResource = DashboardResource | 'app-overview' | 'not-found';

export function resolveDashboardResource(path: string, appId: string): PageResource {
  if (path === '/' || path === '/applications' || path === '/overview') return 'applications';
  if (path === '/team' || path === '/users' || path === '/access/users' || path === '/customers/access' || path === '/customers/users') return 'users';
  if (path === '/departments') return 'departments';
  if (path === '/employees' || path === '/company' || path === '/customers/employees' || path === '/customers/roles') return 'employees';
  if (path === '/trials') return 'trials';
  if (path === '/audit') return 'audit';
  if (path === '/settings' || path === '/account') return 'settings';
  if (path === '/licenses' || path === '/activations') return 'licenses';
  if (path === '/keys') return 'keys';
  if (path === '/releases') return 'releases';
  if (path === '/customers' || path.startsWith('/customers/') || path === '/identity') return 'customers';

  if (path.startsWith('/applications/')) {
    if (!appId) return 'not-found';
    const section = path.split('/')[3];
    if (!section) return 'app-overview';
    if (section === 'activations') return 'licenses';
    if (['customers', 'plans', 'licenses', 'keys', 'releases', 'trials'].includes(section)) {
      return section as DashboardResource;
    }
  }
  return 'not-found';
}

export function resolveDashboardTitle(pageResource: PageResource, appName: string): string {
  if (pageResource === 'app-overview') return appName;
  const titles: Partial<Record<PageResource, string>> = {
    applications: 'Applications',
    customers: 'Customers',
    departments: 'Departments',
    employees: 'Employees',
    plans: 'Plans',
    licenses: 'Licenses',
    keys: 'Application keys',
    releases: 'Releases',
    trials: 'Trials',
    users: 'Team members',
    company: 'Internal teams',
    audit: 'Audit log',
    settings: 'Settings',
    overview: 'Overview',
    'not-found': 'Not found',
  };
  return titles[pageResource] ?? 'Workspace';
}
