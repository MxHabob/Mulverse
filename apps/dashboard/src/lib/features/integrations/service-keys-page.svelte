<script lang="ts">
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "@lucide/svelte";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import { Card, CardContent, CardTitle } from "@mulverse/ui/components/ui/card";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@mulverse/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import { getContext } from "svelte";
import {
  DASHBOARD_CONTEXT,
  type DashboardContext,
} from "#lib/core/dashboard-context.js";
import AttachApplicationDialog from "#lib/features/integrations/attach-application-dialog.svelte";
import { m } from "#lib/paraglide/messages.js";
import {
  applicationsQueryOptions,
  attachApplicationMutationOptions,
  issueServiceApiKeyMutationOptions,
  orgApplicationsQueryOptions,
  resourceQueryOptions,
  revokeServiceApiKeyMutationOptions,
  serviceApiKeysQueryOptions,
} from "#lib/queries.js";

const dashboard = getContext<DashboardContext>(DASHBOARD_CONTEXT);
const queryClient = useQueryClient();

const customersQuery = createQuery(() => resourceQueryOptions("customers", ""));
const applicationsQuery = createQuery(() => applicationsQueryOptions());

const customers = $derived(customersQuery.data ?? []);
const applications = $derived(applicationsQuery.data ?? []);
const appsById = $derived(
  new Map(applications.map((a) => [String(a.id), String(a.name)])),
);

let selectedCustomerId = $state("");
let selectedAppCustomerId = $state("");
let keyName = $state("");
let selectedLicenseId = $state("");
let selectedScopes = $state<string[]>([
  "deployments:read",
  "deployments:write",
  "entitlements:read",
]);
let issuedRawKey = $state("");
let copiedKey = $state(false);
let issueSheetOpen = $state(false);

const AVAILABLE_SCOPES = [
  "deployments:read",
  "deployments:write",
  "entitlements:read",
  "cloud_db:read",
  "cloud_storage:write",
  "backup:write",
  "live:manage",
] as const;

const licensesQuery = createQuery(() => resourceQueryOptions("licenses", ""));
const customerLicenses = $derived(
  (licensesQuery.data ?? []).filter(
    (lic) =>
      String(lic.application_customer_id ?? "") === selectedAppCustomerId &&
      String(lic.status ?? "").toLowerCase() === "active",
  ),
);
const licenseItems = $derived(
  customerLicenses.map((lic) => ({
    value: String(lic.id),
    label: `${String(lic.id).slice(0, 8)} (${String(lic.status)})`,
  })),
);

function toggleScope(scope: string) {
  if (selectedScopes.includes(scope)) {
    selectedScopes = selectedScopes.filter((s) => s !== scope);
  } else {
    selectedScopes = [...selectedScopes, scope];
  }
}

let attachOpen = $state(false);

$effect(() => {
  if (!selectedCustomerId && customers.length > 0) {
    selectedCustomerId = String(customers[0]!.id);
  }
});

const orgAppsQuery = createQuery(() =>
  orgApplicationsQueryOptions(selectedCustomerId),
);
const orgApps = $derived(orgAppsQuery.data ?? []);

$effect(() => {
  if (
    orgApps.length > 0 &&
    !orgApps.some((a) => a.id === selectedAppCustomerId)
  ) {
    selectedAppCustomerId = orgApps[0]!.id;
  } else if (orgApps.length === 0) {
    selectedAppCustomerId = "";
  }
});

const keysQuery = createQuery(() =>
  serviceApiKeysQueryOptions(selectedCustomerId, selectedAppCustomerId),
);
const keys = $derived(keysQuery.data ?? []);

const attachMutation = createMutation(() =>
  attachApplicationMutationOptions(queryClient),
);
const issueKeyMutation = createMutation(() =>
  issueServiceApiKeyMutationOptions(queryClient),
);
const revokeKeyMutation = createMutation(() =>
  revokeServiceApiKeyMutationOptions(queryClient),
);

const customerItems = $derived(
  customers.map((c) => ({ value: String(c.id), label: String(c.name) })),
);
const orgAppItems = $derived(
  orgApps.map((link) => ({
    value: link.id,
    label: `${appsById.get(link.application_id) ?? link.application_id}${link.environment ? ` · ${link.environment}` : ""}`,
  })),
);
const appItems = $derived(
  applications.map((a) => ({ value: String(a.id), label: String(a.name) })),
);

