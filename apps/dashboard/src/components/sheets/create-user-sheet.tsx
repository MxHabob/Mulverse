import React from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCreateUserMutation, useUpdateUserMutation } from '@/lib/queries';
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
import type { User } from '@mulverse/sdk';

interface Props {
  editUser?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  email: string;
  first_name: string;
  last_name: string;
  password?: string;
  timezone?: string;
}

export const CreateUserSheet: React.FC<Props> = ({ editUser, open, onOpenChange }) => {
  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateUserMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    values: editUser
      ? {
          email: editUser.email,
          first_name: editUser.first_name,
          last_name: editUser.last_name,
          password: '',
          timezone: editUser.timezone || 'UTC',
        }
      : { email: '', first_name: '', last_name: '', password: '', timezone: 'UTC' },
  });

  const onSubmit = async (data: FormValues) => {
    if (!data.email.trim() || !data.first_name.trim() || !data.last_name.trim()) {
      toast.error('Email, first name, and last name are required');
      return;
    }
    try {
      if (editUser) {
        await updateMutation.mutateAsync({
          id: editUser.id,
          body: {
            first_name: data.first_name.trim(),
            last_name: data.last_name.trim(),
            timezone: data.timezone?.trim() || 'UTC',
          },
        });
        toast.success('User account updated');
      } else {
        await createMutation.mutateAsync({
          email: data.email.trim(),
          first_name: data.first_name.trim(),
          last_name: data.last_name.trim(),
          password: data.password?.trim() || undefined,
          timezone: data.timezone?.trim() || 'UTC',
        });
        toast.success('User account created', {
          description: `Account for ${data.first_name} ${data.last_name} (${data.email}) created.`,
        });
      }
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to create user', {
        description: err?.message || 'Could not create user account.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">
            {editUser ? 'Edit User' : 'New User'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Email Address *</Label>
              <Input
                type="email"
                required
                {...register('email')}
                readOnly={!!editUser}
                placeholder="user@enterprise.com"
                className="h-8.5 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">First Name *</Label>
                <Input
                  required
                  {...register('first_name')}
                  placeholder="Jane"
                  className="h-8.5 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Last Name *</Label>
                <Input
                  required
                  {...register('last_name')}
                  placeholder="Doe"
                  className="h-8.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Initial Password (Optional)</Label>
              <Input
                type="password"
                {...register('password')}
                placeholder="••••••••••••"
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
            form="create-user-form"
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
              editUser ? 'Save Changes' : 'Create User'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
