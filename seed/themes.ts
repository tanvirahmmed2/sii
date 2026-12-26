import { pool } from './db.ts';

/* -------------------------------------------------------------------------- */
/* Atomic Craft.js Serialized Node Builder                                    */
/* -------------------------------------------------------------------------- */

interface NodeSpec {
  type: string;
  props?: Record<string, any>;
  slots?: Record<string, NodeSpec[]>;
}

function buildCraftDoc(rootChildren: NodeSpec[]): Record<string, any> {
  const nodes: Record<string, any> = {};
  let seq = 0;

  const nextId = (prefix: string) => `${prefix.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}_${++seq}`;

  const addList = (list: NodeSpec[], parentId: string): string[] => {
    const ids: string[] = [];
    for (const spec of list) {
      const id = nextId(spec.type);
      const linkedNodes: Record<string, string> = {};
      if (spec.slots) {
        for (const [slotName, children] of Object.entries(spec.slots)) {
          const slotId = nextId(`${id}_${slotName}`);
          nodes[slotId] = {
            type: { resolvedName: 'CraftSlotContainer' },
            isCanvas: true,
            props: { slotName },
            displayName: slotName,
            custom: { isSlot: true },
            hidden: false,
            nodes: [],
            linkedNodes: {},
            parent: id,
          };
          nodes[slotId].nodes = addList(children, slotId);
          linkedNodes[slotName] = slotId;
        }
      }
      nodes[id] = {
        type: { resolvedName: spec.type },
        isCanvas: Object.keys(linkedNodes).length > 0,
        props: spec.props || {},
        displayName: spec.type,
        custom: {},
        hidden: false,
        nodes: [],
        linkedNodes,
        parent: parentId,
      };
      ids.push(id);
    }
    return ids;
  };

  nodes.ROOT = {
    type: { resolvedName: 'CraftRootContainer' },
    isCanvas: true,
    props: {},
    displayName: 'Page Root',
    custom: {},
    hidden: false,
    nodes: [],
    linkedNodes: {},
    parent: null,
  };
  nodes.ROOT.nodes = addList(rootChildren, 'ROOT');
  return nodes;
}

const el = (type: string, props: Record<string, any> = {}, slots?: Record<string, NodeSpec[]>): NodeSpec => ({
  type,
  props,
  slots,
});

const section = (
  bgClass: string,
  paddingClass: string,
  children: NodeSpec[],
  extraClass = ''
): NodeSpec =>
  el('Section', { bgClass, paddingClass, className: extraClass }, {
    content: [el('Container', { maxWidth: 'max-w-7xl mx-auto w-full', paddingClass: 'px-4 sm:px-6 lg:px-8' }, { content: children })],
  });

const pageHeader = (eyebrow: string, title: string, subtitle: string, theme: ThemePalette): NodeSpec =>
  section(
    theme.heroBg,
    'py-12 sm:py-16 border-b border-border',
    [
      el('Badge', { label: eyebrow, variant: 'primary' }),
      el('Spacer', { height: '12px' }),
      el('Heading', { text: title, level: 'h1', className: `${theme.h1Class} text-3xl sm:text-4xl font-bold tracking-tight` }),
      el('Spacer', { height: '10px' }),
      el('Text', { text: subtitle, className: `${theme.mutedClass} max-w-2xl text-sm sm:text-base` }),
    ]
  );

const dataListSection = (opts: {
  heading: string;
  subtitle?: string;
  endpoint: string;
  limit?: number;
  search?: boolean;
  layoutClass?: string;
  cardClass: string;
  itemTemplate: NodeSpec[];
  emptyText?: string;
  bgClass?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  theme: ThemePalette;
}): NodeSpec =>
  section(
    opts.bgClass || 'bg-transparent',
    'py-10 sm:py-14',
    [
      el(
        'FlexBox',
        { direction: 'flex-col sm:flex-row', justify: 'justify-between', align: 'items-start sm:items-end', gapClass: 'gap-3 mb-6' },
        {
          content: [
            el('FlexBox', { direction: 'flex-col', align: 'items-start', gapClass: 'gap-1' }, {
              content: [
                el('Heading', { text: opts.heading, level: 'h2', className: `${opts.theme.h2Class} text-xl sm:text-2xl font-bold tracking-tight` }),
                ...(opts.subtitle ? [el('Text', { text: opts.subtitle, className: `${opts.theme.mutedClass} text-xs sm:text-sm` })] : []),
              ],
            }),
            ...(opts.viewAllHref
              ? [el('Link', { label: opts.viewAllLabel || 'View All →', href: opts.viewAllHref, className: 'text-xs font-semibold text-primary hover:underline whitespace-nowrap' })]
              : []),
          ],
        }
      ),
      el(
        'DynamicList',
        {
          endpoint: opts.endpoint,
          limit: opts.limit ?? 12,
          sort: 'desc',
          searchEnabled: opts.search ? 'yes' : 'no',
          searchPlaceholder: `Search ${opts.heading.toLowerCase()}...`,
          layoutClass: opts.layoutClass || 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5',
          itemClassName: opts.cardClass,
          emptyText: opts.emptyText || `No ${opts.heading.toLowerCase()} published yet.`,
        },
        { itemTemplate: opts.itemTemplate }
      ),
    ]
  );

/* -------------------------------------------------------------------------- */
/* 3 Distinct Theme Design Systems                                            */
/* -------------------------------------------------------------------------- */

interface ThemePalette {
  slug: string;
  name: string;
  category: string;
  description: string;
  isDefault: boolean;
  heroBg: string;
  altBg: string;
  cardClass: string;
  h1Class: string;
  h2Class: string;
  mutedClass: string;
  navbarClass: string;
  announcementClass: string;
  announcementText: string;
  footerClass: string;
  sidebarClass: string;
  ctaSectionBg: string;
  heroLayout: 'minimal' | 'heritage' | 'vanguard';
  tokens: Record<string, any>;
  cardStyles: Record<string, any>;
  announcementCard: Record<string, any>;
}

