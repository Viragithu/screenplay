'use strict';
/* Screenplay — رابط برنامه. همه‌ی داده‌ها فقط روی همین دستگاه می‌مانند. */
const C = window.Core;
const $ = s => document.querySelector(s);
const KEY = 'screenplay_v1';
let S;

/* ---------- ذخیره‌سازی ---------- */
let loadError = false;
function load() {
  let r = null;
  try { r = localStorage.getItem(KEY); if (r) return C.migrate(JSON.parse(r)); }
  catch (e) {
    // داده‌ی قبلی خوانده نشد: یک نسخه کنار بگذار که با ذخیره‌ی بعدی از بین نرود
    loadError = true;
    try { if (r) localStorage.setItem(KEY + '_broken_' + Date.now(), r); } catch (e2) { /* جا نبود */ }
  }
  return C.migrate(null);
}
let saveWarnAt = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch (e) {
    if (Date.now() - saveWarnAt > 15000) { saveWarnAt = Date.now(); toast('ذخیره نشد! حافظه‌ی گوشی پر است. یه پشتیبان بگیر و جا باز کن.', null, null, 8000); }
    return false;
  }
}

/* ---------- ابزار ساخت صفحه ---------- */
const h = (tag, props, ...kids) => {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(c)); }
  return e;
};
const ICON = {
  back: '<path d="M9 6l6 6-6 6"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  undo: '<path d="M14 7h-6V1"/><path d="M8 7a8 8 0 1 1-2.3 8"/>',
  redo: '<path d="M10 7h6V1"/><path d="M16 7a8 8 0 1 0 2.3 8"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', n === 'undo' || n === 'redo' ? '0 -2 24 24' : '0 0 24 24'); s.innerHTML = ICON[n]; return s; };
const ib = (name, onclick, title) => h('button', { class: 'ib', onclick, 'aria-label': title || name }, typeof name === 'string' && ICON[name] ? icon(name) : name);

let tt;
function toast(msg, undo, label, ms) {
  const el = $('#toast'); el.innerHTML = ''; el.append(h('span', null, msg));
  if (undo) el.append(h('button', { onclick: () => { undo(); el.classList.remove('on'); } }, label || 'برگردان'));
  el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), ms || (undo ? 7000 : 2400));
}
let openSheetSavers = [];
function sheet(title, build) {
  const body = h('div');
  let closed = false, onClose = null;
  const vv = window.visualViewport;
  const fit = () => { if (!vv) return; ov.style.top = vv.offsetTop + 'px'; ov.style.height = vv.height + 'px'; ov.style.bottom = 'auto'; };
  const close = () => {
    if (closed) return; closed = true;
    if (onClose) { onClose(); openSheetSavers = openSheetSavers.filter(f => f !== onClose); }
    ov.style.pointerEvents = 'none'; // ضربه‌ی دوم چیزی را دوباره نسازد
    if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); }
    ov.classList.remove('open'); setTimeout(() => ov.remove(), 220);
  };
  const ov = h('div', { class: 'ov', onclick: e => { if (e.target === ov) close(); } },
    h('div', { class: 'sheet' }, h('div', { class: 'sh-head' }, h('b', null, title), h('button', { class: 'x', onclick: close, 'aria-label': 'بستن' }, '✕')), body));
  // build می‌تواند تابعی برگرداند که موقع بسته شدن (به هر شکلی) یا رفتن برنامه به پس‌زمینه اجرا شود
  const r = build(body, close);
  if (typeof r === 'function') { onClose = r; openSheetSavers.push(r); }
  $('#sheets').append(ov);
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
  requestAnimationFrame(() => ov.classList.add('open'));
  return close;
}
const menu = items => h('div', { class: 'menu' }, items.filter(Boolean).map(([ic, label, fn, cls]) => h('button', { class: cls || '', onclick: fn }, h('i', null, ic), label)));
const field = (label, input, ...extra) => h('div', { class: 'field' }, h('label', null, label), input, ...extra);
function autoGrow(ta) {
  const f = () => {
    const y = window.scrollY, sc = ta.closest('.sheet'), sy = sc ? sc.scrollTop : 0;
    ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 3) + 'px';
    if (window.scrollY !== y) window.scrollTo(0, y); // iOS موقع کوتاه شدن لحظه‌ای، صفحه را بالا نپراند
    if (sc && sc.scrollTop !== sy) sc.scrollTop = sy;
  };
  ta.addEventListener('input', f); requestAnimationFrame(f);
  // Enter داخل لیست شماره‌دار: خط بعد خودش شماره می‌گیرد
  ta.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || ta.selectionStart !== ta.selectionEnd) return;
    const r = C.listEnter(ta.value, ta.selectionStart);
    if (!r) return;
    e.preventDefault(); setTa(ta, r.value, r.caret, r.caret);
  });
  return ta;
}
function setTa(ta, value, a, b) {
  ta.value = value; ta.setSelectionRange(a, b);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
/* ابزار لیست بالای کادر نوشتن: شماره‌گذاری و پاک کردن تیک‌خورده‌ها */
function listTools(ta) {
  const clr = h('button', { class: 'chip', onmousedown: e => e.preventDefault(), onclick: () => {
    const before = ta.value; setTa(ta, C.clearDone(ta.value), 0, 0);
    toast('تیک‌خورده‌ها پاک شدن', () => setTa(ta, before, 0, 0));
  } }, '🧹 پاک کردن تیک‌خورده‌ها');
  const sync = () => { clr.style.display = C.listStats(ta.value).done ? '' : 'none'; };
  ta.addEventListener('input', sync); sync();
  return h('div', { class: 'chips ltools' },
    h('button', { class: 'chip', onmousedown: e => e.preventDefault(), onclick: () => {
      const r = C.toggleNumbers(ta.value, ta.selectionStart, ta.selectionEnd);
      setTa(ta, r.value, r.end, r.end); ta.focus();
    } }, '۱. شماره‌گذاری'),
    clr);
}
/* متن یادداشت/ایده روی کارت: خط‌های شماره‌دار با تیک؛ ضربه روی تیک بدون باز کردن یادداشت */
function noteBody(item, max) {
  const st = C.listStats(item.text);
  if (!st.total) return h('div', { class: 'ntext' }, item.text);
  const box = h('div', { class: 'nlist' }), L = item.text.split('\n');
  let shown = 0, rest = 0;
  L.forEach((l, i) => {
    if (shown >= max) { if (l.trim()) rest++; return; }
    const it = C.listLine(l);
    if (!it || !it.text.trim()) { if (l.trim() || shown) { box.append(h('div', { class: 'nline' }, l || '\u00a0')); shown++; } return; }
    const tick = e => {
      e.stopPropagation();
      item.text = C.toggleDone(item.text, i); item.updated = Date.now(); save();
      const d = box.parentNode && box.parentNode.querySelector('.ndate');
      if (d) d.textContent = d.textContent.replace(/ · ☑ .*$/, '') + tickInfo(item.text);
      box.replaceWith(noteBody(item, max));
    };
    box.append(h('div', { class: 'nrow' + (it.done ? ' done' : '') },
      h('button', { class: 'ckbox', onclick: tick, 'aria-label': it.done ? 'برداشتن تیک' : 'تیک' }, it.done ? '✓' : ''),
      h('span', { class: 'nnum' }, (it.fa ? C.fa(it.n) : it.n) + it.sep),
      h('span', { class: 'ntx' }, it.text)));
    shown++;
  });
  if (rest) box.append(h('div', { class: 'nmore' }, '… ' + C.fa(rest) + ' خط دیگه'));
  return box;
}
const tickInfo = text => { const st = C.listStats(text); return st.total ? ' · ☑ ' + C.fa(st.done) + ' از ' + C.fa(st.total) : ''; };

const getScript = id => S.scripts.find(s => s.id === id);
const getClient = id => S.clients.find(c => c.id === id);
/* تب انتخاب‌شده در ردیف تب‌های اسکرولی وسط دیده شود */
const centerTab = row => requestAnimationFrame(() => { const on = row.querySelector('.on'); if (on) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - row.clientWidth / 2 + on.clientWidth / 2; });
const getPerson = id => id ? S.people.find(p => p.id === id) : null;
const peopleOf = cid => S.people.filter(p => p.clientId === cid).sort((a, b) => a.created - b.created);
/* انتخاب شخص (اختیاری) از افراد یک مشتری */
function personChips(cid, get, set) {
  const row = h('div', { class: 'chips', style: { flexWrap: 'wrap' } });
  const draw = () => {
    row.innerHTML = '';
    const ps = peopleOf(cid);
    row.style.display = ps.length ? '' : 'none';
    row.append(h('button', { class: 'chip' + (!get() ? ' on' : ''), onclick: () => { set(''); draw(); } }, 'عمومی'));
    ps.forEach(p => row.append(h('button', { class: 'chip' + (get() === p.id ? ' on' : ''), onclick: () => { set(p.id); draw(); } }, '👤 ' + p.name)));
  };
  draw(); row.redraw = draw; return row;
}
const statusLabel = k => (C.STATUS.find(x => x.k === k) || C.STATUS[0]).label;
const isOpen = s => s.status !== 'shot' && s.status !== 'done';
const initial = n => (n.replace(/^(دکتر|دکتـر|کلینیک|مطب|شرکت|فروشگاه|گروه)\s+/, '').trim()[0] || '؟');
function statusPills(s) {
  const out = [h('span', { class: 'pill ' + s.status }, statusLabel(s.status))];
  if (s.due) {
    const d = C.daysUntil(s.due);
    out.push(h('span', { class: 'pill' + (d < 0 && isOpen(s) ? ' late' : '') }, '⏰ ' + C.dueLabel(s.due)));
  }
  return out;
}

/* ---------- مسیر صفحه‌ها (#/ ، #/c/ID ، #/s/ID) ---------- */
function route() {
  if (tpClose) tpClose();
  const m = location.hash.match(/^#\/(c|s|p)\/(.+)$/);
  leaveEditor();
  window.scrollTo(0, 0);
  if (location.hash === '#/me') return viewMe();
  if (location.hash === '#/bank') return viewBank();
  if (location.hash === '#/ideas') return viewIdeas();
  if (location.hash.startsWith('#/learn')) return viewLearn(location.hash.slice(8));
  if (m && m[1] === 'c' && (getClient(m[2]) || m[2] === 'none')) return viewClient(m[2]);
  if (m && m[1] === 's' && getScript(m[2])) return viewEditor(getScript(m[2]));
  if (m && m[1] === 'p' && getPerson(m[2])) return viewPerson(getPerson(m[2]));
  viewHome();
}
const go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
const back = (fallback) => { if (history.length > 1 && sessionStorage.getItem('nav')) history.back(); else go(fallback); };
window.addEventListener('hashchange', () => { sessionStorage.setItem('nav', '1'); route(); });

/* ================= صفحه‌ی اول: مشتری‌ها ================= */
let homeQ = '';
function viewHome() {
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, h('h1', null, 'مشتری‌ها'), ib('more', homeMenu, 'منو')));

  if (loadError) app.append(h('div', { class: 'warnbox' }, h('span', { style: { flex: 1 } }, 'داده‌های قبلی برنامه خوانده نشد. یه نسخه‌ش کنار گذاشته شده. اگه فایل پشتیبان داری، از منوی ⋯ «بازگردانی» رو بزن.')));
  const bb = backupBanner(); if (bb) app.append(bb);

  const q = h('input', { type: 'search', placeholder: 'جستجو در همه‌ی سناریوها…', value: homeQ });
  const results = h('div');
  const body = h('div');
  q.addEventListener('input', () => { homeQ = q.value; draw(); });
  app.append(h('div', { style: { marginBottom: '12px' } }, q), results, body);

  function draw() {
    results.innerHTML = ''; body.style.display = '';
    const t = homeQ.trim();
    if (!t) return;
    body.style.display = 'none';
    const hits = S.scripts.filter(s => (s.title + ' ' + s.caption + ' ' + s.tags + ' ' + s.notes + ' ' + s.logline + ' ' + s.cover + ' ' + s.blocks.map(b => b.x).join(' ') + ' ' + s.beats.map(b => b.text).join(' ')).includes(t))
      .sort((a, b) => b.updated - a.updated);
    const ih = S.ideas.filter(n => n.text.includes(t));
    const th = S.todos.filter(x => x.text.includes(t)), mh = S.myNotes.filter(n => n.text.includes(t));
    const meRow = (txt, sub, fn) => h('div', { class: 'it', onclick: fn }, h('div', { class: 'm' }, h('b', null, txt), h('div', { class: 'sub' }, sub)));
    results.append(h('div', { class: 'card list' }, hits.length || ih.length || th.length || mh.length ? [hits.map(s => scriptRow(s, true)),
      ih.map(n => h('div', { class: 'it', onclick: () => ideaSheet(n) }, h('div', { class: 'm' }, h('b', null, '💡 ' + n.text.split('\n')[0]), h('div', { class: 'sub' }, 'صندوق ایده')))),
      th.map(x => meRow((x.done ? '✓ ' : '☐ ') + x.text, 'یادداشت شخصی · کار' + (x.due ? ' · ' + C.dueLabel(x.due) : ''), () => todoSheet(x))),
      mh.map(n => meRow('📝 ' + n.text.split('\n')[0], 'یادداشت شخصی', () => myNoteSheet(n)))]
      : h('div', { class: 'empty' }, 'چیزی پیدا نشد.')));
  }

  body.append(h('h2', null, 'مشتری‌ها'));
  if (!S.clients.length) body.append(h('div', { class: 'empty' }, 'هنوز مشتری‌ای نداری.'));
  for (const c of S.clients) {
    const mine = S.scripts.filter(s => s.clientId === c.id);
    const open = mine.filter(isOpen).length, ready = mine.filter(s => s.status === 'ready').length;
    const nn = S.notes.filter(n => n.clientId === c.id).length;
    const gl = S.goals.filter(x => x.clientId === c.id), gd = gl.filter(x => x.done).length;
    const info = (mine.length ? C.fa(mine.length) + ' سناریو' + (open ? ' · ' + C.fa(open) + ' در جریان' : '') + (ready ? ' · ' + C.fa(ready) + ' آماده‌ی ضبط' : '') : 'هنوز سناریویی ننوشته‌ای') + (nn ? ' · ' + C.fa(nn) + ' یادداشت' : '') + (gl.length ? ' · 🎯 ' + C.fa(gd) + '/' + C.fa(gl.length) : '');
    body.append(h('div', { class: 'card client', onclick: () => go('#/c/' + c.id) },
      h('div', { class: 'av', style: { background: c.color } }, initial(c.name)),
      h('div', { class: 'm' }, h('b', null, c.name), h('span', null, info), quotaLine(c)),
      h('span', { class: 'chev' }, '‹')));
  }
  const orphans = S.scripts.filter(s => !s.clientId);
  if (orphans.length) {
    body.append(h('div', { class: 'card client', onclick: () => go('#/c/none') },
      h('div', { class: 'av', style: { background: '#94a3b8' } }, '…'),
      h('div', { class: 'm' }, h('b', null, 'بدون مشتری'), h('span', null, C.fa(orphans.length) + ' سناریو')), h('span', { class: 'chev' }, '‹')));
  }
  body.append(h('button', { class: 'add', onclick: () => editClient(null) }, '+ مشتری تازه'));
  body.append(quickRow());
  body.append(meCard());
  body.append(ideaBox(3));
  body.append(weekPlan());
  draw();
}
/* ---------- آموزش‌ها: تکنیک‌های محتوا ---------- */
function viewLearn(id) {
  const L = window.LEARN || [], a = L.find(x => x.id === id);
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, ib('back', () => back(a ? '#/learn' : '#/'), 'برگشت'), h('h1', null, a ? a.icon + ' ' + a.title : '📖 آموزش‌ها')));
  if (!a) {
    app.append(h('div', { class: 'card list' }, L.map(x => h('div', { class: 'it', onclick: () => go('#/learn/' + x.id) },
      h('span', { class: 'licon' }, x.icon), h('div', { class: 'm' }, h('b', null, x.title), h('div', { class: 'sub' }, x.sum)), h('span', { class: 'chev' }, '‹')))));
    return;
  }
  const art = h('div', { class: 'card learn' });
  let ul = null;
  for (const raw of a.body.trim().split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (l.startsWith('- ')) { if (!ul) { ul = h('ul'); art.append(ul); } ul.append(h('li', null, l.slice(2))); continue; }
    ul = null;
    if (l.startsWith('## ')) art.append(h('h3', null, l.slice(3)));
    else if (l.startsWith('> ')) art.append(h('blockquote', null, l.slice(2)));
    else art.append(h('p', null, l));
  }
  app.append(art);
  const links = [];
  if (a.source) links.push(h('p', { class: 'sm' }, h('a', { href: a.source[1], target: '_blank', rel: 'noopener noreferrer' }, a.source[0])));
  if (a.tag && S.bank.some(x => x.tag === a.tag)) links.push(h('button', { class: 'btn sec', onclick: () => { bankTab.g = a.tag; bankTab.c = ''; bankTab.t = S.bank.some(x => x.tag === a.tag && x.kind === 'hook') ? 'hook' : 'cta'; go('#/bank'); } }, '📚 نمونه‌های «' + a.tag + '» در بانک'));
  if (a.tpl) links.push(h('div', { class: 'mut sm', style: { textAlign: 'center', margin: '4px 0 12px' } }, 'موقع ساختن سناریو، قالب «' + a.tpl + '» رو انتخاب کن.'));
  if (links.length) app.append(...links);
  const i = L.indexOf(a), nx = L[(i + 1) % L.length];
  app.append(h('button', { class: 'add', style: { marginTop: '8px' }, onclick: () => go('#/learn/' + nx.id) }, 'بعدی: ' + nx.icon + ' ' + nx.title + ' ‹'));
}
/* میان‌بُرهای صفحه‌ی اول */
function quickRow() {
  const q = (ic, label, sub, fn) => h('button', { class: 'qbtn', onclick: fn }, h('i', null, ic), h('b', null, label), sub ? h('span', null, sub) : null);
  const nh = S.bank.filter(x => x.kind === 'hook').length, nc = S.bank.length - nh;
  return h('div', { class: 'qrow' },
    q('📚', 'بانک قلاب', C.fa(nh) + ' قلاب · ' + C.fa(nc) + ' CTA', () => go('#/bank')),
    q('💡', 'همه‌ی ایده‌ها', C.fa(S.ideas.length) + ' ایده', () => go('#/ideas')),
    q('📖', 'آموزش‌ها', C.fa((window.LEARN || []).length) + ' تکنیک', () => go('#/learn')));
}

