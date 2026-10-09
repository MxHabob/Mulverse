use chrono::NaiveDate;
use sqlx::PgPool;
use uuid::Uuid;

use crate::domain::employees::*;
use crate::error::Result;

pub struct PgDepartmentRepository {
    pool: PgPool,
}

impl PgDepartmentRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

pub struct PgEmployeeRepository {
    pool: PgPool,
}

impl PgEmployeeRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl DepartmentRepository for PgDepartmentRepository {
    async fn create(&self, d: &Department) -> Result<()> {
        sqlx::query(
            "INSERT INTO departments (id, organization_id, parent_department_id, name, code, description, status, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)"
        )
        .bind(d.id.to_string())
        .bind(d.organization_id.to_string())
        .bind(d.parent_department_id.map(|v| v.to_string()))
        .bind(&d.name)
        .bind(&d.code)
        .bind(&d.description)
        .bind(d.status.as_str())
        .bind(d.created_at.to_rfc3339())
        .bind(d.updated_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Department>> {
        let row = sqlx::query_as::<_, DeptRow>("SELECT * FROM departments WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_code(&self, org_id: Uuid, code: &str) -> Result<Option<Department>> {
        let row = sqlx::query_as::<_, DeptRow>(
            "SELECT * FROM departments WHERE organization_id = $1 AND code = $2",
        )
        .bind(org_id.to_string())
        .bind(code)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_organization(&self, org_id: Uuid) -> Result<Vec<Department>> {
        let rows = sqlx::query_as::<_, DeptRow>(
            "SELECT * FROM departments WHERE organization_id = $1 ORDER BY name ASC",
        )
        .bind(org_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, d: &Department) -> Result<()> {
        sqlx::query(
            "UPDATE departments SET parent_department_id=$1, name=$2, code=$3, description=$4, status=$5, updated_at=$6 WHERE id=$7"
        )
        .bind(d.parent_department_id.map(|v| v.to_string()))
        .bind(&d.name)
        .bind(&d.code)
        .bind(&d.description)
        .bind(d.status.as_str())
        .bind(d.updated_at.to_rfc3339())
        .bind(d.id.to_string())
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}

#[async_trait::async_trait]
impl EmployeeRepository for PgEmployeeRepository {
    async fn create(&self, e: &Employee) -> Result<()> {
        sqlx::query(
            "INSERT INTO employees (id, organization_id, user_id, department_id, manager_id, employee_number, first_name, last_name, job_title, work_email, work_phone, employment_type, employment_status, hire_date, termination_date, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)"
        )
        .bind(e.id.to_string())
        .bind(e.organization_id.to_string())
        .bind(e.user_id.map(|v| v.to_string()))
        .bind(e.department_id.map(|v| v.to_string()))
        .bind(e.manager_id.map(|v| v.to_string()))
        .bind(&e.employee_number)
        .bind(&e.first_name)
        .bind(&e.last_name)
        .bind(&e.job_title)
        .bind(&e.work_email)
        .bind(&e.work_phone)
        .bind(e.employment_type.as_str())
        .bind(e.employment_status.as_str())
        .bind(e.hire_date.to_string())
        .bind(e.termination_date.map(|v| v.to_string()))
        .bind(e.created_at.to_rfc3339())
        .bind(e.updated_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Employee>> {
        let row = sqlx::query_as::<_, EmpRow>("SELECT * FROM employees WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_number(&self, org_id: Uuid, number: &str) -> Result<Option<Employee>> {
        let row = sqlx::query_as::<_, EmpRow>(
            "SELECT * FROM employees WHERE organization_id = $1 AND employee_number = $2",
        )
        .bind(org_id.to_string())
        .bind(number)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_work_email(&self, org_id: Uuid, email: &str) -> Result<Option<Employee>> {
        let row = sqlx::query_as::<_, EmpRow>(
            "SELECT * FROM employees WHERE organization_id = $1 AND work_email = $2",
        )
        .bind(org_id.to_string())
        .bind(email)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_organization(&self, org_id: Uuid) -> Result<Vec<Employee>> {
        let rows = sqlx::query_as::<_, EmpRow>(
            "SELECT * FROM employees WHERE organization_id = $1 ORDER BY first_name ASC",
        )
        .bind(org_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_department(&self, dept_id: Uuid) -> Result<Vec<Employee>> {
        let rows = sqlx::query_as::<_, EmpRow>(
            "SELECT * FROM employees WHERE department_id = $1 ORDER BY first_name ASC",
        )
        .bind(dept_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_manager(&self, manager_id: Uuid) -> Result<Vec<Employee>> {
        let rows = sqlx::query_as::<_, EmpRow>(
            "SELECT * FROM employees WHERE manager_id = $1 ORDER BY first_name ASC",
        )
        .bind(manager_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, e: &Employee) -> Result<()> {
        sqlx::query(
            "UPDATE employees SET user_id=$1, department_id=$2, manager_id=$3, first_name=$4, last_name=$5, job_title=$6, work_email=$7, work_phone=$8, employment_type=$9, employment_status=$10, hire_date=$11, termination_date=$12, updated_at=$13 WHERE id=$14"
        )
        .bind(e.user_id.map(|v| v.to_string()))
        .bind(e.department_id.map(|v| v.to_string()))
        .bind(e.manager_id.map(|v| v.to_string()))
        .bind(&e.first_name)
        .bind(&e.last_name)
        .bind(&e.job_title)
        .bind(&e.work_email)
        .bind(&e.work_phone)
        .bind(e.employment_type.as_str())
        .bind(e.employment_status.as_str())
        .bind(e.hire_date.to_string())
        .bind(e.termination_date.map(|v| v.to_string()))
        .bind(e.updated_at.to_rfc3339())
        .bind(e.id.to_string())
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct DeptRow {
    id: String,
    organization_id: String,
    parent_department_id: Option<String>,
    name: String,
    code: String,
    description: Option<String>,
    status: String,
    created_at: String,
    updated_at: String,
}

impl DeptRow {
    fn into_domain(self) -> Department {
        Department {
            id: Uuid::parse_str(&self.id).unwrap(),
            organization_id: Uuid::parse_str(&self.organization_id).unwrap(),
            parent_department_id: self
                .parent_department_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            name: self.name,
            code: self.code,
            description: self.description,
            status: DepartmentStatus::from_str(&self.status).unwrap_or(DepartmentStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct EmpRow {
    id: String,
    organization_id: String,
    user_id: Option<String>,
    department_id: Option<String>,
    manager_id: Option<String>,
    employee_number: String,
    first_name: String,
    last_name: String,
    job_title: String,
    work_email: String,
    work_phone: Option<String>,
    employment_type: String,
    employment_status: String,
    hire_date: String,
    termination_date: Option<String>,
    created_at: String,
    updated_at: String,
}

impl EmpRow {
    fn into_domain(self) -> Employee {
        Employee {
            id: Uuid::parse_str(&self.id).unwrap(),
            organization_id: Uuid::parse_str(&self.organization_id).unwrap(),
            user_id: self
                .user_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            department_id: self
                .department_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            manager_id: self
                .manager_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            employee_number: self.employee_number,
            first_name: self.first_name,
            last_name: self.last_name,
            job_title: self.job_title,
            work_email: self.work_email,
            work_phone: self.work_phone,
            employment_type: EmploymentType::from_str(&self.employment_type)
                .unwrap_or(EmploymentType::FullTime),
            employment_status: EmploymentStatus::from_str(&self.employment_status)
                .unwrap_or(EmploymentStatus::Active),
            hire_date: NaiveDate::parse_from_str(&self.hire_date, "%Y-%m-%d").unwrap_or_default(),
            termination_date: self
                .termination_date
                .as_deref()
                .and_then(|v| NaiveDate::parse_from_str(v, "%Y-%m-%d").ok()),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
