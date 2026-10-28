import React from 'react';
import { useSheetStore } from '@/lib/sheets';
import { usePlatformStore } from '@/lib/store';
import { useApplicationsQuery } from '@/lib/queries';
import { CreateApplicationSheet } from '@/components/sheets/create-application-sheet';
import { CreateEditionSheet } from '@/components/sheets/create-edition-sheet';
import { CreatePlanSheet } from '@/components/sheets/create-plan-sheet';
import { CreateEntitlementSheet } from '@/components/sheets/create-entitlement-sheet';
import { CreateLimitSheet } from '@/components/sheets/create-limit-sheet';
import { IssueLicenseSheet } from '@/components/sheets/issue-license-sheet';
import { GenerateKeySheet } from '@/components/sheets/generate-key-sheet';
import { CreateReleaseSheet } from '@/components/sheets/create-release-sheet';
import { CreateCustomerSheet } from '@/components/sheets/create-customer-sheet';
import { CreateUserSheet } from '@/components/sheets/create-user-sheet';
import { EditKeySheet } from '@/components/sheets/edit-key-sheet';

export const SheetsRenderer: React.FC = () => {
  const { activeSheet, sheetData, closeSheet } = useSheetStore();
  const { selectedApplicationId, selectedCustomerId } = usePlatformStore();
  const { data: applications = [] } = useApplicationsQuery();

  const fallbackApplicationId = sheetData?.applicationId || selectedApplicationId || applications[0]?.id || '';

  return (
    <>
      <CreateApplicationSheet
        editApplication={sheetData?.edit}
        open={activeSheet === 'create-application'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateEditionSheet
        applicationId={fallbackApplicationId}
        editEdition={sheetData?.edit}
        open={activeSheet === 'create-edition'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreatePlanSheet
        applicationId={fallbackApplicationId}
        editPlan={sheetData?.edit}
        open={activeSheet === 'create-plan'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateEntitlementSheet
        applicationId={fallbackApplicationId}
        editEntitlement={sheetData?.edit}
        open={activeSheet === 'create-entitlement'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateLimitSheet
        applicationId={fallbackApplicationId}
        open={activeSheet === 'create-limit'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <IssueLicenseSheet
        defaultApplicationId={fallbackApplicationId}
        defaultCustomerId={sheetData?.customerId ?? selectedCustomerId ?? undefined}
        open={activeSheet === 'issue-license'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <GenerateKeySheet
        defaultApplicationId={fallbackApplicationId}
        open={activeSheet === 'generate-key'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateReleaseSheet
        applicationId={fallbackApplicationId}
        open={activeSheet === 'create-release'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateCustomerSheet
        editCustomer={sheetData?.edit}
        open={activeSheet === 'create-customer'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <CreateUserSheet
        editUser={sheetData?.edit}
        open={activeSheet === 'create-user'}
        onOpenChange={(open) => !open && closeSheet()}
      />

      <EditKeySheet
        key={sheetData?.edit?.id ?? 'no-application-key'}
        applicationKey={sheetData?.edit}
        open={activeSheet === 'edit-key'}
        onOpenChange={(open) => !open && closeSheet()}
      />
    </>
  );
};
