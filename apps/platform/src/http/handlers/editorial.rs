use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::http::header::CACHE_CONTROL;
use axum::response::{AppendHeaders, IntoResponse};
use serde::Deserialize;
use uuid::Uuid;

use crate::application::editorial::*;
use crate::domain::editorial::*;
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;
use crate::infrastructure::storage::PresignedUpload;

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct PresignMediaUploadRequest {
    pub file_name: String,
    pub content_type: Option<String>,
    pub folder: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct PublicPostsQuery {
    pub category: Option<String>,
    pub post_type: Option<String>,
    pub tag: Option<String>,
    pub search: Option<String>,
    pub sort: Option<String>,
    pub page: Option<u64>,
    pub per_page: Option<u64>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
pub struct AdminApplicationsQuery {
    pub job_posting_id: Option<Uuid>,
}

async fn require_platform_perm(
    state: &AppState,
    auth: &AuthUser,
    resource: &str,
    action: &str,
) -> Result<()> {
    if state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "company", "manage")
        .await?
        || state
            .rbac_service
            .user_can_manage_platform_resource(auth.user.id, resource, action)
            .await?
    {
        Ok(())
    } else {
        Err(AppError::forbidden(format!(
            "Permission {resource}:{action} or company:manage is required"
        )))
    }
}

// ─── Public Endpoints ────────────────────────────────────────────────────────

const PUBLIC_CACHE_CONTROL: &str = "public, max-age=60, stale-while-revalidate=300";

type CachedJson<T> = (
    AppendHeaders<[(axum::http::HeaderName, &'static str); 1]>,
    Json<T>,
);

fn public_cached_json<T>(data: T) -> CachedJson<T> {
    (
        AppendHeaders([(CACHE_CONTROL, PUBLIC_CACHE_CONTROL)]),
        Json(data),
    )
}

#[utoipa::path(
    get,
    path = "/api/v1/public/media/categories",
    operation_id = "list_public_media_categories",
    tag = "public-media",
    responses((status = 200, description = "Media categories", body = Vec<MediaCategory>))
)]
pub async fn list_public_categories(
    State(state): State<AppState>,
) -> Result<CachedJson<Vec<MediaCategory>>> {
    Ok(public_cached_json(
        state.editorial_service.list_categories().await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/media/tags",
    operation_id = "list_public_media_tags",
    tag = "public-media",
    responses((status = 200, description = "Media tags", body = Vec<MediaTag>))
)]
pub async fn list_public_tags(State(state): State<AppState>) -> Result<CachedJson<Vec<MediaTag>>> {
    Ok(public_cached_json(
        state.editorial_service.list_tags().await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/media/posts",
    operation_id = "list_public_media_posts",
    tag = "public-media",
    params(PublicPostsQuery),
    responses((status = 200, description = "Published editorial posts", body = Vec<EditorialPost>))
)]
pub async fn list_public_posts(
    State(state): State<AppState>,
    Query(query): Query<PublicPostsQuery>,
) -> Result<CachedJson<Vec<EditorialPost>>> {
    Ok(public_cached_json(
        state
            .editorial_service
            .list_posts(
                true,
                query.category.as_deref(),
                query.post_type.as_deref(),
                query.tag.as_deref(),
                query.search.as_deref(),
            )
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/media/posts/paginated",
    operation_id = "list_public_media_posts_paginated",
    tag = "public-media",
    params(PublicPostsQuery),
    responses((status = 200, description = "Paginated published editorial posts", body = PaginatedEditorialPostsResponse))
)]
pub async fn list_public_posts_paginated(
    State(state): State<AppState>,
    Query(query): Query<PublicPostsQuery>,
) -> Result<CachedJson<PaginatedEditorialPostsResponse>> {
    let page = query.page.unwrap_or(1).max(1);
    let per_page = query.per_page.unwrap_or(12).clamp(1, 50);
    Ok(public_cached_json(
        state
            .editorial_service
            .list_posts_paginated(
                true,
                query.category.as_deref(),
                query.post_type.as_deref(),
                query.tag.as_deref(),
                query.search.as_deref(),
                query.sort.as_deref(),
                page,
                per_page,
            )
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/media/posts/{slug}",
    operation_id = "get_public_media_post",
    tag = "public-media",
    params(("slug" = String, Path, description = "Editorial post slug")),
    responses((status = 200, description = "Published editorial post", body = EditorialPost))
)]
pub async fn get_public_post(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> Result<CachedJson<EditorialPost>> {
    Ok(public_cached_json(
        state
            .editorial_service
            .get_published_post_by_slug(&slug)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/media/press-assets",
    operation_id = "list_public_press_assets",
    tag = "public-media",
    responses((status = 200, description = "Official press kit assets", body = Vec<MediaAsset>))
)]
pub async fn list_public_press_assets(
    State(state): State<AppState>,
) -> Result<CachedJson<Vec<MediaAsset>>> {
    Ok(public_cached_json(
        state.editorial_service.list_assets(true).await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/careers",
    operation_id = "list_public_job_postings",
    tag = "public-corporate",
    responses((status = 200, description = "Open job postings", body = Vec<JobPosting>))
)]
pub async fn list_public_jobs(
    State(state): State<AppState>,
) -> Result<CachedJson<Vec<JobPosting>>> {
    Ok(public_cached_json(
        state.editorial_service.list_job_postings(true).await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/public/careers/{slug}",
    operation_id = "get_public_job_posting",
    tag = "public-corporate",
    params(("slug" = String, Path, description = "Job posting slug")),
    responses((status = 200, description = "Job posting detail", body = JobPosting))
)]
pub async fn get_public_job(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> Result<CachedJson<JobPosting>> {
    Ok(public_cached_json(
        state.editorial_service.get_job_by_slug(&slug).await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/careers/{id}/apply",
    operation_id = "submit_public_job_application",
    tag = "public-corporate",
    params(("id" = Uuid, Path, description = "Job posting ID")),
    request_body = SubmitJobApplicationRequest,
    responses((status = 201, description = "Job application submitted", body = JobApplication))
)]
pub async fn submit_public_job_application(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<SubmitJobApplicationRequest>,
) -> Result<impl IntoResponse> {
    let app = state
        .editorial_service
        .submit_job_application(id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(app)))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/contact",
    operation_id = "submit_public_contact_inquiry",
    tag = "public-corporate",
    request_body = SubmitContactInquiryRequest,
    responses((status = 201, description = "Contact inquiry submitted", body = ContactInquiry))
)]
pub async fn submit_public_contact_inquiry(
    State(state): State<AppState>,
    Json(req): Json<SubmitContactInquiryRequest>,
) -> Result<impl IntoResponse> {
    let inquiry = state.editorial_service.submit_inquiry(req).await?;
    Ok((StatusCode::CREATED, Json(inquiry)))
}

// ─── Admin / Editorial Studio Endpoints ──────────────────────────────────────

#[utoipa::path(
    get,
    path = "/api/v1/admin/editorial/overview",
    operation_id = "get_editorial_overview",
    tag = "editorial",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Editorial & corporate CMS overview", body = EditorialOverviewDto))
)]
pub async fn get_editorial_overview(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<EditorialOverviewDto>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.editorial_service.get_overview().await?))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/editorial/categories",
    operation_id = "admin_list_media_categories",
    tag = "editorial",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Media categories", body = Vec<MediaCategory>))
)]
pub async fn admin_list_categories(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<MediaCategory>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.editorial_service.list_categories().await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/editorial/categories",
    operation_id = "admin_create_media_category",
    tag = "editorial",
    request_body = CreateCategoryRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Created category", body = MediaCategory))
)]
pub async fn admin_create_category(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateCategoryRequest>,
) -> Result<impl IntoResponse> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    let cat = state.editorial_service.create_category(req).await?;
    Ok((StatusCode::CREATED, Json(cat)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/editorial/tags",
    operation_id = "admin_list_media_tags",
    tag = "editorial",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Media tags", body = Vec<MediaTag>))
)]
pub async fn admin_list_tags(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<MediaTag>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.editorial_service.list_tags().await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/editorial/tags",
    operation_id = "admin_create_media_tag",
    tag = "editorial",
    request_body = CreateTagRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Created tag", body = MediaTag))
)]
pub async fn admin_create_tag(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateTagRequest>,
) -> Result<impl IntoResponse> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    let tag = state.editorial_service.create_tag(req).await?;
    Ok((StatusCode::CREATED, Json(tag)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/editorial/posts",
    operation_id = "admin_list_editorial_posts",
    tag = "editorial",
    params(PublicPostsQuery),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "All editorial posts", body = Vec<EditorialPost>))
)]
pub async fn admin_list_posts(
    auth: AuthUser,
    State(state): State<AppState>,
    Query(query): Query<PublicPostsQuery>,
) -> Result<Json<Vec<EditorialPost>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(
        state
            .editorial_service
            .list_posts(
                false,
                query.category.as_deref(),
                query.post_type.as_deref(),
                query.tag.as_deref(),
                query.search.as_deref(),
            )
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/editorial/posts",
    operation_id = "admin_create_editorial_post",
    tag = "editorial",
    request_body = CreateEditorialPostRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Created editorial post", body = EditorialPost))
)]
pub async fn admin_create_post(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateEditorialPostRequest>,
) -> Result<impl IntoResponse> {
    if req.status.as_deref() == Some("published") {
        require_platform_perm(&state, &auth, "editorial", "publish").await?;
    } else {
        require_platform_perm(&state, &auth, "editorial", "write").await?;
    }
    let post = state.editorial_service.create_post(req).await?;
    Ok((StatusCode::CREATED, Json(post)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/editorial/posts/{id}",
    operation_id = "admin_get_editorial_post",
    tag = "editorial",
    params(("id" = Uuid, Path, description = "Editorial post ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Editorial post", body = EditorialPost))
)]
pub async fn admin_get_post(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<EditorialPost>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.editorial_service.get_post_by_id(id).await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/editorial/posts/{id}",
    operation_id = "admin_update_editorial_post",
    tag = "editorial",
    params(("id" = Uuid, Path, description = "Editorial post ID")),
    request_body = UpdateEditorialPostRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated editorial post", body = EditorialPost))
)]
pub async fn admin_update_post(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateEditorialPostRequest>,
) -> Result<Json<EditorialPost>> {
    if req.status.as_deref() == Some("published") || req.status.as_deref() == Some("scheduled") {
        require_platform_perm(&state, &auth, "editorial", "publish").await?;
    } else {
        require_platform_perm(&state, &auth, "editorial", "write").await?;
    }
    Ok(Json(state.editorial_service.update_post(id, req).await?))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/editorial/posts/{id}",
    operation_id = "admin_delete_editorial_post",
    tag = "editorial",
    params(("id" = Uuid, Path, description = "Editorial post ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Deleted editorial post"))
)]
pub async fn admin_delete_post(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode> {
    require_platform_perm(&state, &auth, "editorial", "publish").await?;
    state.editorial_service.delete_post(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/editorial/posts/{id}/revisions",
    operation_id = "admin_list_editorial_post_revisions",
    tag = "editorial",
    params(("id" = Uuid, Path, description = "Editorial post ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Editorial post revisions", body = Vec<EditorialPostRevision>))
)]
pub async fn admin_list_post_revisions(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Vec<EditorialPostRevision>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.editorial_service.list_revisions(id).await?))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/media-assets",
    operation_id = "admin_list_media_assets",
    tag = "editorial",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "All media assets", body = Vec<MediaAsset>))
)]
pub async fn admin_list_media_assets(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<MediaAsset>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.editorial_service.list_assets(false).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/media-assets/presign-upload",
    operation_id = "admin_presign_media_upload",
    tag = "editorial",
    security(("bearer_auth" = [])),
    request_body = PresignMediaUploadRequest,
    responses((status = 200, description = "Presigned R2 upload URL", body = PresignedUpload))
)]
pub async fn admin_presign_media_upload(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<PresignMediaUploadRequest>,
) -> Result<Json<PresignedUpload>> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    let clean_name = req.file_name.trim().replace(
        |c: char| !c.is_ascii_alphanumeric() && c != '.' && c != '-' && c != '_',
        "-",
    );
    if clean_name.is_empty() {
        return Err(AppError::validation("Invalid file_name"));
    }
    let folder = req
        .folder
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.contains(".."))
        .unwrap_or("media");
    let object_key = format!("{folder}/{}-{}", Uuid::new_v4(), clean_name);
    let content_type = req
        .content_type
        .as_deref()
        .unwrap_or("application/octet-stream");
    let presigned = state
        .storage_service
        .presign_upload(&object_key, content_type, 900)
        .await?;
    Ok(Json(presigned))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/media-assets",
    operation_id = "admin_create_media_asset",
    tag = "editorial",
    request_body = CreateMediaAssetRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Created media asset", body = MediaAsset))
)]
pub async fn admin_create_media_asset(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateMediaAssetRequest>,
) -> Result<impl IntoResponse> {
    require_platform_perm(&state, &auth, "media_assets", "manage").await?;
    let asset = state.editorial_service.create_asset(req).await?;
    Ok((StatusCode::CREATED, Json(asset)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/media-assets/{id}",
    operation_id = "admin_update_media_asset",
    tag = "editorial",
    params(("id" = Uuid, Path, description = "Media asset ID")),
    request_body = UpdateMediaAssetRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated media asset", body = MediaAsset))
)]
pub async fn admin_update_media_asset(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateMediaAssetRequest>,
) -> Result<Json<MediaAsset>> {
    require_platform_perm(&state, &auth, "media_assets", "manage").await?;
    Ok(Json(state.editorial_service.update_asset(id, req).await?))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/media-assets/{id}",
    operation_id = "admin_delete_media_asset",
    tag = "editorial",
    params(("id" = Uuid, Path, description = "Media asset ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Deleted media asset"))
)]
pub async fn admin_delete_media_asset(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode> {
    require_platform_perm(&state, &auth, "media_assets", "manage").await?;
    state.editorial_service.delete_asset(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/careers/jobs",
    operation_id = "admin_list_job_postings",
    tag = "corporate",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "All job postings", body = Vec<JobPosting>))
)]
pub async fn admin_list_jobs(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<JobPosting>>> {
    require_platform_perm(&state, &auth, "careers", "manage").await?;
    Ok(Json(
        state.editorial_service.list_job_postings(false).await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/careers/jobs",
    operation_id = "admin_create_job_posting",
    tag = "corporate",
    request_body = CreateJobPostingRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Created job posting", body = JobPosting))
)]
pub async fn admin_create_job(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateJobPostingRequest>,
) -> Result<impl IntoResponse> {
    require_platform_perm(&state, &auth, "careers", "manage").await?;
    let job = state.editorial_service.create_job_posting(req).await?;
    Ok((StatusCode::CREATED, Json(job)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/careers/jobs/{id}",
    operation_id = "admin_update_job_posting",
    tag = "corporate",
    params(("id" = Uuid, Path, description = "Job posting ID")),
    request_body = UpdateJobPostingRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated job posting", body = JobPosting))
)]
pub async fn admin_update_job(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateJobPostingRequest>,
) -> Result<Json<JobPosting>> {
    require_platform_perm(&state, &auth, "careers", "manage").await?;
    Ok(Json(
        state.editorial_service.update_job_posting(id, req).await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/careers/jobs/{id}",
    operation_id = "admin_delete_job_posting",
    tag = "corporate",
    params(("id" = Uuid, Path, description = "Job posting ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Deleted job posting"))
)]
pub async fn admin_delete_job(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode> {
    require_platform_perm(&state, &auth, "careers", "manage").await?;
    state.editorial_service.delete_job_posting(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/careers/applications",
    operation_id = "admin_list_job_applications",
    tag = "corporate",
    params(AdminApplicationsQuery),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Job applications", body = Vec<JobApplication>))
)]
pub async fn admin_list_job_applications(
    auth: AuthUser,
    State(state): State<AppState>,
    Query(query): Query<AdminApplicationsQuery>,
) -> Result<Json<Vec<JobApplication>>> {
    require_platform_perm(&state, &auth, "careers", "manage").await?;
    Ok(Json(
        state
            .editorial_service
            .list_job_applications(query.job_posting_id)
            .await?,
    ))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/careers/applications/{id}",
    operation_id = "admin_update_job_application",
    tag = "corporate",
    params(("id" = Uuid, Path, description = "Job application ID")),
    request_body = UpdateJobApplicationRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated job application", body = JobApplication))
)]
pub async fn admin_update_job_application(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateJobApplicationRequest>,
) -> Result<Json<JobApplication>> {
    require_platform_perm(&state, &auth, "careers", "manage").await?;
    Ok(Json(
        state
            .editorial_service
            .update_job_application(id, req)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/inquiries",
    operation_id = "admin_list_contact_inquiries",
    tag = "corporate",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Contact inquiries", body = Vec<ContactInquiry>))
)]
pub async fn admin_list_inquiries(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<ContactInquiry>>> {
    require_platform_perm(&state, &auth, "inquiries", "manage").await?;
    Ok(Json(state.editorial_service.list_inquiries().await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/inquiries/{id}",
    operation_id = "admin_update_contact_inquiry",
    tag = "corporate",
    params(("id" = Uuid, Path, description = "Inquiry ID")),
    request_body = UpdateContactInquiryRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated inquiry", body = ContactInquiry))
)]
pub async fn admin_update_inquiry(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateContactInquiryRequest>,
) -> Result<Json<ContactInquiry>> {
    require_platform_perm(&state, &auth, "inquiries", "manage").await?;
    Ok(Json(state.editorial_service.update_inquiry(id, req).await?))
}
