use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "license_entitlements")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub license_id: String,
    pub entitlement_definition_id: String,
    pub granted: bool,
    pub value: Option<String>,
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
        belongs_to = "super::entitlement_definitions::Entity",
        from = "Column::EntitlementDefinitionId",
        to = "super::entitlement_definitions::Column::Id"
    )]
    EntitlementDefinitionId,
}

impl ActiveModelBehavior for ActiveModel {}

impl Related<super::entitlement_definitions::Entity> for Entity {
    fn to() -> RelationDef {
        Relation::EntitlementDefinitionId.def()
    }
}
