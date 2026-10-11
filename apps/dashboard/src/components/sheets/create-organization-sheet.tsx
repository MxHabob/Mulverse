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
import { extractErrorMessage } from '@/lib/api';

interface Props {
  editOrganization?: Organization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  name: string;
  slug: string;
  institution_type: string;
  name_ar: string;
  organization_size: string;
  educational_track: string;
  country_code: string;
  country_name: string;
  region_name: string;
  city: string;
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
      ? {
          name: editOrganization.name,
          slug: editOrganization.slug,
          institution_type: editOrganization.profile?.institution_type ?? '',
          name_ar: editOrganization.profile?.name_ar ?? '',
          organization_size: editOrganization.profile?.organization_size ?? '',
          educational_track: editOrganization.profile?.educational_track ?? '',
          country_code: editOrganization.profile?.country_code ?? '',
          country_name: editOrganization.profile?.country_name ?? '',
          region_name: editOrganization.profile?.region_name ?? '',
          city: editOrganization.profile?.city ?? '',
        }
      : {
          name: '',
          slug: '',
          institution_type: '',
          name_ar: '',
          organization_size: '',
          educational_track: '',
          country_code: '',
          country_name: '',
          region_name: '',
          city: '',
        },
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
      const profile = data.institution_type.trim()
        ? {
            institution_type: data.institution_type.trim(),
            name_ar: data.name_ar.trim() || undefined,
            organization_size: data.organization_size.trim() || undefined,
            educational_track: data.educational_track.trim() || undefined,
            country_code: data.country_code.trim() || undefined,
            country_name: data.country_name.trim() || undefined,
            region_name: data.region_name.trim() || undefined,
            city: data.city.trim() || undefined,
          }
        : undefined;

      if (editOrganization) {
        await updateMutation.mutateAsync({
          id: editOrganization.id,
          body: { name: data.name.trim(), slug: data.slug.trim(), profile },
        });
        toast.success('Organization updated successfully');
      } else {
        await createMutation.mutateAsync({
          name: data.name.trim(),
          slug: data.slug.trim(),
          profile,
        });
        toast.success('Organization created successfully', {
          description: `Organization "${data.name}" has been registered.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error('Failed to save organization', {
        description: extractErrorMessage(err, 'Could not save organization.'),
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
                required
                pattern="[a-zA-Z0-9-]+"
                maxLength={100}
                placeholder="acme-corp"
                className="h-8.5 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Institution Type</Label>
              <Input
                {...register('institution_type')}
                placeholder="e.g. school, university, company"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Arabic Name</Label>
                <Input {...register('name_ar')} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Organization Size</Label>
                <Input {...register('organization_size')} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Educational Track</Label>
                <Input {...register('educational_track')} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Country Code</Label>
                <Input {...register('country_code')} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Country</Label>
                <Input {...register('country_name')} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Region</Label>
                <Input {...register('region_name')} className="h-8.5 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">City</Label>
                <Input {...register('city')} className="h-8.5 text-xs" />
              </div>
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
                <span>{editOrganization ? 'Saving...' : 'Creating...'}</span>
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
