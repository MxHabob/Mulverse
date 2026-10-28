use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "licenses")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub application_id: String,
    #[sea_orm(indexed)]
    pub customer_id: String,
    #[sea_orm(indexed)]
    pub application_customer_id: String,
    pub edition_id: Option<String>,
    pub plan_id: Option<String>,
    #[sea_orm(unique)]
    pub application_key_id: Option<String>,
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
        belongs_to = "super::applications::Entity",
        from = "Column::ApplicationId",
        to = "super::applications::Column::Id"
    )]
    ApplicationId,
    #[sea_orm(
        belongs_to = "super::customers::Entity",
        from = "Column::CustomerId",
        to = "super::customers::Column::Id"
    )]
    CustomerId,
    #[sea_orm(
        belongs_to = "super::application_customers::Entity",
        from = "Column::ApplicationCustomerId",
        to = "super::application_customers::Column::Id"
    )]
    ApplicationCustomerId,
    #[sea_orm(
        belongs_to = "super::application_editions::Entity",
        from = "Column::EditionId",
        to = "super::application_editions::Column::Id"
    )]
    EditionId,
    #[sea_orm(
        belongs_to = "super::application_plans::Entity",
        from = "Column::PlanId",
        to = "super::application_plans::Column::Id"
    )]
    PlanId,
    #[sea_orm(
        belongs_to = "super::application_keys::Entity",
        from = "Column::ApplicationKeyId",
        to = "super::application_keys::Column::Id"
    )]
    ApplicationKeyId,
}

impl ActiveModelBehavior for ActiveModel {}