/* ================= یادداشت شخصی: کارهای روزمره و یادداشت‌های خودم ================= */
const todoTick = (x, after) => e => {
  e.stopPropagation();
  x.done = !x.done; x.doneAt = x.done ? Date.now() : 0; x.updated = Date.now(); save();
  const st = window.scrollY; route(); window.scrollTo(0, st);
  if (after !== false) toast(x.done ? 'انجام شد ✓' : 'تیک برداشته شد', () => { x.done = !x.done; x.doneAt = x.done ? Date.now() : 0; x.updated = Date.now(); save(); const y = window.scrollY; route(); window.scrollTo(0, y); });
};
function todoRow(x, showDue, arr) {
  const d = C.daysUntil(x.due), late = !x.done && d != null && d < 0;
  return h('div', { class: 'trow' + (x.done ? ' done' : '') },
    h('button', { class: 'ckbox', onclick: todoTick(x), 'aria-label': x.done ? 'برداشتن تیک' : 'انجام شد' }, x.done ? '✓' : ''),
    h('span', { class: 'ttx', onclick: () => todoSheet(x, arr) }, x.text,
      showDue && x.due && !x.done ? h('span', { class: 'pill' + (late ? ' late' : ''), style: { marginRight: '6px' } }, C.dueLabel(x.due)) : null));
}
/* کارت صفحه‌ی اول: کارهای امروز و عقب‌افتاده */
function meCard() {
  const g = C.todoGroups(S.todos), now = g.late.concat(g.today);
  const card = h('div', { class: 'card mecard' });
  const head = h('div', { class: 'mehead', onclick: () => go('#/me') },
    h('b', null, '📝 یادداشت شخصی'),
    h('span', { class: 'mut sm' }, now.length ? 'امروز ' + C.fa(now.length) + ' کار مونده' + (g.late.length ? '، ' + C.fa(g.late.length) + ' تاش عقب افتاده' : '') : (g.today.length + g.done.length ? 'کارای امروز تموم شد ✓' : 'کارای خودت')),
    h('span', { class: 'chev' }, '‹'));
  card.append(head);
  const box = h('div', { class: 'tlist' });
  now.slice(0, 3).forEach(x => box.append(todoRow(x, g.late.includes(x))));
  if (now.length > 3) box.append(h('div', { class: 'nmore', style: { cursor: 'pointer' }, onclick: () => go('#/me') }, '… ' + C.fa(now.length - 3) + ' کار دیگه'));
  if (now.length) card.append(box);
  card.append(h('button', { class: 'add meadd', onclick: () => todoSheet(null) }, '+ کار تازه برای امروز'));
  return card;
}
const meTab = { t: 'todo' };
function viewMe() {
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, ib('back', () => back('#/'), 'برگشت'), h('h1', null, '📝 یادداشت شخصی')));
  const g = C.todoGroups(S.todos), open = S.todos.filter(x => !x.done).length;
  const tabB = (k, label) => h('button', { class: meTab.t === k ? 'on' : '', onclick: () => { meTab.t = k; viewMe(); } }, label);
  app.append(dayStrip());
  app.append(h('div', { class: 'seg' }, tabB('todo', 'کارها ' + C.fa(open)), tabB('notes', 'یادداشت‌ها ' + C.fa(S.myNotes.length))));
  if (meTab.t === 'notes') return buildMyNotes(app);

  // افزودن سریع: بنویس و Enter بزن
  let due = meTab.day || C.todayJ();
  const inp = h('input', { type: 'text', placeholder: 'کار تازه… (مثلاً قبض برق)', enterkeyhint: 'done' });
  const dayChips = h('div', { class: 'chips', style: { marginTop: '8px', paddingBottom: '0' } });
  const dayStr = n => { const t = C.parseJ(C.todayJ()), j = C.d2j(C.j2d(t.jy, t.jm, t.jd) + n); return C.jStr(j.jy, j.jm, j.jd); };
  const drawDays = () => {
    dayChips.innerHTML = '';
    const opts = [['امروز', dayStr(0)], ['فردا', dayStr(1)], ['هر وقت شد', '']];
    const custom = due && !opts.some(o => o[1] === due);
    opts.forEach(([l, v]) => dayChips.append(h('button', { class: 'chip' + (due === v ? ' on' : ''), onmousedown: e => e.preventDefault(), onclick: () => { due = v; drawDays(); } }, l)));
    dayChips.append(h('button', { class: 'chip' + (custom ? ' on' : ''), onmousedown: e => e.preventDefault(), onclick: () => pickDay(due, v => { due = v; drawDays(); }) }, custom ? '📅 ' + C.fmtJ(due) : '📅 روز دیگه'));
  };
  drawDays();
  const addIt = () => {
    const t = inp.value.trim(); if (!t) { inp.focus(); return; }
    S.todos.push(C.newTodo(t, due)); save(); inp.value = ''; drawList(); inp.focus();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addIt(); } });
  app.append(h('div', { class: 'card', style: { padding: '12px' } },
    h('div', { class: 'tadd' }, inp, h('button', { class: 'btn sm', onclick: addIt, onmousedown: e => e.preventDefault() }, 'افزودن')), dayChips));

  const list = h('div');
  app.append(list);
  function drawList() {
    list.innerHTML = '';
    const g = C.todoGroups(S.todos);
    const today = C.todayJ();
    const sec = (label, arr, cls, showDue) => {
      if (!arr.length) return;
      list.append(h('h2', { class: cls || '' }, label, h('span', { class: 'hcnt' }, C.fa(arr.length))));
      list.append(h('div', { class: 'card tlist' }, arr.map(x => todoRow(x, showDue))));
    };
    if (meTab.day) return drawDay(meTab.day);
    if (!S.todos.length) { list.append(h('div', { class: 'empty' }, 'هنوز کاری ننوشتی.', h('br'), 'کارای روزمره‌ت رو اینجا بنویس؛ فقط مال خودته و قاطی مشتری‌ها نمی‌شه.')); return; }
    sec('عقب افتاده', g.late, 'late', true);
    const t = C.parseJ(today);
    sec('امروز، ' + C.WEEKDAYS[C.weekCol(t.jy, t.jm, t.jd)] + ' ' + C.fmtJ(today), g.today);
    sec('فردا', g.tomorrow);
    sec('بعداً', g.later, '', true);
    sec('هر وقت شد', g.any);
    if (!g.late.length && !g.today.length && !g.tomorrow.length && !g.later.length && !g.any.length) list.append(h('div', { class: 'empty' }, 'همه‌ی کارها انجام شده ✓'));
    if (g.done.length) {
      list.append(h('h2', null, 'انجام شده', h('span', { class: 'hcnt' }, C.fa(g.done.length))));
      list.append(h('div', { class: 'card tlist' }, g.done.slice(0, 30).map(x => todoRow(x, false)),
        g.done.length > 30 ? h('div', { class: 'nmore' }, '… ' + C.fa(g.done.length - 30) + ' کار دیگه') : null));
      list.append(h('button', { class: 'btn sec', style: { marginBottom: '12px' }, onclick: () => {
        const before = S.todos.slice();
        S.todos = S.todos.filter(x => !x.done); save(); drawList();
        toast('انجام‌شده‌ها پاک شدن', () => { S.todos = before; save(); drawList(); });
      } }, '🧹 پاک کردن انجام‌شده‌ها'));
    }
  }
  function drawDay(ds) {
    const j = C.parseJ(ds), d = C.daysUntil(ds);
    const label = (d === 0 ? 'امروز، ' : d === 1 ? 'فردا، ' : d === -1 ? 'دیروز، ' : '') + C.WEEKDAYS[C.weekCol(j.jy, j.jm, j.jd)] + ' ' + C.fmtJ(ds);
    const todos = S.todos.filter(x => x.due === ds).sort((a, b) => a.done - b.done || a.created - b.created);
    list.append(h('h2', { class: 'hrow' }, h('span', null, label, h('span', { class: 'hcnt' }, C.fa(todos.length))),
      h('button', { class: 'hlink', onclick: () => { meTab.day = ''; viewMe(); } }, 'همه‌ی کارها ‹')));
    list.append(todos.length ? h('div', { class: 'card tlist' }, todos.map(x => todoRow(x, false)))
      : h('div', { class: 'card empty', style: { padding: '16px' } }, 'برای این روز کاری ننوشتی.'));
    const sc = S.scripts.filter(x => x.due === ds && !x.archived);
    if (sc.length) {
      list.append(h('h2', null, '🎬 محتوای مشتری‌ها', h('span', { class: 'hcnt' }, C.fa(sc.length))));
      list.append(h('div', { class: 'card list' }, sc.map(x => scriptRow(x, true))));
    }
  }
  drawList();
}
/* نوار روزها بالای یادداشت شخصی: هر روز چند کار و چند محتوا دارد */
function dayStrip() {
  const t = C.parseJ(C.todayJ()), t0 = C.j2d(t.jy, t.jm, t.jd);
  const strip = h('div', { class: 'dstrip' });
  let onEl = null;
  for (let n = -3; n <= 13; n++) {
    const j = C.d2j(t0 + n), ds = C.jStr(j.jy, j.jm, j.jd), wd = C.weekCol(j.jy, j.jm, j.jd);
    const open = S.todos.filter(x => x.due === ds && !x.done).length;
    const late = n < 0 && open;
    const sc = S.scripts.filter(x => x.due === ds && !x.archived && x.status !== 'done').length;
    const el = h('button', { class: 'dcell' + (n === 0 ? ' today' : '') + (meTab.day === ds ? ' on' : '') + (wd === 6 ? ' fri' : '') + (n < 0 ? ' past' : ''),
      onclick: () => { meTab.day = meTab.day === ds ? '' : ds; meTab.t = 'todo'; viewMe(); } },
      h('span', { class: 'dw' }, 'شیدسچپج'[wd]),
      h('b', null, C.fa(j.jd)),
      h('span', { class: 'dd' }, open ? h('i', { class: late ? 'late' : '' }) : null, sc ? h('i', { class: 'sc' }) : null));
    if (meTab.day ? meTab.day === ds : n === 0) onEl = el;
    strip.append(el);
  }
  requestAnimationFrame(() => { if (onEl) strip.scrollLeft += onEl.getBoundingClientRect().left - strip.getBoundingClientRect().left - strip.clientWidth / 2 + onEl.clientWidth / 2; });
  const j = C.parseJ(C.todayJ());
  return h('div', { class: 'dwrap' }, h('div', { class: 'dmonth' }, C.MONTHS[j.jm - 1] + ' ' + C.fa(j.jy),
    h('span', { class: 'mut sm' }, ' · ', h('i', { class: 'lg' }), ' کار  ', h('i', { class: 'lg sc' }), ' محتوا')), strip);
}
function pickDay(val, onPick) {
  sheet('کدوم روز؟', (b, close) => {
    let v = val;
    b.append(datePicker(val, x => { v = x; }), h('div', { style: { height: '12px' } }),
      h('button', { class: 'btn', onclick: () => { onPick(v); close(); } }, 'تأیید'));
  });
}
function todoSheet(x, arr, clientId) {
  const goal = arr === S.goals, L = arr || L, noun = goal ? 'هدف' : 'کار';
  sheet(x ? noun : noun + ' تازه', (b, close) => {
    const ta = autoGrow(h('textarea', { rows: 2, placeholder: goal ? 'مثلاً: ۱۰ هزار فالوور تا آخر دی' : 'چی کار باید بکنی؟' }, x ? x.text : ''));
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); close(); } });
    let due = x ? x.due : goal ? '' : C.todayJ(), gone = false, item = x;
    b.append(ta, h('div', { style: { height: '10px' } }), field(goal ? 'تا کِی؟ (اختیاری)' : 'روز', datePicker(due, v => { due = v; })));
    b.append(h('button', { class: 'btn', onclick: () => { if (!ta.value.trim()) { ta.focus(); return; } close(); } }, 'ذخیره'));
    if (x) b.append(h('div', { class: 'btns', style: { marginTop: '8px' } },
      h('button', { class: 'btn sec', onclick: () => { gone = true; const i = L.indexOf(x);
        if (i >= 0) { x.text = ta.value.trim() || x.text; x.due = due; x.done = !x.done; x.doneAt = x.done ? Date.now() : 0; x.updated = Date.now(); }
        save(); close(); route(); toast(x.done ? 'انجام شد ✓' : 'تیک برداشته شد'); } }, x.done ? 'برداشتن تیک' : '✓ انجام شد'),
      h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => {
        gone = true; const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); save(); close(); route();
        toast(noun + ' حذف شد', () => { if (!L.includes(x)) L.splice(Math.min(i, L.length), 0, x); save(); route(); });
      } }, 'حذف')));
    else setTimeout(() => ta.focus(), 250);
    return bg => {
      const t = ta.value.trim().replace(/\s*\n+\s*/g, ' ');
      if (gone || !t) return;
      if (!item) { item = goal ? C.newGoal(clientId, t, due) : C.newTodo(t, due); L.push(item); }
      else if (t !== item.text || due !== item.due) { item.text = t; item.due = due; item.updated = Date.now(); }
      else return;
      save(); if (!bg) { route(); toast(x ? 'ذخیره شد' : noun + ' اضافه شد'); }
    };
  });
}
function buildMyNotes(app) {
  app.append(h('button', { class: 'btn', style: { marginBottom: '12px' }, onclick: () => myNoteSheet(null) }, '+ یادداشت تازه'));
  const list = S.myNotes.slice().sort((a, b) => b.created - a.created);
  if (!list.length) { app.append(h('div', { class: 'empty' }, 'هنوز یادداشتی برای خودت ننوشتی.', h('br'), 'فکرها، برنامه‌ها، لیست خرید، هر چی که مال خودته…')); return; }
  const nums = cardNums(list);
  doneLast(list).forEach(n => app.append(h('div', { class: 'ncard me' + (n.done ? ' cdone' : ''), onclick: () => myNoteSheet(n) },
    cardHead(n, nums.get(n), noteDate(n.created) + (n.updated - n.created > 60000 ? ' · ویرایش شده' : '') + tickInfo(n.text)),
    noteBody(n, 12), thumbsRow(n.imgs))));
}
function myNoteSheet(n) {
  sheet(n ? 'یادداشت شخصی' : 'یادداشت شخصی تازه', (b, close) => {
    const ta = autoGrow(h('textarea', { rows: 7, placeholder: 'بنویس…\nبرای لیست تیک‌دار، خط رو با «۱.» شروع کن.' }, n ? n.text : ''));
    let note = n, gone = false;
    const pics = n ? n.imgs : [];
    const persist = () => {
      const t = ta.value.trim();
      if (gone || (!t && !pics.length)) return false;
      if (!note) { note = C.newIdea(t); note.imgs = pics; S.myNotes.push(note); return true; }
      if (!t) return false;
      if (t !== note.text) { note.text = t; note.updated = Date.now(); return true; }
      return false;
    };
    b.append(listTools(ta), ta, imgStrip(pics, () => { if (n) { n.updated = Date.now(); save(); } }), h('div', { style: { height: '10px' } }), h('button', { class: 'btn', onclick: () => { if (!ta.value.trim() && !pics.length) { ta.focus(); return; } close(); } }, 'ذخیره'));
    if (n) {
      b.append(h('div', { class: 'btns', style: { marginTop: '8px' } },
        h('button', { class: 'btn sec', onclick: async () => { try { await navigator.clipboard.writeText(ta.value); toast('کپی شد'); } catch (e) { toast('کپی نشد'); } } }, 'کپی'),
        h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => {
          gone = true; const i = S.myNotes.indexOf(n); if (i >= 0) S.myNotes.splice(i, 1); save(); close(); route();
          toast('یادداشت حذف شد', () => { if (!S.myNotes.includes(n)) S.myNotes.splice(Math.min(i, S.myNotes.length), 0, n); save(); route(); });
        } }, 'حذف')));
    } else setTimeout(() => ta.focus(), 250);
    const isNew = !n;
    return bg => { if (persist()) { save(); if (!bg) { route(); toast(isNew ? 'یادداشت ذخیره شد' : 'ذخیره شد'); } } };
  });
}

/* ---------- صندوق ایده: بنویس، بعداً به مشتری بفرست ---------- */
function ideaBox(limit) {
  const box = h('div');
  const list = S.ideas.slice().sort((a, b) => b.created - a.created);
  box.append(h('h2', { class: 'hrow' }, h('span', null, '💡 صندوق ایده' + (list.length ? ' · ' + C.fa(list.length) : '')),
    limit && list.length > limit ? h('button', { class: 'hlink', onclick: () => go('#/ideas') }, 'همه ‹') : null));
  box.append(h('button', { class: 'add idea-add', onclick: () => ideaSheet(null) }, '+ ایده‌ی تازه'));
  const nums = cardNums(S.ideas);
  const shown = doneLast(list), cut = limit ? shown.filter(n => !n.done).slice(0, limit) : shown;
  cut.forEach(n => box.append(h('div', { class: 'ncard idea' + (n.done ? ' cdone' : ''), onclick: () => ideaSheet(n) },
    cardHead(n, nums.get(n), noteDate(n.created) + tickInfo(n.text)),
    noteBody(n, 6), thumbsRow(n.imgs),
    h('div', { class: 'isend' }, 'بفرست برای مشتری ‹'))));
  if (limit && shown.length > cut.length) box.append(h('button', { class: 'add idea-more', onclick: () => go('#/ideas') }, 'دیدن همه‌ی ' + C.fa(shown.length) + ' ایده ‹'));
  return box;
}
function viewIdeas() {
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, ib('back', () => back('#/'), 'برگشت'), h('h1', null, '💡 صندوق ایده')));
  const box = ideaBox(0); box.firstChild.remove(); app.append(box);
  if (!S.ideas.length) app.append(h('div', { class: 'empty' }, 'هنوز ایده‌ای ننوشتی.'));
}
function ideaSheet(n) {
  sheet(n ? 'ایده' : 'ایده‌ی تازه', (b, close) => {
    const ta = autoGrow(h('textarea', { rows: 4, placeholder: 'هر چی به ذهنت رسید بنویس…' }, n ? n.text : ''));
    let idea = n, gone = false;
    const pics = n ? n.imgs : [];
    const persist = () => {
      const t = ta.value.trim();
      if (gone || (!t && !pics.length)) return false;
      if (!idea) { idea = C.newIdea(t); idea.imgs = pics; S.ideas.push(idea); return true; }
      if (!t) return false;
      if (t !== idea.text) { idea.text = t; idea.updated = Date.now(); return true; }
      return false;
    };
    const isNew = !n;
    const saver = bg => { if (persist()) { save(); if (!bg) { route(); toast(isNew ? 'ایده ذخیره شد' : 'ذخیره شد'); } } };
    b.append(listTools(ta), ta, imgStrip(pics, () => { if (n) { n.updated = Date.now(); save(); } }));
    if (!n) {
      b.append(h('div', { style: { height: '10px' } }), h('button', { class: 'btn', onclick: () => { if (!ta.value.trim() && !pics.length) { ta.focus(); return; } close(); } }, 'ذخیره'));
      setTimeout(() => ta.focus(), 250);
      return saver;
    }
    let cid = '', pid = '';
    const chips = h('div', { class: 'chips', style: { flexWrap: 'wrap' } });
    const whoBox = h('div', { class: 'field', style: { display: 'none', marginTop: '4px' } });
    const actions = h('div', { class: 'btns', style: { marginTop: '4px' } });
    const drawChips = () => {
      chips.innerHTML = '';
      S.clients.forEach(c => chips.append(h('button', { class: 'chip' + (cid === c.id ? ' on' : ''), onclick: () => { if (cid !== c.id) pid = ''; cid = c.id; drawChips(); } },
        h('span', { class: 'dot', style: { background: c.color, marginLeft: '6px' } }), c.name)));
      actions.style.display = cid ? '' : 'none';
      whoBox.innerHTML = '';
      whoBox.style.display = cid && peopleOf(cid).length ? '' : 'none';
      if (cid) whoBox.append(h('label', null, 'برای کدوم شخص؟ (اختیاری)'), personChips(cid, () => pid, v => { pid = v; }));
    };
    const move = asScript => {
      const t = ta.value.trim() || (n.imgs.length ? 'ایده‌ی عکس‌دار' : ''); if (!t || !cid) return;
      const c = getClient(cid);
      gone = true; S.ideas = S.ideas.filter(x => x !== n);
      const p = getPerson(pid), who = p ? p.name : c.name;
      if (asScript) { const sc = C.scriptFromIdea(t, cid); sc.imgs = n.imgs; sc.personId = pid; S.scripts.push(sc); save(); close(); go('#/s/' + sc.id); toast('سناریو ساخته شد برای ' + who); }
      else { const nn = C.newNote(cid, t); nn.imgs = n.imgs; nn.personId = pid; S.notes.push(nn); save(); close(); route(); toast('به یادداشت‌های ' + who + ' رفت'); }
    };
    actions.append(h('button', { class: 'btn', onclick: () => move(true) }, 'سناریوی تازه'), h('button', { class: 'btn sec', onclick: () => move(false) }, 'یادداشت'));
    drawChips();
    b.append(h('div', { class: 'field', style: { marginTop: '14px' } }, h('label', null, 'بفرست برای مشتری'), chips), whoBox, actions);
    b.append(h('div', { class: 'btns', style: { marginTop: '14px' } },
      h('button', { class: 'btn sec', onclick: () => close() }, 'ذخیره و بستن'),
      h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => {
        gone = true; const i = S.ideas.indexOf(n); if (i >= 0) S.ideas.splice(i, 1); save(); close(); route();
        toast('ایده حذف شد', () => { if (!S.ideas.includes(n)) S.ideas.splice(Math.min(i, S.ideas.length), 0, n); save(); route(); });
      } }, 'حذف')));
    return saver;
  });
}

/* برنامه‌ی هفته: عقب‌افتاده‌ها، امروز و ۶ روز بعد؛ برای همه‌ی مشتری‌ها */
function weekPlan() {
  const box = h('div');
  const t = C.parseJ(C.todayJ()), t0 = C.j2d(t.jy, t.jm, t.jd);
  const dayStr = n => { const j = C.d2j(t0 + n); return C.jStr(j.jy, j.jm, j.jd); };
  const end = dayStr(6), today = dayStr(0);
  const withDue = S.scripts.filter(s => s.due && s.status !== 'done');
  const late = withDue.filter(s => s.due < today && isOpen(s)).sort((a, b) => a.due.localeCompare(b.due));
  const week = withDue.filter(s => s.due >= today && s.due <= end);
  box.append(h('h2', null, 'برنامه‌ی این هفته'));
  if (!late.length && !week.length) {
    box.append(h('div', { class: 'card empty', style: { padding: '16px' } }, 'برای ۷ روز آینده چیزی برنامه‌ریزی نشده.', h('br'), h('span', { class: 'sm' }, 'از تقویم هر مشتری می‌تونی محتوا اضافه کنی.')));
    return box;
  }
  const card = h('div', { class: 'card week' });
  const group = (label, list, cls) => {
    card.append(h('div', { class: 'wday ' + (cls || '') }, label));
    list.forEach(s => {
      const c = getClient(s.clientId);
      card.append(h('div', { class: 'witem', onclick: () => go('#/s/' + s.id) },
        h('span', { class: 'dot', style: { background: c ? c.color : '#94a3b8' } }),
        h('div', { class: 'm' }, h('b', null, s.title), h('span', null, (c ? c.name + ' · ' : '') + s.kind + (cls === 'late' ? ' · ' + C.fmtJ(s.due) : ''))),
        h('span', { class: 'pill ' + s.status }, statusLabel(s.status))));
    });
  };
  if (late.length) group('عقب افتاده', late, 'late');
  for (let n = 0; n < 7; n++) {
    const ds = dayStr(n), list = week.filter(s => s.due === ds);
    if (!list.length) continue;
    const j = C.parseJ(ds), wd = C.WEEKDAYS[C.weekCol(j.jy, j.jm, j.jd)];
    group((n === 0 ? 'امروز · ' : n === 1 ? 'فردا · ' : '') + wd + ' ' + C.fa(j.jd) + ' ' + C.MONTHS[j.jm - 1], list, n === 0 ? 'today' : '');
  }
  box.append(card);
  return box;
}
function homeMenu() {
  sheet('منو', (b, close) => {
    b.append(menu([
      ['💾', 'پشتیبان‌گیری و نسخه‌های خودکار', () => { close(); backupSheet(); }],
      ['📂', 'بازگردانی از فایل پشتیبان', () => { close(); doRestore(); }],
      ['📚', 'بانک قلاب و دعوت به اقدام', () => { close(); go('#/bank'); }],
      ['✍️', 'نام تو (روی خروجی PDF)', () => { close(); editAuthor(); }],
      hasPin() ? ['🔒', 'عوض کردن یا برداشتن رمز ورود', () => { close(); pinManage(); }]
        : ['🔒', 'گذاشتن رمز ورود', () => { close(); pinSetup(); }],
    ]));
    const n = S.scripts.length;
    b.append(h('div', { class: 'mut sm', style: { textAlign: 'center' } },
      C.fa(S.clients.length) + ' مشتری · ' + C.fa(n) + ' سناریو' + (S.todos.length + S.myNotes.length ? ' · ' + C.fa(S.todos.length + S.myNotes.length) + ' مورد شخصی' : ''), h('br'),
      'همه‌چیز فقط روی همین گوشی ذخیره می‌شود و به اینترنت نیازی نیست.',
      S.settings.lastBackup ? h('div', null, 'آخرین پشتیبان: ' + C.relTime(S.settings.lastBackup)) : null));
  });
}
/* ================= رمز ورود ================= */
// رمز ۴ رقمی؛ فقط «هش» آن (با نمک تصادفی) ذخیره می‌شود.
const PIN_LEN = 4, LOCK_AFTER = 60 * 1000;
const hasPin = () => !!(S.settings.pin && S.settings.pin.h);
async function pinHash(pin, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const pinOk = async pin => hasPin() && (await pinHash(pin, S.settings.pin.s)) === S.settings.pin.h;
/* صفحه‌کلید عددی؛ onPin(pin) → true یعنی تمام، رشته یعنی پیام خطا */
function pinPad(title, sub, onPin) {
  let val = '', busy = false;
  const titleEl = h('b', { class: 'ptitle' }, title), subEl = h('div', { class: 'psub' }, sub || '');
  const dots = h('div', { class: 'pdots' });
  const msg = h('div', { class: 'pmsg' });
  const draw = () => { dots.innerHTML = ''; for (let i = 0; i < PIN_LEN; i++) dots.append(h('i', { class: i < val.length ? 'on' : '' })); };
  const press = async k => {
    if (busy) return;
    if (k === 'del') { val = val.slice(0, -1); draw(); return; }
    if (val.length >= PIN_LEN) return;
    val += k; msg.textContent = ''; draw();
    if (val.length === PIN_LEN) {
      busy = true;
      const r = await onPin(val);
      busy = false;
      if (r === true) return;
      msg.textContent = typeof r === 'string' ? r : 'اشتباه بود';
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      val = ''; draw();
    }
  };
  const keys = h('div', { class: 'pkeys', dir: 'ltr' });
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].forEach(k => keys.append(k === '' ? h('span') :
    h('button', { class: k === 'del' ? 'pdel' : '', onclick: () => press(k), 'aria-label': k === 'del' ? 'پاک کردن' : k }, k === 'del' ? '⌫' : C.fa(k))));
  const el = h('div', { class: 'ppad' }, titleEl, subEl, dots, msg, keys);
  el.press = press;
  el.setTitle = (t, st) => { titleEl.textContent = t; subEl.textContent = st || ''; val = ''; msg.textContent = ''; draw(); };
  draw();
  return el;
}
let lockEl = null, fails = 0, waitUntil = 0;
function showLock() {
  if (!hasPin() || lockEl) return;
  if (document.activeElement) document.activeElement.blur();
  const pad = pinPad('رمز ورود', 'برنامه‌ی سناریو', async pin => {
    if (Date.now() < waitUntil) return 'چند لحظه صبر کن… (' + C.fa(Math.ceil((waitUntil - Date.now()) / 1000)) + ' ثانیه)';
    if (await pinOk(pin)) { fails = 0; hideLock(); return true; }
    fails++;
    if (fails >= 5) { waitUntil = Date.now() + 30000 * Math.pow(2, Math.min(4, fails - 5)); return 'چند بار اشتباه شد؛ ' + C.fa(Math.round((waitUntil - Date.now()) / 1000)) + ' ثانیه صبر کن'; }
    return 'اشتباه بود';
  });
  const forgot = h('button', { class: 'pforgot', onclick: () => { forgotMsg.hidden = !forgotMsg.hidden; } }, 'رمز رو فراموش کردی؟');
  const forgotMsg = h('div', { class: 'pforgotmsg', hidden: true }, 'برای امنیت، راهی برای دور زدن رمز نیست. اگه فایل پشتیبان داری: برنامه رو از صفحه‌ی اصلی آیفون پاک کن، دوباره از Safari به صفحه‌ی اصلی اضافه کن و از منوی ⋯ «بازگردانی» رو بزن.');
  lockEl = h('div', { id: 'lock' }, h('img', { src: 'icon-192.png', alt: '', class: 'plogo' }), pad, forgot, forgotMsg);
  document.addEventListener('keydown', lockKeys);
  lockEl.pad = pad;
  document.body.append(lockEl);
}
function lockKeys(e) {
  if (!lockEl) return;
  const k = C.toEnDigits(e.key);
  if (/^[0-9]$/.test(k)) { e.preventDefault(); lockEl.pad.press(k); }
  else if (e.key === 'Backspace') { e.preventDefault(); lockEl.pad.press('del'); }
}
function hideLock() { if (lockEl) { lockEl.remove(); lockEl = null; document.removeEventListener('keydown', lockKeys); } }
// وقتی برنامه به پس‌زمینه می‌رود محتوا پوشانده شود؛ اگر بیش از یک دقیقه دور بودی، قفل شود
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (!hasPin()) return;
  const cover = document.getElementById('cover');
  if (document.hidden) { hiddenAt = Date.now(); if (!cover) document.body.append(h('div', { id: 'cover' }, h('img', { src: 'icon-192.png', alt: '' }))); }
  else { if (cover) cover.remove(); if (hiddenAt && Date.now() - hiddenAt > LOCK_AFTER) showLock(); }
});
function pinSetup(afterVerify) {
  sheet(afterVerify ? 'رمز تازه' : 'گذاشتن رمز ورود', (b, close) => {
    let first = '';
    const pad = pinPad('یه رمز ۴ رقمی انتخاب کن', '', async pin => {
      if (!first) { first = pin; pad.setTitle('یه بار دیگه همون رمز رو بزن'); return true; }
      if (pin !== first) { first = ''; pad.setTitle('یه رمز ۴ رقمی انتخاب کن'); return 'دو تا رمز یکی نبودن؛ از اول'; }
      const salt = C.uid() + C.uid();
      S.settings.pin = { s: salt, h: await pinHash(pin, salt) }; save();
      close(); toast('رمز ورود گذاشته شد 🔒', null, null, 3000);
      return true;
    });
    b.append(pad, h('div', { class: 'mut sm', style: { textAlign: 'center', marginTop: '10px' } },
      'رمز جلوی باز شدن برنامه رو می‌گیره. اگه فراموشش کنی، تنها راه پاک کردن برنامه و برگردوندن از پشتیبانه؛ پس حتماً پشتیبان داشته باش.'));
  });
}
function pinManage() {
  sheet('رمز ورود', (b, close) => {
    const pad = pinPad('اول رمز فعلی رو بزن', '', async pin => {
      if (!(await pinOk(pin))) return 'اشتباه بود';
      b.innerHTML = '';
      b.append(menu([
        ['🔁', 'عوض کردن رمز', () => { close(); setTimeout(() => pinSetup(true), 230); }],
        ['🔓', 'برداشتن رمز', () => { delete S.settings.pin; save(); close(); toast('رمز ورود برداشته شد'); }, 'red'],
      ]));
      return true;
    });
    b.append(pad);
  });
}

function editAuthor() {
  sheet('نام تو', (b, close) => {
    const i = h('input', { value: S.settings.author || '', placeholder: 'مثلاً: حسن میلاسی' });
    b.append(field('روی صفحه‌ی اول PDF نوشته می‌شود «نوشته‌ی …»', i), h('button', { class: 'btn', onclick: () => { S.settings.author = i.value.trim(); save(); close(); toast('ذخیره شد'); } }, 'ذخیره'));
  });
}

function scriptRow(s, showClient) {
  const c = getClient(s.clientId);
  const lines = C.hasContent(s);
  return h('div', { class: 'it', onclick: () => go('#/s/' + s.id) },
    showClient && c ? h('span', { class: 'dot', style: { background: c.color } }) : null,
    h('div', { class: 'm' }, h('b', null, s.title),
      h('div', { class: 'sub' }, showClient && c ? h('span', null, c.name + ' ·') : null, getPerson(s.personId) ? h('span', null, '👤 ' + getPerson(s.personId).name + ' ·') : null, h('span', null, s.kind), ...statusPills(s),
        s.checklist.length ? h('span', null, '· ☑ ' + C.fa(s.checklist.filter(x => x.done).length) + '/' + C.fa(s.checklist.length)) : null,
        h('span', null, '· ' + C.relTime(s.updated)), lines ? null : h('span', null, '· خالی'))),
    h('span', { class: 'chev' }, '‹'));
}

