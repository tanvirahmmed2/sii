'use client';
import React, { useState } from 'react';
import OfficerNavbar from './Navbar';
import OfficerSidebar from './Sidebar';
export default function OfficerShell({ children }: any) {
    const [sidebarOpen, setSidebarOpen] = useState<any>(false);
    return (<div data-panel-theme="classic" className="min-h-screen bg-bg-subtle text-fg flex flex-col">
      <OfficerNavbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}/>

      <div className="flex flex-1 relative pt-11 min-h-[calc(100vh-2.75rem)]">
        <OfficerSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}/>

        <main className="flex-1 w-full min-w-0 p-4">
          {children}
        </main>
      </div>
    </div>);
}
