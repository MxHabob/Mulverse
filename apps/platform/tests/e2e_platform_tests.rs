use mulverse_platform::application::activations::{ActivateRequest, ActivationService};
use mulverse_platform::application::audit::AuditService;
use mulverse_platform::application::catalog::{
    CatalogService, CreateEditionRequest, CreatePlanRequest, UpdatePlanRequest,
};
use mulverse_platform::application::entitlements::{
    CreateEntitlementRequest, CreateLimitRequest, EntitlementService,
};
use mulverse_platform::application::licenses::{
    CreateLicenseRequest, GrantEntitlementInput, GrantLimitInput, LicenseService,
    UpdateLicenseRequest,
};
use mulverse_platform::application::organizations::{
    AttachProductRequest, CreateOrganizationRequest, OrganizationService, UpdateOrganizationRequest,
};
use mulverse_platform::application::product_keys::{
    ClaimProductKeyRequest, GenerateKeyRequest, ProductKeyService,
};
use mulverse_platform::application::products::{CreateProductRequest, ProductService};
use mulverse_platform::application::releases::{
    CheckUpdateRequest, CreateArtifactRequest, CreateChannelRequest, CreateReleaseRequest,
    ReleaseService,
};
use mulverse_platform::domain::catalog::{PlanEntitlement, PlanLimit};
use mulverse_platform::domain::entitlements::EntitlementType;
use mulverse_platform::domain::organizations::OrganizationProfile;
use mulverse_platform::domain::products::ProductType;
use mulverse_platform::domain::signing::SigningService;
use mulverse_platform::infrastructure::database;
use mulverse_platform::infrastructure::signing::Ed25519SigningService;
use sea_orm::{ConnectOptions, ConnectionTrait, Database, DatabaseConnection, Statement};
use std::sync::Arc;
use uuid::Uuid;

async fn test_pool() -> DatabaseConnection {
    let database_url = std::env::var("MULVERSE_TEST_DATABASE_URL")
        .expect("MULVERSE_TEST_DATABASE_URL must be set to run platform tests");
    let mut options = ConnectOptions::new(database_url.clone());
    options.max_connections(1);
    let admin_pool = Database::connect(options)
        .await
        .expect("Failed to connect to the PostgreSQL test database");
    let schema = format!("mulverse_test_{}", uuid::Uuid::new_v4().simple());
    let create_schema = format!("CREATE SCHEMA {schema}");
    admin_pool
        .execute(Statement::from_string(
            sea_orm::DatabaseBackend::Postgres,
            create_schema,
        ))
        .await
        .expect("Failed to create an isolated test schema");
    let separator = if database_url.contains('?') { '&' } else { '?' };
    let schema_url = format!("{database_url}{separator}options=-c%20search_path%3D{schema}");
    let mut options = ConnectOptions::new(schema_url);
    options.max_connections(1);
    let pool = Database::connect(options)
        .await
        .expect("Failed to connect to the isolated PostgreSQL test schema");
    drop(admin_pool);
    pool
}

