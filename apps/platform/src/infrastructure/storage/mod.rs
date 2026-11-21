use aws_sdk_s3::{
    Client,
    config::{Credentials, Region},
    error::ProvideErrorMetadata,
    primitives::ByteStream,
};
use axum::body::Body;
use futures_util::StreamExt;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use tokio::fs;
use tokio::io::AsyncWriteExt;
use url::Url;

use crate::error::{AppError, Result};

const MAX_ARTIFACT_SIZE_BYTES: u64 = 2 * 1024 * 1024 * 1024;
const R2_STORAGE_PREFIX: &str = "r2://";

pub struct SavedArtifact {
    pub storage_path: String,
    pub file_size_bytes: u64,
    pub checksum_sha256: String,
    pub is_new_object: bool,
}

#[async_trait::async_trait]
pub trait StorageService: Send + Sync {
    async fn save_artifact(
        &self,
        object_key: &str,
        expected_checksum: Option<&str>,
        body: Body,
    ) -> Result<SavedArtifact>;
    async fn open_artifact(&self, storage_path: &str) -> Result<fs::File>;
    async fn delete_artifact(&self, storage_path: &str) -> Result<()>;
    async fn discard_uncommitted_upload(&self, storage_path: &str) -> Result<()>;
    fn public_url(&self, storage_path: &str) -> Result<Option<String>>;
}

pub struct LocalStorageService {
    base_dir: PathBuf,
}

impl LocalStorageService {
    pub async fn new(base_dir: impl AsRef<Path>) -> Result<Self> {
        let base_dir = base_dir.as_ref().to_path_buf();
        fs::create_dir_all(&base_dir)
            .await
            .map_err(|e| AppError::internal(format!("Failed to create storage dir: {e}")))?;
        let base_dir = fs::canonicalize(base_dir)
            .await
            .map_err(|e| AppError::internal(format!("Failed to resolve storage dir: {e}")))?;
        Ok(Self { base_dir })
    }
}

#[async_trait::async_trait]
impl StorageService for LocalStorageService {
    async fn save_artifact(
        &self,
        object_key: &str,
        expected_checksum: Option<&str>,
        body: Body,
    ) -> Result<SavedArtifact> {
        let file_name = object_key.rsplit('/').next().unwrap_or_default();
        let safe_name = Path::new(file_name)
            .file_name()
            .and_then(|name| name.to_str())
            .filter(|name| *name == file_name && !name.is_empty())
            .ok_or_else(|| AppError::validation("Invalid artifact file name"))?;
        let unique_name = format!("{}_{}", uuid::Uuid::new_v4(), safe_name);
        let path = self.base_dir.join(&unique_name);
        let temp_path = self.base_dir.join(format!("{}.part", uuid::Uuid::new_v4()));
        let mut file = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp_path)
            .await
            .map_err(|e| AppError::internal(format!("Failed to create artifact file: {e}")))?;

        let write_result = async {
            let mut stream = body.into_data_stream();
            let mut hasher = Sha256::new();
            let mut file_size = 0u64;
            while let Some(chunk) = stream.next().await {
                let chunk = chunk
                    .map_err(|e| AppError::internal(format!("Artifact upload failed: {e}")))?;
                file_size = file_size
                    .checked_add(chunk.len() as u64)
                    .ok_or_else(|| AppError::validation("Artifact size exceeds the limit"))?;
                if file_size > MAX_ARTIFACT_SIZE_BYTES {
                    return Err(AppError::validation(
                        "Artifact exceeds the 2 GiB upload limit",
                    ));
                }
                hasher.update(&chunk);
                file.write_all(&chunk)
                    .await
                    .map_err(|e| AppError::internal(format!("Failed to write artifact: {e}")))?;
            }
            if file_size == 0 {
                return Err(AppError::validation("Artifact upload cannot be empty"));
            }
            file.sync_all()
                .await
                .map_err(|e| AppError::internal(format!("Failed to flush artifact: {e}")))?;
            let checksum = format!("{:x}", hasher.finalize());
            if expected_checksum.is_some_and(|expected| expected != checksum) {
                return Err(AppError::validation(
                    "Uploaded artifact checksum does not match x-checksum-sha256",
                ));
            }
            Ok((file_size, checksum))
        }
        .await;

