import React from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { ApplicationNavigation } from '@/components/layout/application-navigation';
import { Header } from '@/components/layout/header';

export const DashboardLayout: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background font-sans antialiased text-foreground">
      <Header />
      <ApplicationNavigation productId={productId} />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-5 sm:px-5 sm:py-6 lg:px-7 lg:py-8">
        <div className="mx-auto w-full max-w-screen-2xl space-y-5 sm:space-y-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
