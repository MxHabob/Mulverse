import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { usePlatformStore } from '@/lib/store';
import { generateKeySchema, type GenerateKeyFormValues } from '@/lib/schemas';
import { extractErrorMessage } from '@/lib/api';
import {
  useGenerateKeyMutation,
  useApplicationsQuery,
  useCustomersQuery,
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
import { Copy, Check, Loader2, AlertCircle } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import { Label } from '@mulverse/ui/components/label';

interface Props {
  defaultApplicationId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const GenerateKeySheet: React.FC<Props> = ({ defaultApplicationId, open, onOpenChange }) => {
  const { data: applications = [] } = useApplicationsQuery();
  const { data: customers = [] } = useCustomersQuery();
  const { selectedCustomerId } = usePlatformStore();

  const [generatedKeys, setGeneratedKeys] = useState<string[]>([]);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationComplete, setGenerationComplete] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasSavedKeys, setHasSavedKeys] = useState(false);
  const [batchSize, setBatchSize] = useState('1');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [keyType, setKeyType] = useState<'direct' | 'reseller'>('direct');

  const activeApplicationId = defaultApplicationId || applications[0]?.id || '';
  const currentCustomerId = customers.some(
    (customer) => customer.id === selectedCustomerId && customer.status === 'active',
  )
    ? selectedCustomerId!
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
      application_id: activeApplicationId,
      issued_to_customer_id: currentCustomerId,
      validity_days: 365,
      license_validity_days: 365,
    },
    resetOptions: {
      keepDirtyValues: true,
    },
  });

  const selectedProdId = watch('application_id') || activeApplicationId;
  const selectedEditionId = watch('edition_id') || '';
  const selectedPlanId = watch('plan_id') || '';
  const selectedCustomerIdValue = watch('issued_to_customer_id') || '';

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
    if (keyType === 'direct' && !data.issued_to_customer_id) {
      toast.error('Choose a customer for an customer-bound key.');
      return;
    }
    const quantity = keyType === 'reseller' ? Number(batchSize) : 1;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      toast.error('Batch size must be a whole number between 1 and 100.');
      return;
    }

    setGeneratedKeys([]);
    setGenerationError(null);
    setGenerationComplete(false);
    setIsGenerating(true);
    setHasSavedKeys(false);
    const createdKeys: string[] = [];
    for (let index = 0; index < quantity; index++) {
      try {
        const resp = await mutation.mutateAsync({
          edition_id: data.edition_id || undefined,
          plan_id: data.plan_id || undefined,
          issued_to_customer_id: keyType === 'direct'
            ? data.issued_to_customer_id
            : undefined,
          validity_days: data.validity_days,
          license_validity_days: data.license_validity_days,
        });
        if (!resp || !('raw_key' in resp)) {
          throw new Error('Key generation returned no plaintext key.');
        }
        createdKeys.push(resp.raw_key);
        setGeneratedKeys([...createdKeys]);
      } catch (err: unknown) {
        const error = extractErrorMessage(err, 'Could not generate application key.');
        setGenerationError(error);
        setIsGenerating(false);
        toast.error('Key batch stopped', {
          description: `${createdKeys.length} of ${quantity} keys were generated. Save the displayed keys before closing.`,
        });
        return;
      }
    }

    setIsGenerating(false);
    setGenerationComplete(true);
    toast.success(quantity === 1 ? 'Application key generated' : `${quantity} application keys generated`, {
      description: 'Save or export the keys now. Plaintext keys cannot be retrieved after closing.',
    });
  };

  const handleCopy = async (value: string, copyId: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(copyId);
      if (!isGenerating && (copyId === 'all' || generatedKeys.length === 1)) {
        setHasSavedKeys(true);
      }
      toast.info(copyId === 'all' ? 'Copied all application keys' : 'Copied application key');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error('Failed to copy application key');
    }
  };

  const handleDownload = () => {
    if (generatedKeys.length === 0 || isGenerating) return;
    const csv = [
      'application_key',
      ...generatedKeys.map((key) => `"${key.replaceAll('"', '""')}"`),
    ].join('\r\n');
    const url = URL.createObjectURL(
      new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `application-keys-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setHasSavedKeys(true);
  };

  const handleClose = () => {
    if (isSubmitting || mutation.isPending || isGenerating) return;
    if (generatedKeys.length > 0 && !hasSavedKeys) return;
    setGeneratedKeys([]);
    setGenerationError(null);
    setGenerationComplete(false);
    setIsGenerating(false);
    setHasSavedKeys(false);
    setBatchSize('1');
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
          {generatedKeys.length > 0 ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-3">
                <div className="flex items-center gap-2 text-foreground text-xs font-semibold">
                  {generationComplete
                    ? <Check className="h-4 w-4 text-emerald-500" />
                    : isGenerating
                      ? <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                      : <AlertCircle className="h-4 w-4 text-amber-500" />}
                  <span>
                    {generationComplete
                      ? `${generatedKeys.length} Key${generatedKeys.length === 1 ? '' : 's'} Generated`
                      : isGenerating
                        ? `Generating keys — ${generatedKeys.length} saved so far`
                        : `Batch stopped — ${generatedKeys.length} key${generatedKeys.length === 1 ? '' : 's'} saved`}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Save or export these keys now. Plaintext keys cannot be retrieved again after closing.
                </p>
                {!hasSavedKeys && !isGenerating && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400" role="status">
                    Copy all keys or download the CSV before closing this sheet.
                  </p>
                )}
                <div className="max-h-64 space-y-2 overflow-y-auto pt-1">
                  {generatedKeys.map((key, index) => (
                    <div key={`${key}-${index}`} className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={key}
                        aria-label={`Application key ${index + 1}`}
                        className="bg-card border-border text-xs font-mono text-foreground font-semibold tracking-wider h-9"
                      />
                      <Button
                        type="button"
                        onClick={() => handleCopy(key, key)}
                        disabled={isGenerating}
                        variant="outline"
                        aria-label={`Copy application key ${index + 1}`}
                        className="text-xs gap-1.5 shrink-0 border-border bg-card hover:bg-muted h-9 px-3"
                      >
                        {copiedKey === key ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedKey === key ? 'Copied' : 'Copy'}</span>
                      </Button>
                    </div>
                  ))}
                </div>
                {generationError && (
                  <p role="alert" className="text-[11px] leading-relaxed text-destructive">
                    {generationError}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => handleCopy(generatedKeys.join('\n'), 'all')}
                    disabled={isGenerating}
                    variant="outline"
                    className="text-xs gap-1.5 shrink-0 border-border bg-card hover:bg-muted h-9 px-3"
                  >
                    {copiedKey === 'all' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedKey === 'all' ? 'Copied' : 'Copy all'}</span>
                  </Button>
                  <Button
                    type="button"
                    onClick={handleDownload}
                    disabled={isGenerating}
                    variant="outline"
                    className="text-xs h-9 px-3"
                  >
                    Download CSV
                  </Button>
                </div>
                <p role="status" className="text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
                  {keyType === 'reseller'
                    ? 'This key can be claimed once by an customer. Its license term starts when it is claimed.'
                    : 'Generating a key does not issue a license. To activate it, issue a license and select this key under Application Key.'}
                </p>
              </div>
            </div>
          ) : (
            <form id="generate-key-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {generationError && (
                <p role="alert" className="text-[11px] text-destructive">
                  {generationError}
                </p>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Application *</Label>
                <Select
                  value={selectedProdId}
                  onValueChange={(val) => {
                    setValue('application_id', val);
                    setValue('edition_id', '');
                    setValue('plan_id', '');
                  }}
                >
                  <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                    <SelectValue placeholder="Select application..." />
                  </SelectTrigger>
                  <SelectContent>
                    {applications.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-xs">
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.application_id && <p className="text-[11px] text-destructive">{errors.application_id.message}</p>}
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
                    Customer-bound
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
                  <Label className="text-xs font-medium text-foreground">Customer *</Label>
                  <Select
                    value={selectedCustomerIdValue}
                    onValueChange={(val) => setValue('issued_to_customer_id', val)}
                  >
                    <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                      <SelectValue placeholder="Select customer..." />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.filter((org) => org.status === 'active').map((org) => (
                        <SelectItem key={org.id} value={org.id} className="text-xs">
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.issued_to_customer_id && <p className="text-[11px] text-destructive">{errors.issued_to_customer_id.message}</p>}
                </div>
              )}

              {keyType === 'reseller' && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Batch size (1–100)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={batchSize}
                    onChange={(event) => setBatchSize(event.target.value)}
                    className="h-8.5 text-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Claim window (days)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={3650}
                    step={1}
                    {...register('validity_days', { valueAsNumber: true })}
                    placeholder="365"
                    className="h-8.5 text-xs"
                  />
                  {errors.validity_days && (
                    <p className="text-[11px] text-destructive">{errors.validity_days.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    {keyType === 'reseller' ? 'License term after claim (days)' : 'License term after issue (days)'}
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={36500}
                    step={1}
                    {...register('license_validity_days', {
                      setValueAs: (value: string) => value === '' ? undefined : Number(value),
                    })}
                    placeholder="365"
                    className="h-8.5 text-xs"
                  />
                  {errors.license_validity_days && (
                    <p className="text-[11px] text-destructive">{errors.license_validity_days.message}</p>
                  )}
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    Leave blank for a perpetual license. The claim window and license term are separate.
                  </p>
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
            disabled={isSubmitting || mutation.isPending || isGenerating || (generatedKeys.length > 0 && !hasSavedKeys)}
            className="text-xs text-muted-foreground hover:text-foreground h-9"
          >
            {generatedKeys.length > 0 ? 'Done' : 'Cancel'}
          </Button>
          {generatedKeys.length === 0 && (
            <Button
              form="generate-key-form"
              type="submit"
              disabled={isSubmitting || mutation.isPending || isGenerating}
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
