import React, { useState, useEffect, useCallback } from 'react';
import {
  KeyRound,
  Plus,
  Ban,
  Copy,
  Check,
  Building2,
  Calendar,
  Layers,
} from 'lucide-react';
import {
  listKeysByProduct,
  generateKey,
  revokeKey,
  type ProductKey,
  type GeneratedKeyResponse,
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

export const KeysPage: React.FC = () => {
  const { products, selectedProductId } = usePlatform();
  const [keys, setKeys] = useState<ProductKey[]>([]);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generatedKeyResult, setGeneratedKeyResult] = useState<GeneratedKeyResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Form states
  const [maxActivations, setMaxActivations] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');

  const loadKeys = useCallback(async () => {
    if (!selectedProductId) return;
    try {
      const resp = await listKeysByProduct({ path: { product_id: selectedProductId } });
      if (resp.data) {
        setKeys(resp.data);
      }
    } catch (e) {
      console.error('Failed to load keys:', e);
    }
  }, [selectedProductId]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;
    try {
      const resp = await generateKey({
        path: { product_id: selectedProductId },
        body: {
          max_activations: Number(maxActivations),
          notes: notes || undefined,
        },
      });
      if (resp.data) {
        setGeneratedKeyResult(resp.data);
        loadKeys();
      }
    } catch (err) {
      alert('Failed to generate key: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleRevoke = async (id: string) => {
    const reason = prompt('Enter revocation reason:');
    if (!reason) return;
    try {
      await revokeKey({
        path: { id },
        body: { reason },
      });
      loadKeys();
    } catch (err) {
      alert('Failed to revoke key: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-400" />
            Centrally Issued Product Keys
          </h1>
          <p className="text-xs text-slate-400">
            Generate and manage formatted activation keys (e.g. MULV-XXXX-XXXX-XXXX-XXXX).
          </p>
        </div>
        <Button
          onClick={() => {
            setGeneratedKeyResult(null);
            setIsGenerateModalOpen(true);
          }}
          className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs shadow-md shadow-indigo-500/20"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Generate Key</span>
        </Button>
      </div>

      {/* Keys List */}
      <Card className="bg-slate-900/40 border-slate-800/80">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">Product Keys</CardTitle>
            <span className="text-xs text-slate-400">{keys.length} Keys</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {keys.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              No product keys generated for this product yet. Click "Generate Key" to create one.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {keys.map((k) => {
                const isActive = k.status === 'active';
                return (
                  <div
                    key={k.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-white">
                          {k.key_prefix}••••-••••-••••
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] uppercase font-mono ${
                            isActive
                              ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                              : 'border-red-500/40 text-red-400 bg-red-500/10'
                          }`}
                        >
                          {k.status}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Activations: <strong className="text-slate-200">{k.activation_count} / {k.max_activations}</strong></span>
                        <span>Created: <strong className="text-slate-200">{new Date(k.created_at).toLocaleDateString()}</strong></span>
                        {k.notes && <span>Notes: <strong className="text-slate-300">{k.notes}</strong></span>}
                      </div>
                    </div>

                    {/* Action */}
                    {isActive && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRevoke(k.id)}
                        className="h-8 text-xs border-slate-700 hover:border-red-500/40 text-red-400 shrink-0"
                      >
                        <Ban className="h-3 w-3 mr-1" />
                        Revoke
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal: Generate Key */}
      <Dialog open={isGenerateModalOpen} onOpenChange={setIsGenerateModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Product Key</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Create a single-use or multi-seat license activation key.
            </DialogDescription>
          </DialogHeader>

          {generatedKeyResult ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-center space-y-2">
                <span className="text-xs text-emerald-400 font-medium">Key Generated Successfully</span>
                <div className="flex items-center justify-center gap-2 p-2 bg-slate-900 rounded-lg border border-slate-800">
                  <span className="font-mono text-sm font-bold text-white">
                    {generatedKeyResult.raw_key}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopy(generatedKeyResult.raw_key)}
                    className="h-7 w-7 p-0 text-slate-400 hover:text-white"
                  >
                    {copiedKey === generatedKeyResult.raw_key ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Copy and distribute this key to the customer. The raw secret is not stored in plaintext.
                </p>
              </div>
              <DialogFooter>
                <Button onClick={() => setIsGenerateModalOpen(false)} className="text-xs w-full">
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleGenerateKey} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Max Activations</label>
                <Input
                  type="number"
                  min="1"
                  value={maxActivations}
                  onChange={(e) => setMaxActivations(parseInt(e.target.value) || 1)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Customer / Internal Notes</label>
                <Input
                  type="text"
                  placeholder="e.g. Enterprise pilot customer key"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs"
                />
              </div>
              <DialogFooter className="mt-4">
                <Button type="button" variant="outline" onClick={() => setIsGenerateModalOpen(false)} className="text-xs">
                  Cancel
                </Button>
                <Button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-500">
                  Generate
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
