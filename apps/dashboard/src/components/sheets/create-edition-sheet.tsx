import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createEditionSchema, type CreateEditionFormValues } from '@/lib/schemas';
import { useCreateEditionMutation } from '@/lib/queries';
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
import { Layers } from 'lucide-react';

interface Props {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateEditionSheet: React.FC<Props> = ({ productId, open, onOpenChange }) => {
  const mutation = useCreateEditionMutation(productId);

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

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    setValue('stable_key', val.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  };

  const onSubmit = async (data: CreateEditionFormValues) => {
    try {
      await mutation.mutateAsync({
        name: data.name,
        stable_key: data.stable_key,
        description: data.description || undefined,
        display_order: data.display_order,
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
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-sm font-bold text-foreground">Add Product Edition</SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Define a commercial tier (e.g. Standard, Professional, Enterprise)
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form id="create-edition-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Edition Name *</label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Enterprise Edition"
                className="bg-muted/40 border-border text-xs text-foreground"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Stable Key *</label>
              <Input
                {...register('stable_key')}
                placeholder="enterprise"
                className="bg-muted/40 border-border text-xs font-mono text-foreground"
              />
              {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Display Order</label>
              <Input
                type="number"
                {...register('display_order', { valueAsNumber: true })}
                placeholder="1"
                className="bg-muted/40 border-border text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Description</label>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Edition features summary..."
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
            form="create-edition-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
          >
            {mutation.isPending ? 'Saving...' : 'Add Edition'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
