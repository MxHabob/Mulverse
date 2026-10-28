import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createApplicationSchema, type CreateApplicationFormValues } from '@/lib/schemas';
import { useCreateApplicationMutation, useUpdateApplicationMutation } from '@/lib/queries';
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
import type { Application } from '@mulverse/sdk';

interface Props {
  editApplication?: Application;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateApplicationSheet: React.FC<Props> = ({ editApplication, open, onOpenChange }) => {
  const createApplicationMutation = useCreateApplicationMutation();
  const updateApplicationMutation = useUpdateApplicationMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateApplicationFormValues>({
    resolver: zodResolver(createApplicationSchema),
    values: editApplication ? {
      name: editApplication.name,
      slug: editApplication.slug,
      stable_key: editApplication.stable_key,
      application_type: editApplication.application_type,
      description: editApplication.description || '',
    } : {
      name: '',
      slug: '',
      stable_key: '',
      application_type: 'desktop_application',
      description: '',
    },
  });

  const applicationType = watch('application_type');

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue('name', val);
    if (!editApplication) {
      const slug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      setValue('slug', slug);
      setValue('stable_key', slug.replace(/-/g, '_'));
    }
  };

  const onSubmit = async (data: CreateApplicationFormValues) => {
    try {
      if (editApplication) {
        await updateApplicationMutation.mutateAsync({
          id: editApplication.id,
          body: {
            name: data.name,
            application_type: data.application_type,
            description: data.description || null,
          },
        });
        toast.success('Application updated successfully');
      } else {
        await createApplicationMutation.mutateAsync({
          name: data.name,
          slug: data.slug,
          stable_key: data.stable_key,
          application_type: data.application_type,
          description: data.description || undefined,
        });
        toast.success('Application created successfully', {
          description: `Application "${data.name}" (${data.slug}) has been registered in the catalog.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create application', {
        description: err?.message || 'An unexpected error occurred while creating the application.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editApplication ? 'Edit Application' : 'New Application'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-application-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Application Name *</Label>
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
                  readOnly={!!editApplication}
                  placeholder="core-suite"
                  className="h-8.5 text-xs font-mono"
                />
                {errors.slug && <p className="text-[11px] text-destructive">{errors.slug.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Stable Key *</Label>
                <Input
                  {...register('stable_key')}
                  readOnly={!!editApplication}
                  placeholder="core_suite"
                  className="h-8.5 text-xs font-mono"
                />
                {errors.stable_key && <p className="text-[11px] text-destructive">{errors.stable_key.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Runtime / Application Type *</Label>
              <Select
                value={applicationType}
                onValueChange={(val: any) => setValue('application_type', val)}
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
              {errors.application_type && <p className="text-[11px] text-destructive">{errors.application_type.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Description</Label>
              <Textarea
                {...register('description')}
                rows={3}
                placeholder="Application description and purpose..."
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
            form="create-application-form"
            type="submit"
            disabled={isSubmitting || createApplicationMutation.isPending || updateApplicationMutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {createApplicationMutation.isPending || updateApplicationMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              editApplication ? 'Save Changes' : 'Create Application'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
