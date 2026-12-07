import { type AuditEvent } from "@mulverse/sdk";
import {
  attachSupplierOffer,
  comparePricingImpact,
  createPackage,
  createProduct,
  createSupplierAccount,
  deleteFxRate,
  deletePackage,
  deletePricingRule,
  deleteProduct,
  deleteSupplierAccount,
  detachSupplierLink,
  getBrandRegistry,
  getCommerceOverview,
  getOfferMappingSuggestions,
  getWorkspaceCatalog,
  importStorefrontCatalog,
  listAccountSnapshots,
  listCommerceAudit,
  listFxRateHistory,
  listFxRates,
  listOfferChanges,
  listOffers,
  listPricingRules,
  listPublishHistory,
  listSupplierAccounts,
  listSupplierKinds,
  mapOfferToCatalog,
  previewPublishDiff,
  publishCatalog,
  resetSupplierCooldown,
  retryFailedSyncs,
  revokeSupplierKey,
  rollbackCatalog,
  rotateSupplierKey,
  simulatePrice,
  syncAllSupplierAccounts,
  syncPackageFields,
  syncSupplierAccount,
  testSupplierConnection,
  updatePackage,
  updateProduct,
  updateSupplierAccount,
  updateSupplierLink,
  upsertFxRate,
  upsertPricingRule,
  type AttachSupplierOfferInput,
  type CanonicalPackageRecord,
  type CanonicalProductRecord,
  type CatalogRegistryResponse,
  type CommerceOverviewDto,
  type CreateCanonicalPackageInput,
  type CreateCanonicalProductInput,
  type CreateSupplierAccountInput,
  type FxRateHistoryRecord,
  type FxRateRecord,
  type ImportStorefrontCatalogResult,
  type MapOfferToCatalogInput,
  type MapOfferToCatalogResult,
  type OfferClassification,
  type OfferMappingSuggestionsDto,
  type PackageSupplierLinkRecord,
  type PriceCalculationBreakdown,
  type PriceSimulationInput,
  type PricingImpactComparisonInput,
  type PricingImpactComparisonResult,
  type PricingRuleRecord,
  type PublishedSnapshotRecord,
  type PublishPreviewResult,
  type RotateSupplierSecretInput,
  type SupplierAccountSummary,
  type SupplierKindMetaDto,
  type SupplierOfferAdminDto,
  type SupplierOfferChangeRecord,
  type SupplierSnapshotSummaryDto,
  type SyncAccountResult,
  type SyncCanonicalFieldsResult,
  type TestSupplierConnectionInput,
  type TestSupplierConnectionResult,
  type UpdateCanonicalPackageInput,
  type UpdateCanonicalProductInput,
  type UpdateSupplierAccountInput,
  type UpdateSupplierLinkInput,
  type UpsertFxRateInput,
  type UpsertPricingRuleInput,
  type WorkspaceProductDto,
} from "#lib/commerce-sdk/index.js";
import { queryOptions, type QueryClient } from "@tanstack/svelte-query";
import { extractErrorMessage } from "./api";

export const commerceQueryKeys = {
  all: ["commerce"] as const,
  overview: () => ["commerce", "overview"] as const,
  kinds: () => ["commerce", "kinds"] as const,
  accounts: () => ["commerce", "accounts"] as const,
  snapshots: (accountId: string) =>
    ["commerce", "snapshots", accountId] as const,
  offers: (params?: {
    accountId?: string;
    includeExcluded?: boolean;
    classification?: OfferClassification;
    search?: string;
  }) => ["commerce", "offers", params ?? {}] as const,
  offerChanges: (accountId?: string) =>
    ["commerce", "offer-changes", accountId ?? "all"] as const,
  brands: () => ["commerce", "brands"] as const,
  fxRates: () => ["commerce", "fx-rates"] as const,
  fxRateHistory: () => ["commerce", "fx-rate-history"] as const,
  pricingRules: () => ["commerce", "pricing-rules"] as const,
  workspace: (displayCurrency: string) =>
    ["commerce", "workspace", displayCurrency] as const,
  publishPreview: (displayCurrency: string) =>
    ["commerce", "publish-preview", displayCurrency] as const,
  publishHistory: () => ["commerce", "publish-history"] as const,
  audit: () => ["commerce", "audit"] as const,
};

