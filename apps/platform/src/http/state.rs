use std::sync::Arc;

use crate::application::activations::ActivationService;
use crate::application::application_keys::ApplicationKeyService;
use crate::application::applications::ApplicationService;
use crate::application::audit::AuditService;
use crate::application::catalog::CatalogService;
use crate::application::customers::CustomerService;
use crate::application::deployments::DeploymentService;
use crate::application::editorial::EditorialService;
use crate::application::employees::EmployeeService;
use crate::application::entitlements::EntitlementService;
use crate::application::licenses::LicenseService;
use crate::application::rbac::RbacService;
use crate::application::releases::ReleaseService;
use crate::application::service_api_keys::ServiceApiKeyService;
use crate::application::templates::TemplateService;
use crate::application::trials::TrialService;
use crate::application::users::UserService;
use crate::domain::signing::SigningService;
use crate::infrastructure::dns::cloudflare::CloudflareDnsClient;
use crate::infrastructure::storage::StorageService;

#[derive(Clone)]
pub struct AppState {
    pub application_service: Arc<ApplicationService>,
    pub org_service: Arc<CustomerService>,
    pub user_service: Arc<UserService>,
    pub employee_service: Arc<EmployeeService>,
    pub rbac_service: Arc<RbacService>,
    pub catalog_service: Arc<CatalogService>,
    pub deployment_service: Arc<DeploymentService>,
    pub service_api_key_service: Arc<ServiceApiKeyService>,
    pub entitlement_service: Arc<EntitlementService>,
    pub application_key_service: Arc<ApplicationKeyService>,
    pub license_service: Arc<LicenseService>,
    pub activation_service: Arc<ActivationService>,
    pub release_service: Arc<ReleaseService>,
    pub trial_service: Arc<TrialService>,
    pub audit_service: Arc<AuditService>,
    pub editorial_service: Arc<EditorialService>,
    pub template_service: Arc<TemplateService>,
    pub signing_service: Arc<dyn SigningService>,
    pub storage_service: Arc<dyn StorageService>,
    pub cloudflare_dns: Option<Arc<CloudflareDnsClient>>,
    pub orbis_lan_base_domain: String,
    pub release_api_token: Option<String>,
    pub public_base_url: String,
    pub google_client_id: Option<String>,
    pub google_client_secret: Option<String>,
    pub google_redirect_uri: Option<String>,
    pub auth_challenge_secret: String,
}
