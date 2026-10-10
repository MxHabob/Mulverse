import React, { useEffect } from 'react';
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
  useLicensesByProductQuery,
  useLimitsQuery,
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
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    error: productsErrorDetails,
  } = useProductsQuery();
  const {
    data: organizations = [],
    isLoading: organizationsLoading,
    isError: organizationsError,
    error: organizationsErrorDetails,
  } = useOrganizationsQuery();
  const { selectedOrgId: activeOrganizationId } = usePlatformStore();

  const activeProdId = defaultProductId || products[0]?.id || '';
  const requestedOrgId = defaultOrgId || activeOrganizationId;
  const activeOrgId = organizations.some(
    (organization) => organization.id === requestedOrgId && organization.status === 'active',
  )
    ? requestedOrgId!
    : '';

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLicenseFormValues>({
    resolver: zodResolver(createLicenseSchema),
    defaultValues: {
      product_id: activeProdId,
      organization_id: activeOrgId,
      limits: [],
      offline_allowed: true,
      offline_grace_period_days: 14,
    },
  });

  const selectedProdId = watch('product_id') || activeProdId;
  const selectedOrgId = watch('organization_id') || activeOrgId;
  const selectedEditionId = watch('edition_id') || '';
  const selectedPlanId = watch('plan_id') || '';
  const selectedKeyId = watch('product_key_id') || '';
  const selectedLimits = watch('limits') || [];

  const {
    data: editions = [],
    isLoading: editionsLoading,
    isError: editionsError,
    error: editionsErrorDetails,
  } = useEditionsQuery(selectedProdId);
  const {
    data: plans = [],
    isLoading: plansLoading,
    isError: plansError,
    error: plansErrorDetails,
  } = usePlansQuery(selectedProdId);
  const {
    data: productKeys = [],
    isLoading: productKeysLoading,
    isError: productKeysError,
    error: productKeysErrorDetails,
  } = useKeysByProductQuery(selectedProdId, selectedOrgId);
  const {
    data: existingLicenses = [],
    isLoading: licensesLoading,
    isError: licensesError,
    error: licensesErrorDetails,
  } = useLicensesByProductQuery(selectedProdId, selectedOrgId);
  const {
    data: limitDefinitions = [],
    isLoading: limitsLoading,
    isError: limitsError,
    error: limitsErrorDetails,
  } = useLimitsQuery(selectedProdId);
  const selectedKey = productKeys.find((key) => key.id === selectedKeyId);
  const licensedKeyIds = new Set(
    existingLicenses.flatMap((license) => license.product_key_id ? [license.product_key_id] : []),
  );
  const availableKeys = productKeys.filter(
    (key) =>
      key.issued_to_organization_id === selectedOrgId &&
      key.key_type === 'organization_bound' &&
      key.status === 'issued' &&
      !licensedKeyIds.has(key.id) &&
      (!key.expires_at || new Date(key.expires_at).getTime() > Date.now()),
  );

  const mutation = useCreateLicenseMutation();

  useEffect(() => {
    if (!open) return;
    reset({
      product_id: activeProdId,
      organization_id: activeOrgId,
      product_key_id: '',
      edition_id: '',
      plan_id: '',
      limits: [],
      offline_allowed: true,
      offline_grace_period_days: 14,
      valid_from: '',
      valid_until: '',
    });
  }, [open, activeProdId, activeOrgId, reset]);

  const toDateTimeLocal = (date: Date) => {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 16);
  };
  const validFromField = register('valid_from');

  const onSubmit = async (data: CreateLicenseFormValues) => {
    try {
      const limits = data.limits.map(({ limit_definition_id, max_value }) => {
        if (!limit_definition_id?.trim()) {
          throw new Error('Each license limit must have a valid definition.');
        }
        return {
          limit_definition_id,
          max_value: max_value ?? null,
        };
      });

      await mutation.mutateAsync({
        product_id: data.product_id,
        organization_id: data.organization_id,
        product_key_id: data.product_key_id,
        edition_id: data.edition_id && data.edition_id.trim() !== '' ? data.edition_id : undefined,
        plan_id: data.plan_id && data.plan_id.trim() !== '' ? data.plan_id : undefined,
        limits,
        offline_allowed: data.offline_allowed ?? true,
        offline_grace_period_days: data.offline_grace_period_days,
        valid_from: data.valid_from?.trim()
          ? new Date(data.valid_from).toISOString()
          : undefined,
        valid_until: data.valid_until?.trim()
          ? new Date(data.valid_until).toISOString()
          : undefined,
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
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && (mutation.isPending || isSubmitting)) return;
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-lg md:max-w-xl p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">Issue License</SheetTitle>
        </SheetHeader>

        <SheetBody>
          {productsError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(productsErrorDetails, 'Failed to load products.')}
            </p>
          )}
          {organizationsError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(organizationsErrorDetails, 'Failed to load organizations.')}
            </p>
          )}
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
          {limitsError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(limitsErrorDetails, 'Failed to load plan limits.')}
            </p>
          )}
          {productKeysError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(productKeysErrorDetails, 'Failed to load product keys.')}
            </p>
          )}
          {licensesError && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {extractErrorMessage(licensesErrorDetails, 'Failed to check existing license assignments.')}
            </p>
          )}
          {!organizationsLoading && organizations.length === 0 && !organizationsError && (
            <p role="status" className="mb-3 text-xs text-amber-600 dark:text-amber-400">
              Create an active organization before issuing a license.
            </p>
          )}
          {!selectedOrgId && organizations.length > 0 && (
            <p role="status" className="mb-3 text-xs text-muted-foreground">
              Select an active organization to load its direct product keys.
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
                    setValue('limits', []);
                    setValue('valid_from', '');
                    setValue('valid_until', '');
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
                    setValue('plan_id', '');
                    setValue('edition_id', '');
                    setValue('limits', []);
                    setValue('valid_from', '');
                    setValue('valid_until', '');
                  }}
                >
                  <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                    <SelectValue placeholder="Select organization..." />
                  </SelectTrigger>
                  <SelectContent>
                    {organizations.filter((org) => org.status === 'active').map((org) => (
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
              <Label className="text-xs font-medium text-foreground">Product Key</Label>
              <Select
                value={selectedKeyId}
                disabled={!selectedOrgId || productKeysLoading || productKeysError}
                onValueChange={(val) => {
                  const keyId = val;
                  const key = productKeys.find((item) => item.id === keyId);
                  setValue('product_key_id', keyId);
                  setValue('plan_id', '');
                  setValue('edition_id', '');
                  setValue('limits', []);
                  const validFrom = new Date();
                  setValue('valid_from', toDateTimeLocal(validFrom));
                  setValue(
                    'valid_until',
                    key?.license_validity_days
                      ? toDateTimeLocal(new Date(
                          validFrom.getTime() + key.license_validity_days * 86_400_000,
                        ))
                      : '',
                  );
                  if (key?.plan_id) {
                    setValue('plan_id', key.plan_id);
                    setValue('edition_id', key.edition_id || '');
                    const plan = plans.find((item) => item.id === key.plan_id);
                    setValue('limits', plan?.limits.map((limit) => ({
                      limit_definition_id: limit.limit_definition_id,
                      max_value: limit.max_value,
                    })) || []);
                  } else if (key?.edition_id) {
                    setValue('edition_id', key.edition_id);
                  }
                }}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder={productKeysLoading || licensesLoading ? 'Loading keys...' : 'Select a direct key...'} />
                </SelectTrigger>
                <SelectContent>
                  {availableKeys.map((key) => (
                    <SelectItem key={key.id} value={key.id} className="text-xs">
                      {key.key_prefix} ({key.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.product_key_id && <p className="text-[11px] text-destructive">{errors.product_key_id.message}</p>}
              {selectedKey && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  This key is linked to this organization. Its license term
                  {selectedKey.license_validity_days
                    ? ` is set to ${selectedKey.license_validity_days} days from issuance.`
                    : ' is perpetual.'}
                </p>
              )}
              {selectedOrgId && !productKeysLoading && !licensesLoading && availableKeys.length === 0 && !productKeysError && !licensesError && (
                <p role="status" className="text-[11px] leading-relaxed text-muted-foreground">
                  No unassigned, unexpired direct keys are available for this organization. Reseller keys are claimed by the customer and create their own license.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Edition (Optional)</Label>
                <Select
                  value={selectedEditionId || 'none'}
                  disabled={Boolean(selectedKey?.edition_id)}
                  onValueChange={(val) => {
                    const nextEditionId = val === 'none' ? '' : val;
                    setValue('edition_id', nextEditionId);
                    if (selectedPlanId && !plans.some(
                      (plan) => plan.id === selectedPlanId && (!nextEditionId || plan.edition_id === nextEditionId),
                    )) {
                      setValue('plan_id', '');
                      setValue('limits', []);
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
                  disabled={Boolean(selectedKey?.plan_id)}
                  onValueChange={(val) => {
                    const plan = plans.find((item) => item.id === val);
                    setValue('plan_id', val === 'none' ? '' : val);
                    if (plan) setValue('edition_id', plan.edition_id);
                    setValue('limits', plan?.limits.map((limit) => ({
                      limit_definition_id: limit.limit_definition_id,
                      max_value: limit.max_value,
                    })) || []);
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
                <Label className="text-xs font-medium text-foreground">Offline Grace (Days)</Label>
                <Input
                  type="number"
                  {...register('offline_grace_period_days', { valueAsNumber: true })}
                  min={0}
                  max={3650}
                  placeholder="14"
                  className="h-8.5 text-xs"
                />
                {errors.offline_grace_period_days && (
                  <p className="text-[11px] text-destructive">{errors.offline_grace_period_days.message}</p>
                )}
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-xs text-foreground">
                <input type="checkbox" {...register('offline_allowed')} className="accent-primary" />
                Allow offline operation
              </label>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">Plan Limits and Manual Overrides</Label>
              {limitDefinitions.length === 0 && !limitsLoading && !limitsError ? (
                <p className="text-[11px] text-muted-foreground">No limit definitions configured for this product.</p>
              ) : limitDefinitions.map((definition) => {
                const configuredLimit = selectedLimits.find(
                  (limit) => limit.limit_definition_id === definition.id,
                );
                return (
                  <div key={definition.id} className="grid grid-cols-2 items-center gap-3">
                    <Label htmlFor={`limit-${definition.id}`} className="text-xs text-muted-foreground">
                      {definition.name} {definition.unit ? `(${definition.unit})` : ''}
                    </Label>
                    <Input
                      id={`limit-${definition.id}`}
                      type="number"
                      min="0"
                      step="1"
                      value={configuredLimit?.max_value ?? ''}
                      placeholder="Unlimited"
                      className="h-8.5 text-xs"
                      onChange={(event) => {
                        const maxValue = event.target.value === '' ? null : Number(event.target.value);
                        if (maxValue !== null && (!Number.isInteger(maxValue) || maxValue < 0)) return;
                        const nextLimits = selectedLimits.filter(
                          (limit) => limit.limit_definition_id !== definition.id,
                        );
                        nextLimits.push({
                          limit_definition_id: definition.id,
                          max_value: maxValue,
                        });
                        setValue('limits', nextLimits, { shouldValidate: true, shouldDirty: true });
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">License Valid From (Optional)</Label>
              <Input
                type="datetime-local"
                {...validFromField}
                onChange={(event) => {
                  void validFromField.onChange(event);
                  if (!selectedKey?.license_validity_days || !event.target.value) return;
                  const start = new Date(event.target.value);
                  if (Number.isNaN(start.getTime())) return;
                  setValue(
                    'valid_until',
                    toDateTimeLocal(new Date(
                      start.getTime() + selectedKey.license_validity_days * 86_400_000,
                    )),
                    { shouldValidate: true, shouldDirty: true },
                  );
                }}
                className="h-8.5 text-xs font-mono"
              />
              {errors.valid_from && <p className="text-[11px] text-destructive">{errors.valid_from.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">License Expires (Optional)</Label>
              <Input
                type="datetime-local"
                {...register('valid_until')}
                className="h-8.5 text-xs font-mono"
              />
              {errors.valid_until && <p className="text-[11px] text-destructive">{errors.valid_until.message}</p>}
            </div>
          </form>
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              if (!mutation.isPending && !isSubmitting) onOpenChange(false);
            }}
            disabled={mutation.isPending || isSubmitting}
            className="text-xs text-muted-foreground hover:text-foreground h-9"
          >
            Cancel
          </Button>
          <Button
            form="issue-license-form"
            type="submit"
            disabled={
              isSubmitting ||
              mutation.isPending ||
              productsLoading ||
              organizationsLoading ||
              !selectedProdId ||
              !selectedOrgId ||
              editionsLoading ||
              plansLoading ||
              limitsLoading ||
              productKeysLoading ||
              licensesLoading ||
              productsError ||
              organizationsError ||
              editionsError ||
              plansError ||
              limitsError ||
              productKeysError ||
              licensesError
            }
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
