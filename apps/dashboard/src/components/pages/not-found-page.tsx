import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, Home } from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
      <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-6">
        <FileQuestion className="h-8 w-8 text-indigo-400" />
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">Page Not Found</h1>
      <p className="text-sm text-slate-400 max-w-md mb-6">
        The route you requested does not exist or has been moved within the platform console.
      </p>
      <Link to="/overview">
        <Button className="h-9 gap-2 bg-indigo-600 hover:bg-indigo-500 text-xs">
          <Home className="h-4 w-4" />
          <span>Return to Overview</span>
        </Button>
      </Link>
    </div>
  );
};
