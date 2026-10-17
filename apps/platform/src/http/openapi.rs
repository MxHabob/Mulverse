use utoipa::OpenApi;

use crate::application::activations::*;
use crate::application::catalog::*;
use crate::application::deployments::*;
use crate::application::employees::*;
use crate::application::entitlements::*;
use crate::application::licenses::*;
use crate::application::organizations::*;
use crate::application::product_keys::*;
use crate::application::products::*;
use crate::application::rbac::*;
use crate::application::releases::*;
use crate::application::trials::{
    RefreshTrialRequest, RegisterTrialRequest, TrialChallengeDto, TrialDeviceDto,
    TrialRegistrationResponse, UpdateTrialOrganizationRequest, UpdateTrialStatusRequest,
};
use crate::application::users::*;
use crate::domain::activations::*;
use crate::domain::artifacts::*;
use crate::domain::audit::*;
use crate::domain::catalog::*;
use crate::domain::deployments::*;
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
use crate::http::handlers::*;

#[derive(OpenApi)]
#[openapi(
    info(
        title = "Mulverse Platform API",
        version = "1.0.0",
        description = "Enterprise Centralized Product, Organization, Identity, Employee, License, Entitlement, Activation, and Release Management Platform."
    ),
    paths(
        public::get_active_public_key,
        company::list_departments,
        company::create_department,
        company::get_department_resources,
        company::update_department_resources,
        company::list_employees,
        company::create_employee,
        company::list_roles,
        company::create_role,
        institution_directory::search_orbis_institutions,
        product_keys::claim_key,
        public::public_activate,
        public::public_refresh,
        public::public_deactivate,
        trials::register_trial,
        trials::create_trial_challenge,
        trials::refresh_trial,
        trials::list_trial_devices,
        trials::revoke_trial_device,
        trials::update_trial_device_status,
        trials::update_trial_device_organization,
        public::public_check_updates,
        public::public_check_tauri_updates,
        public::public_download_update_artifact,
        users::list_users,
        users::get_user,
        users::create_user,
        users::update_user,
        users::delete_user,
        users::login_user,
        users::get_current_user,
        employees::list_departments,
        employees::create_department,
        employees::list_employees,
        employees::create_employee,
        employees::get_employee,
        rbac::list_roles,
        rbac::create_role,
        rbac::update_role,
        rbac::delete_role,
        rbac::list_permissions,
        rbac::list_members,
        rbac::invite_member,
        rbac::accept_invitation,
        products::list_products,
        products::get_product,
        products::create_product,
        products::update_product,
        products::delete_product,
        organizations::list_organizations,
        organizations::get_organization,
        organizations::create_organization,
        organizations::update_organization,
        organizations::delete_organization,
        organizations::attach_product_to_org,
        organizations::list_org_products,
        deployments::list_for_organization,
        deployments::create,
        deployments::get,
        deployments::update,
        deployments::list_endpoints,
        deployments::create_endpoint,
        deployments::update_endpoint,
        orbis::issue_api_key,
        orbis::list_api_keys,
        orbis::revoke_api_key,
        orbis::connection,
        orbis::list_deployments,
        orbis::create_deployment,
        orbis::update_deployment,
        orbis::list_endpoints,
        orbis::create_endpoint,
        orbis::update_endpoint,
        catalog::list_editions,
        catalog::create_edition,
        catalog::get_edition,
        catalog::update_edition,
        catalog::delete_edition,
        catalog::list_plans,
        catalog::create_plan,
        catalog::get_plan,
        catalog::update_plan,
        catalog::delete_plan,
        entitlements::list_entitlements,
        entitlements::create_entitlement,
        entitlements::get_entitlement,
        entitlements::update_entitlement,
        entitlements::delete_entitlement,
        entitlements::list_limits,
        entitlements::create_limit,
        entitlements::get_limit,
        entitlements::update_limit,
        product_keys::generate_key,
        product_keys::get_key,
        product_keys::update_key,
        product_keys::revoke_key,
        product_keys::list_keys_by_product,
        product_keys::list_keys_by_org,
        licenses::create_license,
        licenses::get_license_details,
        licenses::update_license,
        licenses::revoke_license,
        licenses::suspend_license,
        licenses::renew_license,
        licenses::list_licenses_by_product,
        licenses::list_licenses_by_org,
        activations::list_activations_by_license,
        releases::list_channels,
        releases::create_channel,
        releases::list_releases,
        releases::create_release,
        releases::get_release,
        releases::publish_release,
        releases::withdraw_release,
        releases::add_artifact,
        releases::list_artifacts,
        releases::upload_artifact,
        audit::list_recent_audit,
        audit::list_product_audit,
        audit::list_org_audit
    ),
    components(
        schemas(
            Product, ProductStatus, ProductType, CreateProductRequest, UpdateProductRequest,
            Organization, OrganizationStatus, ProductOrganization, ProductOrganizationStatus,
            CreateOrganizationRequest, UpdateOrganizationRequest, AttachProductRequest,
            ProductDeployment, DeploymentStatus, DeploymentVerificationStatus,
            DeploymentEndpoint, EndpointNetworkScope, EndpointStatus, CreateDeploymentRequest,
            UpdateDeploymentRequest, CreateDeploymentEndpointRequest,
            UpdateDeploymentEndpointRequest,
            institution_directory::InstitutionDirectoryQuery,
            institution_directory::OrbisInstitution,
            orbis::GeneratedOrbisApiKey, orbis::OrbisApiKeyInfo, orbis::OrbisConnection,
            User, UserStatus, UserSession, CreateUserRequest, UpdateUserRequest, LoginRequest, LoginResponse, users::UserQuery,
            Department, DepartmentStatus, DepartmentResources, CreateDepartmentRequest, UpdateDepartmentRequest,
            UpdateDepartmentResourcesRequest, Employee, EmploymentType, EmploymentStatus, CreateEmployeeRequest, UpdateEmployeeRequest,
            Role, Permission, OrganizationMembership, MembershipStatus, OrganizationInvitation, InvitationStatus,
            CreateRoleRequest, UpdateRoleRequest, InviteMemberRequest, InviteMemberResponse, rbac::AcceptInvitationRequest,
            company::CreateCompanyRoleRequest,
            ProductEdition, ProductPlan, PlanEntitlement, PlanLimit, CatalogItemStatus,
            CreateEditionRequest, UpdateEditionRequest, CreatePlanRequest, UpdatePlanRequest,
            EntitlementDefinition, LimitDefinition, EntitlementType, DefinitionStatus,
            CreateEntitlementRequest, UpdateEntitlementRequest, CreateLimitRequest, UpdateLimitRequest,
            ProductKey, ProductKeyStatus, GenerateKeyRequest, GeneratedKeyResponse, RevokeKeyRequest,
            UpdateProductKeyRequest, ClaimProductKeyRequest, ClaimProductKeyResponse,
            License, LicenseStatus, RenewalState, LicenseEntitlement, LicenseLimit, LicenseDetails,
            CreateLicenseRequest, UpdateLicenseRequest, GrantEntitlementInput, GrantLimitInput, RevokeLicenseRequest, RenewLicenseRequest,
            Activation, ActivationStatus, ActivateRequest, DeactivateRequest, VerifyOrRefreshRequest, ActivationResponse,
            SigningKey, SigningKeyStatus, SignedEntitlement, EntitlementPayload, EntitlementGrant, LimitGrant, public::PublicKeyResponse,
            ReleaseChannel, ChannelStatus, Release, ReleaseStatus, ReleaseArtifact, ArtifactStatus,
            CreateChannelRequest, CreateReleaseRequest, CreateArtifactRequest, CheckUpdateRequest,
            PublicUpdateCheckResponse, PublicUpdateArtifact, TauriUpdateManifest,
            trials::TrialDevicesResponse, TrialRegistrationResponse,
            TrialDeviceDto, RegisterTrialRequest, RefreshTrialRequest, UpdateTrialStatusRequest,
            UpdateTrialOrganizationRequest,
            TrialChallengeDto,
            AuditEvent, audit::AuditQuery
        )
    ),
    modifiers(&ReleaseSecurityAddon),
    tags(
        (name = "public", description = "Public client activation, verification, and update endpoints"),
        (name = "users", description = "User identity and authentication"),
        (name = "employees", description = "Personnel and department hierarchy"),
        (name = "rbac", description = "Roles, permissions, memberships, and invitations"),
        (name = "products", description = "Product lifecycle management"),
        (name = "organizations", description = "Organization multi-tenancy and assignments"),
        (name = "deployments", description = "Organization deployments and their institution endpoint directory entries"),
        (name = "Orbis organization management", description = "Organization-scoped Orbis deployment endpoint management"),
        (name = "catalog", description = "Product editions and commercial tiers/plans"),
        (name = "entitlements", description = "Capability and limit definitions"),
        (name = "keys", description = "Centrally issued product keys"),
        (name = "licenses", description = "Commercial license grants and lifecycle"),
        (name = "activations", description = "Device seat activations and offline policies"),
        (name = "trials", description = "Centralized Orbis trial device registration and administration"),
        (name = "releases", description = "Release channels, artifacts, and updates"),
        (name = "audit", description = "Immutable audit trails")
    )
)]
pub struct ApiDoc;

struct ReleaseSecurityAddon;

impl utoipa::Modify for ReleaseSecurityAddon {
    fn modify(&self, openapi: &mut utoipa::openapi::OpenApi) {
        use utoipa::openapi::security::{Http, HttpAuthScheme, SecurityScheme};

        openapi
            .components
            .get_or_insert_with(Default::default)
            .add_security_scheme(
                "sessionBearer",
                SecurityScheme::Http(Http::new(HttpAuthScheme::Bearer)),
            );
        openapi
            .components
            .get_or_insert_with(Default::default)
            .add_security_scheme(
                "releaseBearer",
                SecurityScheme::Http(Http::new(HttpAuthScheme::Bearer)),
            );
        openapi
            .components
            .get_or_insert_with(Default::default)
            .add_security_scheme(
                "orbisBearer",
                SecurityScheme::Http(Http::new(HttpAuthScheme::Bearer)),
            );
    }
}
