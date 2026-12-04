use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_canonical_products")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(unique)]
    pub slug: String,
    #[sea_orm(indexed)]
    pub brand_slug: Option<String>,
    #[sea_orm(indexed)]
    pub category_id: String,
    pub product_classification: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: String,
    pub description_en: String,
    #[sea_orm(indexed)]
    pub status: String,
    #[sea_orm(indexed)]
    pub is_visible: bool,
    pub featured: bool,
    pub display_order: i32,
    pub source_model: String,
    pub aliases_json: Option<String>,
    pub image_url: Option<String>,
    pub field_policies_json: Option<String>,
    pub field_provenance_json: Option<String>,
    pub metadata_json: Option<String>,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
