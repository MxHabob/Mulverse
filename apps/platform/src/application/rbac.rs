use chrono::{Duration, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::rbac::*;
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateRoleRequest {
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub application_id: Option<Uuid>,
    pub department_id: Option<Uuid>,
    pub permission_ids: Option<Vec<Uuid>>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateRoleRequest {
    pub name: Option<String>,
    pub slug: Option<String>,
    pub description: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct InviteMemberRequest {
    pub email: String,
    pub role_id: Uuid,
    pub invited_by: Uuid,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct InviteMemberResponse {
    pub invitation: CustomerInvitation,
    pub raw_invite_token: String,
}

pub struct RbacService {
    rbac_repo: Arc<dyn RbacRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl RbacService {
    pub fn new(rbac_repo: Arc<dyn RbacRepository>, audit_repo: Arc<dyn AuditRepository>) -> Self {
        Self {
            rbac_repo,
            audit_repo,
        }
    }

    pub async fn create_role(
        &self,
        customer_id: Option<Uuid>,
        req: CreateRoleRequest,
    ) -> Result<Role> {
        if customer_id.is_some() && req.department_id.is_some() {
            return Err(AppError::validation(
                "A role cannot be scoped to both a customer and a company department",
            ));
        }
        if req.name.trim().is_empty() || req.slug.trim().is_empty() {
            return Err(AppError::validation("Role name and slug cannot be empty"));
        }
        let now = Utc::now();
        let role = Role {
            id: Uuid::new_v4(),
            customer_id: customer_id,
            application_id: req.application_id,
            department_id: req.department_id,
            name: req.name.trim().to_string(),
            slug: req.slug.trim().to_lowercase(),
            description: req.description,
            is_system: customer_id.is_none() && req.department_id.is_none(),
            created_at: now,
            updated_at: now,
        };

        self.rbac_repo.create_role(&role).await?;

        if let Some(perm_ids) = req.permission_ids {
            for perm_id in perm_ids {
                self.rbac_repo
                    .assign_permission_to_role(role.id, perm_id)
                    .await?;
            }
        }

        let mut audit = AuditEvent::new("ROLE_CREATED", "Role", role.id.to_string(), "CREATE")
            .with_details(format!("Created role {}", role.name));
        if let Some(oid) = customer_id {
            audit = audit.with_customer(oid);
        }
        let _ = self.audit_repo.create(&audit).await;

        Ok(role)
    }

    pub async fn list_roles(&self, customer_id: Uuid) -> Result<Vec<Role>> {
        self.rbac_repo.list_roles_by_customer(customer_id).await
    }

    pub async fn list_company_roles(&self) -> Result<Vec<Role>> {
        self.rbac_repo.list_company_roles().await
    }

    pub async fn update_customer_role(
        &self,
        customer_id: Uuid,
        role_id: Uuid,
        req: UpdateRoleRequest,
    ) -> Result<Role> {
        let mut role = self
            .rbac_repo
            .find_role_by_id(role_id)
            .await?
            .ok_or_else(|| AppError::not_found("Role", role_id.to_string()))?;
        if role.is_system || role.customer_id != Some(customer_id) {
            return Err(AppError::forbidden(
                "Only roles belonging to this customer can be updated",
            ));
        }
        if let Some(name) = req.name {
            let name = name.trim();
            if name.is_empty() {
                return Err(AppError::validation("Role name cannot be empty"));
            }
            role.name = name.to_owned();
        }
        if let Some(slug) = req.slug {
            let slug = slug.trim().to_lowercase();
            if slug.is_empty() {
                return Err(AppError::validation("Role slug cannot be empty"));
            }
            role.slug = slug;
        }
        if let Some(description) = req.description {
            role.description =
                (!description.trim().is_empty()).then(|| description.trim().to_owned());
        }
        role.updated_at = Utc::now();
        self.rbac_repo.update_role(&role).await?;

        let audit = AuditEvent::new("ROLE_UPDATED", "Role", role.id.to_string(), "UPDATE")
            .with_customer(customer_id)
            .with_details(format!("Updated role {}", role.name));
        let _ = self.audit_repo.create(&audit).await;
        Ok(role)
    }

    pub async fn delete_customer_role(&self, customer_id: Uuid, role_id: Uuid) -> Result<()> {
        let role = self
            .rbac_repo
            .find_role_by_id(role_id)
            .await?
            .ok_or_else(|| AppError::not_found("Role", role_id.to_string()))?;
        if role.is_system || role.customer_id != Some(customer_id) {
            return Err(AppError::forbidden(
                "Only roles belonging to this customer can be deleted",
            ));
        }
        self.rbac_repo.delete_role(role_id).await?;

        let audit = AuditEvent::new("ROLE_DELETED", "Role", role.id.to_string(), "DELETE")
            .with_customer(customer_id)
            .with_details(format!("Deleted role {}", role.name));
        let _ = self.audit_repo.create(&audit).await;
        Ok(())
    }

    pub async fn list_permissions(&self) -> Result<Vec<Permission>> {
        self.rbac_repo.list_permissions().await
    }

    pub async fn user_can_manage_platform_trials(&self, user_id: Uuid) -> Result<bool> {
        self.rbac_repo
            .user_has_permission(user_id, "rbac", "manage")
            .await
    }

    pub async fn user_can_manage_platform_resource(
        &self,
        user_id: Uuid,
        resource: &str,
        action: &str,
    ) -> Result<bool> {
        self.rbac_repo
            .user_has_permission(user_id, resource, action)
            .await
    }

    pub async fn list_members(&self, customer_id: Uuid) -> Result<Vec<CustomerMembership>> {
        self.rbac_repo.list_members_by_customer(customer_id).await
    }

    pub async fn invite_member(
        &self,
        customer_id: Uuid,
        req: InviteMemberRequest,
    ) -> Result<InviteMemberResponse> {
        let raw_token = format!("inv_{}_{}", Uuid::new_v4(), Uuid::new_v4());
        let token_hash = blake3::hash(raw_token.as_bytes()).to_hex().to_string();
        let now = Utc::now();
        let expires_at = now + Duration::days(7);

        let inv = CustomerInvitation {
            id: Uuid::new_v4(),
            customer_id: customer_id,
            email: req.email.trim().to_lowercase(),
            role_id: req.role_id,
            token_hash,
            invited_by: req.invited_by,
            status: InvitationStatus::Pending,
            expires_at,
            created_at: now,
            accepted_at: None,
        };

        self.rbac_repo.create_invitation(&inv).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_INVITATION_SENT",
            "CustomerInvitation",
            inv.id.to_string(),
            "INVITE",
        )
        .with_customer(customer_id)
        .with_details(format!("Sent invitation to {}", inv.email));
        let _ = self.audit_repo.create(&audit).await;

        Ok(InviteMemberResponse {
            invitation: inv,
            raw_invite_token: raw_token,
        })
    }

    pub async fn accept_invitation(
        &self,
        raw_token: &str,
        user_id: Uuid,
    ) -> Result<CustomerMembership> {
        let token_hash = blake3::hash(raw_token.as_bytes()).to_hex().to_string();
        let mut inv = self
            .rbac_repo
            .find_invitation_by_token_hash(&token_hash)
            .await?
            .ok_or_else(|| {
                AppError::not_found("Invitation", "Invalid or expired invitation token")
            })?;

        if inv.status != InvitationStatus::Pending {
            return Err(AppError::conflict("Invitation is no longer pending"));
        }

        if Utc::now() > inv.expires_at {
            inv.status = InvitationStatus::Expired;
            let _ = self.rbac_repo.update_invitation(&inv).await;
            return Err(AppError::forbidden("Invitation has expired"));
        }

        let now = Utc::now();
        inv.status = InvitationStatus::Accepted;
        inv.accepted_at = Some(now);
        self.rbac_repo.update_invitation(&inv).await?;

        let membership = CustomerMembership {
            id: Uuid::new_v4(),
            customer_id: inv.customer_id,
            user_id,
            employee_id: None,
            status: MembershipStatus::Active,
            joined_at: now,
            invited_by: Some(inv.invited_by),
            created_at: now,
            updated_at: now,
        };

        self.rbac_repo.create_membership(&membership).await?;
        let _ = self
            .rbac_repo
            .assign_role_to_membership(membership.id, inv.role_id)
            .await;

        let audit = AuditEvent::new(
            "ORGANIZATION_MEMBER_JOINED",
            "CustomerMembership",
            membership.id.to_string(),
            "JOIN",
        )
        .with_customer(inv.customer_id)
        .with_details(format!("User {} joined customer", user_id));
        let _ = self.audit_repo.create(&audit).await;

        Ok(membership)
    }
}
