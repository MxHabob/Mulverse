use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "audit_events")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub event_type: String,
    pub actor_id: Option<String>,
    pub actor_type: Option<String>,
    #[sea_orm(indexed)]
    pub product_id: Option<String>,
    #[sea_orm(indexed)]
    pub organization_id: Option<String>,
    pub resource_type: String,
    pub resource_id: String,
    pub action: String,
    pub details: Option<String>,
    pub ip_address: Option<String>,
    #[sea_orm(indexed)]
    pub timestamp: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
