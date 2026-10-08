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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-muted-foreground" />
            <span>Product Keys</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Mint and manage hashed product activation keys with automated cryptographic verification.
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
            onClick={() => setIsGenerateSheetOpen(true)}
            size="sm"
            className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Generate Key</span>
          </Button>
        </div>
      </div>

      {/* Keys Table Card */}
      <Card className="bg-card border-border overflow-hidden">
        <CardContent className="p-0">
          {loadingKeys ? (
            <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading product keys...</div>
          ) : keys.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground font-mono">
              [ NO PRODUCT KEYS GENERATED ]
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border text-muted-foreground font-mono uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Key Prefix / ID</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Created</th>
                    <th className="p-3.5">Expires</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground font-mono">
                  {keys.map((k) => (
                    <tr key={k.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span className="font-bold text-foreground">{k.key_prefix || k.id.slice(0, 12)}...</span>
                          <button
                            onClick={() => handleCopy(k.id)}
                            className="text-muted-foreground hover:text-foreground transition-colors ml-1"
                            title="Copy Key ID"
                          >
                            {copiedKey === k.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <Badge
                          variant="outline"
                          className="text-[10px] border-border font-mono text-muted-foreground"
                        >
                          {k.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-muted-foreground text-[11px] font-sans">
                        {new Date(k.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3.5 text-muted-foreground text-[11px] font-sans">
                        {k.expires_at ? (
                          <span className="flex items-center gap-1 font-mono text-[11px]">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            {new Date(k.expires_at).toLocaleDateString()}
                          </span>
                        ) : (
                          'Never'
                        )}
                      </td>
                      <td className="p-3.5 text-right font-sans">
                        {k.status !== 'revoked' && (
                          <Button
                            onClick={() => handleRevoke(k.id)}
                            disabled={revokeMutation.isPending}
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-destructive hover:bg-destructive/10 text-xs"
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
