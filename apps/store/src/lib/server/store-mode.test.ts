import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  getActiveStoreCatalog,
  isCommercialProductionEnvironment,
  isPublicEnvironment,
  resolveActiveStoreCatalog,
} from "./store-mode.js";

describe("store environment & preview isolation", () => {
  it("blocks preview catalog and sample sales in Vercel production", () => {
    const env = {
      VERCEL: "1",
      VERCEL_ENV: "production",
      NODE_ENV: "production",
    };
    assert.equal(isCommercialProductionEnvironment(env), true);
    assert.equal(
      isPublicEnvironment({
        hostname: "store.mulverse.com",
        env,
        isDev: false,
      }),
      true,
    );

    const active = getActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env,
      isDev: false,
    });
    assert.equal(active.isPreviewMode, false);
    assert.equal(active.allowSampleOrders, false);
    assert.equal(active.catalog.apps.length, 151);
    assert.equal(
      active.catalog.apps.every((app) =>
        app.subscriptions.every((sub) => sub.dataOrigin !== "sample"),
      ),
      true,
    );
  });

  it("blocks selling default/sample plans in Vercel preview and built public environments by default", () => {
    const previewEnv = {
      VERCEL: "1",
      VERCEL_ENV: "preview",
      NODE_ENV: "production",
    };
    assert.equal(isCommercialProductionEnvironment(previewEnv), false);
    assert.equal(
      isPublicEnvironment({
        hostname: "mulverse-git-feat.vercel.app",
        env: previewEnv,
        isDev: false,
      }),
      true,
    );

    const previewResult = getActiveStoreCatalog({
      hostname: "mulverse-git-feat.vercel.app",
      env: previewEnv,
      isDev: false,
    });
    assert.equal(previewResult.isPreviewMode, false);
    assert.equal(previewResult.allowSampleOrders, false);

    // Even if visual preview is explicitly opted in on staging, selling sample plans remains blocked
    const stagingVisualPreview = getActiveStoreCatalog({
      hostname: "staging.mulverse.com",
      env: { ...previewEnv, MULVERSE_STORE_MODE: "preview" },
      isDev: false,
    });
    assert.equal(stagingVisualPreview.isPreviewMode, true);
    assert.equal(stagingVisualPreview.allowSampleOrders, false);

    // Built server (`vite preview` / `NODE_ENV=production`) without Vercel also blocks sample sales
    const builtResult = getActiveStoreCatalog({
      hostname: "localhost",
      env: { NODE_ENV: "production" },
      isDev: false,
    });
    assert.equal(builtResult.isPreviewMode, false);
    assert.equal(builtResult.allowSampleOrders, false);
  });

  it("blocks sample sales on non-loopback hosts even during dev", () => {
    const devTunnel = getActiveStoreCatalog({
      hostname: "demo.trycloudflare.com",
      env: { NODE_ENV: "development" },
      isDev: true,
    });
    assert.equal(devTunnel.isPreviewMode, false);
    assert.equal(devTunnel.allowSampleOrders, false);
  });

  it("allows local loopback preview catalog when running in local dev", () => {
    const localDev = getActiveStoreCatalog({
      hostname: "localhost",
      env: { NODE_ENV: "development" },
      isDev: true,
    });
    assert.equal(localDev.isPreviewMode, true);
    assert.equal(localDev.allowSampleOrders, true);
    assert.equal(localDev.catalog.apps.length, 151);

    const localDevOptOut = getActiveStoreCatalog({
      hostname: "127.0.0.1",
      env: { NODE_ENV: "development", MULVERSE_ALLOW_SAMPLE_ORDERS: "false" },
      isDev: true,
    });
    assert.equal(localDevOptOut.isPreviewMode, true);
    assert.equal(localDevOptOut.allowSampleOrders, false);
  });

  it("fails closed in production when neither Platform API nor curated snapshot is enabled", async () => {
    const resolved = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
      },
      isDev: false,
    });
    assert.equal(resolved.source, "unavailable");
    assert.equal(resolved.isPreviewMode, false);
    assert.equal(resolved.allowSampleOrders, false);
    assert.equal(resolved.isCatalogUnavailable, true);
    assert.equal(resolved.catalog.apps.length, 0);
  });

  it("serves curated snapshot in production when MULVERSE_LOCAL_APPROVED_CATALOG_PATH is explicitly configured", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mulverse-store-mode-"));
    try {
      const snapPath = join(dir, "approved-catalog.json");
      writeFileSync(
        snapPath,
        JSON.stringify({
          available: true,
          snapshot_version: 21,
          fx_rates: { usd_to_yer: 535, sar_to_yer: 140, usd_to_sar: 3.82 },
          products: [
            {
              slug: "chatgpt",
              packages: [
                {
                  id: "pkg-chatgpt-1m",
                  slug: "chatgpt-1m",
                  name_ar: "ChatGPT Plus شهر واحد",
                  name_en: "ChatGPT Plus 1 Month",
                  price_amount: "300",
                  price_currency: "YER",
                  available: true,
                  stock_kind: "unlimited",
                  min_quantity: 1,
                  display_order: 1,
                },
              ],
            },
          ],
        }),
        "utf-8",
      );

      const resolved = await resolveActiveStoreCatalog({
        hostname: "store.mulverse.com",
        env: {
          VERCEL: "1",
          VERCEL_ENV: "production",
          NODE_ENV: "production",
          MULVERSE_LOCAL_APPROVED_CATALOG_PATH: snapPath,
        },
        isDev: false,
      });

      assert.equal(resolved.isPreviewMode, false);
      assert.equal(resolved.allowSampleOrders, false);
      assert.equal(resolved.isCatalogUnavailable, false);
      assert.equal(resolved.snapshotVersion, 21);
      assert.equal(resolved.catalog.apps.length, 1);
      assert.equal(resolved.fxRates.usdToYer, 535);
      const firstSub = resolved.catalog.apps[0]?.subscriptions[0];
      assert.ok(firstSub);
      const key = `${resolved.catalog.apps[0]!.id}::${firstSub.id}`;
      assert.equal(resolved.currencyMatrix[key]?.YER?.price, 300);
      assert.equal(resolved.currencyMatrix[key]?.SAR?.price, 2.25);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("serves bundled curated snapshot in Vercel production when MULVERSE_USE_CURATED_SNAPSHOT=true", async () => {
    const resolved = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
        MULVERSE_USE_CURATED_SNAPSHOT: "true",
      },
      isDev: false,
    });

    assert.equal(resolved.isPreviewMode, false);
    assert.equal(resolved.allowSampleOrders, false);
    assert.equal(resolved.isCatalogUnavailable, false);
    assert.equal(resolved.catalog.apps.length, 123);
    assert.equal(resolved.fxRates.usdToYer, 550);
    assert.equal(resolved.fxRates.sarToYer, 140);
    assert.ok(Object.keys(resolved.currencyMatrix).length >= 600);
  });
});
