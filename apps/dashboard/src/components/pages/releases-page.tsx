import React, { useState, useEffect, useCallback } from 'react';
import {
  GitBranch,
  Plus,
  Send,
  FileCode,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  listChannels,
  createChannel,
  listReleases,
  createRelease,
  publishRelease,
  listArtifacts,
  addArtifact,
  type ReleaseChannel,
  type Release,
  type ReleaseArtifact,
} from '@mulverse/sdk';
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mulverse/ui/components/dialog';

export const ReleasesPage: React.FC = () => {
  const { selectedProductId } = usePlatform();
  const [channels, setChannels] = useState<ReleaseChannel[]>([]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null);
  const [artifacts, setArtifacts] = useState<ReleaseArtifact[]>([]);

  // Modal states
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isArtifactModalOpen, setIsArtifactModalOpen] = useState(false);

  // Form states
  const [newVersion, setNewVersion] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [selectedChannelId, setSelectedChannelId] = useState('');

  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelSlug, setNewChannelSlug] = useState('stable');

  const [artFileName, setArtFileName] = useState('');
  const [artOs, setArtOs] = useState('windows');
  const [artArch, setArtArch] = useState('x86_64');
  const [artSha256, setArtSha256] = useState('');
  const [artSize, setArtSize] = useState(50000000);
  const [artPath, setArtPath] = useState('');

  const loadData = useCallback(async () => {
    if (!selectedProductId) return;
    try {
      const [chResp, relResp] = await Promise.all([
        listChannels({ path: { product_id: selectedProductId } }),
        listReleases({ path: { product_id: selectedProductId } }),
      ]);
      if (chResp.data) {
        setChannels(chResp.data);
        if (!selectedChannelId && chResp.data.length > 0) {
          setSelectedChannelId(chResp.data[0].id);
        }
      }
      if (relResp.data) {
        setReleases(relResp.data);
        if (!selectedRelease && relResp.data.length > 0) {
          setSelectedRelease(relResp.data[0]);
        }
      }
    } catch (e) {
      console.error('Failed to load releases/channels:', e);
    }
  }, [selectedProductId, selectedChannelId, selectedRelease]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load artifacts when release selected
  const loadArtifacts = useCallback(async (releaseId: string) => {
    try {
      const resp = await listArtifacts({ path: { release_id: releaseId } });
      if (resp.data) setArtifacts(resp.data);
    } catch (e) {
      console.error('Failed to load artifacts:', e);
    }
  }, []);

  useEffect(() => {
    if (selectedRelease) {
      loadArtifacts(selectedRelease.id);
    }
  }, [selectedRelease, loadArtifacts]);

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !newChannelName || !newChannelSlug) return;
    try {
      await createChannel({
        path: { product_id: selectedProductId },
        body: {
          name: newChannelName,
          slug: newChannelSlug,
        },
      });
      setIsChannelModalOpen(false);
      setNewChannelName('');
      loadData();
    } catch (err) {
      alert('Failed to create channel: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCreateRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !newVersion || !selectedChannelId) return;
    try {
      const resp = await createRelease({
        path: { product_id: selectedProductId },
        body: {
          channel_id: selectedChannelId,
          version: newVersion,
          title: newTitle || undefined,
          release_notes: newNotes || undefined,
        },
      });
      if (resp.data) {
        setIsReleaseModalOpen(false);
        setNewVersion('');
        setNewTitle('');
        setNewNotes('');
        loadData();
        setSelectedRelease(resp.data);
      }
    } catch (err) {
      alert('Failed to create release: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handlePublish = async (id: string) => {
    if (!confirm('Publish this release to all active client updaters?')) return;
    try {
      await publishRelease({ path: { id } });
      loadData();
    } catch (err) {
      alert('Failed to publish release: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleAddArtifact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRelease || !artFileName || !artSha256) return;
    try {
      await addArtifact({
        path: { release_id: selectedRelease.id },
        body: {
          file_name: artFileName,
          platform: artOs,
          architecture: artArch,
          checksum_sha256: artSha256,
          file_size_bytes: Number(artSize),
          storage_path: artPath || `/releases/${selectedRelease.version}/${artFileName}`,
        },
      });
      setIsArtifactModalOpen(false);
      setArtFileName('');
      setArtSha256('');
      loadArtifacts(selectedRelease.id);
    } catch (err) {
      alert('Failed to add artifact: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-indigo-400" />
            Releases, Channels & Updaters
          </h1>
          <p className="text-xs text-slate-400">
            Publish semver application versions, manage multi-platform binary artifacts, and automate updater feeds.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsChannelModalOpen(true)}
            className="h-9 text-xs border-slate-700 bg-slate-900/60"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Channel
          </Button>
          <Button
            size="sm"
            onClick={() => setIsReleaseModalOpen(true)}
            className="h-9 text-xs bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-500/20"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> New Release
          </Button>
        </div>
      </div>

      {/* Channels Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-2">
          Channels:
        </span>
        {channels.length === 0 ? (
          <span className="text-xs text-slate-500">No channels configured.</span>
        ) : (
          channels.map((ch) => (
            <Badge
              key={ch.id}
              variant="outline"
              className="text-xs font-mono px-3 py-1 bg-slate-900/60 border-slate-800 text-indigo-300"
            >
              {ch.name} ({ch.slug})
            </Badge>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Releases List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">
            Releases History ({releases.length})
          </div>
          {releases.length === 0 ? (
            <Card className="bg-slate-900/40 border-slate-800/80 p-8 text-center text-xs text-slate-400">
              No releases found for this product.
            </Card>
          ) : (
            <div className="space-y-2">
              {releases.map((rel) => {
                const isSelected = selectedRelease?.id === rel.id;
                const isPublished = rel.status === 'published';
                return (
                  <div
                    key={rel.id}
                    onClick={() => setSelectedRelease(rel)}
                    className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-950/30 border-indigo-500/40 shadow-sm shadow-indigo-500/10'
                        : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="font-mono text-sm font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                          v{rel.version}
                        </div>
                        {rel.title && <span className="text-xs text-slate-300 font-medium">{rel.title}</span>}
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] uppercase font-mono ${
                          isPublished
                            ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                            : 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                        }`}
                      >
                        {rel.status}
                      </Badge>
                    </div>
                    {rel.release_notes && (
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">{rel.release_notes}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Release Details & Artifacts */}
        <div className="lg:col-span-7">
          {selectedRelease ? (
            <Card className="bg-slate-900/40 border-slate-800/80">
              <CardHeader className="border-b border-slate-800/80 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-white">
                        Release v{selectedRelease.version}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className="text-[10px] text-emerald-400 border-emerald-500/30 bg-emerald-500/10 uppercase"
                      >
                        {selectedRelease.status}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-slate-400 mt-1">
                      Published:{' '}
                      {selectedRelease.published_at
                        ? new Date(selectedRelease.published_at).toLocaleString()
                        : 'Draft (Unpublished)'}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedRelease.status === 'draft' && (
                      <Button
                        size="sm"
                        onClick={() => handlePublish(selectedRelease.id)}
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-500"
                      >
                        <Send className="h-3 w-3 mr-1" /> Publish Release
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsArtifactModalOpen(true)}
                      className="h-8 text-xs border-slate-700 bg-slate-800"
                    >
                      <Plus className="h-3 w-3 mr-1" /> Add Binary
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {/* Release notes */}
                {selectedRelease.release_notes && (
                  <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
                    <h4 className="text-xs font-semibold text-slate-300 mb-1">Release Notes / Changelog</h4>
                    <p className="text-xs text-slate-400 whitespace-pre-line leading-relaxed">
                      {selectedRelease.release_notes}
                    </p>
                  </div>
                )}

                {/* Binary Artifacts Table */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-300 mb-2">
                    Multi-Platform Artifacts ({artifacts.length})
                  </h4>
                  {artifacts.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 bg-slate-950/20 rounded-lg border border-slate-800">
                      No binary packages registered for this version yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {artifacts.map((art) => (
                        <div
                          key={art.id}
                          className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <FileCode className="h-4 w-4 text-indigo-400" />
                              <span className="font-semibold text-white">{art.file_name}</span>
                              <Badge variant="outline" className="text-[10px] text-cyan-300 border-cyan-500/30">
                                {art.platform} / {art.architecture}
                              </Badge>
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              SHA256: {art.checksum_sha256.slice(0, 24)}... ({(art.file_size_bytes / (1024 * 1024)).toFixed(1)} MB)
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30 uppercase self-start md:self-center">
                            {art.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-slate-900/40 border-slate-800/80 p-12 text-center text-xs text-slate-400">
              Select a release version from the left panel to inspect binaries.
            </Card>
          )}
        </div>
      </div>

      {/* Modal: New Release */}
      <Dialog open={isReleaseModalOpen} onOpenChange={setIsReleaseModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Release Version</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Register a new semver version for this product.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRelease} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Target Channel</label>
              <select
                value={selectedChannelId}
                onChange={(e) => setSelectedChannelId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                required
              >
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name} ({ch.slug})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Semver Version</label>
              <Input
                type="text"
                placeholder="e.g. 1.4.0"
                value={newVersion}
                onChange={(e) => setNewVersion(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Release Title</label>
              <Input
                type="text"
                placeholder="e.g. Performance & Dark Mode Update"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Release Notes</label>
              <textarea
                placeholder="What changed in this version..."
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                rows={4}
                className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 p-2.5 text-xs text-slate-200 outline-none"
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsReleaseModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Create Draft
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: New Channel */}
      <Dialog open={isChannelModalOpen} onOpenChange={setIsChannelModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Release Channel</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              e.g. Stable, Beta, Nightly, Enterprise
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateChannel} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Channel Name</label>
              <Input
                type="text"
                placeholder="e.g. Beta Preview"
                value={newChannelName}
                onChange={(e) => {
                  setNewChannelName(e.target.value);
                  if (!newChannelSlug) {
                    setNewChannelSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                className="mt-1 bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Slug</label>
              <Input
                type="text"
                placeholder="e.g. beta"
                value={newChannelSlug}
                onChange={(e) => setNewChannelSlug(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsChannelModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Save Channel
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Add Artifact */}
      <Dialog open={isArtifactModalOpen} onOpenChange={setIsArtifactModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Binary Artifact</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Register executable package for version v{selectedRelease?.version}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddArtifact} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">File Name</label>
              <Input
                type="text"
                placeholder="e.g. orbis-setup-1.4.0.exe"
                value={artFileName}
                onChange={(e) => setArtFileName(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Platform OS</label>
                <select
                  value={artOs}
                  onChange={(e) => setArtOs(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                >
                  <option value="windows">Windows</option>
                  <option value="macos">macOS</option>
                  <option value="linux">Linux</option>
                  <option value="android">Android</option>
                  <option value="ios">iOS</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Architecture</label>
                <select
                  value={artArch}
                  onChange={(e) => setArtArch(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                >
                  <option value="x86_64">x86_64 (Intel/AMD 64-bit)</option>
                  <option value="aarch64">aarch64 (ARM 64-bit / Apple Silicon)</option>
                  <option value="universal">Universal</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">SHA256 Checksum</label>
              <Input
                type="text"
                placeholder="64-character hex sha256 checksum"
                value={artSha256}
                onChange={(e) => setArtSha256(e.target.value)}
                className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                required
              />
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsArtifactModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                Register Artifact
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
