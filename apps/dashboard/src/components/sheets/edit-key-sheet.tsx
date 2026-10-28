import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { ApplicationKey } from '@mulverse/sdk';
import { useCustomersQuery, useUpdateApplicationKeyMutation } from '@/lib/queries';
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

interface Props {
  applicationKey?: ApplicationKey;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const toDateTimeLocal = (date?: string | null) => {
  if (!date) return '';
  const value = new Date(date);
  const offset = value.getTimezoneOffset();
  return new Date(value.getTime() - offset * 60_000).toISOString().slice(0, 16);
};

export const EditKeySheet: React.FC<Props> = ({ applicationKey, open, onOpenChange }) => {
  const { data: customers = [] } = useCustomersQuery();
  const updateMutation = useUpdateApplicationKeyMutation();
  const [expiresAt, setExpiresAt] = useState(toDateTimeLocal(applicationKey?.expires_at));

  useEffect(() => {
    if (open) setExpiresAt(toDateTimeLocal(applicationKey?.expires_at));
  }, [open, applicationKey?.id, applicationKey?.expires_at]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!applicationKey) return;
    if (applicationKey.expires_at && !expiresAt) {
      toast.error('An existing claim-window expiration cannot be removed after issuance.');
      return;
    }
    if (expiresAt && Number.isNaN(new Date(expiresAt).getTime())) {
      toast.error('Enter a valid expiration date.');
      return;
    }
    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      toast.error('Expiration must be in the future.');
      return;
    }

    try {
      await updateMutation.mutateAsync({
        id: applicationKey.id,
        body: {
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
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && updateMutation.isPending) return;
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold">Edit Application Key</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id="edit-key-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Key type and customer</Label>
              <div className="rounded-lg border border-border bg-muted/20 p-3 text-sm">
                <div className="font-medium">
                  {applicationKey?.key_type === 'redeemable'
                    ? 'Reseller / retail redemption key'
                    : 'Customer-bound key'}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {applicationKey?.issued_to_customer_id
                    ? customers.find((customer) => customer.id === applicationKey.issued_to_customer_id)?.name
                      ?? `Customer ${applicationKey.issued_to_customer_id.slice(0, 8)}`
                    : 'Unclaimed'}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                The key type and customer binding are fixed once issued; use a new key if the assignment is wrong.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="key-expires-at">Expiration date</Label>
              <Input
                id="key-expires-at"
                type="datetime-local"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for no expiration. An existing expiration cannot be removed after issuance.
              </p>
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => !updateMutation.isPending && onOpenChange(false)}
            disabled={updateMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-key-form"
            disabled={updateMutation.isPending || !applicationKey || Boolean(applicationKey.expires_at && !expiresAt)}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
