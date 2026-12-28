use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Role {
    pub id: Uuid,
    pub customer_id: Option<Uuid>,
    pub application_id: Option<Uuid>,
    pub department_id: Option<Uuid>,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub is_system: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Permission {
    pub id: Uuid,
    pub resource: String,
    pub action: String,
    pub scope: String,
    pub description: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CustomerMembership {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub user_id: Uuid,
    pub employee_id: Option<Uuid>,
    pub status: MembershipStatus,
    pub joined_at: DateTime<Utc>,
    pub invited_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CustomerInvitation {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub email: String,
    pub role_id: Uuid,
    #[serde(skip_serializing)]
    pub token_hash: String,
    pub invited_by: Uuid,
    pub status: InvitationStatus,
    pub expires_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub accepted_at: Option<DateTime<Utc>>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum MembershipStatus {
    Active,
    Suspended,
    Invited,
}

impl MembershipStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Suspended => "suspended",
            Self::Invited => "invited",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "suspended" => Some(Self::Suspended),
            "invited" => Some(Self::Invited),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum InvitationStatus {
    Pending,
    Accepted,
    Expired,
    Revoked,
}

impl InvitationStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Accepted => "accepted",
            Self::Expired => "expired",
            Self::Revoked => "revoked",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "pending" => Some(Self::Pending),
            "accepted" => Some(Self::Accepted),
            "expired" => Some(Self::Expired),
            "revoked" => Some(Self::Revoked),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait RbacRepository: Send + Sync {
    // Roles
    async fn create_role(&self, role: &Role) -> crate::error::Result<()>;
    async fn update_role(&self, role: &Role) -> crate::error::Result<()>;
    async fn delete_role(&self, id: Uuid) -> crate::error::Result<()>;
    async fn find_role_by_id(&self, id: Uuid) -> crate::error::Result<Option<Role>>;
    async fn list_roles_by_customer(&self, customer_id: Uuid) -> crate::error::Result<Vec<Role>>;
    async fn list_company_roles(&self) -> crate::error::Result<Vec<Role>>;
    async fn list_system_roles(&self) -> crate::error::Result<Vec<Role>>;

    // Permissions
    async fn create_permission(&self, perm: &Permission) -> crate::error::Result<()>;
    async fn delete_permission(&self, id: Uuid) -> crate::error::Result<()>;
    async fn list_permissions(&self) -> crate::error::Result<Vec<Permission>>;
    async fn assign_permission_to_role(
        &self,
        role_id: Uuid,
        permission_id: Uuid,
    ) -> crate::error::Result<()>;
    async fn remove_permission_from_role(
        &self,
        role_id: Uuid,
        permission_id: Uuid,
    ) -> crate::error::Result<()>;
    async fn set_role_permissions(
        &self,
        role_id: Uuid,
        permission_ids: &[Uuid],
    ) -> crate::error::Result<()>;
    async fn list_role_permissions(&self, role_id: Uuid) -> crate::error::Result<Vec<Permission>>;

    // Memberships
    async fn create_membership(&self, m: &CustomerMembership) -> crate::error::Result<()>;
    async fn find_membership(
        &self,
        customer_id: Uuid,
        user_id: Uuid,
    ) -> crate::error::Result<Option<CustomerMembership>>;
    async fn find_membership_by_id(
        &self,
        membership_id: Uuid,
    ) -> crate::error::Result<Option<CustomerMembership>>;
    async fn list_members_by_customer(
        &self,
        customer_id: Uuid,
    ) -> crate::error::Result<Vec<CustomerMembership>>;
    async fn assign_role_to_membership(
        &self,
        membership_id: Uuid,
        role_id: Uuid,
    ) -> crate::error::Result<()>;
    async fn remove_role_from_membership(
        &self,
        membership_id: Uuid,
        role_id: Uuid,
    ) -> crate::error::Result<()>;
    async fn list_membership_roles(&self, membership_id: Uuid) -> crate::error::Result<Vec<Role>>;
    async fn user_has_permission(
        &self,
        user_id: Uuid,
        resource: &str,
        action: &str,
    ) -> crate::error::Result<bool>;

    // Invitations
    async fn create_invitation(&self, inv: &CustomerInvitation) -> crate::error::Result<()>;
    async fn find_invitation_by_id(
        &self,
        invitation_id: Uuid,
    ) -> crate::error::Result<Option<CustomerInvitation>>;
    async fn find_invitation_by_token_hash(
        &self,
        token_hash: &str,
    ) -> crate::error::Result<Option<CustomerInvitation>>;
    async fn list_invitations_by_customer(
        &self,
        customer_id: Uuid,
    ) -> crate::error::Result<Vec<CustomerInvitation>>;
    async fn update_invitation(&self, inv: &CustomerInvitation) -> crate::error::Result<()>;
}
