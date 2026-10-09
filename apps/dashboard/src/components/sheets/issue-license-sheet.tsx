import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { usePlatformStore } from '@/lib/store';
import { createLicenseSchema, type CreateLicenseFormValues } from '@/lib/schemas';
import {
  useCreateLicenseMutation,
  useProductsQuery,
  useOrganizationsQuery,
  useEditionsQuery,
  usePlansQuery,
  useKeysByProductQuery,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import { Label } from '@mulverse/ui/components/label';
import { Loader2 } from 'lucide-react';

import { extractErrorMessage } from '@/lib/api';

interface Props {
  defaultProductId?: string | null;
  defaultOrgId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const IssueLicenseSheet: React.FC<Props> = ({
  defaultProductId,
  defaultOrgId,
  open,
  onOpenChange,
}) => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedOrgId: activeOrganizationId } = usePlatformStore();

  const activeProdId = defaultProductId || products[0]?.id || '';
  const activeOrgId = defaultOrgId || activeOrganizationId || organizations[0]?.id || '';

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLicenseFormValues>({
    resolver: zodResolver(createLicenseSchema),
    values: {
      product_id: activeProdId,
      organization_id: activeOrgId,
      max_activations: 5,
      offline_allowed: true,
      offline_grace_period_days: 30,
    },
    resetOptions: {
      keepDirtyValues: true,
    },
  });

  const selectedProdId = watch('product_id') || activeProdId;
  const selectedOrgId = watch('organization_id') || activeOrgId;
  const selectedEditionId = watch('edition_id') || '';
  const selectedPlanId = watch('plan_id') || '';
  const selectedKeyId = watch('product_key_id') || '';

  const {
    data: editions = [],
    isError: editionsError,
    error: editionsErrorDetails,
  } = useEditionsQuery(selectedProdId);
  const {
    data: plans = [],
    isError: plansError,
    error: plansErrorDetails,
  } = usePlansQuery(selectedProdId);
  const { data: productKeys = [] } = useKeysByProductQuery(selectedProdId, selectedOrgId);
  const availableKeys = productKeys.filter(
    (key) =>
      key.issued_to_organization_id === selectedOrgId &&
      key.status === 'issued' &&
      (!key.expires_at || new Date(key.expires_at).getTime() > Date.now()),
  );

  const mutation = useCreateLicenseMutation();

  const onSubmit = async (data: CreateLicenseFormValues) => {
    try {
      const parseOptionalDate = (value?: string) => {
        if (!value?.trim()) return undefined;
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
      };

      await mutation.mutateAsync({
        product_id: data.product_id,
        organization_id: data.organization_id,
        product_key_id: data.product_key_id || undefined,
        edition_id: data.edition_id && data.edition_id.trim() !== '' ? data.edition_id : undefined,
        plan_id: data.plan_id && data.plan_id.trim() !== '' ? data.plan_id : undefined,
        max_activations: Number(data.max_activations) || 5,
        offline_allowed: data.offline_allowed ?? true,
        offline_grace_period_days: Number(data.offline_grace_period_days) || 30,
        valid_from: parseOptionalDate(data.valid_from),
        valid_until: parseOptionalDate(data.valid_until),
      });
      toast.success('Commercial license issued', {
        description: 'The cryptographic license certificate has been minted and signed.',
      });
      reset();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error('Failed to issue license', {
        description: extractErrorMessage(err, 'An error occurred while creating the license.'),
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-lg md:max-w-xl p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">Issue License</SheetTitle>
        </SheetHeader>

        <SheetBody>
          {editionsError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(editionsErrorDetails, 'Failed to load editions.')}
            </p>
          )}
          {plansError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(plansErrorDetails, 'Failed to load plans.')}
            </p>
          )}
          <form id="issue-license-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Product *</Label>
                <Select
                  value={selectedProdId}
                  onValueChange={(val) => {
                    setValue('product_id', val);
                    setValue('edition_id', '');
                    setValue('plan_id', '');
                    setValue('product_key_id', '');
                  }}
                >
                  <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                    <SelectValue placeholder="Select product..." />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-xs">
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.product_id && <p className="text-[11px] text-destructive">{errors.product_id.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Customer Organization *</Label>
                <Select
                  value={selectedOrgId}
                  onValueChange={(val) => {
                    setValue('organization_id', val);
                    setValue('product_key_id', '');
                  }}
                >
                  <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                    <SelectValue placeholder="Select organization..." />
                  </SelectTrigger>
                  <SelectContent>
                    {organizations.map((org) => (
                      <SelectItem key={org.id} value={org.id} className="text-xs">
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.organization_id && <p className="text-[11px] text-destructive">{errors.organization_id.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Product Key (Optional)</Label>
              <Select
                value={selectedKeyId || 'none'}
                onValueChange={(val) => setValue('product_key_id', val === 'none' ? '' : val)}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder="No product key" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none" className="text-xs">No product key (activate by license ID)</SelectItem>
                  {availableKeys.map((key) => (
                    <SelectItem key={key.id} value={key.id} className="text-xs">
                      {key.key_prefix} ({key.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!selectedKeyId && (
                <p role="status" className="text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
                  No product key will be linked. Orbis activation requires a product key; use this option only for clients that activate by license ID.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Edition (Optional)</Label>
                <Select
                  value={selectedEditionId || 'none'}
                  onValueChange={(val) => {
                    const nextEditionId = val === 'none' ? '' : val;
                    setValue('edition_id', nextEditionId);
                    if (selectedPlanId && !plans.some(
                      (plan) => plan.id === selectedPlanId && (!nextEditionId || plan.edition_id === nextEditionId),
                    )) {
                      setValue('plan_id', '');
                    }
                  }}
                >
                  <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                    <SelectValue placeholder="Default Edition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" className="text-xs">Default Edition</SelectItem>
                    {editions.map((ed) => (
                      <SelectItem key={ed.id} value={ed.id} className="text-xs">
                        {ed.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Plan (Optional)</Label>
                <Select
                  value={selectedPlanId || 'none'}
                  onValueChange={(val) => {
                    const plan = plans.find((item) => item.id === val);
                    setValue('plan_id', val === 'none' ? '' : val);
                    if (plan) setValue('edition_id', plan.edition_id);
                  }}
                >
                  <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                    <SelectValue placeholder="Default Plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" className="text-xs">Default Plan</SelectItem>
                    {plans
                      .filter((plan) => !selectedEditionId || plan.edition_id === selectedEditionId)
                      .map((pl) => (
                      <SelectItem key={pl.id} value={pl.id} className="text-xs">
                        {pl.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Max Seats / Activations *</Label>
                <Input
                  type="number"
                  {...register('max_activations', { valueAsNumber: true })}
                  placeholder="5"
                  className="h-8.5 text-xs"
                />
                {errors.max_activations && <p className="text-[11px] text-destructive">{errors.max_activations.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Offline Grace (Days)</Label>
                <Input
                  type="number"
                  {...register('offline_grace_period_days', { valueAsNumber: true })}
                  placeholder="30"
                  className="h-8.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">License Valid From (Optional)</Label>
              <Input
                type="datetime-local"
                {...register('valid_from')}
                className="h-8.5 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">License Expires (Optional)</Label>
              <Input
                type="datetime-local"
                {...register('valid_until')}
                className="h-8.5 text-xs font-mono"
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
            form="issue-license-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Issuing...</span>
              </>
            ) : (
              'Issue License'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
