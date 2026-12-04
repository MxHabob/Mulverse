use std::sync::Arc;

use crate::application::activations::ActivationService;
use crate::application::application_keys::ApplicationKeyService;
use crate::application::applications::ApplicationService;
use crate::application::audit::AuditService;
use crate::application::catalog::CatalogService;
use crate::application::commerce::CommerceService;
use crate::application::commerce_catalog::CommerceCatalogService;
use crate::application::commerce_pricing::CommercePricingEngine;
use crate::application::commerce_sync::SupplierSyncService;
use crate::application::customers::CustomerService;
use crate::application::deployments::DeploymentService;
use crate::application::employees::EmployeeService;
use crate::application::entitlements::EntitlementService;
use crate::application::licenses::LicenseService;
use crate::application::orbis_api_keys::OrbisApiKeyService;
use crate::application::rbac::RbacService;
use crate::application::releases::ReleaseService;
use crate::application::trials::TrialService;
use crate::application::users::UserService;
use crate::domain::signing::SigningService;
use crate::infrastructure::storage::StorageService;

#[derive(Clone)]
pub struct AppState {
    pub application_service: Arc<ApplicationService>,
    pub org_service: Arc<CustomerService>,
    pub user_service: Arc<UserService>,
    pub employee_service: Arc<EmployeeService>,
    pub rbac_service: Arc<RbacService>,
    pub catalog_service: Arc<CatalogService>,
    pub commerce_service: Arc<CommerceService>,
    pub supplier_sync_service: Arc<SupplierSyncService>,
    pub commerce_pricing_engine: Arc<CommercePricingEngine>,
    pub commerce_catalog_service: Arc<CommerceCatalogService>,
    pub deployment_service: Arc<DeploymentService>,
    pub orbis_api_key_service: Arc<OrbisApiKeyService>,
    pub entitlement_service: Arc<EntitlementService>,
    pub application_key_service: Arc<ApplicationKeyService>,
    pub license_service: Arc<LicenseService>,
    pub activation_service: Arc<ActivationService>,
    pub release_service: Arc<ReleaseService>,
    pub trial_service: Arc<TrialService>,
    pub audit_service: Arc<AuditService>,
    pub signing_service: Arc<dyn SigningService>,
    pub storage_service: Arc<dyn StorageService>,
    pub release_api_token: Option<String>,
    pub public_base_url: String,
    pub google_client_id: Option<String>,
    pub google_client_secret: Option<String>,
    pub google_redirect_uri: Option<String>,
    pub auth_challenge_secret: String,
    pub commerce_require_mfa: bool,
    pub admin_loopback_only: bool,
    pub allowed_origins: Vec<String>,
    pub commerce_sync_enabled: bool,
}
