import React from 'react';
import { Search, X, Filter, RotateCcw } from 'lucide-react';
import { Input } from '@mulverse/ui/components/input';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';

export interface FilterOption {
  label: string;
  value: string;
}

interface DataFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  statusFilter?: string;
  onStatusChange?: (value: string) => void;
  statusOptions?: FilterOption[];
  applicationFilter?: string;
  onApplicationChange?: (value: string) => void;
  applicationOptions?: FilterOption[];
  totalCount?: number;
  filteredCount?: number;
  resourceName?: string;
  onReset?: () => void;
  children?: React.ReactNode;
}

export const DataFilterBar: React.FC<DataFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Filter items...',
  statusFilter,
  onStatusChange,
  statusOptions = [],
  applicationFilter,
  onApplicationChange,
  applicationOptions = [],
  totalCount,
  filteredCount,
  resourceName = 'items',
  onReset,
  children,
}) => {
  const hasActiveFilters =
    Boolean(searchQuery) ||
    (statusFilter && statusFilter !== 'all') ||
    (applicationFilter && applicationFilter !== 'all' && applicationFilter !== '');

  const handleReset = () => {
    onSearchChange('');
    if (onStatusChange) onStatusChange('all');
    if (onApplicationChange) onApplicationChange('');
    if (onReset) onReset();
  };

  const selectedApplicationLabel =
    applicationOptions.find((p) => p.value === applicationFilter)?.label || 'All Applications';
  const selectedStatusLabel =
    statusOptions.find((s) => s.value === statusFilter)?.label || 'All Statuses';

  return (
    <div className="flex min-w-0 flex-col gap-3 p-1 sm:flex-row sm:items-center sm:justify-between">
      {/* Search & Select Filters */}
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
        {/* Search Input */}
        <div className="relative w-full min-w-0 sm:w-64 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8.5 pr-8 h-8.5 bg-card/60 border-border text-xs text-foreground placeholder:text-muted-foreground rounded-lg focus-visible:ring-1 focus-visible:ring-ring"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Application Filter Dropdown */}
        {applicationOptions.length > 0 && onApplicationChange && (
          <Select
            value={applicationFilter || 'all'}
            onValueChange={(val) => onApplicationChange(val === 'all' ? '' : val)}
          >
            <SelectTrigger className="h-8.5 text-xs bg-card/60 border-border text-foreground gap-1.5 rounded-lg max-w-[170px]">
              <Filter className="h-3 w-3 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All Applications">{selectedApplicationLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All Applications
              </SelectItem>
              {applicationOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Status Filter Dropdown */}
        {statusOptions.length > 0 && onStatusChange && (
          <Select
            value={statusFilter || 'all'}
            onValueChange={(val) => onStatusChange(val)}
          >
            <SelectTrigger className="h-8.5 text-xs bg-card/60 border-border text-foreground gap-1.5 rounded-lg capitalize">
              <span className="text-[11px] text-muted-foreground">Status:</span>
              <SelectValue placeholder="All Statuses">{selectedStatusLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value || 'all'} className="text-xs capitalize">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Reset Filters button */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5 rounded-lg"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </Button>
        )}

        {/* Counts badge */}
        {totalCount !== undefined && (
          <Badge variant="outline" className="h-7 text-[11px] font-mono text-muted-foreground border-border">
            {filteredCount !== undefined && filteredCount !== totalCount
              ? `${filteredCount} of ${totalCount} ${resourceName}`
              : `${totalCount} ${resourceName}`}
          </Badge>
        )}
      </div>

      {/* Action Button Slot (e.g. "+ New Application") */}
      {children && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">{children}</div>}
    </div>
  );
};
