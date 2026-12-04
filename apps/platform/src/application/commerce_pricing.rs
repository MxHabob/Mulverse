use std::str::FromStr;
use std::sync::Arc;

use chrono::{DateTime, Utc};
use rust_decimal::{Decimal, RoundingStrategy};
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::commerce::{
    CommerceRepository, FxRateHistoryRecord, FxRateRecord, OperationalExpenseItem,
    OperationalExpenseLineItem, OperationalExpenseMode, PriceCalculationBreakdown,
    PriceSimulationInput, PricingRoundingMode, PricingRuleRecord, PricingScopeType, ProfitMode,
    SupplierKind, UpsertFxRateInput, UpsertPricingRuleInput,
};
use crate::error::{AppError, Result};

/// Context required to evaluate pricing rules for a supplier offer / canonical package.
#[derive(Debug, Clone)]
pub struct PricingContext {
    pub wholesale_cost: Decimal,
    pub wholesale_currency: String,
    pub price_per: i32,
    pub quantity: i32,
    pub display_currency: String,
    pub canonical_package_id: Option<Uuid>,
    pub canonical_product_id: Option<Uuid>,
    pub supplier_offer_id: Option<Uuid>,
    pub external_offer_key: Option<String>,
    pub category_id: Option<String>,
    pub supplier_account_id: Option<Uuid>,
    pub supplier_kind: Option<SupplierKind>,
}

pub struct CommercePricingEngine {
    commerce_repo: Arc<dyn CommerceRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl CommercePricingEngine {
    pub fn new(
        commerce_repo: Arc<dyn CommerceRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            commerce_repo,
            audit_repo,
        }
    }

    pub async fn list_fx_rates(&self) -> Result<Vec<FxRateRecord>> {
        self.commerce_repo.list_fx_rates().await
    }

    pub async fn list_fx_rate_history(&self, limit: u64) -> Result<Vec<FxRateHistoryRecord>> {
        self.commerce_repo
            .list_fx_rate_history(limit.clamp(1, 200))
            .await
    }

    pub async fn upsert_fx_rate(
        &self,
        actor_id: Uuid,
        input: UpsertFxRateInput,
    ) -> Result<FxRateRecord> {
        let from_currency = normalize_currency_code(&input.from_currency)?;
        let to_currency = normalize_currency_code(&input.to_currency)?;
        if from_currency == to_currency {
            return Err(AppError::validation(
                "FX rate source and target currencies must differ",
            ));
        }

        let rate = parse_positive_decimal(&input.rate, "rate")?;
        let now = Utc::now();
        let effective_at = input.effective_at.unwrap_or(now);
        let record = FxRateRecord {
            id: Uuid::new_v4(),
            from_currency: from_currency.clone(),
            to_currency: to_currency.clone(),
            rate: fmt_decimal(rate),
            is_active: input.is_active.unwrap_or(true),
            notes: clean_optional_text(input.notes),
            updated_by: Some(actor_id.to_string()),
            effective_at,
            created_at: now,
            updated_at: now,
        };

        let saved = self.commerce_repo.upsert_fx_rate(&record).await?;
        let _ = self
            .audit_repo
            .create(
                &AuditEvent::new(
                    "commerce.fx_rate.upserted",
                    "commerce_fx_rate",
                    saved.id.to_string(),
                    "upsert",
                )
                .with_actor(actor_id.to_string(), "admin")
                .with_details(
                    serde_json::json!({
                        "pair": format!("{}/{}", saved.from_currency, saved.to_currency),
                        "rate": saved.rate,
                        "is_active": saved.is_active,
                        "effective_at": saved.effective_at,
                    })
                    .to_string(),
                ),
            )
            .await;

        Ok(saved)
    }

    pub async fn delete_fx_rate(&self, actor_id: Uuid, id: Uuid) -> Result<()> {
        self.commerce_repo.delete_fx_rate(id).await?;
        let _ = self
            .audit_repo
            .create(
                &AuditEvent::new(
                    "commerce.fx_rate.deleted",
                    "commerce_fx_rate",
                    id.to_string(),
                    "delete",
                )
                .with_actor(actor_id.to_string(), "admin"),
            )
            .await;
        Ok(())
    }

    pub async fn list_pricing_rules(&self) -> Result<Vec<PricingRuleRecord>> {
        self.commerce_repo.list_pricing_rules().await
    }

    pub async fn upsert_pricing_rule(
        &self,
        actor_id: Uuid,
        input: UpsertPricingRuleInput,
    ) -> Result<PricingRuleRecord> {
        let display_currency = normalize_currency_code(&input.display_currency)?;
        let rule = build_validated_rule(actor_id, input, &display_currency)?;
        let saved = self.commerce_repo.upsert_pricing_rule(&rule).await?;

        let _ = self
            .audit_repo
            .create(
                &AuditEvent::new(
                    "commerce.pricing_rule.upserted",
                    "commerce_pricing_rule",
                    saved.id.to_string(),
                    "upsert",
                )
                .with_actor(actor_id.to_string(), "admin")
                .with_details(
                    serde_json::json!({
                        "scope_type": saved.scope_type.as_str(),
                        "scope_target_id": saved.scope_target_id,
                        "display_currency": saved.display_currency,
                        "profit_mode": saved.profit_mode.as_str(),
                        "enabled": saved.enabled,
                    })
                    .to_string(),
                ),
            )
            .await;

        Ok(saved)
    }

    pub async fn delete_pricing_rule(&self, actor_id: Uuid, id: Uuid) -> Result<()> {
        self.commerce_repo.delete_pricing_rule(id).await?;
        let _ = self
            .audit_repo
            .create(
                &AuditEvent::new(
                    "commerce.pricing_rule.deleted",
                    "commerce_pricing_rule",
                    id.to_string(),
                    "delete",
                )
                .with_actor(actor_id.to_string(), "admin"),
            )
            .await;
        Ok(())
    }

