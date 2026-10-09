import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createPlanSchema, type CreatePlanFormValues } from '@/lib/schemas';
import { useCreatePlanMutation, useEditionsQuery, useUpdatePlanMutation } from '@/lib/queries';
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
import type { ProductPlan } from '@mulverse/sdk';

interface Props {
  productId: string;
  editPlan?: ProductPlan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreatePlanSheet: React.FC<Props> = ({ productId, editPlan, open, onOpenChange }) => {
  const { data: editions = [] } = useEditionsQuery(productId);
  const createMutation = useCreatePlanMutation(productId);
  const updateMutation = useUpdatePlanMutation(productId);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreatePlanFormValues>({
    resolver: zodResolver(createPlanSchema),
    defaultValues: {
      edition_id: editions[0]?.id || '',
      name: '',
      stable_key: '',
      description: '',
      display_order: 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset(editPlan ? {
        edition_id: editPlan.edition_id,
        name: editPlan.name,
        stable_key: editPlan.stable_key,
        description: editPlan.description || '',
        display_order: editPlan.display_order,
      } : {
        edition_id: editions[0]?.id || '',
        name: '',
        stable_key: '',
        description: '',
        display_order: 0,
      });
    }
  }, [editPlan, editions, open, reset]);

  const editionId = watch('edition_id');

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editPlan) {
      setValue('stable_key', val.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
    }
  };

  const onSubmit = async (data: CreatePlanFormValues) => {
    try {
      if (editPlan) {
        await updateMutation.mutateAsync({
          id: editPlan.id,
          body: {
            name: data.name,
            description: data.description || '',
            display_order: data.display_order,
          },
        });
        toast.success('Plan updated successfully');
      } else {
        await createMutation.mutateAsync({
          edition_id: data.edition_id,
          name: data.name,
          stable_key: data.stable_key,
          description: data.description || undefined,
          display_order: data.display_order,
        });
        toast.success('Plan added successfully', {
          description: `Plan "${data.name}" has been created.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create plan', {
        description: err?.message || 'Could not save product plan.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editPlan ? 'Edit Plan' : 'Add Plan'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-plan-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Target Edition *</Label>
              <Select
                value={editionId}
                onValueChange={(val) => setValue('edition_id', val)}
                disabled={!!editPlan}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder="Select an edition..." />
                </SelectTrigger>
                <SelectContent>
                  {editions.map((ed) => (
                    <SelectItem key={ed.id} value={ed.id} className="text-xs">
                      {ed.name} <span className="text-muted-foreground font-mono">({ed.stable_key})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.edition_id && <p className="text-[11px] text-destructive">{errors.edition_id.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Plan Name *</Label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Enterprise Annual"
                className="h-8.5 text-xs"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
              <Input
                {...register('stable_key')}
                readOnly={!!editPlan}
                placeholder="enterprise_annual"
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
                placeholder="Plan pricing and terms details..."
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
            form="create-plan-form"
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
              editPlan ? 'Save Changes' : 'Add Plan'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
