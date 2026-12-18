use std::sync::Arc;

use mulverse_platform::config::AppConfig;
use mulverse_platform::http;
use mulverse_platform::infrastructure::database;
use mulverse_platform::infrastructure::signing::Ed25519SigningService;
use mulverse_platform::infrastructure::storage::{
    LocalStorageService, R2StorageService, StorageService,
};

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "mulverse_platform=debug,tower_http=debug".into()),
        )
        .init();

    let config = AppConfig::from_env();

    tracing::info!(
        "Initializing Mulverse Platform v{}",
        env!("CARGO_PKG_VERSION")
    );

    // Database
    let db_pool = database::init_pool(&config.database_url)
        .await
        .expect("Failed to initialize database pool");

    database::migrations::run(&db_pool)
        .await
        .expect("Failed to run database migrations");

    tracing::info!("Database initialized and migrations applied");

    let storage_service: Arc<dyn StorageService> = match config.artifact_storage_provider.as_str() {
        "local" => Arc::new(
            LocalStorageService::new(&config.artifact_storage_dir)
                .await
                .expect("Failed to initialize local artifact storage"),
        ),
        "r2" => {
            let account_id = config
                .cloudflare_account_id
                .as_deref()
                .expect("CLOUDFLARE_ACCOUNT_ID must be set when R2 storage is enabled");
            let bucket = config
                .cloudflare_r2_bucket
                .as_deref()
                .expect("CLOUDFLARE_R2_BUCKET must be set when R2 storage is enabled");
            let access_key_id = config
                .cloudflare_r2_access_key_id
                .as_deref()
                .expect("CLOUDFLARE_R2_ACCESS_KEY_ID must be set when R2 storage is enabled");
            let secret_access_key = config
                .cloudflare_r2_secret_access_key
                .as_deref()
                .expect("CLOUDFLARE_R2_SECRET_ACCESS_KEY must be set when R2 storage is enabled");
            Arc::new(
                R2StorageService::new(
                    account_id,
                    bucket,
                    access_key_id,
                    secret_access_key,
                    &config.cloudflare_r2_public_base_url,
                    &config.artifact_staging_dir,
                    &config.artifact_storage_dir,
                )
                .await
                .expect("Failed to initialize Cloudflare R2 artifact storage"),
            )
        }
        provider => panic!(
            "Unsupported MULVERSE_ARTIFACT_STORAGE_PROVIDER value: {provider}; expected local or r2"
        ),
    };

    // Signing service
    let signing_service = Arc::new(
        Ed25519SigningService::new(db_pool.clone())
            .await
            .expect("Failed to initialize signing service"),
    );

    // Repositories
    let application_repo = Arc::new(database::applications_repo::PgApplicationRepository::new(
        db_pool.clone(),
    ));
    let org_repo = Arc::new(database::customers_repo::PgCustomerRepository::new(
        db_pool.clone(),
    ));
    let catalog_repo = Arc::new(database::catalog_repo::PgCatalogRepository::new(
        db_pool.clone(),
    ));
    let entitlement_repo = Arc::new(database::entitlements_repo::PgEntitlementRepository::new(
        db_pool.clone(),
    ));
    let application_key_repo =
        Arc::new(database::application_keys_repo::PgApplicationKeyRepository::new(db_pool.clone()));
    let license_repo = Arc::new(database::licenses_repo::PgLicenseRepository::new(
        db_pool.clone(),
    ));
    let activation_repo = Arc::new(database::activations_repo::PgActivationRepository::new(
        db_pool.clone(),
    ));
    let release_repo = Arc::new(database::releases_repo::PgReleaseRepository::new(
        db_pool.clone(),
    ));
    let artifact_repo = Arc::new(database::artifacts_repo::PgArtifactRepository::new(
        db_pool.clone(),
    ));
    let audit_repo = Arc::new(database::audit_repo::PgAuditRepository::new(
        db_pool.clone(),
    ));
    let deployment_repo = Arc::new(database::deployments_repo::PgDeploymentRepository::new(
        db_pool.clone(),
    ));
    let user_repo = Arc::new(database::users_repo::PgUserRepository::new(db_pool.clone()));
    let dept_repo = Arc::new(database::employees_repo::PgDepartmentRepository::new(
        db_pool.clone(),
    ));
    let employee_repo = Arc::new(database::employees_repo::PgEmployeeRepository::new(
        db_pool.clone(),
    ));
    let rbac_repo = Arc::new(database::rbac_repo::PgRbacRepository::new(db_pool.clone()));

    // Application services
    let application_service = Arc::new(
        mulverse_platform::application::applications::ApplicationService::new(
            application_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let org_service = Arc::new(
        mulverse_platform::application::customers::CustomerService::new(
            org_repo.clone(),
            application_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let deployment_service = Arc::new(
        mulverse_platform::application::deployments::DeploymentService::new(
            deployment_repo,
            org_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let service_api_key_repo =
        Arc::new(database::service_api_keys_repo::PgServiceApiKeyRepository::new(db_pool.clone()));
    let service_api_key_service = Arc::new(
        mulverse_platform::application::service_api_keys::ServiceApiKeyService::new(
            service_api_key_repo,
            org_repo.clone(),
            application_repo.clone(),
            license_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let user_service = Arc::new(mulverse_platform::application::users::UserService::new(
        user_repo.clone(),
        audit_repo.clone(),
    ));
    let employee_service = Arc::new(
        mulverse_platform::application::employees::EmployeeService::new(
            dept_repo.clone(),
            employee_repo.clone(),
            org_repo.clone(),
            user_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let rbac_service = Arc::new(mulverse_platform::application::rbac::RbacService::new(
        rbac_repo.clone(),
        audit_repo.clone(),
    ));
    let catalog_service = Arc::new(
        mulverse_platform::application::catalog::CatalogService::new(
            catalog_repo.clone(),
            entitlement_repo.clone(),
            application_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let entitlement_service = Arc::new(
        mulverse_platform::application::entitlements::EntitlementService::new(
            entitlement_repo.clone(),
            application_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let license_service = Arc::new(
        mulverse_platform::application::licenses::LicenseService::new(
            license_repo.clone(),
            catalog_repo.clone(),
            application_repo.clone(),
            org_repo.clone(),
            application_key_repo.clone(),
            entitlement_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let application_key_service = Arc::new(
        mulverse_platform::application::application_keys::ApplicationKeyService::new(
            application_key_repo.clone(),
            application_repo.clone(),
            org_repo.clone(),
            org_service.clone(),
            catalog_repo.clone(),
            audit_repo.clone(),
            license_service.clone(),
        ),
    );
    let activation_service = Arc::new(
        mulverse_platform::application::activations::ActivationService::new(
            activation_repo.clone(),
            license_repo.clone(),
            application_key_repo.clone(),
            catalog_repo.clone(),
            signing_service.clone(),
            audit_repo.clone(),
        ),
    );
    let release_service = Arc::new(
        mulverse_platform::application::releases::ReleaseService::new(
            release_repo.clone(),
            artifact_repo.clone(),
            application_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let audit_service = Arc::new(mulverse_platform::application::audit::AuditService::new(
        audit_repo.clone(),
    ));
    let trial_service = Arc::new(mulverse_platform::application::trials::TrialService::new(
        db_pool.clone(),
        signing_service.clone(),
    ));

    let cloudflare_dns =
        mulverse_platform::infrastructure::dns::cloudflare::CloudflareDnsClient::from_optional(
            config.cloudflare_api_token.clone(),
            config.cloudflare_zone_id.clone(),
            Some(config.orbis_lan_base_domain.clone()),
        )
        .map(Arc::new);

    // HTTP
    let app_state = http::state::AppState {
        application_service,
        org_service,
        user_service,
        employee_service,
        rbac_service,
        catalog_service,
        deployment_service,
        service_api_key_service,
        entitlement_service,
        application_key_service,
        license_service,
        activation_service,
        release_service,
        trial_service,
        audit_service,
        signing_service,
        storage_service,
        cloudflare_dns,
        orbis_lan_base_domain: config.orbis_lan_base_domain,
        release_api_token: config.release_api_token,
        public_base_url: config.public_base_url,
        google_client_id: config.google_client_id,
        google_client_secret: config.google_client_secret,
        google_redirect_uri: config.google_redirect_uri,
        auth_challenge_secret: config.auth_challenge_secret,
    };

    let app = http::routes::build_router(app_state);

    let bind_addr = format!("{}:{}", config.host, config.port);
    let listener = tokio::net::TcpListener::bind(&bind_addr)
        .await
        .expect("Failed to bind TCP listener");

    tracing::info!("Mulverse Platform listening on {}", bind_addr);

    axum::serve(listener, app).await.expect("Server error");
}
