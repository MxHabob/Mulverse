import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createReleaseSchema, type CreateReleaseFormValues } from '@/lib/schemas';
import { useCreateReleaseMutation, useChannelsQuery } from '@/lib/queries';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@mulverse/ui/components/sheet';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { GitBranch } from 'lucide-react';

interface Props {
  productId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateReleaseSheet: React.FC<Props> = ({ productId, open, onOpenChange }) => {
  const { data: channels = [] } = useChannelsQuery(productId);
  const mutation = useCreateReleaseMutation(productId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateReleaseFormValues>({
    resolver: zodResolver(createReleaseSchema),
    defaultValues: {
      channel_id: channels[0]?.id || '',
      version: '1.0.0',
      release_notes: '',
      min_upgrade_version: '',
    },
  });

  const onSubmit = async (data: CreateReleaseFormValues) => {
    try {
      await mutation.mutateAsync({
        channel_id: data.channel_id,
        version: data.version,
        release_notes: data.release_notes || undefined,
        min_upgrade_version: data.min_upgrade_version || undefined,
      });
      reset();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md bg-background border-l border-border text-foreground p-0 flex flex-col justify-between">
        <div>
          <SheetHeader className="p-6 border-b border-border bg-card">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <GitBranch className="h-4 w-4" />
              </div>
              <div>
                <SheetTitle className="text-sm font-bold text-foreground">Draft New Release</SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Target a distribution channel with a semver version
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form id="create-release-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Release Channel *</label>
              <select
                {...register('channel_id')}
                className="w-full h-8.5 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
              >
                <option value="">Select a channel...</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id} className="bg-popover text-popover-foreground">
                    {ch.name} ({ch.stable_key})
                  </option>
                ))}
              </select>
              {errors.channel_id && <p className="text-[11px] text-destructive">{errors.channel_id.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Semver Version *</label>
              <Input
                {...register('version')}
                placeholder="1.0.0"
                className="bg-muted/40 border-border text-xs font-mono text-foreground"
              />
              {errors.version && <p className="text-[11px] text-destructive">{errors.version.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Minimum Upgrade Version (Optional)</label>
              <Input
                {...register('min_upgrade_version')}
                placeholder="0.9.0"
                className="bg-muted/40 border-border text-xs font-mono text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Release Notes / Changelog</label>
              <textarea
                {...register('release_notes')}
                rows={4}
                placeholder="List features, bug fixes, breaking changes..."
                className="w-full rounded-md bg-muted/40 border border-border p-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none font-mono"
              />
            </div>
          </form>
        </div>

        <SheetFooter className="p-4 border-t border-border bg-card flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>
          <Button
            form="create-release-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
          >
            {mutation.isPending ? 'Drafting...' : 'Create Release'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
