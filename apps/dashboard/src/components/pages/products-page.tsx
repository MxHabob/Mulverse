import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Plus,
  Layers,
  Sparkles,
  DollarSign,
  ToggleLeft,
  Gauge,
  CheckCircle,
  Clock,
  ChevronRight,
} from 'lucide-react';
import {
  createProduct,
  listEditions,
  createEdition,
  listPlans,
  createPlan,
  listEntitlements,
  createEntitlement,
  type Product,
  type ProductEdition,
  type ProductPlan,
  type EntitlementDefinition,
  type ProductType,
} from '@mulverse/sdk';
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mulverse/ui/components/dialog';

export const ProductsPage: React.FC = () => {
  const { products, refreshData } = usePlatform();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editions, setEditions] = useState<ProductEdition[]>([]);
  const [plans, setPlans] = useState<ProductPlan[]>([]);
  const [entitlements, setEntitlements] = useState<EntitlementDefinition[]>([]);
  const [activeCatalogTab, setActiveCatalogTab] = useState<'editions' | 'plans' | 'entitlements'>('editions');

  // Modal states
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isEditionModalOpen, setIsEditionModalOpen] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [isEntitlementModalOpen, setIsEntitlementModalOpen] = useState(false);

  // Form states
  const [newProductName, setNewProductName] = useState('');
  const [newProductSlug, setNewProductSlug] = useState('');
  const [newProductType, setNewProductType] = useState<ProductType>('desktop');
  const [newProductDesc, setNewProductDesc] = useState('');

  const [newEditionName, setNewEditionName] = useState('');
  const [newEditionSlug, setNewEditionSlug] = useState('');
  const [newEditionTier, setNewEditionTier] = useState(1);

  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanSlug, setNewPlanSlug] = useState('');
  const [newPlanBilling, setNewPlanBilling] = useState('monthly');
  const [newPlanPrice, setNewPlanPrice] = useState('49.00');

  const [newEntKey, setNewEntKey] = useState('');
  const [newEntName, setNewEntName] = useState('');

  // Auto-select first product
  useEffect(() => {
    if (!selectedProduct && products.length > 0) {
      setSelectedProduct(products[0]);
    }
  }, [products, selectedProduct]);

  // Load catalog items for selected product
  const loadCatalog = useCallback(async (productId: string) => {
    try {
      const [edResp, planResp, entResp] = await Promise.all([
        listEditions({ path: { product_id: productId } }),
        listPlans({ path: { product_id: productId } }),
        listEntitlements({ path: { product_id: productId } }),
      ]);
      if (edResp.data) setEditions(edResp.data);
      if (planResp.data) setPlans(planResp.data);
      if (entResp.data) setEntitlements(entResp.data);
    } catch (e) {
      console.error('Failed to load product catalog:', e);
    }
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      loadCatalog(selectedProduct.id);
    }
  }, [selectedProduct, loadCatalog]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName || !newProductSlug) return;
    try {
      const resp = await createProduct({
        body: {
          name: newProductName,
          slug: newProductSlug,
          product_type: newProductType,
          description: newProductDesc || undefined,
        },
      });
      if (resp.data) {
        setIsProductModalOpen(false);
        setNewProductName('');
        setNewProductSlug('');
        setNewProductDesc('');
        await refreshData();
        setSelectedProduct(resp.data);
      }
    } catch (err) {
      alert('Failed to create product: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !newEditionName || !newEditionSlug) return;
    try {
      await createEdition({
        path: { product_id: selectedProduct.id },
        body: {
          name: newEditionName,
          slug: newEditionSlug,
          tier_rank: Number(newEditionTier),
        },
      });
      setIsEditionModalOpen(false);
      setNewEditionName('');
      setNewEditionSlug('');
      loadCatalog(selectedProduct.id);
    } catch (err) {
      alert('Failed to create edition: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !newPlanName || !newPlanSlug) return;
    try {
      await createPlan({
        path: { product_id: selectedProduct.id },
        body: {
          name: newPlanName,
          slug: newPlanSlug,
          billing_interval: newPlanBilling,
          price_amount_cents: Math.round(parseFloat(newPlanPrice) * 100),
          currency: 'USD',
        },
      });
      setIsPlanModalOpen(false);
      setNewPlanName('');
      setNewPlanSlug('');
      loadCatalog(selectedProduct.id);
    } catch (err) {
      alert('Failed to create plan: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateEntitlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !newEntKey || !newEntName) return;
    try {
      await createEntitlement({
        path: { product_id: selectedProduct.id },
        body: {
          key: newEntKey,
          name: newEntName,
          value_type: 'boolean',
          default_boolean_value: true,
        },
      });
      setIsEntitlementModalOpen(false);
      setNewEntKey('');
      setNewEntName('');
      loadCatalog(selectedProduct.id);
    } catch (err) {
      alert('Failed to create entitlement: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Box className="h-5 w-5 text-indigo-400" />
            Product & Capability Catalog
          </h1>
          <p className="text-xs text-slate-400">
            Define strongly typed products, commercial editions, plans, and entitlement capabilities.
          </p>
        </div>
        <Button
          onClick={() => setIsProductModalOpen(true)}
          className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs shadow-md shadow-indigo-500/20"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Product</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Products List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">
            Registered Products ({products.length})
          </div>
          {products.length === 0 ? (
            <Card className="bg-slate-900/40 border-slate-800/80 p-6 text-center text-xs text-slate-400">
              No products registered. Click "New Product" to register your first product.
            </Card>
          ) : (
            <div className="space-y-2">
              {products.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProduct(p)}
                    className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-950/30 border-indigo-500/40 shadow-sm shadow-indigo-500/10'
                        : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs">
                          {p.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">{p.name}</h3>
                          <span className="text-[11px] font-mono text-slate-400">{p.slug}</span>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] capitalize border-indigo-500/30 text-indigo-300">
                        {p.product_type}
                      </Badge>
                    </div>
                    {p.description && (
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">{p.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column: Selected Product Catalog Details */}
        <div className="lg:col-span-8">
          {selectedProduct ? (
            <Card className="bg-slate-900/40 border-slate-800/80">
              <CardHeader className="border-b border-slate-800/80 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-white">{selectedProduct.name}</CardTitle>
                      <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30 bg-emerald-500/10 uppercase">
                        {selectedProduct.status}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs font-mono text-slate-400 mt-0.5">
                      ID: {selectedProduct.id} • Type: {selectedProduct.product_type}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeCatalogTab === 'editions' && (
                      <Button size="sm" onClick={() => setIsEditionModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
                        <Plus className="h-3 w-3 mr-1" /> Add Edition
                      </Button>
                    )}
                    {activeCatalogTab === 'plans' && (
                      <Button size="sm" onClick={() => setIsPlanModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
                        <Plus className="h-3 w-3 mr-1" /> Add Plan
                      </Button>
                    )}
                    {activeCatalogTab === 'entitlements' && (
                      <Button size="sm" onClick={() => setIsEntitlementModalOpen(true)} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
                        <Plus className="h-3 w-3 mr-1" /> Add Entitlement
                      </Button>
                    )}
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mt-4 pt-2 border-t border-slate-800/60">
                  <button
                    onClick={() => setActiveCatalogTab('editions')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      activeCatalogTab === 'editions'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white bg-slate-800/50'
                    }`}
                  >
                    Editions ({editions.length})
                  </button>
                  <button
                    onClick={() => setActiveCatalogTab('plans')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      activeCatalogTab === 'plans'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white bg-slate-800/50'
                    }`}
                  >
                    Plans & Pricing ({plans.length})
                  </button>
                  <button
                    onClick={() => setActiveCatalogTab('entitlements')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      activeCatalogTab === 'entitlements'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white bg-slate-800/50'
                    }`}
                  >
                    Entitlements & Features ({entitlements.length})
                  </button>
                </div>
              </CardHeader>

              <CardContent className="p-4">
                {/* Editions Tab Content */}
                {activeCatalogTab === 'editions' && (
                  <div className="space-y-2">
                    {editions.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No editions created for this product yet. (e.g. Free, Standard, Pro, Enterprise)
                      </div>
                    ) : (
                      editions.map((ed) => (
                        <div key={ed.id} className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <Layers className="h-4 w-4 text-indigo-400" />
                            <div>
                              <span className="font-semibold text-white">{ed.name}</span>
                              <span className="font-mono text-[11px] text-slate-400 ml-2">({ed.slug})</span>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] text-indigo-300 border-indigo-500/30">
                            Tier Rank: {ed.tier_rank}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Plans Tab Content */}
                {activeCatalogTab === 'plans' && (
                  <div className="space-y-2">
                    {plans.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No commercial plans created yet. (e.g. Monthly, Annual, Perpetual)
                      </div>
                    ) : (
                      plans.map((pl) => (
                        <div key={pl.id} className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <DollarSign className="h-4 w-4 text-emerald-400" />
                            <div>
                              <span className="font-semibold text-white">{pl.name}</span>
                              <span className="font-mono text-[11px] text-slate-400 ml-2">({pl.slug})</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-emerald-300 font-semibold">
                              ${(pl.price_amount_cents / 100).toFixed(2)} {pl.currency}
                            </span>
                            <Badge variant="outline" className="text-[10px] capitalize text-slate-300 border-slate-700">
                              {pl.billing_interval}
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Entitlements Tab Content */}
                {activeCatalogTab === 'entitlements' && (
                  <div className="space-y-2">
                    {entitlements.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No capability entitlements defined yet. (e.g. can_export_pdf, multi_tenant, api_access)
                      </div>
                    ) : (
                      entitlements.map((ent) => (
                        <div key={ent.id} className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <ToggleLeft className="h-4 w-4 text-cyan-400" />
                            <div>
                              <span className="font-semibold text-white">{ent.name}</span>
                              <span className="font-mono text-[11px] text-cyan-300 ml-2">{ent.key}</span>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] text-cyan-400 border-cyan-500/30">
                            {ent.value_type}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-slate-900/40 border-slate-800/80 p-12 text-center text-xs text-slate-400">
              Select a product from the list to view its commercial editions and capabilities.
            </Card>
          )}
        </div>
      </div>

      {/* Modal: Create Product */}
      <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Product</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Register a product with the central platform.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateProduct} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Product Name</label>
              <Input
                type="text"
                placeholder="e.g. Orbis Desktop"
                value={newProductName}
                onChange={(e) => {
                  setNewProductName(e.target.value);
                  if (!newProductSlug) {
                    setNewProductSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Product Slug</label>
              <Input
                type="text"
                placeholder="e.g. orbis-desktop"
                value={newProductSlug}
                onChange={(e) => setNewProductSlug(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Product Type</label>
              <select
                value={newProductType}
                onChange={(e) => setNewProductType(e.target.value as ProductType)}
                className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
              >
                <option value="desktop">Desktop Application</option>
                <option value="saas">SaaS / Web Application</option>
                <option value="service">API / Background Service</option>
                <option value="hybrid">Hybrid Solution</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Description (Optional)</label>
              <Input
                type="text"
                placeholder="Commercial platform product..."
                value={newProductDesc}
                onChange={(e) => setNewProductDesc(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsProductModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Register Product
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Create Edition */}
      <Dialog open={isEditionModalOpen} onOpenChange={setIsEditionModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Product Edition</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Create a tier (e.g. Community, Professional, Enterprise)
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEdition} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Edition Name</label>
              <Input
                type="text"
                placeholder="e.g. Enterprise Edition"
                value={newEditionName}
                onChange={(e) => {
                  setNewEditionName(e.target.value);
                  if (!newEditionSlug) {
                    setNewEditionSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Edition Slug</label>
              <Input
                type="text"
                placeholder="e.g. enterprise"
                value={newEditionSlug}
                onChange={(e) => setNewEditionSlug(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Tier Rank (Higher = More features)</label>
              <Input
                type="number"
                value={newEditionTier}
                onChange={(e) => setNewEditionTier(parseInt(e.target.value) || 1)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditionModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Edition
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Create Plan */}
      <Dialog open={isPlanModalOpen} onOpenChange={setIsPlanModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Commercial Plan</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Define billing frequency and pricing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePlan} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Plan Name</label>
              <Input
                type="text"
                placeholder="e.g. Annual Commercial"
                value={newPlanName}
                onChange={(e) => {
                  setNewPlanName(e.target.value);
                  if (!newPlanSlug) {
                    setNewPlanSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Plan Slug</label>
              <Input
                type="text"
                placeholder="e.g. annual-commercial"
                value={newPlanSlug}
                onChange={(e) => setNewPlanSlug(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Interval</label>
                <select
                  value={newPlanBilling}
                  onChange={(e) => setNewPlanBilling(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                >
                  <option value="monthly">Monthly</option>
                  <option value="annual">Annual</option>
                  <option value="perpetual">Perpetual</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Price (USD)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={newPlanPrice}
                  onChange={(e) => setNewPlanPrice(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                  required
                />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsPlanModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Plan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Create Entitlement */}
      <Dialog open={isEntitlementModalOpen} onOpenChange={setIsEntitlementModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Entitlement Capability</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Declare a feature flag or capability key.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEntitlement} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Capability Key</label>
              <Input
                type="text"
                placeholder="e.g. ai_copilot, export_pdf, multi_device"
                value={newEntKey}
                onChange={(e) => setNewEntKey(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Display Name</label>
              <Input
                type="text"
                placeholder="e.g. AI Copilot Integration"
                value={newEntName}
                onChange={(e) => setNewEntName(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsEntitlementModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Entitlement
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
