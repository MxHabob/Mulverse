import React, { useState } from 'react';
import {
  KeyRound,
  Plus,
  Ban,
  Copy,
  Check,
  Calendar,
} from 'lucide-react';
import {
  useProductsQuery,
  useKeysByProductQuery,
  useRevokeKeyMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { GenerateKeySheet } from '@/components/sheets/generate-key-sheet';

export const KeysPage: React.FC = () => {
  const { data: products = [] } = useProductsQuery();
  const { selectedProductId, setSelectedProductId } = usePlatformStore();

  const currentProductId = selectedProductId || products[0]?.id || null;
  const { data: keys = [], isLoading: loadingKeys } = useKeysByProductQuery(currentProductId);

  const [isGenerateSheetOpen, setIsGenerateSheetOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const revokeMutation = useRevokeKeyMutation(currentProductId || undefined);

  const handleRevoke = async (id: string) => {
    const reason = prompt('Enter revocation reason:');
    if (!reason) return;
    await revokeMutation.mutateAsync({ keyId: id, reason });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-400" />
            <span>Product Key Management</span>
          </h1>
          <p className="text-xs text-slate-400">
            Generate and manage hashed product keys with automated one-way cryptographic verification.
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
            onClick={() => setIsGenerateSheetOpen(true)}
            className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs shadow-lg shadow-indigo-500/20 shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Generate Key</span>
          </Button>
        </div>
      </div>

      {/* Keys Table Card */}
      <Card className="bg-slate-900/40 border-slate-800 overflow-hidden">
        <CardContent className="p-0">
          {loadingKeys ? (
            <div className="p-12 text-center text-xs text-slate-500">Loading product keys...</div>
          ) : keys.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              No keys generated yet for this product. Click &quot;Generate Key&quot; to issue an activation key.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 border-b border-slate-800/80 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">Key ID / Prefix</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Created Date</th>
                    <th className="p-4">Expires</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {keys.map((k) => (
                    <tr key={k.id} className="hover:bg-slate-950/30 transition-colors font-mono">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                          <span className="font-bold text-slate-100">{k.key_prefix || k.id.slice(0, 12)}...</span>
                          <button
                            onClick={() => handleCopy(k.id)}
                            className="text-slate-500 hover:text-slate-300 transition-colors ml-1"
                            title="Copy Key ID"
                          >
                            {copiedKey === k.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                          </button>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-sans ${
                            k.status === 'active'
                              ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                              : 'border-rose-500/40 text-rose-400 bg-rose-500/10'
                          }`}
                        >
                          {k.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-4 text-slate-400 text-[11px]">
                        {new Date(k.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-slate-400 text-[11px]">
                        {k.expires_at ? (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-slate-500" />
                            {new Date(k.expires_at).toLocaleDateString()}
                          </span>
                        ) : (
                          'Never'
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {k.status === 'active' && (
                          <Button
                            onClick={() => handleRevoke(k.id)}
                            disabled={revokeMutation.isPending}
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs"
                          >
                            <Ban className="h-3 w-3 mr-1" />
                            <span>Revoke</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Slide-over Generate Key Sheet */}
      {currentProductId && (
        <GenerateKeySheet
          defaultProductId={currentProductId}
          open={isGenerateSheetOpen}
          onOpenChange={setIsGenerateSheetOpen}
        />
      )}
    </div>
  );
};