/* ---------- ویرایش / ساخت مشتری ---------- */
/* ---------- پرونده‌ی برند ---------- */
function buildBrand(app, c) {
  app.append(h('div', { class: 'bhint', style: { margin: '0 4px 10px' } }, 'هر چی باید درباره‌ی ' + c.name + ' یادت بمونه. موقع نوشتن سناریو و کپشن، بالای صفحه یه دکمه‌ی «🎯 پرونده‌ی برند» داری که این‌ها رو کنار دستت نشون می‌ده.'));
  for (const f of C.BRAND) {
    const ta = autoGrow(h('textarea', { rows: 2, placeholder: f.ph }, c.brand[f.k] || ''));
    ta.addEventListener('input', () => { c.brand[f.k] = ta.value; c.updated = Date.now(); save(); });
    app.append(h('div', { class: 'beat' }, h('div', { class: 'bh' }, h('b', null, f.label),
      f.k === 'info' ? h('button', { class: 'btn sm sec', onclick: async () => { try { await navigator.clipboard.writeText(ta.value); toast('کپی شد'); } catch (e) { toast('کپی نشد'); } } }, 'کپی') : null),
      h('div', { style: { height: '8px' } }), ta));
  }
}
/* ---------- بریف: ۱۷ سؤال اول همکاری ---------- */
async function shareText(text, okMsg) {
  if (navigator.share) { try { await navigator.share({ text }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(text); toast(okMsg || 'کپی شد؛ توی تلگرام یا واتس‌اپ بچسبون.'); return true; } catch (e) { toast('کپی نشد'); return false; }
}
const BRIEF_TO = { 3: ['audience', 'مخاطب'], 8: ['tone', 'لحن'] };
const BRIEF_IDEAS = [13, 14, 15, 16, 17];
function buildBrief(app, c) {
  const n = C.briefCount(c), N = C.BRIEF.length;
  app.append(h('div', { class: 'gprog' }, h('div', { class: 'gbar' }, h('i', { style: { width: Math.round(n / N * 100) + '%' } })), h('span', null, C.fa(n) + ' از ' + C.fa(N) + ' جواب')));
  app.append(h('div', { class: 'btns', style: { marginBottom: '8px' } },
    h('button', { class: 'btn', onclick: () => shareText(C.briefQuestions(c.name), 'سؤال‌ها کپی شد؛ برای مشتری بفرست.') }, '📤 فرستادن سؤال‌ها'),
    h('button', { class: 'btn sec', onclick: () => briefPaste(c) }, '📥 چسباندن جواب‌ها')));
  app.append(h('div', { class: 'bhint', style: { margin: '0 4px 12px' } }, 'سؤال‌ها رو برای مشتری بفرست. جوابش رو که داد، کل متن رو با «چسباندن جواب‌ها» بذار؛ هر جواب خودش زیر سؤال خودش می‌ره. یا مستقیم همین‌جا بنویس.'));
  C.BRIEF.forEach((q, i) => {
    const k = i + 1;
    const ta = autoGrow(h('textarea', { rows: 2, placeholder: 'جواب…' }, (c.brief[k] || '')));
    const extra = h('div', { class: 'chips', style: { flexWrap: 'wrap', paddingBottom: '0', marginTop: '6px' } });
    const drawExtra = () => {
      extra.innerHTML = '';
      const v = ta.value.trim(); if (!v) return;
      if (BRIEF_TO[k]) { const [f, l] = BRIEF_TO[k]; extra.append(h('button', { class: 'chip', onclick: () => {
        const cur0 = (c.brand[f] || '').trim(); if (cur0.includes(v)) { toast('قبلاً توی پرونده‌ی برند هست'); return; }
        c.brand[f] = cur0 ? cur0 + '\n' + v : v; c.updated = Date.now(); save(); toast('به «' + l + '» پرونده‌ی برند رفت');
      } }, '→ «' + l + '» در پرونده‌ی برند')); }
      if (BRIEF_IDEAS.includes(k)) extra.append(h('button', { class: 'chip', onclick: () => {
        const idea = C.newIdea(c.name + ' — ' + q.split(/[؟?]/)[0].slice(0, 60) + '\n' + v); S.ideas.push(idea); save(); toast('به صندوق ایده رفت 💡');
      } }, '💡 به صندوق ایده'));
    };
    let t0 = 0;
    ta.addEventListener('input', () => {
      const v = ta.value; if (v.trim()) c.brief[k] = v; else delete c.brief[k];
      c.updated = Date.now(); clearTimeout(t0); t0 = setTimeout(() => { save(); drawExtra(); }, 300);
    });
    ta.addEventListener('blur', () => { clearTimeout(t0); save(); drawExtra(); });
    drawExtra();
    app.append(h('div', { class: 'beat bqa' + (c.brief[k] ? '' : ' bempty') }, h('div', { class: 'bq' }, h('span', { class: 'cnum' }, C.fa(k)), h('b', null, q)), ta, extra));
  });
  app.append(h('button', { class: 'btn sec', style: { margin: '4px 0 12px' }, onclick: () => shareText(C.briefText(c), 'بریف کامل کپی شد.') }, '📄 کپی یا فرستادن بریف کامل'));
}
function briefPaste(c) {
  sheet('📥 جواب‌های مشتری', (b, close) => {
    const ta = autoGrow(h('textarea', { rows: 8, placeholder: 'کل پیام مشتری رو اینجا بچسبون. جواب‌ها باید شماره‌ی سؤال داشته باشن، مثل «۱. …»' }));
    const info = h('div', { class: 'mut sm', style: { margin: '6px 2px 10px' } });
    const go2 = h('button', { class: 'btn', disabled: true }, 'گذاشتن جواب‌ها');
    let found = {};
    const upd = () => {
      found = C.parseBrief(ta.value); const ks = Object.keys(found).map(Number);
      const over = ks.filter(k => (c.brief[k] || '').trim() && c.brief[k].trim() !== found[k]);
      info.textContent = ks.length ? C.fa(ks.length) + ' جواب پیدا شد (سؤال ' + ks.map(C.fa).join('، ') + ')' + (over.length ? '. جواب قبلی ' + C.fa(over.length) + ' سؤال عوض می‌شه.' : '') : (ta.value.trim() ? 'جوابی با شماره پیدا نشد.' : '');
      go2.disabled = !ks.length;
    };
    ta.addEventListener('input', upd);
    go2.addEventListener('click', () => {
      const before = Object.assign({}, c.brief);
      Object.assign(c.brief, found); c.updated = Date.now(); save(); close(); route();
      toast(C.fa(Object.keys(found).length) + ' جواب گذاشته شد', () => { c.brief = before; c.updated = Date.now(); save(); route(); });
    });
    b.append(ta, info, go2);
    setTimeout(() => ta.focus(), 250);
  });
}
let brandOpen = false;
function brandPeek(app, c) {
  if (!C.hasBrand(c)) return;
  const body = h('div', { class: 'bpbody' });
  C.BRAND.forEach(f => { const v = (c.brand[f.k] || '').trim(); if (v) body.append(h('div', { class: 'bprow' }, h('b', null, f.label), h('div', null, v))); });
  if (tab === 'caption' && (c.brand.info || '').trim()) body.append(h('button', { class: 'btn sm', style: { marginTop: '6px' }, onclick: () => {
    cur.caption = (cur.caption.trim() ? cur.caption.trimEnd() + '\n\n' : '') + c.brand.info.trim(); touch(); drawEditorPage(); toast('اطلاعات ثابت به آخر کپشن اضافه شد');
  } }, '➕ اطلاعات ثابت به کپشن'));
  const card = h('div', { class: 'bpeek' + (brandOpen ? ' open' : '') },
    h('button', { class: 'bphead', onclick: () => { brandOpen = !brandOpen; card.classList.toggle('open', brandOpen); } }, '🎯 پرونده‌ی برند ' + c.name, h('span', null, '⌄')), body);
  app.append(card);
}
/* ---------- قرارداد ماهانه ---------- */
function quotaLine(c) {
  const qs = C.quotaStatus(S, c); if (!qs.length) return null;
  return h('span', { class: 'qline' }, 'این ماه: ' + qs.map(q => q.kind + ' ' + C.fa(q.done) + ' از ' + C.fa(q.target) + (q.done >= q.target ? ' ✓' : '')).join('، '));
}
function quotaCard(c) {
  const qs = C.quotaStatus(S, c); if (!qs.length) return null;
  const t = C.parseJ(C.todayJ()), left = C.monthLen(t.jy, t.jm) - t.jd;
  return h('div', { class: 'card qcard' }, h('div', { class: 'qhead' }, h('b', null, 'قرارداد ' + C.MONTHS[t.jm - 1]), h('span', { class: 'mut sm' }, C.fa(left) + ' روز تا آخر ماه')),
    qs.map(q => h('div', { class: 'qrow' }, h('span', { class: 'qk' }, q.kind),
      h('div', { class: 'qbar' }, h('i', { style: { width: Math.min(100, q.done / q.target * 100) + '%' } }), h('em', { style: { width: Math.min(100, Math.max(0, q.total - q.done) / q.target * 100) + '%' } })),
      h('span', { class: 'qn' + (q.done >= q.target ? ' ok' : '') }, C.fa(q.done) + ' از ' + C.fa(q.target)))),
    h('div', { class: 'mut sm', style: { marginTop: '4px' } }, 'پررنگ: ضبط یا منتشر شده · کم‌رنگ: در جریان. ماهِ هر محتوا از روی موعدش حساب می‌شه.'));
}
function editClient(c) {
  const isNew = !c;
  sheet(isNew ? 'مشتری تازه' : 'ویرایش مشتری', (b, close) => {
    const d = c ? Object.assign({}, c) : C.newClient('', C.COLORS[S.clients.length % C.COLORS.length]);
    if (isNew) d.name = '';
    const name = h('input', { value: d.name, placeholder: 'مثلاً: کلینیک ناروین' });
    const handle = h('input', { value: d.handle, placeholder: '@page', dir: 'ltr', style: { textAlign: 'left' }, autocapitalize: 'off', autocorrect: 'off' });
    const colors = h('div', { class: 'colors' });
    const drawColors = () => { colors.innerHTML = ''; C.COLORS.forEach(col => colors.append(h('button', { class: col === d.color ? 'on' : '', style: { background: col }, onclick: () => { d.color = col; drawColors(); }, 'aria-label': 'رنگ' }))); };
    drawColors();
    const tagsIn = autoGrow(h('textarea', { rows: 3, placeholder: '#هشتگ_اصلی #هشتگ_دوم\n#دسته_دوم_هشتگ‌ها', dir: 'auto' }, d.tags || ''));
    const qIn = {};
    const qBox = h('div', { class: 'qgrid' }, C.KINDS.map(k => h('label', null, h('span', null, k), qIn[k] = h('input', { type: 'text', inputmode: 'numeric', placeholder: '۰', value: d.quota && d.quota[k] ? C.fa(d.quota[k]) : '' }))));
    b.append(field('نام', name), field('آیدی پیج', handle), field('رنگ', colors),
      field('هشتگ‌های همیشگی', tagsIn, h('div', { class: 'count', style: { textAlign: 'right' } }, 'هر خط یه دسته‌ست؛ توی کپشن هر سناریو با یه لمس اضافه می‌شه.')),
      field('قرارداد ماهانه (چندتا در ماه؟)', qBox, h('div', { class: 'count', style: { textAlign: 'right' } }, 'خالی یعنی قراردادی نداره. پیشرفت هر ماه روی صفحه‌ی اول و گزارش ماهانه میاد.')));
    b.append(h('button', { class: 'btn', onclick: () => {
      if (!name.value.trim()) { name.focus(); return; }
      const quota = {}; for (const k of C.KINDS) { const n = parseInt(C.toEnDigits(qIn[k].value), 10); if (n > 0) quota[k] = Math.min(n, 999); }
      Object.assign(d, { name: name.value.trim(), handle: handle.value.trim(), tags: tagsIn.value.trim(), quota, updated: Date.now() });
      if (isNew) S.clients.push(d); else Object.assign(c, d);
      save(); close(); route();
    } }, isNew ? 'افزودن' : 'ذخیره'));
    if (!isNew) {
      b.append(h('div', { style: { height: '10px' } }), h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => { close(); deleteClient(c); } }, 'حذف این مشتری'));
    }
    if (isNew) setTimeout(() => name.focus(), 250);
  });
}
function deleteClient(c) {
  const mine = S.scripts.filter(s => s.clientId === c.id);
  const notes = S.notes.filter(n => n.clientId === c.id);
  sheet('حذف «' + c.name + '»؟', (b, close) => {
    const parts = [mine.length ? C.fa(mine.length) + ' سناریو' : '', notes.length ? C.fa(notes.length) + ' یادداشت' : ''].filter(Boolean);
    b.append(h('p', null, parts.length ? 'این مشتری ' + parts.join(' و ') + ' داره. چی کارشون کنم؟' : 'این مشتری سناریو یا یادداشتی نداره.'));
    if (parts.length) b.append(h('p', { class: 'mut sm' }, '«نگه دار»: سناریوها می‌رن توی «بدون مشتری» و یادداشت‌ها توی صندوق ایده.'));
    const doDel = keep => {
      const ci = S.clients.indexOf(c), madeIdeas = [];
      S.clients.splice(ci, 1);
      S.notes = S.notes.filter(n => n.clientId !== c.id);
      const goals = S.goals.filter(n => n.clientId === c.id); S.goals = S.goals.filter(n => n.clientId !== c.id);
      const people = peopleOf(c.id), pLinks = mine.filter(s => s.personId).map(s => [s, s.personId]);
      S.people = S.people.filter(p => p.clientId !== c.id); mine.forEach(s => { s.personId = ''; });
      if (keep) {
        mine.forEach(s => { s.clientId = ''; });
        notes.forEach(n => { const i = C.newIdea(c.name + ': ' + n.text); i.created = n.created; madeIdeas.push(i); S.ideas.push(i); });
      } else S.scripts = S.scripts.filter(s => s.clientId !== c.id);
      save(); close(); go('#/');
      // برگرداندن دقیق: فقط همین‌ها برمی‌گردند و چیزی که در این فاصله ساخته شده دست نمی‌خورد
      toast('«' + c.name + '» حذف شد', () => {
        if (!S.clients.includes(c)) S.clients.splice(Math.min(ci, S.clients.length), 0, c);
        mine.forEach(s => { s.clientId = c.id; if (!S.scripts.includes(s)) S.scripts.push(s); });
        notes.forEach(n => { if (!S.notes.includes(n)) S.notes.push(n); });
        goals.forEach(n => { if (!S.goals.includes(n)) S.goals.push(n); });
        people.forEach(p => { if (!S.people.includes(p)) S.people.push(p); }); pLinks.forEach(([s, id]) => { s.personId = id; });
        S.ideas = S.ideas.filter(i => !madeIdeas.includes(i));
        save(); route();
      });
    };
    if (parts.length) b.append(h('div', { class: 'btns' }, h('button', { class: 'btn sec', onclick: () => doDel(true) }, 'نگه دار'), h('button', { class: 'btn red', onclick: () => doDel(false) }, 'همه حذف شوند')));
    else b.append(h('button', { class: 'btn red', onclick: () => doDel(false) }, 'حذف'));
  });
}

