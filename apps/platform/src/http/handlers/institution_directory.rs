use axum::{
    Json,
    extract::{Query, State},
};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

use crate::domain::applications::ApplicationStatus;
use crate::domain::customers::{ApplicationCustomerStatus, CustomerStatus};
use crate::domain::deployments::{DeploymentStatus, EndpointNetworkScope, EndpointStatus};
use crate::error::{AppError, Result};
use crate::http::state::AppState;

#[derive(Debug, Deserialize, ToSchema)]
pub struct InstitutionDirectoryQuery {
    pub search: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct OrbisInstitution {
    pub customer_id: Uuid,
    pub name: String,
    pub name_ar: Option<String>,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
    pub slug: String,
    pub deployment_id: Uuid,
    pub deployment_name: String,
    pub endpoint_url: String,
}

#[utoipa::path(
    get,
    path = "/api/v1/public/orbis-institutions",
    params(("search" = Option<String>, Query, description = "Optional institution name or slug filter")),
    responses((status = 200, description = "All active Orbis applicationion endpoints, optionally filtered by institution name or slug", body = Vec<OrbisInstitution>)),
    tag = "Orbis Mobile"
)]
pub async fn search_orbis_institutions(
    State(state): State<AppState>,
    Query(query): Query<InstitutionDirectoryQuery>,
) -> Result<Json<Vec<OrbisInstitution>>> {
    let search = query
        .search
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_lowercase);
    if search
        .as_ref()
        .is_some_and(|value| !(2..=100).contains(&value.chars().count()))
    {
        return Err(AppError::validation(
            "Institution search must contain 2 to 100 characters",
        ));
    }

    let application = state
        .application_service
        .get_application_by_key("ORBIS")
        .await?;
    if application.status != ApplicationStatus::Active {
        return Ok(Json(Vec::new()));
    }

    let relationships = state
        .org_service
        .list_application_customers_for_application(application.id)
        .await?;
    let mut institutions = Vec::new();

    for relationship in relationships
        .into_iter()
        .filter(|item| item.status == ApplicationCustomerStatus::Active)
    {
        let customer = state
            .org_service
            .get_customer(relationship.customer_id)
            .await?;
        let matches_search = search.as_ref().is_none_or(|search| {
            customer.name.to_lowercase().contains(search)
                || customer.slug.to_lowercase().contains(search)
                || customer
                    .profile
                    .as_ref()
                    .and_then(|profile| profile.name_ar.as_ref())
                    .is_some_and(|name| name.to_lowercase().contains(search))
        });
        if customer.status != CustomerStatus::Active || !matches_search {
            continue;
        }

        let deployments = state
            .deployment_service
            .list_for_customer(customer.id, relationship.id)
            .await?;
        for deployment in deployments.into_iter().filter(|deployment| {
            deployment.status == DeploymentStatus::Active
                && deployment
                    .environment
                    .eq_ignore_ascii_case("applicationion")
        }) {
            let endpoint_url = state
                .deployment_service
                .list_endpoints(deployment.id)
                .await?
                .into_iter()
                .find(|endpoint| {
                    endpoint.status == EndpointStatus::Active
                        && endpoint.network_scope == EndpointNetworkScope::Public
                })
                .map(|endpoint| endpoint.url);

            if let Some(endpoint_url) = endpoint_url {
                institutions.push(OrbisInstitution {
                    customer_id: customer.id,
                    name: customer.name.clone(),
                    name_ar: customer
                        .profile
                        .as_ref()
                        .and_then(|profile| profile.name_ar.clone()),
                    latitude: customer
                        .profile
                        .as_ref()
                        .and_then(|profile| profile.latitude),
                    longitude: customer
                        .profile
                        .as_ref()
                        .and_then(|profile| profile.longitude),
                    slug: customer.slug.clone(),
                    deployment_id: deployment.id,
                    deployment_name: deployment.name,
                    endpoint_url,
                });
            }
        }
    }

    institutions.sort_by(|left, right| {
        left.name
            .to_lowercase()
            .cmp(&right.name.to_lowercase())
            .then_with(|| left.deployment_name.cmp(&right.deployment_name))
    });
    Ok(Json(institutions))
}
