use crate::domain::artifacts::*;
use crate::error::Result;
use crate::infrastructure::database::entities::release_artifacts::{
    ActiveModel, Column, Entity, Model,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

pub struct PgArtifactRepository {
    pool: DatabaseConnection,
}
impl PgArtifactRepository {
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
impl ArtifactRepository for PgArtifactRepository {
    async fn create(&self, a: &ReleaseArtifact) -> Result<()> {
        ActiveModel {
            id: Set(a.id.to_string()),
            release_id: Set(a.release_id.to_string()),
            component: Set(a.component.clone()),
            format: Set(a.format.clone()),
            platform: Set(a.platform.clone()),
            architecture: Set(a.architecture.clone()),
            file_name: Set(a.file_name.clone()),
            storage_path: Set(a.storage_path.clone()),
            checksum_sha256: Set(a.checksum_sha256.clone()),
            signature: Set(a.signature.clone()),
            file_size_bytes: Set(a.file_size_bytes),
            status: Set(a.status.as_str().to_string()),
            created_at: Set(a.created_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ReleaseArtifact>> {
        let model = Entity::find()
            .filter(Column::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn list_by_release(&self, rid: Uuid) -> Result<Vec<ReleaseArtifact>> {
        let models = Entity::find()
            .filter(Column::ReleaseId.eq(rid.to_string()))
            .order_by_asc(Column::Platform)
            .order_by_asc(Column::Architecture)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn find_by_platform(
        &self,
        rid: Uuid,
        platform: &str,
        arch: &str,
        component: &str,
        format: Option<&str>,
    ) -> Result<Option<ReleaseArtifact>> {
        let mut query = Entity::find()
            .filter(Column::ReleaseId.eq(rid.to_string()))
            .filter(Column::Platform.eq(platform))
            .filter(Column::Architecture.eq(arch))
            .filter(Column::Component.eq(component));
        if let Some(format) = format {
            query = query.filter(Column::Format.eq(format));
        }
        let model = query.order_by_asc(Column::Format).one(&self.pool).await?;
        Ok(model.map(Model::into_domain))
    }

    async fn update(&self, a: &ReleaseArtifact) -> Result<()> {
        ActiveModel {
            id: Set(a.id.to_string()),
            status: Set(a.status.as_str().to_string()),
            checksum_sha256: Set(a.checksum_sha256.clone()),
            signature: Set(a.signature.clone()),
            file_size_bytes: Set(a.file_size_bytes),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }
}

impl Model {
    fn into_domain(self) -> ReleaseArtifact {
        ReleaseArtifact {
            id: Uuid::parse_str(&self.id).unwrap(),
            release_id: Uuid::parse_str(&self.release_id).unwrap(),
            component: self.component,
            format: self.format,
            platform: self.platform,
            architecture: self.architecture,
            file_name: self.file_name,
            storage_path: self.storage_path,
            checksum_sha256: self.checksum_sha256,
            signature: self.signature,
            file_size_bytes: self.file_size_bytes,
            status: ArtifactStatus::from_str(&self.status).unwrap_or(ArtifactStatus::Pending),
            created_at: parse_dt(&self.created_at),
        }
    }
}
