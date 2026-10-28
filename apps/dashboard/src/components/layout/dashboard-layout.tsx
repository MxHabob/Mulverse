import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { useUiStore } from '@/lib/store';

export const DashboardLayout: React.FC = () => {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background font-sans antialiased text-foreground">
      <Sidebar
        open={mobileNavigationOpen}
        onOpenChange={setMobileNavigationOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarCollapsed(true)}
      />

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <Header
          onOpenNavigation={() => setMobileNavigationOpen(true)}
          onShowSidebar={() => setSidebarCollapsed(false)}
          sidebarCollapsed={sidebarCollapsed}
        />

        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-5 sm:px-5 sm:py-6 lg:px-7 lg:py-8">
          <div className="mx-auto w-full max-w-screen-2xl space-y-5 sm:space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
