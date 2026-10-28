import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Plus, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/card';
import { Checkbox } from '@mulverse/ui/components/checkbox';
import { Input } from '@mulverse/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import { useCompanyDepartmentResourcesQuery, useCompanyDepartmentsQuery,
useCompanyEmployeesQuery, useCompanyRolesQuery, useCreateCompanyDepartmentMutation,
useCreateCompanyEmployeeMutation, useCreateCompanyRoleMutation,
  useOrganizationsQuery, usePermissionsQuery, useProductsQuery,
  useUpdateCompanyDepartmentResourcesMutation, useUsersQuery,
} from '@/lib/queries';
import { extractErrorMessage } from '@/lib/api';
import { canAccess, useAccessContextQuery } from '@/lib/access';

const today = new Date().toISOString().slice(0, 10);

const permissionScopeLabel = (scope: string) => {
  switch (scope) {
    case 'platform':
      return 'Mulverse platform';
    case 'organization':
      return 'Assigned customer organizations';
    case 'product':
      return 'Assigned products';
    default:
      return `Scope: ${scope}`;
  }
};

const permissionResourceLabel = (resource: string) => {
  const labels: Record<string, string> = {
    analytics: 'Analytics',
    audit: 'Audit trail',
    company: 'Company teams',
    company_roles: 'Company roles',
    deployments: 'Product deployments',
    employees: 'Employees',
    keys: 'Product keys',
    licenses: 'Licenses',
    members: 'Organization members',
    organization_roles: 'Customer roles',
    organizations: 'Customers',
    products: 'Product catalog',
    rbac: 'Platform access control',
    releases: 'Product releases',
    settings: 'Engine settings',
    signing: 'Signing authority',
    trials: 'Trial devices',
    users: 'Platform user accounts',
  };
  return labels[resource] ?? resource.replaceAll('_', ' ');
};

const permissionActionLabel = (action: string) => {
  const labels: Record<string, string> = {
    generate: 'Generate',
    manage: 'Manage',
    publish: 'Publish',
    read: 'View',
    revoke: 'Revoke',
    write: 'Create and update',
  };
  return labels[action] ?? action.replaceAll('_', ' ');
};

