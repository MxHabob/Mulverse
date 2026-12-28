use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "job_postings")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    #[sea_orm(unique)]
    pub slug: String,
    pub title_en: String,
    pub title_ar: String,
    #[sea_orm(indexed)]
    pub department_id: Option<String>,
    pub location_en: String,
    pub location_ar: String,
    pub employment_type: String,
    pub work_mode: String,
    pub summary_en: String,
    pub summary_ar: String,
    pub description_json_en: String,
    pub description_json_ar: String,
    pub requirements_en: Option<String>,
    pub requirements_ar: Option<String>,
    #[sea_orm(indexed)]
    pub status: String,
    #[sea_orm(indexed)]
    pub hiring_manager_employee_id: Option<String>,
    pub published_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {
    #[sea_orm(
        belongs_to = "super::departments::Entity",
        from = "Column::DepartmentId",
        to = "super::departments::Column::Id",
        on_delete = "SetNull"
    )]
    Department,
    #[sea_orm(
        belongs_to = "super::employees::Entity",
        from = "Column::HiringManagerEmployeeId",
        to = "super::employees::Column::Id",
        on_delete = "SetNull"
    )]
    HiringManager,
}

impl ActiveModelBehavior for ActiveModel {}