async function issueKey(): Promise<void> {
  if (!selectedCustomerId || !selectedAppCustomerId) return;
  try {
    const res = await issueKeyMutation.mutateAsync({
      customerId: selectedCustomerId,
      applicationCustomerId: selectedAppCustomerId,
      name: keyName.trim() || undefined,
      licenseId: selectedLicenseId || null,
      scopes: selectedScopes,
    });
    keyName = "";
    issuedRawKey = res.raw_key;
    copiedKey = false;
    issueSheetOpen = false;
    dashboard.notify(m.dashboard_service_key_created(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.dashboard_action_failed(),
      "error",
    );
  }
}

async function revokeKey(id: string): Promise<void> {
  try {
    await revokeKeyMutation.mutateAsync(id);
    dashboard.notify(m.dashboard_service_key_revoked(), "success");
  } catch (err) {
    dashboard.notify(
      err instanceof Error ? err.message : m.dashboard_action_failed(),
      "error",
    );
  }
}

async function attachApp(
  applicationId: string,
  environment?: string,
): Promise<void> {
  if (!selectedCustomerId) return;
  const created = await attachMutation.mutateAsync({
    customerId: selectedCustomerId,
    applicationId,
    environment,
  });
  selectedAppCustomerId = created.id;
  dashboard.notify(
    m.dashboard_resource_created({ resource: m.dashboard_application() }),
    "success",
  );
}

async function copyRawKey(): Promise<void> {
  if (!issuedRawKey) return;
  await navigator.clipboard.writeText(issuedRawKey);
  copiedKey = true;
  setTimeout(() => {
    copiedKey = false;
  }, 2000);
}

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat(
      dashboard.state.locale.current === "ar" ? "ar" : "en",
      {
        dateStyle: "medium",
        timeStyle: "short",
      },
    ).format(new Date(value));
  } catch {
    return value;
  }
}
</script>

<svelte:head>
  <title>{m.dashboard_service_keys()} · Mulverse</title>
</svelte:head>

