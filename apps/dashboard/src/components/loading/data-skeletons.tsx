import { Skeleton } from '@mulverse/ui/components/skeleton';

interface ListSkeletonProps {
  rows?: number;
  compact?: boolean;
}

interface TableSkeletonProps {
  columns?: number;
  rows?: number;
}

export const ListSkeleton = ({ rows = 4, compact = false }: ListSkeletonProps) => (
  <div role="status" aria-label="Loading data" className="space-y-2">
    {Array.from({ length: rows }, (_, rowIndex) => (
      <div
        key={rowIndex}
        className={`flex items-center gap-3 rounded-lg border border-border bg-card/60 ${compact ? 'p-3' : 'p-4'}`}
      >
        <Skeleton className="h-8 w-8 shrink-0 rounded-md" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-2.5 w-3/5" />
        </div>
        <Skeleton className="h-5 w-14 shrink-0 rounded-sm" />
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ columns = 5, rows = 5 }: TableSkeletonProps) => (
  <div role="status" aria-label="Loading data" className="w-full">
    <div
      className="grid items-center gap-4 border-b border-border px-4 py-3"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: columns }, (_, columnIndex) => (
        <Skeleton key={columnIndex} className="h-2.5 w-3/5" />
      ))}
    </div>
    {Array.from({ length: rows }, (_, rowIndex) => (
      <div
        key={rowIndex}
        className="grid items-center gap-4 border-b border-border px-4 py-4 last:border-b-0"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }, (_, columnIndex) => (
          <Skeleton
            key={columnIndex}
            className={`h-3 ${columnIndex === 0 ? 'w-4/5' : 'w-3/5'}`}
          />
        ))}
      </div>
    ))}
  </div>
);