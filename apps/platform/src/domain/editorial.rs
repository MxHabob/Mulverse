use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Editorial & Media Center Entities ───────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct MediaCategory {
    pub id: Uuid,
    pub slug: String,
    pub name_en: String,
    pub name_ar: String,
    pub description_en: Option<String>,
    pub description_ar: Option<String>,
    pub sort_order: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct MediaTag {
    pub id: Uuid,
    pub slug: String,
    pub name_en: String,
    pub name_ar: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct MediaAsset {
    pub id: Uuid,
    pub title_en: String,
    pub title_ar: String,
    pub alt_en: Option<String>,
    pub alt_ar: Option<String>,
    pub caption_en: Option<String>,
    pub caption_ar: Option<String>,
    pub kind: String,
    pub mime_type: String,
    pub url: String,
    pub thumbnail_url: Option<String>,
    pub file_size_bytes: Option<i64>,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub duration_seconds: Option<i32>,
    pub is_press_asset: bool,
    pub press_category: Option<String>,
    pub uploaded_by_employee_id: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct EditorialPost {
    pub id: Uuid,
    pub slug: String,
    pub post_type: String,
    pub category_id: Uuid,
    pub status: String,
    pub featured: bool,
    pub title_en: String,
    pub title_ar: String,
    pub subtitle_en: Option<String>,
    pub subtitle_ar: Option<String>,
    pub excerpt_en: Option<String>,
    pub excerpt_ar: Option<String>,
    pub body_json_en: String,
    pub body_json_ar: String,
    pub cover_asset_id: Option<Uuid>,
    pub video_url: Option<String>,
    pub author_employee_id: Option<Uuid>,
    pub reviewer_employee_id: Option<Uuid>,
    pub product_slug: Option<String>,
    pub event_start_at: Option<DateTime<Utc>>,
    pub event_end_at: Option<DateTime<Utc>>,
    pub event_location: Option<String>,
    pub seo_title_en: Option<String>,
    pub seo_title_ar: Option<String>,
    pub seo_description_en: Option<String>,
    pub seo_description_ar: Option<String>,
    pub og_image_url: Option<String>,
    pub reading_time_minutes: i32,
    pub published_at: Option<DateTime<Utc>>,
    pub scheduled_at: Option<DateTime<Utc>>,
    pub tag_ids: Vec<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct EditorialPostSummary {
    pub id: Uuid,
    pub slug: String,
    pub post_type: String,
    pub category_id: Uuid,
    pub status: String,
    pub featured: bool,
    pub title_en: String,
    pub title_ar: String,
    pub subtitle_en: Option<String>,
    pub subtitle_ar: Option<String>,
    pub excerpt_en: Option<String>,
    pub excerpt_ar: Option<String>,
    pub cover_asset_id: Option<Uuid>,
    pub product_slug: Option<String>,
    pub og_image_url: Option<String>,
    pub reading_time_minutes: i32,
    pub published_at: Option<DateTime<Utc>>,
    pub tag_ids: Vec<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PaginatedEditorialPostsResponse {
    pub items: Vec<EditorialPostSummary>,
    pub total: u64,
    pub page: u64,
    pub per_page: u64,
    pub total_pages: u64,
    pub has_next: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct EditorialPostRevision {
    pub id: Uuid,
    pub post_id: Uuid,
    pub editor_employee_id: Option<Uuid>,
    pub version_number: i32,
    pub snapshot_json: String,
    pub change_summary: Option<String>,
    pub created_at: DateTime<Utc>,
}

// ─── Corporate Careers & Inquiries Entities ──────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct JobPosting {
    pub id: Uuid,
    pub slug: String,
    pub title_en: String,
    pub title_ar: String,
    pub department_id: Option<Uuid>,
    pub location_en: String,
    pub location_ar: String,
    pub employment_type: String,
    pub work_mode: String,
    pub summary_en: String,
    pub summary_ar: String,
    pub description_json_en: String,
    pub description_json_ar: String,
    pub requirements_en: Option<String>,
    pub requirements_ar: Option<String>,
    pub status: String,
    pub hiring_manager_employee_id: Option<Uuid>,
    pub published_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct JobApplication {
    pub id: Uuid,
    pub job_posting_id: Uuid,
    pub full_name: String,
    pub email: String,
    pub phone: Option<String>,
    pub linkedin_url: Option<String>,
    pub portfolio_url: Option<String>,
    pub resume_url: Option<String>,
    pub cover_letter: Option<String>,
    pub status: String,
    pub assigned_employee_id: Option<Uuid>,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ContactInquiry {
    pub id: Uuid,
    pub inquiry_type: String,
    pub full_name: String,
    pub email: String,
    pub company_name: Option<String>,
    pub subject: String,
    pub message: String,
    pub status: String,
    pub assigned_employee_id: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait EditorialRepository: Send + Sync {
    // Categories & Tags
    async fn list_categories(&self) -> crate::error::Result<Vec<MediaCategory>>;
    async fn create_category(&self, cat: &MediaCategory) -> crate::error::Result<()>;
    async fn list_tags(&self) -> crate::error::Result<Vec<MediaTag>>;
    async fn create_tag(&self, tag: &MediaTag) -> crate::error::Result<()>;

    // Media Assets
    async fn list_assets(&self, press_only: bool) -> crate::error::Result<Vec<MediaAsset>>;
    async fn find_asset_by_id(&self, id: Uuid) -> crate::error::Result<Option<MediaAsset>>;
    async fn create_asset(&self, asset: &MediaAsset) -> crate::error::Result<()>;
    async fn update_asset(&self, asset: &MediaAsset) -> crate::error::Result<()>;
    async fn delete_asset(&self, id: Uuid) -> crate::error::Result<()>;

    // Editorial Posts
    async fn list_posts(
        &self,
        published_only: bool,
        category_slug: Option<&str>,
        post_type: Option<&str>,
        tag_slug: Option<&str>,
        search: Option<&str>,
    ) -> crate::error::Result<Vec<EditorialPost>>;
    async fn list_posts_paginated(
        &self,
        published_only: bool,
        category_slug: Option<&str>,
        post_type: Option<&str>,
        tag_slug: Option<&str>,
        search: Option<&str>,
        sort: Option<&str>,
        page: u64,
        per_page: u64,
    ) -> crate::error::Result<PaginatedEditorialPostsResponse>;
    async fn find_post_by_id(&self, id: Uuid) -> crate::error::Result<Option<EditorialPost>>;
    async fn find_post_by_slug(&self, slug: &str) -> crate::error::Result<Option<EditorialPost>>;
    async fn create_post(&self, post: &EditorialPost) -> crate::error::Result<()>;
    async fn update_post(&self, post: &EditorialPost) -> crate::error::Result<()>;
    async fn delete_post(&self, id: Uuid) -> crate::error::Result<()>;

    // Revisions
    async fn list_revisions(
        &self,
        post_id: Uuid,
    ) -> crate::error::Result<Vec<EditorialPostRevision>>;
    async fn create_revision(&self, rev: &EditorialPostRevision) -> crate::error::Result<()>;

    // Careers
    async fn list_job_postings(&self, open_only: bool) -> crate::error::Result<Vec<JobPosting>>;
    async fn find_job_posting_by_id(&self, id: Uuid) -> crate::error::Result<Option<JobPosting>>;
    async fn find_job_posting_by_slug(
        &self,
        slug: &str,
    ) -> crate::error::Result<Option<JobPosting>>;
    async fn create_job_posting(&self, job: &JobPosting) -> crate::error::Result<()>;
    async fn update_job_posting(&self, job: &JobPosting) -> crate::error::Result<()>;
    async fn delete_job_posting(&self, id: Uuid) -> crate::error::Result<()>;

    async fn list_job_applications(
        &self,
        job_posting_id: Option<Uuid>,
    ) -> crate::error::Result<Vec<JobApplication>>;
    async fn find_job_application_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<JobApplication>>;
    async fn create_job_application(&self, app: &JobApplication) -> crate::error::Result<()>;
    async fn update_job_application(&self, app: &JobApplication) -> crate::error::Result<()>;

    // Contact Inquiries
    async fn list_inquiries(&self) -> crate::error::Result<Vec<ContactInquiry>>;
    async fn find_inquiry_by_id(&self, id: Uuid) -> crate::error::Result<Option<ContactInquiry>>;
    async fn create_inquiry(&self, inquiry: &ContactInquiry) -> crate::error::Result<()>;
    async fn update_inquiry(&self, inquiry: &ContactInquiry) -> crate::error::Result<()>;
}
