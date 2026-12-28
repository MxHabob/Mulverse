use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::http::{HeaderValue, Method, header};
use axum::routing::{get, post, put};
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;
use utoipa::OpenApi;

use crate::http::handlers::*;
use crate::http::state::AppState;

fn build_cors() -> CorsLayer {
    let mut origins: Vec<HeaderValue> = std::env::var("CORS_ALLOWED_ORIGINS")
        .unwrap_or_else(|_| {
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
                .to_string()
        })
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .filter_map(|s| HeaderValue::from_str(s).ok())
        .collect();

    if origins.is_empty() {
        origins.push(HeaderValue::from_static("http://localhost:5173"));
    }

    CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE, header::ACCEPT])
}

pub fn build_router(state: AppState) -> Router {
    let cors = build_cors();

    let public_routes = Router::new()
        .route("/keys/active", get(public::get_active_public_key))
        .route("/keys/claim", post(application_keys::claim_key))
        .route(
            "/orbis-institutions",
            get(institution_directory::search_orbis_institutions),
        )
        .route(
            "/orbis/lan-dns/register",
            post(orbis_lan_dns::register_lan_dns),
        )
        .route(
            "/orbis/lan-dns/acme-challenge",
            post(orbis_lan_dns::upsert_acme_challenge).delete(orbis_lan_dns::delete_acme_challenge),
        )
        .route("/licenses/activate", post(public::public_activate))
        .route("/licenses/refresh", post(public::public_refresh))
        .route("/licenses/deactivate", post(public::public_deactivate))
        .route("/trials/register", post(trials::register_trial))
        .route("/trials/refresh", post(trials::refresh_trial))
        .route("/trials/challenge", post(trials::create_trial_challenge))
        .route("/updates/check", get(public::public_check_updates))
        .route("/updates/tauri", get(public::public_check_tauri_updates))
        .route(
            "/updates/artifacts/{id}/download",
            get(public::public_download_update_artifact),
        )
        .route("/auth/login", post(users::login_user))
        .route("/auth/logout", post(users::logout_user))
        .route(
            "/auth/me",
            get(users::get_current_user).put(users::update_current_user),
        )
        .route("/auth/sessions", get(users::list_my_sessions))
        .route(
            "/auth/sessions/{id}",
            axum::routing::delete(users::revoke_my_session),
        )
        .route("/auth/mfa/setup", post(users::setup_mfa))
        .route("/auth/mfa/verify", post(users::verify_mfa_setup))
        .route("/auth/mfa/disable", post(users::disable_mfa))
        .route("/auth/mfa/challenge", post(users::verify_mfa_challenge))
        .route("/auth/oauth/google", get(users::google_oauth_url))
        .route(
            "/auth/oauth/google/callback",
            post(users::google_oauth_callback),
        )
        .route("/auth/invitations/accept", post(rbac::accept_invitation))
        // Public Media Center & Corporate
        .route("/media/categories", get(editorial::list_public_categories))
        .route("/media/tags", get(editorial::list_public_tags))
        .route("/media/posts", get(editorial::list_public_posts))
        .route(
            "/media/posts/paginated",
            get(editorial::list_public_posts_paginated),
        )
        .route("/media/posts/{slug}", get(editorial::get_public_post))
        .route(
            "/media/press-assets",
            get(editorial::list_public_press_assets),
        )
        .route("/careers", get(editorial::list_public_jobs))
        .route("/careers/{slug}", get(editorial::get_public_job))
        .route(
            "/careers/{id}/apply",
            post(editorial::submit_public_job_application),
        )
        .route("/contact", post(editorial::submit_public_contact_inquiry));

    let admin_routes = Router::new()
        // Users & Identity
        .route("/users", get(users::list_users).post(users::create_user))
        .route(
            "/users/{id}",
            get(users::get_user)
                .put(users::update_user)
                .delete(users::delete_user),
        )
        .route(
            "/permissions",
            get(rbac::list_permissions).post(rbac::create_permission),
        )
        .route(
            "/permissions/{id}",
            axum::routing::delete(rbac::delete_permission),
        )
        .route(
            "/organization/overview",
            get(company::get_organization_overview),
        )
        .route(
            "/company/departments",
            get(company::list_departments).post(company::create_department),
        )
        .route(
            "/company/departments/{id}",
            put(company::update_department).delete(company::delete_department),
        )
        .route(
            "/company/departments/{id}/resources",
            get(company::get_department_resources).put(company::update_department_resources),
        )
        .route(
            "/company/employees",
            get(company::list_employees).post(company::create_employee),
        )
        .route(
            "/company/employees/{id}",
            get(company::get_employee)
                .put(company::update_employee)
                .delete(company::delete_employee),
        )
        .route(
            "/company/roles",
            get(company::list_roles).post(company::create_role),
        )
        .route(
            "/company/roles/{id}",
            put(company::update_role).delete(company::delete_role),
        )
        .route(
            "/company/roles/{id}/permissions",
            get(company::list_role_permissions).put(company::set_role_permissions),
        )
        .route(
            "/company/roles/{id}/permissions/{permission_id}",
            post(company::grant_role_permission).delete(company::revoke_role_permission),
        )
        .route("/trials", get(trials::list_trial_devices))
        .route("/trials/{id}/revoke", post(trials::revoke_trial_device))
        .route(
            "/trials/{id}/customer",
            put(trials::update_trial_device_customer),
        )
        .route(
            "/trials/{id}/status",
            put(trials::update_trial_device_status),
        )
        // Applications
        .route(
            "/applications",
            get(applications::list_applications).post(applications::create_application),
        )
        .route(
            "/applications/dashboard",
            get(applications::list_application_dashboards),
        )
        .route(
            "/applications/{id}/instances",
            get(applications::list_application_instances),
        )
        .route(
            "/applications/{id}",
            get(applications::get_application)
                .put(applications::update_application)
                .delete(applications::delete_application),
        )
        .route(
            "/applications/{id}/dashboard",
            get(applications::get_application_dashboard),
        )
        .route(
            "/applications/{application_id}/customers",
            get(customers::list_application_customers),
        )
        .route(
            "/applications/{application_id}/editions",
            get(catalog::list_editions).post(catalog::create_edition),
        )
        .route(
            "/applications/{application_id}/plans",
            get(catalog::list_plans).post(catalog::create_plan),
        )
        .route(
            "/applications/{application_id}/entitlements",
            get(entitlements::list_entitlements).post(entitlements::create_entitlement),
        )
        .route(
            "/applications/{application_id}/limits",
            get(entitlements::list_limits).post(entitlements::create_limit),
        )
        .route(
            "/applications/{application_id}/keys",
            get(application_keys::list_keys_by_application).post(application_keys::generate_key),
        )
        .route(
            "/applications/{application_id}/keys/batch",
            post(application_keys::generate_keys_batch),
        )
        .route(
            "/applications/{application_id}/licenses",
            get(licenses::list_licenses_by_application),
        )
        // Catalog item details
        .route(
            "/editions/{id}",
            get(catalog::get_edition)
                .put(catalog::update_edition)
                .delete(catalog::delete_edition),
        )
        .route(
            "/plans/{id}",
            get(catalog::get_plan)
                .put(catalog::update_plan)
                .delete(catalog::delete_plan),
        )
        .route(
            "/entitlements/{id}",
            get(entitlements::get_entitlement)
                .put(entitlements::update_entitlement)
                .delete(entitlements::delete_entitlement),
        )
        .route(
            "/limits/{id}",
            get(entitlements::get_limit)
                .put(entitlements::update_limit)
                .delete(entitlements::delete_limit),
        )
        // Keys
        .route(
            "/keys/{id}",
            get(application_keys::get_key).put(application_keys::update_key),
        )
        .route("/keys/{id}/revoke", post(application_keys::revoke_key))
        // Customers, Employees, Roles, Memberships
        .route("/fleet", get(customers::get_fleet_overview))
        .route(
            "/customers",
            get(customers::list_customers).post(customers::create_customer),
        )
        .route(
            "/customers/{id}",
            get(customers::get_customer)
                .put(customers::update_customer)
                .delete(customers::delete_customer),
        )
        .route(
            "/customers/{id}/applications",
            get(customers::list_org_applications).post(customers::attach_application_to_org),
        )
        .route(
            "/customers/{customer_id}/applications/{application_customer_id}/deployments",
            get(deployments::list_for_customer).post(deployments::create),
        )
        .route(
            "/customers/{customer_id}/applications/{application_customer_id}/service-api-keys",
            get(service_gateway::list_api_keys).post(service_gateway::issue_api_key),
        )
        .route(
            "/customers/{customer_id}/applications/{application_customer_id}/orbis-api-keys",
            get(service_gateway::list_api_keys).post(service_gateway::issue_api_key),
        )
        .route(
            "/service-api-keys/{id}/revoke",
            post(service_gateway::revoke_api_key),
        )
        .route(
            "/orbis-api-keys/{id}/revoke",
            post(service_gateway::revoke_api_key),
        )
        .route("/deployments", get(deployments::list_all))
        .route(
            "/deployments/{id}",
            get(deployments::get).put(deployments::update),
        )
        .route(
            "/deployments/{id}/endpoints",
            get(deployments::list_endpoints).post(deployments::create_endpoint),
        )
        .route(
            "/deployment-endpoints/{id}",
            put(deployments::update_endpoint),
        )
        .route(
            "/customers/{id}/departments",
            get(employees::list_departments).post(employees::create_department),
        )
        .route(
            "/customers/{customer_id}/departments/{dept_id}",
            put(employees::update_department),
        )
        .route(
            "/customers/{id}/employees",
            get(employees::list_employees).post(employees::create_employee),
        )
        .route(
            "/customers/{customer_id}/employees/{emp_id}",
            get(employees::get_employee).put(employees::update_employee),
        )
        .route(
            "/customers/{id}/roles",
            get(rbac::list_roles).post(rbac::create_role),
        )
        .route(
            "/customers/{id}/roles/{role_id}",
            put(rbac::update_role).delete(rbac::delete_role),
        )
        .route("/customers/{id}/members", get(rbac::list_members))
        .route(
            "/customers/{id}/members/{membership_id}/roles",
            get(rbac::list_member_roles).post(rbac::assign_member_role),
        )
        .route(
            "/customers/{id}/members/{membership_id}/roles/{role_id}",
            axum::routing::delete(rbac::remove_member_role),
        )
        .route(
            "/customers/{id}/invitations",
            get(rbac::list_invitations).post(rbac::invite_member),
        )
        .route(
            "/customers/{id}/invitations/{invitation_id}/revoke",
            post(rbac::revoke_invitation),
        )
        .route(
            "/customers/{id}/licenses",
            get(licenses::list_licenses_by_customer),
        )
        .route(
            "/customers/{id}/keys",
            get(application_keys::list_keys_by_customer),
        )
        // Licenses
        .route("/licenses", post(licenses::create_license))
        .route(
            "/licenses/{id}",
            get(licenses::get_license_details).put(licenses::update_license),
        )
        .route("/licenses/{id}/revoke", post(licenses::revoke_license))
        .route("/licenses/{id}/suspend", post(licenses::suspend_license))
        .route(
            "/licenses/{id}/reactivate",
            post(licenses::reactivate_license),
        )
        .route("/licenses/{id}/renew", post(licenses::renew_license))
        .route(
            "/licenses/{id}/activations",
            get(activations::list_activations_by_license),
        )
        .route(
            "/activations/{id}/deactivate",
            post(activations::deactivate_activation),
        )
        // Audit
        .route("/audit", get(audit::list_recent_audit))
        .route(
            "/audit/applications/{application_id}",
            get(audit::list_application_audit),
        )
        .route("/audit/customers/{customer_id}", get(audit::list_org_audit))
        // Editorial & Corporate CMS
        .route(
            "/editorial/overview",
            get(editorial::get_editorial_overview),
        )
        .route(
            "/editorial/categories",
            get(editorial::admin_list_categories).post(editorial::admin_create_category),
        )
        .route(
            "/editorial/tags",
            get(editorial::admin_list_tags).post(editorial::admin_create_tag),
        )
        .route(
            "/editorial/posts",
            get(editorial::admin_list_posts).post(editorial::admin_create_post),
        )
        .route(
            "/editorial/posts/{id}",
            get(editorial::admin_get_post)
                .put(editorial::admin_update_post)
                .delete(editorial::admin_delete_post),
        )
        .route(
            "/editorial/posts/{id}/revisions",
            get(editorial::admin_list_post_revisions),
        )
        .route(
            "/media-assets/presign-upload",
            post(editorial::admin_presign_media_upload),
        )
        .route(
            "/media-assets",
            get(editorial::admin_list_media_assets).post(editorial::admin_create_media_asset),
        )
        .route(
            "/media-assets/{id}",
            put(editorial::admin_update_media_asset).delete(editorial::admin_delete_media_asset),
        )
        .route(
            "/careers/jobs",
            get(editorial::admin_list_jobs).post(editorial::admin_create_job),
        )
        .route(
            "/careers/jobs/{id}",
            put(editorial::admin_update_job).delete(editorial::admin_delete_job),
        )
        .route(
            "/careers/applications",
            get(editorial::admin_list_job_applications),
        )
        .route(
            "/careers/applications/{id}",
            put(editorial::admin_update_job_application),
        )
        .route("/inquiries", get(editorial::admin_list_inquiries))
        .route("/inquiries/{id}", put(editorial::admin_update_inquiry))
        .route(
            "/templates",
            get(templates::admin_list_templates).post(templates::admin_create_template),
        )
        .route(
            "/templates/{id}",
            get(templates::admin_get_template)
                .put(templates::admin_update_template)
                .delete(templates::admin_delete_template),
        )
        .route(
            "/templates/{id}/publish",
            post(templates::admin_publish_template),
        )
        .route(
            "/templates/{id}/archive",
            post(templates::admin_archive_template),
        )
        .route(
            "/templates/{id}/restore",
            post(templates::admin_restore_template),
        )
        .route(
            "/templates/{id}/set-default",
            post(templates::admin_set_default_template),
        )
        .route(
            "/templates/{id}/versions",
            get(templates::admin_list_template_versions),
        )
        .route(
            "/templates/{id}/versions/{version_id}/restore",
            post(templates::admin_restore_template_version),
        )
        .layer(axum::middleware::from_fn_with_state(
            state.clone(),
            crate::http::middleware::auth::require_admin_auth,
        ));

    let release_routes = Router::new()
        .route(
            "/applications/{application_id}/channels",
            get(releases::list_channels).post(releases::create_channel),
        )
        .route(
            "/applications/{application_id}/releases",
            get(releases::list_releases).post(releases::create_release),
        )
        // Releases
        .route("/releases/{id}", get(releases::get_release))
        .route("/releases/{id}/publish", post(releases::publish_release))
        .route("/releases/{id}/withdraw", post(releases::withdraw_release))
        .route("/releases/{id}/restore", post(releases::restore_release))
        .route(
            "/releases/{id}/artifacts",
            get(releases::list_artifacts).post(releases::add_artifact),
        );

    let service_routes = Router::new()
        .route("/connection", get(service_gateway::connection))
        .route(
            "/deployments",
            get(service_gateway::list_deployments).post(service_gateway::create_deployment),
        )
        .route("/deployments/{id}", put(service_gateway::update_deployment))
        .route(
            "/deployments/{id}/endpoints",
            get(service_gateway::list_endpoints).post(service_gateway::create_endpoint),
        )
        .route(
            "/deployment-endpoints/{id}",
            put(service_gateway::update_endpoint),
        );

    Router::new()
        .merge(utoipa_swagger_ui::SwaggerUi::new("/swagger-ui").url(
            "/api-docs/openapi.json",
            crate::http::openapi::ApiDoc::openapi(),
        ))
        .route("/health", get(health::health_check))
        .route("/ready", get(health::readiness_check))
        .nest(
            "/api/v1/public",
            public_routes.layer(axum::middleware::from_fn(
                crate::http::middleware::security::rate_limit_public,
            )),
        )
        .nest("/api/v1/admin", admin_routes.merge(release_routes))
        .nest("/api/v1/services", service_routes.clone())
        .nest("/api/v1/orbis", service_routes)
        .layer(DefaultBodyLimit::max(2 * 1024 * 1024))
        .layer(axum::middleware::from_fn(
            crate::http::middleware::security::security_headers,
        ))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