/* ================= صفحه‌ی مشتری: سناریوها ================= */
const filt = {}, clientTab = {};
function viewClient(id) {
  const c = id === 'none' ? null : getClient(id);
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, ib('back', () => back('#/'), 'برگشت'),
    c ? h('div', { class: 'av', style: { background: c.color, width: '36px', height: '36px', fontSize: '16px', borderRadius: '11px' } }, initial(c.name)) : null,
    h('h1', null, c ? c.name : 'بدون مشتری'), c ? ib('edit', () => editClient(c), 'ویرایش مشتری') : null));
  if (c && c.handle) app.append(h('div', { class: 'handle', dir: 'ltr' }, c.handle));
  const mine = S.scripts.filter(s => s.clientId === (c ? c.id : '')).sort((a, b) => b.updated - a.updated);
  if (c) {
    const nNotes = S.notes.filter(n => n.clientId === c.id).length;
    const t = clientTab[id] || 'scripts';
    const tabB = (k, label) => h('button', { class: t === k ? 'on' : '', onclick: () => { clientTab[id] = k; viewClient(id); } }, label);
    const g = S.goals.filter(x => x.clientId === c.id), gOpen = g.filter(x => !x.done).length;
    const tabs = h('div', { class: 'ctabs' }, tabB('scripts', 'سناریوها ' + C.fa(mine.length)), tabB('cal', 'تقویم'), tabB('notes', 'یادداشت‌ها ' + C.fa(nNotes)),
      tabB('people', '👤 افراد' + (peopleOf(c.id).length ? ' ' + C.fa(peopleOf(c.id).length) : '')), tabB('goals', '🎯 هدف‌ها' + (g.length ? ' ' + C.fa(gOpen) : '')), tabB('brief', '📋 بریف ' + C.fa(C.briefCount(c)) + '/' + C.fa(C.BRIEF.length)), tabB('brand', 'برند'));
    app.append(tabs);
    centerTab(tabs);
    if (t === 'notes') { buildNotes(app, c); return; }
    if (t === 'goals') { buildGoals(app, c); return; }
    if (t === 'people') { buildPeople(app, c); return; }
    if (t === 'brief') { buildBrief(app, c); return; }
    if (t === 'brand') { buildBrand(app, c); return; }
    if (t === 'cal') { buildCalendar(app, c); return; }
  }
  const active = mine.filter(s => !s.archived), arch = mine.filter(s => s.archived);
  let f = filt[id] || 'all';
  if (f === 'arch' ? !arch.length : f !== 'all' && !active.some(s => s.status === f)) f = filt[id] = 'all';
  const chips = h('div', { class: 'chips' });
  const opts = [['all', 'همه', active.length]].concat(C.STATUS.map(x => [x.k, x.label, active.filter(s => s.status === x.k).length]), [['arch', '📦 بایگانی', arch.length]]);
  for (const [k, label, n] of opts) {
    if (k !== 'all' && !n) continue;
    chips.append(h('button', { class: 'chip' + (f === k ? ' on' : ''), onclick: () => { filt[id] = k; viewClient(id); } }, label + ' ' + C.fa(n)));
  }
  if (c) { const q = quotaCard(c); if (q) app.append(q); }
  if (c && mine.some(C.hasStats)) app.append(h('button', { class: 'btn sec', style: { marginBottom: '10px' }, onclick: () => insightsSheet(c) }, '📊 آمار و بهترین‌ها'));
  app.append(h('button', { class: 'btn', style: { marginBottom: '12px' }, onclick: () => newScriptSheet(c ? c.id : '') }, '+ سناریوی تازه'));
  if (mine.length) app.append(chips);
  const shown = f === 'arch' ? arch : f === 'all' ? active : active.filter(s => s.status === f);
  const oldDone = active.filter(s => s.status === 'done' && Date.now() - s.updated > 30 * 864e5);
  if (oldDone.length && f !== 'arch') app.append(h('button', { class: 'chip', style: { marginBottom: '8px' }, onclick: () => {
    oldDone.forEach(s => { s.archived = true; }); save(); viewClient(id);
    toast(C.fa(oldDone.length) + ' محتوای قدیمی بایگانی شد', () => { oldDone.forEach(s => { s.archived = false; }); save(); viewClient(id); });
  } }, '📦 بایگانی منتشرشده‌های بالای یک ماه (' + C.fa(oldDone.length) + ')'));
  app.append(shown.length ? h('div', { class: 'card list' }, shown.map(s => scriptRow(s, false)))
    : h('div', { class: 'empty' }, mine.length ? 'سناریویی با این وضعیت نیست.' : 'هنوز سناریویی برای ' + (c ? c.name : 'این بخش') + ' ننوشته‌ای.'));
}
/* ---------- افراد هر مشتری (مثلاً پزشک‌های کلینیک) ---------- */
function buildPeople(app, c) {
  app.append(h('div', { class: 'btns', style: { marginBottom: '12px' } },
    h('button', { class: 'btn', onclick: () => personSheet(c, null) }, '+ شخص تازه'),
    h('button', { class: 'btn sec', onclick: () => peoplePaste(c) }, '📥 چسباندن فهرست')));
  const ps = peopleOf(c.id);
  const sug = (window.SUGGEST_PEOPLE || []).find(x => x.match.test(c.name));
  if (sug) {
    const norm = x => x.replace(/\s+/g, ' ').trim();
    const miss = C.parsePeople(sug.text).filter(f => !ps.some(p => norm(p.name) === norm(f.name)));
    if (miss.length && !(S.settings.sugHidden || []).includes(c.id + ':' + sug.source)) app.append(h('div', { class: 'card sugcard' },
      h('b', null, '✨ ' + C.fa(miss.length) + ' نفر از ' + sug.source + ' پیدا شد'),
      h('div', { class: 'mut sm' }, miss.map(f => f.name).join('، ')),
      h('div', { class: 'btns', style: { marginTop: '10px' } },
        h('button', { class: 'btn', onclick: () => {
          const added = miss.map(f => { const p = C.newPerson(c.id, f.name); C.PERSON.forEach(x => { p[x.k] = f[x.k]; }); return p; });
          S.people.push(...added); save(); route();
          toast(C.fa(added.length) + ' نفر اضافه شد', () => { S.people = S.people.filter(p => !added.includes(p)); save(); route(); });
        } }, 'افزودن همه'),
        h('button', { class: 'btn sec', onclick: () => { S.settings.sugHidden = (S.settings.sugHidden || []).concat(c.id + ':' + sug.source); save(); route(); } }, 'نه، لازم نیست'))));
  }
  if (!ps.length) { app.append(h('div', { class: 'empty' }, 'هنوز کسی برای ' + c.name + ' تعریف نکردی.', h('br'), 'مثلاً پزشک‌های کلینیک: تخصص، دانشگاه، سابقه، دوره‌ها… بعد سناریو و یادداشت هر نفر جدا جمع می‌شه.')); return; }
  app.append(h('div', { class: 'card list' }, ps.map(p => {
    const ns = S.scripts.filter(s => s.personId === p.id).length, nn = S.notes.filter(n => n.personId === p.id).length;
    const filled = C.PERSON.filter(f => p[f.k].trim()).length;
    return h('div', { class: 'it', onclick: () => go('#/p/' + p.id) },
      h('div', { class: 'av sm', style: { background: c.color } }, initial(p.name)),
      h('div', { class: 'm' }, h('b', null, p.name), h('div', { class: 'sub' }, p.role.trim() ? h('span', null, p.role.trim().split('\n')[0]) : null,
        h('span', null, (p.role.trim() ? '· ' : '') + C.fa(ns) + ' سناریو · ' + C.fa(nn) + ' یادداشت'), filled < C.PERSON.length ? h('span', { class: 'pill' }, 'پرونده ' + C.fa(filled) + '/' + C.fa(C.PERSON.length)) : null)),
      h('span', { class: 'chev' }, '‹'));
  })));
}
/* چند نفر با هم از یک متن؛ اگر هم‌نام موجود باشد، فقط خانه‌های خالی‌اش پر می‌شود */
function peoplePaste(c) {
  sheet('📥 چسباندن فهرست افراد', (b, close) => {
    const ta = autoGrow(h('textarea', { rows: 8, placeholder: 'هر نفر یک بند، با یک خط خالی جدا:\n\nدکتر مهسا صالحی\nتخصص: عمومی، اطفال\nدانشگاه: علوم پزشکی اصفهان\nسابقه: ۴ سال\nروزهای حضور: شنبه تا پنجشنبه' }));
    const info = h('div', { class: 'mut sm', style: { margin: '6px 2px 10px' } });
    const btn = h('button', { class: 'btn', disabled: true }, 'افزودن');
    let found = [];
    const norm = x => x.replace(/\s+/g, ' ').trim();
    const upd = () => {
      found = C.parsePeople(ta.value);
      const ex = found.filter(p => peopleOf(c.id).some(x => norm(x.name) === norm(p.name)));
      info.textContent = found.length ? C.fa(found.length) + ' نفر: ' + found.map(p => p.name).join('، ') + (ex.length ? '. ' + C.fa(ex.length) + ' نفر از قبل هست؛ فقط جاهای خالی‌شون پر می‌شه.' : '') : (ta.value.trim() ? 'کسی پیدا نشد.' : '');
      btn.disabled = !found.length;
    };
    ta.addEventListener('input', upd);
    btn.addEventListener('click', () => {
      const added = [], changed = [];
      for (const f of found) {
        let p = peopleOf(c.id).find(x => norm(x.name) === norm(f.name));
        if (!p) { p = C.newPerson(c.id, f.name); C.PERSON.forEach(x => { p[x.k] = f[x.k]; }); S.people.push(p); added.push(p); continue; }
        const before = Object.assign({}, p); let ch = false;
        C.PERSON.forEach(x => { if (!p[x.k].trim() && f[x.k].trim()) { p[x.k] = f[x.k]; ch = true; } });
        if (ch) { p.updated = Date.now(); changed.push([p, before]); }
      }
      save(); close(); route();
      toast(C.fa(added.length) + ' نفر اضافه شد' + (changed.length ? '، ' + C.fa(changed.length) + ' نفر کامل‌تر شد' : ''), () => {
        S.people = S.people.filter(p => !added.includes(p)); changed.forEach(([p, b0]) => Object.assign(p, b0)); save(); route();
      });
    });
    b.append(ta, info, btn);
    setTimeout(() => ta.focus(), 250);
  });
}
function viewPerson(p) {
  const c = getClient(p.clientId);
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, ib('back', () => back('#/c/' + c.id), 'برگشت'),
    h('div', { class: 'av', style: { background: c.color, width: '36px', height: '36px', fontSize: '16px', borderRadius: '11px' } }, initial(p.name)),
    h('h1', null, p.name), ib('edit', () => personSheet(c, p), 'ویرایش')));
  app.append(h('div', { class: 'handle' }, c.name + (p.role.trim() ? ' · ' + p.role.trim().split('\n')[0] : '')));
  const rows = C.PERSON.filter(f => f.k !== 'role' && p[f.k].trim());
  const empty = C.PERSON.filter(f => !p[f.k].trim());
  app.append(h('div', { class: 'card pcard', onclick: () => personSheet(c, p) },
    rows.length ? rows.map(f => h('div', { class: 'prow' }, h('span', null, f.label), h('div', null, p[f.k].trim()))) : null,
    empty.length ? h('div', { class: 'mut sm' }, '✏️ هنوز خالی: ' + empty.map(f => f.label).join('، ')) : null,
    thumbsRow(p.imgs)));
  app.append(h('div', { class: 'btns', style: { marginBottom: '6px' } },
    h('button', { class: 'btn', onclick: () => newScriptSheet(c.id, '', p.id) }, '+ سناریو'),
    h('button', { class: 'btn sec', onclick: () => noteSheet(c, null, p.id) }, '+ یادداشت')));
  const sc = S.scripts.filter(s => s.personId === p.id).sort((a, b) => b.updated - a.updated);
  app.append(h('h2', null, '🎬 سناریوها', h('span', { class: 'hcnt' }, C.fa(sc.length))));
  app.append(sc.length ? h('div', { class: 'card list' }, sc.map(s => scriptRow(s, false))) : h('div', { class: 'card empty', style: { padding: '14px' } }, 'هنوز سناریویی برای ' + p.name + ' ننوشتی.'));
  const ns = S.notes.filter(n => n.personId === p.id).sort((a, b) => b.created - a.created);
  app.append(h('h2', null, '📝 یادداشت‌ها', h('span', { class: 'hcnt' }, C.fa(ns.length))));
  if (ns.length) noteCards(app, c, ns, cardNums(S.notes.filter(n => n.clientId === c.id)), false);
  else app.append(h('div', { class: 'card empty', style: { padding: '14px' } }, 'یادداشتی نیست. ایده‌ها رو هم می‌تونی از صندوق ایده برای ' + p.name + ' بفرستی.'));
}
function personSheet(c, p) {
  sheet(p ? p.name : 'شخص تازه', (b, close) => {
    const name = h('input', { placeholder: 'نام، مثلاً: دکتر مهسا صالحی', value: p ? p.name : '' });
    const tas = {};
    b.append(field('نام', name));
    for (const f of C.PERSON) {
      const ta = autoGrow(h('textarea', { rows: f.k === 'courses' || f.k === 'info' ? 3 : 1, placeholder: f.ph }, p ? p[f.k] : ''));
      tas[f.k] = ta; b.append(field(f.label, ta));
    }
    const pics = p ? p.imgs : [];
    b.append(h('div', { class: 'field' }, h('label', null, 'عکس (اختیاری)'), imgStrip(pics, () => { if (p) { p.updated = Date.now(); save(); } })));
    let gone = false, item = p;
    b.append(h('button', { class: 'btn', onclick: () => { if (!name.value.trim()) { name.focus(); toast('اول نام رو بنویس'); return; } close(); } }, 'ذخیره'));
    if (p) b.append(h('div', { style: { height: '8px' } }), h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => {
      gone = true;
      const i = S.people.indexOf(p), links = S.scripts.concat(S.notes).filter(x => x.personId === p.id);
      S.people.splice(i, 1); links.forEach(x => { x.personId = ''; }); save(); close(); go('#/c/' + c.id);
      toast('«' + p.name + '» حذف شد؛ سناریو و یادداشت‌هاش موندن', () => { if (!S.people.includes(p)) S.people.splice(Math.min(i, S.people.length), 0, p); links.forEach(x => { x.personId = p.id; }); save(); route(); });
    } }, 'حذف این شخص'));
    else setTimeout(() => name.focus(), 250);
    return bg => {
      const nm = name.value.trim();
      if (gone || !nm) return;
      let changed = false;
      if (!item) { item = C.newPerson(c.id, nm); item.imgs = pics; S.people.push(item); changed = true; }
      if (item.name !== nm) { item.name = nm; changed = true; }
      for (const f of C.PERSON) { const v = tas[f.k].value.trim(); if (item[f.k] !== v) { item[f.k] = v; changed = true; } }
      if (!changed) return;
      item.updated = Date.now(); save();
      if (!bg) { route(); toast(p ? 'ذخیره شد' : '«' + nm + '» اضافه شد'); }
    };
  });
}
/* ---------- هدف‌های هر مشتری: لیست تیک‌دار، با موعد اختیاری ---------- */
function buildGoals(app, c) {
  const inp = h('input', { type: 'text', placeholder: 'هدف تازه… (مثلاً ۳ ریلز آموزشی در ماه)', enterkeyhint: 'done' });
  const addIt = () => { const t = inp.value.trim(); if (!t) { inp.focus(); return; } S.goals.push(C.newGoal(c.id, t, '')); save(); inp.value = ''; draw(); inp.focus(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addIt(); } });
  app.append(h('div', { class: 'card', style: { padding: '12px' } }, h('div', { class: 'tadd' }, inp, h('button', { class: 'btn sm', onclick: addIt, onmousedown: e => e.preventDefault() }, 'افزودن')),
    h('div', { class: 'mut sm', style: { marginTop: '6px' } }, 'برای گذاشتن موعد، روی هدف بزن.')));
  const list = h('div'); app.append(list);
  function draw() {
    list.innerHTML = '';
    const mine = S.goals.filter(x => x.clientId === c.id);
    if (!mine.length) { list.append(h('div', { class: 'empty' }, 'هنوز هدفی برای ' + c.name + ' ننوشتی.', h('br'), 'تارگت‌های این پروژه رو اینجا بنویس و هر کدوم رسید، تیکش بزن.')); return; }
    const open = mine.filter(x => !x.done).sort((a, b) => (!a.due - !b.due) || a.due.localeCompare(b.due) || a.created - b.created);
    const done = mine.filter(x => x.done).sort((a, b) => b.doneAt - a.doneAt);
    list.append(h('div', { class: 'gprog' }, h('div', { class: 'gbar' }, h('i', { style: { width: Math.round(done.length / mine.length * 100) + '%' } })),
      h('span', null, C.fa(done.length) + ' از ' + C.fa(mine.length) + ' هدف رسیده')));
    if (open.length) list.append(h('div', { class: 'card tlist' }, open.map(x => todoRow(x, true, S.goals))));
    if (done.length) {
      list.append(h('h2', null, '✓ رسیده', h('span', { class: 'hcnt' }, C.fa(done.length))));
      list.append(h('div', { class: 'card tlist' }, done.map(x => todoRow(x, false, S.goals))));
    }
  }
  draw();
}
/* ---------- تقویم محتوایی هر مشتری (بر اساس موعد سناریوها) ---------- */
const calMonth = {};
function buildCalendar(app, c) {
  const today = C.todayJ(), tj = C.parseJ(today);
  const m = calMonth[c.id] || (calMonth[c.id] = { jy: tj.jy, jm: tj.jm });
  const prefix = m.jy + '-' + String(m.jm).padStart(2, '0') + '-';
  const items = S.scripts.filter(s => s.clientId === c.id && s.due.startsWith(prefix)).sort((a, b) => a.due.localeCompare(b.due) || a.created - b.created);
  const byDay = {};
  items.forEach(s => { const d = +s.due.slice(8); (byDay[d] = byDay[d] || []).push(s); });
  const move = d => { Object.assign(m, C.addMonth(m.jy, m.jm, d)); viewClient(c.id); };
  app.append(h('div', { class: 'calnav' },
    h('button', { class: 'ib', onclick: () => move(-1), 'aria-label': 'ماه قبل' }, '›'),
    h('b', null, C.MONTHS[m.jm - 1] + ' ' + C.fa(m.jy)),
    (m.jy !== tj.jy || m.jm !== tj.jm) ? h('button', { class: 'chip', onclick: () => { m.jy = tj.jy; m.jm = tj.jm; viewClient(c.id); } }, 'امروز') : null,
    h('button', { class: 'ib', onclick: () => move(1), 'aria-label': 'ماه بعد' }, '‹')));
  const g = C.monthGrid(m.jy, m.jm);
  const grid = h('div', { class: 'cal' });
  ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].forEach(w => grid.append(h('div', { class: 'wd' }, w)));
  for (let i = 0; i < g.start; i++) grid.append(h('div', { class: 'day off' }));
  for (let d = 1; d <= g.days; d++) {
    const ds = C.jStr(m.jy, m.jm, d), list = byDay[d] || [];
    grid.append(h('button', { class: 'day' + (ds === today ? ' today' : '') + ((g.start + d - 1) % 7 === 6 ? ' fri' : ''), onclick: () => daySheet(c, ds) },
      h('span', { class: 'dn' }, C.fa(d)),
      h('span', { class: 'bars' }, list.slice(0, 3).map(s => h('i', { class: 'st-' + s.status + (s.due < today && isOpen(s) ? ' late' : '') }))),
      list.length > 3 ? h('span', { class: 'more' }, '+' + C.fa(list.length - 3)) : null));
  }
  app.append(grid);
  app.append(h('div', { class: 'legend' }, C.STATUS.map(x => h('span', null, h('i', { class: 'st-' + x.k }), x.label))));
  app.append(h('button', { class: 'btn sec', style: { marginTop: '12px' }, onclick: () => reportSheet(c, m.jy, m.jm) }, '📊 گزارش ' + C.MONTHS[m.jm - 1] + ' برای ' + c.name));
  app.append(h('h2', null, 'محتواهای ' + C.MONTHS[m.jm - 1]));
  if (!items.length) { app.append(h('div', { class: 'empty' }, 'برای این ماه هنوز چیزی برنامه‌ریزی نشده.', h('br'), 'روی یه روز بزن تا محتوا اضافه کنی.')); return; }
  app.append(h('div', { class: 'card list' }, items.map(s => calRow(s))));
}
function calRow(s) {
  const p = C.parseJ(s.due);
  return h('div', { class: 'it', onclick: () => go('#/s/' + s.id) },
    h('div', { class: 'cd' }, h('b', null, C.fa(p.jd)), h('span', null, C.WEEKDAYS[C.weekCol(p.jy, p.jm, p.jd)])),
    h('div', { class: 'm' }, h('b', null, s.title), h('div', { class: 'sub' }, h('span', null, s.kind), ...statusPills(s).slice(0, 1))),
    h('span', { class: 'chev' }, '‹'));
}
function reportSheet(c, jy, jm) {
  const r = C.monthReport(S, c, jy, jm);
  sheet('گزارش ' + C.MONTHS[jm - 1] + ' ' + C.fa(jy), (b) => {
    const stat = (n, l) => h('div', null, h('b', null, C.fa(n)), h('span', null, l));
    b.append(h('div', { class: 'rstats' }, stat(r.list.length, 'برنامه‌ریزی‌شده'), stat(r.done, 'منتشر شده'), stat(r.list.length - r.done, 'باقی‌مانده')));
    b.append(h('pre', { class: 'rtext' }, r.text));
    b.append(h('div', { class: 'btns' },
      h('button', { class: 'btn', onclick: async () => {
        if (navigator.share) { try { await navigator.share({ text: r.text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(r.text); toast('گزارش کپی شد'); } catch (e) { toast('ارسال نشد'); }
      } }, 'ارسال برای مشتری'),
      h('button', { class: 'btn sec', onclick: async () => { try { await navigator.clipboard.writeText(r.text); toast('گزارش کپی شد'); } catch (e) { toast('کپی نشد'); } } }, 'کپی')));
  });
}
function daySheet(c, ds) {
  const p = C.parseJ(ds);
  sheet(C.WEEKDAYS[C.weekCol(p.jy, p.jm, p.jd)] + ' ' + C.fa(p.jd) + ' ' + C.MONTHS[p.jm - 1], (b, close) => {
    const list = S.scripts.filter(s => s.clientId === c.id && s.due === ds);
    if (list.length) b.append(h('div', { class: 'card list' }, list.map(s => { const r = calRow(s); r.addEventListener('click', close); return r; })));
    else b.append(h('div', { class: 'empty', style: { padding: '14px' } }, 'برای این روز چیزی برنامه‌ریزی نشده.'));
    b.append(h('button', { class: 'btn', onclick: () => { close(); setTimeout(() => newScriptSheet(c.id, ds), 230); } }, '+ محتوای تازه برای این روز'));
  });
}

/* ---------- یادداشت‌ها: هر کدام یک کارت جدا ---------- */
const notePerson = {};
function buildNotes(app, c) {
  const ps = peopleOf(c.id);
  let pf = notePerson[c.id] || '';
  if (pf && pf !== '-' && !getPerson(pf)) pf = notePerson[c.id] = '';
  app.append(h('button', { class: 'btn', style: { marginBottom: '12px' }, onclick: () => noteSheet(c, null, pf && pf !== '-' ? pf : '') }, '+ یادداشت تازه'));
  const all = S.notes.filter(n => n.clientId === c.id);
  if (ps.length) app.append(h('div', { class: 'chips' }, [['', 'همه'], ['-', 'عمومی']].concat(ps.map(p => [p.id, '👤 ' + p.name])).map(([k, l]) =>
    h('button', { class: 'chip' + (pf === k ? ' on' : ''), onclick: () => { notePerson[c.id] = k; viewClient(c.id); } }, l + ' ' + C.fa(all.filter(n => !k || (k === '-' ? !n.personId : n.personId === k)).length)))));
  const list = all.filter(n => !pf || (pf === '-' ? !n.personId : n.personId === pf)).sort((a, b) => b.created - a.created);
  if (!list.length) { app.append(h('div', { class: 'empty' }, all.length ? 'اینجا یادداشتی نیست.' : 'هنوز یادداشتی برای ' + c.name + ' ننوشته‌ای.', h('br'), 'ایده‌ها، حرف‌های جلسه، لحن برند، کارهایی که باید یادت بمونه…')); return; }
  noteCards(app, c, list, cardNums(all), !pf);
}
function noteCards(app, c, list, nums, showWho) {
  doneLast(list).forEach(n => app.append(h('div', { class: 'ncard' + (n.done ? ' cdone' : ''), onclick: () => noteSheet(c, n) },
    cardHead(n, nums.get(n), (showWho && getPerson(n.personId) ? '👤 ' + getPerson(n.personId).name + ' · ' : '') + noteDate(n.created) + (n.updated - n.created > 60000 ? ' · ویرایش شده' : '') + tickInfo(n.text)),
    noteBody(n, 12), thumbsRow(n.imgs))));
}
/* شماره‌ی هر کارت به ترتیب ساخته شدن (اولین یادداشت = ۱) */
function cardNums(arr) {
  const m = new Map();
  arr.slice().sort((a, b) => a.created - b.created).forEach((x, i) => m.set(x, i + 1));
  return m;
}
// کارت‌های انجام‌شده می‌روند پایین فهرست؛ بقیه جدیدترین بالا
const doneLast = list => list.filter(x => !x.done).concat(list.filter(x => x.done));
/* سرِ کارت: شماره، تاریخ و تیک «انجام شد» برای کل کارت */
function cardHead(item, num, info) {
  const tick = e => {
    e.stopPropagation();
    item.done = !item.done; item.updated = Date.now(); save();
    const st = window.scrollY; route(); window.scrollTo(0, st);
    toast(item.done ? 'انجام شد ✓ رفت پایین فهرست' : 'تیک برداشته شد');
  };
  return h('div', { class: 'nhead' },
    h('span', { class: 'cnum' }, C.fa(num)),
    h('span', { class: 'ndate' }, info),
    h('button', { class: 'ckbox ctick', onclick: tick, 'aria-label': item.done ? 'برداشتن تیک' : 'انجام شد' }, item.done ? '✓' : ''));
}
function noteDate(ts) {
  const d = new Date(ts), hm = C.fa(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'));
  return C.fmtJ(C.todayJ(ts)) + ' · ساعت ' + hm;
}
function noteSheet(c, n, personId) {
  sheet(n ? 'یادداشت' : 'یادداشت تازه', (b, close) => {
    const ta = autoGrow(h('textarea', { rows: 7, placeholder: 'بنویس…\nبرای لیست تیک‌دار، خط رو با «۱.» شروع کن.' }, n ? n.text : ''));
    let note = n, gone = false, pid = n ? n.personId : (personId || '');
    const who = personChips(c.id, () => pid, v => { pid = v; if (note && note.personId !== v) { note.personId = v; note.updated = Date.now(); save(); } });
    const pics = n ? n.imgs : [];
    // متن همیشه نگه داشته می‌شود: با دکمه‌ی ذخیره، با بستن، یا وقتی برنامه به پس‌زمینه می‌رود
    const persist = () => {
      const t = ta.value.trim();
      if (gone || (!t && !pics.length)) return false;
      if (!note) { note = C.newNote(c.id, t); note.imgs = pics; note.personId = pid; S.notes.push(note); return true; }
      if (!t) return false;
      if (t !== note.text) { note.text = t; note.updated = Date.now(); return true; }
      return false;
    };
    b.append(peopleOf(c.id).length ? h('div', { class: 'field' }, h('label', null, 'درباره‌ی'), who) : null,
      listTools(ta), ta, imgStrip(pics, () => { if (n) { n.updated = Date.now(); save(); } }), h('div', { style: { height: '10px' } }), h('button', { class: 'btn', onclick: () => { if (!ta.value.trim() && !pics.length) { ta.focus(); return; } close(); } }, 'ذخیره'));
    if (n) {
      b.append(h('div', { class: 'btns', style: { marginTop: '8px' } },
        h('button', { class: 'btn sec', onclick: async () => { try { await navigator.clipboard.writeText(ta.value); toast('کپی شد'); } catch (e) { toast('کپی نشد'); } } }, 'کپی'),
        h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => {
          gone = true; const i = S.notes.indexOf(n); if (i >= 0) S.notes.splice(i, 1); save(); close(); route();
          toast('یادداشت حذف شد', () => { if (!S.notes.includes(n)) S.notes.splice(Math.min(i, S.notes.length), 0, n); save(); route(); });
        } }, 'حذف')));
    } else setTimeout(() => ta.focus(), 250);
    const isNew = !n;
    return bg => { if (persist()) { save(); if (!bg) { route(); toast(isNew ? 'یادداشت جدا ذخیره شد' : 'ذخیره شد'); } } };
  });
}
function newScriptSheet(clientId, due, personId) {
  sheet(due ? 'محتوای تازه · ' + C.fmtJ(due) : 'سناریوی تازه', (b, close) => {
    let pid = personId || '';
    const who = personChips(clientId, () => pid, v => { pid = v; });
    const title = h('input', { placeholder: 'موضوع، مثلاً: ریلز معرفی خدمات لیزر' });
    let kind = 'ریلز';
    const kinds = h('div', { class: 'chips' });
    const drawK = () => { kinds.innerHTML = ''; C.KINDS.forEach(k => kinds.append(h('button', { class: 'chip' + (k === kind ? ' on' : ''), onclick: () => { kind = k; drawK(); } }, k))); };
    drawK();
    let tpl = '';
    const tpls = h('div', { class: 'chips', style: { flexWrap: 'wrap' } });
    const allT = () => C.TEMPLATES.concat(S.templates.map(t => Object.assign({ mine: true }, t)));
    const drawT = () => { tpls.innerHTML = ''; [{ id: '', name: 'ساده (قلاب، بدنه، CTA)' }].concat(allT()).forEach(t => tpls.append(h('button', { class: 'chip' + (t.id === tpl ? ' on' : ''), onclick: () => { tpl = t.id; drawT(); } }, (t.mine ? '⭐ ' : '') + t.name))); };
    drawT();
    const create = () => {
      const s = C.newScript(title.value.trim() || 'سناریوی بی‌نام', clientId); s.personId = pid;
      const t = allT().find(x => x.id === tpl); if (t) s.beats = C.beatsFromParts(t.parts);
      const p = getPerson(pid);
      if (t && t.id === 't-dr' && p) { // پرونده‌ی شخص، پیش‌نویس بخش‌های معرفی و اعتماد می‌شود
        s.beats[1].text = [p.name, p.role, p.years && 'سابقه: ' + p.years, p.services && 'کارهای اصلی: ' + p.services].filter(x => x && x.trim()).join('\n');
        s.beats[4].text = [p.uni, p.courses].filter(x => x && x.trim()).join('\n');
      }
      s.kind = kind; s.status = due ? 'idea' : 'write'; s.author = S.settings.author || '';
      if (due) s.due = due;
      S.scripts.push(s); save(); close();
      if (due) { viewClient(clientId); toast('به تقویم اضافه شد'); } else go('#/s/' + s.id);
    };
    title.addEventListener('keydown', e => { if (e.key === 'Enter') create(); });
    b.append(field('عنوان', title), peopleOf(clientId).length ? field('درباره‌ی', who) : null, field('نوع', kinds), field('قالب', tpls), h('button', { class: 'btn', onclick: create }, 'شروع نوشتن'));
    setTimeout(() => title.focus(), 250);
  });
}

/* ================= صفحه‌ی سناریو ================= */
let cur = null, ed = null, tb = null, tab = 'script', dirty = false, saveT = 0, snapT = 0, hist = [], hi = -1, edCleanup = [];
const TYPE = Object.fromEntries(C.TYPES.map(x => [x.t, x]));

function viewEditor(s) {
  cur = s; tab = viewEditor.tabFor === s.id ? tab : 'script'; viewEditor.tabFor = s.id;
  hist = []; hi = -1;
  document.documentElement.style.setProperty('--fs', (S.settings.fs || 17) + 'px');
  drawEditorPage();
}
function drawEditorPage() {
  leaveEditor(); // ویرایشگر فیلم‌نامه و نوار پایینش قبل از کشیدن دوباره‌ی صفحه جمع شوند
  const s = cur, app = $('#app'); app.innerHTML = '';
  const c = getClient(s.clientId);
  const undoB = ib('undo', () => undo(), 'واگرد'), redoB = ib('redo', () => redo(), 'از نو');
  undoB.id = 'undoB'; redoB.id = 'redoB';
  app.append(h('div', { class: 'bar' }, ib('back', () => back(c ? '#/c/' + c.id : '#/'), 'برگشت'),
    h('button', { class: 'ttl', onclick: () => setTab('info') }, s.title),
    tab === 'script' && s.mode === 'film' ? [undoB, redoB, ib('list', scenesSheet, 'صحنه‌ها')] : null,
    tab === 'script' && s.mode !== 'film' ? ib('🎤', teleprompter, 'تله‌پرامپتر') : null, ib('more', editorMenu, 'منو')));
  const seg = h('div', { class: 'ctabs' }), ms = C.mirrorScore(s);
  [['script', 'سناریو'], ['caption', 'کاور و کپشن'], ['mirror', '🪞 آینه' + (ms.answered ? ' ' + fmtScore(ms.score) + '/' + C.fa(ms.total) : '')], ['imgs', 'عکس‌ها' + (s.imgs.length ? ' ' + C.fa(s.imgs.length) : '')], ['info', 'مشخصات']].forEach(([k, l]) => seg.append(h('button', { class: tab === k ? 'on' : '', onclick: () => setTab(k) }, l)));
  app.append(seg);
  centerTab(seg);
  if (tab === 'script' || tab === 'caption') brandPeek(app, c);
  if (tab === 'script') {
    feedbackBox(app);
    if (s.mode === 'beats') buildBeats(app);
    if (s.checklist.some(x => x.coverCheck)) app.append(checklistBox(s, true));
    if (s.mode === 'film') buildEditor(app);
  }
  else if (tab === 'caption') buildCaption(app);
  else if (tab === 'imgs') buildPhotos(app);
  else if (tab === 'mirror') buildMirror(app);
  else buildInfo(app);
}
const fmtScore = n => C.fa(String(n).replace('.5', '٫۵'));
/* چک‌لیست آینه: آیا مخاطب خودش رو توی این سناریو می‌بینه؟ */
const PART_LABEL = { hook: 'قلاب', body: 'بدنه', cta: 'دعوت به اقدام' };
let mirrorHelp = false;
function buildMirror(app) {
  const s = cur;
  const head = h('div', { class: 'card mhead' });
  const drawHead = () => {
    const m = C.mirrorScore(s), no = C.MIRROR.filter((q, i) => s.mirror[i + 1] === 'n').length;
    head.innerHTML = '';
    head.append(h('div', { class: 'mscore' }, h('b', null, fmtScore(m.score)), h('span', null, 'از ' + C.fa(m.total))),
      h('div', { class: 'm' }, h('b', null, '🪞 تکنیک آینه‌ای'),
        h('div', { class: 'mut sm' }, m.answered < m.total ? C.fa(m.total - m.answered) + ' سؤال هنوز جواب نداره' + (no ? '، ' + C.fa(no) + ' تا «نه»' : '') : no ? C.fa(no) + ' جای کار داره؛ قرمزها رو ببین' : 'همه‌ی سؤال‌ها جواب گرفتن ✓'),
        h('button', { class: 'hlink', style: { padding: '0', marginTop: '2px' }, onclick: () => { mirrorHelp = !mirrorHelp; help.style.display = mirrorHelp ? '' : 'none'; } }, 'آینه‌ای یعنی چی؟')));
  };
  const help = h('div', { class: 'card mhelp', style: { display: mirrorHelp ? '' : 'none' } },
    h('p', null, 'درد، دغدغه، ترس یا آرزوی مخاطب رو طوری توی محتوا نشون بده که حس کنه «این منم!»'),
    h('ol', null, h('li', null, h('b', null, 'آینه: '), 'شخصیت یا موقعیت آشنا که دقیقاً شبیه مخاطبه.'),
      h('li', null, h('b', null, 'احساس واقعی: '), 'شکست، سردرگمی، پشیمونی یا حسرتی که مخاطب شاید نتونه بگه.'),
      h('li', null, h('b', null, 'لباس جدید: '), 'راه‌حل یا دعوت به تغییر.')),
    h('p', { class: 'mut sm' }, 'قلاب آینه‌ای: «تو هم هزینه کردی، محتوا ساختی، ولی هنوز فروشی اتفاق نیفتاده؟»'));
  app.append(head, help);
  const list = h('div', { class: 'card mlist' });
  C.MIRROR.forEach(([q, hint, part], i) => {
    const k = i + 1;
    const row = h('div', { class: 'mrow' });
    const draw = () => {
      const v = s.mirror[k];
      row.className = 'mrow' + (v ? ' a-' + v : '');
      row.innerHTML = '';
      row.append(h('div', { class: 'mq' }, h('span', { class: 'mnum' }, C.fa(k)), h('div', null, h('b', null, q),
        hint ? h('div', { class: 'mut sm' }, hint) : null, part ? h('span', { class: 'mpart' }, PART_LABEL[part]) : null)),
        h('div', { class: 'mbtns' }, [['y', '✅ بله'], ['h', '➖ نصفه'], ['n', '❌ نه']].map(([x, l]) => h('button', { class: v === x ? 'on' : '', onclick: () => {
          if (s.mirror[k] === x) delete s.mirror[k]; else s.mirror[k] = x;
          touch(); draw(); drawHead(); const t = $('.ctabs .on'); const m = C.mirrorScore(s); if (t) t.textContent = '🪞 آینه' + (m.answered ? ' ' + fmtScore(m.score) + '/' + C.fa(m.total) : '');
        } }, l))));
    };
    draw(); list.append(row);
  });
  drawHead();
  app.append(list);
  if (C.mirrorScore(s).answered) app.append(h('button', { class: 'btn sec', style: { marginBottom: '12px' }, onclick: () => {
    const before = Object.assign({}, s.mirror); s.mirror = {}; touch(); drawEditorPage(); toast('جواب‌ها پاک شد', () => { s.mirror = before; touch(); drawEditorPage(); });
  } }, 'از اول'));
}
function setTab(t) { commit(); leaveEditor(); tab = t; window.scrollTo(0, 0); drawEditorPage(); }
function touch() { cur.updated = Date.now(); save(); }
let beatT = 0;
function saveSoon() { clearTimeout(beatT); beatT = setTimeout(() => { beatT = 0; touch(); }, 300); }
function flushSoon() { if (beatT) { clearTimeout(beatT); beatT = 0; touch(); } }

/* ---------- سناریوی ساده: قلاب، بدنه، دعوت به اقدام ---------- */
function buildBeats(app) {
  const s = cur;
  const total = h('div', { class: 'total' });
  const updTotal = () => { const t = C.totalSec(s.beats); total.textContent = t ? 'مدت تقریبی ویدیو: ' + C.fmtSec(t) : 'هر بخش رو بنویس؛ مدت ویدیو اینجا حساب می‌شه.'; };
  updTotal();
  app.append(total);
  s.beats.forEach((b, i) => app.append(beatCard(b, i, updTotal)));
}
function beatCard(b, i, updTotal) {
  const est = h('div', { class: 'est' });
  const updEst = () => { const v = C.voiceSec(b.text); est.textContent = v ? 'حدود ' + C.fa(v) + ' ثانیه' : ''; };
  const ta = autoGrow(h('textarea', { rows: 3, placeholder: 'اینجا بنویس…' }, b.text));
  ta.addEventListener('input', () => { b.text = ta.value; updEst(); updTotal(); saveSoon(); });
  updEst();
  const kind = b.role === 'hook' ? 'hook' : b.role === 'cta' ? 'cta' : '';
  const warn = h('div', { class: 'ctawarn' });
  const updWarn = () => { warn.textContent = kind === 'cta' && C.clicheCta(ta.value) ? '🤖 مخاطب امروز «لایک کن، فالو کن» رو کلیشه می‌بینه؛ بگو چرا تعامل کنه.' : ''; };
  ta.addEventListener('input', updWarn); updWarn();
  const tools = kind ? h('div', { class: 'chips', style: { marginTop: '6px', paddingBottom: '0' } },
    h('button', { class: 'chip', onclick: () => bankPicker(kind, cur.clientId, t => {
      setTa(ta, ta.value.trim() ? ta.value.trimEnd() + '\n' + t : t, 0, 0); ta.focus();
    }) }, '📚 از بانک'),
    h('button', { class: 'chip', onclick: () => { if (!ta.value.trim()) { toast('اول یه چیزی بنویس'); ta.focus(); return; } bankSave(kind, ta.value.trim(), cur.clientId); } }, '⭐ ذخیره در بانک')) : null;
  return h('div', { class: 'beat' },
    h('div', { class: 'bh' }, h('span', { class: 'bn' }, C.fa(i + 1)), h('b', null, b.name)),
    b.hint ? h('div', { class: 'bhint' }, b.hint) : null,
    ta, est, warn, tools, shotList(b));
}
/* سناریوی بازیگری (صحنه و دیالوگ) ↔ سه‌بخشی؛ متن هیچ‌کدام پاک نمی‌شود */
function toggleFilm() {
  flushSoon(); commit();
  const s = cur;
  s.mode = s.mode === 'film' ? 'beats' : 'film';
  if (s.mode === 'beats' && !s.beats.length) s.beats = C.simpleBeats();
  touch(); tab = 'script'; window.scrollTo(0, 0); drawEditorPage();
}

/* ---------- سبک کاور ---------- */
// تصویر کوچک هر سبک از یک تصویر ۸×۵ بریده می‌شود
const coverThumb = (st, w) => h('i', { class: 'cvth', style: { width: w + 'px', backgroundPosition: (st.i % 8) / 7 * 100 + '% ' + Math.floor(st.i / 8) / 4 * 100 + '%' } });
function updateCoverStyle(s, id) {
  s.coverStyle = id;
  C.syncCoverChecks(s);
  s.updated = Date.now();
  save();
}
function coverStyleBox(s) {
  const box = h('div');
  const draw = () => {
    box.innerHTML = '';
    const st = C.coverStyle(s.coverStyle);
    if (!st) { box.append(h('button', { class: 'btn sec', style: { width: '100%' }, onclick: () => coverStylePicker(s, draw) }, '🎨 انتخاب از ' + C.fa(C.COVER_STYLES.length) + ' سبک کاور')); return; }
    const g = C.COVER_GROUPS.find(x => x.k === st.g);
    box.append(h('div', { class: 'card cvsel' }, h('button', { class: 'cvbig', onclick: () => coverStylePicker(s, draw), 'aria-label': 'عوض کردن سبک' }, coverThumb(st, 76)),
      h('div', { class: 'm' }, h('b', null, st.name), h('div', { class: 'sub' }, g.name), h('div', { class: 'tip' }, st.tip),
        st.shot ? h('div', { class: 'tip' }, '📸 ' + st.shot) : null,
        h('div', { class: 'btns', style: { marginTop: '8px' } },
          h('button', { class: 'btn sm', onclick: () => { setTab('script'); $('#cover-shots').scrollIntoView({ block: 'nearest' }); } }, 'شات‌های کاور'),
          h('button', { class: 'btn sm sec', onclick: () => coverStylePicker(s, draw) }, 'عوض کردن'),
          h('button', { class: 'btn sm sec', onclick: () => {
            const oldChecks = s.checklist.filter(x => x.coverCheck);
            updateCoverStyle(s, '');
            draw();
            toast('سبک برداشته شد', () => {
              s.checklist.push(...oldChecks);
              updateCoverStyle(s, st.id);
              if (cur === s && $('.ctabs')) drawEditorPage();
            });
          } }, 'برداشتن')))));
  };
  draw();
  return box;
}
function coverStylePicker(s, done) {
  sheet('🎨 سبک کاور', (b, close) => {
    b.append(h('div', { class: 'mut sm', style: { marginBottom: '8px' } }, 'سبک رو انتخاب کن تا شات کاور به سناریو اضافه بشه و سبک کنار آمار این پست ذخیره بمونه.'));
    const heads = {};
    b.append(h('div', { class: 'chips' }, C.COVER_GROUPS.map(g => h('button', { class: 'chip', onclick: () => heads[g.k].scrollIntoView({ behavior: 'smooth', block: 'start' }) }, g.name))));
    C.COVER_GROUPS.forEach(g => {
      b.append(heads[g.k] = h('h2', null, g.name), h('div', { class: 'cvgrid' }, C.COVER_STYLES.filter(x => x.g === g.k).map(st =>
        h('button', { class: 'cvtile' + (s.coverStyle === st.id ? ' on' : ''), onclick: () => { updateCoverStyle(s, st.id); close(); done(); toast('سبک «' + st.name + '» انتخاب شد'); } },
          coverThumb(st, 96), h('span', null, st.name)))));
    });
  });
}
/* ---------- کپشن ---------- */
function buildCaption(app) {
  const s = cur;
  const cover = autoGrow(h('textarea', { rows: 2, placeholder: 'متن روی کاور (کوتاه، حداکثر ۵ کلمه) و ایده‌ی تصویرش' }, s.cover));
  cover.addEventListener('input', () => { s.cover = cover.value; touch(); });
  const cap = autoGrow(h('textarea', { rows: 6, placeholder: 'کپشن پست… خط اولش مهم‌ترینه؛ قبل از «بیشتر» دیده می‌شه.' }, s.caption));
  const tags = autoGrow(h('textarea', { rows: 2, placeholder: '#هشتگ_ها' }, s.tags));
  const cc = h('div', { class: 'count' }), tc = h('div', { class: 'count' });
  const upd = () => {
    const n = [...cap.value].length + (tags.value.trim() ? [...tags.value].length + 2 : 0);
    cc.textContent = C.fa(n) + ' / ' + C.fa(2200) + ' حرف'; cc.classList.toggle('over', n > 2200);
    const k = (tags.value.match(/#[^\s#]+/g) || []).length;
    tc.textContent = C.fa(k) + ' / ' + C.fa(30) + ' هشتگ'; tc.classList.toggle('over', k > 30);
  };
  cap.addEventListener('input', () => { s.caption = cap.value; upd(); touch(); });
  tags.addEventListener('input', () => { s.tags = tags.value; upd(); touch(); });
  upd();
  const copy = async (text, what) => {
    try { await navigator.clipboard.writeText(text); toast(what + ' کپی شد'); }
    catch (e) { toast('کپی نشد؛ متن را انتخاب و کپی کن.'); }
  };
  // دسته‌های هشتگ همیشگیِ مشتری
  const cl = getClient(s.clientId), groups = cl ? C.tagGroups(cl.tags) : [];
  const quick = groups.length ? h('div', { class: 'chips', style: { marginTop: '6px' } }, groups.map(g => h('button', { class: 'chip', onclick: () => {
    const nv = C.addTags(tags.value, g);
    if (nv === tags.value) { toast('این هشتگ‌ها از قبل هست'); return; }
    tags.value = nv; s.tags = nv; tags.dispatchEvent(new Event('input')); toast('هشتگ‌ها اضافه شد');
  } }, '+ ' + (g.length > 32 ? g.slice(0, 32) + '…' : g))))
    : cl ? h('div', { class: 'count', style: { textAlign: 'right' } }, h('a', { href: '#', onclick: e => { e.preventDefault(); editClient(cl); } }, 'هشتگ‌های همیشگی ' + cl.name + ' رو یه بار ذخیره کن'), ' تا اینجا با یه لمس اضافه بشن.') : null;
  // مدل‌های متن کاور: لمس = نشستن قالب و انتخاب اولین جای خالی
  const models = h('div', { class: 'chips', style: { marginTop: '6px' } }, C.COVER_TEXT.map(m => h('button', { class: 'chip', title: m.tpl, onclick: () => {
    const v = cover.value.trimEnd(), at = v ? v.length + 1 : 0;
    cover.value = (v ? v + '\n' : '') + m.tpl;
    cover.dispatchEvent(new Event('input')); cover.focus();
    const i = cover.value.indexOf('…', at); if (i >= 0) cover.setSelectionRange(i, i + 1);
  } }, m.name)));
  app.append(field('کاور', cover, h('div', { class: 'count', style: { textAlign: 'right' } }, 'مدل متن: یکی رو بزن و «…» رو پر کن'), models), field('سبک کاور', coverStyleBox(s)), field('کپشن', cap, cc), field('هشتگ‌ها', tags, tc, quick),
    h('div', { class: 'btns' },
      h('button', { class: 'btn', onclick: () => copy(s.caption.trim() + (s.tags.trim() ? '\n\n' + s.tags.trim() : ''), 'کپشن و هشتگ') }, 'کپی کپشن + هشتگ'),
      h('button', { class: 'btn sec', onclick: () => copy(s.tags.trim(), 'هشتگ‌ها') }, 'فقط هشتگ')));
}

/* ---------- مشخصات ---------- */
function buildInfo(app) {
  const s = cur;
  const title = h('input', { value: s.title });
  title.addEventListener('input', () => { s.title = title.value.trim() || 'سناریوی بی‌نام'; $('.bar .ttl').textContent = s.title; touch(); });
  const client = h('select', null, h('option', { value: '' }, 'بدون مشتری'), S.clients.map(c => h('option', { value: c.id, selected: c.id === s.clientId }, c.name)));
  const mkWho = () => { const f = field('درباره‌ی (شخص)', personChips(s.clientId, () => s.personId, v => { s.personId = v; touch(); })); f.style.display = peopleOf(s.clientId).length ? '' : 'none'; return f; };
  let whoF = mkWho();
  client.addEventListener('change', () => { s.clientId = client.value; s.personId = ''; touch(); const f = mkWho(); whoF.replaceWith(f); whoF = f; });
  const chipRow = (vals, getv, setv) => {
    const row = h('div', { class: 'chips', style: { flexWrap: 'wrap' } });
    const draw = () => { row.innerHTML = ''; vals.forEach(([k, l]) => row.append(h('button', { class: 'chip' + (getv() === k ? ' on' : ''), onclick: () => { setv(k); touch(); draw(); } }, l))); };
    draw(); return row;
  };
  const logline = autoGrow(h('textarea', { rows: 2, placeholder: 'ایده یا هدف این محتوا در یکی دو جمله' }, s.logline));
  logline.addEventListener('input', () => { s.logline = logline.value; touch(); });
  const feedback = autoGrow(h('textarea', { rows: 2, placeholder: 'هر چی مشتری گفت عوض بشه، اینجا بنویس تا موقع اصلاح جلوی چشمت باشه' }, s.feedback));
  feedback.addEventListener('input', () => { s.feedback = feedback.value; touch(); });
  const notes = autoGrow(h('textarea', { rows: 3, placeholder: 'لوکیشن، وسایل لازم، لباس، موزیک، نکته‌های ضبط…' }, s.notes));
  notes.addEventListener('input', () => { s.notes = notes.value; touch(); });
  app.append(field('عنوان', title), field('مشتری', client), whoF,
    field('وضعیت', chipRow(C.STATUS.map(x => [x.k, x.label]), () => s.status, v => { s.status = v;
      if (v === 'ready' && s.mode === 'beats' && C.mirrorScore(s).answered < C.MIRROR.length) toast('یادآوری: چک‌لیست 🪞 آینه هنوز کامل نیست', () => setTab('mirror'), 'باز کن'); })),
    field('نظر و اصلاحیه‌های مشتری', feedback),
    field('نوع', chipRow(C.KINDS.map(k => [k, k]), () => s.kind, v => { s.kind = v; })),
    field('موعد تحویل / انتشار', datePicker(s.due, v => { s.due = v; touch(); })),
    ...(s.mode === 'film' ? [field('ایده', logline)] : []), field('یادداشت‌های ضبط', notes));
  app.append(statsBox(s));
  app.append(checklistBox(s));
  if (s.mode === 'beats') {
    const voiceW = s.beats.reduce((a, b) => a + C.words(b.text), 0);
    app.append(h('div', { class: 'card' },
      h('div', { class: 'kv' }, h('span', null, 'بخش‌های نوشته‌شده'), h('b', null, C.fa(s.beats.filter(C.beatHas).length) + ' از ' + C.fa(s.beats.length))),
      h('div', { class: 'kv' }, h('span', null, 'مدت تقریبی'), h('b', null, C.totalSec(s.beats) ? 'حدود ' + C.fmtSec(C.totalSec(s.beats)) : '—')),
      h('div', { class: 'kv' }, h('span', null, 'کلمه'), h('b', null, C.fa(voiceW))),
      h('div', { class: 'kv' }, h('span', null, 'آخرین تغییر'), h('b', null, C.relTime(s.updated)))));
    return;
  }
  const st = C.stats(s.blocks);
  app.append(h('div', { class: 'card' },
    h('div', { class: 'kv' }, h('span', null, 'صحنه'), h('b', null, C.fa(st.scenes))),
    h('div', { class: 'kv' }, h('span', null, 'شخصیت'), h('b', null, C.fa(st.characters))),
    h('div', { class: 'kv' }, h('span', null, 'دیالوگ'), h('b', null, C.fa(st.dialogues))),
    h('div', { class: 'kv' }, h('span', null, 'کلمه'), h('b', null, C.fa(st.words))),
    h('div', { class: 'kv' }, h('span', null, 'زمان تقریبی خواندن متن'), h('b', null, readTime(s.blocks))),
    h('div', { class: 'kv' }, h('span', null, 'آخرین تغییر'), h('b', null, C.relTime(s.updated)))));
}
/* چک‌لیست ضبط: لیست تیک‌دار وسایل و کارهای قبل از ضبط */
const CHECK_SUG = ['نور', 'میکروفون', 'شارژ گوشی', 'حافظه‌ی خالی', 'لباس', 'لوکیشن', 'وسایل صحنه', 'سه‌پایه'];
function checklistBox(s, coverOnly = false) {
  const box = h('div', { class: 'field', id: coverOnly ? 'cover-shots' : 'recording-checklist' });
  const draw = () => {
    box.innerHTML = '';
    const items = coverOnly ? s.checklist.filter(x => x.coverCheck) : s.checklist;
    const done = items.filter(x => x.done).length;
    const title = coverOnly ? '🎥 لیست شات کاور' : 'چک‌لیست ضبط';
    box.append(h('label', null, title + (items.length ? ' · ' + C.fa(done) + ' از ' + C.fa(items.length) : '')));
    const list = h('div', { class: 'card ck' });
    items.forEach(it => {
      const toggle = () => { it.done = !it.done; touch(); draw(); };
      list.append(h('div', { class: 'ckrow' + (it.done ? ' done' : '') },
        h('button', { class: 'ckbox', onclick: toggle, 'aria-label': it.text, 'aria-pressed': String(it.done) }, it.done ? '✓' : ''),
        h('span', { onclick: toggle }, it.text),
        it.coverCheck ? null : h('button', { class: 'ckdel', onclick: () => { s.checklist = s.checklist.filter(x => x !== it); touch(); draw(); }, 'aria-label': 'حذف' }, '×')));
    });
    box.append(list);
    if (coverOnly) return;
    const inp = h('input', { placeholder: 'مورد تازه، مثلاً: رینگ لایت' });
    const add = t => { t = t.trim(); if (!t || s.checklist.some(x => x.text === t)) return false; s.checklist.push({ id: C.uid(), text: t, done: false }); touch(); return true; };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (add(inp.value)) { draw(); box.querySelector('input').focus(); } } });
    list.append(h('div', { class: 'ckadd' }, inp, h('button', { class: 'btn sm', onclick: () => { if (add(inp.value)) draw(); } }, 'افزودن')));
    const sug = CHECK_SUG.filter(x => !s.checklist.some(y => y.text === x));
    if (sug.length) box.append(h('div', { class: 'chips', style: { marginTop: '6px' } }, sug.map(x => h('button', { class: 'chip', onclick: () => { add(x); draw(); } }, '+ ' + x))));
  };
  draw();
  return box;
}
// گفتار فارسی حدود ۱۳۰ کلمه در دقیقه؛ فقط دیالوگ و متن‌های گفتنی حساب می‌شوند
function readTime(blocks) {
  const w = blocks.filter(b => b.t === 'dlg').reduce((a, b) => a + C.words(b.x), 0);
  const sec = Math.round(w / 130 * 60);
  if (!sec) return '—';
  return sec < 60 ? C.fa(sec) + ' ثانیه' : C.fa(Math.floor(sec / 60)) + ' دقیقه' + (sec % 60 ? ' و ' + C.fa(sec % 60) + ' ثانیه' : '');
}
function datePicker(val, onChange) {
  const t = C.parseJ(C.todayJ()), v = C.parseJ(val);
  const wrap = h('div', { class: 'row2' });
  const d = h('select'), m = h('select'), y = h('select');
  d.append(h('option', { value: '' }, 'روز')); m.append(h('option', { value: '' }, 'ماه')); y.append(h('option', { value: '' }, 'سال'));
  for (let i = 1; i <= 31; i++) d.append(h('option', { value: i }, C.fa(i)));
  C.MONTHS.forEach((n, i) => m.append(h('option', { value: i + 1 }, n)));
  const y0 = Math.min(t.jy - 1, v ? v.jy : t.jy), y1 = Math.max(t.jy + 2, v ? v.jy : t.jy);
  for (let i = y0; i <= y1; i++) y.append(h('option', { value: i }, C.fa(i)));
  if (v) { d.value = v.jd; m.value = v.jm; y.value = v.jy; }
  const lab = h('div', { class: 'count', style: { textAlign: 'right' } });
  const ch = () => {
    if (d.value && m.value && !y.value) y.value = t.jy;
    if (d.value && m.value && y.value) {
      const max = C.monthLen(+y.value, +m.value); if (+d.value > max) d.value = max;
      const s = y.value + '-' + String(m.value).padStart(2, '0') + '-' + String(d.value).padStart(2, '0');
      onChange(s); lab.textContent = C.dueLabel(s);
    } else if (!d.value && !m.value) { onChange(''); lab.textContent = ''; }
  };
  [d, m, y].forEach(x => x.addEventListener('change', ch));
  if (v) lab.textContent = C.dueLabel(val);
  const quick = h('div', { class: 'chips', style: { marginTop: '6px' } },
    [['امروز', 0], ['فردا', 1], ['۳ روز دیگر', 3], ['هفته‌ی بعد', 7]].map(([l, n]) => h('button', { class: 'chip', onclick: () => {
      const jd = C.d2j(C.j2d(t.jy, t.jm, t.jd) + n); y.value = jd.jy; m.value = jd.jm; d.value = jd.jd; ch();
    } }, l)),
    h('button', { class: 'chip', onclick: () => { d.value = m.value = y.value = ''; ch(); } }, 'بدون موعد'));
  wrap.append(d, m, y);
  return h('div', null, wrap, quick, lab);
}

/* ---------- منوی سناریو ---------- */
function editorMenu() {
  commit();
  sheet(cur.title, (b, close) => {
    const film = cur.mode === 'film';
    b.append(menu([
      ['🎤', 'متن‌خوان موقع ضبط (تله‌پرامپتر)', () => { close(); teleprompter(); }],
      ['📤', 'ارسال برای تأیید مشتری', () => { close(); sendForReview(); }],
      ['📄', 'خروجی PDF', () => { close(); exportPdf(); }],
      ['📝', 'خروجی متنی (ارسال در تلگرام و…)', () => { close(); exportText(); }],
      film ? ['📋', 'برگرد به قلاب، بدنه، دعوت به اقدام', () => { close(); toggleFilm(); }]
        : ['🎬', 'حالت فیلم‌نامه (برای سناریوی بازیگری)', () => { close(); toggleFilm(); }],
      film ? ['👥', 'شخصیت‌ها', () => { close(); charsSheet(); }] : null,
      film ? ['🔠', 'اندازه‌ی نوشته', () => { close(); fontSheet(); }] : null,
      ['♻️', 'بازنشر: نسخه برای مشتری یا فرمت دیگه', () => { close(); repurpose(); }],
      film ? null : ['💾', 'ذخیره به‌عنوان قالب', () => { close(); saveTemplate(); }],
      ['📦', cur.archived ? 'بیرون آوردن از بایگانی' : 'بایگانی', () => { close(); cur.archived = !cur.archived; touch(); toast(cur.archived ? 'بایگانی شد؛ از فیلتر «📦 بایگانی» پیداش می‌کنی' : 'از بایگانی بیرون اومد'); }],
      ['⧉', 'کپی گرفتن از این سناریو', () => { close(); duplicate(); }],
      ['🗑', 'حذف سناریو', () => { close(); deleteScript(); }, 'red'],
    ]));
    if (film) b.append(h('div', { class: 'mut sm' }, h('b', null, 'راهنما: '),
      'با Enter خط بعدی خودش نوع درست را می‌گیرد (شخصیت ← دیالوگ ← شخصیت). روی خط خالی Enter بزنی، نوعش عوض می‌شود. «(» در اول دیالوگ، آن را حالت می‌کند. نوع هر خط را با دکمه‌های پایین هم می‌شود عوض کرد.'));
  });
}
/* ---------- ارسال برای تأیید مشتری ---------- */
async function sendForReview() {
  commit();
  const s = cur, text = C.toText(s);
  let sent = false;
  if (navigator.share) {
    try { await navigator.share({ text }); sent = true; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  if (!sent) {
    try { await navigator.clipboard.writeText(text); sent = true; toast('متن کپی شد؛ توی تلگرام یا واتس‌اپ بچسبون.'); } catch (e) { toast('ارسال نشد'); return; }
  }
  if (s.status === 'idea' || s.status === 'write') {
    s.status = 'review'; touch();
    if (tab === 'info') drawEditorPage();
    setTimeout(() => toast('وضعیت: منتظر تأیید'), sent && !navigator.share ? 2600 : 0);
  }
}
function feedbackBox(app) {
  if (!cur.feedback.trim()) return;
  app.append(h('div', { class: 'fbox', onclick: () => setTab('info') }, h('b', null, 'نظر مشتری'), h('div', null, cur.feedback.trim())));
}

/* ---------- تله‌پرامپتر: متن درشت که خودش بالا می‌رود ---------- */
let tpClose = null;
function teleprompter() {
  commit();
  const lines = C.promptLines(cur);
  if (!lines.length) { toast('اول متن سناریو رو بنویس.'); return; }
  if (document.activeElement) document.activeElement.blur();
  const st = S.settings;
  let speed = st.tpSpeed || 3, size = st.tpSize || 34, mirror = false, playing = false, raf = 0, last = 0, acc = 0, lock = null;
  const sc = h('div', { class: 'tps' }, lines.map(l => h('p', { class: l.k }, l.x)));
  const playB = h('button', { class: 'play', 'aria-label': 'پخش' }, '▶');
  const spLab = h('span', null, C.fa(speed)), szLab = h('span', null, C.fa(size));
  const ov = h('div', { class: 'tp' }, sc, h('div', { class: 'tpm' }),
    h('div', { class: 'tpt' },
      h('button', { onclick: () => closeTp(), 'aria-label': 'بستن' }, '✕ بستن'),
      h('button', { onclick: () => { mirror = !mirror; sc.classList.toggle('mirror', mirror); }, 'aria-label': 'آینه' }, '⇋ آینه')),
    h('div', { class: 'tpc' },
      h('div', { class: 'grp' }, h('button', { onclick: () => setSpeed(-1) }, '−'), h('div', { class: 'lab' }, 'سرعت', spLab), h('button', { onclick: () => setSpeed(1) }, '+')),
      playB,
      h('div', { class: 'grp' }, h('button', { onclick: () => setSize(-4), dir: 'ltr' }, 'A−'), h('div', { class: 'lab' }, 'اندازه', szLab), h('button', { onclick: () => setSize(4), dir: 'ltr' }, 'A+'))));
  const setSpeed = d => { speed = Math.min(10, Math.max(1, speed + d)); spLab.textContent = C.fa(speed); };
  const setSize = d => { size = Math.min(72, Math.max(20, size + d)); szLab.textContent = C.fa(size); sc.style.fontSize = size + 'px'; };
  sc.style.fontSize = size + 'px';
  const step = t => {
    if (!playing) return;
    const dt = last ? Math.min(100, t - last) : 0; last = t;
    acc += speed * 14 * dt / 1000; // پیکسل در ثانیه
    if (acc >= 1) { const n = Math.floor(acc); acc -= n; sc.scrollTop += n; }
    if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) { setPlay(false); return; }
    raf = requestAnimationFrame(step);
  };
  const setPlay = on => {
    playing = on; playB.textContent = on ? '⏸' : '▶'; last = 0;
    cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(step);
  };
  playB.addEventListener('click', () => setPlay(!playing));
  sc.addEventListener('click', () => setPlay(!playing));
  // صفحه موقع ضبط خاموش نشود
  const getLock = () => { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); };
  const onVis = () => { if (document.hidden) setPlay(false); else getLock(); };
  document.addEventListener('visibilitychange', onVis);
  getLock();
  tpClose = closeTp;
  function closeTp() {
    tpClose = null; document.removeEventListener('visibilitychange', onVis);
    setPlay(false); if (lock) lock.release().catch(() => {});
    st.tpSpeed = speed; st.tpSize = size; save(); ov.remove();
  }
  document.body.append(ov);
}
function fontSheet() {
  sheet('اندازه‌ی نوشته', (b) => {
    const lab = h('b', { class: 'num' });
    const set = d => { S.settings.fs = Math.min(26, Math.max(13, (S.settings.fs || 17) + d)); save(); document.documentElement.style.setProperty('--fs', S.settings.fs + 'px'); lab.textContent = C.fa(S.settings.fs); };
    set(0);
    b.append(h('div', { class: 'btns', style: { alignItems: 'center' } }, h('button', { class: 'btn sec', onclick: () => set(-1) }, 'کوچک‌تر'), lab, h('button', { class: 'btn sec', onclick: () => set(1) }, 'بزرگ‌تر')));
  });
}
function duplicate() {
  const s = C.cleanScript(JSON.parse(JSON.stringify(cur)));
  s.id = C.uid(); s.title = cur.title + ' (کپی)'; s.created = s.updated = Date.now(); s.status = 'write';
  S.scripts.push(s); save(); go('#/s/' + s.id); toast('کپی ساخته شد');
}
function deleteScript() {
  const s = cur, i = S.scripts.indexOf(s);
  S.scripts.splice(i, 1); save();
  go(s.clientId ? '#/c/' + s.clientId : '#/');
  toast('«' + s.title + '» حذف شد', () => { S.scripts.splice(i, 0, s); save(); route(); });
}

/* ---------- ویرایشگر ---------- */
function mkBlock(t, x) {
  const d = document.createElement('div');
  setBlock(d, t, x);
  return d;
}
function setBlock(d, t, x) {
  d.className = 'b ' + t + (d.classList.contains('cur') ? ' cur' : '');
  d.dataset.t = t; d.dataset.ph = TYPE[t].ph;
  if (x != null) { d.textContent = x; if (!x) d.append(document.createElement('br')); }
  d.classList.toggle('e', !d.textContent);
}
const bText = b => b.textContent;
const blockOf = n => { while (n && n.parentNode !== ed) n = n.parentNode; return n && n.nodeType === 1 ? n : null; };
function caret() {
  const sel = getSelection(); if (!sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  if (!ed.contains(r.startContainer)) return null;
  let b = r.startContainer === ed ? ed.children[Math.min(r.startOffset, ed.children.length - 1)] : blockOf(r.startContainer);
  if (!b) return null;
  let off = 0;
  if (r.startContainer !== ed) { const pre = document.createRange(); pre.selectNodeContents(b); pre.setEnd(r.startContainer, r.startOffset); off = pre.toString().length; }
  return { b, off, collapsed: r.collapsed, range: r };
}
function setCaret(b, off) {
  const sel = getSelection(), r = document.createRange();
  let n = 0, done = false;
  const walk = node => {
    for (const ch of node.childNodes) {
      if (done) return;
      if (ch.nodeType === 3) { if (n + ch.length >= off) { r.setStart(ch, off - n); done = true; return; } n += ch.length; }
      else walk(ch);
    }
  };
  walk(b);
  if (!done) r.setStart(b, b.lastChild && b.lastChild.nodeName === 'BR' ? 0 : b.childNodes.length);
  r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
  onSel();
}
const readBlocks = () => [...ed.children].map(d => ({ t: d.dataset.t || 'action', x: bText(d) }));
function caretPos() { const c = caret(); return c ? { i: [...ed.children].indexOf(c.b), off: c.off } : { i: ed.children.length - 1, off: 0 }; }

function buildEditor(app) {
  ed = h('div', { id: 'ed', contenteditable: 'true', dir: 'rtl', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off', role: 'textbox', 'aria-multiline': 'true' });
  cur.blocks.forEach(b => ed.append(mkBlock(b.t, b.x)));
  app.append(ed);
  tb = h('div', { id: 'tb' }, h('div', { class: 'sug' }), h('div', { class: 'types' }, C.TYPES.map(x => h('button', { 'data-t': x.t }, x.label))));
  document.body.append(tb);
  // دکمه‌ها نباید صفحه‌کلید را ببندند
  tb.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
  tb.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  tb.querySelector('.types').addEventListener('click', e => { const bt = e.target.closest('button'); if (bt) changeType(bt.dataset.t); });
  tb.querySelector('.sug').addEventListener('click', e => { const bt = e.target.closest('button'); if (bt) pickSuggestion(bt.dataset.v); });

  ed.addEventListener('beforeinput', onBeforeInput);
  ed.addEventListener('input', onInput);
  ed.addEventListener('paste', onPaste);
  ed.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if (e.key === 'Tab') { e.preventDefault(); const c = caret(); if (c) changeType(cycle(c.b.dataset.t, e.shiftKey)); }
  });
  ed.addEventListener('blur', () => { commit(); setTimeout(onSel, 50); });
  const sc = () => onSel();
  document.addEventListener('selectionchange', sc);
  const vv = window.visualViewport;
  const place = () => placeBar();
  if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); }
  window.addEventListener('scroll', place, { passive: true });
  edCleanup = [() => document.removeEventListener('selectionchange', sc), () => { if (vv) { vv.removeEventListener('resize', place); vv.removeEventListener('scroll', place); } window.removeEventListener('scroll', place); }];
  pushHist(true);
  updButtons();
  placeBar();
  onSel();
  // سناریوی تازه: مستقیم برو سر نوشتن
  const me = cur;
  if (cur.blocks.length === 1 && !cur.blocks[0].x) setTimeout(() => { if (!ed || cur !== me || !ed.firstChild) return; ed.focus(); setCaret(ed.firstChild, 0); }, 300);
}
function leaveEditor() {
  flushSoon();
  if (!ed) return;
  commit();
  edCleanup.forEach(f => f()); edCleanup = [];
  if (tb) tb.remove();
  ed = null; tb = null;
}
const ORDER = C.TYPES.map(x => x.t);
const cycle = (t, rev) => ORDER[(ORDER.indexOf(t) + (rev ? ORDER.length - 1 : 1)) % ORDER.length];

