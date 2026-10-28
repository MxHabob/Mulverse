use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A Application is a first-class entity representing any software offering managed
/// by the Mulverse Platform. It is application-agnostic: Orbis, future desktop apps,
/// SaaS, APIs, and services are all applications.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Application {
    pub id: Uuid,
    /// Stable identifier that never changes. Example: "ORBIS", "MULVERSE_CRM".
    pub stable_key: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub status: ApplicationStatus,
    pub application_type: ApplicationType,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ApplicationStatus {
    Active,
    Disabled,
    Archived,
}

impl ApplicationStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Disabled => "disabled",
            Self::Archived => "archived",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "disabled" => Some(Self::Disabled),
            "archived" => Some(Self::Archived),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ApplicationType {
    DesktopApplication,
    WebApplication,
    SaaS,
    Api,
    Service,
    Library,
}

impl ApplicationType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::DesktopApplication => "desktop_application",
            Self::WebApplication => "web_application",
            Self::SaaS => "saas",
            Self::Api => "api",
            Self::Service => "service",
            Self::Library => "library",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "desktop_application" => Some(Self::DesktopApplication),
            "web_application" => Some(Self::WebApplication),
            "saas" => Some(Self::SaaS),
            "api" => Some(Self::Api),
            "service" => Some(Self::Service),
            "library" => Some(Self::Library),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait ApplicationRepository: Send + Sync {
    async fn create(&self, application: &Application) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<Application>>;
    async fn find_by_stable_key(&self, key: &str) -> crate::error::Result<Option<Application>>;
    async fn find_by_slug(&self, slug: &str) -> crate::error::Result<Option<Application>>;
    async fn list_all(&self) -> crate::error::Result<Vec<Application>>;
    async fn update(&self, application: &Application) -> crate::error::Result<()>;
    async fn delete(&self, id: Uuid) -> crate::error::Result<()>;
}
