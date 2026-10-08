import type { HttpTransport } from "../core/transport";
import type {
  CheckUpdateResponse,
  Release,
  ReleaseArtifact,
  ReleaseChannel,
} from "../types";

export interface CreateChannelParams {
  stable_key: string;
  name: string;
  description?: string | null;
  display_order?: number;
}

export interface CreateReleaseParams {
  channel_id: string;
  version: string;
  release_notes?: string | null;
  min_upgrade_version?: string | null;
}

export interface CreateArtifactParams {
  platform: string;
  architecture: string;
  file_name: string;
  storage_path: string;
  checksum_sha256: string;
  signature?: string | null;
  file_size_bytes: number;
}

export interface CheckUpdateParams {
  product_key: string;
  channel?: string;
  current_version: string;
  platform: string;
  architecture: string;
}

export class ReleasesService {
  constructor(private readonly transport: HttpTransport) {}

  // ── Channels ─────────────────────────────────────────────────────────────

  public async listChannels(productId: string): Promise<ReleaseChannel[]> {
    return this.transport.request<ReleaseChannel[]>(`/api/v1/admin/products/${productId}/channels`);
  }

  public async createChannel(productId: string, params: CreateChannelParams): Promise<ReleaseChannel> {
    return this.transport.request<ReleaseChannel>(`/api/v1/admin/products/${productId}/channels`, {
      method: "POST",
      body: params,
    });
  }

  // ── Releases ─────────────────────────────────────────────────────────────

  public async listReleases(productId: string): Promise<Release[]> {
    return this.transport.request<Release[]>(`/api/v1/admin/products/${productId}/releases`);
  }

  public async createRelease(productId: string, params: CreateReleaseParams): Promise<Release> {
    return this.transport.request<Release>(`/api/v1/admin/products/${productId}/releases`, {
      method: "POST",
      body: params,
    });
  }

  public async getRelease(id: string): Promise<Release> {
    return this.transport.request<Release>(`/api/v1/admin/releases/${id}`);
  }

  public async publishRelease(id: string): Promise<Release> {
    return this.transport.request<Release>(`/api/v1/admin/releases/${id}/publish`, {
      method: "POST",
    });
  }

  public async withdrawRelease(id: string): Promise<Release> {
    return this.transport.request<Release>(`/api/v1/admin/releases/${id}/withdraw`, {
      method: "POST",
    });
  }

  // ── Artifacts ────────────────────────────────────────────────────────────

  public async listArtifacts(releaseId: string): Promise<ReleaseArtifact[]> {
    return this.transport.request<ReleaseArtifact[]>(`/api/v1/admin/releases/${releaseId}/artifacts`);
  }

  public async addArtifact(releaseId: string, params: CreateArtifactParams): Promise<ReleaseArtifact> {
    return this.transport.request<ReleaseArtifact>(`/api/v1/admin/releases/${releaseId}/artifacts`, {
      method: "POST",
      body: params,
    });
  }

  public async checkUpdates(params: CheckUpdateParams): Promise<CheckUpdateResponse> {
    return this.transport.request<CheckUpdateResponse>("/api/v1/public/updates/check", {
      method: "GET",
      query: {
        product_key: params.product_key,
        channel: params.channel,
        current_version: params.current_version,
        platform: params.platform,
        architecture: params.architecture,
      },
    });
  }
}