    /// Simulates full decimal price calculation either from a live supplier offer or manual cost input,
    /// optionally overriding the stored pricing rule without persisting changes.
    pub async fn simulate_price(
        &self,
        input: PriceSimulationInput,
    ) -> Result<PriceCalculationBreakdown> {
        let display_currency = normalize_currency_code(&input.display_currency)?;

        let (
            wholesale_cost,
            wholesale_currency,
            default_price_per,
            supplier_offer_id,
            external_offer_key,
            inferred_account_id,
            inferred_supplier_kind,
            inferred_category_id,
        ) = if let Some(offer_id) = input.supplier_offer_id {
            let offer = self
                .commerce_repo
                .find_offer_by_id(offer_id)
                .await?
                .ok_or_else(|| AppError::not_found("supplier_offer", offer_id.to_string()))?;
            let account = self
                .commerce_repo
                .find_supplier_account_by_id(offer.supplier_account_id)
                .await?;
            let cost_raw = input
                .wholesale_cost
                .as_deref()
                .unwrap_or(&offer.wholesale_cost);
            let cost = parse_non_negative_decimal(cost_raw, "wholesale_cost")?;
            let currency = normalize_currency_code(
                input
                    .wholesale_currency
                    .as_deref()
                    .unwrap_or(&offer.wholesale_currency),
            )?;
            let kind = account.as_ref().map(|a| a.supplier_kind);
            let ext_key = kind.map(|k| format!("{}:{}", k.as_str(), offer.external_product_id));
            (
                cost,
                currency,
                offer.price_per.max(1),
                Some(offer.id),
                ext_key,
                Some(offer.supplier_account_id),
                kind,
                offer.category_hint,
            )
        } else {
            let cost_str = input.wholesale_cost.as_deref().ok_or_else(|| {
                AppError::validation(
                    "Provide either supplier_offer_id or wholesale_cost for simulation",
                )
            })?;
            let cost = parse_non_negative_decimal(cost_str, "wholesale_cost")?;
            let currency_str = input.wholesale_currency.as_deref().ok_or_else(|| {
                AppError::validation("wholesale_currency is required when simulating custom cost")
            })?;
            let currency = normalize_currency_code(currency_str)?;
            (cost, currency, 1, None, None, None, None, None)
        };

        let fx_rates = self.commerce_repo.list_fx_rates().await?;
        let rules = if let Some(override_rule) = input.rule_override {
            let override_currency = normalize_currency_code(&override_rule.display_currency)?;
            let built = build_validated_rule(Uuid::nil(), override_rule, &override_currency)?;
            vec![built]
        } else {
            self.commerce_repo.list_pricing_rules().await?
        };

        let ctx = PricingContext {
            wholesale_cost,
            wholesale_currency,
            price_per: input.price_per.unwrap_or(default_price_per).max(1),
            quantity: input.quantity.unwrap_or(1).max(1),
            display_currency,
            canonical_package_id: input.canonical_package_id,
            canonical_product_id: input.canonical_product_id,
            supplier_offer_id,
            external_offer_key,
            category_id: input.category_id.or(inferred_category_id),
            supplier_account_id: inferred_account_id,
            supplier_kind: input.supplier_kind.or(inferred_supplier_kind),
        };

        Self::calculate_from_loaded(&ctx, &fx_rates, &rules)
    }

    pub async fn calculate_for_context(
        &self,
        ctx: &PricingContext,
    ) -> Result<PriceCalculationBreakdown> {
        let fx_rates = self.commerce_repo.list_fx_rates().await?;
        let rules = self.commerce_repo.list_pricing_rules().await?;
        Self::calculate_from_loaded(ctx, &fx_rates, &rules)
    }

