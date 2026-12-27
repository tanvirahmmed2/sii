'use client';
import React from 'react';
import { Config, Viewports } from 'src/lib/grapesjs/types';
import { ThemeSurface } from 'src/lib/themes/types';
import { useTenantTheme } from 'src/component/themes/TenantThemeContext';
import { calculateColorShades } from 'src/lib/utils/colors';
import { getWebsiteFontStack, NORMAL_SYSTEM_SANS_STACK } from 'src/lib/themes/fonts';
import { sanitizeCustomCss } from 'src/lib/themes/validation';
import { ATOMIC_COMPONENTS } from './blocks/AtomicBlocks';

export const PUCK_RESPONSIVE_VIEWPORTS: Viewports = [
  { width: '100%', height: 'auto', label: 'Full (100%)' },
  { width: 1280, height: 'auto', label: 'Desktop (1280px)' },
  { width: 1024, height: 'auto', label: 'Laptop (1024px)' },
  { width: 768, height: 'auto', label: 'Tablet (768px)' },
  { width: 390, height: 'auto', label: 'Mobile (390px)' },
];

function ThemeRootCanvas({
  children,
  surface,
  editorPreview = false,
}: {
  children: React.ReactNode;
  surface?: ThemeSurface;
  editorPreview?: boolean;
}) {
  const { designTokens, cardStyles, previewDarkMode } = useTenantTheme();
  const primaryShades = calculateColorShades(designTokens?.primaryColor, '#1e40af');
  const secondaryShades = calculateColorShades(designTokens?.secondaryColor, '#0f172a');
  const headingStack = getWebsiteFontStack(designTokens?.headingFont, NORMAL_SYSTEM_SANS_STACK);
  const bodyStack = getWebsiteFontStack(designTokens?.bodyFont, NORMAL_SYSTEM_SANS_STACK);
  const customCss = sanitizeCustomCss(
    [designTokens?.customCss || '', cardStyles?.customCss || ''].filter(Boolean).join('\n')
  );

  const scopedCss = `
    .tenant-home-theme-scope {
      --brand-primary: ${primaryShades.base};
      --brand-secondary: ${secondaryShades.base};
      --brand-accent: ${designTokens?.accentColor || '#f59e0b'};
      --font-heading: ${headingStack};
      --primary: ${primaryShades.base};
      --primary-light: ${primaryShades.light};
      --primary-dark: ${primaryShades.dark};
      --secondary: ${secondaryShades.base};
      --secondary-light: ${secondaryShades.light};
      --secondary-dark: ${secondaryShades.dark};
      --theme-accent: ${designTokens?.accentColor || '#f59e0b'};
      --theme-bg: ${designTokens?.backgroundColor || '#f8fafc'};
      --theme-surface: ${designTokens?.surfaceColor || '#ffffff'};
      --theme-text: ${designTokens?.textColor || '#0f172a'};
      --theme-muted: ${designTokens?.mutedTextColor || '#475569'};
      --theme-border: ${designTokens?.borderColor || '#e2e8f0'};
      --theme-radius: ${designTokens?.borderRadius || '16px'};
      --theme-btn-radius: ${designTokens?.buttonRadius || '12px'};
      font-family: ${bodyStack};
    }
    html.dark .tenant-home-theme-scope,
    .tenant-home-theme-scope.dark {
      --theme-bg: #020617;
      --theme-surface: #0f172a;
      --theme-text: #f1f5f9;
      --theme-muted: #94a3b8;
      --theme-border: #1e293b;
      background-color: #020617;
      color: #f1f5f9;
    }
    .tenant-home-theme-scope h1,
    .tenant-home-theme-scope h2,
    .tenant-home-theme-scope h3,
    .tenant-home-theme-scope h4 {
      font-family: ${headingStack};
    }
    ${customCss}
  `;

  const surfaceCls = !editorPreview
    ? surface === 'sidebar'
      ? 'tenant-sidebar-root bg-transparent text-inherit w-full h-full flex flex-col min-h-0'
      : 'bg-transparent text-inherit w-full'
    : 'bg-transparent text-fg w-full min-h-full';

  return (
    <div
      className={`tenant-home-theme-scope ${previewDarkMode ? 'dark' : ''} ${surfaceCls} transition-colors`}
      style={{
        ['--primary' as any]: primaryShades.base,
        ['--primary-light' as any]: primaryShades.light,
        ['--primary-dark' as any]: primaryShades.dark,
        ['--secondary' as any]: secondaryShades.base,
        ['--secondary-light' as any]: secondaryShades.light,
        ['--secondary-dark' as any]: secondaryShades.dark,
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: scopedCss }} />
      {children}
    </div>
  );
}

