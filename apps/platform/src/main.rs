use std::sync::Arc;

use mulverse_platform::config::AppConfig;
use mulverse_platform::http;
use mulverse_platform::infrastructure::database;
use mulverse_platform::infrastructure::security::SupplierSecretVault;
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

    let config = AppConfig::from_env_or_local_dotenv();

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
    let commerce_repo = Arc::new(database::commerce_repo::PgCommerceRepository::new(
        db_pool.clone(),
    ));
    let commerce_vault = Arc::new(
        SupplierSecretVault::from_config(&config)
            .expect("Invalid MULVERSE_COMMERCE_ENCRYPTION_KEY configuration"),
    );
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
    let orbis_api_key_repo = Arc::new(database::orbis_api_keys_repo::PgOrbisApiKeyRepository::new(
        db_pool.clone(),
    ));
    let orbis_api_key_service = Arc::new(
        mulverse_platform::application::orbis_api_keys::OrbisApiKeyService::new(
            orbis_api_key_repo,
            org_repo.clone(),
            application_repo.clone(),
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
    let commerce_service = Arc::new(
        mulverse_platform::application::commerce::CommerceService::new(
            commerce_repo.clone(),
            audit_repo.clone(),
            commerce_vault.clone(),
        ),
    );
    let supplier_sync_service = Arc::new(
        mulverse_platform::application::commerce_sync::SupplierSyncService::new(
            commerce_repo.clone(),
            audit_repo.clone(),
            commerce_vault.clone(),
            config.commerce_allow_loopback_suppliers,
        ),
    );
    let commerce_pricing_engine = Arc::new(
        mulverse_platform::application::commerce_pricing::CommercePricingEngine::new(
            commerce_repo.clone(),
            audit_repo.clone(),
        ),
    );
    let commerce_catalog_service = Arc::new(
        mulverse_platform::application::commerce_catalog::CommerceCatalogService::new(
            commerce_repo,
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

    // HTTP
    let app_state = http::state::AppState {
        application_service,
        org_service,
        user_service,
        employee_service,
        rbac_service,
        catalog_service,
        commerce_service,
        supplier_sync_service: supplier_sync_service.clone(),
        commerce_pricing_engine,
        commerce_catalog_service,
        deployment_service,
        orbis_api_key_service,
        entitlement_service,
        application_key_service,
        license_service,
        activation_service,
        release_service,
        trial_service,
        audit_service,
        signing_service,
        storage_service,
        release_api_token: config.release_api_token,
        public_base_url: config.public_base_url,
        google_client_id: config.google_client_id,
        google_client_secret: config.google_client_secret,
        google_redirect_uri: config.google_redirect_uri,
        auth_challenge_secret: config.auth_challenge_secret,
        commerce_require_mfa: config.commerce_require_mfa,
        admin_loopback_only: config.admin_loopback_only,
        allowed_origins: config.allowed_origins,
        commerce_sync_enabled: config.commerce_sync_enabled,
    };

    if config.commerce_sync_enabled && commerce_vault.is_configured() {
        tracing::info!(
            tick_secs = config.commerce_sync_tick_secs,
            "Starting periodic Commerce supplier sync scheduler"
        );
        let _sync_handle =
            mulverse_platform::application::commerce_sync::spawn_periodic_sync_scheduler(
                supplier_sync_service,
                config.commerce_sync_tick_secs,
            );
    } else if config.commerce_sync_enabled {
        tracing::info!(
            "Commerce periodic sync scheduler skipped because MULVERSE_COMMERCE_ENCRYPTION_KEY is not configured"
        );
    }

    let app = http::routes::build_router(app_state);

    let bind_addr = format!("{}:{}", config.host, config.port);
    let listener = tokio::net::TcpListener::bind(&bind_addr)
        .await
        .expect("Failed to bind TCP listener");

    tracing::info!("Mulverse Platform listening on {}", bind_addr);

    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
    )
    .await
    .expect("Server error");
}
