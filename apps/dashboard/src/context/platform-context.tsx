import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  useProductsQuery,
  useOrganizationsQuery,
  useUsersQuery,
  useAuditQuery,
  usePublicKeyQuery,
} from '../lib/queries';
import type { Product, Organization, User, AuditEvent, PublicKeyResponse } from '@mulverse/sdk';

interface PlatformContextType {
  products: Product[];
  organizations: Organization[];
  users: User[];
  auditLogs: AuditEvent[];
  publicKeyInfo: PublicKeyResponse | null;
  selectedOrgId: string | null;
  setSelectedOrgId: (id: string | null) => void;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  isLoading: boolean;
  isBackendConnected: boolean;
  refreshData: () => Promise<void>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: products = [], isLoading: loadingProducts, refetch: refetchProducts } = useProductsQuery();
  const { data: organizations = [], isLoading: loadingOrgs, refetch: refetchOrgs } = useOrganizationsQuery();
  const { data: users = [], isLoading: loadingUsers, refetch: refetchUsers } = useUsersQuery();
  const { data: auditLogs = [], isLoading: loadingAudit, refetch: refetchAudit } = useAuditQuery();
  const { data: publicKeyInfo = null, isSuccess: isBackendConnected, refetch: refetchPK } = usePublicKeyQuery();

  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!selectedProductId && products.length > 0) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  useEffect(() => {
    if (!selectedOrgId && organizations.length > 0) {
      setSelectedOrgId(organizations[0].id);
    }
  }, [organizations, selectedOrgId]);

  const refreshData = async () => {
    await Promise.all([
      refetchProducts(),
      refetchOrgs(),
      refetchUsers(),
      refetchAudit(),
      refetchPK(),
    ]);
  };

  const isLoading = loadingProducts || loadingOrgs || loadingUsers || loadingAudit;

  return (
    <PlatformContext.Provider
      value={{
        products,
        organizations,
        users,
        auditLogs,
        publicKeyInfo,
        selectedOrgId,
        setSelectedOrgId,
        selectedProductId,
        setSelectedProductId,
        isLoading,
        isBackendConnected,
        refreshData,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export const usePlatform = (): PlatformContextType => {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return context;
};
