use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::releases::{
    CheckUpdateRequest, CreateArtifactRequest, CreateChannelRequest, CreateReleaseRequest,
};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn list_channels(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let channels = state.release_service.list_channels(product_id).await?;
    Ok(Json(channels))
}

pub async fn create_channel(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateChannelRequest>,
) -> Result<impl IntoResponse> {
    let channel = state.release_service.create_channel(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(channel)))
}

pub async fn list_releases(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let releases = state.release_service.list_releases_by_product(product_id).await?;
    Ok(Json(releases))
}

pub async fn create_release(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateReleaseRequest>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.create_release(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(release)))
}

pub async fn get_release(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.get_release(id).await?;
    Ok(Json(release))
}

pub async fn publish_release(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.publish_release(id).await?;
    Ok(Json(release))
}

pub async fn withdraw_release(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.withdraw_release(id).await?;
    Ok(Json(release))
}

pub async fn add_artifact(
    State(state): State<AppState>,
    Path(release_id): Path<Uuid>,
    Json(req): Json<CreateArtifactRequest>,
) -> Result<impl IntoResponse> {
    let artifact = state.release_service.add_artifact(release_id, req).await?;
    Ok((StatusCode::CREATED, Json(artifact)))
}

pub async fn list_artifacts(
    State(state): State<AppState>,
    Path(release_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let artifacts = state.release_service.list_artifacts(release_id).await?;
    Ok(Json(artifacts))
}

pub async fn check_updates(
    State(state): State<AppState>,
    Query(req): Query<CheckUpdateRequest>,
) -> Result<impl IntoResponse> {
    let update_info = state.release_service.check_for_updates(req).await?;
    Ok(Json(update_info))
}
