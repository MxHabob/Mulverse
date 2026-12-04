use chrono::{NaiveDate, Utc};
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::customers::CustomerRepository;
use crate::domain::employees::*;
use crate::domain::users::UserRepository;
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
    pub first_name: Option<String>,
    pub last_name: Option<String>,
    pub job_title: String,
    pub work_email: Option<String>,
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

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateDepartmentResourcesRequest {
    pub application_ids: Vec<Uuid>,
    pub customer_ids: Vec<Uuid>,
}

pub struct EmployeeService {
    dept_repo: Arc<dyn DepartmentRepository>,
    emp_repo: Arc<dyn EmployeeRepository>,
    org_repo: Arc<dyn CustomerRepository>,
    user_repo: Arc<dyn UserRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl EmployeeService {
    pub fn new(
        dept_repo: Arc<dyn DepartmentRepository>,
        emp_repo: Arc<dyn EmployeeRepository>,
        org_repo: Arc<dyn CustomerRepository>,
        user_repo: Arc<dyn UserRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            dept_repo,
            emp_repo,
            org_repo,
            user_repo,
            audit_repo,
        }
    }

    // ── Departments ────────────────────────────────────────────────────────────

    pub async fn create_department(
        &self,
        customer_id: Uuid,
        req: CreateDepartmentRequest,
    ) -> Result<Department> {
        self.create_department_for_scope(Some(customer_id), req)
            .await
    }

    pub async fn create_company_department(
        &self,
        req: CreateDepartmentRequest,
    ) -> Result<Department> {
        self.create_department_for_scope(None, req).await
    }

