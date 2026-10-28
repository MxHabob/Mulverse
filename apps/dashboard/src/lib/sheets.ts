import { create } from 'zustand';
import type {
  EntitlementDefinition,
  Application,
  ApplicationEdition,
  ApplicationPlan,
  Customer,
  User,
  ApplicationKey,
} from '@mulverse/sdk';

export type SheetType =
  | 'create-application'
  | 'create-edition'
  | 'create-plan'
  | 'create-entitlement'
  | 'create-limit'
  | 'issue-license'
  | 'generate-key'
  | 'create-release'
  | 'create-customer'
  | 'create-user'
  | 'edit-key';

export interface SheetDataMap {
  'create-application': { edit?: Application };
  'create-edition': { applicationId?: string; edit?: ApplicationEdition };
  'create-plan': { applicationId?: string; edit?: ApplicationPlan };
  'create-entitlement': { applicationId?: string; edit?: EntitlementDefinition };
  'create-limit': { applicationId?: string };
  'issue-license': { applicationId?: string; customerId?: string };
  'generate-key': { applicationId?: string };
  'create-release': { applicationId?: string };
  'create-customer': { edit?: Customer };
  'create-user': { customerId?: string; edit?: User };
  'edit-key': { edit?: ApplicationKey };
}

interface SheetState {
  activeSheet: SheetType | null;
  sheetData: any;
  openSheet: <T extends SheetType>(type: T, data?: SheetDataMap[T]) => void;
  closeSheet: () => void;
}

export const useSheetStore = create<SheetState>((set) => ({
  activeSheet: null,
  sheetData: {},
  openSheet: (type, data = {}) => set({ activeSheet: type, sheetData: data }),
  closeSheet: () => set({ activeSheet: null, sheetData: {} }),
}));

export const openSheet = <T extends SheetType>(type: T, data?: SheetDataMap[T]) => {
  useSheetStore.getState().openSheet(type, data);
};

export const closeSheet = () => {
  useSheetStore.getState().closeSheet();
};
