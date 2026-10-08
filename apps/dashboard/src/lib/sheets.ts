import { create } from 'zustand';

export type SheetType =
  | 'create-product'
  | 'create-edition'
  | 'create-plan'
  | 'create-entitlement'
  | 'issue-license'
  | 'generate-key'
  | 'create-release'
  | 'create-organization'
  | 'create-user';

export interface SheetDataMap {
  'create-product': Record<string, never>;
  'create-edition': { productId?: string };
  'create-plan': { productId?: string };
  'create-entitlement': { productId?: string };
  'issue-license': { productId?: string; orgId?: string };
  'generate-key': { productId?: string };
  'create-release': { productId?: string };
  'create-organization': Record<string, never>;
  'create-user': { orgId?: string };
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