    /// Pure deterministic decimal calculation operating on pre-fetched FX rates and rules.
    pub fn calculate_from_loaded(
        ctx: &PricingContext,
        fx_rates: &[FxRateRecord],
        rules: &[PricingRuleRecord],
    ) -> Result<PriceCalculationBreakdown> {
        let wholesale_currency = normalize_currency_code(&ctx.wholesale_currency)?;
        let display_currency = normalize_currency_code(&ctx.display_currency)?;
        if ctx.wholesale_cost < Decimal::ZERO {
            return Err(AppError::validation("wholesale_cost cannot be negative"));
        }

        let price_per = ctx.price_per.max(1);
        let quantity = ctx.quantity.max(1);
        let unit_wholesale_cost =
            (ctx.wholesale_cost / Decimal::from(price_per)) * Decimal::from(quantity);

        let resolved_fx = resolve_fx_rate_meta(&wholesale_currency, &display_currency, fx_rates)?;
        let fx_rate = resolved_fx.rate;
        let fx_resolution_kind = resolved_fx.resolution_kind;

        let base_cost_display = unit_wholesale_cost * fx_rate;
        let selected_rule = select_matching_rule(ctx, &display_currency, base_cost_display, rules)?;

        let fixed_expense =
            parse_opt_non_negative(selected_rule.fixed_expense.as_deref(), "fixed_expense")?;
        let percent_expense_rate =
            parse_opt_non_negative(selected_rule.percent_expense.as_deref(), "percent_expense")?;
        let transfer_fee_rate = parse_opt_non_negative(
            selected_rule.transfer_fee_percent.as_deref(),
            "transfer_fee_percent",
        )?;
        let payment_fee_rate = parse_opt_non_negative(
            selected_rule.payment_fee_percent.as_deref(),
            "payment_fee_percent",
        )?;
        let warranty_reserve_rate = parse_opt_non_negative(
            selected_rule.warranty_reserve_percent.as_deref(),
            "warranty_reserve_percent",
        )?;

        let hundred = Decimal::from(100);
        let percent_expense_amount = base_cost_display * (percent_expense_rate / hundred);
        let transfer_fee_amount = base_cost_display * (transfer_fee_rate / hundred);
        let payment_fee_amount = base_cost_display * (payment_fee_rate / hundred);
        let warranty_reserve_amount = base_cost_display * (warranty_reserve_rate / hundred);

        let mut other_expenses_amount = Decimal::ZERO;
        let mut other_expenses_breakdown = Vec::with_capacity(selected_rule.operational_expenses.len());
        for item in &selected_rule.operational_expenses {
            let val = parse_non_negative_decimal(&item.value, "operational_expense.value")?;
            let amount = match item.mode {
                OperationalExpenseMode::Fixed => val,
                OperationalExpenseMode::Percent => base_cost_display * (val / hundred),
            };
            other_expenses_amount += amount;
            other_expenses_breakdown.push(OperationalExpenseLineItem {
                name: item.name.clone(),
                mode: item.mode,
                configured_value: fmt_decimal(val),
                amount: fmt_money(amount),
            });
        }

        let total_expenses = fixed_expense
            + percent_expense_amount
            + transfer_fee_amount
            + payment_fee_amount
            + warranty_reserve_amount
            + other_expenses_amount;

        let landed_cost = base_cost_display + total_expenses;

        let min_profit = parse_opt_non_negative(selected_rule.min_profit.as_deref(), "min_profit")?;

        let (
            raw_profit_before_guard,
            min_profit_guard_applied,
            pre_rounding_price,
            rounding_applied,
            is_manual_fixed_price,
            sell_price,
        ) = if let Some(fixed_sell_raw) = selected_rule.fixed_sell_price.as_deref() {
            let fixed_sell = parse_positive_decimal(fixed_sell_raw, "fixed_sell_price")?;
            let sell_in_display =
                if let Some(fixed_curr_raw) = selected_rule.fixed_sell_currency.as_deref() {
                    let fixed_curr = normalize_currency_code(fixed_curr_raw)?;
                    if fixed_curr != display_currency {
                        let (conv, _) = resolve_fx_rate(&fixed_curr, &display_currency, fx_rates)?;
                        fixed_sell * conv
                    } else {
                        fixed_sell
                    }
                } else {
                    fixed_sell
                };
            let manual_profit = sell_in_display - landed_cost;
            (
                manual_profit,
                false,
                sell_in_display,
                false,
                true,
                sell_in_display,
            )
        } else {
            let raw_profit = compute_profit_from_rule(selected_rule, landed_cost)?;
            let mut min_guard_applied = false;
            let effective_profit = if min_profit > raw_profit {
                min_guard_applied = true;
                min_profit
            } else {
                raw_profit
            };
            let pre_round = landed_cost + effective_profit;

            let (mut rounded_price, did_round) =
                if let Some(step_raw) = selected_rule.rounding_step.as_deref() {
                    let step = parse_positive_decimal(step_raw, "rounding_step")?;
                    let mode = selected_rule
                        .rounding_mode
                        .unwrap_or(PricingRoundingMode::Round);
                    let rounded = apply_rounding(pre_round, step, mode)?;
                    (rounded, rounded != pre_round)
                } else {
                    let normalized =
                        pre_round.round_dp_with_strategy(4, RoundingStrategy::MidpointAwayFromZero);
                    (normalized, false)
                };

            // Post-rounding min_profit guard ensures Floor/Round never dips below min_profit.
            if min_profit > Decimal::ZERO && (rounded_price - landed_cost) < min_profit {
                min_guard_applied = true;
                let required_min_sell = landed_cost + min_profit;
                rounded_price = if let Some(step_raw) = selected_rule.rounding_step.as_deref() {
                    let step = parse_positive_decimal(step_raw, "rounding_step")?;
                    apply_rounding(required_min_sell, step, PricingRoundingMode::Ceil)?
                } else {
                    required_min_sell
                        .round_dp_with_strategy(4, RoundingStrategy::MidpointAwayFromZero)
                };
            }

            (
                raw_profit,
                min_guard_applied,
                pre_round,
                did_round,
                false,
                rounded_price,
            )
        };

        let net_profit = sell_price - landed_cost;
        let is_loss_warning = net_profit < Decimal::ZERO;
        let actual_markup_percent = if landed_cost > Decimal::ZERO {
            (net_profit / landed_cost) * hundred
        } else {
            Decimal::ZERO
        };
        let actual_margin_percent = if sell_price > Decimal::ZERO {
            (net_profit / sell_price) * hundred
        } else {
            Decimal::ZERO
        };

        Ok(PriceCalculationBreakdown {
            display_currency,
            wholesale_currency,
            wholesale_cost_original: fmt_decimal(ctx.wholesale_cost),
            price_per,
            quantity,
            unit_wholesale_cost: fmt_decimal(unit_wholesale_cost),
            fx_rate_id: resolved_fx.fx_rate_id,
            fx_rate_used: fmt_decimal(fx_rate),
            fx_resolution_kind: fx_resolution_kind.to_string(),
            fx_rate_effective_at: resolved_fx.effective_at,
            base_cost_display: fmt_money(base_cost_display),
            fixed_expense: fmt_money(fixed_expense),
            percent_expense_amount: fmt_money(percent_expense_amount),
            transfer_fee_amount: fmt_money(transfer_fee_amount),
            payment_fee_amount: fmt_money(payment_fee_amount),
            warranty_reserve_amount: fmt_money(warranty_reserve_amount),
            other_expenses_amount: fmt_money(other_expenses_amount),
            other_expenses_breakdown,
            total_expenses: fmt_money(total_expenses),
            landed_cost: fmt_money(landed_cost),
            applied_rule_id: (selected_rule.id != Uuid::nil()).then_some(selected_rule.id),
            applied_scope_type: selected_rule.scope_type,
            applied_scope_target_id: selected_rule.scope_target_id.clone(),
            profit_mode: selected_rule.profit_mode,
            raw_profit_before_guard: fmt_money(raw_profit_before_guard),
            min_profit_guard_applied,
            pre_rounding_price: fmt_money(pre_rounding_price),
            rounding_applied,
            is_manual_fixed_price,
            sell_price: fmt_money(sell_price),
            net_profit: fmt_money(net_profit),
            actual_markup_percent: fmt_percent(actual_markup_percent),
            actual_margin_percent: fmt_percent(actual_margin_percent),
            is_loss_warning,
        })
    }
}

pub struct ResolvedFxRate {
    pub rate: Decimal,
    pub resolution_kind: &'static str,
    pub fx_rate_id: Option<Uuid>,
    pub effective_at: Option<DateTime<Utc>>,
}

pub fn resolve_fx_rate(
    from: &str,
    to: &str,
    rates: &[FxRateRecord],
) -> Result<(Decimal, &'static str)> {
    let resolved = resolve_fx_rate_meta(from, to, rates)?;
    Ok((resolved.rate, resolved.resolution_kind))
}

pub fn resolve_fx_rate_meta(
    from: &str,
    to: &str,
    rates: &[FxRateRecord],
) -> Result<ResolvedFxRate> {
    let from = from.trim().to_ascii_uppercase();
    let to = to.trim().to_ascii_uppercase();

    if from == to {
        return Ok(ResolvedFxRate {
            rate: Decimal::ONE,
            resolution_kind: "same_currency",
            fx_rate_id: None,
            effective_at: None,
        });
    }

    if let Some(direct) = resolve_direct_or_inverse_meta(&from, &to, rates)? {
        return Ok(direct);
    }

    // Fail-closed cross-rate through USD only when both legs are explicitly configured and active.
    if from != "USD" && to != "USD" {
        if let (Some(to_usd), Some(from_usd)) = (
            resolve_direct_or_inverse_meta(&from, "USD", rates)?,
            resolve_direct_or_inverse_meta("USD", &to, rates)?,
        ) {
            let effective_at = match (to_usd.effective_at, from_usd.effective_at) {
                (Some(a), Some(b)) => Some(a.max(b)),
                (a, b) => a.or(b),
            };
            return Ok(ResolvedFxRate {
                rate: to_usd.rate * from_usd.rate,
                resolution_kind: "cross_via_usd",
                fx_rate_id: from_usd.fx_rate_id.or(to_usd.fx_rate_id),
                effective_at,
            });
        }
    }

    Err(AppError::validation(format!(
        "Missing active FX rate for {from} -> {to}; configure FX rate in Commerce Pricing"
    )))
}

