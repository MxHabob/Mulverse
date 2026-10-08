import React, { useState } from 'react';
import {
  History,
  Search,
  Clock,
  Code2,
} from 'lucide-react';
import { useAuditQuery } from '@/lib/queries';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@mulverse/ui/components/dialog';
import type { AuditEvent } from '@mulverse/sdk';

export const AuditPage: React.FC = () => {
  const { data: logs = [], isLoading } = useAuditQuery();
  const [filterAction, setFilterAction] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<AuditEvent | null>(null);

  const filteredLogs = logs.filter((log) => {
    if (!filterAction) return true;
    return (
      log.action.toLowerCase().includes(filterAction.toLowerCase()) ||
      log.resource_type.toLowerCase().includes(filterAction.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            <span>Immutable Compliance Audit Trail</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Cryptographically sealed chronological log of all security events, licenses, and catalog modifications.
          </p>
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Filter by action or resource..."
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="pl-8 h-9 bg-muted/60 border-border text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Audit Log Table */}
      <Card className="bg-card border-border overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground">Loading audit records...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              No audit records matching your criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">Action</th>
                    <th className="p-4">Resource</th>
                    <th className="p-4">Actor</th>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] border-primary/30 text-primary bg-primary/10"
                        >
                          {log.action}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-foreground">{log.resource_type}</div>
                        <div className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px]">
                          {log.resource_id}
                        </div>
                      </td>
                      <td className="p-4 text-muted-foreground font-mono text-[11px]">
                        {log.actor_type || 'system_admin'}
                      </td>
                      <td className="p-4 text-muted-foreground text-[11px] font-mono">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <Button
                          onClick={() => setSelectedLog(log)}
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-primary hover:text-primary/80 gap-1"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          <span>View JSON</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* JSON Viewer Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-xl bg-popover border-border text-popover-foreground">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-foreground">Audit Record Details</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground font-mono">
              ID: {selectedLog?.id}
            </DialogDescription>
          </DialogHeader>

          <pre className="p-4 rounded-xl bg-muted border border-border text-xs text-foreground font-mono overflow-x-auto max-h-96">
            {JSON.stringify(selectedLog, null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
};
