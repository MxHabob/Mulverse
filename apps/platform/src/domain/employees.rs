use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Department {
    pub id: Uuid,
    pub customer_id: Option<Uuid>,
    pub parent_department_id: Option<Uuid>,
    pub name: String,
    pub code: String,
    pub description: Option<String>,
    pub status: DepartmentStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Employee {
    pub id: Uuid,
    pub customer_id: Option<Uuid>,
    pub user_id: Option<Uuid>,
    pub department_id: Option<Uuid>,
    pub manager_id: Option<Uuid>,
    pub employee_number: String,
    pub first_name: String,
    pub last_name: String,
    pub job_title: String,
    pub work_email: String,
    pub work_phone: Option<String>,
    pub employment_type: EmploymentType,
    pub employment_status: EmploymentStatus,
    pub hire_date: NaiveDate,
    pub termination_date: Option<NaiveDate>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct DepartmentResources {
    pub department_id: Uuid,
    pub application_ids: Vec<Uuid>,
    pub customer_ids: Vec<Uuid>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum DepartmentStatus {
    Active,
    Disabled,
}

impl DepartmentStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Disabled => "disabled",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "disabled" => Some(Self::Disabled),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum EmploymentType {
    FullTime,
    PartTime,
    Contractor,
    Intern,
}

impl EmploymentType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::FullTime => "full_time",
            Self::PartTime => "part_time",
            Self::Contractor => "contractor",
            Self::Intern => "intern",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "full_time" => Some(Self::FullTime),
            "part_time" => Some(Self::PartTime),
            "contractor" => Some(Self::Contractor),
            "intern" => Some(Self::Intern),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum EmploymentStatus {
    Active,
    OnLeave,
    Probation,
    Terminated,
}

impl EmploymentStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::OnLeave => "on_leave",
            Self::Probation => "probation",
            Self::Terminated => "terminated",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "on_leave" => Some(Self::OnLeave),
            "probation" => Some(Self::Probation),
            "terminated" => Some(Self::Terminated),
            _ => None,
        }
    }
}

// ─── Repository Traits ───────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait DepartmentRepository: Send + Sync {
    async fn create(&self, dept: &Department) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<Department>>;
    async fn find_by_code(
        &self,
        customer_id: Option<Uuid>,
        code: &str,
    ) -> crate::error::Result<Option<Department>>;
    async fn list_by_customer(
        &self,
        customer_id: Option<Uuid>,
    ) -> crate::error::Result<Vec<Department>>;
    async fn update(&self, dept: &Department) -> crate::error::Result<()>;
    async fn delete(&self, id: Uuid) -> crate::error::Result<()>;
    async fn set_resources(
        &self,
        department_id: Uuid,
        application_ids: &[Uuid],
        customer_ids: &[Uuid],
    ) -> crate::error::Result<()>;
    async fn get_resources(&self, department_id: Uuid)
    -> crate::error::Result<DepartmentResources>;
}

#[async_trait::async_trait]
pub trait EmployeeRepository: Send + Sync {
    async fn create(&self, emp: &Employee) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<Employee>>;
    async fn find_by_number(
        &self,
        customer_id: Option<Uuid>,
        number: &str,
    ) -> crate::error::Result<Option<Employee>>;
    async fn find_by_work_email(
        &self,
        customer_id: Option<Uuid>,
        email: &str,
    ) -> crate::error::Result<Option<Employee>>;
    async fn find_by_user_id(
        &self,
        customer_id: Option<Uuid>,
        user_id: Uuid,
    ) -> crate::error::Result<Option<Employee>>;
    async fn list_by_customer(
        &self,
        customer_id: Option<Uuid>,
    ) -> crate::error::Result<Vec<Employee>>;
    async fn list_by_department(&self, dept_id: Uuid) -> crate::error::Result<Vec<Employee>>;
    async fn list_by_manager(&self, manager_id: Uuid) -> crate::error::Result<Vec<Employee>>;
    async fn update(&self, emp: &Employee) -> crate::error::Result<()>;
    async fn delete(&self, id: Uuid) -> crate::error::Result<()>;
}
