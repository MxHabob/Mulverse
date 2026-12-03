import type { Catalog } from "@mulverse/catalog";
import type { StorePricingConfig } from "#lib/config/pricing-config.js";
import {
  fetchCanbosoProducts,
  type CanbosoClientOptions,
} from "./client.js";
import { mapCanbosoProductsToCatalog } from "./mapper.js";
import type { CanbosoRawProduct } from "./types.js";

type RawSnapshot = {
  products: CanbosoRawProduct[];
  fetchedAt: number;
  mappedByPolicy: Map<string, Catalog>;
};

let rawSnapshot: RawSnapshot | null = null;
let inFlightRefresh: Promise<RawSnapshot> | null = null;

function buildPolicyKey(config: StorePricingConfig): string {
  return JSON.stringify({
    displayCurrency: config.displayCurrency,
    exchangeRates: config.exchangeRates,
    defaultMarkup: config.defaultMarkup,
    minProfit: config.minProfit,
    rounding: config.rounding,
  });
}

function getOrMapCatalog(
  entry: RawSnapshot,
  config: StorePricingConfig,
  policyKey: string,
): Catalog {
  const existing = entry.mappedByPolicy.get(policyKey);
  if (existing) return existing;
  const mapped = mapCanbosoProductsToCatalog(entry.products, config);
  entry.mappedByPolicy.set(policyKey, mapped);
  return mapped;
}

async function refreshRawSnapshot(
  config: StorePricingConfig,
  clientOptions: CanbosoClientOptions,
): Promise<RawSnapshot> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    const products = await fetchCanbosoProducts({
      ...clientOptions,
      timeoutMs: clientOptions.timeoutMs ?? config.canboso.timeoutMs,
    });
    const next: RawSnapshot = {
      products,
      fetchedAt: Date.now(),
      mappedByPolicy: new Map(),
    };
    rawSnapshot = next;
    return next;
  })();

  try {
    return await inFlightRefresh;
  } finally {
    inFlightRefresh = null;
  }
}

export function invalidateCanbosoCache(): void {
  rawSnapshot = null;
}

/**
 * Multi-currency Stale-While-Revalidate (SWR) + Single-Flight cache:
 * - Caches raw Canboso products once across all visitor currencies/countries.
 * - Caches pre-computed `Catalog` per currency/pricing policy in memory.
 * - Fresh hit: returns in <1ms without hitting Canboso.
 * - Stale hit (within staleTtlMs): returns immediately and refreshes once in the background.
 * - Expired/miss: deduplicates concurrent requests into a single upstream call;
 *   if upstream fails and an older snapshot exists, serves stale-if-error.
 */
export async function getCachedCanbosoCatalog(
  config: StorePricingConfig,
  clientOptions: CanbosoClientOptions = {},
): Promise<Catalog> {
  const now = Date.now();
  const policyKey = buildPolicyKey(config);

  if (rawSnapshot) {
    const age = now - rawSnapshot.fetchedAt;
    if (age <= config.canboso.freshTtlMs) {
      return getOrMapCatalog(rawSnapshot, config, policyKey);
    }
    if (age <= config.canboso.staleTtlMs) {
      const current = rawSnapshot;
      void refreshRawSnapshot(config, clientOptions).catch(() => {
        // Background SWR failure keeps serving the valid stale snapshot.
      });
      return getOrMapCatalog(current, config, policyKey);
    }
  }

  try {
    const fresh = await refreshRawSnapshot(config, clientOptions);
    return getOrMapCatalog(fresh, config, policyKey);
  } catch (error) {
    if (rawSnapshot) {
      return getOrMapCatalog(rawSnapshot, config, policyKey);
    }
    throw error;
  }
}
