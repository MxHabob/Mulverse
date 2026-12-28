use uuid::Uuid;

use crate::domain::templates::{
    CreateDesignTemplateRequest, DesignTemplate, DesignTemplateVersion, TemplateListQuery,
    UpdateDesignTemplateRequest,
};
use crate::error::Result;
use crate::infrastructure::database::templates_repo::TemplateRepo;

#[derive(Clone)]
pub struct TemplateService {
    repo: TemplateRepo,
}

impl TemplateService {
    pub fn new(repo: TemplateRepo) -> Self {
        Self { repo }
    }

    pub async fn list(&self, filter: &TemplateListQuery) -> Result<Vec<DesignTemplate>> {
        self.repo.list(filter).await
    }

    pub async fn get(&self, id: Uuid) -> Result<DesignTemplate> {
        self.repo.get(id).await
    }

    pub async fn create(&self, req: CreateDesignTemplateRequest) -> Result<DesignTemplate> {
        self.repo.create(req).await
    }

    pub async fn update(
        &self,
        id: Uuid,
        req: UpdateDesignTemplateRequest,
    ) -> Result<DesignTemplate> {
        self.repo.update(id, req).await
    }

    pub async fn publish(&self, id: Uuid) -> Result<DesignTemplate> {
        self.repo.set_status(id, "published").await
    }

    pub async fn archive(&self, id: Uuid) -> Result<DesignTemplate> {
        self.repo.set_status(id, "archived").await
    }

    pub async fn restore(&self, id: Uuid) -> Result<DesignTemplate> {
        self.repo.set_status(id, "draft").await
    }

    pub async fn set_default(&self, id: Uuid) -> Result<DesignTemplate> {
        self.repo.set_default(id).await
    }

    pub async fn delete(&self, id: Uuid) -> Result<()> {
        self.repo.delete(id).await
    }

    pub async fn list_versions(&self, id: Uuid) -> Result<Vec<DesignTemplateVersion>> {
        self.repo.list_versions(id).await
    }

    pub async fn restore_version(&self, id: Uuid, version_id: Uuid) -> Result<DesignTemplate> {
        self.repo.restore_version(id, version_id).await
    }
}
