use crate::domain::releases::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{release_artifacts, release_channels, releases};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder,
    QuerySelect, Set,
};
use std::collections::HashMap;
use uuid::Uuid;

pub struct PgReleaseRepository {
    db: DatabaseConnection,
}

impl PgReleaseRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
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

fn channel_into_domain(row: release_channels::Model) -> ReleaseChannel {
    ReleaseChannel {
        id: Uuid::parse_str(&row.id).unwrap(),
        application_id: Uuid::parse_str(&row.application_id).unwrap(),
        stable_key: row.stable_key,
        name: row.name,
        description: row.description,
        status: ChannelStatus::from_str(&row.status).unwrap_or(ChannelStatus::Active),
        display_order: row.display_order,
        created_at: parse_dt(&row.created_at),
    }
}

fn release_into_domain(row: releases::Model) -> Release {
    Release {
        id: Uuid::parse_str(&row.id).unwrap(),
        application_id: Uuid::parse_str(&row.application_id).unwrap(),
        channel_id: Uuid::parse_str(&row.channel_id).unwrap(),
        channel_name: None,
        version: row.version,
        version_major: row.version_major,
        version_minor: row.version_minor,
        version_patch: row.version_patch,
        version_pre: row.version_pre,
        status: ReleaseStatus::from_str(&row.status).unwrap_or(ReleaseStatus::Draft),
        release_notes: row.release_notes,
        min_upgrade_version: row.min_upgrade_version,
        created_at: parse_dt(&row.created_at),
        published_at: parse_opt_dt(&row.published_at),
        withdrawn_at: parse_opt_dt(&row.withdrawn_at),
    }
}

