import React, { useState } from 'react';

export interface DonutSegment {
  label: string;
  value: number;
  colorVar: string; // e.g. 'var(--chart-1)', 'var(--chart-2)', 'var(--primary)'
}

interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel?: string;
  size?: number;
  thickness?: number;
  className?: string;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  segments,
  centerLabel = 'Total',
  size = 130,
  thickness = 13,
  className = '',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const total = segments.reduce((sum, s) => sum + s.value, 0);

  if (total === 0 || segments.length === 0) {
    return (
      <div className="flex items-center justify-center h-36 text-muted-foreground text-xs font-mono border border-dashed border-border rounded-lg">
        No distribution data
      </div>
    );
  }

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <div className={`flex flex-col sm:flex-row items-center gap-4 ${className}`}>
      {/* Donut SVG */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transform -rotate-90 overflow-visible"
        >
          {/* Base background ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={thickness}
          />

          {/* Segment rings */}
          {segments.map((seg, idx) => {
            if (seg.value === 0) return null;
            const percent = (seg.value / total) * 100;
            const strokeDasharray = `${(percent / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
            accumulatedPercent += percent;

            const isHovered = hoveredIdx === idx;

            return (
              <circle
                key={idx}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.colorVar}
                strokeWidth={isHovered ? thickness + 2 : thickness}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-150 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

        {/* Centered Total / Value */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-base font-semibold font-mono text-foreground leading-none">
            {hoveredIdx !== null ? segments[hoveredIdx].value.toLocaleString() : total.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono mt-0.5">
            {hoveredIdx !== null ? segments[hoveredIdx].label : centerLabel}
          </span>
        </div>
      </div>

      {/* Legend / Breakdown list */}
      <div className="flex-1 w-full space-y-1.5">
        {segments.map((seg, idx) => {
          const percent = ((seg.value / total) * 100).toFixed(0);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                isHovered ? 'bg-muted/40 font-medium' : 'hover:bg-muted/20'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: seg.colorVar }}
                />
                <span className="text-foreground text-xs truncate">{seg.label}</span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                <span className="text-foreground">{seg.value.toLocaleString()}</span>
                <span className="text-muted-foreground text-[10px]">({percent}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