        drop(file);
        let (file_size, checksum) = match write_result {
            Ok(result) => result,
            Err(error) => {
                if let Err(cleanup_error) = fs::remove_file(&temp_path).await {
                    tracing::warn!(error = %cleanup_error, "Failed to clean up incomplete artifact upload");
                }
                return Err(error);
            }
        };

        fs::rename(&temp_path, &path)
            .await
            .map_err(|e| AppError::internal(format!("Failed to finalize artifact: {e}")))?;
        Ok(SavedArtifact {
            storage_path: path.to_string_lossy().to_string(),
            file_size_bytes: file_size,
            checksum_sha256: checksum,
            is_new_object: true,
        })
    }

    async fn open_artifact(&self, storage_path: &str) -> Result<fs::File> {
        let path = fs::canonicalize(storage_path)
            .await
            .map_err(|_| AppError::not_found("ArtifactFile", storage_path))?;
        if !path.starts_with(&self.base_dir) {
            return Err(AppError::not_found("ArtifactFile", storage_path));
        }
        fs::File::open(path)
            .await
            .map_err(|_| AppError::not_found("ArtifactFile", storage_path))
    }

    async fn delete_artifact(&self, storage_path: &str) -> Result<()> {
        match fs::remove_file(storage_path).await {
            Ok(()) => Ok(()),
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(error) => Err(AppError::internal(format!(
                "Failed to delete artifact file: {error}"
            ))),
        }
    }

    async fn discard_uncommitted_upload(&self, storage_path: &str) -> Result<()> {
        self.delete_artifact(storage_path).await
    }

    fn public_url(&self, _storage_path: &str) -> Result<Option<String>> {
        Ok(None)
    }
}

pub struct R2StorageService {
    client: Client,
    bucket: String,
    public_base_url: String,
    staging_storage: LocalStorageService,
    local_fallback: LocalStorageService,
}

impl R2StorageService {
    pub async fn new(
        account_id: &str,
        bucket: &str,
        access_key_id: &str,
        secret_access_key: &str,
        public_base_url: &str,
        staging_dir: impl AsRef<Path>,
        local_fallback_dir: impl AsRef<Path>,
    ) -> Result<Self> {
        if account_id.len() != 32 || !account_id.bytes().all(|byte| byte.is_ascii_hexdigit()) {
            return Err(AppError::validation("Invalid Cloudflare account ID"));
        }
        if bucket.trim().is_empty()
            || bucket.contains('/')
            || access_key_id.is_empty()
            || secret_access_key.is_empty()
        {
            return Err(AppError::validation(
                "Cloudflare R2 bucket and credentials must be configured",
            ));
        }
        validate_public_base_url(public_base_url)?;

        let credentials = Credentials::new(
            access_key_id,
            secret_access_key,
            None,
            None,
            "cloudflare-r2",
        );
        let config = aws_sdk_s3::config::Builder::new()
            .region(Region::new("auto"))
            .credentials_provider(credentials)
            .endpoint_url(format!("https://{account_id}.r2.cloudflarestorage.com"))
            .force_path_style(true)
            .behavior_version(aws_sdk_s3::config::BehaviorVersion::latest())
            .build();
        let staging_storage = LocalStorageService::new(staging_dir).await?;
        let local_fallback = LocalStorageService::new(local_fallback_dir).await?;

        Ok(Self {
            client: Client::from_conf(config),
            bucket: bucket.to_string(),
            public_base_url: public_base_url.trim_end_matches('/').to_string(),
            staging_storage,
            local_fallback,
        })
    }

