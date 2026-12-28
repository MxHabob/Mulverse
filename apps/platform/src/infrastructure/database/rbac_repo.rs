use crate::domain::rbac::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    customer_invitations, customer_memberships, membership_roles, permissions, role_permissions,
    roles,
};
use sea_orm::sea_query::OnConflict;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    TransactionTrait,
};
use uuid::Uuid;

pub struct PgRbacRepository {
    db: DatabaseConnection,
}

impl PgRbacRepository {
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

fn role_into_domain(row: roles::Model) -> Role {
    Role {
        id: Uuid::parse_str(&row.id).unwrap(),
        customer_id: row
            .customer_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        application_id: row
            .application_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        department_id: row
            .department_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        name: row.name,
        slug: row.slug,
        description: row.description,
        is_system: row.is_system,
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn permission_into_domain(row: permissions::Model) -> Permission {
    Permission {
        id: Uuid::parse_str(&row.id).unwrap(),
        resource: row.resource,
        action: row.action,
        scope: row.scope,
        description: row.description,
        created_at: parse_dt(&row.created_at),
    }
}

fn membership_into_domain(row: customer_memberships::Model) -> CustomerMembership {
    CustomerMembership {
        id: Uuid::parse_str(&row.id).unwrap(),
        customer_id: Uuid::parse_str(&row.customer_id).unwrap(),
        user_id: Uuid::parse_str(&row.user_id).unwrap(),
        employee_id: row
            .employee_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        status: MembershipStatus::from_str(&row.status).unwrap_or(MembershipStatus::Active),
        joined_at: parse_dt(&row.joined_at),
        invited_by: row
            .invited_by
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn invitation_into_domain(row: customer_invitations::Model) -> CustomerInvitation {
    CustomerInvitation {
        id: Uuid::parse_str(&row.id).unwrap(),
        customer_id: Uuid::parse_str(&row.customer_id).unwrap(),
        email: row.email,
        role_id: Uuid::parse_str(&row.role_id).unwrap(),
        token_hash: row.token_hash,
        invited_by: Uuid::parse_str(&row.invited_by).unwrap(),
        status: InvitationStatus::from_str(&row.status).unwrap_or(InvitationStatus::Pending),
        expires_at: parse_dt(&row.expires_at),
        created_at: parse_dt(&row.created_at),
        accepted_at: parse_opt_dt(&row.accepted_at),
    }
}

#[async_trait::async_trait]
impl RbacRepository for PgRbacRepository {
    async fn create_role(&self, r: &Role) -> Result<()> {
        roles::ActiveModel {
            id: Set(r.id.to_string()),
            customer_id: Set(r.customer_id.map(|v| v.to_string())),
            application_id: Set(r.application_id.map(|v| v.to_string())),
            department_id: Set(r.department_id.map(|v| v.to_string())),
            name: Set(r.name.clone()),
            slug: Set(r.slug.clone()),
            description: Set(r.description.clone()),
            is_system: Set(r.is_system),
            created_at: Set(r.created_at.to_rfc3339()),
            updated_at: Set(r.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn update_role(&self, r: &Role) -> Result<()> {
        roles::ActiveModel {
            id: Set(r.id.to_string()),
            name: Set(r.name.clone()),
            slug: Set(r.slug.clone()),
            description: Set(r.description.clone()),
            updated_at: Set(r.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_role(&self, id: Uuid) -> Result<()> {
        roles::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn find_role_by_id(&self, id: Uuid) -> Result<Option<Role>> {
        Ok(roles::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(role_into_domain))
    }

    async fn list_roles_by_customer(&self, customer_id: Uuid) -> Result<Vec<Role>> {
        let rows = roles::Entity::find()
            .filter(
                roles::Column::CustomerId
                    .eq(customer_id.to_string())
                    .or(roles::Column::IsSystem.eq(true)),
            )
            .order_by_asc(roles::Column::Name)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(role_into_domain).collect())
    }

    async fn list_company_roles(&self) -> Result<Vec<Role>> {
        let rows = roles::Entity::find()
            .filter(roles::Column::DepartmentId.is_not_null())
            .order_by_asc(roles::Column::Name)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(role_into_domain).collect())
    }

    async fn list_system_roles(&self) -> Result<Vec<Role>> {
        let rows = roles::Entity::find()
            .filter(roles::Column::IsSystem.eq(true))
            .order_by_asc(roles::Column::Name)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(role_into_domain).collect())
    }

    async fn create_permission(&self, p: &Permission) -> Result<()> {
        permissions::ActiveModel {
            id: Set(p.id.to_string()),
            resource: Set(p.resource.clone()),
            action: Set(p.action.clone()),
            scope: Set(p.scope.clone()),
            description: Set(p.description.clone()),
            created_at: Set(p.created_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_permission(&self, id: Uuid) -> Result<()> {
        permissions::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_permissions(&self) -> Result<Vec<Permission>> {
        let rows = permissions::Entity::find()
            .order_by_asc(permissions::Column::Resource)
            .order_by_asc(permissions::Column::Action)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(permission_into_domain).collect())
    }

    async fn assign_permission_to_role(&self, role_id: Uuid, permission_id: Uuid) -> Result<()> {
        role_permissions::Entity::insert(role_permissions::ActiveModel {
            role_id: Set(role_id.to_string()),
            permission_id: Set(permission_id.to_string()),
        })
        .on_conflict(
            OnConflict::columns([
                role_permissions::Column::RoleId,
                role_permissions::Column::PermissionId,
            ])
            .do_nothing()
            .to_owned(),
        )
        .exec(&self.db)
        .await?;
        Ok(())
    }

    async fn remove_permission_from_role(&self, role_id: Uuid, permission_id: Uuid) -> Result<()> {
        role_permissions::Entity::delete_many()
            .filter(role_permissions::Column::RoleId.eq(role_id.to_string()))
            .filter(role_permissions::Column::PermissionId.eq(permission_id.to_string()))
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn set_role_permissions(&self, role_id: Uuid, permission_ids: &[Uuid]) -> Result<()> {
        let tx = self.db.begin().await?;
        role_permissions::Entity::delete_many()
            .filter(role_permissions::Column::RoleId.eq(role_id.to_string()))
            .exec(&tx)
            .await?;
        for pid in permission_ids {
            role_permissions::Entity::insert(role_permissions::ActiveModel {
                role_id: Set(role_id.to_string()),
                permission_id: Set(pid.to_string()),
            })
            .on_conflict(
                OnConflict::columns([
                    role_permissions::Column::RoleId,
                    role_permissions::Column::PermissionId,
                ])
                .do_nothing()
                .to_owned(),
            )
            .exec(&tx)
            .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn list_role_permissions(&self, role_id: Uuid) -> Result<Vec<Permission>> {
        let assignments = role_permissions::Entity::find()
            .filter(role_permissions::Column::RoleId.eq(role_id.to_string()))
            .all(&self.db)
            .await?;
        let ids = assignments
            .into_iter()
            .map(|assignment| assignment.permission_id)
            .collect::<Vec<_>>();
        if ids.is_empty() {
            return Ok(Vec::new());
        }
        let rows = permissions::Entity::find()
            .filter(permissions::Column::Id.is_in(ids))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(permission_into_domain).collect())
    }

    async fn create_membership(&self, m: &CustomerMembership) -> Result<()> {
        customer_memberships::ActiveModel {
            id: Set(m.id.to_string()),
            customer_id: Set(m.customer_id.to_string()),
            user_id: Set(m.user_id.to_string()),
            employee_id: Set(m.employee_id.map(|v| v.to_string())),
            status: Set(m.status.as_str().to_owned()),
            joined_at: Set(m.joined_at.to_rfc3339()),
            invited_by: Set(m.invited_by.map(|v| v.to_string())),
            created_at: Set(m.created_at.to_rfc3339()),
            updated_at: Set(m.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_membership(
        &self,
        customer_id: Uuid,
        user_id: Uuid,
    ) -> Result<Option<CustomerMembership>> {
        Ok(customer_memberships::Entity::find()
            .filter(customer_memberships::Column::CustomerId.eq(customer_id.to_string()))
            .filter(customer_memberships::Column::UserId.eq(user_id.to_string()))
            .one(&self.db)
            .await?
            .map(membership_into_domain))
    }

    async fn find_membership_by_id(
        &self,
        membership_id: Uuid,
    ) -> Result<Option<CustomerMembership>> {
        Ok(
            customer_memberships::Entity::find_by_id(membership_id.to_string())
                .one(&self.db)
                .await?
                .map(membership_into_domain),
        )
    }

    async fn list_members_by_customer(&self, customer_id: Uuid) -> Result<Vec<CustomerMembership>> {
        let rows = customer_memberships::Entity::find()
            .filter(customer_memberships::Column::CustomerId.eq(customer_id.to_string()))
            .order_by_desc(customer_memberships::Column::JoinedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(membership_into_domain).collect())
    }

    async fn assign_role_to_membership(&self, membership_id: Uuid, role_id: Uuid) -> Result<()> {
        membership_roles::Entity::insert(membership_roles::ActiveModel {
            membership_id: Set(membership_id.to_string()),
            role_id: Set(role_id.to_string()),
        })
        .on_conflict(
            OnConflict::columns([
                membership_roles::Column::MembershipId,
                membership_roles::Column::RoleId,
            ])
            .do_nothing()
            .to_owned(),
        )
        .exec(&self.db)
        .await?;
        Ok(())
    }

    async fn remove_role_from_membership(&self, membership_id: Uuid, role_id: Uuid) -> Result<()> {
        membership_roles::Entity::delete_many()
            .filter(membership_roles::Column::MembershipId.eq(membership_id.to_string()))
            .filter(membership_roles::Column::RoleId.eq(role_id.to_string()))
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_membership_roles(&self, membership_id: Uuid) -> Result<Vec<Role>> {
        let assignments = membership_roles::Entity::find()
            .filter(membership_roles::Column::MembershipId.eq(membership_id.to_string()))
            .all(&self.db)
            .await?;
        let ids = assignments
            .into_iter()
            .map(|assignment| assignment.role_id)
            .collect::<Vec<_>>();
        if ids.is_empty() {
            return Ok(Vec::new());
        }
        let rows = roles::Entity::find()
            .filter(roles::Column::Id.is_in(ids))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(role_into_domain).collect())
    }

    async fn user_has_permission(
        &self,
        user_id: Uuid,
        resource: &str,
        action: &str,
    ) -> Result<bool> {
        let memberships = customer_memberships::Entity::find()
            .filter(customer_memberships::Column::UserId.eq(user_id.to_string()))
            .filter(customer_memberships::Column::Status.eq("active"))
            .all(&self.db)
            .await?;
        for membership in memberships {
            let roles = membership_roles::Entity::find()
                .filter(membership_roles::Column::MembershipId.eq(membership.id))
                .all(&self.db)
                .await?;
            for assignment in roles {
                let role = match roles::Entity::find_by_id(assignment.role_id)
                    .one(&self.db)
                    .await?
                {
                    Some(role) => role,
                    None => continue,
                };
                if !role.is_system || role.slug != "super_admin" {
                    continue;
                }
                let permission = permissions::Entity::find()
                    .filter(permissions::Column::Resource.eq(resource))
                    .filter(permissions::Column::Action.eq(action))
                    .one(&self.db)
                    .await?;
                let Some(permission) = permission else {
                    continue;
                };
                if role_permissions::Entity::find()
                    .filter(role_permissions::Column::RoleId.eq(role.id))
                    .filter(role_permissions::Column::PermissionId.eq(permission.id))
                    .one(&self.db)
                    .await?
                    .is_some()
                {
                    return Ok(true);
                }
            }
        }
        let employee = crate::infrastructure::database::entities::employees::Entity::find()
            .filter(
                crate::infrastructure::database::entities::employees::Column::UserId
                    .eq(user_id.to_string()),
            )
            .filter(
                crate::infrastructure::database::entities::employees::Column::CustomerId.is_null(),
            )
            .filter(
                crate::infrastructure::database::entities::employees::Column::EmploymentStatus
                    .eq("active"),
            )
            .one(&self.db)
            .await?;
        if let Some(employee) = employee
            && let Some(department_id) = employee.department_id
        {
            let company_roles = roles::Entity::find()
                .filter(roles::Column::DepartmentId.eq(department_id))
                .all(&self.db)
                .await?;
            let permission = permissions::Entity::find()
                .filter(permissions::Column::Resource.eq(resource))
                .filter(permissions::Column::Action.eq(action))
                .one(&self.db)
                .await?;
            if let Some(permission) = permission {
                for role in company_roles {
                    if role_permissions::Entity::find()
                        .filter(role_permissions::Column::RoleId.eq(role.id))
                        .filter(role_permissions::Column::PermissionId.eq(&permission.id))
                        .one(&self.db)
                        .await?
                        .is_some()
                    {
                        return Ok(true);
                    }
                }
            }
        }
        Ok(false)
    }

    async fn create_invitation(&self, inv: &CustomerInvitation) -> Result<()> {
        customer_invitations::ActiveModel {
            id: Set(inv.id.to_string()),
            customer_id: Set(inv.customer_id.to_string()),
            email: Set(inv.email.clone()),
            role_id: Set(inv.role_id.to_string()),
            token_hash: Set(inv.token_hash.clone()),
            invited_by: Set(inv.invited_by.to_string()),
            status: Set(inv.status.as_str().to_owned()),
            expires_at: Set(inv.expires_at.to_rfc3339()),
            created_at: Set(inv.created_at.to_rfc3339()),
            accepted_at: Set(inv.accepted_at.map(|v| v.to_rfc3339())),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_invitation_by_id(
        &self,
        invitation_id: Uuid,
    ) -> Result<Option<CustomerInvitation>> {
        Ok(
            customer_invitations::Entity::find_by_id(invitation_id.to_string())
                .one(&self.db)
                .await?
                .map(invitation_into_domain),
        )
    }

    async fn find_invitation_by_token_hash(
        &self,
        token_hash: &str,
    ) -> Result<Option<CustomerInvitation>> {
        Ok(customer_invitations::Entity::find()
            .filter(customer_invitations::Column::TokenHash.eq(token_hash))
            .one(&self.db)
            .await?
            .map(invitation_into_domain))
    }

    async fn list_invitations_by_customer(
        &self,
        customer_id: Uuid,
    ) -> Result<Vec<CustomerInvitation>> {
        let rows = customer_invitations::Entity::find()
            .filter(customer_invitations::Column::CustomerId.eq(customer_id.to_string()))
            .order_by_desc(customer_invitations::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(invitation_into_domain).collect())
    }

    async fn update_invitation(&self, inv: &CustomerInvitation) -> Result<()> {
        customer_invitations::ActiveModel {
            id: Set(inv.id.to_string()),
            status: Set(inv.status.as_str().to_owned()),
            accepted_at: Set(inv.accepted_at.map(|v| v.to_rfc3339())),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }
}
