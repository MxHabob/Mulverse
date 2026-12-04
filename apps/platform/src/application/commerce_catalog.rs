use std::collections::{BTreeMap, HashMap, HashSet};
use std::str::FromStr;
use std::sync::Arc;

use chrono::Utc;
use rust_decimal::Decimal;
use uuid::Uuid;

use crate::application::commerce_pricing::{
    CommercePricingEngine, PricingContext, build_validated_rule, normalize_currency_code,
};
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::brand_catalog::{
    CatalogBrandMeta, CatalogRegistryResponse, VERIFIED_BRANDS, VERIFIED_CATEGORIES,
    find_verified_brand, load_storefront_seed_products, suggest_brand_for_offer,
};
use crate::domain::commerce::{
    ActivationMode, AttachSupplierOfferInput, BlockedPackageDiagnostic, CanonicalPackageRecord,
    CanonicalProductRecord, CommerceRepository, CreateCanonicalPackageInput,
    CreateCanonicalProductInput, DurationUnit, FieldProvenance, FieldSourcePolicy, FxRateRecord,
    ImportStorefrontCatalogResult, MapOfferMode, MapOfferToCatalogInput, MapOfferToCatalogResult,
    OfferClassification, OfferMappingCandidateProductDto, OfferMappingSuggestionsDto,
    PackageAttributeDto, PackageSupplierLinkRecord, PackageSupplierLinkRole,
    PriceCalculationBreakdown, PricingImpactComparisonInput, PricingImpactComparisonResult,
    PricingImpactRowDto, ProductSourceModel, PublicStoreCategoryDto, PublicStorePackageDto,
    PublicStoreProductDto, PublishPackageDiffItem, PublishPreviewResult, PublishedSnapshotRecord,
    PublishedStoreCatalogDto, StockKind, SupplierAccountRecord, SupplierOfferRecord,
    SyncCanonicalFieldsResult, UpdateCanonicalPackageInput, UpdateCanonicalProductInput,
    UpdateSupplierLinkInput, WorkspaceLinkedOfferDto, WorkspacePackageDto, WorkspaceProductDto,
};
use crate::error::{AppError, Result};

pub struct CommerceCatalogService {
    commerce_repo: Arc<dyn CommerceRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl CommerceCatalogService {
    pub fn new(
        commerce_repo: Arc<dyn CommerceRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            commerce_repo,
            audit_repo,
        }
    }

    pub fn get_brand_registry(&self) -> CatalogRegistryResponse {
        CatalogRegistryResponse {
            categories: VERIFIED_CATEGORIES.to_vec(),
            brands: VERIFIED_BRANDS.to_vec(),
        }
    }

