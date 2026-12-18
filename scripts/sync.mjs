// يبني صفحات الإعدادات والأقسام من twilight.json الخاص بالثيم: npm run sync -- <مسار مجلد الثيم>
import fs from 'node:fs'; import path from 'node:path';
const theme = process.argv[2] || '../durra';
const t = JSON.parse(fs.readFileSync(path.join(theme, 'twilight.json'), 'utf8'));
const out = new URL('../src/content/docs/', import.meta.url).pathname;
const ar = (v) => (v && typeof v === 'object' ? v.ar : v) || '';
const plain = (h) => ar(h).replace(/<[^>]+>/g, ' ').replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
const cell = (s) => plain(s).replace(/\|/g, '\\|').replace(/[<>{}]/g, (c) => `&#${c.charCodeAt(0)};`);
const kinds = { switch: 'تشغيل أو إيقاف', text: 'نص', textarea: 'نص طويل', image: 'صورة', color: 'لون', integer: 'رقم', collection: 'قائمة عناصر', 'variable-list': 'رابط', datetime: 'تاريخ ووقت' };
const sources = { products: 'منتجات من متجرك', categories: 'تصنيفات من متجرك', brands: 'ماركات من متجرك', tags: 'وسوم من متجرك', products_tags: 'وسم من متجرك' };
function values(f) {
  if (f.options?.length) return f.options.map((o) => cell(o.label)).join('، ');
  if (sources[f.source]) return sources[f.source];
  if (f.format === 'integer' && f.minimum != null) return `رقم من ${f.minimum} إلى ${f.maximum}`;
  return kinds[f.format] || 'اختيار';
}
const table = (fields, depth = '') => fields.filter((f) => f.type !== 'static').flatMap((f) => [
  `| ${depth}${depth ? '' : '**'}${(cell(f.label) || 'العناصر')}${depth ? '' : '**'} | ${values(f)} | ${cell(f.description) || '—'} |`,
  ...(f.fields ? table(f.fields, '↳ ') : []),
]);
const head = '| الخيار | القيم | ملاحظة |\n| --- | --- | --- |\n';
const write = (dir, slug, title, description, body, order) => { fs.mkdirSync(path.join(out, dir), { recursive: true }); fs.writeFileSync(path.join(out, dir, `${slug}.md`), `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\nsidebar:\n  order: ${order}\n---\n\n${body}\n`); };
for (const d of ['settings', 'sections']) fs.rmSync(path.join(out, d), { recursive: true, force: true });

// لقطات الديمو (src/assets/shots): تظهر تحت الوصف إن وُجد ملف باسم القسم أو المجموعة
const shotsDir = new URL('../src/assets/shots/', import.meta.url).pathname;
const shot = (file, alt) => (fs.existsSync(path.join(shotsDir, `${file}.webp`)) ? `![${alt}](../../../assets/shots/${file}.webp)\n\n` : '');
const groupShots = {
  places: [['ed-header', 'خيارات رأس الصفحة في محرر سلة'], ['s-footer', 'تذييل الصفحة في متجر الديمو']],
  header: [['ed-header', 'خيارات رأس الصفحة في محرر سلة'], ['s-dark', 'رأس الصفحة داخل الواجهة في إطار واحد']],
  footer: [['s-footer', 'تذييل الصفحة في متجر الديمو']], announce: [['s-announce', 'شريط الإعلان فوق رأس الصفحة']],
  colors: [['ed-colors', 'خيارات الألوان والوضع الداكن في محرر سلة'], ['s-light', 'المتجر نفسه في الوضع الفاتح']],
  shapes: [['ed-shapes', 'خيارات الخط والزوايا والأزرار']], motion: [['ed-motion', 'خيارات الحركة']],
  card: [['s-card', 'بطاقة المنتج الكلاسيكية في الوضع الفاتح'], ['new', 'بطاقة اللوحة العائمة في الوضع الداكن']],
  'card-parts': [['s-quick', 'النظرة السريعة']], listing: [['s-listing', 'صفحة التصنيف']], product: [['s-product', 'صفحة المنتج']],
  cart: [['s-cart', 'صفحة السلة']], search: [['s-search', 'لوحة البحث على الكمبيوتر']], home: [['ed-home', 'أقسام الصفحة الرئيسية في محرر سلة']], mega: [['s-menu', 'قائمة منسدلة بالتصنيفات الفرعية']],
};
groupShots.colors.push(['identities', 'الهويات الجاهزة السبع وألوان ميساء: رأس الصفحة وبطاقات المنتجات في كل هوية']);
groupShots.colors.push(['band-orbit', 'المدار في الوضع الفاتح: خلفية فاتحة تتبع لون المتجر'], ['band-offer', 'عروض الساعة في الوضع الفاتح'], ['band-rack', 'الرفّ في الوضع الفاتح']);

// لقطة لكل شكل: ملف باسم <البادئة>-<القيمة>.webp لكل قيمة في خيار الشكل، وعنوانها اسم القيمة في المحرر
const styleFields = { header: [['zv_header_style', 'header']], footer: [['zv_footer_style', 'footer']], card: [['zv_card_look', 'card']],
  hero: [['hero_style', 'hero'], ['lens_window', 'hero-lens']], vitrine: [['layout', 'vitrine']], best: [['layout', 'best']], categories: [['layout', 'categories']],
  words: [['layout', 'words']], bundle: [['layout', 'bundle']], fragrance: [['layout', 'fragrance']], chapters: [['display_mode', 'chapters']], tailoring: [['layout', 'tailoring']] };
