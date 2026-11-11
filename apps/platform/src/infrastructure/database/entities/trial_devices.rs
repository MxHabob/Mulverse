use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "trial_devices")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(unique)]
    pub device_id: String,
    pub device_public_key: String,
    #[sea_orm(indexed)]
    pub customer_id: Option<String>,
    pub application_id: Option<String>,
    pub installation_id: String,
    pub platform: String,
    pub app_version: String,
    pub machine_label: Option<String>,
    #[sea_orm(indexed)]
    pub status: String,
    pub trial_started_at: String,
    pub trial_expires_at: String,
    pub last_seen_at: String,
    pub revoked_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
