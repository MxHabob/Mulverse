use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "contact_inquiries")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub inquiry_type: String,
    pub full_name: String,
    pub email: String,
    pub company_name: Option<String>,
    pub subject: String,
    pub message: String,
    #[sea_orm(indexed)]
    pub status: String,
    #[sea_orm(indexed)]
    pub assigned_employee_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::AssignedEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    AssignedEmployee,
}

impl ActiveModelBehavior for ActiveModel {}