async fn setup_test_context() -> (
    Arc<ProductService>,
    Arc<OrganizationService>,
    Arc<CatalogService>,
    Arc<EntitlementService>,
    Arc<ProductKeyService>,
    Arc<LicenseService>,
    Arc<ActivationService>,
    Arc<ReleaseService>,
    Arc<AuditService>,
    Arc<Ed25519SigningService>,
) {
    let pool = test_pool().await;

    database::migrations::run(&pool)
        .await
        .expect("Failed to run migrations");

    let signing_service = Arc::new(
        Ed25519SigningService::new(pool.clone())
            .await
            .expect("Failed to init signing service"),
    );

    let product_repo = Arc::new(database::products_repo::PgProductRepository::new(
        pool.clone(),
    ));
    let org_repo = Arc::new(database::organizations_repo::PgOrganizationRepository::new(
        pool.clone(),
    ));
    let catalog_repo = Arc::new(database::catalog_repo::PgCatalogRepository::new(
        pool.clone(),
    ));
    let entitlement_repo = Arc::new(database::entitlements_repo::PgEntitlementRepository::new(
        pool.clone(),
    ));
    let product_key_repo = Arc::new(database::product_keys_repo::PgProductKeyRepository::new(
        pool.clone(),
    ));
    let license_repo = Arc::new(database::licenses_repo::PgLicenseRepository::new(
        pool.clone(),
    ));
    let activation_repo = Arc::new(database::activations_repo::PgActivationRepository::new(
        pool.clone(),
    ));
    let release_repo = Arc::new(database::releases_repo::PgReleaseRepository::new(
        pool.clone(),
    ));
    let artifact_repo = Arc::new(database::artifacts_repo::PgArtifactRepository::new(
        pool.clone(),
    ));
    let audit_repo = Arc::new(database::audit_repo::PgAuditRepository::new(pool.clone()));

    let product_service = Arc::new(ProductService::new(
        product_repo.clone(),
        audit_repo.clone(),
    ));
    let org_service = Arc::new(OrganizationService::new(
        org_repo.clone(),
        product_repo.clone(),
        audit_repo.clone(),
    ));
    let catalog_service = Arc::new(CatalogService::new(
        catalog_repo.clone(),
        entitlement_repo.clone(),
        product_repo.clone(),
        audit_repo.clone(),
    ));
    let entitlement_service = Arc::new(EntitlementService::new(
        entitlement_repo.clone(),
        product_repo.clone(),
        audit_repo.clone(),
    ));
    let license_service = Arc::new(LicenseService::new(
        license_repo.clone(),
        catalog_repo.clone(),
        product_repo.clone(),
        org_repo.clone(),
        product_key_repo.clone(),
        entitlement_repo.clone(),
        audit_repo.clone(),
    ));
    let product_key_service = Arc::new(ProductKeyService::new(
        product_key_repo.clone(),
        product_repo.clone(),
        org_repo.clone(),
        org_service.clone(),
        catalog_repo.clone(),
        audit_repo.clone(),
        license_service.clone(),
    ));
    let activation_service = Arc::new(ActivationService::new(
        activation_repo.clone(),
        license_repo.clone(),
        product_key_repo.clone(),
        catalog_repo.clone(),
        signing_service.clone(),
        audit_repo.clone(),
    ));
    let release_service = Arc::new(ReleaseService::new(
        release_repo.clone(),
        artifact_repo.clone(),
        product_repo.clone(),
        audit_repo.clone(),
    ));
    let audit_service = Arc::new(AuditService::new(audit_repo.clone()));

    (
        product_service,
        org_service,
        catalog_service,
        entitlement_service,
        product_key_service,
        license_service,
        activation_service,
        release_service,
        audit_service,
        signing_service,
    )
}