export const FULL_THEME_PUCK_CONFIG: Config<any> = {
  root: {
    render: ({ children }: any) => <ThemeRootCanvas>{children}</ThemeRootCanvas>,
  },
  components: ATOMIC_COMPONENTS,
};

export function getPuckConfigForSurface(
  surface: ThemeSurface,
  options: { editorPreview?: boolean } = {}
): Config<any> {
  const editorPreview = Boolean(options.editorPreview);

  if (surface === 'navbar') {
    return {
      root: {
        render: ({ children }: any) => (
          <ThemeRootCanvas surface="navbar" editorPreview={editorPreview}>
            {children}
          </ThemeRootCanvas>
        ),
      },
      categories: {
        chrome: { title: 'Navbar Chrome', components: ['Navbar', 'NavbarDropdown'] },
        layout: { title: 'Layout', components: ['Container', 'FlexBox', 'GridBox', 'Divider', 'Spacer'] },
        content: { title: 'Content', components: ['Heading', 'Text', 'Button', 'Link', 'Image', 'Badge', 'Icon'] },
      },
      components: ATOMIC_COMPONENTS,
    };
  }

  if (surface === 'footer') {
    return {
      root: {
        render: ({ children }: any) => (
          <ThemeRootCanvas surface="footer" editorPreview={editorPreview}>
            {children}
          </ThemeRootCanvas>
        ),
      },
      categories: {
        chrome: { title: 'Footer Chrome', components: ['Footer'] },
        layout: { title: 'Layout', components: ['Section', 'Container', 'FlexBox', 'GridBox', 'Divider', 'Spacer'] },
        content: { title: 'Content', components: ['Heading', 'Text', 'Button', 'Link', 'Image', 'Badge', 'Icon'] },
      },
      components: ATOMIC_COMPONENTS,
    };
  }

  if (surface === 'sidebar') {
    return {
      root: {
        render: ({ children }: any) => (
          <ThemeRootCanvas surface="sidebar" editorPreview={editorPreview}>
            {children}
          </ThemeRootCanvas>
        ),
      },
      categories: {
        chrome: { title: 'Sidebar Chrome', components: ['Sidebar'] },
        layout: { title: 'Layout', components: ['Container', 'FlexBox', 'Divider', 'Spacer'] },
        content: { title: 'Content', components: ['Heading', 'Text', 'Button', 'Link', 'Image', 'Badge', 'Icon'] },
      },
      components: ATOMIC_COMPONENTS,
    };
  }

  if (surface === 'cards') {
    return {
      root: {
        render: ({ children }: any) => (
          <ThemeRootCanvas editorPreview={editorPreview}>
            <div className="w-full p-4 flex items-center justify-center">{children}</div>
          </ThemeRootCanvas>
        ),
      },
      categories: {
        cardPrimitives: {
        title: 'Card & Document Layers',
        components: ['CardCanvas', 'TextLayer', 'ImageLayer', 'QrLayer', 'BarcodeLayer', 'SignatureLayer', 'ShapeLayer'],
      },
      data: { title: 'Data Binding', components: ['DataList', 'DataField', 'DynamicField', 'DynamicList', 'DataLoop'] },
        layout: { title: 'Layout', components: ['Container', 'FlexBox', 'GridBox', 'Divider', 'Spacer'] },
        content: { title: 'Content', components: ['Heading', 'Text', 'Button', 'Link', 'Image', 'Badge', 'Icon'] },
      },
      components: ATOMIC_COMPONENTS,
    };
  }

  return {
    root: FULL_THEME_PUCK_CONFIG.root,
    categories: {
      layout: {
        title: 'Layout & Structure',
        components: ['Section', 'Container', 'FlexBox', 'GridBox', 'Divider', 'Spacer'],
      },
      content: {
        title: 'Content & Media',
        components: ['Heading', 'Text', 'Button', 'Link', 'Image', 'Badge', 'Icon'],
      },
      data: {
        title: 'Dynamic Data Binding',
        components: ['DataList', 'DataField', 'DynamicList', 'DynamicField'],
      },
      cardPrimitives: {
        title: 'Card & Document Layers',
        components: ['CardCanvas', 'TextLayer', 'ImageLayer', 'QrLayer', 'BarcodeLayer', 'SignatureLayer', 'ShapeLayer'],
      },
      chrome: {
        title: 'Chrome Containers',
        components: ['Navbar', 'NavbarDropdown', 'Sidebar', 'Footer'],
      },
    },
    components: ATOMIC_COMPONENTS,
  };
}
