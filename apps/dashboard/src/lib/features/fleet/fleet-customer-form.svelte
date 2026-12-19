<script lang="ts">
import { Check, Copy } from "@lucide/svelte";
import { Card } from "@mulverse/ui/components/ui/card";
import type { DashboardLocale } from "#lib/core/dashboard-context.js";
import { translateStatus } from "#lib/localization.js";
import { m } from "#lib/paraglide/messages.js";
import type { FleetCustomerItem } from "#lib/queries.js";

type Props = {
  customer: FleetCustomerItem;
  locale: DashboardLocale;
};

let { customer, locale }: Props = $props();

const isAr = $derived(locale === "ar");
let copiedKey = $state<string | null>(null);

function formatInstitutionType(raw: string | null | undefined): string {
  if (!raw) return "—";
  switch (raw) {
    case "k12":
      return m.dashboard_fleet_inst_k12();
    case "university":
      return m.dashboard_fleet_inst_university();
    case "vocational":
      return m.dashboard_fleet_inst_vocational();
    case "language_center":
      return m.dashboard_fleet_inst_language_center();
    case "training_center":
      return m.dashboard_fleet_inst_training_center();
    case "educational_center":
      return m.dashboard_fleet_inst_educational_center();
    default:
      return raw.replace(/_/g, " ");
  }
}

function licenseKindLabel(kind: string): string {
  if (kind === "licensed") return m.dashboard_fleet_license_licensed();
  if (kind === "trial") return m.dashboard_fleet_license_trial();
  return m.dashboard_fleet_license_none();
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

async function copyValue(key: string, value: string | null | undefined) {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    copiedKey = key;
    setTimeout(() => {
      if (copiedKey === key) copiedKey = null;
    }, 1800);
  } catch {
    // ignore clipboard errors
  }
}
</script>

<div class="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4 scrollbar-none text-sm">
  <Card class="p-4">
    <div class="space-y-2.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="text-muted-foreground">{m.dashboard_fleet_name()}</span>
        <span class="font-medium text-foreground">
          {customer.admin_name ?? "—"}
        </span>
      </div>

      <div class="flex items-center justify-between gap-2">
        <span class="text-muted-foreground">{m.dashboard_fleet_email()}</span>
        {#if customer.admin_email}
          <div class="flex items-center gap-1.5">
            <a
              href={`mailto:${customer.admin_email}`}
              class="font-medium text-primary hover:underline"
            >
              {customer.admin_email}
            </a>
            <button
              type="button"
              class="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              onclick={() => copyValue("email", customer.admin_email)}
              title={m.dashboard_fleet_copy_email()}
            >
              {#if copiedKey === "email"}
                <Check size={13} class="text-emerald-500" />
              {:else}
                <Copy size={13} />
              {/if}
            </button>
          </div>
        {:else}
          <span class="text-muted-foreground">—</span>
        {/if}
      </div>

      <div class="flex items-center justify-between gap-2">
        <span class="text-muted-foreground">{m.dashboard_fleet_phone()}</span>
        {#if customer.admin_phone}
          <div class="flex items-center gap-1.5">
            <a
              href={`tel:${customer.admin_phone}`}
              class="font-mono font-medium text-primary hover:underline"
            >
              {customer.admin_phone}
            </a>
            <button
              type="button"
              class="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              onclick={() => copyValue("phone", customer.admin_phone)}
              title={m.dashboard_fleet_copy_phone()}
            >
              {#if copiedKey === "phone"}
                <Check size={13} class="text-emerald-500" />
              {:else}
                <Copy size={13} />
              {/if}
            </button>
          </div>
        {:else}
          <span class="text-muted-foreground">—</span>
        {/if}
      </div>
    </div>
  </Card>

  <Card class="p-4">
    <div class="grid grid-cols-2 gap-3 text-xs">
      <div>
        <div class="text-muted-foreground">
          {m.dashboard_fleet_institution_type()}
        </div>
        <div class="mt-0.5 font-medium text-foreground">
          {formatInstitutionType(customer.institution_type)}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">{m.dashboard_fleet_org_size()}</div>
        <div class="mt-0.5 font-medium text-foreground">
          {customer.customer_size ?? "—"}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">
          {m.dashboard_fleet_educational_track()}
        </div>
        <div class="mt-0.5 font-medium text-foreground">
          {customer.educational_track ?? "—"}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">{m.dashboard_fleet_location()}</div>
        <div class="mt-0.5 font-medium text-foreground">
          {[customer.city, customer.region_name, customer.country_name]
            .filter(Boolean)
            .join(", ") || "—"}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">
          {m.dashboard_fleet_current_version()}
        </div>
        <div class="mt-0.5 font-mono font-semibold text-foreground">
          {customer.current_version ?? "—"}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">
          {m.dashboard_fleet_latest_published()}
        </div>
        <div class="mt-0.5 font-mono font-semibold text-foreground">
          {customer.latest_version ?? "—"}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">
          {m.dashboard_fleet_col_license()}
        </div>
        <div class="mt-0.5 font-medium text-foreground">
          {licenseKindLabel(customer.license_kind)}
          {customer.license_status
            ? `(${translateStatus(customer.license_status, locale)})`
            : ""}
        </div>
      </div>
      <div>
        <div class="text-muted-foreground">
          {m.dashboard_fleet_valid_until()}
        </div>
        <div class="mt-0.5 font-medium text-foreground">
          {formatDate(customer.valid_until)}
        </div>
      </div>
    </div>
  </Card>

  {#if customer.installations.length > 0}
    <div class="space-y-2">
      {#each customer.installations as inst (inst.id)}
        <div class="rounded-md border border-border p-3 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-medium text-foreground">
              {inst.machine_label ?? inst.installation_id}
            </span>
            <span class="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
              {inst.app_version ?? "—"}
            </span>
          </div>
          <div class="mt-1 flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
            <span>
              {inst.kind} · {inst.platform} · {translateStatus(inst.status, locale)}
            </span>
            <span>{formatDate(inst.last_seen_at)}</span>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
