// Local commerce HTTP client functions using the shared @mulverse/sdk client.
import { client as _heyApiClient, type Options } from "@mulverse/sdk";
import type {
  AttachSupplierOfferData,
  AttachSupplierOfferResponse,
  ComparePricingImpactData,
  ComparePricingImpactResponse,
  CreatePackageData,
  CreatePackageResponse,
  CreateProductData,
  CreateProductResponse,
  CreateSupplierAccountData,
  CreateSupplierAccountResponse,
  DeleteFxRateData,
  DeleteFxRateResponse,
  DeletePackageData,
  DeletePackageResponse,
  DeletePricingRuleData,
  DeletePricingRuleResponse,
  DeleteProductData,
  DeleteProductResponse,
  DeleteSupplierAccountData,
  DeleteSupplierAccountResponse,
  DetachSupplierLinkData,
  DetachSupplierLinkResponse,
  GetBrandRegistryData,
  GetBrandRegistryResponse,
  GetCommerceOverviewData,
  GetCommerceOverviewResponse,
  GetOfferMappingSuggestionsData,
  GetOfferMappingSuggestionsResponse,
  GetWorkspaceCatalogData,
  GetWorkspaceCatalogResponse,
  ImportStorefrontCatalogData,
  ImportStorefrontCatalogResponse,
  ListAccountSnapshotsData,
  ListAccountSnapshotsResponse,
  ListCommerceAuditData,
  ListCommerceAuditResponse,
  ListFxRateHistoryData,
  ListFxRateHistoryResponse,
  ListFxRatesData,
  ListFxRatesResponse,
  ListOfferChangesData,
  ListOfferChangesResponse,
  ListOffersData,
  ListOffersResponse,
  ListPricingRulesData,
  ListPricingRulesResponse,
  ListPublishHistoryData,
  ListPublishHistoryResponse,
  ListSupplierAccountsData,
  ListSupplierAccountsResponse,
  ListSupplierKindsData,
  ListSupplierKindsResponse,
  MapOfferToCatalogData,
  MapOfferToCatalogResponse,
  PreviewPublishDiffData,
  PreviewPublishDiffResponse,
  PublishCatalogData,
  PublishCatalogResponse,
  ResetSupplierCooldownData,
  ResetSupplierCooldownResponse,
  RetryFailedSyncsData,
  RetryFailedSyncsResponse,
  RevokeSupplierKeyData,
  RevokeSupplierKeyResponse,
  RollbackCatalogData,
  RollbackCatalogResponse,
  RotateSupplierKeyData,
  RotateSupplierKeyResponse,
  SimulatePriceData,
  SimulatePriceResponse,
  SyncAllSupplierAccountsData,
  SyncAllSupplierAccountsResponse,
  SyncPackageFieldsData,
  SyncPackageFieldsResponse,
  SyncSupplierAccountData,
  SyncSupplierAccountResponse,
  TestSupplierConnectionData,
  TestSupplierConnectionResponse,
  UpdatePackageData,
  UpdatePackageResponse,
  UpdateProductData,
  UpdateProductResponse,
  UpdateSupplierAccountData,
  UpdateSupplierAccountResponse,
  UpdateSupplierLinkData,
  UpdateSupplierLinkResponse,
  UpsertFxRateData,
  UpsertFxRateResponse,
  UpsertPricingRuleData,
  UpsertPricingRuleResponse,
} from "./types.js";

export const attachSupplierOffer = <ThrowOnError extends boolean = false>(options: Options<AttachSupplierOfferData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<AttachSupplierOfferResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/packages/{id}/links',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const comparePricingImpact = <ThrowOnError extends boolean = false>(options: Options<ComparePricingImpactData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<ComparePricingImpactResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/pricing/compare',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const createPackage = <ThrowOnError extends boolean = false>(options: Options<CreatePackageData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<CreatePackageResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/packages',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const createProduct = <ThrowOnError extends boolean = false>(options: Options<CreateProductData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<CreateProductResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/products',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const createSupplierAccount = <ThrowOnError extends boolean = false>(options: Options<CreateSupplierAccountData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<CreateSupplierAccountResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const deleteFxRate = <ThrowOnError extends boolean = false>(options: Options<DeleteFxRateData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).delete<DeleteFxRateResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/fx-rates/{id}',
        ...options
    });
};

