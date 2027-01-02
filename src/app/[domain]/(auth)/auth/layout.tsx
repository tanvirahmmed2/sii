import LanguageSwitcher from 'src/component/common/LanguageSwitcher';

export const metadata: any = {
    title: 'Login',
    description: 'Account authentication.',
};
export default function CampusAuthLayout({ children }: any) {
    return (
        <div data-panel-theme="classic" className="relative min-h-screen bg-bg-subtle text-fg">
            <div className="fixed top-3 right-3 z-40">
                <LanguageSwitcher variant="compact" scope="website" />
            </div>
            {children}
        </div>
    );
}
