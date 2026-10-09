import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Send,
  Copy,
  Pencil,
  Ban,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useUsersQuery,
  useOrganizationsQuery,
  useEmployeesQuery,
  useRolesQuery,
  usePermissionsQuery,
  useCreateOrganizationMutation,
  useCreateUserMutation,
  useCreateEmployeeMutation,
  useCreateRoleMutation,
  useUpdateOrganizationMutation,
  useUpdateUserMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { useTabFilter } from '@/lib/filters';
import { openSheet } from '@/lib/sheets';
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
import { inviteMember } from '@mulverse/sdk';
import { extractErrorMessage } from '@/lib/api';

export const IdentityPage: React.FC = () => {
  const { data: users = [] } = useUsersQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedOrgId, setSelectedOrgId } = usePlatformStore();
  const currentOrgId = selectedOrgId || organizations[0]?.id || null;

  const [activeTab, setActiveTab] = useTabFilter('tab', 'organizations');

  const { data: employees = [], isLoading: loadingEmployees } = useEmployeesQuery(currentOrgId);
  const { data: roles = [] } = useRolesQuery(currentOrgId);
  const { data: permissions = [] } = usePermissionsQuery();

  // Mutations
  const createOrgMutation = useCreateOrganizationMutation();
  const createUserMutation = useCreateUserMutation();
  const createEmployeeMutation = useCreateEmployeeMutation(currentOrgId || '');
  const createRoleMutation = useCreateRoleMutation(currentOrgId || '');
  const updateOrgMutation = useUpdateOrganizationMutation();
  const updateUserMutation = useUpdateUserMutation();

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

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('');
  const [inviteResult, setInviteResult] = useState<string | null>(null);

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
      toast.error('Failed to create organization', { description: err?.message });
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
      await createRoleMutation.mutateAsync({
        name: roleName.trim(),
        slug: roleSlug.trim(),
        description: roleDescription.trim() || undefined,
      });
      toast.success('Role created');
      setIsNewRoleOpen(false);
      setRoleName('');
      setRoleSlug('');
      setRoleDescription('');
    } catch (error: unknown) {
      toast.error('Failed to create role', { description: extractErrorMessage(error) });
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrgId || !inviteEmail || !inviteRoleId) return;
    try {
      const resp = await inviteMember({
        path: { id: currentOrgId },
        body: {
          email: inviteEmail,
          role_id: inviteRoleId,
          invited_by: users[0]?.id || 'root_admin',
        },
      });
      if (resp.data) {
        setInviteResult(resp.data.raw_invite_token);
        toast.success('Invite token created');
      }
    } catch (err: any) {
      toast.error('Failed to send invite', { description: err?.message });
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

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-muted/40 border border-border p-1 rounded-lg">
            <TabsTrigger value="organizations" className="text-xs rounded-md data-[state=active]:bg-card">
              Organizations ({organizations.length})
            </TabsTrigger>
            <TabsTrigger value="users" className="text-xs rounded-md data-[state=active]:bg-card">
              Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="employees" className="text-xs rounded-md data-[state=active]:bg-card">
              Employees ({employees.length})
            </TabsTrigger>
            <TabsTrigger value="rbac" className="text-xs rounded-md data-[state=active]:bg-card">
              RBAC ({roles.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => openSheet('create-organization')}
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 border-border bg-card/60 text-xs hover:bg-muted rounded-lg"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Organization</span>
          </Button>

          <Button
            onClick={() => openSheet('create-user')}
            size="sm"
            className="h-8 gap-1.5 text-xs rounded-lg font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>User</span>
          </Button>
          {activeTab === 'employees' && (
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
          {activeTab === 'rbac' && (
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
        </div>
      </div>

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

          {isInviteOpen && (
            <Card className="bg-card border-border p-4 space-y-2 rounded-xl">
              <span className="text-xs font-semibold text-foreground">Invite Member</span>
              <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row items-center gap-2">
                <Input
                  required
                  type="email"
                  placeholder="email@organization.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="h-8 bg-card border-border text-xs rounded-lg"
                />
                <Select
                  value={inviteRoleId}
                  onValueChange={(val) => setInviteRoleId(val)}
                >
                  <SelectTrigger className="h-8 text-xs bg-card border-border text-foreground rounded-lg min-w-35">
                    <SelectValue placeholder="Select Role..." />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id} className="text-xs">
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    onClick={() => {
                      setIsInviteOpen(false);
                      setInviteResult(null);
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground rounded-lg"
                  >
                    Close
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-8 text-xs rounded-lg font-medium"
                  >
                    Send
                  </Button>
                </div>
              </form>

              {inviteResult && (
                <div className="p-2.5 rounded-lg bg-muted/30 border border-border text-xs font-mono flex items-center justify-between">
                  <span className="truncate max-w-sm">{inviteResult}</span>
                  <button
                    onClick={() => copyToClipboard(inviteResult, 'invite token')}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              )}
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
                  <div className="text-[11px] text-muted-foreground font-mono flex items-center justify-between pt-1 border-t border-border">
                    <span>{org.slug}</span>
                    <div className="flex items-center gap-1">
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
                      {org.status !== 'terminated' && (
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
                      )}
                      <Button
                        onClick={() => {
                          setSelectedOrgId(org.id);
                          setIsInviteOpen(true);
                        }}
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[11px] text-muted-foreground hover:text-foreground p-0 gap-1"
                      >
                        <Send className="h-3 w-3" />
                        <span>Invite</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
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
                        {(u.status === 'active' || u.status === 'suspended') && (
                          <Button
                            onClick={() => void setUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')}
                            variant="ghost"
                            size="sm"
                            aria-label={u.status === 'active' ? `Suspend ${u.email}` : `Reactivate ${u.email}`}
                            title={u.status === 'active' ? 'Suspend user' : 'Reactivate user'}
                            className={`h-7 w-7 p-0 ${u.status === 'active' ? 'text-muted-foreground hover:text-destructive' : 'text-emerald-500'}`}
                          >
                            {u.status === 'active' ? <Ban className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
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
                  <Button type="button" onClick={() => setIsNewRoleOpen(false)} variant="ghost" size="sm" className="h-8 text-xs">Cancel</Button>
                  <Button type="submit" disabled={createRoleMutation.isPending} size="sm" className="h-8 text-xs">
                    {createRoleMutation.isPending ? 'Saving...' : 'Create Role'}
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
                      {role.slug}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1.5 border-t border-border">
                    {permissions.slice(0, 8).map((perm) => (
                      <span
                        key={perm.id}
                        className="px-1.5 py-0.2 rounded bg-muted/60 text-[10px] text-muted-foreground font-mono"
                      >
                        {perm.resource}:{perm.action}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
