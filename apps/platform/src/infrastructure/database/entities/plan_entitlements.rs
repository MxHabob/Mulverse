use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "plan_entitlements")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub plan_id: String,
    #[sea_orm(primary_key, auto_increment = false)]
    pub entitlement_definition_id: String,
    pub granted: bool,
    pub value: Option<String>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::application_plans::Entity",
        from = "Column::PlanId",
        to = "super::application_plans::Column::Id",
        on_delete = "Cascade"
    )]
    PlanId,
    #[sea_orm(
        belongs_to = "super::entitlement_definitions::Entity",
        from = "Column::EntitlementDefinitionId",
        to = "super::entitlement_definitions::Column::Id"
    )]
    EntitlementDefinitionId,
}

impl ActiveModelBehavior for ActiveModel {}
