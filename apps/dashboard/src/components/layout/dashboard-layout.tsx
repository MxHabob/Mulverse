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
    <div className="flex h-dvh w-full bg-background text-foreground overflow-hidden font-sans antialiased">
      <Sidebar
        open={mobileNavigationOpen}
        onOpenChange={setMobileNavigationOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarCollapsed(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-background">
        <Header
          onOpenNavigation={() => setMobileNavigationOpen(true)}
          onShowSidebar={() => setSidebarCollapsed(false)}
          sidebarCollapsed={sidebarCollapsed}
        />

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-6 xl:p-8">
          <div className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
