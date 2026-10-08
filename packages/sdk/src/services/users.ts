import type { HttpTransport } from "../core/transport";
import type { User, UserSession, UserStatus } from "../types";

export interface CreateUserParams {
  email: string;
  first_name: string;
  last_name: string;
  password?: string;
  phone_number?: string;
  locale?: string;
  timezone?: string;
}

export interface UpdateUserParams {
  first_name?: string;
  last_name?: string;
  display_name?: string;
  avatar_url?: string;
  phone_number?: string;
  locale?: string;
  timezone?: string;
  status?: UserStatus;
}

export class UsersService {
  constructor(private readonly transport: HttpTransport) {}

  public async list(): Promise<User[]> {
    return this.transport.request<User[]>("/api/v1/admin/users");
  }

  public async get(id: string): Promise<User> {
    return this.transport.request<User>(`/api/v1/admin/users/${id}`);
  }

  public async create(params: CreateUserParams): Promise<User> {
    return this.transport.request<User>("/api/v1/admin/users", {
      method: "POST",
      body: params,
    });
  }

  public async update(id: string, params: UpdateUserParams): Promise<User> {
    return this.transport.request<User>(`/api/v1/admin/users/${id}`, {
      method: "PUT",
      body: params,
    });
  }

  public async listSessions(userId: string): Promise<UserSession[]> {
    return this.transport.request<UserSession[]>(`/api/v1/admin/users/${userId}/sessions`);
  }

  public async revokeSession(userId: string, sessionId: string): Promise<void> {
    return this.transport.request<void>(`/api/v1/admin/users/${userId}/sessions/${sessionId}/revoke`, {
      method: "POST",
    });
  }
}
