import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getActiveStoreCatalog,
  isCommercialProductionEnvironment,
  isPublicEnvironment,
  resolveActiveStoreCatalog,
} from "./store-mode.js";

describe("store environment & preview isolation", () => {
  it("blocks preview catalog and sample sales in Vercel production", () => {
    const env = { VERCEL: "1", VERCEL_ENV: "production", NODE_ENV: "production" };
    assert.equal(isCommercialProductionEnvironment(env), true);
    assert.equal(isPublicEnvironment({ hostname: "store.mulverse.com", env, isDev: false }), true);

    const active = getActiveStoreCatalog({ hostname: "store.mulverse.com", env, isDev: false });
    assert.equal(active.isPreviewMode, false);
    assert.equal(active.allowSampleOrders, false);
    assert.equal(active.catalog.apps.length, 102);
    assert.equal(
      active.catalog.apps.every((app) =>
        app.subscriptions.every((sub) => sub.dataOrigin !== "sample"),
      ),
      true,
    );
  });

  it("blocks selling default/sample plans in Vercel preview and built public environments by default", () => {
    const previewEnv = { VERCEL: "1", VERCEL_ENV: "preview", NODE_ENV: "production" };
    assert.equal(isCommercialProductionEnvironment(previewEnv), false);
    assert.equal(isPublicEnvironment({ hostname: "mulverse-git-feat.vercel.app", env: previewEnv, isDev: false }), true);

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
    assert.equal(localDev.catalog.apps.length, 102);

    const localDevOptOut = getActiveStoreCatalog({
      hostname: "127.0.0.1",
      env: { NODE_ENV: "development", MULVERSE_ALLOW_SAMPLE_ORDERS: "false" },
      isDev: true,
    });
    assert.equal(localDevOptOut.isPreviewMode, true);
    assert.equal(localDevOptOut.allowSampleOrders, false);
  });

  it("never serves unapproved live supplier feeds to public visitors during transition", async () => {
    const resolved = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
        CANBOSO_API_KEY: "tgb_transition_test_key",
      },
      isDev: false,
    });
    assert.equal(resolved.isPreviewMode, false);
    assert.equal(resolved.allowSampleOrders, false);
    assert.equal(resolved.isCatalogUnavailable, true);
    assert.equal(resolved.catalog.apps.length, 0);
  });
});