const THEMES: ThemePalette[] = [
  {
    slug: 'modern-academy',
    name: 'Modern Academy',
    category: 'Academic',
    description:
      'Minimal precision theme inspired by modern UI systems: crisp light/dark surface contrast, 1px borders, clean sans typography, glassmorphic sticky navbar, and refined pill badges.',
    isDefault: true,
    heroBg: 'bg-surface',
    altBg: 'bg-bg-subtle',
    cardClass: 'rounded-xl border border-border bg-surface p-5 flex flex-col gap-2.5 transition-colors hover:border-primary/40 min-w-0',
    h1Class: 'text-fg',
    h2Class: 'text-fg',
    mutedClass: 'text-fg-muted',
    navbarClass: 'bg-surface/85 backdrop-blur-md border-b border-border text-fg',
    announcementClass: 'bg-primary text-light text-[11px] font-medium py-1.5 px-4 text-center',
    announcementText: 'Admissions Open — Browse published circulars and apply online.',
    footerClass: 'bg-surface border-t border-border text-fg',
    sidebarClass: 'bg-surface text-fg',
    ctaSectionBg: 'bg-bg-subtle border-y border-border',
    heroLayout: 'minimal',
    tokens: {
      primaryColor: '#2563EB',
      secondaryColor: '#0F172A',
      accentColor: '#06B6D4',
      backgroundColor: '#F8FAFC',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      borderColor: '#E2E8F0',
      headingFont: 'sans',
      bodyFont: 'sans',
      containerMaxWidth: '1280px',
      borderRadius: '12px',
      buttonRadius: '10px',
      customCss: '',
    },
    cardStyles: { variant: 'bordered', borderRadius: '12px', shadow: 'none', padding: 'normal', hoverEffect: 'border' },
    announcementCard: { variant: 'minimal', borderRadius: '16px', accentColor: '#2563EB', showCloseButton: true },
  },
  {
    slug: 'royal-heritage',
    name: 'Royal Heritage',
    category: 'Institution',
    description:
      'Classic institutional theme pairing authoritative serif headings with clean sans body text, navy/gold/slate tokens, framed card borders, formal announcement ticker, and multi-column footer.',
    isDefault: false,
    heroBg: 'bg-bg-subtle',
    altBg: 'bg-surface',
    cardClass: 'rounded-lg border-2 border-border bg-surface p-5 flex flex-col gap-2.5 shadow-xs hover:border-secondary/60 min-w-0',
    h1Class: 'text-fg font-serif',
    h2Class: 'text-fg font-serif',
    mutedClass: 'text-fg-muted',
    navbarClass: 'bg-surface border-b-2 border-primary/30 text-fg',
    announcementClass: 'bg-secondary text-light text-[11px] font-semibold tracking-wide py-1.5 px-4 text-center uppercase',
    announcementText: 'Official Institutional Circulars & Examination Updates Available Online',
    footerClass: 'bg-secondary text-light border-t-4 border-primary',
    sidebarClass: 'bg-surface text-fg border-l-2 border-primary/30',
    ctaSectionBg: 'bg-primary-soft border-y border-primary-border',
    heroLayout: 'heritage',
    tokens: {
      primaryColor: '#101B3F',
      secondaryColor: '#1E293B',
      accentColor: '#D97706',
      backgroundColor: '#FAF8F5',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      borderColor: '#CBD5E1',
      headingFont: 'serif',
      bodyFont: 'sans',
      containerMaxWidth: '1280px',
      borderRadius: '8px',
      buttonRadius: '6px',
      customCss: '',
    },
    cardStyles: { variant: 'editorial', borderRadius: '8px', shadow: 'sm', padding: 'spacious', hoverEffect: 'lift' },
    announcementCard: { variant: 'framed', borderRadius: '8px', accentColor: '#D97706', showCloseButton: true },
  },
  {
    slug: 'vanguard-campus',
    name: 'Vanguard Campus',
    category: 'Contemporary',
    description:
      'Bold contemporary theme featuring asymmetric hero grids, vibrant gradient accent tokens, layered media cards, crisp typographic hierarchy, and interactive mobile drawer navigation.',
    isDefault: false,
    heroBg: 'bg-bg',
    altBg: 'bg-surface',
    cardClass: 'rounded-2xl border border-border bg-surface p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow min-w-0',
    h1Class: 'text-fg font-extrabold',
    h2Class: 'text-fg font-extrabold',
    mutedClass: 'text-fg-muted',
    navbarClass: 'bg-surface/90 backdrop-blur-lg border-b border-border text-fg',
    announcementClass: 'bg-gradient-to-r from-primary to-secondary text-light text-[11px] font-semibold py-1.5 px-4 text-center',
    announcementText: 'Explore Live Courses, Admissions & Campus Highlights',
    footerClass: 'bg-surface border-t border-border text-fg',
    sidebarClass: 'bg-surface text-fg',
    ctaSectionBg: 'bg-primary text-light',
    heroLayout: 'vanguard',
    tokens: {
      primaryColor: '#7C3AED',
      secondaryColor: '#0EA5E9',
      accentColor: '#F43F5E',
      backgroundColor: '#F4F4F5',
      surfaceColor: '#FFFFFF',
      textColor: '#09090B',
      mutedTextColor: '#52525B',
      borderColor: '#E4E4E7',
      headingFont: 'sans',
      bodyFont: 'sans',
      containerMaxWidth: '1440px',
      borderRadius: '18px',
      buttonRadius: '999px',
      customCss: '',
    },
    cardStyles: { variant: 'elevated', borderRadius: '18px', shadow: 'md', padding: 'normal', hoverEffect: 'glow' },
    announcementCard: { variant: 'bold', borderRadius: '20px', accentColor: '#F43F5E', showCloseButton: true },
  },
];

/* -------------------------------------------------------------------------- */
/* Chrome Builders (Atomic Navbar, Sidebar, Footer)                           */
/* -------------------------------------------------------------------------- */

