use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_supplier_offer_changes")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub supplier_account_id: String,
    #[sea_orm(indexed)]
    pub supplier_offer_id: String,
    pub external_product_id: String,
    pub snapshot_id: String,
    pub change_kind: String,
    pub previous_cost: Option<String>,
    pub new_cost: Option<String>,
    pub currency: String,
    pub previous_available: Option<bool>,
    pub new_available: Option<bool>,
    pub previous_stock_quantity: Option<i32>,
    pub new_stock_quantity: Option<i32>,
    #[sea_orm(indexed)]
    pub detected_at: DateTimeWithTimeZone,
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
    #[sea_orm(
        belongs_to = "super::commerce_supplier_offers::Entity",
        from = "Column::SupplierOfferId",
        to = "super::commerce_supplier_offers::Column::Id",
        on_delete = "Cascade"
    )]
    SupplierOffer,
}

impl ActiveModelBehavior for ActiveModel {}
