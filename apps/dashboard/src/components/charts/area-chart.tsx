import React, { useState, useRef, useMemo } from 'react';

export interface DataPoint {
  date: string;
  label?: string;
  value: number;
}

interface AreaChartProps {
  data: DataPoint[];
  metricLabel?: string;
  colorVar?: string; // e.g. 'var(--chart-1)' or 'var(--primary)'
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
  className?: string;
}

export const ModernAreaChart: React.FC<AreaChartProps> = ({
  data,
  metricLabel = 'Events',
  colorVar = 'var(--chart-1)',
  height = 220,
  valuePrefix = '',
  valueSuffix = '',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const gradientId = useMemo(() => `area-grad-${Math.random().toString(36).slice(2, 8)}`, []);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-xs font-mono border border-dashed border-border rounded-lg">
        No activity recorded in this time range
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const minVal = Math.max(0, Math.floor(rawMin * 0.9));
  const maxVal = Math.max(5, Math.ceil(rawMax * 1.15));
  const valRange = maxVal - minVal || 1;

  // Grid metrics (viewBox is 800 x height)
  const vbWidth = 800;
  const paddingTop = 20;
  const paddingBottom = 30;
  const paddingLeft = 36;
  const paddingRight = 16;

  const chartWidth = vbWidth - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Calculate coordinates
  const points = data.map((d, i) => {
    const x = paddingLeft + (i / Math.max(1, data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - ((d.value - minVal) / valRange) * chartHeight;
    return { x, y, ...d };
  });

  // Generate smooth SVG curve
  const makeSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let path = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(i + 2, pts.length - 1)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return path;
  };

  const linePath = makeSmoothPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`
      : '';

  // Grid lines values (4 horizontal lines)
  const gridLines = [0, 0.33, 0.66, 1].map((frac) => {
    const val = Math.round(minVal + frac * valRange);
    const y = paddingTop + chartHeight - frac * chartHeight;
    return { val, y };
  });

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!containerRef.current || points.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseXRatio = (e.clientX - rect.left) / rect.width;
    const approxIndex = Math.round(mouseXRatio * (points.length - 1));
    const clampedIndex = Math.max(0, Math.min(points.length - 1, approxIndex));
    setHoverIndex(clampedIndex);
  };

  const handleMouseLeave = () => {
    setHoverIndex(null);
  };

  const activePoint = hoverIndex !== null ? points[hoverIndex] : null;

  return (
    <div ref={containerRef} className={`relative select-none ${className}`}>
      {/* Floating Tooltip */}
      {activePoint && (
        <div
          className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-2 bg-card border border-border backdrop-blur-md px-3 py-1.5 rounded-lg shadow-lg text-xs font-mono transition-all duration-75"
          style={{
            left: `${((activePoint.x - paddingLeft) / chartWidth) * 100}%`,
            top: `${(activePoint.y / height) * 100}%`,
          }}
        >
          <div className="text-[10px] text-muted-foreground">{activePoint.date}</div>
          <div className="font-semibold text-foreground flex items-center gap-1.5 mt-0.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: colorVar }} />
            <span>
              {metricLabel}: {valuePrefix}
              {activePoint.value.toLocaleString()}
              {valueSuffix}
            </span>
          </div>
        </div>
      )}

      {/* SVG Chart Canvas */}
      <svg
        viewBox={`0 0 ${vbWidth} ${height}`}
        className="w-full h-auto overflow-visible cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorVar} stopOpacity="0.25" />
            <stop offset="100%" stopColor={colorVar} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid lines */}
        {gridLines.map((grid, idx) => (
          <g key={idx}>
            <line
              x1={paddingLeft}
              y1={grid.y}
              x2={vbWidth - paddingRight}
              y2={grid.y}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <text
              x={paddingLeft - 8}
              y={grid.y + 3}
              textAnchor="end"
              className="fill-muted-foreground text-[10px] font-mono"
            >
              {grid.val}
            </text>
          </g>
        ))}

        {/* Bottom X-Axis labels */}
        {points
          .filter((_, idx) => {
            const step = Math.max(1, Math.floor(points.length / 5));
            return idx % step === 0 || idx === points.length - 1;
          })
          .map((pt, idx) => (
            <text
              key={idx}
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px] font-mono"
            >
              {pt.label || pt.date}
            </text>
          ))}

        {/* Gradient Area */}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {/* Smooth Stroke Line */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={colorVar}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Hover Crosshair and Dot */}
        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              y1={paddingTop}
              x2={activePoint.x}
              y2={paddingTop + chartHeight}
              stroke={colorVar}
              strokeWidth="1.2"
              strokeDasharray="2 2"
              strokeOpacity="0.6"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.5"
              fill={colorVar}
              stroke="var(--card)"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
