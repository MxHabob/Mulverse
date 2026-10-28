use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "releases")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub application_id: String,
    #[sea_orm(indexed)]
    pub channel_id: String,
    pub version: String,
    pub version_major: i32,
    pub version_minor: i32,
    pub version_patch: i32,
    pub version_pre: Option<String>,
    pub status: String,
    pub release_notes: Option<String>,
    pub min_upgrade_version: Option<String>,
    pub created_at: String,
    pub published_at: Option<String>,
    pub withdrawn_at: Option<String>,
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
        belongs_to = "super::release_channels::Entity",
        from = "Column::ChannelId",
        to = "super::release_channels::Column::Id"
    )]
    ChannelId,
}

impl ActiveModelBehavior for ActiveModel {}
