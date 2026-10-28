use crate::domain::applications::{
    Application, ApplicationRepository, ApplicationStatus, ApplicationType,
};
use crate::error::Result;
use crate::infrastructure::database::entities::applications::{ActiveModel, Column, Entity, Model};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

pub struct PgApplicationRepository {
    pool: DatabaseConnection,
}

impl PgApplicationRepository {
    pub fn new(pool: DatabaseConnection) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl ApplicationRepository for PgApplicationRepository {
    async fn create(&self, application: &Application) -> Result<()> {
        ActiveModel {
            id: Set(application.id.to_string()),
            stable_key: Set(application.stable_key.clone()),
            name: Set(application.name.clone()),
            slug: Set(application.slug.clone()),
            description: Set(application.description.clone()),
            status: Set(application.status.as_str().to_string()),
            application_type: Set(application.application_type.as_str().to_string()),
            created_at: Set(application.created_at.to_rfc3339()),
            updated_at: Set(application.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Application>> {
        let model = Entity::find()
            .filter(Column::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_stable_key(&self, key: &str) -> Result<Option<Application>> {
        let model = Entity::find()
            .filter(Column::StableKey.eq(key))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Application>> {
        let model = Entity::find()
            .filter(Column::Slug.eq(slug))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn list_all(&self) -> Result<Vec<Application>> {
        let models = Entity::find()
            .order_by_asc(Column::CreatedAt)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn update(&self, application: &Application) -> Result<()> {
        ActiveModel {
            id: Set(application.id.to_string()),
            name: Set(application.name.clone()),
            slug: Set(application.slug.clone()),
            description: Set(application.description.clone()),
            status: Set(application.status.as_str().to_string()),
            application_type: Set(application.application_type.as_str().to_string()),
            updated_at: Set(application.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        Entity::delete_by_id(id.to_string())
            .exec(&self.pool)
            .await
            .map_err(|error| {
                crate::error::AppError::delete_conflict(
                    error,
                    "Application cannot be deleted while related catalog, license, customer, key, or release records exist.",
                )
            })?;
        Ok(())
    }
}

impl Model {
    fn into_domain(self) -> Application {
        Application {
            id: Uuid::parse_str(&self.id).expect("invalid application id"),
            stable_key: self.stable_key,
            name: self.name,
            slug: self.slug,
            description: self.description,
            status: ApplicationStatus::from_str(&self.status).unwrap_or(ApplicationStatus::Active),
            application_type: ApplicationType::from_str(&self.application_type)
                .unwrap_or(ApplicationType::DesktopApplication),
            created_at: chrono::DateTime::parse_from_rfc3339(&self.created_at)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now()),
            updated_at: chrono::DateTime::parse_from_rfc3339(&self.updated_at)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now()),
        }
    }
}
