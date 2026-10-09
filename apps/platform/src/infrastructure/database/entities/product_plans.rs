use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "product_plans")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub product_id: String,
    #[sea_orm(indexed)]
    pub edition_id: String,
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub status: String,
    pub display_order: i32,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::products::Entity",
        from = "Column::ProductId",
        to = "super::products::Column::Id"
    )]
    ProductId,
    #[sea_orm(
        belongs_to = "super::product_editions::Entity",
        from = "Column::EditionId",
        to = "super::product_editions::Column::Id"
    )]
    EditionId,
}

impl ActiveModelBehavior for ActiveModel {}
