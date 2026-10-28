use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::catalog::{
    CreateEditionRequest, CreatePlanRequest, UpdateEditionRequest, UpdatePlanRequest,
};
use crate::domain::catalog::{ApplicationEdition, ApplicationPlan};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/editions",
    tag = "catalog",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List editions for application", body = Vec<ApplicationEdition>)
    )
)]
pub async fn list_editions(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let editions = state.catalog_service.list_editions(application_id).await?;
    Ok(Json(editions))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/editions",
    tag = "catalog",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = CreateEditionRequest,
    responses(
        (status = 201, description = "Edition created", body = ApplicationEdition)
    )
)]
pub async fn create_edition(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<CreateEditionRequest>,
) -> Result<impl IntoResponse> {
    let edition = state
        .catalog_service
        .create_edition(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(edition)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/editions/{id}",
    tag = "catalog",
    params(
        ("id" = Uuid, Path, description = "Edition ID")
    ),
    responses(
        (status = 200, description = "Edition details", body = ApplicationEdition),
        (status = 404, description = "Edition not found")
    )
)]
pub async fn get_edition(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let edition = state.catalog_service.get_edition(id).await?;
    Ok(Json(edition))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/editions/{id}",
    tag = "catalog",
    params(
        ("id" = Uuid, Path, description = "Edition ID")
    ),
    request_body = UpdateEditionRequest,
    responses(
        (status = 200, description = "Edition updated", body = ApplicationEdition)
    )
)]
pub async fn update_edition(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateEditionRequest>,
) -> Result<impl IntoResponse> {
    let edition = state.catalog_service.update_edition(id, req).await?;
    Ok(Json(edition))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/editions/{id}",
    tag = "catalog",
    params(
        ("id" = Uuid, Path, description = "Edition ID")
    ),
    responses(
        (status = 204, description = "Edition deleted"),
        (status = 404, description = "Edition not found"),
        (status = 409, description = "Edition is referenced by related records")
    )
)]
pub async fn delete_edition(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state.catalog_service.delete_edition(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/plans",
    tag = "catalog",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List plans for application", body = Vec<ApplicationPlan>)
    )
)]
pub async fn list_plans(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let plans = state
        .catalog_service
        .list_plans_by_application(application_id)
        .await?;
    Ok(Json(plans))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/plans",
    tag = "catalog",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = CreatePlanRequest,
    responses(
        (status = 201, description = "Plan created", body = ApplicationPlan)
    )
)]
pub async fn create_plan(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<CreatePlanRequest>,
) -> Result<impl IntoResponse> {
    let plan = state
        .catalog_service
        .create_plan(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(plan)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/plans/{id}",
    tag = "catalog",
    params(
        ("id" = Uuid, Path, description = "Plan ID")
    ),
    responses(
        (status = 200, description = "Plan details", body = ApplicationPlan),
        (status = 404, description = "Plan not found")
    )
)]
pub async fn get_plan(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let plan = state.catalog_service.get_plan(id).await?;
    Ok(Json(plan))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/plans/{id}",
    tag = "catalog",
    params(
        ("id" = Uuid, Path, description = "Plan ID")
    ),
    request_body = UpdatePlanRequest,
    responses(
        (status = 200, description = "Plan updated", body = ApplicationPlan)
    )
)]
pub async fn update_plan(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdatePlanRequest>,
) -> Result<impl IntoResponse> {
    let plan = state.catalog_service.update_plan(id, req).await?;
    Ok(Json(plan))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/plans/{id}",
    tag = "catalog",
    params(
        ("id" = Uuid, Path, description = "Plan ID")
    ),
    responses(
        (status = 204, description = "Plan deleted"),
        (status = 404, description = "Plan not found"),
        (status = 409, description = "Plan is referenced by related records")
    )
)]
pub async fn delete_plan(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state.catalog_service.delete_plan(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
