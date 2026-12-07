import { randomUUID } from "node:crypto";
import { json, type RequestHandler } from "@sveltejs/kit";
import { brandAssets, brandCategories } from "@mulverse/catalog/brands";
import type {
  CanonicalPackageRecord,
  CanonicalProductRecord,
  FxRateRecord,
  PackageSupplierLinkRecord,
  PricingRuleRecord,
  SupplierKind,
} from "#lib/commerce-sdk/index.js";
import {
  appendAudit,
  autoCurateAllProducts,
  buildAccountSummaries,
  buildApprovedStorefrontCatalog,
  buildOfferAdminDtos,
  buildOffersHubPayload,
  buildOverview,
  buildWorkspaceProducts,
  getLocalStore,
  getSanitizedOffer,
  listSupplierKindMetas,
  publishApprovedCatalogToFile,
  resolveAccountApiKey,
  restoreMissingCanonicalProducts,
  saveLocalStore,
  setAccountApiKey,
  syncLocalAccount,
  writeApprovedSnapshotFiles,
} from "#lib/server/local-commerce/store.js";
import {
  computeLocalOfferQuote,
  toSdkBreakdown,
} from "#lib/server/local-commerce/pricing.js";
import { fetchLiveSupplierCatalog } from "#lib/server/local-commerce/supplier-clients.js";
import type {
  LocalApprovalSelection,
  LocalSupplierConfig,
} from "#lib/server/local-commerce/types.js";

