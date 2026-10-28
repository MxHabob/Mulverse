import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createLimitSchema, type CreateLimitFormValues } from '@/lib/schemas';
import { useCreateLimitMutation } from '@/lib/queries';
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

interface Props {
  applicationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateLimitSheet: React.FC<Props> = ({ applicationId, open, onOpenChange }) => {
  const mutation = useCreateLimitMutation(applicationId);
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLimitFormValues>({
    resolver: zodResolver(createLimitSchema),
    defaultValues: { name: '', stable_key: '', description: '', unit: '' },
  });

  const onSubmit = async (data: CreateLimitFormValues) => {
    try {
      await mutation.mutateAsync({
        name: data.name,
        stable_key: data.stable_key,
        description: data.description || undefined,
        unit: data.unit || undefined,
      });
      toast.success('Usage limit added successfully');
      reset();
      onOpenChange(false);
    } catch (error: unknown) {
      toast.error('Failed to add usage limit', {
        description: error instanceof Error ? error.message : 'Could not save usage limit.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">Add Usage Limit</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id="create-limit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Limit Name *</Label>
              <Input {...register('name', {
                onChange: (event) => setValue(
                  'stable_key',
                  event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
                ),
              })} placeholder="e.g. Maximum students" className="h-8.5 text-xs" />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
              <Input {...register('stable_key')} placeholder="students.max" className="h-8.5 text-xs font-mono" />
              {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Unit</Label>
              <Input {...register('unit')} placeholder="students, GB, devices..." className="h-8.5 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea {...register('description')} rows={3} placeholder="What this limit measures..." className="text-xs" />
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="text-xs h-9">
            Cancel
          </Button>
          <Button
            form="create-limit-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {mutation.isPending ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving...</> : 'Add Limit'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
