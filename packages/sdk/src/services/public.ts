import type { HttpTransport } from "../core/transport";
import type {
  Activation,
  ActivationResponse,
  CheckUpdateResponse,
  PublicKeyResponse,
} from "../types";

export interface ActivateParams {
  product_key?: string;
  license_id?: string;
  installation_id: string;
  platform: string;
  app_version?: string;
  machine_label?: string;
}

export interface RefreshParams {
  license_id: string;
  installation_id: string;
  app_version?: string;
}

export interface DeactivateParams {
  license_id: string;
  installation_id: string;
}

export interface CheckUpdateParams {
  product_key: string;
  channel?: string;
  current_version: string;
  platform: string;
  architecture: string;
}

export class PublicService {
  constructor(private readonly transport: HttpTransport) {}

  /**
   * Get active public signing key for offline license verification.
   */
  public async getActivePublicKey(): Promise<PublicKeyResponse> {
    return this.transport.request<PublicKeyResponse>("/api/v1/public/keys/active");
  }

  /**
   * Activate client installation seat using product key or license ID.
   */
  public async activate(params: ActivateParams): Promise<ActivationResponse> {
    return this.transport.request<ActivationResponse>("/api/v1/public/licenses/activate", {
      method: "POST",
      body: params,
    });
  }

  /**
   * Refresh and verify active client activation status.
   */
  public async refresh(params: RefreshParams): Promise<ActivationResponse> {
    return this.transport.request<ActivationResponse>("/api/v1/public/licenses/refresh", {
      method: "POST",
      body: params,
    });
  }

  /**
   * Deactivate client installation seat to release activation license limit.
   */
  public async deactivate(params: DeactivateParams): Promise<Activation> {
    return this.transport.request<Activation>("/api/v1/public/licenses/deactivate", {
      method: "POST",
      body: params,
    });
  }

  /**
   * Check for application updates matching current platform and architecture.
   */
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