const SHARED_NAV_LINKS = [
  { type: 'link', label: 'Home', href: '/' },
  {
    type: 'dropdown',
    label: 'Academics',
    children: [
      { label: 'Academic Overview', href: '/academic' },
      { label: 'Departments', href: '/department-info' },
      { label: 'Classes & Fees', href: '/class-info' },
      { label: 'Courses', href: '/courses' },
      { label: 'Admissions', href: '/admissions' },
    ],
  },
  {
    type: 'dropdown',
    label: 'People',
    children: [
      { label: 'Faculty & Teachers', href: '/teachers' },
      { label: 'Officers & Staff', href: '/officers' },
      { label: 'Governing Board', href: '/board-members' },
      { label: 'Institution Head', href: '/institution-heads' },
      { label: 'Alumni', href: '/alumni' },
    ],
  },
  {
    type: 'dropdown',
    label: 'Bulletins',
    children: [
      { label: 'Official Notices', href: '/notices' },
      { label: 'News & Press', href: '/news' },
      { label: 'Events', href: '/events' },
    ],
  },
  {
    type: 'dropdown',
    label: 'Campus',
    children: [
      { label: 'About', href: '/about' },
      { label: 'Clubs', href: '/clubs' },
      { label: 'Club News', href: '/club-news' },
      { label: 'Facilities', href: '/facilities' },
      { label: 'Hostels', href: '/hostels' },
      { label: 'Infrastructure', href: '/infrastructure' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Awards', href: '/awards' },
    ],
  },
  { type: 'link', label: 'Contact', href: '/contact' },
];

const SHARED_SIDEBAR_LINKS = [
  { group: 'Main', label: 'Home', href: '/' },
  { group: 'Main', label: 'About', href: '/about' },
  { group: 'Academics', label: 'Academic Overview', href: '/academic' },
  { group: 'Academics', label: 'Departments', href: '/department-info' },
  { group: 'Academics', label: 'Classes', href: '/class-info' },
  { group: 'Academics', label: 'Courses', href: '/courses' },
  { group: 'Academics', label: 'Admissions', href: '/admissions' },
  { group: 'People', label: 'Teachers', href: '/teachers' },
  { group: 'People', label: 'Officers', href: '/officers' },
  { group: 'People', label: 'Board Members', href: '/board-members' },
  { group: 'People', label: 'Institution Heads', href: '/institution-heads' },
  { group: 'People', label: 'Alumni', href: '/alumni' },
  { group: 'Bulletins', label: 'Notices', href: '/notices' },
  { group: 'Bulletins', label: 'News', href: '/news' },
  { group: 'Bulletins', label: 'Events', href: '/events' },
  { group: 'Campus Life', label: 'Clubs', href: '/clubs' },
  { group: 'Campus Life', label: 'Club News', href: '/club-news' },
  { group: 'Campus Life', label: 'Facilities', href: '/facilities' },
  { group: 'Campus Life', label: 'Hostels', href: '/hostels' },
  { group: 'Campus Life', label: 'Infrastructure', href: '/infrastructure' },
  { group: 'Campus Life', label: 'Gallery', href: '/gallery' },
  { group: 'Campus Life', label: 'Awards', href: '/awards' },
  { group: 'Support', label: 'FAQs', href: '/faqs' },
  { group: 'Support', label: 'Policies', href: '/policies' },
  { group: 'Support', label: 'Contact', href: '/contact' },
  { group: 'Support', label: 'Pay Fees', href: '/pay' },
];

const SHARED_FOOTER_COLUMNS = [
  {
    heading: 'Academics',
    linksText: 'About|/about\nAcademic Overview|/academic\nDepartments|/department-info\nClasses|/class-info\nCourses|/courses\nAdmissions|/admissions',
  },
  {
    heading: 'People & Life',
    linksText: 'Teachers|/teachers\nOfficers|/officers\nBoard Members|/board-members\nClubs|/clubs\nFacilities|/facilities\nGallery|/gallery',
  },
  {
    heading: 'Bulletins & Portals',
    linksText: 'Notices|/notices\nNews|/news\nEvents|/events\nAwards|/awards\nPay Fees|/pay\nPortal Login|/auth/access',
  },
];

/* -------------------------------------------------------------------------- */
/* Full Page Suite Builder (30 Complete Pages Per Theme)                      */
/* -------------------------------------------------------------------------- */

function buildThemePages(theme: ThemePalette) {
  const c = theme.cardClass;

  const heroSection: NodeSpec =
    theme.heroLayout === 'vanguard'
      ? section(
          theme.heroBg,
          'py-16 sm:py-24 border-b border-border',
          [
            el(
              'GridBox',
              { columns: 'grid-cols-1 lg:grid-cols-3', gapClass: 'gap-8 items-center' },
              {
                content: [
                  el('FlexBox', { direction: 'flex-col', align: 'items-start', gapClass: 'gap-4 lg:col-span-2' }, {
                    content: [
                      el('Badge', { label: 'Modern Digital Campus', variant: 'primary' }),
                      el('Heading', { text: 'Empowering Inquiry, Scholarship & Future Leadership', level: 'h1', className: `${theme.h1Class} text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-tight` }),
                      el('Text', { text: 'Access live academic programs, official circulars, faculty profiles, admissions, and student services in one unified portal.', className: `${theme.mutedClass} text-base sm:text-lg max-w-2xl` }),
                      el('FlexBox', { direction: 'flex-row', wrap: 'flex-wrap', gapClass: 'gap-3 pt-2' }, {
                        content: [
                          el('Button', { label: 'Explore Admissions', href: '/admissions', variant: 'primary', size: 'lg' }),
                          el('Button', { label: 'Browse Courses', href: '/courses', variant: 'outline', size: 'lg' }),
                        ],
                      }),
                    ],
                  }),
                  el('FlexBox', { direction: 'flex-col', gapClass: 'gap-3' }, {
                    content: [
                      el('DynamicList', {
                        endpoint: 'home/stats',
                        limit: 1,
                        layoutClass: 'grid grid-cols-1 gap-3',
                        itemClassName: c,
                        emptyText: 'Live campus metrics load automatically.',
                      }, {
                        itemTemplate: [
                          el('Badge', { label: 'Live Campus Stats', variant: 'secondary' }),
                          el('DynamicField', { field: 'totalStudents', prefix: 'Students: ', className: 'text-lg font-bold text-fg tabular-nums' }),
                          el('DynamicField', { field: 'totalTeachers', prefix: 'Faculty: ', className: 'text-lg font-bold text-fg tabular-nums' }),
                          el('DynamicField', { field: 'totalDepartments', prefix: 'Departments: ', className: 'text-sm font-semibold text-fg-muted tabular-nums' }),
                        ],
                      }),
                    ],
                  }),
                ],
              }
            ),
          ]
        )
      : section(
          theme.heroBg,
          theme.heroLayout === 'heritage' ? 'py-16 sm:py-24 border-b-2 border-primary/20' : 'py-16 sm:py-24 border-b border-border',
          [
            el(
              'FlexBox',
              {
                direction: 'flex-col',
                align: theme.heroLayout === 'heritage' ? 'items-center text-center' : 'items-start',
                gapClass: 'gap-5 max-w-3xl ' + (theme.heroLayout === 'heritage' ? 'mx-auto' : ''),
              },
              {
                content: [
                  el('Badge', { label: theme.heroLayout === 'heritage' ? 'Official Institutional Portal' : 'Academic Excellence', variant: 'primary' }),
                  el('Heading', {
                    text: theme.heroLayout === 'heritage'
                      ? 'Tradition of Integrity, Scholarship & Service'
                      : 'Clarity-First Academic Portal for Modern Institutions',
                    level: 'h1',
                    className: `${theme.h1Class} text-3xl sm:text-5xl font-bold tracking-tight leading-tight`,
                  }),
                  el('Text', {
                    text: 'Explore verified notices, live academic schedules, faculty directories, courses, events, and transparent online services.',
                    className: `${theme.mutedClass} text-sm sm:text-base max-w-2xl`,
                  }),
                  el('FlexBox', { direction: 'flex-row', wrap: 'flex-wrap', justify: theme.heroLayout === 'heritage' ? 'justify-center' : 'justify-start', gapClass: 'gap-3 pt-1' }, {
                    content: [
                      el('Button', { label: 'Apply for Admission', href: '/admissions', variant: 'primary', size: 'lg' }),
                      el('Button', { label: 'Official Notices', href: '/notices', variant: 'outline', size: 'lg' }),
                      el('Button', { label: 'Pay Fees', href: '/pay', variant: 'secondary', size: 'lg' }),
                    ],
                  }),
                ],
              }
            ),
          ]
        );

  const pages: Array<{
    title: string;
    slug: string;
    page_type: string;
    is_homepage: boolean;
    meta_title: string;
    meta_description: string;
    puck_data: Record<string, any>;
  }> = [
    // 1. Home
    {
      title: 'Home',
      slug: 'home',
      page_type: 'home',
      is_homepage: true,
      meta_title: 'Official Campus Portal',
      meta_description: 'Home portal with notices, events, news, academic programs, courses, faculty, and admissions.',
      puck_data: buildCraftDoc([
        heroSection,
        dataListSection({
          heading: 'Campus Snapshot',
          endpoint: 'home/stats',
          limit: 1,
          layoutClass: 'grid grid-cols-1 gap-4',
          cardClass: c,
          theme,
          itemTemplate: [
            el('GridBox', { columns: 'grid-cols-2 lg:grid-cols-4', gapClass: 'gap-4' }, {
              content: [
                el('DynamicField', { field: 'totalStudents', prefix: 'Students: ', className: 'text-base sm:text-lg font-bold text-fg tabular-nums' }),
                el('DynamicField', { field: 'totalTeachers', prefix: 'Faculty: ', className: 'text-base sm:text-lg font-bold text-fg tabular-nums' }),
                el('DynamicField', { field: 'totalDepartments', prefix: 'Departments: ', className: 'text-base sm:text-lg font-bold text-fg tabular-nums' }),
                el('DynamicField', { field: 'totalClasses', prefix: 'Classes: ', className: 'text-base sm:text-lg font-bold text-fg tabular-nums' }),
              ],
            }),
          ],
        }),
        dataListSection({
          heading: 'Message from the Institution Head',
          endpoint: 'home/institution-heads',
          limit: 1,
          bgClass: theme.altBg,
          layoutClass: 'grid grid-cols-1',
          cardClass: c,
          viewAllHref: '/institution-heads',
          theme,
          itemTemplate: [
            el('DynamicField', { field: 'title', renderAs: 'badge' }),
            el('DynamicField', { field: 'name', renderAs: 'heading' }),
            el('DynamicField', { field: 'designation', className: 'text-xs font-medium text-primary' }),
            el('DynamicField', { field: 'message', className: `${theme.mutedClass} text-sm leading-relaxed` }),
          ],
        }),
        dataListSection({
          heading: 'Latest Notices',
          subtitle: 'Official circulars and academic bulletins',
          endpoint: 'home/notices',
          limit: 6,
          cardClass: c,
          viewAllHref: '/notices',
          theme,
          itemTemplate: [
            el('DynamicField', { field: 'published_date', dateFormat: 'short', renderAs: 'badge' }),
            el('DynamicField', { field: 'title', renderAs: 'heading' }),
            el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs line-clamp-2` }),
            el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/notices/{{slug}}', fallback: 'Read Notice →', className: 'text-xs font-semibold text-primary hover:underline mt-auto' }),
          ],
        }),
        dataListSection({
          heading: 'Upcoming Events',
          endpoint: 'home/events',
          limit: 3,
          bgClass: theme.altBg,
          cardClass: c,
          viewAllHref: '/events',
          theme,
          itemTemplate: [
            el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-40 object-cover rounded-lg' }),
            el('DynamicField', { field: 'event_date', dateFormat: 'short', renderAs: 'badge' }),
            el('DynamicField', { field: 'title', renderAs: 'heading' }),
            el('DynamicField', { field: 'location', className: 'text-xs text-fg-muted' }),
            el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/events/{{slug}}', fallback: 'Event Details →', className: 'text-xs font-semibold text-primary hover:underline' }),
          ],
        }),
        dataListSection({
          heading: 'Featured News',
          endpoint: 'home/news',
          limit: 3,
          cardClass: c,
          viewAllHref: '/news',
          theme,
          itemTemplate: [
            el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-40 object-cover rounded-lg' }),
            el('DynamicField', { field: 'category', renderAs: 'badge' }),
            el('DynamicField', { field: 'title', renderAs: 'heading' }),
            el('DynamicField', { field: 'summary', className: `${theme.mutedClass} text-xs line-clamp-2` }),
            el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/news/{{slug}}', fallback: 'Read Article →', className: 'text-xs font-semibold text-primary hover:underline' }),
          ],
        }),
        dataListSection({
          heading: 'Courses Preview',
          endpoint: 'home/courses',
          limit: 6,
          bgClass: theme.altBg,
          cardClass: c,
          viewAllHref: '/courses',
          theme,
          itemTemplate: [
            el('DynamicField', { field: 'thumbnail_url', renderAs: 'image', className: 'w-full h-40 object-cover rounded-lg' }),
            el('DynamicField', { field: 'subject_name', renderAs: 'badge' }),
            el('DynamicField', { field: 'title', renderAs: 'heading' }),
            el('DynamicField', { field: 'primary_teacher_name', prefix: 'Mentor: ', className: 'text-xs text-fg-muted' }),
            el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/courses/{{slug}}', fallback: 'View Course →', className: 'text-xs font-semibold text-primary hover:underline' }),
          ],
        }),
        dataListSection({
          heading: 'Awards & Honors',
          endpoint: 'home/awards',
          limit: 3,
          cardClass: c,
          viewAllHref: '/awards',
          theme,
          itemTemplate: [
            el('DynamicField', { field: 'year', renderAs: 'badge' }),
            el('DynamicField', { field: 'title', renderAs: 'heading' }),
            el('DynamicField', { field: 'issuer', className: 'text-xs font-medium text-primary' }),
            el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs line-clamp-2` }),
          ],
        }),
        section(theme.ctaSectionBg, 'py-12 sm:py-16', [
          el('FlexBox', { direction: 'flex-col md:flex-row', justify: 'justify-between', align: 'items-center', gapClass: 'gap-5' }, {
            content: [
              el('FlexBox', { direction: 'flex-col', align: 'items-start', gapClass: 'gap-1' }, {
                content: [
                  el('Heading', { text: 'Ready to Join Our Campus Community?', level: 'h2', className: theme.heroLayout === 'vanguard' ? 'text-2xl sm:text-3xl font-bold text-light' : `${theme.h2Class} text-2xl sm:text-3xl font-bold` }),
                  el('Text', { text: 'Check open admission windows, review program expenses, and submit your application online.', className: theme.heroLayout === 'vanguard' ? 'text-sm text-light/85' : `${theme.mutedClass} text-sm` }),
                ],
              }),
              el('FlexBox', { direction: 'flex-row', gapClass: 'gap-3', wrap: 'flex-wrap' }, {
                content: [
                  el('Button', { label: 'Admissions', href: '/admissions', variant: theme.heroLayout === 'vanguard' ? 'secondary' : 'primary', size: 'lg' }),
                  el('Button', { label: 'Contact Office', href: '/contact', variant: 'outline', size: 'lg' }),
                ],
              }),
            ],
          }),
        ]),
      ]),
    },
    // 2. About
    {
      title: 'About',
      slug: 'about',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'About Our Institution',
      meta_description: 'History, mission, vision, milestones, campus overview, and collaborations.',
      puck_data: buildCraftDoc([
        pageHeader('Institution Profile', 'About Our Campus', 'History, mission, vision, milestones, and institutional partnerships.', theme),
        dataListSection({ heading: 'Overview', endpoint: 'home/abouts', cardClass: c, layoutClass: 'grid grid-cols-1 md:grid-cols-2 gap-5', theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-sm` })] }),
        dataListSection({ heading: 'Mission', endpoint: 'home/missions', bgClass: theme.altBg, cardClass: c, layoutClass: 'grid grid-cols-1 md:grid-cols-2 gap-5', theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-sm` })] }),
        dataListSection({ heading: 'Vision', endpoint: 'home/visions', cardClass: c, layoutClass: 'grid grid-cols-1 md:grid-cols-2 gap-5', theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-sm` })] }),
        dataListSection({ heading: 'History', endpoint: 'home/histories', bgClass: theme.altBg, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-sm` })] }),
        dataListSection({ heading: 'Milestones', endpoint: 'home/milestones', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'year', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] }),
        dataListSection({ heading: 'Collaborations & Partners', endpoint: 'home/collaborations', bgClass: theme.altBg, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] }),
      ]),
    },
    // 3. Academic
    {
      title: 'Academic Overview',
      slug: 'academic',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Academic Programs & Expenses',
      meta_description: 'Structured primary academic hierarchy and published academic expense schedule.',
      puck_data: buildCraftDoc([
        pageHeader('Academics', 'Academic Structure & Fees', 'Explore active academic structure driven directly by live configuration.', theme),
        dataListSection({ heading: 'Academic Configuration', endpoint: 'home/academic-config', limit: 1, layoutClass: 'grid grid-cols-1', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'hierarchy_type', prefix: 'Structure: ', renderAs: 'badge' }), el('DynamicField', { field: 'primary_col', prefix: 'Primary Division: ', className: 'text-sm font-semibold text-fg' })] }),
        dataListSection({ heading: 'Academic Expenses Schedule', endpoint: 'home/academic-expenses', bgClass: theme.altBg, limit: 50, layoutClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'expense_type', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'amount', prefix: 'Amount: ', className: 'text-base font-bold text-primary tabular-nums' }), el('DynamicField', { field: 'frequency', prefix: 'Frequency: ', className: 'text-xs text-fg-muted' })] }),
      ]),
    },
    // 4. Department Info
    {
      title: 'Departments',
      slug: 'department-info',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Academic Departments',
      meta_description: 'Directory of academic departments and tuition schedules.',
      puck_data: buildCraftDoc([
        pageHeader('Primary Division', 'Academic Departments', 'Published departments and associated academic expenses.', theme),
        dataListSection({ heading: 'Departments', endpoint: 'home/departments', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'code', renderAs: 'badge' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] }),
        dataListSection({ heading: 'Department Fee Schedule', endpoint: 'home/academic-expenses', bgClass: theme.altBg, limit: 50, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'amount', className: 'text-sm font-bold text-primary tabular-nums' }), el('DynamicField', { field: 'frequency', className: 'text-xs text-fg-muted' })] }),
      ]),
    },
    // 5. Class Info
    {
      title: 'Classes',
      slug: 'class-info',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Academic Classes',
      meta_description: 'Directory of academic classes and published fee schedules.',
      puck_data: buildCraftDoc([
        pageHeader('Primary Division', 'Academic Classes', 'Published classes and associated academic expenses.', theme),
        dataListSection({ heading: 'Classes', endpoint: 'home/classes', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'code', renderAs: 'badge' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] }),
        dataListSection({ heading: 'Class Fee Schedule', endpoint: 'home/academic-expenses', bgClass: theme.altBg, limit: 50, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'amount', className: 'text-sm font-bold text-primary tabular-nums' }), el('DynamicField', { field: 'frequency', className: 'text-xs text-fg-muted' })] }),
      ]),
    },
    // 6-10. People Directories
    {
      title: 'Faculty & Teachers',
      slug: 'teachers',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Faculty Directory',
      meta_description: 'Active faculty and instructors directory.',
      puck_data: buildCraftDoc([
        pageHeader('People', 'Faculty & Teachers', 'Search and explore active faculty members ordered by rank.', theme),
        dataListSection({ heading: 'Faculty Directory', endpoint: 'home/teachers', limit: 50, search: true, layoutClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-44 object-cover rounded-lg' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'designation', className: 'text-xs font-medium text-primary' })] }),
      ]),
    },
    {
      title: 'Officers & Staff',
      slug: 'officers',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Officers & Administration',
      meta_description: 'Administrative officers and campus support staff.',
      puck_data: buildCraftDoc([
        pageHeader('People', 'Officers & Staff', 'Meet our campus administrative leadership and support officers.', theme),
        dataListSection({ heading: 'Officers Directory', endpoint: 'home/officers', limit: 50, search: true, layoutClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-40 object-cover rounded-lg' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'designation', className: 'text-xs text-primary' }), el('DynamicField', { field: 'department', className: 'text-xs text-fg-muted' })] }),
      ]),
    },
    {
      title: 'Governing Board',
      slug: 'board-members',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Governing Board',
      meta_description: 'Members of the governing board and trustees.',
      puck_data: buildCraftDoc([
        pageHeader('Governance', 'Governing Board Members', 'Leadership guiding institutional policy and long-term vision.', theme),
        dataListSection({ heading: 'Board Members', endpoint: 'home/board-members', limit: 50, layoutClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-44 object-cover rounded-lg' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'designation', className: 'text-xs font-medium text-primary' }), el('DynamicField', { field: 'bio', className: `${theme.mutedClass} text-xs` })] }),
      ]),
    },
    {
      title: 'Institution Heads',
      slug: 'institution-heads',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Institution Head & Principal',
      meta_description: 'Message and profile from the active institution head.',
      puck_data: buildCraftDoc([
        pageHeader('Leadership', 'Institution Head & Principal', 'Official address and profile from campus leadership.', theme),
        dataListSection({ heading: 'Active Leadership', endpoint: 'home/institution-heads', limit: 10, layoutClass: 'grid grid-cols-1 gap-5', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'badge' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'designation', className: 'text-xs text-primary' }), el('DynamicField', { field: 'message', className: `${theme.mutedClass} text-sm leading-relaxed` })] }),
      ]),
    },
    {
      title: 'Alumni',
      slug: 'alumni',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Alumni Network',
      meta_description: 'Directory of distinguished graduated alumni.',
      puck_data: buildCraftDoc([
        pageHeader('Community', 'Alumni Directory', 'Celebrating graduates making an impact across industries.', theme),
        dataListSection({ heading: 'Alumni', endpoint: 'home/alumni', limit: 50, search: true, layoutClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'batch', renderAs: 'badge' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'department', className: 'text-xs text-fg-muted' })] }),
      ]),
    },
    // 11-16. Bulletins (Lists + Detail Views)
    {
      title: 'Notices',
      slug: 'notices',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Official Notices',
      meta_description: 'Searchable archive of official campus notices and circulars.',
      puck_data: buildCraftDoc([
        pageHeader('Bulletins', 'Official Notices & Circulars', 'Stay updated with verified academic and administrative circulars.', theme),
        dataListSection({ heading: 'All Notices', endpoint: 'home/notices', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'published_date', dateFormat: 'short', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs line-clamp-3` }), el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/notices/{{slug}}', fallback: 'Open Notice & PDF →', className: 'text-xs font-semibold text-primary hover:underline mt-auto' })] }),
      ]),
    },
    {
      title: 'Notice Detail',
      slug: 'notices/[slug]',
      page_type: 'detail',
      is_homepage: false,
      meta_title: 'Notice Details',
      meta_description: 'Full notice view with inline PDF preview and download.',
      puck_data: buildCraftDoc([
        section(theme.heroBg, 'py-10 sm:py-14', [
          el('Link', { label: '← Back to Notices', href: '/notices', className: 'text-xs font-semibold text-primary hover:underline' }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/notices/{{params.slug}}', field: 'published_date', dateFormat: 'short', renderAs: 'badge' }),
          el('Spacer', { height: '10px' }),
          el('DynamicField', { endpoint: 'home/notices/{{params.slug}}', field: 'title', renderAs: 'heading', className: `${theme.h1Class} text-2xl sm:text-4xl font-bold` }),
          el('Spacer', { height: '12px' }),
          el('DynamicField', { endpoint: 'home/notices/{{params.slug}}', field: 'description', className: `${theme.mutedClass} text-sm sm:text-base leading-relaxed` }),
          el('Spacer', { height: '20px' }),
          el('DynamicField', { endpoint: 'home/notices/{{params.slug}}', field: 'file_url', renderAs: 'pdf' }),
        ]),
      ]),
    },
    {
      title: 'News',
      slug: 'news',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Campus News & Press',
      meta_description: 'Latest news articles and announcements.',
      puck_data: buildCraftDoc([
        pageHeader('Bulletins', 'Campus News & Press', 'Achievements, research milestones, and press updates.', theme),
        dataListSection({ heading: 'News Archive', endpoint: 'home/news', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-44 object-cover rounded-lg' }), el('DynamicField', { field: 'category', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'summary', className: `${theme.mutedClass} text-xs line-clamp-2` }), el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/news/{{slug}}', fallback: 'Read Full Article →', className: 'text-xs font-semibold text-primary hover:underline' })] }),
      ]),
    },
    {
      title: 'News Detail',
      slug: 'news/[slug]',
      page_type: 'detail',
      is_homepage: false,
      meta_title: 'News Article',
      meta_description: 'Full campus news article.',
      puck_data: buildCraftDoc([
        section(theme.heroBg, 'py-10 sm:py-14', [
          el('Link', { label: '← Back to News', href: '/news', className: 'text-xs font-semibold text-primary hover:underline' }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/news/{{params.slug}}', field: 'category', renderAs: 'badge' }),
          el('Spacer', { height: '10px' }),
          el('DynamicField', { endpoint: 'home/news/{{params.slug}}', field: 'title', renderAs: 'heading', className: `${theme.h1Class} text-2xl sm:text-4xl font-bold` }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/news/{{params.slug}}', field: 'image', renderAs: 'image', className: 'w-full max-h-96 object-cover rounded-xl' }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/news/{{params.slug}}', field: 'content', className: `${theme.mutedClass} text-sm sm:text-base leading-relaxed` }),
        ]),
      ]),
    },
    {
      title: 'Events',
      slug: 'events',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Campus Events',
      meta_description: 'Upcoming and archived campus events.',
      puck_data: buildCraftDoc([
        pageHeader('Bulletins', 'Campus Events', 'Seminars, exhibitions, competitions, and cultural highlights.', theme),
        dataListSection({ heading: 'Events Calendar', endpoint: 'home/events', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-44 object-cover rounded-lg' }), el('DynamicField', { field: 'event_date', dateFormat: 'short', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'location', className: 'text-xs text-fg-muted' }), el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/events/{{slug}}', fallback: 'View Event →', className: 'text-xs font-semibold text-primary hover:underline' })] }),
      ]),
    },
    {
      title: 'Event Detail',
      slug: 'events/[slug]',
      page_type: 'detail',
      is_homepage: false,
      meta_title: 'Event Details',
      meta_description: 'Full event venue, schedule, and overview.',
      puck_data: buildCraftDoc([
        section(theme.heroBg, 'py-10 sm:py-14', [
          el('Link', { label: '← Back to Events', href: '/events', className: 'text-xs font-semibold text-primary hover:underline' }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/events/{{params.slug}}', field: 'event_date', dateFormat: 'short', renderAs: 'badge' }),
          el('Spacer', { height: '10px' }),
          el('DynamicField', { endpoint: 'home/events/{{params.slug}}', field: 'title', renderAs: 'heading', className: `${theme.h1Class} text-2xl sm:text-4xl font-bold` }),
          el('Spacer', { height: '8px' }),
          el('DynamicField', { endpoint: 'home/events/{{params.slug}}', field: 'location', prefix: 'Venue: ', className: 'text-sm font-medium text-primary' }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/events/{{params.slug}}', field: 'description', className: `${theme.mutedClass} text-sm sm:text-base leading-relaxed` }),
        ]),
      ]),
    },
    // 17-18. Courses
    {
      title: 'Courses',
      slug: 'courses',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Courses Catalog',
      meta_description: 'Browse published courses with mentors, pricing, and enrollment links.',
      puck_data: buildCraftDoc([
        pageHeader('Learning', 'Courses Catalog', 'Structured online and hybrid programs led by experienced mentors.', theme),
        dataListSection({ heading: 'Available Courses', endpoint: 'home/courses', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'thumbnail_url', renderAs: 'image', className: 'w-full h-44 object-cover rounded-lg' }), el('DynamicField', { field: 'subject_name', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'primary_teacher_name', prefix: 'Mentor: ', className: 'text-xs text-fg-muted' }), el('DynamicField', { field: 'price', prefix: 'Fee: ', className: 'text-sm font-bold text-primary tabular-nums' }), el('DynamicField', { field: 'title', renderAs: 'link', hrefTemplate: '/courses/{{slug}}', fallback: 'View Syllabus & Enroll →', className: 'text-xs font-semibold text-primary hover:underline' })] }),
      ]),
    },
    {
      title: 'Course Detail',
      slug: 'courses/[slug]',
      page_type: 'detail',
      is_homepage: false,
      meta_title: 'Course Overview',
      meta_description: 'Course syllabus, mentor details, and enrollment action.',
      puck_data: buildCraftDoc([
        section(theme.heroBg, 'py-10 sm:py-14', [
          el('Link', { label: '← Back to Courses', href: '/courses', className: 'text-xs font-semibold text-primary hover:underline' }),
          el('Spacer', { height: '14px' }),
          el('DynamicField', { endpoint: 'home/courses?slug={{params.slug}}', field: 'title', renderAs: 'heading', className: `${theme.h1Class} text-2xl sm:text-4xl font-bold` }),
          el('Spacer', { height: '10px' }),
          el('DynamicField', { endpoint: 'home/courses?slug={{params.slug}}', field: 'description', className: `${theme.mutedClass} text-sm sm:text-base` }),
          el('Spacer', { height: '16px' }),
          el('Button', { label: 'Enroll via Portal', href: '/auth/learner', variant: 'primary', size: 'lg' }),
        ]),
      ]),
    },
    // 19. Admissions
    {
      title: 'Admissions',
      slug: 'admissions',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Admissions & Circulars',
      meta_description: 'Open admission windows, eligibility timelines, and online application.',
      puck_data: buildCraftDoc([
        pageHeader('Admissions', 'Admissions & Application Portal', 'Review active admission windows, timelines, and online application steps.', theme),
        dataListSection({ heading: 'Open & Upcoming Windows', endpoint: 'home/admission-status', limit: 10, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'status', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'end_date', prefix: 'Deadline: ', dateFormat: 'short', className: 'text-xs font-medium text-primary' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` }), el('Button', { label: 'Apply Online', href: '/admission/apply', variant: 'primary', size: 'sm' })] }),
      ]),
    },
    // 20-26. Campus Life
    { title: 'Clubs', slug: 'clubs', page_type: 'page', is_homepage: false, meta_title: 'Student Clubs', meta_description: 'Active student clubs and societies.', puck_data: buildCraftDoc([pageHeader('Campus Life', 'Clubs & Societies', 'Student-led organizations fostering leadership and innovation.', theme), dataListSection({ heading: 'Clubs', endpoint: 'home/clubs', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image', renderAs: 'image', className: 'w-full h-36 object-cover rounded-lg' }), el('DynamicField', { field: 'category', renderAs: 'badge' }), el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'motto', className: 'text-xs italic text-primary' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] })]) },
    { title: 'Club News', slug: 'club-news', page_type: 'page', is_homepage: false, meta_title: 'Club News', meta_description: 'Announcements and activities from student clubs.', puck_data: buildCraftDoc([pageHeader('Campus Life', 'Club News & Updates', 'Workshops, meets, and announcements across student clubs.', theme), dataListSection({ heading: 'Latest Club Updates', endpoint: 'home/club-news', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] })]) },
    { title: 'Facilities', slug: 'facilities', page_type: 'page', is_homepage: false, meta_title: 'Campus Facilities', meta_description: 'Laboratories, libraries, auditoriums, and campus services.', puck_data: buildCraftDoc([pageHeader('Campus Life', 'Facilities & Labs', 'Explore modern academic labs, libraries, and campus amenities.', theme), dataListSection({ heading: 'Facilities', endpoint: 'home/facilities', limit: 50, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] })]) },
    { title: 'Hostels', slug: 'hostels', page_type: 'page', is_homepage: false, meta_title: 'Hostels & Residences', meta_description: 'Public residence overview and seat capacities (no occupant PII).', puck_data: buildCraftDoc([pageHeader('Campus Life', 'Hostels & Residences', 'Public hostel capacity overview — occupant records remain private.', theme), dataListSection({ heading: 'Residence Halls', endpoint: 'home/hostels', limit: 30, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'name', renderAs: 'heading' }), el('DynamicField', { field: 'capacity', prefix: 'Capacity: ', className: 'text-sm font-semibold text-primary tabular-nums' })] })]) },
    { title: 'Infrastructure', slug: 'infrastructure', page_type: 'page', is_homepage: false, meta_title: 'Campus Infrastructure', meta_description: 'Academic buildings, blocks, and campus grounds.', puck_data: buildCraftDoc([pageHeader('Campus Life', 'Infrastructure', 'Buildings, grounds, and smart classroom facilities.', theme), dataListSection({ heading: 'Campus Blocks', endpoint: 'home/infrastructure', limit: 30, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] })]) },
    { title: 'Gallery', slug: 'gallery', page_type: 'page', is_homepage: false, meta_title: 'Photo Gallery', meta_description: 'Moments and highlights from across campus.', puck_data: buildCraftDoc([pageHeader('Media', 'Campus Gallery', 'Highlights from convocations, labs, sports, and campus life.', theme), dataListSection({ heading: 'Photos', endpoint: 'home/gallery', limit: 50, layoutClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'image_url', renderAs: 'image', className: 'w-full h-56 object-cover rounded-lg' }), el('DynamicField', { field: 'title', className: 'text-xs font-semibold text-fg' })] })]) },
    { title: 'Awards', slug: 'awards', page_type: 'page', is_homepage: false, meta_title: 'Awards & Honors', meta_description: 'Institutional recognitions and accreditations.', puck_data: buildCraftDoc([pageHeader('Recognition', 'Awards & Honors', 'National and international institutional distinctions.', theme), dataListSection({ heading: 'Recognitions', endpoint: 'home/awards', limit: 50, search: true, cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'year', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'issuer', className: 'text-xs font-medium text-primary' }), el('DynamicField', { field: 'description', className: `${theme.mutedClass} text-xs` })] })]) },
    // 27-29. Support & Info
    { title: 'FAQs', slug: 'faqs', page_type: 'page', is_homepage: false, meta_title: 'Frequently Asked Questions', meta_description: 'Answers to common academic and admission questions.', puck_data: buildCraftDoc([pageHeader('Support', 'Frequently Asked Questions', 'Quick answers for students, parents, and prospective applicants.', theme), dataListSection({ heading: 'FAQs', endpoint: 'home/faqs', limit: 50, search: true, layoutClass: 'grid grid-cols-1 gap-3', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'category', renderAs: 'badge' }), el('DynamicField', { field: 'question', renderAs: 'heading' }), el('DynamicField', { field: 'answer', className: `${theme.mutedClass} text-sm` })] })]) },
    { title: 'Policies', slug: 'policies', page_type: 'page', is_homepage: false, meta_title: 'Campus Policies', meta_description: 'Published institutional policies and code of conduct.', puck_data: buildCraftDoc([pageHeader('Governance', 'Institutional Policies', 'Academic integrity, conduct, and operational guidelines.', theme), dataListSection({ heading: 'Published Policies', endpoint: 'home/policies', limit: 50, layoutClass: 'grid grid-cols-1 gap-4', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'category', renderAs: 'badge' }), el('DynamicField', { field: 'title', renderAs: 'heading' }), el('DynamicField', { field: 'content', className: `${theme.mutedClass} text-sm leading-relaxed` })] })]) },
    { title: 'Contact', slug: 'contact', page_type: 'page', is_homepage: false, meta_title: 'Contact Office', meta_description: 'Campus address, telephone, email, and office inquiries.', puck_data: buildCraftDoc([pageHeader('Support', 'Contact Campus Office', 'Reach our administrative and admissions desk.', theme), dataListSection({ heading: 'Official Directory', endpoint: 'home/contact', limit: 1, layoutClass: 'grid grid-cols-1 md:grid-cols-2 gap-5', cardClass: c, theme, itemTemplate: [el('DynamicField', { field: 'school_name', renderAs: 'heading' }), el('DynamicField', { field: 'address', prefix: 'Address: ', className: 'text-sm text-fg-muted' }), el('DynamicField', { field: 'phone', prefix: 'Phone: ', className: 'text-sm text-fg-muted' }), el('DynamicField', { field: 'email', prefix: 'Email: ', className: 'text-sm text-primary font-medium' })] })]) },
    // 30. Fee Payment
    {
      title: 'Pay Fees',
      slug: 'pay',
      page_type: 'page',
      is_homepage: false,
      meta_title: 'Online Fee Payment',
      meta_description: 'Secure public fee lookup and server-verified payment gateway portal.',
      puck_data: buildCraftDoc([
        pageHeader('Payments', 'Online Fee Payment Portal', 'All payable amounts are calculated and verified strictly server-side.', theme),
        section(theme.altBg, 'py-10 sm:py-14', [
          el('GridBox', { columns: 'grid-cols-1 md:grid-cols-2', gapClass: 'gap-6' }, {
            content: [
              el('FlexBox', { direction: 'flex-col', align: 'items-start', gapClass: 'gap-3', className: c }, {
                content: [
                  el('Badge', { label: 'Student Portal', variant: 'primary' }),
                  el('Heading', { text: 'Pay Tuition & Dues Securely', level: 'h2', className: `${theme.h2Class} text-xl font-bold` }),
                  el('Text', { text: 'Sign in with your verified student credentials to view server-computed invoices and complete payment via active gateways.', className: `${theme.mutedClass} text-sm` }),
                  el('Button', { label: 'Open Student Fee Portal', href: '/auth/student', variant: 'primary', size: 'md' }),
                ],
              }),
              el('FlexBox', { direction: 'flex-col', align: 'items-start', gapClass: 'gap-3', className: c }, {
                content: [
                  el('Badge', { label: 'Fee Schedule', variant: 'secondary' }),
                  el('Heading', { text: 'Published Academic Expenses', level: 'h2', className: `${theme.h2Class} text-xl font-bold` }),
                  el('Text', { text: 'Review transparent tuition, semester, and examination fee schedules published by the institution.', className: `${theme.mutedClass} text-sm` }),
                  el('Button', { label: 'View Fee Schedule', href: '/academic', variant: 'outline', size: 'md' }),
                ],
              }),
            ],
          }),
        ]),
      ]),
    },
  ];

  return pages;
}

