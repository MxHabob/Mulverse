import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { generateKeySchema, type GenerateKeyFormValues } from '@/lib/schemas';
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
  SheetDescription,
  SheetFooter,
} from '@mulverse/ui/components/sheet';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { KeyRound, Copy, Check } from 'lucide-react';

interface Props {
  defaultProductId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const GenerateKeySheet: React.FC<Props> = ({ defaultProductId, open, onOpenChange }) => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();

  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GenerateKeyFormValues>({
    resolver: zodResolver(generateKeySchema),
    defaultValues: {
      product_id: defaultProductId || products[0]?.id || '',
      validity_days: 365,
    },
  });

  const selectedProdId = watch('product_id');
  const { data: editions = [] } = useEditionsQuery(selectedProdId);
  const { data: plans = [] } = usePlansQuery(selectedProdId);

  const mutation = useGenerateKeyMutation(selectedProdId);

  const onSubmit = async (data: GenerateKeyFormValues) => {
    try {
      const resp = await mutation.mutateAsync({
        edition_id: data.edition_id || undefined,
        plan_id: data.plan_id || undefined,
        issued_to_organization_id: data.issued_to_organization_id || undefined,
        validity_days: data.validity_days,
      });

      if (resp && 'raw_key' in resp) {
        setGeneratedKey(resp.raw_key);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopy = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    setGeneratedKey(null);
    reset();
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="right" className="w-full sm:max-w-lg bg-background border-l border-border text-foreground p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-border bg-card">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-sm font-bold text-foreground">Generate Product Key</SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Mint a single-use or reusable activation key
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {generatedKey ? (
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-md bg-muted/40 border border-border space-y-3">
                <div className="flex items-center gap-2 text-foreground text-xs font-semibold">
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span>Key Generated Successfully</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Save this key now. The plaintext raw key is only shown once and cannot be retrieved again from the engine.
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={generatedKey}
                    className="bg-card border-border text-xs font-mono text-foreground font-bold"
                  />
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    className="text-xs gap-1.5 shrink-0 border-border bg-card hover:bg-muted"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <form id="generate-key-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Product *</label>
                <select
                  {...register('product_id')}
                  className="w-full h-8.5 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id} className="bg-popover text-popover-foreground">
                      {p.name}
                    </option>
                  ))}
                </select>
                {errors.product_id && <p className="text-[11px] text-destructive">{errors.product_id.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Edition (Optional)</label>
                  <select
                    {...register('edition_id')}
                    className="w-full h-8.5 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
                  >
                    <option value="">Any Edition</option>
                    {editions.map((ed) => (
                      <option key={ed.id} value={ed.id} className="bg-popover text-popover-foreground">
                        {ed.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Plan (Optional)</label>
                  <select
                    {...register('plan_id')}
                    className="w-full h-8.5 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
                  >
                    <option value="">Any Plan</option>
                    {plans.map((pl) => (
                      <option key={pl.id} value={pl.id} className="bg-popover text-popover-foreground">
                        {pl.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Issued Organization (Optional)</label>
                <select
                  {...register('issued_to_organization_id')}
                  className="w-full h-8.5 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
                >
                  <option value="">Unassigned (Public Key)</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id} className="bg-popover text-popover-foreground">
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Validity (Days)</label>
                <Input
                  type="number"
                  {...register('validity_days', { valueAsNumber: true })}
                  placeholder="365"
                  className="bg-muted/40 border-border text-xs text-foreground"
                />
              </div>
            </form>
          )}
        </div>

        <SheetFooter className="p-4 border-t border-border bg-card flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {generatedKey ? 'Done' : 'Cancel'}
          </Button>
          {!generatedKey && (
            <Button
              form="generate-key-form"
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
            >
              {mutation.isPending ? 'Generating...' : 'Generate Key'}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
