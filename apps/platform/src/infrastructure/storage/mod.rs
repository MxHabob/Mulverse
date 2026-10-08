use std::path::{Path, PathBuf};
use tokio::fs;
use tokio::io::AsyncWriteExt;

use crate::error::{AppError, Result};

#[async_trait::async_trait]
pub trait StorageService: Send + Sync {
    async fn save_artifact(&self, file_name: &str, data: &[u8]) -> Result<String>;
    async fn read_artifact(&self, storage_path: &str) -> Result<Vec<u8>>;
    async fn delete_artifact(&self, storage_path: &str) -> Result<()>;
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
        Ok(Self { base_dir })
    }
}

#[async_trait::async_trait]
impl StorageService for LocalStorageService {
    async fn save_artifact(&self, file_name: &str, data: &[u8]) -> Result<String> {
        let unique_name = format!("{}_{}", uuid::Uuid::new_v4(), file_name);
        let path = self.base_dir.join(&unique_name);

        let mut file = fs::File::create(&path)
            .await
            .map_err(|e| AppError::internal(format!("Failed to create file: {e}")))?;

        file.write_all(data)
            .await
            .map_err(|e| AppError::internal(format!("Failed to write artifact data: {e}")))?;

        Ok(path.to_string_lossy().to_string())
    }

    async fn read_artifact(&self, storage_path: &str) -> Result<Vec<u8>> {
        fs::read(storage_path)
            .await
            .map_err(|_| AppError::not_found("ArtifactFile", storage_path))
    }

    async fn delete_artifact(&self, storage_path: &str) -> Result<()> {
        let _ = fs::remove_file(storage_path).await;
        Ok(())
    }
}
