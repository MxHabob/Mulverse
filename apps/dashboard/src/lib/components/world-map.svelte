<script lang="ts">
import "maplibre-gl/dist/maplibre-gl.css";
import { Globe, MapPin, RotateCcw } from "@lucide/svelte";
import { Button } from "@mulverse/ui/components/ui/button";
import type * as MapLibreGL from "maplibre-gl";
import { getContext, untrack } from "svelte";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import { getCountryCenter, resolveCustomerGeo } from "#lib/geo/world-data.js";
import { m } from "#lib/paraglide/messages.js";
import type { FleetCustomerItem } from "#lib/queries.js";

type Props = {
  items: FleetCustomerItem[];
  locale: "en" | "ar";
  selectedCountry?: string;
  onSelectCountry?: (countryCode: string) => void;
  loading?: boolean;
};

let {
  items,
  locale,
  selectedCountry = "",
  onSelectCountry,
  loading = false,
}: Props = $props();

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const darkTheme = $derived(dashboard.state.darkTheme);

const MAP_STYLE_DARK =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const MAP_STYLE_LIGHT =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

const SOURCE_ID = "mulverse-customers";
const HALO_LAYER_ID = "mulverse-customers-halo";
const CORE_LAYER_ID = "mulverse-customers-core";

type UpdateHealth = "up_to_date" | "outdated" | "mixed" | "unknown";

interface CountryCluster {
  code: string;
  nameEn: string;
  nameAr: string;
  emoji: string;
  lat: number;
  lon: number;
  customers: number;
  installations: number;
  upToDate: number;
  outdated: number;
  unknown: number;
  health: UpdateHealth;
  names: string[];
}

interface CityPin extends CountryCluster {
  key: string;
  cityLabel: string;
}

function computeHealth(upToDate: number, outdated: number): UpdateHealth {
  if (upToDate > 0 && outdated === 0) return "up_to_date";
  if (outdated > 0 && upToDate === 0) return "outdated";
  if (upToDate > 0 && outdated > 0) return "mixed";
  return "unknown";
}

function healthColor(health: UpdateHealth): string {
  if (health === "up_to_date") return "#10b981";
  if (health === "outdated") return "#f59e0b";
  return "#2646ff";
}

const geoSummary = $derived.by(() => {
  const clusters = new Map<string, CountryCluster>();
  const pins = new Map<string, CityPin>();
  let unlocated = 0;

  for (const item of items) {
    const resolved = resolveCustomerGeo(
      item.country_code,
      item.country_name,
      item.city,
    );
    if (!resolved) {
      unlocated += 1;
      continue;
    }

    const displayName =
      locale === "ar" && item.customer_name_ar
        ? item.customer_name_ar
        : item.customer_name;
    const isUpToDate = item.update_status === "up_to_date";
    const isOutdated = item.update_status === "outdated";

    const existing = clusters.get(resolved.code);
    if (existing) {
      existing.customers += 1;
      existing.installations += item.active_installations ?? 0;
      if (isUpToDate) existing.upToDate += 1;
      else if (isOutdated) existing.outdated += 1;
      else existing.unknown += 1;
      existing.health = computeHealth(existing.upToDate, existing.outdated);
      if (existing.names.length < 4) existing.names.push(displayName);
    } else {
      const upToDate = isUpToDate ? 1 : 0;
      const outdated = isOutdated ? 1 : 0;
      const unknown = !isUpToDate && !isOutdated ? 1 : 0;
      clusters.set(resolved.code, {
        code: resolved.code,
        nameEn: resolved.nameEn,
        nameAr: resolved.nameAr,
        emoji: resolved.emoji,
        lat: resolved.lat,
        lon: resolved.lon,
        customers: 1,
        installations: item.active_installations ?? 0,
        upToDate,
        outdated,
        unknown,
        health: computeHealth(upToDate, outdated),
        names: [displayName],
      });
    }

    const cityLabel = item.city?.trim() || "";
    const pinKey = `${resolved.code}:${cityLabel.toLowerCase()}`;
    const existingPin = pins.get(pinKey);
    if (existingPin) {
      existingPin.customers += 1;
      existingPin.installations += item.active_installations ?? 0;
      if (isUpToDate) existingPin.upToDate += 1;
      else if (isOutdated) existingPin.outdated += 1;
      else existingPin.unknown += 1;
      existingPin.health = computeHealth(
        existingPin.upToDate,
        existingPin.outdated,
      );
      if (existingPin.names.length < 4) existingPin.names.push(displayName);
    } else {
      const upToDate = isUpToDate ? 1 : 0;
      const outdated = isOutdated ? 1 : 0;
      const unknown = !isUpToDate && !isOutdated ? 1 : 0;
      pins.set(pinKey, {
        key: pinKey,
        cityLabel,
        code: resolved.code,
        nameEn: resolved.nameEn,
        nameAr: resolved.nameAr,
        emoji: resolved.emoji,
        lat: resolved.lat,
        lon: resolved.lon,
        customers: 1,
        installations: item.active_installations ?? 0,
        upToDate,
        outdated,
        unknown,
        health: computeHealth(upToDate, outdated),
        names: [displayName],
      });
    }
  }

  const list = [...clusters.values()].sort(
    (a, b) => b.customers - a.customers || b.installations - a.installations,
  );
  const cityPins = [...pins.values()];
  const totalLocated = list.reduce((sum, c) => sum + c.customers, 0);
  const totalInstallations = list.reduce((sum, c) => sum + c.installations, 0);

  return {
    list,
    cityPins,
    totalLocated,
    totalInstallations,
    unlocated,
  };
});

