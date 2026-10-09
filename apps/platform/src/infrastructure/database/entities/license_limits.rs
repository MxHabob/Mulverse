use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "license_limits")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub license_id: String,
    pub limit_definition_id: String,
    pub max_value: Option<i64>,
    pub created_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::licenses::Entity",
        from = "Column::LicenseId",
        to = "super::licenses::Column::Id"
    )]
    LicenseId,
    #[sea_orm(
        belongs_to = "super::limit_definitions::Entity",
        from = "Column::LimitDefinitionId",
        to = "super::limit_definitions::Column::Id"
    )]
    LimitDefinitionId,
}

impl ActiveModelBehavior for ActiveModel {}

impl Related<super::limit_definitions::Entity> for Entity {
    fn to() -> RelationDef {
        Relation::LimitDefinitionId.def()
    }
}
