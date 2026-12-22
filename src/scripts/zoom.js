// تكبير صور الدليل: كل صورة في المحتوى تصير زراً يفتحها في نافذة <dialog> واحدة.
// مستثنى: الصورة داخل رابط أو زر، والأيقونات (svg أو ما كان عرضه وارتفاعه أقل من 96 بكسل). بدون جافاسكربت تبقى الصور كما هي.
const icon = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const HINT_FIT = 'الضغط على الصورة يكبّرها أكثر', HINT_ZOOMED = 'السحب يحرّك الصورة، والضغط عليها يعرضها كاملة';
let box, stage, pic, cap, hint, plus, minus, opener, fit = 1, scale = 1, dragged = false;

const images = [...document.querySelectorAll('.sl-markdown-content img')].filter((i) =>
  !i.closest('a, button') && !/\.svg([?#]|$)/i.test(i.src) && Math.max(+i.getAttribute('width') || 999, +i.getAttribute('height') || 999) >= 96);
for (const img of images) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'zoom-open';
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', `تكبير الصورة: ${img.alt || 'صورة من الدليل'}`);
  if (img.getAttribute('width') / img.getAttribute('height') > 3.2) b.classList.add('zoom-slim');
  img.replaceWith(b); b.append(img);
  if (b.closest('.at-mid')) b.scrollLeft = (b.clientWidth - b.scrollWidth) / 2;
  b.addEventListener('click', () => open(b, img));
}

function build() {
  box = document.createElement('dialog');
  box.className = 'zoom-box'; box.setAttribute('aria-labelledby', 'zoom-caption');
  box.innerHTML = `<div class="zoom-bar"><button type="button" class="zoom-close" aria-label="إغلاق الصورة" autofocus>${icon('M6 6l12 12M18 6L6 18')}</button><span></span><button type="button" class="zoom-minus" aria-label="تصغير">${icon('M5 12h14')}</button><button type="button" class="zoom-plus" aria-label="تكبير أكثر">${icon('M5 12h14M12 5v14')}</button></div>
<div class="zoom-stage" dir="ltr" tabindex="0" role="group" aria-label="الصورة المكبّرة"><img alt="" draggable="false"></div>
<div class="zoom-text"><p id="zoom-caption"></p><p class="zoom-hint" role="status"></p></div>`;
  document.body.append(box);
  [stage, pic, cap, hint, plus, minus] = ['.zoom-stage', '.zoom-stage img', '#zoom-caption', '.zoom-hint', '.zoom-plus', '.zoom-minus'].map((s) => box.querySelector(s));
  plus.onclick = () => zoomTo(scale * 1.5); minus.onclick = () => zoomTo(scale / 1.5);
  box.querySelector('.zoom-close').onclick = () => box.close();
  // ضغطة على الصورة تكبّر عند نفس النقطة، وضغطة على الخلفية تغلق
  box.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    if (e.target === pic) zoomTo(scale > fit ? fit : Math.max(1, fit * 1.8), e.clientX, e.clientY);
    else if (!e.target.closest('button, .zoom-text p')) box.close();
  });
  box.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const pan = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key];
    if (pan) stage.scrollBy(...pan);
    else if (e.key === '+' || e.key === '=') zoomTo(scale * 1.5);
    else if (e.key === '-') zoomTo(scale / 1.5);
    else if (e.key === '0') zoomTo(fit);
    else return;
    e.preventDefault();
  });
  box.addEventListener('close', () => {
    document.documentElement.classList.remove('zoom-lock', 'zoom-gutter');
    opener?.focus({ preventScroll: true });
  });
  // السحب بالفأرة (اللمس يتحرك بتمرير المتصفح نفسه)
  let from = null;
  stage.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.pointerType === 'mouse' && e.button === 0 && scale > fit) from = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    if (!dragged) { dragged = true; stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); }
    stage.scrollTo(from.l - dx, from.t - dy);
  });
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, () => { from = null; stage.classList.remove('is-dragging'); });
  // التكبير بإصبعين داخل النافذة، فلا تبقى الصفحة مكبّرة بعد الإغلاق
  let pinch = null;
  const read = ([a, b]) => ({ d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
  stage.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch = { ...read(e.touches), s: scale }; }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const n = read(e.touches); zoomTo((pinch.s * n.d) / pinch.d, n.x, n.y);
  }, { passive: false });
  for (const t of ['touchend', 'touchcancel']) stage.addEventListener(t, (e) => { if (e.touches.length < 2) pinch = null; });
  addEventListener('resize', () => { if (box.open) { const whole = scale <= fit; measure(); zoomTo(whole ? fit : scale); } });
}

// المقاس الذي تظهر به الصورة كاملة، بلا تكبير فوق مقاسها الأصلي حتى تبقى واضحة
function measure() { fit = Math.min(1, stage.clientWidth / pic.width0, stage.clientHeight / pic.height0); }

function zoomTo(next, x, y) {
  const r = stage.getBoundingClientRect(), old = pic.getBoundingClientRect();
  x ??= r.left + r.width / 2; y ??= r.top + r.height / 2;
  const px = (x - old.left) / old.width, py = (y - old.top) / old.height, max = Math.max(2, fit * 3);
  scale = Math.min(max, Math.max(fit, next));
  if (scale < fit * 1.02) scale = fit;
  pic.style.width = `${Math.floor(pic.width0 * scale)}px`; pic.style.height = `${Math.floor(pic.height0 * scale)}px`;
  const now = pic.getBoundingClientRect();
  stage.scrollBy(now.left + px * now.width - x, now.top + py * now.height - y);
  const zoomed = scale > fit;
  stage.classList.toggle('is-zoomed', zoomed);
  plus.setAttribute('aria-disabled', scale >= max); minus.setAttribute('aria-disabled', !zoomed);
  const text = zoomed ? HINT_ZOOMED : HINT_FIT; if (hint.textContent !== text) hint.textContent = text;
}

function open(button, img) {
  if (!box) build();
  opener = button; dragged = false;
  pic.width0 = img.naturalWidth || +img.getAttribute('width'); pic.height0 = img.naturalHeight || +img.getAttribute('height');
  pic.src = img.currentSrc || img.src; pic.alt = img.alt;
  cap.textContent = img.closest('figure')?.querySelector('figcaption')?.textContent.trim() || img.alt || 'صورة من الدليل';
  const root = document.documentElement, bar = innerWidth > root.clientWidth;
  root.classList.add('zoom-lock'); root.classList.toggle('zoom-gutter', bar);
  hint.textContent = HINT_FIT; // قبل القياس، فسطر التلميح يأخذ من ارتفاع النافذة
  box.showModal(); measure();
  // الشريط الرفيع (رأس الصفحة أو تذييلها) لا يُقرأ كاملاً على الجوال، فيُفتح بمقاسه الأصلي من بدايته اليمنى
  const thin = fit < 1 && pic.height0 * fit < 90;
  // والصورة الطويلة لا تُفتح أصغر مما هي في الصفحة: تُعرض أعرض، من أعلاها، ويُمرَّر باقيها
  const tall = pic.width0 * fit < img.clientWidth;
  zoomTo(thin ? 1 : tall ? Math.min(1.5, stage.clientWidth / pic.width0) : fit);
  if (thin) stage.scrollLeft = stage.scrollWidth;
  if (tall) stage.scrollTop = 0;
}
