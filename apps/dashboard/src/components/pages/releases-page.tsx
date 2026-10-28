import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Radio,
  UploadCloud,
  FileCode,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useApplicationsQuery,
  useChannelsQuery,
  useReleasesQuery,
  useArtifactsQuery,
  usePublishReleaseMutation,
  useWithdrawReleaseMutation,
  useAddArtifactMutation,
  useCreateChannelMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { useSearchFilter, useStatusFilter, useApplicationFilter } from '@/lib/filters';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { ListSkeleton, TableSkeleton } from '@/components/loading/data-skeletons';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { extractErrorMessage } from '@/lib/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import type { Release } from '@mulverse/sdk';

export const ReleasesPage: React.FC = () => {
  const { applicationId: scopedApplicationId } = useParams<{ applicationId: string }>();
  const { data: applications = [] } = useApplicationsQuery();
  const { selectedApplicationId, setSelectedApplicationId } = usePlatformStore();

  const [search, setSearch] = useSearchFilter('q', '');
  const [statusFilter, setStatusFilter] = useStatusFilter('status', 'all');
  const [applicationParam, setApplicationParam] = useApplicationFilter('applicationId', '');

  const currentApplicationId = scopedApplicationId || applicationParam || selectedApplicationId || applications[0]?.id || null;
  const { data: channels = [] } = useChannelsQuery(currentApplicationId);
  const { data: releases = [], isLoading: loadingReleases } = useReleasesQuery(currentApplicationId);

  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null);
  const [isArtifactFormOpen, setIsArtifactFormOpen] = useState(false);
  const [isChannelFormOpen, setIsChannelFormOpen] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelKey, setChannelKey] = useState('');
  const [channelDescription, setChannelDescription] = useState('');

  // New artifact form state
  const [artPlatform, setArtPlatform] = useState('windows');
  const [artArch, setArtArch] = useState('x86_64');
  const [artFileName, setArtFileName] = useState('');
  const [artSha, setArtSha] = useState('');

  const filteredReleases = releases.filter((rel) => {
    if (statusFilter !== 'all' && rel.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      rel.version.toLowerCase().includes(q) ||
      (rel.release_notes && rel.release_notes.toLowerCase().includes(q))
    );
  });

  const activeRelease =
    selectedRelease && releases.some((r) => r.id === selectedRelease.id)
      ? selectedRelease
      : filteredReleases[0] || releases[0] || null;

  const { data: artifacts = [], isLoading: loadingArtifacts } = useArtifactsQuery(activeRelease?.id);

  // Mutations
  const publishMutation = usePublishReleaseMutation(currentApplicationId || undefined);
  const withdrawMutation = useWithdrawReleaseMutation(currentApplicationId || undefined);
  const addArtifactMutation = useAddArtifactMutation(activeRelease?.id || '');
  const createChannelMutation = useCreateChannelMutation(currentApplicationId || '');

  const handlePublish = async (releaseId: string) => {
    toast.promise(publishMutation.mutateAsync(releaseId), {
      loading: 'Publishing...',
      success: `Release v${activeRelease?.version} published`,
      error: 'Failed to publish',
    });
  };

  const handleWithdraw = async (releaseId: string) => {
    toast.promise(withdrawMutation.mutateAsync(releaseId), {
      loading: 'Withdrawing...',
      success: 'Release withdrawn',
      error: 'Failed to withdraw',
    });
  };

  const handleAddArtifact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRelease || !artFileName || !artSha) return;

    try {
      await addArtifactMutation.mutateAsync({
        platform: artPlatform,
        architecture: artArch,
        file_name: artFileName,
        file_size_bytes: 52428800,
        checksum_sha256: artSha,
        storage_path: `s3://releases/${activeRelease.version}/${artFileName}`,
      });
      toast.success('Binary attached');
      setIsArtifactFormOpen(false);
      setArtFileName('');
      setArtSha('');
    } catch (err: any) {
      toast.error('Failed to attach binary', { description: err?.message });
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentApplicationId || !channelName.trim() || !channelKey.trim()) return;
    try {
      await createChannelMutation.mutateAsync({
        name: channelName.trim(),
        stable_key: channelKey.trim(),
        description: channelDescription.trim() || undefined,
      });
      toast.success('Release channel created');
      setIsChannelFormOpen(false);
      setChannelName('');
      setChannelKey('');
      setChannelDescription('');
    } catch (error: unknown) {
      toast.error('Failed to create release channel', {
        description: extractErrorMessage(error, 'Could not create release channel.'),
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* DataFilterBar */}
      <DataFilterBar
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter releases..."
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { label: 'All Statuses', value: 'all' },
          { label: 'Published', value: 'published' },
          { label: 'Draft', value: 'draft' },
          { label: 'Withdrawn', value: 'withdrawn' },
        ]}
        applicationFilter={scopedApplicationId ? undefined : currentApplicationId || ''}
        onApplicationChange={scopedApplicationId ? undefined : (id) => {
          setApplicationParam(id);
          setSelectedApplicationId(id || null);
        }}
        applicationOptions={scopedApplicationId ? [] : applications.map((p) => ({ label: p.name, value: p.id }))}
        totalCount={releases.length}
        filteredCount={filteredReleases.length}
        resourceName="releases"
      >
        <Button
          onClick={() => openSheet('create-release', { applicationId: currentApplicationId || undefined })}
          size="sm"
          className="h-8.5 gap-1.5 text-xs rounded-lg font-medium shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Draft Release</span>
        </Button>
        <Button
          onClick={() => setIsChannelFormOpen((open) => !open)}
          disabled={!currentApplicationId}
          variant="outline"
          size="sm"
          className="h-8.5 gap-1.5 text-xs rounded-lg shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Channel</span>
        </Button>
      </DataFilterBar>

      {isChannelFormOpen && (
        <Card className="bg-card border-border p-4 rounded-xl">
          <form onSubmit={handleCreateChannel} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <Input
              required
              placeholder="Channel name"
              value={channelName}
              onChange={(event) => {
                setChannelName(event.target.value);
                setChannelKey(event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
              }}
              className="h-8 text-xs"
            />
            <Input
              required
              placeholder="Stable key"
              value={channelKey}
              onChange={(event) => setChannelKey(event.target.value)}
              className="h-8 text-xs font-mono"
            />
            <Input
              placeholder="Description (optional)"
              value={channelDescription}
              onChange={(event) => setChannelDescription(event.target.value)}
              className="h-8 text-xs"
            />
            <div className="flex items-center justify-end gap-1.5">
              <Button type="button" onClick={() => setIsChannelFormOpen(false)} variant="ghost" size="sm" className="h-8 text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={createChannelMutation.isPending} size="sm" className="h-8 text-xs">
                {createChannelMutation.isPending ? 'Saving...' : 'Create Channel'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left: Releases List */}
        <div className="lg:col-span-5 space-y-2">
          {loadingReleases ? (
            <ListSkeleton rows={4} />
          ) : filteredReleases.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-2 rounded-xl">
              <p className="text-xs text-muted-foreground">No releases found.</p>
              <Button
                onClick={() => openSheet('create-release', { applicationId: currentApplicationId || undefined })}
                size="sm"
                className="text-xs h-7 rounded-lg"
              >
                Draft Release
              </Button>
            </Card>
          ) : (
            filteredReleases.map((rel) => {
              const isSelected = activeRelease?.id === rel.id;
              const channel = channels.find((c) => c.id === rel.channel_id);
              return (
                <div
                  key={rel.id}
                  onClick={() => setSelectedRelease(rel)}
                  className={`p-3 rounded-xl border cursor-pointer ${
                    isSelected
                      ? 'bg-card border-primary/50 text-foreground font-medium'
                      : 'bg-card/60 border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-foreground font-mono">v{rel.version}</span>
                    <Badge
                      variant={rel.status === 'published' ? 'outline' : 'secondary'}
                      className={`text-[10px] px-1.5 py-0 border font-mono uppercase ${
                        rel.status === 'published'
                          ? 'border-emerald-500/30 text-emerald-500'
                          : 'border-border text-muted-foreground'
                      }`}
                    >
                      {rel.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono mt-1 flex items-center justify-between">
                    <span>{channel?.stable_key || 'channel'}</span>
                    <span>{rel.id.slice(0, 8)}...</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Selected Release Details & Artifacts */}
        <div className="lg:col-span-7">
          {activeRelease ? (
            <Card className="bg-card border-border rounded-xl">
              <CardHeader className="border-b border-border p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground font-mono">
                      v{activeRelease.version}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] border font-mono uppercase ${
                        activeRelease.status === 'published'
                          ? 'border-emerald-500/30 text-emerald-500'
                          : 'border-border text-muted-foreground'
                      }`}
                    >
                      {activeRelease.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {activeRelease.status === 'draft' ? (
                      <Button
                        onClick={() => handlePublish(activeRelease.id)}
                        disabled={publishMutation.isPending}
                        size="sm"
                        className="h-7.5 gap-1 text-xs rounded-lg font-medium"
                      >
                        <Radio className="h-3 w-3" />
                        <span>Publish</span>
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleWithdraw(activeRelease.id)}
                        disabled={withdrawMutation.isPending}
                        variant="ghost"
                        size="sm"
                        className="h-7.5 gap-1 text-xs text-destructive hover:bg-destructive/10 rounded-lg"
                      >
                        <span>Withdraw</span>
                      </Button>
                    )}

                    <Button
                      onClick={() => setIsArtifactFormOpen(!isArtifactFormOpen)}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <UploadCloud className="h-3 w-3" />
                      <span>Attach</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {/* Attach Binary Form */}
                {isArtifactFormOpen && (
                  <form
                    onSubmit={handleAddArtifact}
                    className="p-3 rounded-xl bg-muted/30 border border-border space-y-2"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <Select
                        value={artPlatform}
                        onValueChange={(val) => setArtPlatform(val)}
                      >
                        <SelectTrigger className="h-8 text-xs bg-card border-border text-foreground rounded-lg">
                          <SelectValue placeholder="Platform" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="windows" className="text-xs">Windows</SelectItem>
                          <SelectItem value="macos" className="text-xs">macOS</SelectItem>
                          <SelectItem value="linux" className="text-xs">Linux</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={artArch}
                        onValueChange={(val) => setArtArch(val)}
                      >
                        <SelectTrigger className="h-8 text-xs bg-card border-border text-foreground rounded-lg">
                          <SelectValue placeholder="Architecture" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="x86_64" className="text-xs">x86_64</SelectItem>
                          <SelectItem value="aarch64" className="text-xs">aarch64</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Input
                      required
                      placeholder="File name (e.g. app.msi)"
                      value={artFileName}
                      onChange={(e) => setArtFileName(e.target.value)}
                      className="h-8 bg-card border-border text-xs font-mono rounded-lg"
                    />

                    <Input
                      required
                      placeholder="SHA-256 Checksum"
                      value={artSha}
                      onChange={(e) => setArtSha(e.target.value)}
                      className="h-8 bg-card border-border text-xs font-mono rounded-lg"
                    />

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        onClick={() => setIsArtifactFormOpen(false)}
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground h-7 rounded-lg"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={addArtifactMutation.isPending}
                        size="sm"
                        className="text-xs h-7 rounded-lg font-medium"
                      >
                        Attach
                      </Button>
                    </div>
                  </form>
                )}

                {/* Attached Artifacts List */}
                <div className="space-y-1.5">
                  {loadingArtifacts ? (
                    <TableSkeleton columns={4} rows={3} />
                  ) : artifacts.length === 0 ? (
                    <div className="py-4 text-center text-xs text-muted-foreground font-mono">
                      No binaries attached
                    </div>
                  ) : (
                    artifacts.map((art) => (
                      <div
                        key={art.id}
                        className="p-2.5 rounded-lg bg-muted/20 border border-border flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 font-mono">
                          <FileCode className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-semibold text-foreground">{art.file_name}</span>
                          <span className="text-[10px] text-muted-foreground">({art.platform}/{art.architecture})</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                          {art.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border p-8 text-center text-muted-foreground text-xs font-mono rounded-xl">
              Select a release to manage artifacts
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
