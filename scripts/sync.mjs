// يبني صفحات الإعدادات والأقسام من twilight.json الخاص بالثيم: npm run sync -- <مسار مجلد الثيم>
import fs from 'node:fs'; import path from 'node:path';
import { top, rest, pages, explain, explainIn, tips } from './options.mjs';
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
// «لشكل كذا فقط»: من شروط المحرر (conditions) المرتبطة بخيار الشكل نفسه
const shapeIds = ['layout', 'hero_style'];
const onlyWith = (f, all) => (f.conditions || []).filter((c) => shapeIds.includes(c.id)).map((c) => all.find((x) => x.id === c.id)?.options?.find((o) => String(o.value) === String(c.value))).filter(Boolean).map((o) => `لشكل «${cell(o.label).split(':')[0]}» فقط.`).join(' ');
// ملاحظة الجدول: شرح options.mjs إن وُجد وإلا وصف المحرر، ومعه رابط لعنوان الخيار في الصفحة نفسها (links)
const table = (fields, depth = '', links = {}, at = '') => fields.filter((f) => f.type !== 'static').flatMap((f) => [
  `| ${depth}${depth ? '' : '**'}${(cell(f.label) || 'العناصر')}${depth ? '' : '**'} | ${values(f)} | ${[explainIn[`${at}.${f.id}`] || explain[f.id] || cell(f.description), onlyWith(f, fields), links[f.id] && `[الشرح](#${links[f.id]})`].filter(Boolean).join(' ') || '—'} |`,
  ...(f.fields ? table(f.fields, '↳ ', {}, at) : []),
]);
const head = '| الخيار | القيم | ملاحظة |\n| --- | --- | --- |\n';
const write = (dir, slug, title, description, body, order) => { fs.mkdirSync(path.join(out, dir), { recursive: true }); fs.writeFileSync(path.join(out, dir, `${slug}.md`), `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\nsidebar:\n  order: ${order}\n---\n\n${body}\n`); };
for (const d of ['settings', 'sections']) fs.rmSync(path.join(out, d), { recursive: true, force: true });

// لقطات الديمو (src/assets/shots): تظهر تحت الوصف إن وُجد ملف باسم القسم أو المجموعة
const shotsDir = new URL('../src/assets/shots/', import.meta.url).pathname;
const shot = (file, alt) => (fs.existsSync(path.join(shotsDir, `${file}.webp`)) ? `![${alt}](../../../assets/shots/${file}.webp)\n\n` : '');
// لبقية المجموعات. صفحات «أهم الخيارات» لقطاتها في options.mjs تحت كل خيار
const groupShots = {
  shapes: [['ed-shapes', 'خيارات الخط والزوايا والأزرار']], motion: [['ed-motion', 'خيارات الحركة']],
  'card-parts': [['s-quick', 'النظرة السريعة']], listing: [['s-listing', 'صفحة التصنيف']], home: [['ed-home', 'أقسام الصفحة الرئيسية في محرر سلة']],
};

// لقطة لكل شكل: ملف باسم <البادئة>-<القيمة>.webp لكل قيمة في خيار الشكل، وعنوانها اسم القيمة في المحرر
const styleFields = { header: [['zv_header_style', 'header']], footer: [['zv_footer_style', 'footer']], card: [['zv_card_look', 'card']], announce: [['zv_announce_look', 'announce']],
  hero: [['hero_style', 'hero'], ['lens_window', 'hero-lens']], vitrine: [['layout', 'vitrine']], best: [['layout', 'best']], categories: [['layout', 'categories']],
  words: [['layout', 'words']], bundle: [['layout', 'bundle']], fragrance: [['layout', 'fragrance']], chapters: [['display_mode', 'chapters']], tailoring: [['layout', 'tailoring']],
  rack: [['layout', 'rack']], drop: [['layout', 'drop']], reviews: [['layout', 'reviews']], journal: [['read_more', 'journal']], quiz: [['layout', 'quiz']] };
// شرح الأشكال التي تحتاج إلى شرح، بعد التحقق من كود الثيم: <البادئة>-<القيمة>
const shapeNotes = {
  'rack-rail': 'القطع على قضيب يسحبها العميل، وبجانبها لوحة القطعة المختارة بخياراتها وزر الإضافة.',
  'rack-strips': 'شرائح طولية متجاورة، واحدة منها مفتوحة باسمها وسعرها وزر الإضافة. الضغط على شريحة يفتحها.',
  'rack-index': 'قائمة بأسماء القطع وأسعارها. عند اختيار اسم تتبدّل الصورة وزر الإضافة ورابط التفاصيل.',
  'rack-rows': 'رف لكل تصنيف. على الكمبيوتر اسم التصنيف ورابط «تسوّق الكل» بجانب الرف، وعلى التابلت والجوال فوقه. الضغط على القطعة يفتح صفحتها، وما زاد عن عرض الشاشة يظهر بالسحب.',
  'rack-pairs': 'صندوق لكل تصنيف، وصندوقان في السطر على الكمبيوتر والتابلت، وواحد تحت الآخر على الجوال. مع 3 تصنيفات يأخذ الثالث السطر كاملاً.',
  'drop-panel': 'صورة المنتج في جهة، والنص والعدّاد والزر في الجهة الأخرى.',
  'drop-edition': 'القطعة في الوسط وخلفها عدد قطع الإصدار، وبجانبها المتبقي والعدّاد. لكل قطعة مربع حتى 60، وفوق ذلك شريط ونسبة ما بيع. بدون «عدد قطع الإصدار» لا يظهر الرقم ولا المربعات.',
  'drop-strip': 'سطر واحد قصير: صورة صغيرة والاسم والمتبقي والعدّاد والسعر والزر.',
  'drop-cover': 'النص فوق صورة بعرض القسم. إن تركت «الصورة (اختيارية)» فارغة: تظهر صورة المنتج في الجهة المقابلة للنص.',
  'reviews-split': 'المتوسط وتوزيع النجوم في لوحة، والمراجعات بطاقات بجانبها. لقطته أعلى الصفحة.',
  'reviews-spotlight': 'رأي واحد كبير مع صورته، وتحته صور صغيرة ينتقل بها العميل بين الآراء. المراجعة التي بلا صورة يظهر لها في الصور الصغيرة أول حرف من الاسم.',
  'reviews-wall': 'كل الآراء بطاقات بصورها وبأطوال مختلفة، والمتوسط وتوزيع النجوم في شريط فوقها. على الجوال يُختصر الشريط إلى المتوسط ورابط «اكتب تقييمك» إن أضفت أحدهما.',
  'reviews-lines': 'كل رأي في سطر، وبين السطور خط رفيع.',
  'journal-none': 'البطاقة كما هي: الصورة والعنوان.',
  'journal-go': '', 'journal-button': '', 'journal-line': '',
  'tailoring-around': 'القطعة في الوسط وخياراتها على الجانبين، ورقم كل خيار على مكانه من الصورة. في الشريط تحتها ملخص الاختيار والسعر والزر.',
  'tailoring-steps': 'خيار واحد في كل مرة، وزر «التالي» ينقل إلى الخيار الذي بعده و«رجوع» إلى الذي قبله. الخيار المطلوب لا يمكن تجاوزه بلا إجابة، وزر الإضافة يظهر عند آخر خيار.',
  'quiz-center': 'سؤال واحد في لوحة قصيرة، والإجابات أزرار تحته.',
  'quiz-split': 'صورتك في جهة، والسؤال وإجاباته في الجهة الأخرى.',
  'quiz-chat': 'الأسئلة رسائل من متجرك، وإجابات العميل تبقى ظاهرة كمحادثة.',
  'quiz-steps': 'دائرة مرقّمة لكل سؤال وتحتها إجابته، والسؤال في بطاقة تحتها.',
};
// فقرة بعد الأشكال: حدود كل شكل ومتى لا ينطبق
const afterShapes = {
  rack: `### كم يعرض كل شكل؟\n\n| الشكل | التصنيفات | القطع |\n| --- | --- | --- |\n| قطع معلّقة على قضيب (الشكل الأصلي) | تبويب لكل تصنيف، حتى 6 | حتى 30 |\n| شرائح تنفتح | تبويب لكل تصنيف، حتى 6 | حتى 7، و5 على الجوال |\n| فهرس القطع | تبويب لكل تصنيف، حتى 6 | حتى 6 |\n| رف لكل تصنيف | أول 4، لكل تصنيف رف | «أقصى عدد قطع على الرف» مقسوم على التصنيفات: 24 (الافتراضي) مع 4 تصنيفات = 6 لكل رف |\n| رفّان في السطر | أول 4، لكل تصنيف صندوق | 4 لكل تصنيف. مع 3 تصنيفات: 8 في الثالث |\n\n:::note\n«رف لكل تصنيف» و«رفّان في السطر» يحتاجان «مصدر القطع: تصنيفات» وتصنيفين أو أكثر. بدون ذلك تتوزّع القطع على رفّين بلا أسماء تصنيفات.\n:::\n\n`,
  drop: ':::note\nالمتبقي ونسبة ما بيع من الكمية الحقيقية في سلة. إن كان عرض الكمية المتبقية مخفياً للمنتج: لا يظهر المتبقي.\n:::\n\n',
  reviews: ':::note\nالأشكال الأربعة تعرض المراجعات نفسها، فتغيير الشكل لا يحذف شيئاً مما كتبته.\n:::\n\n',
  journal: 'نص الزر ثابت: «اقرأ المزيد». البطاقة كلها تفتح المقال، بالزر أو بدونه.\n\n',
  tailoring: ':::note\nالشكلان «القطعة في الوسط» و«خطوة بخطوة» لمنتج له خيارات في سلة. منتج بلا خيارات: تظهر صورته وسعره وزره فقط.\n:::\n\n',
};
const has = (file) => fs.existsSync(path.join(shotsDir, `${file}.webp`));
const styles = (slug, fields) => {
  let shots = 0;
  const out = (styleFields[slug] || []).flatMap(([id, pre]) => {
    const f = fields.find((x) => x.id === id), first = f?.value ?? f?.selected?.[0]?.value;
    return (f?.options || []).filter((o) => has(`${pre}-${o.value}`) || `${pre}-${o.value}` in shapeNotes).map((o) => {
      const file = `${pre}-${o.value}`, label = plain(o.label), note = shapeNotes[file];
      if (has(file)) shots++;
      return `**${pre === 'hero-lens' ? `${plain(f.label)}: ` : ''}${label}**${o.value === first && !label.includes('الأصلي') ? ' (الافتراضي)' : ''}\n\n${note ? `${note}\n\n` : ''}${has(file) ? `![${plain(f.label)}: ${label}](../../../assets/shots/${file}.webp)\n\n` : ''}`;
    });
  });
  const f0 = fields.find((x) => x.id === styleFields[slug]?.[0]?.[0]), by = f0 && plain(f0.label);
  return out.length ? `## الأشكال\n\nتختار الشكل من ${by.includes('«') ? `خيار ${by}` : `«${by}»`}.${shots ? ' اللقطات بمحتوى تجريبي.' : ''}\n\n${out.join('')}${afterShapes[slug] || ''}` : '';
};

// الإعدادات العامة: كل عنوان في «تخصيص» صفحة
const groups = []; let g;
for (const f of t.settings) {
  if (f.type === 'static') {
    const m = f.format === 'title' && f.id.startsWith('zv_title_') && String(ar(f.value ?? f.label)).match(/<h6[^>]*>([\s\S]*?)<\/h6>([\s\S]*)/);
    if (m) groups.push((g = { slug: f.id.replace(/^zv_title_/, '').replace(/_/g, '-'), title: plain(m[1]), about: f.id === 'zv_title_places' ? 'خياراتهما في «صفحات المتجر»: الهيدر ببحثه وقوائمه، والفوتر بألوانه ودعوته. احفظ تغييراتك قبل فتحهما.' : plain(m[2]), fields: [], notes: [] }));
    else if (f.format === 'description' && g) g.notes.push(plain(f.value ?? f.label));
  } else if (g) g.fields.push(f);
}
// صفحة من options.mjs: السطر الأول ومكانها، ثم الأشكال، ثم خيار تحت خيار بلقطته، ثم جدول كل الخيارات
const slugOf = (h) => plain(h).toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
// at: أين تبدأ اللقطة الشريطية على الجوال: end من يسارها حيث الأيقونات، وmid من وسطها، وبدونه من يمينها
const img = ([file, alt, at]) => { if (!has(file)) throw new Error(`لقطة ناقصة: ${file}`); const md = `![${alt}](../../../assets/shots/${file}.webp)\n\n`; return at ? `<div class="at-${at}">\n\n${md}</div>\n\n` : md; };
const imgs = (list = []) => list.map(img).join(''), phone = (list) => (list?.length ? `<div class="phone">\n\n${imgs(list)}</div>\n\n` : '');
const first = (f) => f.value ?? f.selected?.[0]?.value;
function page(x, p) {
  const styled = styleFields[x.slug]?.[0]?.[0];
  const field = (id) => { const f = x.fields.find((y) => y.id === id); if (!f) throw new Error(`خيار غير موجود في الثيم: ${id}`); return f; };
  const links = styled ? { [styled]: slugOf('الأشكال') } : {}, out = [`${p.lead}\n\n**أين تجده؟** في محرر سلة: ${p.where}.\n\n${p.more ? `${p.more}\n\n` : ''}${x.notes.map((n) => `:::note\n${n}\n:::\n\n`).join('')}`];
  if (p.intro) out.push(`## ${p.introTitle}\n\n${p.introText ? `${p.introText}\n\n` : ''}${imgs(p.intro)}${phone(p.introPhone)}${p.introAfter || ''}`);
  const [[styleId, pre] = []] = styleFields[x.slug] || [];
  if (styleId) {
    const f = field(styleId), s = p.shapes;
    out.push(`## الأشكال\n\nتختار الشكل من «${plain(f.label)}».${s.note ? ` ${s.note}` : ''}\n\n`);
    for (const o of f.options) {
      const file = `${pre}-${o.value}`, label = plain(o.label), mobile = has(`${file}-phone`) ? [`${file}-phone`, `${label.split(':')[0]}، على الجوال`] : null;
      out.push(`### ${label}\n\n${[o.value === first(f) && '**الافتراضي.**', s[o.value]].filter(Boolean).join(' ')}\n\n${s.pair && mobile ? `<div class="pair">\n\n${img([file, `${label.split(':')[0]}، على الكمبيوتر`])}${img(mobile)}</div>\n\n` : `${img([file, `${plain(f.label)}: ${label}`, s.at])}${phone(mobile && [mobile])}`}${imgs(s.extra?.[o.value])}`.replace(/\n{3,}/g, '\n\n'));
    }
    out.push(phone(p.phoneAfterShapes));
  }
  for (const b of p.blocks) {
    const ids = b.ids || (b.id ? [b.id] : []), f = ids[0] && field(ids[0]), h = b.title || plain(f.label), shots = b.shots || {};
    ids.forEach((id) => { field(id); links[id] = slugOf(h); });
    const def = f && first(f), list = f && !b.ids && f.options?.length && (b.values || shots[f.options[0].value] || b.auto) ? f.options : [];
    let body = b.text || plain(f.description);
    if (f?.format === 'switch') body = `**${def ? 'مشغّل من البداية' : 'متوقف حتى تشغّله'}.** ${body}`;
    if (b.auto) body = [body, f.fields?.length && `لكل عنصر: ${f.fields.map((y) => `«${plain(y.label)}»`).join('، ')}.`].filter(Boolean).join(' ');
    const values = list.map((o) => ({ o, text: b.values?.[o.value], pics: shots[o.value] })).filter((v) => b.auto || v.text || v.pics);
    const line = ({ o, text, pics }) => `**${plain(o.label)}**${o.value === def && !plain(o.label).includes('الافتراضي') ? ' (الافتراضي)' : ''}${text ? `: ${text}` : ''}`;
    const bare = values.filter((v) => !v.pics && !v.text);
    // قيم بلقطات: كل قيمة فقرة ولقطتها تحتها. بلا لقطات: قائمة قصيرة
    out.push(`## ${h}\n\n${body}\n\n${values.some((v) => v.pics) ? values.filter((v) => v.pics || v.text).map((v) => `${line(v)}\n\n${imgs(v.pics)}`).join('') + bare.map((v) => `- ${line(v)}\n`).join('') + (bare.length ? '\n' : '') : values.length ? `${values.map((v) => `- ${line(v)}`).join('\n')}\n\n` : ''}${b.small ? phone(shots['']) : imgs(shots[''])}${imgs(b.after)}${b.tail ? `${b.tail}\n\n` : ''}${phone(b.phone)}${imgs(b.after2)}${b.after3 ? `${b.after3}\n\n` : ''}`);
  }
  out.push(`## كل الخيارات\n\n${head}${table(x.fields, '', links).join('\n')}\n\n${imgs(p.end)}`);
  return out.join('').trimEnd();
}
const order = [...top, ...rest], missing = groups.filter((x) => !order.includes(x.slug)).map((x) => x.slug);
if (missing.length) console.warn('مجموعة جديدة بلا مكان في options.mjs، أُضيفت آخر القائمة:', missing.join('، '));
groups.sort((a, b) => [a, b].map((x) => (order.includes(x.slug) ? order.indexOf(x.slug) : 99)).reduce((m, n) => m - n));
for (const x of groups) { const p = pages[x.slug]; if (p) { x.title = p.title; x.about = p.lead; } x.top = top.includes(x.slug); }
const places = 'روابط القائمة تختارها من «اختر القائمة» في أول الصفحة، وترتّبها من «القوائم» في لوحة سلة.\n\n| الصفحة | ما فيها | الشرح |\n| --- | --- | --- |\n| **الهيدر** | الشكل واللون والتثبيت والقائمة | [الهيدر](/maisa-docs/settings/header/) |\n| **الهيدر** | نص حقل البحث والكلمات والتصنيفات المقترحة | [البحث](/maisa-docs/settings/search/) |\n| **الهيدر** | صور القائمة وبطاقات المنتجات فيها | [القائمة الكبيرة](/maisa-docs/settings/mega/) |\n| **الفوتر** | الشكل واللون والدعوة وما يظهر فيه | [الفوتر](/maisa-docs/settings/footer/) |\n';
groups.forEach((x, i) => write('settings', x.slug, x.title, x.about, pages[x.slug] ? page(x, pages[x.slug]) : `${x.about}\n\n${x.slug === 'places' ? `${places}\n${shot('ed-header', 'أول صفحة «الهيدر» في محرر سلة')}` : ''}${(groupShots[x.slug] || []).map(([f, a]) => shot(f, a)).join('')}${x.notes.map((n) => `:::note\n${n}\n:::\n`).join('\n')}\n${table(x.fields).length ? head + table(x.fields).join('\n') : ''}`, i + 2));
const rows = (list) => `| المجموعة | ما فيها |\n| --- | --- |\n${list.map((x) => `| [${x.title}](/maisa-docs/settings/${x.slug}/) | ${x.about} |`).join('\n')}`;
write('settings', 'index', 'الإعدادات العامة', 'كل مجموعات الإعدادات في ثيم ميساء', `تجدها في لوحة سلة ← «تصميم المتجر» ← «تخصيص». لكل خيار قيمة جاهزة، فلا يلزمك تغيير شيء حتى يعمل المتجر.\n\n## أهم الخيارات\n\n${rows(groups.filter((x) => x.top))}\n\n## بقية الإعدادات\n\nبترتيب تجهيز المتجر.\n\n${rows(groups.filter((x) => !x.top))}`, 1);

// الأقسام
const own = t.components.filter((c) => c.path.startsWith('home.zv-')), salla = t.components.filter((c) => !own.includes(c));
const name = (c) => ar(c.title).replace(/^ميساء: /, ''), short = (c) => c.path.replace('home.', '').replace(/^zv-/, ''), slug = (c) => (salla.includes(c) && own.some((o) => short(o) === short(c)) ? `salla-${short(c)}` : short(c));
const noAbout = { 'home.zv-recent': 'المنتجات التي شاهدها العميل في متجرك. لا يظهر القسم لمن لم يفتح أي منتج بعد.', 'home.zv-coupons': 'بطاقات بأكواد الخصم ينسخها العميل بضغطة. أنشئ الكوبون نفسه في سلة أولاً. لا يظهر القسم بدون كوبون.', 'home.zv-tiers': 'مستويات الخصم في متجرك، مرتبة من الأقل إلى الأعلى. أنشئ العرض نفسه في سلة أولاً. لا يظهر القسم بدون مستويات.' };
const about = (c) => plain(c.fields.find((f) => f.type === 'static' && f.id === 'zv_about')?.value) || noAbout[c.path] || 'قسم من أقسام سلة الأساسية بتصميم ميساء.';
t.components.forEach((c) => write('sections', slug(c), name(c), about(c), `${about(c)}\n\n${c.path.startsWith('home.zv-') ? shot(slug(c), `قسم «${name(c)}» في متجر الديمو`) : ''}${tips[c.path] ? `:::note\n${tips[c.path]}\n:::\n\n` : ''}${own.includes(c) ? styles(slug(c), c.fields) : ''}## خيارات القسم\n\n${head}${table(c.fields, '', {}, c.path).join('\n')}`, own.includes(c) ? own.indexOf(c) + 2 : 100 + salla.indexOf(c)));
const list = (cs) => `| القسم | ما هو، ومتى يناسبك |\n| --- | --- |\n${cs.map((c) => `| [${name(c)}](/maisa-docs/sections/${slug(c)}/) | ${about(c)} |`).join('\n')}`;
write('sections', 'index', 'أقسام الصفحة الرئيسية', 'كل الأقسام المتاحة في ثيم ميساء', `أضف القسم من «تخصيص» ← «الصفحة الرئيسية»، ثم رتّبه بالسحب. الصفحة الأنسب من 6 إلى 9 أقسام.\n\n${shot('ed-home', 'أقسام الصفحة الرئيسية في محرر سلة')}## أقسام ميساء (${own.length})\n\n${list(own)}\n\n## أقسام إضافية (${salla.length})\n\n${list(salla)}`, 1);
fs.writeFileSync(new URL('../src/data/site.json', import.meta.url), JSON.stringify({ groups: groups.map(({ slug, title, top }) => ({ slug, title, top })), own: own.map((c) => ({ slug: slug(c), title: name(c) })), salla: salla.map((c) => ({ slug: slug(c), title: name(c) })) }, null, 1));
console.log(groups.length, 'مجموعة،', own.length, 'قسماً من ميساء،', salla.length, 'من سلة');
