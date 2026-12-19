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
// «لشكل كذا فقط»: من شروط المحرر (conditions) المرتبطة بخيار الشكل نفسه
const shapeIds = ['layout', 'hero_style'];
const onlyWith = (f, all) => (f.conditions || []).filter((c) => shapeIds.includes(c.id)).map((c) => all.find((x) => x.id === c.id)?.options?.find((o) => String(o.value) === String(c.value))).filter(Boolean).map((o) => `لشكل «${cell(o.label).split(':')[0]}» فقط.`).join(' ');
const table = (fields, depth = '') => fields.filter((f) => f.type !== 'static').flatMap((f) => [
  `| ${depth}${depth ? '' : '**'}${(cell(f.label) || 'العناصر')}${depth ? '' : '**'} | ${values(f)} | ${[cell(f.description), onlyWith(f, fields)].filter(Boolean).join(' ') || '—'} |`,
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
groupShots.colors.push(['band-orbit', 'مدار المنتجات في الوضع الفاتح: خلفية فاتحة تتبع لون المتجر'], ['band-offer', 'عروض مؤقتة في الوضع الفاتح'], ['band-rack', 'رفّ المنتجات في الوضع الفاتح']);

// لقطة لكل شكل: ملف باسم <البادئة>-<القيمة>.webp لكل قيمة في خيار الشكل، وعنوانها اسم القيمة في المحرر
const styleFields = { header: [['zv_header_style', 'header']], footer: [['zv_footer_style', 'footer']], card: [['zv_card_look', 'card']],
  hero: [['hero_style', 'hero'], ['lens_window', 'hero-lens']], vitrine: [['layout', 'vitrine']], best: [['layout', 'best']], categories: [['layout', 'categories']],
  words: [['layout', 'words']], bundle: [['layout', 'bundle']], fragrance: [['layout', 'fragrance']], chapters: [['display_mode', 'chapters']], tailoring: [['layout', 'tailoring']],
  rack: [['layout', 'rack']], drop: [['layout', 'drop']], reviews: [['layout', 'reviews']], journal: [['read_more', 'journal']], quiz: [['layout', 'quiz']] };
// شرح الأشكال التي تحتاج إلى شرح، بعد التحقق من كود الثيم: <البادئة>-<القيمة>
const shapeNotes = {
  'rack-rail': 'القطع على قضيب يسحبها العميل، وبجانبها لوحة القطعة المختارة بخياراتها وزر الإضافة. لقطته أعلى الصفحة.',
  'rack-strips': 'شرائح طولية متجاورة، واحدة منها مفتوحة باسمها وسعرها وزر الإضافة. الضغط على شريحة يفتحها.',
  'rack-index': 'قائمة بأسماء القطع وأسعارها. عند اختيار اسم تتبدّل الصورة وزر الإضافة ورابط التفاصيل.',
  'rack-rows': 'رف لكل تصنيف. على الكمبيوتر اسم التصنيف ورابط «تسوّق الكل» بجانب الرف، وعلى التابلت والجوال فوقه. الضغط على القطعة يفتح صفحتها، وما زاد عن عرض الشاشة يظهر بالسحب.',
  'rack-pairs': 'صندوق لكل تصنيف، وصندوقان في السطر على الكمبيوتر والتابلت، وواحد تحت الآخر على الجوال. مع 3 تصنيفات يأخذ الثالث السطر كاملاً.',
  'drop-panel': 'صورة المنتج في جهة، والنص والعدّاد والزر في الجهة الأخرى. لقطته أعلى الصفحة.',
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
  'quiz-center': 'سؤال واحد في لوحة قصيرة، والإجابات أزرار تحته. لقطته أعلى الصفحة.',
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
