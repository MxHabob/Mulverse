use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "editorial_posts")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(unique)]
    pub slug: String,
    #[sea_orm(indexed)]
    pub post_type: String,
    #[sea_orm(indexed)]
    pub category_id: String,
    #[sea_orm(indexed)]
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
    pub cover_asset_id: Option<String>,
    pub video_url: Option<String>,
    #[sea_orm(indexed)]
    pub author_employee_id: Option<String>,
    #[sea_orm(indexed)]
    pub reviewer_employee_id: Option<String>,
    #[sea_orm(indexed)]
    pub product_slug: Option<String>,
    pub event_start_at: Option<String>,
    pub event_end_at: Option<String>,
    pub event_location: Option<String>,
    pub seo_title_en: Option<String>,
    pub seo_title_ar: Option<String>,
    pub seo_description_en: Option<String>,
    pub seo_description_ar: Option<String>,
    pub og_image_url: Option<String>,
    pub reading_time_minutes: i32,
    #[sea_orm(indexed)]
    pub published_at: Option<String>,
    pub scheduled_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::media_categories::Entity",
        from = "Column::CategoryId",
        to = "super::media_categories::Column::Id",
        on_delete = "Restrict"
    )]
    Category,
    #[sea_orm(
        belongs_to = "super::media_assets::Entity",
        from = "Column::CoverAssetId",
        to = "super::media_assets::Column::Id",
        on_delete = "SetNull"
    )]
    CoverAsset,
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::AuthorEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    AuthorEmployee,
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::ReviewerEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    ReviewerEmployee,
}

impl ActiveModelBehavior for ActiveModel {}
