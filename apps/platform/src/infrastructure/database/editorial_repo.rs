use crate::domain::editorial::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    contact_inquiries, editorial_post_revisions, editorial_post_tags, editorial_posts,
    job_applications, job_postings, media_assets, media_categories, media_tags,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, Condition, DatabaseConnection, EntityTrait, PaginatorTrait,
    QueryFilter, QueryOrder, Set, TransactionTrait,
};
use std::collections::HashMap;
use uuid::Uuid;

pub struct PgEditorialRepository {
    db: DatabaseConnection,
}

impl PgEditorialRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

fn parse_opt_dt(s: Option<&str>) -> Option<chrono::DateTime<chrono::Utc>> {
    s.and_then(|v| chrono::DateTime::parse_from_rfc3339(v).ok())
        .map(|dt| dt.with_timezone(&chrono::Utc))
}

fn category_into_domain(row: media_categories::Model) -> MediaCategory {
    MediaCategory {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        slug: row.slug,
        name_en: row.name_en,
        name_ar: row.name_ar,
        description_en: row.description_en,
        description_ar: row.description_ar,
        sort_order: row.sort_order,
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn tag_into_domain(row: media_tags::Model) -> MediaTag {
    MediaTag {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        slug: row.slug,
        name_en: row.name_en,
        name_ar: row.name_ar,
        created_at: parse_dt(&row.created_at),
    }
}

fn asset_into_domain(row: media_assets::Model) -> MediaAsset {
    MediaAsset {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        title_en: row.title_en,
        title_ar: row.title_ar,
        alt_en: row.alt_en,
        alt_ar: row.alt_ar,
        caption_en: row.caption_en,
        caption_ar: row.caption_ar,
        kind: row.kind,
        mime_type: row.mime_type,
        url: row.url,
        thumbnail_url: row.thumbnail_url,
        file_size_bytes: row.file_size_bytes,
        width: row.width,
        height: row.height,
        duration_seconds: row.duration_seconds,
        is_press_asset: row.is_press_asset,
        press_category: row.press_category,
        uploaded_by_employee_id: row
            .uploaded_by_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn post_into_domain(row: editorial_posts::Model, tag_ids: Vec<Uuid>) -> EditorialPost {
    EditorialPost {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        slug: row.slug,
        post_type: row.post_type,
        category_id: Uuid::parse_str(&row.category_id).unwrap_or_default(),
        status: row.status,
        featured: row.featured,
        title_en: row.title_en,
        title_ar: row.title_ar,
        subtitle_en: row.subtitle_en,
        subtitle_ar: row.subtitle_ar,
        excerpt_en: row.excerpt_en,
        excerpt_ar: row.excerpt_ar,
        body_json_en: row.body_json_en,
        body_json_ar: row.body_json_ar,
        cover_asset_id: row
            .cover_asset_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        video_url: row.video_url,
        author_employee_id: row
            .author_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        reviewer_employee_id: row
            .reviewer_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        product_slug: row.product_slug,
        event_start_at: parse_opt_dt(row.event_start_at.as_deref()),
        event_end_at: parse_opt_dt(row.event_end_at.as_deref()),
        event_location: row.event_location,
        seo_title_en: row.seo_title_en,
        seo_title_ar: row.seo_title_ar,
        seo_description_en: row.seo_description_en,
        seo_description_ar: row.seo_description_ar,
        og_image_url: row.og_image_url,
        reading_time_minutes: row.reading_time_minutes,
        published_at: parse_opt_dt(row.published_at.as_deref()),
        scheduled_at: parse_opt_dt(row.scheduled_at.as_deref()),
        tag_ids,
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn revision_into_domain(row: editorial_post_revisions::Model) -> EditorialPostRevision {
    EditorialPostRevision {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        post_id: Uuid::parse_str(&row.post_id).unwrap_or_default(),
        editor_employee_id: row
            .editor_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        version_number: row.version_number,
        snapshot_json: row.snapshot_json,
        change_summary: row.change_summary,
        created_at: parse_dt(&row.created_at),
    }
}

fn job_into_domain(row: job_postings::Model) -> JobPosting {
    JobPosting {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        slug: row.slug,
        title_en: row.title_en,
        title_ar: row.title_ar,
        department_id: row
            .department_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        location_en: row.location_en,
        location_ar: row.location_ar,
        employment_type: row.employment_type,
        work_mode: row.work_mode,
        summary_en: row.summary_en,
        summary_ar: row.summary_ar,
        description_json_en: row.description_json_en,
        description_json_ar: row.description_json_ar,
        requirements_en: row.requirements_en,
        requirements_ar: row.requirements_ar,
        status: row.status,
        hiring_manager_employee_id: row
            .hiring_manager_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        published_at: parse_opt_dt(row.published_at.as_deref()),
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn application_into_domain(row: job_applications::Model) -> JobApplication {
    JobApplication {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        job_posting_id: Uuid::parse_str(&row.job_posting_id).unwrap_or_default(),
        full_name: row.full_name,
        email: row.email,
        phone: row.phone,
        linkedin_url: row.linkedin_url,
        portfolio_url: row.portfolio_url,
        resume_url: row.resume_url,
        cover_letter: row.cover_letter,
        status: row.status,
        assigned_employee_id: row
            .assigned_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        notes: row.notes,
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn inquiry_into_domain(row: contact_inquiries::Model) -> ContactInquiry {
    ContactInquiry {
        id: Uuid::parse_str(&row.id).unwrap_or_default(),
        inquiry_type: row.inquiry_type,
        full_name: row.full_name,
        email: row.email,
        company_name: row.company_name,
        subject: row.subject,
        message: row.message,
        status: row.status,
        assigned_employee_id: row
            .assigned_employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

#[async_trait::async_trait]
impl EditorialRepository for PgEditorialRepository {
    async fn list_categories(&self) -> Result<Vec<MediaCategory>> {
        let rows = media_categories::Entity::find()
            .order_by_asc(media_categories::Column::SortOrder)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(category_into_domain).collect())
    }

    async fn create_category(&self, cat: &MediaCategory) -> Result<()> {
        let model = media_categories::ActiveModel {
            id: Set(cat.id.to_string()),
            slug: Set(cat.slug.clone()),
            name_en: Set(cat.name_en.clone()),
            name_ar: Set(cat.name_ar.clone()),
            description_en: Set(cat.description_en.clone()),
            description_ar: Set(cat.description_ar.clone()),
            sort_order: Set(cat.sort_order),
            created_at: Set(cat.created_at.to_rfc3339()),
            updated_at: Set(cat.updated_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn list_tags(&self) -> Result<Vec<MediaTag>> {
        let rows = media_tags::Entity::find()
            .order_by_asc(media_tags::Column::NameEn)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(tag_into_domain).collect())
    }

    async fn create_tag(&self, tag: &MediaTag) -> Result<()> {
        let model = media_tags::ActiveModel {
            id: Set(tag.id.to_string()),
            slug: Set(tag.slug.clone()),
            name_en: Set(tag.name_en.clone()),
            name_ar: Set(tag.name_ar.clone()),
            created_at: Set(tag.created_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn list_assets(&self, press_only: bool) -> Result<Vec<MediaAsset>> {
        let mut query = media_assets::Entity::find();
        if press_only {
            query = query.filter(media_assets::Column::IsPressAsset.eq(true));
        }
        let rows = query
            .order_by_desc(media_assets::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(asset_into_domain).collect())
    }

    async fn find_asset_by_id(&self, id: Uuid) -> Result<Option<MediaAsset>> {
        let row = media_assets::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?;
        Ok(row.map(asset_into_domain))
    }

    async fn create_asset(&self, asset: &MediaAsset) -> Result<()> {
        let model = media_assets::ActiveModel {
            id: Set(asset.id.to_string()),
            title_en: Set(asset.title_en.clone()),
            title_ar: Set(asset.title_ar.clone()),
            alt_en: Set(asset.alt_en.clone()),
            alt_ar: Set(asset.alt_ar.clone()),
            caption_en: Set(asset.caption_en.clone()),
            caption_ar: Set(asset.caption_ar.clone()),
            kind: Set(asset.kind.clone()),
            mime_type: Set(asset.mime_type.clone()),
            url: Set(asset.url.clone()),
            thumbnail_url: Set(asset.thumbnail_url.clone()),
            file_size_bytes: Set(asset.file_size_bytes),
            width: Set(asset.width),
            height: Set(asset.height),
            duration_seconds: Set(asset.duration_seconds),
            is_press_asset: Set(asset.is_press_asset),
            press_category: Set(asset.press_category.clone()),
            uploaded_by_employee_id: Set(asset.uploaded_by_employee_id.map(|v| v.to_string())),
            created_at: Set(asset.created_at.to_rfc3339()),
            updated_at: Set(asset.updated_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn update_asset(&self, asset: &MediaAsset) -> Result<()> {
        let model = media_assets::ActiveModel {
            id: Set(asset.id.to_string()),
            title_en: Set(asset.title_en.clone()),
            title_ar: Set(asset.title_ar.clone()),
            alt_en: Set(asset.alt_en.clone()),
            alt_ar: Set(asset.alt_ar.clone()),
            caption_en: Set(asset.caption_en.clone()),
            caption_ar: Set(asset.caption_ar.clone()),
            kind: Set(asset.kind.clone()),
            mime_type: Set(asset.mime_type.clone()),
            url: Set(asset.url.clone()),
            thumbnail_url: Set(asset.thumbnail_url.clone()),
            file_size_bytes: Set(asset.file_size_bytes),
            width: Set(asset.width),
            height: Set(asset.height),
            duration_seconds: Set(asset.duration_seconds),
            is_press_asset: Set(asset.is_press_asset),
            press_category: Set(asset.press_category.clone()),
            uploaded_by_employee_id: Set(asset.uploaded_by_employee_id.map(|v| v.to_string())),
            created_at: Set(asset.created_at.to_rfc3339()),
            updated_at: Set(asset.updated_at.to_rfc3339()),
        };
        model.update(&self.db).await?;
        Ok(())
    }

    async fn delete_asset(&self, id: Uuid) -> Result<()> {
        media_assets::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_posts(
        &self,
        published_only: bool,
        category_slug: Option<&str>,
        post_type: Option<&str>,
        tag_slug: Option<&str>,
        search: Option<&str>,
    ) -> Result<Vec<EditorialPost>> {
        let mut query = editorial_posts::Entity::find();
        if published_only {
            query = query.filter(editorial_posts::Column::Status.eq("published"));
        }
        if let Some(pt) = post_type.filter(|s| !s.trim().is_empty()) {
            query = query.filter(editorial_posts::Column::PostType.eq(pt.trim()));
        }
        if let Some(cat_slug) = category_slug.filter(|s| !s.trim().is_empty()) {
            if let Some(cat) = media_categories::Entity::find()
                .filter(media_categories::Column::Slug.eq(cat_slug.trim()))
                .one(&self.db)
                .await?
            {
                query = query.filter(editorial_posts::Column::CategoryId.eq(cat.id));
            } else {
                return Ok(Vec::new());
            }
        }

        let rows = query
            .order_by_desc(editorial_posts::Column::PublishedAt)
            .order_by_desc(editorial_posts::Column::CreatedAt)
            .all(&self.db)
            .await?;

        let all_post_tags = editorial_post_tags::Entity::find().all(&self.db).await?;
        let mut tags_map: HashMap<String, Vec<Uuid>> = HashMap::new();
        for pt in all_post_tags {
            if let Ok(tid) = Uuid::parse_str(&pt.tag_id) {
                tags_map.entry(pt.post_id).or_default().push(tid);
            }
        }

        let tag_filter_id = if let Some(ts) = tag_slug.filter(|s| !s.trim().is_empty()) {
            media_tags::Entity::find()
                .filter(media_tags::Column::Slug.eq(ts.trim()))
                .one(&self.db)
                .await?
                .and_then(|t| Uuid::parse_str(&t.id).ok())
        } else {
            None
        };

        if tag_slug.is_some_and(|s| !s.trim().is_empty()) && tag_filter_id.is_none() {
            return Ok(Vec::new());
        }

        let search_tokens: Vec<String> = search
            .map(|s| {
                s.split_whitespace()
                    .map(|t| t.trim().to_lowercase())
                    .filter(|t| !t.is_empty())
                    .collect()
            })
            .unwrap_or_default();

        let mut posts = Vec::new();
        for row in rows {
            let tag_ids = tags_map.remove(&row.id).unwrap_or_default();
            if let Some(req_tid) = tag_filter_id {
                if !tag_ids.contains(&req_tid) {
                    continue;
                }
            }
            if !search_tokens.is_empty() {
                let hay = format!(
                    "{} {} {} {} {} {} {} {} {}",
                    row.title_en,
                    row.title_ar,
                    row.subtitle_en.as_deref().unwrap_or(""),
                    row.subtitle_ar.as_deref().unwrap_or(""),
                    row.excerpt_en.as_deref().unwrap_or(""),
                    row.excerpt_ar.as_deref().unwrap_or(""),
                    row.body_json_en,
                    row.body_json_ar,
                    row.product_slug.as_deref().unwrap_or("")
                )
                .to_lowercase();
                if !search_tokens.iter().all(|tok| hay.contains(tok.as_str())) {
                    continue;
                }
            }
            posts.push(post_into_domain(row, tag_ids));
        }

        Ok(posts)
    }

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
    ) -> Result<PaginatedEditorialPostsResponse> {
        let page = page.max(1);
        let per_page = per_page.clamp(1, 50);

        let mut query = editorial_posts::Entity::find();
        if published_only {
            query = query.filter(editorial_posts::Column::Status.eq("published"));
        }
        if let Some(pt) = post_type.filter(|s| !s.trim().is_empty()) {
            query = query.filter(editorial_posts::Column::PostType.eq(pt.trim()));
        }
        if let Some(cat_slug) = category_slug.filter(|s| !s.trim().is_empty()) {
            if let Some(cat) = media_categories::Entity::find()
                .filter(media_categories::Column::Slug.eq(cat_slug.trim()))
                .one(&self.db)
                .await?
            {
                query = query.filter(editorial_posts::Column::CategoryId.eq(cat.id));
            } else {
                return Ok(PaginatedEditorialPostsResponse {
                    items: Vec::new(),
                    total: 0,
                    page,
                    per_page,
                    total_pages: 0,
                    has_next: false,
                });
            }
        }

        if let Some(ts) = tag_slug.filter(|s| !s.trim().is_empty()) {
            let Some(tag) = media_tags::Entity::find()
                .filter(media_tags::Column::Slug.eq(ts.trim()))
                .one(&self.db)
                .await?
            else {
                return Ok(PaginatedEditorialPostsResponse {
                    items: Vec::new(),
                    total: 0,
                    page,
                    per_page,
                    total_pages: 0,
                    has_next: false,
                });
            };
            let tagged_post_ids: Vec<String> = editorial_post_tags::Entity::find()
                .filter(editorial_post_tags::Column::TagId.eq(tag.id))
                .all(&self.db)
                .await?
                .into_iter()
                .map(|r| r.post_id)
                .collect();
            if tagged_post_ids.is_empty() {
                return Ok(PaginatedEditorialPostsResponse {
                    items: Vec::new(),
                    total: 0,
                    page,
                    per_page,
                    total_pages: 0,
                    has_next: false,
                });
            }
            query = query.filter(editorial_posts::Column::Id.is_in(tagged_post_ids));
        }

        if let Some(q) = search.map(str::trim).filter(|s| !s.is_empty()) {
            use sea_orm::sea_query::{Expr, Func};
            let mut all_tokens = Condition::all();
            for token in q.split_whitespace().filter(|t| !t.is_empty()) {
                let pattern = format!("%{}%", token.to_lowercase());
                let token_match = Condition::any()
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::TitleEn)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::TitleAr)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::SubtitleEn)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::SubtitleAr)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::ExcerptEn)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::ExcerptAr)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::BodyJsonEn)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::BodyJsonAr)))
                            .like(pattern.clone()),
                    )
                    .add(
                        Expr::expr(Func::lower(Expr::col(editorial_posts::Column::ProductSlug)))
                            .like(pattern),
                    );
                all_tokens = all_tokens.add(token_match);
            }
            query = query.filter(all_tokens);
        }

        if sort == Some("oldest") {
            query = query
                .order_by_asc(editorial_posts::Column::PublishedAt)
                .order_by_asc(editorial_posts::Column::CreatedAt);
        } else {
            query = query
                .order_by_desc(editorial_posts::Column::PublishedAt)
                .order_by_desc(editorial_posts::Column::CreatedAt);
        }

        let paginator = query.paginate(&self.db, per_page);
        let counts = paginator.num_items_and_pages().await?;
        let total = counts.number_of_items;
        let total_pages = counts.number_of_pages;
        let rows = paginator.fetch_page(page.saturating_sub(1)).await?;

        let post_ids: Vec<String> = rows.iter().map(|r| r.id.clone()).collect();
        let mut tags_map: HashMap<String, Vec<Uuid>> = HashMap::new();
        if !post_ids.is_empty() {
            let post_tags = editorial_post_tags::Entity::find()
                .filter(editorial_post_tags::Column::PostId.is_in(post_ids))
                .all(&self.db)
                .await?;
            for pt in post_tags {
                if let Ok(tid) = Uuid::parse_str(&pt.tag_id) {
                    tags_map.entry(pt.post_id).or_default().push(tid);
                }
            }
        }

        let items = rows
            .into_iter()
            .map(|row| {
                let tag_ids = tags_map.remove(&row.id).unwrap_or_default();
                let full = post_into_domain(row, tag_ids);
                EditorialPostSummary {
                    id: full.id,
                    slug: full.slug,
                    post_type: full.post_type,
                    category_id: full.category_id,
                    status: full.status,
                    featured: full.featured,
                    title_en: full.title_en,
                    title_ar: full.title_ar,
                    subtitle_en: full.subtitle_en,
                    subtitle_ar: full.subtitle_ar,
                    excerpt_en: full.excerpt_en,
                    excerpt_ar: full.excerpt_ar,
                    cover_asset_id: full.cover_asset_id,
                    product_slug: full.product_slug,
                    og_image_url: full.og_image_url,
                    reading_time_minutes: full.reading_time_minutes,
                    published_at: full.published_at,
                    tag_ids: full.tag_ids,
                    created_at: full.created_at,
                    updated_at: full.updated_at,
                }
            })
            .collect();

        Ok(PaginatedEditorialPostsResponse {
            items,
            total,
            page,
            per_page,
            total_pages,
            has_next: page < total_pages,
        })
    }

    async fn find_post_by_id(&self, id: Uuid) -> Result<Option<EditorialPost>> {
        let Some(row) = editorial_posts::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
        else {
            return Ok(None);
        };
        let tags = editorial_post_tags::Entity::find()
            .filter(editorial_post_tags::Column::PostId.eq(id.to_string()))
            .all(&self.db)
            .await?;
        let tag_ids = tags
            .into_iter()
            .filter_map(|t| Uuid::parse_str(&t.tag_id).ok())
            .collect();
        Ok(Some(post_into_domain(row, tag_ids)))
    }

    async fn find_post_by_slug(&self, slug: &str) -> Result<Option<EditorialPost>> {
        let Some(row) = editorial_posts::Entity::find()
            .filter(editorial_posts::Column::Slug.eq(slug))
            .one(&self.db)
            .await?
        else {
            return Ok(None);
        };
        let tags = editorial_post_tags::Entity::find()
            .filter(editorial_post_tags::Column::PostId.eq(&row.id))
            .all(&self.db)
            .await?;
        let tag_ids = tags
            .into_iter()
            .filter_map(|t| Uuid::parse_str(&t.tag_id).ok())
            .collect();
        Ok(Some(post_into_domain(row, tag_ids)))
    }

    async fn create_post(&self, post: &EditorialPost) -> Result<()> {
        let tx = self.db.begin().await?;
        let model = editorial_posts::ActiveModel {
            id: Set(post.id.to_string()),
            slug: Set(post.slug.clone()),
            post_type: Set(post.post_type.clone()),
            category_id: Set(post.category_id.to_string()),
            status: Set(post.status.clone()),
            featured: Set(post.featured),
            title_en: Set(post.title_en.clone()),
            title_ar: Set(post.title_ar.clone()),
            subtitle_en: Set(post.subtitle_en.clone()),
            subtitle_ar: Set(post.subtitle_ar.clone()),
            excerpt_en: Set(post.excerpt_en.clone()),
            excerpt_ar: Set(post.excerpt_ar.clone()),
            body_json_en: Set(post.body_json_en.clone()),
            body_json_ar: Set(post.body_json_ar.clone()),
            cover_asset_id: Set(post.cover_asset_id.map(|v| v.to_string())),
            video_url: Set(post.video_url.clone()),
            author_employee_id: Set(post.author_employee_id.map(|v| v.to_string())),
            reviewer_employee_id: Set(post.reviewer_employee_id.map(|v| v.to_string())),
            product_slug: Set(post.product_slug.clone()),
            event_start_at: Set(post.event_start_at.map(|d| d.to_rfc3339())),
            event_end_at: Set(post.event_end_at.map(|d| d.to_rfc3339())),
            event_location: Set(post.event_location.clone()),
            seo_title_en: Set(post.seo_title_en.clone()),
            seo_title_ar: Set(post.seo_title_ar.clone()),
            seo_description_en: Set(post.seo_description_en.clone()),
            seo_description_ar: Set(post.seo_description_ar.clone()),
            og_image_url: Set(post.og_image_url.clone()),
            reading_time_minutes: Set(post.reading_time_minutes),
            published_at: Set(post.published_at.map(|d| d.to_rfc3339())),
            scheduled_at: Set(post.scheduled_at.map(|d| d.to_rfc3339())),
            created_at: Set(post.created_at.to_rfc3339()),
            updated_at: Set(post.updated_at.to_rfc3339()),
        };
        model.insert(&tx).await?;

        for tag_id in &post.tag_ids {
            let pt = editorial_post_tags::ActiveModel {
                post_id: Set(post.id.to_string()),
                tag_id: Set(tag_id.to_string()),
            };
            pt.insert(&tx).await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn update_post(&self, post: &EditorialPost) -> Result<()> {
        let tx = self.db.begin().await?;
        let model = editorial_posts::ActiveModel {
            id: Set(post.id.to_string()),
            slug: Set(post.slug.clone()),
            post_type: Set(post.post_type.clone()),
            category_id: Set(post.category_id.to_string()),
            status: Set(post.status.clone()),
            featured: Set(post.featured),
            title_en: Set(post.title_en.clone()),
            title_ar: Set(post.title_ar.clone()),
            subtitle_en: Set(post.subtitle_en.clone()),
            subtitle_ar: Set(post.subtitle_ar.clone()),
            excerpt_en: Set(post.excerpt_en.clone()),
            excerpt_ar: Set(post.excerpt_ar.clone()),
            body_json_en: Set(post.body_json_en.clone()),
            body_json_ar: Set(post.body_json_ar.clone()),
            cover_asset_id: Set(post.cover_asset_id.map(|v| v.to_string())),
            video_url: Set(post.video_url.clone()),
            author_employee_id: Set(post.author_employee_id.map(|v| v.to_string())),
            reviewer_employee_id: Set(post.reviewer_employee_id.map(|v| v.to_string())),
            product_slug: Set(post.product_slug.clone()),
            event_start_at: Set(post.event_start_at.map(|d| d.to_rfc3339())),
            event_end_at: Set(post.event_end_at.map(|d| d.to_rfc3339())),
            event_location: Set(post.event_location.clone()),
            seo_title_en: Set(post.seo_title_en.clone()),
            seo_title_ar: Set(post.seo_title_ar.clone()),
            seo_description_en: Set(post.seo_description_en.clone()),
            seo_description_ar: Set(post.seo_description_ar.clone()),
            og_image_url: Set(post.og_image_url.clone()),
            reading_time_minutes: Set(post.reading_time_minutes),
            published_at: Set(post.published_at.map(|d| d.to_rfc3339())),
            scheduled_at: Set(post.scheduled_at.map(|d| d.to_rfc3339())),
            created_at: Set(post.created_at.to_rfc3339()),
            updated_at: Set(post.updated_at.to_rfc3339()),
        };
        model.update(&tx).await?;

        editorial_post_tags::Entity::delete_many()
            .filter(editorial_post_tags::Column::PostId.eq(post.id.to_string()))
            .exec(&tx)
            .await?;

        for tag_id in &post.tag_ids {
            let pt = editorial_post_tags::ActiveModel {
                post_id: Set(post.id.to_string()),
                tag_id: Set(tag_id.to_string()),
            };
            pt.insert(&tx).await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn delete_post(&self, id: Uuid) -> Result<()> {
        editorial_posts::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_revisions(&self, post_id: Uuid) -> Result<Vec<EditorialPostRevision>> {
        let rows = editorial_post_revisions::Entity::find()
            .filter(editorial_post_revisions::Column::PostId.eq(post_id.to_string()))
            .order_by_desc(editorial_post_revisions::Column::VersionNumber)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(revision_into_domain).collect())
    }

    async fn create_revision(&self, rev: &EditorialPostRevision) -> Result<()> {
        let model = editorial_post_revisions::ActiveModel {
            id: Set(rev.id.to_string()),
            post_id: Set(rev.post_id.to_string()),
            editor_employee_id: Set(rev.editor_employee_id.map(|v| v.to_string())),
            version_number: Set(rev.version_number),
            snapshot_json: Set(rev.snapshot_json.clone()),
            change_summary: Set(rev.change_summary.clone()),
            created_at: Set(rev.created_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn list_job_postings(&self, open_only: bool) -> Result<Vec<JobPosting>> {
        let mut query = job_postings::Entity::find();
        if open_only {
            query = query.filter(job_postings::Column::Status.eq("open"));
        }
        let rows = query
            .order_by_desc(job_postings::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(job_into_domain).collect())
    }

    async fn find_job_posting_by_id(&self, id: Uuid) -> Result<Option<JobPosting>> {
        let row = job_postings::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?;
        Ok(row.map(job_into_domain))
    }

    async fn find_job_posting_by_slug(&self, slug: &str) -> Result<Option<JobPosting>> {
        let row = job_postings::Entity::find()
            .filter(job_postings::Column::Slug.eq(slug))
            .one(&self.db)
            .await?;
        Ok(row.map(job_into_domain))
    }

    async fn create_job_posting(&self, job: &JobPosting) -> Result<()> {
        let model = job_postings::ActiveModel {
            id: Set(job.id.to_string()),
            slug: Set(job.slug.clone()),
            title_en: Set(job.title_en.clone()),
            title_ar: Set(job.title_ar.clone()),
            department_id: Set(job.department_id.map(|v| v.to_string())),
            location_en: Set(job.location_en.clone()),
            location_ar: Set(job.location_ar.clone()),
            employment_type: Set(job.employment_type.clone()),
            work_mode: Set(job.work_mode.clone()),
            summary_en: Set(job.summary_en.clone()),
            summary_ar: Set(job.summary_ar.clone()),
            description_json_en: Set(job.description_json_en.clone()),
            description_json_ar: Set(job.description_json_ar.clone()),
            requirements_en: Set(job.requirements_en.clone()),
            requirements_ar: Set(job.requirements_ar.clone()),
            status: Set(job.status.clone()),
            hiring_manager_employee_id: Set(job.hiring_manager_employee_id.map(|v| v.to_string())),
            published_at: Set(job.published_at.map(|d| d.to_rfc3339())),
            created_at: Set(job.created_at.to_rfc3339()),
            updated_at: Set(job.updated_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn update_job_posting(&self, job: &JobPosting) -> Result<()> {
        let model = job_postings::ActiveModel {
            id: Set(job.id.to_string()),
            slug: Set(job.slug.clone()),
            title_en: Set(job.title_en.clone()),
            title_ar: Set(job.title_ar.clone()),
            department_id: Set(job.department_id.map(|v| v.to_string())),
            location_en: Set(job.location_en.clone()),
            location_ar: Set(job.location_ar.clone()),
            employment_type: Set(job.employment_type.clone()),
            work_mode: Set(job.work_mode.clone()),
            summary_en: Set(job.summary_en.clone()),
            summary_ar: Set(job.summary_ar.clone()),
            description_json_en: Set(job.description_json_en.clone()),
            description_json_ar: Set(job.description_json_ar.clone()),
            requirements_en: Set(job.requirements_en.clone()),
            requirements_ar: Set(job.requirements_ar.clone()),
            status: Set(job.status.clone()),
            hiring_manager_employee_id: Set(job.hiring_manager_employee_id.map(|v| v.to_string())),
            published_at: Set(job.published_at.map(|d| d.to_rfc3339())),
            created_at: Set(job.created_at.to_rfc3339()),
            updated_at: Set(job.updated_at.to_rfc3339()),
        };
        model.update(&self.db).await?;
        Ok(())
    }

    async fn delete_job_posting(&self, id: Uuid) -> Result<()> {
        job_postings::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_job_applications(
        &self,
        job_posting_id: Option<Uuid>,
    ) -> Result<Vec<JobApplication>> {
        let mut query = job_applications::Entity::find();
        if let Some(jid) = job_posting_id {
            query = query.filter(job_applications::Column::JobPostingId.eq(jid.to_string()));
        }
        let rows = query
            .order_by_desc(job_applications::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(application_into_domain).collect())
    }

    async fn find_job_application_by_id(&self, id: Uuid) -> Result<Option<JobApplication>> {
        let row = job_applications::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?;
        Ok(row.map(application_into_domain))
    }

    async fn create_job_application(&self, app: &JobApplication) -> Result<()> {
        let model = job_applications::ActiveModel {
            id: Set(app.id.to_string()),
            job_posting_id: Set(app.job_posting_id.to_string()),
            full_name: Set(app.full_name.clone()),
            email: Set(app.email.clone()),
            phone: Set(app.phone.clone()),
            linkedin_url: Set(app.linkedin_url.clone()),
            portfolio_url: Set(app.portfolio_url.clone()),
            resume_url: Set(app.resume_url.clone()),
            cover_letter: Set(app.cover_letter.clone()),
            status: Set(app.status.clone()),
            assigned_employee_id: Set(app.assigned_employee_id.map(|v| v.to_string())),
            notes: Set(app.notes.clone()),
            created_at: Set(app.created_at.to_rfc3339()),
            updated_at: Set(app.updated_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn update_job_application(&self, app: &JobApplication) -> Result<()> {
        let model = job_applications::ActiveModel {
            id: Set(app.id.to_string()),
            job_posting_id: Set(app.job_posting_id.to_string()),
            full_name: Set(app.full_name.clone()),
            email: Set(app.email.clone()),
            phone: Set(app.phone.clone()),
            linkedin_url: Set(app.linkedin_url.clone()),
            portfolio_url: Set(app.portfolio_url.clone()),
            resume_url: Set(app.resume_url.clone()),
            cover_letter: Set(app.cover_letter.clone()),
            status: Set(app.status.clone()),
            assigned_employee_id: Set(app.assigned_employee_id.map(|v| v.to_string())),
            notes: Set(app.notes.clone()),
            created_at: Set(app.created_at.to_rfc3339()),
            updated_at: Set(app.updated_at.to_rfc3339()),
        };
        model.update(&self.db).await?;
        Ok(())
    }

    async fn list_inquiries(&self) -> Result<Vec<ContactInquiry>> {
        let rows = contact_inquiries::Entity::find()
            .order_by_desc(contact_inquiries::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(inquiry_into_domain).collect())
    }

    async fn find_inquiry_by_id(&self, id: Uuid) -> Result<Option<ContactInquiry>> {
        let row = contact_inquiries::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?;
        Ok(row.map(inquiry_into_domain))
    }

    async fn create_inquiry(&self, inquiry: &ContactInquiry) -> Result<()> {
        let model = contact_inquiries::ActiveModel {
            id: Set(inquiry.id.to_string()),
            inquiry_type: Set(inquiry.inquiry_type.clone()),
            full_name: Set(inquiry.full_name.clone()),
            email: Set(inquiry.email.clone()),
            company_name: Set(inquiry.company_name.clone()),
            subject: Set(inquiry.subject.clone()),
            message: Set(inquiry.message.clone()),
            status: Set(inquiry.status.clone()),
            assigned_employee_id: Set(inquiry.assigned_employee_id.map(|v| v.to_string())),
            created_at: Set(inquiry.created_at.to_rfc3339()),
            updated_at: Set(inquiry.updated_at.to_rfc3339()),
        };
        model.insert(&self.db).await?;
        Ok(())
    }

    async fn update_inquiry(&self, inquiry: &ContactInquiry) -> Result<()> {
        let model = contact_inquiries::ActiveModel {
            id: Set(inquiry.id.to_string()),
            inquiry_type: Set(inquiry.inquiry_type.clone()),
            full_name: Set(inquiry.full_name.clone()),
            email: Set(inquiry.email.clone()),
            company_name: Set(inquiry.company_name.clone()),
            subject: Set(inquiry.subject.clone()),
            message: Set(inquiry.message.clone()),
            status: Set(inquiry.status.clone()),
            assigned_employee_id: Set(inquiry.assigned_employee_id.map(|v| v.to_string())),
            created_at: Set(inquiry.created_at.to_rfc3339()),
            updated_at: Set(inquiry.updated_at.to_rfc3339()),
        };
        model.update(&self.db).await?;
        Ok(())
    }
}
