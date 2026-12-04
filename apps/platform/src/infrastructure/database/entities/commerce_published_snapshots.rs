use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "commerce_published_snapshots")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(unique)]
    pub version: i64,
    #[sea_orm(indexed)]
    pub status: String,
    pub is_active: bool,
    pub catalog_payload_json: String,
    pub diff_summary_json: Option<String>,
    pub pricing_snapshot_json: Option<String>,
    pub notes: Option<String>,
    pub published_by: String,
    #[sea_orm(indexed)]
    pub published_at: DateTimeWithTimeZone,
    pub rolled_back_from_version: Option<i64>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