    pub async fn suggest_brand_for_offer_id(
        &self,
        offer_id: Uuid,
    ) -> Result<Option<&'static CatalogBrandMeta>> {
        let offer = self
            .commerce_repo
            .find_offer_by_id(offer_id)
            .await?
            .ok_or_else(|| AppError::not_found("supplier_offer", offer_id.to_string()))?;
        Ok(suggest_brand_for_offer(
            &offer.name,
            offer.description.as_deref(),
            offer.product_classification,
        ))
    }

    pub async fn list_products(&self) -> Result<Vec<CanonicalProductRecord>> {
        self.commerce_repo.list_canonical_products().await
    }

    /// Idempotently imports all 64 curated Mulverse storefront products without overwriting
    /// existing edits, losing aliases/metadata, or publishing automatically.
    pub async fn import_storefront_catalog(
        &self,
        actor_id: Uuid,
    ) -> Result<ImportStorefrontCatalogResult> {
        let seed_items = load_storefront_seed_products();
        let existing = self.commerce_repo.list_canonical_products().await?;
        let mut occupied_slugs: HashSet<String> = HashSet::new();
        for prod in &existing {
            occupied_slugs.insert(prod.slug.to_ascii_lowercase());
            for alias in &prod.aliases {
                occupied_slugs.insert(alias.to_ascii_lowercase());
            }
        }

        let mut imported_count = 0usize;
        let mut skipped_existing_count = 0usize;
        let now = Utc::now();

        for item in &seed_items {
            let slug_lower = item.slug.to_ascii_lowercase();
            let collides = occupied_slugs.contains(&slug_lower)
                || item
                    .aliases
                    .iter()
                    .any(|a| occupied_slugs.contains(&a.to_ascii_lowercase()));
            if collides {
                skipped_existing_count += 1;
                continue;
            }

            let classification = infer_classification_from_category(&item.category_id);
            let metadata_json = serde_json::to_string(&serde_json::json!({
                "storefront_id": item.id,
                "brand": item.brand,
                "offer_groups": item.offer_groups,
                "search_terms": item.search_terms,
                "imported_from": "mulverse_storefront_catalog",
            }))
            .ok();

            let field_policies = default_product_field_policies(ProductSourceModel::Hybrid);
            let field_provenance = build_mulverse_provenance(&field_policies, actor_id, now);

            let record = CanonicalProductRecord {
                id: Uuid::new_v4(),
                slug: item.slug.clone(),
                brand_slug: Some(item.brand_slug.clone()),
                category_id: item.category_id.clone(),
                product_classification: classification,
                source_model: ProductSourceModel::Hybrid,
                aliases: normalize_aliases(Some(&item.aliases), &item.slug),
                image_url: None,
                name_ar: item.name_ar.clone(),
                name_en: item.name_en.clone(),
                description_ar: item.description_ar.clone(),
                description_en: item.description_en.clone(),
                status: "draft".to_string(),
                is_visible: true,
                featured: item.featured,
                display_order: item.display_order,
                field_policies,
                field_provenance,
                metadata_json,
                created_at: now,
                updated_at: now,
            };

            self.commerce_repo.create_canonical_product(&record).await?;
            occupied_slugs.insert(slug_lower);
            for alias in &record.aliases {
                occupied_slugs.insert(alias.to_ascii_lowercase());
            }
            imported_count += 1;
        }

        self.emit_audit(
            actor_id,
            "commerce.catalog.storefront_imported",
            "commerce_canonical_product",
            "storefront_seed",
            "import",
            Some(
                serde_json::json!({
                    "imported_count": imported_count,
                    "skipped_existing_count": skipped_existing_count,
                    "total_storefront_products": seed_items.len(),
                })
                .to_string(),
            ),
        )
        .await;

        Ok(ImportStorefrontCatalogResult {
            imported_count,
            skipped_existing_count,
            total_storefront_products: seed_items.len(),
        })
    }

    pub async fn create_product(
        &self,
        actor_id: Uuid,
        input: CreateCanonicalProductInput,
    ) -> Result<CanonicalProductRecord> {
        let slug = normalize_slug(&input.slug, "product slug")?;
        let aliases = normalize_aliases(input.aliases.as_deref(), &slug);
        let existing_products = self.commerce_repo.list_canonical_products().await?;
        ensure_unique_product_slug_and_aliases(&existing_products, None, &slug, &aliases)?;

        let category_id = validate_category_id(&input.category_id)?;
        let brand_slug = validate_optional_brand_slug(input.brand_slug.as_deref())?;
        let image_url = validate_optional_image_url(input.image_url.as_deref())?;
        let name_ar = require_non_empty(&input.name_ar, "name_ar")?;
        let name_en = require_non_empty(&input.name_en, "name_en")?;
        let status = validate_catalog_status(input.status.as_deref().unwrap_or("ready"))?;
        let source_model = input.source_model.unwrap_or(ProductSourceModel::Hybrid);
        let classification = input
            .product_classification
            .unwrap_or_else(|| infer_classification_from_category(&category_id));
        if classification == OfferClassification::ExcludedSocialBoost
            || classification == OfferClassification::ExcludedTestItem
        {
            return Err(AppError::validation(
                "Excluded classifications (social_boost/api_test) cannot be added to canonical catalog",
            ));
        }

        let now = Utc::now();
        let mut field_policies = default_product_field_policies(source_model);
        if let Some(custom) = input.field_policies {
            for (k, v) in custom {
                field_policies.insert(k, v);
            }
        }
        let field_provenance = build_mulverse_provenance(&field_policies, actor_id, now);

        let record = CanonicalProductRecord {
            id: Uuid::new_v4(),
            slug,
            brand_slug,
            category_id,
            product_classification: classification,
            source_model,
            aliases,
            image_url,
            name_ar,
            name_en,
            description_ar: input.description_ar.trim().to_string(),
            description_en: input.description_en.trim().to_string(),
            status,
            is_visible: input.is_visible.unwrap_or(true),
            featured: input.featured.unwrap_or(false),
            display_order: input.display_order.unwrap_or(100),
            field_policies,
            field_provenance,
            metadata_json: clean_optional_json(input.metadata_json.as_deref())?,
            created_at: now,
            updated_at: now,
        };

        self.commerce_repo.create_canonical_product(&record).await?;
        self.emit_audit(
            actor_id,
            "commerce.product.created",
            "commerce_canonical_product",
            &record.id.to_string(),
            "create",
            Some(
                serde_json::json!({
                    "slug": record.slug,
                    "category_id": record.category_id,
                    "source_model": record.source_model.as_str(),
                })
                .to_string(),
            ),
        )
        .await;

        Ok(record)
    }

    pub async fn update_product(
        &self,
        actor_id: Uuid,
        id: Uuid,
        input: UpdateCanonicalProductInput,
    ) -> Result<CanonicalProductRecord> {
        let mut product = self
            .commerce_repo
            .find_canonical_product_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("canonical_product", id.to_string()))?;

        let now = Utc::now();
        if let Some(aliases) = input.aliases {
            let normalized = normalize_aliases(Some(&aliases), &product.slug);
            let existing = self.commerce_repo.list_canonical_products().await?;
            ensure_unique_product_slug_and_aliases(&existing, Some(id), &product.slug, &normalized)?;
            product.aliases = normalized;
        }
        if let Some(sm) = input.source_model {
            product.source_model = sm;
        }
        if let Some(img) = input.image_url {
            product.image_url = validate_optional_image_url(Some(&img))?;
        }
        if let Some(brand) = input.brand_slug {
            product.brand_slug = validate_optional_brand_slug(Some(&brand))?;
        }
        if let Some(cat) = input.category_id {
            product.category_id = validate_category_id(&cat)?;
        }
        if let Some(cls) = input.product_classification {
            if cls == OfferClassification::ExcludedSocialBoost
                || cls == OfferClassification::ExcludedTestItem
            {
                return Err(AppError::validation(
                    "Canonical product cannot use excluded classification",
                ));
            }
            // Guard existing linked offers when switching between API proxy and digital/official
            let packages = self.commerce_repo.list_canonical_packages().await?;
            let pkg_ids: HashSet<Uuid> = packages
                .iter()
                .filter(|p| p.canonical_product_id == id)
                .map(|p| p.id)
                .collect();
            if !pkg_ids.is_empty() {
                let links = self.commerce_repo.list_package_supplier_links().await?;
                for link in links
                    .into_iter()
                    .filter(|l| pkg_ids.contains(&l.canonical_package_id))
                {
                    if let Some(offer) = self
                        .commerce_repo
                        .find_offer_by_id(link.supplier_offer_id)
                        .await?
                    {
                        validate_classification_compatibility(cls, offer.product_classification)?;
                    }
                }
            }
            product.product_classification = cls;
        }
        if let Some(name_ar) = input.name_ar {
            product.name_ar = require_non_empty(&name_ar, "name_ar")?;
        }
        if let Some(name_en) = input.name_en {
            product.name_en = require_non_empty(&name_en, "name_en")?;
        }
        if let Some(desc_ar) = input.description_ar {
            product.description_ar = desc_ar.trim().to_string();
        }
        if let Some(desc_en) = input.description_en {
            product.description_en = desc_en.trim().to_string();
        }
        if let Some(status) = input.status {
            product.status = validate_catalog_status(&status)?;
        }
        if let Some(vis) = input.is_visible {
            product.is_visible = vis;
        }
        if let Some(feat) = input.featured {
            product.featured = feat;
        }
        if let Some(order) = input.display_order {
            product.display_order = order;
        }
        if let Some(policies) = input.field_policies {
            for (field, policy) in policies {
                product.field_policies.insert(field.clone(), policy);
                update_provenance_for_policy(
                    &mut product.field_provenance,
                    &field,
                    policy,
                    actor_id,
                    now,
                );
            }
        }
        if let Some(meta) = input.metadata_json {
            product.metadata_json = clean_optional_json(Some(&meta))?;
        }
        product.updated_at = now;

        self.commerce_repo
            .update_canonical_product(&product)
            .await?;
        self.emit_audit(
            actor_id,
            "commerce.product.updated",
            "commerce_canonical_product",
            &product.id.to_string(),
            "update",
            Some(
                serde_json::json!({
                    "slug": product.slug,
                    "status": product.status,
                    "source_model": product.source_model.as_str(),
                })
                .to_string(),
            ),
        )
        .await;

        Ok(product)
    }

    pub async fn delete_product(&self, actor_id: Uuid, id: Uuid) -> Result<()> {
        let existing = self
            .commerce_repo
            .find_canonical_product_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("canonical_product", id.to_string()))?;

        self.commerce_repo.delete_canonical_product(id).await?;
        self.emit_audit(
            actor_id,
            "commerce.product.deleted",
            "commerce_canonical_product",
            &id.to_string(),
            "delete",
            Some(serde_json::json!({ "slug": existing.slug }).to_string()),
        )
        .await;
        Ok(())
    }

    pub async fn create_package(
        &self,
        actor_id: Uuid,
        input: CreateCanonicalPackageInput,
    ) -> Result<CanonicalPackageRecord> {
        let product = self
            .commerce_repo
            .find_canonical_product_by_id(input.canonical_product_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("canonical_product", input.canonical_product_id.to_string())
            })?;

        let slug = normalize_slug(&input.slug, "package slug")?;
        let name_ar = require_non_empty(&input.name_ar, "name_ar")?;
        let name_en = require_non_empty(&input.name_en, "name_en")?;
        let (duration_value, duration_unit) =
            validate_duration_pair(input.duration_value, input.duration_unit)?;
        let warranty_kind = validate_warranty_kind(input.warranty_kind.as_deref().unwrap_or(
            if input.warranty_days.unwrap_or(0) > 0 {
                "full"
            } else {
                "none"
            },
        ))?;
        if let Some(days) = input.warranty_days {
            if days < 0 {
                return Err(AppError::validation("warranty_days cannot be negative"));
            }
        }
        let status = validate_catalog_status(input.status.as_deref().unwrap_or("ready"))?;
        let credit_currency = input
            .credit_currency
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(normalize_currency_code)
            .transpose()?;
        let credit_amount = input
            .credit_amount
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(|v| {
                let d = Decimal::from_str(v).map_err(|_| {
                    AppError::validation("credit_amount must be a valid decimal number")
                })?;
                if d <= Decimal::ZERO {
                    return Err(AppError::validation(
                        "credit_amount must be greater than zero",
                    ));
                }
                Ok(d.normalize().to_string())
            })
            .transpose()?;

        let min_quantity = input.min_quantity.unwrap_or(1);
        if min_quantity < 1 {
            return Err(AppError::validation("min_quantity must be at least 1"));
        }
        if let Some(max_q) = input.max_quantity {
            if max_q < min_quantity {
                return Err(AppError::validation("max_quantity must be >= min_quantity"));
            }
        }
        if let Some(manual_qty) = input.manual_stock_quantity {
            if manual_qty < 0 {
                return Err(AppError::validation("manual_stock_quantity cannot be negative"));
            }
        }

        let effective_model = input.source_model.unwrap_or(product.source_model);
        let now = Utc::now();
        let mut field_policies = default_package_field_policies(effective_model);
        if let Some(custom) = input.field_policies {
            for (k, v) in custom {
                field_policies.insert(k, v);
            }
        }
        let field_provenance = build_mulverse_provenance(&field_policies, actor_id, now);
        let attributes = validate_package_attributes(input.attributes.unwrap_or_default())?;

        let record = CanonicalPackageRecord {
            id: Uuid::new_v4(),
            canonical_product_id: input.canonical_product_id,
            slug,
            name_ar,
            name_en,
            description_ar: clean_optional_text(input.description_ar),
            description_en: clean_optional_text(input.description_en),
            duration_value,
            duration_unit,
            warranty_kind,
            warranty_days: input.warranty_days,
            warranty_label_ar: clean_optional_text(input.warranty_label_ar),
            warranty_label_en: clean_optional_text(input.warranty_label_en),
            activation_mode: input.activation_mode,
            credit_amount,
            credit_currency,
            source_model: input.source_model,
            account_type: clean_optional_text(input.account_type),
            delivery_mode: clean_optional_text(input.delivery_mode),
            reliability_note_ar: clean_optional_text(input.reliability_note_ar),
            reliability_note_en: clean_optional_text(input.reliability_note_en),
            manual_stock_kind: input.manual_stock_kind,
            manual_stock_quantity: input.manual_stock_quantity,
            min_quantity,
            max_quantity: input.max_quantity,
            attributes,
            field_policies,
            field_provenance,
            last_synced_from_offer_id: None,
            last_synced_at: None,
            sync_status: if effective_model == ProductSourceModel::Manual {
                "manual".to_string()
            } else {
                "pending".to_string()
            },
            is_visible: input.is_visible.unwrap_or(true),
            status,
            featured: input.featured.unwrap_or(false),
            display_order: input.display_order.unwrap_or(100),
            created_at: now,
            updated_at: now,
        };

        self.commerce_repo.create_canonical_package(&record).await?;
        self.emit_audit(
            actor_id,
            "commerce.package.created",
            "commerce_canonical_package",
            &record.id.to_string(),
            "create",
            Some(
                serde_json::json!({
                    "product_id": record.canonical_product_id,
                    "slug": record.slug,
                })
                .to_string(),
            ),
        )
        .await;

        Ok(record)
    }

    pub async fn update_package(
        &self,
        actor_id: Uuid,
        id: Uuid,
        input: UpdateCanonicalPackageInput,
    ) -> Result<CanonicalPackageRecord> {
        let mut pkg = self
            .commerce_repo
            .find_canonical_package_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("canonical_package", id.to_string()))?;

        let now = Utc::now();
        let lock_edited = input.lock_edited_fields.unwrap_or(false);
        let mut edited_fields: Vec<&'static str> = Vec::new();

        if let Some(name_ar) = input.name_ar {
            pkg.name_ar = require_non_empty(&name_ar, "name_ar")?;
            edited_fields.push("name_ar");
        }
        if let Some(name_en) = input.name_en {
            pkg.name_en = require_non_empty(&name_en, "name_en")?;
            edited_fields.push("name_en");
        }
        if let Some(desc_ar) = input.description_ar {
            pkg.description_ar = clean_optional_text(Some(desc_ar));
            edited_fields.push("description_ar");
        }
        if let Some(desc_en) = input.description_en {
            pkg.description_en = clean_optional_text(Some(desc_en));
            edited_fields.push("description_en");
        }
        if input.duration_value.is_some() || input.duration_unit.is_some() {
            let next_val = input.duration_value.or(pkg.duration_value);
            let next_unit = input.duration_unit.or(pkg.duration_unit);
            let (v, u) = validate_duration_pair(next_val, next_unit)?;
            pkg.duration_value = v;
            pkg.duration_unit = u;
            edited_fields.push("duration");
        }
        if let Some(wk) = input.warranty_kind {
            pkg.warranty_kind = validate_warranty_kind(&wk)?;
            edited_fields.push("warranty");
        }
        if let Some(wd) = input.warranty_days {
            if wd < 0 {
                return Err(AppError::validation("warranty_days cannot be negative"));
            }
            pkg.warranty_days = Some(wd);
            edited_fields.push("warranty");
        }
        if let Some(wl_ar) = input.warranty_label_ar {
            pkg.warranty_label_ar = clean_optional_text(Some(wl_ar));
            edited_fields.push("warranty");
        }
        if let Some(wl_en) = input.warranty_label_en {
            pkg.warranty_label_en = clean_optional_text(Some(wl_en));
            edited_fields.push("warranty");
        }
        if let Some(am) = input.activation_mode {
            pkg.activation_mode = am;
            edited_fields.push("activation_mode");
        }
        if let Some(sm) = input.source_model {
            pkg.source_model = Some(sm);
        }
        if let Some(at) = input.account_type {
            pkg.account_type = clean_optional_text(Some(at));
            edited_fields.push("account_type");
        }
        if let Some(dm) = input.delivery_mode {
            pkg.delivery_mode = clean_optional_text(Some(dm));
            edited_fields.push("delivery_mode");
        }
        if let Some(rn_ar) = input.reliability_note_ar {
            pkg.reliability_note_ar = clean_optional_text(Some(rn_ar));
            edited_fields.push("reliability");
        }
        if let Some(rn_en) = input.reliability_note_en {
            pkg.reliability_note_en = clean_optional_text(Some(rn_en));
            edited_fields.push("reliability");
        }
        if let Some(msk) = input.manual_stock_kind {
            pkg.manual_stock_kind = Some(msk);
            edited_fields.push("stock");
        }
        if let Some(msq) = input.manual_stock_quantity {
            if msq < 0 {
                return Err(AppError::validation("manual_stock_quantity cannot be negative"));
            }
            pkg.manual_stock_quantity = Some(msq);
            edited_fields.push("stock");
        }
        if let Some(min_q) = input.min_quantity {
            if min_q < 1 {
                return Err(AppError::validation("min_quantity must be at least 1"));
            }
            pkg.min_quantity = min_q;
            edited_fields.push("quantity");
        }
        if let Some(max_q) = input.max_quantity {
            if max_q < pkg.min_quantity {
                return Err(AppError::validation("max_quantity must be >= min_quantity"));
            }
            pkg.max_quantity = Some(max_q);
            edited_fields.push("quantity");
        }
        if let Some(attrs) = input.attributes {
            pkg.attributes = validate_package_attributes(attrs)?;
            edited_fields.push("attributes");
        }
        if let Some(ca) = input.credit_amount {
            let cleaned = ca.trim();
            pkg.credit_amount = if cleaned.is_empty() {
                None
            } else {
                let d = Decimal::from_str(cleaned)
                    .map_err(|_| AppError::validation("Invalid credit_amount"))?;
                if d <= Decimal::ZERO {
                    return Err(AppError::validation("credit_amount must be positive"));
                }
                Some(d.normalize().to_string())
            };
        }
        if let Some(cc) = input.credit_currency {
            let cleaned = cc.trim();
            pkg.credit_currency = if cleaned.is_empty() {
                None
            } else {
                Some(normalize_currency_code(cleaned)?)
            };
        }
        if let Some(vis) = input.is_visible {
            pkg.is_visible = vis;
        }
        if let Some(status) = input.status {
            pkg.status = validate_catalog_status(&status)?;
        }
        if let Some(feat) = input.featured {
            pkg.featured = feat;
        }
        if let Some(order) = input.display_order {
            pkg.display_order = order;
        }
        if lock_edited {
            for f in edited_fields {
                pkg.field_policies
                    .insert(f.to_string(), FieldSourcePolicy::ManualLocked);
                update_provenance_for_policy(
                    &mut pkg.field_provenance,
                    f,
                    FieldSourcePolicy::ManualLocked,
                    actor_id,
                    now,
                );
            }
        }
        if let Some(policies) = input.field_policies {
            for (field, policy) in policies {
                pkg.field_policies.insert(field.clone(), policy);
                update_provenance_for_policy(
                    &mut pkg.field_provenance,
                    &field,
                    policy,
                    actor_id,
                    now,
                );
            }
        }
        pkg.updated_at = now;

        self.commerce_repo.update_canonical_package(&pkg).await?;
        self.emit_audit(
            actor_id,
            "commerce.package.updated",
            "commerce_canonical_package",
            &pkg.id.to_string(),
            "update",
            Some(serde_json::json!({ "slug": pkg.slug, "status": pkg.status }).to_string()),
        )
        .await;

        Ok(pkg)
    }

    pub async fn delete_package(&self, actor_id: Uuid, id: Uuid) -> Result<()> {
        let existing = self
            .commerce_repo
            .find_canonical_package_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("canonical_package", id.to_string()))?;
        self.commerce_repo.delete_canonical_package(id).await?;
        self.emit_audit(
            actor_id,
            "commerce.package.deleted",
            "commerce_canonical_package",
            &id.to_string(),
            "delete",
            Some(serde_json::json!({ "slug": existing.slug }).to_string()),
        )
        .await;
        Ok(())
    }

    pub async fn attach_supplier_offer(
        &self,
        actor_id: Uuid,
        package_id: Uuid,
        input: AttachSupplierOfferInput,
    ) -> Result<PackageSupplierLinkRecord> {
        let pkg = self
            .commerce_repo
            .find_canonical_package_by_id(package_id)
            .await?
            .ok_or_else(|| AppError::not_found("canonical_package", package_id.to_string()))?;
        let product = self
            .commerce_repo
            .find_canonical_product_by_id(pkg.canonical_product_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("canonical_product", pkg.canonical_product_id.to_string())
            })?;
        let offer = self
            .commerce_repo
            .find_offer_by_id(input.supplier_offer_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("supplier_offer", input.supplier_offer_id.to_string())
            })?;

        validate_offer_package_compatibility(&product, &pkg, &offer)?;

        let now = Utc::now();
        let default_priority = match input.role {
            PackageSupplierLinkRole::Primary => 0,
            PackageSupplierLinkRole::Backup => 10,
            PackageSupplierLinkRole::Alternative => 50,
        };
        let priority = input.priority.unwrap_or(default_priority);
        if priority < 0 {
            return Err(AppError::validation("Supplier link priority cannot be negative"));
        }
        let record = PackageSupplierLinkRecord {
            id: Uuid::new_v4(),
            canonical_package_id: package_id,
            supplier_offer_id: input.supplier_offer_id,
            role: input.role,
            priority,
            is_active: input.is_active.unwrap_or(true),
            notes: clean_optional_text(input.notes),
            created_at: now,
            updated_at: now,
        };

        let saved = self
            .commerce_repo
            .upsert_package_supplier_link(&record)
            .await?;

        self.emit_audit(
            actor_id,
            "commerce.package_link.attached",
            "commerce_package_supplier_link",
            &saved.id.to_string(),
            "attach",
            Some(
                serde_json::json!({
                    "package_id": package_id,
                    "supplier_offer_id": offer.id,
                    "role": saved.role.as_str(),
                })
                .to_string(),
            ),
        )
        .await;

        Ok(saved)
    }

    pub async fn update_supplier_link(
        &self,
        actor_id: Uuid,
        link_id: Uuid,
        input: UpdateSupplierLinkInput,
    ) -> Result<PackageSupplierLinkRecord> {
        let mut link = self
            .commerce_repo
            .find_package_supplier_link_by_id(link_id)
            .await?
            .ok_or_else(|| AppError::not_found("package_supplier_link", link_id.to_string()))?;

        if let Some(role) = input.role {
            link.role = role;
        }
        if let Some(priority) = input.priority {
            if priority < 0 {
                return Err(AppError::validation(
                    "Supplier link priority cannot be negative",
                ));
            }
            link.priority = priority;
        }
        if let Some(active) = input.is_active {
            link.is_active = active;
        }
        if let Some(notes) = input.notes {
            link.notes = clean_optional_text(Some(notes));
        }
        link.updated_at = Utc::now();

        self.commerce_repo
            .update_package_supplier_link(&link)
            .await?;
        self.emit_audit(
            actor_id,
            "commerce.package_link.updated",
            "commerce_package_supplier_link",
            &link.id.to_string(),
            "update",
            Some(
                serde_json::json!({
                    "role": link.role.as_str(),
                    "priority": link.priority,
                    "is_active": link.is_active,
                })
                .to_string(),
            ),
        )
        .await;

        Ok(link)
    }

    pub async fn detach_supplier_link(&self, actor_id: Uuid, link_id: Uuid) -> Result<()> {
        let existing = self
            .commerce_repo
            .find_package_supplier_link_by_id(link_id)
            .await?
            .ok_or_else(|| AppError::not_found("package_supplier_link", link_id.to_string()))?;
        self.commerce_repo
            .delete_package_supplier_link(link_id)
            .await?;
        self.emit_audit(
            actor_id,
            "commerce.package_link.deleted",
            "commerce_package_supplier_link",
            &link_id.to_string(),
            "delete",
            Some(
                serde_json::json!({
                    "package_id": existing.canonical_package_id,
                    "supplier_offer_id": existing.supplier_offer_id,
                })
                .to_string(),
            ),
        )
        .await;
        Ok(())
    }

    /// Analyzes a supplier offer against existing Mulverse products to prevent duplicates and
    /// suggest either linking to an existing canonical product/package or creating a new one.
    pub async fn suggest_mapping_for_offer(
        &self,
        offer_id: Uuid,
    ) -> Result<OfferMappingSuggestionsDto> {
        let offer = self
            .commerce_repo
            .find_offer_by_id(offer_id)
            .await?
            .ok_or_else(|| AppError::not_found("supplier_offer", offer_id.to_string()))?;
        let account = self
            .commerce_repo
            .find_supplier_account_by_id(offer.supplier_account_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("supplier_account", offer.supplier_account_id.to_string())
            })?;

        let suggested_brand = suggest_brand_for_offer(
            &offer.name,
            offer.description.as_deref(),
            offer.product_classification,
        )
        .map(|b| b.slug.to_string());

        let products = self.commerce_repo.list_canonical_products().await?;
        let packages = self.commerce_repo.list_canonical_packages().await?;
        let offer_haystack = format!(
            "{} {}",
            offer.name.to_ascii_lowercase(),
            offer.description.as_deref().unwrap_or_default().to_ascii_lowercase()
        );

        let mut candidates = Vec::new();
        for prod in products {
            let mut score = 0i32;
            let mut reason = String::new();
            if let Some(ref sb) = suggested_brand {
                if prod.brand_slug.as_deref() == Some(sb.as_str())
                    || prod.slug.eq_ignore_ascii_case(sb)
                {
                    score += 100;
                    reason = format!("Recognized brand match ({sb})");
                }
            }
            if score == 0
                && (offer_haystack.contains(&prod.slug.to_ascii_lowercase())
                    || prod
                        .aliases
                        .iter()
                        .any(|a| a.len() >= 3 && offer_haystack.contains(&a.to_ascii_lowercase())))
            {
                score += 90;
                reason = format!("Slug or alias match ({})", prod.slug);
            }
            if score == 0 {
                let name_en_l = prod.name_en.to_ascii_lowercase();
                if name_en_l.len() >= 3 && offer_haystack.contains(&name_en_l) {
                    score += 75;
                    reason = format!("Product name match ({})", prod.name_en);
                }
            }
            if score <= 0 {
                continue;
            }
            if validate_classification_compatibility(
                prod.product_classification,
                offer.product_classification,
            )
            .is_err()
            {
                continue;
            }

            let compatible_packages: Vec<CanonicalPackageRecord> = packages
                .iter()
                .filter(|p| p.canonical_product_id == prod.id)
                .filter(|p| validate_offer_package_compatibility(&prod, p, &offer).is_ok())
                .cloned()
                .collect();

            candidates.push(OfferMappingCandidateProductDto {
                product_id: prod.id,
                slug: prod.slug,
                brand_slug: prod.brand_slug,
                name_ar: prod.name_ar,
                name_en: prod.name_en,
                category_id: prod.category_id,
                source_model: prod.source_model,
                match_reason: reason,
                score,
                compatible_packages,
            });
        }

        candidates.sort_by(|a, b| b.score.cmp(&a.score).then(a.slug.cmp(&b.slug)));
        let recommended_action = if candidates.first().is_some_and(|c| c.score >= 75) {
            "link_existing".to_string()
        } else {
            "create_product".to_string()
        };

        Ok(OfferMappingSuggestionsDto {
            offer,
            supplier_kind: account.supplier_kind,
            supplier_account_label: account.account_label,
            suggested_brand_slug: suggested_brand,
            recommended_action,
            candidates,
        })
    }

    /// Reviewed single-step mapping flow: link a supplier offer into an existing Mulverse product
    /// (preventing duplicates) or explicitly create a new product + package + link.
    pub async fn map_offer_to_catalog(
        &self,
        actor_id: Uuid,
        input: MapOfferToCatalogInput,
    ) -> Result<MapOfferToCatalogResult> {
        let offer = self
            .commerce_repo
            .find_offer_by_id(input.supplier_offer_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("supplier_offer", input.supplier_offer_id.to_string())
            })?;
        if offer.is_excluded {
            return Err(AppError::validation(
                "Excluded supplier offers cannot be mapped to Mulverse catalog products",
            ));
        }

        let (product, package) = match input.mode {
            MapOfferMode::LinkExisting => {
                let prod_id = input.existing_product_id.ok_or_else(|| {
                    AppError::validation("existing_product_id is required for link_existing mode")
                })?;
                let prod = self
                    .commerce_repo
                    .find_canonical_product_by_id(prod_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("canonical_product", prod_id.to_string()))?;

                let pkg = if let Some(pkg_id) = input.existing_package_id {
                    let found = self
                        .commerce_repo
                        .find_canonical_package_by_id(pkg_id)
                        .await?
                        .ok_or_else(|| {
                            AppError::not_found("canonical_package", pkg_id.to_string())
                        })?;
                    if found.canonical_product_id != prod.id {
                        return Err(AppError::validation(
                            "Selected package does not belong to the chosen canonical product",
                        ));
                    }
                    found
                } else {
                    let mut pkg_in = input.new_package.ok_or_else(|| {
                        AppError::validation(
                            "Provide either existing_package_id or new_package when linking an offer",
                        )
                    })?;
                    pkg_in.canonical_product_id = prod.id;
                    self.create_package(actor_id, pkg_in).await?
                };
                (prod, pkg)
            }
            MapOfferMode::CreateProduct => {
                let prod_in = input.new_product.ok_or_else(|| {
                    AppError::validation("new_product is required for create_product mode")
                })?;
                let mut pkg_in = input.new_package.ok_or_else(|| {
                    AppError::validation("new_package is required when creating a new product from an offer")
                })?;
                let prod = self.create_product(actor_id, prod_in).await?;
                pkg_in.canonical_product_id = prod.id;
                let pkg = self.create_package(actor_id, pkg_in).await?;
                (prod, pkg)
            }
        };

        let link = self
            .attach_supplier_offer(
                actor_id,
                package.id,
                AttachSupplierOfferInput {
                    supplier_offer_id: offer.id,
                    role: input.role,
                    priority: input.priority,
                    is_active: Some(true),
                    notes: input.notes,
                },
            )
            .await?;

        let _ = self.sync_package_fields(actor_id, package.id).await;
        let fresh_pkg = self
            .commerce_repo
            .find_canonical_package_by_id(package.id)
            .await?
            .unwrap_or(package);

        Ok(MapOfferToCatalogResult {
            product,
            package: fresh_pkg,
            link,
        })
    }

    /// Reconciles supplier-managed fields on a single package without overwriting any
    /// `MulverseManaged` or `ManualLocked` fields.
    pub async fn sync_package_fields(
        &self,
        actor_id: Uuid,
        package_id: Uuid,
    ) -> Result<SyncCanonicalFieldsResult> {
        let state = self.load_workspace_state().await?;
        let pkg = state
            .packages
            .iter()
            .find(|p| p.id == package_id)
            .cloned()
            .ok_or_else(|| AppError::not_found("canonical_package", package_id.to_string()))?;
        let prod = state
            .products
            .iter()
            .find(|p| p.id == pkg.canonical_product_id)
            .cloned()
            .ok_or_else(|| {
                AppError::not_found("canonical_product", pkg.canonical_product_id.to_string())
            })?;

        let result = self
            .reconcile_single_package(&prod, pkg, &state, Some(actor_id))
            .await?;
        Ok(result)
    }

    /// Isolated post-sync reconciliation for canonical packages linked to a specific supplier account.
    /// Never affects unrelated suppliers or overwrites manually locked / Mulverse-managed fields.
    pub async fn reconcile_packages_for_supplier_account(
        &self,
        account_id: Uuid,
    ) -> Result<SyncCanonicalFieldsResult> {
        let state = self.load_workspace_state().await?;
        let affected_pkg_ids: HashSet<Uuid> = state
            .links
            .iter()
            .filter(|l| {
                state
                    .offers_by_id
                    .get(&l.supplier_offer_id)
                    .is_some_and(|o| o.supplier_account_id == account_id)
            })
            .map(|l| l.canonical_package_id)
            .collect();

        let mut total = SyncCanonicalFieldsResult {
            packages_inspected: 0,
            packages_updated: 0,
            fields_updated: 0,
            fields_preserved_locked: 0,
            unavailable_sources: 0,
        };

        let products_by_id: HashMap<Uuid, &CanonicalProductRecord> =
            state.products.iter().map(|p| (p.id, p)).collect();

        for pkg in state
            .packages
            .iter()
            .filter(|p| affected_pkg_ids.contains(&p.id))
            .cloned()
        {
            if let Some(prod) = products_by_id.get(&pkg.canonical_product_id) {
                let r = self.reconcile_single_package(prod, pkg, &state, None).await?;
                total.packages_inspected += r.packages_inspected;
                total.packages_updated += r.packages_updated;
                total.fields_updated += r.fields_updated;
                total.fields_preserved_locked += r.fields_preserved_locked;
                total.unavailable_sources += r.unavailable_sources;
            }
        }

        Ok(total)
    }

    async fn reconcile_single_package(
        &self,
        product: &CanonicalProductRecord,
        mut pkg: CanonicalPackageRecord,
        state: &WorkspaceState,
        actor_id: Option<Uuid>,
    ) -> Result<SyncCanonicalFieldsResult> {
        let model = effective_source_model(product, &pkg);
        if model == ProductSourceModel::Manual {
            return Ok(SyncCanonicalFieldsResult {
                packages_inspected: 1,
                packages_updated: 0,
                fields_updated: 0,
                fields_preserved_locked: pkg
                    .field_policies
                    .values()
                    .filter(|p| **p == FieldSourcePolicy::ManualLocked)
                    .count(),
                unavailable_sources: 0,
            });
        }

        let mut raw_links: Vec<PackageSupplierLinkRecord> = state
            .links
            .iter()
            .filter(|l| l.canonical_package_id == pkg.id)
            .cloned()
            .collect();
        sort_links_for_ranking(&mut raw_links);

        let mut linked_offers = Vec::new();
        for link in raw_links {
            if let Some(offer) = state.offers_by_id.get(&link.supplier_offer_id) {
                if let Some(acc) = state.accounts_by_id.get(&offer.supplier_account_id) {
                    linked_offers.push(WorkspaceLinkedOfferDto {
                        link,
                        offer: offer.clone(),
                        supplier_kind: acc.supplier_kind,
                        supplier_account_label: acc.account_label.clone(),
                    });
                }
            }
        }

        let now = Utc::now();
        let Some((selected, available)) = select_effective_offer(&linked_offers) else {
            pkg.sync_status = "source_unavailable".to_string();
            pkg.updated_at = now;
            self.commerce_repo.update_canonical_package(&pkg).await?;
            return Ok(SyncCanonicalFieldsResult {
                packages_inspected: 1,
                packages_updated: 1,
                fields_updated: 0,
                fields_preserved_locked: pkg
                    .field_policies
                    .values()
                    .filter(|p| **p == FieldSourcePolicy::ManualLocked)
                    .count(),
                unavailable_sources: 1,
            });
        };

        let mut fields_updated = 0usize;
        let mut fields_preserved_locked = 0usize;
        let defaults = default_package_field_policies(model);
        let pkg_policies = pkg.field_policies.clone();
        let policy_for = |field: &str| -> FieldSourcePolicy {
            pkg_policies
                .get(field)
                .copied()
                .or_else(|| defaults.get(field).copied())
                .unwrap_or(FieldSourcePolicy::MulverseManaged)
        };

        let stamp_synced = |prov: &mut BTreeMap<String, FieldProvenance>,
                            field: &str,
                            policy: FieldSourcePolicy| {
            prov.insert(
                field.to_string(),
                FieldProvenance {
                    policy,
                    source_supplier_account_id: Some(selected.offer.supplier_account_id),
                    source_supplier_kind: Some(selected.supplier_kind),
                    source_offer_id: Some(selected.offer.id),
                    last_synced_at: Some(now),
                    sync_status: if available {
                        "synced".to_string()
                    } else {
                        "source_unavailable".to_string()
                    },
                    locked_by: None,
                    locked_at: None,
                },
            );
        };

        let mut handle_field = |field: &str, apply: &mut dyn FnMut(&mut CanonicalPackageRecord) -> bool| {
            let pol = policy_for(field);
            match pol {
                FieldSourcePolicy::ManualLocked => {
                    fields_preserved_locked += 1;
                }
                FieldSourcePolicy::MulverseManaged => {}
                FieldSourcePolicy::SupplierManaged => {
                    if apply(&mut pkg) {
                        fields_updated += 1;
                    }
                    stamp_synced(&mut pkg.field_provenance, field, pol);
                }
                FieldSourcePolicy::Derived => {
                    stamp_synced(&mut pkg.field_provenance, field, pol);
                }
            }
        };

        handle_field("description_en", &mut |p| {
            let next = selected
                .offer
                .description
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_string);
            if next.is_some() && p.description_en != next {
                p.description_en = next;
                true
            } else {
                false
            }
        });
        handle_field("duration", &mut |p| {
            if selected.offer.duration_value.is_some()
                && selected.offer.duration_unit.is_some()
                && (p.duration_value != selected.offer.duration_value
                    || p.duration_unit != selected.offer.duration_unit)
            {
                p.duration_value = selected.offer.duration_value;
                p.duration_unit = selected.offer.duration_unit;
                true
            } else {
                false
            }
        });
        handle_field("activation_mode", &mut |p| {
            if selected.offer.activation_mode != ActivationMode::Unspecified
                && p.activation_mode != selected.offer.activation_mode
            {
                p.activation_mode = selected.offer.activation_mode;
                true
            } else {
                false
            }
        });
        handle_field("delivery_mode", &mut |p| {
            let next = selected
                .offer
                .delivery_mode
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_string);
            if next.is_some() && p.delivery_mode != next {
                p.delivery_mode = next;
                true
            } else {
                false
            }
        });
        handle_field("warranty", &mut |p| {
            let mut changed = false;
            if let Some(ref wk_raw) = selected.offer.warranty_kind {
                if let Ok(wk) = validate_warranty_kind(wk_raw) {
                    if p.warranty_kind != wk {
                        p.warranty_kind = wk;
                        changed = true;
                    }
                }
            }
            if selected.offer.warranty_days.is_some()
                && p.warranty_days != selected.offer.warranty_days
            {
                p.warranty_days = selected.offer.warranty_days;
                changed = true;
            }
            if selected.offer.warranty_summary.is_some()
                && p.warranty_label_en != selected.offer.warranty_summary
            {
                p.warranty_label_en = selected.offer.warranty_summary.clone();
                changed = true;
            }
            changed
        });
        handle_field("quantity", &mut |p| {
            let next_min = selected.offer.min_quantity.max(1);
            let next_max = selected.offer.max_quantity;
            if p.min_quantity != next_min || p.max_quantity != next_max {
                p.min_quantity = next_min;
                p.max_quantity = next_max;
                true
            } else {
                false
            }
        });
        // Always record provenance on derived fields (stock & price) unless manually locked
        handle_field("stock", &mut |_| false);
        handle_field("price", &mut |_| false);

        pkg.last_synced_from_offer_id = Some(selected.offer.id);
        pkg.last_synced_at = Some(now);
        pkg.sync_status = if !available {
            "source_unavailable".to_string()
        } else if fields_preserved_locked > 0 {
            "synced_with_locks".to_string()
        } else {
            "synced".to_string()
        };
        pkg.updated_at = now;

        self.commerce_repo.update_canonical_package(&pkg).await?;
        if let Some(uid) = actor_id {
            self.emit_audit(
                uid,
                "commerce.package.fields_synced",
                "commerce_canonical_package",
                &pkg.id.to_string(),
                "sync",
                Some(
                    serde_json::json!({
                        "offer_id": selected.offer.id,
                        "fields_updated": fields_updated,
                        "fields_preserved_locked": fields_preserved_locked,
                        "sync_status": pkg.sync_status,
                    })
                    .to_string(),
                ),
            )
            .await;
        }

        Ok(SyncCanonicalFieldsResult {
            packages_inspected: 1,
            packages_updated: 1,
            fields_updated,
            fields_preserved_locked,
            unavailable_sources: usize::from(!available),
        })
    }

    /// Simulates before/after pricing impact across all canonical packages when testing a
    /// candidate FX rate and/or candidate pricing rule without mutating persisted state.
    pub async fn compare_pricing_impact(
        &self,
        input: PricingImpactComparisonInput,
    ) -> Result<PricingImpactComparisonResult> {
        let currency = normalize_currency_code(&input.display_currency)?;
        let before_state = self.load_workspace_state().await?;

        let mut after_fx = before_state.fx_rates.clone();
        if let Some(cand_fx) = input.candidate_fx_rate {
            let from = normalize_currency_code(&cand_fx.from_currency)?;
            let to = normalize_currency_code(&cand_fx.to_currency)?;
            if from == to {
                return Err(AppError::validation(
                    "FX rate source and target currencies must differ",
                ));
            }
            let parsed_rate = Decimal::from_str(cand_fx.rate.trim())
                .map_err(|_| AppError::validation("Invalid candidate FX rate decimal"))?;
            if parsed_rate <= Decimal::ZERO {
                return Err(AppError::validation(
                    "Candidate FX rate must be greater than zero",
                ));
            }
            let now = Utc::now();
            if let Some(existing) = after_fx.iter_mut().find(|r| {
                r.from_currency.eq_ignore_ascii_case(&from)
                    && r.to_currency.eq_ignore_ascii_case(&to)
            }) {
                existing.rate = parsed_rate.normalize().to_string();
                existing.is_active = cand_fx.is_active.unwrap_or(true);
                existing.effective_at = cand_fx.effective_at.unwrap_or(now);
            } else {
                after_fx.push(FxRateRecord {
                    id: Uuid::new_v4(),
                    from_currency: from,
                    to_currency: to,
                    rate: parsed_rate.normalize().to_string(),
                    is_active: cand_fx.is_active.unwrap_or(true),
                    notes: cand_fx.notes,
                    updated_by: None,
                    effective_at: cand_fx.effective_at.unwrap_or(now),
                    created_at: now,
                    updated_at: now,
                });
            }
        }

        let mut after_rules = before_state.pricing_rules.clone();
        if let Some(cand_rule) = input.candidate_rule {
            let rule_currency = normalize_currency_code(&cand_rule.display_currency)?;
            let mut built = build_validated_rule(Uuid::nil(), cand_rule, &rule_currency)?;
            built.id = Uuid::new_v4();
            if let Some(existing) = after_rules.iter_mut().find(|r| {
                r.scope_type == built.scope_type
                    && r.scope_target_id.eq_ignore_ascii_case(&built.scope_target_id)
                    && r.display_currency
                        .eq_ignore_ascii_case(&built.display_currency)
            }) {
                built.id = existing.id;
                *existing = built;
            } else {
                after_rules.push(built);
            }
        }

        let after_state = WorkspaceState {
            products: before_state.products.clone(),
            packages: before_state.packages.clone(),
            links: before_state.links.clone(),
            offers_by_id: before_state.offers_by_id.clone(),
            accounts_by_id: before_state.accounts_by_id.clone(),
            fx_rates: after_fx,
            pricing_rules: after_rules,
        };

        let mut links_by_pkg: HashMap<Uuid, Vec<PackageSupplierLinkRecord>> = HashMap::new();
        for link in &before_state.links {
            links_by_pkg
                .entry(link.canonical_package_id)
                .or_default()
                .push(link.clone());
        }
        let products_by_id: HashMap<Uuid, &CanonicalProductRecord> =
            before_state.products.iter().map(|p| (p.id, p)).collect();

        let mut rows = Vec::new();
        let mut changed_packages = 0usize;
        let mut loss_warnings_after = 0usize;

        for pkg in &before_state.packages {
            let Some(product) = products_by_id.get(&pkg.canonical_product_id) else {
                continue;
            };
            let mut raw_links = links_by_pkg.get(&pkg.id).cloned().unwrap_or_default();
            sort_links_for_ranking(&mut raw_links);
            let linked = build_workspace_linked_offers(raw_links, &before_state);
            let selected = select_effective_offer(&linked).map(|(s, _)| s);

            let (before, before_error) = match compute_package_price_any(
                product,
                pkg,
                selected,
                &currency,
                &before_state,
            ) {
                Ok(b) => (Some(b), None),
                Err(e) => (None, Some(e.to_string())),
            };
            let (after, after_error) =
                match compute_package_price_any(product, pkg, selected, &currency, &after_state) {
                    Ok(a) => (Some(a), None),
                    Err(e) => (None, Some(e.to_string())),
                };

            let (price_delta, profit_delta) = match (&before, &after) {
                (Some(b), Some(a)) => {
                    let pd = Decimal::from_str(&a.sell_price)
                        .ok()
                        .zip(Decimal::from_str(&b.sell_price).ok())
                        .map(|(na, nb)| (na - nb).normalize().to_string());
                    let prd = Decimal::from_str(&a.net_profit)
                        .ok()
                        .zip(Decimal::from_str(&b.net_profit).ok())
                        .map(|(na, nb)| (na - nb).normalize().to_string());
                    if b.sell_price != a.sell_price || b.net_profit != a.net_profit {
                        changed_packages += 1;
                    }
                    (pd, prd)
                }
                (None, Some(_)) | (Some(_), None) => {
                    changed_packages += 1;
                    (None, None)
                }
                (None, None) => (None, None),
            };

            if after.as_ref().is_some_and(|a| a.is_loss_warning) {
                loss_warnings_after += 1;
            }

            rows.push(PricingImpactRowDto {
                product_id: product.id,
                product_slug: product.slug.clone(),
                product_name_en: product.name_en.clone(),
                product_name_ar: product.name_ar.clone(),
                package_id: pkg.id,
                package_slug: pkg.slug.clone(),
                package_name_en: pkg.name_en.clone(),
                package_name_ar: pkg.name_ar.clone(),
                before,
                before_error,
                after,
                after_error,
                price_delta,
                profit_delta,
            });
        }

        Ok(PricingImpactComparisonResult {
            display_currency: currency,
            total_packages: rows.len(),
            changed_packages,
            loss_warnings_after,
            rows,
        })
    }

    /// Loads the complete admin catalog workspace (products -> packages -> ranked supplier offers + live pricing breakdown).
    pub async fn list_workspace_catalog(
        &self,
        display_currency: &str,
    ) -> Result<Vec<WorkspaceProductDto>> {
        let currency = normalize_currency_code(display_currency)?;
        let state = self.load_workspace_state().await?;

        let mut packages_by_product: HashMap<Uuid, Vec<CanonicalPackageRecord>> = HashMap::new();
        for pkg in &state.packages {
            packages_by_product
                .entry(pkg.canonical_product_id)
                .or_default()
                .push(pkg.clone());
        }

        let mut links_by_pkg: HashMap<Uuid, Vec<PackageSupplierLinkRecord>> = HashMap::new();
        for link in &state.links {
            links_by_pkg
                .entry(link.canonical_package_id)
                .or_default()
                .push(link.clone());
        }

        let mut products = state.products.clone();
        products.sort_by(|a, b| {
            a.display_order
                .cmp(&b.display_order)
                .then(a.slug.cmp(&b.slug))
        });

        let mut out = Vec::with_capacity(products.len());
        for product in products {
            let mut pkgs = packages_by_product.remove(&product.id).unwrap_or_default();
            pkgs.sort_by(|a, b| {
                a.display_order
                    .cmp(&b.display_order)
                    .then(a.slug.cmp(&b.slug))
            });

            let mut ws_packages = Vec::with_capacity(pkgs.len());
            for pkg in pkgs {
                let mut raw_links = links_by_pkg.remove(&pkg.id).unwrap_or_default();
                sort_links_for_ranking(&mut raw_links);

                let linked_offers = build_workspace_linked_offers(raw_links, &state);
                let selected_offer = select_effective_offer(&linked_offers).map(|(s, _)| s);

                let (pricing_preview, pricing_error) = match compute_package_price_any(
                    &product,
                    &pkg,
                    selected_offer,
                    &currency,
                    &state,
                ) {
                    Ok(b) => (Some(b), None),
                    Err(e) => (None, Some(e.to_string())),
                };

                ws_packages.push(WorkspacePackageDto {
                    package: pkg,
                    linked_offers,
                    pricing_preview,
                    pricing_error,
                });
            }

            out.push(WorkspaceProductDto {
                product,
                packages: ws_packages,
            });
        }

        Ok(out)
    }

    /// Computes non-destructive staged draft + diff against the currently active published snapshot.
    pub async fn preview_publish_diff(
        &self,
        display_currency: &str,
    ) -> Result<PublishPreviewResult> {
        let currency = normalize_currency_code(display_currency)?;
        let (draft_catalog, blocked_packages, _) =
            self.build_public_catalog_draft(&currency).await?;
        let active_snapshot = self.commerce_repo.find_active_published_snapshot().await?;
        let history = self.commerce_repo.list_published_snapshots(1).await?;
        let next_version = history.first().map(|s| s.version + 1).unwrap_or(1);

        let previous_catalog: Option<PublishedStoreCatalogDto> = active_snapshot
            .as_ref()
            .and_then(|snap| serde_json::from_str(&snap.catalog_payload_json).ok());

        let changes = compute_catalog_diff(previous_catalog.as_ref(), &draft_catalog, &currency);
        let ready_products_count = draft_catalog.products.len();
        let ready_packages_count = draft_catalog
            .products
            .iter()
            .map(|p| p.packages.len())
            .sum();

        Ok(PublishPreviewResult {
            active_version: active_snapshot.as_ref().map(|s| s.version),
            next_version,
            ready_products_count,
            ready_packages_count,
            blocked_packages,
            changes,
            draft_catalog,
        })
    }

    /// Explicitly approves and stores a new immutable storefront catalog snapshot.
    pub async fn publish_catalog(
        &self,
        actor_id: Uuid,
        display_currency: &str,
        notes: Option<String>,
    ) -> Result<PublishedSnapshotRecord> {
        let currency = normalize_currency_code(display_currency)?;
        let (draft_catalog, blocked_packages, pricing_snapshot_value) =
            self.build_public_catalog_draft(&currency).await?;
        let active_snapshot = self.commerce_repo.find_active_published_snapshot().await?;
        let history = self.commerce_repo.list_published_snapshots(1).await?;
        let next_version = history.first().map(|s| s.version + 1).unwrap_or(1);

        let previous_catalog: Option<PublishedStoreCatalogDto> = active_snapshot
            .as_ref()
            .and_then(|snap| serde_json::from_str(&snap.catalog_payload_json).ok());
        let changes = compute_catalog_diff(previous_catalog.as_ref(), &draft_catalog, &currency);
        let ready_products_count = draft_catalog.products.len();
        let ready_packages_count: usize = draft_catalog
            .products
            .iter()
            .map(|p| p.packages.len())
            .sum();

        if ready_products_count == 0 || ready_packages_count == 0 {
            return Err(AppError::validation(
                "Cannot publish an empty storefront catalog; ensure at least one visible ready product and package passes compatibility and pricing checks",
            ));
        }

        let mut stamped_catalog = draft_catalog;
        stamped_catalog.available = true;
        stamped_catalog.snapshot_version = Some(next_version);
        stamped_catalog.published_at = Some(Utc::now());

        let catalog_payload_json = serde_json::to_string(&stamped_catalog)
            .map_err(|e| AppError::Internal(format!("Serialize catalog payload failed: {e}")))?;
        let diff_summary_json = serde_json::to_string(&changes).ok();
        let pricing_snapshot_json = serde_json::to_string(&pricing_snapshot_value).ok();

        let snapshot = self
            .commerce_repo
            .publish_snapshot_tx(
                catalog_payload_json,
                diff_summary_json,
                pricing_snapshot_json,
                clean_optional_text(notes),
                actor_id.to_string(),
                None,
            )
            .await?;

        self.emit_audit(
            actor_id,
            "commerce.catalog.published",
            "commerce_published_snapshot",
            &snapshot.version.to_string(),
            "publish",
            Some(
                serde_json::json!({
                    "version": snapshot.version,
                    "products": ready_products_count,
                    "packages": ready_packages_count,
                    "blocked": blocked_packages.len(),
                })
                .to_string(),
            ),
        )
        .await;

        Ok(snapshot)
    }

    pub async fn list_published_snapshots(
        &self,
        limit: u64,
    ) -> Result<Vec<PublishedSnapshotRecord>> {
        self.commerce_repo
            .list_published_snapshots(limit.clamp(1, 50))
            .await
    }

    pub async fn rollback_catalog(
        &self,
        actor_id: Uuid,
        target_version: i64,
        notes: Option<String>,
    ) -> Result<PublishedSnapshotRecord> {
        let target = self
            .commerce_repo
            .find_published_snapshot_by_version(target_version)
            .await?
            .ok_or_else(|| AppError::not_found("published_snapshot", target_version.to_string()))?;

        // Re-validate payload parses into PublishedStoreCatalogDto so nothing unsafe is promoted
        let _parsed: PublishedStoreCatalogDto = serde_json::from_str(&target.catalog_payload_json)
            .map_err(|e| AppError::Internal(format!("Corrupt snapshot payload: {e}")))?;

        let note = clean_optional_text(notes)
            .unwrap_or_else(|| format!("Rollback to version {target_version}"));
        let diff_summary_json = Some(
            serde_json::json!({
                "rollback_to_version": target_version
            })
            .to_string(),
        );

        let restored = self
            .commerce_repo
            .publish_snapshot_tx(
                target.catalog_payload_json,
                diff_summary_json,
                target.pricing_snapshot_json,
                Some(note),
                actor_id.to_string(),
                Some(target_version),
            )
            .await?;

        self.emit_audit(
            actor_id,
            "commerce.catalog.rolled_back",
            "commerce_published_snapshot",
            &restored.version.to_string(),
            "rollback",
            Some(
                serde_json::json!({
                    "new_version": restored.version,
                    "rolled_back_from_version": target_version,
                })
                .to_string(),
            ),
        )
        .await;

        Ok(restored)
    }

    /// Fail-closed customer storefront read endpoint returning ONLY published immutable sanitized DTOs.
    pub async fn get_public_store_catalog(&self) -> Result<PublishedStoreCatalogDto> {
        let Some(snapshot) = self.commerce_repo.find_active_published_snapshot().await? else {
            return Ok(PublishedStoreCatalogDto {
                available: false,
                snapshot_version: None,
                published_at: None,
                categories: Vec::new(),
                products: Vec::new(),
            });
        };

        let mut catalog: PublishedStoreCatalogDto =
            serde_json::from_str(&snapshot.catalog_payload_json).map_err(|e| {
                AppError::Internal(format!("Invalid published catalog snapshot JSON: {e}"))
            })?;
        catalog.available = true;
        catalog.snapshot_version = Some(snapshot.version);
        catalog.published_at = Some(snapshot.published_at);
        Ok(catalog)
    }

    async fn build_public_catalog_draft(
        &self,
        display_currency: &str,
    ) -> Result<(
        PublishedStoreCatalogDto,
        Vec<BlockedPackageDiagnostic>,
        serde_json::Value,
    )> {
        let state = self.load_workspace_state().await?;

        let mut packages_by_product: HashMap<Uuid, Vec<CanonicalPackageRecord>> = HashMap::new();
        for pkg in &state.packages {
            packages_by_product
                .entry(pkg.canonical_product_id)
                .or_default()
                .push(pkg.clone());
        }

        let mut links_by_pkg: HashMap<Uuid, Vec<PackageSupplierLinkRecord>> = HashMap::new();
        for link in &state.links {
            links_by_pkg
                .entry(link.canonical_package_id)
                .or_default()
                .push(link.clone());
        }

        let mut products = state.products.clone();
        products.sort_by(|a, b| {
            a.display_order
                .cmp(&b.display_order)
                .then(a.slug.cmp(&b.slug))
        });

        let mut public_products = Vec::new();
        let mut blocked = Vec::new();
        let mut used_categories = HashSet::new();
        let mut package_pricing_snapshots = Vec::new();

        for product in products {
            if !product.is_visible || product.status != "ready" {
                continue;
            }
            let mut pkgs = packages_by_product.remove(&product.id).unwrap_or_default();
            pkgs.sort_by(|a, b| {
                a.display_order
                    .cmp(&b.display_order)
                    .then(a.slug.cmp(&b.slug))
            });

            let mut public_packages = Vec::new();
            for pkg in pkgs {
                if !pkg.is_visible || pkg.status != "ready" {
                    continue;
                }
                let model = effective_source_model(&product, &pkg);
                let mut raw_links = links_by_pkg.remove(&pkg.id).unwrap_or_default();
                sort_links_for_ranking(&mut raw_links);
                let linked_offers = build_workspace_linked_offers(raw_links, &state);
                let effective = select_effective_offer(&linked_offers);

                if model != ProductSourceModel::Manual {
                    let Some((selected_offer, _)) = effective else {
                        blocked.push(BlockedPackageDiagnostic {
                            package_id: pkg.id,
                            product_slug: product.slug.clone(),
                            package_slug: pkg.slug.clone(),
                            reason: "No active Primary or Backup supplier offer linked to package"
                                .to_string(),
                        });
                        continue;
                    };

                    if let Err(err) =
                        validate_offer_package_compatibility(&product, &pkg, &selected_offer.offer)
                    {
                        blocked.push(BlockedPackageDiagnostic {
                            package_id: pkg.id,
                            product_slug: product.slug.clone(),
                            package_slug: pkg.slug.clone(),
                            reason: err.to_string(),
                        });
                        continue;
                    }
                }

                let selected_offer_opt = effective.map(|(s, _)| s);
                let breakdown = match compute_package_price_any(
                    &product,
                    &pkg,
                    selected_offer_opt,
                    display_currency,
                    &state,
                ) {
                    Ok(b) => b,
                    Err(err) => {
                        blocked.push(BlockedPackageDiagnostic {
                            package_id: pkg.id,
                            product_slug: product.slug.clone(),
                            package_slug: pkg.slug.clone(),
                            reason: err.to_string(),
                        });
                        continue;
                    }
                };

                let sell_dec = Decimal::from_str(&breakdown.sell_price).unwrap_or(Decimal::ZERO);
                if sell_dec <= Decimal::ZERO {
                    blocked.push(BlockedPackageDiagnostic {
                        package_id: pkg.id,
                        product_slug: product.slug.clone(),
                        package_slug: pkg.slug.clone(),
                        reason: "Calculated sell_price must be greater than zero".to_string(),
                    });
                    continue;
                }
                if breakdown.is_loss_warning && !breakdown.is_manual_fixed_price {
                    blocked.push(BlockedPackageDiagnostic {
                        package_id: pkg.id,
                        product_slug: product.slug.clone(),
                        package_slug: pkg.slug.clone(),
                        reason: "Selling below landed cost requires an explicit manual price rule"
                            .to_string(),
                    });
                    continue;
                }

                // Determine customer-facing stock presentation cleanly (distinguishing finite, unlimited, on-demand, out-of-stock)
                let use_manual_stock = model == ProductSourceModel::Manual
                    || (pkg.field_policies.get("stock") == Some(&FieldSourcePolicy::ManualLocked)
                        && pkg.manual_stock_kind.is_some());

                let (available, stock_kind, available_quantity, stock_state) = if use_manual_stock {
                    let sk = pkg.manual_stock_kind.unwrap_or(StockKind::OnDemand);
                    match sk {
                        StockKind::Finite => {
                            let qty = pkg.manual_stock_quantity.unwrap_or(0).max(0);
                            let avail = qty > 0;
                            let state_label = if qty <= 0 {
                                "out_of_stock"
                            } else if qty <= 5 {
                                "low_stock"
                            } else {
                                "in_stock"
                            };
                            (avail, Some(sk), Some(qty), state_label.to_string())
                        }
                        StockKind::Unlimited => {
                            (true, Some(sk), None, "unlimited".to_string())
                        }
                        StockKind::OnDemand => {
                            (true, Some(sk), None, "on_demand".to_string())
                        }
                        StockKind::Removed => {
                            (false, Some(sk), Some(0), "out_of_stock".to_string())
                        }
                    }
                } else if let Some((selected_offer, offer_avail)) = effective {
                    let sk = selected_offer.offer.stock_kind;
                    if !offer_avail {
                        let qty = if sk == StockKind::Finite {
                            Some(0)
                        } else {
                            None
                        };
                        (false, Some(sk), qty, "out_of_stock".to_string())
                    } else {
                        match sk {
                            StockKind::Unlimited => {
                                (true, Some(sk), None, "unlimited".to_string())
                            }
                            StockKind::Finite => {
                                let qty = selected_offer.offer.stock_quantity.unwrap_or(0).max(0);
                                let avail = qty > 0;
                                let state_label = if qty <= 0 {
                                    "out_of_stock"
                                } else if qty <= 5 {
                                    "low_stock"
                                } else {
                                    "in_stock"
                                };
                                (avail, Some(sk), Some(qty), state_label.to_string())
                            }
                            StockKind::OnDemand => {
                                (true, Some(sk), None, "on_demand".to_string())
                            }
                            StockKind::Removed => {
                                (false, Some(sk), Some(0), "out_of_stock".to_string())
                            }
                        }
                    }
                } else {
                    (false, None, Some(0), "out_of_stock".to_string())
                };

                // Record private audit pricing snapshot (NEVER emitted in PublicStoreCatalogDto)
                package_pricing_snapshots.push(serde_json::json!({
                    "product_id": product.id,
                    "product_slug": product.slug,
                    "package_id": pkg.id,
                    "package_slug": pkg.slug,
                    "source_model": model.as_str(),
                    "selected_supplier_offer_id": selected_offer_opt.map(|s| s.offer.id),
                    "selected_supplier_account_id": selected_offer_opt.map(|s| s.offer.supplier_account_id),
                    "selected_supplier_kind": selected_offer_opt.map(|s| s.supplier_kind.as_str()),
                    "breakdown": breakdown,
                }));

                // Strictly sanitized customer DTO: NO supplier IDs, costs, FX rates, or profit margins.
                public_packages.push(PublicStorePackageDto {
                    id: pkg.id,
                    slug: pkg.slug,
                    name_ar: pkg.name_ar,
                    name_en: pkg.name_en,
                    description_ar: pkg.description_ar,
                    description_en: pkg.description_en,
                    duration_value: pkg.duration_value,
                    duration_unit: pkg.duration_unit,
                    warranty_kind: pkg.warranty_kind,
                    warranty_days: pkg.warranty_days,
                    warranty_label_ar: pkg.warranty_label_ar,
                    warranty_label_en: pkg.warranty_label_en,
                    activation_mode: pkg.activation_mode,
                    account_type: pkg.account_type,
                    delivery_mode: pkg.delivery_mode,
                    reliability_note_ar: pkg.reliability_note_ar,
                    reliability_note_en: pkg.reliability_note_en,
                    credit_amount: pkg.credit_amount,
                    credit_currency: pkg.credit_currency,
                    price_amount: breakdown.sell_price,
                    price_currency: breakdown.display_currency,
                    available,
                    stock_state,
                    stock_kind,
                    available_quantity,
                    min_quantity: pkg.min_quantity.max(1),
                    max_quantity: pkg.max_quantity,
                    attributes: pkg.attributes,
                    featured: pkg.featured,
                    display_order: pkg.display_order,
                });
            }

            if !public_packages.is_empty() {
                used_categories.insert(product.category_id.clone());
                public_products.push(PublicStoreProductDto {
                    id: product.id,
                    slug: product.slug,
                    brand_slug: product.brand_slug,
                    aliases: product.aliases,
                    image_url: product.image_url,
                    category_id: product.category_id,
                    product_classification: product.product_classification,
                    name_ar: product.name_ar,
                    name_en: product.name_en,
                    description_ar: product.description_ar,
                    description_en: product.description_en,
                    featured: product.featured,
                    display_order: product.display_order,
                    packages: public_packages,
                });
            }
        }

        let categories: Vec<PublicStoreCategoryDto> = VERIFIED_CATEGORIES
            .iter()
            .filter(|c| used_categories.contains(c.id))
            .map(|c| PublicStoreCategoryDto {
                id: c.id.to_string(),
                name_ar: c.name_ar.to_string(),
                name_en: c.name_en.to_string(),
                kind: c.kind.to_string(),
                order: c.order,
            })
            .collect();

        let pricing_snapshot_value = serde_json::json!({
            "display_currency": display_currency,
            "captured_at": Utc::now(),
            "fx_rates": state.fx_rates,
            "pricing_rules": state.pricing_rules,
            "packages": package_pricing_snapshots,
        });

        Ok((
            PublishedStoreCatalogDto {
                available: false,
                snapshot_version: None,
                published_at: None,
                categories,
                products: public_products,
            },
            blocked,
            pricing_snapshot_value,
        ))
    }

    async fn load_workspace_state(&self) -> Result<WorkspaceState> {
        let products = self.commerce_repo.list_canonical_products().await?;
        let packages = self.commerce_repo.list_canonical_packages().await?;
        let links = self.commerce_repo.list_package_supplier_links().await?;
        let offers = self.commerce_repo.list_offers(None, true, 5000).await?;
        let accounts = self.commerce_repo.list_supplier_accounts().await?;
        let fx_rates = self.commerce_repo.list_fx_rates().await?;
        let pricing_rules = self.commerce_repo.list_pricing_rules().await?;

        let offers_by_id = offers.into_iter().map(|o| (o.id, o)).collect();
        let accounts_by_id = accounts.into_iter().map(|a| (a.id, a)).collect();

        Ok(WorkspaceState {
            products,
            packages,
            links,
            offers_by_id,
            accounts_by_id,
            fx_rates,
            pricing_rules,
        })
    }

    async fn emit_audit(
        &self,
        actor_id: Uuid,
        event_type: &str,
        resource_type: &str,
        resource_id: &str,
        action: &str,
        details: Option<String>,
    ) {
        let mut evt = AuditEvent::new(event_type, resource_type, resource_id, action)
            .with_actor(actor_id.to_string(), "admin");
        if let Some(d) = details {
            evt = evt.with_details(d);
        }
        let _ = self.audit_repo.create(&evt).await;
    }
}