fn resolve_direct_or_inverse_meta(
    from: &str,
    to: &str,
    rates: &[FxRateRecord],
) -> Result<Option<ResolvedFxRate>> {
    if let Some(direct) = rates.iter().find(|r| {
        r.is_active
            && r.from_currency.eq_ignore_ascii_case(from)
            && r.to_currency.eq_ignore_ascii_case(to)
    }) {
        let rate = parse_positive_decimal(&direct.rate, "fx_rate")?;
        return Ok(Some(ResolvedFxRate {
            rate,
            resolution_kind: "direct",
            fx_rate_id: Some(direct.id),
            effective_at: Some(direct.effective_at),
        }));
    }

    if let Some(inverse) = rates.iter().find(|r| {
        r.is_active
            && r.from_currency.eq_ignore_ascii_case(to)
            && r.to_currency.eq_ignore_ascii_case(from)
    }) {
        let raw = parse_positive_decimal(&inverse.rate, "fx_rate")?;
        return Ok(Some(ResolvedFxRate {
            rate: Decimal::ONE / raw,
            resolution_kind: "inverse",
            fx_rate_id: Some(inverse.id),
            effective_at: Some(inverse.effective_at),
        }));
    }

    Ok(None)
}

fn select_matching_rule<'a>(
    ctx: &PricingContext,
    display_currency: &str,
    base_cost_display: Decimal,
    rules: &'a [PricingRuleRecord],
) -> Result<&'a PricingRuleRecord> {
    let candidates: Vec<&PricingRuleRecord> = rules
        .iter()
        .filter(|r| r.enabled && r.display_currency.eq_ignore_ascii_case(display_currency))
        .collect();

    // If caller supplied a transient single-rule override (id == Uuid::nil()), use it directly.
    if candidates.len() == 1 && candidates[0].id == Uuid::nil() {
        return Ok(candidates[0]);
    }

    let pkg_str = ctx.canonical_package_id.map(|id| id.to_string());
    let prod_str = ctx.canonical_product_id.map(|id| id.to_string());
    let offer_id_str = ctx.supplier_offer_id.map(|id| id.to_string());
    let account_target = ctx.supplier_account_id.map(|id| format!("account:{id}"));
    let kind_target = ctx.supplier_kind.map(|k| k.as_str().to_string());

    let pick_highest =
        |scope: PricingScopeType, target_matches: &[&str]| -> Option<&'a PricingRuleRecord> {
            candidates
                .iter()
                .copied()
                .filter(|r| {
                    r.scope_type == scope
                        && target_matches
                            .iter()
                            .any(|t| r.scope_target_id.eq_ignore_ascii_case(t))
                })
                .max_by_key(|r| (r.priority, r.updated_at))
        };

    // 1. Manual override: package first, then product
    if let Some(pkg) = pkg_str.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Manual, &[pkg]) {
            return Ok(r);
        }
    }
    if let Some(prod) = prod_str.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Manual, &[prod]) {
            return Ok(r);
        }
    }

    // 2. Package rule
    if let Some(pkg) = pkg_str.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Package, &[pkg]) {
            return Ok(r);
        }
    }

    // 3. Product rule
    if let Some(prod) = prod_str.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Product, &[prod]) {
            return Ok(r);
        }
    }

    // 4. Offer rule (UUID first, then supplier_kind:external_id)
    if let Some(offer_id) = offer_id_str.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Offer, &[offer_id]) {
            return Ok(r);
        }
    }
    if let Some(ext) = ctx.external_offer_key.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Offer, &[ext]) {
            return Ok(r);
        }
    }

    // 5. Category rule
    if let Some(cat) = ctx.category_id.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Category, &[cat]) {
            return Ok(r);
        }
    }

    // 6. Supplier rule (account:<uuid> first, then supplier kind slug)
    if let Some(acc) = account_target.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Supplier, &[acc]) {
            return Ok(r);
        }
    }
    if let Some(kind) = kind_target.as_deref() {
        if let Some(r) = pick_highest(PricingScopeType::Supplier, &[kind]) {
            return Ok(r);
        }
    }

    // 7. Cost Tier rule ("max:<limit>" matching base_cost_display <= limit; pick tightest cap)
    let mut matching_tiers: Vec<(&PricingRuleRecord, Decimal)> = candidates
        .iter()
        .copied()
        .filter(|r| r.scope_type == PricingScopeType::Tier)
        .filter_map(|r| parse_tier_limit(&r.scope_target_id).map(|limit| (r, limit)))
        .filter(|(_, limit)| base_cost_display <= *limit)
        .collect();
    matching_tiers.sort_by(|a, b| a.1.cmp(&b.1).then_with(|| b.0.priority.cmp(&a.0.priority)));
    if let Some((best_tier, _)) = matching_tiers.first() {
        return Ok(*best_tier);
    }

    // 8. Global fallback ("*")
    if let Some(global) = pick_highest(PricingScopeType::Global, &["*"]) {
        return Ok(global);
    }

    Err(AppError::validation(format!(
        "No enabled pricing rule found for currency {display_currency}"
    )))
}

