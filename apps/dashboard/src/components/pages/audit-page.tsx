import React, { useState } from 'react';
import {
  Clock,
  Code2,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuditQuery } from '@/lib/queries';
import { useSearchFilter } from '@/lib/filters';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@mulverse/ui/components/table';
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
  const [search, setSearch] = useSearchFilter('q', '');
  const [selectedLog, setSelectedLog] = useState<AuditEvent | null>(null);

  const filteredLogs = logs.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.resource_type.toLowerCase().includes(q) ||
      log.id.toLowerCase().includes(q)
    );
  });

  const copyLogPayload = () => {
    if (selectedLog) {
      navigator.clipboard.writeText(JSON.stringify(selectedLog, null, 2));
      toast.info('Copied audit JSON payload to clipboard');
    }
  };

  return (
    <div className="space-y-4">

      {/* DataFilterBar */}
      <DataFilterBar
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter audit records by action or resource..."
        totalCount={logs.length}
        filteredCount={filteredLogs.length}
        resourceName="audit events"
      />

      {/* Audit Log Table */}
      <Card className="bg-card border-border overflow-hidden rounded-xl shadow-2xs">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading audit records...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground font-mono">
              [ NO AUDIT EVENTS RECORDED ]
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground h-10 px-5">Action</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground h-10 px-5">Resource</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground h-10 px-5">Actor</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground h-10 px-5">Timestamp</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] tracking-wider text-muted-foreground h-10 px-5 text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border">
                {filteredLogs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-muted/30 transition-colors border-border font-mono">
                    <TableCell className="px-5 py-3.5">
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px] border-border text-foreground px-2 py-0.5"
                      >
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-5 py-3.5">
                      <div className="font-semibold text-foreground font-sans text-xs">{log.resource_type}</div>
                      <div className="text-[10px] text-muted-foreground truncate max-w-[160px]">
                        {log.resource_id}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-muted-foreground text-xs font-sans">
                      {log.actor_type || 'system_admin'}
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-muted-foreground text-xs font-sans">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right font-sans">
                      <Button
                        onClick={() => setSelectedLog(log)}
                        variant="ghost"
                        size="sm"
                        className="h-7.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5 rounded-lg"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        <span>JSON</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* JSON Viewer Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-xl bg-card border-border text-card-foreground rounded-2xl shadow-2xl p-6">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-semibold text-foreground">Audit Record Event</DialogTitle>
              <Button
                onClick={copyLogPayload}
                variant="outline"
                size="sm"
                className="h-7.5 gap-1.5 text-xs rounded-lg border-border"
              >
                <Copy className="h-3 w-3" />
                <span>Copy JSON</span>
              </Button>
            </div>
            <DialogDescription className="text-xs text-muted-foreground font-mono">
              Event ID: {selectedLog?.id}
            </DialogDescription>
          </DialogHeader>

          <pre className="p-4 rounded-xl bg-muted/40 border border-border text-xs text-foreground font-mono overflow-x-auto max-h-96 leading-relaxed">
            {JSON.stringify(selectedLog, null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
};
