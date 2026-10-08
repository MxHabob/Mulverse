use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::catalog::{
    CreateEditionRequest, CreatePlanRequest, UpdateEditionRequest, UpdatePlanRequest,
};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn list_editions(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let editions = state.catalog_service.list_editions(product_id).await?;
    Ok(Json(editions))
}

pub async fn create_edition(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateEditionRequest>,
) -> Result<impl IntoResponse> {
    let edition = state.catalog_service.create_edition(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(edition)))
}

pub async fn get_edition(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let edition = state.catalog_service.get_edition(id).await?;
    Ok(Json(edition))
}

pub async fn update_edition(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateEditionRequest>,
) -> Result<impl IntoResponse> {
    let edition = state.catalog_service.update_edition(id, req).await?;
    Ok(Json(edition))
}

pub async fn list_plans(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let plans = state.catalog_service.list_plans_by_product(product_id).await?;
    Ok(Json(plans))
}

pub async fn create_plan(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreatePlanRequest>,
) -> Result<impl IntoResponse> {
    let plan = state.catalog_service.create_plan(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(plan)))
}

pub async fn get_plan(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let plan = state.catalog_service.get_plan(id).await?;
    Ok(Json(plan))
}

pub async fn update_plan(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdatePlanRequest>,
) -> Result<impl IntoResponse> {
    let plan = state.catalog_service.update_plan(id, req).await?;
    Ok(Json(plan))
}
