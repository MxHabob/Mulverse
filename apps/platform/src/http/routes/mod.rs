use axum::Router;
use axum::http::HeaderValue;
use axum::routing::{delete, get, post, put};
use tower_http::cors::{AllowOrigin, Any, CorsLayer};
use tower_http::trace::TraceLayer;
use utoipa::OpenApi;

use crate::http::handlers::*;
use crate::http::state::AppState;

pub fn build_router(state: AppState) -> Router {
    let allowed_origins: Vec<HeaderValue> = state
        .allowed_origins
        .iter()
        .filter_map(|origin| HeaderValue::from_str(origin).ok())
        .collect();
    let cors = if allowed_origins.is_empty() {
        CorsLayer::new()
            .allow_origin([
                HeaderValue::from_static("http://127.0.0.1:3000"),
                HeaderValue::from_static("http://localhost:3000"),
                HeaderValue::from_static("http://127.0.0.1:3001"),
                HeaderValue::from_static("http://localhost:3001"),
            ])
            .allow_methods(Any)
            .allow_headers(Any)
    } else {
        CorsLayer::new()
            .allow_origin(AllowOrigin::list(allowed_origins))
            .allow_methods(Any)
            .allow_headers(Any)
    };

    let public_routes = Router::new()
        .route("/keys/active", get(public::get_active_public_key))
        .route("/keys/claim", post(application_keys::claim_key))
        .route("/store/catalog", get(commerce::public_get_store_catalog))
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
            "/applications/{application_id}/channels",
            get(releases::list_channels).post(releases::create_channel),
        )
        .route(
            "/applications/{application_id}/releases",
            get(releases::list_releases).post(releases::create_release),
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
            "/customers/{customer_id}/applications/{application_customer_id}/orbis-api-keys",
            get(orbis::list_api_keys).post(orbis::issue_api_key),
        )
        .route("/orbis-api-keys/{id}/revoke", post(orbis::revoke_api_key))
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
        // Commerce Console
        .route("/commerce/overview", get(commerce::get_commerce_overview))
        .route("/commerce/audit", get(commerce::list_commerce_audit))
        .route(
            "/commerce/maintenance/retry-failed",
            post(commerce::retry_failed_syncs),
        )
        .route(
            "/commerce/suppliers/kinds",
            get(commerce::list_supplier_kinds),
        )
        .route(
            "/commerce/accounts",
            get(commerce::list_supplier_accounts).post(commerce::create_supplier_account),
        )
        .route(
            "/commerce/accounts/test-connection",
            post(commerce::test_supplier_connection),
        )
        .route(
            "/commerce/accounts/sync-all",
            post(commerce::sync_all_supplier_accounts),
        )
        .route(
            "/commerce/accounts/{id}",
            put(commerce::update_supplier_account).delete(commerce::delete_supplier_account),
        )
        .route(
            "/commerce/accounts/{id}/rotate-key",
            post(commerce::rotate_supplier_key),
        )
        .route(
            "/commerce/accounts/{id}/revoke-key",
            post(commerce::revoke_supplier_key),
        )
        .route(
            "/commerce/accounts/{id}/reset-cooldown",
            post(commerce::reset_supplier_cooldown),
        )
        .route(
            "/commerce/accounts/{id}/sync",
            post(commerce::sync_supplier_account),
        )
        .route(
            "/commerce/accounts/{id}/snapshots",
            get(commerce::list_account_snapshots),
        )
        .route("/commerce/offers", get(commerce::list_offers))
        .route(
            "/commerce/offers/{id}/mapping-suggestions",
            get(commerce::get_offer_mapping_suggestions),
        )
        .route("/commerce/offer-changes", get(commerce::list_offer_changes))
        .route("/commerce/brands", get(commerce::get_brand_registry))
        .route(
            "/commerce/fx-rates",
            get(commerce::list_fx_rates).put(commerce::upsert_fx_rate),
        )
        .route(
            "/commerce/fx-rates/history",
            get(commerce::list_fx_rate_history),
        )
        .route("/commerce/fx-rates/{id}", delete(commerce::delete_fx_rate))
        .route(
            "/commerce/pricing-rules",
            get(commerce::list_pricing_rules).put(commerce::upsert_pricing_rule),
        )
        .route(
            "/commerce/pricing-rules/{id}",
            delete(commerce::delete_pricing_rule),
        )
        .route("/commerce/pricing/simulate", post(commerce::simulate_price))
        .route(
            "/commerce/pricing/compare",
            post(commerce::compare_pricing_impact),
        )
        .route("/commerce/workspace", get(commerce::get_workspace_catalog))
        .route(
            "/commerce/catalog/import-storefront",
            post(commerce::import_storefront_catalog),
        )
        .route(
            "/commerce/catalog/map-offer",
            post(commerce::map_offer_to_catalog),
        )
        .route("/commerce/products", post(commerce::create_product))
        .route(
            "/commerce/products/{id}",
            put(commerce::update_product).delete(commerce::delete_product),
        )
        .route("/commerce/packages", post(commerce::create_package))
        .route(
            "/commerce/packages/{id}",
            put(commerce::update_package).delete(commerce::delete_package),
        )
        .route(
            "/commerce/packages/{id}/sync-fields",
            post(commerce::sync_package_fields),
        )
        .route(
            "/commerce/packages/{id}/links",
            post(commerce::attach_supplier_offer),
        )
        .route(
            "/commerce/links/{id}",
            put(commerce::update_supplier_link).delete(commerce::detach_supplier_link),
        )
        .route(
            "/commerce/publish/preview",
            get(commerce::preview_publish_diff),
        )
        .route(
            "/commerce/publish/history",
            get(commerce::list_publish_history),
        )
        .route("/commerce/publish", post(commerce::publish_catalog))
        .route("/commerce/rollback", post(commerce::rollback_catalog))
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
            "/audit/applications/{application_id}",
            get(audit::list_application_audit),
        )
        .route("/audit/customers/{customer_id}", get(audit::list_org_audit))
        .layer(axum::middleware::from_fn_with_state(
            state.clone(),
            crate::http::middleware::auth::require_admin_auth,
        ))
        .layer(axum::middleware::from_fn_with_state(
            state.clone(),
            crate::http::middleware::auth::require_admin_loopback,
        ));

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
