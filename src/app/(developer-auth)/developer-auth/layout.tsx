import { redirect } from 'next/navigation';
import { getDeveloperSession } from 'src/lib/middleware/developer';
import { SITE_NAME } from 'src/lib/database/secret';

export const metadata: any = {
    title: `Login | ${SITE_NAME}`,
    description: `Authentication for ${SITE_NAME}.`,
};

export default async function DeveloperAuthLayout({ children }: any) {
    const session = await getDeveloperSession();
    if (session && session.isActive !== false) {
        redirect('/developer');
    }
    return (<div data-panel-theme="classic" className="min-h-screen bg-bg-subtle text-fg flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm">
        {children}
      </div>
    </div>);
}
