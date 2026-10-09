use crate::domain::releases::*;
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgReleaseRepository {
    pool: PgPool,
}
impl PgReleaseRepository {
    pub fn new(pool: PgPool) -> Self {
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
impl ReleaseRepository for PgReleaseRepository {
    async fn create_channel(&self, c: &ReleaseChannel) -> Result<()> {
        sqlx::query("INSERT INTO release_channels (id,product_id,stable_key,name,description,status,display_order,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)")
            .bind(c.id.to_string()).bind(c.product_id.to_string()).bind(&c.stable_key).bind(&c.name).bind(&c.description)
            .bind(c.status.as_str()).bind(c.display_order).bind(c.created_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_channel_by_id(&self, id: Uuid) -> Result<Option<ReleaseChannel>> {
        let row = sqlx::query_as::<_, ChanRow>("SELECT * FROM release_channels WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_channels_by_product(&self, pid: Uuid) -> Result<Vec<ReleaseChannel>> {
        let rows = sqlx::query_as::<_, ChanRow>(
            "SELECT * FROM release_channels WHERE product_id = $1 ORDER BY display_order",
        )
        .bind(pid.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update_channel(&self, c: &ReleaseChannel) -> Result<()> {
        sqlx::query(
            "UPDATE release_channels SET name=$1,description=$2,status=$3,display_order=$4 WHERE id=$5",
        )
        .bind(&c.name)
        .bind(&c.description)
        .bind(c.status.as_str())
        .bind(c.display_order)
        .bind(c.id.to_string())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn create_release(&self, r: &Release) -> Result<()> {
        sqlx::query("INSERT INTO releases (id,product_id,channel_id,version,version_major,version_minor,version_patch,version_pre,status,release_notes,min_upgrade_version,created_at,published_at,withdrawn_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)")
            .bind(r.id.to_string()).bind(r.product_id.to_string()).bind(r.channel_id.to_string())
            .bind(&r.version).bind(r.version_major).bind(r.version_minor).bind(r.version_patch).bind(&r.version_pre)
            .bind(r.status.as_str()).bind(&r.release_notes).bind(&r.min_upgrade_version)
            .bind(r.created_at.to_rfc3339()).bind(r.published_at.map(|v| v.to_rfc3339())).bind(r.withdrawn_at.map(|v| v.to_rfc3339()))
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_release_by_id(&self, id: Uuid) -> Result<Option<Release>> {
        let row = sqlx::query_as::<_, RelRow>("SELECT * FROM releases WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_releases_by_product(&self, pid: Uuid) -> Result<Vec<Release>> {
        let rows = sqlx::query_as::<_, RelRow>("SELECT * FROM releases WHERE product_id = $1 ORDER BY version_major DESC, version_minor DESC, version_patch DESC")
            .bind(pid.to_string()).fetch_all(&self.pool).await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_releases_by_channel(&self, cid: Uuid) -> Result<Vec<Release>> {
        let rows = sqlx::query_as::<_, RelRow>("SELECT * FROM releases WHERE channel_id = $1 ORDER BY version_major DESC, version_minor DESC, version_patch DESC")
            .bind(cid.to_string()).fetch_all(&self.pool).await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn find_latest_release(&self, pid: Uuid, channel_key: &str) -> Result<Option<Release>> {
        let row = sqlx::query_as::<_, RelRow>(
            "SELECT r.* FROM releases r JOIN release_channels c ON r.channel_id = c.id WHERE r.product_id = $1 AND c.stable_key = $2 AND r.status = 'published' ORDER BY r.version_major DESC, r.version_minor DESC, r.version_patch DESC LIMIT 1")
            .bind(pid.to_string()).bind(channel_key).fetch_optional(&self.pool).await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn update_release(&self, r: &Release) -> Result<()> {
        sqlx::query("UPDATE releases SET status=$1,release_notes=$2,min_upgrade_version=$3,published_at=$4,withdrawn_at=$5 WHERE id=$6")
            .bind(r.status.as_str()).bind(&r.release_notes).bind(&r.min_upgrade_version)
            .bind(r.published_at.map(|v| v.to_rfc3339())).bind(r.withdrawn_at.map(|v| v.to_rfc3339()))
            .bind(r.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct ChanRow {
    id: String,
    product_id: String,
    stable_key: String,
    name: String,
    description: Option<String>,
    status: String,
    display_order: i32,
    created_at: String,
}
impl ChanRow {
    fn into_domain(self) -> ReleaseChannel {
        ReleaseChannel {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            status: ChannelStatus::from_str(&self.status).unwrap_or(ChannelStatus::Active),
            display_order: self.display_order,
            created_at: parse_dt(&self.created_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct RelRow {
    id: String,
    product_id: String,
    channel_id: String,
    version: String,
    version_major: i32,
    version_minor: i32,
    version_patch: i32,
    version_pre: Option<String>,
    status: String,
    release_notes: Option<String>,
    min_upgrade_version: Option<String>,
    created_at: String,
    published_at: Option<String>,
    withdrawn_at: Option<String>,
}
impl RelRow {
    fn into_domain(self) -> Release {
        Release {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            channel_id: Uuid::parse_str(&self.channel_id).unwrap(),
            version: self.version,
            version_major: self.version_major,
            version_minor: self.version_minor,
            version_patch: self.version_patch,
            version_pre: self.version_pre,
            status: ReleaseStatus::from_str(&self.status).unwrap_or(ReleaseStatus::Draft),
            release_notes: self.release_notes,
            min_upgrade_version: self.min_upgrade_version,
            created_at: parse_dt(&self.created_at),
            published_at: parse_opt_dt(&self.published_at),
            withdrawn_at: parse_opt_dt(&self.withdrawn_at),
        }
    }
}
