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
import { Box } from 'lucide-react';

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
      <SheetContent side="right" className="w-full sm:max-w-md bg-background border-l border-border text-foreground p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-border bg-card">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <Box className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-sm font-bold text-foreground">New Product</SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Register a licensed application model or service
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form id="create-product-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Product Name *</label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Core Suite"
                className="bg-muted/40 border-border text-xs text-foreground"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Slug *</label>
                <Input
                  {...register('slug')}
                  placeholder="core-suite"
                  className="bg-muted/40 border-border text-xs font-mono text-foreground"
                />
                {errors.slug && <p className="text-[11px] text-destructive">{errors.slug.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Stable Key *</label>
                <Input
                  {...register('stable_key')}
                  placeholder="core_suite"
                  className="bg-muted/40 border-border text-xs font-mono text-foreground"
                />
                {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Runtime Type *</label>
              <select
                {...register('product_type')}
                className="w-full h-8.5 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
              >
                <option value="desktop_application" className="bg-popover text-popover-foreground">Desktop Application (Offline-First / Ed25519)</option>
                <option value="web_application" className="bg-popover text-popover-foreground">Web Application</option>
                <option value="saa_s" className="bg-popover text-popover-foreground">SaaS Platform</option>
                <option value="service" className="bg-popover text-popover-foreground">Backend Microservice / Node</option>
                <option value="api" className="bg-popover text-popover-foreground">API Service</option>
                <option value="library" className="bg-popover text-popover-foreground">SDK / Embedded Library</option>
              </select>
              {errors.product_type && <p className="text-[11px] text-destructive">{errors.product_type.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Description</label>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Product description and purpose..."
                className="w-full rounded-md bg-muted/40 border border-border p-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none"
              />
            </div>
          </form>
        </div>

        <SheetFooter className="p-4 border-t border-border bg-card flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>
          <Button
            form="create-product-form"
            type="submit"
            disabled={isSubmitting || createProductMutation.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
          >
            {createProductMutation.isPending ? 'Creating...' : 'Create Product'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