fn compute_profit_from_rule(rule: &PricingRuleRecord, landed_cost: Decimal) -> Result<Decimal> {
    let hundred = Decimal::from(100);
    match rule.profit_mode {
        ProfitMode::Markup => {
            let pct = parse_non_negative_decimal(
                rule.profit_value.as_deref().unwrap_or("0"),
                "profit_value",
            )?;
            Ok(landed_cost * (pct / hundred))
        }
        ProfitMode::Margin => {
            let margin_pct = parse_non_negative_decimal(
                rule.profit_value.as_deref().unwrap_or("0"),
                "profit_value",
            )?;
            if margin_pct >= hundred {
                return Err(AppError::validation(
                    "Margin percentage must be strictly less than 100%",
                ));
            }
            if margin_pct == Decimal::ZERO {
                return Ok(Decimal::ZERO);
            }
            let divisor = Decimal::ONE - (margin_pct / hundred);
            let target_sell = landed_cost / divisor;
            Ok(target_sell - landed_cost)
        }
        ProfitMode::Fixed => {
            let fixed_str = rule
                .profit_fixed
                .as_deref()
                .or(rule.profit_value.as_deref())
                .ok_or_else(|| {
                    AppError::validation("profit_fixed or profit_value is required for fixed mode")
                })?;
            parse_non_negative_decimal(fixed_str, "profit_fixed")
        }
        ProfitMode::PercentPlusFixed => {
            let pct = parse_non_negative_decimal(
                rule.profit_value.as_deref().unwrap_or("0"),
                "profit_value",
            )?;
            let fixed = parse_opt_non_negative(rule.profit_fixed.as_deref(), "profit_fixed")?;
            Ok((landed_cost * (pct / hundred)) + fixed)
        }
    }
}

fn apply_rounding(value: Decimal, step: Decimal, mode: PricingRoundingMode) -> Result<Decimal> {
    if step <= Decimal::ZERO {
        return Err(AppError::validation(
            "rounding_step must be greater than zero",
        ));
    }
    let scaled = value / step;
    let units = match mode {
        PricingRoundingMode::Round => {
            scaled.round_dp_with_strategy(0, RoundingStrategy::MidpointAwayFromZero)
        }
        PricingRoundingMode::Ceil => scaled.ceil(),
        PricingRoundingMode::Floor => scaled.floor(),
    };
    Ok(units * step)
}

pub(crate) fn build_validated_rule(
    actor_id: Uuid,
    input: UpsertPricingRuleInput,
    display_currency: &str,
) -> Result<PricingRuleRecord> {
    let scope_target_id = normalize_scope_target_id(input.scope_type, &input.scope_target_id)?;

    let profit_value = input
        .profit_value
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| parse_non_negative_decimal(s, "profit_value"))
        .transpose()?;
    let profit_fixed = input
        .profit_fixed
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| parse_non_negative_decimal(s, "profit_fixed"))
        .transpose()?;

    if input.profit_mode == ProfitMode::Margin {
        if let Some(pct) = profit_value {
            if pct >= Decimal::from(100) {
                return Err(AppError::validation(
                    "Margin percentage must be strictly below 100%",
                ));
            }
        }
    }

    let fixed_expense =
        validate_opt_non_negative_str(input.fixed_expense.as_deref(), "fixed_expense")?;
    let percent_expense =
        validate_opt_percentage_str(input.percent_expense.as_deref(), "percent_expense")?;
    let transfer_fee_percent = validate_opt_percentage_str(
        input.transfer_fee_percent.as_deref(),
        "transfer_fee_percent",
    )?;
    let payment_fee_percent = validate_opt_percentage_str(
        input.payment_fee_percent.as_deref(),
        "payment_fee_percent",
    )?;
    let warranty_reserve_percent = validate_opt_percentage_str(
        input.warranty_reserve_percent.as_deref(),
        "warranty_reserve_percent",
    )?;
    let operational_expenses = validate_operational_expenses(input.operational_expenses)?;
    let min_profit = validate_opt_non_negative_str(input.min_profit.as_deref(), "min_profit")?;
    let rounding_step = input
        .rounding_step
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| parse_positive_decimal(s, "rounding_step").map(fmt_decimal))
        .transpose()?;

    let fixed_sell_price = input
        .fixed_sell_price
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| parse_positive_decimal(s, "fixed_sell_price").map(fmt_decimal))
        .transpose()?;

    if input.scope_type == PricingScopeType::Manual && fixed_sell_price.is_none() {
        return Err(AppError::validation(
            "Manual pricing rule requires fixed_sell_price",
        ));
    }

    if fixed_sell_price.is_none() {
        match input.profit_mode {
            ProfitMode::Markup | ProfitMode::Margin => {
                if profit_value.is_none() {
                    return Err(AppError::validation(
                        "profit_value percentage is required for markup/margin profit_mode",
                    ));
                }
            }
            ProfitMode::Fixed => {
                if profit_fixed.is_none() && profit_value.is_none() {
                    return Err(AppError::validation(
                        "profit_fixed amount is required for fixed profit_mode",
                    ));
                }
            }
            ProfitMode::PercentPlusFixed => {
                if profit_value.is_none() && profit_fixed.is_none() {
                    return Err(AppError::validation(
                        "profit_value or profit_fixed is required for percent_plus_fixed mode",
                    ));
                }
            }
        }
    }

    let fixed_sell_currency = if fixed_sell_price.is_some() {
        Some(
            input
                .fixed_sell_currency
                .as_deref()
                .map(normalize_currency_code)
                .transpose()?
                .unwrap_or_else(|| display_currency.to_string()),
        )
    } else {
        None
    };

    let priority = input
        .priority
        .unwrap_or_else(|| default_priority_for_scope(input.scope_type));

    let now = Utc::now();
    let actor = (actor_id != Uuid::nil()).then(|| actor_id.to_string());
    Ok(PricingRuleRecord {
        id: Uuid::new_v4(),
        scope_type: input.scope_type,
        scope_target_id,
        priority,
        enabled: input.enabled.unwrap_or(true),
        profit_mode: input.profit_mode,
        profit_value: profit_value.map(fmt_decimal),
        profit_fixed: profit_fixed.map(fmt_decimal),
        fixed_expense,
        percent_expense,
        transfer_fee_percent,
        payment_fee_percent,
        warranty_reserve_percent,
        operational_expenses,
        min_profit,
        rounding_step,
        rounding_mode: input.rounding_mode,
        fixed_sell_price,
        fixed_sell_currency,
        display_currency: display_currency.to_string(),
        created_by: actor.clone(),
        updated_by: actor,
        created_at: now,
        updated_at: now,
    })
}

fn default_priority_for_scope(scope: PricingScopeType) -> i32 {
    match scope {
        PricingScopeType::Manual => 800,
        PricingScopeType::Package => 700,
        PricingScopeType::Product => 600,
        PricingScopeType::Offer => 500,
        PricingScopeType::Category => 400,
        PricingScopeType::Supplier => 300,
        PricingScopeType::Tier => 200,
        PricingScopeType::Global => 100,
    }
}

