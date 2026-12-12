use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A downloadable artifact associated with a release.
/// Each release may have artifacts for multiple platforms and architectures.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ReleaseArtifact {
    pub id: Uuid,
    pub release_id: Uuid,
    /// Target platform. Example: "windows", "linux", "macos", "android", "web".
    #[serde(default)]
    pub component: String,
    #[serde(default)]
    pub format: String,
    pub platform: String,
    /// Target architecture. Example: "x86_64", "aarch64", "universal".
    pub architecture: String,
    pub file_name: String,
    /// Reference to storage location (S3, GCS, local path, etc.)
    pub storage_path: String,
    /// SHA-256 checksum for integrity verification.
    pub checksum_sha256: String,
    /// Tauri updater signature used to authenticate the artifact.
    pub signature: Option<String>,
    pub file_size_bytes: i64,
    pub status: ArtifactStatus,
    pub created_at: DateTime<Utc>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ArtifactStatus {
    Pending,
    Available,
    Withdrawn,
}

impl ArtifactStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Available => "available",
            Self::Withdrawn => "withdrawn",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "pending" => Some(Self::Pending),
            "available" => Some(Self::Available),
            "withdrawn" => Some(Self::Withdrawn),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait ArtifactRepository: Send + Sync {
    async fn create(&self, artifact: &ReleaseArtifact) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<ReleaseArtifact>>;
    async fn list_by_release(&self, release_id: Uuid)
    -> crate::error::Result<Vec<ReleaseArtifact>>;
    async fn find_by_platform(
        &self,
        release_id: Uuid,
        platform: &str,
        architecture: &str,
        component: &str,
        format: Option<&str>,
    ) -> crate::error::Result<Option<ReleaseArtifact>>;
    async fn update(&self, artifact: &ReleaseArtifact) -> crate::error::Result<()>;
}
