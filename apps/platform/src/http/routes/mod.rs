use axum::Router;
use axum::routing::{get, post, put};
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use utoipa::OpenApi;

use crate::http::handlers::*;
use crate::http::state::AppState;

pub fn build_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let public_routes = Router::new()
        .route("/keys/active", get(public::get_active_public_key))
        .route("/keys/claim", post(product_keys::claim_key))
        .route(
            "/orbis-institutions",
            get(institution_directory::search_orbis_institutions),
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
        .route("/auth/me", get(users::get_current_user))
        .route("/auth/invitations/accept", post(rbac::accept_invitation));

    let admin_routes = Router::new()
        // Users & Identity
        .route("/users", get(users::list_users).post(users::create_user))
        .route(
            "/users/{id}",
            get(users::get_user)
                .put(users::update_user)
                .delete(users::delete_user),
        )
        .route("/permissions", get(rbac::list_permissions))
        .route(
            "/company/departments",
            get(company::list_departments).post(company::create_department),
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
            "/company/roles",
            get(company::list_roles).post(company::create_role),
        )
        .route("/trials", get(trials::list_trial_devices))
        .route("/trials/{id}/revoke", post(trials::revoke_trial_device))
        .route(
            "/trials/{id}/organization",
            put(trials::update_trial_device_organization),
        )
        .route(
            "/trials/{id}/status",
            put(trials::update_trial_device_status),
        )
        // Products
        .route(
            "/products",
            get(products::list_products).post(products::create_product),
        )
        .route(
            "/products/{id}",
            get(products::get_product)
                .put(products::update_product)
                .delete(products::delete_product),
        )
        .route(
            "/products/{product_id}/editions",
            get(catalog::list_editions).post(catalog::create_edition),
        )
        .route(
            "/products/{product_id}/plans",
            get(catalog::list_plans).post(catalog::create_plan),
        )
        .route(
            "/products/{product_id}/entitlements",
            get(entitlements::list_entitlements).post(entitlements::create_entitlement),
        )
        .route(
            "/products/{product_id}/limits",
            get(entitlements::list_limits).post(entitlements::create_limit),
        )
        .route(
            "/products/{product_id}/keys",
            get(product_keys::list_keys_by_product).post(product_keys::generate_key),
        )
        .route(
            "/products/{product_id}/channels",
            get(releases::list_channels).post(releases::create_channel),
        )
        .route(
            "/products/{product_id}/releases",
            get(releases::list_releases).post(releases::create_release),
        )
        .route(
            "/products/{product_id}/licenses",
            get(licenses::list_licenses_by_product),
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
            get(entitlements::get_limit).put(entitlements::update_limit),
        )
        // Keys
        .route(
            "/keys/{id}",
            get(product_keys::get_key).put(product_keys::update_key),
        )
        .route("/keys/{id}/revoke", post(product_keys::revoke_key))
        // Organizations, Employees, Roles, Memberships
        .route(
            "/organizations",
            get(organizations::list_organizations).post(organizations::create_organization),
        )
        .route(
            "/organizations/{id}",
            get(organizations::get_organization)
                .put(organizations::update_organization)
                .delete(organizations::delete_organization),
        )
        .route(
            "/organizations/{id}/products",
            get(organizations::list_org_products).post(organizations::attach_product_to_org),
        )
        .route(
            "/organizations/{org_id}/products/{product_organization_id}/deployments",
            get(deployments::list_for_organization).post(deployments::create),
        )
        .route(
            "/organizations/{org_id}/products/{product_organization_id}/orbis-api-keys",
            get(orbis::list_api_keys).post(orbis::issue_api_key),
        )
        .route("/orbis-api-keys/{id}/revoke", post(orbis::revoke_api_key))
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
            "/organizations/{id}/departments",
            get(employees::list_departments).post(employees::create_department),
        )
        .route(
            "/organizations/{id}/employees",
            get(employees::list_employees).post(employees::create_employee),
        )
        .route(
            "/organizations/{org_id}/employees/{emp_id}",
            get(employees::get_employee),
        )
        .route(
            "/organizations/{id}/roles",
            get(rbac::list_roles).post(rbac::create_role),
        )
        .route(
            "/organizations/{id}/roles/{role_id}",
            put(rbac::update_role).delete(rbac::delete_role),
        )
        .route("/organizations/{id}/members", get(rbac::list_members))
        .route("/organizations/{id}/invitations", post(rbac::invite_member))
        .route(
            "/organizations/{id}/licenses",
            get(licenses::list_licenses_by_org),
        )
        .route(
            "/organizations/{id}/keys",
            get(product_keys::list_keys_by_org),
        )
        // Licenses
        .route("/licenses", post(licenses::create_license))
        .route(
            "/licenses/{id}",
            get(licenses::get_license_details).put(licenses::update_license),
        )
        .route("/licenses/{id}/revoke", post(licenses::revoke_license))
        .route("/licenses/{id}/suspend", post(licenses::suspend_license))
        .route("/licenses/{id}/renew", post(licenses::renew_license))
        .route(
            "/licenses/{id}/activations",
            get(activations::list_activations_by_license),
        )
        // Releases
        .route("/releases/{id}", get(releases::get_release))
        .route("/releases/{id}/publish", post(releases::publish_release))
        .route("/releases/{id}/withdraw", post(releases::withdraw_release))
        .route(
            "/releases/{id}/artifacts",
            get(releases::list_artifacts).post(releases::add_artifact),
        )
        .route(
            "/releases/{id}/artifacts/{platform}/{architecture}",
            put(releases::upload_artifact),
        )
        // Audit
        .route("/audit", get(audit::list_recent_audit))
        .route(
            "/audit/products/{product_id}",
            get(audit::list_product_audit),
        )
        .route("/audit/organizations/{org_id}", get(audit::list_org_audit));

    let orbis_routes = Router::new()
        .route("/connection", get(orbis::connection))
        .route(
            "/deployments",
            get(orbis::list_deployments).post(orbis::create_deployment),
        )
        .route("/deployments/{id}", put(orbis::update_deployment))
        .route(
            "/deployments/{id}/endpoints",
            get(orbis::list_endpoints).post(orbis::create_endpoint),
        )
        .route("/deployment-endpoints/{id}", put(orbis::update_endpoint));

    Router::new()
        .merge(utoipa_swagger_ui::SwaggerUi::new("/swagger-ui").url(
            "/api-docs/openapi.json",
            crate::http::openapi::ApiDoc::openapi(),
        ))
        .route("/health", get(health::health_check))
        .route("/ready", get(health::readiness_check))
        .nest("/api/v1/public", public_routes)
        .nest("/api/v1/admin", admin_routes)
        .nest("/api/v1/orbis", orbis_routes)
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