    async fn create_department_for_scope(
        &self,
        customer_id: Option<Uuid>,
        req: CreateDepartmentRequest,
    ) -> Result<Department> {
        if req.name.trim().is_empty() || req.code.trim().is_empty() {
            return Err(AppError::validation(
                "Department name and code cannot be empty",
            ));
        }
        if let Some(parent_id) = req.parent_department_id {
            let parent = self
                .dept_repo
                .find_by_id(parent_id)
                .await?
                .ok_or_else(|| AppError::not_found("Department", parent_id.to_string()))?;
            if parent.customer_id != customer_id {
                return Err(AppError::validation(
                    "Parent department must be in the same company or customer scope",
                ));
            }
        }
        let org_name = match customer_id {
            Some(id) => Some(
                self.org_repo
                    .find_by_id(id)
                    .await?
                    .ok_or_else(|| AppError::not_found("Customer", id.to_string()))?
                    .name,
            ),
            None => None,
        };
        let code = req.code.trim().to_uppercase();
        if self
            .dept_repo
            .find_by_code(customer_id, &code)
            .await?
            .is_some()
        {
            return Err(AppError::conflict(format!(
                "Department code '{code}' already exists{}",
                org_name
                    .map(|name| format!(" in customer '{name}'"))
                    .unwrap_or_default()
            )));
        }

        let now = Utc::now();
        let dept = Department {
            id: Uuid::new_v4(),
            customer_id: customer_id,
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
        .with_details(format!("Created department {}", dept.name));
        let audit = match customer_id {
            Some(id) => audit.with_customer(id),
            None => audit,
        };
        let _ = self.audit_repo.create(&audit).await;

        Ok(dept)
    }

    pub async fn list_departments(&self, customer_id: Uuid) -> Result<Vec<Department>> {
        self.dept_repo.list_by_customer(Some(customer_id)).await
    }

    pub async fn list_company_departments(&self) -> Result<Vec<Department>> {
        self.dept_repo.list_by_customer(None).await
    }

    pub async fn update_company_department_resources(
        &self,
        department_id: Uuid,
        req: UpdateDepartmentResourcesRequest,
    ) -> Result<DepartmentResources> {
        let department = self.get_department(department_id).await?;
        if department.customer_id.is_some() {
            return Err(AppError::validation(
                "Only company departments can be assigned applications and customers",
            ));
        }
        self.dept_repo
            .set_resources(department_id, &req.application_ids, &req.customer_ids)
            .await?;
        self.dept_repo.get_resources(department_id).await
    }

    pub async fn get_company_department_resources(
        &self,
        department_id: Uuid,
    ) -> Result<DepartmentResources> {
        let department = self.get_department(department_id).await?;
        if department.customer_id.is_some() {
            return Err(AppError::not_found(
                "Company department",
                department_id.to_string(),
            ));
        }
        self.dept_repo.get_resources(department_id).await
    }

    pub async fn get_department(&self, id: Uuid) -> Result<Department> {
        self.dept_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Department", id.to_string()))
    }

    pub async fn update_company_department(
        &self,
        id: Uuid,
        req: UpdateDepartmentRequest,
    ) -> Result<Department> {
        self.update_department_for_scope(None, id, req).await
    }

    pub async fn delete_company_department(&self, id: Uuid) -> Result<()> {
        let dept = self.get_department(id).await?;
        if dept.customer_id.is_some() {
            return Err(AppError::not_found("Department", id.to_string()));
        }
        self.dept_repo.delete(id).await?;
        let audit = AuditEvent::new(
            "DEPARTMENT_DELETED",
            "Department",
            dept.id.to_string(),
            "DELETE",
        )
        .with_details(format!("Deleted department {}", dept.name));
        let _ = self.audit_repo.create(&audit).await;
        Ok(())
    }

    pub async fn update_department(
        &self,
        customer_id: Uuid,
        id: Uuid,
        req: UpdateDepartmentRequest,
    ) -> Result<Department> {
        self.update_department_for_scope(Some(customer_id), id, req)
            .await
    }

    async fn update_department_for_scope(
        &self,
        customer_id: Option<Uuid>,
        id: Uuid,
        req: UpdateDepartmentRequest,
    ) -> Result<Department> {
        let mut dept = self.get_department(id).await?;
        if dept.customer_id != customer_id {
            return Err(AppError::not_found("Department", id.to_string()));
        }
        if let Some(name) = req.name {
            let trimmed = name.trim();
            if trimmed.is_empty() {
                return Err(AppError::validation("Department name cannot be empty"));
            }
            dept.name = trimmed.to_string();
        }
        if let Some(parent_id) = req.parent_department_id {
            if parent_id == dept.id {
                return Err(AppError::validation("Department cannot be its own parent"));
            }
            let parent = self.get_department(parent_id).await?;
            if parent.customer_id != customer_id {
                return Err(AppError::validation(
                    "Parent department must be in the same company or customer scope",
                ));
            }
            dept.parent_department_id = Some(parent_id);
        }
        if req.description.is_some() {
            dept.description = req.description;
        }
        if let Some(status) = req.status {
            dept.status = status;
        }
        dept.updated_at = Utc::now();
        self.dept_repo.update(&dept).await?;

        let audit = AuditEvent::new(
            "DEPARTMENT_UPDATED",
            "Department",
            dept.id.to_string(),
            "UPDATE",
        )
        .with_details(format!("Updated department {}", dept.name));
        let audit = match customer_id {
            Some(cid) => audit.with_customer(cid),
            None => audit,
        };
        let _ = self.audit_repo.create(&audit).await;

        Ok(dept)
    }

    // ── Employees ──────────────────────────────────────────────────────────────

    pub async fn create_employee(
        &self,
        customer_id: Uuid,
        req: CreateEmployeeRequest,
    ) -> Result<Employee> {
        self.create_employee_for_scope(Some(customer_id), req, false)
            .await
    }

    pub async fn create_company_employee(&self, req: CreateEmployeeRequest) -> Result<Employee> {
        if req.user_id.is_none() {
            return Err(AppError::validation(
                "A platform user account is required for a company employee",
            ));
        }
        self.create_employee_for_scope(None, req, true).await
    }

    async fn create_employee_for_scope(
        &self,
        customer_id: Option<Uuid>,
        req: CreateEmployeeRequest,
        require_company_department: bool,
    ) -> Result<Employee> {
        let org_name = match customer_id {
            Some(id) => Some(
                self.org_repo
                    .find_by_id(id)
                    .await?
                    .ok_or_else(|| AppError::not_found("Customer", id.to_string()))?
                    .name,
            ),
            None => None,
        };

        let (first_name, last_name, work_email) = if let Some(user_id) = req.user_id {
            let user = self
                .user_repo
                .find_by_id(user_id)
                .await?
                .ok_or_else(|| AppError::not_found("User", user_id.to_string()))?;

            if self
                .emp_repo
                .find_by_user_id(customer_id, user_id)
                .await?
                .is_some()
            {
                return Err(AppError::conflict(
                    "This user is already linked to an employee record",
                ));
            }

            let first = req
                .first_name
                .as_deref()
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .map(str::to_string)
                .unwrap_or(user.first_name);
            let last = req
                .last_name
                .as_deref()
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .map(str::to_string)
                .unwrap_or(user.last_name);
            let email = req
                .work_email
                .as_deref()
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .map(str::to_lowercase)
                .unwrap_or(user.email);
            (first, last, email)
        } else {
            let first = req
                .first_name
                .as_deref()
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .map(str::to_string)
                .ok_or_else(|| AppError::validation("First name is required"))?;
            let last = req
                .last_name
                .as_deref()
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .map(str::to_string)
                .ok_or_else(|| AppError::validation("Last name is required"))?;
            let email = req
                .work_email
                .as_deref()
                .map(str::trim)
                .filter(|v| !v.is_empty())
                .map(str::to_lowercase)
                .ok_or_else(|| AppError::validation("Work email is required"))?;
            (first, last, email)
        };

        let emp_num = req.employee_number.trim().to_uppercase();
        if self
            .emp_repo
            .find_by_number(customer_id, &emp_num)
            .await?
            .is_some()
        {
            return Err(AppError::conflict(format!(
                "Employee number '{emp_num}' already exists{}",
                org_name
                    .map(|name| format!(" in customer '{name}'"))
                    .unwrap_or_default()
            )));
        }

        if self
            .emp_repo
            .find_by_work_email(customer_id, &work_email)
            .await?
            .is_some()
        {
            return Err(AppError::conflict(format!(
                "Employee work email '{work_email}' already exists{}",
                org_name
                    .map(|name| format!(" in customer '{name}'"))
                    .unwrap_or_default()
            )));
        }

        if let Some(department_id) = req.department_id {
            let department = self
                .dept_repo
                .find_by_id(department_id)
                .await?
                .ok_or_else(|| AppError::not_found("Department", department_id.to_string()))?;
            if department.customer_id != customer_id
                || (require_company_department && department.customer_id.is_some())
            {
                return Err(AppError::validation(
                    "Employee department must belong to the same company or customer scope",
                ));
            }
        }

        let hire_date = NaiveDate::parse_from_str(&req.hire_date, "%Y-%m-%d")
            .map_err(|_| AppError::validation("Invalid hire_date format (expected YYYY-MM-DD)"))?;

        let now = Utc::now();
        let emp = Employee {
            id: Uuid::new_v4(),
            customer_id: customer_id,
            user_id: req.user_id,
            department_id: req.department_id,
            manager_id: req.manager_id,
            employee_number: emp_num,
            first_name,
            last_name,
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
            .with_details(format!(
                "Created employee record for {} {}",
                emp.first_name, emp.last_name
            ));
        let audit = match customer_id {
            Some(id) => audit.with_customer(id),
            None => audit,
        };
        let _ = self.audit_repo.create(&audit).await;

        Ok(emp)
    }

    pub async fn list_employees(&self, customer_id: Uuid) -> Result<Vec<Employee>> {
        self.emp_repo.list_by_customer(Some(customer_id)).await
    }

    pub async fn list_company_employees(&self) -> Result<Vec<Employee>> {
        self.emp_repo.list_by_customer(None).await
    }

    pub async fn get_employee(&self, id: Uuid) -> Result<Employee> {
        self.emp_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Employee", id.to_string()))
    }

    pub async fn get_company_employee(&self, id: Uuid) -> Result<Employee> {
        let emp = self.get_employee(id).await?;
        if emp.customer_id.is_some() {
            return Err(AppError::not_found("Company employee", id.to_string()));
        }
        Ok(emp)
    }

    pub async fn update_company_employee(
        &self,
        id: Uuid,
        req: UpdateEmployeeRequest,
    ) -> Result<Employee> {
        self.update_employee_for_scope(None, id, req).await
    }

    pub async fn delete_company_employee(&self, id: Uuid) -> Result<()> {
        let emp = self.get_company_employee(id).await?;
        self.emp_repo.delete(id).await?;
        let audit = AuditEvent::new("EMPLOYEE_DELETED", "Employee", emp.id.to_string(), "DELETE")
            .with_details(format!(
                "Deleted employee {} {}",
                emp.first_name, emp.last_name
            ));
        let _ = self.audit_repo.create(&audit).await;
        Ok(())
    }

    pub async fn update_employee(
        &self,
        customer_id: Uuid,
        id: Uuid,
        req: UpdateEmployeeRequest,
    ) -> Result<Employee> {
        self.update_employee_for_scope(Some(customer_id), id, req)
            .await
    }

    async fn update_employee_for_scope(
        &self,
        customer_id: Option<Uuid>,
        id: Uuid,
        req: UpdateEmployeeRequest,
    ) -> Result<Employee> {
        let mut emp = self.get_employee(id).await?;
        if emp.customer_id != customer_id {
            return Err(AppError::not_found("Employee", id.to_string()));
        }
        if let Some(first_name) = req.first_name {
            let trimmed = first_name.trim();
            if trimmed.is_empty() {
                return Err(AppError::validation("Employee first_name cannot be empty"));
            }
            emp.first_name = trimmed.to_string();
        }
        if let Some(last_name) = req.last_name {
            let trimmed = last_name.trim();
            if trimmed.is_empty() {
                return Err(AppError::validation("Employee last_name cannot be empty"));
            }
            emp.last_name = trimmed.to_string();
        }
        if let Some(job_title) = req.job_title {
            let trimmed = job_title.trim();
            if trimmed.is_empty() {
                return Err(AppError::validation("Employee job_title cannot be empty"));
            }
            emp.job_title = trimmed.to_string();
        }
        if let Some(work_email) = req.work_email {
            let normalized = work_email.trim().to_lowercase();
            if normalized.is_empty() || !normalized.contains('@') {
                return Err(AppError::validation("Invalid work_email"));
            }
            if normalized != emp.work_email
                && self
                    .emp_repo
                    .find_by_work_email(customer_id, &normalized)
                    .await?
                    .is_some()
            {
                return Err(AppError::conflict(format!(
                    "Employee work email '{normalized}' already exists"
                )));
            }
            emp.work_email = normalized;
        }
        if req.work_phone.is_some() {
            emp.work_phone = req.work_phone;
        }
        if req.user_id.is_some() {
            emp.user_id = req.user_id;
        }
        if let Some(dept_id) = req.department_id {
            let dept = self.get_department(dept_id).await?;
            if dept.customer_id != customer_id {
                return Err(AppError::validation(
                    "Employee department must belong to the same company or customer scope",
                ));
            }
            emp.department_id = Some(dept_id);
        }
        if req.manager_id.is_some() {
            emp.manager_id = req.manager_id;
        }
        if let Some(employment_type) = req.employment_type {
            emp.employment_type = employment_type;
        }
        if let Some(employment_status) = req.employment_status {
            emp.employment_status = employment_status;
        }
        if let Some(termination_date) = req.termination_date {
            if termination_date.trim().is_empty() {
                emp.termination_date = None;
            } else {
                let parsed =
                    NaiveDate::parse_from_str(&termination_date, "%Y-%m-%d").map_err(|_| {
                        AppError::validation(
                            "Invalid termination_date format (expected YYYY-MM-DD)",
                        )
                    })?;
                emp.termination_date = Some(parsed);
            }
        }
        emp.updated_at = Utc::now();
        self.emp_repo.update(&emp).await?;

        let audit = AuditEvent::new("EMPLOYEE_UPDATED", "Employee", emp.id.to_string(), "UPDATE")
            .with_details(format!(
                "Updated employee record for {} {}",
                emp.first_name, emp.last_name
            ));
        let audit = match customer_id {
            Some(cid) => audit.with_customer(cid),
            None => audit,
        };
        let _ = self.audit_repo.create(&audit).await;

        Ok(emp)
    }
}
