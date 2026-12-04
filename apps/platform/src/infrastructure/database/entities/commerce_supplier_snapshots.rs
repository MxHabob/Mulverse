use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_supplier_snapshots")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub supplier_account_id: String,
    #[sea_orm(indexed)]
    pub is_last_good: bool,
    pub product_count: i32,
    pub raw_payload_json: String,
    pub prices_updated_at: Option<DateTimeWithTimeZone>,
    #[sea_orm(indexed)]
    pub fetched_at: DateTimeWithTimeZone,
    pub latency_ms: Option<i32>,
    pub status: String,
    pub error_message: Option<String>,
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