function placeBar() {
  if (!tb) return;
  const vv = window.visualViewport;
  let off = 0;
  if (vv) off = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  tb.style.transform = off ? 'translateY(' + (-off) + 'px)' : '';
  tb.classList.toggle('kb', off > 80);
}
function keepCaretVisible() {
  const c = caret(); if (!c || !tb) return;
  let rect = c.range.getBoundingClientRect();
  if (!rect || (!rect.top && !rect.bottom)) rect = c.b.getBoundingClientRect();
  const vv = window.visualViewport;
  const visBottom = vv ? vv.height + vv.offsetTop : window.innerHeight;
  const tbTop = tb.getBoundingClientRect().top; // نوار پایین خودش بالای کیبورد نشسته
  const limit = Math.min(visBottom, tbTop) - 12;
  if (rect.bottom > limit) window.scrollBy(0, rect.bottom - limit);
  const barH = $('.bar') ? $('.bar').getBoundingClientRect().bottom : 0;
  if (rect.top < barH + 6) window.scrollBy(0, rect.top - barH - 6);
}

let curB = null;
function onSel() {
  if (!ed || !tb) return;
  const c = document.activeElement === ed ? caret() : null;
  const b = c ? c.b : null;
  if (curB !== b) { if (curB) curB.classList.remove('cur'); if (b) b.classList.add('cur'); curB = b; }
  const t = b ? b.dataset.t : null;
  tb.querySelectorAll('.types button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  const sug = tb.querySelector('.sug');
  const list = b ? C.suggest(readBlocks(), [...ed.children].indexOf(b), t, bText(b)) : [];
  const key = list.map(x => x.value).join('|');
  if (sug.dataset.k !== key) {
    sug.dataset.k = key; sug.innerHTML = '';
    list.forEach(x => sug.append(h('button', { 'data-v': x.value }, x.label)));
  }
  requestAnimationFrame(keepCaretVisible);
}

function onBeforeInput(e) {
  const it = e.inputType;
  if (it === 'historyUndo') { e.preventDefault(); undo(); return; }
  if (it === 'historyRedo') { e.preventDefault(); redo(); return; }
  if (it.startsWith('format')) { e.preventDefault(); return; }
  if (it === 'insertParagraph' || it === 'insertLineBreak') { e.preventDefault(); enter(); return; }
  const c = caret(); if (!c) return;
  if (it === 'deleteContentBackward' && c.collapsed) {
    const t = c.b.dataset.t, x = bText(c.b);
    if (c.off === 0 || (t === 'paren' && !x.replace(/[()\s]/g, ''))) { e.preventDefault(); backspace(c); }
    return;
  }
  if (it === 'insertText' && e.data === '(' && c.collapsed && !bText(c.b) && ['dlg', 'action', 'char'].includes(c.b.dataset.t)) {
    e.preventDefault(); changeType('paren');
  }
}
function onInput() {
  normalize();
  const c = caret();
  if (c) c.b.classList.toggle('e', !bText(c.b));
  markDirty();
  onSel();
}
function normalize() {
  let fixed = false;
  for (const n of [...ed.childNodes]) {
    if (n.nodeType === 3) { if (n.textContent.trim()) { const b = mkBlock('action', n.textContent); n.replaceWith(b); fixed = b; } else n.remove(); continue; }
    if (n.nodeType !== 1) { n.remove(); continue; }
    if (!n.classList.contains('b') || !n.dataset.t || !TYPE[n.dataset.t]) {
      if (n.nodeName === 'BR' && ed.childNodes.length > 1) { n.remove(); continue; }
      const b = mkBlock(n.dataset && TYPE[n.dataset.t] ? n.dataset.t : 'action', n.textContent); n.replaceWith(b); fixed = b; continue;
    }
    // داخل هر خط فقط متن ساده بماند (iOS گاهی span یا div اضافه می‌کند)
    const bad = [...n.childNodes].some((ch, i, a) => ch.nodeType === 1 && !(ch.nodeName === 'BR' && i === a.length - 1));
    if (bad) {
      const c = caret(), off = c && c.b === n ? c.off : null;
      setBlock(n, n.dataset.t, n.textContent);
      if (off != null) setCaret(n, off);
    }
  }
  if (!ed.children.length) { const b = mkBlock('scene', ''); ed.append(b); setCaret(b, 0); }
  else if (fixed) setCaret(fixed, bText(fixed).length);
}
function enter() {
  flushHist();
  let c = caret(); if (!c) return;
  if (!c.collapsed) {
    const endB = blockOf(c.range.endContainer);
    getSelection().deleteFromDocument();
    normalize();
    if (endB && endB !== c.b && endB.isConnected) { setBlock(endB, endB.dataset.t, null); setCaret(endB, 0); change(true); return; }
    c = caret(); if (!c) return;
  }
  const b = c.b, t = b.dataset.t, text = bText(b);
  const empty = !text.trim() || (t === 'paren' && !text.replace(/[()\s]/g, ''));
  if (empty) { changeType(C.emptyEnterType(t)); return; }
  let before = text.slice(0, c.off), after = text.slice(c.off);
  if (t === 'paren' && after.trim() === ')') { before += ')'; after = ''; }
  const t1 = after ? t : C.detectType(t, before);
  setBlock(b, t1, before);
  const nt = after ? t : C.nextType(t1);
  const nb = mkBlock(nt, nt === 'paren' && !after ? '()' : after);
  b.after(nb);
  setCaret(nb, nt === 'paren' && !after ? 1 : 0);
  change(true);
}
function backspace(c) {
  flushHist();
  const b = c.b, prev = b.previousElementSibling, t = b.dataset.t;
  const empty = !bText(b) || (t === 'paren' && !bText(b).replace(/[()\s]/g, ''));
  if (empty) {
    if (!prev) { if (t !== 'action' && t !== 'scene') { setBlock(b, 'action', ''); setCaret(b, 0); change(true); } return; }
    b.remove(); setCaret(prev, bText(prev).length); change(true); return;
  }
  if (!prev) return;
  if (!bText(prev)) { prev.remove(); setCaret(b, 0); change(true); return; }
  const pl = bText(prev).length;
  setBlock(prev, prev.dataset.t, bText(prev) + bText(b));
  b.remove(); setCaret(prev, pl); change(true);
}
function changeType(t) {
  if (!ed) return;
  let c = document.activeElement === ed ? caret() : null;
  if (!c) { // ویرایشگر فوکوس ندارد: یک خط تازه از این نوع در آخر اضافه کن
    let last = ed.lastElementChild;
    if (!last || bText(last)) { last = mkBlock(t, t === 'paren' ? '()' : ''); ed.append(last); }
    else setBlock(last, t, t === 'paren' ? '()' : '');
    ed.focus(); setCaret(last, t === 'paren' ? 1 : 0); change(true); last.scrollIntoView({ block: 'center' }); return;
  }
  const b = c.b, from = b.dataset.t; if (from === t) return;
  flushHist();
  const x0 = bText(b), x = x0 ? C.convertText(from, t, x0) : (t === 'paren' ? '()' : '');
  setBlock(b, t, x);
  let off = Math.min(c.off, x.length);
  if (t === 'paren') off = Math.max(1, Math.min(x.length - 1, from === 'paren' ? off : off + 1));
  else if (from === 'paren') off = Math.max(0, Math.min(x.length, off - 1));
  setCaret(b, off);
  change(true);
}
function pickSuggestion(v) {
  const c = caret(); if (!c) return;
  flushHist();
  const b = c.b, t = b.dataset.t;
  setBlock(b, t, v); setCaret(b, v.length);
  change(true);
  // انتخاب نام شخصیت یا زمانِ صحنه یعنی این خط تمام شده: برو خط بعد
  const lastSceneTime = t === 'scene' && v.split(/\s*[-–—]\s*/).length >= 3 && !/[-–—]\s*$/.test(v);
  if (t === 'char' || t === 'trans' || lastSceneTime) enter();
}
function onPaste(e) {
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\r/g, '');
  if (!text || !caret()) return;
  flushHist();
  if (!caret().collapsed) { getSelection().deleteFromDocument(); normalize(); }
  const c = caret(); if (!c) return;
  const lines = text.split('\n').map(s => s.replace(/\t/g, ' ').trim());
  while (lines.length > 1 && !lines[lines.length - 1]) lines.pop();
  const b = c.b, x = bText(b), before = x.slice(0, c.off), after = x.slice(c.off);
  if (lines.length === 1) { setBlock(b, b.dataset.t, before + lines[0] + after); setCaret(b, (before + lines[0]).length); change(true); return; }
  setBlock(b, b.dataset.t, before + lines[0]);
  let last = b;
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] && i < lines.length - 1) continue;
    const nb = mkBlock(C.detectType('action', lines[i]), lines[i]);
    last.after(nb); last = nb;
  }
  const endOff = bText(last).length;
  setBlock(last, last.dataset.t, bText(last) + after);
  setCaret(last, endOff);
  change(true);
}

