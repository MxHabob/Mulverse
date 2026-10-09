use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "departments")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    #[sea_orm(indexed)]
    pub organization_id: String,
    pub parent_department_id: Option<String>,
    pub name: String,
    pub code: String,
    pub description: Option<String>,
    pub status: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::organizations::Entity",
        from = "Column::OrganizationId",
        to = "super::organizations::Column::Id",
        on_delete = "Cascade"
    )]
    OrganizationId,
    #[sea_orm(
        belongs_to = "super::departments::Entity",
        from = "Column::ParentDepartmentId",
        to = "super::departments::Column::Id",
        on_delete = "SetNull"
    )]
    ParentDepartmentId,
}

impl ActiveModelBehavior for ActiveModel {}