let mapContainer = $state<HTMLDivElement | null>(null);
let mapInstance = $state<MapLibreGL.Map | null>(null);
let hoveredPin = $state<CityPin | null>(null);
let currentStyleDark: boolean | null = null;

function buildGeoJson(pins: CityPin[], selected: string) {
  return {
    type: "FeatureCollection" as const,
    features: pins.map((pin) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [pin.lon, pin.lat] as [number, number],
      },
      properties: {
        key: pin.key,
        code: pin.code,
        color: healthColor(pin.health),
        radius: Math.min(13, 6 + Math.sqrt(pin.customers) * 2),
        selected: selected === pin.code ? 1 : 0,
      },
    })),
  };
}

function syncPinLayers(map: MapLibreGL.Map, pins: CityPin[], selected: string) {
  if (!map.isStyleLoaded()) return;
  const data = buildGeoJson(pins, selected);
  const existingSource = map.getSource(SOURCE_ID) as
    | MapLibreGL.GeoJSONSource
    | undefined;

  if (existingSource) {
    existingSource.setData(data);
    return;
  }

  map.addSource(SOURCE_ID, {
    type: "geojson",
    data,
  });

  map.addLayer({
    id: HALO_LAYER_ID,
    type: "circle",
    source: SOURCE_ID,
    paint: {
      "circle-radius": ["+", ["get", "radius"], 8],
      "circle-color": ["get", "color"],
      "circle-opacity": 0.25,
    },
  });

  map.addLayer({
    id: CORE_LAYER_ID,
    type: "circle",
    source: SOURCE_ID,
    paint: {
      "circle-radius": ["get", "radius"],
      "circle-color": ["get", "color"],
      "circle-stroke-width": ["case", ["==", ["get", "selected"], 1], 2.5, 1.5],
      "circle-stroke-color": "#ffffff",
    },
  });
}

function resetView() {
  mapInstance?.flyTo({
    center: [30, 22],
    zoom: 1.6,
    duration: 700,
  });
}

function flyToCountry(code: string) {
  const center = getCountryCenter(code);
  if (!center || !mapInstance) return;
  mapInstance.flyTo({
    center: [center.lon, center.lat],
    zoom: 5.2,
    duration: 850,
  });
}