/* ذخیره و تاریخچه‌ی واگرد */
let snapPending = false;
function markDirty() {
  dirty = true;
  clearTimeout(saveT); saveT = setTimeout(commit, 500);
  clearTimeout(snapT); snapPending = true; snapT = setTimeout(() => { snapPending = false; pushHist(); }, 700);
}
// قبل از هر تغییر ساختاری، تایپ‌های اخیر را در تاریخچه ثبت کن تا واگرد آن‌ها را گم نکند
function flushHist() { if (snapPending) { clearTimeout(snapT); snapPending = false; pushHist(); } }
function change(structural) { markDirty(); if (structural) { clearTimeout(snapT); snapPending = false; pushHist(); } onSel(); }
function commit(bg) {
  if (bg) openSheetSavers.forEach(f => f(true));
  flushSoon();
  clearTimeout(saveT);
  if (!dirty || !ed || !cur) return;
  dirty = false;
  cur.blocks = readBlocks(); cur.updated = Date.now();
  save();
}
function pushHist(initial) {
  if (!ed) return;
  const json = JSON.stringify(readBlocks());
  if (hi >= 0 && hist[hi].json === json) { hist[hi].pos = caretPos(); return; }
  hist = hist.slice(0, hi + 1); hist.push({ json, pos: initial ? { i: 0, off: 0 } : caretPos() });
  if (hist.length > 300) hist.shift();
  hi = hist.length - 1;
  updButtons();
}
function restore(st) {
  const bs = JSON.parse(st.json);
  ed.innerHTML = ''; curB = null;
  bs.forEach(b => ed.append(mkBlock(b.t, b.x)));
  const b = ed.children[Math.min(st.pos.i, ed.children.length - 1)];
  ed.focus(); setCaret(b, Math.min(st.pos.off, bText(b).length));
  dirty = true; commit(); updButtons(); onSel();
}
function undo() { if (!ed) return; clearTimeout(snapT); snapPending = false; pushHist(); if (hi <= 0) return; hi--; restore(hist[hi]); }
function redo() { if (!ed || hi >= hist.length - 1) return; hi++; restore(hist[hi]); }
function updButtons() { const u = $('#undoB'), r = $('#redoB'); if (u) u.disabled = hi <= 0; if (r) r.disabled = hi >= hist.length - 1; }

/* ---------- فهرست صحنه‌ها و جستجو ---------- */
function scenesSheet() {
  commit();
  sheet('صحنه‌ها', (b, close) => {
    const q = h('input', { type: 'search', placeholder: 'جستجو در متن سناریو…' });
    const box = h('div');
    const jump = i => { close(); setTimeout(() => { const el = ed && ed.children[i]; if (!el) return; ed.focus(); setCaret(el, 0); el.scrollIntoView({ block: 'center' }); }, 230); };
    const draw = () => {
      box.innerHTML = '';
      const t = q.value.trim();
      if (t) {
        const hits = cur.blocks.map((bl, i) => ({ bl, i })).filter(x => x.bl.x.includes(t)).slice(0, 80);
        box.append(h('div', { class: 'card list' }, hits.length ? hits.map(x => h('div', { class: 'it', onclick: () => jump(x.i) }, h('div', { class: 'm' }, h('b', null, x.bl.x), h('div', { class: 'sub' }, TYPE[x.bl.t].label.replace(/[()]/g, '')))))
          : h('div', { class: 'empty' }, 'پیدا نشد.')));
        return;
      }
      const sc = C.scenes(cur.blocks);
      box.append(sc.length ? h('div', { class: 'card list' }, sc.map(x => h('div', { class: 'it', onclick: () => jump(x.i) },
        h('b', { style: { color: 'var(--acc)', minWidth: '24px' } }, C.fa(x.n)),
        h('div', { class: 'm' }, h('b', null, x.text || 'صحنه‌ی بی‌عنوان'), x.first ? h('div', { class: 'sub' }, x.first.length > 80 ? x.first.slice(0, 80).replace(/\s+\S*$/, '') + '…' : x.first) : null))))
        : h('div', { class: 'empty' }, 'هنوز صحنه‌ای نیست. با دکمه‌ی «صحنه» یکی بساز.'));
    };
    q.addEventListener('input', draw);
    b.append(h('div', { style: { marginBottom: '10px' } }, q), box);
    draw();
  });
}
function charsSheet() {
  commit();
  sheet('شخصیت‌ها', (b, close) => {
    const list = C.characters(cur.blocks);
    if (!list.length) { b.append(h('div', { class: 'empty' }, 'هنوز شخصیتی نیست.')); return; }
    b.append(h('div', { class: 'card list' }, list.map(ch => h('div', { class: 'it', onclick: () => {
      close();
      sheet('تغییر نام «' + ch.name + '»', (b2, close2) => {
        const i = h('input', { value: ch.name });
        b2.append(field('نام تازه (در همه‌ی سناریو عوض می‌شود)', i), h('button', { class: 'btn', onclick: () => {
          const n = C.renameCharacter(cur.blocks, ch.name, i.value);
          cur.updated = Date.now(); save(); close2(); drawEditorPage(); toast(C.fa(n) + ' جا عوض شد');
        } }, 'تغییر نام'));
      });
    } }, h('div', { class: 'm' }, h('b', null, ch.name), h('div', { class: 'sub' }, C.fa(ch.count) + ' دیالوگ · در ' + C.fa(ch.scenes) + ' صحنه')), h('span', { class: 'chev' }, '✎')))));
  });
}

/* ================= خروجی‌ها ================= */
const fileName = (s, ext) => (s.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'سناریو') + '.' + ext;
async function shareFile(blob, name) {
  const f = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return false; if (e && e.name === 'NotAllowedError') return 'notallowed'; }
  }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'downloaded';
}
function exportText() {
  commit();
  shareFile(new Blob([C.toText(cur)], { type: 'text/plain;charset=utf-8' }), fileName(cur, 'txt'));
}
function backupData() {
  const settings = Object.assign({}, S.settings);
  for (const k of ['pin', 'bkDismiss', 'bkFolderDay']) delete settings[k];
  return { app: 'screenplay', at: new Date().toISOString(), ...S, settings };
}
async function backupBlob(withImgs) {
  const d = backupData();
  if (withImgs) d.imgData = await imgPayload();
  return new Blob([JSON.stringify(d)], { type: 'application/json' });
}
const backupName = noImgs => 'پشتیبان-سناریو-' + (noImgs ? 'بدون-عکس-' : '') + C.todayJ().replace(/-/g, '') + '.json';
async function doBackup(noImgs) {
  noImgs = noImgs === true;
  const nImg = noImgs ? 0 : new Set(C.allImgIds(S)).size;
  if (nImg) toast('آماده کردن پشتیبان با ' + C.fa(nImg) + ' عکس…', null, null, 8000);
  let blob;
  try { blob = await backupBlob(!noImgs); } catch (e) { toast('پشتیبان آماده نشد: ' + (e && e.message || e), null, null, 6000); return; }
  const name = backupName(noImgs);
  let r = await shareFile(blob, name);
  if (r === 'notallowed') {
    // آماده کردن عکس‌ها طول کشید؛ iOS برای ذخیره یک لمس تازه می‌خواهد
    $('#toast').classList.remove('on');
    r = await new Promise(res => sheet('پشتیبان آماده‌ست', (b, close) => {
      let done = false;
      b.append(h('div', { class: 'mut', style: { textAlign: 'center', marginBottom: '12px' } }, 'حجم: ' + C.fa((blob.size / 1048576).toFixed(1)) + ' مگابایت' + (nImg ? '، با ' + C.fa(nImg) + ' عکس' : '')),
        h('button', { class: 'btn', onclick: async () => { done = true; const x = await shareFile(blob, name); close(); res(x); } }, '💾 ذخیره یا ارسال'));
      return () => { if (!done) res(false); };
    }));
  }
  ((r) => {
    // در برنامه‌ی نصب‌شده روی آیفون، دانلود معمولاً جایی ذخیره نمی‌شود؛ فقط اشتراک موفق حساب است
    if (r === 'shared' || (r === 'downloaded' && !navigator.standalone)) { S.settings.lastBackup = Date.now(); save(); toast('پشتیبان گرفته شد ✓'); if (!location.hash || location.hash === '#/') route(); }
    else if (r === 'downloaded') toast('اگه فایل ذخیره نشد، از Safari باز کن و دوباره پشتیبان بگیر.', null, null, 6000);
  })(r);
}
/* ================= انبار IndexedDB: نسخه‌های خودکار، پوشه‌ی پشتیبان، عکس‌ها ================= */
const IDB = (() => {
  let p = null;
  const open = () => p || (p = new Promise((res, rej) => {
    if (!window.indexedDB) { rej(new Error('no idb')); return; }
    const r = indexedDB.open('screenplay_db', 1);
    r.onupgradeneeded = () => { const d = r.result; for (const n of ['snaps', 'kv', 'imgs']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); };
    r.onsuccess = () => res(r.result); r.onerror = () => { p = null; rej(r.error); };
  }));
  const tx = (store, mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode), q = fn(t.objectStore(store));
    t.oncomplete = () => res(q ? q.result : undefined); t.onerror = t.onabort = () => rej(t.error);
  }));
  return {
    get: (st, k) => tx(st, 'readonly', s => s.get(k)),
    put: (st, k, v) => tx(st, 'readwrite', s => { s.put(v, k); }),
    del: (st, k) => tx(st, 'readwrite', s => { s.delete(k); }),
    keys: st => tx(st, 'readonly', s => s.getAllKeys()),
  };
})();