fn normalize_scope_target_id(scope: PricingScopeType, raw: &str) -> Result<String> {
    let trimmed = raw.trim();
    match scope {
        PricingScopeType::Global => {
            if trimmed.is_empty() || trimmed == "*" || trimmed.eq_ignore_ascii_case("global") {
                Ok("*".to_string())
            } else {
                Err(AppError::validation(
                    "Global pricing rule scope_target_id must be '*'",
                ))
            }
        }
        PricingScopeType::Tier => {
            let num_part = trimmed.strip_prefix("max:").unwrap_or(trimmed);
            let limit = parse_positive_decimal(num_part, "tier max limit")?;
            Ok(format!("max:{}", limit.normalize()))
        }
        PricingScopeType::Supplier => {
            if let Some(acc_id) = trimmed.strip_prefix("account:") {
                let uuid = Uuid::parse_str(acc_id.trim())
                    .map_err(|_| AppError::validation("Invalid account:<uuid> scope_target_id"))?;
                Ok(format!("account:{uuid}"))
            } else if let Some(kind) = SupplierKind::from_str(trimmed) {
                Ok(kind.as_str().to_string())
            } else {
                Err(AppError::validation(
                    "Supplier rule target must be a valid supplier kind or 'account:<uuid>'",
                ))
            }
        }
        PricingScopeType::Manual | PricingScopeType::Package | PricingScopeType::Product => {
            let uuid = Uuid::parse_str(trimmed).map_err(|_| {
                AppError::validation("Package/Product/Manual rule target must be a valid UUID")
            })?;
            Ok(uuid.to_string())
        }
        PricingScopeType::Category | PricingScopeType::Offer => {
            if trimmed.is_empty() || trimmed.len() > 128 {
                return Err(AppError::validation(
                    "Category/Offer scope_target_id must be 1..128 characters",
                ));
            }
            Ok(trimmed.to_string())
        }
    }
}

fn parse_tier_limit(target: &str) -> Option<Decimal> {
    let raw = target.trim().strip_prefix("max:").unwrap_or(target.trim());
    Decimal::from_str(raw).ok().filter(|d| *d > Decimal::ZERO)
}

pub fn normalize_currency_code(raw: &str) -> Result<String> {
    let trimmed = raw.trim().to_ascii_uppercase();
    if trimmed.len() < 3
        || trimmed.len() > 10
        || !trimmed.chars().all(|c| c.is_ascii_alphanumeric())
    {
        return Err(AppError::validation(format!(
            "Invalid currency code '{raw}'; expected 3-10 ASCII alphanumeric chars"
        )));
    }
    Ok(trimmed)
}

fn parse_decimal(raw: &str, field: &str) -> Result<Decimal> {
    Decimal::from_str(raw.trim())
        .map_err(|_| AppError::validation(format!("Invalid decimal value for {field}: '{raw}'")))
}

fn parse_positive_decimal(raw: &str, field: &str) -> Result<Decimal> {
    let val = parse_decimal(raw, field)?;
    if val <= Decimal::ZERO {
        return Err(AppError::validation(format!(
            "{field} must be strictly greater than zero"
        )));
    }
    Ok(val)
}

fn parse_non_negative_decimal(raw: &str, field: &str) -> Result<Decimal> {
    let val = parse_decimal(raw, field)?;
    if val < Decimal::ZERO {
        return Err(AppError::validation(format!("{field} cannot be negative")));
    }
    Ok(val)
}

fn parse_opt_non_negative(raw: Option<&str>, field: &str) -> Result<Decimal> {
    match raw.map(str::trim).filter(|s| !s.is_empty()) {
        Some(v) => parse_non_negative_decimal(v, field),
        None => Ok(Decimal::ZERO),
    }
}

fn validate_opt_non_negative_str(raw: Option<&str>, field: &str) -> Result<Option<String>> {
    raw.map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| parse_non_negative_decimal(s, field).map(fmt_decimal))
        .transpose()
}

fn validate_opt_percentage_str(raw: Option<&str>, field: &str) -> Result<Option<String>> {
    raw.map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| {
            let dec = parse_non_negative_decimal(s, field)?;
            if dec > Decimal::from(1000) {
                return Err(AppError::validation(format!(
                    "{field} percentage exceeds 1000%"
                )));
            }
            Ok(fmt_decimal(dec))
        })
        .transpose()
}

fn validate_operational_expenses(
    items: Option<Vec<OperationalExpenseItem>>,
) -> Result<Vec<OperationalExpenseItem>> {
    let Some(items) = items else {
        return Ok(Vec::new());
    };
    if items.len() > 20 {
        return Err(AppError::validation(
            "A pricing rule may define at most 20 operational expense items",
        ));
    }
    let mut out = Vec::with_capacity(items.len());
    for item in items {
        let name = item.name.trim().to_string();
        if name.is_empty() || name.len() > 80 {
            return Err(AppError::validation(
                "Operational expense name must be 1..80 characters",
            ));
        }
        let val = parse_non_negative_decimal(&item.value, "operational_expense.value")?;
        if item.mode == OperationalExpenseMode::Percent && val > Decimal::from(1000) {
            return Err(AppError::validation(
                "Operational expense percentage exceeds 1000%",
            ));
        }
        out.push(OperationalExpenseItem {
            name,
            mode: item.mode,
            value: fmt_decimal(val),
        });
    }
    Ok(out)
}