struct WorkspaceState {
    products: Vec<CanonicalProductRecord>,
    packages: Vec<CanonicalPackageRecord>,
    links: Vec<PackageSupplierLinkRecord>,
    offers_by_id: HashMap<Uuid, SupplierOfferRecord>,
    accounts_by_id: HashMap<Uuid, SupplierAccountRecord>,
    fx_rates: Vec<crate::domain::commerce::FxRateRecord>,
    pricing_rules: Vec<crate::domain::commerce::PricingRuleRecord>,
}

fn sort_links_for_ranking(links: &mut [PackageSupplierLinkRecord]) {
    links.sort_by(|a, b| {
        let role_rank = |r: PackageSupplierLinkRole| match r {
            PackageSupplierLinkRole::Primary => 0,
            PackageSupplierLinkRole::Backup => 1,
            PackageSupplierLinkRole::Alternative => 2,
        };
        role_rank(a.role)
            .cmp(&role_rank(b.role))
            .then_with(|| a.priority.cmp(&b.priority))
            .then_with(|| a.created_at.cmp(&b.created_at))
    });
}

fn build_workspace_linked_offers(
    raw_links: Vec<PackageSupplierLinkRecord>,
    state: &WorkspaceState,
) -> Vec<WorkspaceLinkedOfferDto> {
    let mut linked_offers = Vec::new();
    for link in raw_links {
        if let Some(offer) = state.offers_by_id.get(&link.supplier_offer_id) {
            if let Some(acc) = state.accounts_by_id.get(&offer.supplier_account_id) {
                linked_offers.push(WorkspaceLinkedOfferDto {
                    link,
                    offer: offer.clone(),
                    supplier_kind: acc.supplier_kind,
                    supplier_account_label: acc.account_label.clone(),
                });
            }
        }
    }
    linked_offers
}

