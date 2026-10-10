import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { usePlatformStore } from '@/lib/store';
import { generateKeySchema, type GenerateKeyFormValues } from '@/lib/schemas';
import { extractErrorMessage } from '@/lib/api';
import {
  useGenerateKeyMutation,
  useProductsQuery,
  useOrganizationsQuery,
  useEditionsQuery,
  usePlansQuery,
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
import { Copy, Check, Loader2 } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import { Label } from '@mulverse/ui/components/label';

interface Props {
  defaultProductId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const GenerateKeySheet: React.FC<Props> = ({ defaultProductId, open, onOpenChange }) => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedOrgId: activeOrganizationId } = usePlatformStore();

  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [keyType, setKeyType] = useState<'direct' | 'reseller'>('direct');

  const activeProductId = defaultProductId || products[0]?.id || '';
  const activeOrgId = organizations.some(
    (organization) => organization.id === activeOrganizationId && organization.status === 'active',
  )
    ? activeOrganizationId!
    : '';

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GenerateKeyFormValues>({
    resolver: zodResolver(generateKeySchema),
    values: {
      product_id: activeProductId,
      issued_to_organization_id: activeOrgId,
      validity_days: 365,
      license_validity_days: 365,
    },
    resetOptions: {
      keepDirtyValues: true,
    },
  });

  const selectedProdId = watch('product_id') || activeProductId;
  const selectedEditionId = watch('edition_id') || '';
  const selectedPlanId = watch('plan_id') || '';
  const selectedOrgId = watch('issued_to_organization_id') || '';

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

  const mutation = useGenerateKeyMutation(selectedProdId);

  const onSubmit = async (data: GenerateKeyFormValues) => {
    if (keyType === 'direct' && !data.issued_to_organization_id) {
      toast.error('Choose a customer organization for an organization-bound key.');
      return;
    }
    try {
      const resp = await mutation.mutateAsync({
        edition_id: data.edition_id || undefined,
        plan_id: data.plan_id || undefined,
        issued_to_organization_id: keyType === 'direct'
          ? data.issued_to_organization_id
          : undefined,
        validity_days: data.validity_days,
        license_validity_days: data.license_validity_days,
      });

      if (resp && 'raw_key' in resp) {
        setGeneratedKey(resp.raw_key);
        toast.success('Product key generated', {
          description: 'Copy the key now. Plaintext keys cannot be retrieved after closing.',
        });
      }
    } catch (err: unknown) {
      toast.error('Failed to generate key', {
        description: extractErrorMessage(err, 'Could not generate product key.'),
      });
    }
  };

  const handleCopy = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      toast.info('Copied product key to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    setGeneratedKey(null);
    setKeyType('direct');
    reset();
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-lg md:max-w-xl p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">Generate Key</SheetTitle>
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
          {generatedKey ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-3">
                <div className="flex items-center gap-2 text-foreground text-xs font-semibold">
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span>Key Generated Successfully</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Save this key now. The plaintext raw key is only shown once and cannot be retrieved again from the engine.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    readOnly
                    value={generatedKey}
                    className="bg-card border-border text-xs font-mono text-foreground font-semibold tracking-wider h-9"
                  />
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    className="text-xs gap-1.5 shrink-0 border-border bg-card hover:bg-muted h-9 px-3"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Key'}</span>
                  </Button>
                </div>
                <p role="status" className="text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
                  {keyType === 'reseller'
                    ? 'This key can be claimed once by an organization. Its license term starts when it is claimed.'
                    : 'Generating a key does not issue a license. To activate it, issue a license and select this key under Product Key.'}
                </p>
              </div>
            </div>
          ) : (
            <form id="generate-key-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Product *</Label>
                <Select
                  value={selectedProdId}
                  onValueChange={(val) => {
                    setValue('product_id', val);
                    setValue('edition_id', '');
                    setValue('plan_id', '');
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
                      <SelectValue placeholder="Any Edition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-xs">Any Edition</SelectItem>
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
                      <SelectValue placeholder="Any Plan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-xs">Any Plan</SelectItem>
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

              <div className="space-y-2">
                <Label className="text-xs font-medium text-foreground">Key type</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={keyType === 'direct' ? 'default' : 'outline'}
                    className="h-8.5 text-xs"
                    onClick={() => setKeyType('direct')}
                  >
                    Organization-bound
                  </Button>
                  <Button
                    type="button"
                    variant={keyType === 'reseller' ? 'default' : 'outline'}
                    className="h-8.5 text-xs"
                    onClick={() => setKeyType('reseller')}
                  >
                    Reseller / retail
                  </Button>
                </div>
              </div>

              {keyType === 'direct' && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Customer Organization *</Label>
                  <Select
                    value={selectedOrgId}
                    onValueChange={(val) => setValue('issued_to_organization_id', val)}
                  >
                    <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                      <SelectValue placeholder="Select customer organization..." />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.filter((org) => org.status === 'active').map((org) => (
                        <SelectItem key={org.id} value={org.id} className="text-xs">
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.issued_to_organization_id && <p className="text-[11px] text-destructive">{errors.issued_to_organization_id.message}</p>}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Claim window (days)</Label>
                  <Input
                    type="number"
                    {...register('validity_days', { valueAsNumber: true })}
                    placeholder="365"
                    className="h-8.5 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">License term after claim (days)</Label>
                  <Input
                    type="number"
                    {...register('license_validity_days', { valueAsNumber: true })}
                    placeholder="365"
                    className="h-8.5 text-xs"
                  />
                </div>
              </div>
            </form>
          )}
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            className="text-xs text-muted-foreground hover:text-foreground h-9"
          >
            {generatedKey ? 'Done' : 'Cancel'}
          </Button>
          {!generatedKey && (
            <Button
              form="generate-key-form"
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="text-xs h-9 gap-1.5 font-medium"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                'Generate Key'
              )}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
