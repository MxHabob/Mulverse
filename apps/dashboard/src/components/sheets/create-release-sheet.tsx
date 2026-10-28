import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createReleaseSchema, type CreateReleaseFormValues } from '@/lib/schemas';
import { useCreateReleaseMutation, useChannelsQuery } from '@/lib/queries';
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
  applicationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateReleaseSheet: React.FC<Props> = ({ applicationId, open, onOpenChange }) => {
  const { data: channels = [] } = useChannelsQuery(applicationId);
  const mutation = useCreateReleaseMutation(applicationId);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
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

  const channelId = watch('channel_id');

  const onSubmit = async (data: CreateReleaseFormValues) => {
    try {
      await mutation.mutateAsync({
        channel_id: data.channel_id,
        version: data.version,
        release_notes: data.release_notes || undefined,
        min_upgrade_version: data.min_upgrade_version || undefined,
      });
      toast.success('Release drafted successfully', {
        description: `Version v${data.version} has been created in draft state.`,
      });
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast.error('Failed to draft release', {
        description: err?.message || 'Could not draft new release.',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" variant="floating" className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col justify-between">
        <SheetHeader>
          <SheetTitle className="text-sm font-semibold text-foreground">Draft Release</SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form id="create-release-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Release Channel *</Label>
              <Select
                value={channelId}
                onValueChange={(val) => setValue('channel_id', val)}
              >
                <SelectTrigger className="w-full h-8.5 text-xs bg-card/60 border-border text-foreground rounded-lg">
                  <SelectValue placeholder="Select a channel..." />
                </SelectTrigger>
                <SelectContent>
                  {channels.map((ch) => (
                    <SelectItem key={ch.id} value={ch.id} className="text-xs">
                      {ch.name} <span className="text-muted-foreground font-mono">({ch.stable_key})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.channel_id && <p className="text-[11px] text-destructive">{errors.channel_id.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Semver Version *</Label>
              <Input
                {...register('version')}
                placeholder="1.0.0"
                className="h-8.5 text-xs font-mono"
              />
              {errors.version && <p className="text-[11px] text-destructive">{errors.version.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Minimum Upgrade Version (Optional)</Label>
              <Input
                {...register('min_upgrade_version')}
                placeholder="0.9.0"
                className="h-8.5 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Release Notes / Changelog</Label>
              <Textarea
                {...register('release_notes')}
                rows={3}
                placeholder="List features, patches..."
                className="text-xs font-mono"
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
            form="create-release-form"
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="text-xs h-9 gap-1.5 font-medium"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Drafting...</span>
              </>
            ) : (
              'Create Release'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
