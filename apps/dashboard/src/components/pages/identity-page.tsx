import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Send,
  Copy,
  Pencil,
  Ban,
  CheckCircle2,
  Trash2,
  Box,
  Server,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useUsersQuery,
  useOrganizationsQuery,
  useEmployeesQuery,
  useRolesQuery,
  useProductsQuery,
  useOrganizationProductsQuery,
  useOrganizationMembersQuery,
  useCreateOrganizationMutation,
  useCreateUserMutation,
  useCreateEmployeeMutation,
  useCreateRoleMutation,
  useUpdateOrganizationMutation,
  useDeleteOrganizationMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useAttachProductToOrganizationMutation,
  useInviteOrganizationMemberMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
} from '@/lib/queries';
import { useAuthStore, usePlatformStore } from '@/lib/store';
import { canAccess, useAccessContextQuery, type AccessPermission } from '@/lib/access';
import { openSheet } from '@/lib/sheets';
import type { Role } from '@mulverse/sdk';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { TableSkeleton } from '@/components/loading/data-skeletons';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@mulverse/ui/components/table';
import { extractErrorMessage } from '@/lib/api';
import { ProductDeploymentsManager } from './product-deployments-manager';
import { OrbisApiKeyManager } from './orbis-api-key-manager';

export const IdentityPage: React.FC = () => {
  const { data: access } = useAccessContextQuery();
  const can = (permission: AccessPermission) => canAccess(access, permission);
  const { data: users = [] } = useUsersQuery(can('users:read'));
  const { data: organizations = [] } = useOrganizationsQuery(can('organizations:read'));
  const { data: products = [] } = useProductsQuery(can('products:read'));
  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const { user: currentUser } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedOrgId, setSelectedOrgId } = usePlatformStore();
  const currentOrgId = organizations.some((organization) => organization.id === selectedOrgId)
    ? selectedOrgId
    : null;
  const sectionToTab: Record<string, string> = {
    products: 'products',
    access: 'members',
    users: 'users',
    employees: 'employees',
    roles: 'rbac',
  };
  const tabToPath: Record<string, string> = {
    organizations: '/customers',
    products: '/customers/products',
    members: '/customers/access',
    users: '/access/users',
    employees: '/customers/employees',
    rbac: '/customers/roles',
  };
  const tabPermissions: Record<string, AccessPermission> = {
    organizations: 'organizations:read',
    products: 'organizations:read',
    members: 'members:read',
    users: 'users:read',
    employees: 'employees:read',
    rbac: 'organization_roles:read',
  };
  const section = location.pathname.startsWith('/customers')
    ? location.pathname.split('/')[2] || ''
    : location.pathname === '/access/users' ? 'users' : '';
  const activeTab = sectionToTab[section] || 'organizations';
  const setActiveTab = (tab: string) => navigate(tabToPath[tab] || '/customers');
  const sectionCopy: Record<string, { title: string; description: string }> = {
    organizations: {
      title: 'Customer directory',
      description: 'Manage customer organizations that own Mulverse product subscriptions.',
    },
    products: {
      title: 'Product deployments',
      description: 'Manage products attached to a customer and the deployments serving them.',
    },
    members: {
      title: 'Customer access',
      description: 'Manage customer memberships and invitations. These are separate from Mulverse staff accounts.',
    },
    users: {
      title: 'Platform users',
      description: 'Manage sign-in accounts. An account is not a customer membership or an employee record.',
    },
    employees: {
      title: 'Employees',
      description: 'Manage workforce records for the selected customer organization.',
    },
    rbac: {
      title: 'Roles & permissions',
      description: 'Manage organization roles used for membership access.',
    },
  };

  const { data: employees = [], isLoading: loadingEmployees } = useEmployeesQuery(
    currentOrgId,
    can('employees:read'),
  );
  const { data: roles = [] } = useRolesQuery(currentOrgId, can('organization_roles:read'));
  const {
    data: organizationProducts = [],
    isLoading: loadingOrganizationProducts,
    isError: organizationProductsError,
    error: organizationProductsErrorDetails,
  } = useOrganizationProductsQuery(currentOrgId, can('organizations:read'));
  const availableProducts = useMemo(() => {
    const attachedProductIds = new Set(
      organizationProducts.map((attachment) => attachment.product_id),
    );
    return products.filter((product) => !attachedProductIds.has(product.id));
  }, [organizationProducts, products]);
  const {
    data: organizationMembers = [],
    isLoading: loadingOrganizationMembers,
    isError: organizationMembersError,
    error: organizationMembersErrorDetails,
  } = useOrganizationMembersQuery(currentOrgId, can('members:read'));
  // Mutations
  const createOrgMutation = useCreateOrganizationMutation();
  const createUserMutation = useCreateUserMutation();
  const createEmployeeMutation = useCreateEmployeeMutation(currentOrgId || '');
  const createRoleMutation = useCreateRoleMutation(currentOrgId || '');
  const updateOrgMutation = useUpdateOrganizationMutation();
  const deleteOrgMutation = useDeleteOrganizationMutation();
  const updateUserMutation = useUpdateUserMutation();
  const deleteUserMutation = useDeleteUserMutation();
  const updateRoleMutation = useUpdateRoleMutation(currentOrgId || '');
  const deleteRoleMutation = useDeleteRoleMutation(currentOrgId || '');
  const attachProductMutation = useAttachProductToOrganizationMutation(currentOrgId || '');
  const inviteMemberMutation = useInviteOrganizationMemberMutation(currentOrgId || '');

  // Dialog / Form states
  const [isNewOrgOpen, setIsNewOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');

  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userFirstName, setUserFirstName] = useState('');
  const [userLastName, setUserLastName] = useState('');

  const [isNewEmployeeOpen, setIsNewEmployeeOpen] = useState(false);
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [employeeFirstName, setEmployeeFirstName] = useState('');
  const [employeeLastName, setEmployeeLastName] = useState('');
  const [employeeJobTitle, setEmployeeJobTitle] = useState('');
  const [employeeEmail, setEmployeeEmail] = useState('');

  const [isNewRoleOpen, setIsNewRoleOpen] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleSlug, setRoleSlug] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('');
  const [inviteResult, setInviteResult] = useState<string | null>(null);
  const [productIdToAttach, setProductIdToAttach] = useState('');
  const [productEnvironment, setProductEnvironment] = useState('production');

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName || !orgSlug) return;
    try {
      await createOrgMutation.mutateAsync({ name: orgName, slug: orgSlug });
      toast.success('Organization created');
      setIsNewOrgOpen(false);
      setOrgName('');
      setOrgSlug('');
    } catch (err: any) {
      toast.error('Failed to save organization', { description: extractErrorMessage(err) });
    }
  };

  const reactivateUser = async (id: string) => {
    try {
      await updateUserMutation.mutateAsync({ id, body: { status: 'active' } });
      toast.success('User reactivated');
    } catch (error: unknown) {
      toast.error('Failed to reactivate user', { description: extractErrorMessage(error) });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail || !userFirstName) return;
    try {
      await createUserMutation.mutateAsync({
        email: userEmail,
        first_name: userFirstName,
        last_name: userLastName,
      });
      toast.success('User account created');
      setIsNewUserOpen(false);
      setUserEmail('');
      setUserFirstName('');
      setUserLastName('');
    } catch (err: any) {
      toast.error('Failed to create user', { description: err?.message });
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrgId || !employeeNumber || !employeeFirstName || !employeeLastName || !employeeJobTitle || !employeeEmail) return;
    try {
      await createEmployeeMutation.mutateAsync({
        employee_number: employeeNumber.trim(),
        first_name: employeeFirstName.trim(),
        last_name: employeeLastName.trim(),
        job_title: employeeJobTitle.trim(),
        work_email: employeeEmail.trim(),
        employment_type: 'full_time',
        hire_date: new Date().toISOString().slice(0, 10),
      });
      toast.success('Employee added');
      setIsNewEmployeeOpen(false);
      setEmployeeNumber('');
      setEmployeeFirstName('');
      setEmployeeLastName('');
      setEmployeeJobTitle('');
      setEmployeeEmail('');
    } catch (error: unknown) {
      toast.error('Failed to add employee', { description: extractErrorMessage(error) });
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrgId || !roleName.trim() || !roleSlug.trim()) return;
    try {
      if (editingRole) {
        await updateRoleMutation.mutateAsync({
          roleId: editingRole.id,
          body: {
            name: roleName.trim(),
            slug: roleSlug.trim(),
            description: roleDescription.trim() || '',
          },
        });
        toast.success('Role updated');
      } else {
        await createRoleMutation.mutateAsync({
          name: roleName.trim(),
          slug: roleSlug.trim(),
          description: roleDescription.trim() || undefined,
        });
        toast.success('Role created');
      }
      setIsNewRoleOpen(false);
      setEditingRole(null);
      setRoleName('');
      setRoleSlug('');
      setRoleDescription('');
    } catch (error: unknown) {
      toast.error('Failed to create role', { description: extractErrorMessage(error) });
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrgId || !currentUser || !inviteEmail.trim() || !inviteRoleId) return;
    try {
      const invitation = await inviteMemberMutation.mutateAsync({
        email: inviteEmail.trim(),
        role_id: inviteRoleId,
        invited_by: currentUser.id,
      });
      setInviteResult(invitation.raw_invite_token);
      toast.success('Invitation token created');
      setInviteEmail('');
      setInviteRoleId('');
    } catch (error: unknown) {
      toast.error('Failed to send invite', { description: extractErrorMessage(error) });
    }
  };

  const handleAttachProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrgId || !productIdToAttach) return;
    try {
      await attachProductMutation.mutateAsync({
        product_id: productIdToAttach,
        environment: productEnvironment.trim() || undefined,
      });
      setProductIdToAttach('');
      toast.success('Product attached to organization');
    } catch (error: unknown) {
      toast.error('Failed to attach product', { description: extractErrorMessage(error) });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`Copied ${label}`);
  };

  const setOrganizationStatus = async (id: string, status: 'active' | 'suspended') => {
    try {
      await updateOrgMutation.mutateAsync({ id, body: { status } });
      toast.success(status === 'active' ? 'Organization reactivated' : 'Organization suspended');
    } catch (error: unknown) {
      toast.error('Failed to update organization', {
        description: extractErrorMessage(error),
      });
    }
  };

  const deleteOrganization = async (id: string, name: string) => {
    if (!window.confirm(
      `Permanently delete organization "${name}"? This cannot be undone. All organization data, including product connections, deployments, licenses, keys, memberships, employees, and trial records, will be deleted. Audit history will be retained.`,
    )) {
      return;
    }
    try {
      await deleteOrgMutation.mutateAsync(id);
      if (selectedOrgId === id) setSelectedOrgId(null);
      toast.success('Organization permanently deleted');
    } catch (error: unknown) {
      toast.error('Failed to delete organization', {
        description: extractErrorMessage(error),
      });
    }
  };

  const deleteRole = async (role: Role) => {
    if (!window.confirm(`Delete role "${role.name}"? Member role assignments and invitations using it will be removed.`)) {
      return;
    }
    try {
      await deleteRoleMutation.mutateAsync(role.id);
      toast.success('Role deleted');
    } catch (error: unknown) {
      toast.error('Failed to delete role', {
        description: extractErrorMessage(error),
      });
    }
  };

  const setUserStatus = async (id: string, status: 'active' | 'suspended') => {
    try {
      await updateUserMutation.mutateAsync({ id, body: { status } });
      toast.success(status === 'active' ? 'User reactivated' : 'User suspended');
    } catch (error: unknown) {
      toast.error('Failed to update user', {
        description: extractErrorMessage(error),
      });
    }
  };

  const deleteUser = async (id: string, email: string) => {
    if (!window.confirm(`Deactivate user "${email}"? Their account will be retained and can be reactivated.`)) {
      return;
    }
    try {
      await deleteUserMutation.mutateAsync(id);
      toast.success('User deactivated');
    } catch (error: unknown) {
      toast.error('Failed to deactivate user', {
        description: extractErrorMessage(error),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-foreground">{sectionCopy[activeTab]?.title}</h1>
        <p className="text-xs text-muted-foreground">{sectionCopy[activeTab]?.description}</p>
      </div>
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-muted/40 border border-border p-1 rounded-lg">
            {can(tabPermissions.organizations) && (
              <TabsTrigger value="organizations" className="text-xs rounded-md data-[state=active]:bg-card">
                Organizations ({organizations.length})
              </TabsTrigger>
            )}
            {can(tabPermissions.products) && (
              <TabsTrigger value="products" className="text-xs rounded-md data-[state=active]:bg-card">
                Products ({organizationProducts.length})
              </TabsTrigger>
            )}
            {can(tabPermissions.members) && (
              <TabsTrigger value="members" className="text-xs rounded-md data-[state=active]:bg-card">
                Members ({organizationMembers.length})
              </TabsTrigger>
            )}
            {can(tabPermissions.users) && (
              <TabsTrigger value="users" className="text-xs rounded-md data-[state=active]:bg-card">
                Platform users ({users.length})
              </TabsTrigger>
            )}
            {can(tabPermissions.employees) && (
              <TabsTrigger value="employees" className="text-xs rounded-md data-[state=active]:bg-card">
                Employees ({employees.length})
              </TabsTrigger>
            )}
            {can(tabPermissions.rbac) && (
              <TabsTrigger value="rbac" className="text-xs rounded-md data-[state=active]:bg-card">
                Roles & permissions ({roles.length})
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          {activeTab === 'organizations' && can('organizations:manage') && (
            <Button
              onClick={() => openSheet('create-organization')}
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 border-border bg-card/60 text-xs hover:bg-muted rounded-lg"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Organization</span>
            </Button>
          )}
          {activeTab === 'users' && can('users:manage') && (
            <Button
              onClick={() => openSheet('create-user')}
              size="sm"
              className="h-8 gap-1.5 text-xs rounded-lg font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>User</span>
            </Button>
          )}
          {activeTab === 'employees' && can('employees:manage') && (
            <Button
              onClick={() => setIsNewEmployeeOpen((open) => !open)}
              disabled={!currentOrgId}
              size="sm"
              className="h-8 gap-1.5 text-xs rounded-lg font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Employee</span>
            </Button>
          )}
          {activeTab === 'rbac' && can('organization_roles:manage') && (
            <Button
              onClick={() => setIsNewRoleOpen((open) => !open)}
              disabled={!currentOrgId}
              size="sm"
              className="h-8 gap-1.5 text-xs rounded-lg font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Role</span>
            </Button>
          )}
          {activeTab === 'members' && (
            <Button
              onClick={() => setIsInviteOpen((open) => !open)}
              disabled={!currentOrgId || !currentUser}
              size="sm"
              className="h-8 gap-1.5 text-xs rounded-lg font-medium"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Invite Member</span>
            </Button>
          )}
        </div>
      </div>

      {activeTab !== 'organizations' && activeTab !== 'users' && !currentOrgId && (
        <Card className="border-amber-500/30 bg-amber-500/5 rounded-xl">
          <CardContent className="p-3 text-xs text-muted-foreground">
            Select an organization from the header to manage its deployments, members, employees, or roles.
          </CardContent>
        </Card>
      )}

      {/* Tabs Content */}
      <Tabs value={activeTab} className="space-y-4">
        {/* Organizations Tab */}
        <TabsContent value="organizations" className="space-y-3">
          {isNewOrgOpen && (
            <Card className="bg-card border-border p-4 rounded-xl">
              <form onSubmit={handleCreateOrg} className="flex flex-col sm:flex-row items-center gap-2">
                <Input
                  required
                  placeholder="Organization Name"
                  value={orgName}
                  onChange={(e) => {
                    setOrgName(e.target.value);
                    setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }}
                  className="h-8 bg-card border-border text-xs rounded-lg"
                />
                <Input
                  required
                  placeholder="Slug (e.g. acme)"
                  value={orgSlug}
                  onChange={(e) => setOrgSlug(e.target.value)}
                  className="h-8 bg-card border-border text-xs font-mono rounded-lg"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    onClick={() => setIsNewOrgOpen(false)}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground rounded-lg"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createOrgMutation.isPending}
                    size="sm"
                    className="h-8 text-xs rounded-lg font-medium"
                  >
                    Create
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {organizations.map((org) => (
              <Card
                key={org.id}
                className={`bg-card border-border hover:border-primary/40 rounded-xl ${
                  org.id === currentOrgId ? 'border-primary/50' : ''
                }`}
              >
                <CardContent className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-foreground">{org.name}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border font-mono text-muted-foreground">
                      {org.status}
                    </Badge>
                  </div>
                  {org.profile && (
                    <div className="text-[11px] text-muted-foreground">
                      {org.profile.name_ar && (
                        <span className="mr-1" dir="rtl">{org.profile.name_ar}</span>
                      )}
                      <span className="capitalize">{org.profile.institution_type}</span>
                      {[
                        org.profile.city,
                        org.profile.region_name,
                        org.profile.country_name,
                      ].filter(Boolean).length > 0 && (
                        <span>
                          {' · '}
                          {[
                            org.profile.city,
                            org.profile.region_name,
                            org.profile.country_name,
                          ].filter(Boolean).join(', ')}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="text-[11px] text-muted-foreground font-mono flex items-center justify-between pt-1 border-t border-border">
                    <span>{org.slug}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        onClick={() => setSelectedOrgId(org.id)}
                        variant="ghost"
                        size="sm"
                        disabled={org.id === currentOrgId}
                        aria-label={`Use ${org.name} as organization context`}
                        title={org.id === currentOrgId ? 'Current organization context' : 'Use this organization'}
                        className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
                      >
                        {org.id === currentOrgId ? 'Current' : 'Use'}
                      </Button>
                      {org.status !== 'terminated' && (
                        <Button
                          onClick={() => openSheet('create-organization', { edit: org })}
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${org.name}`}
                          title="Edit organization"
                          className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        onClick={() => void setOrganizationStatus(
                          org.id,
                          org.status === 'active' ? 'suspended' : 'active',
                        )}
                        variant="ghost"
                        size="sm"
                        aria-label={org.status === 'active' ? `Suspend ${org.name}` : `Reactivate ${org.name}`}
                        title={org.status === 'active' ? 'Suspend organization' : 'Reactivate organization'}
                        className={`h-6 w-6 p-0 ${org.status === 'active' ? 'text-muted-foreground hover:text-destructive' : 'text-emerald-500'}`}
                      >
                        {org.status === 'active' ? <Ban className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      </Button>
                      <Button
                        onClick={() => void deleteOrganization(org.id, org.name)}
                        variant="ghost"
                        size="sm"
                        disabled={deleteOrgMutation.isPending}
                        aria-label={`Permanently delete ${org.name}`}
                        title="Permanently delete organization"
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                      {org.status === 'active' && (
                        <>
                          <Button
                            onClick={() => {
                              setSelectedOrgId(org.id);
                              setIsInviteOpen(true);
                              setActiveTab('members');
                            }}
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[11px] text-muted-foreground hover:text-foreground p-0 gap-1"
                          >
                            <Send className="h-3 w-3" />
                            <span>Invite</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Products attached to the active organization */}
        <TabsContent value="products" className="space-y-3">
          <Card className="bg-card border-border rounded-xl">
            <CardContent className="space-y-4 p-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Connect a product</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Attach a catalog product to the current organization, then configure its server instances and endpoints.
                </p>
              </div>
              {currentOrgId ? (
                <form
                  onSubmit={handleAttachProduct}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <Select value={productIdToAttach} onValueChange={setProductIdToAttach}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select a product" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableProducts.map((product) => (
                        <SelectItem key={product.id} value={product.id} className="text-xs">
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={productEnvironment}
                    onChange={(event) => setProductEnvironment(event.target.value)}
                    placeholder="Deployment environment"
                    className="h-9 text-xs"
                  />
                  <Button
                    type="submit"
                    disabled={!productIdToAttach || attachProductMutation.isPending}
                    className="h-9 gap-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Attach product
                  </Button>
                </form>
              ) : (
                <p className="text-xs text-muted-foreground">Create or select an organization first.</p>
              )}
            </CardContent>
          </Card>

          <section className="space-y-3" aria-label="Organization product deployments">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Connected products</h2>
                <p className="text-xs text-muted-foreground">
                  {organizationProducts.length} {organizationProducts.length === 1 ? 'product' : 'products'} connected
                </p>
              </div>
            </div>
            {loadingOrganizationProducts ? (
              <TableSkeleton columns={5} rows={4} />
            ) : organizationProductsError ? (
              <Card className="border-destructive/30">
                <CardContent className="p-6 text-center text-xs text-destructive">
                  {extractErrorMessage(organizationProductsErrorDetails)}
                </CardContent>
              </Card>
            ) : organizationProducts.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                  <Box className="h-5 w-5 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">No products connected</p>
                  <p className="max-w-md text-xs text-muted-foreground">
                    Choose a product above to start configuring deployments and connection endpoints for this organization.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3">
                {organizationProducts.map((attachment) => {
                  const product = productsById.get(attachment.product_id);
                  return (
                    <Card key={attachment.id} className="overflow-hidden border-border bg-card">
                      <CardContent className="space-y-4 p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                              <Box className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold text-foreground">
                                {product?.name ?? attachment.product_id}
                              </h3>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {attachment.environment || 'No environment'} · Connected{' '}
                                {new Date(attachment.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] uppercase">
                            {attachment.status}
                          </Badge>
                        </div>

                        <div className="space-y-3 border-t border-border pt-4">
                          <div className="flex items-center gap-2">
                            <Server className="h-3.5 w-3.5 text-muted-foreground" />
                            <h4 className="text-xs font-semibold text-foreground">
                              Server instances and endpoints
                            </h4>
                          </div>
                          {currentOrgId && (
                            <ProductDeploymentsManager
                              organizationId={currentOrgId}
                              productOrganizationId={attachment.id}
                            />
                          )}
                        </div>

                        {currentOrgId && product?.stable_key === 'ORBIS' && (
                          <div className="border-t border-border pt-4">
                            <OrbisApiKeyManager
                              organizationId={currentOrgId}
                              productOrganizationId={attachment.id}
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </TabsContent>

        {/* Platform-user memberships are distinct from employee records */}
        <TabsContent value="members" className="space-y-3">
          {isInviteOpen && (
            <Card className="bg-card border-border p-4 space-y-3 rounded-xl">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Create an organization invitation</h2>
                <p className="text-xs text-muted-foreground">
                  {organizations.find((organization) => organization.id === currentOrgId)?.name ?? 'Select an organization'}
                </p>
              </div>
              <form onSubmit={handleInviteMember} className="flex flex-col gap-2 sm:flex-row">
                <Input
                  required
                  type="email"
                  placeholder="email@organization.com"
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  className="h-9 text-xs"
                />
                <Select value={inviteRoleId} onValueChange={setInviteRoleId}>
                  <SelectTrigger className="h-9 min-w-40 text-xs">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id} className="text-xs">
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="submit"
                  disabled={!currentUser || !inviteRoleId || inviteMemberMutation.isPending}
                  className="h-9 gap-1.5 text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  {inviteMemberMutation.isPending ? 'Creating...' : 'Create invitation'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setIsInviteOpen(false);
                    setInviteResult(null);
                  }}
                  className="h-9 text-xs"
                >
                  Close
                </Button>
              </form>
              {roles.length === 0 && (
                <p className="text-xs text-muted-foreground">Create an organization role before inviting members.</p>
              )}
              {inviteResult && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-2.5">
                  <span className="truncate font-mono text-xs">{inviteResult}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(inviteResult, 'invite token')}
                    aria-label="Copy invitation token"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </Card>
          )}

          <Card className="bg-card border-border overflow-hidden rounded-xl">
            <CardContent className="p-0">
              {loadingOrganizationMembers ? (
                <TableSkeleton columns={4} rows={4} />
              ) : organizationMembersError ? (
                <div className="p-8 text-center text-xs text-destructive">
                  {extractErrorMessage(organizationMembersErrorDetails)}
                </div>
              ) : organizationMembers.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No platform users are members of this organization yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Member</TableHead>
                      <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Email</TableHead>
                      <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Status</TableHead>
                      <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Joined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {organizationMembers.map((member) => {
                      const user = users.find((item) => item.id === member.user_id);
                      return (
                        <TableRow key={member.id} className="border-border">
                          <TableCell className="px-4 py-2.5 text-xs font-medium text-foreground">
                            {user ? `${user.first_name} ${user.last_name}`.trim() : member.user_id}
                          </TableCell>
                          <TableCell className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                            {user?.email ?? '—'}
                          </TableCell>
                          <TableCell className="px-4 py-2.5">
                            <Badge variant="outline" className="text-[10px] uppercase">
                              {member.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 py-2.5 text-xs text-muted-foreground">
                            {new Date(member.joined_at).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-3">
          {isNewUserOpen && (
            <Card className="bg-card border-border p-4 rounded-xl">
              <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <Input
                  required
                  type="email"
                  placeholder="user@enterprise.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="h-8 bg-card border-border text-xs rounded-lg"
                />
                <Input
                  required
                  placeholder="First Name"
                  value={userFirstName}
                  onChange={(e) => setUserFirstName(e.target.value)}
                  className="h-8 bg-card border-border text-xs rounded-lg"
                />
                <Input
                  placeholder="Last Name"
                  value={userLastName}
                  onChange={(e) => setUserLastName(e.target.value)}
                  className="h-8 bg-card border-border text-xs rounded-lg"
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    onClick={() => setIsNewUserOpen(false)}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground rounded-lg"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createUserMutation.isPending}
                    size="sm"
                    className="h-8 text-xs rounded-lg font-medium flex-1"
                  >
                    Add
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <Card className="bg-card border-border overflow-hidden rounded-xl">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">User</TableHead>
                    <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Email</TableHead>
                    <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Status</TableHead>
                    <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">MFA</TableHead>
                    <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Created</TableHead>
                    <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border">
                  {users.map((u) => (
                    <TableRow key={u.id} className="hover:bg-muted/30 border-border">
                      <TableCell className="px-4 py-2.5 font-medium text-xs text-foreground">
                        {u.first_name} {u.last_name}
                      </TableCell>
                      <TableCell className="px-4 py-2.5 text-muted-foreground font-mono text-xs">{u.email}</TableCell>
                      <TableCell className="px-4 py-2.5">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border font-mono text-muted-foreground uppercase">
                          {u.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-2.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0 border font-mono ${
                            u.mfa_enabled
                              ? 'border-emerald-500/30 text-emerald-500'
                              : 'border-border text-muted-foreground'
                          }`}
                        >
                          {u.mfa_enabled ? 'ENABLED' : 'DISABLED'}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-2.5 text-muted-foreground text-xs font-sans">
                        {new Date(u.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="px-4 py-2.5 text-right">
                        <Button
                          onClick={() => openSheet('create-user', { edit: u })}
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${u.email}`}
                          title="Edit user"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        {(u.status === 'active' || u.status === 'suspended' || u.status === 'deactivated') && (
                          <Button
                            onClick={() => void (
                              u.status === 'deactivated'
                                ? reactivateUser(u.id)
                                : setUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')
                            )}
                            variant="ghost"
                            size="sm"
                            aria-label={u.status === 'active' ? `Suspend ${u.email}` : `Reactivate ${u.email}`}
                            title={u.status === 'active' ? 'Suspend user' : 'Reactivate user'}
                            className={`h-7 w-7 p-0 ${u.status === 'active' ? 'text-muted-foreground hover:text-destructive' : 'text-emerald-500'}`}
                          >
                            {u.status === 'active' ? <Ban className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                          </Button>
                        )}
                        {u.status !== 'deactivated' && (
                          <Button
                            onClick={() => void deleteUser(u.id, u.email)}
                            variant="ghost"
                            size="sm"
                            aria-label={`Deactivate ${u.email}`}
                            title="Deactivate user"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Employees Tab */}
        <TabsContent value="employees" className="space-y-3">
          {isNewEmployeeOpen && (
            <Card className="bg-card border-border p-4 rounded-xl">
              <form onSubmit={handleCreateEmployee} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input required placeholder="Employee number" value={employeeNumber} onChange={(e) => setEmployeeNumber(e.target.value)} className="h-8 text-xs" />
                <Input required placeholder="First name" value={employeeFirstName} onChange={(e) => setEmployeeFirstName(e.target.value)} className="h-8 text-xs" />
                <Input required placeholder="Last name" value={employeeLastName} onChange={(e) => setEmployeeLastName(e.target.value)} className="h-8 text-xs" />
                <Input required placeholder="Job title" value={employeeJobTitle} onChange={(e) => setEmployeeJobTitle(e.target.value)} className="h-8 text-xs" />
                <Input required type="email" placeholder="Work email" value={employeeEmail} onChange={(e) => setEmployeeEmail(e.target.value)} className="h-8 text-xs" />
                <div className="flex items-center justify-end gap-1.5">
                  <Button type="button" onClick={() => setIsNewEmployeeOpen(false)} variant="ghost" size="sm" className="h-8 text-xs">Cancel</Button>
                  <Button type="submit" disabled={createEmployeeMutation.isPending} size="sm" className="h-8 text-xs">
                    {createEmployeeMutation.isPending ? 'Saving...' : 'Add Employee'}
                  </Button>
                </div>
              </form>
            </Card>
          )}
          <Card className="bg-card border-border overflow-hidden rounded-xl">
            <CardContent className="p-0">
              {loadingEmployees ? (
                <TableSkeleton columns={5} rows={5} />
              ) : employees.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground font-mono">
                  No employees in this organization
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Employee</TableHead>
                      <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Job Title</TableHead>
                      <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Type</TableHead>
                      <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Status</TableHead>
                      <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Email</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-border">
                    {employees.map((emp) => (
                      <TableRow key={emp.id} className="hover:bg-muted/30 border-border">
                        <TableCell className="px-4 py-2.5 font-medium text-xs text-foreground">
                          {emp.first_name} {emp.last_name}
                        </TableCell>
                        <TableCell className="px-4 py-2.5 text-muted-foreground text-xs">{emp.job_title}</TableCell>
                        <TableCell className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">{emp.employment_type}</TableCell>
                        <TableCell className="px-4 py-2.5">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border font-mono text-muted-foreground uppercase">
                            {emp.employment_status}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{emp.work_email}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* RBAC Matrix Tab */}
        <TabsContent value="rbac" className="space-y-3">
          {isNewRoleOpen && (
            <Card className="bg-card border-border p-4 rounded-xl">
              <form onSubmit={handleCreateRole} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input
                  required
                  placeholder="Role name"
                  value={roleName}
                  onChange={(e) => {
                    setRoleName(e.target.value);
                    setRoleSlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
                  }}
                  className="h-8 text-xs"
                />
                <Input required placeholder="Slug" value={roleSlug} onChange={(e) => setRoleSlug(e.target.value)} className="h-8 text-xs font-mono" />
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    onClick={() => {
                      setIsNewRoleOpen(false);
                      setEditingRole(null);
                      setRoleName('');
                      setRoleSlug('');
                      setRoleDescription('');
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createRoleMutation.isPending || updateRoleMutation.isPending}
                    size="sm"
                    className="h-8 text-xs"
                  >
                    {createRoleMutation.isPending || updateRoleMutation.isPending
                      ? 'Saving...'
                      : editingRole ? 'Save Role' : 'Create Role'}
                  </Button>
                </div>
                <Input placeholder="Description (optional)" value={roleDescription} onChange={(e) => setRoleDescription(e.target.value)} className="h-8 text-xs sm:col-span-3" />
              </form>
            </Card>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roles.map((role) => (
              <Card key={role.id} className="bg-card border-border rounded-xl">
                <CardContent className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-foreground">{role.name}</span>
                    <Badge variant="outline" className="text-[10px] font-mono border-border text-muted-foreground">
                      {role.is_system ? 'system' : role.product_id ? 'product' : 'organization'}
                    </Badge>
                    {!role.is_system && !role.product_id && (
                      <div className="ml-auto flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          aria-label={`Edit ${role.name}`}
                          title="Edit role"
                          onClick={() => {
                            setEditingRole(role);
                            setRoleName(role.name);
                            setRoleSlug(role.slug);
                            setRoleDescription(role.description || '');
                            setIsNewRoleOpen(true);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                          aria-label={`Delete ${role.name}`}
                          title="Delete role"
                          onClick={() => void deleteRole(role)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="border-t border-border pt-1.5 text-[11px] text-muted-foreground">
                    {role.description || role.slug}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
