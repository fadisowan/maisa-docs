import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import site from './src/data/site.json' with { type: 'json' };
const items = (dir, list) => list.map((x) => ({ label: x.title, slug: `${dir}/${x.slug}` }));
// «أهم الخيارات» و«بقية الإعدادات»: القائمتان وترتيبهما في scripts/options.mjs
const groups = (top) => items('settings', site.groups.filter((x) => !!x.top === top));
export default defineConfig({
  site: 'https://fadisowan.github.io', base: '/maisa-docs', trailingSlash: 'always',
  integrations: [starlight({
    title: 'دليل ميساء', description: 'التوثيق العربي لثيم «ميساء» على منصة سلة: البداية، والإعدادات العامة، وأقسام الصفحة الرئيسية.',
    favicon: '/favicon.svg', defaultLocale: 'root', locales: { root: { label: 'العربية', lang: 'ar', dir: 'rtl' } },
    customCss: ['./src/styles/custom.css'],
    components: { Search: './src/components/Search.astro', MarkdownContent: './src/components/MarkdownContent.astro' },
    sidebar: [
      { label: 'جهّز متجرك في 7 خطوات', slug: 'docs/start', badge: { text: 'ابدأ هنا', variant: 'default' } },
      { label: 'الرئيسية', link: '/' },
      { label: 'أدلة سريعة', items: [{ label: 'الشعار', slug: 'docs/logo' }, { label: 'ترتيب الصفحة حسب متجرك', slug: 'docs/layouts' }, { label: 'أشكال بطاقة المنتج', slug: 'docs/cards' }, { label: 'الصور', slug: 'docs/images' }] },
      { label: 'أهم الخيارات', items: groups(true) },
      { label: 'بقية الإعدادات', collapsed: true, items: [...groups(false), { label: 'كل الإعدادات في صفحة', slug: 'settings' }] },
      { label: 'أقسام الصفحة الرئيسية', collapsed: true, items: [{ label: 'كل الأقسام', slug: 'sections' }, { label: `أقسام ميساء (${site.own.length})`, collapsed: true, items: items('sections', site.own) }, { label: `أقسام إضافية (${site.salla.length})`, collapsed: true, items: items('sections', site.salla) }] },
      { label: 'المساعدة', items: [{ label: 'أسئلة تتكرر', slug: 'docs/faq' }, { label: 'الدعم', slug: 'docs/support' }] },
    ],
    tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 }, lastUpdated: false,
  })],
});
