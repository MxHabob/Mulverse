use axum::Json;
use axum::body::Body;
use axum::extract::{Path, Query, State};
use axum::http::{HeaderValue, StatusCode, header};
use axum::response::{IntoResponse, Redirect, Response};
use serde::Serialize;
use tokio_util::io::ReaderStream;
use uuid::Uuid;

use crate::application::activations::{
    ActivateRequest, ActivationResponse, DeactivateRequest, VerifyOrRefreshRequest,
};
use crate::application::releases::{
    CheckUpdateRequest, PublicUpdateArtifact, PublicUpdateCheckResponse, TauriUpdateManifest,
    TauriUpdateRequest,
};
use crate::domain::activations::Activation;
use crate::domain::artifacts::ArtifactStatus;
use crate::domain::releases::ReleaseStatus;
use crate::error::Result;
use crate::http::state::AppState;

#[derive(Serialize, utoipa::ToSchema)]
pub struct PublicKeyResponse {
    pub kid: String,
    pub algorithm: String,
    pub public_key_b64: String,
}

#[utoipa::path(
    get,
    path = "/api/v1/public/keys/active",
    tag = "public",
    responses(
        (status = 200, description = "Active Ed25519 public key", body = PublicKeyResponse)
    )
)]
pub async fn get_active_public_key(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let (kid, public_key_b64) = state.signing_service.get_active_public_key().await?;
    Ok(Json(PublicKeyResponse {
        kid,
        algorithm: "Ed25519".to_string(),
        public_key_b64,
    }))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/licenses/activate",
    tag = "public",
    request_body = ActivateRequest,
    responses(
        (status = 201, description = "Seat activated successfully", body = ActivationResponse),
        (status = 400, description = "Invalid activation request"),
        (status = 403, description = "Application key or license is not usable"),
        (status = 404, description = "Application key or license was not found"),
        (status = 409, description = "Application key has no explicitly assigned license, assignment is inconsistent, or activation limit is reached")
    )
)]
pub async fn public_activate(
    State(state): State<AppState>,
    Json(mut req): Json<ActivateRequest>,
) -> Result<impl IntoResponse> {
    let customer_id = req.customer_id;
    let org_profile = req.organization_profile.take();
    let resp = state.activation_service.activate(req).await?;
    if let Some(profile) = org_profile {
        let _ = state
            .org_service
            .sync_profile_from_client(customer_id, profile)
            .await;
    }
    Ok((StatusCode::CREATED, Json(resp)))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/licenses/refresh",
    tag = "public",
    request_body = VerifyOrRefreshRequest,
    responses(
        (status = 200, description = "Refreshed activation token", body = ActivationResponse)
    )
)]
pub async fn public_refresh(
    State(state): State<AppState>,
    Json(mut req): Json<VerifyOrRefreshRequest>,
) -> Result<impl IntoResponse> {
    let org_profile = req.organization_profile.take();
    let resp = state.activation_service.verify_or_refresh(req).await?;
    if let Some(profile) = org_profile {
        let _ = state
            .org_service
            .sync_profile_from_client(resp.activation.customer_id, profile)
            .await;
    }
    Ok(Json(resp))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/licenses/deactivate",
    tag = "public",
    request_body = DeactivateRequest,
    responses(
        (status = 200, description = "Seat deactivated", body = Activation)
    )
)]
pub async fn public_deactivate(
    State(state): State<AppState>,
    Json(req): Json<DeactivateRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.activation_service.deactivate(req).await?;
    Ok(Json(resp))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/updates/check",
    tag = "public",
    params(CheckUpdateRequest),
    responses(
        (status = 200, description = "Update check resolution", body = PublicUpdateCheckResponse)
    )
)]
pub async fn public_check_updates(
    State(state): State<AppState>,
    Query(req): Query<CheckUpdateRequest>,
) -> Result<impl IntoResponse> {
    let update = state.release_service.check_for_updates(req).await?;
    let artifact = update.artifact.map(|artifact| {
        let download_url = if artifact.storage_path.starts_with("https://") {
            artifact.storage_path
        } else {
            state
                .storage_service
                .public_url(&artifact.storage_path)
                .ok()
                .flatten()
                .unwrap_or_else(|| {
                    format!(
                        "{}/api/v1/public/updates/artifacts/{}/download",
                        state.public_base_url, artifact.id
                    )
                })
        };
        PublicUpdateArtifact {
            file_name: artifact.file_name,
            download_url,
            checksum_sha256: artifact.checksum_sha256,
            signature: artifact.signature,
            file_size_bytes: artifact.file_size_bytes,
        }
    });
    Ok(Json(PublicUpdateCheckResponse {
        update_available: update.update_available,
        current_version: update.current_version,
        latest_version: update.latest_version,
        release_notes: update.release_notes,
        published_at: update.published_at,
        min_upgrade_version: update.min_upgrade_version,
        artifact,
    }))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/updates/tauri",
    tag = "public",
    params(TauriUpdateRequest),
    responses(
        (status = 200, description = "Tauri updater dynamic manifest", body = TauriUpdateManifest),
        (status = 204, description = "No update is available for this target")
    )
)]
pub async fn public_check_tauri_updates(
    State(state): State<AppState>,
    Query(req): Query<TauriUpdateRequest>,
) -> crate::error::Result<Response> {
    let platform = match req.target.split('-').next() {
        Some("windows") => "windows",
        Some("darwin") => "macos",
        Some("linux") => "linux",
        _ => return Ok(StatusCode::NO_CONTENT.into_response()),
    };
    let update = state
        .release_service
        .check_for_updates(CheckUpdateRequest {
            application_key: req.application_key,
            channel: req.channel,
            current_version: req.current_version,
            platform: platform.to_string(),
            architecture: req.arch,
        })
        .await?;

    let (Some(version), Some(artifact)) = (update.latest_version, update.artifact) else {
        return Ok(StatusCode::NO_CONTENT.into_response());
    };
    if !update.update_available {
        return Ok(StatusCode::NO_CONTENT.into_response());
    }
    let signature = artifact.signature.ok_or_else(|| {
        crate::error::AppError::internal(format!(
            "Published updater artifact {} has no Tauri signature",
            artifact.id
        ))
    })?;
    let url = if artifact.storage_path.starts_with("https://") {
        artifact.storage_path
    } else {
        state
            .storage_service
            .public_url(&artifact.storage_path)
            .ok()
            .flatten()
            .unwrap_or_else(|| {
                format!(
                    "{}/api/v1/public/updates/artifacts/{}/download",
                    state.public_base_url, artifact.id
                )
            })
    };
    let manifest = TauriUpdateManifest {
        version,
        notes: update.release_notes,
        pub_date: update.published_at,
        url,
        signature,
    };
    Ok((StatusCode::OK, Json(manifest)).into_response())
}