async function unwrap<T>(
  request: Promise<{ data?: T; error?: unknown }>,
  label: string,
): Promise<T> {
  const response = await request;
  if (response.error)
    throw new Error(extractErrorMessage(response.error, label));
  if (response.data === undefined) throw new Error(label);
  return response.data;
}

async function expectOk(
  request: Promise<{ error?: unknown }>,
  label: string,
): Promise<void> {
  const response = await request;
  if (response.error)
    throw new Error(extractErrorMessage(response.error, label));
}

export function isCommerceForbidden(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message.toLowerCase()
      : String(err ?? "").toLowerCase();
  return (
    msg.includes("permission") ||
    msg.includes("forbidden") ||
    msg.includes("multi-factor") ||
    msg.includes("totp") ||
    msg.includes("403")
  );
}

export async function invalidateCommerceCatalog(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.overview() }),
    queryClient.invalidateQueries({ queryKey: ["commerce", "workspace"] }),
    queryClient.invalidateQueries({
      queryKey: ["commerce", "publish-preview"],
    }),
    queryClient.invalidateQueries({
      queryKey: commerceQueryKeys.publishHistory(),
    }),
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.audit() }),
  ]);
}

export async function invalidateCommerceSuppliers(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.overview() }),
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.accounts() }),
    queryClient.invalidateQueries({ queryKey: ["commerce", "offers"] }),
    queryClient.invalidateQueries({ queryKey: ["commerce", "offer-changes"] }),
    queryClient.invalidateQueries({ queryKey: ["commerce", "snapshots"] }),
    queryClient.invalidateQueries({ queryKey: ["commerce", "workspace"] }),
    queryClient.invalidateQueries({
      queryKey: ["commerce", "publish-preview"],
    }),
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.audit() }),
  ]);
}

export async function invalidateCommercePricing(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.overview() }),
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.fxRates() }),
    queryClient.invalidateQueries({
      queryKey: commerceQueryKeys.fxRateHistory(),
    }),
    queryClient.invalidateQueries({
      queryKey: commerceQueryKeys.pricingRules(),
    }),
    queryClient.invalidateQueries({ queryKey: ["commerce", "workspace"] }),
    queryClient.invalidateQueries({
      queryKey: ["commerce", "publish-preview"],
    }),
    queryClient.invalidateQueries({ queryKey: commerceQueryKeys.audit() }),
  ]);
}

export function commerceOverviewQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.overview(),
    queryFn: () =>
      unwrap<CommerceOverviewDto>(
        getCommerceOverview(),
        "Could not load Commerce overview.",
      ),
  });
}

export function supplierKindsQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.kinds(),
    queryFn: () =>
      unwrap<SupplierKindMetaDto[]>(
        listSupplierKinds(),
        "Could not load supplier kinds.",
      ),
    staleTime: 1000 * 60 * 10,
  });
}

export function supplierAccountsQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.accounts(),
    queryFn: () =>
      unwrap<SupplierAccountSummary[]>(
        listSupplierAccounts(),
        "Could not load supplier accounts.",
      ),
  });
}

export function accountSnapshotsQueryOptions(accountId: string) {
  return queryOptions({
    queryKey: commerceQueryKeys.snapshots(accountId),
    queryFn: () =>
      unwrap<SupplierSnapshotSummaryDto[]>(
        listAccountSnapshots({ path: { id: accountId }, query: { limit: 20 } }),
        "Could not load sync snapshots.",
      ),
    enabled: Boolean(accountId),
  });
}

