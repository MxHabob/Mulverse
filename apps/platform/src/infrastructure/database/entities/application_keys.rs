use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "application_keys")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub application_id: String,
    pub key_type: String,
    pub edition_id: Option<String>,
    pub plan_id: Option<String>,
    #[sea_orm(unique)]
    pub key_hash: String,
    pub key_prefix: String,
    #[sea_orm(indexed)]
    pub status: String,
    #[sea_orm(indexed)]
    pub issued_to_customer_id: Option<String>,
    pub generated_at: String,
    pub issued_at: Option<String>,
    pub activated_at: Option<String>,
    pub license_validity_days: Option<i64>,
    pub revoked_at: Option<String>,
    pub revoked_by: Option<String>,
    pub revocation_reason: Option<String>,
    pub expires_at: Option<String>,
    pub created_at: String,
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
        belongs_to = "super::customers::Entity",
        from = "Column::IssuedToCustomerId",
        to = "super::customers::Column::Id"
    )]
    IssuedToCustomerId,
}

impl ActiveModelBehavior for ActiveModel {}
