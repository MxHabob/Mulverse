import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createProductSchema, type CreateProductFormValues } from '@/lib/schemas';
import { useCreateProductMutation, useUpdateProductMutation } from '@/lib/queries';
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
import { Textarea } from '@mulverse/ui/components/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import { Label } from '@mulverse/ui/components/label';
import { Loader2 } from 'lucide-react';
import type { Product } from '@mulverse/sdk';

interface Props {
  editProduct?: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateProductSheet: React.FC<Props> = ({ editProduct, open, onOpenChange }) => {
  const createProductMutation = useCreateProductMutation();
  const updateProductMutation = useUpdateProductMutation();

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

  const productType = watch('product_type');

  useEffect(() => {
    if (open) {
      reset(editProduct ? {
        name: editProduct.name,
        slug: editProduct.slug,
        stable_key: editProduct.stable_key,
        product_type: editProduct.product_type,
        description: editProduct.description || '',
      } : {
        name: '',
        slug: '',
        stable_key: '',
        product_type: 'desktop_application',
        description: '',
      });
    }
  }, [editProduct, open, reset]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editProduct) {
      const slug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      setValue('slug', slug);
      setValue('stable_key', slug.replace(/-/g, '_'));
    }
  };

  const onSubmit = async (data: CreateProductFormValues) => {
    try {
      if (editProduct) {
        await updateProductMutation.mutateAsync({
          id: editProduct.id,
          body: {
            name: data.name,
            product_type: data.product_type,
            description: data.description || null,
          },
        });
        toast.success('Product updated successfully');
      } else {
        await createProductMutation.mutateAsync({
          name: data.name,
          slug: data.slug,
          stable_key: data.stable_key,
          product_type: data.product_type,
          description: data.description || undefined,
        });
        toast.success('Product created successfully', {
          description: `Product "${data.name}" (${data.slug}) has been registered in the catalog.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create product', {
        description: err?.message || 'An unexpected error occurred while creating the product.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editProduct ? 'Edit Product' : 'New Product'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-product-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Product Name *</Label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Core Suite"
                className="h-8.5 text-xs"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Slug *</Label>
                <Input
                  {...register('slug')}
                  readOnly={!!editProduct}
                  placeholder="core-suite"
                  className="h-8.5 text-xs font-mono"
                />
                {errors.slug && <p className="text-[11px] text-destructive">{errors.slug.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
                <Input
                  {...register('stable_key')}
                  readOnly={!!editProduct}
                  placeholder="core_suite"
                  className="h-8.5 text-xs font-mono"
                />
                {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Runtime / Product Type *</Label>
              <Select
                value={productType}
                onValueChange={(val: any) => setValue('product_type', val)}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desktop_application" className="text-xs">
                    Desktop Application (Ed25519)
                  </SelectItem>
                  <SelectItem value="web_application" className="text-xs">
                    Web Application
                  </SelectItem>
                  <SelectItem value="saa_s" className="text-xs">
                    SaaS Platform
                  </SelectItem>
                  <SelectItem value="service" className="text-xs">
                    Backend Service / Node
                  </SelectItem>
                  <SelectItem value="api" className="text-xs">
                    API Service
                  </SelectItem>
                  <SelectItem value="library" className="text-xs">
                    SDK / Embedded Library
                  </SelectItem>
                </SelectContent>
              </Select>
              {errors.product_type && <p className="text-[11px] text-destructive">{errors.product_type.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea
                {...register('description')}
                rows={3}
                placeholder="Product description and purpose..."
                className="text-xs"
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
            form="create-product-form"
            type="submit"
            disabled={isSubmitting || createProductMutation.isPending || updateProductMutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {createProductMutation.isPending || updateProductMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              editProduct ? 'Save Changes' : 'Create Product'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
