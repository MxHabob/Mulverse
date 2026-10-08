import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createLicenseSchema, type CreateLicenseFormValues } from '../../lib/schemas';
import {
  useCreateLicenseMutation,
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
import { ShieldCheck, Sparkles } from 'lucide-react';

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

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLicenseFormValues>({
    resolver: zodResolver(createLicenseSchema),
    defaultValues: {
      product_id: defaultProductId || products[0]?.id || '',
      organization_id: defaultOrgId || organizations[0]?.id || '',
      max_activations: 5,
      offline_allowed: true,
      offline_grace_period_days: 30,
    },
  });

  const selectedProdId = watch('product_id');
  const { data: editions = [] } = useEditionsQuery(selectedProdId);
  const { data: plans = [] } = usePlansQuery(selectedProdId);

  const mutation = useCreateLicenseMutation(selectedProdId);

  const onSubmit = async (data: CreateLicenseFormValues) => {
    try {
      await mutation.mutateAsync({
        product_id: data.product_id,
        organization_id: data.organization_id,
        edition_id: data.edition_id || undefined,
        plan_id: data.plan_id || undefined,
        max_activations: data.max_activations,
        offline_allowed: data.offline_allowed,
        offline_grace_period_days: data.offline_grace_period_days,
        valid_until: data.valid_until || undefined,
      });
      reset();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg bg-slate-950 border-l border-slate-800 text-slate-100 p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-slate-800/80 bg-slate-900/40">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-base font-bold text-white">Issue Commercial License</SheetTitle>
                <SheetDescription className="text-xs text-slate-400">
                  Grant signed cryptographic rights to an organization
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form id="issue-license-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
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

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Organization Tenant *</label>
                <select
                  {...register('organization_id')}
                  className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select organization...</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                {errors.organization_id && <p className="text-[11px] text-rose-400">{errors.organization_id.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Edition</label>
                <select
                  {...register('edition_id')}
                  className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Default Edition</option>
                  {editions.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Plan</label>
                <select
                  {...register('plan_id')}
                  className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Default Plan</option>
                  {plans.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Max Activation Seats *</label>
                <Input
                  type="number"
                  {...register('max_activations', { valueAsNumber: true })}
                  placeholder="5"
                  className="bg-slate-900/80 border-slate-800 text-xs text-slate-200"
                />
                {errors.max_activations && <p className="text-[11px] text-rose-400">{errors.max_activations.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Offline Grace Period (Days)</label>
                <Input
                  type="number"
                  {...register('offline_grace_period_days', { valueAsNumber: true })}
                  placeholder="30"
                  className="bg-slate-900/80 border-slate-800 text-xs text-slate-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Expiration Date (Optional)</label>
              <Input
                type="datetime-local"
                {...register('valid_until')}
                className="bg-slate-900/80 border-slate-800 text-xs text-slate-200"
              />
            </div>
          </form>
        </div>

        <SheetFooter className="p-4 border-t border-slate-800/80 bg-slate-900/40 flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-slate-400 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            form="issue-license-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs shadow-lg shadow-emerald-500/20"
          >
            {mutation.isPending ? 'Issuing...' : 'Issue License'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
