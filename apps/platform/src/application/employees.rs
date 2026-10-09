use chrono::{NaiveDate, Utc};
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::employees::*;
use crate::domain::organizations::OrganizationRepository;
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateDepartmentRequest {
    pub name: String,
    pub code: String,
    pub parent_department_id: Option<Uuid>,
    pub description: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateDepartmentRequest {
    pub name: Option<String>,
    pub parent_department_id: Option<Uuid>,
    pub description: Option<String>,
    pub status: Option<DepartmentStatus>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateEmployeeRequest {
    pub employee_number: String,
    pub first_name: String,
    pub last_name: String,
    pub job_title: String,
    pub work_email: String,
    pub work_phone: Option<String>,
    pub user_id: Option<Uuid>,
    pub department_id: Option<Uuid>,
    pub manager_id: Option<Uuid>,
    pub employment_type: EmploymentType,
    pub hire_date: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateEmployeeRequest {
    pub first_name: Option<String>,
    pub last_name: Option<String>,
    pub job_title: Option<String>,
    pub work_email: Option<String>,
    pub work_phone: Option<String>,
    pub user_id: Option<Uuid>,
    pub department_id: Option<Uuid>,
    pub manager_id: Option<Uuid>,
    pub employment_type: Option<EmploymentType>,
    pub employment_status: Option<EmploymentStatus>,
    pub termination_date: Option<String>,
}

pub struct EmployeeService {
    dept_repo: Arc<dyn DepartmentRepository>,
    emp_repo: Arc<dyn EmployeeRepository>,
    org_repo: Arc<dyn OrganizationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl EmployeeService {
    pub fn new(
        dept_repo: Arc<dyn DepartmentRepository>,
        emp_repo: Arc<dyn EmployeeRepository>,
        org_repo: Arc<dyn OrganizationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            dept_repo,
            emp_repo,
            org_repo,
            audit_repo,
        }
    }

    // ── Departments ────────────────────────────────────────────────────────────

    pub async fn create_department(
        &self,
        org_id: Uuid,
        req: CreateDepartmentRequest,
    ) -> Result<Department> {
        let org = self
            .org_repo
            .find_by_id(org_id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", org_id.to_string()))?;

        let code = req.code.trim().to_uppercase();
        if self.dept_repo.find_by_code(org_id, &code).await?.is_some() {
            return Err(AppError::conflict(format!(
                "Department code '{code}' already exists in organization '{}'",
                org.name
            )));
        }

        let now = Utc::now();
        let dept = Department {
            id: Uuid::new_v4(),
            organization_id: org_id,
            parent_department_id: req.parent_department_id,
            name: req.name.trim().to_string(),
            code,
            description: req.description,
            status: DepartmentStatus::Active,
            created_at: now,
            updated_at: now,
        };

        self.dept_repo.create(&dept).await?;

        let audit = AuditEvent::new(
            "DEPARTMENT_CREATED",
            "Department",
            dept.id.to_string(),
            "CREATE",
        )
        .with_organization(org_id)
        .with_details(format!("Created department {}", dept.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(dept)
    }

    pub async fn list_departments(&self, org_id: Uuid) -> Result<Vec<Department>> {
        self.dept_repo.list_by_organization(org_id).await
    }

    pub async fn get_department(&self, id: Uuid) -> Result<Department> {
        self.dept_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Department", id.to_string()))
    }

    // ── Employees ──────────────────────────────────────────────────────────────

    pub async fn create_employee(
        &self,
        org_id: Uuid,
        req: CreateEmployeeRequest,
    ) -> Result<Employee> {
        let org = self
            .org_repo
            .find_by_id(org_id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", org_id.to_string()))?;

        let emp_num = req.employee_number.trim().to_uppercase();
        if self
            .emp_repo
            .find_by_number(org_id, &emp_num)
            .await?
            .is_some()
        {
            return Err(AppError::conflict(format!(
                "Employee number '{emp_num}' already exists in organization '{}'",
                org.name
            )));
        }

        let work_email = req.work_email.trim().to_lowercase();
        if self
            .emp_repo
            .find_by_work_email(org_id, &work_email)
            .await?
            .is_some()
        {
            return Err(AppError::conflict(format!(
                "Employee work email '{work_email}' already exists in organization '{}'",
                org.name
            )));
        }

        let hire_date = NaiveDate::parse_from_str(&req.hire_date, "%Y-%m-%d")
            .map_err(|_| AppError::validation("Invalid hire_date format (expected YYYY-MM-DD)"))?;

        let now = Utc::now();
        let emp = Employee {
            id: Uuid::new_v4(),
            organization_id: org_id,
            user_id: req.user_id,
            department_id: req.department_id,
            manager_id: req.manager_id,
            employee_number: emp_num,
            first_name: req.first_name.trim().to_string(),
            last_name: req.last_name.trim().to_string(),
            job_title: req.job_title.trim().to_string(),
            work_email,
            work_phone: req.work_phone,
            employment_type: req.employment_type,
            employment_status: EmploymentStatus::Active,
            hire_date,
            termination_date: None,
            created_at: now,
            updated_at: now,
        };

        self.emp_repo.create(&emp).await?;

        let audit = AuditEvent::new("EMPLOYEE_CREATED", "Employee", emp.id.to_string(), "CREATE")
            .with_organization(org_id)
            .with_details(format!(
                "Created employee record for {} {}",
                emp.first_name, emp.last_name
            ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(emp)
    }

    pub async fn list_employees(&self, org_id: Uuid) -> Result<Vec<Employee>> {
        self.emp_repo.list_by_organization(org_id).await
    }

    pub async fn get_employee(&self, id: Uuid) -> Result<Employee> {
        self.emp_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Employee", id.to_string()))
    }
}
