import type { HttpTransport } from "../core/transport";
import type {
  OrganizationInvitation,
  OrganizationMembership,
  Permission,
  Role,
} from "../types";

export interface CreateRoleParams {
  name: string;
  slug: string;
  description?: string | null;
  product_id?: string | null;
  permission_ids?: string[];
}

export interface InviteMemberParams {
  email: string;
  role_id: string;
}

export class RbacService {
  constructor(private readonly transport: HttpTransport) {}

  // ── Roles & Permissions ───────────────────────────────────────────────────

  public async listRoles(orgId: string): Promise<Role[]> {
    return this.transport.request<Role[]>(`/api/v1/admin/organizations/${orgId}/roles`);
  }

  public async createRole(orgId: string, params: CreateRoleParams): Promise<Role> {
    return this.transport.request<Role>(`/api/v1/admin/organizations/${orgId}/roles`, {
      method: "POST",
      body: params,
    });
  }

  public async listPermissions(): Promise<Permission[]> {
    return this.transport.request<Permission[]>("/api/v1/admin/permissions");
  }

  // ── Memberships & Invitations ─────────────────────────────────────────────

  public async listMembers(orgId: string): Promise<OrganizationMembership[]> {
    return this.transport.request<OrganizationMembership[]>(`/api/v1/admin/organizations/${orgId}/members`);
  }

  public async inviteMember(orgId: string, params: InviteMemberParams): Promise<OrganizationInvitation> {
    return this.transport.request<OrganizationInvitation>(`/api/v1/admin/organizations/${orgId}/invitations`, {
      method: "POST",
      body: params,
    });
  }

  public async revokeInvitation(orgId: string, invitationId: string): Promise<void> {
    return this.transport.request<void>(
      `/api/v1/admin/organizations/${orgId}/invitations/${invitationId}/revoke`,
      {
        method: "POST",
      }
    );
  }
}
