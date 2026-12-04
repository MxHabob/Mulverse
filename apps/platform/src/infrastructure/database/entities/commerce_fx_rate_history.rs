use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_fx_rate_history")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub fx_rate_id: String,
    pub from_currency: String,
    pub to_currency: String,
    pub previous_rate: Option<String>,
    pub new_rate: String,
    pub is_active: bool,
    pub notes: Option<String>,
    pub changed_by: Option<String>,
    pub effective_at: DateTimeWithTimeZone,
    #[sea_orm(indexed)]
    pub recorded_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