const LOCAL_OPERATOR_USER = {
  id: "local-operator",
  email: "operator@mulverse.local",
  full_name: "Mulverse Operator (Local Mode)",
  username: "operator",
  role: "super_admin",
  is_active: true,
  mfa_enabled: false,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function cleanPath(raw: string): string {
  return "/" + raw.replace(/^\/+|\/+$/g, "");
}

async function readJsonBody<T = Record<string, unknown>>(
  request: Request,
): Promise<T> {
  try {
    const txt = await request.text();
    if (!txt.trim()) return {} as T;
    return JSON.parse(txt) as T;
  } catch {
    return {} as T;
  }
}

async function handleRequest(
  method: string,
  pathParam: string,
  request: Request,
  url: URL,
): Promise<Response> {
  const path = cleanPath(pathParam);
  const store = getLocalStore();
  const now = new Date().toISOString();

  // --- Health & Local Auth Session (zero Orbis dependency) ---
  if (method === "GET" && path === "/health") {
    return json({ status: "ok", mode: "local-file-based", timestamp: now });
  }
  if (method === "GET" && path === "/api/v1/public/store/catalog") {
    const activeSnap = store.publishedSnapshots.find((s) => s.is_active);
    if (activeSnap?.catalog_payload_json) {
      try {
        return new Response(activeSnap.catalog_payload_json, {
          status: 200,
          headers: { "content-type": "application/json; charset=utf-8" },
        });
      } catch {}
    }
    return json({ available: false, products: [], categories: [] });
  }
  if (
    method === "GET" &&
    (path === "/api/v1/auth/me" || path === "/api/v1/users/me")
  ) {
    return json(LOCAL_OPERATOR_USER);
  }
  if (method === "POST" && path === "/api/v1/auth/logout") {
    return json({ ok: true });
  }

  // --- Dedicated Local Offers Hub, Launch Campaign & One-Click Approval Endpoints ---
  if (method === "GET" && path === "/offers-hub") {
    return json(buildOffersHubPayload(store));
  }

  if (
    (method === "PATCH" || method === "POST") &&
    path === "/launch-campaign"
  ) {
    const body = await readJsonBody<Record<string, unknown>>(request);
    if (typeof body.enabled === "boolean")
      store.launchCampaign.enabled = body.enabled;
    if (
      typeof body.smallTicketThresholdUsd === "number" &&
      body.smallTicketThresholdUsd >= 0
    ) {
      store.launchCampaign.smallTicketThresholdUsd =
        body.smallTicketThresholdUsd;
    }
    if (
      typeof body.smallTicketOfficialMarkupPercent === "number" &&
      body.smallTicketOfficialMarkupPercent >= 0
    ) {
      store.launchCampaign.smallTicketOfficialMarkupPercent =
        body.smallTicketOfficialMarkupPercent;
    }
    if (
      typeof body.largeTicketOfficialMarkupPercent === "number" &&
      body.largeTicketOfficialMarkupPercent >= 0
    ) {
      store.launchCampaign.largeTicketOfficialMarkupPercent =
        body.largeTicketOfficialMarkupPercent;
      store.launchCampaign.officialMarkupPercent =
        body.largeTicketOfficialMarkupPercent;
    }
    if (
      typeof body.officialMarkupPercent === "number" &&
      body.officialMarkupPercent >= 0
    ) {
      store.launchCampaign.officialMarkupPercent = body.officialMarkupPercent;
      if (typeof body.largeTicketOfficialMarkupPercent !== "number") {
        store.launchCampaign.largeTicketOfficialMarkupPercent =
          body.officialMarkupPercent;
      }
    }
    if (
      typeof body.launchMarkupPercent === "number" &&
      body.launchMarkupPercent >= 0
    ) {
      store.launchCampaign.launchMarkupPercent = body.launchMarkupPercent;
    }
    if (
      typeof body.defaultExtraFeePercent === "number" &&
      body.defaultExtraFeePercent >= 0
    ) {
      store.launchCampaign.defaultExtraFeePercent = body.defaultExtraFeePercent;
    }
    if (
      typeof body.defaultExtraFeeFixedYer === "number" &&
      body.defaultExtraFeeFixedYer >= 0
    ) {
      store.launchCampaign.defaultExtraFeeFixedYer =
        body.defaultExtraFeeFixedYer;
    }
    if (typeof body.minNetProfitYer === "number" && body.minNetProfitYer >= 0) {
      store.launchCampaign.minNetProfitYer = body.minNetProfitYer;
    }
    if (typeof body.usdToYer === "number" && body.usdToYer > 0) {
      for (const fx of store.fxRates) {
        if (
          (fx.from_currency === "USD" || fx.from_currency === "USDT") &&
          fx.to_currency === "YER"
        ) {
          fx.rate = String(body.usdToYer);
          fx.updated_at = now;
        }
      }
    }
    if (body.productOverride && typeof body.productOverride === "object") {
      const ov = body.productOverride as {
        slug?: string;
        clear?: boolean;
      } & Record<string, unknown>;
      if (ov.slug) {
        if (ov.clear) {
          delete store.launchCampaign.productOverrides[ov.slug];
        } else {
          store.launchCampaign.productOverrides[ov.slug] = {
            ...store.launchCampaign.productOverrides[ov.slug],
            officialMarkupPercent:
              typeof ov.officialMarkupPercent === "number"
                ? ov.officialMarkupPercent
                : undefined,
            launchMarkupPercent:
              typeof ov.launchMarkupPercent === "number"
                ? ov.launchMarkupPercent
                : undefined,
            campaignEnabled:
              typeof ov.campaignEnabled === "boolean"
                ? ov.campaignEnabled
                : undefined,
            extraFeeFixedYer:
              typeof ov.extraFeeFixedYer === "number"
                ? ov.extraFeeFixedYer
                : undefined,
            profitMode: ov.profitMode === "fixed" ? "fixed" : "percent",
            fixedProfitYer:
              typeof ov.fixedProfitYer === "number"
                ? ov.fixedProfitYer
                : undefined,
          };
        }
      }
    }
    // Sync pricing rules summary
    const launchRule = store.pricingRules.find(
      (r) => r.id === "rule-global-launch-yer",
    );
    if (launchRule) {
      launchRule.profit_value = String(
        store.launchCampaign.launchMarkupPercent,
      );
      launchRule.enabled = store.launchCampaign.enabled;
      launchRule.updated_at = now;
    }
    const offRule = store.pricingRules.find(
      (r) => r.id === "rule-global-official-yer",
    );
    if (offRule) {
      offRule.profit_value = String(
        store.launchCampaign.largeTicketOfficialMarkupPercent,
      );
      offRule.updated_at = now;
    }

    store.launchCampaign.updatedAt = now;
    appendAudit(
      store,
      "update_launch_campaign",
      "launch_campaign",
      "global",
      body,
    );
    // Keep exported local storefront snapshot automatically in sync when pricing/campaign changes
    if (store.approvals.some((a) => a.approved)) {
      publishApprovedCatalogToFile(
        store,
        "Auto-republished after campaign/pricing update",
      );
    } else {
      saveLocalStore(store);
    }
    return json({ campaign: store.launchCampaign, fxRates: store.fxRates });
  }

  if (method === "POST" && path === "/auto-curate") {
    const body = await readJsonBody<{
      resetExisting?: boolean;
      maxPerProduct?: number;
    }>(request);
    const result = autoCurateAllProducts(store, {
      resetExisting: Boolean(body.resetExisting),
      autoExport: true,
      maxPerProduct:
        typeof body.maxPerProduct === "number" ? body.maxPerProduct : 14,
    });
    return json({ ok: true, ...result });
  }

  if (method === "POST" && path === "/approvals/toggle") {
    const body = await readJsonBody<{
      offerId?: string;
      productSlug?: string;
      backupOfferId?: string | null;
      approved?: boolean;
      customNameAr?: string | null;
      customNameEn?: string | null;
      customDescriptionAr?: string | null;
      customDescriptionEn?: string | null;
      officialMarkupOverride?: number | null;
      launchMarkupOverride?: number | null;
      fixedSellPriceYer?: number | null;
      includeBulkDiscounts?: boolean;
    }>(request);

    const offer = store.offers.find((o) => o.id === body.offerId);
    if (!offer) return json({ error: "Offer not found" }, { status: 404 });
    const san = getSanitizedOffer(offer);
    const productSlug = body.productSlug || san.matchedProductSlug;
    if (!productSlug) {
      return json(
        { error: "Offer is not mapped to a catalog product yet" },
        { status: 400 },
      );
    }

    const existingIdx = store.approvals.findIndex(
      (a) => a.primaryOfferId === offer.id,
    );
    if (
      body.approved === false ||
      (body.approved === undefined &&
        existingIdx >= 0 &&
        store.approvals[existingIdx].approved)
    ) {
      if (existingIdx >= 0) {
        store.approvals.splice(existingIdx, 1);
      }
      appendAudit(store, "remove_approval", "approval", offer.id, {
        productSlug,
      });
      saveLocalStore(store);
      return json({ approved: false, approvalsCount: store.approvals.length });
    }

    // Auto-select cheapest distinct backup supplier offer for same product if none specified
    let backupId = body.backupOfferId ?? null;
    if (!backupId) {
      const sameProd = store.offers
        .filter(
          (o) =>
            o.id !== offer.id &&
            o.is_available &&
            !o.is_excluded &&
            o.supplier_account_id !== offer.supplier_account_id,
        )
        .filter((o) => getSanitizedOffer(o).matchedProductSlug === productSlug)
        .sort((a, b) => Number(a.wholesale_cost) - Number(b.wholesale_cost));
      backupId = sameProd[0]?.id ?? null;
    }

    const sel: LocalApprovalSelection = {
      id: existingIdx >= 0 ? store.approvals[existingIdx].id : randomUUID(),
      productSlug,
      packageSlug: `${productSlug}-${offer.external_product_id
        .replace(/[^a-z0-9]+/gi, "-")
        .toLowerCase()
        .slice(0, 28)}`,
      primaryOfferId: offer.id,
      backupOfferId: backupId,
      customNameAr:
        body.customNameAr ??
        (existingIdx >= 0 ? store.approvals[existingIdx].customNameAr : null),
      customNameEn:
        body.customNameEn ??
        (existingIdx >= 0 ? store.approvals[existingIdx].customNameEn : null),
      customDescriptionAr:
        body.customDescriptionAr ??
        (existingIdx >= 0
          ? store.approvals[existingIdx].customDescriptionAr
          : null),
      customDescriptionEn:
        body.customDescriptionEn ??
        (existingIdx >= 0
          ? store.approvals[existingIdx].customDescriptionEn
          : null),
      officialMarkupOverride: body.officialMarkupOverride ?? null,
      launchMarkupOverride: body.launchMarkupOverride ?? null,
      fixedSellPriceYer: body.fixedSellPriceYer ?? null,
      includeBulkDiscounts: body.includeBulkDiscounts ?? true,
      approved: true,
      approvedAt: now,
      updatedAt: now,
    };

    if (existingIdx >= 0) store.approvals[existingIdx] = sel;
    else store.approvals.push(sel);

    appendAudit(store, "approve_offer", "approval", sel.id, {
      productSlug,
      primaryOfferId: offer.id,
      backupOfferId: backupId,
    });
    saveLocalStore(store);
    return json({
      approved: true,
      selection: sel,
      approvalsCount: store.approvals.length,
    });
  }

  if (method === "POST" && path === "/export-storefront") {
    const body = await readJsonBody<{ notes?: string }>(request);
    if (store.approvals.filter((a) => a.approved).length === 0) {
      return json(
        {
          error:
            "Approve at least one offer before exporting to Mulverse Store.",
        },
        { status: 400 },
      );
    }
    const result = publishApprovedCatalogToFile(store, body.notes);
    return json({
      ok: true,
      version: result.record.version,
      productsCount: result.preview.ready_products_count,
      packagesCount: result.preview.ready_packages_count,
      publishedAt: result.record.published_at,
    });
  }

  // --- Standard @mulverse/sdk Commerce Admin Routes ---
  const cPrefix = "/api/v1/admin/commerce";
  if (!path.startsWith(cPrefix)) {
    return json(
      { error: `Unknown local route: ${method} ${path}` },
      { status: 404 },
    );
  }
  const sub = path.slice(cPrefix.length) || "/";

  if (method === "GET" && sub === "/overview") {
    return json(buildOverview(store));
  }

  if (method === "GET" && sub === "/suppliers/kinds") {
    return json(listSupplierKindMetas());
  }

  if (method === "GET" && sub === "/accounts") {
    return json(buildAccountSummaries(store));
  }

  if (method === "POST" && sub === "/accounts") {
    const body = await readJsonBody<{
      supplier_kind?: SupplierKind;
      account_label?: string;
      base_url?: string;
      auth_mode?: LocalSupplierConfig["authMode"];
      default_currency?: string;
      api_key?: string;
      enabled?: boolean;
    }>(request);
    const kind = body.supplier_kind ?? "canboso";
    const meta = listSupplierKindMetas().find((m) => m.supplier_kind === kind);
    const id = `acc-${randomUUID().slice(0, 8)}`;
    const acc: LocalSupplierConfig = {
      id,
      supplierKind: kind,
      accountLabel: body.account_label?.trim() || meta?.display_name || kind,
      baseUrl:
        body.base_url?.trim() ||
        meta?.default_base_url ||
        "https://canboso.com",
      authMode: body.auth_mode ?? meta?.default_auth_mode ?? "header_x_api_key",
      defaultCurrency: (body.default_currency ?? "USD").toUpperCase(),
      enabled: body.enabled ?? true,
      envKeyName: `${kind.toUpperCase()}_${id.slice(-4).toUpperCase()}_KEY`,
      syncIntervalSecs: 600,
      timeoutMs: 12000,
      lastSyncAt: null,
      lastSuccessAt: null,
      lastError: null,
      lastLatencyMs: null,
      walletBalance: null,
      walletCurrency: (body.default_currency ?? "USD").toUpperCase(),
      connectionStatus: body.api_key ? "healthy" : "unconfigured",
      createdAt: now,
      updatedAt: now,
    };
    store.accounts.push(acc);
    if (body.api_key) setAccountApiKey(id, body.api_key);
    appendAudit(store, "create_account", "supplier_account", id, {
      label: acc.accountLabel,
      kind,
    });
    saveLocalStore(store);
    return json(buildAccountSummaries(store).find((a) => a.id === id));
  }

  if (method === "POST" && sub === "/accounts/sync-all") {
    const results = [];
    for (const acc of store.accounts) {
      if (!acc.enabled) continue;
      results.push(await syncLocalAccount(store, acc.id));
    }
    return json(results);
  }

  if (method === "POST" && sub === "/accounts/test-connection") {
    const body = await readJsonBody<{
      supplier_kind?: SupplierKind;
      base_url?: string;
      auth_mode?: LocalSupplierConfig["authMode"];
      api_key?: string;
      account_id?: string;
    }>(request);
    const existing = body.account_id
      ? store.accounts.find((a) => a.id === body.account_id)
      : undefined;
    const apiKey =
      body.api_key?.trim() ||
      (existing ? resolveAccountApiKey(existing) : null);
    if (!apiKey) {
      return json({
        ok: false,
        status: "unconfigured",
        latency_ms: 0,
        message:
          "No API key provided or found in local server vault / .env.local",
      });
    }
    const kind = body.supplier_kind ?? existing?.supplierKind ?? "canboso";
    const meta = listSupplierKindMetas().find((m) => m.supplier_kind === kind);
    const probeAccount: LocalSupplierConfig = existing ?? {
      id: "probe",
      supplierKind: kind,
      accountLabel: "Connection Test",
      baseUrl:
        body.base_url?.trim() ||
        meta?.default_base_url ||
        "https://canboso.com",
      authMode: body.auth_mode ?? meta?.default_auth_mode ?? "header_x_api_key",
      defaultCurrency: "USD",
      enabled: true,
      envKeyName: "",
      syncIntervalSecs: 600,
      timeoutMs: 10000,
      lastSyncAt: null,
      lastSuccessAt: null,
      lastError: null,
      lastLatencyMs: null,
      walletBalance: null,
      walletCurrency: null,
      connectionStatus: "unconfigured",
      createdAt: now,
      updatedAt: now,
    };
    const r = await fetchLiveSupplierCatalog(probeAccount, apiKey);
    return json({
      ok: r.ok,
      status: r.ok ? "healthy" : "error",
      latency_ms: r.latencyMs,
      product_count: r.offers.length,
      wallet_balance: r.walletBalance,
      wallet_currency: r.walletCurrency,
      message: r.ok ? `Connected (${r.offers.length} offers fetched)` : r.error,
    });
  }

  const accMatch = sub.match(
    /^\/accounts\/([^/]+)(?:\/(sync|rotate-key|revoke-key|reset-cooldown|snapshots))?$/,
  );
  if (accMatch) {
    const [, accId, action] = accMatch;
    const acc = store.accounts.find((a) => a.id === accId);
    if (!acc) return json({ error: "Account not found" }, { status: 404 });

    if (method === "POST" && action === "sync") {
      return json(await syncLocalAccount(store, accId));
    }
    if (method === "POST" && action === "rotate-key") {
      const body = await readJsonBody<{ api_key?: string }>(request);
      if (!body.api_key?.trim())
        return json({ error: "api_key is required" }, { status: 400 });
      setAccountApiKey(accId, body.api_key);
      acc.connectionStatus = "healthy";
      acc.updatedAt = now;
      appendAudit(store, "rotate_key", "supplier_account", accId);
      saveLocalStore(store);
      return json(buildAccountSummaries(store).find((a) => a.id === accId));
    }
    if (method === "POST" && action === "revoke-key") {
      setAccountApiKey(accId, null);
      acc.connectionStatus = "unconfigured";
      acc.updatedAt = now;
      appendAudit(store, "revoke_key", "supplier_account", accId);
      saveLocalStore(store);
      return json(buildAccountSummaries(store).find((a) => a.id === accId));
    }
    if (method === "POST" && action === "reset-cooldown") {
      acc.lastError = null;
      acc.connectionStatus = "healthy";
      saveLocalStore(store);
      return json(buildAccountSummaries(store).find((a) => a.id === accId));
    }
    if (method === "GET" && action === "snapshots") {
      return json([]);
    }
    if ((method === "PATCH" || method === "PUT") && !action) {
      const body = await readJsonBody<Record<string, unknown>>(request);
      if (typeof body.account_label === "string")
        acc.accountLabel = body.account_label.trim();
      if (typeof body.enabled === "boolean") acc.enabled = body.enabled;
      if (typeof body.base_url === "string") acc.baseUrl = body.base_url.trim();
      if (typeof body.default_currency === "string")
        acc.defaultCurrency = body.default_currency.toUpperCase();
      if (typeof body.api_key === "string" && body.api_key.trim())
        setAccountApiKey(accId, body.api_key);
      acc.updatedAt = now;
      saveLocalStore(store);
      return json(buildAccountSummaries(store).find((a) => a.id === accId));
    }
    if (method === "DELETE" && !action) {
      store.accounts = store.accounts.filter((a) => a.id !== accId);
      store.offers = store.offers.filter(
        (o) => o.supplier_account_id !== accId,
      );
      setAccountApiKey(accId, null);
      saveLocalStore(store);
      return json({ ok: true });
    }
  }

  if (method === "GET" && sub === "/offers") {
    const dtos = buildOfferAdminDtos(store, {
      accountId:
        url.searchParams.get("supplier_account_id") ??
        url.searchParams.get("account_id"),
      supplierKind: url.searchParams.get("supplier_kind"),
      search: url.searchParams.get("search") ?? url.searchParams.get("q"),
      availableOnly: url.searchParams.get("available_only") === "true",
      includeExcluded: url.searchParams.get("include_excluded") === "true",
      brandSlug: url.searchParams.get("brand_slug"),
      offerCategory: url.searchParams.get("offer_category"),
      limit: Number(url.searchParams.get("limit") ?? 2000) || 2000,
    });
    return json(dtos);
  }

  const mapSugMatch = sub.match(/^\/offers\/([^/]+)\/mapping-suggestions$/);
  if (method === "GET" && mapSugMatch) {
    const offer = store.offers.find((o) => o.id === mapSugMatch[1]);
    if (!offer) return json({ error: "Offer not found" }, { status: 404 });
    const acc = store.accounts.find((a) => a.id === offer.supplier_account_id);
    const san = getSanitizedOffer(offer);
    const prod = san.matchedProductSlug
      ? store.products.find((p) => p.slug === san.matchedProductSlug)
      : undefined;
    return json({
      offer,
      supplier_account_label: acc?.accountLabel ?? "Unknown",
      supplier_kind: acc?.supplierKind ?? "canboso",
      suggested_brand_slug: san.matchedProductSlug,
      recommended_action: prod
        ? "attach_to_existing_product"
        : "create_or_review",
      candidates: prod
        ? [
            {
              product: prod,
              score: 98,
              reason: san.isApiProduct
                ? "Exact API product match"
                : "Exact brand catalog match",
              packages: store.packages.filter(
                (pk) => pk.canonical_product_id === prod.id,
              ),
            },
          ]
        : [],
    });
  }

  if (method === "GET" && sub === "/offer-changes") {
    return json([]);
  }

  if (method === "GET" && sub === "/brands") {
    return json({
      brands: brandAssets.map((b) => ({
        slug: b.slug,
        name_ar: typeof b.name === "string" ? b.name : (b.name.ar ?? b.slug),
        name_en: typeof b.name === "string" ? b.name : (b.name.en ?? b.slug),
        category_id: b.categoryId,
        is_api_brand: b.categoryId === "api",
        aliases: b.aliases ? [...b.aliases] : [],
      })),
      categories: brandCategories.map((c) => ({
        id: c.id,
        name_ar: typeof c.name === "string" ? c.name : (c.name.ar ?? c.id),
        name_en: typeof c.name === "string" ? c.name : (c.name.en ?? c.id),
        kind: c.kind ?? "apps",
        accent: c.accent,
        order: c.order,
      })),
    });
  }

  if (method === "GET" && sub === "/workspace") {
    return json(buildWorkspaceProducts(store));
  }

  if (method === "POST" && sub === "/catalog/import-storefront") {
    const restored = restoreMissingCanonicalProducts(store);
    return json({
      imported_count: restored.importedCount,
      skipped_count: restored.skippedCount,
      total_products: restored.totalProducts,
    });
  }

  if (method === "POST" && sub === "/catalog/map-offer") {
    const body = await readJsonBody<{
      supplier_offer_id?: string;
      canonical_product_id?: string;
      package_name_ar?: string;
      package_name_en?: string;
      package_slug?: string;
    }>(request);
    const offer = store.offers.find((o) => o.id === body.supplier_offer_id);
    if (!offer) return json({ error: "Offer not found" }, { status: 404 });
    const san = getSanitizedOffer(offer);
    const prod =
      store.products.find((p) => p.id === body.canonical_product_id) ??
      (san.matchedProductSlug
        ? store.products.find((p) => p.slug === san.matchedProductSlug)
        : undefined);
    if (!prod) return json({ error: "Product not found" }, { status: 404 });

    const pkg: CanonicalPackageRecord = {
      id: randomUUID(),
      canonical_product_id: prod.id,
      slug: body.package_slug || `${prod.slug}-${randomUUID().slice(0, 6)}`,
      name_ar: body.package_name_ar || san.titleAr,
      name_en: body.package_name_en || san.titleEn,
      description_ar: san.descriptionAr,
      description_en: san.descriptionEn,
      duration_value: san.durationValue,
      duration_unit: san.durationUnit,
      account_type: san.accountType,
      activation_mode: san.activationMode,
      warranty_kind:
        san.warrantyKind === "replacement" ? "limited" : san.warrantyKind,
      warranty_days: san.warrantyDays,
      warranty_label_ar: san.warrantyLabelAr,
      warranty_label_en: san.warrantyLabelEn,
      credit_amount:
        san.creditAmount !== null ? String(san.creditAmount) : null,
      credit_currency: san.creditCurrency,
      status: "ready",
      is_visible: true,
      featured: false,
      display_order:
        store.packages.filter((p) => p.canonical_product_id === prod.id)
          .length + 1,
      min_quantity: offer.min_quantity ?? 1,
      max_quantity: offer.max_quantity ?? null,
      created_at: now,
      updated_at: now,
    };
    const link: PackageSupplierLinkRecord = {
      id: randomUUID(),
      canonical_package_id: pkg.id,
      supplier_offer_id: offer.id,
      role: "primary",
      priority: 1,
      is_active: true,
      notes: null,
      created_at: now,
      updated_at: now,
    };
    store.packages.push(pkg);
    store.links.push(link);
    // Also register into approvals so it exports cleanly!
    store.approvals.push({
      id: pkg.id,
      productSlug: prod.slug,
      packageSlug: pkg.slug,
      primaryOfferId: offer.id,
      backupOfferId: null,
      customNameAr: pkg.name_ar,
      customNameEn: pkg.name_en,
      customDescriptionAr: pkg.description_ar,
      customDescriptionEn: pkg.description_en,
      includeBulkDiscounts: true,
      approved: true,
      approvedAt: now,
      updatedAt: now,
    });
    appendAudit(store, "map_offer", "canonical_package", pkg.id, {
      product: prod.slug,
      offerId: offer.id,
    });
    saveLocalStore(store);
    return json({ product: prod, package: pkg, link });
  }

  if (method === "POST" && sub === "/products") {
    const body = await readJsonBody<Partial<CanonicalProductRecord>>(request);
    const slug = (body.slug || "custom-product").trim().toLowerCase();
    const prod: CanonicalProductRecord = {
      id: `prod-${slug}`,
      slug,
      brand_slug: body.brand_slug ?? slug,
      aliases: body.aliases ?? [],
      name_ar: body.name_ar || body.name_en || slug,
      name_en: body.name_en || body.name_ar || slug,
      description_ar: body.description_ar || "",
      description_en: body.description_en || "",
      category_id: body.category_id || "ai",
      product_classification:
        body.category_id === "api" ? "api_proxy_service" : "standard_digital",
      status: body.status || "ready",
      is_visible: body.is_visible ?? true,
      featured: body.featured ?? false,
      display_order: store.products.length + 1,
      image_url: body.image_url ?? null,
      created_at: now,
      updated_at: now,
    };
    store.products.push(prod);
    saveLocalStore(store);
    return json(prod);
  }

  const prodMatch = sub.match(/^\/products\/([^/]+)$/);
  if (prodMatch) {
    const prod = store.products.find((p) => p.id === prodMatch[1]);
    if (!prod) return json({ error: "Product not found" }, { status: 404 });
    if (method === "PATCH" || method === "PUT") {
      const body = await readJsonBody<Partial<CanonicalProductRecord>>(request);
      Object.assign(prod, body, { updated_at: now });
      saveLocalStore(store);
      return json(prod);
    }
    if (method === "DELETE") {
      store.products = store.products.filter((p) => p.id !== prodMatch[1]);
      saveLocalStore(store);
      return json({ ok: true });
    }
  }

  if (method === "POST" && sub === "/packages") {
    const body = await readJsonBody<Partial<CanonicalPackageRecord>>(request);
    const pkg: CanonicalPackageRecord = {
      id: randomUUID(),
      canonical_product_id: body.canonical_product_id || "",
      slug: body.slug || `pkg-${randomUUID().slice(0, 6)}`,
      name_ar: body.name_ar || body.name_en || "باقة",
      name_en: body.name_en || body.name_ar || "Package",
      description_ar: body.description_ar ?? null,
      description_en: body.description_en ?? null,
      duration_value: body.duration_value ?? null,
      duration_unit: body.duration_unit ?? null,
      account_type: body.account_type ?? null,
      activation_mode: body.activation_mode ?? "instant_code",
      warranty_kind: body.warranty_kind ?? "none",
      warranty_days: body.warranty_days ?? null,
      warranty_label_ar: body.warranty_label_ar ?? null,
      warranty_label_en: body.warranty_label_en ?? null,
      credit_amount: body.credit_amount ?? null,
      credit_currency: body.credit_currency ?? null,
      status: body.status ?? "ready",
      is_visible: body.is_visible ?? true,
      featured: body.featured ?? false,
      display_order: store.packages.length + 1,
      min_quantity: body.min_quantity ?? 1,
      max_quantity: body.max_quantity ?? null,
      created_at: now,
      updated_at: now,
    };
    store.packages.push(pkg);
    saveLocalStore(store);
    return json(pkg);
  }

  const pkgMatch = sub.match(/^\/packages\/([^/]+)(?:\/(links|sync-fields))?$/);
  if (pkgMatch) {
    const [, pkgId, action] = pkgMatch;
    const pkg = store.packages.find((p) => p.id === pkgId);
    if (!pkg) return json({ error: "Package not found" }, { status: 404 });
    if (method === "POST" && action === "links") {
      const body = await readJsonBody<{
        supplier_offer_id?: string;
        role?: PackageSupplierLinkRecord["role"];
        priority?: number;
      }>(request);
      const link: PackageSupplierLinkRecord = {
        id: randomUUID(),
        canonical_package_id: pkgId,
        supplier_offer_id: body.supplier_offer_id || "",
        role: body.role ?? "primary",
        priority: body.priority ?? 1,
        is_active: true,
        notes: null,
        created_at: now,
        updated_at: now,
      };
      store.links.push(link);
      saveLocalStore(store);
      return json(link);
    }
    if (method === "POST" && action === "sync-fields") {
      return json({ updated_fields: [], package: pkg });
    }
    if ((method === "PATCH" || method === "PUT") && !action) {
      const body = await readJsonBody<Partial<CanonicalPackageRecord>>(request);
      Object.assign(pkg, body, { updated_at: now });
      saveLocalStore(store);
      return json(pkg);
    }
    if (method === "DELETE" && !action) {
      store.packages = store.packages.filter((p) => p.id !== pkgId);
      store.links = store.links.filter((l) => l.canonical_package_id !== pkgId);
      store.approvals = store.approvals.filter((a) => a.id !== pkgId);
      saveLocalStore(store);
      return json({ ok: true });
    }
  }

  const linkMatch = sub.match(/^\/links\/([^/]+)$/);
  if (linkMatch) {
    if (method === "DELETE") {
      store.links = store.links.filter((l) => l.id !== linkMatch[1]);
      saveLocalStore(store);
      return json({ ok: true });
    }
    if (method === "PATCH" || method === "PUT") {
      const link = store.links.find((l) => l.id === linkMatch[1]);
      if (!link) return json({ error: "Link not found" }, { status: 404 });
      const body =
        await readJsonBody<Partial<PackageSupplierLinkRecord>>(request);
      Object.assign(link, body, { updated_at: now });
      saveLocalStore(store);
      return json(link);
    }
  }

  // --- FX Rates & Pricing Rules ---
  if (method === "GET" && sub === "/fx-rates") {
    return json(store.fxRates);
  }
  if (method === "GET" && sub === "/fx-rates/history") {
    return json([]);
  }
  if (method === "POST" && sub === "/fx-rates") {
    const body = await readJsonBody<{
      from_currency?: string;
      to_currency?: string;
      rate?: string | number;
      notes?: string;
    }>(request);
    const from = (body.from_currency || "USD").toUpperCase();
    const to = (body.to_currency || "YER").toUpperCase();
    const rateStr = String(body.rate ?? "550");
    const existing = store.fxRates.find(
      (r) => r.from_currency === from && r.to_currency === to,
    );
    if (existing) {
      existing.rate = rateStr;
      existing.notes = body.notes ?? existing.notes;
      existing.updated_at = now;
      existing.effective_at = now;
      existing.is_active = true;
      appendAudit(store, "upsert_fx_rate", "fx_rate", existing.id, {
        from,
        to,
        rate: rateStr,
      });
      saveLocalStore(store);
      return json(existing);
    }
    const rec: FxRateRecord = {
      id: `fx-${from.toLowerCase()}-${to.toLowerCase()}`,
      from_currency: from,
      to_currency: to,
      rate: rateStr,
      is_active: true,
      effective_at: now,
      notes: body.notes ?? null,
      created_at: now,
      updated_at: now,
      updated_by: "local-operator",
    };
    store.fxRates.push(rec);
    appendAudit(store, "upsert_fx_rate", "fx_rate", rec.id, {
      from,
      to,
      rate: rateStr,
    });
    saveLocalStore(store);
    return json(rec);
  }
  const fxDel = sub.match(/^\/fx-rates\/([^/]+)$/);
  if (method === "DELETE" && fxDel) {
    store.fxRates = store.fxRates.filter((r) => r.id !== fxDel[1]);
    saveLocalStore(store);
    return json({ ok: true });
  }

  if (method === "GET" && sub === "/pricing-rules") {
    return json(store.pricingRules);
  }
  if (method === "POST" && sub === "/pricing-rules") {
    const body = await readJsonBody<Partial<PricingRuleRecord>>(request);
    const id = body.id || `rule-${randomUUID().slice(0, 8)}`;
    const existing = store.pricingRules.find((r) => r.id === id);
    const rec: PricingRuleRecord = {
      id,
      scope_type: body.scope_type ?? "global",
      scope_target_id: body.scope_target_id ?? "global",
      display_currency: (body.display_currency ?? "YER").toUpperCase(),
      profit_mode: body.profit_mode ?? "markup",
      profit_value: body.profit_value ?? "20",
      profit_fixed: body.profit_fixed ?? null,
      fixed_sell_price: body.fixed_sell_price ?? null,
      fixed_sell_currency: body.fixed_sell_currency ?? null,
      fixed_expense: body.fixed_expense ?? "0",
      percent_expense: body.percent_expense ?? "0",
      payment_fee_percent: body.payment_fee_percent ?? "0",
      transfer_fee_percent: body.transfer_fee_percent ?? "0",
      warranty_reserve_percent: body.warranty_reserve_percent ?? "0",
      min_profit: body.min_profit ?? "150",
      rounding_mode: body.rounding_mode ?? "ceil",
      rounding_step: body.rounding_step ?? "50",
      priority: body.priority ?? 50,
      enabled: body.enabled ?? true,
      created_at: existing?.created_at ?? now,
      updated_at: now,
      created_by: "local-operator",
      updated_by: "local-operator",
    };
    if (existing) Object.assign(existing, rec);
    else store.pricingRules.push(rec);
    appendAudit(store, "upsert_pricing_rule", "pricing_rule", id);
    saveLocalStore(store);
    return json(rec);
  }
  const prDel = sub.match(/^\/pricing-rules\/([^/]+)$/);
  if (method === "DELETE" && prDel) {
    store.pricingRules = store.pricingRules.filter((r) => r.id !== prDel[1]);
    saveLocalStore(store);
    return json({ ok: true });
  }

  if (method === "POST" && sub === "/pricing/simulate") {
    const body = await readJsonBody<{
      wholesale_cost?: string | number;
      wholesale_currency?: string;
      display_currency?: "YER" | "USD";
      quantity?: number;
      supplier_offer_id?: string;
      product_slug?: string;
    }>(request);
    const offer = body.supplier_offer_id
      ? store.offers.find((o) => o.id === body.supplier_offer_id)
      : undefined;
    const cost = Number(body.wholesale_cost ?? offer?.wholesale_cost ?? 10);
    const cur = body.wholesale_currency ?? offer?.wholesale_currency ?? "USD";
    const quote = computeLocalOfferQuote({
      wholesaleCost: cost,
      wholesaleCurrency: cur,
      quantity: body.quantity ?? 1,
      productSlug:
        body.product_slug ??
        (offer ? getSanitizedOffer(offer).matchedProductSlug : null),
      fxRates: store.fxRates,
      campaign: store.launchCampaign,
    });
    return json(
      toSdkBreakdown(quote, body.display_currency ?? "YER", body.quantity ?? 1),
    );
  }

  if (method === "POST" && sub === "/pricing/compare") {
    const { preview } = buildApprovedStorefrontCatalog(store);
    return json({
      total_packages: preview.ready_packages_count,
      affected_packages: preview.ready_packages_count,
      items: [],
    });
  }

  // --- Publish Preview, Publish (writes clean approved-catalog.json), History & Audit ---
  if (method === "GET" && sub === "/publish/preview") {
    const { preview } = buildApprovedStorefrontCatalog(store);
    return json(preview);
  }

  if (method === "POST" && sub === "/publish") {
    const body = await readJsonBody<{ notes?: string }>(request);
    const { record } = publishApprovedCatalogToFile(store, body.notes);
    return json(record);
  }

  if (method === "GET" && sub === "/publish/history") {
    return json(store.publishedSnapshots);
  }

  if (method === "POST" && sub === "/rollback") {
    const body = await readJsonBody<{ version?: number }>(request);
    const target = store.publishedSnapshots.find(
      (s) => s.version === body.version,
    );
    if (!target)
      return json({ error: "Snapshot version not found" }, { status: 404 });
    for (const s of store.publishedSnapshots)
      s.is_active = s.version === target.version;
    if (target.catalog_payload_json) {
      writeApprovedSnapshotFiles(target.catalog_payload_json);
    }
    saveLocalStore(store);
    return json(target);
  }

  if (method === "GET" && sub === "/audit") {
    return json(store.auditEvents);
  }

  return json(
    { error: `Unhandled local commerce route: ${method} ${sub}` },
    { status: 404 },
  );
}

export const GET: RequestHandler = ({ params, request, url }) =>
  handleRequest("GET", params.path ?? "", request, url);
export const POST: RequestHandler = ({ params, request, url }) =>
  handleRequest("POST", params.path ?? "", request, url);
export const PATCH: RequestHandler = ({ params, request, url }) =>
  handleRequest("PATCH", params.path ?? "", request, url);
export const PUT: RequestHandler = ({ params, request, url }) =>
  handleRequest("PUT", params.path ?? "", request, url);
export const DELETE: RequestHandler = ({ params, request, url }) =>
  handleRequest("DELETE", params.path ?? "", request, url);
