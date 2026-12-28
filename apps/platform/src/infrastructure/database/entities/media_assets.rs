use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "media_assets")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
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
    #[sea_orm(indexed)]
    pub uploaded_by_employee_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::UploadedByEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    UploadedByEmployee,
}

impl ActiveModelBehavior for ActiveModel {}
