use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "release_artifacts")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub release_id: String,
    pub component: String,
    pub format: String,
    pub platform: String,
    pub architecture: String,
    pub file_name: String,
    pub storage_path: String,
    pub checksum_sha256: String,
    pub signature: Option<String>,
    pub file_size_bytes: i64,
    pub status: String,
    pub created_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::releases::Entity",
        from = "Column::ReleaseId",
        to = "super::releases::Column::Id"
    )]
    ReleaseId,
}

impl ActiveModelBehavior for ActiveModel {}
