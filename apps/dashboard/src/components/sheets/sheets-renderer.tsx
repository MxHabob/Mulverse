import React from 'react';
import { useSheetStore } from '@/lib/sheets';
import { usePlatformStore } from '@/lib/store';
import { useProductsQuery } from '@/lib/queries';
import { CreateProductSheet } from '@/components/sheets/create-product-sheet';
import { CreateEditionSheet } from '@/components/sheets/create-edition-sheet';
import { CreatePlanSheet } from '@/components/sheets/create-plan-sheet';
import { CreateEntitlementSheet } from '@/components/sheets/create-entitlement-sheet';
import { CreateLimitSheet } from '@/components/sheets/create-limit-sheet';
import { IssueLicenseSheet } from '@/components/sheets/issue-license-sheet';
import { GenerateKeySheet } from '@/components/sheets/generate-key-sheet';
import { CreateReleaseSheet } from '@/components/sheets/create-release-sheet';
import { CreateOrganizationSheet } from '@/components/sheets/create-organization-sheet';
import { CreateUserSheet } from '@/components/sheets/create-user-sheet';
import { EditKeySheet } from '@/components/sheets/edit-key-sheet';

export const SheetsRenderer: React.FC = () => {
  const { activeSheet, sheetData, closeSheet } = useSheetStore();
  const { selectedProductId, selectedOrgId } = usePlatformStore();
  const { data: products = [] } = useProductsQuery();

  const fallbackProductId = sheetData?.productId || selectedProductId || products[0]?.id || '';

  return (
    <>
      <CreateProductSheet
        editProduct={sheetData?.edit}
        open={activeSheet === 'create-product'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateEditionSheet
        productId={fallbackProductId}
        editEdition={sheetData?.edit}
        open={activeSheet === 'create-edition'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreatePlanSheet
        productId={fallbackProductId}
        editPlan={sheetData?.edit}
        open={activeSheet === 'create-plan'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateEntitlementSheet
        productId={fallbackProductId}
        editEntitlement={sheetData?.edit}
        open={activeSheet === 'create-entitlement'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateLimitSheet
        productId={fallbackProductId}
        open={activeSheet === 'create-limit'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <IssueLicenseSheet
        defaultProductId={fallbackProductId}
        defaultOrgId={sheetData?.orgId ?? selectedOrgId ?? undefined}
        open={activeSheet === 'issue-license'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <GenerateKeySheet
        defaultProductId={fallbackProductId}
        open={activeSheet === 'generate-key'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateReleaseSheet
        productId={fallbackProductId}
        open={activeSheet === 'create-release'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateOrganizationSheet
        editOrganization={sheetData?.edit}
        open={activeSheet === 'create-organization'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateUserSheet
        editUser={sheetData?.edit}
        open={activeSheet === 'create-user'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <EditKeySheet
        key={sheetData?.edit?.id ?? 'no-product-key'}
        productKey={sheetData?.edit}
        open={activeSheet === 'edit-key'}
        onOpenChange={(open) => !open && closeSheet()}
      />
    </>
  );
};
