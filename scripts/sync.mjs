// يبني صفحات الإعدادات والأقسام من twilight.json الخاص بالثيم: npm run sync -- <مسار مجلد الثيم>
import fs from 'node:fs'; import path from 'node:path';
const theme = process.argv[2] || '../durra';
const t = JSON.parse(fs.readFileSync(path.join(theme, 'twilight.json'), 'utf8'));
const out = new URL('../src/content/docs/', import.meta.url).pathname;
const ar = (v) => (v && typeof v === 'object' ? v.ar : v) || '';
const plain = (h) => ar(h).replace(/<[^>]+>/g, ' ').replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
const cell = (s) => plain(s).replace(/\|/g, '\\|').replace(/[<>{}]/g, (c) => `&#${c.charCodeAt(0)};`);
const kinds = { switch: 'تشغيل أو إيقاف', text: 'نص', textarea: 'نص طويل', image: 'صورة', color: 'لون', integer: 'رقم', collection: 'قائمة عناصر', 'variable-list': 'رابط', datetime: 'تاريخ ووقت' };
const sources = { products: 'منتجات من متجرك', categories: 'تصنيفات من متجرك', brands: 'ماركات من متجرك', tags: 'وسوم من متجرك' };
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

// الإعدادات العامة: كل عنوان في «تخصيص» صفحة
const groups = []; let g;
for (const f of t.settings) {
  if (f.type === 'static') {
    const m = f.format === 'title' && String(ar(f.value ?? f.label)).match(/<h6[^>]*>([\s\S]*?)<\/h6>([\s\S]*)/);
    if (m) groups.push((g = { slug: f.id.replace(/^zv_title_/, '').replace(/_/g, '-'), title: plain(m[1]), about: plain(m[2]), fields: [], notes: [] }));
    else if (f.format === 'description' && g) g.notes.push(plain(f.value ?? f.label));
  } else if (g) g.fields.push(f);
}
groups.forEach((x, i) => write('settings', x.slug, x.title, x.about, `${x.about}\n\n${x.notes.map((n) => `:::note\n${n}\n:::\n`).join('\n')}\n${head}${table(x.fields).join('\n')}`, i + 2));
write('settings', 'index', 'الإعدادات العامة', 'كل مجموعات الإعدادات في ثيم ميساء', `تجدينها في لوحة سلة ← «تصميم المتجر» ← «تخصيص». لكل خيار قيمة جاهزة، فلا يلزمك تغيير شيء حتى يعمل المتجر.\n\n| المجموعة | ما فيها |\n| --- | --- |\n${groups.map((x) => `| [${x.title}](/maisa-docs/settings/${x.slug}/) | ${x.about} |`).join('\n')}`, 1);

// الأقسام
const own = t.components.filter((c) => c.path.startsWith('home.zv-')), salla = t.components.filter((c) => !own.includes(c));
const name = (c) => ar(c.title).replace(/^ميساء: /, ''), slug = (c) => c.path.replace('home.', '').replace(/^zv-/, '');
const about = (c) => plain(c.fields.find((f) => f.type === 'static' && f.id === 'zv_about')?.value) || 'قسم من أقسام سلة الأساسية بتصميم ميساء.';
t.components.forEach((c) => write('sections', slug(c), name(c), about(c), `${about(c)}\n\n## خيارات القسم\n\n${head}${table(c.fields).join('\n')}`, own.includes(c) ? own.indexOf(c) + 2 : 100 + salla.indexOf(c)));
const list = (cs) => `| القسم | ما هو، ومتى يناسبك |\n| --- | --- |\n${cs.map((c) => `| [${name(c)}](/maisa-docs/sections/${slug(c)}/) | ${about(c)} |`).join('\n')}`;
write('sections', 'index', 'أقسام الصفحة الرئيسية', 'كل الأقسام المتاحة في ثيم ميساء', `أضيفي القسم من «تخصيص» ← «الصفحة الرئيسية»، ثم رتّبيه بالسحب. الصفحة الأنسب من 6 إلى 9 أقسام.\n\n## أقسام ميساء (${own.length})\n\n${list(own)}\n\n## أقسام إضافية (${salla.length})\n\n${list(salla)}`, 1);
fs.writeFileSync(new URL('../src/data/site.json', import.meta.url), JSON.stringify({ groups: groups.map(({ slug, title }) => ({ slug, title })), own: own.map((c) => ({ slug: slug(c), title: name(c) })), salla: salla.map((c) => ({ slug: slug(c), title: name(c) })) }, null, 1));
console.log(groups.length, 'مجموعة،', own.length, 'قسماً من ميساء،', salla.length, 'من سلة');
