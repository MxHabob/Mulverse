use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct DesignTemplate {
    pub id: Uuid,
    pub org_id: String,
    pub name: String,
    pub name_ar: Option<String>,
    pub name_en: Option<String>,
    pub description: Option<String>,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub document_type: String,
    pub entity_type: String,
    pub page_size: String,
    pub page_width_mm: Option<f64>,
    pub page_height_mm: Option<f64>,
    pub orientation: String,
    pub margins_json: Option<String>,
    pub locale: Option<String>,
    pub tags: Option<String>,
    pub document_json: String,
    pub status: String,
    pub is_default: bool,
    pub version: i32,
    pub published_version: Option<i32>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct DesignTemplateVersion {
    pub id: Uuid,
    pub template_id: Uuid,
    pub version: i32,
    pub document_json: String,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize, utoipa::ToSchema)]
pub struct CreateDesignTemplateRequest {
    pub name: String,
    pub name_ar: Option<String>,
    pub name_en: Option<String>,
    pub description: Option<String>,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub document_type: Option<String>,
    pub entity_type: Option<String>,
    pub page_size: Option<String>,
    pub page_width_mm: Option<f64>,
    pub page_height_mm: Option<f64>,
    pub orientation: Option<String>,
    pub margins_json: Option<String>,
    pub locale: Option<String>,
    pub tags: Option<String>,
    pub document_json: Option<String>,
}

#[derive(Debug, Clone, Deserialize, utoipa::ToSchema)]
pub struct UpdateDesignTemplateRequest {
    pub name: Option<String>,
    pub name_ar: Option<String>,
    pub name_en: Option<String>,
    pub description: Option<String>,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub document_type: Option<String>,
    pub entity_type: Option<String>,
    pub page_size: Option<String>,
    pub page_width_mm: Option<f64>,
    pub page_height_mm: Option<f64>,
    pub orientation: Option<String>,
    pub margins_json: Option<String>,
    pub locale: Option<String>,
    pub tags: Option<String>,
    pub document_json: Option<String>,
    pub status: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize, utoipa::IntoParams)]
pub struct TemplateListQuery {
    pub document_type: Option<String>,
    pub entity_type: Option<String>,
    pub status: Option<String>,
}
