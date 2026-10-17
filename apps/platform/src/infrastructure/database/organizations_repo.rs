use crate::domain::organizations::*;
use crate::error::{AppError, Result};
use crate::infrastructure::database::entities::{
    organizations::{
        self, Column as OrganizationColumn, Entity as OrganizationEntity,
        Model as OrganizationModel,
    },
    product_organizations::{
        ActiveModel as ProductOrganizationActiveModel, Column as ProductOrganizationColumn,
        Entity as ProductOrganizationEntity, Model as ProductOrganizationModel,
    },
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, ConnectionTrait, DatabaseBackend, DatabaseConnection,
    EntityTrait, QueryFilter, QueryOrder, Set, Statement, TransactionTrait,
};
use uuid::Uuid;

pub struct PgOrganizationRepository {
    pool: DatabaseConnection,
}

impl PgOrganizationRepository {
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
impl OrganizationRepository for PgOrganizationRepository {
    async fn create(&self, org: &Organization) -> Result<()> {
        organizations::ActiveModel {
            id: Set(org.id.to_string()),
            name: Set(org.name.clone()),
            slug: Set(org.slug.clone()),
            profile_json: Set(org
                .profile
                .as_ref()
                .map(serde_json::to_string)
                .transpose()
                .map_err(|error| {
                    AppError::internal(format!("Could not serialize organization profile: {error}"))
                })?),
            status: Set(org.status.as_str().to_string()),
            created_at: Set(org.created_at.to_rfc3339()),
            updated_at: Set(org.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Organization>> {
        let model = OrganizationEntity::find()
            .filter(OrganizationColumn::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        model.map(OrganizationModel::into_domain).transpose()
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Organization>> {
        let model = OrganizationEntity::find()
            .filter(OrganizationColumn::Slug.eq(slug))
            .one(&self.pool)
            .await?;
        model.map(OrganizationModel::into_domain).transpose()
    }

    async fn list_all(&self) -> Result<Vec<Organization>> {
        let models = OrganizationEntity::find()
            .order_by_asc(OrganizationColumn::CreatedAt)
            .all(&self.pool)
            .await?;
        models
            .into_iter()
            .map(OrganizationModel::into_domain)
            .collect()
    }

    async fn update(&self, org: &Organization) -> Result<()> {
        organizations::ActiveModel {
            id: Set(org.id.to_string()),
            name: Set(org.name.clone()),
            slug: Set(org.slug.clone()),
            profile_json: Set(org
                .profile
                .as_ref()
                .map(serde_json::to_string)
                .transpose()
                .map_err(|error| {
                    AppError::internal(format!("Could not serialize organization profile: {error}"))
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
        let organization_id = id.to_string();
        let transaction = self.pool.begin().await?;
        let organization = OrganizationEntity::find_by_id(organization_id.clone())
            .one(&transaction)
            .await?;
        if organization.is_none() {
            transaction.rollback().await?;
            return Err(AppError::not_found("Organization", organization_id));
        }

        let deletions = [
            "DELETE FROM membership_roles
             WHERE membership_id IN (
                 SELECT id FROM organization_memberships WHERE organization_id = $1
             ) OR role_id IN (
                 SELECT id FROM roles WHERE organization_id = $1
             )",
            "DELETE FROM role_permissions
             WHERE role_id IN (SELECT id FROM roles WHERE organization_id = $1)",
            "DELETE FROM organization_invitations WHERE organization_id = $1",
            "DELETE FROM activations WHERE organization_id = $1",
            "DELETE FROM license_entitlements
             WHERE license_id IN (SELECT id FROM licenses WHERE organization_id = $1)",
            "DELETE FROM license_limits
             WHERE license_id IN (SELECT id FROM licenses WHERE organization_id = $1)",
            "DELETE FROM licenses WHERE organization_id = $1",
            "DELETE FROM product_keys WHERE issued_to_organization_id = $1",
            "DELETE FROM deployment_endpoints
             WHERE deployment_id IN (
                 SELECT id FROM product_deployments
                 WHERE product_organization_id IN (
                     SELECT id FROM product_organizations WHERE organization_id = $1
                 )
             )",
            "DELETE FROM product_deployments
             WHERE product_organization_id IN (
                 SELECT id FROM product_organizations WHERE organization_id = $1
             )",
            "DELETE FROM orbis_api_keys
             WHERE organization_id = $1 OR product_organization_id IN (
                 SELECT id FROM product_organizations WHERE organization_id = $1
             )",
            "DELETE FROM product_organizations WHERE organization_id = $1",
            "DELETE FROM organization_memberships WHERE organization_id = $1",
            "DELETE FROM employees WHERE organization_id = $1",
            "DELETE FROM departments WHERE organization_id = $1",
            "DELETE FROM roles WHERE organization_id = $1",
            "DELETE FROM trial_devices WHERE organization_id = $1",
        ];
        for deletion in deletions {
            transaction
                .execute(Statement::from_sql_and_values(
                    DatabaseBackend::Postgres,
                    deletion,
                    [organization_id.clone().into()],
                ))
                .await?;
        }

        let deleted = transaction
            .execute(Statement::from_sql_and_values(
                DatabaseBackend::Postgres,
                "DELETE FROM organizations WHERE id = $1",
                [organization_id.clone().into()],
            ))
            .await?;
        if deleted.rows_affected() == 0 {
            transaction.rollback().await?;
            return Err(AppError::not_found("Organization", organization_id));
        }

        transaction.commit().await?;
        Ok(())
    }

    async fn create_product_organization(&self, po: &ProductOrganization) -> Result<()> {
        ProductOrganizationActiveModel {
            id: Set(po.id.to_string()),
            product_id: Set(po.product_id.to_string()),
            organization_id: Set(po.organization_id.to_string()),
            status: Set(po.status.as_str().to_string()),
            environment: Set(po.environment.clone()),
            created_at: Set(po.created_at.to_rfc3339()),
            updated_at: Set(po.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_product_organization(
        &self,
        product_id: Uuid,
        organization_id: Uuid,
    ) -> Result<Option<ProductOrganization>> {
        let model = ProductOrganizationEntity::find()
            .filter(ProductOrganizationColumn::ProductId.eq(product_id.to_string()))
            .filter(ProductOrganizationColumn::OrganizationId.eq(organization_id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(ProductOrganizationModel::into_domain))
    }

    async fn find_product_organization_by_id(
        &self,
        id: Uuid,
    ) -> Result<Option<ProductOrganization>> {
        let model = ProductOrganizationEntity::find_by_id(id.to_string())
            .one(&self.pool)
            .await?;
        Ok(model.map(ProductOrganizationModel::into_domain))
    }

    async fn list_by_organization(
        &self,
        organization_id: Uuid,
    ) -> Result<Vec<ProductOrganization>> {
        let models = ProductOrganizationEntity::find()
            .filter(ProductOrganizationColumn::OrganizationId.eq(organization_id.to_string()))
            .all(&self.pool)
            .await?;
        Ok(models
            .into_iter()
            .map(ProductOrganizationModel::into_domain)
            .collect())
    }

    async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<ProductOrganization>> {
        let models = ProductOrganizationEntity::find()
            .filter(ProductOrganizationColumn::ProductId.eq(product_id.to_string()))
            .all(&self.pool)
            .await?;
        Ok(models
            .into_iter()
            .map(ProductOrganizationModel::into_domain)
            .collect())
    }

    async fn update_product_organization(&self, po: &ProductOrganization) -> Result<()> {
        ProductOrganizationActiveModel {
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

impl OrganizationModel {
    fn into_domain(self) -> Result<Organization> {
        let profile = self
            .profile_json
            .map(|json| {
                serde_json::from_str(&json).map_err(|error| {
                    AppError::internal(format!("Stored organization profile is invalid: {error}"))
                })
            })
            .transpose()?;
        Ok(Organization {
            id: Uuid::parse_str(&self.id).expect("invalid org id"),
            name: self.name,
            slug: self.slug,
            profile,
            status: OrganizationStatus::from_str(&self.status)
                .unwrap_or(OrganizationStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        })
    }
}

impl ProductOrganizationModel {
    fn into_domain(self) -> ProductOrganization {
        ProductOrganization {
            id: Uuid::parse_str(&self.id).expect("invalid po id"),
            product_id: Uuid::parse_str(&self.product_id).expect("invalid product_id"),
            organization_id: Uuid::parse_str(&self.organization_id).expect("invalid org_id"),
            status: ProductOrganizationStatus::from_str(&self.status)
                .unwrap_or(ProductOrganizationStatus::Active),
            environment: self.environment,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
