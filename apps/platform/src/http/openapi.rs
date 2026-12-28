use utoipa::OpenApi;

use crate::application::activations::*;
use crate::application::application_keys::*;
use crate::application::applications::*;
use crate::application::catalog::*;
use crate::application::customers::*;
use crate::application::deployments::*;
use crate::application::editorial::*;
use crate::application::employees::*;
use crate::application::entitlements::*;
use crate::application::licenses::*;
use crate::application::rbac::*;
use crate::application::releases::*;
use crate::application::trials::{
    RefreshTrialRequest, RegisterTrialRequest, TrialChallengeDto, TrialDeviceDto,
    TrialRegistrationResponse, UpdateTrialCustomerRequest, UpdateTrialStatusRequest,
};
use crate::application::users::*;
use crate::domain::activations::*;
use crate::domain::application_keys::*;
use crate::domain::applications::*;
use crate::domain::artifacts::*;
use crate::domain::audit::*;
use crate::domain::catalog::*;
use crate::domain::customers::*;
use crate::domain::deployments::*;
use crate::domain::editorial::*;
use crate::domain::employees::*;
use crate::domain::entitlements::*;
use crate::domain::licenses::*;
use crate::domain::rbac::*;
use crate::domain::releases::*;
use crate::domain::signing::*;
use crate::domain::templates::*;
use crate::domain::users::*;
use crate::http::handlers::*;

