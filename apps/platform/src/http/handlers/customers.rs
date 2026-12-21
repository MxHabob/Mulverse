use std::cmp::Ordering;
use std::collections::{BTreeSet, HashMap};

use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

use crate::application::customers::{
    AttachApplicationRequest, CreateCustomerRequest, UpdateCustomerRequest,
};
use crate::domain::activations::ActivationStatus;
use crate::domain::customers::{ApplicationCustomer, Customer};
use crate::domain::releases::ReleaseStatus;
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers",
    tag = "customers",
    responses(
        (status = 200, description = "List registered customers", body = Vec<Customer>)
    )
)]
pub async fn list_customers(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let orgs = state.org_service.list_customers().await?;
    Ok(Json(orgs))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "Customer details", body = Customer),
        (status = 404, description = "Customer not found")
    )
)]
pub async fn get_customer(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.get_customer(id).await?;
    Ok(Json(org))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers",
    tag = "customers",
    request_body = CreateCustomerRequest,
    responses(
        (status = 201, description = "Customer created", body = Customer),
        (status = 409, description = "Customer slug already exists")
    )
)]
pub async fn create_customer(
    State(state): State<AppState>,
    Json(req): Json<CreateCustomerRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.create_customer(req).await?;
    Ok((StatusCode::CREATED, Json(org)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/customers/{id}",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = UpdateCustomerRequest,
    responses(
        (status = 200, description = "Customer updated", body = Customer),
        (status = 404, description = "Customer not found"),
        (status = 409, description = "Customer slug already exists")
    )
)]
pub async fn update_customer(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateCustomerRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.update_customer(id, req).await?;
    Ok(Json(org))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/customers/{id}",
    tag = "customers",
    params(("id" = Uuid, Path, description = "Customer ID")),
    responses(
        (status = 200, description = "Customer and its customer-scoped data permanently deleted; audit history retained", body = Customer),
        (status = 404, description = "Customer not found")
    )
)]
pub async fn delete_customer(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.delete_customer(id).await?;
    Ok(Json(org))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/applications",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = AttachApplicationRequest,
    responses(
        (status = 201, description = "Application attached to customer", body = ApplicationCustomer)
    )
)]
pub async fn attach_application_to_org(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<AttachApplicationRequest>,
) -> Result<impl IntoResponse> {
    let po = state.org_service.attach_application(id, req).await?;
    Ok((StatusCode::CREATED, Json(po)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/applications",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List customer application attachments", body = Vec<ApplicationCustomer>)
    )
)]
pub async fn list_org_applications(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let pos = state
        .org_service
        .list_application_customers_for_customer(id)
        .await?;
    Ok(Json(pos))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/customers",
    tag = "customers",
    params(("application_id" = Uuid, Path, description = "Application ID")),
    responses(
        (status = 200, description = "List customers attached to an application", body = Vec<ApplicationCustomer>),
        (status = 404, description = "Application not found")
    )
)]
pub async fn list_application_customers(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state
        .application_service
        .get_application(application_id)
        .await?;
    let customers = state
        .org_service
        .list_application_customers_for_application(application_id)
        .await?;
    Ok(Json(customers))
}

// ─── Fleet & Versions Overview ──────────────────────────────────────────────

