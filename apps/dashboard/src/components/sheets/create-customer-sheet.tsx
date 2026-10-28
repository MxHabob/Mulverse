import React from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCreateCustomerMutation, useUpdateCustomerMutation } from '@/lib/queries';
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
import type { Customer } from '@mulverse/sdk';
import { extractErrorMessage } from '@/lib/api';

interface Props {
  editCustomer?: Customer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  name: string;
  slug: string;
  institution_type: string;
  name_ar: string;
  customer_size: string;
  educational_track: string;
  country_code: string;
  country_name: string;
  region_name: string;
  city: string;
  latitude: string;
  longitude: string;
}

export const CreateCustomerSheet: React.FC<Props> = ({ editCustomer, open, onOpenChange }) => {
  const createMutation = useCreateCustomerMutation();
  const updateMutation = useUpdateCustomerMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    values: editCustomer
      ? {
          name: editCustomer.name,
          slug: editCustomer.slug,
          institution_type: editCustomer.profile?.institution_type ?? '',
          name_ar: editCustomer.profile?.name_ar ?? '',
          customer_size: editCustomer.profile?.customer_size ?? '',
          educational_track: editCustomer.profile?.educational_track ?? '',
          country_code: editCustomer.profile?.country_code ?? '',
          country_name: editCustomer.profile?.country_name ?? '',
          region_name: editCustomer.profile?.region_name ?? '',
          city: editCustomer.profile?.city ?? '',
          latitude: editCustomer.profile?.latitude?.toString() ?? '',
          longitude: editCustomer.profile?.longitude?.toString() ?? '',
        }
      : {
          name: '',
          slug: '',
          institution_type: '',
          name_ar: '',
          customer_size: '',
          educational_track: '',
          country_code: '',
          country_name: '',
          region_name: '',
          city: '',
          latitude: '',
          longitude: '',
        },
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editCustomer) {
      setValue('slug', val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (!data.name.trim() || !data.slug.trim()) {
      toast.error('Customer name and slug are required');
      return;
    }
    try {
      const hasLatitude = data.latitude.trim() !== '';
      const hasLongitude = data.longitude.trim() !== '';
      if (hasLatitude !== hasLongitude) {
        toast.error('Enter both latitude and longitude, or leave both blank');
        return;
      }
      const latitude = hasLatitude ? Number(data.latitude) : undefined;
      const longitude = hasLongitude ? Number(data.longitude) : undefined;
      if (
        (latitude !== undefined && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
        (longitude !== undefined && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
      ) {
        toast.error('Enter valid coordinates (latitude -90 to 90, longitude -180 to 180)');
        return;
      }
      const profile = data.institution_type.trim()
        ? {
            institution_type: data.institution_type.trim(),
            name_ar: data.name_ar.trim() || undefined,
            customer_size: data.customer_size.trim() || undefined,
            educational_track: data.educational_track.trim() || undefined,
            country_code: data.country_code.trim() || undefined,
            country_name: data.country_name.trim() || undefined,
            region_name: data.region_name.trim() || undefined,
            city: data.city.trim() || undefined,
            latitude,
            longitude,
          }
        : undefined;

      if (editCustomer) {
        await updateMutation.mutateAsync({
          id: editCustomer.id,
          body: { name: data.name.trim(), slug: data.slug.trim(), profile },
        });
        toast.success('Customer updated successfully');
      } else {
        await createMutation.mutateAsync({
          name: data.name.trim(),
          slug: data.slug.trim(),
          profile,
        });
        toast.success('Customer created successfully', {
          description: `Customer "${data.name}" has been registered.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error('Failed to save customer', {
        description: extractErrorMessage(err, 'Could not save customer.'),
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editCustomer ? 'Edit Customer' : 'New Customer'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-org-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Customer Name *</Label>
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
                <Label className="text-xs font-medium text-foreground">Customer Size</Label>
                <Input {...register('customer_size')} className="h-8.5 text-xs" />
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
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Latitude (optional)</Label>
                <Input
                  {...register('latitude')}
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  className="h-8.5 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Longitude (optional)</Label>
                <Input
                  {...register('longitude')}
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  className="h-8.5 text-xs"
                />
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
                <span>{editCustomer ? 'Saving...' : 'Creating...'}</span>
              </>
            ) : (
              editCustomer ? 'Save Changes' : 'Create Customer'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