export function commerceOffersQueryOptions(params?: {
  accountId?: string;
  includeExcluded?: boolean;
  classification?: OfferClassification;
  search?: string;
  limit?: number;
}) {
  return queryOptions({
    queryKey: commerceQueryKeys.offers(params),
    queryFn: () =>
      unwrap<SupplierOfferAdminDto[]>(
        listOffers({
          query: {
            account_id: params?.accountId || undefined,
            include_excluded: params?.includeExcluded ?? true,
            classification: params?.classification || undefined,
            search: params?.search?.trim() || undefined,
            limit: params?.limit ?? 5000,
          },
        }),
        "Could not load supplier offers.",
      ),
    staleTime: 60_000,
    placeholderData: (previousData) => previousData,
  });
}

export function offerChangesQueryOptions(accountId?: string) {
  return queryOptions({
    queryKey: commerceQueryKeys.offerChanges(accountId),
    queryFn: () =>
      unwrap<SupplierOfferChangeRecord[]>(
        listOfferChanges({
          query: {
            account_id: accountId || undefined,
            limit: 100,
          },
        }),
        "Could not load price & stock changes.",
      ),
  });
}

export function brandRegistryQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.brands(),
    queryFn: () =>
      unwrap<CatalogRegistryResponse>(
        getBrandRegistry(),
        "Could not load brand registry.",
      ),
    staleTime: 1000 * 60 * 10,
  });
}

export function fxRatesQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.fxRates(),
    queryFn: () =>
      unwrap<FxRateRecord[]>(listFxRates(), "Could not load FX rates."),
  });
}

export function fxRateHistoryQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.fxRateHistory(),
    queryFn: () =>
      unwrap<FxRateHistoryRecord[]>(
        listFxRateHistory({ query: { limit: 100 } }),
        "Could not load FX rate history.",
      ),
  });
}

export function pricingRulesQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.pricingRules(),
    queryFn: () =>
      unwrap<PricingRuleRecord[]>(
        listPricingRules(),
        "Could not load pricing rules.",
      ),
  });
}

export function workspaceCatalogQueryOptions(displayCurrency: string) {
  return queryOptions({
    queryKey: commerceQueryKeys.workspace(displayCurrency),
    queryFn: () =>
      unwrap<WorkspaceProductDto[]>(
        getWorkspaceCatalog({ query: { display_currency: displayCurrency } }),
        "Could not load catalog workspace.",
      ),
  });
}

export function publishPreviewQueryOptions(displayCurrency: string) {
  return queryOptions({
    queryKey: commerceQueryKeys.publishPreview(displayCurrency),
    queryFn: () =>
      unwrap<PublishPreviewResult>(
        previewPublishDiff({ query: { display_currency: displayCurrency } }),
        "Could not compute publish preview.",
      ),
  });
}

export function publishHistoryQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.publishHistory(),
    queryFn: () =>
      unwrap<PublishedSnapshotRecord[]>(
        listPublishHistory({ query: { limit: 25 } }),
        "Could not load publish history.",
      ),
  });
}

