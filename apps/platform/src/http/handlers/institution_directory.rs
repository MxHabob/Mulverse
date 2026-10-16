use axum::{
    Json,
    extract::{Query, State},
};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

use crate::domain::deployments::{DeploymentStatus, EndpointNetworkScope, EndpointStatus};
use crate::domain::organizations::{OrganizationStatus, ProductOrganizationStatus};
use crate::domain::products::ProductStatus;
use crate::error::{AppError, Result};
use crate::http::state::AppState;

#[derive(Debug, Deserialize, ToSchema)]
pub struct InstitutionDirectoryQuery {
    pub search: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct OrbisInstitution {
    pub organization_id: Uuid,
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
    responses((status = 200, description = "All active Orbis production endpoints, optionally filtered by institution name or slug", body = Vec<OrbisInstitution>)),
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

    let product = state.product_service.get_product_by_key("ORBIS").await?;
    if product.status != ProductStatus::Active {
        return Ok(Json(Vec::new()));
    }

    let relationships = state
        .org_service
        .list_product_organizations_for_product(product.id)
        .await?;
    let mut institutions = Vec::new();

    for relationship in relationships
        .into_iter()
        .filter(|item| item.status == ProductOrganizationStatus::Active)
    {
        let organization = state
            .org_service
            .get_organization(relationship.organization_id)
            .await?;
        let matches_search = search.as_ref().is_none_or(|search| {
            organization.name.to_lowercase().contains(search)
                || organization.slug.to_lowercase().contains(search)
                || organization
                    .profile
                    .as_ref()
                    .and_then(|profile| profile.name_ar.as_ref())
                    .is_some_and(|name| name.to_lowercase().contains(search))
        });
        if organization.status != OrganizationStatus::Active || !matches_search {
            continue;
        }

        let deployments = state
            .deployment_service
            .list_for_organization(organization.id, relationship.id)
            .await?;
        for deployment in deployments.into_iter().filter(|deployment| {
            deployment.status == DeploymentStatus::Active
                && deployment.environment.eq_ignore_ascii_case("production")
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
                    organization_id: organization.id,
                    name: organization.name.clone(),
                    name_ar: organization
                        .profile
                        .as_ref()
                        .and_then(|profile| profile.name_ar.clone()),
                    latitude: organization
                        .profile
                        .as_ref()
                        .and_then(|profile| profile.latitude),
                    longitude: organization
                        .profile
                        .as_ref()
                        .and_then(|profile| profile.longitude),
                    slug: organization.slug.clone(),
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
