import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { generateKeySchema, type GenerateKeyFormValues } from '../../lib/schemas';
import {
  useGenerateKeyMutation,
  useProductsQuery,
  useOrganizationsQuery,
  useEditionsQuery,
  usePlansQuery,
} from '../../lib/queries';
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
import { KeyRound, Copy, CheckCircle2, Sparkles } from 'lucide-react';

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
      <SheetContent side="right" className="w-full sm:max-w-lg bg-slate-950 border-l border-slate-800 text-slate-100 p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-slate-800/80 bg-slate-900/40">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-base font-bold text-white">Generate Product Key</SheetTitle>
                <SheetDescription className="text-xs text-slate-400">
                  Mint a single-use or reusable activation key
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {generatedKey ? (
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Key Generated Successfully!</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Save this key now. The plaintext raw key is only shown once and cannot be retrieved again from the engine.
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={generatedKey}
                    className="bg-slate-950 border-slate-800 text-xs font-mono text-emerald-300 font-bold"
                  />
                  <Button
                    onClick={handleCopy}
                    className="bg-slate-800 hover:bg-slate-700 text-xs gap-1.5 shrink-0"
                  >
                    {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <form id="generate-key-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Product *</label>
                <select
                  {...register('product_id')}
                  className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {errors.product_id && <p className="text-[11px] text-rose-400">{errors.product_id.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Edition (Optional)</label>
                  <select
                    {...register('edition_id')}
                    className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Any Edition</option>
                    {editions.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Plan (Optional)</label>
                  <select
                    {...register('plan_id')}
                    className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Any Plan</option>
                    {plans.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Issued Organization (Optional)</label>
                <select
                  {...register('issued_to_organization_id')}
                  className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Unassigned (Public Key)</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Validity (Days)</label>
                <Input
                  type="number"
                  {...register('validity_days', { valueAsNumber: true })}
                  placeholder="365"
                  className="bg-slate-900/80 border-slate-800 text-xs text-slate-200"
                />
              </div>
            </form>
          )}
        </div>

        <SheetFooter className="p-4 border-t border-slate-800/80 bg-slate-900/40 flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            className="text-xs text-slate-400 hover:text-white"
          >
            {generatedKey ? 'Done' : 'Cancel'}
          </Button>
          {!generatedKey && (
            <Button
              form="generate-key-form"
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 text-xs shadow-lg shadow-indigo-500/20"
            >
              {mutation.isPending ? 'Generating...' : 'Generate Key'}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