#[async_trait::async_trait]
impl ReleaseRepository for PgReleaseRepository {
    async fn create_channel(&self, c: &ReleaseChannel) -> Result<()> {
        release_channels::ActiveModel {
            id: Set(c.id.to_string()),
            application_id: Set(c.application_id.to_string()),
            stable_key: Set(c.stable_key.clone()),
            name: Set(c.name.clone()),
            description: Set(c.description.clone()),
            status: Set(c.status.as_str().to_owned()),
            display_order: Set(c.display_order),
            created_at: Set(c.created_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_channel_by_id(&self, id: Uuid) -> Result<Option<ReleaseChannel>> {
        Ok(release_channels::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(channel_into_domain))
    }

    async fn list_channels_by_application(&self, pid: Uuid) -> Result<Vec<ReleaseChannel>> {
        let rows = release_channels::Entity::find()
            .filter(release_channels::Column::ApplicationId.eq(pid.to_string()))
            .order_by_asc(release_channels::Column::DisplayOrder)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(channel_into_domain).collect())
    }

    async fn update_channel(&self, c: &ReleaseChannel) -> Result<()> {
        release_channels::ActiveModel {
            id: Set(c.id.to_string()),
            name: Set(c.name.clone()),
            description: Set(c.description.clone()),
            status: Set(c.status.as_str().to_owned()),
            display_order: Set(c.display_order),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn create_release(&self, r: &Release) -> Result<()> {
        releases::ActiveModel {
            id: Set(r.id.to_string()),
            application_id: Set(r.application_id.to_string()),
            channel_id: Set(r.channel_id.to_string()),
            version: Set(r.version.clone()),
            version_major: Set(r.version_major),
            version_minor: Set(r.version_minor),
            version_patch: Set(r.version_patch),
            version_pre: Set(r.version_pre.clone()),
            status: Set(r.status.as_str().to_owned()),
            release_notes: Set(r.release_notes.clone()),
            min_upgrade_version: Set(r.min_upgrade_version.clone()),
            created_at: Set(r.created_at.to_rfc3339()),
            published_at: Set(r.published_at.map(|v| v.to_rfc3339())),
            withdrawn_at: Set(r.withdrawn_at.map(|v| v.to_rfc3339())),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_release_by_id(&self, id: Uuid) -> Result<Option<Release>> {
        Ok(releases::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(release_into_domain))
    }

    async fn list_releases_by_application(&self, pid: Uuid) -> Result<Vec<Release>> {
        let rows = releases::Entity::find()
            .filter(releases::Column::ApplicationId.eq(pid.to_string()))
            .order_by_desc(releases::Column::VersionMajor)
            .order_by_desc(releases::Column::VersionMinor)
            .order_by_desc(releases::Column::VersionPatch)
            .all(&self.db)
            .await?;
        let channel_ids = rows
            .iter()
            .map(|row| row.channel_id.clone())
            .collect::<Vec<_>>();
        let channel_names = if channel_ids.is_empty() {
            HashMap::new()
        } else {
            release_channels::Entity::find()
                .filter(release_channels::Column::Id.is_in(channel_ids))
                .all(&self.db)
                .await?
                .into_iter()
                .map(|channel| (channel.id, channel.name))
                .collect()
        };
        Ok(rows
            .into_iter()
            .map(|row| {
                let mut release = release_into_domain(row);
                release.channel_name = channel_names.get(&release.channel_id.to_string()).cloned();
                release
            })
            .collect())
    }

    async fn list_releases_by_channel(&self, cid: Uuid) -> Result<Vec<Release>> {
        let rows = releases::Entity::find()
            .filter(releases::Column::ChannelId.eq(cid.to_string()))
            .order_by_desc(releases::Column::VersionMajor)
            .order_by_desc(releases::Column::VersionMinor)
            .order_by_desc(releases::Column::VersionPatch)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(release_into_domain).collect())
    }

    async fn find_latest_release(&self, pid: Uuid, channel_key: &str) -> Result<Option<Release>> {
        let channel = release_channels::Entity::find()
            .filter(release_channels::Column::ApplicationId.eq(pid.to_string()))
            .filter(release_channels::Column::StableKey.eq(channel_key))
            .one(&self.db)
            .await?;
        let Some(channel) = channel else {
            return Ok(None);
        };
        let row = releases::Entity::find()
            .filter(releases::Column::ApplicationId.eq(pid.to_string()))
            .filter(releases::Column::ChannelId.eq(channel.id))
            .filter(releases::Column::Status.eq("published"))
            .order_by_desc(releases::Column::VersionMajor)
            .order_by_desc(releases::Column::VersionMinor)
            .order_by_desc(releases::Column::VersionPatch)
            .one(&self.db)
            .await?;
        Ok(row.map(release_into_domain))
    }

    async fn find_latest_desktop_release(
        &self,
        pid: Uuid,
        channel_key: &str,
        platform: &str,
        architecture: &str,
    ) -> Result<Option<Release>> {
        let channel = release_channels::Entity::find()
            .filter(release_channels::Column::ApplicationId.eq(pid.to_string()))
            .filter(release_channels::Column::StableKey.eq(channel_key))
            .one(&self.db)
            .await?;
        let Some(channel) = channel else {
            return Ok(None);
        };
        let allowed_components: Vec<&str> = match platform {
            "android" => vec!["apk", "aab", "mobile", "desktop", ""],
            "ios" => vec!["ipa", "mobile", "desktop", ""],
            _ => vec!["desktop", ""],
        };
        let compatible = release_artifacts::Entity::find()
            .select_only()
            .column(release_artifacts::Column::ReleaseId)
            .filter(release_artifacts::Column::Platform.eq(platform))
            .filter(release_artifacts::Column::Architecture.eq(architecture))
            .filter(release_artifacts::Column::Component.is_in(allowed_components))
            .filter(release_artifacts::Column::Status.eq("available"));
        let row = releases::Entity::find()
            .filter(releases::Column::Id.in_subquery(sea_orm::QueryTrait::into_query(compatible)))
            .filter(releases::Column::ApplicationId.eq(pid.to_string()))
            .filter(releases::Column::ChannelId.eq(channel.id))
            .filter(releases::Column::Status.eq("published"))
            .order_by_desc(releases::Column::VersionMajor)
            .order_by_desc(releases::Column::VersionMinor)
            .order_by_desc(releases::Column::VersionPatch)
            .one(&self.db)
            .await?;
        Ok(row.map(release_into_domain))
    }

    async fn update_release(&self, r: &Release) -> Result<()> {
        releases::ActiveModel {
            id: Set(r.id.to_string()),
            status: Set(r.status.as_str().to_owned()),
            release_notes: Set(r.release_notes.clone()),
            min_upgrade_version: Set(r.min_upgrade_version.clone()),
            published_at: Set(r.published_at.map(|v| v.to_rfc3339())),
            withdrawn_at: Set(r.withdrawn_at.map(|v| v.to_rfc3339())),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }
}