    async fn existing_object_matches(
        &self,
        object_key: &str,
        checksum: &str,
        file_size_bytes: u64,
    ) -> Result<Option<bool>> {
        match self
            .client
            .head_object()
            .bucket(&self.bucket)
            .key(object_key)
            .send()
            .await
        {
            Ok(response) => {
                let stored_checksum = response
                    .metadata()
                    .and_then(|metadata| metadata.get("sha256"));
                let stored_size = response.content_length().unwrap_or_default();
                Ok(Some(
                    stored_checksum.is_some_and(|value| value == checksum)
                        && stored_size == file_size_bytes as i64,
                ))
            }
            Err(error) if is_missing_object(&error) => Ok(None),
            Err(error) => Err(AppError::internal(format!(
                "Failed to inspect R2 artifact: {error}"
            ))),
        }
    }

    async fn put_new_object(
        &self,
        object_key: &str,
        staged_path: &str,
        file_size_bytes: u64,
        checksum: &str,
    ) -> Result<bool> {
        let body = ByteStream::from_path(staged_path).await.map_err(|error| {
            AppError::internal(format!("Failed to open staged artifact: {error}"))
        })?;
        match self
            .client
            .put_object()
            .bucket(&self.bucket)
            .key(object_key)
            .body(body)
            .content_length(file_size_bytes as i64)
            .content_type("application/octet-stream")
            .metadata("sha256", checksum)
            .if_none_match("*")
            .send()
            .await
        {
            Ok(_) => Ok(true),
            Err(error) if is_precondition_failed(&error) => {
                match self
                    .existing_object_matches(object_key, checksum, file_size_bytes)
                    .await?
                {
                    Some(true) => Ok(false),
                    Some(false) => Err(AppError::conflict(
                        "An artifact already exists at this release URL with different content",
                    )),
                    None => Err(AppError::internal(
                        "R2 rejected an artifact upload but the existing object could not be found",
                    )),
                }
            }
            Err(error) => Err(AppError::internal(format!(
                "Failed to upload artifact to R2: {error}"
            ))),
        }
    }
}

#[async_trait::async_trait]
impl StorageService for R2StorageService {
    async fn save_artifact(
        &self,
        object_key: &str,
        expected_checksum: Option<&str>,
        body: Body,
    ) -> Result<SavedArtifact> {
        validate_object_key(object_key)?;
        let staged = self
            .staging_storage
            .save_artifact(object_key, expected_checksum, body)
            .await?;
        let is_new_object = match self
            .existing_object_matches(object_key, &staged.checksum_sha256, staged.file_size_bytes)
            .await?
        {
            Some(true) => false,
            Some(false) => {
                self.staging_storage
                    .discard_uncommitted_upload(&staged.storage_path)
                    .await?;
                return Err(AppError::conflict(
                    "An artifact already exists at this release URL with different content",
                ));
            }
            None => {
                self.put_new_object(
                    object_key,
                    &staged.storage_path,
                    staged.file_size_bytes,
                    &staged.checksum_sha256,
                )
                .await?
            }
        };
        if let Err(error) = self
            .staging_storage
            .discard_uncommitted_upload(&staged.storage_path)
            .await
        {
            tracing::warn!(error = %error, "Failed to remove staged R2 artifact upload");
        }

        Ok(SavedArtifact {
            storage_path: format!("{R2_STORAGE_PREFIX}{object_key}"),
            file_size_bytes: staged.file_size_bytes,
            checksum_sha256: staged.checksum_sha256,
            is_new_object,
        })
    }

    async fn open_artifact(&self, storage_path: &str) -> Result<fs::File> {
        if storage_path.starts_with(R2_STORAGE_PREFIX) {
            return Err(AppError::internal(
                "R2 artifacts must be served from their configured public URL",
            ));
        }
        self.local_fallback.open_artifact(storage_path).await
    }

    async fn delete_artifact(&self, storage_path: &str) -> Result<()> {
        let Some(object_key) = storage_path.strip_prefix(R2_STORAGE_PREFIX) else {
            return self.local_fallback.delete_artifact(storage_path).await;
        };
        self.client
            .delete_object()
            .bucket(&self.bucket)
            .key(object_key)
            .send()
            .await
            .map(|_| ())
            .map_err(|error| AppError::internal(format!("Failed to delete R2 artifact: {error}")))
    }

