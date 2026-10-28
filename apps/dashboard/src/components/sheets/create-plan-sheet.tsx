import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createPlanSchema, type CreatePlanFormValues } from '@/lib/schemas';
import {
  useCreatePlanMutation,
  useEditionsQuery,
  useEntitlementsQuery,
  useLimitsQuery,
  useUpdatePlanMutation,
} from '@/lib/queries';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@mulverse/ui/components/sheet';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Textarea } from '@mulverse/ui/components/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import { Label } from '@mulverse/ui/components/label';
import { Loader2 } from 'lucide-react';
import type { ApplicationPlan } from '@mulverse/sdk';

interface Props {
  applicationId: string;
  editPlan?: ApplicationPlan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreatePlanSheet: React.FC<Props> = ({ applicationId, editPlan, open, onOpenChange }) => {
  const { data: editions = [] } = useEditionsQuery(applicationId);
  const { data: entitlements = [] } = useEntitlementsQuery(applicationId);
  const { data: limits = [] } = useLimitsQuery(applicationId);
  const featureEntitlements = entitlements;
  const createMutation = useCreatePlanMutation(applicationId);
  const updateMutation = useUpdatePlanMutation(applicationId);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePlanFormValues>({
    resolver: zodResolver(createPlanSchema),
    values: editPlan ? {
      edition_id: editPlan.edition_id,
      name: editPlan.name,
      stable_key: editPlan.stable_key,
      description: editPlan.description || '',
      display_order: editPlan.display_order,
      entitlements: featureEntitlements.map((entitlement) => ({
        entitlement_definition_id: entitlement.id,
        granted: (editPlan.entitlements || []).find((item) => item.entitlement_definition_id === entitlement.id)?.granted ?? false,
      })),
      limits: limits.map((limit) => ({
        limit_definition_id: limit.id,
        max_value: (editPlan.limits || []).find((item) => item.limit_definition_id === limit.id)?.max_value ?? null,
      })),
    } : {
      edition_id: editions[0]?.id || '',
      name: '',
      stable_key: '',
      description: '',
      display_order: 0,
      entitlements: featureEntitlements.map((entitlement) => ({
        entitlement_definition_id: entitlement.id,
        granted: false,
      })),
      limits: limits.map((limit) => ({
        limit_definition_id: limit.id,
        max_value: null,
      })),
    },
  });

  const editionId = watch('edition_id');

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editPlan) {
      setValue('stable_key', val.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
    }
  };

  const onSubmit = async (data: CreatePlanFormValues) => {
    try {
      const configuration = {
        entitlements: featureEntitlements.flatMap((entitlement, index) =>
          data.entitlements[index]?.granted
            ? [{ entitlement_definition_id: entitlement.id, granted: true }]
            : [],
        ),
        limits: limits.flatMap((limit, index) => {
          const maxValue = data.limits[index]?.max_value;
          return maxValue == null
            ? []
            : [{ limit_definition_id: limit.id, max_value: maxValue }];
        }),
      };
      if (editPlan) {
        await updateMutation.mutateAsync({
          id: editPlan.id,
          body: {
            name: data.name,
            description: data.description || '',
            display_order: data.display_order,
            ...configuration,
          },
        });
        toast.success('Plan updated successfully');
      } else {
        await createMutation.mutateAsync({
          edition_id: data.edition_id,
          name: data.name,
          stable_key: data.stable_key,
          description: data.description || undefined,
          display_order: data.display_order,
          ...configuration,
        });
        toast.success('Plan added successfully', {
          description: `Plan "${data.name}" has been created.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create plan', {
        description: err?.message || 'Could not save application plan.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editPlan ? 'Edit Plan' : 'Add Plan'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-plan-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Target Edition *</Label>
              <Select
                value={editionId}
                onValueChange={(val) => setValue('edition_id', val)}
                disabled={!!editPlan}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder="Select an edition..." />
                </SelectTrigger>
                <SelectContent>
                  {editions.map((ed) => (
                    <SelectItem key={ed.id} value={ed.id} className="text-xs">
                      {ed.name} <span className="text-muted-foreground font-mono">({ed.stable_key})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.edition_id && <p className="text-[11px] text-destructive">{errors.edition_id.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Plan Name *</Label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Enterprise Annual"
                className="h-8.5 text-xs"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
              <Input
                {...register('stable_key')}
                readOnly={!!editPlan}
                placeholder="enterprise_annual"
                className="h-8.5 text-xs font-mono"
              />
              {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Display Order</Label>
              <Input
                type="number"
                {...register('display_order', { valueAsNumber: true })}
                placeholder="1"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">Included Features</Label>
              {featureEntitlements.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">Add feature entitlements before configuring this plan.</p>
              ) : featureEntitlements.map((entitlement, index) => (
                <label key={entitlement.id} className="flex items-center gap-2 text-xs">
                  <input
                    type="hidden"
                    {...register(`entitlements.${index}.entitlement_definition_id`)}
                  />
                  <input
                    type="checkbox"
                    {...register(`entitlements.${index}.granted`)}
                    className="accent-primary"
                  />
                  <span>{entitlement.name}</span>
                  <code className="text-[10px] text-muted-foreground">{entitlement.stable_key}</code>
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">Usage Limits</Label>
              {limits.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">Add limit definitions before configuring quotas. Leave a quota blank for unlimited.</p>
              ) : limits.map((limit, index) => (
                <div key={limit.id} className="grid grid-cols-2 items-center gap-2">
                  <input type="hidden" {...register(`limits.${index}.limit_definition_id`)} />
                  <Label className="text-xs">
                    {limit.name} <code className="text-[10px] text-muted-foreground">({limit.stable_key})</code>
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={watch(`limits.${index}.max_value`) ?? ''}
                    onChange={(event) => setValue(
                      `limits.${index}.max_value`,
                      event.target.value === '' ? null : Number(event.target.value),
                      { shouldValidate: true },
                    )}
                    placeholder="Unlimited"
                    className="h-8.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea
                {...register('description')}
                rows={3}
                placeholder="Plan pricing and terms details..."
                className="text-xs"
              />
            </div>
          </form>
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-muted-foreground hover:text-foreground h-9"
          >
            Cancel
          </Button>
          <Button
            form="create-plan-form"
            type="submit"
            disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {createMutation.isPending || updateMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              editPlan ? 'Save Changes' : 'Add Plan'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