#[tokio::test]
async fn test_full_commercial_lifecycle_and_cryptographic_verification() {
    let (
        product_service,
        org_service,
        catalog_service,
        entitlement_service,
        product_key_service,
        license_service,
        activation_service,
        _release_service,
        audit_service,
        signing_service,
    ) = setup_test_context().await;

    // 1. Create Product
    let product = product_service
        .create_product(CreateProductRequest {
            stable_key: "ORBIS_LIFECYCLE_TEST".to_string(),
            name: "Orbis Desktop".to_string(),
            slug: "orbis-desktop".to_string(),
            description: Some("School & University Management System".to_string()),
            product_type: ProductType::DesktopApplication,
        })
        .await
        .expect("Failed to create product");

    assert_eq!(product.stable_key, "ORBIS_LIFECYCLE_TEST");

    // 2. Create Organization
    let org = org_service
        .create_organization(CreateOrganizationRequest {
            name: "Acme Academy".to_string(),
            slug: "acme-academy".to_string(),
            profile: None,
        })
        .await
        .expect("Failed to create organization");

    assert_eq!(org.slug, "acme-academy");

    let updated_org = org_service
        .update_organization(
            org.id,
            UpdateOrganizationRequest {
                name: None,
                slug: Some("acme-academy-updated".to_string()),
                status: None,
                profile: None,
            },
        )
        .await
        .expect("Failed to update organization slug");
    assert_eq!(updated_org.slug, "acme-academy-updated");

    // 3. Attach Product to Organization
    let po = org_service
        .attach_product(
            org.id,
            AttachProductRequest {
                product_id: product.id,
                environment: Some("production".to_string()),
            },
        )
        .await
        .expect("Failed to attach product");

    assert_eq!(po.product_id, product.id);

    // 4. Create Catalog (Edition + Plan)
    let edition = catalog_service
        .create_edition(
            product.id,
            CreateEditionRequest {
                stable_key: "SCHOOL".to_string(),
                name: "School Edition".to_string(),
                description: Some("For K-12 schools".to_string()),
                display_order: Some(1),
            },
        )
        .await
        .expect("Failed to create edition");

    let plan = catalog_service
        .create_plan(
            product.id,
            CreatePlanRequest {
                edition_id: edition.id,
                stable_key: "PRO".to_string(),
                name: "Professional".to_string(),
                description: Some("Full features".to_string()),
                display_order: Some(1),
                entitlements: Vec::new(),
                limits: Vec::new(),
            },
        )
        .await
        .expect("Failed to create plan");

    // 5. Create Entitlements and Limits definitions
    let ent_students = entitlement_service
        .create_entitlement(
            product.id,
            CreateEntitlementRequest {
                stable_key: "students".to_string(),
                name: "Student Management".to_string(),
                description: Some("Manage student rosters".to_string()),
                entitlement_type: EntitlementType::Boolean,
            },
        )
        .await
        .expect("Failed to create entitlement");

    let ent_ai = entitlement_service
        .create_entitlement(
            product.id,
            CreateEntitlementRequest {
                stable_key: "ai_grading".to_string(),
                name: "AI Grading Assistant".to_string(),
                description: Some("AI assistant for homework".to_string()),
                entitlement_type: EntitlementType::Boolean,
            },
        )
        .await
        .expect("Failed to create AI entitlement");

    let limit_students = entitlement_service
        .create_limit(
            product.id,
            CreateLimitRequest {
                stable_key: "students.max".to_string(),
                name: "Maximum Students".to_string(),
                description: Some("Cap on enrolled students".to_string()),
                unit: Some("students".to_string()),
            },
        )
        .await
        .expect("Failed to create limit");
    let limit_devices = entitlement_service
        .create_limit(
            product.id,
            CreateLimitRequest {
                stable_key: "devices.max".to_string(),
                name: "Maximum Devices".to_string(),
                description: Some("Maximum concurrently activated devices".to_string()),
                unit: Some("devices".to_string()),
            },
        )
        .await
        .expect("Failed to create device limit");

    catalog_service
        .update_plan(
            plan.id,
            UpdatePlanRequest {
                name: None,
                description: None,
                status: None,
                display_order: None,
                entitlements: Some(vec![
                    PlanEntitlement {
                        entitlement_definition_id: ent_students.id,
                        granted: true,
                        value: None,
                    },
                    PlanEntitlement {
                        entitlement_definition_id: ent_ai.id,
                        granted: true,
                        value: None,
                    },
                ]),
                limits: Some(vec![
                    PlanLimit {
                        limit_definition_id: limit_students.id,
                        max_value: Some(500),
                    },
                    PlanLimit {
                        limit_definition_id: limit_devices.id,
                        max_value: Some(2),
                    },
                ]),
            },
        )
        .await
        .expect("Failed to configure plan grants");

    // 6. Generate Product Key
    let key_gen = product_key_service
        .generate_key(
            product.id,
            GenerateKeyRequest {
                edition_id: Some(edition.id),
                plan_id: Some(plan.id),
                issued_to_organization_id: Some(org.id),
                validity_days: Some(365),
                license_validity_days: None,
            },
        )
        .await
        .expect("Failed to generate key");

    let invalid_plan_key = product_key_service
        .generate_key(
            product.id,
            GenerateKeyRequest {
                edition_id: Some(Uuid::new_v4()),
                plan_id: Some(plan.id),
                issued_to_organization_id: Some(org.id),
                validity_days: Some(365),
                license_validity_days: None,
            },
        )
        .await;
    assert!(invalid_plan_key.is_err());

    assert!(key_gen.raw_key.starts_with("ORBIS_LIFECYCLE_TEST-"));

    let reseller_key = product_key_service
        .generate_key(
            product.id,
            GenerateKeyRequest {
                edition_id: Some(edition.id),
                plan_id: Some(plan.id),
                issued_to_organization_id: None,
                validity_days: Some(365),
                license_validity_days: Some(30),
            },
        )
        .await
        .expect("Failed to generate reseller key");
    let organization_profile = OrganizationProfile {
        name_ar: None,
        institution_type: "school".to_string(),
        organization_size: Some("medium".to_string()),
        educational_track: Some("national".to_string()),
        country_code: Some("SA".to_string()),
        country_name: Some("Saudi Arabia".to_string()),
        region_name: Some("Riyadh".to_string()),
        city: Some("Riyadh".to_string()),
        latitude: None,
        longitude: None,
    };
    let claim_request = ClaimProductKeyRequest {
        product_key: reseller_key.raw_key.clone(),
        organization_id: org.id,
        organization_name: org.name.clone(),
        organization_slug: org.slug.clone(),
        organization_profile: organization_profile.clone(),
    };
    let direct_key_claim = product_key_service
        .claim_key(ClaimProductKeyRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            organization_name: org.name.clone(),
            organization_slug: org.slug.clone(),
            organization_profile: organization_profile.clone(),
        })
        .await;
    assert!(direct_key_claim.is_err());
    let claim = product_key_service
        .claim_key(claim_request)
        .await
        .expect("Failed to claim reseller key");
    assert_eq!(claim.organization_id, org.id);
    assert!(
        claim.valid_until.is_some_and(
            |valid_until| valid_until > chrono::Utc::now() + chrono::Duration::days(29)
        )
    );
    let replayed_claim = product_key_service
        .claim_key(ClaimProductKeyRequest {
            product_key: reseller_key.raw_key.clone(),
            organization_id: org.id,
            organization_name: org.name.clone(),
            organization_slug: org.slug.clone(),
            organization_profile: organization_profile.clone(),
        })
        .await
        .expect("A repeated claim for the same organization should be idempotent");
    assert_eq!(replayed_claim.license_id, claim.license_id);
    let wrong_organization_claim = product_key_service
        .claim_key(ClaimProductKeyRequest {
            product_key: reseller_key.raw_key,
            organization_id: Uuid::new_v4(),
            organization_name: "Different Academy".to_string(),
            organization_slug: "different-academy".to_string(),
            organization_profile,
        })
        .await;
    assert!(wrong_organization_claim.is_err());

    // 7. Issue License with Entitlements & Limits
    let license_details = license_service
        .create_license(CreateLicenseRequest {
            product_id: product.id,
            organization_id: org.id,
            edition_id: None,
            plan_id: Some(plan.id),
            product_key_id: key_gen.product_key.id,
            valid_from: None,
            valid_until: Some(chrono::Utc::now() + chrono::Duration::days(365)),
            max_version: Some("2.x".to_string()),
            min_version: None,
            offline_allowed: Some(true),
            offline_grace_period_days: Some(30),
            verification_interval_hours: Some(24),
            entitlements: None,
            limits: None,
        })
        .await
        .expect("Failed to create license");

    assert_eq!(license_details.entitlements.len(), 2);
    assert_eq!(license_details.limits.len(), 2);
    assert_eq!(license_details.license.edition_id, Some(edition.id));

    let unmatched_key = product_key_service
        .generate_key(
            product.id,
            GenerateKeyRequest {
                edition_id: Some(edition.id),
                plan_id: Some(plan.id),
                issued_to_organization_id: Some(org.id),
                validity_days: Some(365),
                license_validity_days: None,
            },
        )
        .await
        .expect("Failed to generate unmatched key");
    let unmatched_key_result = activation_service
        .activate(ActivateRequest {
            product_key: unmatched_key.raw_key,
            organization_id: org.id,
            installation_id: "unmatched-key-installation".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: None,
        })
        .await;
    assert!(
        unmatched_key_result.is_err(),
        "An unassigned product key must not fall back to another organization license"
    );

    // 8. Activate Seat 1 via Product Key
    let activation_1 = activation_service
        .activate(ActivateRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            installation_id: "inst_app_desktop_001".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: Some("Principal PC".to_string()),
        })
        .await
        .expect("Failed to activate seat 1");
    assert_eq!(
        activation_1
            .signed_entitlement
            .payload
            .edition_key
            .as_deref(),
        Some(edition.stable_key.as_str())
    );
    assert_eq!(
        activation_1.signed_entitlement.payload.plan_key.as_deref(),
        Some(plan.stable_key.as_str())
    );
    assert_eq!(
        activation_1.signed_entitlement.payload.plan_name,
        Some(plan.name.clone())
    );

    assert_eq!(
        activation_1.activation.installation_id,
        "inst_app_desktop_001"
    );

    // 9. Verify Cryptographic Signature of SignedEntitlement
    let is_valid = signing_service
        .verify_entitlement(&activation_1.signed_entitlement)
        .await
        .expect("Failed to verify entitlement document");

    assert!(is_valid, "Cryptographic signature must be valid!");
    assert_eq!(
        activation_1.signed_entitlement.payload.entitlements.len(),
        2
    );
    assert_eq!(activation_1.signed_entitlement.payload.limits.len(), 2);
    assert_eq!(
        activation_1
            .signed_entitlement
            .payload
            .limits
            .iter()
            .find(|limit| limit.key == "students.max")
            .unwrap()
            .max_value,
        Some(500)
    );

    // 10. Activate Seat 2
    let activation_2 = activation_service
        .activate(ActivateRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            installation_id: "inst_app_desktop_002".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: Some("Admin Lab PC".to_string()),
        })
        .await
        .expect("Failed to activate seat 2");

    assert_eq!(
        activation_2.activation.installation_id,
        "inst_app_desktop_002"
    );

    // 11. Activate Seat 3 -> MUST FAIL because the plan's device limit is two.
    let activation_3_result = activation_service
        .activate(ActivateRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            installation_id: "inst_app_desktop_003".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: Some("Teacher PC".to_string()),
        })
        .await;

    assert!(
        activation_3_result.is_err(),
        "Seat limit of 2 must be enforced!"
    );

    // 12. Deactivate Seat 1
    let deact = activation_service
        .deactivate(
            mulverse_platform::application::activations::DeactivateRequest {
                license_id: license_details.license.id,
                installation_id: "inst_app_desktop_001".to_string(),
            },
        )
        .await
        .expect("Failed to deactivate");

    assert_eq!(
        deact.status,
        mulverse_platform::domain::activations::ActivationStatus::Deactivated
    );

    // 13. Now Seat 3 should succeed!
    let activation_3_retry = activation_service
        .activate(ActivateRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            installation_id: "inst_app_desktop_003".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: Some("Teacher PC".to_string()),
        })
        .await
        .expect("Seat 3 should now succeed after deactivation of seat 1");

    assert_eq!(
        activation_3_retry.activation.installation_id,
        "inst_app_desktop_003"
    );

    let full_seat_reactivation = activation_service
        .activate(ActivateRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            installation_id: "inst_app_desktop_001".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: None,
        })
        .await;
    assert!(
        full_seat_reactivation.is_err(),
        "Reactivating a deactivated installation must respect the full seat limit"
    );

    let lower_limit_result = license_service
        .update_license(
            license_details.license.id,
            UpdateLicenseRequest {
                edition_id: Some(edition.id),
                plan_id: Some(plan.id),
                valid_from: license_details.license.valid_from,
                valid_until: license_details.license.valid_until,
                max_version: license_details.license.max_version.clone(),
                min_version: license_details.license.min_version.clone(),
                offline_allowed: license_details.license.offline_allowed,
                offline_grace_period_days: license_details.license.offline_grace_period_days,
                verification_interval_hours: license_details.license.verification_interval_hours,
                entitlements: license_details
                    .entitlements
                    .iter()
                    .map(|entitlement| GrantEntitlementInput {
                        entitlement_definition_id: entitlement.entitlement_definition_id,
                        granted: entitlement.granted,
                        value: entitlement.value.clone(),
                    })
                    .collect(),
                limits: license_details
                    .limits
                    .iter()
                    .map(|limit| GrantLimitInput {
                        limit_definition_id: limit.limit_definition_id,
                        max_value: if limit.limit_key == "devices.max" {
                            Some(1)
                        } else {
                            limit.max_value
                        },
                    })
                    .collect(),
            },
        )
        .await;
    assert!(
        lower_limit_result.is_err(),
        "A device limit cannot be lowered below the active device count"
    );

    let unlimited_license = license_service
        .update_license(
            license_details.license.id,
            UpdateLicenseRequest {
                edition_id: Some(edition.id),
                plan_id: Some(plan.id),
                valid_from: license_details.license.valid_from,
                valid_until: license_details.license.valid_until,
                max_version: license_details.license.max_version.clone(),
                min_version: license_details.license.min_version.clone(),
                offline_allowed: license_details.license.offline_allowed,
                offline_grace_period_days: license_details.license.offline_grace_period_days,
                verification_interval_hours: license_details.license.verification_interval_hours,
                entitlements: license_details
                    .entitlements
                    .iter()
                    .map(|entitlement| GrantEntitlementInput {
                        entitlement_definition_id: entitlement.entitlement_definition_id,
                        granted: entitlement.granted,
                        value: entitlement.value.clone(),
                    })
                    .collect(),
                limits: license_details
                    .limits
                    .iter()
                    .map(|limit| GrantLimitInput {
                        limit_definition_id: limit.limit_definition_id,
                        max_value: if limit.limit_key == "devices.max" {
                            None
                        } else {
                            limit.max_value
                        },
                    })
                    .collect(),
            },
        )
        .await
        .expect("Unlimited device limits should be supported");
    assert_eq!(unlimited_license.active_activations_count, 2);
    assert_eq!(
        unlimited_license
            .limits
            .iter()
            .find(|limit| limit.limit_key == "devices.max")
            .expect("Device limit should remain in the license snapshot")
            .max_value,
        None
    );

    let activation_4 = activation_service
        .activate(ActivateRequest {
            product_key: key_gen.raw_key.clone(),
            organization_id: org.id,
            installation_id: "inst_app_desktop_004".to_string(),
            platform: "windows".to_string(),
            app_version: Some("1.0.0".to_string()),
            machine_label: None,
        })
        .await
        .expect("An unlimited device grant should allow another activation");
    assert_eq!(
        activation_4.activation.installation_id,
        "inst_app_desktop_004"
    );

    let now = chrono::Utc::now();
    let expired_key = product_key_service
        .generate_key(
            product.id,
            GenerateKeyRequest {
                edition_id: None,
                plan_id: None,
                issued_to_organization_id: Some(org.id),
                validity_days: Some(365),
                license_validity_days: None,
            },
        )
        .await
        .expect("An active product key is required for the expired-license test");
    let expired_license = license_service
        .create_license(CreateLicenseRequest {
            product_id: product.id,
            organization_id: org.id,
            edition_id: None,
            plan_id: None,
            product_key_id: expired_key.product_key.id,
            valid_from: Some(now - chrono::Duration::days(2)),
            valid_until: Some(now - chrono::Duration::days(1)),
            max_version: None,
            min_version: None,
            offline_allowed: Some(false),
            offline_grace_period_days: None,
            verification_interval_hours: None,
            entitlements: None,
            limits: None,
        })
        .await
        .expect("A historically valid expired license can be recorded");
    assert_eq!(
        expired_license.license.valid_until,
        Some(now - chrono::Duration::days(1))
    );
    let expired_activation = activation_service
        .activate(ActivateRequest {
            product_key: expired_key.raw_key,
            organization_id: org.id,
            installation_id: "expired-license-installation".to_string(),
            platform: "windows".to_string(),
            app_version: None,
            machine_label: None,
        })
        .await;
    assert!(
        expired_activation.is_err(),
        "Expired licenses must not activate"
    );

    // 14. Verify Audit Events
    let audit_events = audit_service
        .list_by_product(product.id, Some(50), None)
        .await
        .expect("Failed to list audit events");

    assert!(!audit_events.is_empty(), "Audit events must be recorded");
    assert!(
        audit_events
            .iter()
            .any(|e| e.event_type == "LICENSE_ACTIVATED")
    );
}