// Mount MapLibre GL WebGL instance lazily on the client
$effect(() => {
  const container = mapContainer;
  if (!container) return;

  let disposed = false;
  let activeMap: MapLibreGL.Map | null = null;
  const initialDark = untrack(() => darkTheme);
  currentStyleDark = initialDark;

  void (async () => {
    const [maplibregl, workerMod] = await Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
    ]);
    if (disposed || !mapContainer) return;

    maplibregl.setWorkerUrl(workerMod.default);

    const map = new maplibregl.Map({
      container,
      style: initialDark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT,
      center: [30, 22],
      zoom: 1.6,
      minZoom: 1.1,
      maxZoom: 15,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      locale === "ar" ? "top-left" : "top-right",
    );

    map.on("style.load", () => {
      syncPinLayers(map, geoSummary.cityPins, selectedCountry);
    });

    map.on("mouseenter", CORE_LAYER_ID, (e) => {
      map.getCanvas().style.cursor = "pointer";
      const key = e.features?.[0]?.properties?.key as string | undefined;
      hoveredPin = geoSummary.cityPins.find((p) => p.key === key) ?? null;
    });

    map.on("mouseleave", CORE_LAYER_ID, () => {
      map.getCanvas().style.cursor = "";
      hoveredPin = null;
    });

    map.on("click", CORE_LAYER_ID, (e) => {
      const code = e.features?.[0]?.properties?.code as string | undefined;
      if (!code) return;
      const pin = geoSummary.cityPins.find((p) => p.code === code);
      const next = selectedCountry === code ? "" : code;
      onSelectCountry?.(next);
      if (next && pin) {
        map.flyTo({
          center: [pin.lon, pin.lat],
          zoom: pin.cityLabel ? 6.8 : 5.2,
          duration: 850,
        });
      }
    });

    activeMap = map;
    mapInstance = map;
  })();

  return () => {
    disposed = true;
    activeMap?.remove();
    mapInstance = null;
  };
});

// Sync dark/light basemap style dynamically
$effect(() => {
  const map = mapInstance;
  const isDark = darkTheme;
  if (!map || currentStyleDark === isDark) return;
  currentStyleDark = isDark;
  map.setStyle(isDark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT);
});

// Update GeoJSON data whenever pins or selectedCountry change
$effect(() => {
  const map = mapInstance;
  const pins = geoSummary.cityPins;
  const selected = selectedCountry;
  if (!map) return;
  syncPinLayers(map, pins, selected);
});

function handleRowSelect(code: string) {
  const next = selectedCountry === code ? "" : code;
  onSelectCountry?.(next);
  if (next) {
    flyToCountry(next);
  } else {
    resetView();
  }
}
</script>

