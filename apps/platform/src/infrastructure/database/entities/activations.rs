use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "activations")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub license_id: String,
    #[sea_orm(indexed)]
    pub product_id: String,
    #[sea_orm(indexed)]
    pub organization_id: String,
    pub installation_id: String,
    pub platform: String,
    pub app_version: Option<String>,
    #[sea_orm(indexed)]
    pub status: String,
    pub activated_at: String,
    pub last_seen_at: Option<String>,
    pub deactivated_at: Option<String>,
    pub revoked_at: Option<String>,
    pub machine_label: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::licenses::Entity",
        from = "Column::LicenseId",
        to = "super::licenses::Column::Id"
    )]
    LicenseId,
    #[sea_orm(
        belongs_to = "super::products::Entity",
        from = "Column::ProductId",
        to = "super::products::Column::Id"
    )]
    ProductId,
    #[sea_orm(
        belongs_to = "super::organizations::Entity",
        from = "Column::OrganizationId",
        to = "super::organizations::Column::Id"
    )]
    OrganizationId,
}

impl ActiveModelBehavior for ActiveModel {}
