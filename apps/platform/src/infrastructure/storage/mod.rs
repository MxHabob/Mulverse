pub mod r2;

pub use r2::R2StorageService;

use axum::body::Body;
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use tokio::fs;
use tokio::io::AsyncWriteExt;

use crate::error::{AppError, Result};

pub(crate) const MAX_ARTIFACT_SIZE_BYTES: u64 = 2 * 1024 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PresignedUpload {
    pub upload_url: String,
    pub object_key: String,
    pub public_url: Option<String>,
    pub method: String,
    pub expires_in_secs: u64,
    pub backend: String,
}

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

    async fn presign_upload(
        &self,
        _object_key: &str,
        _content_type: &str,
        _expires_secs: u64,
    ) -> Result<PresignedUpload> {
        Err(AppError::validation(
            "Direct presigned uploads require Cloudflare R2 storage backend",
        ))
    }

    async fn presign_download(
        &self,
        storage_path: &str,
        _expires_secs: u64,
    ) -> Result<Option<String>> {
        self.public_url(storage_path)
    }

    fn backend_name(&self) -> &'static str {
        "local"
    }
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
