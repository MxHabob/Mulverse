import React, { useState } from 'react';
import {
  History,
  Search,
  Filter,
  Clock,
  ShieldAlert,
  User,
  Layers,
  Code,
} from 'lucide-react';
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@mulverse/ui/components/dialog';

export const AuditPage: React.FC = () => {
  const { auditLogs } = usePlatform();
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);

  const filteredLogs = auditLogs.filter((log) => {
    if (filterAction !== 'ALL' && !log.action.includes(filterAction)) {
      return false;
    }
    if (search) {
      const q = search.toLowerCase();
      return (
        log.action.toLowerCase().includes(q) ||
        log.target_type.toLowerCase().includes(q) ||
        log.target_id.toLowerCase().includes(q) ||
        (log.details && log.details.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-400" />
            Immutable Audit Trail
          </h1>
          <p className="text-xs text-slate-400">
            Append-only cryptographic event log for SOC2, ISO27001, and commercial compliance auditing.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
          <Input
            type="text"
            placeholder="Search audit records by keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8 bg-slate-950/60 border-slate-800 text-xs text-slate-200"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['ALL', 'CREATE', 'UPDATE', 'ACTIVATE', 'REVOKE', 'JOIN'].map((action) => (
            <button
              key={action}
              onClick={() => setFilterAction(action)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
                filterAction === action
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'bg-slate-950/40 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {action}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Logs List */}
      <Card className="bg-slate-900/40 border-slate-800/80">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">Event Stream</CardTitle>
            <span className="text-xs text-slate-400">{filteredLogs.length} Records</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              No audit logs matching current filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {filteredLogs.map((log) => {
                const isDanger = log.action.includes('REVOKE') || log.action.includes('SUSPEND');
                const isSuccess = log.action.includes('CREATE') || log.action.includes('ACTIVATE') || log.action.includes('JOIN');

                return (
                  <div
                    key={log.id}
                    onClick={() => setSelectedEvent(log)}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-900/60 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-white">{log.action}</span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-mono uppercase ${
                            isDanger
                              ? 'border-red-500/40 text-red-400 bg-red-500/10'
                              : isSuccess
                              ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                              : 'border-indigo-500/40 text-indigo-400 bg-indigo-500/10'
                          }`}
                        >
                          {log.target_type}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-300">
                        {log.details || `Performed ${log.action} on ${log.target_type} (${log.target_id})`}
                      </p>
                      <div className="text-[11px] font-mono text-slate-400">
                        Target ID: {log.target_id} • Actor: {log.actor_id || 'SYSTEM_DAEMON'}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 font-mono shrink-0 flex items-center gap-1.5 self-start md:self-center">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      <span>{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal: Event JSON Payload Viewer */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Audit Record Details</DialogTitle>
            <DialogDescription className="text-xs text-slate-400 font-mono">
              Event ID: {selectedEvent?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedEvent && (
            <div className="space-y-3">
              <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1 text-xs">
                <div>
                  <span className="text-slate-400">Action:</span>{' '}
                  <strong className="text-white">{selectedEvent.action}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Entity:</span>{' '}
                  <strong className="text-indigo-300 font-mono">{selectedEvent.target_type} ({selectedEvent.target_id})</strong>
                </div>
                <div>
                  <span className="text-slate-400">Timestamp:</span>{' '}
                  <span className="text-slate-200">{new Date(selectedEvent.created_at).toISOString()}</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                  <Code className="h-3.5 w-3.5 text-cyan-400" /> Raw Event Payload
                </h4>
                <pre className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] font-mono text-cyan-200 overflow-x-auto max-h-64">
                  {JSON.stringify(selectedEvent, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
