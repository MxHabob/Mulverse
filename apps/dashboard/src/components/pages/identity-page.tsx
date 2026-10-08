import React, { useState } from 'react';
import {
  Users,
  Building2,
  Briefcase,
  Shield,
  Plus,
  Send,
} from 'lucide-react';
import {
  useUsersQuery,
  useOrganizationsQuery,
  useEmployeesQuery,
  useRolesQuery,
  usePermissionsQuery,
  useCreateOrganizationMutation,
  useCreateUserMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import { inviteMember } from '@mulverse/sdk';

export const IdentityPage: React.FC = () => {
  const { data: users = [] } = useUsersQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedOrgId, setSelectedOrgId } = usePlatformStore();
  const currentOrgId = selectedOrgId || organizations[0]?.id || null;

  const { data: employees = [], isLoading: loadingEmployees } = useEmployeesQuery(currentOrgId);
  const { data: roles = [] } = useRolesQuery(currentOrgId);
  const { data: permissions = [] } = usePermissionsQuery();

  // Mutations
  const createOrgMutation = useCreateOrganizationMutation();
  const createUserMutation = useCreateUserMutation();

  // Dialog / Form states
  const [isNewOrgOpen, setIsNewOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');

  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userFirstName, setUserFirstName] = useState('');
  const [userLastName, setUserLastName] = useState('');

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('');
  const [inviteResult, setInviteResult] = useState<string | null>(null);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName || !orgSlug) return;
    await createOrgMutation.mutateAsync({ name: orgName, slug: orgSlug });
    setIsNewOrgOpen(false);
    setOrgName('');
    setOrgSlug('');
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail || !userFirstName) return;
    await createUserMutation.mutateAsync({
      email: userEmail,
      first_name: userFirstName,
      last_name: userLastName,
    });
    setIsNewUserOpen(false);
    setUserEmail('');
    setUserFirstName('');
    setUserLastName('');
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
      }
    } catch (err) {
      alert('Failed to send invite: ' + String(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>Identity & Access Control</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Multi-tenant organizations, central identity accounts, and RBAC matrix.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {organizations.length > 0 && (
            <select
              value={currentOrgId || ''}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="h-8 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id} className="bg-popover text-popover-foreground">
                  {org.name} ({org.slug})
                </option>
              ))}
            </select>
          )}

          <Button
            onClick={() => setIsNewOrgOpen(true)}
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 border-border bg-card text-xs hover:bg-muted"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>New Organization</span>
          </Button>

          <Button
            onClick={() => setIsNewUserOpen(true)}
            size="sm"
            className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs shadow-none"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New User</span>
          </Button>
        </div>
      </div>

      {/* Tabs Layout */}
      <Tabs defaultValue="organizations" className="space-y-4">
        <TabsList className="bg-muted/50 border border-border p-1">
          <TabsTrigger value="organizations" className="text-xs data-[state=active]:bg-card">
            Organizations ({organizations.length})
          </TabsTrigger>
          <TabsTrigger value="users" className="text-xs data-[state=active]:bg-card">
            User Accounts ({users.length})
          </TabsTrigger>
          <TabsTrigger value="employees" className="text-xs data-[state=active]:bg-card">
            Employees ({employees.length})
          </TabsTrigger>
          <TabsTrigger value="rbac" className="text-xs data-[state=active]:bg-card">
            RBAC Matrix ({roles.length} Roles)
          </TabsTrigger>
        </TabsList>

        {/* Organizations Tab */}
        <TabsContent value="organizations" className="space-y-4">
          {isNewOrgOpen && (
            <Card className="bg-card border-border p-4">
              <form onSubmit={handleCreateOrg} className="flex flex-col sm:flex-row items-center gap-3">
                <Input
                  required
                  placeholder="Organization Name"
                  value={orgName}
                  onChange={(e) => {
                    setOrgName(e.target.value);
                    setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }}
                  className="h-8 bg-muted/40 border-border text-xs"
                />
                <Input
                  required
                  placeholder="Slug (e.g. acme-corp)"
                  value={orgSlug}
                  onChange={(e) => setOrgSlug(e.target.value)}
                  className="h-8 bg-muted/40 border-border text-xs font-mono"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    onClick={() => setIsNewOrgOpen(false)}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createOrgMutation.isPending}
                    size="sm"
                    className="h-8 bg-primary text-primary-foreground text-xs"
                  >
                    {createOrgMutation.isPending ? 'Creating...' : 'Create Org'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {isInviteOpen && (
            <Card className="bg-card border-border p-4 space-y-3">
              <div className="text-xs font-semibold text-foreground">Invite Member to Organization</div>
              <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row items-center gap-3">
                <Input
                  required
                  type="email"
                  placeholder="colleague@organization.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="h-8 bg-muted/40 border-border text-xs"
                />
                <select
                  value={inviteRoleId}
                  onChange={(e) => setInviteRoleId(e.target.value)}
                  className="h-8 rounded bg-muted/40 border border-border text-xs px-2 text-foreground"
                >
                  <option value="">Select Role...</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.slug})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    onClick={() => {
                      setIsInviteOpen(false);
                      setInviteResult(null);
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground"
                  >
                    Close
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-8 bg-primary text-primary-foreground text-xs"
                  >
                    Send Invite
                  </Button>
                </div>
              </form>

              {inviteResult && (
                <div className="p-3 rounded bg-muted/40 border border-border text-xs font-mono space-y-1">
                  <span className="text-muted-foreground">Generated Invitation Token:</span>
                  <div className="text-foreground select-all">{inviteResult}</div>
                </div>
              )}
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {organizations.map((org) => (
              <Card
                key={org.id}
                className={`bg-card border-border hover:border-muted-foreground/30 transition-all ${
                  org.id === currentOrgId ? 'border-foreground/30' : ''
                }`}
              >
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span>{org.name}</span>
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                    {org.status.toUpperCase()}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-xs text-muted-foreground font-mono">slug: {org.slug}</div>
                  <div className="text-[10px] text-muted-foreground font-mono truncate">ID: {org.id}</div>
                  <div className="pt-2 border-t border-border flex items-center justify-between">
                    <Button
                      onClick={() => {
                        setSelectedOrgId(org.id);
                        setIsInviteOpen(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1 p-0"
                    >
                      <Send className="h-3 w-3" />
                      <span>Invite</span>
                    </Button>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {new Date(org.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          {isNewUserOpen && (
            <Card className="bg-card border-border p-4">
              <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Input
                  required
                  type="email"
                  placeholder="user@enterprise.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="h-8 bg-muted/40 border-border text-xs"
                />
                <Input
                  required
                  placeholder="First Name"
                  value={userFirstName}
                  onChange={(e) => setUserFirstName(e.target.value)}
                  className="h-8 bg-muted/40 border-border text-xs"
                />
                <Input
                  placeholder="Last Name"
                  value={userLastName}
                  onChange={(e) => setUserLastName(e.target.value)}
                  className="h-8 bg-muted/40 border-border text-xs"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => setIsNewUserOpen(false)}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createUserMutation.isPending}
                    size="sm"
                    className="h-8 bg-primary text-primary-foreground text-xs flex-1"
                  >
                    {createUserMutation.isPending ? 'Saving...' : 'Add Account'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <Card className="bg-card border-border overflow-hidden">
            <CardContent className="p-0">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border text-muted-foreground font-mono uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">User</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">MFA</th>
                    <th className="p-3.5">Timezone</th>
                    <th className="p-3.5">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3.5 font-semibold flex items-center gap-2">
                        <div className="h-6 w-6 rounded bg-muted text-muted-foreground flex items-center justify-center font-bold text-[10px]">
                          {u.first_name?.[0] || u.email[0].toUpperCase()}
                        </div>
                        <span>{u.first_name} {u.last_name}</span>
                      </td>
                      <td className="p-3.5 text-muted-foreground font-mono">{u.email}</td>
                      <td className="p-3.5">
                        <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                          {u.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-mono">
                          {u.mfa_enabled ? 'ENABLED' : 'DISABLED'}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-muted-foreground font-mono text-[11px]">{u.timezone}</td>
                      <td className="p-3.5 text-muted-foreground text-[11px] font-sans">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Employees Tab */}
        <TabsContent value="employees" className="space-y-4">
          <Card className="bg-card border-border overflow-hidden">
            <CardContent className="p-0">
              {loadingEmployees ? (
                <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading employees...</div>
              ) : employees.length === 0 ? (
                <div className="p-12 text-center text-xs text-muted-foreground font-mono">
                  [ NO EMPLOYEES CONFIGURED IN THIS ORGANIZATION ]
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 border-b border-border text-muted-foreground font-mono uppercase text-[10px]">
                    <tr>
                      <th className="p-3.5">Employee</th>
                      <th className="p-3.5">Job Title</th>
                      <th className="p-3.5">Type</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Work Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground">
                    {employees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-muted/30 transition-colors">
                        <td className="p-3.5 font-semibold flex items-center gap-2">
                          <Briefcase className="h-4 w-4 text-muted-foreground" />
                          <span>{emp.first_name} {emp.last_name}</span>
                        </td>
                        <td className="p-3.5 text-muted-foreground">{emp.job_title}</td>
                        <td className="p-3.5 font-mono text-[11px] text-muted-foreground">{emp.employment_type}</td>
                        <td className="p-3.5">
                          <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                            {emp.employment_status.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="p-3.5 font-mono text-muted-foreground">{emp.work_email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* RBAC Matrix Tab */}
        <TabsContent value="rbac" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roles.map((role) => (
              <Card key={role.id} className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-bold text-foreground">{role.name}</CardTitle>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono border-border text-muted-foreground">
                    {role.slug}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  {role.description && (
                    <p className="text-xs text-muted-foreground">{role.description}</p>
                  )}
                  <div className="space-y-1.5 pt-2 border-t border-border">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">
                      Permissions ({permissions.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                      {permissions.slice(0, 10).map((perm) => (
                        <span
                          key={perm.id}
                          className="px-2 py-0.5 rounded bg-muted text-[10px] text-muted-foreground font-mono border border-border"
                        >
                          {perm.resource}:{perm.action}
                        </span>
                      ))}
                    </div>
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