export const deletePackage = <ThrowOnError extends boolean = false>(options: Options<DeletePackageData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).delete<DeletePackageResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/packages/{id}',
        ...options
    });
};

export const deletePricingRule = <ThrowOnError extends boolean = false>(options: Options<DeletePricingRuleData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).delete<DeletePricingRuleResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/pricing-rules/{id}',
        ...options
    });
};

export const deleteProduct = <ThrowOnError extends boolean = false>(options: Options<DeleteProductData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).delete<DeleteProductResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/products/{id}',
        ...options
    });
};

export const deleteSupplierAccount = <ThrowOnError extends boolean = false>(options: Options<DeleteSupplierAccountData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).delete<DeleteSupplierAccountResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}',
        ...options
    });
};

export const detachSupplierLink = <ThrowOnError extends boolean = false>(options: Options<DetachSupplierLinkData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).delete<DetachSupplierLinkResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/links/{id}',
        ...options
    });
};

export const getBrandRegistry = <ThrowOnError extends boolean = false>(options?: Options<GetBrandRegistryData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<GetBrandRegistryResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/brands',
        ...options
    });
};

export const getCommerceOverview = <ThrowOnError extends boolean = false>(options?: Options<GetCommerceOverviewData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<GetCommerceOverviewResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/overview',
        ...options
    });
};

export const getOfferMappingSuggestions = <ThrowOnError extends boolean = false>(options: Options<GetOfferMappingSuggestionsData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).get<GetOfferMappingSuggestionsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/offers/{id}/mapping-suggestions',
        ...options
    });
};

export const getWorkspaceCatalog = <ThrowOnError extends boolean = false>(options?: Options<GetWorkspaceCatalogData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<GetWorkspaceCatalogResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/workspace',
        ...options
    });
};

export const importStorefrontCatalog = <ThrowOnError extends boolean = false>(options?: Options<ImportStorefrontCatalogData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).post<ImportStorefrontCatalogResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/catalog/import-storefront',
        ...options
    });
};

export const listAccountSnapshots = <ThrowOnError extends boolean = false>(options: Options<ListAccountSnapshotsData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).get<ListAccountSnapshotsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}/snapshots',
        ...options
    });
};

export const listCommerceAudit = <ThrowOnError extends boolean = false>(options?: Options<ListCommerceAuditData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListCommerceAuditResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/audit',
        ...options
    });
};

export const listFxRateHistory = <ThrowOnError extends boolean = false>(options?: Options<ListFxRateHistoryData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListFxRateHistoryResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/fx-rates/history',
        ...options
    });
};

export const listFxRates = <ThrowOnError extends boolean = false>(options?: Options<ListFxRatesData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListFxRatesResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/fx-rates',
        ...options
    });
};

export const listOfferChanges = <ThrowOnError extends boolean = false>(options?: Options<ListOfferChangesData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListOfferChangesResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/offer-changes',
        ...options
    });
};

export const listOffers = <ThrowOnError extends boolean = false>(options?: Options<ListOffersData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListOffersResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/offers',
        ...options
    });
};

export const listPricingRules = <ThrowOnError extends boolean = false>(options?: Options<ListPricingRulesData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListPricingRulesResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/pricing-rules',
        ...options
    });
};

export const listPublishHistory = <ThrowOnError extends boolean = false>(options?: Options<ListPublishHistoryData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListPublishHistoryResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/publish/history',
        ...options
    });
};

export const listSupplierAccounts = <ThrowOnError extends boolean = false>(options?: Options<ListSupplierAccountsData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListSupplierAccountsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts',
        ...options
    });
};

