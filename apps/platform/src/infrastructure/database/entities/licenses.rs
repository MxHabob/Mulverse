use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "licenses")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub product_id: String,
    pub organization_id: String,
    pub product_organization_id: String,
    pub edition_id: Option<String>,
    pub plan_id: Option<String>,
    pub product_key_id: Option<String>,
    pub status: String,
    pub issued_at: String,
    pub valid_from: String,
    pub valid_until: Option<String>,
    pub max_version: Option<String>,
    pub min_version: Option<String>,
    pub offline_allowed: bool,
    pub offline_grace_period_days: Option<i32>,
    pub verification_interval_hours: Option<i32>,
    pub max_activations: Option<i32>,
    pub renewal_state: String,
    pub suspended_at: Option<String>,
    pub revoked_at: Option<String>,
    pub revoked_by: Option<String>,
    pub revocation_reason: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
