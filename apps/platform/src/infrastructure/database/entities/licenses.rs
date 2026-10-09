use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "licenses")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub product_id: String,
    #[sea_orm(indexed)]
    pub organization_id: String,
    #[sea_orm(indexed)]
    pub product_organization_id: String,
    pub edition_id: Option<String>,
    pub plan_id: Option<String>,
    #[sea_orm(unique)]
    pub product_key_id: Option<String>,
    #[sea_orm(indexed)]
    pub status: String,
    pub issued_at: DateTimeWithTimeZone,
    pub valid_from: DateTimeWithTimeZone,
    pub valid_until: Option<DateTimeWithTimeZone>,
    pub max_version: Option<String>,
    pub min_version: Option<String>,
    pub offline_allowed: bool,
    pub offline_grace_period_days: Option<i32>,
    pub verification_interval_hours: Option<i32>,
    pub renewal_state: String,
    pub suspended_at: Option<DateTimeWithTimeZone>,
    pub revoked_at: Option<DateTimeWithTimeZone>,
    pub revoked_by: Option<String>,
    pub revocation_reason: Option<String>,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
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
        belongs_to = "super::organizations::Entity",
        from = "Column::OrganizationId",
        to = "super::organizations::Column::Id"
    )]
    OrganizationId,
    #[sea_orm(
        belongs_to = "super::product_organizations::Entity",
        from = "Column::ProductOrganizationId",
        to = "super::product_organizations::Column::Id"
    )]
    ProductOrganizationId,
    #[sea_orm(
        belongs_to = "super::product_editions::Entity",
        from = "Column::EditionId",
        to = "super::product_editions::Column::Id"
    )]
    EditionId,
    #[sea_orm(
        belongs_to = "super::product_plans::Entity",
        from = "Column::PlanId",
        to = "super::product_plans::Column::Id"
    )]
    PlanId,
    #[sea_orm(
        belongs_to = "super::product_keys::Entity",
        from = "Column::ProductKeyId",
        to = "super::product_keys::Column::Id"
    )]
    ProductKeyId,
}

impl ActiveModelBehavior for ActiveModel {}