/* -------------------------------------------------------------------------- */
/* Idempotent Seed Function                                                   */
/* -------------------------------------------------------------------------- */

export async function seedThemes(): Promise<{
  themes_seeded: number;
  pages_seeded: number;
}> {
  const client = await pool.connect();
  let themesSeeded = 0;
  let pagesSeeded = 0;

  try {
    await client.query('BEGIN');

    for (const theme of THEMES) {
      if (theme.isDefault) {
        await client.query(`UPDATE website_themes SET is_default = FALSE WHERE slug <> $1`, [theme.slug]);
      }

      const navbarData = buildCraftDoc([
        el('Navbar', {
          sticky: 'yes',
          brandName: '',
          announcementText: theme.announcementText,
          announcementClassName: theme.announcementClass,
          className: theme.navbarClass,
          links: SHARED_NAV_LINKS,
          ctaLabel: 'Pay Fees',
          ctaHref: '/pay',
          portalLabel: 'Portal Login',
          portalHref: '/auth/access',
        }),
      ]);

      const sidebarData = buildCraftDoc([
        el('Sidebar', {
          position: 'right',
          className: theme.sidebarClass,
          links: SHARED_SIDEBAR_LINKS,
        }),
      ]);

      const footerData = buildCraftDoc([
        el('Footer', {
          tagline: 'Official digital campus portal powered by live institutional records.',
          columns: SHARED_FOOTER_COLUMNS,
          className: theme.footerClass,
          copyrightSuffix: 'All rights reserved.',
        }),
      ]);

      const upsertThemeRes = await client.query(
        `INSERT INTO website_themes (
           name, slug, category, description, status, is_published, is_active, is_featured, is_default,
           design_tokens, navbar_data, sidebar_data, footer_data, card_styles, announcement_card, published_at
         ) VALUES ($1,$2,$3,$4,'published',TRUE,TRUE,TRUE,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,CURRENT_TIMESTAMP)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           description = EXCLUDED.description,
           status = 'published',
           is_published = TRUE,
           is_active = TRUE,
           is_featured = TRUE,
           is_default = EXCLUDED.is_default,
           design_tokens = EXCLUDED.design_tokens,
           navbar_data = EXCLUDED.navbar_data,
           sidebar_data = EXCLUDED.sidebar_data,
           footer_data = EXCLUDED.footer_data,
           card_styles = EXCLUDED.card_styles,
           announcement_card = EXCLUDED.announcement_card,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id`,
        [
          theme.name,
          theme.slug,
          theme.category,
          theme.description,
          theme.isDefault,
          JSON.stringify(theme.tokens),
          JSON.stringify(navbarData),
          JSON.stringify(sidebarData),
          JSON.stringify(footerData),
          JSON.stringify(theme.cardStyles),
          JSON.stringify(theme.announcementCard),
        ]
      );

      const themeId = Number(upsertThemeRes.rows[0].id);
      themesSeeded++;

      const pages = buildThemePages(theme);
      for (let idx = 0; idx < pages.length; idx++) {
        const page = pages[idx];
        await client.query(
          `INSERT INTO themes_pages (
             theme_id, title, slug, page_type, puck_data, meta_title, meta_description,
             is_homepage, is_published, sort_order
           ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,TRUE,$9)
           ON CONFLICT (theme_id, slug) DO UPDATE SET
             title = EXCLUDED.title,
             page_type = EXCLUDED.page_type,
             puck_data = EXCLUDED.puck_data,
             meta_title = EXCLUDED.meta_title,
             meta_description = EXCLUDED.meta_description,
             is_homepage = EXCLUDED.is_homepage,
             is_published = TRUE,
             sort_order = EXCLUDED.sort_order,
             updated_at = CURRENT_TIMESTAMP`,
          [
            themeId,
            page.title,
            page.slug,
            page.page_type,
            JSON.stringify(page.puck_data),
            page.meta_title,
            page.meta_description,
            page.is_homepage,
            idx,
          ]
        );
        pagesSeeded++;
      }
    }

    // Preserve platform email & SMS starter themes idempotently
    const commEmailSeeds = [
      {
        name: 'Academic Clean',
        slug: 'academic-clean',
        category: 'academic',
        audience_scope: 'all',
        description: 'Clean single-column institutional email layout.',
        primary_color: '#2563EB',
        accent_color: '#06B6D4',
        header_logo_position: 'left',
        footer_text: 'This message was sent from the official campus communications portal.',
        is_default: true,
        html_template: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /></head><body style="margin:0;padding:24px;background:#f8fafc;font-family:sans-serif;color:#0f172a;"><table width="100%" style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;"><tr><td style="padding:20px 28px;background:{{primary_color}};color:#fff;"><strong>{{institution_name}}</strong></td></tr><tr><td style="padding:28px;"><h2>{{title}}</h2><p>Hello {{recipient_name}},</p><div>{{body}}</div>{{action_button}}</td></tr><tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">{{footer}}</td></tr></table></body></html>`,
        text_template: '[{{institution_name}}] {{title}}\n\nHello {{recipient_name}},\n\n{{body}}\n\n{{footer}}',
      },
      {
        name: 'Royal Heritage',
        slug: 'royal-heritage',
        category: 'official',
        audience_scope: 'all',
        description: 'Formal institutional email layout.',
        primary_color: '#101B3F',
        accent_color: '#D97706',
        header_logo_position: 'center',
        footer_text: 'Official Electronic Correspondence.',
        is_default: false,
        html_template: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /></head><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Georgia,serif;color:#0f172a;"><table width="100%" style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #cbd5e1;border-top:4px solid {{accent_color}};border-radius:8px;"><tr><td style="padding:24px 32px;background:{{primary_color}};color:#fff;text-align:center;"><strong>{{institution_name}}</strong></td></tr><tr><td style="padding:30px 32px;font-family:sans-serif;"><h2>{{title}}</h2><p>Dear {{recipient_name}},</p><div>{{body}}</div>{{action_button}}</td></tr><tr><td style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">{{footer}}</td></tr></table></body></html>`,
        text_template: 'OFFICIAL - {{institution_name}}\n{{title}}\n\nDear {{recipient_name}},\n\n{{body}}\n\n{{footer}}',
      },
    ];

    for (const et of commEmailSeeds) {
      await client.query(
        `INSERT INTO platform_email_themes (
           name, slug, category, audience_scope, description, html_template, text_template,
           primary_color, accent_color, header_logo_position, footer_text, is_default, is_active
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,TRUE)
         ON CONFLICT (slug) DO NOTHING`,
        [
          et.name,
          et.slug,
          et.category,
          et.audience_scope,
          et.description,
          et.html_template,
          et.text_template,
          et.primary_color,
          et.accent_color,
          et.header_logo_position,
          et.footer_text,
          et.is_default,
        ]
      );
    }

    const commSmsSeeds = [
      {
        name: 'Institution Standard Header',
        slug: 'sms-institution-standard',
        category: 'general',
        audience_scope: 'all',
        description: 'Prefixes outgoing SMS with your institution short header cleanly.',
        template_text: '[{{prefix}}] {{message}}',
        max_length: 160,
        sender_header: 'CAMPUS',
        is_default: true,
      },
      {
        name: 'Urgent Exam & Notice Format',
        slug: 'sms-urgent-notice',
        category: 'academic',
        audience_scope: 'all',
        description: 'Highlights urgent academic notices and exam schedules.',
        template_text: 'NOTICE ({{prefix}}): {{message}} - {{institution_name}}',
        max_length: 160,
        sender_header: 'NOTICE',
        is_default: false,
      },
    ];

    for (const st of commSmsSeeds) {
      await client.query(
        `INSERT INTO platform_sms_themes (
           name, slug, category, audience_scope, description, template_text, max_length, sender_header, is_default, is_active
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE)
         ON CONFLICT (slug) DO NOTHING`,
        [st.name, st.slug, st.category, st.audience_scope, st.description, st.template_text, st.max_length, st.sender_header, st.is_default]
      );
    }

    await client.query('COMMIT');
    console.log(`✅ Seeded ${themesSeeded} atomic Craft.js themes & ${pagesSeeded} pages (${THEMES.map((t) => t.slug).join(', ')})`);
    return { themes_seeded: themesSeeded, pages_seeded: pagesSeeded };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
