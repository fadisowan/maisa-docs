import fs from 'node:fs'; import path from 'node:path';
const dist = new URL('../dist/', import.meta.url).pathname, base = '/maisa-docs/', problems = [], html = [];
const site = JSON.parse(fs.readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
for (const p of ['', 'docs/start/', 'docs/logo/', 'docs/cards/', 'docs/layouts/', 'docs/images/', 'docs/faq/', 'docs/support/', 'settings/', 'sections/', ...site.groups.map((g) => `settings/${g.slug}/`), ...[...site.own, ...site.salla].map((c) => `sections/${c.slug}/`)]) if (!fs.existsSync(path.join(dist, p, 'index.html'))) problems.push('صفحة ناقصة: ' + (p || '/'));
if (!fs.existsSync(path.join(dist, '404.html'))) problems.push('صفحة ناقصة: 404.html');
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? walk(f) : f.endsWith('.html') && html.push(f); } })(dist);
for (const f of html) {
  const h = fs.readFileSync(f, 'utf8'), text = h.replace(/<(script|style|code)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  if (text.includes('**')) problems.push('علامات ** ظاهرة: ' + path.relative(dist, f));
  const ids = new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, a] of h.matchAll(/href="#([^"]+)"/g)) if (!ids.has(decodeURIComponent(a))) problems.push(`عنوان غير موجود في ${path.relative(dist, f)}: #${decodeURIComponent(a)}`);
  for (const [, u] of h.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) { if (!u.startsWith(base)) continue; const x = path.join(dist, decodeURI(u.slice(base.length))); if (!(fs.existsSync(x) && (fs.statSync(x).isFile() || fs.existsSync(path.join(x, 'index.html'))))) problems.push(`رابط مكسور في ${path.relative(dist, f)}: ${u}`); }
}
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
console.log(`البناء سليم: ${html.length} صفحة بلا روابط مكسورة.`);
