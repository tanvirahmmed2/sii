'use client';
import { useContext, useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Context } from 'src/component/helper/Context';
import Navbar from 'src/component/marketing/developer/Navbar';
import Sidebar from 'src/component/marketing/developer/Sidebar';
import LoadingScreen from 'src/component/common/LoadingScreen';
import { isDeveloperLinkAllowed } from 'src/lib/developer/navModules';
import useTranslation from 'next-translate/useTranslation';

export const ROLE_PERMISSIONS: any = {};

export default function DeveloperLayout({ children }: any) {
  const { t } = useTranslation('common');
  const { user, loading } = useContext<any>(Context);
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState<any>(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/developer-auth/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return <LoadingScreen fullScreen={true} label="Loading session..."/>;
  }
  if (!user) {
    return <LoadingScreen fullScreen={true} label="Redirecting to login..."/>;
  }

  const segments = pathname.split('/').filter(Boolean);
  const moduleName = (segments[1] || '').toLowerCase();
  const isAllowed = !segments[1] || isDeveloperLinkAllowed({ href: pathname }, user);

  if (!isAllowed) {
    return (<div data-panel-theme="classic" className="min-h-screen w-full bg-bg-subtle text-fg flex flex-col">
      <Navbar onToggleSidebar={() => setSidebarOpen((prev: any) => !prev)} currentUser={user}/>
      <div className="flex flex-1 pt-11 min-h-[calc(100vh-2.75rem)]">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} currentUser={user}/>
        <main className="flex-1 p-4 flex items-center justify-center">
          <div className="max-w-md w-full bg-surface border border-border p-6 text-center space-y-3">
            <h2 className="text-base font-bold text-fg border-b border-border pb-2">{t("Access Restricted")}</h2>
            <p className="text-xs text-fg-muted">
              Your account ({user.roleName || user.role_name || user.role || 'Developer'}) does not have permission to access the module <span className="font-mono">/{moduleName}</span>.
            </p>
            <div className="pt-2">
              <Link href="/developer" className="magic-btn-primary text-xs inline-block">
                {t("Return to Overview")}
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>);
  }

  const isBuilder = pathname.includes('/builder');
  if (isBuilder) {
    return <div data-studio-canvas="true" className="h-screen w-screen overflow-hidden bg-bg text-fg">{children}</div>;
  }

  return (<div data-panel-theme="classic" className="min-h-screen w-full bg-bg-subtle text-fg flex flex-col">
    <Navbar onToggleSidebar={() => setSidebarOpen((prev: any) => !prev)} currentUser={user}/>
    <div className="flex flex-1 pt-11 min-h-[calc(100vh-2.75rem)]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} currentUser={user}/>
      <main className="flex-1 min-w-0 p-4 w-full space-y-4">
        {children}
      </main>
    </div>
  </div>);
}
