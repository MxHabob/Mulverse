use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::editorial::*;
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateCategoryRequest {
    pub slug: String,
    pub name_en: String,
    pub name_ar: String,
    pub description_en: Option<String>,
    pub description_ar: Option<String>,
    pub sort_order: Option<i32>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateTagRequest {
    pub slug: String,
    pub name_en: String,
    pub name_ar: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateMediaAssetRequest {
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
    pub is_press_asset: Option<bool>,
    pub press_category: Option<String>,
    pub uploaded_by_employee_id: Option<Uuid>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateMediaAssetRequest {
    pub title_en: Option<String>,
    pub title_ar: Option<String>,
    pub alt_en: Option<String>,
    pub alt_ar: Option<String>,
    pub caption_en: Option<String>,
    pub caption_ar: Option<String>,
    pub is_press_asset: Option<bool>,
    pub press_category: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateEditorialPostRequest {
    pub slug: String,
    pub post_type: String,
    pub category_id: Uuid,
    pub status: Option<String>,
    pub featured: Option<bool>,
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
    pub scheduled_at: Option<DateTime<Utc>>,
    pub tag_ids: Option<Vec<Uuid>>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateEditorialPostRequest {
    pub slug: Option<String>,
    pub post_type: Option<String>,
    pub category_id: Option<Uuid>,
    pub status: Option<String>,
    pub featured: Option<bool>,
    pub title_en: Option<String>,
    pub title_ar: Option<String>,
    pub subtitle_en: Option<String>,
    pub subtitle_ar: Option<String>,
    pub excerpt_en: Option<String>,
    pub excerpt_ar: Option<String>,
    pub body_json_en: Option<String>,
    pub body_json_ar: Option<String>,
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
    pub scheduled_at: Option<DateTime<Utc>>,
    pub tag_ids: Option<Vec<Uuid>>,
    pub change_summary: Option<String>,
    pub editor_employee_id: Option<Uuid>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateJobPostingRequest {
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
    pub status: Option<String>,
    pub hiring_manager_employee_id: Option<Uuid>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateJobPostingRequest {
    pub title_en: Option<String>,
    pub title_ar: Option<String>,
    pub department_id: Option<Uuid>,
    pub location_en: Option<String>,
    pub location_ar: Option<String>,
    pub employment_type: Option<String>,
    pub work_mode: Option<String>,
    pub summary_en: Option<String>,
    pub summary_ar: Option<String>,
    pub description_json_en: Option<String>,
    pub description_json_ar: Option<String>,
    pub requirements_en: Option<String>,
    pub requirements_ar: Option<String>,
    pub status: Option<String>,
    pub hiring_manager_employee_id: Option<Uuid>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct SubmitJobApplicationRequest {
    pub full_name: String,
    pub email: String,
    pub phone: Option<String>,
    pub linkedin_url: Option<String>,
    pub portfolio_url: Option<String>,
    pub resume_url: Option<String>,
    pub cover_letter: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateJobApplicationRequest {
    pub status: Option<String>,
    pub assigned_employee_id: Option<Uuid>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct SubmitContactInquiryRequest {
    pub inquiry_type: String,
    pub full_name: String,
    pub email: String,
    pub company_name: Option<String>,
    pub subject: String,
    pub message: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateContactInquiryRequest {
    pub status: Option<String>,
    pub assigned_employee_id: Option<Uuid>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct EditorialOverviewDto {
    pub total_posts: usize,
    pub published_posts: usize,
    pub draft_posts: usize,
    pub in_review_posts: usize,
    pub total_assets: usize,
    pub press_assets: usize,
    pub open_jobs: usize,
    pub total_applications: usize,
    pub open_inquiries: usize,
}

fn estimate_reading_time(body_en: &str, body_ar: &str) -> i32 {
    let words_en = body_en.split_whitespace().count();
    let words_ar = body_ar.split_whitespace().count();
    let max_words = words_en.max(words_ar);
    ((max_words as f32 / 200.0).ceil() as i32).max(1)
}

pub struct EditorialService {
    repo: Arc<dyn EditorialRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl EditorialService {
    pub fn new(repo: Arc<dyn EditorialRepository>, audit_repo: Arc<dyn AuditRepository>) -> Self {
        Self { repo, audit_repo }
    }

    pub async fn get_overview(&self) -> Result<EditorialOverviewDto> {
        let posts = self.repo.list_posts(false, None, None, None, None).await?;
        let assets = self.repo.list_assets(false).await?;
        let jobs = self.repo.list_job_postings(false).await?;
        let apps = self.repo.list_job_applications(None).await?;
        let inquiries = self.repo.list_inquiries().await?;

        Ok(EditorialOverviewDto {
            total_posts: posts.len(),
            published_posts: posts.iter().filter(|p| p.status == "published").count(),
            draft_posts: posts.iter().filter(|p| p.status == "draft").count(),
            in_review_posts: posts.iter().filter(|p| p.status == "in_review").count(),
            total_assets: assets.len(),
            press_assets: assets.iter().filter(|a| a.is_press_asset).count(),
            open_jobs: jobs.iter().filter(|j| j.status == "open").count(),
            total_applications: apps.len(),
            open_inquiries: inquiries
                .iter()
                .filter(|i| i.status == "new" || i.status == "in_progress")
                .count(),
        })
    }

    pub async fn list_categories(&self) -> Result<Vec<MediaCategory>> {
        self.repo.list_categories().await
    }

    pub async fn create_category(&self, req: CreateCategoryRequest) -> Result<MediaCategory> {
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() || req.name_en.trim().is_empty() || req.name_ar.trim().is_empty() {
            return Err(AppError::validation("Category slug and names are required"));
        }
        let now = Utc::now();
        let cat = MediaCategory {
            id: Uuid::new_v4(),
            slug,
            name_en: req.name_en.trim().to_string(),
            name_ar: req.name_ar.trim().to_string(),
            description_en: req.description_en,
            description_ar: req.description_ar,
            sort_order: req.sort_order.unwrap_or(100),
            created_at: now,
            updated_at: now,
        };
        self.repo.create_category(&cat).await?;
        Ok(cat)
    }

    pub async fn list_tags(&self) -> Result<Vec<MediaTag>> {
        self.repo.list_tags().await
    }

    pub async fn create_tag(&self, req: CreateTagRequest) -> Result<MediaTag> {
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() || req.name_en.trim().is_empty() || req.name_ar.trim().is_empty() {
            return Err(AppError::validation("Tag slug and names are required"));
        }
        let tag = MediaTag {
            id: Uuid::new_v4(),
            slug,
            name_en: req.name_en.trim().to_string(),
            name_ar: req.name_ar.trim().to_string(),
            created_at: Utc::now(),
        };
        self.repo.create_tag(&tag).await?;
        Ok(tag)
    }

    pub async fn list_assets(&self, press_only: bool) -> Result<Vec<MediaAsset>> {
        self.repo.list_assets(press_only).await
    }

    pub async fn create_asset(&self, req: CreateMediaAssetRequest) -> Result<MediaAsset> {
        if req.url.trim().is_empty() || req.title_en.trim().is_empty() {
            return Err(AppError::validation("Asset URL and title are required"));
        }
        let now = Utc::now();
        let asset = MediaAsset {
            id: Uuid::new_v4(),
            title_en: req.title_en.trim().to_string(),
            title_ar: req.title_ar.trim().to_string(),
            alt_en: req.alt_en,
            alt_ar: req.alt_ar,
            caption_en: req.caption_en,
            caption_ar: req.caption_ar,
            kind: req.kind.trim().to_lowercase(),
            mime_type: req.mime_type.trim().to_string(),
            url: req.url.trim().to_string(),
            thumbnail_url: req.thumbnail_url,
            file_size_bytes: req.file_size_bytes,
            width: req.width,
            height: req.height,
            duration_seconds: req.duration_seconds,
            is_press_asset: req.is_press_asset.unwrap_or(false),
            press_category: req.press_category,
            uploaded_by_employee_id: req.uploaded_by_employee_id,
            created_at: now,
            updated_at: now,
        };
        self.repo.create_asset(&asset).await?;
        Ok(asset)
    }

    pub async fn update_asset(&self, id: Uuid, req: UpdateMediaAssetRequest) -> Result<MediaAsset> {
        let mut asset = self
            .repo
            .find_asset_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("MediaAsset", id.to_string()))?;
        if let Some(v) = req.title_en {
            asset.title_en = v.trim().to_string();
        }
        if let Some(v) = req.title_ar {
            asset.title_ar = v.trim().to_string();
        }
        if req.alt_en.is_some() {
            asset.alt_en = req.alt_en;
        }
        if req.alt_ar.is_some() {
            asset.alt_ar = req.alt_ar;
        }
        if req.caption_en.is_some() {
            asset.caption_en = req.caption_en;
        }
        if req.caption_ar.is_some() {
            asset.caption_ar = req.caption_ar;
        }
        if let Some(v) = req.is_press_asset {
            asset.is_press_asset = v;
        }
        if req.press_category.is_some() {
            asset.press_category = req.press_category;
        }
        asset.updated_at = Utc::now();
        self.repo.update_asset(&asset).await?;
        Ok(asset)
    }

    pub async fn delete_asset(&self, id: Uuid) -> Result<()> {
        let _ = self
            .repo
            .find_asset_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("MediaAsset", id.to_string()))?;
        self.repo.delete_asset(id).await
    }

    pub async fn list_posts(
        &self,
        published_only: bool,
        category_slug: Option<&str>,
        post_type: Option<&str>,
        tag_slug: Option<&str>,
        search: Option<&str>,
    ) -> Result<Vec<EditorialPost>> {
        self.repo
            .list_posts(published_only, category_slug, post_type, tag_slug, search)
            .await
    }

    pub async fn list_posts_paginated(
        &self,
        published_only: bool,
        category_slug: Option<&str>,
        post_type: Option<&str>,
        tag_slug: Option<&str>,
        search: Option<&str>,
        sort: Option<&str>,
        page: u64,
        per_page: u64,
    ) -> Result<PaginatedEditorialPostsResponse> {
        self.repo
            .list_posts_paginated(
                published_only,
                category_slug,
                post_type,
                tag_slug,
                search,
                sort,
                page,
                per_page,
            )
            .await
    }

    pub async fn get_post_by_id(&self, id: Uuid) -> Result<EditorialPost> {
        self.repo
            .find_post_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("EditorialPost", id.to_string()))
    }

    pub async fn get_published_post_by_slug(&self, slug: &str) -> Result<EditorialPost> {
        let post = self
            .repo
            .find_post_by_slug(slug)
            .await?
            .ok_or_else(|| AppError::not_found("EditorialPost", slug.to_string()))?;
        if post.status != "published" {
            return Err(AppError::not_found("EditorialPost", slug.to_string()));
        }
        Ok(post)
    }

    pub async fn create_post(&self, req: CreateEditorialPostRequest) -> Result<EditorialPost> {
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() || req.title_en.trim().is_empty() {
            return Err(AppError::validation(
                "Post slug and English title are required",
            ));
        }
        if self.repo.find_post_by_slug(&slug).await?.is_some() {
            return Err(AppError::conflict(format!(
                "Editorial post with slug '{slug}' already exists"
            )));
        }
        let now = Utc::now();
        let status = req.status.unwrap_or_else(|| "draft".to_string());
        let published_at = if status == "published" {
            Some(now)
        } else {
            None
        };
        let reading_time = estimate_reading_time(&req.body_json_en, &req.body_json_ar);

        let post = EditorialPost {
            id: Uuid::new_v4(),
            slug,
            post_type: req.post_type.trim().to_lowercase(),
            category_id: req.category_id,
            status,
            featured: req.featured.unwrap_or(false),
            title_en: req.title_en.trim().to_string(),
            title_ar: if req.title_ar.trim().is_empty() {
                req.title_en.trim().to_string()
            } else {
                req.title_ar.trim().to_string()
            },
            subtitle_en: req.subtitle_en,
            subtitle_ar: req.subtitle_ar,
            excerpt_en: req.excerpt_en,
            excerpt_ar: req.excerpt_ar,
            body_json_en: req.body_json_en,
            body_json_ar: req.body_json_ar,
            cover_asset_id: req.cover_asset_id,
            video_url: req.video_url,
            author_employee_id: req.author_employee_id,
            reviewer_employee_id: req.reviewer_employee_id,
            product_slug: req.product_slug,
            event_start_at: req.event_start_at,
            event_end_at: req.event_end_at,
            event_location: req.event_location,
            seo_title_en: req.seo_title_en,
            seo_title_ar: req.seo_title_ar,
            seo_description_en: req.seo_description_en,
            seo_description_ar: req.seo_description_ar,
            og_image_url: req.og_image_url,
            reading_time_minutes: reading_time,
            published_at,
            scheduled_at: req.scheduled_at,
            tag_ids: req.tag_ids.unwrap_or_default(),
            created_at: now,
            updated_at: now,
        };

        self.repo.create_post(&post).await?;

        let snapshot = serde_json::to_string(&post).unwrap_or_default();
        let rev = EditorialPostRevision {
            id: Uuid::new_v4(),
            post_id: post.id,
            editor_employee_id: post.author_employee_id,
            version_number: 1,
            snapshot_json: snapshot,
            change_summary: Some("Initial version".to_string()),
            created_at: now,
        };
        let _ = self.repo.create_revision(&rev).await;

        let audit = AuditEvent::new(
            "EDITORIAL_POST_CREATED",
            "EditorialPost",
            post.id.to_string(),
            "CREATE",
        )
        .with_details(format!("Created editorial post {}", post.slug));
        let _ = self.audit_repo.create(&audit).await;

        Ok(post)
    }

    pub async fn update_post(
        &self,
        id: Uuid,
        req: UpdateEditorialPostRequest,
    ) -> Result<EditorialPost> {
        let mut post = self.get_post_by_id(id).await?;
        if let Some(slug) = req.slug {
            let s = slug.trim().to_lowercase();
            if s.is_empty() {
                return Err(AppError::validation("Slug cannot be empty"));
            }
            if s != post.slug && self.repo.find_post_by_slug(&s).await?.is_some() {
                return Err(AppError::conflict(format!(
                    "Editorial post with slug '{s}' already exists"
                )));
            }
            post.slug = s;
        }
        if let Some(v) = req.post_type {
            post.post_type = v.trim().to_lowercase();
        }
        if let Some(v) = req.category_id {
            post.category_id = v;
        }
        if let Some(status) = req.status {
            if status == "published" && post.published_at.is_none() {
                post.published_at = Some(Utc::now());
            }
            post.status = status;
        }
        if let Some(v) = req.featured {
            post.featured = v;
        }
        if let Some(v) = req.title_en {
            post.title_en = v.trim().to_string();
        }
        if let Some(v) = req.title_ar {
            post.title_ar = v.trim().to_string();
        }
        if req.subtitle_en.is_some() {
            post.subtitle_en = req.subtitle_en;
        }
        if req.subtitle_ar.is_some() {
            post.subtitle_ar = req.subtitle_ar;
        }
        if req.excerpt_en.is_some() {
            post.excerpt_en = req.excerpt_en;
        }
        if req.excerpt_ar.is_some() {
            post.excerpt_ar = req.excerpt_ar;
        }
        if let Some(v) = req.body_json_en {
            post.body_json_en = v;
        }
        if let Some(v) = req.body_json_ar {
            post.body_json_ar = v;
        }
        if req.cover_asset_id.is_some() {
            post.cover_asset_id = req.cover_asset_id;
        }
        if req.video_url.is_some() {
            post.video_url = req.video_url;
        }
        if req.author_employee_id.is_some() {
            post.author_employee_id = req.author_employee_id;
        }
        if req.reviewer_employee_id.is_some() {
            post.reviewer_employee_id = req.reviewer_employee_id;
        }
        if req.product_slug.is_some() {
            post.product_slug = req.product_slug;
        }
        if req.event_start_at.is_some() {
            post.event_start_at = req.event_start_at;
        }
        if req.event_end_at.is_some() {
            post.event_end_at = req.event_end_at;
        }
        if req.event_location.is_some() {
            post.event_location = req.event_location;
        }
        if req.seo_title_en.is_some() {
            post.seo_title_en = req.seo_title_en;
        }
        if req.seo_title_ar.is_some() {
            post.seo_title_ar = req.seo_title_ar;
        }
        if req.seo_description_en.is_some() {
            post.seo_description_en = req.seo_description_en;
        }
        if req.seo_description_ar.is_some() {
            post.seo_description_ar = req.seo_description_ar;
        }
        if req.og_image_url.is_some() {
            post.og_image_url = req.og_image_url;
        }
        if req.scheduled_at.is_some() {
            post.scheduled_at = req.scheduled_at;
        }
        if let Some(tag_ids) = req.tag_ids {
            post.tag_ids = tag_ids;
        }
        post.reading_time_minutes = estimate_reading_time(&post.body_json_en, &post.body_json_ar);
        post.updated_at = Utc::now();

        self.repo.update_post(&post).await?;

        let existing_revs = self.repo.list_revisions(post.id).await.unwrap_or_default();
        let next_ver = existing_revs
            .first()
            .map(|r| r.version_number + 1)
            .unwrap_or(1);
        let rev = EditorialPostRevision {
            id: Uuid::new_v4(),
            post_id: post.id,
            editor_employee_id: req.editor_employee_id.or(post.author_employee_id),
            version_number: next_ver,
            snapshot_json: serde_json::to_string(&post).unwrap_or_default(),
            change_summary: req.change_summary,
            created_at: post.updated_at,
        };
        let _ = self.repo.create_revision(&rev).await;

        Ok(post)
    }

    pub async fn delete_post(&self, id: Uuid) -> Result<()> {
        let _ = self.get_post_by_id(id).await?;
        self.repo.delete_post(id).await
    }

    pub async fn list_revisions(&self, post_id: Uuid) -> Result<Vec<EditorialPostRevision>> {
        self.repo.list_revisions(post_id).await
    }

    pub async fn list_job_postings(&self, open_only: bool) -> Result<Vec<JobPosting>> {
        self.repo.list_job_postings(open_only).await
    }

    pub async fn get_job_by_slug(&self, slug: &str) -> Result<JobPosting> {
        let job = self
            .repo
            .find_job_posting_by_slug(slug)
            .await?
            .ok_or_else(|| AppError::not_found("JobPosting", slug.to_string()))?;
        if job.status != "open" {
            return Err(AppError::not_found("JobPosting", slug.to_string()));
        }
        Ok(job)
    }

    pub async fn create_job_posting(&self, req: CreateJobPostingRequest) -> Result<JobPosting> {
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() || req.title_en.trim().is_empty() {
            return Err(AppError::validation("Job slug and title are required"));
        }
        if self.repo.find_job_posting_by_slug(&slug).await?.is_some() {
            return Err(AppError::conflict(format!(
                "Job posting with slug '{slug}' already exists"
            )));
        }
        let now = Utc::now();
        let status = req.status.unwrap_or_else(|| "draft".to_string());
        let published_at = if status == "open" { Some(now) } else { None };
        let job = JobPosting {
            id: Uuid::new_v4(),
            slug,
            title_en: req.title_en.trim().to_string(),
            title_ar: req.title_ar.trim().to_string(),
            department_id: req.department_id,
            location_en: req.location_en,
            location_ar: req.location_ar,
            employment_type: req.employment_type,
            work_mode: req.work_mode,
            summary_en: req.summary_en,
            summary_ar: req.summary_ar,
            description_json_en: req.description_json_en,
            description_json_ar: req.description_json_ar,
            requirements_en: req.requirements_en,
            requirements_ar: req.requirements_ar,
            status,
            hiring_manager_employee_id: req.hiring_manager_employee_id,
            published_at,
            created_at: now,
            updated_at: now,
        };
        self.repo.create_job_posting(&job).await?;
        Ok(job)
    }

    pub async fn update_job_posting(
        &self,
        id: Uuid,
        req: UpdateJobPostingRequest,
    ) -> Result<JobPosting> {
        let mut job = self
            .repo
            .find_job_posting_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("JobPosting", id.to_string()))?;
        if let Some(v) = req.title_en {
            job.title_en = v.trim().to_string();
        }
        if let Some(v) = req.title_ar {
            job.title_ar = v.trim().to_string();
        }
        if req.department_id.is_some() {
            job.department_id = req.department_id;
        }
        if let Some(v) = req.location_en {
            job.location_en = v;
        }
        if let Some(v) = req.location_ar {
            job.location_ar = v;
        }
        if let Some(v) = req.employment_type {
            job.employment_type = v;
        }
        if let Some(v) = req.work_mode {
            job.work_mode = v;
        }
        if let Some(v) = req.summary_en {
            job.summary_en = v;
        }
        if let Some(v) = req.summary_ar {
            job.summary_ar = v;
        }
        if let Some(v) = req.description_json_en {
            job.description_json_en = v;
        }
        if let Some(v) = req.description_json_ar {
            job.description_json_ar = v;
        }
        if req.requirements_en.is_some() {
            job.requirements_en = req.requirements_en;
        }
        if req.requirements_ar.is_some() {
            job.requirements_ar = req.requirements_ar;
        }
        if let Some(status) = req.status {
            if status == "open" && job.published_at.is_none() {
                job.published_at = Some(Utc::now());
            }
            job.status = status;
        }
        if req.hiring_manager_employee_id.is_some() {
            job.hiring_manager_employee_id = req.hiring_manager_employee_id;
        }
        job.updated_at = Utc::now();
        self.repo.update_job_posting(&job).await?;
        Ok(job)
    }

    pub async fn delete_job_posting(&self, id: Uuid) -> Result<()> {
        let _ = self
            .repo
            .find_job_posting_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("JobPosting", id.to_string()))?;
        self.repo.delete_job_posting(id).await
    }

    pub async fn list_job_applications(
        &self,
        job_posting_id: Option<Uuid>,
    ) -> Result<Vec<JobApplication>> {
        self.repo.list_job_applications(job_posting_id).await
    }

    pub async fn submit_job_application(
        &self,
        job_posting_id: Uuid,
        req: SubmitJobApplicationRequest,
    ) -> Result<JobApplication> {
        let job = self
            .repo
            .find_job_posting_by_id(job_posting_id)
            .await?
            .ok_or_else(|| AppError::not_found("JobPosting", job_posting_id.to_string()))?;
        if job.status != "open" {
            return Err(AppError::validation(
                "This position is no longer accepting applications",
            ));
        }
        if req.full_name.trim().is_empty() || !req.email.contains('@') {
            return Err(AppError::validation(
                "Full name and a valid email address are required",
            ));
        }
        let now = Utc::now();
        let app = JobApplication {
            id: Uuid::new_v4(),
            job_posting_id,
            full_name: req.full_name.trim().to_string(),
            email: req.email.trim().to_lowercase(),
            phone: req.phone,
            linkedin_url: req.linkedin_url,
            portfolio_url: req.portfolio_url,
            resume_url: req.resume_url,
            cover_letter: req.cover_letter,
            status: "submitted".to_string(),
            assigned_employee_id: job.hiring_manager_employee_id,
            notes: None,
            created_at: now,
            updated_at: now,
        };
        self.repo.create_job_application(&app).await?;
        Ok(app)
    }

    pub async fn update_job_application(
        &self,
        id: Uuid,
        req: UpdateJobApplicationRequest,
    ) -> Result<JobApplication> {
        let mut app = self
            .repo
            .find_job_application_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("JobApplication", id.to_string()))?;
        if let Some(status) = req.status {
            app.status = status;
        }
        if req.assigned_employee_id.is_some() {
            app.assigned_employee_id = req.assigned_employee_id;
        }
        if req.notes.is_some() {
            app.notes = req.notes;
        }
        app.updated_at = Utc::now();
        self.repo.update_job_application(&app).await?;
        Ok(app)
    }

    pub async fn list_inquiries(&self) -> Result<Vec<ContactInquiry>> {
        self.repo.list_inquiries().await
    }

    pub async fn submit_inquiry(&self, req: SubmitContactInquiryRequest) -> Result<ContactInquiry> {
        if req.full_name.trim().is_empty()
            || !req.email.contains('@')
            || req.subject.trim().is_empty()
            || req.message.trim().is_empty()
        {
            return Err(AppError::validation(
                "Name, valid email, subject, and message are required",
            ));
        }
        let now = Utc::now();
        let inquiry = ContactInquiry {
            id: Uuid::new_v4(),
            inquiry_type: req.inquiry_type.trim().to_lowercase(),
            full_name: req.full_name.trim().to_string(),
            email: req.email.trim().to_lowercase(),
            company_name: req.company_name,
            subject: req.subject.trim().to_string(),
            message: req.message.trim().to_string(),
            status: "new".to_string(),
            assigned_employee_id: None,
            created_at: now,
            updated_at: now,
        };
        self.repo.create_inquiry(&inquiry).await?;
        Ok(inquiry)
    }

    pub async fn update_inquiry(
        &self,
        id: Uuid,
        req: UpdateContactInquiryRequest,
    ) -> Result<ContactInquiry> {
        let mut inquiry = self
            .repo
            .find_inquiry_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ContactInquiry", id.to_string()))?;
        if let Some(status) = req.status {
            inquiry.status = status;
        }
        if req.assigned_employee_id.is_some() {
            inquiry.assigned_employee_id = req.assigned_employee_id;
        }
        inquiry.updated_at = Utc::now();
        self.repo.update_inquiry(&inquiry).await?;
        Ok(inquiry)
    }
}
