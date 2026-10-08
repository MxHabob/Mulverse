import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createProductSchema, type CreateProductFormValues } from '@/lib/schemas';
import { useCreateProductMutation } from '@/lib/queries';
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
import { Box, Sparkles } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateProductSheet: React.FC<Props> = ({ open, onOpenChange }) => {
  const createProductMutation = useCreateProductMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProductFormValues>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: '',
      slug: '',
      stable_key: '',
      product_type: 'desktop_application',
      description: '',
    },
  });

  // Auto slug generation helper
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    const slug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    setValue('slug', slug);
    setValue('stable_key', slug.replace(/-/g, '_'));
  };

  const onSubmit = async (data: CreateProductFormValues) => {
    try {
      await createProductMutation.mutateAsync({
        name: data.name,
        slug: data.slug,
        stable_key: data.stable_key,
        product_type: data.product_type,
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
      <SheetContent side="right" className="w-full sm:max-w-lg bg-slate-950 border-l border-slate-800 text-slate-100 p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-slate-800/80 bg-slate-900/40">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Box className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-base font-bold text-white">Create New Product</SheetTitle>
                <SheetDescription className="text-xs text-slate-400">
                  Register a licensed application, desktop software, or microservice
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form id="create-product-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Product Name *</label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Orbis Education Core"
                className="bg-slate-900/80 border-slate-800 text-xs text-slate-200"
              />
              {errors.name && <p className="text-[11px] text-rose-400">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">URL Slug *</label>
                <Input
                  {...register('slug')}
                  placeholder="orbis-core"
                  className="bg-slate-900/80 border-slate-800 text-xs font-mono text-slate-200"
                />
                {errors.slug && <p className="text-[11px] text-rose-400">{errors.slug.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Stable Key *</label>
                <Input
                  {...register('stable_key')}
                  placeholder="orbis_core"
                  className="bg-slate-900/80 border-slate-800 text-xs font-mono text-slate-200"
                />
                {errors.stable_key && <p className="text-[11px] text-rose-400">{errors.stable_key.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Product Runtime Type *</label>
              <select
                {...register('product_type')}
                className="w-full h-9 rounded-md bg-slate-900/80 border border-slate-800 px-3 text-xs text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="desktop_application">Desktop Application (Offline-First / Ed25519)</option>
                <option value="web_application">Web Application</option>
                <option value="saa_s">SaaS Platform</option>
                <option value="service">Backend Microservice / Agent Engine</option>
                <option value="api">API Service</option>
                <option value="library">SDK / Embedded Library</option>
              </select>
              {errors.product_type && <p className="text-[11px] text-rose-400">{errors.product_type.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Description</label>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Product description and purpose..."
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
            form="create-product-form"
            type="submit"
            disabled={isSubmitting || createProductMutation.isPending}
            className="bg-indigo-600 hover:bg-indigo-500 text-xs shadow-lg shadow-indigo-500/20"
          >
            {createProductMutation.isPending ? (
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 animate-spin" />
                <span>Creating...</span>
              </span>
            ) : (
              'Create Product'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
