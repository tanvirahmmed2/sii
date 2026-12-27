'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
    FiArrowLeft,
    FiCheck,
    FiGlobe,
    FiGrid,
    FiImage,
    FiLayers,
    FiLayout,
    FiMoon,
    FiNavigation,
    FiPlus,
    FiRefreshCw,
    FiSave,
    FiSidebar,
    FiSliders,
    FiStar,
    FiSun,
    FiTrash2,
    FiUploadCloud,
    FiX,
} from 'react-icons/fi';
import {
    DEFAULT_CARD_STYLES,
    DEFAULT_DESIGN_TOKENS,
    normalizePuckData,
    ThemeCardRecord,
    ThemeCardStyles,
    ThemeDesignTokens,
    ThemeImageRecord,
    ThemePageRecord,
    ThemeSurface,
} from 'src/lib/themes/types';
import { buildDefaultCardPuckData, getCardSchemaSpec, WEBSITE_CARD_SCHEMAS } from 'src/lib/themes/cardSchemas';
import { THEME_STARTER_BLUEPRINTS } from 'src/lib/themes/presets';
import { TenantThemeContext, TenantThemeContextValue } from './TenantThemeContext';
import { CardRecordContext } from './CardRecordContext';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import { GrapesStudio } from 'src/lib/grapesjs/GrapesStudio';
import { sanitizeCustomCss, sanitizeSafeUrl } from 'src/lib/themes/validation';
import { toGrapesDocument } from 'src/lib/grapesjs/converter';
import { calculateColorShades } from 'src/lib/utils/colors';
import useTranslation from 'next-translate/useTranslation';

export interface GrapesThemeStudioProps {
    mode: 'developer' | 'creator';
    themeId: number;
    creatorId?: string | number;
    backHref: string;
    canEdit?: boolean;
}

const SURFACE_TABS: Array<{ id: ThemeSurface; label: string; icon: any }> = [
    { id: 'pages', label: 'Pages', icon: FiLayout },
    { id: 'navbar', label: 'Navbar', icon: FiNavigation },
    { id: 'footer', label: 'Footer', icon: FiGrid },
    { id: 'sidebar', label: 'Sidebar', icon: FiSidebar },
    { id: 'cards', label: 'Cards & Tokens', icon: FiSliders },
];

