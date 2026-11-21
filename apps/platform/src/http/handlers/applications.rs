use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use serde::Deserialize;
use uuid::Uuid;

use crate::application::applications::{CreateApplicationRequest, UpdateApplicationRequest};
use crate::domain::applications::{Application, ApplicationDashboard};
use crate::error::Result;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct ApplicationDashboardQuery {
    pub instance_id: Option<Uuid>,
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{id}/instances",
    tag = "applications",
    params(
        ("id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "Application instances and their customer labels", body = Vec<crate::domain::applications::ApplicationInstanceSummary>),
        (status = 404, description = "Application not found")
    )
)]
pub async fn list_application_instances(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let instances = state
        .application_service
        .list_application_instances(id)
        .await?;
    Ok(Json(instances))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/dashboard",
    tag = "applications",
    responses(
        (status = 200, description = "Applications and backend-calculated dashboard metrics", body = Vec<ApplicationDashboard>)
    )
)]
pub async fn list_application_dashboards(
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    let dashboards = state
        .application_service
        .list_application_dashboards()
        .await?;
    Ok(Json(dashboards))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{id}/dashboard",
    tag = "applications",
    params(
        ("id" = Uuid, Path, description = "Application ID"),
        ApplicationDashboardQuery
    ),
    responses(
        (status = 200, description = "Application and backend-calculated dashboard metrics", body = ApplicationDashboard),
        (status = 404, description = "Application or instance not found")
    )
)]
pub async fn get_application_dashboard(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Query(query): Query<ApplicationDashboardQuery>,
) -> Result<impl IntoResponse> {
    let dashboard = state
        .application_service
        .get_application_dashboard(id, query.instance_id)
        .await?;
    Ok(Json(dashboard))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications",
    tag = "applications",
    responses(
        (status = 200, description = "List registered applications", body = Vec<Application>)
    )
)]
pub async fn list_applications(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let applications = state.application_service.list_applications().await?;
    Ok(Json(applications))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{id}",
    tag = "applications",
    params(
        ("id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "Application details", body = Application),
        (status = 404, description = "Application not found")
    )
)]
pub async fn get_application(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let application = state.application_service.get_application(id).await?;
    Ok(Json(application))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications",
    tag = "applications",
    request_body = CreateApplicationRequest,
    responses(
        (status = 201, description = "Application created", body = Application),
        (status = 409, description = "Application slug already exists")
    )
)]
pub async fn create_application(
    State(state): State<AppState>,
    Json(req): Json<CreateApplicationRequest>,
) -> Result<impl IntoResponse> {
    let application = state.application_service.create_application(req).await?;
    Ok((StatusCode::CREATED, Json(application)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/applications/{id}",
    tag = "applications",
    params(
        ("id" = Uuid, Path, description = "Application ID")
    ),
    request_body = UpdateApplicationRequest,
    responses(
        (status = 200, description = "Application updated", body = Application),
        (status = 404, description = "Application not found")
    )
)]
pub async fn update_application(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateApplicationRequest>,
) -> Result<impl IntoResponse> {
    let application = state
        .application_service
        .update_application(id, req)
        .await?;
    Ok(Json(application))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/applications/{id}",
    tag = "applications",
    params(
        ("id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 204, description = "Application deleted"),
        (status = 404, description = "Application not found"),
        (status = 409, description = "Application is referenced by related records")
    )
)]
pub async fn delete_application(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state.application_service.delete_application(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