/* ================= لیست شات، قالب، بازنشر ================= */
const openShots = new Set();
const SHOT_SUG = ['کلوزآپ', 'نمای باز', 'رو به دوربین', 'دست و محصول', 'B-roll', 'از بالا'];
function shotList(b) {
  const box = h('div', { class: 'shots' });
  const draw = () => {
    box.innerHTML = '';
    const done = b.shots.filter(x => x.done).length, open = openShots.has(b.id);
    box.append(h('button', { class: 'shead', onclick: () => { open ? openShots.delete(b.id) : openShots.add(b.id); draw(); } },
      '🎥 لیست شات' + (b.shots.length ? ' (' + C.fa(done) + ' از ' + C.fa(b.shots.length) + ')' : ''), h('span', null, open ? '⌃' : '⌄')));
    if (!open) return;
    b.shots.forEach(it => box.append(h('div', { class: 'ckrow' + (it.done ? ' done' : '') },
      h('button', { class: 'ckbox', onclick: () => { it.done = !it.done; touch(); draw(); } }, it.done ? '✓' : ''),
      h('span', { onclick: () => { it.done = !it.done; touch(); draw(); } }, it.text),
      h('button', { class: 'ckdel', onclick: () => { b.shots = b.shots.filter(x => x !== it); touch(); draw(); }, 'aria-label': 'حذف' }, '×'))));
    const inp = h('input', { placeholder: 'شات تازه، مثلاً: کلوزآپ صورت' });
    const add = t => { t = t.trim(); if (!t) return; b.shots.push({ id: C.uid(), text: t, done: false }); touch(); draw(); box.querySelector('input').focus(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(inp.value); } });
    box.append(h('div', { class: 'ckadd' }, inp, h('button', { class: 'btn sm', onclick: () => add(inp.value) }, 'افزودن')),
      h('div', { class: 'chips', style: { paddingBottom: '0' } }, SHOT_SUG.map(x => h('button', { class: 'chip', onclick: () => add(x) }, '+ ' + x))));
  };
  draw();
  return box;
}
function saveTemplate() {
  flushSoon();
  sheet('💾 ذخیره به‌عنوان قالب', (b, close) => {
    const name = h('input', { value: cur.title, placeholder: 'اسم قالب' });
    let withText = false;
    const opt = h('div', { class: 'chips' });
    const drawO = () => { opt.innerHTML = ''; [[false, 'فقط ساختار (بخش‌ها)'], [true, 'ساختار و متن‌ها']].forEach(([v, l]) => opt.append(h('button', { class: 'chip' + (withText === v ? ' on' : ''), onclick: () => { withText = v; drawO(); } }, l))); };
    drawO();
    b.append(field('اسم قالب', name), field('چی ذخیره بشه؟', opt), h('button', { class: 'btn', onclick: () => {
      S.templates.push(C.cleanTemplate({ name: name.value.trim() || cur.title, parts: cur.beats.map(x => [x.name, x.role, x.hint, withText ? x.text : '']) }));
      save(); close(); toast('قالب ذخیره شد؛ موقع ساختن سناریوی تازه انتخابش کن ⭐');
    } }, 'ذخیره'));
    if (S.templates.length) {
      const list = h('div', { class: 'card list' });
      const drawL = () => { list.innerHTML = ''; S.templates.forEach(t => list.append(h('div', { class: 'it' }, h('div', { class: 'm' }, h('b', null, '⭐ ' + t.name), h('div', { class: 'sub' }, t.parts.map(p => p[0]).join('، '))),
        h('button', { class: 'ckdel', onclick: () => { const i = S.templates.indexOf(t); S.templates.splice(i, 1); save(); drawL(); toast('قالب حذف شد', () => { S.templates.splice(i, 0, t); save(); drawL(); }); }, 'aria-label': 'حذف' }, '×')))); if (!S.templates.length) list.remove(); };
      drawL();
      b.append(h('h2', null, 'قالب‌های من'), list);
    }
  });
}
function repurpose() {
  flushSoon(); commit();
  const src = cur;
  sheet('♻️ بازنشر', (b, close) => {
    let cid = src.clientId, kind = src.kind === 'ریلز' ? 'استوری' : 'ریلز';
    const cl = h('div', { class: 'chips', style: { flexWrap: 'wrap' } }), kd = h('div', { class: 'chips', style: { flexWrap: 'wrap' } });
    const draw = () => {
      cl.innerHTML = ''; kd.innerHTML = '';
      S.clients.forEach(c => cl.append(h('button', { class: 'chip' + (cid === c.id ? ' on' : ''), onclick: () => { cid = c.id; draw(); } }, h('span', { class: 'dot', style: { background: c.color, marginLeft: '6px' } }), c.name)));
      C.KINDS.forEach(k => kd.append(h('button', { class: 'chip' + (kind === k ? ' on' : ''), onclick: () => { kind = k; draw(); } }, k)));
    };
    draw();
    b.append(h('div', { class: 'mut sm', style: { marginBottom: '10px' } }, 'یه نسخه‌ی تازه از همین سناریو ساخته می‌شه (متن، عکس‌ها و لیست شات‌ها می‌رن؛ آمار، موعد و نظر مشتری نه). بعد برای فرمت یا مشتری جدید ویرایشش کن.'),
      field('برای مشتری', cl), field('فرمت', kd), h('button', { class: 'btn', onclick: () => {
        const s = C.cleanScript(JSON.parse(JSON.stringify(src)));
        const c = getClient(cid);
        Object.assign(s, { id: C.uid(), clientId: cid, kind, title: src.title + ' (' + kind + (cid !== src.clientId && c ? '، ' + c.name : '') + ')', status: 'write', due: '', feedback: '', stats: {}, archived: false, created: Date.now(), updated: Date.now() });
        s.checklist.forEach(x => { x.done = false; }); s.beats.forEach(x => x.shots.forEach(y => { y.done = false; }));
        S.scripts.push(s); save(); close(); go('#/s/' + s.id); toast('نسخه‌ی بازنشر ساخته شد ♻️');
      } }, 'ساختن نسخه‌ی تازه'));
  });
}
/* ================= آمار بعد از انتشار ================= */
function statsBox(s) {
  const card = h('div', { class: 'card', style: { padding: '12px 14px' } });
  const er = h('div', { class: 'mut sm', style: { marginTop: '6px' } });
  const upd = () => { const e = C.engagement(s.stats); er.textContent = s.stats.views ? 'نرخ تعامل: ' + C.pct(e) + (s.stats.at ? '، ثبت ' + C.relTime(s.stats.at) : '') : 'دو سه روز بعد از انتشار، عددها رو از اینستاگرام بنویس.'; };
  const grid = h('div', { class: 'qgrid' }, C.STATS.map(f => {
    const inp = h('input', { type: 'text', inputmode: 'numeric', placeholder: '—', value: s.stats[f.k] ? C.fa(s.stats[f.k]) : '' });
    inp.addEventListener('input', () => { const raw = Object.assign({}, s.stats, { [f.k]: inp.value }); const old = s.stats.at; s.stats = C.cleanStats(raw); if (old && s.stats.at) s.stats.at = Date.now(); touch(); upd(); });
    return h('label', null, h('span', null, f.label), inp);
  }));
  card.append(h('b', null, '📊 آمار بعد از انتشار'), h('div', { style: { height: '8px' } }), grid, er);
  upd();
  return card;
}
function insightsSheet(c) {
  const list = S.scripts.filter(x => x.clientId === c.id && C.hasStats(x));
  sheet('📊 آمار ' + c.name, (b, close) => {
    const sum = k => list.reduce((a, x) => a + (x.stats[k] || 0), 0);
    const avg = Math.round(sum('views') / list.length);
    b.append(h('div', { class: 'rstats' },
      h('div', null, h('b', null, C.fa(list.length)), h('span', null, 'محتوای آماردار')),
      h('div', null, h('b', null, C.fmtNum(avg)), h('span', null, 'میانگین بازدید')),
      h('div', null, h('b', null, C.pct(list.reduce((a, x) => a + C.engagement(x.stats), 0) / list.length)), h('span', null, 'میانگین تعامل'))));
    // هر نوع محتوا چقدر بازدید می‌گیرد
    const kinds = C.KINDS.map(k => { const l = list.filter(x => x.kind === k); return l.length ? { k, n: l.length, avg: l.reduce((a, x) => a + x.stats.views, 0) / l.length } : null; }).filter(Boolean).sort((a, b2) => b2.avg - a.avg);
    if (kinds.length > 1) b.append(h('h2', null, 'میانگین بازدید هر نوع'), h('div', { class: 'card', style: { padding: '8px 14px' } },
      kinds.map(x => h('div', { class: 'kv' }, h('span', null, x.k + ' (' + C.fa(x.n) + ')'), h('b', null, C.fmtNum(Math.round(x.avg)))))));
    // هر سبک کاور چقدر بازدید گرفته
    const styles = [...new Set(list.map(x => x.coverStyle).filter(Boolean))].map(id => {
      const st = C.coverStyle(id), l = list.filter(x => x.coverStyle === id);
      return st ? { st, n: l.length, avg: l.reduce((a, x) => a + x.stats.views, 0) / l.length, eng: l.reduce((a, x) => a + C.engagement(x.stats), 0) / l.length } : null;
    }).filter(Boolean).sort((a, b2) => b2.avg - a.avg);
    if (styles.length) b.append(h('h2', null, '🎨 کدوم سبک کاور بهتر جواب داده؟'), h('div', { class: 'card', style: { padding: '8px 14px' } },
      styles.map((x, i) => h('div', { class: 'kv cvkv' }, h('span', null, coverThumb(x.st, 26), (i === 0 && styles.length > 1 ? '🏆 ' : '') + x.st.name + ' (' + C.fa(x.n) + ')'),
        h('b', null, C.fmtNum(Math.round(x.avg)), h('small', null, ' · ' + C.pct(x.eng))))),
      h('div', { class: 'mut sm', style: { padding: '6px 0 4px' } }, styles.length > 1 ? 'میانگین بازدید · تعامل. با ۳ پست یا بیشتر از هر سبک، مقایسه قابل‌اعتمادتره.' : 'برای مقایسه، برای پست‌های دیگه هم سبک کاور رو انتخاب کن.')));
    const top = (label, key, fmt) => {
      const sorted = list.slice().sort((a, b2) => key(b2) - key(a)).slice(0, 5);
      b.append(h('h2', null, label), h('div', { class: 'card list' }, sorted.map((x, i) => {
        const hook = x.mode === 'beats' ? (x.beats.find(bb => bb.role === 'hook') || {}).text || '' : '';
        return h('div', { class: 'it', onclick: () => { close(); go('#/s/' + x.id); } },
          h('span', { class: 'cnum' }, C.fa(i + 1)),
          h('div', { class: 'm' }, h('b', null, x.title), h('div', { class: 'sub' }, fmt(x) + '، ' + x.kind + (C.coverStyle(x.coverStyle) ? '، کاور: ' + C.coverStyle(x.coverStyle).name : '')),
            hook.trim() ? h('div', { class: 'sub', style: { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, 'قلاب: ' + hook.trim().split('\n')[0]) : null));
      })));
    };
    top('پربازدیدترین‌ها', x => x.stats.views, x => C.fmtNum(x.stats.views) + ' بازدید');
    top('بیشترین تعامل', x => C.engagement(x.stats), x => C.pct(C.engagement(x.stats)) + ' تعامل');
    b.append(h('div', { class: 'mut sm', style: { textAlign: 'center' } }, 'قلاب‌های پربازدید رو با «⭐ ذخیره در بانک» نگه دار.'));
  });
}
/* ================= بانک قلاب و دعوت به اقدام ================= */
const BANK_LABEL = { hook: 'قلاب', cta: 'دعوت به اقدام' };
const bankFor = (kind, cid) => S.bank.filter(x => x.kind === kind && (!x.clientId || x.clientId === cid));
function bankRow(x, onPick) {
  const c = x.clientId ? getClient(x.clientId) : null;
  return h('div', { class: 'it', onclick: onPick },
    h('div', { class: 'm' }, h('div', { class: 'btx' }, x.text),
      h('div', { class: 'sub' }, x.tag ? h('span', { class: 'pill tagp' }, x.tag) : null, c ? [h('span', { class: 'dot', style: { background: c.color } }), c.name] : 'همه‌ی مشتری‌ها',
        x.uses ? h('span', null, '، ' + C.fa(x.uses) + ' بار استفاده') : null)));
}
function bankPicker(kind, cid, onPick) {
  sheet('📚 ' + BANK_LABEL[kind] + ' از بانک', (b, close) => {
    const q = h('input', { type: 'search', placeholder: 'جستجو…' });
    const list = h('div');
    const draw = () => {
      list.innerHTML = '';
      const t = q.value.trim();
      const items = bankFor(kind, cid).filter(x => !t || x.text.includes(t) || x.tag.includes(t))
        .sort((a, b2) => (!!b2.clientId - !!a.clientId) || (b2.uses - a.uses) || (b2.created - a.created));
      if (!items.length) { list.append(h('div', { class: 'empty' }, t ? 'چیزی پیدا نشد.' : 'بانک خالیه. با «⭐ ذخیره در بانک» پرش کن.')); return; }
      list.append(h('div', { class: 'card list' }, items.map(x => bankRow(x, () => { x.uses++; save(); close(); onPick(x.text); toast('از بانک اومد؛ [ ] ها رو عوض کن'); }))));
    };
    q.addEventListener('input', draw);
    b.append(h('div', { style: { marginBottom: '10px' } }, q), list);
    draw();
  });
}
function bankSave(kind, text, cid, item) {
  sheet(item ? 'ویرایش ' + BANK_LABEL[item.kind] : '⭐ ذخیره در بانک', (b, close) => {
    let k = item ? item.kind : kind, who = item ? item.clientId : (cid || '');
    const ta = autoGrow(h('textarea', { rows: 3 }, item ? item.text : text));
    const kinds = h('div', { class: 'seg' });
    const drawK = () => { kinds.innerHTML = ''; ['hook', 'cta'].forEach(x => kinds.append(h('button', { class: k === x ? 'on' : '', onclick: () => { k = x; drawK(); } }, BANK_LABEL[x]))); };
    const whoRow = h('div', { class: 'chips', style: { flexWrap: 'wrap' } });
    const drawW = () => {
      whoRow.innerHTML = '';
      whoRow.append(h('button', { class: 'chip' + (!who ? ' on' : ''), onclick: () => { who = ''; drawW(); } }, 'همه‌ی مشتری‌ها'));
      S.clients.forEach(c => whoRow.append(h('button', { class: 'chip' + (who === c.id ? ' on' : ''), onclick: () => { who = c.id; drawW(); } }, h('span', { class: 'dot', style: { background: c.color, marginLeft: '6px' } }), c.name)));
    };
    drawK(); drawW();
    const tagIn = h('input', { placeholder: 'مثلاً: آینه‌ای، طعمه، فوریت (اختیاری)', value: item ? item.tag : '', list: 'bankTags' });
    const tagList = h('datalist', { id: 'bankTags' }, [...new Set(S.bank.map(x => x.tag).filter(Boolean))].map(t => h('option', { value: t })));
    b.append(kinds, ta, h('div', { class: 'count', style: { textAlign: 'right' } }, 'جاهای قابل تغییر رو داخل [ ] بنویس، مثل [محصول].'),
      field('برای', whoRow), field('برچسب (تکنیک)', tagIn), tagList,
      h('button', { class: 'btn', onclick: () => {
        const t = ta.value.trim(); if (!t) { ta.focus(); return; }
        const tag = tagIn.value.trim();
        if (item) Object.assign(item, { kind: k, text: t, clientId: who, tag, updated: Date.now() });
        else S.bank.push(Object.assign(C.newBank(k, t, who), { tag }));
        save(); close(); if (location.hash === '#/bank') route(); toast(item ? 'ذخیره شد' : 'به بانک اضافه شد ⭐');
      } }, 'ذخیره'));
    if (item) b.append(h('div', { style: { height: '8px' } }), h('button', { class: 'btn sec', style: { color: 'var(--bad)' }, onclick: () => {
      const i = S.bank.indexOf(item); if (i >= 0) S.bank.splice(i, 1); save(); close(); route();
      toast('حذف شد', () => { if (!S.bank.includes(item)) S.bank.splice(Math.min(i, S.bank.length), 0, item); save(); route(); });
    } }, 'حذف'));
  });
}
const bankTab = { t: 'hook', c: '', g: '' };
function viewBank() {
  const app = $('#app'); app.innerHTML = '';
  app.append(h('div', { class: 'bar' }, ib('back', () => back('#/'), 'برگشت'), h('h1', null, '📚 بانک قلاب و CTA')));
  const tabB = (k, l) => h('button', { class: bankTab.t === k ? 'on' : '', onclick: () => { bankTab.t = k; viewBank(); } }, l + ' ' + C.fa(S.bank.filter(x => x.kind === k).length));
  app.append(h('div', { class: 'seg' }, tabB('hook', 'قلاب‌ها'), tabB('cta', 'دعوت به اقدام')));
  app.append(h('div', { class: 'card bhow' }, h('b', null, 'بانک رو چطور پر کنم؟'),
    h('ol', null, h('li', null, 'با دکمه‌ی «+» پایین، جمله‌ی تازه بنویس. جاهای قابل تغییر رو داخل [ ] بذار، مثل [محصول].'),
      h('li', null, 'موقع نوشتن سناریو، زیر «قلاب» و «دعوت به اقدام» بزن «⭐ ذخیره در بانک».'),
      h('li', null, 'برای استفاده، توی سناریو بزن «📚 از بانک».'))));
  const miss = C.missingLib(S.bank);
  if (miss.length) app.append(h('button', { class: 'btn sec', style: { marginBottom: '10px' }, onclick: () => {
    const added = miss.map(([k, t, tag], i) => Object.assign(C.newBank(k, t, ''), { tag, created: Date.now() - i }));
    S.bank.push(...added); save(); viewBank();
    toast(C.fa(added.length) + ' نمونه‌ی آماده اضافه شد', () => { S.bank = S.bank.filter(x => !added.includes(x)); save(); viewBank(); });
  } }, '📥 افزودن ' + C.fa(miss.length) + ' نمونه‌ی آماده (آینه‌ای، طعمه، الگوریتم و…)'));
  const chips = h('div', { class: 'chips' }, [['', 'همه'], ['*', 'مشترک']].concat(S.clients.map(c => [c.id, c.name])).map(([k, l]) =>
    h('button', { class: 'chip' + (bankTab.c === k ? ' on' : ''), onclick: () => { bankTab.c = k; viewBank(); } }, l)));
  app.append(h('button', { class: 'btn', style: { marginBottom: '12px' }, onclick: () => bankSave(bankTab.t, '', bankTab.c === '*' ? '' : bankTab.c) }, '+ ' + BANK_LABEL[bankTab.t] + ' تازه'), chips);
  const tags = [...new Set(S.bank.filter(x => x.kind === bankTab.t).map(x => x.tag).filter(Boolean))];
  if (bankTab.g && !tags.includes(bankTab.g)) bankTab.g = '';
  if (tags.length) app.append(h('div', { class: 'chips' }, [['', 'همه‌ی تکنیک‌ها']].concat(tags.map(t => [t, '#' + t])).map(([k, l]) =>
    h('button', { class: 'chip' + (bankTab.g === k ? ' on' : ''), onclick: () => { bankTab.g = k; viewBank(); } }, l))));
  const items = S.bank.filter(x => x.kind === bankTab.t && (!bankTab.g || x.tag === bankTab.g) && (!bankTab.c || (bankTab.c === '*' ? !x.clientId : x.clientId === bankTab.c)))
    .sort((a, b) => (b.uses - a.uses) || (b.created - a.created));
  app.append(items.length ? h('div', { class: 'card list' }, items.map(x => bankRow(x, () => bankSave(x.kind, '', '', x)))) : h('div', { class: 'empty' }, 'چیزی اینجا نیست.'));
}
/* ================= عکس‌ها: روی همین دستگاه (IndexedDB)، کوچک‌شده ================= */
const imgUrls = new Map();
async function imgUrl(id) {
  if (imgUrls.has(id)) return imgUrls.get(id);
  const v = await IDB.get('imgs', id).catch(() => null); if (!v) return '';
  const u = URL.createObjectURL(v.blob); imgUrls.set(id, u); return u;
}
async function shrinkImage(file) {
  const MAX = 1600;
  let src;
  try { src = await createImageBitmap(file); }
  catch (e) { src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = URL.createObjectURL(file); }); }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight, k = Math.min(1, MAX / Math.max(w0, h0));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w0 * k)); cv.height = Math.max(1, Math.round(h0 * k));
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(src, 0, 0, cv.width, cv.height);
  if (src.close) src.close();
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.82));
  if (!blob) throw new Error('jpeg');
  return { blob, w: cv.width, h: cv.height };
}
async function addImages(files, arr) {
  let n = 0;
  for (const f of files) {
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name || '')) continue;
    try { const r = await shrinkImage(f); const id = C.uid(); await IDB.put('imgs', id, { blob: r.blob, w: r.w, h: r.h, at: Date.now() }); arr.push({ id, cap: '' }); n++; }
    catch (e) { /* این عکس خوانده نشد */ }
  }
  return n;
}
function pickFiles(cb) {
  const inp = h('input', { type: 'file', accept: 'image/*', multiple: true, style: { display: 'none' } });
  inp.addEventListener('change', () => { const fs = [...inp.files]; inp.remove(); if (fs.length) cb(fs); });
  document.body.append(inp); inp.click();
}
/* ردیف عکس‌ها با دکمه‌ی افزودن؛ روی لپ‌تاپ می‌شود عکس را کشید و انداخت */
function imgStrip(arr, onChange, big) {
  const box = h('div', { class: 'imgs' + (big ? ' big' : '') });
  const add = async fs => {
    toast('در حال آماده کردن ' + C.fa(fs.length) + ' عکس…', null, null, 20000);
    const n = await addImages(fs, arr);
    if (n) { onChange(); toast(C.fa(n) + ' عکس اضافه شد ✓'); } else toast('عکسی اضافه نشد');
    draw();
  };
  const draw = () => {
    box.innerHTML = '';
    arr.forEach((im, i) => {
      const t = h('button', { class: 'thumb', onclick: () => imgViewer(arr, i, onChange, draw), 'aria-label': 'عکس ' + (i + 1) });
      imgUrl(im.id).then(u => { if (u) t.style.backgroundImage = 'url("' + u + '")'; else t.classList.add('miss'); });
      if (im.cap) t.append(h('span', null, im.cap));
      box.append(t);
    });
    box.append(h('button', { class: 'thumb addimg', onclick: () => pickFiles(add) }, h('b', null, '📷'), 'عکس'));
  };
  box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('drop'); });
  box.addEventListener('dragleave', () => box.classList.remove('drop'));
  box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('drop'); const fs = [...(e.dataTransfer.files || [])]; if (fs.length) add(fs); });
  draw();
  return box;
}
/* عکس‌های کوچک روی کارت‌ها (فقط نمایش) */
function thumbsRow(arr) {
  if (!arr || !arr.length) return null;
  const row = h('div', { class: 'tthumbs' });
  arr.slice(0, 4).forEach(im => { const t = h('i'); imgUrl(im.id).then(u => { if (u) t.style.backgroundImage = 'url("' + u + '")'; }); row.append(t); });
  if (arr.length > 4) row.append(h('span', null, '+' + C.fa(arr.length - 4)));
  return row;
}
/* نمایش تمام‌صفحه: ورق زدن، توضیح، حذف */
function imgViewer(arr, start, onChange, redraw) {
  if (!arr.length) return;
  let i = start;
  const cnt = h('span');
  const track = h('div', { class: 'ivs', dir: 'ltr' });
  const cap = h('input', { type: 'text', placeholder: 'توضیح عکس (مثلاً: نور این‌جوری باشه)', dir: 'rtl' });
  const close = () => { document.removeEventListener('keydown', keys); ov.remove(); redraw(); };
  const go2 = k => { track.scrollTo({ left: k * track.clientWidth, behavior: 'smooth' }); };
  const keys = e => { if (e.target === cap) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') go2(Math.min(arr.length - 1, i + 1)); else if (e.key === 'ArrowRight') go2(Math.max(0, i - 1)); };
  const del = () => {
    const k = i, im = arr.splice(k, 1)[0]; onChange(); close();
    toast('عکس حذف شد', () => { arr.splice(Math.min(k, arr.length), 0, im); onChange(); redraw(); });
  };
  const ov = h('div', { class: 'iv' },
    h('div', { class: 'ivt' }, h('button', { onclick: close }, '✕ بستن'), cnt, h('button', { onclick: del }, '🗑 حذف')),
    track, h('div', { class: 'ivc' }, cap));
  arr.forEach(im => { const img = h('img', { alt: '' }); imgUrl(im.id).then(u => { img.src = u; }); track.append(h('div', { class: 'ivslide' }, img)); });
  const sync = () => { cnt.textContent = C.fa(i + 1) + ' از ' + C.fa(arr.length); cap.value = arr[i] ? arr[i].cap : ''; };
  track.addEventListener('scroll', () => { const k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (k !== i && arr[k]) { i = k; sync(); } }, { passive: true });
  cap.addEventListener('input', () => { if (arr[i]) { arr[i].cap = cap.value; onChange(); } });
  document.addEventListener('keydown', keys);
  document.body.append(ov);
  requestAnimationFrame(() => { track.scrollLeft = start * track.clientWidth; sync(); });
}
function buildPhotos(app) {
  const s = cur;
  app.append(h('div', { class: 'bhint', style: { margin: '0 4px 10px' } }, 'رفرنس‌های این سناریو: لوکیشن، لباس، نور، محصول، اسکرین‌شات ریلزهای نمونه… با لمس هر عکس می‌تونی توضیح بنویسی. توی خروجی PDF هم می‌شه عکس‌ها رو آورد.'),
    imgStrip(s.imgs, () => { touch(); const b = document.querySelector('.seg button:nth-child(3)'); if (b) b.textContent = 'عکس‌ها' + (s.imgs.length ? ' ' + C.fa(s.imgs.length) : ''); }, true));
}
/* برای پشتیبان: عکس‌ها به شکل متن (base64) */
const blobToData = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function imgPayload() {
  const out = {};
  for (const id of new Set(C.allImgIds(S))) {
    const v = await IDB.get('imgs', id).catch(() => null);
    if (v) out[id] = { d: await blobToData(v.blob), w: v.w, h: v.h };
  }
  return out;
}
async function importImgs(data) {
  if (!data || typeof data !== 'object') return 0;
  let n = 0;
  for (const id of Object.keys(data)) {
    const x = data[id]; if (!x || typeof x.d !== 'string' || !/^data:image\//.test(x.d)) continue;
    if (await IDB.get('imgs', id).catch(() => null)) continue;
    const blob = await (await fetch(x.d)).blob();
    await IDB.put('imgs', id, { blob, w: +x.w || 0, h: +x.h || 0, at: Date.now() }); n++;
  }
  return n;
}
/* عکس‌هایی که دیگر جایی (نه در برنامه، نه در نسخه‌های خودکار) استفاده نمی‌شوند پاک می‌شوند */
async function imgGC() {
  try {
    const keep = new Set(C.allImgIds(S)), snaps = [];
    for (const k of await IDB.keys('snaps')) { const v = await IDB.get('snaps', k); if (v) snaps.push(v.data); }
    for (const id of await IDB.keys('imgs')) {
      if (keep.has(id) || snaps.some(d => d.includes(id))) continue;
      const v = await IDB.get('imgs', id); if (v && Date.now() - (v.at || 0) < 864e5) continue;
      await IDB.del('imgs', id);
    }
  } catch (e) { /* بعداً دوباره */ }
}
function storageInfo() {
  const el = h('div', { class: 'mut sm', style: { textAlign: 'center' } });
  const n = new Set(C.allImgIds(S)).size;
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => {
    el.textContent = (n ? C.fa(n) + ' عکس، ' : '') + 'فضای استفاده‌شده‌ی برنامه: ' + C.fa(((e.usage || 0) / 1048576).toFixed(1)) + ' مگابایت';
  }).catch(() => {});
  return el;
}

/* ---------- نسخه‌ی خودکار روزانه داخل برنامه (۷ روز آخر) ---------- */
const SNAP_KEEP = 7, isDayKey = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
const snapOf = () => ({ at: Date.now(), data: JSON.stringify(S), n: { s: S.scripts.length, t: S.notes.length + S.ideas.length + S.myNotes.length + S.todos.length } });
async function dailySnap() {
  try {
    const today = C.todayJ(), keys = (await IDB.keys('snaps')).filter(isDayKey);
    if (!keys.includes(today)) { await IDB.put('snaps', today, snapOf()); keys.push(today); setTimeout(imgGC, 3000); }
    const old = keys.sort().reverse().slice(SNAP_KEEP);
    for (const k of old) await IDB.del('snaps', k);
  } catch (e) { /* مرورگر IndexedDB نداد؛ بقیه‌ی برنامه کار می‌کند */ }
}
async function restoreSnap(key) {
  const v = await IDB.get('snaps', key); if (!v) { toast('این نسخه پیدا نشد'); return; }
  await IDB.put('snaps', 'undo', snapOf()); // حال فعلی، اگر پشیمان شدی
  const prev = S, st = C.migrate(JSON.parse(v.data));
  st.settings = S.settings; S = st; save(); go('#/');
  toast('برگشت به نسخه‌ی ' + snapLabel(key), () => { S = prev; save(); route(); });
}
const snapLabel = k => k === 'undo' ? 'قبل از آخرین برگشت' : (C.daysUntil(k) === 0 ? 'امروز' : C.daysUntil(k) === -1 ? 'دیروز' : C.fa(-C.daysUntil(k)) + ' روز پیش') + ' (' + C.fmtJ(k) + ')';

/* ---------- یادآور پشتیبان روی صفحه‌ی اول ---------- */
function backupBanner() {
  const every = S.settings.bkEvery == null ? 1 : +S.settings.bkEvery;
  if (!every || !(S.scripts.length || S.notes.length || S.ideas.length || S.todos.length || S.myNotes.length)) return null;
  const today = C.todayJ(), last = S.settings.lastBackup || 0;
  const days = last ? -C.daysUntil(C.todayJ(last)) : 1e9;
  if (days < every || S.settings.bkDismiss === today) return null;
  const late = days !== 1e9 && days >= Math.max(3, every * 2);
  if (folderState === 'perm') return h('div', { class: 'bkbar' }, h('span', { class: 'm' }, h('b', null, '📁 پشتیبان خودکار پوشه'), h('span', null, 'مرورگر برای نوشتن در پوشه اجازه می‌خواد.')),
    h('button', { class: 'btn sm', onclick: async () => { const r = await folderBackup(true); toast(r === 'ok' ? 'پشتیبان در پوشه ذخیره شد ✓' : 'اجازه داده نشد'); route(); } }, 'اجازه'));
  const bar = h('div', { class: 'bkbar' + (late ? ' late' : '') },
    h('span', { class: 'm' }, h('b', null, !last ? '☁️ هنوز پشتیبان نگرفتی' : late ? '⚠️ ' + C.fa(days) + ' روزه پشتیبان نگرفتی' : '☁️ پشتیبان امروز'),
      h('span', null, 'یه لمس، بعد «Save to Files» و iCloud Drive')),
    h('button', { class: 'btn sm', onclick: () => doBackup() }, 'پشتیبان'),
    h('button', { class: 'x', 'aria-label': 'امروز نه', onclick: () => { S.settings.bkDismiss = today; save(); bar.remove(); } }, '✕'));
  return bar;
}

/* ---------- پشتیبان خودکار در یک پوشه (Chrome و Edge روی لپ‌تاپ) ---------- */
const canFolder = () => typeof window.showDirectoryPicker === 'function';
let folderState = '', folderLast = '';
async function folderBackup(ask, quiet) {
  if (!canFolder() && !window.__testDir) return 'none';
  let dir; try { dir = window.__testDir || await IDB.get('kv', 'bkDir'); } catch (e) { return 'none'; }
  if (!dir) { folderState = 'none'; return 'none'; }
  try {
    let perm = await dir.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted' && ask) perm = await dir.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { folderState = 'perm'; return 'perm'; }
    const today = C.todayJ(), json = JSON.stringify(S);
    if (quiet ? json === folderLast : S.settings.bkFolderDay === today && !ask) { folderState = 'ok'; return 'ok'; }
    const w = await (await dir.getFileHandle(backupName(), { create: true })).createWritable();
    await w.write(await backupBlob(true)); await w.close();
    folderLast = json; folderState = 'ok';
    S.settings.bkFolderDay = today; S.settings.lastBackup = Date.now(); save();
    // پشتیبان‌های قدیمی‌تر از ۳۰ روز پاک می‌شوند
    for await (const [n, hd] of dir.entries()) {
      const m = /^پشتیبان-سناریو-(\d{4})(\d{2})(\d{2})\.json$/.exec(n);
      if (m && hd.kind === 'file' && C.daysUntil(m[1] + '-' + m[2] + '-' + m[3]) < -30) await dir.removeEntry(n);
    }
    return 'ok';
  } catch (e) { folderState = 'err'; return 'err'; }
}
async function pickFolder() {
  try {
    const dir = await window.showDirectoryPicker({ id: 'screenplay-backup', mode: 'readwrite' });
    await IDB.put('kv', 'bkDir', dir); S.settings.bkFolderDay = '';
    const r = await folderBackup(true);
    toast(r === 'ok' ? 'از این به بعد هر روز خودش در «' + dir.name + '» پشتیبان می‌گیره ✓' : 'نوشتن در این پوشه ممکن نشد', null, null, 5000);
  } catch (e) { if (e && e.name !== 'AbortError') toast('پوشه انتخاب نشد'); }
}

function backupSheet() {
  sheet('پشتیبان‌گیری', (b, close) => {
    const last = S.settings.lastBackup;
    b.append(h('button', { class: 'btn', onclick: () => { close(); doBackup(); } }, '💾 پشتیبان بگیر (ذخیره‌ی فایل)'),
      C.allImgIds(S).length ? h('button', { class: 'btn sec', style: { marginTop: '8px' }, onclick: () => { close(); doBackup(true); } }, '⚡ پشتیبان سریع بدون عکس') : null,
      h('div', { class: 'mut sm', style: { textAlign: 'center', margin: '6px 0 4px' } }, last ? 'آخرین پشتیبان: ' + C.relTime(last) : 'هنوز پشتیبان نگرفتی'),
      storageInfo());

    const every = S.settings.bkEvery == null ? 1 : +S.settings.bkEvery;
    const chips = h('div', { class: 'chips', style: { flexWrap: 'wrap' } },
      [[1, 'هر روز'], [3, 'هر ۳ روز'], [7, 'هفته‌ای یه بار'], [0, 'خاموش']].map(([v, l]) => h('button', { class: 'chip' + (every === v ? ' on' : ''), onclick: e => {
        S.settings.bkEvery = v; S.settings.bkDismiss = ''; save(); chips.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); if (!location.hash || location.hash === '#/') route();
      } }, l)));
    b.append(h('h2', null, 'یادآوری روی صفحه‌ی اول'), chips);

    if (canFolder()) {
      const st = h('div', { class: 'mut sm' }, '…'), acts = h('div', { class: 'btns', style: { marginTop: '8px' } });
      b.append(h('h2', null, '📁 پشتیبان خودکار در پوشه (لپ‌تاپ)'), h('div', { class: 'card', style: { padding: '12px' } }, st, acts));
      IDB.get('kv', 'bkDir').then(dir => {
        acts.append(h('button', { class: 'btn sm', onclick: () => { close(); pickFolder(); } }, dir ? 'عوض کردن پوشه' : 'انتخاب پوشه'));
        if (dir) {
          st.textContent = 'هر روز که برنامه رو باز کنی، خودش در پوشه‌ی «' + dir.name + '» پشتیبان می‌گیره. پشتیبان‌های قدیمی‌تر از ۳۰ روز پاک می‌شن.' + (folderState === 'perm' ? ' (منتظر اجازه‌ی مرورگر)' : '');
          acts.append(h('button', { class: 'btn sm sec', onclick: async () => { await IDB.del('kv', 'bkDir'); folderState = 'none'; close(); toast('پشتیبان پوشه خاموش شد'); } }, 'خاموش'));
        } else st.textContent = 'یه پوشه انتخاب کن (بهتره پوشه‌ی Google Drive یا OneDrive باشه). از اون به بعد هر روز خودش، بدون پرسیدن، پشتیبان رو اونجا ذخیره می‌کنه.';
      }).catch(() => { st.textContent = 'این مرورگر اجازه‌ی ذخیره نمی‌ده.'; });
    }

    const list = h('div', { class: 'card list' }, h('div', { class: 'empty', style: { padding: '12px' } }, '…'));
    b.append(h('h2', null, '🕘 نسخه‌های خودکار (۷ روز اخیر)'),
      h('div', { class: 'mut sm', style: { margin: '-4px 4px 8px' } }, 'هر روز اولین بار که برنامه رو باز می‌کنی، خودش یه نسخه نگه می‌داره. اگه چیزی رو اشتباهی پاک کردی، از اینجا برگرد.'), list);
    IDB.keys('snaps').then(async keys => {
      keys = keys.filter(k => isDayKey(k) || k === 'undo').sort((a, b) => a === 'undo' ? 1 : b === 'undo' ? -1 : b.localeCompare(a));
      list.innerHTML = '';
      if (!keys.length) { list.append(h('div', { class: 'empty', style: { padding: '12px' } }, 'هنوز نسخه‌ای نیست.')); return; }
      for (const k of keys) {
        const v = await IDB.get('snaps', k); if (!v) continue;
        list.append(h('div', { class: 'it', onclick: () => sheet('برگشت به ' + snapLabel(k) + '؟', (b2, close2) => {
          b2.append(h('div', { class: 'note', style: { cursor: 'default' } }, 'همه‌چیز به حال همون موقع برمی‌گرده. اگه پشیمون شدی، دکمه‌ی «برگردان» هست و حال فعلی هم به اسم «قبل از آخرین برگشت» توی همین لیست می‌مونه.'),
            h('button', { class: 'btn', onclick: () => { close2(); close(); restoreSnap(k); } }, 'برگرد به این نسخه'));
        }) }, h('div', { class: 'm' }, h('b', null, snapLabel(k)),
          h('div', { class: 'sub' }, 'ساعت ' + C.fa(new Date(v.at).toTimeString().slice(0, 5)) + '، ' + C.fa(v.n ? v.n.s : 0) + ' سناریو، ' + C.fa(v.n ? v.n.t : 0) + ' یادداشت و کار')),
          h('span', { class: 'chev' }, '‹')));
      }
    }).catch(() => { list.innerHTML = ''; list.append(h('div', { class: 'empty', style: { padding: '12px' } }, 'این مرورگر نسخه‌ی خودکار رو پشتیبانی نمی‌کنه.')); });
  });
}
function doRestore() {
  const inp = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
  inp.addEventListener('change', async () => {
    const f = inp.files[0]; inp.remove(); if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data !== 'object' || !(Array.isArray(data.scripts) || Array.isArray(data.clients))) throw new Error('bad');
      const nImg = await importImgs(data.imgData);
      const r = C.mergeBackup(S, data);
      save(); route();
      toast('بازگردانی شد: ' + C.fa(r.added) + ' سناریوی تازه، ' + C.fa(r.updated) + ' به‌روزشده' + (r.other ? '، ' + C.fa(r.other) + ' یادداشت و ایده' : '') + (nImg ? '، ' + C.fa(nImg) + ' عکس' : ''), null, null, 5000);
    } catch (e) { toast('این فایل، پشتیبان برنامه‌ی سناریو نیست یا خراب است.', null, null, 5000); }
  });
  document.body.append(inp); inp.click();
}