/// Picks the active available offer (Primary before Backup by priority); falls back to highest-ranked
/// active Primary/Backup link with `available = false` so out-of-stock packages retain pricing visibility.
/// `Alternative` links are intentionally never auto-promoted over Primary/Backup without explicit promotion.
fn select_effective_offer(
    linked_offers: &[WorkspaceLinkedOfferDto],
) -> Option<(&WorkspaceLinkedOfferDto, bool)> {
    let active: Vec<&WorkspaceLinkedOfferDto> = linked_offers
        .iter()
        .filter(|l| l.link.is_active && !l.offer.is_excluded)
        .collect();

    if let Some(primary_avail) = active
        .iter()
        .copied()
        .find(|l| l.link.role == PackageSupplierLinkRole::Primary && l.offer.is_available)
    {
        return Some((primary_avail, true));
    }
    if let Some(backup_avail) = active
        .iter()
        .copied()
        .find(|l| l.link.role == PackageSupplierLinkRole::Backup && l.offer.is_available)
    {
        return Some((backup_avail, true));
    }
    active
        .iter()
        .copied()
        .find(|l| {
            matches!(
                l.link.role,
                PackageSupplierLinkRole::Primary | PackageSupplierLinkRole::Backup
            )
        })
        .map(|l| (l, false))
}

