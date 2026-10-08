use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::releases::{
    CheckUpdateRequest, CheckUpdateResponse, CreateArtifactRequest, CreateChannelRequest, CreateReleaseRequest,
};
use crate::domain::artifacts::ReleaseArtifact;
use crate::domain::releases::{Release, ReleaseChannel};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/products/{product_id}/channels",
    tag = "releases",
    params(
        ("product_id" = Uuid, Path, description = "Product ID")
    ),
    responses(
        (status = 200, description = "List release channels", body = Vec<ReleaseChannel>)
    )
)]
pub async fn list_channels(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let channels = state.release_service.list_channels(product_id).await?;
    Ok(Json(channels))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/products/{product_id}/channels",
    tag = "releases",
    params(
        ("product_id" = Uuid, Path, description = "Product ID")
    ),
    request_body = CreateChannelRequest,
    responses(
        (status = 201, description = "Release channel created", body = ReleaseChannel)
    )
)]
pub async fn create_channel(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateChannelRequest>,
) -> Result<impl IntoResponse> {
    let channel = state.release_service.create_channel(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(channel)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/products/{product_id}/releases",
    tag = "releases",
    params(
        ("product_id" = Uuid, Path, description = "Product ID")
    ),
    responses(
        (status = 200, description = "List releases for product", body = Vec<Release>)
    )
)]
pub async fn list_releases(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let releases = state.release_service.list_releases_by_product(product_id).await?;
    Ok(Json(releases))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/products/{product_id}/releases",
    tag = "releases",
    params(
        ("product_id" = Uuid, Path, description = "Product ID")
    ),
    request_body = CreateReleaseRequest,
    responses(
        (status = 201, description = "Draft release created", body = Release)
    )
)]
pub async fn create_release(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateReleaseRequest>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.create_release(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(release)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/releases/{id}",
    tag = "releases",
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release details", body = Release),
        (status = 404, description = "Release not found")
    )
)]
pub async fn get_release(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.get_release(id).await?;
    Ok(Json(release))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/publish",
    tag = "releases",
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release published", body = Release)
    )
)]
pub async fn publish_release(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.publish_release(id).await?;
    Ok(Json(release))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/withdraw",
    tag = "releases",
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release withdrawn", body = Release)
    )
)]
pub async fn withdraw_release(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.withdraw_release(id).await?;
    Ok(Json(release))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/artifacts",
    tag = "releases",
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    request_body = CreateArtifactRequest,
    responses(
        (status = 201, description = "Artifact attached to release", body = ReleaseArtifact)
    )
)]
pub async fn add_artifact(
    State(state): State<AppState>,
    Path(release_id): Path<Uuid>,
    Json(req): Json<CreateArtifactRequest>,
) -> Result<impl IntoResponse> {
    let artifact = state.release_service.add_artifact(release_id, req).await?;
    Ok((StatusCode::CREATED, Json(artifact)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/releases/{id}/artifacts",
    tag = "releases",
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "List artifacts for release", body = Vec<ReleaseArtifact>)
    )
)]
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
