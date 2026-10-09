use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "activations")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub license_id: String,
    pub product_id: String,
    pub organization_id: String,
    pub installation_id: String,
    pub platform: String,
    pub app_version: Option<String>,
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
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
