import type { DashboardResource } from '#lib/queries.js';
import { m } from '#lib/paraglide/messages.js';

export type CommerceResource =
  | 'commerce'
  | 'commerce-supplier'
  | 'commerce-compare'
  | 'commerce-catalog'
  | 'commerce-pricing'
  | 'commerce-publish';

export type PageResource = DashboardResource | CommerceResource | 'app-overview' | 'not-found';

const workspaceRoutes: Record<string, PageResource> = {
  '/': 'overview',
  '/applications': 'applications',
  '/overview': 'overview',
  '/deployments': 'deployments',
  '/integrations': 'integrations',
  '/roles': 'roles',
  '/company/roles': 'roles',
  '/team': 'users',
  '/users': 'users',
  '/access/users': 'users',
  '/customers/access': 'users',
  '/customers/users': 'users',
  '/departments': 'departments',
  '/employees': 'employees',
  '/company': 'employees',
  '/customers/employees': 'employees',
  '/customers/roles': 'employees',
  '/trials': 'trials',
  '/audit': 'audit',
  '/settings': 'settings',
  '/account': 'settings',
  '/licenses': 'licenses',
  '/activations': 'licenses',
  '/keys': 'keys',
  '/releases': 'releases',
  '/customers': 'customers',
  '/identity': 'customers',
  '/commerce': 'commerce',
  '/commerce/compare': 'commerce-compare',
  '/commerce/catalog': 'commerce-catalog',
  '/commerce/pricing': 'commerce-pricing',
  '/commerce/publish': 'commerce-publish',
};

const applicationRoutes: Record<string, DashboardResource> = {
  customers: 'customers',
  editions: 'editions',
  plans: 'plans',
  entitlements: 'entitlements',
  limits: 'limits',
  licenses: 'licenses',
  activations: 'licenses',
  keys: 'keys',
  releases: 'releases',
  trials: 'trials',
};

export function resolveDashboardResource(path: string, appId: string): PageResource {
  const normalizedPath = path.length > 1 ? path.replace(/\/+$/, '') : path;
  const applicationRoute = normalizedPath.match(
    /^\/applications\/[^/]+(?:\/instances\/[^/]+)?(?:\/([^/]+))?$/,
  );
  if (applicationRoute) {
    if (!appId) return 'not-found';
    return applicationRoute[1] ? applicationRoutes[applicationRoute[1]] ?? 'not-found' : 'app-overview';
  }

  const resource = workspaceRoutes[normalizedPath];
  if (resource) return resource;
  if (normalizedPath.startsWith('/commerce/suppliers/')) return 'commerce-supplier';
  return normalizedPath.startsWith('/customers/') ? 'customers' : 'not-found';
}

export function resolveDashboardTitle(pageResource: PageResource, appName: string): string {
  if (pageResource === 'app-overview') return appName;
  const titles: Record<Exclude<PageResource, 'app-overview'>, () => string> = {
    applications: m.dashboard_applications_title,
    customers: m.dashboard_customers,
    editions: m.dashboard_editions,
    departments: m.dashboard_departments,
    employees: m.dashboard_employees,
    plans: m.dashboard_plans,
    entitlements: m.dashboard_plan_entitlements,
    limits: m.dashboard_plan_limits,
    licenses: m.dashboard_licenses,
    keys: m.dashboard_application_keys,
    releases: m.dashboard_releases,
    trials: m.dashboard_trials,
    users: m.dashboard_platform_users,
    roles: m.dashboard_company_roles,
    deployments: m.dashboard_deployments,
    integrations: m.dashboard_service_keys,
    audit: m.dashboard_audit_log,
    settings: m.dashboard_settings,
    overview: m.dashboard_overview,
    company: m.dashboard_employees,
    commerce: m.dashboard_commerce_suppliers,
    'commerce-supplier': m.commerce_supplier_workspace,
    'commerce-compare': m.dashboard_commerce_compare,
    'commerce-catalog': m.dashboard_commerce_catalog,
    'commerce-pricing': m.dashboard_commerce_pricing,
    'commerce-publish': m.dashboard_commerce_publish,
    'not-found': m.dashboard_not_found,
  };
  return titles[pageResource]();
}
