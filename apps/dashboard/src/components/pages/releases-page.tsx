import React, { useState } from 'react';
import {
  GitBranch,
  Plus,
  Radio,
  UploadCloud,
  FileCode,
} from 'lucide-react';
import {
  useProductsQuery,
  useChannelsQuery,
  useReleasesQuery,
  useArtifactsQuery,
  usePublishReleaseMutation,
  useWithdrawReleaseMutation,
  useAddArtifactMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { CreateReleaseSheet } from '@/components/sheets/create-release-sheet';
import type { Release } from '@mulverse/sdk';

export const ReleasesPage: React.FC = () => {
  const { data: products = [] } = useProductsQuery();
  const { selectedProductId, setSelectedProductId } = usePlatformStore();

  const currentProductId = selectedProductId || products[0]?.id || null;
  const { data: channels = [] } = useChannelsQuery(currentProductId);
  const { data: releases = [], isLoading: loadingReleases } = useReleasesQuery(currentProductId);

  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null);
  const activeRelease = selectedRelease || releases[0] || null;

  // Artifacts query for active release
  const { data: artifacts = [], isLoading: loadingArtifacts } = useArtifactsQuery(activeRelease?.id);

  // Sheet state
  const [isReleaseSheetOpen, setIsReleaseSheetOpen] = useState(false);
  const [isArtifactFormOpen, setIsArtifactFormOpen] = useState(false);

  // New artifact form state
  const [artPlatform, setArtPlatform] = useState('windows');
  const [artArch, setArtArch] = useState('x86_64');
  const [artFileName, setArtFileName] = useState('');
  const [artSha, setArtSha] = useState('');
  const [artStoragePath, setArtStoragePath] = useState('');

  // Mutations
  const publishMutation = usePublishReleaseMutation(currentProductId || undefined);
  const withdrawMutation = useWithdrawReleaseMutation(currentProductId || undefined);
  const addArtifactMutation = useAddArtifactMutation(activeRelease?.id || '');

  const handlePublish = async (releaseId: string) => {
    await publishMutation.mutateAsync(releaseId);
  };

  const handleWithdraw = async (releaseId: string) => {
    await withdrawMutation.mutateAsync(releaseId);
  };

  const handleAddArtifact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRelease || !artFileName || !artSha) return;

    await addArtifactMutation.mutateAsync({
      platform: artPlatform,
      architecture: artArch,
      file_name: artFileName,
      file_size_bytes: 52428800,
      checksum_sha256: artSha,
      storage_path: artStoragePath || `s3://releases/${activeRelease.version}/${artFileName}`,
    });

    setIsArtifactFormOpen(false);
    setArtFileName('');
    setArtSha('');
    setArtStoragePath('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-muted-foreground" />
            <span>Releases & Distribution</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Publish semver updates across distribution channels with cryptographic signing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <select
              value={currentProductId || ''}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="h-8 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id} className="bg-popover text-popover-foreground">
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <Button
            onClick={() => setIsReleaseSheetOpen(true)}
            size="sm"
            className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Draft Release</span>
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Releases List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Releases ({releases.length})
            </span>
          </div>

          {loadingReleases ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">Loading releases...</div>
          ) : releases.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-3">
              <GitBranch className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-xs text-muted-foreground">No releases created yet for this product.</p>
              <Button
                onClick={() => setIsReleaseSheetOpen(true)}
                size="sm"
                className="text-xs h-8"
              >
                Draft First Release
              </Button>
            </Card>
          ) : (
            <div className="space-y-2">
              {releases.map((rel) => {
                const isSelected = activeRelease?.id === rel.id;
                const channel = channels.find((c) => c.id === rel.channel_id);
                return (
                  <div
                    key={rel.id}
                    onClick={() => setSelectedRelease(rel)}
                    className={`p-3.5 rounded-md border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-muted border-foreground/30 text-foreground font-medium'
                        : 'bg-card border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground font-mono">v{rel.version}</span>
                        {channel && (
                          <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-mono">
                            {channel.stable_key}
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-border font-mono text-muted-foreground"
                      >
                        {rel.status.toUpperCase()}
                      </Badge>
                    </div>

                    {rel.release_notes && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{rel.release_notes}</p>
                    )}

                    <div className="text-[10px] text-muted-foreground font-mono mt-1.5 truncate">
                      ID: {rel.id}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Release Details & Artifacts */}
        <div className="lg:col-span-7">
          {activeRelease ? (
            <Card className="bg-card border-border space-y-4">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-foreground font-mono">
                        Release v{activeRelease.version}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className="text-xs border-border font-mono text-muted-foreground"
                      >
                        {activeRelease.status.toUpperCase()}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-muted-foreground mt-1 font-mono">
                      Release ID: {activeRelease.id}
                    </CardDescription>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {activeRelease.status === 'draft' ? (
                      <Button
                        onClick={() => handlePublish(activeRelease.id)}
                        disabled={publishMutation.isPending}
                        size="sm"
                        className="h-8 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        <Radio className="h-3.5 w-3.5" />
                        <span>Publish</span>
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleWithdraw(activeRelease.id)}
                        disabled={withdrawMutation.isPending}
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1 text-xs text-destructive hover:bg-destructive/10"
                      >
                        <span>Withdraw</span>
                      </Button>
                    )}

                    <Button
                      onClick={() => setIsArtifactFormOpen(!isArtifactFormOpen)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-border bg-card hover:bg-muted"
                    >
                      <UploadCloud className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Attach Binary</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* Release Notes */}
                {activeRelease.release_notes && (
                  <div className="p-3.5 rounded-md bg-muted/30 border border-border space-y-1.5">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                      Release Notes
                    </span>
                    <p className="text-xs text-foreground whitespace-pre-wrap font-sans">
                      {activeRelease.release_notes}
                    </p>
                  </div>
                )}

                {/* Attach Binary Form */}
                {isArtifactFormOpen && (
                  <form
                    onSubmit={handleAddArtifact}
                    className="p-4 rounded-md bg-muted/40 border border-border space-y-3"
                  >
                    <span className="text-xs font-semibold text-foreground">Attach Platform Binary</span>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">Platform</label>
                        <select
                          value={artPlatform}
                          onChange={(e) => setArtPlatform(e.target.value)}
                          className="w-full h-8 rounded bg-card border border-border text-xs px-2 text-foreground"
                        >
                          <option value="windows">Windows (.exe / .msi)</option>
                          <option value="macos">macOS (.dmg / .app)</option>
                          <option value="linux">Linux (.deb / AppImage)</option>
                          <option value="android">Android (.apk)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">Architecture</label>
                        <select
                          value={artArch}
                          onChange={(e) => setArtArch(e.target.value)}
                          className="w-full h-8 rounded bg-card border border-border text-xs px-2 text-foreground"
                        >
                          <option value="x86_64">x86_64 (64-bit)</option>
                          <option value="aarch64">aarch64 (ARM64)</option>
                          <option value="universal">Universal</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-muted-foreground">File Name *</label>
                      <Input
                        required
                        placeholder="e.g. app-v1.0.0-windows-x64.msi"
                        value={artFileName}
                        onChange={(e) => setArtFileName(e.target.value)}
                        className="h-8 bg-card border-border text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-muted-foreground">SHA-256 Checksum *</label>
                      <Input
                        required
                        placeholder="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
                        value={artSha}
                        onChange={(e) => setArtSha(e.target.value)}
                        className="h-8 bg-card border-border text-xs font-mono"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        onClick={() => setIsArtifactFormOpen(false)}
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground h-8"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={addArtifactMutation.isPending}
                        size="sm"
                        className="text-xs h-8 bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        {addArtifactMutation.isPending ? 'Attaching...' : 'Attach Binary'}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Attached Artifacts List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      Distribution Binaries ({artifacts.length})
                    </span>
                  </div>

                  {loadingArtifacts ? (
                    <div className="py-4 text-center text-xs text-muted-foreground font-mono">Loading binaries...</div>
                  ) : artifacts.length === 0 ? (
                    <div className="p-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-md font-mono">
                      [ NO BINARIES ATTACHED ]
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {artifacts.map((art) => (
                        <div
                          key={art.id}
                          className="p-3 rounded-md bg-muted/30 border border-border flex items-center justify-between gap-4 text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <FileCode className="h-4 w-4 text-muted-foreground shrink-0" />
                            <div>
                              <div className="font-semibold text-foreground font-mono">{art.file_name}</div>
                              <div className="text-[10px] text-muted-foreground font-mono flex items-center gap-2 mt-0.5">
                                <span>{art.platform}</span>
                                <span>•</span>
                                <span>{art.architecture}</span>
                                <span>•</span>
                                <span className="truncate max-w-[200px]">SHA: {art.checksum_sha256.slice(0, 16)}...</span>
                              </div>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                            {art.status.toUpperCase()}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border p-12 text-center text-muted-foreground text-xs font-mono">
              [ SELECT OR DRAFT A RELEASE TO MANAGE ARTIFACTS ]
            </Card>
          )}
        </div>
      </div>

      {/* Slide-over Draft Release Sheet */}
      {currentProductId && (
        <CreateReleaseSheet
          productId={currentProductId}
          open={isReleaseSheetOpen}
          onOpenChange={setIsReleaseSheetOpen}
        />
      )}
    </div>
  );
};