export default function GrapesThemeStudio({
    mode,
    themeId,
    creatorId,
    backHref,
    canEdit = true,
}: GrapesThemeStudioProps) {
    const { t } = useTranslation('common');
    const apiBase = useMemo(
        () => (mode === 'developer' ? `/api/developer/themes/${themeId}` : `/api/creator/themes/${themeId}`),
        [mode, themeId]
    );
    const pagesApi = `${apiBase}/pages`;
    const cardsApi = `${apiBase}/cards`;
    const imagesApi = mode === 'developer' ? `/api/developer/themes/${themeId}/images` : '';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const [themeName, setThemeName] = useState('');
    const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('draft');
    const [isDefault, setIsDefault] = useState(false);
    const [designTokens, setDesignTokens] = useState<ThemeDesignTokens>(DEFAULT_DESIGN_TOKENS);
    const [cardStyles, setCardStyles] = useState<ThemeCardStyles>(DEFAULT_CARD_STYLES);
    const [announcementCard, setAnnouncementCard] = useState<Record<string, any>>({});

    const [navbarData, setNavbarData] = useState<any>(normalizePuckData(null));
    const [footerData, setFooterData] = useState<any>(normalizePuckData(null));
    const [sidebarData, setSidebarData] = useState<any>(normalizePuckData(null));

    const [pages, setPages] = useState<ThemePageRecord[]>([]);
    const [selectedPageId, setSelectedPageId] = useState<number | null>(null);
    const [cards, setCards] = useState<ThemeCardRecord[]>([]);
    const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
    const [activeSurface, setActiveSurface] = useState<ThemeSurface>('pages');
    const [previewDarkMode, setPreviewDarkMode] = useState(false);
    const [canvasRevision, setCanvasRevision] = useState(0);

    // Creator website assignment & developer live API preview websites
    const [websites, setWebsites] = useState<any[]>([]);
    const [previewWebsites, setPreviewWebsites] = useState<Array<{ id: number; name: string; slug?: string }>>([]);
    const [selectedWebsiteId, setSelectedWebsiteId] = useState('');
    const [isAppliedToWebsite, setIsAppliedToWebsite] = useState(false);

    // Sub-panels
    const [showNewPageBar, setShowNewPageBar] = useState(false);
    const [newPageTitle, setNewPageTitle] = useState('');
    const [newPageSlug, setNewPageSlug] = useState('');

    const [showNewCardBar, setShowNewCardBar] = useState(false);
    const [newCardTitle, setNewCardTitle] = useState('');
    const [newCardKey, setNewCardKey] = useState('notice');
    const [newCardTable, setNewCardTable] = useState('website_notices');

    const [showTokensBar, setShowTokensBar] = useState(false);
    const [showImagesBar, setShowImagesBar] = useState(false);
    const [imagesFilterMode, setImagesFilterMode] = useState<'all' | 'unused'>('all');
    const [themeImages, setThemeImages] = useState<ThemeImageRecord[]>([]);
    const [unusedImageIds, setUnusedImageIds] = useState<Set<number>>(new Set());
    const [uploadingAsset, setUploadingAsset] = useState(false);
    const [newAssetTitle, setNewAssetTitle] = useState('');

    const currentDraftRef = useRef<any>(null);

    const activePage = useMemo(
        () => pages.find((p) => Number(p.id) === Number(selectedPageId)) || pages[0] || null,
        [pages, selectedPageId]
    );
    const activeCard = useMemo(
        () => cards.find((c) => Number(c.id) === Number(selectedCardId)) || cards[0] || null,
        [cards, selectedCardId]
    );

    const loadTheme = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await fetch(apiBase, { cache: 'no-store' });
            const json = await res.json();
            if (!res.ok || !json?.success || !json.theme) {
                throw new Error(json?.error || 'Failed to load theme');
            }
            const th = json.theme;
            setThemeName(th.name || `Theme #${themeId}`);
            setStatus(th.status || (th.is_published ? 'published' : 'draft'));
            setIsDefault(Boolean(th.is_default));
            setDesignTokens({ ...DEFAULT_DESIGN_TOKENS, ...(th.design_tokens || {}) });
            setCardStyles({ ...DEFAULT_CARD_STYLES, ...(th.card_styles || {}) });
            setAnnouncementCard(th.announcement_card || {});
            setNavbarData(th.navbar_data || normalizePuckData(null));
            setFooterData(th.footer_data || normalizePuckData(null));
            setSidebarData(th.sidebar_data || normalizePuckData(null));
            const loadedPages: ThemePageRecord[] = Array.isArray(th.pages) ? th.pages : [];
            setPages(loadedPages);
            setSelectedPageId((prev) =>
                prev && loadedPages.some((p) => Number(p.id) === Number(prev))
                    ? prev
                    : (loadedPages.find((p) => p.is_homepage)?.id ?? loadedPages[0]?.id ?? null)
            );
            const loadedCards: ThemeCardRecord[] = Array.isArray(th.cards) ? th.cards : [];
            setCards(loadedCards);
            setSelectedCardId((prev) =>
                prev && loadedCards.some((c) => Number(c.id) === Number(prev)) ? prev : (loadedCards[0]?.id ?? null)
            );
            setThemeImages(Array.isArray(th.images) ? th.images : []);
            if (Array.isArray(json.websites)) {
                setPreviewWebsites(json.websites.map((w: any) => ({ id: Number(w.id), name: String(w.name || w.slug || `Site #${w.id}`), slug: w.slug })));
            }
            if (th.website_id) setSelectedWebsiteId(String(th.website_id));
            setIsAppliedToWebsite(Boolean(th.is_active && th.website_id));
        } catch (err: any) {
            setError(err?.message || 'Network error loading theme');
        } finally {
            setLoading(false);
        }
    }, [apiBase, themeId]);

    const loadThemeImages = useCallback(async () => {
        if (!imagesApi) return;
        try {
            const res = await fetch(`${imagesApi}?check_usage=1`, { cache: 'no-store' });
            const json = await res.json();
            if (res.ok && json?.success) {
                setThemeImages(Array.isArray(json.images) ? json.images : []);
                const unused = new Set<number>();
                for (const img of json.images || []) {
                    if (img.is_used === false || Number(img.usage_count) === 0) unused.add(Number(img.id));
                }
                setUnusedImageIds(unused);
            }
        } catch {
            // Non-blocking image metadata fetch
        }
    }, [imagesApi]);

    useEffect(() => {
        loadTheme();
    }, [loadTheme]);

    useEffect(() => {
        if (imagesApi && showImagesBar) loadThemeImages();
    }, [imagesApi, showImagesBar, loadThemeImages]);

    useEffect(() => {
        if (mode !== 'creator' || !creatorId) return;
        fetch(`/api/creator/websites`, { cache: 'no-store' })
            .then((r) => r.json())
            .then((json) => {
                if (json?.success && Array.isArray(json.websites)) {
                    setWebsites(json.websites);
                }
            })
            .catch(() => {});
    }, [mode, creatorId]);

    const flash = (msg: string) => {
        setNotice(msg);
        setTimeout(() => setNotice(''), 3500);
    };

    const handleSaveSurface = async (serializedTree?: any) => {
        if (!canEdit || saving) return;
        const payloadData = serializedTree ?? currentDraftRef.current;
        setSaving(true);
        setError('');
        try {
            if (activeSurface === 'pages' && activePage) {
                const res = await fetch(pagesApi, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        id: activePage.id,
                        title: activePage.title,
                        slug: activePage.slug,
                        page_type: activePage.page_type,
                        is_homepage: activePage.is_homepage,
                        is_published: activePage.is_published,
                        sort_order: activePage.sort_order,
                        puck_data: payloadData ?? activePage.puck_data,
                    }),
                });
                const json = await res.json();
                if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to save page');
                if (json.page) {
                    setPages((prev) => prev.map((p) => (Number(p.id) === Number(json.page.id) ? json.page : p)));
                }
                flash(`Saved page "${activePage.title}"`);
            } else if (activeSurface === 'cards' && activeCard) {
                const res = await fetch(cardsApi, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        id: activeCard.id,
                        title: activeCard.title,
                        card_key: activeCard.card_key,
                        source_table: activeCard.source_table,
                        is_active: activeCard.is_active,
                        sort_order: activeCard.sort_order,
                        puck_data: payloadData ?? activeCard.puck_data,
                    }),
                });
                const json = await res.json();
                if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to save card');
                if (json.card) {
                    setCards((prev) => prev.map((c) => (Number(c.id) === Number(json.card.id) ? json.card : c)));
                }
                flash(`Saved card "${activeCard.title}"`);
            } else {
                const patchBody: Record<string, any> = {
                    design_tokens: {
                        ...designTokens,
                        customCss: sanitizeCustomCss(designTokens.customCss || ''),
                    },
                    card_styles: {
                        ...cardStyles,
                        customCss: sanitizeCustomCss(cardStyles.customCss || ''),
                    },
                    announcement_card: announcementCard,
                };
                if (activeSurface === 'navbar') patchBody.navbar_data = payloadData ?? navbarData;
                if (activeSurface === 'footer') patchBody.footer_data = payloadData ?? footerData;
                if (activeSurface === 'sidebar') patchBody.sidebar_data = payloadData ?? sidebarData;
                const res = await fetch(apiBase, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(patchBody),
                });
                const json = await res.json();
                if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to save theme');
                if (activeSurface === 'navbar' && payloadData) setNavbarData(payloadData);
                if (activeSurface === 'footer' && payloadData) setFooterData(payloadData);
                if (activeSurface === 'sidebar' && payloadData) setSidebarData(payloadData);
                flash(`Saved ${activeSurface} configuration`);
            }
        } catch (err: any) {
            setError(err?.message || 'Save failed');
        } finally {
            setSaving(false);
        }
    };

    const handleSaveTokensOnly = async () => {
        if (!canEdit || saving) return;
        setSaving(true);
        setError('');
        try {
            const res = await fetch(apiBase, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: themeName.trim() || undefined,
                    status: isDefault ? 'published' : status,
                    is_published: isDefault ? true : status === 'published',
                    design_tokens: {
                        ...designTokens,
                        customCss: sanitizeCustomCss(designTokens.customCss || ''),
                    },
                    card_styles: {
                        ...cardStyles,
                        customCss: sanitizeCustomCss(cardStyles.customCss || ''),
                    },
                    announcement_card: announcementCard,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to save tokens');
            flash('Saved design tokens & announcement settings');
        } catch (err: any) {
            setError(err?.message || 'Failed to save tokens');
        } finally {
            setSaving(false);
        }
    };

    const handleCreatePage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canEdit || !newPageTitle.trim()) return;
        setSaving(true);
        try {
            const res = await fetch(pagesApi, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newPageTitle.trim(),
                    slug: newPageSlug.trim() || undefined,
                    is_published: true,
                    is_homepage: pages.length === 0,
                    puck_data: normalizePuckData(null),
                }),
            });
            const json = await res.json();
            if (!res.ok || !json?.success || !json.page) throw new Error(json?.error || 'Failed to create page');
            setPages((prev) => [...prev, json.page]);
            setSelectedPageId(Number(json.page.id));
            setNewPageTitle('');
            setNewPageSlug('');
            setShowNewPageBar(false);
            setCanvasRevision((v) => v + 1);
            flash(`Created page "${json.page.title}"`);
        } catch (err: any) {
            setError(err?.message || 'Failed to create page');
        } finally {
            setSaving(false);
        }
    };

    const handleDeletePage = async (page: ThemePageRecord) => {
        if (!canEdit) return;
        try {
            const res = await fetch(`${pagesApi}?pageId=${page.id}`, { method: 'DELETE' });
            const json = await res.json();
            if (!res.ok || !json?.success) throw new Error(json?.error || 'Delete failed');
            setPages((prev) => prev.filter((p) => Number(p.id) !== Number(page.id)));
            flash(`Deleted page "${page.title}"`);
        } catch (err: any) {
            setError(err?.message || 'Delete failed');
        }
    };

    const handleSetHomepage = async (page: ThemePageRecord) => {
        if (!canEdit) return;
        try {
            const res = await fetch(pagesApi, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: page.id,
                    title: page.title,
                    slug: page.slug,
                    is_homepage: true,
                    is_published: true,
                    puck_data: page.puck_data,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to set homepage');
            setPages((prev) => prev.map((p) => ({ ...p, is_homepage: Number(p.id) === Number(page.id) })));
            flash(`"${page.title}" is now the homepage`);
        } catch (err: any) {
            setError(err?.message || 'Failed to set homepage');
        }
    };

    const handleApplyBlueprint = async (blueprintKey: string) => {
        if (!canEdit || !activePage) return;
        const bp = (THEME_STARTER_BLUEPRINTS as Record<string, any>)[blueprintKey];
        if (!bp?.puck_data) return;
        const gjsDoc = toGrapesDocument(bp.puck_data);
        currentDraftRef.current = gjsDoc;
        setPages((prev) => prev.map((p) => (Number(p.id) === Number(activePage.id) ? { ...p, puck_data: gjsDoc as any } : p)));
        setCanvasRevision((v) => v + 1);
        flash(`Applied blueprint "${bp.label || blueprintKey}" — click Save to persist`);
    };

    const handleCreateCard = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canEdit || !newCardTitle.trim()) return;
        try {
            const res = await fetch(cardsApi, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newCardTitle.trim(),
                    card_key: newCardKey.trim(),
                    source_table: newCardTable,
                    is_active: true,
                    puck_data: (() => {
                        const spec = getCardSchemaSpec(newCardKey.trim()) || WEBSITE_CARD_SCHEMAS[0];
                        return spec ? buildDefaultCardPuckData(spec) : normalizePuckData(null);
                    })(),
                }),
            });
            const json = await res.json();
            if (!res.ok || !json?.success || !json.card) throw new Error(json?.error || 'Failed to create card');
            setCards((prev) => [...prev, json.card]);
            setSelectedCardId(Number(json.card.id));
            setShowNewCardBar(false);
            setNewCardTitle('');
            setCanvasRevision((v) => v + 1);
            flash(`Created card "${json.card.title}"`);
        } catch (err: any) {
            setError(err?.message || 'Failed to create card');
        }
    };

    const handleUploadThemeAsset = async (file: File | null) => {
        if (!file || !imagesApi || !canEdit) return;
        setUploadingAsset(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('title', newAssetTitle.trim() || file.name.replace(/\.[^.]+$/, ''));
            const res = await fetch(imagesApi, { method: 'POST', body: fd });
            const json = await res.json();
            if (!res.ok || !json?.success || !json.image) throw new Error(json?.error || 'Upload failed');
            setThemeImages((prev) => [json.image, ...prev]);
            setNewAssetTitle('');
            flash('Image uploaded to Cloudinary & theme library');
            loadThemeImages();
        } catch (err: any) {
            setError(err?.message || 'Upload failed');
        } finally {
            setUploadingAsset(false);
        }
    };

    const handleDeleteThemeAsset = async (asset: ThemeImageRecord) => {
        if (!imagesApi || !canEdit) return;
        try {
            const res = await fetch(`${imagesApi}?imageId=${asset.id}&force=1`, { method: 'DELETE' });
            const json = await res.json();
            if (!res.ok || !json?.success) throw new Error(json?.error || 'Delete failed');
            setThemeImages((prev) => prev.filter((img) => Number(img.id) !== Number(asset.id)));
            flash('Deleted image from Cloudinary & theme');
        } catch (err: any) {
            setError(err?.message || 'Delete failed');
        }
    };

    const handleApplyToWebsite = async () => {
        if (mode !== 'creator' || !selectedWebsiteId) return;
        setSaving(true);
        try {
            const res = await fetch('/api/creator/themes', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'apply_to_website',
                    website_id: Number(selectedWebsiteId),
                    creator_theme_id: themeId,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to apply theme');
            setIsAppliedToWebsite(true);
            flash('Theme applied to live website!');
        } catch (err: any) {
            setError(err?.message || 'Apply failed');
        } finally {
            setSaving(false);
        }
    };

    const handleSeedDemoCards = async () => {
        if (!canEdit || saving) return;
        setSaving(true);
        setError('');
        try {
            const res = await fetch(cardsApi, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'seed_cards' }),
            });
            const json = await res.json();
            if (!res.ok || !json?.success) throw new Error(json?.error || 'Failed to seed demo cards');
            if (Array.isArray(json.cards)) {
                setCards(json.cards);
                setSelectedCardId((prev) => prev || (json.cards[0]?.id ?? null));
            }
            flash(`Seeded ${Number(json.added || 0)} demo card(s)`);
        } catch (err: any) {
            setError(err?.message || 'Seed cards failed');
        } finally {
            setSaving(false);
        }
    };

    const activeSurfaceData = useMemo(() => {
        if (activeSurface === 'navbar') return navbarData;
        if (activeSurface === 'footer') return footerData;
        if (activeSurface === 'sidebar') return sidebarData;
        if (activeSurface === 'cards') return activeCard?.puck_data || normalizePuckData(null);
        return activePage?.puck_data || normalizePuckData(null);
    }, [activeSurface, navbarData, footerData, sidebarData, activeCard, activePage]);

    const primaryShades = useMemo(
        () => calculateColorShades(designTokens.primaryColor, '#1e40af'),
        [designTokens.primaryColor]
    );
    const secondaryShades = useMemo(
        () => calculateColorShades(designTokens.secondaryColor, '#0f172a'),
        [designTokens.secondaryColor]
    );

    const previewThemeCtx: TenantThemeContextValue = useMemo(
        () => ({
            hasCustomTheme: true,
            activeTheme: {
                id: themeId,
                creator_id: Number(creatorId || 0),
                name: themeName,
                slug: 'studio-preview',
                category: 'Academic',
                design_tokens: designTokens,
                card_styles: cardStyles,
                navbar_data: navbarData,
                footer_data: footerData,
                sidebar_data: sidebarData,
                announcement_card: announcementCard,
                is_active: true,
                pages,
                cards,
                images: themeImages,
            },
            designTokens,
            cardStyles,
            pages,
            cards,
            findCardByKey: (k: string) => cards.find((c) => c.card_key === k) || null,
            homepage: pages.find((p) => p.is_homepage) || pages[0] || null,
            findPageBySlug: (slug: string) =>
                pages.find((p) => String(p.slug || '').toLowerCase() === String(slug || '').toLowerCase()) || null,
            refreshTheme: async () => {
                await loadTheme();
            },
            images: themeImages,
            previewDarkMode,
            domainSlug: 'preview',
        }),
        [themeId, creatorId, themeName, designTokens, cardStyles, navbarData, footerData, sidebarData, announcementCard, pages, cards, themeImages, previewDarkMode, loadTheme]
    );

    const previewWebsiteCtx = useMemo(
        () => ({
            isPreview: true,
            website: {
                id: 0,
                name: themeName || 'Campus Preview',
                slug: 'preview',
                primary_color: primaryShades.base,
                secondary_color: secondaryShades.base,
                contact_email: 'admissions@campus.edu',
                contact_phone: '+880 1700-000000',
                address: '120 Academic Avenue',
            },
            websiteSettings: { school_name: themeName || 'Campus Preview' },
            slug: 'preview',
            tenantUrl: (p: string) => sanitizeSafeUrl(p, '#'),
            getApiEndpoint: (ep: string) => `/api/preview/${String(ep || '').replace(/^\/+/, '')}`,
            primaryColor: primaryShades.base,
            secondaryColor: secondaryShades.base,
            isDark: previewDarkMode,
            toggleTheme: () => setPreviewDarkMode((v) => !v),
            sidebar: false,
            setSidebar: () => {},
            departments: [],
            classes: [],
            clubs: [],
        }),
        [themeName, primaryShades.base, secondaryShades.base, previewDarkMode]
    );

    const visibleImages = imagesFilterMode === 'unused'
        ? themeImages.filter((img) => unusedImageIds.has(Number(img.id)))
        : themeImages;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-bg text-fg-muted text-xs">
                {t('Loading GrapesJS Theme Studio...')}
            </div>
        );
    }

    return (
        <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden bg-bg text-fg">
            {/* Top Bar */}
            <header className="px-3 sm:px-4 py-2 border-b border-border bg-surface flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                    <Link href={backHref} className="magic-btn-secondary px-2.5 py-1.5 text-xs font-medium">
                        <FiArrowLeft className="w-3.5 h-3.5" />
                        {t('Back')}
                    </Link>
                    <input
                        type="text"
                        value={themeName}
                        readOnly={!canEdit}
                        onChange={(e) => setThemeName(e.target.value)}
                        className="input-style py-1 px-2.5 text-xs font-semibold w-44 sm:w-56"
                    />
                    <span className="magic-pill magic-pill-primary text-[10px] font-mono uppercase">GrapesJS</span>
                    {isDefault && <FiStar className="w-3.5 h-3.5 text-secondary" title="Default theme" />}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                    {SURFACE_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeSurface === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    setActiveSurface(tab.id);
                                    setCanvasRevision((v) => v + 1);
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                                    active
                                        ? 'bg-primary text-light border-primary'
                                        : 'bg-surface text-fg-muted border-border hover:text-fg hover:bg-surface-hover'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span className="hidden md:inline">{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setPreviewDarkMode((v) => !v)}
                        className="magic-btn-secondary px-2 py-1.5 text-xs cursor-pointer"
                        title="Toggle preview dark mode"
                    >
                        {previewDarkMode ? <FiSun className="w-3.5 h-3.5" /> : <FiMoon className="w-3.5 h-3.5" />}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setShowTokensBar((v) => !v);
                            setShowImagesBar(false);
                        }}
                        className={`magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer ${showTokensBar ? 'border-primary text-primary' : ''}`}
                    >
                        <FiSliders className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tokens</span>
                    </button>
                    <Link
                        href={`/themes/${themeId}/preview`}
                        target="_blank"
                        className="magic-btn-secondary px-2.5 py-1.5 text-xs"
                        title="Open storefront preview"
                    >
                        <FiGlobe className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Preview</span>
                    </Link>
                    {imagesApi && (
                        <button
                            type="button"
                            onClick={() => {
                                setShowImagesBar((v) => !v);
                                setShowTokensBar(false);
                            }}
                            className={`magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer ${showImagesBar ? 'border-primary text-primary' : ''}`}
                        >
                            <FiImage className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Images ({themeImages.length})</span>
                        </button>
                    )}
                    {mode === 'creator' && websites.length > 0 && (
                        <div className="flex items-center gap-1">
                            <select
                                value={selectedWebsiteId}
                                onChange={(e) => setSelectedWebsiteId(e.target.value)}
                                className="input-style py-1 px-2 text-xs max-w-[140px]"
                            >
                                <option value="">Assign site...</option>
                                {websites.map((w: any) => (
                                    <option key={w.id} value={w.id}>{w.name}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                disabled={!selectedWebsiteId || saving}
                                onClick={handleApplyToWebsite}
                                className="magic-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
                            >
                                <FiGlobe className="w-3.5 h-3.5" />
                                <span>{isAppliedToWebsite ? 'Applied' : 'Apply'}</span>
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Status Banners */}
            {(error || notice) && (
                <div className="px-4 py-1.5 border-b border-border bg-bg-subtle flex items-center justify-between text-xs">
                    <span className={error ? 'text-primary font-medium' : 'text-secondary font-medium'}>
                        {error || notice}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            setError('');
                            setNotice('');
                        }}
                        className="text-fg-subtle hover:text-fg cursor-pointer"
                    >
                        <FiX className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Sub-bar: Pages or Cards Switcher */}
            {activeSurface === 'pages' && (
                <div className="px-3 py-1.5 border-b border-border bg-bg-subtle flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold text-fg-muted mr-1">Pages:</span>
                    {pages.map((p) => {
                        const selected = activePage && Number(p.id) === Number(activePage.id);
                        return (
                            <div
                                key={p.id}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
                                    selected ? 'bg-primary-soft border-primary-border text-primary font-semibold' : 'bg-surface border-border text-fg'
                                }`}
                                onClick={() => {
                                    setSelectedPageId(Number(p.id));
                                    setCanvasRevision((v) => v + 1);
                                }}
                            >
                                <span>{p.title}</span>
                                {p.is_homepage && <FiStar className="w-3 h-3 text-secondary" title="Homepage" />}
                                {canEdit && !p.is_homepage && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleSetHomepage(p);
                                        }}
                                        className="text-fg-subtle hover:text-secondary cursor-pointer"
                                        title="Set as homepage"
                                    >
                                        <FiCheck className="w-3 h-3" />
                                    </button>
                                )}
                                {canEdit && pages.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeletePage(p);
                                        }}
                                        className="text-fg-subtle hover:text-primary cursor-pointer"
                                        title="Delete page"
                                    >
                                        <FiTrash2 className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                    {canEdit && (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowNewPageBar((v) => !v)}
                                className="magic-btn-primary px-2 py-1 text-[11px] cursor-pointer"
                            >
                                <FiPlus className="w-3 h-3" />
                                New Page
                            </button>
                            <select
                                defaultValue=""
                                onChange={(e) => {
                                    if (e.target.value) handleApplyBlueprint(e.target.value);
                                    e.target.value = '';
                                }}
                                className="input-style py-0.5 px-2 text-[11px] max-w-[160px]"
                            >
                                <option value="">Apply blueprint...</option>
                                {Object.entries(THEME_STARTER_BLUEPRINTS).map(([k, bp]: [string, any]) => (
                                    <option key={k} value={k}>{bp.label || k}</option>
                                ))}
                            </select>
                        </>
                    )}
                </div>
            )}

            {showNewPageBar && activeSurface === 'pages' && canEdit && (
                <form onSubmit={handleCreatePage} className="px-3 py-2 border-b border-border bg-surface flex flex-wrap items-center gap-2 text-xs">
                    <input
                        type="text"
                        required
                        placeholder="Page Title"
                        value={newPageTitle}
                        onChange={(e) => setNewPageTitle(e.target.value)}
                        className="input-style py-1 px-2 text-xs w-44"
                    />
                    <input
                        type="text"
                        placeholder="slug (optional)"
                        value={newPageSlug}
                        onChange={(e) => setNewPageSlug(e.target.value)}
                        className="input-style py-1 px-2 text-xs font-mono w-36"
                    />
                    <button type="submit" disabled={saving} className="magic-btn-primary px-3 py-1 text-xs cursor-pointer">
                        Create
                    </button>
                    <button type="button" onClick={() => setShowNewPageBar(false)} className="magic-btn-secondary px-2 py-1 text-xs cursor-pointer">
                        Cancel
                    </button>
                </form>
            )}

            {activeSurface === 'cards' && (
                <div className="px-3 py-1.5 border-b border-border bg-bg-subtle flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold text-fg-muted mr-1">Cards:</span>
                    {cards.map((c) => {
                        const selected = activeCard && Number(c.id) === Number(activeCard.id);
                        return (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                    setSelectedCardId(Number(c.id));
                                    setCanvasRevision((v) => v + 1);
                                }}
                                className={`px-2 py-1 rounded border cursor-pointer ${
                                    selected ? 'bg-primary-soft border-primary-border text-primary font-semibold' : 'bg-surface border-border text-fg'
                                }`}
                            >
                                {c.title}
                            </button>
                        );
                    })}
                    {canEdit && (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowNewCardBar((v) => !v)}
                                className="magic-btn-primary px-2 py-1 text-[11px] cursor-pointer"
                            >
                                <FiPlus className="w-3 h-3" />
                                New Card
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={handleSeedDemoCards}
                                className="magic-btn-secondary px-2 py-1 text-[11px] cursor-pointer"
                            >
                                <FiRefreshCw className="w-3 h-3" />
                                Seed Demo Cards
                            </button>
                        </>
                    )}
                </div>
            )}

            {showNewCardBar && activeSurface === 'cards' && canEdit && (
                <form onSubmit={handleCreateCard} className="px-3 py-2 border-b border-border bg-surface flex flex-wrap items-center gap-2 text-xs">
                    <input
                        type="text"
                        required
                        placeholder="Card Title"
                        value={newCardTitle}
                        onChange={(e) => setNewCardTitle(e.target.value)}
                        className="input-style py-1 px-2 text-xs w-40"
                    />
                    <select
                        value={newCardKey}
                        onChange={(e) => {
                            const val = e.target.value;
                            setNewCardKey(val);
                            const spec = getCardSchemaSpec(val);
                            if (spec?.sourceTable) setNewCardTable(spec.sourceTable);
                        }}
                        className="input-style py-1 px-2 text-xs"
                    >
                        {WEBSITE_CARD_SCHEMAS.map((spec) => (
                            <option key={spec.cardKey} value={spec.cardKey}>
                                {spec.title} ({spec.cardKey})
                            </option>
                        ))}
                    </select>
                    <button type="submit" className="magic-btn-primary px-3 py-1 text-xs cursor-pointer">
                        Create Card
                    </button>
                </form>
            )}

            {/* Global Design Tokens Drawer */}
            {showTokensBar && (
                <div className="px-4 py-3 border-b border-border bg-surface space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                        <span className="font-semibold text-fg flex items-center gap-1.5">
                            <FiLayers className="text-primary" /> Design Tokens, Announcement Card & Custom CSS
                        </span>
                        <button
                            type="button"
                            disabled={saving || !canEdit}
                            onClick={handleSaveTokensOnly}
                            className="magic-btn-primary px-3 py-1 text-xs cursor-pointer"
                        >
                            <FiSave className="w-3 h-3" /> Save Tokens
                        </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                        {(['primaryColor', 'secondaryColor', 'accentColor', 'backgroundColor', 'surfaceColor', 'textColor'] as const).map((key) => (
                            <label key={key} className="space-y-1">
                                <span className="text-[10px] font-medium text-fg-muted uppercase">{key.replace('Color', '')}</span>
                                <div className="flex items-center gap-1">
                                    <input
                                        type="color"
                                        disabled={!canEdit}
                                        value={String(designTokens[key] || '#1e40af')}
                                        onChange={(e) => setDesignTokens((t) => ({ ...t, [key]: e.target.value }))}
                                        className="w-7 h-7 rounded border border-border cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        disabled={!canEdit}
                                        value={String(designTokens[key] || '')}
                                        onChange={(e) => setDesignTokens((t) => ({ ...t, [key]: e.target.value }))}
                                        className="input-style py-1 px-1.5 text-[11px] font-mono w-full"
                                    />
                                </div>
                            </label>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <label className="space-y-1 block">
                            <span className="text-[10px] font-medium text-fg-muted uppercase">Custom CSS (sanitized on save)</span>
                            <textarea
                                rows={3}
                                disabled={!canEdit}
                                value={designTokens.customCss || ''}
                                onChange={(e) => setDesignTokens((t) => ({ ...t, customCss: e.target.value }))}
                                className="input-style py-1.5 px-2 font-mono text-[11px] w-full"
                            />
                        </label>
                        <label className="space-y-1 block">
                            <span className="text-[10px] font-medium text-fg-muted uppercase">Announcement Card Config (JSON)</span>
                            <textarea
                                rows={3}
                                disabled={!canEdit}
                                value={JSON.stringify(announcementCard, null, 2)}
                                onChange={(e) => {
                                    try {
                                        setAnnouncementCard(JSON.parse(e.target.value || '{}'));
                                    } catch {
                                        // wait for valid JSON
                                    }
                                }}
                                className="input-style py-1.5 px-2 font-mono text-[11px] w-full"
                            />
                        </label>
                    </div>
                </div>
            )}

            {/* Theme Images (Cloudinary) Drawer */}
            {showImagesBar && imagesApi && (
                <div className="px-4 py-3 border-b border-border bg-surface space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-fg">Theme Images Library (Cloudinary)</span>
                            <div className="flex items-center border border-border rounded p-0.5 bg-bg-subtle">
                                <button
                                    type="button"
                                    onClick={() => setImagesFilterMode('all')}
                                    className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${imagesFilterMode === 'all' ? 'bg-primary text-light' : 'text-fg-muted'}`}
                                >
                                    All ({themeImages.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setImagesFilterMode('unused')}
                                    className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${imagesFilterMode === 'unused' ? 'bg-primary text-light' : 'text-fg-muted'}`}
                                >
                                    Unused ({unusedImageIds.size})
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                placeholder="Asset title (optional)"
                                value={newAssetTitle}
                                onChange={(e) => setNewAssetTitle(e.target.value)}
                                className="input-style py-1 px-2 text-xs w-40"
                            />
                            <label className="magic-btn-primary px-2.5 py-1 text-xs cursor-pointer">
                                <FiUploadCloud className="w-3.5 h-3.5" />
                                <span>{uploadingAsset ? 'Uploading...' : 'Upload'}</span>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                                    className="hidden"
                                    disabled={uploadingAsset || !canEdit}
                                    onChange={(e) => {
                                        handleUploadThemeAsset(e.target.files?.[0] || null);
                                        e.target.value = '';
                                    }}
                                />
                            </label>
                            <button type="button" onClick={loadThemeImages} className="magic-btn-secondary p-1.5 cursor-pointer" title="Refresh usage scan">
                                <FiRefreshCw className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-48 overflow-y-auto">
                        {visibleImages.map((img) => {
                            const isUnused = unusedImageIds.has(Number(img.id));
                            return (
                                <div key={img.id} className="rounded-lg border border-border bg-bg-subtle p-1.5 space-y-1">
                                    <div className="relative aspect-video rounded overflow-hidden bg-surface">
                                        <img src={img.image} alt={img.title} className="w-full h-full object-cover" />
                                        {isUnused && (
                                            <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-secondary text-light text-[9px] font-semibold">
                                                Unused
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="truncate text-[10px] font-medium">{img.title}</span>
                                        {canEdit && (
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteThemeAsset(img)}
                                                className="text-fg-subtle hover:text-primary cursor-pointer"
                                                title="Delete from Cloudinary"
                                            >
                                                <FiTrash2 className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {visibleImages.length === 0 && (
                            <p className="col-span-full text-center text-fg-subtle py-3">No images in this view.</p>
                        )}
                    </div>
                </div>
            )}

            {/* Main GrapesJS Editor Canvas */}
            <div className="flex-1 min-h-0 overflow-hidden">
                <GrapesStudio
                    key={`${activeSurface}-${activeSurface === 'pages' ? selectedPageId : activeSurface === 'cards' ? activeCard?.id : 'chrome'}-${canvasRevision}`}
                    preset={activeSurface === 'cards' ? 'card' : 'theme'}
                    data={activeSurfaceData}
                    themeCss={`
                        :root {
                            --primary: ${primaryShades.base};
                            --primary-light: ${primaryShades.light};
                            --primary-dark: ${primaryShades.dark};
                            --secondary: ${secondaryShades.base};
                            --brand-accent: ${designTokens?.accentColor || '#f59e0b'};
                            --bg: ${previewDarkMode ? '#020617' : designTokens?.backgroundColor || '#f8fafc'};
                            --surface: ${previewDarkMode ? '#0f172a' : designTokens?.surfaceColor || '#ffffff'};
                            --fg: ${previewDarkMode ? '#f1f5f9' : designTokens?.textColor || '#0f172a'};
                            --border: ${previewDarkMode ? '#1e293b' : designTokens?.borderColor || '#e2e8f0'};
                        }
                        body { background: var(--bg); color: var(--fg); }
                        ${sanitizeCustomCss([designTokens?.customCss || '', cardStyles?.customCss || ''].filter(Boolean).join('\n'))}
                    `}
                    onChange={(nextDoc) => {
                        currentDraftRef.current = nextDoc;
                    }}
                    onSave={handleSaveSurface}
                    saving={saving}
                    saveLabel={`Save ${activeSurface === 'pages' ? 'Page' : activeSurface === 'cards' ? 'Card' : activeSurface}`}
                    readOnly={!canEdit}
                    previewWebsites={previewWebsites}
                    assetManagerConfig={
                        imagesApi
                            ? {
                                  assets: themeImages.map((img) => ({
                                      id: Number(img.id),
                                      src: String(img.image || ''),
                                      name: img.title || 'Theme Image',
                                      isUsed: !unusedImageIds.has(Number(img.id)),
                                  })),
                                  canUpload: Boolean(canEdit),
                                  canDelete: Boolean(canEdit),
                                  onUpload: async (files) => {
                                      const uploaded: Array<{ id: number; src: string; name?: string; isUsed?: boolean }> = [];
                                      for (const file of files) {
                                          const fd = new FormData();
                                          fd.append('file', file);
                                          fd.append('title', file.name.replace(/\.[^.]+$/, ''));
                                          const res = await fetch(imagesApi, { method: 'POST', body: fd });
                                          const json = await res.json();
                                          if (res.ok && json?.success && json.image) {
                                              setThemeImages((prev) => [json.image, ...prev]);
                                              uploaded.push({
                                                  id: Number(json.image.id),
                                                  src: String(json.image.image || ''),
                                                  name: json.image.title || file.name,
                                                  isUsed: false,
                                              });
                                          }
                                      }
                                      if (uploaded.length > 0) {
                                          flash(`Uploaded ${uploaded.length} image(s) to Cloudinary`);
                                          loadThemeImages();
                                      }
                                      return uploaded;
                                  },
                                  onDelete: async (asset) => {
                                      const match = themeImages.find((img) => Number(img.id) === Number(asset.id));
                                      if (match) await handleDeleteThemeAsset(match);
                                  },
                              }
                            : undefined
                    }
                />
            </div>
        </div>
    );
}
