use sqlx::PgPool;
use uuid::Uuid;

use crate::domain::rbac::*;
use crate::error::Result;

pub struct PgRbacRepository {
    pool: PgPool,
}

impl PgRbacRepository {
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
impl RbacRepository for PgRbacRepository {
    // ── Roles ────────────────────────────────────────────────────────────────

    async fn create_role(&self, r: &Role) -> Result<()> {
        sqlx::query(
            "INSERT INTO roles (id, organization_id, product_id, name, slug, description, is_system, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)"
        )
        .bind(r.id.to_string())
        .bind(r.organization_id.map(|v| v.to_string()))
        .bind(r.product_id.map(|v| v.to_string()))
        .bind(&r.name)
        .bind(&r.slug)
        .bind(&r.description)
        .bind(r.is_system)
        .bind(r.created_at.to_rfc3339())
        .bind(r.updated_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_role_by_id(&self, id: Uuid) -> Result<Option<Role>> {
        let row = sqlx::query_as::<_, RoleRow>("SELECT * FROM roles WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_roles_by_organization(&self, org_id: Uuid) -> Result<Vec<Role>> {
        let rows = sqlx::query_as::<_, RoleRow>(
            "SELECT * FROM roles WHERE organization_id = $1 OR is_system = TRUE ORDER BY name ASC",
        )
        .bind(org_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_system_roles(&self) -> Result<Vec<Role>> {
        let rows = sqlx::query_as::<_, RoleRow>(
            "SELECT * FROM roles WHERE is_system = TRUE ORDER BY name ASC",
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    // ── Permissions ──────────────────────────────────────────────────────────

    async fn create_permission(&self, p: &Permission) -> Result<()> {
        sqlx::query(
            "INSERT INTO permissions (id, resource, action, scope, description, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)",
        )
        .bind(p.id.to_string())
        .bind(&p.resource)
        .bind(&p.action)
        .bind(&p.scope)
        .bind(&p.description)
        .bind(p.created_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn list_permissions(&self) -> Result<Vec<Permission>> {
        let rows =
            sqlx::query_as::<_, PermRow>("SELECT * FROM permissions ORDER BY resource, action ASC")
                .fetch_all(&self.pool)
                .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn assign_permission_to_role(&self, role_id: Uuid, permission_id: Uuid) -> Result<()> {
        sqlx::query(
            "INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        )
        .bind(role_id.to_string())
        .bind(permission_id.to_string())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn list_role_permissions(&self, role_id: Uuid) -> Result<Vec<Permission>> {
        let rows = sqlx::query_as::<_, PermRow>(
            "SELECT p.* FROM permissions p
             INNER JOIN role_permissions rp ON p.id = rp.permission_id
             WHERE rp.role_id = $1",
        )
        .bind(role_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    // ── Memberships ──────────────────────────────────────────────────────────

    async fn create_membership(&self, m: &OrganizationMembership) -> Result<()> {
        sqlx::query(
            "INSERT INTO organization_memberships (id, organization_id, user_id, employee_id, status, joined_at, invited_by, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)"
        )
        .bind(m.id.to_string())
        .bind(m.organization_id.to_string())
        .bind(m.user_id.to_string())
        .bind(m.employee_id.map(|v| v.to_string()))
        .bind(m.status.as_str())
        .bind(m.joined_at.to_rfc3339())
        .bind(m.invited_by.map(|v| v.to_string()))
        .bind(m.created_at.to_rfc3339())
        .bind(m.updated_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_membership(
        &self,
        org_id: Uuid,
        user_id: Uuid,
    ) -> Result<Option<OrganizationMembership>> {
        let row = sqlx::query_as::<_, MemRow>(
            "SELECT * FROM organization_memberships WHERE organization_id = $1 AND user_id = $2",
        )
        .bind(org_id.to_string())
        .bind(user_id.to_string())
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_members_by_organization(
        &self,
        org_id: Uuid,
    ) -> Result<Vec<OrganizationMembership>> {
        let rows = sqlx::query_as::<_, MemRow>(
            "SELECT * FROM organization_memberships WHERE organization_id = $1 ORDER BY joined_at DESC"
        )
        .bind(org_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn assign_role_to_membership(&self, membership_id: Uuid, role_id: Uuid) -> Result<()> {
        sqlx::query(
            "INSERT INTO membership_roles (membership_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        )
        .bind(membership_id.to_string())
        .bind(role_id.to_string())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn list_membership_roles(&self, membership_id: Uuid) -> Result<Vec<Role>> {
        let rows = sqlx::query_as::<_, RoleRow>(
            "SELECT r.* FROM roles r
             INNER JOIN membership_roles mr ON r.id = mr.role_id
             WHERE mr.membership_id = $1",
        )
        .bind(membership_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    // ── Invitations ──────────────────────────────────────────────────────────

    async fn create_invitation(&self, inv: &OrganizationInvitation) -> Result<()> {
        sqlx::query(
            "INSERT INTO organization_invitations (id, organization_id, email, role_id, token_hash, invited_by, status, expires_at, created_at, accepted_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)"
        )
        .bind(inv.id.to_string())
        .bind(inv.organization_id.to_string())
        .bind(&inv.email)
        .bind(inv.role_id.to_string())
        .bind(&inv.token_hash)
        .bind(inv.invited_by.to_string())
        .bind(inv.status.as_str())
        .bind(inv.expires_at.to_rfc3339())
        .bind(inv.created_at.to_rfc3339())
        .bind(inv.accepted_at.map(|v| v.to_rfc3339()))
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_invitation_by_token_hash(
        &self,
        token_hash: &str,
    ) -> Result<Option<OrganizationInvitation>> {
        let row = sqlx::query_as::<_, InvRow>(
            "SELECT * FROM organization_invitations WHERE token_hash = $1",
        )
        .bind(token_hash)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn update_invitation(&self, inv: &OrganizationInvitation) -> Result<()> {
        sqlx::query("UPDATE organization_invitations SET status = $1, accepted_at = $2 WHERE id = $3")
            .bind(inv.status.as_str())
            .bind(inv.accepted_at.map(|v| v.to_rfc3339()))
            .bind(inv.id.to_string())
            .execute(&self.pool)
            .await?;

        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct RoleRow {
    id: String,
    organization_id: Option<String>,
    product_id: Option<String>,
    name: String,
    slug: String,
    description: Option<String>,
    is_system: bool,
    created_at: String,
    updated_at: String,
}

impl RoleRow {
    fn into_domain(self) -> Role {
        Role {
            id: Uuid::parse_str(&self.id).unwrap(),
            organization_id: self
                .organization_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            product_id: self
                .product_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            name: self.name,
            slug: self.slug,
            description: self.description,
            is_system: self.is_system,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct PermRow {
    id: String,
    resource: String,
    action: String,
    scope: String,
    description: Option<String>,
    created_at: String,
}

impl PermRow {
    fn into_domain(self) -> Permission {
        Permission {
            id: Uuid::parse_str(&self.id).unwrap(),
            resource: self.resource,
            action: self.action,
            scope: self.scope,
            description: self.description,
            created_at: parse_dt(&self.created_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct MemRow {
    id: String,
    organization_id: String,
    user_id: String,
    employee_id: Option<String>,
    status: String,
    joined_at: String,
    invited_by: Option<String>,
    created_at: String,
    updated_at: String,
}

impl MemRow {
    fn into_domain(self) -> OrganizationMembership {
        OrganizationMembership {
            id: Uuid::parse_str(&self.id).unwrap(),
            organization_id: Uuid::parse_str(&self.organization_id).unwrap(),
            user_id: Uuid::parse_str(&self.user_id).unwrap(),
            employee_id: self
                .employee_id
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            status: MembershipStatus::from_str(&self.status).unwrap_or(MembershipStatus::Active),
            joined_at: parse_dt(&self.joined_at),
            invited_by: self
                .invited_by
                .as_deref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct InvRow {
    id: String,
    organization_id: String,
    email: String,
    role_id: String,
    token_hash: String,
    invited_by: String,
    status: String,
    expires_at: String,
    created_at: String,
    accepted_at: Option<String>,
}

impl InvRow {
    fn into_domain(self) -> OrganizationInvitation {
        OrganizationInvitation {
            id: Uuid::parse_str(&self.id).unwrap(),
            organization_id: Uuid::parse_str(&self.organization_id).unwrap(),
            email: self.email,
            role_id: Uuid::parse_str(&self.role_id).unwrap(),
            token_hash: self.token_hash,
            invited_by: Uuid::parse_str(&self.invited_by).unwrap(),
            status: InvitationStatus::from_str(&self.status).unwrap_or(InvitationStatus::Pending),
            expires_at: parse_dt(&self.expires_at),
            created_at: parse_dt(&self.created_at),
            accepted_at: parse_opt_dt(&self.accepted_at),
        }
    }
}
