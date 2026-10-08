use axum::body::Body;
use futures_util::StreamExt;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use tokio::fs;
use tokio::io::AsyncWriteExt;

use crate::error::{AppError, Result};

#[async_trait::async_trait]
pub trait StorageService: Send + Sync {
    async fn save_artifact(&self, file_name: &str, body: Body) -> Result<(String, u64, String)>;
    async fn open_artifact(&self, storage_path: &str) -> Result<fs::File>;
    async fn delete_artifact(&self, storage_path: &str) -> Result<()>;
}

pub struct LocalStorageService {
    base_dir: PathBuf,
}

const MAX_ARTIFACT_SIZE_BYTES: u64 = 2 * 1024 * 1024 * 1024;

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
    async fn save_artifact(&self, file_name: &str, body: Body) -> Result<(String, u64, String)> {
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
        Ok((path.to_string_lossy().to_string(), file_size, checksum))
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
        let (storage_path, file_size, checksum) = storage
            .save_artifact("Orbis.nsis.zip", Body::from(contents.to_vec()))
            .await
            .unwrap();

        assert_eq!(file_size, contents.len() as u64);
        assert_eq!(checksum, format!("{:x}", Sha256::digest(contents)));

        let mut file = storage.open_artifact(&storage_path).await.unwrap();
        let mut downloaded = Vec::new();
        file.read_to_end(&mut downloaded).await.unwrap();
        assert_eq!(downloaded, contents);

        assert!(
            storage
                .open_artifact(&std::env::temp_dir().to_string_lossy())
                .await
                .is_err()
        );
        storage.delete_artifact(&storage_path).await.unwrap();
        tokio::fs::remove_dir_all(base_dir).await.unwrap();
    }
}
