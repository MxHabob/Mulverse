use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A release channel for a application. Each application defines its own channels.
/// Examples: "stable", "beta", "alpha", "nightly", "preview".
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ReleaseChannel {
    pub id: Uuid,
    pub application_id: Uuid,
    /// Stable identifier within the application. Example: "stable", "beta".
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub status: ChannelStatus,
    pub display_order: i32,
    pub created_at: DateTime<Utc>,
}

/// A release of a application version.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Release {
    pub id: Uuid,
    pub application_id: Uuid,
    pub channel_id: Uuid,
    pub channel_name: Option<String>,
    /// Full semantic version string.
    pub version: String,
    pub version_major: i32,
    pub version_minor: i32,
    pub version_patch: i32,
    pub version_pre: Option<String>,
    pub status: ReleaseStatus,
    pub release_notes: Option<String>,
    /// Minimum version required to upgrade from.
    pub min_upgrade_version: Option<String>,
    pub created_at: DateTime<Utc>,
    pub published_at: Option<DateTime<Utc>>,
    pub withdrawn_at: Option<DateTime<Utc>>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ChannelStatus {
    Active,
    Disabled,
}

impl ChannelStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Disabled => "disabled",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "disabled" => Some(Self::Disabled),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ReleaseStatus {
    Draft,
    Published,
    Withdrawn,
}

impl ReleaseStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Draft => "draft",
            Self::Published => "published",
            Self::Withdrawn => "withdrawn",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "draft" => Some(Self::Draft),
            "published" => Some(Self::Published),
            "withdrawn" => Some(Self::Withdrawn),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait ReleaseRepository: Send + Sync {
    // Channels
    async fn create_channel(&self, channel: &ReleaseChannel) -> crate::error::Result<()>;
    async fn find_channel_by_id(&self, id: Uuid) -> crate::error::Result<Option<ReleaseChannel>>;
    async fn list_channels_by_application(
        &self,
        application_id: Uuid,
    ) -> crate::error::Result<Vec<ReleaseChannel>>;
    async fn update_channel(&self, channel: &ReleaseChannel) -> crate::error::Result<()>;

    // Releases
    async fn create_release(&self, release: &Release) -> crate::error::Result<()>;
    async fn find_release_by_id(&self, id: Uuid) -> crate::error::Result<Option<Release>>;
    async fn list_releases_by_application(
        &self,
        application_id: Uuid,
    ) -> crate::error::Result<Vec<Release>>;
    async fn list_releases_by_channel(
        &self,
        channel_id: Uuid,
    ) -> crate::error::Result<Vec<Release>>;
    async fn find_latest_release(
        &self,
        application_id: Uuid,
        channel_key: &str,
    ) -> crate::error::Result<Option<Release>>;
    async fn find_latest_desktop_release(
        &self,
        application_id: Uuid,
        channel_key: &str,
        platform: &str,
        architecture: &str,
    ) -> crate::error::Result<Option<Release>>;
    async fn update_release(&self, release: &Release) -> crate::error::Result<()>;
}
