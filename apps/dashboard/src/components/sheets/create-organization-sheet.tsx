import React from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCreateOrganizationMutation, useUpdateOrganizationMutation } from '@/lib/queries';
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
import { Label } from '@mulverse/ui/components/label';
import { Loader2 } from 'lucide-react';
import type { Organization } from '@mulverse/sdk';

interface Props {
  editOrganization?: Organization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  name: string;
  slug: string;
}

export const CreateOrganizationSheet: React.FC<Props> = ({ editOrganization, open, onOpenChange }) => {
  const createMutation = useCreateOrganizationMutation();
  const updateMutation = useUpdateOrganizationMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    values: editOrganization
      ? { name: editOrganization.name, slug: editOrganization.slug }
      : { name: '', slug: '' },
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editOrganization) {
      setValue('slug', val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (!data.name.trim() || !data.slug.trim()) {
      toast.error('Organization name and slug are required');
      return;
    }
    try {
      if (editOrganization) {
        await updateMutation.mutateAsync({
          id: editOrganization.id,
          body: { name: data.name.trim() },
        });
        toast.success('Organization updated successfully');
      } else {
        await createMutation.mutateAsync({
          name: data.name.trim(),
          slug: data.slug.trim(),
        });
        toast.success('Organization created successfully', {
          description: `Organization "${data.name}" has been registered.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create organization', {
        description: err?.message || 'Could not save organization.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editOrganization ? 'Edit Organization' : 'New Organization'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-org-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Organization Name *</Label>
              <Input
                {...register('name')}
                onChange={handleNameChange}
                required
                placeholder="e.g. Acme Corp"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Slug *</Label>
              <Input
                {...register('slug')}
                readOnly={!!editOrganization}
                required
                placeholder="acme-corp"
                className="h-8.5 text-xs font-mono"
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
            form="create-org-form"
            type="submit"
            disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {createMutation.isPending || updateMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              editOrganization ? 'Save Changes' : 'Create Organization'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