<section class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2.5 text-xs">
      <Globe size={15} class="text-primary" />
      <span class="font-semibold text-foreground">{m.dashboard_world_map_title()}</span>
      {#if geoSummary.list.length > 0}
        <span class="text-muted-foreground">·</span>
        <span class="text-muted-foreground">
          {m.dashboard_world_map_countries({ count: geoSummary.list.length })}
        </span>
        <span class="text-muted-foreground">·</span>
        <span class="text-muted-foreground">
          {m.dashboard_world_map_installations({ count: geoSummary.totalInstallations })}
        </span>
      {/if}
    </div>
    <div class="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
      <span class="inline-flex items-center gap-1.5">
        <span class="size-2 rounded-full bg-emerald-500"></span>
        {m.dashboard_world_map_up_to_date()}
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="size-2 rounded-full bg-amber-500"></span>
        {m.dashboard_world_map_outdated()}
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="size-2 rounded-full bg-primary"></span>
        {m.dashboard_world_map_mixed()}
      </span>
      <Button
        variant="ghost"
        size="xs"
        onclick={() => {
          resetView();
          if (selectedCountry && onSelectCountry) onSelectCountry("");
        }}
      >
        <RotateCcw size={12} />
        {#if selectedCountry}
          <span>{m.dashboard_world_map_clear_filter()}</span>
        {/if}
      </Button>
    </div>
  </div>

  {#if loading}
    <div class="h-[360px] animate-pulse rounded-xl bg-muted/30"></div>
  {:else if items.length === 0 || (geoSummary.list.length === 0 && geoSummary.unlocated === 0)}
    <div class="flex h-[240px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/50 text-xs text-muted-foreground">
      <MapPin size={20} class="opacity-50" />
      <span>{m.dashboard_world_map_no_geo()}</span>
    </div>
  {:else}
    <div class="grid grid-cols-[1.8fr_1fr] gap-5 max-[960px]:grid-cols-1">
      <!-- MapLibre GL WebGL Map -->
      <div class="mulverse-map-shell relative h-[360px] w-full overflow-hidden rounded-xl bg-muted/20">
        <div bind:this={mapContainer} class="h-full w-full"></div>

        {#if hoveredPin}
          <div class="pointer-events-none absolute bottom-3 start-3 z-10 max-w-[290px] rounded-lg border border-border/60 bg-popover/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
            <div class="flex items-center justify-between gap-2 font-semibold text-foreground">
              <span class="flex items-center gap-1.5">
                {#if hoveredPin.emoji}
                  <span>{hoveredPin.emoji}</span>
                {/if}
                <span>
                  {#if hoveredPin.cityLabel}
                    {hoveredPin.cityLabel} · {locale === "ar" ? hoveredPin.nameAr : hoveredPin.nameEn}
                  {:else}
                    {locale === "ar" ? hoveredPin.nameAr : hoveredPin.nameEn}
                  {/if}
                </span>
              </span>
              <span class="font-mono text-[10px] text-muted-foreground">
                {hoveredPin.code}
              </span>
            </div>
            <div class="mt-1 text-[11px] text-muted-foreground">
              {m.dashboard_world_map_customers({ count: hoveredPin.customers })} · {m.dashboard_world_map_installations({ count: hoveredPin.installations })}
            </div>
            <div class="mt-1 flex flex-wrap gap-2 text-[10px]">
              {#if hoveredPin.upToDate > 0}
                <span class="text-emerald-500">
                  {hoveredPin.upToDate} {m.dashboard_world_map_up_to_date()}
                </span>
              {/if}
              {#if hoveredPin.outdated > 0}
                <span class="text-amber-500">
                  {hoveredPin.outdated} {m.dashboard_world_map_outdated()}
                </span>
              {/if}
            </div>
            {#if hoveredPin.names.length > 0}
              <div class="mt-1 truncate text-[10px] text-foreground/80">
                {hoveredPin.names.join(" · ")}
              </div>
            {/if}
          </div>
        {/if}
      </div>

      <!-- Flat Hairline Country Breakdown List -->
      <div class="flex flex-col justify-between">
        {#if geoSummary.list.length === 0}
          <div class="flex flex-1 items-center justify-center py-8 text-xs text-muted-foreground">
            {m.dashboard_world_map_no_geo()}
          </div>
        {:else}
          <div class="divide-y divide-border/40">
            {#each geoSummary.list.slice(0, 7) as cluster (cluster.code)}
              {@const isSelected = selectedCountry === cluster.code}
              {@const pct = geoSummary.totalLocated > 0
                ? Math.round((cluster.customers / geoSummary.totalLocated) * 100)
                : 0}
              <button
                type="button"
                onclick={() => handleRowSelect(cluster.code)}
                class={`flex w-full flex-col gap-1.5 px-2 py-2.5 text-start transition-colors ${
                  isSelected
                    ? "bg-muted/60"
                    : "hover:bg-muted/30"
                }`}
              >
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="flex min-w-0 items-center gap-2 font-medium text-foreground">
                    {#if cluster.emoji}
                      <span class="shrink-0 text-sm leading-none">{cluster.emoji}</span>
                    {/if}
                    <span class="truncate">
                      {locale === "ar" ? cluster.nameAr : cluster.nameEn}
                    </span>
                    <span class="font-mono text-[10px] text-muted-foreground">
                      {cluster.code}
                    </span>
                  </span>
                  <span class="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {cluster.customers} ({pct}%)
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <div class="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      class={`h-full rounded-full transition-all ${
                        cluster.health === "up_to_date"
                          ? "bg-emerald-500"
                          : cluster.health === "outdated"
                            ? "bg-amber-500"
                            : "bg-primary"
                      }`}
                      style:width={`${Math.max(6, pct)}%`}
                    ></div>
                  </div>
                  {#if cluster.upToDate > 0}
                    <span class="text-[10px] text-emerald-500">{cluster.upToDate}✓</span>
                  {/if}
                  {#if cluster.outdated > 0}
                    <span class="text-[10px] text-amber-500">{cluster.outdated}!</span>
                  {/if}
                </div>
              </button>
            {/each}
          </div>
        {/if}

        {#if geoSummary.unlocated > 0}
          <div class="mt-3 pt-2 text-[11px] text-muted-foreground">
            {m.dashboard_world_map_unlocated({ count: geoSummary.unlocated })}
          </div>
        {/if}
      </div>
    </div>
  {/if}
</section>

<style>
  .mulverse-map-shell :global(.maplibregl-ctrl-group) {
    background: var(--color-card);
    border: 1px solid var(--color-border);
    box-shadow: none;
  }

  .mulverse-map-shell :global(.maplibregl-ctrl-group button) {
    color: var(--color-foreground);
  }

  .mulverse-map-shell :global(.maplibregl-ctrl-group button + button) {
    border-top: 1px solid var(--color-border);
  }

  .mulverse-map-shell :global(.maplibregl-ctrl-icon) {
    filter: invert(0.5);
  }
</style>