#[utoipa::path(
    get,
    path = "/api/v1/public/updates/artifacts/{id}/download",
    tag = "public",
    params(("id" = Uuid, Path, description = "Published artifact ID")),
    responses(
        (status = 200, description = "Release artifact binary", content_type = "application/octet-stream"),
        (status = 404, description = "Artifact not found or not publicly available")
    )
)]
pub async fn public_download_update_artifact(
    State(state): State<AppState>,
    Path(artifact_id): Path<Uuid>,
) -> crate::error::Result<Response> {
    let artifact = state.release_service.get_artifact(artifact_id).await?;
    let release = state
        .release_service
        .get_release(artifact.release_id)
        .await?;
    if release.status != ReleaseStatus::Published || artifact.status != ArtifactStatus::Available {
        return Err(crate::error::AppError::not_found(
            "ReleaseArtifact",
            artifact_id.to_string(),
        ));
    }
    if let Some(public_url) = state.storage_service.public_url(&artifact.storage_path)? {
        return Ok(Redirect::temporary(&public_url).into_response());
    }

    let file = state
        .storage_service
        .open_artifact(&artifact.storage_path)
        .await?;
    let file_size = file
        .metadata()
        .await
        .map_err(|error| {
            crate::error::AppError::internal(format!("Failed to read artifact metadata: {error}"))
        })?
        .len();
    let mut response = Body::from_stream(ReaderStream::new(file)).into_response();
    response.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/octet-stream"),
    );
    response.headers_mut().insert(
        header::CONTENT_LENGTH,
        HeaderValue::from_str(&file_size.to_string()).map_err(|error| {
            crate::error::AppError::internal(format!("Invalid artifact length: {error}"))
        })?,
    );
    response.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("public, max-age=31536000, immutable"),
    );
    Ok(response)
}
