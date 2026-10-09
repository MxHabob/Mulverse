use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, sea_query::OnConflict,
};

use super::entities;

async fn insert_if_missing<E>(
    model: E::ActiveModel,
    db: &DatabaseConnection,
) -> Result<(), sea_orm::DbErr>
where
    E: EntityTrait,
    E::ActiveModel: ActiveModelTrait<Entity = E>,
{
    E::insert(model)
        .on_conflict(OnConflict::new().do_nothing().to_owned())
        .exec(db)
        .await?;
    Ok(())
}

pub async fn run(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let now = chrono::Utc::now().to_rfc3339();
    let organization_id = "00000000-0000-0000-0000-000000000002".to_owned();
    let product_id = "11111111-1111-4111-8111-111111111111".to_owned();
    let user_id = "00000000-0000-0000-0000-000000000001".to_owned();
    let role_id = "00000000-0000-0000-0000-000000000006".to_owned();
    let department_id = "70000000-0000-0000-0000-000000000001".to_owned();
    let employee_id = "80000000-0000-0000-0000-000000000001".to_owned();
    let membership_id = "00000000-0000-0000-0000-000000000008".to_owned();

    insert_if_missing::<entities::organizations::Entity>(
        entities::organizations::ActiveModel {
            id: Set(organization_id.clone()),
            name: Set("Mulverse Technologies Inc.".to_owned()),
            slug: Set("mulverse-technologies".to_owned()),
            status: Set("active".to_owned()),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::products::Entity>(
        entities::products::ActiveModel {
            id: Set(product_id.clone()),
            stable_key: Set("ORBIS".to_owned()),
            name: Set("Orbis".to_owned()),
            slug: Set("orbis".to_owned()),
            description: Set(Some("Core product used by the organization.".to_owned())),
            status: Set("active".to_owned()),
            product_type: Set("desktop_application".to_owned()),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::product_organizations::Entity>(
        entities::product_organizations::ActiveModel {
            id: Set("12121212-1212-4212-8212-121212121212".to_owned()),
            product_id: Set(product_id.clone()),
            organization_id: Set(organization_id.clone()),
            status: Set("active".to_owned()),
            environment: Set(Some("production".to_owned())),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::users::Entity>(
        entities::users::ActiveModel {
            id: Set(user_id.clone()),
            email: Set("admin@mulverse.com".to_owned()),
            password_hash: Set(None),
            first_name: Set("Root".to_owned()),
            last_name: Set("Administrator".to_owned()),
            display_name: Set(Some("Root Administrator".to_owned())),
            avatar_url: Set(None),
            phone_number: Set(Some("+966500000001".to_owned())),
            status: Set("active".to_owned()),
            email_verified: Set(true),
            mfa_enabled: Set(false),
            mfa_secret: Set(None),
            locale: Set("en".to_owned()),
            timezone: Set("UTC".to_owned()),
            last_login_at: Set(None),
            last_login_ip: Set(None),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::departments::Entity>(
        entities::departments::ActiveModel {
            id: Set(department_id.clone()),
            organization_id: Set(organization_id.clone()),
            parent_department_id: Set(None),
            name: Set("Platform Administration".to_owned()),
            code: Set("ADMIN".to_owned()),
            description: Set(Some(
                "Primary administrative unit for the organization.".to_owned(),
            )),
            status: Set("active".to_owned()),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::employees::Entity>(
        entities::employees::ActiveModel {
            id: Set(employee_id.clone()),
            organization_id: Set(organization_id.clone()),
            user_id: Set(Some(user_id.clone())),
            department_id: Set(Some(department_id)),
            manager_id: Set(None),
            employee_number: Set("EMP-ADM-001".to_owned()),
            first_name: Set("Root".to_owned()),
            last_name: Set("Administrator".to_owned()),
            job_title: Set("System Administrator".to_owned()),
            work_email: Set("admin@mulverse.com".to_owned()),
            work_phone: Set(Some("+966500000001".to_owned())),
            employment_type: Set("full_time".to_owned()),
            employment_status: Set("active".to_owned()),
            hire_date: Set(now.clone()),
            termination_date: Set(None),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::roles::Entity>(
        entities::roles::ActiveModel {
            id: Set(role_id.clone()),
            organization_id: Set(Some(organization_id.clone())),
            product_id: Set(Some(product_id)),
            name: Set("Super Administrator".to_owned()),
            slug: Set("super_admin".to_owned()),
            description: Set(Some(
                "Full access to the organization and product resources.".to_owned(),
            )),
            is_system: Set(true),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    let permissions = [
        (
            "10000000-0000-0000-0000-000000000001",
            "products",
            "read",
            "View products",
        ),
        (
            "10000000-0000-0000-0000-000000000002",
            "products",
            "write",
            "Manage products",
        ),
        (
            "10000000-0000-0000-0000-000000000003",
            "licenses",
            "read",
            "View licenses",
        ),
        (
            "10000000-0000-0000-0000-000000000004",
            "licenses",
            "write",
            "Issue and revoke licenses",
        ),
        (
            "10000000-0000-0000-0000-000000000005",
            "keys",
            "generate",
            "Generate product keys",
        ),
        (
            "10000000-0000-0000-0000-000000000006",
            "releases",
            "publish",
            "Publish releases",
        ),
        (
            "10000000-0000-0000-0000-000000000007",
            "organization",
            "manage",
            "Manage organization settings",
        ),
        (
            "10000000-0000-0000-0000-000000000008",
            "rbac",
            "manage",
            "Manage roles and permissions",
        ),
        (
            "10000000-0000-0000-0000-000000000009",
            "students",
            "manage",
            "Manage student operations",
        ),
        (
            "10000000-0000-0000-0000-000000000010",
            "analytics",
            "read",
            "Read analytics",
        ),
    ];

    for (id, resource, action, description) in permissions {
        insert_if_missing::<entities::permissions::Entity>(
            entities::permissions::ActiveModel {
                id: Set(id.to_owned()),
                resource: Set(resource.to_owned()),
                action: Set(action.to_owned()),
                scope: Set("organization".to_owned()),
                description: Set(Some(description.to_owned())),
                created_at: Set(now.clone()),
            },
            db,
        )
        .await?;

        insert_if_missing::<entities::role_permissions::Entity>(
            entities::role_permissions::ActiveModel {
                role_id: Set(role_id.clone()),
                permission_id: Set(id.to_owned()),
            },
            db,
        )
        .await?;
    }

    insert_if_missing::<entities::organization_memberships::Entity>(
        entities::organization_memberships::ActiveModel {
            id: Set(membership_id.clone()),
            organization_id: Set(organization_id),
            user_id: Set(user_id),
            employee_id: Set(Some(employee_id)),
            status: Set("active".to_owned()),
            joined_at: Set(now.clone()),
            invited_by: Set(None),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::membership_roles::Entity>(
        entities::membership_roles::ActiveModel {
            membership_id: Set(membership_id),
            role_id: Set(role_id),
        },
        db,
    )
    .await?;

    Ok(())
}
