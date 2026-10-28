use crate::domain::activations::*;
use crate::error::Result;
use crate::infrastructure::database::entities::activations::{ActiveModel, Column, Entity, Model};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, PaginatorTrait, QueryFilter,
    QueryOrder, Set,
};
use uuid::Uuid;

pub struct PgActivationRepository {
    pool: DatabaseConnection,
}
impl PgActivationRepository {
    pub fn new(pool: DatabaseConnection) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}
fn parse_opt_dt(s: &Option<String>) -> Option<chrono::DateTime<chrono::Utc>> {
    s.as_ref().and_then(|v| {
        chrono::DateTime::parse_from_rfc3339(v)
            .ok()
            .map(|dt| dt.with_timezone(&chrono::Utc))
    })
}

#[async_trait::async_trait]
impl ActivationRepository for PgActivationRepository {
    async fn create(&self, a: &Activation) -> Result<()> {
        ActiveModel {
            id: Set(a.id.to_string()),
            license_id: Set(a.license_id.to_string()),
            application_id: Set(a.application_id.to_string()),
            customer_id: Set(a.customer_id.to_string()),
            installation_id: Set(a.installation_id.clone()),
            platform: Set(a.platform.clone()),
            app_version: Set(a.app_version.clone()),
            status: Set(a.status.as_str().to_string()),
            activated_at: Set(a.activated_at.to_rfc3339()),
            last_seen_at: Set(a.last_seen_at.map(|v| v.to_rfc3339())),
            deactivated_at: Set(a.deactivated_at.map(|v| v.to_rfc3339())),
            revoked_at: Set(a.revoked_at.map(|v| v.to_rfc3339())),
            machine_label: Set(a.machine_label.clone()),
            created_at: Set(a.created_at.to_rfc3339()),
            updated_at: Set(a.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Activation>> {
        let model = Entity::find()
            .filter(Column::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_installation(
        &self,
        license_id: Uuid,
        installation_id: &str,
    ) -> Result<Option<Activation>> {
        let model = Entity::find()
            .filter(Column::LicenseId.eq(license_id.to_string()))
            .filter(Column::InstallationId.eq(installation_id))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn list_by_license(&self, license_id: Uuid) -> Result<Vec<Activation>> {
        let models = Entity::find()
            .filter(Column::LicenseId.eq(license_id.to_string()))
            .order_by_desc(Column::ActivatedAt)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn list_by_application(&self, application_id: Uuid) -> Result<Vec<Activation>> {
        let models = Entity::find()
            .filter(Column::ApplicationId.eq(application_id.to_string()))
            .order_by_desc(Column::ActivatedAt)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn update(&self, a: &Activation) -> Result<()> {
        ActiveModel {
            id: Set(a.id.to_string()),
            status: Set(a.status.as_str().to_string()),
            app_version: Set(a.app_version.clone()),
            last_seen_at: Set(a.last_seen_at.map(|v| v.to_rfc3339())),
            deactivated_at: Set(a.deactivated_at.map(|v| v.to_rfc3339())),
            revoked_at: Set(a.revoked_at.map(|v| v.to_rfc3339())),
            machine_label: Set(a.machine_label.clone()),
            updated_at: Set(a.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }

    async fn count_active_by_license(&self, license_id: Uuid) -> Result<i32> {
        let count = Entity::find()
            .filter(Column::LicenseId.eq(license_id.to_string()))
            .filter(Column::Status.eq("active"))
            .paginate(&self.pool, 1)
            .num_items()
            .await?;
        Ok(count as i32)
    }
}

impl Model {
    fn into_domain(self) -> Activation {
        Activation {
            id: Uuid::parse_str(&self.id).unwrap(),
            license_id: Uuid::parse_str(&self.license_id).unwrap(),
            application_id: Uuid::parse_str(&self.application_id).unwrap(),
            customer_id: Uuid::parse_str(&self.customer_id).unwrap(),
            installation_id: self.installation_id,
            platform: self.platform,
            app_version: self.app_version,
            status: ActivationStatus::from_str(&self.status).unwrap_or(ActivationStatus::Active),
            activated_at: parse_dt(&self.activated_at),
            last_seen_at: parse_opt_dt(&self.last_seen_at),
            deactivated_at: parse_opt_dt(&self.deactivated_at),
            revoked_at: parse_opt_dt(&self.revoked_at),
            machine_label: self.machine_label,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
