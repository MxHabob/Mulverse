use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_supplier_offers")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub supplier_account_id: String,
    pub external_product_id: String,
    pub name: String,
    pub description: Option<String>,
    pub category_hint: Option<String>,
    #[sea_orm(indexed)]
    pub product_classification: String,
    pub wholesale_cost: String,
    pub wholesale_currency: String,
    pub reference_retail_price: Option<String>,
    pub stock_kind: String,
    pub stock_quantity: Option<i32>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<String>,
    pub warranty_kind: Option<String>,
    pub warranty_days: Option<i32>,
    pub warranty_summary: Option<String>,
    pub activation_mode: String,
    pub delivery_mode: Option<String>,
    pub min_quantity: i32,
    pub max_quantity: Option<i32>,
    pub price_per: i32,
    pub promotions_json: Option<String>,
    pub requirements_json: Option<String>,
    pub raw_metadata_json: Option<String>,
    pub is_available: bool,
    #[sea_orm(indexed)]
    pub is_excluded: bool,
    pub exclusion_reason: Option<String>,
    pub first_seen_at: DateTimeWithTimeZone,
    pub last_seen_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::commerce_supplier_accounts::Entity",
        from = "Column::SupplierAccountId",
        to = "super::commerce_supplier_accounts::Column::Id",
        on_delete = "Cascade"
    )]
    SupplierAccount,
}

impl ActiveModelBehavior for ActiveModel {}
