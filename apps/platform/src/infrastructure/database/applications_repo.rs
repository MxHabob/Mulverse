use crate::domain::applications::{
    Application, ApplicationInstanceSummary, ApplicationMetrics, ApplicationRepository,
    ApplicationStatus, ApplicationType,
};
use crate::error::Result;
use crate::infrastructure::database::entities::applications::{ActiveModel, Column, Entity, Model};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, ConnectionTrait, DatabaseBackend, DatabaseConnection,
    EntityTrait, QueryFilter, QueryOrder, Set, Statement,
};
use std::collections::HashMap;
use uuid::Uuid;

pub struct PgApplicationRepository {
    pool: DatabaseConnection,
}

impl PgApplicationRepository {
    pub fn new(pool: DatabaseConnection) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl ApplicationRepository for PgApplicationRepository {
    async fn create(&self, application: &Application) -> Result<()> {
        ActiveModel {
            id: Set(application.id.to_string()),
            stable_key: Set(application.stable_key.clone()),
            name: Set(application.name.clone()),
            slug: Set(application.slug.clone()),
            description: Set(application.description.clone()),
            status: Set(application.status.as_str().to_string()),
            application_type: Set(application.application_type.as_str().to_string()),
            created_at: Set(application.created_at.to_rfc3339()),
            updated_at: Set(application.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Application>> {
        let model = Entity::find()
            .filter(Column::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_stable_key(&self, key: &str) -> Result<Option<Application>> {
        let model = Entity::find()
            .filter(Column::StableKey.eq(key))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Application>> {
        let model = Entity::find()
            .filter(Column::Slug.eq(slug))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn list_all(&self) -> Result<Vec<Application>> {
        let models = Entity::find()
            .order_by_asc(Column::CreatedAt)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn dashboard_metrics(
        &self,
        application_id: Option<Uuid>,
        instance_id: Option<Uuid>,
    ) -> Result<HashMap<Uuid, ApplicationMetrics>> {
        let statement = Statement::from_sql_and_values(
            DatabaseBackend::Postgres,
            "
            WITH metric_rows AS (
                SELECT ac.application_id, 'customers' AS metric, COUNT(*) AS metric_count
                FROM application_customers ac
                WHERE ($1::text IS NULL OR ac.application_id = $1)
                    AND ($2::text IS NULL OR ac.id = $2)
                GROUP BY ac.application_id
                UNION ALL
                SELECT p.application_id, 'plans', COUNT(*)
                FROM application_plans p
                WHERE ($1::text IS NULL OR p.application_id = $1)
                GROUP BY p.application_id
                UNION ALL
                SELECT l.application_id, 'licenses', COUNT(*)
                FROM licenses l
                WHERE ($1::text IS NULL OR l.application_id = $1)
                    AND ($2::text IS NULL OR l.application_customer_id = $2)
                GROUP BY l.application_id
                UNION ALL
                SELECT k.application_id, 'keys', COUNT(*)
                FROM application_keys k
                WHERE ($1::text IS NULL OR k.application_id = $1)
                    AND (
                        $2::text IS NULL
                        OR k.issued_to_customer_id = (
                            SELECT ac.customer_id
                            FROM application_customers ac
                            WHERE ac.id = $2 AND ac.application_id = k.application_id
                        )
                    )
                GROUP BY k.application_id
                UNION ALL
                SELECT r.application_id, 'releases', COUNT(*)
                FROM releases r
                WHERE ($1::text IS NULL OR r.application_id = $1)
                GROUP BY r.application_id
                UNION ALL
                SELECT ac.application_id, 'deployments', COUNT(*)
                FROM application_deployments d
                INNER JOIN application_customers ac ON ac.id = d.application_customer_id
                WHERE ($1::text IS NULL OR ac.application_id = $1)
                    AND ($2::text IS NULL OR ac.id = $2)
                GROUP BY ac.application_id
                UNION ALL
                SELECT l.application_id, 'activations', COUNT(*)
                FROM activations a
                INNER JOIN licenses l ON l.id = a.license_id
                WHERE ($1::text IS NULL OR l.application_id = $1)
                    AND ($2::text IS NULL OR l.application_customer_id = $2)
                GROUP BY l.application_id
                UNION ALL
                SELECT td.application_id, 'trials', COUNT(*)
                FROM trial_devices td
                WHERE td.application_id IS NOT NULL
                    AND ($1::text IS NULL OR td.application_id = $1)
                    AND (
                        $2::text IS NULL
                        OR td.customer_id = (
                            SELECT ac.customer_id
                            FROM application_customers ac
                            WHERE ac.id = $2 AND ac.application_id = td.application_id
                        )
                    )
                GROUP BY td.application_id
            )
            SELECT application_id,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'customers'), 0)::BIGINT AS customers,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'plans'), 0)::BIGINT AS plans,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'licenses'), 0)::BIGINT AS licenses,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'keys'), 0)::BIGINT AS keys,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'releases'), 0)::BIGINT AS releases,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'deployments'), 0)::BIGINT AS deployments,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'activations'), 0)::BIGINT AS activations,
                COALESCE(SUM(metric_count) FILTER (WHERE metric = 'trials'), 0)::BIGINT AS trials
            FROM metric_rows
            GROUP BY application_id
            ",
            [
                application_id.map(|id| id.to_string()).into(),
                instance_id.map(|id| id.to_string()).into(),
            ],
        );
        let rows = self.pool.query_all(statement).await?;
        let mut metrics = HashMap::with_capacity(rows.len());

        for row in rows {
            let id = Uuid::parse_str(&row.try_get::<String>("", "application_id")?)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?;
            metrics.insert(
                id,
                ApplicationMetrics {
                    customers: row.try_get::<i64>("", "customers")?.max(0) as u64,
                    plans: row.try_get::<i64>("", "plans")?.max(0) as u64,
                    licenses: row.try_get::<i64>("", "licenses")?.max(0) as u64,
                    keys: row.try_get::<i64>("", "keys")?.max(0) as u64,
                    releases: row.try_get::<i64>("", "releases")?.max(0) as u64,
                    deployments: row.try_get::<i64>("", "deployments")?.max(0) as u64,
                    activations: row.try_get::<i64>("", "activations")?.max(0) as u64,
                    trials: row.try_get::<i64>("", "trials")?.max(0) as u64,
                },
            );
        }

        Ok(metrics)
    }

    async fn list_application_instances(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<ApplicationInstanceSummary>> {
        let rows = self
            .pool
            .query_all(Statement::from_sql_and_values(
                DatabaseBackend::Postgres,
                "SELECT ac.id, ac.customer_id, c.name AS customer_name, ac.environment, ac.status
                 FROM application_customers ac
                 INNER JOIN customers c ON c.id = ac.customer_id
                 WHERE ac.application_id = $1
                 ORDER BY c.name ASC, ac.environment ASC, ac.created_at ASC",
                [application_id.to_string().into()],
            ))
            .await?;
        rows.into_iter()
            .map(|row| {
                let id = Uuid::parse_str(&row.try_get::<String>("", "id")?)
                    .map_err(|error| crate::error::AppError::internal(error.to_string()))?;
                let customer_id = Uuid::parse_str(&row.try_get::<String>("", "customer_id")?)
                    .map_err(|error| crate::error::AppError::internal(error.to_string()))?;
                Ok(ApplicationInstanceSummary {
                    id,
                    customer_id,
                    customer_name: row.try_get("", "customer_name")?,
                    environment: row.try_get("", "environment")?,
                    status: row.try_get("", "status")?,
                })
            })
            .collect()
    }

    async fn update(&self, application: &Application) -> Result<()> {
        ActiveModel {
            id: Set(application.id.to_string()),
            name: Set(application.name.clone()),
            slug: Set(application.slug.clone()),
            description: Set(application.description.clone()),
            status: Set(application.status.as_str().to_string()),
            application_type: Set(application.application_type.as_str().to_string()),
            updated_at: Set(application.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        Entity::delete_by_id(id.to_string())
            .exec(&self.pool)
            .await
            .map_err(|error| {
                crate::error::AppError::delete_conflict(
                    error,
                    "Application cannot be deleted while related catalog, license, customer, key, or release records exist.",
                )
            })?;
        Ok(())
    }
}

impl Model {
    fn into_domain(self) -> Application {
        Application {
            id: Uuid::parse_str(&self.id).expect("invalid application id"),
            stable_key: self.stable_key,
            name: self.name,
            slug: self.slug,
            description: self.description,
            status: ApplicationStatus::from_str(&self.status).unwrap_or(ApplicationStatus::Active),
            application_type: ApplicationType::from_str(&self.application_type)
                .unwrap_or(ApplicationType::DesktopApplication),
            created_at: chrono::DateTime::parse_from_rfc3339(&self.created_at)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now()),
            updated_at: chrono::DateTime::parse_from_rfc3339(&self.updated_at)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now()),
        }
    }
}