    async fn discard_uncommitted_upload(&self, storage_path: &str) -> Result<()> {
        if storage_path.starts_with(R2_STORAGE_PREFIX) {
            return Ok(());
        }
        self.local_fallback
            .discard_uncommitted_upload(storage_path)
            .await
    }

    fn public_url(&self, storage_path: &str) -> Result<Option<String>> {
        let Some(object_key) = storage_path.strip_prefix(R2_STORAGE_PREFIX) else {
            return Ok(None);
        };
        validate_object_key(object_key)?;
        let mut url = Url::parse(&self.public_base_url)
            .map_err(|_| AppError::internal("Configured R2 public URL is invalid"))?;
        {
            let mut segments = url.path_segments_mut().map_err(|_| {
                AppError::internal("Configured R2 public URL cannot contain a path")
            })?;
            segments.pop_if_empty();
            segments.extend(object_key.split('/'));
        }
        Ok(Some(url.to_string()))
    }
}

fn validate_public_base_url(value: &str) -> Result<()> {
    let url = Url::parse(value)
        .map_err(|_| AppError::validation("Invalid Cloudflare R2 public base URL"))?;
    if url.scheme() != "https"
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err(AppError::validation(
            "Cloudflare R2 public base URL must be a public HTTPS origin",
        ));
    }
    Ok(())
}

fn validate_object_key(object_key: &str) -> Result<()> {
    if object_key.is_empty()
        || object_key.starts_with('/')
        || object_key.split('/').any(|segment| {
            segment.is_empty()
                || segment == "."
                || segment == ".."
                || segment.contains('\\')
                || segment.chars().any(char::is_control)
        })
    {
        return Err(AppError::validation("Invalid artifact storage key"));
    }
    Ok(())
}

fn is_missing_object(
    error: &aws_sdk_s3::error::SdkError<aws_sdk_s3::operation::head_object::HeadObjectError>,
) -> bool {
    error
        .as_service_error()
        .and_then(ProvideErrorMetadata::code)
        .is_some_and(|code| code == "NotFound" || code == "NoSuchKey")
}

fn is_precondition_failed(
    error: &aws_sdk_s3::error::SdkError<aws_sdk_s3::operation::put_object::PutObjectError>,
) -> bool {
    error
        .as_service_error()
        .and_then(ProvideErrorMetadata::code)
        .is_some_and(|code| code == "PreconditionFailed" || code == "ConditionalRequestConflict")
}

#[cfg(test)]
mod tests {
    use axum::body::Body;
    use sha2::{Digest, Sha256};
    use tokio::io::AsyncReadExt;

    use super::{LocalStorageService, StorageService};

    #[tokio::test]
    async fn streams_artifacts_and_verifies_storage_scope() {
        let base_dir =
            std::env::temp_dir().join(format!("mulverse-artifact-test-{}", uuid::Uuid::new_v4()));
        let storage = LocalStorageService::new(&base_dir).await.unwrap();
        let contents = b"release artifact bytes";
        let uploaded = storage
            .save_artifact(
                "orbis/releases/v1.1.12/Orbis.nsis.zip",
                None,
                Body::from(contents.to_vec()),
            )
            .await
            .unwrap();

        assert!(uploaded.storage_path.ends_with("Orbis.nsis.zip"));
        assert_eq!(uploaded.file_size_bytes, contents.len() as u64);
        assert_eq!(
            uploaded.checksum_sha256,
            format!("{:x}", Sha256::digest(contents))
        );

        let mut file = storage.open_artifact(&uploaded.storage_path).await.unwrap();
        let mut downloaded = Vec::new();
        file.read_to_end(&mut downloaded).await.unwrap();
        assert_eq!(downloaded, contents);

        assert!(
            storage
                .open_artifact(&std::env::temp_dir().to_string_lossy())
                .await
                .is_err()
        );
        storage
            .delete_artifact(&uploaded.storage_path)
            .await
            .unwrap();
        tokio::fs::remove_dir_all(base_dir).await.unwrap();
    }
}
