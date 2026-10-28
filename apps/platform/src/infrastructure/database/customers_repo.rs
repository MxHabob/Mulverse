use crate::domain::customers::*;
use crate::error::{AppError, Result};
use crate::infrastructure::database::entities::{
    customers::{
        self, Column as CustomerColumn, Entity as CustomerEntity,
        Model as CustomerModel,
    },
    application_customers::{
        ActiveModel as ApplicationCustomerActiveModel, Column as ApplicationCustomerColumn,
        Entity as ApplicationCustomerEntity, Model as ApplicationCustomerModel,
    },
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, ConnectionTrait, DatabaseBackend, DatabaseConnection,
    EntityTrait, QueryFilter, QueryOrder, Set, Statement, TransactionTrait,
};
use uuid::Uuid;

pub struct PgCustomerRepository {
    pool: DatabaseConnection,
}

impl PgCustomerRepository {
    pub fn new(pool: DatabaseConnection) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl CustomerRepository for PgCustomerRepository {
    async fn create(&self, org: &Customer) -> Result<()> {
        customers::ActiveModel {
            id: Set(org.id.to_string()),
            name: Set(org.name.clone()),
            slug: Set(org.slug.clone()),
            profile_json: Set(org
                .profile
                .as_ref()
                .map(serde_json::to_string)
                .transpose()
                .map_err(|error| {
                    AppError::internal(format!("Could not serialize customer profile: {error}"))
                })?),
            status: Set(org.status.as_str().to_string()),
            created_at: Set(org.created_at.to_rfc3339()),
            updated_at: Set(org.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Customer>> {
        let model = CustomerEntity::find()
            .filter(CustomerColumn::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        model.map(CustomerModel::into_domain).transpose()
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Customer>> {
        let model = CustomerEntity::find()
            .filter(CustomerColumn::Slug.eq(slug))
            .one(&self.pool)
            .await?;
        model.map(CustomerModel::into_domain).transpose()
    }

    async fn list_all(&self) -> Result<Vec<Customer>> {
        let models = CustomerEntity::find()
            .order_by_asc(CustomerColumn::CreatedAt)
            .all(&self.pool)
            .await?;
        models
            .into_iter()
            .map(CustomerModel::into_domain)
            .collect()
    }

    async fn update(&self, org: &Customer) -> Result<()> {
        customers::ActiveModel {
            id: Set(org.id.to_string()),
            name: Set(org.name.clone()),
            slug: Set(org.slug.clone()),
            profile_json: Set(org
                .profile
                .as_ref()
                .map(serde_json::to_string)
                .transpose()
                .map_err(|error| {
                    AppError::internal(format!("Could not serialize customer profile: {error}"))
                })?),
            status: Set(org.status.as_str().to_string()),
            updated_at: Set(org.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        let customer_id = id.to_string();
        let transaction = self.pool.begin().await?;
        let customer = CustomerEntity::find_by_id(customer_id.clone())
            .one(&transaction)
            .await?;
        if customer.is_none() {
            transaction.rollback().await?;
            return Err(AppError::not_found("Customer", customer_id));
        }

        let deletions = [
            "DELETE FROM membership_roles
             WHERE membership_id IN (
                 SELECT id FROM customer_memberships WHERE customer_id = $1
             ) OR role_id IN (
                 SELECT id FROM roles WHERE customer_id = $1
             )",
            "DELETE FROM role_permissions
             WHERE role_id IN (SELECT id FROM roles WHERE customer_id = $1)",
            "DELETE FROM customer_invitations WHERE customer_id = $1",
            "DELETE FROM activations WHERE customer_id = $1",
            "DELETE FROM license_entitlements
             WHERE license_id IN (SELECT id FROM licenses WHERE customer_id = $1)",
            "DELETE FROM license_limits
             WHERE license_id IN (SELECT id FROM licenses WHERE customer_id = $1)",
            "DELETE FROM licenses WHERE customer_id = $1",
            "DELETE FROM application_keys WHERE issued_to_customer_id = $1",
            "DELETE FROM deployment_endpoints
             WHERE deployment_id IN (
                 SELECT id FROM application_deployments
                 WHERE application_customer_id IN (
                     SELECT id FROM application_customers WHERE customer_id = $1
                 )
             )",
            "DELETE FROM application_deployments
             WHERE application_customer_id IN (
                 SELECT id FROM application_customers WHERE customer_id = $1
             )",
            "DELETE FROM orbis_api_keys
             WHERE customer_id = $1 OR application_customer_id IN (
                 SELECT id FROM application_customers WHERE customer_id = $1
             )",
            "DELETE FROM application_customers WHERE customer_id = $1",
            "DELETE FROM customer_memberships WHERE customer_id = $1",
            "DELETE FROM employees WHERE customer_id = $1",
            "DELETE FROM departments WHERE customer_id = $1",
            "DELETE FROM roles WHERE customer_id = $1",
            "DELETE FROM trial_devices WHERE customer_id = $1",
        ];
        for deletion in deletions {
            transaction
                .execute(Statement::from_sql_and_values(
                    DatabaseBackend::Postgres,
                    deletion,
                    [customer_id.clone().into()],
                ))
                .await?;
        }

        let deleted = transaction
            .execute(Statement::from_sql_and_values(
                DatabaseBackend::Postgres,
                "DELETE FROM customers WHERE id = $1",
                [customer_id.clone().into()],
            ))
            .await?;
        if deleted.rows_affected() == 0 {
            transaction.rollback().await?;
            return Err(AppError::not_found("Customer", customer_id));
        }

        transaction.commit().await?;
        Ok(())
    }

    async fn create_application_customer(&self, po: &ApplicationCustomer) -> Result<()> {
        ApplicationCustomerActiveModel {
            id: Set(po.id.to_string()),
            application_id: Set(po.application_id.to_string()),
            customer_id: Set(po.customer_id.to_string()),
            status: Set(po.status.as_str().to_string()),
            environment: Set(po.environment.clone()),
            created_at: Set(po.created_at.to_rfc3339()),
            updated_at: Set(po.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_application_customer(
        &self,
        application_id: Uuid,
        customer_id: Uuid,
    ) -> Result<Option<ApplicationCustomer>> {
        let model = ApplicationCustomerEntity::find()
            .filter(ApplicationCustomerColumn::ApplicationId.eq(application_id.to_string()))
            .filter(ApplicationCustomerColumn::CustomerId.eq(customer_id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(ApplicationCustomerModel::into_domain))
    }

    async fn find_application_customer_by_id(
        &self,
        id: Uuid,
    ) -> Result<Option<ApplicationCustomer>> {
        let model = ApplicationCustomerEntity::find_by_id(id.to_string())
            .one(&self.pool)
            .await?;
        Ok(model.map(ApplicationCustomerModel::into_domain))
    }

    async fn list_by_customer(
        &self,
        customer_id: Uuid,
    ) -> Result<Vec<ApplicationCustomer>> {
        let models = ApplicationCustomerEntity::find()
            .filter(ApplicationCustomerColumn::CustomerId.eq(customer_id.to_string()))
            .all(&self.pool)
            .await?;
        Ok(models
            .into_iter()
            .map(ApplicationCustomerModel::into_domain)
            .collect())
    }

    async fn list_by_application(&self, application_id: Uuid) -> Result<Vec<ApplicationCustomer>> {
        let models = ApplicationCustomerEntity::find()
            .filter(ApplicationCustomerColumn::ApplicationId.eq(application_id.to_string()))
            .all(&self.pool)
            .await?;
        Ok(models
            .into_iter()
            .map(ApplicationCustomerModel::into_domain)
            .collect())
    }

    async fn update_application_customer(&self, po: &ApplicationCustomer) -> Result<()> {
        ApplicationCustomerActiveModel {
            id: Set(po.id.to_string()),
            status: Set(po.status.as_str().to_string()),
            environment: Set(po.environment.clone()),
            updated_at: Set(po.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }
}

impl CustomerModel {
    fn into_domain(self) -> Result<Customer> {
        let profile = self
            .profile_json
            .map(|json| {
                serde_json::from_str(&json).map_err(|error| {
                    AppError::internal(format!("Stored customer profile is invalid: {error}"))
                })
            })
            .transpose()?;
        Ok(Customer {
            id: Uuid::parse_str(&self.id).expect("invalid org id"),
            name: self.name,
            slug: self.slug,
            profile,
            status: CustomerStatus::from_str(&self.status)
                .unwrap_or(CustomerStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        })
    }
}

impl ApplicationCustomerModel {
    fn into_domain(self) -> ApplicationCustomer {
        ApplicationCustomer {
            id: Uuid::parse_str(&self.id).expect("invalid po id"),
            application_id: Uuid::parse_str(&self.application_id).expect("invalid application_id"),
            customer_id: Uuid::parse_str(&self.customer_id).expect("invalid customer_id"),
            status: ApplicationCustomerStatus::from_str(&self.status)
                .unwrap_or(ApplicationCustomerStatus::Active),
            environment: self.environment,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