fn compute_package_price_any(
    product: &CanonicalProductRecord,
    pkg: &CanonicalPackageRecord,
    selected: Option<&WorkspaceLinkedOfferDto>,
    display_currency: &str,
    state: &WorkspaceState,
) -> Result<PriceCalculationBreakdown> {
    if let Some(sel) = selected {
        return compute_package_price(product, pkg, sel, display_currency, state);
    }

    let model = effective_source_model(product, pkg);
    if model != ProductSourceModel::Manual {
        return Err(AppError::validation(
            "No active Primary or Backup supplier offer linked",
        ));
    }

    let ctx = PricingContext {
        wholesale_cost: Decimal::ZERO,
        wholesale_currency: display_currency.to_string(),
        price_per: 1,
        quantity: 1,
        display_currency: display_currency.to_string(),
        canonical_package_id: Some(pkg.id),
        canonical_product_id: Some(product.id),
        supplier_offer_id: None,
        external_offer_key: None,
        category_id: Some(product.category_id.clone()),
        supplier_account_id: None,
        supplier_kind: None,
    };
    let breakdown =
        CommercePricingEngine::calculate_from_loaded(&ctx, &state.fx_rates, &state.pricing_rules)?;
    if !breakdown.is_manual_fixed_price {
        return Err(AppError::validation(
            "Manual package requires a pricing rule with a manual fixed selling price",
        ));
    }
    Ok(breakdown)
}

fn effective_source_model(
    product: &CanonicalProductRecord,
    pkg: &CanonicalPackageRecord,
) -> ProductSourceModel {
    pkg.source_model.unwrap_or(product.source_model)
}

fn default_product_field_policies(model: ProductSourceModel) -> BTreeMap<String, FieldSourcePolicy> {
    let mut map = BTreeMap::new();
    let desc_policy = match model {
        ProductSourceModel::SupplierBacked => FieldSourcePolicy::SupplierManaged,
        ProductSourceModel::Manual | ProductSourceModel::Hybrid => {
            FieldSourcePolicy::MulverseManaged
        }
    };
    map.insert("name_ar".to_string(), FieldSourcePolicy::MulverseManaged);
    map.insert("name_en".to_string(), FieldSourcePolicy::MulverseManaged);
    map.insert("description_ar".to_string(), desc_policy);
    map.insert("description_en".to_string(), desc_policy);
    map.insert("brand".to_string(), FieldSourcePolicy::MulverseManaged);
    map.insert("category".to_string(), FieldSourcePolicy::MulverseManaged);
    map
}

