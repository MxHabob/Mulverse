use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_supplier_accounts")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub supplier_kind: String,
    pub account_label: String,
    pub base_url: String,
    pub auth_mode: String,
    pub api_key_ciphertext: Option<String>,
    pub api_key_hint: Option<String>,
    pub encryption_key_version: i32,
    #[sea_orm(indexed)]
    pub enabled: bool,
    pub sync_interval_secs: i32,
    pub default_currency: String,
    pub timeout_ms: i32,
    pub etag: Option<String>,
    #[sea_orm(indexed)]
    pub connection_status: String,
    pub last_sync_at: Option<DateTimeWithTimeZone>,
    pub last_success_at: Option<DateTimeWithTimeZone>,
    pub last_latency_ms: Option<i32>,
    pub last_error: Option<String>,
    pub rate_limit_until: Option<DateTimeWithTimeZone>,
    pub wallet_balance: Option<String>,
    pub wallet_currency: Option<String>,
    pub metadata_json: Option<String>,
    pub created_at: DateTimeWithTimeZone,
    pub updated_at: DateTimeWithTimeZone,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
