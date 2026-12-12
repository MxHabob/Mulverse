use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::releases::{
    CreateArtifactRequest, CreateChannelRequest, CreateReleaseRequest,
};
use crate::domain::artifacts::ReleaseArtifact;
use crate::domain::releases::{Release, ReleaseChannel};
use crate::error::Result;
use crate::http::middleware::auth::ReleaseAutomationAuth;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/channels",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List release channels", body = Vec<ReleaseChannel>)
    )
)]
pub async fn list_channels(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let channels = state.release_service.list_channels(application_id).await?;
    Ok(Json(channels))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/channels",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = CreateChannelRequest,
    responses(
        (status = 201, description = "Release channel created", body = ReleaseChannel)
    )
)]
pub async fn create_channel(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<CreateChannelRequest>,
) -> Result<impl IntoResponse> {
    let channel = state
        .release_service
        .create_channel(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(channel)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/releases",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List releases for application", body = Vec<Release>)
    )
)]
pub async fn list_releases(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let releases = state
        .release_service
        .list_releases_by_application(application_id)
        .await?;
    Ok(Json(releases))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/releases",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = CreateReleaseRequest,
    responses(
        (status = 201, description = "Draft release created", body = Release)
    )
)]
pub async fn create_release(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<CreateReleaseRequest>,
) -> Result<impl IntoResponse> {
    let release = state
        .release_service
        .create_release(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(release)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/releases/{id}",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release details", body = Release),
        (status = 404, description = "Release not found")
    )
)]
pub async fn get_release(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.get_release(id).await?;
    Ok(Json(release))
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub struct PublishReleaseRequest {
    pub artifact_ids: Vec<Uuid>,
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/publish",
    request_body = Option<PublishReleaseRequest>,
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release published", body = Release)
    )
)]
pub async fn publish_release(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    manifest: Option<Json<PublishReleaseRequest>>,
) -> Result<impl IntoResponse> {
    let release = state
        .release_service
        .publish_release_with_artifacts(
            id,
            manifest
                .as_ref()
                .map(|manifest| manifest.artifact_ids.as_slice()),
        )
        .await?;
    Ok(Json(release))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/withdraw",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release withdrawn", body = Release)
    )
)]
pub async fn withdraw_release(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.withdraw_release(id).await?;
    Ok(Json(release))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/restore",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "Release restored", body = Release)
    )
)]
pub async fn restore_release(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let release = state.release_service.restore_release(id).await?;
    Ok(Json(release))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/artifacts",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    request_body = CreateArtifactRequest,
    responses(
        (status = 201, description = "Artifact attached to release", body = ReleaseArtifact)
    )
)]
pub async fn add_artifact(
    _auth: ReleaseAutomationAuth,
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
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID")
    ),
    responses(
        (status = 200, description = "List artifacts for release", body = Vec<ReleaseArtifact>)
    )
)]
pub async fn list_artifacts(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path(release_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let artifacts = state.release_service.list_artifacts(release_id).await?;
    Ok(Json(artifacts))
}
