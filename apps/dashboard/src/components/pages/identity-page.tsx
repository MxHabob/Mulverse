import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Building2,
  Briefcase,
  Shield,
  Plus,
  Mail,
  CheckCircle2,
  Clock,
  UserCheck,
  Send,
  Lock,
} from 'lucide-react';
import {
  listUsers,
  createUserData,
  listOrganizations,
  createOrganization,
  listEmployees,
  createEmployee,
  listDepartments,
  createDepartment,
  listRoles,
  createRole,
  listPermissions,
  inviteMember,
  type User,
  type Organization,
  type Employee,
  type Department,
  type Role,
  type Permission,
  type EmploymentType,
} from '@mulverse/sdk';
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mulverse/ui/components/dialog';

export const IdentityPage: React.FC = () => {
  const { users, organizations, selectedOrgId, refreshData } = usePlatform();
  const [activeSection, setActiveSection] = useState<'users' | 'orgs' | 'employees' | 'rbac'>('users');

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);

  // Modals
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Forms
  const [userEmail, setUserEmail] = useState('');
  const [userFirstName, setUserFirstName] = useState('');
  const [userLastName, setUserLastName] = useState('');
  const [userPassword, setUserPassword] = useState('');

  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');

  const [empNumber, setEmpNumber] = useState('');
  const [empFirstName, setEmpFirstName] = useState('');
  const [empLastName, setEmpLastName] = useState('');
  const [empJobTitle, setEmpJobTitle] = useState('');
  const [empWorkEmail, setEmpWorkEmail] = useState('');
  const [empType, setEmpType] = useState<EmploymentType>('full_time');
  const [empHireDate, setEmpHireDate] = useState(new Date().toISOString().slice(0, 10));

  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');

  const [roleName, setRoleName] = useState('');
  const [roleSlug, setRoleSlug] = useState('');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRoleId, setInviteRoleId] = useState('');

  // Load org-specific data
  const loadOrgData = useCallback(async (orgId: string) => {
    try {
      const [empResp, deptResp, roleResp, permResp] = await Promise.all([
        listEmployees({ path: { id: orgId } }),
        listDepartments({ path: { id: orgId } }),
        listRoles({ path: { id: orgId } }),
        listPermissions({}),
      ]);
      if (empResp.data) setEmployees(empResp.data);
      if (deptResp.data) setDepartments(deptResp.data);
      if (roleResp.data) {
        setRoles(roleResp.data);
        if (!inviteRoleId && roleResp.data.length > 0) {
          setInviteRoleId(roleResp.data[0].id);
        }
      }
      if (permResp.data) setPermissions(permResp.data);
    } catch (err) {
      console.error('Failed to load org identity data:', err);
    }
  }, [inviteRoleId]);

  useEffect(() => {
    if (selectedOrgId) {
      loadOrgData(selectedOrgId);
    }
  }, [selectedOrgId, loadOrgData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUserData({
        body: {
          email: userEmail,
          first_name: userFirstName,
          last_name: userLastName,
          password: userPassword || undefined,
        },
      });
      setIsUserModalOpen(false);
      setUserEmail('');
      setUserFirstName('');
      setUserLastName('');
      setUserPassword('');
      refreshData();
    } catch (err) {
      alert('Failed to create user: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createOrganization({
        body: {
          name: orgName,
          slug: orgSlug,
        },
      });
      setIsOrgModalOpen(false);
      setOrgName('');
      setOrgSlug('');
      refreshData();
    } catch (err) {
      alert('Failed to create organization: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgId) return;
    try {
      await createEmployee({
        path: { id: selectedOrgId },
        body: {
          employee_number: empNumber,
          first_name: empFirstName,
          last_name: empLastName,
          job_title: empJobTitle,
          work_email: empWorkEmail,
          employment_type: empType,
          hire_date: empHireDate,
        },
      });
      setIsEmpModalOpen(false);
      setEmpNumber('');
      setEmpFirstName('');
      setEmpLastName('');
      setEmpJobTitle('');
      setEmpWorkEmail('');
      loadOrgData(selectedOrgId);
    } catch (err) {
      alert('Failed to create employee: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgId) return;
    try {
      await createDepartment({
        path: { id: selectedOrgId },
        body: {
          name: deptName,
          code: deptCode,
        },
      });
      setIsDeptModalOpen(false);
      setDeptName('');
      setDeptCode('');
      loadOrgData(selectedOrgId);
    } catch (err) {
      alert('Failed to create department: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgId) return;
    try {
      await createRole({
        path: { id: selectedOrgId },
        body: {
          name: roleName,
          slug: roleSlug,
        },
      });
      setIsRoleModalOpen(false);
      setRoleName('');
      setRoleSlug('');
      loadOrgData(selectedOrgId);
    } catch (err) {
      alert('Failed to create role: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgId || !inviteRoleId || users.length === 0) return;
    try {
      const resp = await inviteMember({
        path: { id: selectedOrgId },
        body: {
          email: inviteEmail,
          role_id: inviteRoleId,
          invited_by: users[0].id,
        },
      });
      if (resp.data) {
        alert(`Invitation sent! Invitation Token: ${resp.data.raw_invite_token}`);
        setIsInviteModalOpen(false);
        setInviteEmail('');
      }
    } catch (err) {
      alert('Failed to send invitation: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-400" />
            Identity, Personnel & Access Management
          </h1>
          <p className="text-xs text-slate-400">
            Workday & Okta style separation: Central Accounts, Multi-Tenant Organizations, HR Departments/Employees, and RBAC Roles.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveSection('users')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            activeSection === 'users' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <Users className="h-3.5 w-3.5" /> User Accounts ({users.length})
        </button>
        <button
          onClick={() => setActiveSection('orgs')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            activeSection === 'orgs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" /> Organizations ({organizations.length})
        </button>
        <button
          onClick={() => setActiveSection('employees')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            activeSection === 'employees' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" /> Departments & Employees ({employees.length})
        </button>
        <button
          onClick={() => setActiveSection('rbac')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            activeSection === 'rbac' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-900/60'
          }`}
        >
          <Shield className="h-3.5 w-3.5" /> RBAC & Roles ({roles.length})
        </button>
      </div>

      {/* Section: Users */}
      {activeSection === 'users' && (
        <Card className="bg-slate-900/40 border-slate-800/80">
          <CardHeader className="border-b border-slate-800/80 pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold text-white">Central Identity Accounts</CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Single sign-on user accounts across all platform products
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setIsUserModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
              <Plus className="h-3.5 w-3.5 mr-1" /> New User
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {users.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">No users registered yet.</div>
            ) : (
              <div className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <div key={u.id} className="p-4 flex items-center justify-between hover:bg-slate-900/60 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-white">
                          {u.first_name} {u.last_name}
                        </span>
                        <span className="text-xs text-indigo-400 font-mono">({u.email})</span>
                        <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30 uppercase">
                          {u.status}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Timezone: {u.timezone} • Locale: {u.locale} • MFA: {u.mfa_enabled ? 'Enabled' : 'Disabled'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Section: Organizations */}
      {activeSection === 'orgs' && (
        <Card className="bg-slate-900/40 border-slate-800/80">
          <CardHeader className="border-b border-slate-800/80 pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold text-white">Tenant Organizations</CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Enterprise multi-tenant customer organizations
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setIsOrgModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
              <Plus className="h-3.5 w-3.5 mr-1" /> New Organization
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-800/60">
              {organizations.map((org) => (
                <div key={org.id} className="p-4 flex items-center justify-between hover:bg-slate-900/60 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-purple-400" />
                      <span className="font-semibold text-sm text-white">{org.name}</span>
                      <span className="text-xs text-slate-400 font-mono">({org.slug})</span>
                      <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30 uppercase">
                        {org.status}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">ID: {org.id}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Section: Employees & Departments */}
      {activeSection === 'employees' && (
        <div className="space-y-6">
          {/* Departments */}
          <Card className="bg-slate-900/40 border-slate-800/80">
            <CardHeader className="border-b border-slate-800/80 pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold text-white">Departments</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Organizational department structure
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setIsDeptModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Department
              </Button>
            </CardHeader>
            <CardContent className="p-4">
              {departments.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No departments configured.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {departments.map((dept) => (
                    <div key={dept.id} className="p-3 rounded-lg bg-slate-950/40 border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">{dept.name}</span>
                        <Badge variant="outline" className="text-[10px] text-indigo-300 font-mono">
                          {dept.code}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Employees */}
          <Card className="bg-slate-900/40 border-slate-800/80">
            <CardHeader className="border-b border-slate-800/80 pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold text-white">Employees</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Staff records, numbers, and job titles
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setIsEmpModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Employee
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {employees.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">No employee records in this organization.</div>
              ) : (
                <div className="divide-y divide-slate-800/60">
                  {employees.map((emp) => (
                    <div key={emp.id} className="p-4 flex items-center justify-between hover:bg-slate-900/60 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-white">
                            {emp.first_name} {emp.last_name}
                          </span>
                          <Badge variant="outline" className="text-[10px] text-cyan-300 font-mono">
                            {emp.employee_number}
                          </Badge>
                          <span className="text-xs text-slate-300">• {emp.job_title}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          Email: {emp.work_email} • Type: {emp.employment_type} • Hired: {emp.hire_date}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Section: RBAC */}
      {activeSection === 'rbac' && (
        <div className="space-y-6">
          <Card className="bg-slate-900/40 border-slate-800/80">
            <CardHeader className="border-b border-slate-800/80 pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold text-white">Roles & Permissions</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Fine-grained access control matrix
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setIsInviteModalOpen(true)} className="h-8 text-xs border-slate-700 bg-slate-800">
                  <Send className="h-3 w-3 mr-1" /> Send Invitation
                </Button>
                <Button size="sm" onClick={() => setIsRoleModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
                  <Plus className="h-3.5 w-3.5 mr-1" /> New Role
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {roles.map((r) => (
                  <div key={r.id} className="p-3.5 rounded-lg bg-slate-950/40 border border-slate-800 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-amber-400" />
                        <span className="font-semibold text-white">{r.name}</span>
                        <span className="font-mono text-[11px] text-slate-400">({r.slug})</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] text-slate-300">
                        {r.is_system ? 'System Role' : 'Custom'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              {/* Permissions list */}
              <div className="pt-3 border-t border-slate-800">
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Available System Permissions ({permissions.length})</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {permissions.map((p) => (
                    <div key={p.id} className="p-2 rounded bg-slate-950/30 border border-slate-800 text-[11px] flex items-center justify-between">
                      <div>
                        <span className="font-mono text-cyan-300 font-semibold">{p.slug}</span>
                        <p className="text-slate-400">{p.name}</p>
                      </div>
                      <Badge variant="outline" className="text-[9px] uppercase border-slate-700 text-slate-400">
                        {p.category}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal: New User */}
      <Dialog open={isUserModalOpen} onOpenChange={setIsUserModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create User Account</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Create a central user identity account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Email Address</label>
              <Input
                type="email"
                placeholder="user@example.com"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300">First Name</label>
                <Input
                  type="text"
                  placeholder="John"
                  value={userFirstName}
                  onChange={(e) => setUserFirstName(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Last Name</label>
                <Input
                  type="text"
                  placeholder="Doe"
                  value={userLastName}
                  onChange={(e) => setUserLastName(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Password (Optional)</label>
              <Input
                type="password"
                placeholder="••••••••••••"
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsUserModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Create Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: New Org */}
      <Dialog open={isOrgModalOpen} onOpenChange={setIsOrgModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Organization</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Register a tenant enterprise organization.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateOrg} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Organization Name</label>
              <Input
                type="text"
                placeholder="e.g. Acme Corporation"
                value={orgName}
                onChange={(e) => {
                  setOrgName(e.target.value);
                  if (!orgSlug) setOrgSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Slug</label>
              <Input
                type="text"
                placeholder="acme-corp"
                value={orgSlug}
                onChange={(e) => setOrgSlug(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsOrgModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Create Tenant
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: New Employee */}
      <Dialog open={isEmpModalOpen} onOpenChange={setIsEmpModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Employee Record</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Create an HR employee profile for this organization.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEmployee} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Employee Number</label>
                <Input
                  type="text"
                  placeholder="EMP-001"
                  value={empNumber}
                  onChange={(e) => setEmpNumber(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Job Title</label>
                <Input
                  type="text"
                  placeholder="Software Architect"
                  value={empJobTitle}
                  onChange={(e) => setEmpJobTitle(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300">First Name</label>
                <Input
                  type="text"
                  value={empFirstName}
                  onChange={(e) => setEmpFirstName(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Last Name</label>
                <Input
                  type="text"
                  value={empLastName}
                  onChange={(e) => setEmpLastName(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Work Email</label>
              <Input
                type="email"
                placeholder="staff@acme.com"
                value={empWorkEmail}
                onChange={(e) => setEmpWorkEmail(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsEmpModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Employee
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: New Dept */}
      <Dialog open={isDeptModalOpen} onOpenChange={setIsDeptModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Department</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              e.g. Engineering, Sales, Compliance
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateDepartment} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Department Name</label>
              <Input
                type="text"
                placeholder="Engineering"
                value={deptName}
                onChange={(e) => {
                  setDeptName(e.target.value);
                  if (!deptCode) setDeptCode(e.target.value.slice(0, 3).toUpperCase());
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Code</label>
              <Input
                type="text"
                placeholder="ENG"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsDeptModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Department
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: New Role */}
      <Dialog open={isRoleModalOpen} onOpenChange={setIsRoleModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create RBAC Role</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Define a custom organizational role.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRole} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Role Name</label>
              <Input
                type="text"
                placeholder="Release Auditor"
                value={roleName}
                onChange={(e) => {
                  setRoleName(e.target.value);
                  if (!roleSlug) setRoleSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Role Slug</label>
              <Input
                type="text"
                placeholder="release-auditor"
                value={roleSlug}
                onChange={(e) => setRoleSlug(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsRoleModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Send Invitation */}
      <Dialog open={isInviteModalOpen} onOpenChange={setIsInviteModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Organization Member</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Send an onboarding invitation token to a team member.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInviteMember} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Member Email</label>
              <Input
                type="email"
                placeholder="colleague@acme.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Role</label>
              <select
                value={inviteRoleId}
                onChange={(e) => setInviteRoleId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                required
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.slug})
                  </option>
                ))}
              </select>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsInviteModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Dispatch Invitation
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
