use axum::Json;
use axum::body::Body;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::IntoResponse;
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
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

#[utoipa::path(
    post,
    path = "/api/v1/admin/releases/{id}/publish",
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
) -> Result<impl IntoResponse> {
    let release = state.release_service.publish_release(id).await?;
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

#[utoipa::path(
    put,
    path = "/api/v1/admin/releases/{id}/artifacts/{platform}/{architecture}",
    tag = "releases",
    security(("releaseBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Release ID"),
        ("platform" = String, Path, description = "Target platform"),
        ("architecture" = String, Path, description = "Target architecture"),
        ("x-file-name" = String, Header, description = "Artifact file name"),
        ("x-checksum-sha256" = String, Header, description = "Expected SHA-256"),
        ("x-signature-base64" = String, Header, description = "Base64-encoded Tauri signature")
    ),
    request_body(content = String, content_type = "application/octet-stream"),
    responses(
        (status = 201, description = "Artifact uploaded and attached", body = ReleaseArtifact),
        (status = 200, description = "Matching artifact already exists", body = ReleaseArtifact)
    )
)]
pub async fn upload_artifact(
    _auth: ReleaseAutomationAuth,
    State(state): State<AppState>,
    Path((release_id, platform, architecture)): Path<(Uuid, String, String)>,
    headers: HeaderMap,
    body: Body,
) -> crate::error::Result<impl IntoResponse> {
    let file_name = headers
        .get("x-file-name")
        .and_then(|value| value.to_str().ok())
        .ok_or_else(|| crate::error::AppError::validation("Missing x-file-name header"))?;
    let expected_checksum = headers
        .get("x-checksum-sha256")
        .and_then(|value| value.to_str().ok())
        .map(str::to_ascii_lowercase)
        .filter(|value| value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_hexdigit()))
        .ok_or_else(|| {
            crate::error::AppError::validation("Missing or invalid x-checksum-sha256 header")
        })?;
    let signature = headers
        .get("x-signature-base64")
        .map(|value| {
            let encoded = value
                .to_str()
                .map_err(|_| crate::error::AppError::validation("Invalid artifact signature"))?;
            let decoded = STANDARD
                .decode(encoded)
                .map_err(|_| crate::error::AppError::validation("Invalid artifact signature"))?;
            String::from_utf8(decoded)
                .map_err(|_| crate::error::AppError::validation("Invalid artifact signature"))
        })
        .transpose()?;

    let (storage_path, file_size_bytes, checksum_sha256) =
        state.storage_service.save_artifact(file_name, body).await?;
    if checksum_sha256 != expected_checksum {
        state.storage_service.delete_artifact(&storage_path).await?;
        return Err(crate::error::AppError::validation(
            "Uploaded artifact checksum does not match x-checksum-sha256",
        ));
    }
    let request = CreateArtifactRequest {
        platform,
        architecture,
        file_name: file_name.to_string(),
        storage_path: storage_path.clone(),
        checksum_sha256,
        signature,
        file_size_bytes: i64::try_from(file_size_bytes)
            .map_err(|_| crate::error::AppError::validation("Artifact size exceeds the limit"))?,
    };

    match state
        .release_service
        .add_artifact(release_id, request)
        .await
    {
        Ok(artifact) => {
            let status = if artifact.storage_path == storage_path {
                StatusCode::CREATED
            } else {
                if let Err(error) = state.storage_service.delete_artifact(&storage_path).await {
                    tracing::warn!(error = %error, "Failed to clean up duplicate artifact upload");
                }
                StatusCode::OK
            };
            Ok((status, Json(artifact)))
        }
        Err(error) => {
            if let Err(cleanup_error) = state.storage_service.delete_artifact(&storage_path).await {
                tracing::warn!(error = %cleanup_error, "Failed to clean up rejected artifact upload");
            }
            Err(error)
        }
    }
}
