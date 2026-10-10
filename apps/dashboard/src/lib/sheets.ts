import { create } from 'zustand';
import type {
  EntitlementDefinition,
  Product,
  ProductEdition,
  ProductPlan,
  Organization,
  User,
  ProductKey,
} from '@mulverse/sdk';

export type SheetType =
  | 'create-product'
  | 'create-edition'
  | 'create-plan'
  | 'create-entitlement'
  | 'create-limit'
  | 'issue-license'
  | 'generate-key'
  | 'create-release'
  | 'create-organization'
  | 'create-user'
  | 'edit-key';

export interface SheetDataMap {
  'create-product': { edit?: Product };
  'create-edition': { productId?: string; edit?: ProductEdition };
  'create-plan': { productId?: string; edit?: ProductPlan };
  'create-entitlement': { productId?: string; edit?: EntitlementDefinition };
  'create-limit': { productId?: string };
  'issue-license': { productId?: string; orgId?: string };
  'generate-key': { productId?: string };
  'create-release': { productId?: string };
  'create-organization': { edit?: Organization };
  'create-user': { orgId?: string; edit?: User };
  'edit-key': { edit?: ProductKey };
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