<div class="mb-5 flex flex-wrap items-center justify-between gap-3">
  <div class="flex flex-wrap items-center gap-2.5">
    <div class="min-w-[200px]">
      <Select type="single" bind:value={selectedCustomerId} items={customerItems}>
        <SelectTrigger class="h-9 w-full bg-card text-xs">
          {customerItems.find((c) => c.value === selectedCustomerId)?.label ?? m.dashboard_customers()}
        </SelectTrigger>
        <SelectContent>
          {#each customerItems as item (item.value)}
            <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
          {/each}
        </SelectContent>
      </Select>
    </div>
    <div class="min-w-[220px]">
      <Select type="single" bind:value={selectedAppCustomerId} items={orgAppItems} disabled={orgApps.length === 0}>
        <SelectTrigger class="h-9 w-full bg-card text-xs">
          {orgAppItems.find((a) => a.value === selectedAppCustomerId)?.label ?? m.dashboard_select_application()}
        </SelectTrigger>
        <SelectContent>
          {#each orgAppItems as item (item.value)}
            <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
          {/each}
        </SelectContent>
      </Select>
    </div>
    <Button variant="ghost" size="icon-sm" onclick={() => keysQuery.refetch()} loading={keysQuery.isFetching}>
      {#if !keysQuery.isFetching}<RefreshCw size={14} />{/if}
    </Button>
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <Button
      variant="outline"
      size="sm"
      disabled={!selectedCustomerId || applications.length === 0}
      onclick={() => {
        attachOpen = true;
      }}
    >
      <Link2 size={14} />
      {m.dashboard_attach_application()}
    </Button>
    <Button
      size="sm"
      disabled={!selectedCustomerId || !selectedAppCustomerId}
      onclick={() => {
        issueSheetOpen = true;
      }}
    >
      <Plus size={14} />
      {m.dashboard_issue_service_key()}
    </Button>
  </div>
</div>

{#if issuedRawKey}
  <Card class="mb-5 border-primary/40 bg-card p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-foreground">{m.dashboard_service_key_created()}</div>
        <code class="mt-2 block truncate rounded-md border border-border bg-muted/50 px-3 py-2 font-mono text-xs select-all">
          {issuedRawKey}
        </code>
      </div>
      <div class="flex items-center gap-1.5">
        <Button variant="outline" size="sm" onclick={copyRawKey}>
          {#if copiedKey}<Check size={14} />{:else}<Copy size={14} />{/if}
          <span>{copiedKey ? 'Copied' : 'Copy'}</span>
        </Button>
        <Button variant="ghost" size="icon-xs" onclick={() => (issuedRawKey = '')}>
          <X size={14} />
        </Button>
      </div>
    </div>
  </Card>
{/if}

{#if keysQuery.isPending}
  <div class="h-40 animate-pulse rounded-lg border border-border bg-card"></div>
{:else if !selectedAppCustomerId}
  <Card class="flex min-h-[220px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center">
    <KeyRound size={22} class="text-muted-foreground" />
    <CardTitle class="text-sm font-semibold">{m.dashboard_attach_application()}</CardTitle>
    <Button
      size="sm"
      class="mt-2"
      disabled={!selectedCustomerId || applications.length === 0}
      onclick={() => {
        attachOpen = true;
      }}
    >
      <Link2 size={14} />
      {m.dashboard_attach_application()}
    </Button>
  </Card>
{:else if keys.length === 0}
  <Card class="flex min-h-[220px] flex-col items-center justify-center gap-2 border-dashed bg-card p-8 text-center">
    <KeyRound size={22} class="text-muted-foreground" />
    <CardTitle class="text-sm font-semibold">{m.dashboard_no_matching_records()}</CardTitle>
    <Button size="sm" class="mt-2" onclick={() => { issueSheetOpen = true; }}>
      <Plus size={14} />
      {m.dashboard_issue_service_key()}
    </Button>
  </Card>
{:else}
  <Card class="overflow-hidden border-border bg-card">
    <CardContent class="divide-y divide-border p-0">
      {#each keys as key (key.id)}
        {@const keyRecord = key as typeof key & { name?: string; key_prefix?: string; license_id?: string | null; scopes?: string[]; last_used_at?: string | null }}
        <div class="flex items-center justify-between gap-4 px-5 py-3.5">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-foreground">
                {keyRecord.name || "Platform API Key"}
              </span>
              {#if keyRecord.key_prefix}
                <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {keyRecord.key_prefix}...
                </code>
              {/if}
              <Badge variant={key.revoked_at ? 'destructive' : 'lime'}>
                {key.revoked_at ? 'Revoked' : 'Active'}
              </Badge>
              {#if keyRecord.license_id}
                <Badge variant="outline" class="font-mono text-[10px]">
                  License: {keyRecord.license_id.slice(0, 8)}
                </Badge>
              {/if}
            </div>
            {#if keyRecord.scopes && keyRecord.scopes.length > 0}
              <div class="flex flex-wrap gap-1">
                {#each keyRecord.scopes as scope (scope)}
                  <Badge variant="secondary" class="font-mono text-[10px]">
                    {scope}
                  </Badge>
                {/each}
              </div>
            {/if}
            <p class="mb-0 text-[11px] text-muted-foreground">
              {formatDate(key.created_at)}
              {#if keyRecord.last_used_at}
                · Last used {formatDate(keyRecord.last_used_at)}
              {/if}
            </p>
          </div>
          {#if !key.revoked_at}
            <Button
              variant="ghost"
              size="sm"
              class="text-destructive hover:text-destructive"
              onclick={() => revokeKey(key.id)}
              loading={revokeKeyMutation.isPending}
            >
              <Trash2 size={14} />
              {m.dashboard_revoke_service_key()}
            </Button>
          {/if}
        </div>
      {/each}
    </CardContent>
  </Card>
{/if}

<AttachApplicationDialog
  bind:open={attachOpen}
  applications={appItems}
  pending={attachMutation.isPending}
  onAttach={attachApp}
/>

<Sheet bind:open={issueSheetOpen}>
  <SheetContent side="end" class="flex max-w-lg flex-col gap-0 p-0" showCloseButton={false}>
    <SheetHeader class="shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
      <SheetTitle class="text-base font-semibold">
        {m.dashboard_issue_service_key()}
      </SheetTitle>
      <Button variant="ghost" size="icon-sm" aria-label={m.dashboard_close_dialog()} onclick={() => (issueSheetOpen = false)}>
        <X size={16} />
      </Button>
    </SheetHeader>
    <form
      class="flex min-h-0 flex-1 flex-col"
      onsubmit={(e) => {
        e.preventDefault();
        void issueKey();
      }}
    >
      <div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 scrollbar-none">
        <div>
          <label class="mb-1.5 block text-xs font-medium text-foreground" for="service-key-name">
            Key Name
          </label>
          <Input
            id="service-key-name"
            type="text"
            bind:value={keyName}
            placeholder="Production Cloud & Live Key"
            class="h-9 text-xs"
          />
        </div>
        <div>
          <span class="mb-1.5 block text-xs font-medium text-foreground">
            Bound License (Entitlements & Permissions)
          </span>
          <Select type="single" bind:value={selectedLicenseId} items={licenseItems} disabled={licenseItems.length === 0}>
            <SelectTrigger class="h-9 w-full bg-background text-xs">
              {licenseItems.find((l) => l.value === selectedLicenseId)?.label ?? "No license bound (Optional)"}
            </SelectTrigger>
            <SelectContent>
              {#each licenseItems as item (item.value)}
                <SelectItem value={item.value} label={item.label}>{item.label}</SelectItem>
              {/each}
            </SelectContent>
          </Select>
        </div>
        <div>
          <span class="mb-1.5 block text-xs font-medium text-foreground">
            Service Scopes
          </span>
          <div class="flex flex-wrap gap-1.5">
            {#each AVAILABLE_SCOPES as scope (scope)}
              {@const active = selectedScopes.includes(scope)}
              <button
                type="button"
                onclick={() => toggleScope(scope)}
                class="rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors {active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'}"
              >
                {scope}
              </button>
            {/each}
          </div>
        </div>
      </div>
      <div class="flex shrink-0 items-center justify-end gap-2 border-t border-border px-4 py-3">
        <Button type="button" variant="ghost" size="sm" onclick={() => (issueSheetOpen = false)}>
          {m.dashboard_cancel()}
        </Button>
        <Button type="submit" size="sm" loading={issueKeyMutation.isPending}>
          {m.dashboard_issue_service_key()}
        </Button>
      </div>
    </form>
  </SheetContent>
</Sheet>
