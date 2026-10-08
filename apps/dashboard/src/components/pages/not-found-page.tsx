import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8 space-y-4">
      <div className="h-12 w-12 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground">
        <FileQuestion className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h1 className="text-base font-bold text-foreground">Resource Not Found</h1>
        <p className="text-xs text-muted-foreground max-w-sm font-mono">
          [ 404: ROUTE_UNDEFINED ]
        </p>
      </div>
      <Link to="/overview">
        <Button size="sm" className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Overview</span>
        </Button>
      </Link>
    </div>
  );
};
