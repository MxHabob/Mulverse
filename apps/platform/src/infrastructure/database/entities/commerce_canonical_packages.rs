use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_canonical_packages")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub canonical_product_id: String,
    pub slug: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<String>,
    pub warranty_kind: String,
    pub warranty_days: Option<i32>,
    pub warranty_label_ar: Option<String>,
    pub warranty_label_en: Option<String>,
    pub activation_mode: String,
    pub credit_amount: Option<String>,
    pub credit_currency: Option<String>,
    pub source_model: Option<String>,
    pub account_type: Option<String>,
    pub delivery_mode: Option<String>,
    pub reliability_note_ar: Option<String>,
    pub reliability_note_en: Option<String>,
    pub manual_stock_kind: Option<String>,
    pub manual_stock_quantity: Option<i32>,
    pub min_quantity: i32,
    pub max_quantity: Option<i32>,
    pub package_attributes_json: Option<String>,
    pub field_policies_json: Option<String>,
    pub field_provenance_json: Option<String>,
    pub last_synced_from_offer_id: Option<String>,
    pub last_synced_at: Option<DateTimeWithTimeZone>,
    pub sync_status: String,
    #[sea_orm(indexed)]
    pub is_visible: bool,
    #[sea_orm(indexed)]
    pub status: String,
    pub featured: bool,
    pub display_order: i32,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::commerce_canonical_products::Entity",
        from = "Column::CanonicalProductId",
        to = "super::commerce_canonical_products::Column::Id",
        on_delete = "Cascade"
    )]
    CanonicalProduct,
}

impl ActiveModelBehavior for ActiveModel {}