fn default_package_field_policies(model: ProductSourceModel) -> BTreeMap<String, FieldSourcePolicy> {
    let mut map = BTreeMap::new();
    match model {
        ProductSourceModel::Manual => {
            for k in [
                "name_ar",
                "name_en",
                "description_ar",
                "description_en",
                "duration",
                "warranty",
                "activation_mode",
                "account_type",
                "delivery_mode",
                "reliability",
                "quantity",
                "stock",
                "price",
                "attributes",
            ] {
                map.insert(k.to_string(), FieldSourcePolicy::MulverseManaged);
            }
        }
        ProductSourceModel::SupplierBacked => {
            map.insert("name_ar".to_string(), FieldSourcePolicy::MulverseManaged);
            map.insert("name_en".to_string(), FieldSourcePolicy::MulverseManaged);
            map.insert(
                "description_ar".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert(
                "description_en".to_string(),
                FieldSourcePolicy::SupplierManaged,
            );
            map.insert("duration".to_string(), FieldSourcePolicy::SupplierManaged);
            map.insert("warranty".to_string(), FieldSourcePolicy::SupplierManaged);
            map.insert(
                "activation_mode".to_string(),
                FieldSourcePolicy::SupplierManaged,
            );
            map.insert(
                "account_type".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert(
                "delivery_mode".to_string(),
                FieldSourcePolicy::SupplierManaged,
            );
            map.insert(
                "reliability".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert("quantity".to_string(), FieldSourcePolicy::SupplierManaged);
            map.insert("stock".to_string(), FieldSourcePolicy::Derived);
            map.insert("price".to_string(), FieldSourcePolicy::Derived);
            map.insert("attributes".to_string(), FieldSourcePolicy::MulverseManaged);
        }
        ProductSourceModel::Hybrid => {
            map.insert("name_ar".to_string(), FieldSourcePolicy::MulverseManaged);
            map.insert("name_en".to_string(), FieldSourcePolicy::MulverseManaged);
            map.insert(
                "description_ar".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert(
                "description_en".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert("duration".to_string(), FieldSourcePolicy::MulverseManaged);
            map.insert("warranty".to_string(), FieldSourcePolicy::MulverseManaged);
            map.insert(
                "activation_mode".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert(
                "account_type".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert(
                "delivery_mode".to_string(),
                FieldSourcePolicy::SupplierManaged,
            );
            map.insert(
                "reliability".to_string(),
                FieldSourcePolicy::MulverseManaged,
            );
            map.insert("quantity".to_string(), FieldSourcePolicy::SupplierManaged);
            map.insert("stock".to_string(), FieldSourcePolicy::Derived);
            map.insert("price".to_string(), FieldSourcePolicy::Derived);
            map.insert("attributes".to_string(), FieldSourcePolicy::MulverseManaged);
        }
    }
    map
}

fn build_mulverse_provenance(
    policies: &BTreeMap<String, FieldSourcePolicy>,
    actor_id: Uuid,
    now: chrono::DateTime<Utc>,
) -> BTreeMap<String, FieldProvenance> {
    let mut map = BTreeMap::new();
    for (field, policy) in policies {
        update_provenance_for_policy(&mut map, field, *policy, actor_id, now);
    }
    map
}

fn update_provenance_for_policy(
    provenance: &mut BTreeMap<String, FieldProvenance>,
    field: &str,
    policy: FieldSourcePolicy,
    actor_id: Uuid,
    now: chrono::DateTime<Utc>,
) {
    let is_locked = policy == FieldSourcePolicy::ManualLocked;
    provenance.insert(
        field.to_string(),
        FieldProvenance {
            policy,
            source_supplier_account_id: None,
            source_supplier_kind: None,
            source_offer_id: None,
            last_synced_at: None,
            sync_status: match policy {
                FieldSourcePolicy::ManualLocked => "locked".to_string(),
                FieldSourcePolicy::MulverseManaged => "mulverse".to_string(),
                FieldSourcePolicy::SupplierManaged | FieldSourcePolicy::Derived => {
                    "pending".to_string()
                }
            },
            locked_by: is_locked.then(|| actor_id.to_string()),
            locked_at: is_locked.then_some(now),
        },
    );
}

fn normalize_aliases(raw: Option<&[String]>, primary_slug: &str) -> Vec<String> {
    let Some(items) = raw else {
        return Vec::new();
    };
    let mut seen = HashSet::new();
    seen.insert(primary_slug.to_ascii_lowercase());
    let mut out = Vec::new();
    for item in items {
        let cleaned = item.trim().to_ascii_lowercase();
        if !cleaned.is_empty() && cleaned.len() <= 96 && seen.insert(cleaned.clone()) {
            out.push(cleaned);
        }
    }
    out
}

fn ensure_unique_product_slug_and_aliases(
    existing: &[CanonicalProductRecord],
    ignore_product_id: Option<Uuid>,
    slug: &str,
    aliases: &[String],
) -> Result<()> {
    let slug_l = slug.to_ascii_lowercase();
    let alias_set: HashSet<String> = aliases.iter().map(|a| a.to_ascii_lowercase()).collect();

    for prod in existing {
        if ignore_product_id == Some(prod.id) {
            continue;
        }
        let existing_slug_l = prod.slug.to_ascii_lowercase();
        if existing_slug_l == slug_l || alias_set.contains(&existing_slug_l) {
            return Err(AppError::validation(format!(
                "Canonical product slug or alias conflicts with existing Mulverse product '{}'",
                prod.slug
            )));
        }
        for existing_alias in &prod.aliases {
            let ea = existing_alias.to_ascii_lowercase();
            if ea == slug_l || alias_set.contains(&ea) {
                return Err(AppError::validation(format!(
                    "Canonical product slug or alias '{}' conflicts with alias of existing Mulverse product '{}'",
                    existing_alias, prod.slug
                )));
            }
        }
    }
    Ok(())
}

fn validate_optional_image_url(raw: Option<&str>) -> Result<Option<String>> {
    let Some(s) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    if s.len() > 512 {
        return Err(AppError::validation(
            "image_url must be 512 characters or fewer",
        ));
    }
    if s.starts_with('/') || s.starts_with("https://") {
        Ok(Some(s.to_string()))
    } else {
        Err(AppError::validation(
            "image_url must be a relative asset path starting with '/' or an https:// URL",
        ))
    }
}

fn validate_package_attributes(
    items: Vec<PackageAttributeDto>,
) -> Result<Vec<PackageAttributeDto>> {
    if items.len() > 24 {
        return Err(AppError::validation(
            "Package attributes cannot exceed 24 entries",
        ));
    }
    let mut out = Vec::with_capacity(items.len());
    for item in items {
        let id = item.id.trim().to_ascii_lowercase();
        let label_en = item.label_en.trim().to_string();
        let label_ar = item.label_ar.trim().to_string();
        let value_en = item.value_en.trim().to_string();
        let value_ar = item.value_ar.trim().to_string();
        if id.is_empty() || label_en.is_empty() || value_en.is_empty() {
            return Err(AppError::validation(
                "Each package attribute requires non-empty id, label_en, and value_en",
            ));
        }
        out.push(PackageAttributeDto {
            id,
            label_ar: if label_ar.is_empty() {
                label_en.clone()
            } else {
                label_ar
            },
            label_en,
            value_ar: if value_ar.is_empty() {
                value_en.clone()
            } else {
                value_ar
            },
            value_en,
        });
    }
    Ok(out)
}

fn compute_package_price(
    product: &CanonicalProductRecord,
    pkg: &CanonicalPackageRecord,
    selected: &WorkspaceLinkedOfferDto,
    display_currency: &str,
    state: &WorkspaceState,
) -> Result<PriceCalculationBreakdown> {
    let wholesale_cost = Decimal::from_str(selected.offer.wholesale_cost.trim()).map_err(|_| {
        AppError::validation(format!(
            "Invalid wholesale_cost on offer {}: {}",
            selected.offer.id, selected.offer.wholesale_cost
        ))
    })?;
    let ext_key = format!(
        "{}:{}",
        selected.supplier_kind.as_str(),
        selected.offer.external_product_id
    );
    let ctx = PricingContext {
        wholesale_cost,
        wholesale_currency: selected.offer.wholesale_currency.clone(),
        price_per: selected.offer.price_per.max(1),
        quantity: 1,
        display_currency: display_currency.to_string(),
        canonical_package_id: Some(pkg.id),
        canonical_product_id: Some(product.id),
        supplier_offer_id: Some(selected.offer.id),
        external_offer_key: Some(ext_key),
        category_id: Some(product.category_id.clone()),
        supplier_account_id: Some(selected.offer.supplier_account_id),
        supplier_kind: Some(selected.supplier_kind),
    };
    CommercePricingEngine::calculate_from_loaded(&ctx, &state.fx_rates, &state.pricing_rules)
}

fn validate_classification_compatibility(
    product_cls: OfferClassification,
    offer_cls: OfferClassification,
) -> Result<()> {
    if offer_cls == OfferClassification::ExcludedSocialBoost
        || offer_cls == OfferClassification::ExcludedTestItem
    {
        return Err(AppError::validation(
            "Excluded offers (social_boost/api_test) cannot be linked to storefront packages",
        ));
    }
    let product_is_proxy = product_cls == OfferClassification::ApiProxyService;
    let offer_is_proxy = offer_cls == OfferClassification::ApiProxyService;
    if product_is_proxy != offer_is_proxy {
        return Err(AppError::validation(
            "API proxy services and standard digital/official credit offers cannot be mixed in the same product",
        ));
    }
    Ok(())
}

pub fn validate_offer_package_compatibility(
    product: &CanonicalProductRecord,
    pkg: &CanonicalPackageRecord,
    offer: &SupplierOfferRecord,
) -> Result<()> {
    if offer.is_excluded {
        return Err(AppError::validation(format!(
            "Offer '{}' is excluded ({})",
            offer.name,
            offer.exclusion_reason.as_deref().unwrap_or("excluded")
        )));
    }
    validate_classification_compatibility(
        product.product_classification,
        offer.product_classification,
    )?;

    if let (Some(pv), Some(pu), Some(ov), Some(ou)) = (
        pkg.duration_value,
        pkg.duration_unit,
        offer.duration_value,
        offer.duration_unit,
    ) {
        if canonical_duration_days(pv, pu) != canonical_duration_days(ov, ou) {
            return Err(AppError::validation(format!(
                "Duration mismatch: package specifies {} {:?} while offer specifies {} {:?}",
                pv, pu, ov, ou
            )));
        }
    }

    if pkg.activation_mode != ActivationMode::Unspecified
        && offer.activation_mode != ActivationMode::Unspecified
        && pkg.activation_mode != offer.activation_mode
    {
        return Err(AppError::validation(format!(
            "Activation mode mismatch: package uses '{}' while offer requires '{}'",
            pkg.activation_mode.as_str(),
            offer.activation_mode.as_str()
        )));
    }

    Ok(())
}

fn canonical_duration_days(value: i32, unit: DurationUnit) -> i64 {
    match unit {
        DurationUnit::Day => i64::from(value),
        DurationUnit::Month => i64::from(value) * 30,
        DurationUnit::Year => i64::from(value) * 365,
    }
}

fn compute_catalog_diff(
    previous: Option<&PublishedStoreCatalogDto>,
    draft: &PublishedStoreCatalogDto,
    currency: &str,
) -> Vec<PublishPackageDiffItem> {
    let mut prev_map: BTreeMap<(String, String), &PublicStorePackageDto> = BTreeMap::new();
    if let Some(prev) = previous {
        for prod in &prev.products {
            for pkg in &prod.packages {
                prev_map.insert((prod.slug.clone(), pkg.slug.clone()), pkg);
            }
        }
    }

    let mut draft_map: BTreeMap<(String, String), &PublicStorePackageDto> = BTreeMap::new();
    for prod in &draft.products {
        for pkg in &prod.packages {
            draft_map.insert((prod.slug.clone(), pkg.slug.clone()), pkg);
        }
    }

    let mut diff = Vec::new();
    for ((prod_slug, pkg_slug), pkg) in &draft_map {
        match prev_map.get(&(prod_slug.clone(), pkg_slug.clone())) {
            None => diff.push(PublishPackageDiffItem {
                product_slug: prod_slug.clone(),
                package_slug: pkg_slug.clone(),
                change: "added".to_string(),
                previous_price: None,
                new_price: Some(pkg.price_amount.clone()),
                currency: pkg.price_currency.clone(),
            }),
            Some(old) => {
                if old.price_amount != pkg.price_amount
                    || old.price_currency != pkg.price_currency
                    || old.available != pkg.available
                    || old.stock_state != pkg.stock_state
                    || old.name_ar != pkg.name_ar
                    || old.name_en != pkg.name_en
                {
                    diff.push(PublishPackageDiffItem {
                        product_slug: prod_slug.clone(),
                        package_slug: pkg_slug.clone(),
                        change: "updated".to_string(),
                        previous_price: Some(old.price_amount.clone()),
                        new_price: Some(pkg.price_amount.clone()),
                        currency: pkg.price_currency.clone(),
                    });
                }
            }
        }
    }

    for ((prod_slug, pkg_slug), old) in &prev_map {
        if !draft_map.contains_key(&(prod_slug.clone(), pkg_slug.clone())) {
            diff.push(PublishPackageDiffItem {
                product_slug: prod_slug.clone(),
                package_slug: pkg_slug.clone(),
                change: "removed".to_string(),
                previous_price: Some(old.price_amount.clone()),
                new_price: None,
                currency: currency.to_string(),
            });
        }
    }

    diff
}

fn validate_category_id(raw: &str) -> Result<String> {
    let trimmed = raw.trim().to_ascii_lowercase();
    if VERIFIED_CATEGORIES.iter().any(|c| c.id == trimmed) {
        Ok(trimmed)
    } else {
        Err(AppError::validation(format!(
            "Unknown category_id '{raw}'; expected one of VERIFIED_CATEGORIES"
        )))
    }
}

fn infer_classification_from_category(category_id: &str) -> OfferClassification {
    if category_id == "api" {
        OfferClassification::ApiProxyService
    } else {
        OfferClassification::StandardDigital
    }
}

fn validate_optional_brand_slug(raw: Option<&str>) -> Result<Option<String>> {
    let Some(s) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    if let Some(verified) = find_verified_brand(s) {
        return Ok(Some(verified.slug.to_string()));
    }
    let normalized = normalize_slug(s, "brand_slug")?;
    Ok(Some(normalized))
}

fn normalize_slug(raw: &str, field: &str) -> Result<String> {
    let cleaned = raw.trim().to_ascii_lowercase();
    if cleaned.is_empty()
        || cleaned.len() > 96
        || !cleaned
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
        || cleaned.starts_with('-')
        || cleaned.ends_with('-')
    {
        return Err(AppError::validation(format!(
            "Invalid {field} '{raw}'; expected 1-96 kebab-case ASCII characters"
        )));
    }
    Ok(cleaned)
}

fn require_non_empty(raw: &str, field: &str) -> Result<String> {
    let cleaned = raw.trim().to_string();
    if cleaned.is_empty() {
        return Err(AppError::validation(format!("{field} cannot be empty")));
    }
    Ok(cleaned)
}

fn validate_catalog_status(raw: &str) -> Result<String> {
    let cleaned = raw.trim().to_ascii_lowercase();
    match cleaned.as_str() {
        "draft" | "ready" | "archived" => Ok(cleaned),
        _ => Err(AppError::validation(
            "status must be one of: draft, ready, archived",
        )),
    }
}

fn validate_warranty_kind(raw: &str) -> Result<String> {
    let cleaned = raw.trim().to_ascii_lowercase();
    match cleaned.as_str() {
        "none" | "full" | "partial" | "replacement" => Ok(cleaned),
        _ => Err(AppError::validation(
            "warranty_kind must be one of: none, full, partial, replacement",
        )),
    }
}

fn validate_duration_pair(
    value: Option<i32>,
    unit: Option<DurationUnit>,
) -> Result<(Option<i32>, Option<DurationUnit>)> {
    match (value, unit) {
        (None, None) => Ok((None, None)),
        (Some(v), Some(u)) => {
            if v <= 0 {
                return Err(AppError::validation(
                    "duration_value must be greater than zero",
                ));
            }
            Ok((Some(v), Some(u)))
        }
        _ => Err(AppError::validation(
            "duration_value and duration_unit must both be specified together",
        )),
    }
}

fn clean_optional_text(raw: Option<String>) -> Option<String> {
    raw.map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

fn clean_optional_json(raw: Option<&str>) -> Result<Option<String>> {
    let Some(s) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let _: serde_json::Value = serde_json::from_str(s)
        .map_err(|_| AppError::validation("metadata_json must be valid JSON"))?;
    Ok(Some(s.to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::commerce::tests::{InMemoryAuditRepo, InMemoryCommerceRepo};
    use crate::domain::commerce::{
        NormalizedSupplierOffer, PricingScopeType, ProfitMode, SupplierAccountRecord,
        SupplierAuthMode, SupplierConnectionStatus, SupplierKind, SupplierSnapshotRecord,
        UpsertFxRateInput, UpsertPricingRuleInput,
    };

    fn make_catalog_stack() -> (
        CommerceCatalogService,
        CommercePricingEngine,
        Arc<InMemoryCommerceRepo>,
    ) {
        let repo = Arc::new(InMemoryCommerceRepo::new());
        let audit = Arc::new(InMemoryAuditRepo::new());
        (
            CommerceCatalogService::new(repo.clone(), audit.clone()),
            CommercePricingEngine::new(repo.clone(), audit),
            repo,
        )
    }

    async fn seed_account_and_offers(
        repo: &InMemoryCommerceRepo,
        kind: SupplierKind,
        label: &str,
        offers: Vec<NormalizedSupplierOffer>,
    ) -> Vec<SupplierOfferRecord> {
        let acc = SupplierAccountRecord {
            id: Uuid::new_v4(),
            supplier_kind: kind,
            account_label: label.to_string(),
            base_url: kind.default_base_url().to_string(),
            auth_mode: SupplierAuthMode::HeaderBearer,
            api_key_ciphertext: None,
            api_key_hint: Some("****".to_string()),
            encryption_key_version: 1,
            enabled: true,
            sync_interval_secs: 300,
            default_currency: "USD".to_string(),
            timeout_ms: 10000,
            etag: None,
            connection_status: SupplierConnectionStatus::Healthy,
            last_sync_at: Some(Utc::now()),
            last_success_at: Some(Utc::now()),
            last_latency_ms: Some(100),
            last_error: None,
            rate_limit_until: None,
            wallet_balance: None,
            wallet_currency: None,
            metadata_json: None,
            created_at: Utc::now(),
            updated_at: Utc::now(),
        };
        repo.create_supplier_account(&acc).await.unwrap();
        let snap = SupplierSnapshotRecord {
            id: Uuid::new_v4(),
            supplier_account_id: acc.id,
            is_last_good: true,
            product_count: offers.len() as i32,
            raw_payload_json: "{}".to_string(),
            prices_updated_at: None,
            fetched_at: Utc::now(),
            latency_ms: Some(100),
            status: "healthy".to_string(),
            error_message: None,
        };
        repo.apply_healthy_catalog_sync(&acc, &snap, &offers, Utc::now())
            .await
            .unwrap();
        repo.list_offers_by_account(acc.id).await.unwrap()
    }

    fn simple_offer(
        ext_id: &str,
        name: &str,
        cost: &str,
        cls: OfferClassification,
        available: bool,
        excluded: bool,
    ) -> NormalizedSupplierOffer {
        NormalizedSupplierOffer {
            external_product_id: ext_id.to_string(),
            name: name.to_string(),
            description: Some(name.to_string()),
            category_hint: None,
            product_classification: cls,
            wholesale_cost: cost.to_string(),
            wholesale_currency: "USD".to_string(),
            reference_retail_price: None,
            stock_kind: StockKind::Finite,
            stock_quantity: Some(if available { 12 } else { 0 }),
            duration_value: Some(1),
            duration_unit: Some(DurationUnit::Month),
            warranty_kind: Some("full".to_string()),
            warranty_days: Some(30),
            warranty_summary: None,
            activation_mode: ActivationMode::Account,
            delivery_mode: None,
            min_quantity: 1,
            max_quantity: None,
            price_per: 1,
            promotions_json: None,
            requirements_json: None,
            raw_metadata_json: None,
            is_available: available,
            is_excluded: excluded,
            exclusion_reason: excluded.then(|| "social_boost".to_string()),
        }
    }

    #[tokio::test]
    async fn enforces_compatibility_guards_and_blocks_proxy_or_excluded_mixing() {
        let (catalog, _, repo) = make_catalog_stack();
        let actor = Uuid::new_v4();

        let offers = seed_account_and_offers(
            &repo,
            SupplierKind::Canboso,
            "main",
            vec![
                simple_offer(
                    "excluded-1",
                    "Instagram Followers",
                    "1",
                    OfferClassification::ExcludedSocialBoost,
                    true,
                    true,
                ),
                simple_offer(
                    "proxy-1",
                    "API Proxy Token",
                    "5",
                    OfferClassification::ApiProxyService,
                    true,
                    false,
                ),
                simple_offer(
                    "valid-30d",
                    "ChatGPT Plus 1 Month",
                    "14",
                    OfferClassification::StandardDigital,
                    true,
                    false,
                ),
            ],
        )
        .await;

        let prod = catalog
            .create_product(
                actor,
                CreateCanonicalProductInput {
                    slug: "chatgpt".to_string(),
                    brand_slug: Some("chatgpt".to_string()),
                    category_id: "ai".to_string(),
                    product_classification: Some(OfferClassification::StandardDigital),
                    source_model: Some(ProductSourceModel::Hybrid),
                    aliases: None,
                    image_url: None,
                    name_ar: "ChatGPT".to_string(),
                    name_en: "ChatGPT".to_string(),
                    description_ar: "ذكاء اصطناعي".to_string(),
                    description_en: "AI subscription".to_string(),
                    status: Some("ready".to_string()),
                    is_visible: Some(true),
                    featured: Some(true),
                    display_order: Some(1),
                    field_policies: None,
                    metadata_json: None,
                },
            )
            .await
            .unwrap();

        let pkg = catalog
            .create_package(
                actor,
                CreateCanonicalPackageInput {
                    canonical_product_id: prod.id,
                    slug: "plus-1m".to_string(),
                    name_ar: "بلس شهر".to_string(),
                    name_en: "Plus 1 Month".to_string(),
                    description_ar: None,
                    description_en: None,
                    duration_value: Some(3),
                    duration_unit: Some(DurationUnit::Month),
                    warranty_kind: Some("full".to_string()),
                    warranty_days: Some(90),
                    warranty_label_ar: None,
                    warranty_label_en: None,
                    activation_mode: ActivationMode::EmailService,
                    credit_amount: None,
                    credit_currency: None,
                    source_model: None,
                    account_type: None,
                    delivery_mode: None,
                    reliability_note_ar: None,
                    reliability_note_en: None,
                    manual_stock_kind: None,
                    manual_stock_quantity: None,
                    min_quantity: None,
                    max_quantity: None,
                    attributes: None,
                    field_policies: None,
                    is_visible: Some(true),
                    status: Some("ready".to_string()),
                    featured: Some(true),
                    display_order: Some(1),
                },
            )
            .await
            .unwrap();

        // Excluded offer fails
        assert!(
            catalog
                .attach_supplier_offer(
                    actor,
                    pkg.id,
                    AttachSupplierOfferInput {
                        supplier_offer_id: offers[0].id,
                        role: PackageSupplierLinkRole::Primary,
                        priority: None,
                        is_active: None,
                        notes: None,
                    },
                )
                .await
                .is_err()
        );

        // Proxy offer fails on StandardDigital product
        assert!(
            catalog
                .attach_supplier_offer(
                    actor,
                    pkg.id,
                    AttachSupplierOfferInput {
                        supplier_offer_id: offers[1].id,
                        role: PackageSupplierLinkRole::Primary,
                        priority: None,
                        is_active: None,
                        notes: None,
                    },
                )
                .await
                .is_err()
        );

        // Duration mismatch (3 months pkg vs 1 month offer) fails
        assert!(
            catalog
                .attach_supplier_offer(
                    actor,
                    pkg.id,
                    AttachSupplierOfferInput {
                        supplier_offer_id: offers[2].id,
                        role: PackageSupplierLinkRole::Primary,
                        priority: None,
                        is_active: None,
                        notes: None,
                    },
                )
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn previews_publishes_sanitized_catalog_and_supports_rollback() {
        let (catalog, pricing, repo) = make_catalog_stack();
        let actor = Uuid::new_v4();

        // Fail closed before publishing
        let before = catalog.get_public_store_catalog().await.unwrap();
        assert!(!before.available);
        assert!(before.products.is_empty());

        pricing
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "535".to_string(),
                    is_active: Some(true),
                    effective_at: None,
                    notes: None,
                },
            )
            .await
            .unwrap();
        pricing
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Global,
                    scope_target_id: "*".to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::Markup,
                    profit_value: Some("20".to_string()),
                    profit_fixed: None,
                    fixed_expense: None,
                    percent_expense: None,
                    transfer_fee_percent: None,
                    payment_fee_percent: None,
                    warranty_reserve_percent: None,
                    operational_expenses: None,
                    min_profit: None,
                    rounding_step: Some("50".to_string()),
                    rounding_mode: Some(crate::domain::commerce::PricingRoundingMode::Ceil),
                    fixed_sell_price: None,
                    fixed_sell_currency: None,
                    display_currency: "YER".to_string(),
                },
            )
            .await
            .unwrap();

        let offers = seed_account_and_offers(
            &repo,
            SupplierKind::Canboso,
            "acc1",
            vec![
                simple_offer(
                    "c1",
                    "ChatGPT Plus",
                    "10",
                    OfferClassification::StandardDigital,
                    false,
                    false,
                ),
                simple_offer(
                    "c2",
                    "ChatGPT Plus Backup",
                    "12",
                    OfferClassification::StandardDigital,
                    true,
                    false,
                ),
            ],
        )
        .await;

        let prod = catalog
            .create_product(
                actor,
                CreateCanonicalProductInput {
                    slug: "chatgpt".to_string(),
                    brand_slug: Some("chatgpt".to_string()),
                    category_id: "ai".to_string(),
                    product_classification: Some(OfferClassification::StandardDigital),
                    source_model: Some(ProductSourceModel::Hybrid),
                    aliases: Some(vec!["openai-chatgpt".to_string()]),
                    image_url: None,
                    name_ar: "ChatGPT".to_string(),
                    name_en: "ChatGPT".to_string(),
                    description_ar: "ذكاء".to_string(),
                    description_en: "AI".to_string(),
                    status: Some("ready".to_string()),
                    is_visible: Some(true),
                    featured: Some(true),
                    display_order: Some(1),
                    field_policies: None,
                    metadata_json: None,
                },
            )
            .await
            .unwrap();

        let pkg = catalog
            .create_package(
                actor,
                CreateCanonicalPackageInput {
                    canonical_product_id: prod.id,
                    slug: "plus-1m".to_string(),
                    name_ar: "بلس شهر".to_string(),
                    name_en: "Plus 1 Month".to_string(),
                    description_ar: None,
                    description_en: None,
                    duration_value: Some(1),
                    duration_unit: Some(DurationUnit::Month),
                    warranty_kind: Some("full".to_string()),
                    warranty_days: Some(30),
                    warranty_label_ar: None,
                    warranty_label_en: None,
                    activation_mode: ActivationMode::Account,
                    credit_amount: None,
                    credit_currency: None,
                    source_model: None,
                    account_type: Some("private".to_string()),
                    delivery_mode: Some("instant".to_string()),
                    reliability_note_ar: Some("موثوق ومضمون".to_string()),
                    reliability_note_en: Some("Verified & guaranteed".to_string()),
                    manual_stock_kind: None,
                    manual_stock_quantity: None,
                    min_quantity: Some(1),
                    max_quantity: Some(5),
                    attributes: Some(vec![PackageAttributeDto {
                        id: "region".to_string(),
                        label_ar: "المنطقة".to_string(),
                        label_en: "Region".to_string(),
                        value_ar: "عالمي".to_string(),
                        value_en: "Global".to_string(),
                    }]),
                    field_policies: None,
                    is_visible: Some(true),
                    status: Some("ready".to_string()),
                    featured: Some(true),
                    display_order: Some(1),
                },
            )
            .await
            .unwrap();

        // Primary out of stock ($10), Backup available ($12) => Backup fails over automatically!
        catalog
            .attach_supplier_offer(
                actor,
                pkg.id,
                AttachSupplierOfferInput {
                    supplier_offer_id: offers[0].id,
                    role: PackageSupplierLinkRole::Primary,
                    priority: Some(0),
                    is_active: Some(true),
                    notes: None,
                },
            )
            .await
            .unwrap();
        catalog
            .attach_supplier_offer(
                actor,
                pkg.id,
                AttachSupplierOfferInput {
                    supplier_offer_id: offers[1].id,
                    role: PackageSupplierLinkRole::Backup,
                    priority: Some(1),
                    is_active: Some(true),
                    notes: None,
                },
            )
            .await
            .unwrap();

        // Staging changes must still NOT appear publicly until published
        assert!(!catalog.get_public_store_catalog().await.unwrap().available);

        let preview = catalog.preview_publish_diff("YER").await.unwrap();
        assert_eq!(preview.ready_packages_count, 1);
        assert_eq!(preview.changes[0].change, "added");
        // $12 * 535 = 6420 + 20% = 7704 -> ceil 50 = 7750 YER
        assert_eq!(
            preview.draft_catalog.products[0].packages[0].price_amount,
            "7750"
        );

        let v1 = catalog
            .publish_catalog(actor, "YER", Some("Initial release".to_string()))
            .await
            .unwrap();
        assert_eq!(v1.version, 1);
        assert!(v1.pricing_snapshot_json.as_deref().is_some_and(|s| s.contains("fx_rates")));

        let live = catalog.get_public_store_catalog().await.unwrap();
        assert!(live.available);
        assert_eq!(live.snapshot_version, Some(1));
        assert_eq!(live.products[0].aliases, vec!["openai-chatgpt".to_string()]);
        assert_eq!(live.products[0].packages[0].account_type.as_deref(), Some("private"));
        assert_eq!(live.products[0].packages[0].available_quantity, Some(12));
        let serialized = serde_json::to_string(&live).unwrap();
        assert!(!serialized.contains("canboso"));
        assert!(!serialized.contains("wholesale"));
        assert!(!serialized.contains("net_profit"));
        assert!(!serialized.contains("fx_rate"));

        // Publish v2 with updated name, then rollback to v1
        catalog
            .update_package(
                actor,
                pkg.id,
                UpdateCanonicalPackageInput {
                    name_ar: Some("بلس المحدث".to_string()),
                    name_en: None,
                    description_ar: None,
                    description_en: None,
                    duration_value: None,
                    duration_unit: None,
                    warranty_kind: None,
                    warranty_days: None,
                    warranty_label_ar: None,
                    warranty_label_en: None,
                    activation_mode: None,
                    credit_amount: None,
                    credit_currency: None,
                    source_model: None,
                    account_type: None,
                    delivery_mode: None,
                    reliability_note_ar: None,
                    reliability_note_en: None,
                    manual_stock_kind: None,
                    manual_stock_quantity: None,
                    min_quantity: None,
                    max_quantity: None,
                    attributes: None,
                    field_policies: None,
                    lock_edited_fields: None,
                    is_visible: None,
                    status: None,
                    featured: None,
                    display_order: None,
                },
            )
            .await
            .unwrap();

        let v2 = catalog.publish_catalog(actor, "YER", None).await.unwrap();
        assert_eq!(v2.version, 2);
        assert_eq!(
            catalog.get_public_store_catalog().await.unwrap().products[0].packages[0].name_ar,
            "بلس المحدث"
        );

        let v3 = catalog.rollback_catalog(actor, 1, None).await.unwrap();
        assert_eq!(v3.version, 3);
        assert_eq!(v3.rolled_back_from_version, Some(1));
        assert!(v3.pricing_snapshot_json.is_some());
        assert_eq!(
            catalog.get_public_store_catalog().await.unwrap().products[0].packages[0].name_ar,
            "بلس شهر"
        );
    }

    #[tokio::test]
    async fn imports_64_storefront_products_idempotently_and_prevents_duplicates() {
        let (catalog, _, repo) = make_catalog_stack();
        let actor = Uuid::new_v4();

        let first = catalog.import_storefront_catalog(actor).await.unwrap();
        assert_eq!(first.total_storefront_products, 64);
        assert_eq!(first.imported_count, 64);
        assert_eq!(first.skipped_existing_count, 0);

        // Re-running is strictly idempotent and creates zero duplicates
        let second = catalog.import_storefront_catalog(actor).await.unwrap();
        assert_eq!(second.imported_count, 0);
        assert_eq!(second.skipped_existing_count, 64);
        assert_eq!(catalog.list_products().await.unwrap().len(), 64);

        // Creating a duplicate product matching an existing slug or alias is blocked
        let dup_slug = catalog
            .create_product(
                actor,
                CreateCanonicalProductInput {
                    slug: "chatgpt".to_string(),
                    brand_slug: Some("chatgpt".to_string()),
                    category_id: "ai".to_string(),
                    product_classification: None,
                    source_model: None,
                    aliases: None,
                    image_url: None,
                    name_ar: "شات جي بي تي".to_string(),
                    name_en: "ChatGPT".to_string(),
                    description_ar: "وصف".to_string(),
                    description_en: "desc".to_string(),
                    status: None,
                    is_visible: None,
                    featured: None,
                    display_order: None,
                    field_policies: None,
                    metadata_json: None,
                },
            )
            .await;
        assert!(dup_slug.is_err());

        // Mapping suggestion for a Canboso ChatGPT offer recommends linking to existing ChatGPT product!
        let offers = seed_account_and_offers(
            &repo,
            SupplierKind::Canboso,
            "acc-map",
            vec![simple_offer(
                "cgpt-1m",
                "ChatGPT Plus Private 1 Month",
                "15",
                OfferClassification::StandardDigital,
                true,
                false,
            )],
        )
        .await;
        let suggestion = catalog
            .suggest_mapping_for_offer(offers[0].id)
            .await
            .unwrap();
        assert_eq!(suggestion.recommended_action, "link_existing");
        assert_eq!(suggestion.candidates[0].slug, "chatgpt");

        // Map offer into existing ChatGPT product without creating a duplicate product
        let mapped = catalog
            .map_offer_to_catalog(
                actor,
                MapOfferToCatalogInput {
                    supplier_offer_id: offers[0].id,
                    mode: MapOfferMode::LinkExisting,
                    existing_product_id: Some(suggestion.candidates[0].product_id),
                    existing_package_id: None,
                    new_product: None,
                    new_package: Some(CreateCanonicalPackageInput {
                        canonical_product_id: Uuid::nil(),
                        slug: "plus-1m".to_string(),
                        name_ar: "بلس شهر".to_string(),
                        name_en: "Plus 1 Month".to_string(),
                        description_ar: None,
                        description_en: None,
                        duration_value: Some(1),
                        duration_unit: Some(DurationUnit::Month),
                        warranty_kind: Some("full".to_string()),
                        warranty_days: Some(30),
                        warranty_label_ar: None,
                        warranty_label_en: None,
                        activation_mode: ActivationMode::Account,
                        credit_amount: None,
                        credit_currency: None,
                        source_model: Some(ProductSourceModel::SupplierBacked),
                        account_type: Some("private".to_string()),
                        delivery_mode: None,
                        reliability_note_ar: None,
                        reliability_note_en: None,
                        manual_stock_kind: None,
                        manual_stock_quantity: None,
                        min_quantity: Some(1),
                        max_quantity: None,
                        attributes: None,
                        field_policies: None,
                        is_visible: Some(true),
                        status: Some("ready".to_string()),
                        featured: Some(true),
                        display_order: Some(1),
                    }),
                    role: PackageSupplierLinkRole::Primary,
                    priority: Some(0),
                    notes: None,
                },
            )
            .await
            .unwrap();
        assert_eq!(mapped.product.slug, "chatgpt");
        assert_eq!(catalog.list_products().await.unwrap().len(), 64);
    }

    #[tokio::test]
    async fn supports_manual_products_field_locks_sync_and_pricing_impact_preview() {
        let (catalog, pricing, repo) = make_catalog_stack();
        let actor = Uuid::new_v4();

        pricing
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "530".to_string(),
                    is_active: Some(true),
                    effective_at: None,
                    notes: None,
                },
            )
            .await
            .unwrap();
        pricing
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Global,
                    scope_target_id: "*".to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::Markup,
                    profit_value: Some("25".to_string()),
                    profit_fixed: None,
                    fixed_expense: None,
                    percent_expense: None,
                    transfer_fee_percent: None,
                    payment_fee_percent: None,
                    warranty_reserve_percent: None,
                    operational_expenses: None,
                    min_profit: None,
                    rounding_step: None,
                    rounding_mode: None,
                    fixed_sell_price: None,
                    fixed_sell_currency: None,
                    display_currency: "YER".to_string(),
                },
            )
            .await
            .unwrap();

        // 1. Manual-only product without any supplier link
        let manual_prod = catalog
            .create_product(
                actor,
                CreateCanonicalProductInput {
                    slug: "mulverse-vip".to_string(),
                    brand_slug: None,
                    category_id: "productivity".to_string(),
                    product_classification: Some(OfferClassification::StandardDigital),
                    source_model: Some(ProductSourceModel::Manual),
                    aliases: None,
                    image_url: Some("/brands/mulverse.svg".to_string()),
                    name_ar: "باقة مولفرس اليدوية".to_string(),
                    name_en: "Mulverse Manual Package".to_string(),
                    description_ar: "خدمة يدوية".to_string(),
                    description_en: "Manual service".to_string(),
                    status: Some("ready".to_string()),
                    is_visible: Some(true),
                    featured: Some(false),
                    display_order: Some(1),
                    field_policies: None,
                    metadata_json: None,
                },
            )
            .await
            .unwrap();

        let manual_pkg = catalog
            .create_package(
                actor,
                CreateCanonicalPackageInput {
                    canonical_product_id: manual_prod.id,
                    slug: "vip-on-demand".to_string(),
                    name_ar: "تفعيل يدوي".to_string(),
                    name_en: "Manual Activation".to_string(),
                    description_ar: None,
                    description_en: None,
                    duration_value: Some(1),
                    duration_unit: Some(DurationUnit::Month),
                    warranty_kind: Some("full".to_string()),
                    warranty_days: Some(30),
                    warranty_label_ar: None,
                    warranty_label_en: None,
                    activation_mode: ActivationMode::Manual,
                    credit_amount: None,
                    credit_currency: None,
                    source_model: Some(ProductSourceModel::Manual),
                    account_type: Some("private".to_string()),
                    delivery_mode: Some("manual_whatsapp".to_string()),
                    reliability_note_ar: None,
                    reliability_note_en: None,
                    manual_stock_kind: Some(StockKind::OnDemand),
                    manual_stock_quantity: None,
                    min_quantity: Some(1),
                    max_quantity: Some(3),
                    attributes: None,
                    field_policies: None,
                    is_visible: Some(true),
                    status: Some("ready".to_string()),
                    featured: Some(false),
                    display_order: Some(1),
                },
            )
            .await
            .unwrap();

        pricing
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Package,
                    scope_target_id: manual_pkg.id.to_string(),
                    priority: Some(10),
                    enabled: Some(true),
                    profit_mode: ProfitMode::Fixed,
                    profit_value: None,
                    profit_fixed: None,
                    fixed_expense: None,
                    percent_expense: None,
                    transfer_fee_percent: None,
                    payment_fee_percent: None,
                    warranty_reserve_percent: None,
                    operational_expenses: None,
                    min_profit: None,
                    rounding_step: None,
                    rounding_mode: None,
                    fixed_sell_price: Some("9500".to_string()),
                    fixed_sell_currency: Some("YER".to_string()),
                    display_currency: "YER".to_string(),
                },
            )
            .await
            .unwrap();

        // 2. Supplier-backed package with locked description_en & supplier-managed warranty/delivery_mode
        let offers = seed_account_and_offers(
            &repo,
            SupplierKind::StoreBat,
            "sb-1",
            vec![NormalizedSupplierOffer {
                delivery_mode: Some("auto_code".to_string()),
                warranty_summary: Some("Supplier 30-day warranty".to_string()),
                description: Some("Supplier raw text that must NOT overwrite locked field".to_string()),
                ..simple_offer(
                    "sb-100",
                    "Spotify 1M",
                    "4",
                    OfferClassification::StandardDigital,
                    true,
                    false,
                )
            }],
        )
        .await;

        let sp_prod = catalog
            .create_product(
                actor,
                CreateCanonicalProductInput {
                    slug: "spotify".to_string(),
                    brand_slug: Some("spotify".to_string()),
                    category_id: "music".to_string(),
                    product_classification: Some(OfferClassification::StandardDigital),
                    source_model: Some(ProductSourceModel::SupplierBacked),
                    aliases: None,
                    image_url: None,
                    name_ar: "سبوتيفاي".to_string(),
                    name_en: "Spotify".to_string(),
                    description_ar: "موسيقى".to_string(),
                    description_en: "Music".to_string(),
                    status: Some("ready".to_string()),
                    is_visible: Some(true),
                    featured: Some(false),
                    display_order: Some(2),
                    field_policies: None,
                    metadata_json: None,
                },
            )
            .await
            .unwrap();

        let sp_pkg = catalog
            .create_package(
                actor,
                CreateCanonicalPackageInput {
                    canonical_product_id: sp_prod.id,
                    slug: "ind-1m".to_string(),
                    name_ar: "فردي شهر".to_string(),
                    name_en: "Individual 1M".to_string(),
                    description_ar: Some("وصف مولفرس".to_string()),
                    description_en: Some("Curated Mulverse Description".to_string()),
                    duration_value: Some(1),
                    duration_unit: Some(DurationUnit::Month),
                    warranty_kind: Some("none".to_string()),
                    warranty_days: None,
                    warranty_label_ar: None,
                    warranty_label_en: None,
                    activation_mode: ActivationMode::Account,
                    credit_amount: None,
                    credit_currency: None,
                    source_model: Some(ProductSourceModel::SupplierBacked),
                    account_type: None,
                    delivery_mode: None,
                    reliability_note_ar: None,
                    reliability_note_en: None,
                    manual_stock_kind: None,
                    manual_stock_quantity: None,
                    min_quantity: Some(1),
                    max_quantity: None,
                    attributes: None,
                    field_policies: None,
                    is_visible: Some(true),
                    status: Some("ready".to_string()),
                    featured: Some(false),
                    display_order: Some(1),
                },
            )
            .await
            .unwrap();

        // Lock description_en manually so sync preserves it while updating unlocked supplier fields
        catalog
            .update_package(
                actor,
                sp_pkg.id,
                UpdateCanonicalPackageInput {
                    name_ar: None,
                    name_en: None,
                    description_ar: None,
                    description_en: Some("Curated Mulverse Description".to_string()),
                    duration_value: None,
                    duration_unit: None,
                    warranty_kind: None,
                    warranty_days: None,
                    warranty_label_ar: None,
                    warranty_label_en: None,
                    activation_mode: None,
                    credit_amount: None,
                    credit_currency: None,
                    source_model: None,
                    account_type: None,
                    delivery_mode: None,
                    reliability_note_ar: None,
                    reliability_note_en: None,
                    manual_stock_kind: None,
                    manual_stock_quantity: None,
                    min_quantity: None,
                    max_quantity: None,
                    attributes: None,
                    field_policies: None,
                    lock_edited_fields: Some(true),
                    is_visible: None,
                    status: None,
                    featured: None,
                    display_order: None,
                },
            )
            .await
            .unwrap();

        catalog
            .attach_supplier_offer(
                actor,
                sp_pkg.id,
                AttachSupplierOfferInput {
                    supplier_offer_id: offers[0].id,
                    role: PackageSupplierLinkRole::Primary,
                    priority: Some(0),
                    is_active: Some(true),
                    notes: None,
                },
            )
            .await
            .unwrap();

        let sync_res = catalog.sync_package_fields(actor, sp_pkg.id).await.unwrap();
        assert_eq!(sync_res.fields_preserved_locked, 1);
        assert!(sync_res.fields_updated >= 2); // delivery_mode + warranty updated!

        let refreshed = repo
            .find_canonical_package_by_id(sp_pkg.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(
            refreshed.description_en.as_deref(),
            Some("Curated Mulverse Description")
        );
        assert_eq!(refreshed.delivery_mode.as_deref(), Some("auto_code"));
        assert_eq!(refreshed.warranty_kind, "full");
        assert_eq!(refreshed.sync_status, "synced_with_locks");

        // Publish preview includes BOTH the manual package (9500 YER, on_demand) AND supplier-backed package
        let preview = catalog.preview_publish_diff("YER").await.unwrap();
        assert_eq!(preview.ready_products_count, 2);
        assert_eq!(preview.ready_packages_count, 2);
        let pub_manual = preview
            .draft_catalog
            .products
            .iter()
            .find(|p| p.slug == "mulverse-vip")
            .unwrap();
        assert_eq!(pub_manual.packages[0].price_amount, "9500");
        assert_eq!(pub_manual.packages[0].stock_state, "on_demand");

        // Compare pricing impact with higher USD->YER FX rate (530 -> 600)
        let impact = catalog
            .compare_pricing_impact(PricingImpactComparisonInput {
                display_currency: "YER".to_string(),
                candidate_fx_rate: Some(UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "600".to_string(),
                    is_active: Some(true),
                    effective_at: None,
                    notes: None,
                }),
                candidate_rule: None,
            })
            .await
            .unwrap();
        assert_eq!(impact.total_packages, 2);
        // Manual fixed-price YER package stays 9500; Spotify ($4 * 530 * 1.25 = 2650 -> $4 * 600 * 1.25 = 3000) changes by +350
        assert_eq!(impact.changed_packages, 1);
        let sp_row = impact
            .rows
            .iter()
            .find(|r| r.product_slug == "spotify")
            .unwrap();
        assert_eq!(sp_row.before.as_ref().unwrap().sell_price, "2650");
        assert_eq!(sp_row.after.as_ref().unwrap().sell_price, "3000");
        assert_eq!(sp_row.price_delta.as_deref(), Some("350"));
    }
}
