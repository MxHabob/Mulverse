import React from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Layers,
  Tag,
  ToggleLeft,
  ChevronRight,
  Copy,
  Pencil,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useApplicationsQuery,
  useEditionsQuery,
  usePlansQuery,
  useEntitlementsQuery,
  useLimitsQuery,
  useDeleteApplicationMutation,
  useDeleteEditionMutation,
  useDeletePlanMutation,
  useDeleteEntitlementMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { useSearchFilter, useTabFilter } from '@/lib/filters';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { ListSkeleton } from '@/components/loading/data-skeletons';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import { Input } from '@mulverse/ui/components/input';
import { extractErrorMessage } from '@/lib/api';

export const ApplicationPlansPage: React.FC = () => {
  const { applicationId: scopedApplicationId } = useParams<{ applicationId: string }>();
  const {
    data: applications = [],
    isLoading: loadingApplications,
    isError: applicationsError,
    error: applicationsErrorDetails,
  } = useApplicationsQuery();
  const { selectedApplicationId, setSelectedApplicationId } = usePlatformStore();
  const [search, setSearch] = useSearchFilter('q', '');
  const [activeTab, setActiveTab] = useTabFilter('tab', 'editions');

  const filteredApplications = applications.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.stable_key.toLowerCase().includes(q)
    );
  });

  const activeApplication = scopedApplicationId
    ? applications.find((application) => application.id === scopedApplicationId) || null
    : applications.find((p) => p.id === selectedApplicationId) || filteredApplications[0] || applications[0] || null;
  const currentApplicationId = activeApplication?.id || null;

  const {
    data: editions = [],
    isLoading: loadingEditions,
    isError: editionsError,
    error: editionsErrorDetails,
  } = useEditionsQuery(currentApplicationId);
  const {
    data: plans = [],
    isLoading: loadingPlans,
    isError: plansError,
    error: plansErrorDetails,
  } = usePlansQuery(currentApplicationId);
  const {
    data: entitlements = [],
    isLoading: loadingEntitlements,
    isError: entitlementsError,
    error: entitlementsErrorDetails,
  } = useEntitlementsQuery(currentApplicationId);
  const {
    data: limits = [],
    isLoading: loadingLimits,
    isError: limitsError,
    error: limitsErrorDetails,
  } = useLimitsQuery(currentApplicationId);
  const deleteApplicationMutation = useDeleteApplicationMutation();
  const deleteEditionMutation = useDeleteEditionMutation(currentApplicationId || '');
  const deletePlanMutation = useDeletePlanMutation(currentApplicationId || '');
  const deleteEntitlementMutation = useDeleteEntitlementMutation(currentApplicationId || '');

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`Copied ${label}`);
  };

  const confirmDelete = async (
    resource: string,
    name: string,
    remove: () => Promise<unknown>,
  ) => {
    if (!window.confirm(`Delete ${resource} "${name}"? This cannot be undone.`)) return;
    try {
      await remove();
      toast.success(`${resource} deleted successfully`);
    } catch (error: unknown) {
      toast.error(`Failed to delete ${resource.toLowerCase()}`, {
        description: extractErrorMessage(error, 'The item could not be deleted.'),
      });
    }
  };

  return (
    <div className="space-y-4">
      {scopedApplicationId && (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Plans & catalog</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage editions, plans, entitlements, and limits for this application.
          </p>
        </div>
      )}
      {/* Top Action Bar (No large title/subtitle) */}
      {!scopedApplicationId && <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full min-w-0 sm:w-64 sm:max-w-sm">
          <Input
            type="text"
            placeholder="Search applications..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-xs bg-card/60 border-border rounded-lg"
          />
        </div>

        <Button
          onClick={() => openSheet('create-application')}
          size="sm"
          className="h-8 gap-1.5 text-xs rounded-lg font-medium shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New application</span>
        </Button>
      </div>}

      {/* Main Grid */}
      <div className={`grid grid-cols-1 gap-4 ${scopedApplicationId ? '' : 'lg:grid-cols-12'}`}>
        
        {/* Left Column: Application Selector */}
        {!scopedApplicationId && <div className="lg:col-span-4 space-y-2">
          {loadingApplications ? (
            <ListSkeleton rows={4} />
          ) : applicationsError ? (
            <Card role="alert" className="bg-card border-border text-center p-6 rounded-xl">
              <p className="text-xs text-destructive">
                {extractErrorMessage(applicationsErrorDetails, 'Failed to load applications.')}
              </p>
            </Card>
          ) : filteredApplications.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-2 rounded-xl">
              <p className="text-xs text-muted-foreground">No applications found.</p>
              <Button
                onClick={() => openSheet('create-application')}
                size="sm"
                className="text-xs h-7 rounded-lg"
              >
                Create Application
              </Button>
            </Card>
          ) : (
            filteredApplications.map((prod) => {
              const isSelected = activeApplication?.id === prod.id;
              return (
                <div
                  key={prod.id}
                  onClick={() => setSelectedApplicationId(prod.id)}
                  className={`p-3 rounded-xl border cursor-pointer ${
                    isSelected
                      ? 'bg-card border-primary/50 text-foreground font-medium'
                      : 'bg-card/60 border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-foreground truncate">{prod.name}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border font-mono text-muted-foreground">
                      {prod.application_type}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono mt-1 flex items-center justify-between">
                    <span>{prod.stable_key}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Edit ${prod.name}`}
                        title="Edit application"
                        onClick={(event) => {
                          event.stopPropagation();
                          openSheet('create-application', { edit: prod });
                        }}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${prod.name}`}
                        title="Delete application"
                        onClick={(event) => {
                          event.stopPropagation();
                          void confirmDelete('Application', prod.name, () => deleteApplicationMutation.mutateAsync(prod.id));
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <ChevronRight className={`h-3.5 w-3.5 ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>}

        {/* Right Column: Catalog Detail (Editions, Plans, Entitlements) */}
        <div className={scopedApplicationId ? '' : 'lg:col-span-8'}>
          {activeApplication ? (
            <Card className="bg-card border-border rounded-xl">
              <CardHeader className="border-b border-border p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{activeApplication.name}</span>
                    <Badge variant="outline" className="border-border text-foreground text-[10px] font-mono">
                      {activeApplication.application_type}
                    </Badge>
                    <button
                      onClick={() => copyToClipboard(activeApplication.stable_key, 'application key')}
                      className="text-muted-foreground hover:text-foreground"
                      title="Copy key"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    <Button
                      onClick={() => openSheet('create-application', { edit: activeApplication })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit Application</span>
                    </Button>
                    <Button
                      onClick={() => openSheet('create-edition', { applicationId: activeApplication.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <Layers className="h-3 w-3" />
                      <span>Edition</span>
                    </Button>
                    <Button
                      onClick={() => openSheet('create-plan', { applicationId: activeApplication.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <Tag className="h-3 w-3" />
                      <span>Plan</span>
                    </Button>
                    <Button
                      onClick={() => openSheet('create-entitlement', { applicationId: activeApplication.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <ToggleLeft className="h-3 w-3" />
                      <span>Entitlement</span>
                    </Button>
                    <Button
                      onClick={() => openSheet('create-limit', { applicationId: activeApplication.id })}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Limit</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
                  <TabsList className="max-w-full overflow-x-auto bg-muted/40 border border-border p-1 rounded-lg">
                    <TabsTrigger value="editions" className="shrink-0 text-xs rounded-md data-[state=active]:bg-card">
                      Editions ({editions.length})
                    </TabsTrigger>
                    <TabsTrigger value="plans" className="shrink-0 text-xs rounded-md data-[state=active]:bg-card">
                      Plans ({plans.length})
                    </TabsTrigger>
                    <TabsTrigger value="entitlements" className="shrink-0 text-xs rounded-md data-[state=active]:bg-card">
                      Entitlements ({entitlements.length})
                    </TabsTrigger>
                    <TabsTrigger value="limits" className="shrink-0 text-xs rounded-md data-[state=active]:bg-card">
                      Limits ({limits.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* Editions Tab Content */}
                  <TabsContent value="editions" className="space-y-2">
                    {loadingEditions ? (
                      <ListSkeleton rows={3} compact />
                    ) : editionsError ? (
                      <p role="alert" className="py-8 text-center text-destructive text-xs">
                        {extractErrorMessage(editionsErrorDetails, 'Failed to load editions.')}
                      </p>
                    ) : editions.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No editions configured
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {editions.map((ed) => (
                          <div
                            key={ed.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-foreground">{ed.name}</span>
                              <span className="block font-mono text-[11px] text-muted-foreground">{ed.stable_key}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${ed.name}`}
                                title="Edit edition"
                                onClick={() => openSheet('create-edition', { applicationId: activeApplication.id, edit: ed })}
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${ed.name}`}
                                title="Delete edition"
                                onClick={() => void confirmDelete('Edition', ed.name, () => deleteEditionMutation.mutateAsync(ed.id))}
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="limits" className="space-y-2">
                    {loadingLimits ? (
                      <ListSkeleton rows={3} compact />
                    ) : limitsError ? (
                      <p role="alert" className="py-8 text-center text-destructive text-xs">
                        {extractErrorMessage(limitsErrorDetails, 'Failed to load limits.')}
                      </p>
                    ) : limits.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No usage limits configured
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {limits.map((limit) => (
                          <div
                            key={limit.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-foreground">{limit.name}</span>
                              <span className="block font-mono text-[11px] text-muted-foreground">{limit.stable_key}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px]">{limit.unit || 'quota'}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Plans Tab Content */}
                  <TabsContent value="plans" className="space-y-2">
                    {loadingPlans ? (
                      <ListSkeleton rows={3} compact />
                    ) : plansError ? (
                      <p role="alert" className="py-8 text-center text-destructive text-xs">
                        {extractErrorMessage(plansErrorDetails, 'Failed to load plans.')}
                      </p>
                    ) : plans.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No plans defined
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {plans.map((pl) => (
                          <div
                            key={pl.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-foreground">{pl.name}</span>
                              <span className="block font-mono text-[11px] text-muted-foreground">
                                {pl.stable_key} · {editions.find((edition) => edition.id === pl.edition_id)?.name || 'Edition'} · {pl.status}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                Features: {(pl.entitlements || [])
                                  .filter((item) => item.granted)
                                  .map((item) => entitlements.find((definition) => definition.id === item.entitlement_definition_id)?.stable_key || item.entitlement_definition_id)
                                  .join(', ') || 'None'}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                Limits: {(pl.limits || [])
                                  .map((item) => `${limits.find((definition) => definition.id === item.limit_definition_id)?.stable_key || item.limit_definition_id}: ${item.max_value}`)
                                  .join(', ') || 'Unlimited'}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${pl.name}`}
                                title="Edit plan"
                                onClick={() => openSheet('create-plan', { applicationId: activeApplication.id, edit: pl })}
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${pl.name}`}
                                title="Delete plan"
                                onClick={() => void confirmDelete('Plan', pl.name, () => deletePlanMutation.mutateAsync(pl.id))}
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Entitlements Tab Content */}
                  <TabsContent value="entitlements" className="space-y-2">
                    {loadingEntitlements ? (
                      <ListSkeleton rows={3} compact />
                    ) : entitlementsError ? (
                      <p role="alert" className="py-8 text-center text-destructive text-xs">
                        {extractErrorMessage(entitlementsErrorDetails, 'Failed to load entitlements.')}
                      </p>
                    ) : entitlements.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-mono">
                        No entitlements configured
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {entitlements.map((ent) => (
                          <div
                            key={ent.id}
                            className="p-3 rounded-lg bg-muted/20 border border-border flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-foreground">{ent.name}</span>
                              <span className="block font-mono text-[11px] text-muted-foreground">{ent.entitlement_type}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${ent.name}`}
                                title="Edit entitlement"
                                onClick={() => openSheet('create-entitlement', { applicationId: activeApplication.id, edit: ent })}
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${ent.name}`}
                                title="Delete entitlement"
                                onClick={() => void confirmDelete('Entitlement', ent.name, () => deleteEntitlementMutation.mutateAsync(ent.id))}
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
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
              Select or create a application to view catalog definitions
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
