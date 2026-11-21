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

fn decode_file_name_header(encoded: &str) -> Result<String> {
    let bytes = encoded.as_bytes();
    let mut decoded = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        if bytes[index] == b'%' {
            let hex = bytes
                .get(index + 1..index + 3)
                .ok_or_else(|| crate::error::AppError::validation("Invalid x-file-name header"))?;
            let hex = std::str::from_utf8(hex)
                .map_err(|_| crate::error::AppError::validation("Invalid x-file-name header"))?;
            decoded.push(
                u8::from_str_radix(hex, 16).map_err(|_| {
                    crate::error::AppError::validation("Invalid x-file-name header")
                })?,
            );
            index += 3;
        } else {
            decoded.push(bytes[index]);
            index += 1;
        }
    }
    String::from_utf8(decoded)
        .map_err(|_| crate::error::AppError::validation("Invalid UTF-8 x-file-name header"))
}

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
        ("x-file-name" = String, Header, description = "URL-encoded UTF-8 artifact file name"),
        ("x-checksum-sha256" = Option<String>, Header, description = "Optional expected SHA-256"),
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
    let encoded_file_name = headers
        .get("x-file-name")
        .and_then(|value| value.to_str().ok())
        .ok_or_else(|| crate::error::AppError::validation("Missing x-file-name header"))?;
    let file_name = decode_file_name_header(encoded_file_name)?;
    let expected_checksum = headers
        .get("x-checksum-sha256")
        .map(|value| {
            let checksum = value
                .to_str()
                .map_err(|_| {
                    crate::error::AppError::validation("Invalid x-checksum-sha256 header")
                })?
                .to_ascii_lowercase();
            if checksum.len() != 64 || !checksum.bytes().all(|byte| byte.is_ascii_hexdigit()) {
                return Err(crate::error::AppError::validation(
                    "Invalid x-checksum-sha256 header",
                ));
            }
            Ok(checksum)
        })
        .transpose()?;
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

    let release = state.release_service.get_release(release_id).await?;
    let application = state
        .application_service
        .get_application(release.application_id)
        .await?;
    let release_version = release.version.trim().trim_start_matches('v');
    let object_key = format!(
        "{}/releases/v{}/{}",
        application.slug.trim().to_lowercase(),
        release_version,
        file_name
    );
    let uploaded = state
        .storage_service
        .save_artifact(&object_key, expected_checksum.as_deref(), body)
        .await?;
    let request = CreateArtifactRequest {
        platform,
        architecture,
        file_name,
        storage_path: uploaded.storage_path.clone(),
        checksum_sha256: uploaded.checksum_sha256.clone(),
        signature,
        file_size_bytes: i64::try_from(uploaded.file_size_bytes)
            .map_err(|_| crate::error::AppError::validation("Artifact size exceeds the limit"))?,
    };

    match state
        .release_service
        .add_artifact(release_id, request)
        .await
    {
        Ok(artifact) => {
            let status = if uploaded.is_new_object && artifact.storage_path == uploaded.storage_path
            {
                StatusCode::CREATED
            } else {
                if artifact.storage_path != uploaded.storage_path {
                    if let Err(error) = state
                        .storage_service
                        .discard_uncommitted_upload(&uploaded.storage_path)
                        .await
                    {
                        tracing::warn!(error = %error, "Failed to clean up duplicate artifact upload");
                    }
                }
                StatusCode::OK
            };
            Ok((status, Json(artifact)))
        }
        Err(error) => {
            if let Err(cleanup_error) = state
                .storage_service
                .discard_uncommitted_upload(&uploaded.storage_path)
                .await
            {
                tracing::warn!(error = %cleanup_error, "Failed to clean up rejected artifact upload");
            }
            Err(error)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::decode_file_name_header;

    #[test]
    fn decodes_url_encoded_unicode_artifact_names() {
        assert_eq!(
            decode_file_name_header("%D8%A7%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1.zip").unwrap(),
            "الإصدار.zip"
        );
    }

    #[test]
    fn rejects_malformed_encoded_artifact_names() {
        assert!(decode_file_name_header("artifact%2").is_err());
        assert!(decode_file_name_header("artifact%GG.zip").is_err());
        assert!(decode_file_name_header("%FF.zip").is_err());
    }
}