#[derive(Debug, Deserialize)]
pub struct FleetQuery {
    pub application_id: Option<Uuid>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct FleetOverviewResponse {
    pub generated_at: DateTime<Utc>,
    pub summary: FleetSummary,
    pub applications: Vec<FleetApplicationSummary>,
    pub items: Vec<FleetCustomerItem>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct FleetSummary {
    pub total_customers: usize,
    pub licensed_customers: usize,
    pub trial_customers: usize,
    pub up_to_date_customers: usize,
    pub outdated_customers: usize,
    pub unknown_version_customers: usize,
    pub expiring_soon_customers: usize,
    pub offline_stale_customers: usize,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct FleetApplicationSummary {
    pub id: Uuid,
    pub name: String,
    pub slug: String,
    pub latest_version: Option<String>,
    pub latest_published_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct FleetInstallationItem {
    pub id: Uuid,
    pub kind: String,
    pub installation_id: String,
    pub platform: String,
    pub app_version: Option<String>,
    pub status: String,
    pub machine_label: Option<String>,
    pub last_seen_at: Option<DateTime<Utc>>,
    pub expires_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct FleetCustomerItem {
    pub customer_id: Uuid,
    pub customer_name: String,
    pub customer_name_ar: Option<String>,
    pub customer_slug: String,
    pub customer_status: String,
    pub institution_type: Option<String>,
    pub customer_size: Option<String>,
    pub educational_track: Option<String>,
    pub country_code: Option<String>,
    pub country_name: Option<String>,
    pub region_name: Option<String>,
    pub city: Option<String>,
    pub custom_domain: Option<String>,
    pub admin_name: Option<String>,
    pub admin_email: Option<String>,
    pub admin_phone: Option<String>,
    pub application_id: Option<Uuid>,
    pub application_name: Option<String>,
    pub application_slug: Option<String>,
    pub latest_version: Option<String>,
    pub current_version: Option<String>,
    pub update_status: String,
    pub license_kind: String,
    pub license_status: Option<String>,
    pub valid_until: Option<DateTime<Utc>>,
    pub offline_grace_period_days: Option<i32>,
    pub active_installations: usize,
    pub last_seen_at: Option<DateTime<Utc>>,
    pub days_since_last_seen: Option<i64>,
    pub platforms: Vec<String>,
    pub installations: Vec<FleetInstallationItem>,
}

fn parse_semver_tuple(raw: &str) -> Option<(u64, u64, u64, bool)> {
    let trimmed = raw.trim().trim_start_matches(['v', 'V']);
    if trimmed.is_empty() {
        return None;
    }
    let (core, is_pre) = match trimmed.split_once('-') {
        Some((c, _)) => (c, true),
        None => (trimmed, false),
    };
    let mut parts = core.split('.');
    let major = parts.next()?.parse::<u64>().ok()?;
    let minor = parts
        .next()
        .and_then(|p| p.parse::<u64>().ok())
        .unwrap_or(0);
    let patch = parts
        .next()
        .and_then(|p| p.parse::<u64>().ok())
        .unwrap_or(0);
    Some((major, minor, patch, is_pre))
}

fn compare_versions(a: &str, b: &str) -> Ordering {
    match (parse_semver_tuple(a), parse_semver_tuple(b)) {
        (Some((a1, a2, a3, a_pre)), Some((b1, b2, b3, b_pre))) => {
            (a1, a2, a3, !a_pre).cmp(&(b1, b2, b3, !b_pre))
        }
        _ => a.cmp(b),
    }
}

fn non_empty_opt(value: &Option<String>) -> Option<String> {
    value
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/fleet",
    tag = "customers",
    params(
        ("application_id" = Option<Uuid>, Query, description = "Optional application filter")
    ),
    responses(
        (status = 200, description = "Customer fleet, versions, license status, and admin contacts", body = FleetOverviewResponse)
    )
)]
pub async fn get_fleet_overview(
    State(state): State<AppState>,
    Query(query): Query<FleetQuery>,
) -> Result<impl IntoResponse> {
    let now = Utc::now();
    let soon_cutoff = now + Duration::days(30);
    let stale_cutoff = now - Duration::days(7);

    let customers = state.org_service.list_customers().await?;
    let applications = state.application_service.list_applications().await?;

    let filtered_apps: Vec<_> = applications
        .into_iter()
        .filter(|app| query.application_id.is_none_or(|id| app.id == id))
        .collect();

    let mut app_summaries = Vec::with_capacity(filtered_apps.len());
    let mut latest_version_by_app: HashMap<Uuid, Option<String>> = HashMap::new();
    let mut app_name_by_id: HashMap<Uuid, (String, String)> = HashMap::new();

    // Per-customer aggregated state (scoped to filtered apps)
    let mut licenses_by_customer: HashMap<Uuid, Vec<(Uuid, crate::domain::licenses::License)>> =
        HashMap::new();
    let mut installations_by_customer: HashMap<Uuid, Vec<(Uuid, FleetInstallationItem)>> =
        HashMap::new();
    let mut attached_app_by_customer: HashMap<Uuid, Uuid> = HashMap::new();

    for app in &filtered_apps {
        app_name_by_id.insert(app.id, (app.name.clone(), app.slug.clone()));

        let releases = state
            .release_service
            .list_releases_by_application(app.id)
            .await?;
        let latest_release = releases
            .into_iter()
            .filter(|r| r.status == ReleaseStatus::Published)
            .max_by(|a, b| compare_versions(&a.version, &b.version));

        let latest_version = latest_release.as_ref().map(|r| r.version.clone());
        let latest_published_at = latest_release
            .as_ref()
            .and_then(|r| r.published_at.or(Some(r.created_at)));

        latest_version_by_app.insert(app.id, latest_version.clone());
        app_summaries.push(FleetApplicationSummary {
            id: app.id,
            name: app.name.clone(),
            slug: app.slug.clone(),
            latest_version,
            latest_published_at,
        });

        let app_customers = state
            .org_service
            .list_application_customers_for_application(app.id)
            .await?;
        for link in app_customers {
            attached_app_by_customer
                .entry(link.customer_id)
                .or_insert(app.id);
        }

        let licenses = state.license_service.list_by_application(app.id).await?;
        for lic in licenses {
            licenses_by_customer
                .entry(lic.customer_id)
                .or_default()
                .push((app.id, lic));
        }

        let activations = state.activation_service.list_by_application(app.id).await?;
        for act in activations {
            installations_by_customer
                .entry(act.customer_id)
                .or_default()
                .push((
                    app.id,
                    FleetInstallationItem {
                        id: act.id,
                        kind: "activation".to_string(),
                        installation_id: act.installation_id,
                        platform: act.platform,
                        app_version: non_empty_opt(&act.app_version),
                        status: act.status.as_str().to_string(),
                        machine_label: non_empty_opt(&act.machine_label),
                        last_seen_at: act.last_seen_at.or(Some(act.activated_at)),
                        expires_at: None,
                    },
                ));
        }

        let trials = state.trial_service.list(Some(app.id)).await?;
        for trial in trials {
            if let Some(cid) = trial.customer_id {
                installations_by_customer.entry(cid).or_default().push((
                    app.id,
                    FleetInstallationItem {
                        id: trial.id,
                        kind: "trial".to_string(),
                        installation_id: trial.installation_id,
                        platform: trial.platform,
                        app_version: non_empty_opt(&Some(trial.app_version)),
                        status: trial.status,
                        machine_label: non_empty_opt(&trial.machine_label),
                        last_seen_at: Some(trial.last_seen_at),
                        expires_at: Some(trial.trial_expires_at),
                    },
                ));
            }
        }
    }

    let mut summary = FleetSummary {
        total_customers: 0,
        licensed_customers: 0,
        trial_customers: 0,
        up_to_date_customers: 0,
        outdated_customers: 0,
        unknown_version_customers: 0,
        expiring_soon_customers: 0,
        offline_stale_customers: 0,
    };

    let mut items = Vec::with_capacity(customers.len());

    for customer in customers {
        let cust_licenses = licenses_by_customer
            .remove(&customer.id)
            .unwrap_or_default();
        let cust_installs = installations_by_customer
            .remove(&customer.id)
            .unwrap_or_default();
        let attached_app = attached_app_by_customer.get(&customer.id).copied();

        if query.application_id.is_some()
            && cust_licenses.is_empty()
            && cust_installs.is_empty()
            && attached_app.is_none()
        {
            continue;
        }

        let primary_app_id = cust_licenses
            .first()
            .map(|(aid, _)| *aid)
            .or_else(|| cust_installs.first().map(|(aid, _)| *aid))
            .or(attached_app);

        let (application_name, application_slug) = primary_app_id
            .and_then(|aid| app_name_by_id.get(&aid).cloned())
            .map(|(n, s)| (Some(n), Some(s)))
            .unwrap_or((None, None));
        let latest_version = primary_app_id
            .and_then(|aid| latest_version_by_app.get(&aid))
            .cloned()
            .flatten();

        // Pick best license (prefer active, then latest valid_until)
        let primary_license = cust_licenses.iter().map(|(_, lic)| lic).max_by_key(|lic| {
            (
                lic.status.as_str() == "active",
                lic.valid_until.map(|d| d.timestamp()).unwrap_or(i64::MAX),
                lic.created_at.timestamp(),
            )
        });

        let mut installs: Vec<FleetInstallationItem> =
            cust_installs.into_iter().map(|(_, item)| item).collect();
        installs.sort_by(|a, b| b.last_seen_at.cmp(&a.last_seen_at));

        let active_trials: Vec<&FleetInstallationItem> =
            installs.iter().filter(|i| i.kind == "trial").collect();

        let (license_kind, license_status, valid_until, offline_grace_period_days) =
            if let Some(lic) = primary_license {
                (
                    "licensed".to_string(),
                    Some(lic.status.as_str().to_string()),
                    lic.valid_until,
                    lic.offline_grace_period_days,
                )
            } else if let Some(trial) = active_trials.first() {
                (
                    "trial".to_string(),
                    Some(trial.status.clone()),
                    trial.expires_at,
                    None,
                )
            } else {
                ("none".to_string(), None, None, None)
            };

        let active_installations = installs
            .iter()
            .filter(|i| i.status == ActivationStatus::Active.as_str())
            .count();

        let last_seen_at = installs.iter().filter_map(|i| i.last_seen_at).max();
        let days_since_last_seen = last_seen_at.map(|ts| (now - ts).num_days().max(0));

        // Highest reported version across active installations (or any installation if none active)
        let current_version = installs
            .iter()
            .filter(|i| active_installations == 0 || i.status == "active")
            .filter_map(|i| i.app_version.as_ref())
            .max_by(|a, b| compare_versions(a, b))
            .cloned();

        let update_status = match (&current_version, &latest_version) {
            (Some(curr), Some(latest)) => {
                if compare_versions(curr, latest) == Ordering::Less {
                    "outdated".to_string()
                } else {
                    "up_to_date".to_string()
                }
            }
            _ => "unknown".to_string(),
        };

        let platforms: Vec<String> = installs
            .iter()
            .map(|i| i.platform.trim().to_string())
            .filter(|p| !p.is_empty())
            .collect::<BTreeSet<_>>()
            .into_iter()
            .collect();

        summary.total_customers += 1;
        match license_kind.as_str() {
            "licensed" => summary.licensed_customers += 1,
            "trial" => summary.trial_customers += 1,
            _ => {}
        }
        match update_status.as_str() {
            "up_to_date" => summary.up_to_date_customers += 1,
            "outdated" => summary.outdated_customers += 1,
            _ => summary.unknown_version_customers += 1,
        }
        if let Some(until) = valid_until
            && until <= soon_cutoff
        {
            summary.expiring_soon_customers += 1;
        }
        if last_seen_at.is_some_and(|ts| ts < stale_cutoff) {
            summary.offline_stale_customers += 1;
        }

        let profile = customer.profile.as_ref();
        items.push(FleetCustomerItem {
            customer_id: customer.id,
            customer_name: customer.name,
            customer_name_ar: profile.and_then(|p| non_empty_opt(&p.name_ar)),
            customer_slug: customer.slug,
            customer_status: customer.status.as_str().to_string(),
            institution_type: profile.and_then(|p| {
                let trimmed = p.institution_type.trim();
                if trimmed.is_empty() {
                    None
                } else {
                    Some(trimmed.to_string())
                }
            }),
            customer_size: profile.and_then(|p| non_empty_opt(&p.customer_size)),
            educational_track: profile.and_then(|p| non_empty_opt(&p.educational_track)),
            country_code: profile.and_then(|p| non_empty_opt(&p.country_code)),
            country_name: profile.and_then(|p| non_empty_opt(&p.country_name)),
            region_name: profile.and_then(|p| non_empty_opt(&p.region_name)),
            city: profile.and_then(|p| non_empty_opt(&p.city)),
            custom_domain: profile.and_then(|p| non_empty_opt(&p.custom_domain)),
            admin_name: profile.and_then(|p| non_empty_opt(&p.admin_name)),
            admin_email: profile.and_then(|p| non_empty_opt(&p.admin_email)),
            admin_phone: profile.and_then(|p| non_empty_opt(&p.admin_phone)),
            application_id: primary_app_id,
            application_name,
            application_slug,
            latest_version,
            current_version,
            update_status,
            license_kind,
            license_status,
            valid_until,
            offline_grace_period_days,
            active_installations,
            last_seen_at,
            days_since_last_seen,
            platforms,
            installations: installs,
        });
    }

    // Sort outdated & recently active customers first so outreach priorities surface immediately
    items.sort_by(|a, b| {
        let a_outdated = a.update_status == "outdated";
        let b_outdated = b.update_status == "outdated";
        b_outdated
            .cmp(&a_outdated)
            .then_with(|| b.last_seen_at.cmp(&a.last_seen_at))
            .then_with(|| a.customer_name.cmp(&b.customer_name))
    });

    Ok(Json(FleetOverviewResponse {
        generated_at: now,
        summary,
        applications: app_summaries,
        items,
    }))
}
