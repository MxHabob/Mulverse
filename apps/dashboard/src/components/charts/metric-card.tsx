import React from 'react';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Sparkline } from './sparkline';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  sparklineData?: number[];
  colorVar?: string;
  icon?: React.ElementType;
  onClick?: () => void;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  sparklineData,
  colorVar = 'var(--primary)',
  icon: Icon,
  onClick,
  className = '',
}) => {
  return (
    <Card
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `${title}: ${value}${subtitle ? `. ${subtitle}` : ''}` : undefined}
      onKeyDown={onClick ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      } : undefined}
      className={`bg-card border-border hover:border-primary/40 rounded-xl transition-all ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <CardContent className="p-4 space-y-2.5">
        {/* Top Header */}
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-xs font-medium text-muted-foreground">{title}</span>
          {Icon && <Icon className="h-4 w-4 text-muted-foreground/80" />}
        </div>

        {/* Value + Sparkline Row */}
        <div className="flex items-end justify-between gap-2">
          <div className="text-2xl font-semibold font-mono tracking-tight text-foreground">
            {value}
          </div>

          {sparklineData && sparklineData.length > 1 && (
            <div className="shrink-0">
              <Sparkline
                data={sparklineData}
                colorVar={colorVar}
                height={28}
                width={72}
              />
            </div>
          )}
        </div>

        {/* Subtitle / Context Note */}
        {subtitle && (
          <div className="text-[11px] text-muted-foreground font-mono truncate">
            {subtitle}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
