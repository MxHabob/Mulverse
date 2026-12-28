use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, ColumnTrait, DatabaseConnection, EntityTrait,
    IntoActiveModel, QueryFilter, TryInsert, sea_query::OnConflict,
};

use super::entities;

async fn insert_if_missing<E>(
    model: E::ActiveModel,
    db: &DatabaseConnection,
) -> Result<(), sea_orm::DbErr>
where
    E: EntityTrait,
    E::ActiveModel: ActiveModelTrait<Entity = E>,
    E::Model: IntoActiveModel<E::ActiveModel>,
{
    let _ = TryInsert::from_insert(
        E::insert(model).on_conflict(OnConflict::new().do_nothing().to_owned()),
    )
    .exec_without_returning(db)
    .await?;
    Ok(())
}

pub async fn run(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let now = chrono::Utc::now().to_rfc3339();
    let customer_seed_id = "00000000-0000-0000-0000-000000000002".to_owned();
    let application_seed_id = "11111111-1111-4111-8111-111111111111".to_owned();
    let user_seed_id = "00000000-0000-0000-0000-000000000001".to_owned();
    let role_id = "00000000-0000-0000-0000-000000000006".to_owned();
    let department_id = "70000000-0000-0000-0000-000000000001".to_owned();
    let employee_id = "80000000-0000-0000-0000-000000000001".to_owned();
    let company_department_id = "70000000-0000-0000-0000-000000000002".to_owned();
    let company_employee_id = "80000000-0000-0000-0000-000000000002".to_owned();
    let company_role_id = "00000000-0000-0000-0000-000000000009".to_owned();
    let membership_id = "00000000-0000-0000-0000-000000000008".to_owned();

    insert_if_missing::<entities::customers::Entity>(
        entities::customers::ActiveModel {
            id: Set(customer_seed_id.clone()),
            name: Set("Mulverse Technologies Inc.".to_owned()),
            slug: Set("mulverse-technologies".to_owned()),
            profile_json: Set(None),
            status: Set("active".to_owned()),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    let customer = match entities::customers::Entity::find()
        .filter(entities::customers::Column::Slug.eq("mulverse-technologies"))
        .one(db)
        .await?
    {
        Some(customer) => Some(customer),
        None => {
            entities::customers::Entity::find_by_id(&customer_seed_id)
                .one(db)
                .await?
        }
    };
    let customer_id = customer
        .ok_or_else(|| {
            sea_orm::DbErr::RecordNotFound(
                "Seeded customer mulverse-technologies was not found".to_owned(),
            )
        })?
        .id;

    insert_if_missing::<entities::applications::Entity>(
        entities::applications::ActiveModel {
            id: Set(application_seed_id.clone()),
            stable_key: Set("ORBIS".to_owned()),
            name: Set("Orbis".to_owned()),
            slug: Set("orbis".to_owned()),
            description: Set(Some("Core application used by the customer.".to_owned())),
            status: Set("active".to_owned()),
            application_type: Set("desktop_application".to_owned()),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    let application = match entities::applications::Entity::find()
        .filter(entities::applications::Column::StableKey.eq("ORBIS"))
        .one(db)
        .await?
    {
        Some(application) => Some(application),
        None => {
            entities::applications::Entity::find_by_id(&application_seed_id)
                .one(db)
                .await?
        }
    };
    let application_id = application
        .ok_or_else(|| {
            sea_orm::DbErr::RecordNotFound("Seeded application ORBIS was not found".to_owned())
        })?
        .id;

    seed_orbis_catalog(db, &application_id, &now).await?;

    insert_if_missing::<entities::application_customers::Entity>(
        entities::application_customers::ActiveModel {
            id: Set("12121212-1212-4212-8212-121212121212".to_owned()),
            application_id: Set(application_id.clone()),
            customer_id: Set(customer_id.clone()),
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
            id: Set(user_seed_id.clone()),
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

    let user = match entities::users::Entity::find()
        .filter(entities::users::Column::Email.eq("admin@mulverse.com"))
        .one(db)
        .await?
    {
        Some(user) => Some(user),
        None => {
            entities::users::Entity::find_by_id(&user_seed_id)
                .one(db)
                .await?
        }
    };
    let user_id = user
        .ok_or_else(|| {
            sea_orm::DbErr::RecordNotFound(
                "Seeded administrator admin@mulverse.com was not found".to_owned(),
            )
        })?
        .id;

    insert_if_missing::<entities::departments::Entity>(
        entities::departments::ActiveModel {
            id: Set(department_id.clone()),
            customer_id: Set(Some(customer_id.clone())),
            parent_department_id: Set(None),
            name: Set("Platform Administration".to_owned()),
            code: Set("ADMIN".to_owned()),
            description: Set(Some(
                "Primary administrative unit for the customer.".to_owned(),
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
            customer_id: Set(Some(customer_id.clone())),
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

    insert_if_missing::<entities::departments::Entity>(
        entities::departments::ActiveModel {
            id: Set(company_department_id.clone()),
            customer_id: Set(None),
            parent_department_id: Set(None),
            name: Set("Platform Administration".to_owned()),
            code: Set("PLATFORM-ADMIN".to_owned()),
            description: Set(Some(
                "Internal company team responsible for managing the Mulverse platform.".to_owned(),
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
            id: Set(company_employee_id),
            customer_id: Set(None),
            user_id: Set(Some(user_id.clone())),
            department_id: Set(Some(company_department_id.clone())),
            manager_id: Set(None),
            employee_number: Set("MUL-ADM-001".to_owned()),
            first_name: Set("Root".to_owned()),
            last_name: Set("Administrator".to_owned()),
            job_title: Set("Platform Administrator".to_owned()),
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
            customer_id: Set(Some(customer_id.clone())),
            application_id: Set(Some(application_id.clone())),
            department_id: Set(None),
            name: Set("Super Administrator".to_owned()),
            slug: Set("super_admin".to_owned()),
            description: Set(Some(
                "Full access to the customer and application resources.".to_owned(),
            )),
            is_system: Set(true),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::roles::Entity>(
        entities::roles::ActiveModel {
            id: Set(company_role_id.clone()),
            customer_id: Set(None),
            application_id: Set(None),
            department_id: Set(Some(company_department_id.clone())),
            name: Set("Company Administrator".to_owned()),
            slug: Set("company_admin".to_owned()),
            description: Set(Some(
                "Internal platform administrator assigned through the company department."
                    .to_owned(),
            )),
            is_system: Set(false),
            created_at: Set(now.clone()),
            updated_at: Set(now.clone()),
        },
        db,
    )
    .await?;

    let permissions = [
        (
            "10000000-0000-0000-0000-000000000001",
            "applications",
            "read",
            "View applications",
        ),
        (
            "10000000-0000-0000-0000-000000000002",
            "applications",
            "write",
            "Manage applications",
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
            "Generate application keys",
        ),
        (
            "10000000-0000-0000-0000-000000000006",
            "releases",
            "publish",
            "Publish releases",
        ),
        (
            "10000000-0000-0000-0000-000000000007",
            "customer",
            "manage",
            "Manage customer settings",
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
        (
            "10000000-0000-0000-0000-000000000011",
            "company",
            "manage",
            "Manage company departments, employees, and role assignments",
        ),
    ];

    entities::role_permissions::Entity::delete_many()
        .filter(
            entities::role_permissions::Column::RoleId
                .is_in([role_id.clone(), company_role_id.clone()]),
        )
        .exec(db)
        .await?;

    for (id, resource, action, description) in permissions {
        entities::permissions::Entity::insert(entities::permissions::ActiveModel {
            id: Set(id.to_owned()),
            resource: Set(resource.to_owned()),
            action: Set(action.to_owned()),
            scope: Set(if resource == "company" {
                "platform".to_owned()
            } else {
                "customer".to_owned()
            }),
            description: Set(Some(description.to_owned())),
            created_at: Set(now.clone()),
        })
        .on_conflict(
            OnConflict::column(entities::permissions::Column::Id)
                .update_columns([
                    entities::permissions::Column::Resource,
                    entities::permissions::Column::Action,
                    entities::permissions::Column::Scope,
                    entities::permissions::Column::Description,
                ])
                .to_owned(),
        )
        .exec(db)
        .await?;

        insert_if_missing::<entities::role_permissions::Entity>(
            entities::role_permissions::ActiveModel {
                role_id: Set(role_id.clone()),
                permission_id: Set(id.to_owned()),
            },
            db,
        )
        .await?;
        insert_if_missing::<entities::role_permissions::Entity>(
            entities::role_permissions::ActiveModel {
                role_id: Set(company_role_id.clone()),
                permission_id: Set(id.to_owned()),
            },
            db,
        )
        .await?;
    }

    insert_if_missing::<entities::customer_memberships::Entity>(
        entities::customer_memberships::ActiveModel {
            id: Set(membership_id.clone()),
            customer_id: Set(customer_id.clone()),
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

    insert_if_missing::<entities::department_resources::Entity>(
        entities::department_resources::ActiveModel {
            department_id: Set(company_department_id.clone()),
            resource_type: Set("application".to_owned()),
            resource_id: Set(application_id),
        },
        db,
    )
    .await?;

    insert_if_missing::<entities::department_resources::Entity>(
        entities::department_resources::ActiveModel {
            department_id: Set(company_department_id),
            resource_type: Set("customer".to_owned()),
            resource_id: Set(customer_id),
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

async fn seed_orbis_catalog(
    db: &DatabaseConnection,
    application_id: &str,
    now: &str,
) -> Result<(), sea_orm::DbErr> {
    const EDITION_ID: &str = "40000000-0000-4000-8000-000000000001";
    const ENTITLEMENTS: [(&str, &str, &str); 8] = [
        (
            "20000000-0000-4000-8000-000000000001",
            "students",
            "Student information and academic records.",
        ),
        (
            "20000000-0000-4000-8000-000000000002",
            "ai_grading",
            "Automated grading and AI-assisted assessment.",
        ),
        (
            "20000000-0000-4000-8000-000000000003",
            "multi_branch",
            "Manage multiple campuses or branches.",
        ),
        (
            "20000000-0000-4000-8000-000000000004",
            "offline_sync",
            "Synchronize locally over a LAN without internet access.",
        ),
        (
            "20000000-0000-4000-8000-000000000005",
            "parent_portal",
            "Parent portal and student progress access.",
        ),
        (
            "20000000-0000-4000-8000-000000000006",
            "campus_analytics",
            "Advanced campus analytics and reporting.",
        ),
        (
            "20000000-0000-4000-8000-000000000007",
            "sso",
            "Single sign-on integrations.",
        ),
        (
            "20000000-0000-4000-8000-000000000008",
            "exam_tools",
            "Exam engine, question banks, and scheduling.",
        ),
    ];
    const LIMITS: [(&str, &str, &str, &str); 6] = [
        (
            "30000000-0000-4000-8000-000000000001",
            "students.max",
            "Maximum enrolled students.",
            "students",
        ),
        (
            "30000000-0000-4000-8000-000000000002",
            "staff.max",
            "Maximum staff accounts.",
            "users",
        ),
        (
            "30000000-0000-4000-8000-000000000003",
            "branches.max",
            "Maximum campuses or branches.",
            "branches",
        ),
        (
            "30000000-0000-4000-8000-000000000004",
            "devices.max",
            "Maximum activated devices.",
            "devices",
        ),
        (
            "30000000-0000-4000-8000-000000000005",
            "classes.max",
            "Maximum classes.",
            "classes",
        ),
        (
            "30000000-0000-4000-8000-000000000006",
            "storage_gb.max",
            "Storage quota in gigabytes.",
            "GB",
        ),
    ];
    const PLANS: [(&str, &str, &str, [bool; 8], [Option<i64>; 6]); 5] = [
        (
            "41000000-0000-4000-8000-000000000001",
            "TRIAL",
            "Free Trial",
            [true, true, true, true, true, true, true, true],
            [Some(100), Some(25), None, None, None, None],
        ),
        (
            "41000000-0000-4000-8000-000000000002",
            "STARTER",
            "Starter",
            [true, false, false, true, false, false, false, true],
            [Some(300), Some(30), Some(1), Some(3), Some(30), Some(10)],
        ),
        (
            "41000000-0000-4000-8000-000000000003",
            "GROWTH",
            "Growth",
            [true, false, true, true, true, true, false, true],
            [
                Some(1_500),
                Some(150),
                Some(3),
                Some(10),
                Some(150),
                Some(100),
            ],
        ),
        (
            "41000000-0000-4000-8000-000000000004",
            "PROFESSIONAL",
            "Professional",
            [true, true, true, true, true, true, false, true],
            [
                Some(5_000),
                Some(500),
                Some(10),
                Some(30),
                Some(500),
                Some(500),
            ],
        ),
        (
            "41000000-0000-4000-8000-000000000005",
            "ENTERPRISE",
            "Enterprise",
            [true, true, true, true, true, true, true, true],
            [None; 6],
        ),
    ];

    insert_if_missing::<entities::application_editions::Entity>(
        entities::application_editions::ActiveModel {
            id: Set(EDITION_ID.to_owned()),
            application_id: Set(application_id.to_owned()),
            stable_key: Set("SCHOOL".to_owned()),
            name: Set("School".to_owned()),
            description: Set(Some("Orbis plans for schools and campuses.".to_owned())),
            status: Set("active".to_owned()),
            display_order: Set(0),
            created_at: Set(now.to_owned()),
            updated_at: Set(now.to_owned()),
        },
        db,
    )
    .await?;

    for (id, stable_key, description) in ENTITLEMENTS {
        insert_if_missing::<entities::entitlement_definitions::Entity>(
            entities::entitlement_definitions::ActiveModel {
                id: Set(id.to_owned()),
                application_id: Set(application_id.to_owned()),
                stable_key: Set(stable_key.to_owned()),
                name: Set(stable_key.to_owned()),
                description: Set(Some(description.to_owned())),
                entitlement_type: Set("boolean".to_owned()),
                status: Set("active".to_owned()),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;
    }

    for (id, stable_key, description, unit) in LIMITS {
        insert_if_missing::<entities::limit_definitions::Entity>(
            entities::limit_definitions::ActiveModel {
                id: Set(id.to_owned()),
                application_id: Set(application_id.to_owned()),
                stable_key: Set(stable_key.to_owned()),
                name: Set(stable_key.to_owned()),
                description: Set(Some(description.to_owned())),
                unit: Set(Some(unit.to_owned())),
                status: Set("active".to_owned()),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;
    }

    for (display_order, (id, stable_key, name, features, limits)) in PLANS.into_iter().enumerate() {
        let description = match stable_key {
            "TRIAL" => "30-day evaluation; set license validity to 30 days when issuing.",
            "ENTERPRISE" => "All Orbis features; quotas are agreed per customer.",
            _ => "Orbis school subscription tier.",
        };
        insert_if_missing::<entities::application_plans::Entity>(
            entities::application_plans::ActiveModel {
                id: Set(id.to_owned()),
                application_id: Set(application_id.to_owned()),
                edition_id: Set(EDITION_ID.to_owned()),
                stable_key: Set(stable_key.to_owned()),
                name: Set(name.to_owned()),
                description: Set(Some(description.to_owned())),
                status: Set("active".to_owned()),
                display_order: Set(display_order as i32),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;

        for ((definition_id, _, _), granted) in ENTITLEMENTS.into_iter().zip(features) {
            insert_if_missing::<entities::plan_entitlements::Entity>(
                entities::plan_entitlements::ActiveModel {
                    plan_id: Set(id.to_owned()),
                    entitlement_definition_id: Set(definition_id.to_owned()),
                    granted: Set(granted),
                    value: Set(None),
                },
                db,
            )
            .await?;
        }

        for ((definition_id, _, _, _), max_value) in LIMITS.into_iter().zip(limits) {
            if let Some(max_value) = max_value {
                insert_if_missing::<entities::plan_limits::Entity>(
                    entities::plan_limits::ActiveModel {
                        plan_id: Set(id.to_owned()),
                        limit_definition_id: Set(definition_id.to_owned()),
                        max_value: Set(Some(max_value)),
                    },
                    db,
                )
                .await?;
            }
        }
    }

    seed_editorial_and_corporate(db, &now).await?;

    Ok(())
}

async fn seed_editorial_and_corporate(
    db: &DatabaseConnection,
    now: &str,
) -> Result<(), sea_orm::DbErr> {
    let editorial_dept_id = "70000000-0000-0000-0000-000000000003";
    let talent_dept_id = "70000000-0000-0000-0000-000000000004";
    let engineering_dept_id = "70000000-0000-0000-0000-000000000005";

    for (id, name, code, desc) in [
        (
            editorial_dept_id,
            "Editorial & Media",
            "EDITORIAL",
            "Manages newsroom, product announcements, research publications, and press assets.",
        ),
        (
            talent_dept_id,
            "People & Talent",
            "TALENT",
            "Manages careers, job postings, candidate pipelines, and corporate inquiries.",
        ),
        (
            engineering_dept_id,
            "Core Engineering",
            "ENGINEERING",
            "Builds core distributed systems, AI infrastructure, and multi-product platforms.",
        ),
    ] {
        insert_if_missing::<entities::departments::Entity>(
            entities::departments::ActiveModel {
                id: Set(id.to_owned()),
                customer_id: Set(None),
                parent_department_id: Set(None),
                name: Set(name.to_owned()),
                code: Set(code.to_owned()),
                description: Set(Some(desc.to_owned())),
                status: Set("active".to_owned()),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;
    }

    let extra_permissions = [
        (
            "10000000-0000-0000-0000-000000000012",
            "editorial",
            "read",
            "View editorial drafts, revisions, and media workflows",
        ),
        (
            "10000000-0000-0000-0000-000000000013",
            "editorial",
            "write",
            "Create and edit editorial articles, news, and announcements",
        ),
        (
            "10000000-0000-0000-0000-000000000014",
            "editorial",
            "publish",
            "Review, schedule, publish, and archive editorial content",
        ),
        (
            "10000000-0000-0000-0000-000000000015",
            "media_assets",
            "manage",
            "Manage media library assets and official press kit resources",
        ),
        (
            "10000000-0000-0000-0000-000000000016",
            "careers",
            "manage",
            "Manage job postings and review candidate applications",
        ),
        (
            "10000000-0000-0000-0000-000000000017",
            "inquiries",
            "manage",
            "Triage and respond to corporate, enterprise, and press inquiries",
        ),
    ];

    for (id, resource, action, description) in extra_permissions {
        insert_if_missing::<entities::permissions::Entity>(
            entities::permissions::ActiveModel {
                id: Set(id.to_owned()),
                resource: Set(resource.to_owned()),
                action: Set(action.to_owned()),
                scope: Set("platform".to_owned()),
                description: Set(Some(description.to_owned())),
                created_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;

        // Grant every new platform permission to both root admin roles
        for admin_role_id in [
            "00000000-0000-0000-0000-000000000006",
            "00000000-0000-0000-0000-000000000009",
        ] {
            insert_if_missing::<entities::role_permissions::Entity>(
                entities::role_permissions::ActiveModel {
                    role_id: Set(admin_role_id.to_owned()),
                    permission_id: Set(id.to_owned()),
                },
                db,
            )
            .await?;
        }
    }

    let role_defs = [
        (
            "00000000-0000-0000-0000-000000000010",
            editorial_dept_id,
            "Editor in Chief",
            "editor_in_chief",
            "Full editorial publishing, review, and press kit authority.",
            vec![
                "10000000-0000-0000-0000-000000000012",
                "10000000-0000-0000-0000-000000000013",
                "10000000-0000-0000-0000-000000000014",
                "10000000-0000-0000-0000-000000000015",
            ],
        ),
        (
            "00000000-0000-0000-0000-000000000011",
            editorial_dept_id,
            "Content Writer",
            "content_writer",
            "Drafts and edits articles, engineering posts, and stories.",
            vec![
                "10000000-0000-0000-0000-000000000012",
                "10000000-0000-0000-0000-000000000013",
            ],
        ),
        (
            "00000000-0000-0000-0000-000000000012",
            talent_dept_id,
            "Talent & Communications Lead",
            "talent_lead",
            "Manages careers, candidate pipelines, and corporate inquiries.",
            vec![
                "10000000-0000-0000-0000-000000000016",
                "10000000-0000-0000-0000-000000000017",
            ],
        ),
    ];

    for (role_id, dept_id, name, slug, desc, perm_ids) in role_defs {
        insert_if_missing::<entities::roles::Entity>(
            entities::roles::ActiveModel {
                id: Set(role_id.to_owned()),
                customer_id: Set(None),
                application_id: Set(None),
                department_id: Set(Some(dept_id.to_owned())),
                name: Set(name.to_owned()),
                slug: Set(slug.to_owned()),
                description: Set(Some(desc.to_owned())),
                is_system: Set(false),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;

        for perm_id in perm_ids {
            insert_if_missing::<entities::role_permissions::Entity>(
                entities::role_permissions::ActiveModel {
                    role_id: Set(role_id.to_owned()),
                    permission_id: Set(perm_id.to_owned()),
                },
                db,
            )
            .await?;
        }
    }

    let categories = [
        (
            "c1000000-0000-0000-0000-000000000001",
            "news",
            "News",
            "الأخبار",
            "Official company news and global updates.",
            "أخبار الشركة الرسمية والتحديثات العالمية.",
            1,
        ),
        (
            "c1000000-0000-0000-0000-000000000002",
            "product-announcements",
            "Product Announcements",
            "إعلانات المنتجات",
            "Major releases, capabilities, and ecosystem launches.",
            "الإطلاقات الكبرى والقدرات الجديدة لمنظومة منتجات مالفيرس.",
            2,
        ),
        (
            "c1000000-0000-0000-0000-000000000003",
            "research-innovation",
            "Research & Innovation",
            "الأبحاث والابتكار",
            "Applied AI, distributed systems, and frontier engineering research.",
            "أبحاث الذكاء الاصطناعي التطبيقي والأنظمة الموزعة والابتكار التقني.",
            3,
        ),
        (
            "c1000000-0000-0000-0000-000000000004",
            "engineering",
            "Engineering",
            "الهندسة التقنية",
            "Architecture deep-dives, reliability, and performance.",
            "تعمّق في المعمارية البرمجية، الاعتمادية، وهندسة الأداء.",
            4,
        ),
        (
            "c1000000-0000-0000-0000-000000000005",
            "stories",
            "Stories",
            "قصص وتجارب",
            "Customer impact, field deployments, and builder perspectives.",
            "قصص الأثر الميداني وتجارب الشركاء والمطورين.",
            5,
        ),
        (
            "c1000000-0000-0000-0000-000000000006",
            "events",
            "Events",
            "الفعاليات",
            "Keynotes, summits, developer sessions, and global appearances.",
            "المؤتمرات، القمم التقنية، ولقاءات المطورين.",
            6,
        ),
        (
            "c1000000-0000-0000-0000-000000000007",
            "media-resources",
            "Media Resources",
            "الموارد الإعلامية",
            "Press releases, executive statements, and official brand kits.",
            "البيانات الصحفية والمواد الرسمية للهوية البصرية.",
            7,
        ),
    ];

    for (id, slug, name_en, name_ar, desc_en, desc_ar, sort_order) in categories {
        insert_if_missing::<entities::media_categories::Entity>(
            entities::media_categories::ActiveModel {
                id: Set(id.to_owned()),
                slug: Set(slug.to_owned()),
                name_en: Set(name_en.to_owned()),
                name_ar: Set(name_ar.to_owned()),
                description_en: Set(Some(desc_en.to_owned())),
                description_ar: Set(Some(desc_ar.to_owned())),
                sort_order: Set(sort_order),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;
    }

    // Clean up any legacy non-hex seeded IDs (p1000000-*, t1000000-*, j1000000-*)
    // that previously parsed as nil UUID 00000000-0000-0000-0000-000000000000.
    entities::editorial_post_tags::Entity::delete_many()
        .filter(
            sea_orm::Condition::any()
                .add(entities::editorial_post_tags::Column::PostId.starts_with("p1000000-"))
                .add(entities::editorial_post_tags::Column::TagId.starts_with("t1000000-")),
        )
        .exec(db)
        .await?;
    entities::editorial_posts::Entity::delete_many()
        .filter(entities::editorial_posts::Column::Id.starts_with("p1000000-"))
        .exec(db)
        .await?;
    entities::media_tags::Entity::delete_many()
        .filter(entities::media_tags::Column::Id.starts_with("t1000000-"))
        .exec(db)
        .await?;
    entities::job_postings::Entity::delete_many()
        .filter(entities::job_postings::Column::Id.starts_with("j1000000-"))
        .exec(db)
        .await?;

    let tags = [
        (
            "b1000000-0000-0000-0000-000000000001",
            "ai",
            "AI",
            "الذكاء الاصطناعي",
        ),
        (
            "b1000000-0000-0000-0000-000000000002",
            "infrastructure",
            "Infrastructure",
            "البنية التحتية",
        ),
        (
            "b1000000-0000-0000-0000-000000000003",
            "education",
            "Education",
            "التعليم",
        ),
        (
            "b1000000-0000-0000-0000-000000000004",
            "security",
            "Security",
            "الأمن السيبراني",
        ),
        (
            "b1000000-0000-0000-0000-000000000005",
            "design",
            "Design",
            "التصميم",
        ),
        (
            "b1000000-0000-0000-0000-000000000006",
            "enterprise",
            "Enterprise",
            "المؤسسات",
        ),
    ];

    for (id, slug, name_en, name_ar) in tags {
        insert_if_missing::<entities::media_tags::Entity>(
            entities::media_tags::ActiveModel {
                id: Set(id.to_owned()),
                slug: Set(slug.to_owned()),
                name_en: Set(name_en.to_owned()),
                name_ar: Set(name_ar.to_owned()),
                created_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;
    }

    // Remove any previously seeded static placeholder assets (/brand/* or /fonts/*)
    // so only real assets uploaded to R2 remain in media_assets.
    entities::media_assets::Entity::delete_many()
        .filter(entities::media_assets::Column::Id.is_in([
            "a1000000-0000-0000-0000-000000000001",
            "a1000000-0000-0000-0000-000000000002",
            "a1000000-0000-0000-0000-000000000003",
            "a1000000-0000-0000-0000-000000000004",
        ]))
        .filter(
            sea_orm::Condition::any()
                .add(entities::media_assets::Column::Url.starts_with("/brand/"))
                .add(entities::media_assets::Column::Url.starts_with("/fonts/")),
        )
        .exec(db)
        .await?;

    let seed_posts = [
        (
            "d1000000-0000-0000-0000-000000000001",
            "authen-first-middle-east-dataset-and-sdaia-talks",
            "announcement",
            "c1000000-0000-0000-0000-000000000002",
            true,
            "Authen: Built in 2023 and Welcomed in Early Conversations",
            "أوثن: فكرة بدأت في 2023 ولقيت قبولاً إيجابياً",
            "How we started building Authen's regional dataset in 2023 as a startup, and the encouraging feedback we heard in early conversations.",
            "قصة انطلاق مشروع أوثن كفكرة ناشئة في 2023، والانطباعات الإيجابية التي لمسناها في لقاءاتنا الأولية.",
            r#"When we started working on **Authen** in **2023**, we were a small startup with a practical observation: most tools for checking whether an image, video, or voice clip is real were not built with Arabic or regional content in mind.

## Starting Small in 2023

In **2023**, we put together the **first specialized media authenticity dataset in the Middle East** as a focused starting point. Our goal was never to make big claims—just to build something fast, clear, and honest.

Today, Authen checks images, video, and audio in roughly **11 ms**. When a file is too compressed or unclear to call, it says so openly instead of guessing.

- **Grounded in Regional Content**: Tested on everyday mobile photos, Arabic speech, and real social-media compression.
- **Simple Visual Clues**: Highlights the parts of an image or audio clip that look unusual so reviewers can judge for themselves.
- **Runs Locally**: Designed so teams can test and run it inside their own environment without sending files out.

## Encouraging Early Feedback

In recent conversations—including an encouraging exchange with **Ahmed Al-Owaij**, Deputy Director at **SDAIA**—we were glad to see genuine interest in the idea and practical feedback on what matters most for real-world media verification.

As a startup, those conversations didn't mean formal agreements; rather, they gave us confidence that the problem we're working on is real and worth continuing to improve step by step.

> Good tools earn trust by being honest about what they can and cannot prove."#,
            r#"عندما بدأنا العمل على مشروع **Authen (أوثن)** في **2023**، كنا شركة ناشئة لديها ملاحظة بسيطة: معظم أدوات فحص الصور والفيديو والصوت لم تُصمّم لفهم المحتوى العربي أو طبيعة الاستخدام في منطقتنا.

## بداية عملية في 2023

في **2023**، جمعنا وبنينا **أول داتا ست متخصصة في الشرق الأوسط** كنقطة انطلاق عملية. لم يكن هدفنا إطلاق وعود كبيرة، بل بناء أداة سريعة وواضحة وصادقة في نتائجها.

اليوم يفحص **أوثن** الصور والفيديو والصوت في نحو **11 ملي ثانية**. وإذا كان الملف مضغوطاً لدرجة لا تسمح بالجزم، يوضح لك ذلك بصراحة بدلاً من إعطاء تخمين غير دقيق.

- **مبني على محتوى واقعي**: مختبر على صور الهواتف اليومية، والنطق العربي، وضغط تطبيقات التواصل.
- **توضيح بصري بسيط**: يحدد الجزء المشتبه فيه في الصورة أو المقطع الصوتي حتى يرى المراجع السبب بنفسه.
- **تشغيل محلي**: مصمم ليعمل داخل بيئة المستخدم أو المؤسسة دون الحاجة لإرسال الملفات للخارج.

## انطباعات أولية مشجعة

خلال لقاءاتنا الأخيرة—ومن ضمنها حديث إيجابي مع **الأستاذ أحمد العويج**، نائب المدير في **سدايا**—لمسنا قبولاً جميلاً للفكرة وملاحظات عملية مفيدة حول ما يحتاجه المراجعون فعلياً عند التحقق من المحتوى.

وبصفتنا شركة ناشئة، لم تكن تلك اللقاءات اتفاقيات رسمية، بل خطوات تعارف وحوار أكدت لنا أن الفكرة تلامس حاجة حقيقية وتستحق التطوير المستمر بهدوء وتركيز.

> الأداة الجيدة تكسب ثقتك عندما تكون صريحة في حدودها وواضحة في دليلها."#,
            Some("authen"),
            5,
            Some("https://pub-34784b11b53143ce9d5a3f1488b86679.r2.dev/media/authen-dashboard.png"),
            vec![
                "b1000000-0000-0000-0000-000000000001",
                "b1000000-0000-0000-0000-000000000004",
            ],
        ),
        (
            "d1000000-0000-0000-0000-000000000002",
            "mulverse-at-leap-saudi-arabia",
            "event",
            "c1000000-0000-0000-0000-000000000006",
            false,
            "Mulverse at LEAP: Meeting Visitors from Saudi Arabia, India, and China",
            "مالفيرس في ليب: لقاءات وتجارب حية مع زوار من السعودية والهند والصين",
            "What we shared as a startup at LEAP in Riyadh—live demos of Authen and Orbis, and open conversations with people from Saudi Arabia, India, and China.",
            "تجربتنا كشركة ناشئة في مؤتمر ليب بالرياض، وعرض أوثن وأوربيس أمام زوار ومهتمين من السعودية والهند والصين.",
            r#"As a startup, attending **LEAP** in Riyadh was a great chance for our team at **Mulverse** to step out of our workspace, show what we've been building, and hear direct reactions from people in person.

## What We Showed at Our Booth

- **Live Authen Tests**: Visitors tried checking edited images, video clips, and voice samples right in front of them, seeing how the visual clues appear in milliseconds.
- **Orbis Workflows**: We walked visitors through how Orbis organizes bilingual Arabic and English operations simply and smoothly.
- **Honest Feedback**: More than anything, we listened to questions, edge cases, and suggestions on how to make both products easier to use.

## Meeting People from Saudi Arabia, India, and China

One of the best parts of the event was the variety of people who stopped by to talk. We had friendly, practical conversations with engineers, founders, and visitors from **Saudi Arabia, India, and China**—comparing how teams in different markets think about media authenticity, bilingual tools, and everyday software speed.

There were no formal deals announced—just genuine curiosity, warm reception for the idea, and helpful perspectives that we brought back with us to keep refining our work.

> Nothing beats putting a working product in someone's hands and hearing their honest first impression."#,
            r#"كمشروع ناشئ، كانت مشاركتنا في **مؤتمر ليب (LEAP)** بالرياض فرصة جميلة لفريق **مالفيرس** للخروج من بيئة العمل المغلقة، وعرض ما بنيناه على أرض الواقع، وسماع ردود الفعل المباشرة من الناس.

## ماذا عرضنا للزوار؟

- **تجربة حيّة لمحرك أوثن**: جرّب الزوار بأنفسهم فحص صور معدّلة ومقاطع فيديو وأصوات، وشاهدوا كيف تظهر المؤشرات البصرية خلال أجزاء من الثانية.
- **لمحة عن منظومة أوربيس**: استعرضنا كيف تجمع المنظومة العمل اليومي باللغتين العربية والإنجليزية ببساطة وسرعة.
- **الاستماع للملاحظات**: ركّزنا على سماع الأسئلة والاقتراحات العملية التي تساعدنا على تحسين التجربة بشكل مستمر.

## لقاءات مع زوار من السعودية والهند والصين

كان من أجمل ما في المؤتمر تنوّع الأشخاص الذين توقفوا للحديث معنا؛ حيث التقينا مطورين ومؤسسين ومهتمين بالتقنية من **السعودية والهند والصين**، وتبادلنا معهم الآراء حول تحديات التحقق من الوسائط، وتصميم الأدوات ثنائية اللغة، وما يحتاجه المستخدم اليومي فعلاً.

لم يكن الهدف إعلان شراكات، بل كان قبول الفكرة والتفاعل الصادق من الزوار دافعاً حقيقياً لنا للاستمرار في التطوير بهدوء وإتقان.

> لا شيء يغني عن وضع المنتج أمام المستخدم مباشرة وسماع انطباعه الأول بكل صراحة."#,
            Some("authen"),
            4,
            Some("https://pub-34784b11b53143ce9d5a3f1488b86679.r2.dev/media/leap-riyadh.jpg"),
            vec![
                "b1000000-0000-0000-0000-000000000001",
                "b1000000-0000-0000-0000-000000000006",
            ],
        ),
        (
            "d1000000-0000-0000-0000-000000000003",
            "digital-fingerprinting-media-provenance-research",
            "research",
            "c1000000-0000-0000-0000-000000000003",
            false,
            "How Digital Fingerprinting Spots Edited Media",
            "كيف تكشف البصمة الرقمية تعديل الصور والفيديو؟",
            "How frequency-domain residual traces and calibrated evidence chains uncover generative signatures invisible to the human eye.",
            "كيف تكشف آثار الترددات والضوضاء الدقيقة وسلاسل الأدلة المعايرة عن البصمة الرقمية للمحتوى المولّد.",
            r#"Every camera sensor, microphone, and generative model leaves behind a subtle **digital fingerprint** — microscopic patterns in frequency spectra, spatial noise residuals, and temporal transitions that persist even after social-media recompression.

## Why Pixel-Level Inspection Alone Fails

Modern diffusion and flow-matching generators synthesize natural skin textures, realistic bokeh, and coherent global lighting that easily fool human reviewers and single-backbone classifiers. Moreover, aggressive JPEG/H.264 recompression on messaging apps strips away naive high-frequency artifacts while leaving deeper structural correlations intact.

## Key Research Findings

- **Spatial & Frequency Residuals**: Generative models exhibit telltale spectral artifacts when examined across multi-scale wavelet decompositions and phase-spectrum coherence rather than raw RGB pixels alone.
- **Temporal & Acoustic Continuity**: In video and speech, subtle phase discontinuities, micro-jitter in facial landmarks, and unnatural frame-to-frame spectral transitions reveal synthesis even when visual realism looks flawless.
- **Calibration Under Uncertainty**: Every detector produces an uncertainty interval alongside its attribution score; when compression destroys forensic signal, the engine explicitly abstains instead of issuing a false accusation.
- **Evidence-Centric Reasoning**: Rather than relying on a single opaque score, combining independent forensic signals produces a verifiable evidence chain suitable for editorial, legal, and institutional review.

## From Lab Benchmarks to 11 ms Production Inference

By distilling multi-branch spectral and temporal analyzers into a compact runtime, our research pipeline achieves sub-12 ms latency on standard server GPUs while maintaining calibration across unseen generators.

> A reliable digital fingerprint does not guess — it isolates measurable physical and statistical traces."#,
            r#"يترك كل مستشعر كاميرا أو ميكروفون أو نموذج ذكاء اصطناعي **بصمة رقمية** دقيقة لا تُرى بالعين المجردة — أنماطاً مجهرية في الطيف الترددي والضوضاء المكانية والانتقالات الزمنية تبقى قابلة للقياس حتى بعد إعادة ضغط الملفات عبر منصات التواصل.

## لماذا لا يكفي فحص البكسلات الظاهرية؟

تنتج نماذج التوليد الحديثة تفاصيل جلد طبيعية وإضاءة متماسكة تخدع العين البشرية والمصنفات التقليدية بسهولة. كما أن إعادة الضغط عبر تطبيقات المراسلة والشبكات الاجتماعية تزيل الشوائب السطحية البسيطة، لكنها تترك ارتباطات إحصائية وطيفية أعمق يمكن تتبعها علمياً.

## أبرز نتائج البحث

- **تحليل الترددات والضوضاء المكانية**: تكشف التحويلات الموجية متعددة المقاييس وتحليل الطيف الطوري عن آثار مميزة للمحتوى المولّد لا تظهر في البكسلات الخام.
- **الاستمرارية الزمنية والصوتية**: في الفيديو والصوت، تفضح انقطاعات الطور والاهتزازات الدقيقة في معالم الوجه والانتقالات غير الطبيعية بين الإطارات أي تركيب اصطناعي مهما بلغت واقعيته البصرية.
- **معايرة عدم اليقين**: يحسب المحرك نطاق ثقة صريحاً مع كل نتيجة؛ وعندما يطمس الضغط الشديد الدليل الجنائي، يمتنع النظام عن الجزم بدلاً من إصدار اتهام خاطئ.
- **سلسلة أدلة قابلة للتفسير**: دمج عدة مؤشرات جنائية مستقلة يمنح المحلل دليلاً متماسكاً ومقاساً يصلح للمراجعة التحريرية والقانونية والمؤسسية.

## من المختبر إلى التشغيل الفعلي في 11 ملي ثانية

عبر ضغط وتحسين مسارات التحليل الطيفي والزمني في نواة تشغيل موحدة، يحقق مسارنا البحثي زمن استجابة أقل من 12 ملي ثانية مع الحفاظ على المعايرة أمام النماذج التوليدية الجديدة.

> البصمة الرقمية الموثوقة لا تعتمد على التخمين، بل على استخلاص آثار إحصائية وفيزيائية قابلة للقياس."#,
            Some("authen"),
            8,
            Some(
                "https://pub-34784b11b53143ce9d5a3f1488b86679.r2.dev/media/authen-neural-network.jpg",
            ),
            vec![
                "b1000000-0000-0000-0000-000000000001",
                "b1000000-0000-0000-0000-000000000004",
            ],
        ),
        (
            "d1000000-0000-0000-0000-000000000004",
            "high-density-data-visualization-research",
            "research",
            "c1000000-0000-0000-0000-000000000003",
            false,
            "Making Complex Verification Data Easy to Read",
            "كيف نعرض نتائج التحقق المعقدة بوضوح؟",
            "Translating complex uncertainty distributions, forensic heatmaps, and institutional telemetry into calm, readable visual interfaces.",
            "تحويل توزيعات عدم اليقين والخرائط الحرارية الجنائية والبيانات المؤسسية المعقدة إلى واجهات بصرية واضحة.",
            r#"Data visualization is often treated as decoration, yet in high-stakes environments — from media forensics to institutional operations — visual clarity directly governs human judgment.

## Designing for High-Stakes Decisions

When an analyst inspects a suspect broadcast clip or an administrator reviews real-time operational telemetry across dozens of campuses, cluttered dashboards create cognitive friction and hide critical anomalies. Our visualization architecture prioritizes scannable hierarchy, restrained color semantics, and immediate traceability back to raw evidence.

## Principles of Analytical Visualization

- **Visualizing Uncertainty Honestly**: Showing confidence intervals and inconclusive bands prevents false certainty when inspecting borderline evidence.
- **Decision-Region Heatmaps**: Highlighting the exact facial patches, frame intervals, or spectral bands driving an assessment lets experts verify findings in seconds.
- **High-Density Calm**: Eliminating chart junk, heavy borders, and visual noise ensures critical anomalies stand out immediately in both Arabic (RTL) and English (LTR) interfaces.
- **Bilingual Spatial Symmetry**: Every axis, timeline scrubber, and tooltip mirrors cleanly between RTL and LTR layouts without distorting chronological or numerical reading order.

> Clarity is not the absence of complexity — it is the disciplined presentation of the signals that matter."#,
            r#"غالباً ما يُنظر إلى **تصور البيانات (Data Visualization)** كعنصر جمالي ثانوي، لكنه في البيئات الحساسة — من التحقق الجنائي للوسائط إلى إدارة المؤسسات — يمثّل الأداة المباشرة التي تحدد دقة القرار البشري.

## التصميم للقرارات الحساسة

عندما يفحص محلل مقطعاً إعلامياً مشتبهاً به أو يتابع مدير مؤسسة مؤشرات التشغيل الفورية عبر عشرات الفروع، فإن اللوحات المزدحمة ترفع العبء الذهني وتُخفي الشذوذ الحرج. لذلك تركّز بنيتنا البصرية على التدرج الواضح، والدلالات اللونية المنضبطة، وإمكانية تتبع كل مؤشر إلى مصدره الخام فوراً.

## مبادئ التصور التحليلي لدينا

- **تمثيل عدم اليقين بصدق**: عرض نطاقات الثقة والحالات غير الحاسمة بوضوح يمنع الثقة المفرطة في الحالات الحدّية.
- **خرائط مناطق القرار الحرارية**: إبراز أجزاء الصورة أو المقاطع الزمنية أو النطاقات الصوتية التي استند إليها التقييم يمكّن الخبير من التحقق خلال ثوانٍ.
- **كثافة معلوماتية هادئة**: إزالة الزخرفة والحدود الزائدة يجعل المؤشرات الشاذة واضحة فوراً في الواجهات العربية والإنجليزية على حد سواء.
- **تماثل مكاني ثنائي اللغة**: ينعكس كل محور وشريط زمني وتلميح بدقة بين الاتجاهين العربي والإنجليزي دون تشويه لترتيب القراءة الرقمي أو الزمني.

> الوضوح لا يعني غياب التعقيد، بل يعني تقديم الإشارات الجوهرية بانضباط بصري دقيق."#,
            None,
            7,
            None::<&str>,
            vec![
                "b1000000-0000-0000-0000-000000000005",
                "b1000000-0000-0000-0000-000000000001",
            ],
        ),
        (
            "d1000000-0000-0000-0000-000000000005",
            "mulverse-meridian-brand-identity",
            "announcement",
            "c1000000-0000-0000-0000-000000000007",
            false,
            "Mulverse Meridian: One Clean Look for Arabic and English",
            "Mulverse Meridian: تصميم واحد يجمع العربية والإنجليزية",
            "A closer look at the Mulverse Meridian typeface family, calm color system, and how we keep Arabic and English experiences aligned.",
            "نظرة ودّية على عائلة خطوط Mulverse Meridian، وكيف نبني تجربة بصرية مريحة ومتوازنة عبر كل منتجات مالفيرس.",
            r#"A cohesive technology company expresses the same precision in its typography and visual rhythm as in its core systems. **Mulverse Meridian** is our dedicated bilingual design language built from the ground up for Arabic and Latin scripts.

## Why One Unified Bilingual System Matters

Across enterprise products, marketing surfaces, and research publications, mixing unrelated Arabic and Latin typefaces creates jarring baseline shifts and uneven visual weight. Meridian harmonizes x-height, stroke modulation, and optical spacing so bilingual headlines and technical documentation read as a single coherent voice.

## Identity Foundations

- **Mulverse Meridian Typeface**: Custom Display, Wide, Text, and Arabic weights calibrated for both high-impact headlines and long-form editorial reading.
- **Optical Contrast & Restraint**: Clean monochrome surfaces paired with purposeful accent tokens across dark and daylight environments.
- **Tokenized Universe Architecture**: Shared CSS and JSON design tokens drive web apps, desktop shells, documentation, and brand guidelines from one source of truth.
- **Unified Brand Kit**: Approved marks, wordmarks, and press materials available directly through our Media Center.

> Great design systems disappear behind the clarity of the ideas they carry."#,
            r#"تعبّر الشركة التقنية المتكاملة عن انضباطها في خطوطها وإيقاعها البصري بالقدر نفسه الذي تعبّر عنه في أنظمتها الأساسية. **Mulverse Meridian** هو نظام الهوية والتصميم ثنائي اللغة الذي بنيناه خصيصاً ليتناغم فيه الخط العربي واللاتيني بدقة بصرية عالية.

## لماذا نظام ثنائي اللغة موحّد؟

عندما تجتمع الخطوط العربية واللاتينية غير المتجانسة في المنتجات المؤسسية والمنشورات البحثية، يظهر تفاوت في الارتفاع والوزن البصري يشتت القارئ. يوحّد نظام Meridian النسب البصرية وسماكة الخطوط والمسافات التلقائية لتبدو النصوص العربية والإنجليزية كصوت واحد متماسك.

## ركائز الهوية

- **عائلة خطوط Mulverse Meridian**: أوزان مخصصة للعناوين العريضة والنصوص الطويلة والقراءة التحريرية باللغتين العربية والإنجليزية.
- **تباين مدروس وبساطة مقصودة**: مساحات نظيفة وألوان متزنة تضمن وضوح المحتوى في الوضعين الداكن والفاتح.
- **رموز تصميم موحّدة (Design Tokens)**: بنية رموز مشتركة تغذي تطبيقات الويب وسطح المكتب والوثائق ودليل الهوية من مصدر واحد.
- **مكتبة العلامة التجارية**: شعارات ومواد صحفية معتمدة ومتاحة مباشرةً عبر المركز الإعلامي.

> أنظمة التصميم المتقنة تتوارى خلف وضوح الأفكار التي تحملها."#,
            None,
            6,
            None::<&str>,
            vec![
                "b1000000-0000-0000-0000-000000000005",
                "b1000000-0000-0000-0000-000000000006",
            ],
        ),
    ];

    for (
        id,
        slug,
        post_type,
        category_id,
        featured,
        title_en,
        title_ar,
        excerpt_en,
        excerpt_ar,
        body_en,
        body_ar,
        product_slug,
        reading_time,
        og_image_url,
        tag_ids,
    ) in seed_posts
    {
        entities::editorial_posts::Entity::insert(entities::editorial_posts::ActiveModel {
            id: Set(id.to_owned()),
            slug: Set(slug.to_owned()),
            post_type: Set(post_type.to_owned()),
            category_id: Set(category_id.to_owned()),
            status: Set("published".to_owned()),
            featured: Set(featured),
            title_en: Set(title_en.to_owned()),
            title_ar: Set(title_ar.to_owned()),
            subtitle_en: Set(Some(excerpt_en.to_owned())),
            subtitle_ar: Set(Some(excerpt_ar.to_owned())),
            excerpt_en: Set(Some(excerpt_en.to_owned())),
            excerpt_ar: Set(Some(excerpt_ar.to_owned())),
            body_json_en: Set(body_en.to_owned()),
            body_json_ar: Set(body_ar.to_owned()),
            cover_asset_id: Set(None),
            video_url: Set(None),
            author_employee_id: Set(Some("80000000-0000-0000-0000-000000000002".to_owned())),
            reviewer_employee_id: Set(Some("80000000-0000-0000-0000-000000000002".to_owned())),
            product_slug: Set(product_slug.map(str::to_owned)),
            event_start_at: Set(None),
            event_end_at: Set(None),
            event_location: Set(None),
            seo_title_en: Set(None),
            seo_title_ar: Set(None),
            seo_description_en: Set(None),
            seo_description_ar: Set(None),
            og_image_url: Set(og_image_url.map(str::to_owned)),
            reading_time_minutes: Set(reading_time),
            published_at: Set(Some(now.to_owned())),
            scheduled_at: Set(None),
            created_at: Set(now.to_owned()),
            updated_at: Set(now.to_owned()),
        })
        .on_conflict(
            OnConflict::column(entities::editorial_posts::Column::Id)
                .update_columns([
                    entities::editorial_posts::Column::Slug,
                    entities::editorial_posts::Column::PostType,
                    entities::editorial_posts::Column::CategoryId,
                    entities::editorial_posts::Column::Featured,
                    entities::editorial_posts::Column::TitleEn,
                    entities::editorial_posts::Column::TitleAr,
                    entities::editorial_posts::Column::SubtitleEn,
                    entities::editorial_posts::Column::SubtitleAr,
                    entities::editorial_posts::Column::ExcerptEn,
                    entities::editorial_posts::Column::ExcerptAr,
                    entities::editorial_posts::Column::BodyJsonEn,
                    entities::editorial_posts::Column::BodyJsonAr,
                    entities::editorial_posts::Column::ProductSlug,
                    entities::editorial_posts::Column::OgImageUrl,
                    entities::editorial_posts::Column::ReadingTimeMinutes,
                    entities::editorial_posts::Column::UpdatedAt,
                ])
                .to_owned(),
        )
        .exec(db)
        .await?;

        for tag_id in tag_ids {
            insert_if_missing::<entities::editorial_post_tags::Entity>(
                entities::editorial_post_tags::ActiveModel {
                    post_id: Set(id.to_owned()),
                    tag_id: Set(tag_id.to_owned()),
                },
                db,
            )
            .await?;
        }
    }

    let seed_jobs = [
        (
            "e1000000-0000-0000-0000-000000000001",
            "staff-systems-engineer-rust",
            "Staff Systems Engineer (Rust & Distributed Control Planes)",
            "مهندس أنظمة أول (Rust والأنظمة الموزعة)",
            engineering_dept_id,
            "Riyadh · Hybrid / Global Remote",
            "الرياض · هجين / عن بُعد",
            "Architect high-throughput licensing, identity, and edge-sync services powering MULVERSE products.",
            "تصميم وبناء خدمات التراخيص والهوية والمزامنة الطرفية عالية الأداء لمنظومة منتجات مالفيرس.",
        ),
        (
            "e1000000-0000-0000-0000-000000000002",
            "senior-product-designer-systems",
            "Senior Product Designer (Design Systems & Spatial UI)",
            "مصمم منتجات أول (أنظمة التصميم والواجهات التفاعلية)",
            editorial_dept_id,
            "Riyadh · Hybrid",
            "الرياض · عمل هجين",
            "Shape precision bilingual interfaces across MULVERSE enterprise software and web experiences.",
            "تصميم واجهات دقيقة ثنائية اللغة عبر برمجيات مالفيرس المؤسسية وتجارب الويب.",
        ),
    ];

    for (id, slug, title_en, title_ar, dept_id, loc_en, loc_ar, sum_en, sum_ar) in seed_jobs {
        insert_if_missing::<entities::job_postings::Entity>(
            entities::job_postings::ActiveModel {
                id: Set(id.to_owned()),
                slug: Set(slug.to_owned()),
                title_en: Set(title_en.to_owned()),
                title_ar: Set(title_ar.to_owned()),
                department_id: Set(Some(dept_id.to_owned())),
                location_en: Set(loc_en.to_owned()),
                location_ar: Set(loc_ar.to_owned()),
                employment_type: Set("full_time".to_owned()),
                work_mode: Set("hybrid".to_owned()),
                summary_en: Set(sum_en.to_owned()),
                summary_ar: Set(sum_ar.to_owned()),
                description_json_en: Set(format!(
                    "[{{\"id\":\"j1\",\"type\":\"paragraph\",\"text\":\"{}\"}}]",
                    sum_en
                )),
                description_json_ar: Set(format!(
                    "[{{\"id\":\"j1\",\"type\":\"paragraph\",\"text\":\"{}\"}}]",
                    sum_ar
                )),
                requirements_en: Set(None),
                requirements_ar: Set(None),
                status: Set("open".to_owned()),
                hiring_manager_employee_id: Set(Some(
                    "80000000-0000-0000-0000-000000000002".to_owned(),
                )),
                published_at: Set(Some(now.to_owned())),
                created_at: Set(now.to_owned()),
                updated_at: Set(now.to_owned()),
            },
            db,
        )
        .await?;
    }

    Ok(())
}
