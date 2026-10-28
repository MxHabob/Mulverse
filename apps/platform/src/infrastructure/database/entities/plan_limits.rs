use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "plan_limits")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub plan_id: String,
    #[sea_orm(primary_key, auto_increment = false)]
    pub limit_definition_id: String,
    pub max_value: Option<i64>,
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
        belongs_to = "super::limit_definitions::Entity",
        from = "Column::LimitDefinitionId",
        to = "super::limit_definitions::Column::Id"
    )]
    LimitDefinitionId,
}

impl ActiveModelBehavior for ActiveModel {}
