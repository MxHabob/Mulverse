import React, { useState } from 'react';
import {
  Box,
  Plus,
  Layers,
  Tag,
  ToggleLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useProductsQuery,
  useEditionsQuery,
  usePlansQuery,
  useEntitlementsQuery,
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

  const activeProduct = products.find((p) => p.id === selectedProductId) || products[0] || null;
  const currentProductId = activeProduct?.id || null;

  const { data: editions = [], isLoading: loadingEditions } = useEditionsQuery(currentProductId);
  const { data: plans = [], isLoading: loadingPlans } = usePlansQuery(currentProductId);
  const { data: entitlements = [], isLoading: loadingEntitlements } = useEntitlementsQuery(currentProductId);

  const [isProductSheetOpen, setIsProductSheetOpen] = useState(false);
  const [isEditionSheetOpen, setIsEditionSheetOpen] = useState(false);
  const [isPlanSheetOpen, setIsPlanSheetOpen] = useState(false);
  const [isEntitlementSheetOpen, setIsEntitlementSheetOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <Box className="h-4 w-4 text-muted-foreground" />
            <span>Product Catalog</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Manage product models, commercial editions, feature flags, and pricing plans.
          </p>
        </div>

        <Button
          onClick={() => setIsProductSheetOpen(true)}
          size="sm"
          className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs shrink-0"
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
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Products ({products.length})
            </span>
          </div>

          {loadingProducts ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">Loading products...</div>
          ) : products.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-3">
              <Box className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-xs text-muted-foreground">No products registered yet.</p>
              <Button
                onClick={() => setIsProductSheetOpen(true)}
                size="sm"
                className="text-xs h-8"
              >
                Create Product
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
                    className={`p-3.5 rounded-md border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-muted border-foreground/30 text-foreground font-medium'
                        : 'bg-card border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">{prod.name}</span>
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 h-4 border-border font-mono text-muted-foreground"
                        >
                          {prod.product_type}
                        </Badge>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${
                          isSelected ? 'text-foreground translate-x-0.5' : 'text-muted-foreground'
                        }`}
                      />
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-mono">
                      <span>slug: {prod.slug}</span>
                      <span>key: {prod.stable_key}</span>
                    </div>
                    {prod.description && (
                      <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{prod.description}</p>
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
            <Card className="bg-card border-border">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-foreground">{activeProduct.name}</CardTitle>
                      <Badge variant="outline" className="border-border text-foreground text-xs font-mono">
                        {activeProduct.product_type}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-muted-foreground mt-1 font-mono">
                      ID: {activeProduct.id} • Key: {activeProduct.stable_key}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      onClick={() => setIsEditionSheetOpen(true)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-border bg-card hover:bg-muted"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Add Edition</span>
                    </Button>
                    <Button
                      onClick={() => setIsPlanSheetOpen(true)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-border bg-card hover:bg-muted"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      <span>Add Plan</span>
                    </Button>
                    <Button
                      onClick={() => setIsEntitlementSheetOpen(true)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-border bg-card hover:bg-muted"
                    >
                      <ToggleLeft className="h-3.5 w-3.5" />
                      <span>Add Entitlement</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6">
                <Tabs defaultValue="editions" className="space-y-4">
                  <TabsList className="bg-muted/50 border border-border p-1">
                    <TabsTrigger value="editions" className="text-xs data-[state=active]:bg-card">
                      Editions ({editions.length})
                    </TabsTrigger>
                    <TabsTrigger value="plans" className="text-xs data-[state=active]:bg-card">
                      Plans ({plans.length})
                    </TabsTrigger>
                    <TabsTrigger value="entitlements" className="text-xs data-[state=active]:bg-card">
                      Entitlements ({entitlements.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* Editions Tab Content */}
                  <TabsContent value="editions" className="space-y-3">
                    {loadingEditions ? (
                      <div className="py-8 text-center text-xs text-muted-foreground font-mono">Loading editions...</div>
                    ) : editions.length === 0 ? (
                      <div className="py-12 text-center text-muted-foreground text-xs border border-dashed border-border rounded-md font-mono">
                        [ NO EDITIONS CONFIGURED ]
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {editions.map((ed) => (
                          <div
                            key={ed.id}
                            className="p-3.5 rounded-md bg-muted/30 border border-border space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-foreground">{ed.name}</span>
                              <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                                order: {ed.display_order}
                              </Badge>
                            </div>
                            <div className="font-mono text-[11px] text-muted-foreground">
                              key: <span className="text-foreground">{ed.stable_key}</span>
                            </div>
                            {ed.description && (
                              <p className="text-xs text-muted-foreground">{ed.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Plans Tab Content */}
                  <TabsContent value="plans" className="space-y-3">
                    {loadingPlans ? (
                      <div className="py-8 text-center text-xs text-muted-foreground font-mono">Loading plans...</div>
                    ) : plans.length === 0 ? (
                      <div className="py-12 text-center text-muted-foreground text-xs border border-dashed border-border rounded-md font-mono">
                        [ NO PLANS DEFINED ]
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {plans.map((pl) => (
                          <div
                            key={pl.id}
                            className="p-3.5 rounded-md bg-muted/30 border border-border space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-foreground">{pl.name}</span>
                              <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                                {pl.status}
                              </Badge>
                            </div>
                            <div className="font-mono text-[11px] text-muted-foreground">
                              key: <span className="text-foreground">{pl.stable_key}</span>
                            </div>
                            {pl.description && (
                              <p className="text-xs text-muted-foreground">{pl.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Entitlements Tab Content */}
                  <TabsContent value="entitlements" className="space-y-3">
                    {loadingEntitlements ? (
                      <div className="py-8 text-center text-xs text-muted-foreground font-mono">Loading entitlements...</div>
                    ) : entitlements.length === 0 ? (
                      <div className="py-12 text-center text-muted-foreground text-xs border border-dashed border-border rounded-md font-mono">
                        [ NO ENTITLEMENTS CONFIGURED ]
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {entitlements.map((ent) => (
                          <div
                            key={ent.id}
                            className="p-3.5 rounded-md bg-muted/30 border border-border space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-foreground">{ent.name}</span>
                              <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                                {ent.entitlement_type}
                              </Badge>
                            </div>
                            <div className="font-mono text-[11px] text-muted-foreground">
                              key: <span className="text-foreground">{ent.stable_key}</span>
                            </div>
                            {ent.description && (
                              <p className="text-xs text-muted-foreground">{ent.description}</p>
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
            <Card className="bg-card border-border p-12 text-center text-muted-foreground text-xs font-mono">
              [ SELECT OR CREATE A PRODUCT TO VIEW CATALOG DEFINITIONS ]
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
