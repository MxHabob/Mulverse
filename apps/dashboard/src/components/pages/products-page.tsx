import React, { useState } from 'react';
import {
  Box,
  Plus,
  Layers,
  Tag,
  ToggleLeft,
  KeyRound,
  ShieldCheck,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  useProductsQuery,
  useEditionsQuery,
  usePlansQuery,
  useEntitlementsQuery,
  useLimitsQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import { CreateProductSheet } from '@/components/sheets/create-product-sheet';
import { CreateEditionSheet } from '@/components/sheets/create-edition-sheet';
import { CreatePlanSheet } from '@/components/sheets/create-plan-sheet';
import { CreateEntitlementSheet } from '@/components/sheets/create-entitlement-sheet';

export const ProductsPage: React.FC = () => {
  const { data: products = [], isLoading: loadingProducts } = useProductsQuery();
  const { selectedProductId, setSelectedProductId } = usePlatformStore();

  // Active selected product
  const activeProduct = products.find((p) => p.id === selectedProductId) || products[0] || null;
  const currentProductId = activeProduct?.id || null;

  // Catalog queries
  const { data: editions = [], isLoading: loadingEditions } = useEditionsQuery(currentProductId);
  const { data: plans = [], isLoading: loadingPlans } = usePlansQuery(currentProductId);
  const { data: entitlements = [], isLoading: loadingEntitlements } = useEntitlementsQuery(currentProductId);
  const { data: limits = [] } = useLimitsQuery(currentProductId);

  // Sheet open states
  const [isProductSheetOpen, setIsProductSheetOpen] = useState(false);
  const [isEditionSheetOpen, setIsEditionSheetOpen] = useState(false);
  const [isPlanSheetOpen, setIsPlanSheetOpen] = useState(false);
  const [isEntitlementSheetOpen, setIsEntitlementSheetOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Box className="h-5 w-5 text-indigo-400" />
            <span>Product Catalog & Hierarchy</span>
          </h1>
          <p className="text-xs text-slate-400">
            Configure product models, commercial editions, feature flags, and subscription tiers.
          </p>
        </div>

        <Button
          onClick={() => setIsProductSheetOpen(true)}
          className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs shadow-lg shadow-indigo-500/20 shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Product</span>
        </Button>
      </div>

      {/* Main Grid: Products List & Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Product Selector */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Registered Products ({products.length})
            </span>
          </div>

          {loadingProducts ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading products...</div>
          ) : products.length === 0 ? (
            <Card className="bg-slate-900/30 border-slate-800 text-center p-6 space-y-3">
              <Box className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">No products created yet.</p>
              <Button
                onClick={() => setIsProductSheetOpen(true)}
                size="sm"
                className="bg-indigo-600 text-xs h-8"
              >
                Create First Product
              </Button>
            </Card>
          ) : (
            <div className="space-y-2">
              {products.map((prod) => {
                const isSelected = activeProduct?.id === prod.id;
                return (
                  <div
                    key={prod.id}
                    onClick={() => setSelectedProductId(prod.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600/10 border-indigo-500/40 shadow-sm shadow-indigo-500/10 ring-1 ring-indigo-500/20'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-100">{prod.name}</span>
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 h-4 border-slate-700 text-slate-300 font-mono"
                        >
                          {prod.product_type}
                        </Badge>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${
                          isSelected ? 'text-indigo-400 translate-x-0.5' : 'text-slate-600'
                        }`}
                      />
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>slug: {prod.slug}</span>
                      <span>key: {prod.stable_key}</span>
                    </div>
                    {prod.description && (
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">{prod.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Catalog Detail (Editions, Plans, Entitlements) */}
        <div className="lg:col-span-8">
          {activeProduct ? (
            <Card className="bg-slate-900/40 border-slate-800">
              <CardHeader className="border-b border-slate-800/80 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-white">{activeProduct.name}</CardTitle>
                      <Badge variant="outline" className="border-indigo-500/30 text-indigo-300 bg-indigo-500/10 text-xs">
                        {activeProduct.product_type.toUpperCase()}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-slate-400 mt-1 font-mono">
                      ID: {activeProduct.id} • Stable Key: {activeProduct.stable_key}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      onClick={() => setIsEditionSheetOpen(true)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800"
                    >
                      <Layers className="h-3.5 w-3.5 text-indigo-400" />
                      <span>Add Edition</span>
                    </Button>
                    <Button
                      onClick={() => setIsPlanSheetOpen(true)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800"
                    >
                      <Tag className="h-3.5 w-3.5 text-purple-400" />
                      <span>Add Plan</span>
                    </Button>
                    <Button
                      onClick={() => setIsEntitlementSheetOpen(true)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800"
                    >
                      <ToggleLeft className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Add Entitlement</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6">
                <Tabs defaultValue="editions" className="space-y-4">
                  <TabsList className="bg-slate-950/80 border border-slate-800 p-1">
                    <TabsTrigger value="editions" className="text-xs data-[state=active]:bg-indigo-600">
                      Editions ({editions.length})
                    </TabsTrigger>
                    <TabsTrigger value="plans" className="text-xs data-[state=active]:bg-indigo-600">
                      Plans & Pricing ({plans.length})
                    </TabsTrigger>
                    <TabsTrigger value="entitlements" className="text-xs data-[state=active]:bg-indigo-600">
                      Feature Entitlements ({entitlements.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* Editions Tab Content */}
                  <TabsContent value="editions" className="space-y-3">
                    {loadingEditions ? (
                      <div className="py-8 text-center text-xs text-slate-500">Loading editions...</div>
                    ) : editions.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                        No editions configured for this product.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {editions.map((ed) => (
                          <div
                            key={ed.id}
                            className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-slate-200">{ed.name}</span>
                              <Badge variant="outline" className="text-[10px] border-indigo-500/30 text-indigo-300 font-mono">
                                order: {ed.display_order}
                              </Badge>
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              key: <span className="text-slate-300">{ed.stable_key}</span>
                            </div>
                            {ed.description && (
                              <p className="text-xs text-slate-400">{ed.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Plans Tab Content */}
                  <TabsContent value="plans" className="space-y-3">
                    {loadingPlans ? (
                      <div className="py-8 text-center text-xs text-slate-500">Loading plans...</div>
                    ) : plans.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                        No plans defined yet.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {plans.map((pl) => (
                          <div
                            key={pl.id}
                            className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-slate-200">{pl.name}</span>
                              <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-300 font-mono">
                                {pl.status}
                              </Badge>
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              stable_key: <span className="text-slate-300">{pl.stable_key}</span>
                            </div>
                            {pl.description && (
                              <p className="text-xs text-slate-400">{pl.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Entitlements Tab Content */}
                  <TabsContent value="entitlements" className="space-y-3">
                    {loadingEntitlements ? (
                      <div className="py-8 text-center text-xs text-slate-500">Loading entitlements...</div>
                    ) : entitlements.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                        No custom entitlements created yet.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {entitlements.map((ent) => (
                          <div
                            key={ent.id}
                            className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-slate-200">{ent.name}</span>
                              <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-300 font-mono">
                                {ent.entitlement_type}
                              </Badge>
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              key: <span className="text-slate-300">{ent.stable_key}</span>
                            </div>
                            {ent.description && (
                              <p className="text-xs text-slate-400">{ent.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-slate-900/20 border-slate-800 p-12 text-center text-slate-500 text-xs">
              Select or create a product to view catalog definitions.
            </Card>
          )}
        </div>
      </div>

      {/* Slide-over Sheets */}
      <CreateProductSheet open={isProductSheetOpen} onOpenChange={setIsProductSheetOpen} />
      {currentProductId && (
        <>
          <CreateEditionSheet
            productId={currentProductId}
            open={isEditionSheetOpen}
            onOpenChange={setIsEditionSheetOpen}
          />
          <CreatePlanSheet
            productId={currentProductId}
            open={isPlanSheetOpen}
            onOpenChange={setIsPlanSheetOpen}
          />
          <CreateEntitlementSheet
            productId={currentProductId}
            open={isEntitlementSheetOpen}
            onOpenChange={setIsEntitlementSheetOpen}
          />
        </>
      )}
    </div>
  );
};