export const listSupplierKinds = <ThrowOnError extends boolean = false>(options?: Options<ListSupplierKindsData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<ListSupplierKindsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/suppliers/kinds',
        ...options
    });
};

export const mapOfferToCatalog = <ThrowOnError extends boolean = false>(options: Options<MapOfferToCatalogData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<MapOfferToCatalogResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/catalog/map-offer',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const previewPublishDiff = <ThrowOnError extends boolean = false>(options?: Options<PreviewPublishDiffData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).get<PreviewPublishDiffResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/publish/preview',
        ...options
    });
};

export const publishCatalog = <ThrowOnError extends boolean = false>(options: Options<PublishCatalogData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<PublishCatalogResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/publish',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const resetSupplierCooldown = <ThrowOnError extends boolean = false>(options: Options<ResetSupplierCooldownData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<ResetSupplierCooldownResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}/reset-cooldown',
        ...options
    });
};

export const retryFailedSyncs = <ThrowOnError extends boolean = false>(options?: Options<RetryFailedSyncsData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).post<RetryFailedSyncsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/maintenance/retry-failed',
        ...options
    });
};

export const revokeSupplierKey = <ThrowOnError extends boolean = false>(options: Options<RevokeSupplierKeyData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<RevokeSupplierKeyResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}/revoke-key',
        ...options
    });
};

export const rollbackCatalog = <ThrowOnError extends boolean = false>(options: Options<RollbackCatalogData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<RollbackCatalogResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/rollback',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const rotateSupplierKey = <ThrowOnError extends boolean = false>(options: Options<RotateSupplierKeyData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<RotateSupplierKeyResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}/rotate-key',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const simulatePrice = <ThrowOnError extends boolean = false>(options: Options<SimulatePriceData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<SimulatePriceResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/pricing/simulate',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const syncAllSupplierAccounts = <ThrowOnError extends boolean = false>(options?: Options<SyncAllSupplierAccountsData, ThrowOnError>) => {
    return (options?.client ?? _heyApiClient).post<SyncAllSupplierAccountsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/sync-all',
        ...options
    });
};

export const syncPackageFields = <ThrowOnError extends boolean = false>(options: Options<SyncPackageFieldsData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<SyncPackageFieldsResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/packages/{id}/sync-fields',
        ...options
    });
};

export const syncSupplierAccount = <ThrowOnError extends boolean = false>(options: Options<SyncSupplierAccountData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<SyncSupplierAccountResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}/sync',
        ...options
    });
};

export const testSupplierConnection = <ThrowOnError extends boolean = false>(options: Options<TestSupplierConnectionData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).post<TestSupplierConnectionResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/test-connection',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const updatePackage = <ThrowOnError extends boolean = false>(options: Options<UpdatePackageData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).put<UpdatePackageResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/packages/{id}',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const updateProduct = <ThrowOnError extends boolean = false>(options: Options<UpdateProductData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).put<UpdateProductResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/products/{id}',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const updateSupplierAccount = <ThrowOnError extends boolean = false>(options: Options<UpdateSupplierAccountData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).put<UpdateSupplierAccountResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/accounts/{id}',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const updateSupplierLink = <ThrowOnError extends boolean = false>(options: Options<UpdateSupplierLinkData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).put<UpdateSupplierLinkResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/links/{id}',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const upsertFxRate = <ThrowOnError extends boolean = false>(options: Options<UpsertFxRateData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).put<UpsertFxRateResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/fx-rates',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};

export const upsertPricingRule = <ThrowOnError extends boolean = false>(options: Options<UpsertPricingRuleData, ThrowOnError>) => {
    return (options.client ?? _heyApiClient).put<UpsertPricingRuleResponse, unknown, ThrowOnError>({
        security: [
            {
                scheme: 'bearer',
                type: 'http'
            }
        ],
        url: '/api/v1/admin/commerce/pricing-rules',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers
        }
    });
};