export function commerceAuditQueryOptions() {
  return queryOptions({
    queryKey: commerceQueryKeys.audit(),
    queryFn: () =>
      unwrap<AuditEvent[]>(
        listCommerceAudit({ query: { limit: 100 } }),
        "Could not load Commerce audit trail.",
      ),
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export async function runCreateSupplierAccount(
  queryClient: QueryClient,
  body: CreateSupplierAccountInput,
): Promise<SupplierAccountSummary> {
  const res = await unwrap(
    createSupplierAccount({ body }),
    "Failed to add supplier account.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runUpdateSupplierAccount(
  queryClient: QueryClient,
  id: string,
  body: UpdateSupplierAccountInput,
): Promise<SupplierAccountSummary> {
  const res = await unwrap(
    updateSupplierAccount({ path: { id }, body }),
    "Failed to update supplier account.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runDeleteSupplierAccount(
  queryClient: QueryClient,
  id: string,
): Promise<void> {
  await expectOk(
    deleteSupplierAccount({ path: { id } }),
    "Failed to remove supplier account.",
  );
  await invalidateCommerceSuppliers(queryClient);
}

export async function runRotateSupplierKey(
  queryClient: QueryClient,
  id: string,
  body: RotateSupplierSecretInput,
): Promise<SupplierAccountSummary> {
  const res = await unwrap(
    rotateSupplierKey({ path: { id }, body }),
    "Failed to store supplier API key.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runRevokeSupplierKey(
  queryClient: QueryClient,
  id: string,
): Promise<SupplierAccountSummary> {
  const res = await unwrap(
    revokeSupplierKey({ path: { id } }),
    "Failed to revoke supplier key.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runResetSupplierCooldown(
  queryClient: QueryClient,
  id: string,
): Promise<SupplierAccountSummary> {
  const res = await unwrap(
    resetSupplierCooldown({ path: { id } }),
    "Failed to clear supplier cooldown.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runSyncSupplierAccount(
  queryClient: QueryClient,
  id: string,
  force = true,
): Promise<SyncAccountResult> {
  const res = await unwrap(
    syncSupplierAccount({ path: { id }, query: { force } }),
    "Supplier sync failed.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runSyncAllSuppliers(
  queryClient: QueryClient,
  force = true,
): Promise<SyncAccountResult[]> {
  const res = await unwrap(
    syncAllSupplierAccounts({ query: { force } }),
    "Sync across suppliers failed.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runRetryFailedSyncs(
  queryClient: QueryClient,
): Promise<SyncAccountResult[]> {
  const res = await unwrap(
    retryFailedSyncs(),
    "Retry failed syncs operation failed.",
  );
  await invalidateCommerceSuppliers(queryClient);
  return res;
}

export async function runTestSupplierConnection(
  body: TestSupplierConnectionInput,
): Promise<TestSupplierConnectionResult> {
  return unwrap(
    testSupplierConnection({ body }),
    "Supplier connection test failed.",
  );
}

export async function runUpsertFxRate(
  queryClient: QueryClient,
  body: UpsertFxRateInput,
): Promise<FxRateRecord> {
  const res = await unwrap(upsertFxRate({ body }), "Failed to save FX rate.");
  await invalidateCommercePricing(queryClient);
  return res;
}

export async function runDeleteFxRate(
  queryClient: QueryClient,
  id: string,
): Promise<void> {
  await expectOk(deleteFxRate({ path: { id } }), "Failed to delete FX rate.");
  await invalidateCommercePricing(queryClient);
}

export async function runUpsertPricingRule(
  queryClient: QueryClient,
  body: UpsertPricingRuleInput,
): Promise<PricingRuleRecord> {
  const res = await unwrap(
    upsertPricingRule({ body }),
    "Failed to save pricing rule.",
  );
  await invalidateCommercePricing(queryClient);
  return res;
}

export async function runDeletePricingRule(
  queryClient: QueryClient,
  id: string,
): Promise<void> {
  await expectOk(
    deletePricingRule({ path: { id } }),
    "Failed to delete pricing rule.",
  );
  await invalidateCommercePricing(queryClient);
}

export async function runSimulatePrice(
  body: PriceSimulationInput,
): Promise<PriceCalculationBreakdown> {
  return unwrap(simulatePrice({ body }), "Simulation failed.");
}

export async function runComparePricingImpact(
  body: PricingImpactComparisonInput,
): Promise<PricingImpactComparisonResult> {
  return unwrap(
    comparePricingImpact({ body }),
    "Pricing impact comparison failed.",
  );
}

export async function runImportStorefrontCatalog(
  queryClient: QueryClient,
): Promise<ImportStorefrontCatalogResult> {
  const res = await unwrap(
    importStorefrontCatalog(),
    "Failed to import storefront catalog.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function fetchOfferMappingSuggestions(
  offerId: string,
): Promise<OfferMappingSuggestionsDto> {
  return unwrap(
    getOfferMappingSuggestions({ path: { id: offerId } }),
    "Could not load offer mapping suggestions.",
  );
}

export async function runMapOfferToCatalog(
  queryClient: QueryClient,
  body: MapOfferToCatalogInput,
): Promise<MapOfferToCatalogResult> {
  const res = await unwrap(
    mapOfferToCatalog({ body }),
    "Failed to map supplier offer to catalog.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runSyncPackageFields(
  queryClient: QueryClient,
  packageId: string,
): Promise<SyncCanonicalFieldsResult> {
  const res = await unwrap(
    syncPackageFields({ path: { id: packageId } }),
    "Failed to reconcile supplier-managed fields.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runCreateProduct(
  queryClient: QueryClient,
  body: CreateCanonicalProductInput,
): Promise<CanonicalProductRecord> {
  const res = await unwrap(
    createProduct({ body }),
    "Failed to create canonical product.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runUpdateProduct(
  queryClient: QueryClient,
  id: string,
  body: UpdateCanonicalProductInput,
): Promise<CanonicalProductRecord> {
  const res = await unwrap(
    updateProduct({ path: { id }, body }),
    "Failed to update canonical product.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runDeleteProduct(
  queryClient: QueryClient,
  id: string,
): Promise<void> {
  await expectOk(
    deleteProduct({ path: { id } }),
    "Failed to delete canonical product.",
  );
  await invalidateCommerceCatalog(queryClient);
}

export async function runCreatePackage(
  queryClient: QueryClient,
  body: CreateCanonicalPackageInput,
): Promise<CanonicalPackageRecord> {
  const res = await unwrap(
    createPackage({ body }),
    "Failed to create canonical package.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runUpdatePackage(
  queryClient: QueryClient,
  id: string,
  body: UpdateCanonicalPackageInput,
): Promise<CanonicalPackageRecord> {
  const res = await unwrap(
    updatePackage({ path: { id }, body }),
    "Failed to update canonical package.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runDeletePackage(
  queryClient: QueryClient,
  id: string,
): Promise<void> {
  await expectOk(
    deletePackage({ path: { id } }),
    "Failed to delete canonical package.",
  );
  await invalidateCommerceCatalog(queryClient);
}

export async function runAttachSupplierOffer(
  queryClient: QueryClient,
  packageId: string,
  body: AttachSupplierOfferInput,
): Promise<PackageSupplierLinkRecord> {
  const res = await unwrap(
    attachSupplierOffer({ path: { id: packageId }, body }),
    "Failed to attach supplier offer.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runUpdateSupplierLink(
  queryClient: QueryClient,
  linkId: string,
  body: UpdateSupplierLinkInput,
): Promise<PackageSupplierLinkRecord> {
  const res = await unwrap(
    updateSupplierLink({ path: { id: linkId }, body }),
    "Failed to update supplier link.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runDetachSupplierLink(
  queryClient: QueryClient,
  linkId: string,
): Promise<void> {
  await expectOk(
    detachSupplierLink({ path: { id: linkId } }),
    "Failed to detach supplier offer.",
  );
  await invalidateCommerceCatalog(queryClient);
}

export async function runPublishCatalog(
  queryClient: QueryClient,
  displayCurrency: string,
  notes?: string,
): Promise<PublishedSnapshotRecord> {
  const res = await unwrap(
    publishCatalog({
      body: { display_currency: displayCurrency, notes: notes || null },
    }),
    "Failed to publish catalog snapshot.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}

export async function runRollbackCatalog(
  queryClient: QueryClient,
  version: number,
  notes?: string,
): Promise<PublishedSnapshotRecord> {
  const res = await unwrap(
    rollbackCatalog({ body: { version, notes: notes || null } }),
    "Failed to rollback catalog snapshot.",
  );
  await invalidateCommerceCatalog(queryClient);
  return res;
}
