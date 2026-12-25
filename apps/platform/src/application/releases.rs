use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::applications::ApplicationRepository;
use crate::domain::artifacts::{ArtifactRepository, ArtifactStatus, ReleaseArtifact};
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::releases::{
    ChannelStatus, Release, ReleaseChannel, ReleaseRepository, ReleaseStatus,
};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateChannelRequest {
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub display_order: Option<i32>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateReleaseRequest {
    pub channel_id: Uuid,
    pub version: String,
    pub release_notes: Option<String>,
    pub min_upgrade_version: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateArtifactRequest {
    #[serde(default)]
    pub component: String,
    #[serde(default)]
    pub format: String,
    pub platform: String,
    pub architecture: String,
    pub file_name: String,
    pub storage_path: String,
    pub checksum_sha256: String,
    pub signature: Option<String>,
    pub file_size_bytes: i64,
}

#[derive(Debug, Deserialize, utoipa::ToSchema, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct CheckUpdateRequest {
    pub application_key: String,
    pub channel: Option<String>,
    pub current_version: String,
    pub platform: String,
    pub architecture: String,
}

#[derive(Debug)]
pub struct CheckUpdateResponse {
    pub update_available: bool,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<String>,
    pub min_upgrade_version: Option<String>,
    pub artifact: Option<ReleaseArtifact>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct PublicUpdateCheckResponse {
    pub update_available: bool,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<String>,
    pub min_upgrade_version: Option<String>,
    pub artifact: Option<PublicUpdateArtifact>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct PublicUpdateArtifact {
    pub file_name: String,
    pub download_url: String,
    pub checksum_sha256: String,
    pub signature: Option<String>,
    pub file_size_bytes: i64,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct TauriUpdateRequest {
    pub application_key: String,
    pub channel: Option<String>,
    pub current_version: String,
    pub target: String,
    pub arch: String,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct TauriUpdateManifest {
    pub version: String,
    pub notes: Option<String>,
    pub pub_date: Option<String>,
    pub url: String,
    pub signature: String,
}

pub struct ReleaseService {
    release_repo: Arc<dyn ReleaseRepository>,
    artifact_repo: Arc<dyn ArtifactRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl ReleaseService {
    pub fn new(
        release_repo: Arc<dyn ReleaseRepository>,
        artifact_repo: Arc<dyn ArtifactRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            release_repo,
            artifact_repo,
            application_repo,
            audit_repo,
        }
    }

    // ── Semantic Version Parsing ─────────────────────────────────────────────

    fn parse_semver(version: &str) -> Result<(i32, i32, i32, Option<String>)> {
        let v = version.trim().trim_start_matches('v');
        let parts: Vec<&str> = v.splitn(2, '-').collect();
        let pre = if parts.len() > 1 {
            Some(parts[1].to_string())
        } else {
            None
        };

        let nums: Vec<&str> = parts[0].split('.').collect();
        if nums.is_empty() {
            return Err(AppError::validation("Invalid version format"));
        }

        let major = nums[0]
            .parse::<i32>()
            .map_err(|_| AppError::validation("Invalid major version"))?;
        let minor = nums
            .get(1)
            .map(|n| n.parse::<i32>())
            .transpose()
            .map_err(|_| AppError::validation("Invalid minor version"))?
            .unwrap_or(0);
        let patch = nums
            .get(2)
            .map(|n| n.parse::<i32>())
            .transpose()
            .map_err(|_| AppError::validation("Invalid patch version"))?
            .unwrap_or(0);

        Ok((major, minor, patch, pre))
    }

    /// Compare two semver tuples (major, minor, patch). Returns true if v2 > v1.
    fn is_newer_version(v1: (i32, i32, i32), v2: (i32, i32, i32)) -> bool {
        if v2.0 != v1.0 {
            v2.0 > v1.0
        } else if v2.1 != v1.1 {
            v2.1 > v1.1
        } else {
            v2.2 > v1.2
        }
    }

    // ── Channels ─────────────────────────────────────────────────────────────

    pub async fn create_channel(
        &self,
        application_id: Uuid,
        req: CreateChannelRequest,
    ) -> Result<ReleaseChannel> {
        let application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let stable_key = req.stable_key.trim().to_lowercase();
        if stable_key.is_empty() {
            return Err(AppError::validation("Channel stable_key cannot be empty"));
        }

        let existing = self
            .release_repo
            .list_channels_by_application(application_id)
            .await?;
        if existing.iter().any(|c| c.stable_key == stable_key) {
            return Err(AppError::conflict(format!(
                "Channel '{stable_key}' already exists for application '{}'",
                application.name
            )));
        }

        let channel = ReleaseChannel {
            id: Uuid::new_v4(),
            application_id,
            stable_key,
            name: req.name.trim().to_string(),
            description: req.description,
            status: ChannelStatus::Active,
            display_order: req.display_order.unwrap_or(0),
            created_at: Utc::now(),
        };

        self.release_repo.create_channel(&channel).await?;

        let audit = AuditEvent::new(
            "RELEASE_CHANNEL_CREATED",
            "ReleaseChannel",
            channel.id.to_string(),
            "CREATE",
        )
        .with_application(application_id)
        .with_details(format!("Created release channel {}", channel.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(channel)
    }

    pub async fn list_channels(&self, application_id: Uuid) -> Result<Vec<ReleaseChannel>> {
        self.release_repo
            .list_channels_by_application(application_id)
            .await
    }

    // ── Releases ─────────────────────────────────────────────────────────────

    pub async fn create_release(
        &self,
        application_id: Uuid,
        req: CreateReleaseRequest,
    ) -> Result<Release> {
        let _application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let channel = self
            .release_repo
            .find_channel_by_id(req.channel_id)
            .await?
            .ok_or_else(|| AppError::not_found("ReleaseChannel", req.channel_id.to_string()))?;

        if channel.application_id != application_id {
            return Err(AppError::validation(
                "Channel does not belong to specified application",
            ));
        }

        let (major, minor, patch, pre) = Self::parse_semver(&req.version)?;

        let now = Utc::now();
        let release = Release {
            id: Uuid::new_v4(),
            application_id,
            channel_id: channel.id,
            channel_name: None,
            version: req.version.trim().to_string(),
            version_major: major,
            version_minor: minor,
            version_patch: patch,
            version_pre: pre,
            status: ReleaseStatus::Draft,
            release_notes: req.release_notes,
            min_upgrade_version: req.min_upgrade_version,
            created_at: now,
            published_at: None,
            withdrawn_at: None,
        };

        if let Err(error) = self.release_repo.create_release(&release).await {
            return match error {
                AppError::Database(sea_orm::DbErr::Exec(sea_orm::RuntimeErr::SqlxError(
                    database_error,
                ))) if database_error
                    .as_database_error()
                    .is_some_and(|error| error.is_unique_violation()) =>
                {
                    Err(AppError::conflict(format!(
                        "Release version '{}' already exists for this application",
                        release.version
                    )))
                }
                error => Err(error),
            };
        }

        let audit = AuditEvent::new(
            "RELEASE_CREATED",
            "Release",
            release.id.to_string(),
            "CREATE",
        )
        .with_application(application_id)
        .with_details(format!(
            "Created release {} for channel {}",
            release.version, channel.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(release)
    }

    pub async fn publish_release(&self, id: Uuid) -> Result<Release> {
        self.publish_release_with_artifacts(id, None).await
    }

    pub async fn publish_release_with_artifacts(
        &self,
        id: Uuid,
        artifact_ids: Option<&[Uuid]>,
    ) -> Result<Release> {
        let mut release = self
            .release_repo
            .find_release_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Release", id.to_string()))?;
        if release.status == ReleaseStatus::Published {
            return Ok(release);
        }
        if release.status == ReleaseStatus::Withdrawn {
            return Err(AppError::conflict(
                "A withdrawn release cannot be published",
            ));
        }

        if let Some(expected) = artifact_ids {
            use std::collections::HashSet;

            let available: HashSet<_> = self
                .artifact_repo
                .list_by_release(id)
                .await?
                .into_iter()
                .filter(|artifact| artifact.status == ArtifactStatus::Available)
                .map(|artifact| artifact.id)
                .collect();
            let expected: HashSet<_> = expected.iter().copied().collect();
            if expected.is_empty() || !expected.is_subset(&available) {
                return Err(AppError::conflict(
                    "The release is missing required artifacts",
                ));
            }
        }

        let now = Utc::now();
        release.status = ReleaseStatus::Published;
        release.published_at = Some(now);

        self.release_repo.update_release(&release).await?;

        let audit = AuditEvent::new(
            "RELEASE_PUBLISHED",
            "Release",
            release.id.to_string(),
            "PUBLISH",
        )
        .with_application(release.application_id)
        .with_details(format!("Published release {}", release.version));
        let _ = self.audit_repo.create(&audit).await;

        // Enforce latest-3 published releases retention per channel (auto-withdraw older, never delete).
        const MAX_ACTIVE_PUBLISHED_PER_CHANNEL: usize = 3;
        if let Ok(channel_releases) = self
            .release_repo
            .list_releases_by_channel(release.channel_id)
            .await
        {
            let mut published: Vec<Release> = channel_releases
                .into_iter()
                .filter(|r| r.status == ReleaseStatus::Published)
                .collect();
            published.sort_by(|a, b| {
                b.published_at
                    .unwrap_or(b.created_at)
                    .cmp(&a.published_at.unwrap_or(a.created_at))
            });
            for mut old_release in published.into_iter().skip(MAX_ACTIVE_PUBLISHED_PER_CHANNEL) {
                old_release.status = ReleaseStatus::Withdrawn;
                old_release.withdrawn_at = Some(now);
                if self.release_repo.update_release(&old_release).await.is_ok() {
                    let _ = self
                        .audit_repo
                        .create(
                            &AuditEvent::new(
                                "RELEASE_AUTO_WITHDRAWN",
                                "Release",
                                old_release.id.to_string(),
                                "WITHDRAW",
                            )
                            .with_application(old_release.application_id)
                            .with_details(format!(
                                "Auto-withdrawn release {} (exceeded latest 3 published policy)",
                                old_release.version
                            )),
                        )
                        .await;
                }
            }
        }

        Ok(release)
    }

    pub async fn withdraw_release(&self, id: Uuid) -> Result<Release> {
        let mut release = self
            .release_repo
            .find_release_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Release", id.to_string()))?;

        let now = Utc::now();
        release.status = ReleaseStatus::Withdrawn;
        release.withdrawn_at = Some(now);

        self.release_repo.update_release(&release).await?;

        let audit = AuditEvent::new(
            "RELEASE_WITHDRAWN",
            "Release",
            release.id.to_string(),
            "WITHDRAW",
        )
        .with_application(release.application_id)
        .with_details(format!("Withdrew release {}", release.version));
        let _ = self.audit_repo.create(&audit).await;

        Ok(release)
    }

    pub async fn restore_release(&self, id: Uuid) -> Result<Release> {
        let mut release = self.get_release(id).await?;
        if release.status == ReleaseStatus::Published {
            return Ok(release);
        }
        if release.status != ReleaseStatus::Withdrawn {
            return Err(AppError::conflict(
                "Only a withdrawn release can be restored",
            ));
        }

        let has_available_artifact = self
            .artifact_repo
            .list_by_release(id)
            .await?
            .iter()
            .any(|artifact| artifact.status == ArtifactStatus::Available);
        if !has_available_artifact {
            return Err(AppError::conflict(
                "A release needs an available artifact before it can be restored",
            ));
        }

        release.status = ReleaseStatus::Published;
        release.withdrawn_at = None;
        release.published_at.get_or_insert_with(Utc::now);
        self.release_repo.update_release(&release).await?;

        let audit = AuditEvent::new(
            "RELEASE_RESTORED",
            "Release",
            release.id.to_string(),
            "RESTORE",
        )
        .with_application(release.application_id)
        .with_details(format!("Restored release {}", release.version));
        let _ = self.audit_repo.create(&audit).await;

        Ok(release)
    }

    pub async fn get_release(&self, id: Uuid) -> Result<Release> {
        self.release_repo
            .find_release_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Release", id.to_string()))
    }

    pub async fn list_releases_by_application(&self, application_id: Uuid) -> Result<Vec<Release>> {
        self.release_repo
            .list_releases_by_application(application_id)
            .await
    }

    // ── Artifacts ────────────────────────────────────────────────────────────

    pub async fn add_artifact(
        &self,
        release_id: Uuid,
        req: CreateArtifactRequest,
    ) -> Result<ReleaseArtifact> {
        let release = self.get_release(release_id).await?;
        let platform = req.platform.trim().to_lowercase();
        let architecture = req.architecture.trim().to_lowercase();
        let storage_path = validate_release_artifact_url(&req.storage_path)?;
        let checksum_sha256 = validate_checksum_sha256(&req.checksum_sha256)?;
        if req.file_size_bytes <= 0 {
            return Err(AppError::validation(
                "file_size_bytes must be greater than zero",
            ));
        }

        let component = req.component.trim().to_lowercase();
        let format = req.format.trim().to_lowercase();
        let normalized_req = CreateArtifactRequest {
            component: component.clone(),
            format: format.clone(),
            platform: platform.clone(),
            architecture: architecture.clone(),
            file_name: req.file_name.trim().to_owned(),
            storage_path: storage_path.clone(),
            checksum_sha256: checksum_sha256.clone(),
            signature: req.signature.clone(),
            file_size_bytes: req.file_size_bytes,
        };

        if let Some(existing) = self
            .artifact_repo
            .find_by_platform(
                release.id,
                &platform,
                &architecture,
                &component,
                Some(&format),
            )
            .await?
        {
            return Self::reuse_matching_artifact(
                existing,
                &normalized_req,
                &platform,
                &architecture,
            );
        }

        let now = Utc::now();
        let artifact = ReleaseArtifact {
            id: Uuid::new_v4(),
            release_id: release.id,
            component: component.clone(),
            format: format.clone(),
            platform: platform.clone(),
            architecture: architecture.clone(),
            file_name: normalized_req.file_name.clone(),
            storage_path,
            checksum_sha256,
            signature: normalized_req.signature.clone(),
            file_size_bytes: normalized_req.file_size_bytes,
            status: ArtifactStatus::Available,
            created_at: now,
        };

        if let Err(create_error) = self.artifact_repo.create(&artifact).await {
            if let Some(existing) = self
                .artifact_repo
                .find_by_platform(
                    release.id,
                    &platform,
                    &architecture,
                    &component,
                    Some(&format),
                )
                .await?
            {
                return Self::reuse_matching_artifact(
                    existing,
                    &normalized_req,
                    &platform,
                    &architecture,
                );
            }
            return Err(create_error);
        }

        let audit = AuditEvent::new(
            "ARTIFACT_ATTACHED",
            "ReleaseArtifact",
            artifact.id.to_string(),
            "ATTACH",
        )
        .with_application(release.application_id)
        .with_details(format!(
            "Attached artifact {} ({}-{}) to release {}",
            artifact.file_name, artifact.platform, artifact.architecture, release.version
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(artifact)
    }

    fn reuse_matching_artifact(
        existing: ReleaseArtifact,
        req: &CreateArtifactRequest,
        platform: &str,
        architecture: &str,
    ) -> Result<ReleaseArtifact> {
        if existing.file_name == req.file_name
            && existing.platform == platform
            && existing.architecture == architecture
            && existing.component == req.component
            && existing.format == req.format
            && existing.storage_path == req.storage_path
            && existing.checksum_sha256 == req.checksum_sha256
            && existing.signature == req.signature
            && existing.file_size_bytes == req.file_size_bytes
        {
            Ok(existing)
        } else {
            Err(AppError::conflict(format!(
                "Artifact already exists for {platform}-{architecture} with different content"
            )))
        }
    }

    pub async fn get_artifact(&self, id: Uuid) -> Result<ReleaseArtifact> {
        self.artifact_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ReleaseArtifact", id.to_string()))
    }

    pub async fn list_artifacts(&self, release_id: Uuid) -> Result<Vec<ReleaseArtifact>> {
        self.artifact_repo.list_by_release(release_id).await
    }

    // ── Update Check ─────────────────────────────────────────────────────────

    pub async fn check_for_updates(&self, req: CheckUpdateRequest) -> Result<CheckUpdateResponse> {
        let application = self
            .application_repo
            .find_by_stable_key(&req.application_key.to_uppercase())
            .await?
            .ok_or_else(|| AppError::not_found("Application", &req.application_key))?;

        let channel_key = req.channel.as_deref().unwrap_or("stable");
        let latest = self
            .release_repo
            .find_latest_desktop_release(
                application.id,
                channel_key,
                &req.platform.to_lowercase(),
                &req.architecture.to_lowercase(),
            )
            .await?;

        let current_parsed = Self::parse_semver(&req.current_version).ok();

        if let Some(latest_rel) = latest {
            let latest_parsed = (
                latest_rel.version_major,
                latest_rel.version_minor,
                latest_rel.version_patch,
            );

            let has_newer = match current_parsed {
                Some((maj, min, patch, _)) => {
                    Self::is_newer_version((maj, min, patch), latest_parsed)
                }
                None => true,
            };

            if has_newer {
                let platform_lower = req.platform.to_lowercase();
                let arch_lower = req.architecture.to_lowercase();
                let candidate_components: &[(&str, Option<&str>)] = match platform_lower.as_str() {
                    "android" => &[
                        ("apk", None),
                        ("aab", None),
                        ("mobile", None),
                        ("", Some("")),
                    ],
                    "ios" => &[("ipa", None), ("mobile", None), ("", Some(""))],
                    _ => &[("desktop", None), ("", Some(""))],
                };
                let mut artifact = None;
                for (component, fallback) in candidate_components {
                    let found = self
                        .artifact_repo
                        .find_by_platform(
                            latest_rel.id,
                            &platform_lower,
                            &arch_lower,
                            component,
                            *fallback,
                        )
                        .await?;
                    if found
                        .as_ref()
                        .is_some_and(|value| value.status == ArtifactStatus::Available)
                    {
                        artifact = found;
                        break;
                    }
                }
                if let Some(artifact) =
                    artifact.filter(|artifact| artifact.status == ArtifactStatus::Available)
                {
                    return Ok(CheckUpdateResponse {
                        update_available: true,
                        current_version: req.current_version,
                        latest_version: Some(latest_rel.version),
                        release_notes: latest_rel.release_notes,
                        published_at: latest_rel.published_at.map(|dt| dt.to_rfc3339()),
                        min_upgrade_version: latest_rel.min_upgrade_version,
                        artifact: Some(artifact),
                    });
                }
            }
        }

        Ok(CheckUpdateResponse {
            update_available: false,
            current_version: req.current_version,
            latest_version: None,
            release_notes: None,
            published_at: None,
            min_upgrade_version: None,
            artifact: None,
        })
    }
}

fn validate_release_artifact_url(raw: &str) -> Result<String> {
    let trimmed = raw.trim();
    let parsed = url::Url::parse(trimmed).map_err(|_| {
        AppError::validation(
            "storage_path must be a valid HTTPS URL (e.g. https://updates.mulverse.com/...)",
        )
    })?;
    let host = parsed.host_str().unwrap_or_default().to_ascii_lowercase();
    if parsed.scheme() != "https"
        || (host != "updates.mulverse.com"
            && host != "mulverse.com"
            && !host.ends_with(".mulverse.com"))
    {
        return Err(AppError::validation(
            "Release artifact URL must use HTTPS under updates.mulverse.com",
        ));
    }
    Ok(parsed.to_string())
}

fn validate_checksum_sha256(raw: &str) -> Result<String> {
    let normalized = raw.trim().to_ascii_lowercase();
    if normalized.len() != 64 || !normalized.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(AppError::validation(
            "checksum_sha256 must be a 64-character hexadecimal SHA-256 digest",
        ));
    }
    Ok(normalized)
}

#[cfg(test)]
mod tests {
    use super::ReleaseService;
    use crate::application::releases::CreateArtifactRequest;
    use crate::domain::artifacts::{ArtifactStatus, ReleaseArtifact};
    use chrono::Utc;
    use uuid::Uuid;

    #[test]
    fn reuses_identical_artifacts_and_rejects_replacements() {
        let existing = ReleaseArtifact {
            id: Uuid::new_v4(),
            release_id: Uuid::new_v4(),
            component: String::new(),
            format: String::new(),
            platform: "windows".to_string(),
            architecture: "x86_64".to_string(),
            file_name: "Orbis.nsis.zip".to_string(),
            storage_path: "previous-upload".to_string(),
            checksum_sha256: "a".repeat(64),
            signature: Some("signature".to_string()),
            file_size_bytes: 1024,
            status: ArtifactStatus::Available,
            created_at: Utc::now(),
        };
        let matching_request = CreateArtifactRequest {
            component: String::new(),
            format: String::new(),
            platform: "WINDOWS".to_string(),
            architecture: "X86_64".to_string(),
            file_name: existing.file_name.clone(),
            storage_path: existing.storage_path.clone(),
            checksum_sha256: existing.checksum_sha256.clone(),
            signature: existing.signature.clone(),
            file_size_bytes: existing.file_size_bytes,
        };

        let reused = ReleaseService::reuse_matching_artifact(
            existing.clone(),
            &matching_request,
            "windows",
            "x86_64",
        )
        .unwrap();
        assert_eq!(reused.id, existing.id);
        assert_eq!(reused.storage_path, "previous-upload");

        let mut conflicting_request = matching_request;
        conflicting_request.checksum_sha256 = "b".repeat(64);
        assert!(
            ReleaseService::reuse_matching_artifact(
                existing,
                &conflicting_request,
                "windows",
                "x86_64"
            )
            .is_err()
        );
    }
}