#[derive(OpenApi)]
#[openapi(
    info(
        title = "Mulverse Platform API",
        version = "1.0.0",
        description = "Enterprise Centralized Application, Customer, Identity, Employee, License, Entitlement, Activation, and Release Management Platform."
    ),
    paths(
        public::get_active_public_key,
        company::get_organization_overview,
        company::list_departments,
        company::create_department,
        company::update_department,
        company::delete_department,
        company::get_department_resources,
        company::update_department_resources,
        company::list_employees,
        company::create_employee,
        company::get_employee,
        company::update_employee,
        company::delete_employee,
        company::list_roles,
        company::create_role,
        company::update_role,
        company::delete_role,
        company::list_role_permissions,
        company::set_role_permissions,
        company::grant_role_permission,
        company::revoke_role_permission,
        institution_directory::search_orbis_institutions,
        application_keys::claim_key,
        public::public_activate,
        public::public_refresh,
        public::public_deactivate,
        trials::register_trial,
        trials::create_trial_challenge,
        trials::refresh_trial,
        trials::list_trial_devices,
        trials::revoke_trial_device,
        trials::update_trial_device_status,
        trials::update_trial_device_customer,
        public::public_check_updates,
        public::public_check_tauri_updates,
        public::public_download_update_artifact,
        users::list_users,
        users::get_user,
        users::create_user,
        users::update_user,
        users::delete_user,
        users::login_user,
        users::logout_user,
        users::get_current_user,
        users::update_current_user,
        users::list_my_sessions,
        users::revoke_my_session,
        users::setup_mfa,
        users::verify_mfa_setup,
        users::disable_mfa,
        users::verify_mfa_challenge,
        users::google_oauth_url,
        users::google_oauth_callback,
        employees::list_departments,
        employees::create_department,
        employees::update_department,
        employees::list_employees,
        employees::create_employee,
        employees::get_employee,
        employees::update_employee,
        rbac::list_roles,
        rbac::create_permission,
        rbac::delete_permission,
        rbac::create_role,
        rbac::update_role,
        rbac::delete_role,
        rbac::list_permissions,
        rbac::list_members,
        rbac::list_member_roles,
        rbac::assign_member_role,
        rbac::remove_member_role,
        rbac::invite_member,
        rbac::list_invitations,
        rbac::revoke_invitation,
        rbac::accept_invitation,
        applications::list_applications,
        applications::list_application_dashboards,
        applications::get_application_dashboard,
        applications::list_application_instances,
        applications::get_application,
        applications::create_application,
        applications::update_application,
        applications::delete_application,
        customers::list_customers,
        customers::get_customer,
        customers::create_customer,
        customers::update_customer,
        customers::delete_customer,
        customers::attach_application_to_org,
        customers::list_org_applications,
        customers::list_application_customers,
        customers::get_fleet_overview,
        deployments::list_all,
        deployments::list_for_customer,
        deployments::create,
        deployments::get,
        deployments::update,
        deployments::list_endpoints,
        deployments::create_endpoint,
        deployments::update_endpoint,
        service_gateway::issue_api_key,
        service_gateway::list_api_keys,
        service_gateway::revoke_api_key,
        service_gateway::connection,
        service_gateway::list_deployments,
        service_gateway::create_deployment,
        service_gateway::update_deployment,
        service_gateway::list_endpoints,
        service_gateway::create_endpoint,
        service_gateway::update_endpoint,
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
        entitlements::delete_limit,
        application_keys::generate_key,
        application_keys::generate_keys_batch,
        application_keys::get_key,
        application_keys::update_key,
        application_keys::revoke_key,
        application_keys::list_keys_by_application,
        application_keys::list_keys_by_customer,
        licenses::create_license,
        licenses::get_license_details,
        licenses::update_license,
        licenses::revoke_license,
        licenses::suspend_license,
        licenses::reactivate_license,
        licenses::renew_license,
        licenses::list_licenses_by_application,
        licenses::list_licenses_by_customer,
        activations::list_activations_by_license,
        activations::deactivate_activation,
        releases::list_channels,
        releases::create_channel,
        releases::list_releases,
        releases::create_release,
        releases::get_release,
        releases::publish_release,
        releases::withdraw_release,
        releases::restore_release,
        releases::add_artifact,
        releases::list_artifacts,
        audit::list_recent_audit,
        audit::list_application_audit,
        audit::list_org_audit,
        editorial::list_public_categories,
        editorial::list_public_tags,
        editorial::list_public_posts,
        editorial::list_public_posts_paginated,
        editorial::get_public_post,
        editorial::list_public_press_assets,
        editorial::list_public_jobs,
        editorial::get_public_job,
        editorial::submit_public_job_application,
        editorial::submit_public_contact_inquiry,
        editorial::get_editorial_overview,
        editorial::admin_list_categories,
        editorial::admin_create_category,
        editorial::admin_list_tags,
        editorial::admin_create_tag,
        editorial::admin_list_posts,
        editorial::admin_create_post,
        editorial::admin_get_post,
        editorial::admin_update_post,
        editorial::admin_delete_post,
        editorial::admin_list_post_revisions,
        editorial::admin_list_media_assets,
        editorial::admin_presign_media_upload,
        editorial::admin_create_media_asset,
        editorial::admin_update_media_asset,
        editorial::admin_delete_media_asset,
        editorial::admin_list_jobs,
        editorial::admin_create_job,
        editorial::admin_update_job,
        editorial::admin_delete_job,
        editorial::admin_list_job_applications,
        editorial::admin_update_job_application,
        editorial::admin_list_inquiries,
        editorial::admin_update_inquiry,
        templates::admin_list_templates,
        templates::admin_create_template,
        templates::admin_get_template,
        templates::admin_update_template,
        templates::admin_delete_template,
        templates::admin_publish_template,
        templates::admin_archive_template,
        templates::admin_restore_template,
        templates::admin_set_default_template,
        templates::admin_list_template_versions,
        templates::admin_restore_template_version
    ),
    components(
        schemas(
            Application, ApplicationDashboard, ApplicationInstanceSummary, ApplicationMetrics, ApplicationStatus, ApplicationType, CreateApplicationRequest, UpdateApplicationRequest,
            Customer, CustomerStatus, ApplicationCustomer, ApplicationCustomerStatus,
            CreateCustomerRequest, UpdateCustomerRequest, AttachApplicationRequest,
            ApplicationDeployment, DeploymentStatus, DeploymentVerificationStatus,
            DeploymentEndpoint, EndpointNetworkScope, EndpointStatus, CreateDeploymentRequest,
            UpdateDeploymentRequest, CreateDeploymentEndpointRequest,
            UpdateDeploymentEndpointRequest,
            institution_directory::InstitutionDirectoryQuery,
            institution_directory::OrbisInstitution,
            service_gateway::IssueServiceApiKeyPayload, service_gateway::ServiceKeyEntitlementDto,
            service_gateway::GeneratedServiceApiKey, service_gateway::ServiceApiKeyInfo, service_gateway::ServiceConnection,
            User, UserStatus, UserSession, CreateUserRequest, UpdateUserRequest, LoginRequest, LoginResponse,
            MfaSetupResponse, MfaCodeRequest, MfaChallengeRequest, GoogleOAuthUrlResponse, GoogleOAuthCallbackRequest,
            users::UserQuery, users::GoogleOAuthUrlQuery,
            Department, DepartmentStatus, DepartmentResources, CreateDepartmentRequest, UpdateDepartmentRequest,
            UpdateDepartmentResourcesRequest, Employee, EmploymentType, EmploymentStatus, CreateEmployeeRequest, UpdateEmployeeRequest,
            Role, Permission, CustomerMembership, MembershipStatus, CustomerInvitation, InvitationStatus,
            CreateRoleRequest, UpdateRoleRequest, CreatePermissionRequest, SetRolePermissionsRequest, InviteMemberRequest, InviteMemberResponse,
            AssignMemberRoleRequest, rbac::AcceptInvitationRequest,
            company::CreateCompanyRoleRequest,
            company::OrganizationOverview,
            ApplicationEdition, ApplicationPlan, PlanEntitlement, PlanLimit, CatalogItemStatus,
            CreateEditionRequest, UpdateEditionRequest, CreatePlanRequest, UpdatePlanRequest,
            EntitlementDefinition, LimitDefinition, EntitlementType, DefinitionStatus,
            CreateEntitlementRequest, UpdateEntitlementRequest, CreateLimitRequest, UpdateLimitRequest,
            ApplicationKey, ApplicationKeyStatus, GenerateKeyRequest, GenerateKeysBatchRequest, GeneratedKeyResponse, RevokeKeyRequest,
            UpdateApplicationKeyRequest, ClaimApplicationKeyRequest, ClaimApplicationKeyResponse,
            License, LicenseStatus, RenewalState, LicenseEntitlement, LicenseLimit, LicenseDetails,
            CreateLicenseRequest, UpdateLicenseRequest, GrantEntitlementInput, GrantLimitInput, RevokeLicenseRequest, RenewLicenseRequest,
            Activation, ActivationStatus, ActivateRequest, DeactivateRequest, VerifyOrRefreshRequest, ActivationResponse,
            SigningKey, SigningKeyStatus, SignedEntitlement, EntitlementPayload, EntitlementGrant, LimitGrant, public::PublicKeyResponse,
            ReleaseChannel, ChannelStatus, Release, ReleaseStatus, ReleaseArtifact, ArtifactStatus,
            CreateChannelRequest, CreateReleaseRequest, CreateArtifactRequest, CheckUpdateRequest,
            PublicUpdateCheckResponse, PublicUpdateArtifact, TauriUpdateManifest,
            trials::TrialDevicesResponse, TrialRegistrationResponse,
            TrialDeviceDto, RegisterTrialRequest, RefreshTrialRequest, UpdateTrialStatusRequest,
            UpdateTrialCustomerRequest,
            TrialChallengeDto,
            AuditEvent, audit::AuditQuery,
            customers::FleetOverviewResponse,
            customers::FleetSummary,
            customers::FleetApplicationSummary,
            customers::FleetInstallationItem,
            customers::FleetCustomerItem,
            MediaCategory, MediaTag, MediaAsset, EditorialPost, EditorialPostSummary, PaginatedEditorialPostsResponse, EditorialPostRevision,
            crate::http::handlers::editorial::PresignMediaUploadRequest,
            crate::infrastructure::storage::PresignedUpload,
            JobPosting, JobApplication, ContactInquiry, EditorialOverviewDto,
            CreateCategoryRequest, CreateTagRequest, CreateMediaAssetRequest, UpdateMediaAssetRequest,
            CreateEditorialPostRequest, UpdateEditorialPostRequest,
            CreateJobPostingRequest, UpdateJobPostingRequest,
            SubmitJobApplicationRequest, UpdateJobApplicationRequest,
            SubmitContactInquiryRequest, UpdateContactInquiryRequest,
            DesignTemplate, DesignTemplateVersion, CreateDesignTemplateRequest, UpdateDesignTemplateRequest
        )
    ),
    modifiers(&ReleaseSecurityAddon),
    tags(
        (name = "public", description = "Public client activation, verification, and update endpoints"),
        (name = "users", description = "User identity and authentication"),
        (name = "employees", description = "Personnel and department hierarchy"),
        (name = "rbac", description = "Roles, permissions, memberships, and invitations"),
        (name = "applications", description = "Application lifecycle management"),
        (name = "customers", description = "Customer multi-tenancy and assignments"),
        (name = "deployments", description = "Customer deployments and their institution endpoint directory entries"),
        (name = "Orbis customer management", description = "Customer-scoped Orbis deployment endpoint management"),
        (name = "catalog", description = "Application editions and commercial tiers/plans"),
        (name = "entitlements", description = "Capability and limit definitions"),
        (name = "keys", description = "Centrally issued application keys"),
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
