use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "editorial_post_revisions")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub post_id: String,
    #[sea_orm(indexed)]
    pub editor_employee_id: Option<String>,
    pub version_number: i32,
    pub snapshot_json: String,
    pub change_summary: Option<String>,
    pub created_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::editorial_posts::Entity",
        from = "Column::PostId",
        to = "super::editorial_posts::Column::Id",
        on_delete = "Cascade"
    )]
    Post,
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::EditorEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    EditorEmployee,
}

impl ActiveModelBehavior for ActiveModel {}
