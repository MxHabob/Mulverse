use crate::domain::employees::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    applications, customers, department_resources, departments, employees,
};
use chrono::NaiveDate;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    TransactionTrait,
};
use uuid::Uuid;

pub struct PgDepartmentRepository {
    db: DatabaseConnection,
}

impl PgDepartmentRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

pub struct PgEmployeeRepository {
    db: DatabaseConnection,
}

impl PgEmployeeRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

fn department_into_domain(row: departments::Model) -> Department {
    Department {
        id: Uuid::parse_str(&row.id).unwrap(),
        customer_id: row
            .customer_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        parent_department_id: row
            .parent_department_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        name: row.name,
        code: row.code,
        description: row.description,
        status: DepartmentStatus::from_str(&row.status).unwrap_or(DepartmentStatus::Active),
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn employee_into_domain(row: employees::Model) -> Employee {
    Employee {
        id: Uuid::parse_str(&row.id).unwrap(),
        customer_id: row
            .customer_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        user_id: row.user_id.as_deref().and_then(|v| Uuid::parse_str(v).ok()),
        department_id: row
            .department_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        manager_id: row
            .manager_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        employee_number: row.employee_number,
        first_name: row.first_name,
        last_name: row.last_name,
        job_title: row.job_title,
        work_email: row.work_email,
        work_phone: row.work_phone,
        employment_type: EmploymentType::from_str(&row.employment_type)
            .unwrap_or(EmploymentType::FullTime),
        employment_status: EmploymentStatus::from_str(&row.employment_status)
            .unwrap_or(EmploymentStatus::Active),
        hire_date: NaiveDate::parse_from_str(&row.hire_date, "%Y-%m-%d").unwrap_or_default(),
        termination_date: row
            .termination_date
            .as_deref()
            .and_then(|v| NaiveDate::parse_from_str(v, "%Y-%m-%d").ok()),
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

#[async_trait::async_trait]
impl DepartmentRepository for PgDepartmentRepository {
    async fn create(&self, d: &Department) -> Result<()> {
        departments::ActiveModel {
            id: Set(d.id.to_string()),
            customer_id: Set(d.customer_id.map(|id| id.to_string())),
            parent_department_id: Set(d.parent_department_id.map(|v| v.to_string())),
            name: Set(d.name.clone()),
            code: Set(d.code.clone()),
            description: Set(d.description.clone()),
            status: Set(d.status.as_str().to_owned()),
            created_at: Set(d.created_at.to_rfc3339()),
            updated_at: Set(d.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Department>> {
        Ok(departments::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(department_into_domain))
    }

    async fn find_by_code(
        &self,
        customer_id: Option<Uuid>,
        code: &str,
    ) -> Result<Option<Department>> {
        let query = departments::Entity::find();
        let query = match customer_id {
            Some(id) => query.filter(departments::Column::CustomerId.eq(id.to_string())),
            None => query.filter(departments::Column::CustomerId.is_null()),
        };
        Ok(query
            .filter(departments::Column::Code.eq(code))
            .one(&self.db)
            .await?
            .map(department_into_domain))
    }

    async fn list_by_customer(&self, customer_id: Option<Uuid>) -> Result<Vec<Department>> {
        let query = departments::Entity::find();
        let query = match customer_id {
            Some(id) => query.filter(departments::Column::CustomerId.eq(id.to_string())),
            None => query.filter(departments::Column::CustomerId.is_null()),
        };
        let rows = query
            .order_by_asc(departments::Column::Name)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(department_into_domain).collect())
    }

    async fn update(&self, d: &Department) -> Result<()> {
        departments::ActiveModel {
            id: Set(d.id.to_string()),
            parent_department_id: Set(d.parent_department_id.map(|v| v.to_string())),
            name: Set(d.name.clone()),
            code: Set(d.code.clone()),
            description: Set(d.description.clone()),
            status: Set(d.status.as_str().to_owned()),
            updated_at: Set(d.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        departments::ActiveModel {
            id: Set(id.to_string()),
            ..Default::default()
        }
        .delete(&self.db)
        .await
        .map_err(|error| {
            crate::error::AppError::delete_conflict(
                error,
                "Department cannot be deleted because employees or roles are still assigned to it.",
            )
        })?;
        Ok(())
    }

    async fn set_resources(
        &self,
        department_id: Uuid,
        application_ids: &[Uuid],
        customer_ids: &[Uuid],
    ) -> Result<()> {
        let department = departments::Entity::find_by_id(department_id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::not_found("Department", department_id.to_string())
            })?;
        if department.customer_id.is_some() {
            return Err(crate::error::AppError::validation(
                "Only company departments can be assigned platform resources",
            ));
        }

        let application_ids = application_ids
            .iter()
            .map(Uuid::to_string)
            .collect::<std::collections::HashSet<_>>();
        let customer_ids = customer_ids
            .iter()
            .map(Uuid::to_string)
            .collect::<std::collections::HashSet<_>>();

        let existing_applications = if application_ids.is_empty() {
            Vec::new()
        } else {
            applications::Entity::find()
                .filter(
                    applications::Column::Id
                        .is_in(application_ids.iter().cloned().collect::<Vec<_>>()),
                )
                .all(&self.db)
                .await?
        };
        let existing_customers = if customer_ids.is_empty() {
            Vec::new()
        } else {
            customers::Entity::find()
                .filter(
                    customers::Column::Id.is_in(customer_ids.iter().cloned().collect::<Vec<_>>()),
                )
                .all(&self.db)
                .await?
        };
        if existing_applications.len() != application_ids.len()
            || existing_customers.len() != customer_ids.len()
        {
            return Err(crate::error::AppError::validation(
                "One or more assigned applications or customer customers do not exist",
            ));
        }

        let tx = self.db.begin().await?;
        department_resources::Entity::delete_many()
            .filter(department_resources::Column::DepartmentId.eq(department_id.to_string()))
            .exec(&tx)
            .await?;

        for (resource_type, ids) in [("application", application_ids), ("customer", customer_ids)] {
            for resource_id in ids {
                department_resources::ActiveModel {
                    department_id: Set(department_id.to_string()),
                    resource_type: Set(resource_type.to_owned()),
                    resource_id: Set(resource_id),
                }
                .insert(&tx)
                .await?;
            }
        }
        tx.commit().await?;
        Ok(())
    }

    async fn get_resources(&self, department_id: Uuid) -> Result<DepartmentResources> {
        let rows = department_resources::Entity::find()
            .filter(department_resources::Column::DepartmentId.eq(department_id.to_string()))
            .all(&self.db)
            .await?;
        let mut resources = DepartmentResources {
            department_id,
            application_ids: Vec::new(),
            customer_ids: Vec::new(),
        };
        for row in rows {
            let id = Uuid::parse_str(&row.resource_id).map_err(|error| {
                crate::error::AppError::internal(format!(
                    "Invalid department resource ID '{}': {error}",
                    row.resource_id
                ))
            })?;
            match row.resource_type.as_str() {
                "application" => resources.application_ids.push(id),
                "customer" => resources.customer_ids.push(id),
                _ => {
                    return Err(crate::error::AppError::internal(format!(
                        "Unknown department resource type '{}'",
                        row.resource_type
                    )));
                }
            }
        }
        Ok(resources)
    }
}

#[async_trait::async_trait]
impl EmployeeRepository for PgEmployeeRepository {
    async fn create(&self, e: &Employee) -> Result<()> {
        employees::ActiveModel {
            id: Set(e.id.to_string()),
            customer_id: Set(e.customer_id.map(|id| id.to_string())),
            user_id: Set(e.user_id.map(|v| v.to_string())),
            department_id: Set(e.department_id.map(|v| v.to_string())),
            manager_id: Set(e.manager_id.map(|v| v.to_string())),
            employee_number: Set(e.employee_number.clone()),
            first_name: Set(e.first_name.clone()),
            last_name: Set(e.last_name.clone()),
            job_title: Set(e.job_title.clone()),
            work_email: Set(e.work_email.clone()),
            work_phone: Set(e.work_phone.clone()),
            employment_type: Set(e.employment_type.as_str().to_owned()),
            employment_status: Set(e.employment_status.as_str().to_owned()),
            hire_date: Set(e.hire_date.to_string()),
            termination_date: Set(e.termination_date.map(|v| v.to_string())),
            created_at: Set(e.created_at.to_rfc3339()),
            updated_at: Set(e.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Employee>> {
        Ok(employees::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(employee_into_domain))
    }

    async fn find_by_number(
        &self,
        customer_id: Option<Uuid>,
        number: &str,
    ) -> Result<Option<Employee>> {
        let query = employees::Entity::find();
        let query = match customer_id {
            Some(id) => query.filter(employees::Column::CustomerId.eq(id.to_string())),
            None => query.filter(employees::Column::CustomerId.is_null()),
        };
        Ok(query
            .filter(employees::Column::EmployeeNumber.eq(number))
            .one(&self.db)
            .await?
            .map(employee_into_domain))
    }

    async fn find_by_work_email(
        &self,
        customer_id: Option<Uuid>,
        email: &str,
    ) -> Result<Option<Employee>> {
        let query = employees::Entity::find();
        let query = match customer_id {
            Some(id) => query.filter(employees::Column::CustomerId.eq(id.to_string())),
            None => query.filter(employees::Column::CustomerId.is_null()),
        };
        Ok(query
            .filter(employees::Column::WorkEmail.eq(email))
            .one(&self.db)
            .await?
            .map(employee_into_domain))
    }

    async fn find_by_user_id(
        &self,
        customer_id: Option<Uuid>,
        user_id: Uuid,
    ) -> Result<Option<Employee>> {
        let query = employees::Entity::find();
        let query = match customer_id {
            Some(id) => query.filter(employees::Column::CustomerId.eq(id.to_string())),
            None => query.filter(employees::Column::CustomerId.is_null()),
        };
        Ok(query
            .filter(employees::Column::UserId.eq(user_id.to_string()))
            .one(&self.db)
            .await?
            .map(employee_into_domain))
    }

    async fn list_by_customer(&self, customer_id: Option<Uuid>) -> Result<Vec<Employee>> {
        let query = employees::Entity::find();
        let query = match customer_id {
            Some(id) => query.filter(employees::Column::CustomerId.eq(id.to_string())),
            None => query.filter(employees::Column::CustomerId.is_null()),
        };
        let rows = query
            .order_by_asc(employees::Column::FirstName)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(employee_into_domain).collect())
    }

    async fn list_by_department(&self, dept_id: Uuid) -> Result<Vec<Employee>> {
        let rows = employees::Entity::find()
            .filter(employees::Column::DepartmentId.eq(dept_id.to_string()))
            .order_by_asc(employees::Column::FirstName)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(employee_into_domain).collect())
    }

    async fn list_by_manager(&self, manager_id: Uuid) -> Result<Vec<Employee>> {
        let rows = employees::Entity::find()
            .filter(employees::Column::ManagerId.eq(manager_id.to_string()))
            .order_by_asc(employees::Column::FirstName)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(employee_into_domain).collect())
    }

    async fn update(&self, e: &Employee) -> Result<()> {
        employees::ActiveModel {
            id: Set(e.id.to_string()),
            user_id: Set(e.user_id.map(|v| v.to_string())),
            department_id: Set(e.department_id.map(|v| v.to_string())),
            manager_id: Set(e.manager_id.map(|v| v.to_string())),
            first_name: Set(e.first_name.clone()),
            last_name: Set(e.last_name.clone()),
            job_title: Set(e.job_title.clone()),
            work_email: Set(e.work_email.clone()),
            work_phone: Set(e.work_phone.clone()),
            employment_type: Set(e.employment_type.as_str().to_owned()),
            employment_status: Set(e.employment_status.as_str().to_owned()),
            hire_date: Set(e.hire_date.to_string()),
            termination_date: Set(e.termination_date.map(|v| v.to_string())),
            updated_at: Set(e.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        employees::ActiveModel {
            id: Set(id.to_string()),
            ..Default::default()
        }
        .delete(&self.db)
        .await
        .map_err(|error| {
            crate::error::AppError::delete_conflict(
                error,
                "Employee cannot be deleted because it is referenced by other records.",
            )
        })?;
        Ok(())
    }
}