export const CompanyManagementPage: React.FC = () => {
  const { data: access } = useAccessContextQuery();
  const can = (permission: Parameters<typeof canAccess>[1]) => canAccess(access, permission);
  const canManageCompany = can('company:manage');
  const canManageCompanyRoles = can('company_roles:manage');
  const departmentsQuery = useCompanyDepartmentsQuery();
  const employeesQuery = useCompanyEmployeesQuery();
  const rolesQuery = useCompanyRolesQuery();
  const { data: departments = [] } = departmentsQuery;
  const { data: employees = [] } = employeesQuery;
  const { data: roles = [] } = rolesQuery;
  const { data: products = [] } = useProductsQuery(can('products:read'));
  const { data: organizations = [] } = useOrganizationsQuery(can('organizations:read'));
  const { data: users = [] } = useUsersQuery(can('users:read'));
  const { data: permissions = [] } = usePermissionsQuery(canManageCompanyRoles);
  const [departmentId, setDepartmentId] = useState('');
  const selectedDepartmentId = departments.some((item) => item.id === departmentId)
    ? departmentId
    : departments[0]?.id ?? '';
  const resourcesQuery = useCompanyDepartmentResourcesQuery(selectedDepartmentId);
  const createDepartment = useCreateCompanyDepartmentMutation();
  const updateResources = useUpdateCompanyDepartmentResourcesMutation();
  const createEmployee = useCreateCompanyEmployeeMutation();
  const createRole = useCreateCompanyRoleMutation();

  const [departmentName, setDepartmentName] = useState('');
  const [departmentCode, setDepartmentCode] = useState('');
  const [departmentDescription, setDepartmentDescription] = useState('');
  const [productIds, setProductIds] = useState<string[]>([]);
  const [organizationIds, setOrganizationIds] = useState<string[]>([]);
  const [employeeUserId, setEmployeeUserId] = useState('');
  const [employeeDepartmentId, setEmployeeDepartmentId] = useState('');
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [hireDate, setHireDate] = useState(today);
  const [roleName, setRoleName] = useState('');
  const [roleSlug, setRoleSlug] = useState('');
  const [roleDepartmentId, setRoleDepartmentId] = useState('');
  const [permissionIds, setPermissionIds] = useState<string[]>([]);

  useEffect(() => {
    if (resourcesQuery.data) {
      setProductIds(resourcesQuery.data.product_ids);
      setOrganizationIds(resourcesQuery.data.organization_ids);
    }
  }, [resourcesQuery.data]);

  const activeUsers = useMemo(
    () => users.filter((user) => user.status === 'active'),
    [users],
  );

  const toggleSelection = (
    values: string[],
    setValues: React.Dispatch<React.SetStateAction<string[]>>,
    id: string,
    checked: boolean | 'indeterminate',
  ) => {
    setValues(checked === true ? [...new Set([...values, id])] : values.filter((item) => item !== id));
  };

  const handleCreateDepartment = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const department = await createDepartment.mutateAsync({
        name: departmentName,
        code: departmentCode,
        description: departmentDescription || undefined,
      });
      setDepartmentId(department.id);
      setDepartmentName('');
      setDepartmentCode('');
      setDepartmentDescription('');
      toast.success('Company department created');
    } catch (error: unknown) {
      toast.error('Unable to create department', { description: extractErrorMessage(error) });
    }
  };

  const handleSaveResources = async () => {
    if (!selectedDepartmentId) return;
    try {
      await updateResources.mutateAsync({
        departmentId: selectedDepartmentId,
        product_ids: productIds,
        organization_ids: organizationIds,
      });
      toast.success('Department access updated');
    } catch (error: unknown) {
      toast.error('Unable to update department access', { description: extractErrorMessage(error) });
    }
  };

  const handleCreateEmployee = async (event: React.FormEvent) => {
    event.preventDefault();
    const user = activeUsers.find((item) => item.id === employeeUserId);
    if (!user || !employeeDepartmentId) return;
    try {
      await createEmployee.mutateAsync({
        user_id: user.id,
        department_id: employeeDepartmentId,
        employee_number: employeeNumber,
        first_name: user.first_name,
        last_name: user.last_name,
        job_title: jobTitle,
        work_email: user.email,
        employment_type: 'full_time',
        hire_date: hireDate,
      });
      setEmployeeUserId('');
      setEmployeeDepartmentId('');
      setEmployeeNumber('');
      setJobTitle('');
      toast.success('Employee assigned to company department');
    } catch (error: unknown) {
      toast.error('Unable to add employee', { description: extractErrorMessage(error) });
    }
  };

  const handleCreateRole = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!roleDepartmentId) return;
    try {
      await createRole.mutateAsync({
        department_id: roleDepartmentId,
        name: roleName,
        slug: roleSlug,
        permission_ids: permissionIds,
      });
      setRoleName('');
      setRoleSlug('');
      setPermissionIds([]);
      toast.success('Department role created');
    } catch (error: unknown) {
      toast.error('Unable to create role', { description: extractErrorMessage(error) });
    }
  };

  const activeDepartment = departments.find((department) => department.id === selectedDepartmentId);
  const loadError = departmentsQuery.error || employeesQuery.error || rolesQuery.error;

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <h1 className="text-lg font-semibold">Company teams</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Organize your workforce by department and assign each team the products and customers it manages.
          Customer memberships and customer roles remain separate.
        </p>
      </header>

      {loadError && (
        <Card className="border-destructive/30">
          <CardContent className="p-4 text-sm text-destructive">
            {extractErrorMessage(loadError)}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4" /> Company departments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canManageCompany && (
              <form onSubmit={handleCreateDepartment} className="grid gap-2 sm:grid-cols-2">
                <Input required value={departmentName} onChange={(event) => setDepartmentName(event.target.value)} placeholder="Department name" />
                <Input required value={departmentCode} onChange={(event) => setDepartmentCode(event.target.value)} placeholder="Code (e.g. SALES)" />
                <Input value={departmentDescription} onChange={(event) => setDepartmentDescription(event.target.value)} placeholder="Description" className="sm:col-span-2" />
                <Button type="submit" disabled={createDepartment.isPending} className="gap-1.5 sm:col-span-2">
                  <Plus className="h-4 w-4" /> Add department
                </Button>
              </form>
            )}
            <div className="space-y-2">
              {departments.map((department) => (
                <button
                  key={department.id}
                  type="button"
                  onClick={() => setDepartmentId(department.id)}
                  className={`flex w-full items-center justify-between rounded-lg border p-3 text-left text-sm ${
                    selectedDepartmentId === department.id ? 'border-primary bg-primary/5' : 'border-border'
                  }`}
                >
                  <span className="font-medium">{department.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{department.code}</span>
                </button>
              ))}
              {!departments.length && !departmentsQuery.isLoading && (
                <p className="text-sm text-muted-foreground">Create a department to start organizing teams.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Department access {activeDepartment ? `· ${activeDepartment.name}` : ''}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {!selectedDepartmentId ? (
              <p className="text-sm text-muted-foreground">Create or select a department first.</p>
            ) : resourcesQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading department access…</p>
            ) : (
              <>
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Products</h3>
                  {products.map((product) => (
                    <label key={product.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={productIds.includes(product.id)}
                        disabled={!canManageCompany}
                        onCheckedChange={(checked) => toggleSelection(productIds, setProductIds, product.id, checked)}
                      />
                      {product.name}
                    </label>
                  ))}
                </div>
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customers</h3>
                  {organizations.map((organization) => (
                    <label key={organization.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={organizationIds.includes(organization.id)}
                        disabled={!canManageCompany}
                        onCheckedChange={(checked) => toggleSelection(organizationIds, setOrganizationIds, organization.id, checked)}
                      />
                      {organization.name}
                    </label>
                  ))}
                </div>
                {canManageCompany && (
                  <Button
                    type="button"
                    disabled={updateResources.isPending || resourcesQuery.isError}
                    onClick={() => void handleSaveResources()}
                  >
                    Save department access
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4" /> Assign employees
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canManageCompany && <form onSubmit={handleCreateEmployee} className="grid gap-2 sm:grid-cols-2">
              <Select value={employeeUserId} onValueChange={setEmployeeUserId}>
                <SelectTrigger><SelectValue placeholder="Select a platform user" /></SelectTrigger>
                <SelectContent>
                  {activeUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>{user.first_name} {user.last_name} · {user.email}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={employeeDepartmentId} onValueChange={setEmployeeDepartmentId}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>{department.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input required value={employeeNumber} onChange={(event) => setEmployeeNumber(event.target.value)} placeholder="Employee number" />
              <Input required value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} placeholder="Job title" />
              <Input required type="date" value={hireDate} onChange={(event) => setHireDate(event.target.value)} />
              <Button type="submit" disabled={createEmployee.isPending || !employeeUserId || !employeeDepartmentId}>
                Assign employee
              </Button>
            </form>}
            <div className="divide-y divide-border">
              {employees.map((employee) => (
                <div key={employee.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span>{employee.first_name} {employee.last_name} <span className="text-muted-foreground">· {employee.job_title}</span></span>
                  <span className="text-muted-foreground">{departments.find((item) => item.id === employee.department_id)?.name ?? 'No department'}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4" /> Department roles and permissions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canManageCompanyRoles && <form onSubmit={handleCreateRole} className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input required value={roleName} onChange={(event) => setRoleName(event.target.value)} placeholder="Role name" />
                <Input required value={roleSlug} onChange={(event) => setRoleSlug(event.target.value)} placeholder="Role key" />
              </div>
              <Select value={roleDepartmentId} onValueChange={setRoleDepartmentId}>
                <SelectTrigger><SelectValue placeholder="Assign role to department" /></SelectTrigger>
                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>{department.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
                <p className="mb-3 text-xs leading-5 text-muted-foreground">
                  These rights apply to employees assigned this department role. Resource access is limited to products and customer organizations granted to the department.
                </p>
                {permissions.map((permission) => (
                  <label key={permission.id} className="flex cursor-pointer items-start gap-2.5 rounded-md p-2 hover:bg-muted/40">
                    <Checkbox
                      checked={permissionIds.includes(permission.id)}
                      onCheckedChange={(checked) => toggleSelection(permissionIds, setPermissionIds, permission.id, checked)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-foreground">
                        {permission.description || `${permissionActionLabel(permission.action)} ${permissionResourceLabel(permission.resource).toLowerCase()}`}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-muted-foreground">
                        {permissionResourceLabel(permission.resource)} · {permissionScopeLabel(permission.scope)}
                      </span>
                    </span>
                  </label>
                ))}
                {permissions.length === 0 && (
                  <p className="text-xs text-muted-foreground">No permissions are available for assignment.</p>
                )}
              </div>
              <Button type="submit" disabled={createRole.isPending || !roleDepartmentId}>
                Create department role
              </Button>
            </form>}
            <div className="divide-y divide-border">
              {roles.map((role) => (
                <div key={role.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span>{role.name}</span>
                  <span className="text-muted-foreground">{departments.find((item) => item.id === role.department_id)?.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
