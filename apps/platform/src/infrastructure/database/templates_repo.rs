use chrono::{DateTime, Utc};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

use crate::domain::templates::{
    CreateDesignTemplateRequest, DesignTemplate, DesignTemplateVersion, TemplateListQuery,
    UpdateDesignTemplateRequest,
};
use crate::error::{AppError, Result};
use crate::infrastructure::database::entities::{design_template_versions, design_templates};

fn parse_uuid(raw: &str) -> Result<Uuid> {
    Uuid::parse_str(raw).map_err(|_| AppError::Internal("Invalid UUID in database".to_owned()))
}

fn parse_dt(raw: &str) -> DateTime<Utc> {
    DateTime::parse_from_rfc3339(raw)
        .map(|d| d.with_timezone(&Utc))
        .unwrap_or_else(|_| Utc::now())
}

fn map_template(m: design_templates::Model) -> Result<DesignTemplate> {
    Ok(DesignTemplate {
        id: parse_uuid(&m.id)?,
        org_id: "mulverse".to_owned(),
        name: m.name,
        name_ar: m.name_ar,
        name_en: m.name_en,
        description: m.description,
        description_ar: m.description_ar,
        description_en: m.description_en,
        document_type: m.document_type,
        entity_type: m.entity_type,
        page_size: m.page_size,
        page_width_mm: m.page_width_mm,
        page_height_mm: m.page_height_mm,
        orientation: m.orientation,
        margins_json: m.margins_json,
        locale: m.locale,
        tags: m.tags,
        document_json: m.document_json,
        status: m.status,
        is_default: m.is_default,
        version: m.version,
        published_version: m.published_version,
        created_at: parse_dt(&m.created_at),
        updated_at: parse_dt(&m.updated_at),
    })
}

fn map_version(m: design_template_versions::Model) -> Result<DesignTemplateVersion> {
    Ok(DesignTemplateVersion {
        id: parse_uuid(&m.id)?,
        template_id: parse_uuid(&m.template_id)?,
        version: m.version,
        document_json: m.document_json,
        notes: m.notes,
        created_at: parse_dt(&m.created_at),
    })
}

#[derive(Clone)]
pub struct TemplateRepo {
    db: DatabaseConnection,
}

impl TemplateRepo {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    pub async fn list(&self, filter: &TemplateListQuery) -> Result<Vec<DesignTemplate>> {
        let mut q = design_templates::Entity::find();
        if let Some(ref dt) = filter.document_type {
            if !dt.trim().is_empty() {
                q = q.filter(design_templates::Column::DocumentType.eq(dt.trim()));
            }
        }
        if let Some(ref et) = filter.entity_type {
            if !et.trim().is_empty() {
                q = q.filter(design_templates::Column::EntityType.eq(et.trim()));
            }
        }
        if let Some(ref st) = filter.status {
            if !st.trim().is_empty() {
                q = q.filter(design_templates::Column::Status.eq(st.trim()));
            }
        }
        let rows = q
            .order_by_desc(design_templates::Column::UpdatedAt)
            .all(&self.db)
            .await?;
        rows.into_iter().map(map_template).collect()
    }

