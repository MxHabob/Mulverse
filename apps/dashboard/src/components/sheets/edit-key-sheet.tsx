import React, { useState } from 'react';
import { toast } from 'sonner';
import type { ProductKey } from '@mulverse/sdk';
import { useOrganizationsQuery, useUpdateKeyMutation } from '@/lib/queries';
import { extractErrorMessage } from '@/lib/api';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@mulverse/ui/components/sheet';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Label } from '@mulverse/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';

interface Props {
  productKey?: ProductKey;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const toDateTimeLocal = (date?: string | null) => {
  if (!date) return '';
  const value = new Date(date);
  const offset = value.getTimezoneOffset();
  return new Date(value.getTime() - offset * 60_000).toISOString().slice(0, 16);
};

export const EditKeySheet: React.FC<Props> = ({ productKey, open, onOpenChange }) => {
  const { data: organizations = [] } = useOrganizationsQuery();
  const updateMutation = useUpdateKeyMutation();
  const [organizationId, setOrganizationId] = useState(productKey?.issued_to_organization_id ?? 'none');
  const [expiresAt, setExpiresAt] = useState(toDateTimeLocal(productKey?.expires_at));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!productKey) return;

    try {
      await updateMutation.mutateAsync({
        id: productKey.id,
        body: {
          issued_to_organization_id: organizationId === 'none' ? null : organizationId,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        },
      });
      toast.success('Key updated');
      onOpenChange(false);
    } catch (error: unknown) {
      toast.error('Failed to update key', { description: extractErrorMessage(error) });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold">Edit Product Key</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id="edit-key-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="key-organization">Organization</Label>
              <Select value={organizationId} onValueChange={setOrganizationId}>
                <SelectTrigger id="key-organization">
                  <SelectValue placeholder="Choose an organization" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {organizations
                    .filter((organization) =>
                      organization.status === 'active' || organization.id === productKey?.issued_to_organization_id,
                    )
                    .map((organization) => (
                      <SelectItem key={organization.id} value={organization.id}>
                        {organization.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="key-expires-at">Expiration date</Label>
              <Input
                id="key-expires-at"
                type="datetime-local"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">Leave empty for no expiration.</p>
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="edit-key-form" disabled={updateMutation.isPending || !productKey}>
            {updateMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
