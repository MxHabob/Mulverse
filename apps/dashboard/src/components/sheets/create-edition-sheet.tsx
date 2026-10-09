import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createEditionSchema, type CreateEditionFormValues } from '@/lib/schemas';
import { useCreateEditionMutation, useUpdateEditionMutation } from '@/lib/queries';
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
import { Label } from '@mulverse/ui/components/label';
import { Loader2 } from 'lucide-react';
import type { ProductEdition } from '@mulverse/sdk';

interface Props {
  productId: string;
  editEdition?: ProductEdition;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateEditionSheet: React.FC<Props> = ({ productId, editEdition, open, onOpenChange }) => {
  const createMutation = useCreateEditionMutation(productId);
  const updateMutation = useUpdateEditionMutation(productId);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateEditionFormValues>({
    resolver: zodResolver(createEditionSchema),
    defaultValues: {
      name: '',
      stable_key: '',
      description: '',
      display_order: 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset(editEdition ? {
        name: editEdition.name,
        stable_key: editEdition.stable_key,
        description: editEdition.description || '',
        display_order: editEdition.display_order,
      } : {
        name: '',
        stable_key: '',
        description: '',
        display_order: 0,
      });
    }
  }, [editEdition, open, reset]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editEdition) {
      setValue('stable_key', val.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
    }
  };

  const onSubmit = async (data: CreateEditionFormValues) => {
    try {
      if (editEdition) {
        await updateMutation.mutateAsync({
          id: editEdition.id,
          body: {
            name: data.name,
            description: data.description || '',
            display_order: data.display_order,
          },
        });
        toast.success('Edition updated successfully');
      } else {
        await createMutation.mutateAsync({
          name: data.name,
          stable_key: data.stable_key,
          description: data.description || undefined,
          display_order: data.display_order,
        });
        toast.success('Edition added successfully', {
          description: `Edition "${data.name}" has been created for this product.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create edition', {
        description: err?.message || 'Could not save product edition.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editEdition ? 'Edit Edition' : 'Add Edition'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-edition-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Edition Name *</Label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Enterprise Edition"
                className="h-8.5 text-xs"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
              <Input
                {...register('stable_key')}
                readOnly={!!editEdition}
                placeholder="enterprise"
                className="h-8.5 text-xs font-mono"
              />
              {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Display Order</Label>
              <Input
                type="number"
                {...register('display_order', { valueAsNumber: true })}
                placeholder="1"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea
                {...register('description')}
                rows={3}
                placeholder="Edition features summary..."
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
            form="create-edition-form"
            type="submit"
            disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {createMutation.isPending || updateMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              editEdition ? 'Save Changes' : 'Add Edition'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