fn clean_optional_text(raw: Option<String>) -> Option<String> {
    raw.map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

fn fmt_decimal(d: Decimal) -> String {
    d.normalize().to_string()
}

fn fmt_money(d: Decimal) -> String {
    d.round_dp_with_strategy(4, RoundingStrategy::MidpointAwayFromZero)
        .normalize()
        .to_string()
}

fn fmt_percent(d: Decimal) -> String {
    d.round_dp_with_strategy(2, RoundingStrategy::MidpointAwayFromZero)
        .normalize()
        .to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::commerce::tests::{InMemoryAuditRepo, InMemoryCommerceRepo};

    fn make_engine() -> (
        CommercePricingEngine,
        Arc<InMemoryCommerceRepo>,
        Arc<InMemoryAuditRepo>,
    ) {
        let repo = Arc::new(InMemoryCommerceRepo::new());
        let audit = Arc::new(InMemoryAuditRepo::new());
        (
            CommercePricingEngine::new(repo.clone(), audit.clone()),
            repo,
            audit,
        )
    }

    #[tokio::test]
    async fn fails_closed_when_fx_rate_or_pricing_rule_missing() {
        let (engine, _, _) = make_engine();
        let actor = Uuid::new_v4();

        // Missing FX rate
        let err = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("10".to_string()),
                wholesale_currency: Some("USD".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: None,
                canonical_product_id: None,
                category_id: None,
                supplier_kind: None,
                rule_override: None,
            })
            .await
            .unwrap_err();
        assert!(err.to_string().contains("Missing active FX rate"));

        // Add FX rate, still missing pricing rule
        engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "535".to_string(),
                    is_active: Some(true),
                    notes: None,
                    effective_at: None,
                },
            )
            .await
            .unwrap();

        let err2 = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("10".to_string()),
                wholesale_currency: Some("USD".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: None,
                canonical_product_id: None,
                category_id: None,
                supplier_kind: None,
                rule_override: None,
            })
            .await
            .unwrap_err();
        assert!(err2.to_string().contains("No enabled pricing rule"));
    }

    #[tokio::test]
    async fn computes_markup_margin_expenses_min_profit_and_rounding_accurately() {
        let (engine, _, _) = make_engine();
        let actor = Uuid::new_v4();

        engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "535".to_string(),
                    is_active: Some(true),
                    notes: None,
                    effective_at: None,
                },
            )
            .await
            .unwrap();

        // Base cost: $10 * 535 = 5350 YER
        // Expenses: fixed 100 + percent 2% (107) + transfer 1% (53.5) + warranty 0.5% (26.75) = 287.25
        // Landed cost = 5637.25
        // Margin 20%: sell = 5637.25 / 0.8 = 7046.5625 (profit = 1409.3125)
        // Ceil to nearest 100 => 7100, net_profit = 1462.75
        engine
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Global,
                    scope_target_id: "*".to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::Margin,
                    profit_value: Some("20".to_string()),
                    profit_fixed: None,
                    fixed_expense: Some("100".to_string()),
                    percent_expense: Some("2".to_string()),
                    transfer_fee_percent: Some("1".to_string()),
                    payment_fee_percent: None,
                    warranty_reserve_percent: Some("0.5".to_string()),
                    operational_expenses: None,
                    min_profit: Some("500".to_string()),
                    rounding_step: Some("100".to_string()),
                    rounding_mode: Some(PricingRoundingMode::Ceil),
                    fixed_sell_price: None,
                    fixed_sell_currency: None,
                    display_currency: "YER".to_string(),
                },
            )
            .await
            .unwrap();

        let breakdown = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("10".to_string()),
                wholesale_currency: Some("USD".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: None,
                canonical_product_id: None,
                category_id: None,
                supplier_kind: None,
                rule_override: None,
            })
            .await
            .unwrap();

        assert_eq!(breakdown.base_cost_display, "5350");
        assert_eq!(breakdown.landed_cost, "5637.25");
        assert_eq!(breakdown.pre_rounding_price, "7046.5625");
        assert_eq!(breakdown.sell_price, "7100");
        assert_eq!(breakdown.net_profit, "1462.75");
        assert!(!breakdown.min_profit_guard_applied);
        assert!(breakdown.rounding_applied);
        assert!(!breakdown.is_loss_warning);

        // Post-rounding min_profit protection with Floor rounding
        let res_min_guard = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("1".to_string()),
                wholesale_currency: Some("USD".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: None,
                canonical_product_id: None,
                category_id: None,
                supplier_kind: None,
                rule_override: Some(UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Global,
                    scope_target_id: "*".to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::Markup,
                    profit_value: Some("5".to_string()),
                    profit_fixed: None,
                    fixed_expense: None,
                    percent_expense: None,
                    transfer_fee_percent: None,
                    payment_fee_percent: None,
                    warranty_reserve_percent: None,
                    operational_expenses: None,
                    min_profit: Some("400".to_string()),
                    rounding_step: Some("100".to_string()),
                    rounding_mode: Some(PricingRoundingMode::Floor),
                    fixed_sell_price: None,
                    fixed_sell_currency: None,
                    display_currency: "YER".to_string(),
                }),
            })
            .await
            .unwrap();
        // Base = 535, raw 5% = 26.75 -> min_profit 400 -> 935 -> Floor 100 = 900 -> violates min_profit 400 -> bumped to ceil 1000!
        assert_eq!(res_min_guard.sell_price, "1000");
        assert!(res_min_guard.min_profit_guard_applied);
    }

    #[tokio::test]
    async fn enforces_strict_rule_precedence_and_cross_via_usd_and_loss_warning() {
        let (engine, _, _) = make_engine();
        let actor = Uuid::new_v4();
        let product_id = Uuid::new_v4();
        let package_id = Uuid::new_v4();

        // VND -> USD via USD -> VND inverse, plus USD -> YER direct
        engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "VND".to_string(),
                    rate: "25000".to_string(),
                    is_active: Some(true),
                    notes: None,
                    effective_at: None,
                },
            )
            .await
            .unwrap();
        engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "535".to_string(),
                    is_active: Some(true),
                    notes: None,
                    effective_at: None,
                },
            )
            .await
            .unwrap();

        // Global: +10%
        engine
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Global,
                    scope_target_id: "*".to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::Markup,
                    profit_value: Some("10".to_string()),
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

        // Category: +25%
        engine
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Category,
                    scope_target_id: "ai".to_string(),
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

        // Product: +40%
        engine
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Product,
                    scope_target_id: product_id.to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::Markup,
                    profit_value: Some("40".to_string()),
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

        // 250000 VND = 10 USD = 5350 YER; Product scope wins over Category & Global
        let product_wins = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("250000".to_string()),
                wholesale_currency: Some("VND".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: Some(package_id),
                canonical_product_id: Some(product_id),
                category_id: Some("ai".to_string()),
                supplier_kind: Some(SupplierKind::Scoopy),
                rule_override: None,
            })
            .await
            .unwrap();
        assert_eq!(product_wins.fx_resolution_kind, "cross_via_usd");
        assert_eq!(product_wins.applied_scope_type, PricingScopeType::Product);
        assert_eq!(product_wins.base_cost_display, "5350");
        assert_eq!(product_wins.sell_price, "7490");

        // Manual below-cost fixed sell price triggers loss warning
        engine
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Manual,
                    scope_target_id: package_id.to_string(),
                    priority: None,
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
                    fixed_sell_price: Some("4000".to_string()),
                    fixed_sell_currency: Some("YER".to_string()),
                    display_currency: "YER".to_string(),
                },
            )
            .await
            .unwrap();

        let manual_wins = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("250000".to_string()),
                wholesale_currency: Some("VND".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: Some(package_id),
                canonical_product_id: Some(product_id),
                category_id: Some("ai".to_string()),
                supplier_kind: Some(SupplierKind::Scoopy),
                rule_override: None,
            })
            .await
            .unwrap();
        assert_eq!(manual_wins.applied_scope_type, PricingScopeType::Manual);
        assert!(manual_wins.is_manual_fixed_price);
        assert!(manual_wins.is_loss_warning);
        assert_eq!(manual_wins.sell_price, "4000");
        assert_eq!(manual_wins.net_profit, "-1350");
    }

    #[tokio::test]
    async fn records_fx_history_prevents_assumed_usdt_and_computes_operational_expenses_without_double_counting() {
        let (engine, _, _) = make_engine();
        let actor = Uuid::new_v4();

        // 1. Update USD -> YER twice and verify history & effective_at
        let t1 = Utc::now() - chrono::Duration::hours(2);
        let t2 = Utc::now();
        let r1 = engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "530".to_string(),
                    is_active: Some(true),
                    notes: Some("Morning rate".to_string()),
                    effective_at: Some(t1),
                },
            )
            .await
            .unwrap();
        let r2 = engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "YER".to_string(),
                    rate: "540".to_string(),
                    is_active: Some(true),
                    notes: Some("Afternoon rate".to_string()),
                    effective_at: Some(t2),
                },
            )
            .await
            .unwrap();
        assert_eq!(r1.id, r2.id);

        let history = engine.list_fx_rate_history(10).await.unwrap();
        assert_eq!(history.len(), 2);
        assert_eq!(history[0].previous_rate.as_deref(), Some("530"));
        assert_eq!(history[0].new_rate, "540");
        assert_eq!(history[1].previous_rate, None);
        assert_eq!(history[1].new_rate, "530");

        // 2. USDT must fail closed when not explicitly configured (never assumed 1:1 with USD)
        engine
            .upsert_pricing_rule(
                actor,
                UpsertPricingRuleInput {
                    scope_type: PricingScopeType::Global,
                    scope_target_id: "*".to_string(),
                    priority: None,
                    enabled: Some(true),
                    profit_mode: ProfitMode::PercentPlusFixed,
                    profit_value: Some("10".to_string()),
                    profit_fixed: Some("250".to_string()),
                    fixed_expense: Some("100".to_string()),
                    percent_expense: Some("2".to_string()),
                    transfer_fee_percent: Some("1".to_string()),
                    payment_fee_percent: Some("1.5".to_string()),
                    warranty_reserve_percent: Some("0.5".to_string()),
                    operational_expenses: Some(vec![
                        OperationalExpenseItem {
                            name: "Support Handling".to_string(),
                            mode: OperationalExpenseMode::Fixed,
                            value: "50".to_string(),
                        },
                        OperationalExpenseItem {
                            name: "FX Slippage".to_string(),
                            mode: OperationalExpenseMode::Percent,
                            value: "1".to_string(),
                        },
                    ]),
                    min_profit: Some("400".to_string()),
                    rounding_step: Some("50".to_string()),
                    rounding_mode: Some(PricingRoundingMode::Round),
                    fixed_sell_price: None,
                    fixed_sell_currency: None,
                    display_currency: "YER".to_string(),
                },
            )
            .await
            .unwrap();

        let usdt_missing = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("10".to_string()),
                wholesale_currency: Some("USDT".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: None,
                canonical_product_id: None,
                category_id: None,
                supplier_kind: None,
                rule_override: None,
            })
            .await
            .unwrap_err();
        assert!(usdt_missing.to_string().contains("Missing active FX rate"));

        // Configure RUB -> USD (100 RUB = 1 USD) and USDT -> USD (1.01)
        engine
            .upsert_fx_rate(
                actor,
                UpsertFxRateInput {
                    from_currency: "USD".to_string(),
                    to_currency: "RUB".to_string(),
                    rate: "100".to_string(),
                    is_active: Some(true),
                    notes: None,
                    effective_at: Some(t2),
                },
            )
            .await
            .unwrap();

        // Independent exact math check for 1000 RUB:
        // 1000 RUB / 100 = 10 USD * 540 = 5400 YER base cost
        // Expenses (zero double-counting, all percentages on base_cost_display = 5400):
        //   fixed_expense = 100
        //   percent_expense (2%) = 108
        //   transfer_fee (1%) = 54
        //   payment_fee (1.5%) = 81
        //   warranty_reserve (0.5%) = 27
        //   other operational: Support Handling (fixed) = 50, FX Slippage (1%) = 54 => other = 104
        //   total_expenses = 100 + 108 + 54 + 81 + 27 + 104 = 474
        //   landed_cost = 5400 + 474 = 5874
        // Profit (PercentPlusFixed: 10% of landed + 250):
        //   raw_profit = 587.4 + 250 = 837.4 (>= min_profit 400)
        //   pre_rounding = 5874 + 837.4 = 6711.4
        //   round nearest 50 => 6700
        //   net_profit = 6700 - 5874 = 826
        let rub_res = engine
            .simulate_price(PriceSimulationInput {
                supplier_offer_id: None,
                wholesale_cost: Some("1000".to_string()),
                wholesale_currency: Some("RUB".to_string()),
                price_per: None,
                quantity: None,
                display_currency: "YER".to_string(),
                canonical_package_id: None,
                canonical_product_id: None,
                category_id: None,
                supplier_kind: None,
                rule_override: None,
            })
            .await
            .unwrap();
        assert_eq!(rub_res.fx_resolution_kind, "cross_via_usd");
        assert_eq!(rub_res.fx_rate_id, Some(r2.id));
        assert!(rub_res.fx_rate_effective_at.is_some());
        assert_eq!(rub_res.base_cost_display, "5400");
        assert_eq!(rub_res.fixed_expense, "100");
        assert_eq!(rub_res.percent_expense_amount, "108");
        assert_eq!(rub_res.transfer_fee_amount, "54");
        assert_eq!(rub_res.payment_fee_amount, "81");
        assert_eq!(rub_res.warranty_reserve_amount, "27");
        assert_eq!(rub_res.other_expenses_amount, "104");
        assert_eq!(rub_res.other_expenses_breakdown.len(), 2);
        assert_eq!(rub_res.total_expenses, "474");
        assert_eq!(rub_res.landed_cost, "5874");
        assert_eq!(rub_res.raw_profit_before_guard, "837.4");
        assert_eq!(rub_res.pre_rounding_price, "6711.4");
        assert_eq!(rub_res.sell_price, "6700");
        assert_eq!(rub_res.net_profit, "826");
    }
}
