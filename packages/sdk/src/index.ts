/**
 * @mulverse/sdk
 * Unified API Client SDK (Enterprise Edition)
 *
 * High-performance, type-safe communication layer with integrated
 * authentication, header injection, and response handling.
 */

export { MulverseClient, type MulverseClientConfig } from "./core/client";
export {
  HttpTransport,
  type AuthProvider,
  type MulverseTransportConfig,
  type RequestOptions,
} from "./core/transport";
export {
  ConflictError,
  ForbiddenError,
  MulverseApiError,
  NetworkTimeoutError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "./core/errors";

export { OfflineLicenseVerifier, type VerificationResult } from "./crypto/verifier";

// Services
export { PublicService, type ActivateParams, type CheckUpdateParams, type DeactivateParams, type RefreshParams } from "./services/public";
export { ProductsService, type CreateProductParams, type UpdateProductParams } from "./services/products";
export { OrganizationsService, type AttachProductParams, type CreateOrganizationParams, type UpdateOrganizationParams } from "./services/organizations";
export { UsersService, type CreateUserParams, type UpdateUserParams } from "./services/users";
export { EmployeesService, type CreateDepartmentParams, type CreateEmployeeParams, type UpdateDepartmentParams, type UpdateEmployeeParams } from "./services/employees";
export { RbacService, type CreateRoleParams, type InviteMemberParams } from "./services/rbac";
export { CatalogService, type CreateEditionParams, type CreatePlanParams, type UpdateEditionParams, type UpdatePlanParams } from "./services/catalog";
export { EntitlementsService, type CreateEntitlementParams, type CreateLimitParams, type UpdateEntitlementParams, type UpdateLimitParams } from "./services/entitlements";
export { KeysService, type GenerateKeyParams, type RevokeKeyParams } from "./services/keys";
export { LicensesService, type CreateLicenseParams, type GrantEntitlementInput, type GrantLimitInput, type RenewLicenseParams, type RevokeLicenseParams } from "./services/licenses";
export { ReleasesService, type CreateArtifactParams, type CreateChannelParams, type CreateReleaseParams } from "./services/releases";
export { AuditService, type AuditQueryParams } from "./services/audit";

// Domain & Contract Types
export * from "./types";
