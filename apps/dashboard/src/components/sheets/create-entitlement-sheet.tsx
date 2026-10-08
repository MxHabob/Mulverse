import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createEntitlementSchema, type CreateEntitlementFormValues } from '@/lib/schemas';
import { useCreateEntitlementMutation } from '@/lib/queries';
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
    watch,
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

  const entType = watch('entitlement_type');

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
      toast.success('Entitlement added successfully', {
        description: `Feature capability "${data.name}" (${data.stable_key}) has been registered.`,
      });
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to add entitlement', {
        description: err?.message || 'Could not save entitlement.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">Add Entitlement</SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-ent-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Entitlement Name *</Label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                placeholder="e.g. Offline Vault Sync"
                className="h-8.5 text-xs"
              />
              {errors.name && <p className="text-[11px] text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
              <Input
                {...register('stable_key')}
                placeholder="offline_vault_sync"
                className="h-8.5 text-xs font-mono"
              />
              {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Type *</Label>
              <Select
                value={entType}
                onValueChange={(val: any) => setValue('entitlement_type', val)}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="boolean" className="text-xs">Boolean Flag</SelectItem>
                  <SelectItem value="limit" className="text-xs">Numeric Quota / Limit</SelectItem>
                  <SelectItem value="tier" className="text-xs">Tier Level</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea
                {...register('description')}
                rows={3}
                placeholder="Entitlement description..."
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
            form="create-ent-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              'Add Entitlement'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
