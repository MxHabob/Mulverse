<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { Button } from '@mulverse/ui/components/ui/button';
  import { Card, CardContent } from '@mulverse/ui/components/ui/card';
  import SupplierWorkspacePage from '#lib/features/commerce/supplier-workspace-page.svelte';
  import { resolveSupplierKindParam } from '#lib/features/commerce/commerce-utils.js';

  const rawSupplier = $derived(page.params.supplier ?? '');
  const resolvedKind = $derived(resolveSupplierKindParam(rawSupplier));
</script>

{#if resolvedKind}
  <SupplierWorkspacePage supplierKind={resolvedKind} />
{:else}
  <Card class="mx-auto max-w-lg">
    <CardContent class="grid gap-3 p-6 text-center">
      <h1 class="m-0 text-base font-semibold text-foreground">Unknown Supplier</h1>
      <p class="m-0 text-xs text-muted-foreground">
        Supplier workspace <code class="font-mono">{rawSupplier}</code> is not registered in Mulverse Commerce Console.
      </p>
      <div class="pt-1">
        <Button size="sm" onclick={() => void goto('/commerce')}>Back to Supplier Directory</Button>
      </div>
    </CardContent>
  </Card>
{/if}
