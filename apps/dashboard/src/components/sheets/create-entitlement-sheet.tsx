import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createEntitlementSchema, type CreateEntitlementFormValues } from '../../lib/schemas';
import { useCreateEntitlementMutation } from '../../lib/queries';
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
import { ToggleLeft } from 'lucide-react';

interface Props {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateEntitlementSheet: React.FC<Props> = ({ productId, open, onOpenChange }) => {
  const mutation = useCreateEntitlementMutation(productId);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateEntitlementFormValues>({
    resolver: zodResolver(createEntitlementSchema),
    defaultValues: {
      name: '',
      stable_key: '',
      entitlement_type: 'boolean',
      description: '',
    },
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    setValue('stable_key', val.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  };

  const onSubmit = async (data: CreateEntitlementFormValues) => {
    try {
      await mutation.mutateAsync({
        name: data.name,
        stable_key: data.stable_key,
        entitlement_type: data.entitlement_type,
        description: data.description || undefined,
      });
      reset();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md bg-slate-950 border-l border-slate-800 text-slate-100 p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-slate-800/80 bg-slate-900/40">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <ToggleLeft className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-base font-bold text-white">Add Feature Entitlement</SheetTitle>
                <SheetDescription className="text-xs text-slate-400">
                  Feature flag or capability granted in signed license payload
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form id="create-ent-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Entitlement Name *</label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. AI Assistant Integration"
                className="bg-slate-900/80 border-slate-800 text-xs text-slate-200"
              />
              {errors.name && <p className="text-[11px] text-rose-400">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Stable Key *</label>
              <Input
                {...register('stable_key')}
                placeholder="ai_assistant"
                className="bg-slate-900/80 border-slate-800 text-xs font-mono text-slate-200"
              />
              {errors.stable_key && <p className="text-[11px] text-rose-400">{errors.stable_key.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Type *</label>
              <select
                {...register('entitlement_type')}
                className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="boolean">Boolean Flag (Enabled / Disabled)</option>
                <option value="limit">Numeric Limit</option>
                <option value="tier">Tier Level</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Description</label>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Entitlement description..."
                className="w-full rounded-md bg-slate-900/80 border border-slate-800 p-2.5 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:ring-1 focus:ring-indigo-500"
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
            form="create-ent-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="bg-indigo-600 hover:bg-indigo-500 text-xs"
          >
            {mutation.isPending ? 'Saving...' : 'Add Entitlement'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
