use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "product_deployments")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub product_organization_id: String,
    pub name: String,
    pub environment: String,
    pub status: String,
    pub verification_status: String,
    pub identity_fingerprint: Option<String>,
    pub verified_at: Option<DateTimeWithTimeZone>,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::product_organizations::Entity",
        from = "Column::ProductOrganizationId",
        to = "super::product_organizations::Column::Id"
    )]
    ProductOrganizationId,
}

impl ActiveModelBehavior for ActiveModel {}
