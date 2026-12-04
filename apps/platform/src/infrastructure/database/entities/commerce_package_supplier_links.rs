use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_package_supplier_links")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub canonical_package_id: String,
    #[sea_orm(indexed)]
    pub supplier_offer_id: String,
    pub role: String,
    pub priority: i32,
    pub is_active: bool,
    pub notes: Option<String>,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::commerce_canonical_packages::Entity",
        from = "Column::CanonicalPackageId",
        to = "super::commerce_canonical_packages::Column::Id",
        on_delete = "Cascade"
    )]
    CanonicalPackage,
    #[sea_orm(
        belongs_to = "super::commerce_supplier_offers::Entity",
        from = "Column::SupplierOfferId",
        to = "super::commerce_supplier_offers::Column::Id",
        on_delete = "Cascade"
    )]
    SupplierOffer,
}

impl ActiveModelBehavior for ActiveModel {}
