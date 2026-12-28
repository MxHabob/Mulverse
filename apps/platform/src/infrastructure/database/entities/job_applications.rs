use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "job_applications")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(indexed)]
    pub job_posting_id: String,
    pub full_name: String,
    pub email: String,
    pub phone: Option<String>,
    pub linkedin_url: Option<String>,
    pub portfolio_url: Option<String>,
    pub resume_url: Option<String>,
    pub cover_letter: Option<String>,
    #[sea_orm(indexed)]
    pub status: String,
    #[sea_orm(indexed)]
    pub assigned_employee_id: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::job_postings::Entity",
        from = "Column::JobPostingId",
        to = "super::job_postings::Column::Id",
        on_delete = "Cascade"
    )]
    JobPosting,
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::AssignedEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    AssignedEmployee,
}

impl ActiveModelBehavior for ActiveModel {}
