use utoipa::OpenApi;

use crate::application::activations::*;
use crate::application::catalog::*;
use crate::application::employees::*;
use crate::application::entitlements::*;
use crate::application::licenses::*;
use crate::application::organizations::*;
use crate::application::product_keys::*;
use crate::application::products::*;
use crate::application::rbac::*;
use crate::application::releases::*;
use crate::application::users::*;
use crate::domain::activations::*;
use crate::domain::artifacts::*;
use crate::domain::audit::*;
use crate::domain::catalog::*;
use crate::domain::employees::*;
use crate::domain::entitlements::*;
use crate::domain::licenses::*;
use crate::domain::organizations::*;
use crate::domain::product_keys::*;
use crate::domain::products::*;
use crate::domain::rbac::*;
use crate::domain::releases::*;
use crate::domain::signing::*;
use crate::domain::users::*;
use crate::http::handlers::audit::AuditQuery;
use crate::http::handlers::public::PublicKeyResponse;
use crate::http::handlers::rbac::AcceptInvitationRequest;
use crate::http::handlers::users::UserQuery;

#[derive(OpenApi)]
#[openapi(
    info(
        title = "Mulverse Platform API",
        version = "1.0.0",
        description = "Enterprise Centralized Product, Organization, Identity, Employee, License, Entitlement, Activation, and Release Management Platform."
    ),
    components(
        schemas(
            Product, ProductStatus, ProductType, CreateProductRequest, UpdateProductRequest,
            Organization, OrganizationStatus, ProductOrganization, ProductOrganizationStatus,
            CreateOrganizationRequest, UpdateOrganizationRequest, AttachProductRequest,
            User, UserStatus, UserSession, CreateUserRequest, UpdateUserRequest, LoginRequest, LoginResponse, UserQuery,
            Department, DepartmentStatus, CreateDepartmentRequest, UpdateDepartmentRequest,
            Employee, EmploymentType, EmploymentStatus, CreateEmployeeRequest, UpdateEmployeeRequest,
            Role, Permission, OrganizationMembership, MembershipStatus, OrganizationInvitation, InvitationStatus,
            CreateRoleRequest, InviteMemberRequest, InviteMemberResponse, AcceptInvitationRequest,
            ProductEdition, ProductPlan, CatalogItemStatus,
            CreateEditionRequest, UpdateEditionRequest, CreatePlanRequest, UpdatePlanRequest,
            EntitlementDefinition, LimitDefinition, EntitlementType, DefinitionStatus,
            CreateEntitlementRequest, UpdateEntitlementRequest, CreateLimitRequest, UpdateLimitRequest,
            ProductKey, ProductKeyStatus, GenerateKeyRequest, GeneratedKeyResponse, RevokeKeyRequest,
            License, LicenseStatus, RenewalState, LicenseEntitlement, LicenseLimit, LicenseDetails,
            CreateLicenseRequest, GrantEntitlementInput, GrantLimitInput, RevokeLicenseRequest, RenewLicenseRequest,
            Activation, ActivationStatus, ActivateRequest, DeactivateRequest, VerifyOrRefreshRequest, ActivationResponse,
            SigningKey, SigningKeyStatus, SignedEntitlement, EntitlementPayload, EntitlementGrant, LimitGrant, PublicKeyResponse,
            ReleaseChannel, ChannelStatus, Release, ReleaseStatus, ReleaseArtifact, ArtifactStatus,
            CreateChannelRequest, CreateReleaseRequest, CreateArtifactRequest, CheckUpdateRequest, CheckUpdateResponse,
            AuditEvent, AuditQuery
        )
    ),
    tags(
        (name = "public", description = "Public client activation, verification, and update endpoints"),
        (name = "users", description = "User identity and authentication"),
        (name = "employees", description = "Personnel and department hierarchy"),
        (name = "rbac", description = "Roles, permissions, memberships, and invitations"),
        (name = "products", description = "Product lifecycle management"),
        (name = "organizations", description = "Organization multi-tenancy and assignments"),
        (name = "catalog", description = "Product editions and commercial tiers/plans"),
        (name = "entitlements", description = "Capability and limit definitions"),
        (name = "keys", description = "Centrally issued product keys"),
        (name = "licenses", description = "Commercial license grants and lifecycle"),
        (name = "activations", description = "Device seat activations and offline policies"),
        (name = "releases", description = "Release channels, artifacts, and updates"),
        (name = "audit", description = "Immutable audit trails")
    )
)]
pub struct ApiDoc;
