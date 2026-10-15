use std::sync::Arc;

use crate::application::activations::ActivationService;
use crate::application::audit::AuditService;
use crate::application::catalog::CatalogService;
use crate::application::deployments::DeploymentService;
use crate::application::employees::EmployeeService;
use crate::application::entitlements::EntitlementService;
use crate::application::licenses::LicenseService;
use crate::application::organizations::OrganizationService;
use crate::application::orbis_api_keys::OrbisApiKeyService;
use crate::application::product_keys::ProductKeyService;
use crate::application::products::ProductService;
use crate::application::rbac::RbacService;
use crate::application::releases::ReleaseService;
use crate::application::trials::TrialService;
use crate::application::users::UserService;
use crate::domain::signing::SigningService;
use crate::infrastructure::storage::StorageService;

#[derive(Clone)]
pub struct AppState {
    pub product_service: Arc<ProductService>,
    pub org_service: Arc<OrganizationService>,
    pub user_service: Arc<UserService>,
    pub employee_service: Arc<EmployeeService>,
    pub rbac_service: Arc<RbacService>,
    pub catalog_service: Arc<CatalogService>,
    pub deployment_service: Arc<DeploymentService>,
    pub orbis_api_key_service: Arc<OrbisApiKeyService>,
    pub entitlement_service: Arc<EntitlementService>,
    pub product_key_service: Arc<ProductKeyService>,
    pub license_service: Arc<LicenseService>,
    pub activation_service: Arc<ActivationService>,
    pub release_service: Arc<ReleaseService>,
    pub trial_service: Arc<TrialService>,
    pub audit_service: Arc<AuditService>,
    pub signing_service: Arc<dyn SigningService>,
    pub storage_service: Arc<dyn StorageService>,
    pub release_api_token: Option<String>,
    pub public_base_url: String,
}
