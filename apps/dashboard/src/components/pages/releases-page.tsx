import React, { useState } from 'react';
import {
  GitBranch,
  Plus,
  Radio,
  UploadCloud,
  FileCode,
  ShieldCheck,
  Globe,
  ChevronRight,
  Sparkles,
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
      file_size_bytes: 52428800, // 50MB demo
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
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-indigo-400" />
            <span>Releases & Artifact Distribution</span>
          </h1>
          <p className="text-xs text-slate-400">
            Publish semver binary updates across release channels with cryptographic Ed25519 signatures.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <select
              value={currentProductId || ''}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="h-9 rounded-md bg-slate-900 border border-slate-800 px-3 text-xs text-slate-200 outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <Button
            onClick={() => setIsReleaseSheetOpen(true)}
            className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs shadow-lg shadow-indigo-500/20 shrink-0"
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
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Releases ({releases.length})
            </span>
          </div>

          {loadingReleases ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading releases...</div>
          ) : releases.length === 0 ? (
            <Card className="bg-slate-900/30 border-slate-800 text-center p-6 space-y-3">
              <GitBranch className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">No releases created yet for this product.</p>
              <Button
                onClick={() => setIsReleaseSheetOpen(true)}
                size="sm"
                className="bg-indigo-600 text-xs h-8"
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
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600/10 border-indigo-500/40 shadow-sm shadow-indigo-500/10 ring-1 ring-indigo-500/20'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-100 font-mono">v{rel.version}</span>
                        {channel && (
                          <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-300 font-mono">
                            {channel.stable_key}
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          rel.status === 'published'
                            ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                            : rel.status === 'draft'
                            ? 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                            : 'border-rose-500/40 text-rose-400 bg-rose-500/10'
                        }`}
                      >
                        {rel.status.toUpperCase()}
                      </Badge>
                    </div>

                    {rel.release_notes && (
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1">{rel.release_notes}</p>
                    )}

                    <div className="text-[10px] text-slate-500 font-mono mt-2 truncate">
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
            <Card className="bg-slate-900/40 border-slate-800 space-y-4">
              <CardHeader className="border-b border-slate-800/80 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-white font-mono">
                        Release v{activeRelease.version}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          activeRelease.status === 'published'
                            ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                            : 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                        }`}
                      >
                        {activeRelease.status.toUpperCase()}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-slate-400 mt-1 font-mono">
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
                        className="h-8 gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                      >
                        <Radio className="h-3.5 w-3.5" />
                        <span>Publish Live</span>
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleWithdraw(activeRelease.id)}
                        disabled={withdrawMutation.isPending}
                        variant="destructive"
                        size="sm"
                        className="h-8 gap-1 text-xs bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600 hover:text-white"
                      >
                        <span>Withdraw</span>
                      </Button>
                    )}

                    <Button
                      onClick={() => setIsArtifactFormOpen(!isArtifactFormOpen)}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800"
                    >
                      <UploadCloud className="h-3.5 w-3.5 text-indigo-400" />
                      <span>Attach Binary</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* Release Notes */}
                {activeRelease.release_notes && (
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Changelog & Release Notes
                    </span>
                    <p className="text-xs text-slate-300 whitespace-pre-wrap font-sans">
                      {activeRelease.release_notes}
                    </p>
                  </div>
                )}

                {/* Attach Binary Form */}
                {isArtifactFormOpen && (
                  <form
                    onSubmit={handleAddArtifact}
                    className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30 space-y-3"
                  >
                    <span className="text-xs font-semibold text-white">Attach Platform Binary Artifact</span>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">OS / Platform</label>
                        <select
                          value={artPlatform}
                          onChange={(e) => setArtPlatform(e.target.value)}
                          className="w-full h-8 rounded bg-slate-900 border border-slate-800 text-xs px-2 text-slate-200"
                        >
                          <option value="windows">Windows (.exe / .msi)</option>
                          <option value="macos">macOS (.dmg / .app)</option>
                          <option value="linux">Linux (.deb / .tar.gz / AppImage)</option>
                          <option value="android">Android (.apk)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Architecture</label>
                        <select
                          value={artArch}
                          onChange={(e) => setArtArch(e.target.value)}
                          className="w-full h-8 rounded bg-slate-900 border border-slate-800 text-xs px-2 text-slate-200"
                        >
                          <option value="x86_64">x86_64 (64-bit)</option>
                          <option value="aarch64">aarch64 (ARM64)</option>
                          <option value="universal">Universal</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">File Name *</label>
                      <Input
                        required
                        placeholder="e.g. MulverseCore-v1.0.0-windows-x64.msi"
                        value={artFileName}
                        onChange={(e) => setArtFileName(e.target.value)}
                        className="h-8 bg-slate-900 border-slate-800 text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400">SHA-256 Checksum *</label>
                      <Input
                        required
                        placeholder="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
                        value={artSha}
                        onChange={(e) => setArtSha(e.target.value)}
                        className="h-8 bg-slate-900 border-slate-800 text-xs font-mono"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        onClick={() => setIsArtifactFormOpen(false)}
                        variant="ghost"
                        size="sm"
                        className="text-xs text-slate-400 h-8"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={addArtifactMutation.isPending}
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-500 text-xs h-8"
                      >
                        {addArtifactMutation.isPending ? 'Attaching...' : 'Attach Artifact'}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Attached Artifacts List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">
                      Distribution Binaries ({artifacts.length})
                    </span>
                  </div>

                  {loadingArtifacts ? (
                    <div className="py-4 text-center text-xs text-slate-500">Loading artifacts...</div>
                  ) : artifacts.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                      No binary artifacts attached yet. Click &quot;Attach Binary&quot; to upload installer packages.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {artifacts.map((art) => (
                        <div
                          key={art.id}
                          className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-4 text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <FileCode className="h-4 w-4 text-indigo-400 shrink-0" />
                            <div>
                              <div className="font-semibold text-slate-200 font-mono">{art.file_name}</div>
                              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                                <span>{art.platform}</span>
                                <span>•</span>
                                <span>{art.architecture}</span>
                                <span>•</span>
                                <span className="text-slate-500 truncate max-w-[200px]">SHA: {art.checksum_sha256.slice(0, 16)}...</span>
                              </div>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400">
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
            <Card className="bg-slate-900/20 border-slate-800 p-12 text-center text-slate-500 text-xs">
              Select or draft a release to manage artifacts.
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
