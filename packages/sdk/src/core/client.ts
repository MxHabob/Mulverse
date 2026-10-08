import { HttpTransport, type MulverseTransportConfig } from "./transport";
import { AuditService } from "../services/audit";
import { CatalogService } from "../services/catalog";
import { EmployeesService } from "../services/employees";
import { EntitlementsService } from "../services/entitlements";
import { KeysService } from "../services/keys";
import { LicensesService } from "../services/licenses";
import { OrganizationsService } from "../services/organizations";
import { ProductsService } from "../services/products";
import { PublicService } from "../services/public";
import { RbacService } from "../services/rbac";
import { ReleasesService } from "../services/releases";
import { UsersService } from "../services/users";

export interface MulverseClientConfig extends Partial<MulverseTransportConfig> {
  baseUrl?: string;
}

/**
 * Unified Enterprise API Client SDK for Mulverse Platform.
 *
 * High-performance, type-safe communication layer with integrated
 * authentication, header injection, automatic retries, and response handling.
 */
export class MulverseClient {
  public readonly transport: HttpTransport;

  // ── Services ──
  public readonly public: PublicService;
  public readonly products: ProductsService;
  public readonly organizations: OrganizationsService;
  public readonly users: UsersService;
  public readonly employees: EmployeesService;
  public readonly rbac: RbacService;
  public readonly catalog: CatalogService;
  public readonly entitlements: EntitlementsService;
  public readonly keys: KeysService;
  public readonly licenses: LicensesService;
  public readonly releases: ReleasesService;
  public readonly audit: AuditService;

  constructor(config: MulverseClientConfig = {}) {
    const baseUrl = config.baseUrl || "http://localhost:3100";
    this.transport = new HttpTransport({
      ...config,
      baseUrl,
    });

    this.public = new PublicService(this.transport);
    this.products = new ProductsService(this.transport);
    this.organizations = new OrganizationsService(this.transport);
    this.users = new UsersService(this.transport);
    this.employees = new EmployeesService(this.transport);
    this.rbac = new RbacService(this.transport);
    this.catalog = new CatalogService(this.transport);
    this.entitlements = new EntitlementsService(this.transport);
    this.keys = new KeysService(this.transport);
    this.licenses = new LicensesService(this.transport);
    this.releases = new ReleasesService(this.transport);
    this.audit = new AuditService(this.transport);
  }

  /**
   * Factory method to create a new client with preconfigured production defaults.
   */
  public static create(config?: MulverseClientConfig): MulverseClient {
    return new MulverseClient(config);
  }
}
