use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_pricing_rules")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub scope_type: String,
    pub scope_target_id: String,
    pub priority: i32,
    #[sea_orm(indexed)]
    pub enabled: bool,
    pub profit_mode: String,
    pub profit_value: Option<String>,
    pub profit_fixed: Option<String>,
    pub fixed_expense: Option<String>,
    pub percent_expense: Option<String>,
    pub transfer_fee_percent: Option<String>,
    pub payment_fee_percent: Option<String>,
    pub warranty_reserve_percent: Option<String>,
    pub operational_expenses_json: Option<String>,
    pub min_profit: Option<String>,
    pub rounding_step: Option<String>,
    pub rounding_mode: Option<String>,
    pub fixed_sell_price: Option<String>,
    pub fixed_sell_currency: Option<String>,
    pub display_currency: String,
    pub created_by: Option<String>,
    pub updated_by: Option<String>,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