#[tokio::test]
async fn test_release_management_and_update_resolution() {
    let (
        product_service,
        _org_service,
        _catalog_service,
        _entitlement_service,
        _product_key_service,
        _license_service,
        _activation_service,
        release_service,
        _audit_service,
        _signing_service,
    ) = setup_test_context().await;

    // 1. Create Product
    let product = product_service
        .create_product(CreateProductRequest {
            stable_key: "ORBIS_APP".to_string(),
            name: "Orbis Desktop".to_string(),
            slug: "orbis-app".to_string(),
            description: None,
            product_type: ProductType::DesktopApplication,
        })
        .await
        .expect("Failed to create product");

    // 2. Create Channels
    let channel_stable = release_service
        .create_channel(
            product.id,
            CreateChannelRequest {
                stable_key: "stable".to_string(),
                name: "Stable".to_string(),
                description: Some("Production releases".to_string()),
                display_order: Some(1),
            },
        )
        .await
        .expect("Failed to create channel");

    // 3. Create Releases: 1.0.0 and 1.1.0
    let rel_v100 = release_service
        .create_release(
            product.id,
            CreateReleaseRequest {
                channel_id: channel_stable.id,
                version: "1.0.0".to_string(),
                release_notes: Some("Initial release".to_string()),
                min_upgrade_version: None,
            },
        )
        .await
        .expect("Failed to create release 1.0.0");

    let rel_v110 = release_service
        .create_release(
            product.id,
            CreateReleaseRequest {
                channel_id: channel_stable.id,
                version: "1.1.0".to_string(),
                release_notes: Some("Added new gradebook".to_string()),
                min_upgrade_version: Some("1.0.0".to_string()),
            },
        )
        .await
        .expect("Failed to create release 1.1.0");

    // 4. Publish 1.1.0 and attach Artifact
    release_service
        .publish_release(rel_v100.id)
        .await
        .expect("Failed to publish 1.0.0");

    let published_110 = release_service
        .publish_release(rel_v110.id)
        .await
        .expect("Failed to publish 1.1.0");

    assert_eq!(
        published_110.status,
        mulverse_platform::domain::releases::ReleaseStatus::Published
    );

    let artifact = release_service
        .add_artifact(
            rel_v110.id,
            CreateArtifactRequest {
                component: String::new(),
                format: String::new(),
                platform: "windows".to_string(),
                architecture: "x86_64".to_string(),
                file_name: "Orbis_Setup_1.1.0.exe".to_string(),
                storage_path: "artifacts/orbis/1.1.0/windows/x86_64/Orbis_Setup_1.1.0.exe"
                    .to_string(),
                checksum_sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
                    .to_string(),
                signature: None,
                file_size_bytes: 45_000_000,
            },
        )
        .await
        .expect("Failed to attach artifact");

    // 5. Check for updates from a client on 1.0.0
    let update_check = release_service
        .check_for_updates(CheckUpdateRequest {
            product_key: "ORBIS_APP".to_string(),
            channel: Some("stable".to_string()),
            current_version: "1.0.0".to_string(),
            platform: "windows".to_string(),
            architecture: "x86_64".to_string(),
        })
        .await
        .expect("Failed to check updates");

    assert!(update_check.update_available);
    assert_eq!(update_check.latest_version.as_deref(), Some("1.1.0"));
    assert!(update_check.artifact.is_some());
    assert_eq!(update_check.artifact.unwrap().file_name, artifact.file_name);

    // 6. Check for updates from a client already on 1.1.0
    let update_check_current = release_service
        .check_for_updates(CheckUpdateRequest {
            product_key: "ORBIS_APP".to_string(),
            channel: Some("stable".to_string()),
            current_version: "1.1.0".to_string(),
            platform: "windows".to_string(),
            architecture: "x86_64".to_string(),
        })
        .await
        .expect("Failed to check updates");

    assert!(!update_check_current.update_available);
}
