'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from 'src/component/website/bars/admin/Navbar';
import Sidebar from 'src/component/website/bars/admin/Sidebar';
import AdminModuleRouteGuard from 'src/component/admin/AdminModuleRouteGuard';

export default function AdminPanelChromeFrame({
    children,
    adminUser,
    isCreatorAdmin,
    websiteId,
    allowedModules,
    allowedPaths,
    adminPermissions,
}: {
    children: React.ReactNode;
    adminUser: any;
    isCreatorAdmin: boolean;
    websiteId: any;
    allowedModules: any;
    allowedPaths: any;
    adminPermissions: any;
}) {
    const pathname = usePathname() || '';
    const isFullScreenStudio = pathname.includes('/documents/editor') || pathname.includes('/templates/editor');

    if (isFullScreenStudio) {
        return (
            <div data-studio-canvas="true" className="h-screen w-screen overflow-hidden bg-bg text-fg">
                <AdminModuleRouteGuard
                    allowedModules={allowedModules}
                    allowedPaths={allowedPaths}
                    isDevAdmin={isCreatorAdmin}
                >
                    {children}
                </AdminModuleRouteGuard>
            </div>
        );
    }

    return (
        <div data-panel-theme="classic" className="min-h-screen bg-bg-subtle text-fg flex flex-col">
            <Navbar adminUser={adminUser} isCreatorAdmin={isCreatorAdmin} websiteId={websiteId} />
            <div className="flex flex-1 pt-11 min-h-[calc(100vh-2.75rem)]">
                <Sidebar
                    allowedModules={allowedModules}
                    allowedPaths={allowedPaths}
                    isDevAdmin={isCreatorAdmin}
                    adminPermissions={adminPermissions}
                />
                <main className="flex-1 w-full min-w-0 p-4">
                    <AdminModuleRouteGuard
                        allowedModules={allowedModules}
                        allowedPaths={allowedPaths}
                        isDevAdmin={isCreatorAdmin}
                    >
                        {children}
                    </AdminModuleRouteGuard>
                </main>
            </div>
        </div>
    );
}