async function exportPdf() {
  commit();
  const s = cur;
  let withPics = false;
  sheet('خروجی PDF', async (b, close) => {
    if (s.imgs.length) await new Promise(res => {
      const box = h('div', null, h('div', { class: 'mut', style: { marginBottom: '10px' } }, 'این سناریو ' + C.fa(s.imgs.length) + ' عکس داره.'),
        h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => { withPics = true; box.remove(); res(); } }, 'PDF با عکس‌ها'), h('button', { class: 'btn sec', onclick: () => { box.remove(); res(); } }, 'بدون عکس')));
      b.append(box);
    });
    const msg = h('div', null, 'در حال ساخت صفحه‌ها…'), bar = h('i'), prog = h('div', { class: 'prog' }, bar);
    b.append(msg, prog);
    try {
      const bytes = await renderPdf(s, withPics, (i, n) => { bar.style.width = Math.round(i / n * 100) + '%'; msg.textContent = 'صفحه‌ی ' + C.fa(i) + ' از ' + C.fa(n); });
      const blob = new Blob([bytes], { type: 'application/pdf' });
      msg.textContent = 'آماده شد (' + C.fa((blob.size / 1024 / 1024).toFixed(1)) + ' مگابایت).';
      prog.remove();
      // ساخت PDF چند ثانیه طول می‌کشد؛ iOS اشتراک‌گذاری را فقط با یک لمس تازه اجازه می‌دهد
      b.append(h('div', { style: { height: '12px' } }), h('button', { class: 'btn', onclick: async () => { if (await shareFile(blob, fileName(s, 'pdf'))) close(); } }, 'ذخیره یا ارسال PDF'));
    } catch (e) { msg.textContent = 'ساخت PDF نشد: ' + (e && e.message || e); prog.remove(); }
  });
}
async function renderPdf(s, withPics, onProg) {
  try { await Promise.all([document.fonts.load('24px Vazirmatn'), document.fonts.load('bold 24px Vazirmatn')]); } catch (e) { /* با فونت سیستم */ }
  const g = C.GEOM, K = 2; // هر پوینت = ۲ پیکسل (حدود ۱۴۴ نقطه در اینچ)
  const cv = document.createElement('canvas'); cv.width = Math.round(g.W * K); cv.height = Math.round(g.H * K);
  const ctx = cv.getContext('2d');
  const font = (bold, pt) => (bold ? 'bold ' : '') + (pt * K) + 'px Vazirmatn, Tahoma, sans-serif';
  const measure = (t, bold) => { ctx.font = font(bold, g.fs); return ctx.measureText(t).width / K; };
  const beats = s.mode === 'beats';
  const { pages } = C.layout(beats ? C.beatsToBlocks(s) : s.blocks, measure);
  const total = pages.length + 1 + ((s.caption + s.tags + s.cover + s.coverStyle).trim() ? 1 : 0) + (withPics ? s.imgs.length : 0);
  const imgs = [];
  const blank = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#111'; ctx.direction = 'rtl'; ctx.textBaseline = 'alphabetic'; };
  const text = (t, x, y, align, bold, pt) => { ctx.font = font(bold, pt || g.fs); ctx.textAlign = align; ctx.fillText(t, x * K, y * K); };
  const grab = async () => {
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
    imgs.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: cv.width, h: cv.height });
    onProg(imgs.length, total);
    await new Promise(r => setTimeout(r, 0));
  };
  // صفحه‌ی عنوان
  blank();
  const c = getClient(s.clientId), cx = g.W / 2;
  let y = g.H * 0.36;
  const titleLines = C.wrap(s.title, g.W - 140, t => { ctx.font = font(true, 24); return ctx.measureText(t).width / K; });
  titleLines.forEach(l => { text(l, cx, y, 'center', true, 24); y += 38; });
  y += 6;
  if (c) { text(c.name, cx, y, 'center', false, 14); y += 26; }
  text(s.kind, cx, y, 'center', false, 12); y += 40;
  const author = S.settings.author || s.author;
  if (author) { text('نوشته‌ی', cx, y, 'center', false, 12); y += 22; text(author, cx, y, 'center', true, 14); y += 40; }
  const para = (t, max) => { C.wrap(t, g.W - 200, x => measure(x, false)).slice(0, max).forEach(l => { text(l, cx, y, 'center', false, 12); y += 21; }); y += 10; };
  ctx.fillStyle = '#444';
  if (!beats && s.logline.trim()) para(s.logline.trim(), 8);
  if (beats && C.totalSec(s.beats)) para('مدت: حدود ' + C.fmtSec(C.totalSec(s.beats)), 1);
  ctx.fillStyle = '#111';
  ctx.fillStyle = '#666';
  const tj = C.parseJ(C.todayJ());
  text(C.fa(tj.jd) + ' ' + C.MONTHS[tj.jm - 1] + ' ' + C.fa(tj.jy), g.left, g.H - g.bottom, 'left', false, 11);
  if (s.due) text('موعد: ' + C.fmtJ(s.due), g.W - g.right, g.H - g.bottom, 'right', false, 11);
  await grab();
  // صفحه‌های متن
  for (let p = 0; p < pages.length; p++) {
    blank();
    ctx.fillStyle = '#888';
    text(C.fa(p + 1) + '.', g.left, g.top - 30, 'left', false, 10);
    text(s.title, g.W - g.right, g.top - 30, 'right', false, 10);
    for (const ln of pages[p]) {
      const base = ln.y + g.lh * 0.72;
      if (ln.t === 'ost') { ctx.fillStyle = '#fbf3d5'; ctx.fillRect(ln.x * K, (ln.y + 1) * K, ln.w * K, (g.lh - 1) * K); }
      if (ln.t === 'scene') { ctx.fillStyle = '#efeaf8'; ctx.fillRect((ln.x - 4) * K, (ln.y + 1) * K, (ln.w + 8) * K, (g.lh - 1) * K); }
      ctx.fillStyle = '#111';
      const x = ln.align === 'right' ? ln.x + ln.w : ln.align === 'left' ? ln.x : ln.x + ln.w / 2;
      text(ln.text, x, base, ln.align, ln.bold);
      if (ln.num) { ctx.fillStyle = '#6d28d9'; text(C.fa(ln.num) + '.', g.W - g.right + 12, base, 'left', true); }
    }
    await grab();
  }
  // کپشن و هشتگ‌ها در صفحه‌ی آخر (برای فرستادن به مشتری جهت تأیید)
  const cst = C.coverStyle(s.coverStyle);
  const capText = [cst ? 'سبک کاور: ' + cst.name : '', s.cover.trim() ? 'کاور: ' + s.cover.trim() : '', s.caption.trim(), s.tags.trim()].filter(Boolean).join('\n\n');
  if (capText) {
    const capBlocks = capText.split('\n').map(x => ({ t: 'action', x }));
    const lines = [];
    capBlocks.forEach(bl => { const w = C.wrap(bl.x || ' ', g.W - g.right - g.left, t => measure(t, false)); lines.push(...(bl.x.trim() ? w : [''])); });
    const per = Math.floor((g.H - g.top - g.bottom) / g.lh) - 2;
    for (let i = 0; i < lines.length; i += per) {
      blank();
      ctx.fillStyle = '#6d28d9'; text('کاور و کپشن', g.W - g.right, g.top + g.lh * 0.72, 'right', true, 14);
      ctx.fillStyle = '#111';
      lines.slice(i, i + per).forEach((l, k) => text(l, g.W - g.right, g.top + (k + 2) * g.lh + g.lh * 0.72, 'right', false));
      await grab();
    }
  }
  // عکس‌های رفرنس: هر عکس یک صفحه با توضیحش
  if (withPics) for (let i = 0; i < s.imgs.length; i++) {
    const im = s.imgs[i], v = await IDB.get('imgs', im.id).catch(() => null); if (!v) continue;
    let bmp; try { bmp = await createImageBitmap(v.blob); } catch (e) { continue; }
    blank(); ctx.fillStyle = '#888';
    text('عکس ' + C.fa(i + 1) + ' از ' + C.fa(s.imgs.length), g.W - g.right, g.top - 30, 'right', false, 10);
    const capL = im.cap.trim() ? C.wrap(im.cap.trim(), g.W - g.left - g.right, x => measure(x, false)).slice(0, 6) : [];
    const bw = g.W - g.left - g.right, bh = g.H - g.top - g.bottom - capL.length * 21 - (capL.length ? 16 : 0);
    const k = Math.min(bw / bmp.width, bh / bmp.height), dw = bmp.width * k, dh = bmp.height * k, dx = g.left + (bw - dw) / 2;
    ctx.drawImage(bmp, dx * K, g.top * K, dw * K, dh * K);
    ctx.fillStyle = '#111'; let y = g.top + dh + 26;
    capL.forEach(l => { text(l, g.W / 2, y, 'center', false, 12); y += 21; });
    await grab();
  }
  return C.buildPdf(imgs, g.W, g.H);
}

/* ================= شروع ================= */
S = load();
showLock();
if (!localStorage.getItem(KEY)) save();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
document.addEventListener('visibilitychange', () => { if (document.hidden) commit(true); });
window.addEventListener('pagehide', () => commit(true));
route();
const onHome = () => !location.hash || location.hash === '#/';
async function autoBackups() {
  await dailySnap();
  const before = folderState, r = await folderBackup(false);
  if ((r === 'perm' || before !== folderState) && onHome() && !document.querySelector('#sheets .ov')) route();
}
autoBackups();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) autoBackups();
  else if (folderState === 'ok') folderBackup(false, true); // لپ‌تاپ: آخرین تغییرات هم در پوشه برود
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // نسخه‌ی تازه که نصب شد، یک بار صفحه را تازه کن تا گوشی نسخه‌ی جدید را نشان دهد
  const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
  const busy = () => document.querySelector('#sheets .ov, .tp') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') || (document.activeElement && document.activeElement.isContentEditable);
  const doReload = () => { if (reloaded) return; reloaded = true; commit(true); location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadCtl || reloaded) return;
    if (!busy()) { doReload(); return; }
    // وسط کار است: وقتی برنامه به پس‌زمینه رفت یا کار تمام شد، تازه کن
    document.addEventListener('visibilitychange', () => { if (document.hidden) doReload(); });
    const t = setInterval(() => { if (!busy()) { clearInterval(t); setTimeout(() => { if (!busy()) doReload(); }, 1500); } }, 3000);
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
