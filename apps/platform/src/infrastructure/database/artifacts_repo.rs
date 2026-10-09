use crate::domain::artifacts::*;
use crate::error::Result;
use sqlx::SqlitePool;
use uuid::Uuid;

pub struct SqliteArtifactRepository {
    pool: SqlitePool,
}
impl SqliteArtifactRepository {
    pub fn new(pool: SqlitePool) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl ArtifactRepository for SqliteArtifactRepository {
    async fn create(&self, a: &ReleaseArtifact) -> Result<()> {
        sqlx::query("INSERT INTO release_artifacts (id,release_id,platform,architecture,file_name,storage_path,checksum_sha256,signature,file_size_bytes,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
            .bind(a.id.to_string()).bind(a.release_id.to_string()).bind(&a.platform).bind(&a.architecture)
            .bind(&a.file_name).bind(&a.storage_path).bind(&a.checksum_sha256).bind(&a.signature)
            .bind(a.file_size_bytes).bind(a.status.as_str()).bind(a.created_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ReleaseArtifact>> {
        let row = sqlx::query_as::<_, ArtRow>("SELECT * FROM release_artifacts WHERE id = ?")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_release(&self, rid: Uuid) -> Result<Vec<ReleaseArtifact>> {
        let rows = sqlx::query_as::<_, ArtRow>(
            "SELECT * FROM release_artifacts WHERE release_id = ? ORDER BY platform, architecture",
        )
        .bind(rid.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn find_by_platform(
        &self,
        rid: Uuid,
        platform: &str,
        arch: &str,
    ) -> Result<Option<ReleaseArtifact>> {
        let row = sqlx::query_as::<_, ArtRow>("SELECT * FROM release_artifacts WHERE release_id = ? AND platform = ? AND architecture = ?")
            .bind(rid.to_string()).bind(platform).bind(arch).fetch_optional(&self.pool).await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn update(&self, a: &ReleaseArtifact) -> Result<()> {
        sqlx::query("UPDATE release_artifacts SET status=?,checksum_sha256=?,signature=?,file_size_bytes=? WHERE id=?")
            .bind(a.status.as_str()).bind(&a.checksum_sha256).bind(&a.signature).bind(a.file_size_bytes).bind(a.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct ArtRow {
    id: String,
    release_id: String,
    platform: String,
    architecture: String,
    file_name: String,
    storage_path: String,
    checksum_sha256: String,
    signature: Option<String>,
    file_size_bytes: i64,
    status: String,
    created_at: String,
}

impl ArtRow {
    fn into_domain(self) -> ReleaseArtifact {
        ReleaseArtifact {
            id: Uuid::parse_str(&self.id).unwrap(),
            release_id: Uuid::parse_str(&self.release_id).unwrap(),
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