const styles = (slug, fields) => { const out = (styleFields[slug] || []).flatMap(([id, pre]) => { const f = fields.find((x) => x.id === id); return (f?.options || []).filter((o) => fs.existsSync(path.join(shotsDir, `${pre}-${o.value}.webp`))).map((o) => `**${pre === 'hero-lens' ? `${plain(f.label)}: ` : ''}${plain(o.label)}**\n\n![${plain(f.label)}: ${plain(o.label)}](../../../assets/shots/${pre}-${o.value}.webp)\n\n`); });
  const f0 = fields.find((x) => x.id === styleFields[slug]?.[0]?.[0]);
  return out.length ? `## الأشكال\n\nتختار الشكل من «${plain(f0.label)}». اللقطات بمحتوى تجريبي.\n\n${out.join('')}` : ''; };

// الإعدادات العامة: كل عنوان في «تخصيص» صفحة
const groups = []; let g;
for (const f of t.settings) {
  if (f.type === 'static') {
    const m = f.format === 'title' && String(ar(f.value ?? f.label)).match(/<h6[^>]*>([\s\S]*?)<\/h6>([\s\S]*)/);
    if (m) groups.push((g = { slug: f.id.replace(/^zv_title_/, '').replace(/_/g, '-'), title: plain(m[1]), about: f.id === 'zv_title_places' ? 'خياراتهما في «صفحات المتجر»: الهيدر بشريط إعلانه وبحثه وقوائمه، والفوتر بألوانه وروابطه. احفظ تغييراتك قبل فتحهما.' : plain(m[2]), fields: [], notes: [] }));
    else if (f.format === 'description' && g) g.notes.push(plain(f.value ?? f.label));
  } else if (g) g.fields.push(f);
}
groups.forEach((x, i) => write('settings', x.slug, x.title, x.about, `${x.about}\n\n${(groupShots[x.slug] || []).map(([f, a]) => shot(f, a)).join('')}${x.notes.map((n) => `:::note\n${n}\n:::\n`).join('\n')}\n${styles(x.slug, x.fields)}${table(x.fields).length ? (styles(x.slug, x.fields) ? '## الخيارات\n\n' : '') + head + table(x.fields).join('\n') : ''}`, i + 2));
write('settings', 'index', 'الإعدادات العامة', 'كل مجموعات الإعدادات في ثيم ميساء', `تجدها في لوحة سلة ← «تصميم المتجر» ← «تخصيص». لكل خيار قيمة جاهزة، فلا يلزمك تغيير شيء حتى يعمل المتجر.\n\n| المجموعة | ما فيها |\n| --- | --- |\n${groups.map((x) => `| [${x.title}](/maisa-docs/settings/${x.slug}/) | ${x.about} |`).join('\n')}`, 1);

// الأقسام
const own = t.components.filter((c) => c.path.startsWith('home.zv-')), salla = t.components.filter((c) => !own.includes(c));
const name = (c) => ar(c.title).replace(/^ميساء: /, ''), short = (c) => c.path.replace('home.', '').replace(/^zv-/, ''), slug = (c) => (salla.includes(c) && own.some((o) => short(o) === short(c)) ? `salla-${short(c)}` : short(c));
const noAbout = { 'home.zv-recent': 'المنتجات التي شاهدها العميل في متجرك. لا يظهر القسم لمن لم يفتح أي منتج بعد.', 'home.zv-coupons': 'بطاقات بأكواد الخصم ينسخها العميل بضغطة. أنشئ الكوبون نفسه في سلة أولاً. لا يظهر القسم بدون كوبون.', 'home.zv-tiers': 'مستويات الخصم في متجرك، مرتبة من الأقل إلى الأعلى. أنشئ العرض نفسه في سلة أولاً. لا يظهر القسم بدون مستويات.' };
const about = (c) => plain(c.fields.find((f) => f.type === 'static' && f.id === 'zv_about')?.value) || noAbout[c.path] || 'قسم من أقسام سلة الأساسية بتصميم ميساء.';
t.components.forEach((c) => write('sections', slug(c), name(c), about(c), `${about(c)}\n\n${c.path.startsWith('home.zv-') ? shot(slug(c), `قسم «${name(c)}» في متجر الديمو`) : ''}${own.includes(c) ? styles(slug(c), c.fields) : ''}## خيارات القسم\n\n${head}${table(c.fields).join('\n')}`, own.includes(c) ? own.indexOf(c) + 2 : 100 + salla.indexOf(c)));
const list = (cs) => `| القسم | ما هو، ومتى يناسبك |\n| --- | --- |\n${cs.map((c) => `| [${name(c)}](/maisa-docs/sections/${slug(c)}/) | ${about(c)} |`).join('\n')}`;
write('sections', 'index', 'أقسام الصفحة الرئيسية', 'كل الأقسام المتاحة في ثيم ميساء', `أضف القسم من «تخصيص» ← «الصفحة الرئيسية»، ثم رتّبه بالسحب. الصفحة الأنسب من 6 إلى 9 أقسام.\n\n${shot('ed-home', 'أقسام الصفحة الرئيسية في محرر سلة')}## أقسام ميساء (${own.length})\n\n${list(own)}\n\n## أقسام إضافية (${salla.length})\n\n${list(salla)}`, 1);
fs.writeFileSync(new URL('../src/data/site.json', import.meta.url), JSON.stringify({ groups: groups.map(({ slug, title }) => ({ slug, title })), own: own.map((c) => ({ slug: slug(c), title: name(c) })), salla: salla.map((c) => ({ slug: slug(c), title: name(c) })) }, null, 1));
console.log(groups.length, 'مجموعة،', own.length, 'قسماً من ميساء،', salla.length, 'من سلة');
