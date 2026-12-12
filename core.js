'use strict';
/* Screenplay — منطق خالص برنامه (بدون صفحه). در مرورگر window.Core و در node با require در دسترس است. */
(function (root) {
  const TYPES = [
    { t: 'scene', label: 'صحنه', ph: 'داخلی - مکان - زمان' },
    { t: 'action', label: 'توصیف', ph: 'آنچه دیده می‌شود…' },
    { t: 'char', label: 'شخصیت', ph: 'نام شخصیت' },
    { t: 'ost', label: 'متن تصویر', ph: 'متنی که روی ویدیو نوشته می‌شود' },
    { t: 'paren', label: 'حالت', ph: '(آرام)' },
    { t: 'dlg', label: 'دیالوگ', ph: 'دیالوگ…' },
    { t: 'trans', label: 'گذر', ph: 'کات به:' },
  ];
  const TYPE_SET = new Set(TYPES.map(x => x.t));

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const fa = n => String(n).replace(/\d/g, d => FA[d]);
  const toEnDigits = s => String(s).replace(/[۰-۹]/g, d => FA.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  const STATUS = [
    { k: 'idea', label: 'ایده' }, { k: 'write', label: 'در حال نوشتن' }, { k: 'review', label: 'منتظر تأیید' }, { k: 'ready', label: 'آماده‌ی ضبط' },
    { k: 'shot', label: 'ضبط شد' }, { k: 'done', label: 'منتشر شد' },
  ];
  const KINDS = ['ریلز', 'پست', 'استوری', 'یوتیوب', 'تبلیغ', 'سایر'];
  const COLORS = ['#0f766e', '#7c3aed', '#db2777', '#ea580c', '#2563eb', '#65a30d', '#0891b2', '#b45309'];
  function newClient(name, color) {
    const now = Date.now();
    return { id: uid(), name: name || 'مشتری تازه', handle: '', color: color || COLORS[0], notes: '', tags: '', brand: {}, brief: {}, quota: {}, created: now, updated: now };
  }
  /* ---------- سناریوی ساده: قلاب، بدنه، دعوت به اقدام ---------- */
  const PARTS = [
    { name: 'قلاب', role: 'hook', hint: '۳ ثانیه‌ی اول: جمله یا تصویری که بیننده رو نگه داره.' },
    { name: 'بدنه', role: 'body', hint: 'حرف اصلی: مشکل، راه‌حل، نتیجه.' },
    { name: 'دعوت به اقدام', role: 'cta', hint: 'آخر ویدیو: بیننده چی کار کنه؟ فقط یه درخواست.' },
  ];
  function newBeat(st) { st = st || {}; return { id: uid(), name: st.name || 'بخش تازه', role: st.role || '', hint: st.hint || '', text: '', shots: [] }; }
  const cleanShots = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object' && String(x.text || '').trim()).map(x => ({ id: String(x.id || uid()), text: String(x.text).trim(), done: !!x.done }));
  /* ---------- قالب‌های سناریو: [نام بخش، نقش، راهنما، متن] ---------- */
  const TEMPLATES = [
    { id: 't-ba', name: 'قبل و بعد', parts: [['قلاب', 'hook', 'نتیجه‌ی نهایی رو اول نشون بده: «باورت می‌شه این همونه؟»'], ['قبل', '', 'وضعیت اول و مشکل'], ['فرایند', '', 'چی کار کردیم، مرحله به مرحله'], ['بعد', '', 'نتیجه'], ['دعوت به اقدام', 'cta', 'بیننده چی کار کنه؟']] },
    { id: 't-3m', name: '۳ اشتباه رایج', parts: [['قلاب', 'hook', '«۳ اشتباهی که همه موقع … می‌کنن»'], ['اشتباه اول', '', 'اشتباه و راه درستش'], ['اشتباه دوم', '', ''], ['اشتباه سوم', '', ''], ['دعوت به اقدام', 'cta', '']] },
    { id: 't-pr', name: 'معرفی محصول یا خدمت', parts: [['قلاب', 'hook', 'مشکلی که این محصول حل می‌کنه'], ['معرفی', '', 'چیه و برای کیه'], ['مزیت‌ها', '', '۲ تا ۳ مزیت اصلی'], ['اعتمادسازی', '', 'نتیجه، نظر مشتری، مدرک'], ['دعوت به اقدام', 'cta', '']] },
    { id: 't-qa', name: 'پرسش و پاسخ', parts: [['قلاب', 'hook', 'سؤال رو مستقیم بپرس'], ['جواب کوتاه', '', ''], ['توضیح', '', 'چرا؟ با مثال'], ['دعوت به اقدام', 'cta', '']] },
    { id: 't-st', name: 'داستان مشتری', parts: [['قلاب', 'hook', 'جمله‌ی اول داستان'], ['مشکل', '', 'مشتری با چی اومد'], ['راه‌حل', '', 'چی کار کردیم'], ['نتیجه', '', 'حالا چطوره'], ['دعوت به اقدام', 'cta', '']] },
    { id: 't-story', name: '📖 داستانی', parts: [['قلاب', 'hook', 'از وسط ماجرا شروع کن: لحظه‌ی اوج یا جمله‌ای که کنجکاو کنه'], ['شخصیت و موقعیت', '', 'کیه، کجاست، چی می‌خواد؟ شبیه مخاطب باشه'], ['تضاد درونی', '', 'ظاهرش چی نشون می‌ده و توی دلش چی می‌گذره؟ با نگاه، سکوت یا رفتار نشونش بده، نه با «من ترسیدم»'], ['نقطه‌ی چرخش', '', 'اتفاق یا تصمیمی که مسیر رو عوض می‌کنه'], ['تحول', '', 'حالا چی فرق کرده؟ حس برد یا آرامش'], ['دعوت به اقدام', 'cta', 'پیام داستان + یه درخواست']] },
    { id: 't-mirror', name: '🪞 آینه‌ای', parts: [['قلاب آینه‌ای', 'hook', '«تو هم…؟» / «هیچ‌وقت حس کردی…؟»'], ['آینه', '', 'شخصیت یا موقعیت آشنا که دقیقاً شبیه مخاطبه'], ['احساس واقعی', '', 'شکست، سردرگمی، پشیمونی یا حسرتی که مخاطب شاید نتونه بگه'], ['لباس جدید', '', 'راه‌حل تو: چی عوض می‌شه؟'], ['دعوت به اقدام', 'cta', '']] },
    { id: 't-decoy', name: '🎯 طعمه‌ی داستانی', parts: [['قلاب', 'hook', 'اشتباه یه مشتری: «اول رفت سراغ نسخه‌ی ارزون‌تر…»'], ['انتخاب اشتباه', '', 'چی شد و چه مشکلاتی پیش اومد'], ['برگشت', '', 'برگشت و انتخاب درست رو کرد'], ['«کاش از اول…»', '', 'جمله‌ی خود مشتری'], ['دعوت به اقدام', 'cta', 'گریز از پشیمانی: «بعداً نگی ای کاش…»']] },
    { id: 't-rev', name: '🔁 ما این رو نداریم', parts: [['قلاب', 'hook', 'اعتراف غیرمنتظره: «ما فقط ۳ خدمت داریم.»'], ['چرا عمداً', '', 'چی رو آگاهانه کنار گذاشتیم و چرا'], ['ارزش جایگزین', '', 'به‌جاش چی می‌دیم که ارزشمندتره'], ['اثبات', '', 'نتیجه، مدرک، نظر مشتری'], ['دعوت به اقدام', 'cta', '']] },
    { id: 't-twist', name: '🤖 انحراف خلاقانه', parts: [['شروع کلیشه‌ای', 'hook', 'طوری شروع کن که انگار یه محتوای تکراریه'], ['چرخش', '', 'یهو مسیر عوض می‌شه و غافلگیر می‌کنی'], ['محتوای اصلی', '', ''], ['اعتراف شوخ', '', '«آره، الان باید یه جمله‌ی کلیشه‌ای بگم که نگهت دارم…»'], ['دعوت معکوس', 'cta', 'به‌جای «فالو کن»: «این محتوا برای همه نیست…» یا دلیل واقعی تعامل']] },
    { id: 't-meta', name: '❓ سؤال استعاری', parts: [['قلاب', 'hook', 'یه سؤال ساده از یه تجربه‌ی آشنا: «شنا بلدی؟»'], ['سخت‌ترش کن', '', 'چند موقعیت سخت‌تر پشت هم: «با دست‌های بسته؟ وسط طوفان؟»'], ['چرخش', '', '«این سؤال‌ها رو پرسیدم که برسم به…»'], ['نکته‌ی اصلی', '', 'حرف اصلی و راه‌حل، با فایده‌ها'], ['جمع‌بندی', 'cta', 'برگرد به همون استعاره‌ی اول']] },
    { id: 't-dr', name: '👤 معرفی پزشک یا متخصص', parts: [['قلاب', 'hook', 'مشکلی که این آدم حل می‌کنه، از زبان مخاطب'], ['معرفی', '', 'نام، تخصص، سابقه'], ['چرا این کار؟', '', 'داستان کوتاه یا انگیزه‌ش؛ آدم پشت عنوان'], ['یه نکته‌ی تخصصی', '', 'یه توصیه‌ی کاربردی که همین امروز به درد بخوره'], ['اعتماد', '', 'دانشگاه، دوره‌ها، نتیجه‌ها'], ['دعوت به اقدام', 'cta', 'نوبت یا مشاوره']] },
    { id: 't-guer', name: '🦍 اجرای گوریلا', parts: [['قلاب', 'hook', 'لحظه‌ی غافلگیری رو اول نشون بده'], ['صحنه‌ی عادی', '', 'یه جای معمولی، آدم‌های معمولی'], ['اتفاق غیرمنتظره', '', 'ایده‌ی ارزون و خلاقانه‌ت'], ['واکنش مردم', '', 'چهره‌ها از نزدیک، عکس و استوری گرفتنشون'], ['معرفی برند', '', 'کی پشت این بود و چرا'], ['دعوت به اقدام', 'cta', '']] },
  ];
  const beatsFromParts = parts => parts.map(([name, role, hint, text]) => Object.assign(newBeat({ name, role, hint }), { text: text || '' }));
  function cleanTemplate(t) {
    t = t && typeof t === 'object' ? t : {};
    const parts = (Array.isArray(t.parts) ? t.parts : []).filter(Array.isArray).map(p => [0, 1, 2, 3].map(i => String(p[i] == null ? '' : p[i])));
    return { id: String(t.id || uid()), name: String(t.name || 'قالب من').trim() || 'قالب من', parts, updated: +t.updated || Date.now() };
  }
  const simpleBeats = () => PARTS.map(newBeat);
  function newScript(title, clientId, mode) {
    const now = Date.now(), film = mode === 'film';
    return { id: uid(), clientId: clientId || '', personId: '', title: title || 'سناریوی بی‌نام', status: 'idea', kind: 'ریلز', due: '',
      author: '', contact: '', logline: '', goal: '', cover: '', coverStyle: '', notes: '', caption: '', tags: '', feedback: '', checklist: [], mirror: {}, imgs: [], stats: {}, created: now, updated: now,
      mode: film ? 'film' : 'beats', beats: film ? [] : simpleBeats(), blocks: [{ t: 'scene', x: '' }] };
  }
  const beatHas = b => !!b.text.trim();
  function cleanBeats(bs) {
    return (Array.isArray(bs) ? bs : []).filter(b => b && typeof b === 'object').map(b => {
      const o = newBeat();
      for (const k of ['id', 'name', 'role', 'hint']) if (b[k] != null) o[k] = String(b[k]);
      o.id = o.id || uid();
      // نسخه‌ی قبلی سه خانه‌ی جدا داشت؛ در یک متن جمع می‌شوند
      o.shots = cleanShots(b.shots);
      if (typeof b.text === 'string') o.text = b.text;
      else o.text = [b.visual && 'تصویر: ' + b.visual, b.voice, b.ost && 'متن روی صفحه: ' + b.ost].filter(x => x && String(x).trim()).join('\n');
      return o;
    });
  }
  /* زمان خواندن: فارسیِ محاوره حدود ۲.۳ کلمه در ثانیه */
  const voiceSec = t => { const w = String(t || '').trim() ? String(t).trim().split(/\s+/).length : 0; return w ? Math.max(1, Math.round(w / 2.3)) : 0; };
  const totalSec = bs => bs.reduce((a, b) => a + voiceSec(b.text), 0);
  function fmtSec(n) {
    if (!n) return '۰ ثانیه';
    if (n < 60) return fa(n) + ' ثانیه';
    const m = Math.floor(n / 60), r = n % 60;
    return fa(m) + ' دقیقه' + (r ? ' و ' + fa(r) + ' ثانیه' : '');
  }
  const hasContent = s => s.mode === 'beats' ? s.beats.some(beatHas) : s.blocks.some(b => b.x.trim());
  /* بخش‌ها به شکل خط‌های فیلم‌نامه، برای صفحه‌بندی PDF */
  function beatsToBlocks(s) {
    const out = [];
    for (const b of s.beats) {
      out.push({ t: 'scene', x: b.name });
      const paras = b.text.split('\n').map(x => x.trim()).filter(Boolean);
      if (paras.length) paras.forEach(x => out.push({ t: 'action', x })); else out.push({ t: 'action', x: '—' });
    }
    return out;
  }
  const SEED = ['ویرا', 'زیگورات', 'دکتر مهسا صالحی', 'کلینیک ناروین'];
  function newState() {
    return { v: 1, clients: SEED.map((n, i) => newClient(n, COLORS[i])), scripts: [], notes: [], ideas: [], todos: [], myNotes: [], settings: { fs: 17 } };
  }
  function cleanBlocks(bs) {
    const out = (Array.isArray(bs) ? bs : []).filter(b => b && typeof b === 'object')
      .map(b => ({ t: TYPE_SET.has(b.t) ? b.t : 'action', x: String(b.x == null ? '' : b.x).replace(/\r?\n/g, ' ') }));
    return out.length ? out : [{ t: 'scene', x: '' }];
  }
  function cleanScript(s) {
    const src = s && typeof s === 'object' ? s : {};
    const o = Object.assign(newScript(), src);
    for (const k of ['clientId', 'personId', 'title', 'kind', 'due', 'author', 'contact', 'logline', 'goal', 'cover', 'coverStyle', 'notes', 'caption', 'tags', 'feedback']) o[k] = String(o[k] == null ? '' : o[k]);
    o.checklist = (Array.isArray(src.checklist) ? src.checklist : []).filter(x => x && typeof x === 'object' && String(x.text || '').trim())
      .map(x => ({ id: String(x.id || uid()), text: String(x.text).trim(), done: !!x.done, ...(typeof x.coverCheck === 'string' && { coverCheck: x.coverCheck }) }));
    syncCoverChecks(o);
    if (!o.title.trim()) o.title = 'سناریوی بی‌نام';
    if (!STATUS.some(x => x.k === o.status)) o.status = 'idea';
    o.id = String(o.id || uid()); o.created = +o.created || Date.now(); o.updated = +o.updated || o.created;
    o.blocks = cleanBlocks(o.blocks);
    o.beats = cleanBeats(src.beats);
    o.imgs = cleanImgs(src.imgs);
    o.stats = cleanStats(src.stats);
    o.archived = !!src.archived;
    const mi = src.mirror && typeof src.mirror === 'object' ? src.mirror : {};
    o.mirror = {}; MIRROR.forEach((q, i) => { if (mi[i + 1] in MIRROR_V) o.mirror[i + 1] = mi[i + 1]; });
    delete o.template;
    // سناریوهای قدیمی: اگر فیلم‌نامه‌شان متن دارد همان می‌ماند، وگرنه سه‌بخشی می‌شوند
    if (src.mode !== 'film' && src.mode !== 'beats') o.mode = o.blocks.some(b => b.x.trim()) ? 'film' : 'beats';
    // بخش‌های خالیِ قالب‌های قبلی جایشان را به قلاب، بدنه، دعوت به اقدام می‌دهند
    if (!o.beats.some(beatHas)) o.beats = simpleBeats();
    return o;
  }
  /* ---------- مدل‌های متن کاور ---------- */
  // «…» جای خالی است؛ با لمس، متن در کادر کاور می‌نشیند و جای خالی انتخاب می‌شود
  const COVER_TEXT = [
    { name: 'سؤالی', tpl: '… درد داره؟' },
    { name: 'عددی', tpl: '۳ اشتباه بعد از …' },
    { name: 'هشدار', tpl: 'این کار رو با … نکن' },
    { name: 'افسانه یا واقعیت', tpl: '… واقعاً …؟ ❌' },
    { name: 'قبل و بعد', tpl: '… ماه بعد از …' },
    { name: 'صدا زدن مخاطب', tpl: 'اگه … داری…' },
    { name: 'مقایسه', tpl: '… یا …؟' },
    { name: 'نتیجه‌ی ملموس', tpl: '… ساعت، بدون …' },
    { name: 'پشت صحنه', tpl: 'پشت صحنه‌ی …' },
    { name: 'حرف بیمار', tpl: '«فکر نمی‌کردم انقدر …»' },
    { name: 'دکتر جواب می‌ده', tpl: 'دکتر … جواب می‌ده: …؟' },
    { name: 'غیرمنتظره', tpl: '… اشتباهه!' },
    { name: 'راهنما', tpl: 'چطور بفهمی … لازم داری؟' },
    { name: 'هزینه', tpl: 'چرا قیمت … این‌قدر فرق داره؟' },
    { name: 'سری', tpl: '… | قسمت …' },
  ];
  /* ---------- سبک‌های کاور (ترتیب = جای تصویر در cover-styles.webp، ۸ ستون) ---------- */
  const COVER_GROUPS = [
    { k: 'lay', name: 'چیدمان متن' }, { k: 'pro', name: 'سبک‌های قوی‌تر' }, { k: 'face', name: 'با چهره‌ی دکتر یا مدل' },
    { k: 'ba', name: 'قبل و بعد' }, { k: 'ba2', name: 'قبل و بعد پیشرفته' },
  ];
  // shot: چه عکسی برای این کاور سر فیلم‌برداری لازم است
  const COVER_STYLES = [
    ['lay', 'title', 'تیتر بزرگ وسط', 'دو خط درشت + زیرتیتر کوچک؛ ساده‌ترین و همه‌کاره', ''],
    ['lay', 'highlight', 'کلمه‌ی هایلایت', 'یک کلمه با رنگ برند', 'یک فریم ساده با فضای خالی وسط کادر'],
    ['lay', 'bignum', 'عدد بزرگ', 'عدد غول‌پیکر + متن کوچک؛ برای مدل عددی', ''],
    ['lay', 'split', 'دوتکه‌ی بالا و پایین', 'دو تصویر بالا و پایین با برچسب و نوار وسط', 'دو عکس هم‌اندازه برای بالا و پایین'],
    ['lay', 'docside', 'چهره‌ی دکتر + متن', 'عکس یک طرف، تیتر طرف دیگر، اسم پایین', 'دکتر یک طرف کادر، طرف دیگر خالی برای متن'],
    ['lay', 'bubble', 'حباب سؤال', 'متن داخل حبابی شبیه کامنت یا دایرکت', 'اسکرین‌شات کامنت یا سؤال واقعی (با اجازه)'],
    ['lay', 'series', 'برچسب سری', 'نوار ثابت گوشه + تیتر؛ برای محتوای پیوسته', 'فریم با فضای خالی پایین کادر برای تیتر'],
    ['lay', 'bar', 'نوار پایین', 'تصویر تمام‌صفحه + نوار رنگی تیتر', 'عکس تمام‌قد یا نمای باز با پایین خلوت'],
    ['pro', 'behind', 'متن پشت سوژه', 'کلمه‌ی درشت پشت سر دکتر؛ حس مجله‌ای (حذف پس‌زمینه در CapCut یا Canva)', 'دکتر وسط کادر، بالای سرش خالی، پس‌زمینه‌ی ساده'],
    ['pro', 'native', 'نیتیو (شبیه ریلز معمولی)', 'فریم واقعی + متن با کادر سفید مثل متن خود اینستاگرام؛ شبیه تبلیغ نیست', 'یک فریم طبیعی از خود ویدیو'],
    ['pro', 'annotate', 'حاشیه‌نویسی دستی', 'دایره و فلش قرمز روی یک نقطه؛ کنجکاوی «کجا؟ چرا؟»', 'عکس نزدیک از همان نقطه‌ای که درباره‌ش حرف می‌زنی'],
    ['pro', 'emotion', 'چهره با حس', 'تعجب، اخم یا خنده + یک جمله‌ی کوتاه', 'دکتر با حالت اغراق‌شده (تعجب، «نه!»، خنده)'],
    ['pro', 'notes', 'یادداشت گوشی', 'شبیه اسکرین‌شات نوت شخصی؛ زیاد ذخیره می‌شود', ''],
    ['pro', 'editorial', 'ادیتوریال (مجله‌ای)', 'نازک و ضخیم، رنگ کم، فضای خالی زیاد؛ برای کلینیک لوکس', ''],
    ['pro', 'object', 'شیء قهرمان', 'یک شیء از نزدیک وسط کادر + یک ادعای کوتاه', 'شیء (دندان، ابزار، محصول) از نزدیک با نور خوب و پس‌زمینه‌ی تیره یا ساده'],
    ['pro', 'dodont', 'غلط / درست', 'دو نیمه‌ی قرمز و سبز با سؤال وسط؛ کامنت‌گیر', 'دو عکس: روش غلط و روش درست'],
    ['face', 'look', 'نگاه به سمت متن', 'چهره یک طرف و نگاهش به سمت متن؛ چشم بیننده دنبالش می‌رود', 'دکتر یک طرف کادر، نگاه به سمت خالیِ کادر'],
    ['face', 'point', 'اشاره به متن', 'دکتر با دست به تیتر اشاره می‌کند', 'دکتر با انگشت به بالا یا کنار کادر اشاره کند'],
    ['face', 'sticker', 'دوربُر سفید (استیکری)', 'چهره جدا شده با خط سفید روی رنگ برند', 'دکتر جلوی دیوار ساده (برای حذف پس‌زمینه)'],
    ['face', 'sign', 'تابلو یا شیء در دست', 'متن روی کاغذ یا تابلو در دست دکتر', 'دکتر کاغذ یا تابلوی سفید جلوی سینه بگیرد'],
    ['face', 'closeup', 'کلوزآپ صورت', 'صورت نزدیک و بزرگ، متن در نوار بالا', 'کلوزآپ صورت با حس، بالای سر کمی جا'],
    ['face', 'halfface', 'نیمه‌نیمه روی صورت', 'نیمی از صورت قبل، نیمی بعد؛ پوست و زیبایی', 'عکس روبه‌روی صاف، قبل و بعد با همان قاب'],
    ['face', 'talk', 'دکتر و بیمار (گفتگو)', 'دو نفر روبه‌روی هم با حباب گفتگو', 'دکتر و بیمار روبه‌روی هم، هر دو در کادر'],
    ['face', 'react', 'واکنش + استیکر', 'حس اغراق‌شده با ایموجی بزرگ؛ برای موضوع داغ، کم استفاده شود', 'دکتر با واکنش تعجب یا شوک'],
    ['ba', 'side', 'کنار هم با فلش', 'قبل سمت راست، فلش به چپ', 'قبل و بعد روبه‌رو با همان قاب'],
    ['ba', 'slider', 'اسلایدر', 'یک صورت با خط و دستگیره‌ی وسط؛ «بکش و ببین»', 'قبل و بعد روبه‌روی صاف، دقیقاً هم‌تراز'],
    ['ba', 'timeline', 'تایم‌لاین', 'سه یا چهار مرحله زیر هم با تاریخ', 'عکس هر مرحله با همان قاب و نور (شروع، وسط، پایان)'],
    ['ba', 'polaroid', 'پولاروید', 'دو عکس چاپی کج با چسب؛ حس واقعی', 'قبل و بعد نزدیک از ناحیه‌ی درمان'],
    ['ba', 'stack', 'نزدیک بالا و پایین', 'فقط ناحیه‌ی درمان، خیلی نزدیک؛ دندان، لب، بینی', 'کلوزآپ ناحیه‌ی درمان، قبل و بعد با همان فاصله'],
    ['ba', 'hidden', 'بعدِ پنهان', '«بعد» تار با علامت سؤال؛ نتیجه آخر ویدیو', 'قبل و بعد؛ «بعد» در کاور تار می‌شود'],
    ['ba', 'pip', 'تصویر در تصویر', '«بعد» تمام‌صفحه و «قبل» در قاب کوچک گوشه', 'بعد با کیفیت بالا + قبل با همان قاب'],
    ['ba', 'loupe', 'ذره‌بین', 'دو دایره‌ی بزرگ‌نمایی؛ برای تغییرهای ریز پوست', 'ماکرو از یک نقطه‌ی پوست، قبل و بعد'],
    ['ba2', 'oldphoto', 'عکس قدیمی در دست', 'بیمار امروز، عکس چاپی قبل را کنار صورتش گرفته؛ باورپذیرترین', 'عکس «قبل» را چاپ کن؛ بیمار کنار صورتش بگیرد'],
    ['ba2', 'angles', 'چند زاویه', 'روبه‌رو، ۴۵ درجه و نیم‌رخ در دو ردیف؛ برای جراحی‌ها', 'سه زاویه (روبه‌رو، ۴۵ درجه، نیم‌رخ)، قبل و بعد'],
    ['ba2', 'guess', 'کدوم قبله؟', 'دو عکس بدون برچسب؛ بیننده حدس می‌زند و کامنت می‌گذارد', 'قبل و بعد با همان قاب، بدون برچسب'],
    ['ba2', 'mirror', 'واکنش جلوی آینه', 'حس بیمار در لحظه‌ی دیدن نتیجه + قبلِ کوچک در گوشه', 'لحظه‌ی اول دیدن نتیجه در آینه را ضبط کن (با اجازه)'],
    ['ba2', 'diagonal', 'برش اریب', 'خط مورب به رنگ برند؛ پویا و متمایز', 'قبل و بعد روبه‌روی صاف، دقیقاً هم‌تراز'],
    ['ba2', 'measure', 'اندازه‌گیری روی عکس', 'خط راهنما، زاویه یا عدد روی تصویر؛ حس تخصص', 'قبل و بعد با زاویه‌ی دقیقاً یکسان (برای خط‌کشی)'],
    ['ba2', 'window', 'پنجره‌ی دایره‌ای', '«بعد» در کل کادر و پنجره‌ی گرد «قبل» روی همان نقطه', 'قبل و بعد روبه‌روی صاف، دقیقاً هم‌تراز'],
    ['ba2', 'film', 'نوار فیلم', 'چهار فریم با شماره‌ی روز؛ روند تدریجی', 'عکس در ۴ زمان (مثلاً روز ۱، ۳۰، ۶۰، ۹۰) با همان قاب'],
  ].map(([g, id, name, tip, shot], i) => ({ g, id, name, tip, shot, i }));
  const coverStyle = id => COVER_STYLES.find(x => x.id === id) || null;
  const isBA = st => st.g === 'ba' || st.g === 'ba2' || st.id === 'halfface';
  const BA_CHECKS = [
    ['lighting', 'قبل و بعد: همان نور و همان دیوار پشت'],
    ['camera', 'قبل و بعد: همان فاصله و زاویه‌ی دوربین'],
    ['pose', 'قبل و بعد: همان حالت صورت و لباس'],
    ['filters', 'قبل و بعد: بدون آرایش و فیلتر'],
    ['timeline', 'قبل و بعد: تاریخ عکس‌ها، فاصله‌ی زمانی یا تعداد جلسات ثبت شود'],
  ];
  const FACE_IDS = ['docside', 'behind', 'emotion'];
  function syncCoverChecks(s) {
    const st = coverStyle(s.coverStyle);
    const pending = s.checklist.slice();
    const checks = [];
    if (st) {
      const photoLabel = isBA(st) ? '📸 عکس قبل و بعد' : '📸 عکس کاور';
      const photo = ' (' + st.name + ')';
      const legacyPhoto = '📸 عکس کاور' + photo + (st.shot ? ': ' + st.shot : '');
      const shot = st.shot || 'در صورت نیاز به عکس، یک قاب ساده با فضای خالی برای تیتر بگیر';
      checks.push(['photo:' + st.id, photoLabel + photo + ': ' + shot, legacyPhoto]);
      if (st.g === 'face' || FACE_IDS.includes(st.id)) {
        checks.push(['face', 'کاور: جای خالی برای متن بذار؛ متن روی چشم و دهان نیفته']);
      }
      if (isBA(st)) checks.push(...BA_CHECKS);
      if (isBA(st) || st.id === 'talk') checks.push(['consent', 'رضایت کتبی بیمار برای انتشار عکس']);
    }
    // تیک موارد مشترک و مواردی که قبلاً با دکمه اضافه شده‌اند حفظ می‌شود.
    const automatic = checks.map(([coverCheck, text, legacy]) => {
      let index = pending.findIndex(x => x.coverCheck === coverCheck);
      if (index < 0) index = pending.findIndex(x => !x.coverCheck && (x.text === text || x.text === legacy));
      const item = index < 0 ? { id: uid(), done: false } : pending.splice(index, 1)[0];
      return { ...item, text, coverCheck };
    });
    s.checklist = automatic.concat(pending.filter(x => !x.coverCheck));
  }
  /* ---------- پرونده‌ی برند هر مشتری ---------- */
  const BRAND = [
    { k: 'tone', label: 'لحن و شخصیت برند', ph: 'مثلاً: صمیمی ولی حرفه‌ای، «شما» نه «تو»، شوخی کم' },
    { k: 'audience', label: 'مخاطب', ph: 'مثلاً: خانم‌های ۲۵ تا ۴۵ سال، دنبال مراقبت پوست' },
    { k: 'dos', label: 'بایدها', ph: 'مثلاً: اسم دکتر همیشه کامل، آخر ویدیو آیدی پیج' },
    { k: 'donts', label: 'نبایدها و کلمه‌های ممنوع', ph: 'مثلاً: قیمت نگو، کلمه‌ی «ارزان» ممنوع' },
    { k: 'look', label: 'رنگ‌ها، فونت و ظاهر', ph: 'مثلاً: سفید و طلایی، لوگو گوشه‌ی پایین' },
    { k: 'info', label: 'اطلاعات ثابت (برای کپشن)', ph: 'آدرس، شماره‌ی تماس، سایت، ساعت کاری…' },
  ];
  /* ---------- چک‌لیست آینه: ۱۶ سؤال کیفیت سناریو [سؤال، توضیح، بخش مربوط] ---------- */
  const MIRROR = [
    ['آیا محصولت مشکل واقعی مخاطب رو نشونه گرفته؟', 'یا فقط داری چیزی می‌فروشی که خودت فکر می‌کنی لازمه؟', 'hook'],
    ['آیا حس و حال مخاطب رو قبل از استفاده از محصولت نشون دادی؟', 'مثلاً گیجی، سردرگمی، استرس، خستگی، تنهایی…', 'hook'],
    ['آیا تغییری که بعد از محصولت توی زندگی یا حال مخاطب ایجاد می‌شه رو به‌وضوح نشون دادی؟', '', 'body'],
    ['آیا شخصیت مخاطب توی سناریو حضور داره یا فقط داری براش حرف می‌زنی؟', '', 'body'],
    ['آیا سناریو طوریه که انگار مخاطب داره خودش رو توی اون موقعیت تصور می‌کنه؟', '', 'body'],
    ['آیا روایت، به‌جای تعریف ویژگی محصول، یه وضعیت یا داستان ملموس ساخته؟', 'یعنی اول حس ساختی، بعد از محصول حرف زدی', 'body'],
    ['آیا مخاطب حس می‌کنه این برند باهوشه و نیازش رو قبل از خودش فهمیده؟', '', 'body'],
    ['آیا تصویر نهایی حس برد، آرامش یا اطمینان می‌سازه؟', 'یا صرفاً یه پایان خنثی داره؟', 'cta'],
    ['آیا مخاطب تصور درستی از «هزینه‌ی واقعی نداشتن محصولت» داره؟', 'براش روشن شده که نخریدن ضرر بزرگ‌تری داره؟', 'body'],
    ['آیا تفاوت قبل و بعد از محصولت درک‌پذیره؟', 'مثلاً با مقایسه‌ی تصویری، یا حس و حال متفاوت در دو صحنه', 'body'],
    ['آیا مخاطب می‌دونه چرا باید «الان» بخره، نه بعداً؟', '', 'cta'],
    ['آیا داستان پشت برندت گفته شده؟', 'حتی در حد یه جمله یا فلش‌بک کوتاه', 'body'],
    ['آیا مخاطب حس می‌کنه شبیه خودش داره حرف می‌زنه؟', 'نه رسمی و تبلیغاتی؛ انسانی و خودمونی', ''],
    ['آیا محصولت حس «برد» به مخاطب می‌ده؟', 'برد در زمان، هزینه، تصمیم‌گیری، عزت‌نفس، جایگاه اجتماعی و…', 'cta'],
    ['آیا از شک مشتری به نفع سناریو استفاده شده؟', 'مثلاً با قبل و بعد، جواب مستقیم به تردید، نشون دادن مقایسه', 'body'],
    ['آیا از اتفاقات روز یا ترندها استفاده شده؟', 'چالش‌های فصل، دغدغه‌های اقتصادی، مسائل اجتماعی، سبک زندگی روز', ''],
  ];
  const MIRROR_V = { y: 1, h: 0.5, n: 0 };
  function mirrorScore(sc) {
    const m = (sc && sc.mirror) || {}; let score = 0, answered = 0;
    MIRROR.forEach((q, i) => { const v = m[i + 1]; if (v in MIRROR_V) { answered++; score += MIRROR_V[v]; } });
    return { score, answered, total: MIRROR.length };
  }
  /* ---------- بریف: سؤال‌های اول همکاری با هر مشتری ---------- */
  const BRIEF = [
    'لطفاً شرکت/سازمان خود را معرفی کنید و درباره‌ی خدمات و محصولاتی که ارائه می‌کنید، توضیحاتی ارائه بدهید. (منابع موجود، دفتر کار، نیروی انسانی و…)',
    'در راستای این همکاری مجموعه‌ی شما دقیقاً به چه هدفی می‌خواهد برسد؟ و انتظاراتش چیست؟',
    'مخاطب محصولات/خدمات شما «دقیقاً» چه کسانی هستند؟ طبقه‌ی فرهنگی، اقتصادی و اجتماعی آن‌ها چگونه است؟',
    'تا به حال از چه ابزارهایی برای تبلیغات و بازاریابی شرکت/سازمانتان استفاده کرده‌اید؟',
    'نقاط قوت و نقاط ضعفتان دقیقاً چه چیزی است؟',
    'مهم‌ترین رقبای مجموعه‌ی شما در حوزه‌ی فعالیت خود را معرفی کنید.',
    'امتیاز اصلی (مزیت رقابتی) خود را نسبت به رقبا در چه می‌دانید؟',
    'لحن و صدای مجموعه‌ی شما «دقیقاً» به چه صورت است؟ (صمیمانه، دوستانه، جدی، محاوره‌ای)',
    'چه مدت زمانی را برای انجام این پروژه در نظر گرفته‌اید؟',
    'اگر نمونه‌ای از فرایند تولید محتوا، تبلیغات، تیزر معرفی محصول یا برند و سایر بخش‌ها در زمینه‌های مختلف نظرتان را جلب کرده، برای ما بفرستید. (لینک)',
    'مجری خاصی برای جلوی دوربین آمدن در نظر دارید؟',
    'محدودیت خاصی برای اجرای پروژه دارید؟',
    'مشتریان شما بیشتر در کدام بخش از محصولات و خدماتتان اعلام رضایت می‌کنند؟',
    'مشتریان شما بیشتر در کدام بخش از محصولات و خدماتتان اعلام عدم رضایت می‌کنند؟',
    'نقاط پنهانی که مشتریان هنگام خرید یا استفاده از محصول به آن توجهی ندارند، دقیقاً چیست؟',
    'سؤالات متداول و پرتکرار، مسائل و دغدغه‌های اساسی که مشتریان قبل از خرید، در حین خرید و بعد از خرید با آن‌ها مواجه هستند، دقیقاً چیست؟ (از ۱ تا ۱۰۰ مورد)',
    'محصولات پرفروش و پرطرفدار شما کدام‌اند؟',
  ];
  const briefCount = c => BRIEF.filter((q, i) => ((c.brief || {})[i + 1] || '').trim()).length;
  function briefQuestions(name) {
    return ['سؤال‌های بریف' + (name ? ' — ' + name : ''), 'لطفاً جواب هر سؤال رو زیر شماره‌ی همون سؤال بنویسید.', '']
      .concat(BRIEF.map((q, i) => fa(i + 1) + '. ' + q + '\n')).join('\n').trim();
  }
  function briefText(c) {
    return ['بریف ' + c.name, ''].concat(BRIEF.map((q, i) => fa(i + 1) + '. ' + q + '\n' + (((c.brief || {})[i + 1] || '').trim() || '—') + '\n')).join('\n').trim();
  }
  /* جواب‌های چسبانده‌شده: هر خطی که با شماره شروع شود، جواب همان سؤال است؛ متن سؤال اگر تکرار شده باشد حذف می‌شود */
  function parseBrief(text) {
    const out = {}; let n = 0, buf = [], inner = 0;
    const flush = () => {
      if (!n) return;
      let L = buf.slice();
      const q = BRIEF[n - 1].replace(/\s+/g, ' ');
      const head = q.slice(0, 18);
      if (L.length && L[0].replace(/\s+/g, ' ').trim().startsWith(head)) {
        const first = L[0];
        const k = Math.max(first.lastIndexOf('؟'), first.lastIndexOf('?'), first.lastIndexOf(')'));
        const rest = k >= 0 && k < first.length - 1 && first.length > q.length * 0.6 ? first.slice(k + 1) : '';
        L = [rest].concat(L.slice(1));
      }
      const a = L.join('\n').replace(/^\s*(جواب|پاسخ)\s*[:：]\s*/, '').trim();
      if (a && a !== '—' && a !== '-') out[n] = (out[n] ? out[n] + '\n' : '') + a;
    };
    for (const line of String(text || '').split('\n')) {
      const m = /^\s*(?:سؤال|سوال)?\s*([0-9۰-۹٠-٩]{1,2})\s*[.)\-–:٫،]\s*(.*)$/.exec(line);
      const k = m ? +toEnDigits(m[1]) : 0;
      // فهرست شماره‌دار داخل یک جواب (مثلاً سؤال‌های پرتکرار) جواب بعدی حساب نمی‌شود
      if (k > n && k <= BRIEF.length && (!inner || k !== inner + 1) && !out[k]) { flush(); n = k; buf = [m[2]]; inner = 0; }
      else if (n) { buf.push(line); if (k) inner = k; }
    }
    flush();
    return out;
  }
  /* ---------- افراد هر مشتری (مثلاً پزشک‌های یک کلینیک) ---------- */
  const PERSON = [
    { k: 'role', label: 'تخصص یا سمت', ph: 'مثلاً: متخصص پوست و مو' },
    { k: 'uni', label: 'دانشگاه و مدرک', ph: 'مثلاً: دکترای پزشکی دانشگاه تهران، تخصص از شهید بهشتی' },
    { k: 'years', label: 'سابقه‌ی کار', ph: 'مثلاً: ۱۲ سال' },
    { k: 'courses', label: 'دوره‌ها و گواهی‌ها', ph: 'هر دوره یک خط' },
    { k: 'services', label: 'خدمات و کارهای اصلی', ph: 'مثلاً: لیزر، بوتاکس، فیلر' },
    { k: 'info', label: 'اطلاعات دیگر', ph: 'شخصیت جلوی دوربین، روزهای حضور، پیج شخصی، منبع اطلاعات (مثلاً سایت کلینیک)…' },
  ];
  function newPerson(clientId, name) { const now = Date.now(); const o = { id: uid(), clientId: clientId || '', name: name || '', imgs: [], created: now, updated: now }; for (const f of PERSON) o[f.k] = ''; return o; }
  function cleanPerson(n) {
    const src = n && typeof n === 'object' ? n : {};
    const o = newPerson();
    o.id = String(src.id || uid()); o.clientId = String(src.clientId || ''); o.name = String(src.name == null ? '' : src.name).trim();
    for (const f of PERSON) o[f.k] = String(src[f.k] == null ? '' : src[f.k]);
    o.imgs = cleanImgs(src.imgs); o.created = +src.created || Date.now(); o.updated = +src.updated || o.created;
    return o;
  }
  /* فهرست افراد از متن: هر نفر یک بند (با خط خالی جدا)؛ خط اول نام، بقیه «برچسب: مقدار» */
  const PERSON_KEYS = [['role', /^(تخصص|سمت|رشته)/], ['uni', /^(دانشگاه|تحصیلات|مدرک)/], ['years', /^(سابقه)/], ['courses', /^(دوره|گواهی)/], ['services', /^(خدمات|کارها)/], ['info', /^(اطلاعات|توضیح)/]];
  function parsePeople(text) {
    const out = [];
    for (const block of String(text || '').split(/\n\s*\n/)) {
      const L = block.split('\n').map(x => x.trim()).filter(Boolean);
      if (!L.length) continue;
      const name = L[0].replace(/^[0-9۰-۹]+\s*[.)\-]\s*/, '').replace(/^نام\s*[:：]\s*/, '').trim();
      if (!name || name.length > 60) continue;
      const p = { name }; for (const f of PERSON) p[f.k] = '';
      let last = 'info';
      for (const line of L.slice(1)) {
        const m = /^([^:：]{1,30})[:：]\s*(.*)$/.exec(line);
        const key = m && (PERSON_KEYS.find(([, re]) => re.test(m[1].trim())) || [])[0];
        if (key) { last = key; p[key] = (p[key] ? p[key] + '\n' : '') + m[2].trim(); }
        else if (m) { last = 'info'; p.info = (p.info ? p.info + '\n' : '') + m[1].trim() + ': ' + m[2].trim(); }
        else p[last] = (p[last] ? p[last] + '\n' : '') + line;
      }
      out.push(p);
    }
    return out;
  }
  const hasBrand = c => !!c && BRAND.some(f => (c.brand[f.k] || '').trim());
  /* ---------- سهمیه‌ی ماهانه: محتوای هر ماه بر اساس موعد (بی‌موعدها: ماه ساخته شدن) ---------- */
  const monthOf = (sc, now) => (sc.due || todayJ(sc.created)).slice(0, 7);
  function quotaStatus(st, c, ym, now) {
    ym = ym || todayJ(now).slice(0, 7);
    return KINDS.filter(k => c.quota[k] > 0).map(k => {
      const list = st.scripts.filter(x => x.clientId === c.id && x.kind === k && monthOf(x) === ym);
      const done = list.filter(x => x.status === 'shot' || x.status === 'done').length;
      return { kind: k, target: c.quota[k], done, total: list.length };
    });
  }
  function cleanClient(c) {
    const o = Object.assign(newClient(), c && typeof c === 'object' ? c : {});
    for (const k of ['name', 'handle', 'color', 'notes', 'tags']) o[k] = String(o[k] == null ? '' : o[k]);
    const b = o.brand && typeof o.brand === 'object' ? o.brand : {};
    o.brand = {}; for (const f of BRAND) o.brand[f.k] = String(b[f.k] == null ? '' : b[f.k]);
    const q = o.quota && typeof o.quota === 'object' ? o.quota : {};
    const br = o.brief && typeof o.brief === 'object' ? o.brief : {};
    o.brief = {}; BRIEF.forEach((q, i) => { const v = String(br[i + 1] == null ? '' : br[i + 1]); if (v.trim()) o.brief[i + 1] = v; });
    o.quota = {}; for (const k of KINDS) { const n = Math.floor(+toEnDigits(q[k] == null ? 0 : q[k])); if (n > 0) o.quota[k] = Math.min(n, 999); }
    if (!o.name.trim()) o.name = 'بی‌نام';
    o.id = String(o.id || uid()); o.created = +o.created || Date.now(); o.updated = +o.updated || o.created;
    return o;
  }
  /* ---------- یادداشت‌های هر مشتری؛ هر یادداشت جدا ذخیره می‌شود ---------- */
  /* عکس‌ها: فقط شناسه و توضیح اینجا؛ خود عکس در IndexedDB */
  const cleanImgs = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object' && x.id).map(x => ({ id: String(x.id), cap: String(x.cap == null ? '' : x.cap) }));
  const hasBody = n => !!(n.text.trim() || n.imgs.length);
  const allImgIds = st => [].concat(st.scripts || [], st.notes || [], st.ideas || [], st.myNotes || [], st.people || []).flatMap(x => x.imgs || []).map(x => x.id);
  function newNote(clientId, text) { const now = Date.now(); return { id: uid(), clientId: clientId || '', text: text || '', imgs: [], created: now, updated: now }; }
  function cleanNote(n) {
    const o = Object.assign(newNote(), n && typeof n === 'object' ? n : {});
    o.id = String(o.id || uid()); o.clientId = String(o.clientId || ''); o.personId = String(o.personId || ''); o.text = String(o.text == null ? '' : o.text); o.done = !!o.done; o.imgs = cleanImgs(o.imgs);
    o.created = +o.created || Date.now(); o.updated = +o.updated || o.created;
    return o;
  }
  /* ---------- صندوق ایده: ایده‌های بی‌مشتری ---------- */
  function newIdea(text) { const now = Date.now(); return { id: uid(), text: text || '', imgs: [], created: now, updated: now }; }
  function cleanIdea(n) {
    const o = Object.assign(newIdea(), n && typeof n === 'object' ? n : {});
    o.id = String(o.id || uid()); o.text = String(o.text == null ? '' : o.text); o.done = !!o.done; o.imgs = cleanImgs(o.imgs);
    o.created = +o.created || Date.now(); o.updated = +o.updated || o.created;
    return o;
  }
  /* ---------- آمار بعد از انتشار ---------- */
  const STATS = [{ k: 'views', label: 'بازدید' }, { k: 'likes', label: 'لایک' }, { k: 'comments', label: 'کامنت' }, { k: 'saves', label: 'سیو' }, { k: 'shares', label: 'اشتراک' }, { k: 'follows', label: 'فالوور تازه' }];
  function cleanStats(x) {
    const o = {}; x = x && typeof x === 'object' ? x : {};
    for (const f of STATS) { const n = Math.floor(+toEnDigits(String(x[f.k] == null ? '' : x[f.k]).replace(/[,،٬\s]/g, ''))); if (n > 0) o[f.k] = n; }
    if (Object.keys(o).length) o.at = +x.at || Date.now();
    return o;
  }
  const hasStats = sc => !!(sc.stats && sc.stats.views);
  /* درصد تعامل: (لایک + کامنت + سیو + اشتراک) ÷ بازدید */
  const engagement = st => st && st.views ? ((st.likes || 0) + (st.comments || 0) + (st.saves || 0) + (st.shares || 0)) / st.views * 100 : 0;
  const pct = n => fa((+n || 0).toFixed(1)).replace('.', '٫') + '٪';
  function fmtNum(n) {
    n = +n || 0;
    if (n >= 1e6) return fa((n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace(/\.0$/, '')).replace('.', '٫') + ' میلیون';
    if (n >= 1e4) return fa((n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '')).replace('.', '٫') + ' هزار';
    return fa(n);
  }
  /* ---------- بانک قلاب و دعوت به اقدام ---------- */
  function newBank(kind, text, clientId) { const now = Date.now(); return { id: uid(), kind: kind === 'cta' ? 'cta' : 'hook', text: text || '', clientId: clientId || '', uses: 0, created: now, updated: now }; }
  function cleanBank(n) {
    const src = n && typeof n === 'object' ? n : {};
    const o = Object.assign(newBank(src.kind), src);
    o.kind = o.kind === 'cta' ? 'cta' : 'hook'; o.id = String(o.id || uid()); o.text = String(o.text == null ? '' : o.text).trim();
    o.clientId = String(o.clientId || ''); o.tag = String(o.tag || '').trim(); o.uses = Math.max(0, +o.uses || 0);
    o.created = +o.created || Date.now(); o.updated = +o.updated || o.created;
    return o;
  }
  const BANK_SEED = [
    ['hook', 'اگه [مشکل] داری، این ویدیو رو تا آخر ببین.'], ['hook', '۳ اشتباهی که همه موقع [موضوع] می‌کنن…'],
    ['hook', 'این کار رو هیچ‌وقت با [چیز] نکن!'], ['hook', 'قبل و بعد رو ببین…'], ['hook', 'سؤالی که هر روز ازمون می‌پرسن: [سؤال]'],
    ['hook', 'تا حالا فکر کردی چرا [موضوع]؟'], ['hook', 'یه راز درباره‌ی [موضوع] که کسی بهت نمی‌گه…'],
    ['cta', 'برای مشاوره‌ی رایگان به دایرکت پیام بده.'], ['cta', 'این ویدیو رو برای کسی که لازمش داره بفرست.'],
    ['cta', 'سیوش کن که بعداً یادت بمونه.'], ['cta', 'نظرت چیه؟ توی کامنت بنویس.'], ['cta', 'برای نوبت، لینک توی بیو.'],
  ];
  /* نمونه‌های آماده‌ی برچسب‌دار، از تکنیک‌های محتوا */
  const BANK_LIB = [
    ['hook', 'تو هم هزینه کردی، محتوا ساختی، ولی هنوز فروشی اتفاق نیفتاده؟', 'آینه‌ای'],
    ['hook', 'هیچ‌وقت حس کردی همه دارن رشد می‌کنن… جز تو؟', 'آینه‌ای'],
    ['hook', 'اگه صبح‌ها جلوی آینه به [مشکل] نگاه می‌کنی و کلافه می‌شی، این ویدیو مال توئه.', 'آینه‌ای'],
    ['hook', 'تو هم فکر می‌کردی [باور غلط]؟ منم همین‌طور، تا اینکه…', 'آینه‌ای'],
    ['hook', 'ممکنه تا آخر همین هفته [ضرر ملموس] رو از دست بدی.', 'غفلت از احتمال'],
    ['hook', 'یه اشتباه کوچیک که می‌تونه [نتیجه‌ی بد] رو برات رقم بزنه.', 'غفلت از احتمال'],
    ['hook', 'هفته‌ی پیش یه خانم اومد پیشمون و گفت: «[جمله‌ی مشتری]»', 'تسهیل اجتماعی'],
    ['hook', 'این [محصول] رو این ماه بیشتر از هر چیزی خریدن؛ دلیلش جالبه.', 'تسهیل اجتماعی'],
    ['hook', 'اول رفت سراغ نسخه‌ی ارزون‌تر… بعد برگشت.', 'طعمه'],
    ['hook', 'سه تا گزینه داری؛ یکیش فقط برای اینه که اون یکی رو انتخاب کنی.', 'طعمه'],
    ['hook', 'ما فقط [عدد] خدمت داریم. عمداً.', 'برندسازی معکوس'],
    ['hook', 'اینجا [چیز رایج] پیدا نمی‌کنی، و این بهترین خبر برای توئه.', 'برندسازی معکوس'],
    ['hook', 'الان باید یه جمله‌ی خفن بگم که نگهت دارم… خب، گفتم.', 'آگاه به الگوریتم'],
    ['hook', 'سلام، من الگوریتمم. اگه این ویدیو رو تا آخر ببینی، یه چیزی بهت می‌گم.', 'آگاه به الگوریتم'],
    ['hook', 'این یه ویدیوی معمولی درباره‌ی [موضوع] نیست… یا شاید هست؟', 'انحراف خلاقانه'],
    ['hook', 'شنا بلدی؟ با دست‌های بسته چی؟', 'سؤال استعاری'],
    ['hook', 'اگه همین امروز [کار ساده] رو انجام بدی، فردا [نتیجه‌ی کوچیک] رو می‌بینی.', 'تأخیر لذت'],
    ['hook', 'ظاهرش آروم بود، ولی توی دلش…', 'داستانی'],
    ['cta', 'بعداً نگی ای کاش اون یکی رو گرفته بودم؛ همین الان به دایرکت پیام بده.', 'طعمه'],
    ['cta', 'همین امروز امتحانش کن؛ فردا نتیجه‌ش رو بهم بگو.', 'تأخیر لذت'],
    ['cta', 'هر کامنتت یعنی این پست به کسایی می‌رسه که دقیقاً مثل تو دنبال همچین چیزی‌ان.', 'آگاه به الگوریتم'],
    ['cta', 'اینجا باید بگم لایک و فالو کنین، ولی خب شما خودتون استاد الگوریتمید 😏', 'آگاه به الگوریتم'],
    ['cta', 'این محتوا برای همه نیست. اگه مال تو بود، می‌دونی چی کار کنی.', 'دعوت معکوس'],
    ['cta', 'احتمالاً بعد از این دیگه منو نبینی… مگه اینکه بخوای.', 'دعوت معکوس'],
    ['cta', 'اگه خودت رو توی این ویدیو دیدی، برای یه مشاوره‌ی کوتاه پیام بده.', 'آینه‌ای'],
    ['cta', 'برای کسی که همیشه می‌گه «[جمله‌ی آشنا]» بفرستش.', 'آینه‌ای'],
    ['cta', 'ظرفیت این ماه [عدد] نفره؛ برای رزرو، لینک توی بیو.', 'فوریت'],
  ];
  const seedBank = () => BANK_SEED.map(x => [x[0], x[1], '']).concat(BANK_LIB).map(([k, t, tag], i) => Object.assign(newBank(k, t, ''), { tag: tag || '', created: Date.now() - i }));
  /* دعوت به اقدامِ فقط «لایک/کامنت/فالو/سیو» بدون دلیل */
  function clicheCta(t) {
    const x = String(t || '').trim(); if (!x || x.length > 90) return false;
    const rest = x.replace(/لایک|کامنت|فالو|سیو|شیر|ذخیره|اشتراک|بذارید|بزنید|کنید|کنین|کن|بزن|یادتون|نره|فراموش|نکنید|و|،|!|\.|\s|👇|❤️|🙏/g, '');
    return /لایک|فالو|کامنت/.test(x) && rest.length < 6 && !/چون|تا |که /.test(x);
  }
  /* نمونه‌هایی از کتابخانه که هنوز در بانک نیستند */
  const missingLib = bank => BANK_LIB.filter(([k, t]) => !bank.some(x => x.text === t));
  /* ---------- یادداشت شخصی: کارهای روزمره‌ی خودم و یادداشت‌های خودم (جدا از مشتری‌ها) ---------- */
  function newTodo(text, due) { const now = Date.now(); return { id: uid(), text: text || '', due: due || '', done: false, doneAt: 0, created: now, updated: now }; }
  function cleanTodo(n) {
    const o = Object.assign(newTodo(), n && typeof n === 'object' ? n : {});
    o.id = String(o.id || uid()); o.text = String(o.text == null ? '' : o.text).trim(); o.done = !!o.done;
    o.due = parseJ(String(o.due || '')) ? String(o.due) : '';
    o.created = +o.created || Date.now(); o.updated = +o.updated || o.created; o.doneAt = o.done ? (+o.doneAt || o.updated) : 0;
    return o;
  }
  /* هدف‌های هر مشتری: مثل کار، با شناسه‌ی مشتری */
  function newGoal(clientId, text, due) { return Object.assign(newTodo(text, due), { clientId: clientId || '' }); }
  function cleanGoal(n) { const o = cleanTodo(n); o.clientId = String((n && n.clientId) || ''); return o; }
  /* کارها دسته‌بندی می‌شوند: عقب افتاده، امروز، فردا، بعداً، هر وقت شد، انجام شده */
  function todoGroups(list, now) {
    const g = { late: [], today: [], tomorrow: [], later: [], any: [], done: [] };
    for (const t of list) {
      if (t.done) { g.done.push(t); continue; }
      const d = daysUntil(t.due, now);
      if (d == null) g.any.push(t); else if (d < 0) g.late.push(t); else if (d === 0) g.today.push(t); else if (d === 1) g.tomorrow.push(t); else g.later.push(t);
    }
    const byDue = (a, b) => a.due.localeCompare(b.due) || a.created - b.created;
    g.late.sort(byDue); g.later.sort(byDue);
    for (const k of ['today', 'tomorrow', 'any']) g[k].sort((a, b) => a.created - b.created);
    g.done.sort((a, b) => b.doneAt - a.doneAt);
    return g;
  }
  /* ایده → سناریو: خط اول عنوان، بقیه‌ی خط‌ها در «بدنه» */
  function scriptFromIdea(text, clientId) {
    const lines = text.trim().split('\n'), first = lines[0].trim();
    const s = newScript(first.length > 60 ? first.slice(0, 60).replace(/\s+\S*$/, '') + '…' : first, clientId);
    s.status = 'idea';
    const rest = (first.length > 60 ? [first] : []).concat(lines.slice(1)).join('\n').trim();
    if (rest) s.beats[1].text = rest;
    return s;
  }
  function migrate(st) {
    const fresh = !(st && typeof st === 'object');
    const s = Object.assign(fresh ? newState() : { v: 1, clients: [], scripts: [], notes: [], settings: {} }, fresh ? {} : st);
    s.clients = (Array.isArray(s.clients) ? s.clients : []).map(cleanClient);
    s.scripts = (Array.isArray(s.scripts) ? s.scripts : []).map(cleanScript);
    s.notes = (Array.isArray(s.notes) ? s.notes : []).map(cleanNote).filter(hasBody);
    s.ideas = (Array.isArray(s.ideas) ? s.ideas : []).map(cleanIdea).filter(hasBody);
    s.todos = (Array.isArray(s.todos) ? s.todos : []).map(cleanTodo).filter(n => n.text);
    s.myNotes = (Array.isArray(s.myNotes) ? s.myNotes : []).map(cleanIdea).filter(hasBody);
    s.people = (Array.isArray(s.people) ? s.people : []).map(cleanPerson).filter(n => n.name);
    s.goals = (Array.isArray(s.goals) ? s.goals : []).map(cleanGoal).filter(n => n.text);
    s.templates = (Array.isArray(s.templates) ? s.templates : []).map(cleanTemplate).filter(t => t.parts.length);
    s.bank = Array.isArray(s.bank) ? s.bank.map(cleanBank).filter(n => n.text) : seedBank();
    // یادداشتِ تکیِ نسخه‌ی قبل (داخل ویرایش مشتری) اولین یادداشت جدای او می‌شود
    for (const c of s.clients) {
      if (!c.notes.trim()) continue;
      const id = 'n-' + c.id;
      if (!s.notes.some(n => n.id === id)) s.notes.push({ id, clientId: c.id, text: c.notes.trim(), created: c.updated, updated: c.updated });
      c.notes = '';
    }
    const ids = new Set(s.clients.map(c => c.id));
    for (const sc of s.scripts) if (sc.clientId && !ids.has(sc.clientId)) sc.clientId = '';
    s.notes = s.notes.filter(n => ids.has(n.clientId));
    s.goals = s.goals.filter(n => ids.has(n.clientId));
    s.people = s.people.filter(n => ids.has(n.clientId));
    const pc = new Map(s.people.map(p => [p.id, p.clientId]));
    for (const x of s.scripts.concat(s.notes)) if (x.personId && pc.get(x.personId) !== x.clientId) x.personId = '';
    s.settings = Object.assign({ fs: 17 }, s.settings || {});
    s.v = 1;
    return s;
  }
  /* ادغام فایل پشتیبان با داده‌های فعلی: هر سناریو با id یکسان، نسخه‌ی تازه‌تر می‌ماند. */
  const isBackup = d => !!d && typeof d === 'object' && !Array.isArray(d) && (Array.isArray(d.scripts) || Array.isArray(d.clients));
  function mergeBackup(st, data) {
    if (!isBackup(data)) throw new Error('not a backup');
    const m = migrate(data);
    let added = 0, updated = 0, other = 0;
    // مشتری‌های پیش‌فرضِ دست‌نخورده‌ی نصب تازه (هم‌نام، بدون سناریو و یادداشت) جایشان را به نسخه‌ی پشتیبان می‌دهند
    const used = id => st.scripts.some(x => x.clientId === id) || st.notes.some(x => x.clientId === id);
    for (const c of m.clients) {
      let i = st.clients.findIndex(x => x.id === c.id);
      if (i < 0) { const j = st.clients.findIndex(x => x.name === c.name && !used(x.id)); if (j >= 0) { st.clients[j] = c; continue; } }
      if (i < 0) st.clients.push(c); else if (c.updated > st.clients[i].updated) st.clients[i] = c;
    }
    const mergeList = (list, inc) => {
      for (const n of inc) {
        const i = list.findIndex(x => x.id === n.id);
        if (i < 0) { list.push(n); other++; } else if (n.updated > list[i].updated) { list[i] = n; other++; }
      }
    };
    mergeList(st.ideas, m.ideas);
    mergeList(st.notes, m.notes);
    mergeList(st.todos, m.todos);
    mergeList(st.myNotes, m.myNotes);
    mergeList(st.goals, m.goals);
    mergeList(st.people, m.people);
    if (Array.isArray(data.bank)) mergeList(st.bank, m.bank);
    mergeList(st.templates, m.templates);
    for (const s of m.scripts) {
      const i = st.scripts.findIndex(x => x.id === s.id);
      if (i < 0) { st.scripts.push(s); added++; } else if (s.updated > st.scripts[i].updated) { st.scripts[i] = s; updated++; }
    }
    // تنظیماتی که هنوز خالی‌اند از پشتیبان پر می‌شوند
    const ds = data.settings && typeof data.settings === 'object' ? data.settings : {};
    for (const k of ['author', 'tpSpeed', 'tpSize', 'fs', 'lastBackup']) if (ds[k] != null && (st.settings[k] == null || st.settings[k] === '')) st.settings[k] = ds[k];
    return { added, updated, other };
  }

  /* ---------- رفتار کلید Enter ---------- */
  // بعد از هر نوع خط، خط بعدی چه باشد
  const NEXT = { scene: 'action', action: 'action', char: 'dlg', paren: 'dlg', dlg: 'char', trans: 'scene', ost: 'action' };
  const nextType = t => NEXT[t] || 'action';
  // Enter روی خط خالی: نوع همان خط عوض می‌شود (خط تازه ساخته نمی‌شود)
  const emptyEnterType = t => (t === 'action' ? 'char' : 'action');

  const SCENE_RE = /^\s*(داخلی|خارجی|داخلی\s*\/\s*خارجی|INT|EXT|INT\.?\/EXT|I\/E)[\s.\-–—:]/i;
  const TRANS_RE = /^\s*(کات|برش|دیزالو|فید|بلک|CUT|DISSOLVE|FADE|SMASH|MATCH)[^]*[:：.]\s*$/i;
  /* هنگام تمام شدن یک خط توصیف، اگر شبیه سرصحنه یا گذر بود نوعش را درست کن */
  function detectType(t, x) {
    if (t !== 'action') return t;
    if (SCENE_RE.test(x)) return 'scene';
    if (TRANS_RE.test(x) && x.length < 30) return 'trans';
    return t;
  }
  /* عوض کردن نوع خط؛ پرانتز برای «حالت» خودکار اضافه/حذف می‌شود */
  function convertText(from, to, x) {
    let s = x;
    if (from === 'paren' && to !== 'paren') s = s.replace(/^\s*\(\s*/, '').replace(/\s*\)\s*$/, '');
    if (to === 'paren' && from !== 'paren') { s = s.trim(); s = '(' + s.replace(/^\(/, '').replace(/\)$/, '') + ')'; }
    return s;
  }

  /* ---------- تحلیل سناریو ---------- */
  function scenes(blocks) {
    const out = []; let n = 0;
    blocks.forEach((b, i) => {
      if (b.t !== 'scene') return;
      n++;
      let first = '';
      for (let j = i + 1; j < blocks.length && blocks[j].t !== 'scene'; j++) if (blocks[j].x.trim()) { first = blocks[j].x.trim(); break; }
      out.push({ i, n, text: b.x.trim(), first });
    });
    return out;
  }
  const normName = s => s.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  function characters(blocks) {
    const m = new Map();
    blocks.forEach((b, i) => {
      if (b.t !== 'char') return;
      const name = normName(b.x); if (!name) return;
      const c = m.get(name) || { name, count: 0, first: i, scenes: new Set() };
      c.count++; m.set(name, c);
    });
    let sc = 0;
    blocks.forEach(b => { if (b.t === 'scene') sc++; else if (b.t === 'char') { const c = m.get(normName(b.x)); if (c) c.scenes.add(sc); } });
    return [...m.values()].map(c => ({ name: c.name, count: c.count, scenes: c.scenes.size, first: c.first }))
      .sort((a, b) => b.count - a.count || a.first - b.first);
  }
  function renameCharacter(blocks, from, to) {
    let n = 0; const t = to.trim(); if (!t) return 0;
    for (const b of blocks) if (b.t === 'char' && normName(b.x) === from) { b.x = b.x.replace(from, t); n++; }
    return n;
  }
  const words = s => (s.trim() ? s.trim().split(/\s+/).length : 0);
  function stats(blocks) {
    let w = 0, dlg = 0, sc = 0;
    for (const b of blocks) { w += words(b.x); if (b.t === 'dlg') dlg++; if (b.t === 'scene') sc++; }
    return { words: w, dialogues: dlg, scenes: sc, characters: characters(blocks).length };
  }

  /* ---------- پیشنهادها (دکمه‌های بالای صفحه‌کلید) ---------- */
  const SC_PREFIX = ['داخلی', 'خارجی', 'داخلی/خارجی'];
  const SC_TIME = ['روز', 'شب', 'صبح', 'عصر', 'غروب', 'سحر', 'ادامه', 'لحظاتی بعد'];
  const TRANS = ['کات به:', 'برش به:', 'دیزالو به:', 'فید این:', 'فید اوت.', 'بلک.'];
  const splitScene = x => x.split(/\s*[-–—]\s*/);
  function suggest(blocks, i, t, x) {
    const q = x.trim();
    const uniq = (arr) => [...new Set(arr)];
    if (t === 'scene') {
      const parts = splitScene(x);
      const hasDash = /[-–—]/.test(x);
      if (!hasDash) {
        return SC_PREFIX.filter(p => !q || (p.startsWith(q) && p !== q)).concat(q && SC_PREFIX.includes(q) ? [q] : [])
          .map(p => ({ label: p, value: p + ' - ' }));
      }
      const locs = uniq(blocks.filter((b, j) => j !== i && b.t === 'scene').map(b => splitScene(b.x)[1] || '').map(s => s.trim()).filter(Boolean));
      if (parts.length === 2) {
        const pre = parts[0].trim(), typed = parts[1].trim();
        return locs.filter(l => !typed || (l.startsWith(typed) && l !== typed)).slice(0, 8).map(l => ({ label: l, value: pre + ' - ' + l + ' - ' }));
      }
      if (parts.length >= 3) {
        const head = parts.slice(0, -1).join(' - '), typed = parts[parts.length - 1].trim();
        return SC_TIME.filter(tm => !typed || (tm.startsWith(typed) && tm !== typed)).map(tm => ({ label: tm, value: head + ' - ' + tm }));
      }
      return [];
    }
    if (t === 'char') {
      const all = characters(blocks.filter((b, j) => j !== i));
      if (!q) {
        // دو نفری که آخر حرف زدند (برای رفت‌وبرگشت گفتگو) اول بیایند
        const recent = [];
        for (let j = i - 1; j >= 0 && recent.length < 2; j--) {
          if (blocks[j].t === 'scene') break;
          if (blocks[j].t === 'char') { const n = normName(blocks[j].x); if (n && !recent.includes(n)) recent.push(n); }
        }
        const order = recent.length === 2 ? [recent[1], recent[0]] : recent;
        return uniq(order.concat(all.map(c => c.name))).slice(0, 10).map(n => ({ label: n, value: n }));
      }
      return all.filter(c => c.name.startsWith(q) && c.name !== q).slice(0, 10).map(c => ({ label: c.name, value: c.name }));
    }
    if (t === 'trans') return TRANS.filter(s => !q || (s.startsWith(q) && s !== q)).map(s => ({ label: s, value: s }));
    return [];
  }

  /* ---------- خروجی متنی ---------- */
  function appendCover(L, s) {
    const st = coverStyle(s.coverStyle);
    const cover = s.cover.trim();
    if (cover || st) L.push('', '— کاور —' + (st ? ' (' + st.name + ')' : ''));
    if (cover) L.push(cover);
  }
  function beatsText(s) {
    const L = [s.title];
    s.beats.forEach(b => { L.push('', '— ' + b.name + ' —', b.text.trim() || '…'); });
    appendCover(L, s);
    if (s.caption.trim()) L.push('', '— کپشن —', s.caption.trim());
    if (s.tags.trim()) L.push('', s.tags.trim());
    return L.join('\n') + '\n';
  }
  function toText(s) {
    if (s.mode === 'beats') return beatsText(s);
    const L = [s.title];
    if (s.author) L.push('نوشته‌ی ' + s.author);
    if (s.logline) L.push('', s.logline);
    L.push('', '');
    let n = 0, prev = null;
    for (const b of s.blocks) {
      const x = b.x.trim(); if (!x) continue;
      const gap = !(b.t === 'dlg' || b.t === 'paren') || !prev;
      if (gap && prev) L.push('');
      if (b.t === 'scene') { n++; L.push(fa(n) + '. ' + x); }
      else if (b.t === 'char') L.push('\t\t' + x);
      else if (b.t === 'paren') L.push('\t\t' + x);
      else if (b.t === 'dlg') L.push('\t' + x);
      else if (b.t === 'trans') L.push('\t\t\t' + x);
      else if (b.t === 'ost') L.push('[متن روی تصویر: ' + x + ']');
      else L.push(x);
      prev = b.t;
    }
    appendCover(L, s);
    if (s.caption.trim()) L.push('', '', '— کپشن —', s.caption.trim());
    if (s.tags.trim()) L.push('', s.tags.trim());
    return L.join('\n') + '\n';
  }

  /* ---------- صفحه‌بندی برای PDF ---------- */
  // همه‌ی اندازه‌ها به پوینت (۷۲ در هر اینچ). کاغذ A4، راست‌به‌چپ؛ «start» سمت راست است.
  const GEOM = {
    W: 595.28, H: 841.89, top: 64, bottom: 64, right: 86, left: 58, fs: 12, lh: 21,
    col: { // فاصله از راست و چپ ستون متن
      scene: [0, 0], action: [0, 0], char: [0, 0], paren: [125, 125], dlg: [80, 80], trans: [0, 0], ost: [40, 40],
    },
    align: { scene: 'right', action: 'right', char: 'center', paren: 'center', dlg: 'right', trans: 'left', ost: 'center' },
    bold: { scene: true, char: true, trans: true, ost: true },
    before: { scene: 2, action: 1, char: 1, paren: 0, dlg: 0, trans: 1, ost: 1 },
  };
  function wrap(text, width, measure) {
    const out = [];
    for (const para of String(text).split('\n')) {
      const ws = para.split(/\s+/).filter(Boolean);
      if (!ws.length) { out.push(''); continue; }
      let line = '';
      for (let w of ws) {
        // کلمه‌ای که به تنهایی از ستون بلندتر است، شکسته می‌شود
        while (measure(w) > width && w.length > 1) {
          let k = w.length - 1;
          while (k > 1 && measure(w.slice(0, k)) > width) k--;
          if (line) { out.push(line); line = ''; }
          out.push(w.slice(0, k)); w = w.slice(k);
        }
        const tryL = line ? line + ' ' + w : w;
        if (!line || measure(tryL) <= width) line = tryL; else { out.push(line); line = w; }
      }
      if (line) out.push(line);
    }
    return out;
  }
  /* measure(text, bold) → عرض به پوینت. خروجی: صفحه‌ها، هر صفحه آرایه‌ای از خط‌ها {text, x, w, align, bold, y, num} */
  function layout(blocks, measure, g) {
    g = g || GEOM;
    const cw = g.W - g.right - g.left;
    const perPage = Math.floor((g.H - g.top - g.bottom) / g.lh);
    const items = [];
    let n = 0;
    for (const b of blocks) {
      let x = b.x.trim(); if (!x) continue;
      if (b.t === 'ost') x = '«' + x + '»';
      const [r, l] = g.col[b.t], w = cw - r - l, bold = !!g.bold[b.t];
      const lines = wrap(x, w, s => measure(s, bold));
      const it = { t: b.t, lines, before: g.before[b.t], x: g.left + l, w, align: g.align[b.t], bold };
      if (b.t === 'scene') it.num = ++n;
      items.push(it);
    }
    const pages = [[]];
    let row = 0;
    const page = () => pages[pages.length - 1];
    const newPage = () => { pages.push([]); row = 0; };
    const put = (it, line, k) => {
      page().push({ t: it.t, text: line, x: it.x, w: it.w, align: it.align, bold: it.bold, y: g.top + row * g.lh, num: k === 0 ? it.num : undefined });
      row++;
    };
    for (let i = 0; i < items.length; i++) {
      const it = items[i], nx = items[i + 1];
      const gap = row === 0 ? 0 : it.before;
      // سرصحنه، نام شخصیت و حالت نباید ته صفحه تنها بمانند
      const keep = (it.t === 'scene' || it.t === 'char' || it.t === 'paren') && nx ? Math.min(2, nx.lines.length) : 0;
      const need = gap + it.lines.length + keep;
      if (row + need <= perPage) { row += gap; it.lines.forEach((ln, k) => put(it, ln, k)); continue; }
      const room = perPage - row - gap;
      const splittable = (it.t === 'action' || it.t === 'dlg') && it.lines.length >= 4 && room >= 2 && it.lines.length - room >= 2;
      if (splittable) {
        row += gap;
        it.lines.slice(0, room).forEach((ln, k) => put(it, ln, k));
        newPage();
        it.lines.slice(room).forEach((ln, k) => put(it, ln, k + room));
        continue;
      }
      if (row > 0) newPage();
      it.lines.forEach((ln, k) => { if (row >= perPage) newPage(); put(it, ln, k); });
    }
    if (!page().length && pages.length > 1) pages.pop();
    return { pages, perPage };
  }

  /* ---------- ساخت فایل PDF از تصویرهای JPEG صفحه‌ها ---------- */
  function buildPdf(imgs, ptW, ptH) {
    const enc = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
    const chunks = []; let len = 0; const offs = [];
    const push = a => { if (typeof a === 'string') a = enc(a); chunks.push(a); len += a.length; };
    const obj = (id, body) => { offs[id] = len; push(id + ' 0 obj\n'); body(); push('\nendobj\n'); };
    const W = ptW.toFixed(2), H = ptH.toFixed(2);
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const n = imgs.length, pageId = i => 3 + i * 3;
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push('<< /Type /Pages /Count ' + n + ' /Kids [' + imgs.map((_, i) => pageId(i) + ' 0 R').join(' ') + '] >>'));
    imgs.forEach((im, i) => {
      const p = pageId(i);
      obj(p, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /I' + i + ' ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>'));
      const cs = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /I' + i + ' Do Q';
      obj(p + 1, () => { push('<< /Length ' + cs.length + ' >>\nstream\n'); push(cs); push('\nendstream'); });
      obj(p + 2, () => {
        push('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.jpeg.length + ' >>\nstream\n');
        push(im.jpeg); push('\nendstream');
      });
    });
    const total = 3 + n * 3, xref = len;
    let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    const out = new Uint8Array(len); let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }

  /* ---------- تاریخ شمسی (الگوریتم jalaali) ---------- */
  const div = (a, b) => ~~(a / b), mod = (a, b) => a - ~~(a / b) * b;
  const BRK = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  function jalCal(jy) {
    const gy = jy + 621; let leapJ = -14, jp = BRK[0], jump = 0;
    for (let i = 1; i < BRK.length; i++) { const jm = BRK[i]; jump = jm - jp; if (jy < jm) break; leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm; }
    let n = jy - jp;
    leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ++;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
    return { leap, gy, march: 20 + leapJ - leapG };
  }
  function g2d(gy, gm, gd) {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  }
  function d2g(jdn) {
    let j = 4 * jdn + 139361631; j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308, gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1;
    return { gy: div(j, 1461) - 100100 + div(8 - gm, 6), gm, gd };
  }
  const j2d = (jy, jm, jd) => g2d(jalCal(jy).gy, 3, jalCal(jy).march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  function d2j(jdn) {
    const gy = d2g(jdn).gy; let jy = gy - 621; const r = jalCal(jy); let k = jdn - g2d(gy, 3, r.march);
    if (k >= 0) { if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 }; k -= 186; }
    else { jy--; k += 179; if (r.leap === 1) k++; }
    return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
  }
  const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const pad = n => String(n).padStart(2, '0');
  const todayJ = (now) => { const d = new Date(now || Date.now()); const j = d2j(g2d(d.getFullYear(), d.getMonth() + 1, d.getDate())); return j.jy + '-' + pad(j.jm) + '-' + pad(j.jd); };
  const parseJ = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { jy: +m[1], jm: +m[2], jd: +m[3] } : null; };
  const monthLen = (jy, jm) => (jm <= 6 ? 31 : jm <= 11 ? 30 : (jalCal(jy).leap === 0 ? 30 : 29));
  /* چند روز تا این تاریخ شمسی مانده (منفی یعنی گذشته) */
  function daysUntil(s, now) {
    const a = parseJ(s), b = parseJ(todayJ(now)); if (!a) return null;
    return j2d(a.jy, a.jm, a.jd) - j2d(b.jy, b.jm, b.jd);
  }
  function fmtJ(s, now) {
    const a = parseJ(s); if (!a) return '';
    const y = parseJ(todayJ(now)).jy;
    return fa(a.jd) + ' ' + MONTHS[a.jm - 1] + (a.jy !== y ? ' ' + fa(a.jy) : '');
  }
  function dueLabel(s, now) {
    const d = daysUntil(s, now); if (d == null) return '';
    if (d === 0) return 'امروز'; if (d === 1) return 'فردا'; if (d === -1) return 'دیروز';
    if (d < 0) return fa(-d) + ' روز گذشته';
    if (d < 7) return fa(d) + ' روز دیگر';
    return fmtJ(s, now);
  }

  /* ---------- تقویم ماهانه (هفته از شنبه) ---------- */
  const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const weekCol = (jy, jm, jd) => (j2d(jy, jm, jd) + 2) % 7; // ۰ = شنبه
  function monthGrid(jy, jm) { return { days: monthLen(jy, jm), start: weekCol(jy, jm, 1) }; }
  const jStr = (jy, jm, jd) => jy + '-' + pad(jm) + '-' + pad(jd);
  function addMonth(jy, jm, d) { const t = jy * 12 + (jm - 1) + d; return { jy: Math.floor(t / 12), jm: (t % 12) + 1 }; }

  /* ---------- تله‌پرامپتر: متنی که موقع ضبط خوانده می‌شود ---------- */
  function promptLines(s) {
    const out = [];
    if (s.mode === 'beats') {
      for (const b of s.beats) {
        if (!b.text.trim()) continue;
        out.push({ k: 'head', x: b.name });
        b.text.split('\n').map(x => x.trim()).filter(Boolean).forEach(x => out.push({ k: /^(تصویر|متن روی صفحه)\s*:/.test(x) ? 'dim' : 'line', x }));
      }
    } else {
      for (const b of s.blocks) {
        const x = b.x.trim(); if (!x) continue;
        if (b.t === 'char') out.push({ k: 'head', x });
        else if (b.t === 'dlg') out.push({ k: 'line', x });
        else out.push({ k: 'dim', x });
      }
    }
    return out;
  }
  /* هشتگ‌های همیشگی مشتری: هر خط یک دسته */
  const tagGroups = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  function addTags(cur, group) {
    const have = new Set((cur.match(/#[^\s#]+/g) || []));
    const add = (group.match(/#[^\s#]+/g) || []).filter(x => !have.has(x));
    if (!add.length) return cur;
    return (cur.trim() ? cur.trim() + ' ' : '') + add.join(' ');
  }
  /* گزارش ماهانه‌ی یک مشتری */
  function monthReport(st, c, jy, jm) {
    const pre = jy + '-' + pad(jm) + '-';
    const list = st.scripts.filter(x => x.clientId === c.id && x.due.startsWith(pre)).sort((a, b) => a.due.localeCompare(b.due));
    const count = k => list.filter(x => x.status === k).length;
    const L = ['گزارش ' + MONTHS[jm - 1] + ' ' + fa(jy) + ' — ' + c.name, ''];
    L.push('محتوای برنامه‌ریزی‌شده: ' + fa(list.length));
    for (const x of STATUS) { const n = count(x.k); if (n) L.push(x.label + ': ' + fa(n)); }
    const withSt = list.filter(hasStats);
    if (withSt.length) {
      const sum = k => withSt.reduce((a, x) => a + (x.stats[k] || 0), 0);
      L.push('', 'آمار ' + fa(withSt.length) + ' محتوای منتشرشده:');
      for (const f of STATS) if (sum(f.k)) L.push(f.label + ': ' + fmtNum(sum(f.k)));
      const best = withSt.slice().sort((a, b) => b.stats.views - a.stats.views)[0];
      L.push('پربازدیدترین: ' + best.title + ' (' + fmtNum(best.stats.views) + ' بازدید)');
    }
    const qs = c.quota ? quotaStatus(st, c, jy + '-' + pad(jm)) : [];
    if (qs.length) { L.push('', 'قرارداد ماهانه:'); qs.forEach(q => L.push(q.kind + ': ' + fa(q.done) + ' از ' + fa(q.target) + ' انجام شده' + (q.done >= q.target ? ' ✓' : ''))); }
    if (list.length) {
      L.push('', 'فهرست:');
      list.forEach((x, i) => L.push(fa(i + 1) + '. ' + fa(+x.due.slice(8)) + ' ' + MONTHS[jm - 1] + ' — ' + x.title + ' (' + x.kind + ') — ' + (STATUS.find(y => y.k === x.status) || STATUS[0]).label));
    }
    return { list, text: L.join('\n') + '\n', done: count('done') };
  }

  /* ---------- لیست شماره‌دار تیک‌دار داخل متن (یادداشت، ایده و…) ----------
     خطی مثل «۱. متن» یک مورد لیست است؛ «۱. ✅ متن» یعنی تیک خورده.
     تیک داخل خود متن می‌ماند تا کپی، پشتیبان و ارسال در تلگرام هم آن را نشان دهند. */
  const DONE = '✅';
  const LIST_RE = /^(\s*)([0-9۰-۹]{1,3})([.)\-](?![0-9۰-۹]))[ \t]*(✅[ \t]*)?(.*)$/;
  const BUL_RE = /^(\s*)([-•*])[ \t]+(.*)$/;
  function listLine(line) {
    const m = LIST_RE.exec(line);
    if (!m) return null;
    return { indent: m[1], n: +toEnDigits(m[2]), fa: /[۰-۹]/.test(m[2]), sep: m[3], done: !!m[4], text: m[5] };
  }
  const listNum = (n, isFa) => isFa ? fa(n) : String(n);
  const mkLine = (it, n) => it.indent + listNum(n == null ? it.n : n, it.fa) + it.sep + ' ' + (it.done ? DONE + ' ' : '') + it.text;
  function listStats(text) {
    let total = 0, done = 0;
    for (const l of String(text).split('\n')) { const it = listLine(l); if (it && it.text.trim()) { total++; if (it.done) done++; } }
    return { total, done };
  }
  function toggleDone(text, i) {
    const L = String(text).split('\n'), it = listLine(L[i] || '');
    if (!it) return text;
    it.done = !it.done; L[i] = mkLine(it);
    return L.join('\n');
  }
  // شماره‌های یک لیست پیوسته را از خط i به بعد پشت سر هم می‌کند
  function renumberFrom(L, i) {
    const first = listLine(L[i] || ''); if (!first) return;
    let n = first.n;
    for (let j = i + 1; j < L.length; j++) {
      const it = listLine(L[j]); if (!it) break;
      n++; if (it.n !== n) { it.fa = first.fa; L[j] = mkLine(it, n); }
    }
  }
  function runStart(L, i) { while (i > 0 && listLine(L[i - 1])) i--; return i; }
  function clearDone(text) {
    const L = String(text).split('\n'), out = [];
    for (const l of L) { const it = listLine(l); if (!(it && it.done)) out.push(l); }
    for (let i = 0; i < out.length; i++) if (listLine(out[i]) && (i === 0 || !listLine(out[i - 1]))) { const it = listLine(out[i]); out[i] = mkLine(it, 1); renumberFrom(out, i); }
    return out.join('\n');
  }
  /* Enter داخل لیست: خط بعدی خودش شماره (یا بولت) می‌گیرد؛ Enter روی مورد خالی، لیست را تمام می‌کند.
     خروجی null یعنی Enter معمولی. */
  function listEnter(value, caret) {
    const ls = value.lastIndexOf('\n', caret - 1) + 1;
    let le = value.indexOf('\n', caret); if (le < 0) le = value.length;
    const line = value.slice(ls, le), it = listLine(line), bu = it ? null : BUL_RE.exec(line);
    if (!it && !bu) return null;
    const pre = value.slice(ls, caret);
    if (it && !LIST_RE.test(pre) && pre.trim()) return null; // مکان‌نما وسط خود شماره است
    const empty = it ? !it.text.trim() : !bu[3].trim();
    if (empty) {
      const v = value.slice(0, ls) + value.slice(le);
      return { value: v, caret: ls };
    }
    let head;
    if (it) head = it.indent + listNum(it.n + 1, it.fa) + it.sep + ' ';
    else head = bu[1] + bu[2] + ' ';
    const v = value.slice(0, caret) + '\n' + head + value.slice(caret).replace(/^[ \t]+/, '');
    const nc = caret + 1 + head.length;
    if (!it) return { value: v, caret: nc };
    const L = v.split('\n'), row = v.slice(0, nc).split('\n').length - 1;
    const before = L.slice(0, row + 1).join('\n').length;
    renumberFrom(L, row);
    const out = L.join('\n');
    return { value: out, caret: nc + (L.slice(0, row + 1).join('\n').length - before) };
  }
  /* دکمه‌ی «۱.»: خط‌های انتخاب‌شده (یا خط مکان‌نما) شماره می‌گیرند؛ اگر همه شماره داشتند، شماره برداشته می‌شود */
  function toggleNumbers(value, start, end) {
    const ls = value.lastIndexOf('\n', start - 1) + 1;
    let le = value.indexOf('\n', Math.max(end - (end > start && value[end - 1] === '\n' ? 1 : 0), start)); if (le < 0) le = value.length;
    const L = value.slice(ls, le).split('\n');
    const all = L.filter(l => l.trim()).every(l => listLine(l));
    const prevL = value.slice(0, ls).split('\n'); prevL.pop();
    const prev = prevL.length ? listLine(prevL[prevL.length - 1]) : null;
    const isFa = prev ? prev.fa : !/[0-9]/.test(value) || /[۰-۹]/.test(value);
    let n = prev ? prev.n : 0;
    const out = L.map(l => {
      if (!l.trim()) return l;
      if (all) { const it = listLine(l); return it.indent + it.text; }
      const it = listLine(l);
      n++;
      if (it) return mkLine(Object.assign(it, { fa: isFa }), n);
      return l.replace(/^(\s*)/, '$1' + listNum(n, isFa) + '. ');
    });
    const mid = out.join('\n');
    let v = value.slice(0, ls) + mid + value.slice(le);
    if (!all) { const A = v.split('\n'), row = value.slice(0, ls).split('\n').length - 1 + L.length - 1; renumberFrom(A, runStart(A, row)); v = A.join('\n'); }
    return { value: v, start: ls, end: ls + mid.length };
  }

  /* ---------- تاریخ نسبی ---------- */
  function relTime(ts, now) {
    now = now || Date.now();
    const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
    const days = Math.ceil((d0 - ts) / 864e5);
    if (ts >= d0.getTime()) {
      const m = Math.floor((now - ts) / 6e4);
      if (m < 1) return 'همین الان';
      if (m < 60) return fa(m) + ' دقیقه پیش';
      return 'امروز';
    }
    if (days <= 1) return 'دیروز';
    if (days < 30) return fa(days) + ' روز پیش';
    if (days < 365) return fa(Math.floor(days / 30)) + ' ماه پیش';
    return fa(Math.floor(days / 365)) + ' سال پیش';
  }

  const Core = { COVER_TEXT, COVER_GROUPS, COVER_STYLES, coverStyle, syncCoverChecks, clicheCta, BANK_LIB, missingLib, MIRROR, mirrorScore, BRIEF, briefCount, briefQuestions, briefText, parseBrief, parsePeople, PERSON, newPerson, cleanPerson, newGoal, cleanGoal, TEMPLATES, beatsFromParts, cleanTemplate, pct, STATS, cleanStats, hasStats, engagement, fmtNum, newBank, cleanBank, BRAND, hasBrand, quotaStatus, cleanImgs, allImgIds, newTodo, cleanTodo, todoGroups, listLine, listStats, toggleDone, clearDone, listEnter, toggleNumbers, DONE, newIdea, scriptFromIdea, promptLines, tagGroups, addTags, monthReport, WEEKDAYS, weekCol, monthGrid, jStr, addMonth, newNote, cleanNote, PARTS, newBeat, simpleBeats, beatHas, voiceSec, totalSec, fmtSec, hasContent, beatsToBlocks, MONTHS, todayJ, parseJ, monthLen, daysUntil, fmtJ, dueLabel, d2j, j2d, g2d, TYPES, STATUS, KINDS, COLORS, newClient, cleanClient, uid, fa, toEnDigits, newScript, newState, migrate, cleanScript, mergeBackup, nextType, emptyEnterType, detectType, convertText,
    scenes, characters, renameCharacter, normName, stats, words, suggest, toText, GEOM, wrap, layout, buildPdf, relTime };
  if (typeof module === 'object' && module.exports) module.exports = Core; else root.Core = Core;
})(typeof self !== 'undefined' ? self : this);