    pub async fn get(&self, id: Uuid) -> Result<DesignTemplate> {
        let row = design_templates::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("DesignTemplate", id.to_string()))?;
        map_template(row)
    }

    pub async fn create(&self, req: CreateDesignTemplateRequest) -> Result<DesignTemplate> {
        let id = Uuid::new_v4();
        let now = Utc::now().to_rfc3339();
        let doc_json = req.document_json.unwrap_or_else(|| "{}".to_owned());
        let active = design_templates::ActiveModel {
            id: Set(id.to_string()),
            name: Set(req.name.trim().to_owned()),
            name_ar: Set(req.name_ar),
            name_en: Set(req.name_en),
            description: Set(req.description),
            description_ar: Set(req.description_ar),
            description_en: Set(req.description_en),
            document_type: Set(req.document_type.unwrap_or_else(|| "ad_banner".to_owned())),
            entity_type: Set(req.entity_type.unwrap_or_else(|| "marketing".to_owned())),
            page_size: Set(req.page_size.unwrap_or_else(|| "A4".to_owned())),
            page_width_mm: Set(req.page_width_mm),
            page_height_mm: Set(req.page_height_mm),
            orientation: Set(req.orientation.unwrap_or_else(|| "portrait".to_owned())),
            margins_json: Set(req.margins_json),
            locale: Set(req.locale.or_else(|| Some("ar".to_owned()))),
            tags: Set(req.tags),
            document_json: Set(doc_json.clone()),
            status: Set("draft".to_owned()),
            is_default: Set(false),
            version: Set(1),
            published_version: Set(None),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        };
        let inserted = active.insert(&self.db).await?;

        let ver = design_template_versions::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            template_id: Set(id.to_string()),
            version: Set(1),
            document_json: Set(doc_json),
            notes: Set(Some("Initial version".to_owned())),
            created_at: Set(now),
        };
        let _ = ver.insert(&self.db).await?;

        map_template(inserted)
    }

    pub async fn update(
        &self,
        id: Uuid,
        req: UpdateDesignTemplateRequest,
    ) -> Result<DesignTemplate> {
        let existing = design_templates::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("DesignTemplate", id.to_string()))?;

        let next_version = existing.version + 1;
        let now = Utc::now().to_rfc3339();
        let next_doc = req
            .document_json
            .clone()
            .unwrap_or_else(|| existing.document_json.clone());

        let mut active: design_templates::ActiveModel = existing.into();
        if let Some(v) = req.name {
            active.name = Set(v.trim().to_owned());
        }
        if req.name_ar.is_some() {
            active.name_ar = Set(req.name_ar);
        }
        if req.name_en.is_some() {
            active.name_en = Set(req.name_en);
        }
        if req.description.is_some() {
            active.description = Set(req.description);
        }
        if req.description_ar.is_some() {
            active.description_ar = Set(req.description_ar);
        }
        if req.description_en.is_some() {
            active.description_en = Set(req.description_en);
        }
        if let Some(v) = req.document_type {
            active.document_type = Set(v);
        }
        if let Some(v) = req.entity_type {
            active.entity_type = Set(v);
        }
        if let Some(v) = req.page_size {
            active.page_size = Set(v);
        }
        if req.page_width_mm.is_some() {
            active.page_width_mm = Set(req.page_width_mm);
        }
        if req.page_height_mm.is_some() {
            active.page_height_mm = Set(req.page_height_mm);
        }
        if let Some(v) = req.orientation {
            active.orientation = Set(v);
        }
        if req.margins_json.is_some() {
            active.margins_json = Set(req.margins_json);
        }
        if req.locale.is_some() {
            active.locale = Set(req.locale);
        }
        if req.tags.is_some() {
            active.tags = Set(req.tags);
        }
        if let Some(v) = req.document_json {
            active.document_json = Set(v);
        }
        if let Some(v) = req.status {
            if v == "published" {
                active.published_version = Set(Some(next_version));
            }
            active.status = Set(v);
        }
        active.version = Set(next_version);
        active.updated_at = Set(now.clone());
        let updated = active.update(&self.db).await?;

        let ver = design_template_versions::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            template_id: Set(id.to_string()),
            version: Set(next_version),
            document_json: Set(next_doc),
            notes: Set(req.notes),
            created_at: Set(now),
        };
        let _ = ver.insert(&self.db).await?;

        map_template(updated)
    }

    pub async fn set_status(&self, id: Uuid, status: &str) -> Result<DesignTemplate> {
        let existing = design_templates::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("DesignTemplate", id.to_string()))?;
        let ver = existing.version;
        let mut active: design_templates::ActiveModel = existing.into();
        active.status = Set(status.to_owned());
        if status == "published" {
            active.published_version = Set(Some(ver));
        }
        active.updated_at = Set(Utc::now().to_rfc3339());
        map_template(active.update(&self.db).await?)
    }

    pub async fn set_default(&self, id: Uuid) -> Result<DesignTemplate> {
        let target = self.get(id).await?;
        let same_type = design_templates::Entity::find()
            .filter(design_templates::Column::DocumentType.eq(&target.document_type))
            .all(&self.db)
            .await?;
        for row in same_type {
            let is_target = row.id == id.to_string();
            if row.is_default != is_target {
                let mut active: design_templates::ActiveModel = row.into();
                active.is_default = Set(is_target);
                active.update(&self.db).await?;
            }
        }
        self.get(id).await
    }

    pub async fn delete(&self, id: Uuid) -> Result<()> {
        let versions = design_template_versions::Entity::find()
            .filter(design_template_versions::Column::TemplateId.eq(id.to_string()))
            .all(&self.db)
            .await?;
        for v in versions {
            let active: design_template_versions::ActiveModel = v.into();
            active.delete(&self.db).await?;
        }
        let existing = design_templates::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("DesignTemplate", id.to_string()))?;
        let active: design_templates::ActiveModel = existing.into();
        active.delete(&self.db).await?;
        Ok(())
    }

    pub async fn list_versions(&self, template_id: Uuid) -> Result<Vec<DesignTemplateVersion>> {
        let rows = design_template_versions::Entity::find()
            .filter(design_template_versions::Column::TemplateId.eq(template_id.to_string()))
            .order_by_desc(design_template_versions::Column::Version)
            .all(&self.db)
            .await?;
        rows.into_iter().map(map_version).collect()
    }

    pub async fn restore_version(
        &self,
        template_id: Uuid,
        version_id: Uuid,
    ) -> Result<DesignTemplate> {
        let ver = design_template_versions::Entity::find_by_id(version_id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("DesignTemplateVersion", version_id.to_string()))?;
        if ver.template_id != template_id.to_string() {
            return Err(AppError::validation(
                "Version does not belong to this template".to_owned(),
            ));
        }
        self.update(
            template_id,
            UpdateDesignTemplateRequest {
                name: None,
                name_ar: None,
                name_en: None,
                description: None,
                description_ar: None,
                description_en: None,
                document_type: None,
                entity_type: None,
                page_size: None,
                page_width_mm: None,
                page_height_mm: None,
                orientation: None,
                margins_json: None,
                locale: None,
                tags: None,
                document_json: Some(ver.document_json),
                status: None,
                notes: Some(format!("Restored from version {}", ver.version)),
            },
        )
        .await
    }
}
