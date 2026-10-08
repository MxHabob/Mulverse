import React from 'react';
import {
  Plus,
  Layers,
  Tag,
  ToggleLeft,
  ChevronRight,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useProductsQuery,
  useEditionsQuery,
  usePlansQuery,
  useEntitlementsQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { useSearchFilter, useTabFilter } from '@/lib/filters';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import { Input } from '@mulverse/ui/components/input';

export const ProductsPage: React.FC = () => {
  const { data: products = [], isLoading: loadingProducts } = useProductsQuery();
  const { selectedProductId, setSelectedProductId } = usePlatformStore();
  const [search, setSearch] = useSearchFilter('q', '');
  const [activeTab, setActiveTab] = useTabFilter('tab', 'editions');

  const filteredProducts = products.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.stable_key.toLowerCase().includes(q)
    );
  });

  const activeProduct =
    products.find((p) => p.id === selectedProductId) || filteredProducts[0] || products[0] || null;
  const currentProductId = activeProduct?.id || null;

  const { data: editions = [], isLoading: loadingEditions } = useEditionsQuery(currentProductId);
  const { data: plans = [], isLoading: loadingPlans } = usePlansQuery(currentProductId);
  const { data: entitlements = [], isLoading: loadingEntitlements } = useEntitlementsQuery(currentProductId);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`Copied ${label}`);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar (No large title/subtitle) */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-64 max-w-sm">
          <Input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-xs bg-card/60 border-border rounded-lg"
          />
        </div>

        <Button
          onClick={() => openSheet('create-product')}
          size="sm"
          className="h-8 gap-1.5 text-xs rounded-lg font-medium shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Product</span>
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Column: Product Selector */}
        <div className="lg:col-span-4 space-y-2">
          {loadingProducts ? (
            <div className="p-6 text-center text-xs text-muted-foreground font-mono">Loading...</div>
          ) : filteredProducts.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-2 rounded-xl">
              <p className="text-xs text-muted-foreground">No products found.</p>
              <Button
                onClick={() => openSheet('create-product')}
                size="sm"
                className="text-xs h-7 rounded-lg"
              >
                Create Product
              </Button>
            </Card>
          ) : (
            filteredProducts.map((prod) => {
              const isSelected = activeProduct?.id === prod.id;
              return (
                <div
                  key={prod.id}
                  onClick={() => setSelectedProductId(prod.id)}
                  className={`p-3 rounded-xl border cursor-pointer ${
                    isSelected
                      ? 'bg-card border-primary/50 text-foreground font-medium'
                      : 'bg-card/60 border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-foreground truncate">{prod.name}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border font-mono text-muted-foreground">
                      {prod.product_type}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono mt-1 flex items-center justify-between">
                    <span>{prod.stable_key}</span>
                    <ChevronRight className={`h-3.5 w-3.5 ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Catalog Detail (Editions, Plans, Entitlements) */}
        <div className="lg:col-span-8">
          {activeProduct ? (
            <Card className="bg-card border-border rounded-xl">
              <CardHeader className="border-b border-border p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{activeProduct.name}</span>
                    <Badge variant="outline" className="border-border text-foreground text-[10px] font-mono">
                      {activeProduct.product_type}
                    </Badge>
                    <button
                      onClick={() => copyToClipboard(activeProduct.stable_key, 'product key')}
                      className="text-muted-foreground hover:text-foreground"
                      title="Copy key"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      onClick={() => openSheet('create-edition', { productId: activeProduct.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <Layers className="h-3 w-3" />
                      <span>Edition</span>
                    </Button>
                    <Button
                      onClick={() => openSheet('create-plan', { productId: activeProduct.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <Tag className="h-3 w-3" />
                      <span>Plan</span>
                    </Button>
                    <Button
                      onClick={() => openSheet('create-entitlement', { productId: activeProduct.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <ToggleLeft className="h-3 w-3" />
                      <span>Entitlement</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
                  <TabsList className="bg-muted/40 border border-border p-1 rounded-lg">
                    <TabsTrigger value="editions" className="text-xs rounded-md data-[state=active]:bg-card">
                      Editions ({editions.length})
                    </TabsTrigger>
                    <TabsTrigger value="plans" className="text-xs rounded-md data-[state=active]:bg-card">
                      Plans ({plans.length})
                    </TabsTrigger>
                    <TabsTrigger value="entitlements" className="text-xs rounded-md data-[state=active]:bg-card">
                      Entitlements ({entitlements.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* Editions Tab Content */}
                  <TabsContent value="editions" className="space-y-2">
                    {loadingEditions ? (
                      <div className="py-6 text-center text-xs text-muted-foreground font-mono">Loading...</div>
                    ) : editions.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No editions configured
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {editions.map((ed) => (
                          <div
                            key={ed.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-foreground">{ed.name}</span>
                            <span className="font-mono text-[11px] text-muted-foreground">{ed.stable_key}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Plans Tab Content */}
                  <TabsContent value="plans" className="space-y-2">
                    {loadingPlans ? (
                      <div className="py-6 text-center text-xs text-muted-foreground font-mono">Loading...</div>
                    ) : plans.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No plans defined
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {plans.map((pl) => (
                          <div
                            key={pl.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-foreground">{pl.name}</span>
                            <span className="font-mono text-[11px] text-muted-foreground uppercase">{pl.status}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Entitlements Tab Content */}
                  <TabsContent value="entitlements" className="space-y-2">
                    {loadingEntitlements ? (
                      <div className="py-6 text-center text-xs text-muted-foreground font-mono">Loading...</div>
                    ) : entitlements.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No entitlements configured
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {entitlements.map((ent) => (
                          <div
                            key={ent.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-foreground">{ent.name}</span>
                            <span className="font-mono text-[11px] text-muted-foreground">{ent.entitlement_type}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border p-8 text-center text-muted-foreground text-xs font-mono rounded-xl">
              Select or create a product to view catalog definitions
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
