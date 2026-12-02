/* Petalia — application: router, pages, studio, card, gift, 3D viewer, journal. */
(function () {
  const { FLOWERS, FEELINGS, GALLERY, OCCASIONS, SUGGEST, byId } = window.PDATA;
  const ART = window.PART;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAX = 24;
  const LS = { lang: 'petalia.lang', draft: 'petalia.draft', journal: 'petalia.journal' };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  };

  // ---------- icons (line icons drawn for this project) ----------
  const I = {
    lang: '<path d="M4 5h8M8 3v2m-3 0c.8 3 3 5.5 6 7M11 5c-.8 3-3 5.5-6 7" /><path d="M13 21l4-10 4 10m-6.5-3.5h5" />',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M5 12h14m-5-5l5 5-5 5"/>', back: '<path d="M19 12H5m5-5l-5 5 5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 010 12h-1" transform="translate(0 -6)"/>', redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a6 6 0 000 12h1" transform="translate(0 -6)"/>',
    reset: '<path d="M4 12a8 8 0 108-8 8.5 8.5 0 00-6 2.6L4 9"/><path d="M4 4v5h5"/>',
    zout: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M16.5 16.5L21 21"/>', zin: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M16.5 16.5L21 21"/>',
    rotl: '<path d="M4 12a8 8 0 108-8 8.5 8.5 0 00-6 2.6L4 9"/><path d="M4 4v5h5"/>', rotr: '<path d="M20 12a8 8 0 11-8-8 8.5 8.5 0 016 2.6L20 9"/><path d="M20 4v5h-5"/>',
    dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    up: '<path d="M7 12l5-5 5 5M7 18l5-5 5 5"/>', down: '<path d="M7 6l5 5 5-5M7 12l5 5 5-5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    dl: '<path d="M12 4v11m-5-5l5 5 5-5M5 20h14"/>', book: '<path d="M5 4h11a2 2 0 012 2v14H7a2 2 0 01-2-2z"/><path d="M5 18a2 2 0 012-2h11"/>',
    replay: '<path d="M4 12a8 8 0 108-8 8.5 8.5 0 00-6 2.6L4 9"/><path d="M4 4v5h5"/>', check: '<path d="M5 12l5 5 9-10"/>',
    chev: '<path d="M6 15l6-6 6 6"/>', bag: '<path d="M6 8h12l-1 13H7z"/><path d="M9 8V6a3 3 0 016 0v2"/>', leaf: '<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15z"/><path d="M5 19l8-8"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'
  };
  const FL = window.FLORA;
  const snapF = (fid, w = 320) => `<img class="snap" data-snap="f:${fid}" data-w="${w}" alt="" draggable="false">`;
  const snapB = (state, w = 480, h = 560) => `<img class="snap" data-snap="${FL.bouquetKey(state)}" data-w="${w}" data-h="${h}" alt="" draggable="false">`;
  let stages = [];
  const mount = (el, opts) => { const st = new FL.Stage(el, opts); stages.push(st); return st; };
  const killStages = () => { stages.forEach((x) => x.dispose()); stages = []; S.stage = null; };
  const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  // ---------- state ----------
  const defaultDesign = () => ({ display: 'vase', shape: 'cylinder', material: 'clear', vaseColor: '#E9EEF2', ribbons: [], arrange: 'free' });
  const defaultCard = () => ({ occasion: 'love', to: '', from: '', message: '', template: 'collage', font: 'hand', paper: '#FBF8F1', drawings: true, envStyle: 'illustrated', envColor: '#3B2A4F' });
  const S = {
    lang: store.get(LS.lang, 'en'),
    b: store.get(LS.draft, null) || { stems: [], design: defaultDesign(), card: defaultCard(), freeLayout: null },
    sel: null, hist: [], fut: [], libType: 'all', libFeel: null, libQ: '', palType: 'all', palInfo: 'rose', feeling: 'love',
    envOpen: false, finalOpen: false, journalForm: false
  };
  if (!S.b.card) S.b.card = defaultCard();
  if (!S.b.design) S.b.design = defaultDesign();
  let seq = Date.now() % 100000;
  const newId = () => 's' + (++seq);
  const T = () => window.PSTR[S.lang];
  const L = (pair) => (Array.isArray(pair) ? pair[S.lang === 'ar' ? 1 : 0] : pair);
  const fname = (f) => (S.lang === 'ar' ? f.ar : f.en);
  const num = (n) => (S.lang === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
  const saveDraft = () => store.set(LS.draft, S.b);
  const hasDraft = () => S.b.stems.length > 0;

  // ---------- toast ----------
  let toastT;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ---------- header ----------
  const ROUTES = ['home', 'library', 'gallery', 'feelings', 'studio', 'journal'];
  const STUDIO = { studio: 0, card: 1, final: 2 };
  function header(route) {
    const t = T();
    const logo = `<a class="brand" href="#home" aria-label="${t.brand} — ${t.nav.home}">${ART.LOGO}<span class="brand-word">${t.brand}</span></a>`;
    const lang = `<button class="pill-btn lang" id="langBtn" lang="${S.lang === 'en' ? 'ar' : 'en'}">${ic('lang')}<span>${t.langBtn}</span></button>`;
    if (route in STUDIO || route === 'gift') {
      if (route === 'gift') return `<div class="hdr-in">${logo}<div class="hdr-actions">${lang}</div></div>`;
      const cur = STUDIO[route], keys = ['studio', 'card', 'final'];
      const steps = t.st.steps.map((n, i) => {
        const done = i < cur, on = i === cur, can = i <= cur || (i === 1 && S.b.stems.length) || (i === 2 && S.b.stems.length);
        return `<a class="step${on ? ' on' : ''}${done ? ' done' : ''}" ${can ? `href="#${keys[i]}"` : 'aria-disabled="true"'} ${on ? 'aria-current="step"' : ''}><span class="step-n">${done ? ic('check') : num(i + 1)}</span><span class="step-l">${n}</span></a>`;
      }).join('');
      return `<div class="hdr-in">${logo}<nav class="stepper" aria-label="${t.st.step}">${steps}</nav><div class="hdr-actions">${lang}</div></div>`;
    }
    return `<div class="hdr-in">${logo}<div class="hdr-actions">${lang}<button class="pill-btn icon-only" id="menuBtn" aria-expanded="false" aria-controls="menu" aria-label="${t.menu}">${ic('menu')}</button></div></div>
      <nav id="menu" class="menu" hidden><ul>${ROUTES.map((r) => `<li><a href="#${r}" class="${r === route ? 'cur' : ''}">${t.nav[r]}</a></li>`).join('')}</ul></nav>`;
  }

  function footer() {
    const t = T();
    return `<footer class="ftr"><div class="wrap ftr-in"><div><div class="ftr-brand">${t.brand}</div><div class="ftr-tag">${t.tagline}</div></div>
      <nav class="ftr-nav">${['library', 'gallery', 'feelings', 'studio', 'journal'].map((r) => `<a href="#${r}">${t.nav[r]}</a>`).join('')}</nav></div></footer>`;
  }

  // ---------- common bits ----------
  const eyebrow = (s) => `<p class="eyebrow">${s}</p>`;
  const flowerCard = (f) => `<button class="plate" data-flower="${f.id}" aria-label="${esc(fname(f))}">
      <span class="plate-no mono">No. ${String(f.no).padStart(2, '0')}</span>
      <span class="plate-art snap-wrap">${snapF(f.id, 360)}</span>
      <span class="plate-name">${esc(S.lang === 'ar' ? f.ar : f.en)}</span>
      <span class="plate-alt" lang="${S.lang === 'ar' ? 'en' : 'ar'}">${esc(S.lang === 'ar' ? f.en : f.ar)}</span>
      <span class="plate-mean">${esc(L(f.m))}</span>
      <span class="dots">${f.c.map((c) => `<i style="background:${c[0]}" title="${esc(S.lang === 'ar' ? c[2] : c[1])}"></i>`).join('')}</span>
    </button>`;

  // ---------- pages ----------
  const P = {};

  P.home = () => {
    const t = T(), h = t.home;
    const tiles = ['rose', 'tulip', 'sunflower', 'orchid', 'daisy', 'poppy'].map((id) => {
      const f = byId[id];
      return `<button class="tile" data-flower="${id}"><span class="snap-wrap">${snapF(id, 300)}</span><span class="tile-n">${esc(fname(f))}</span><span class="tile-m">${esc(L(f.m))}</span></button>`;
    }).join('');
    const pills = FEELINGS.map((f, i) => `<a class="feel-pill fp${i}" href="#feelings" data-feel="${f.id}">${S.lang === 'ar' ? f.ar : f.en}</a>`).join('');
    return `<section class="hero" aria-label="${t.brand}">
        <div class="stage"><div id="heroStage"></div><div class="hero-mark"><span class="hm-word">${t.brand}</span><span class="hm-tag">${t.tagline}</span></div></div>
        <div class="curtain l"></div><div class="curtain r"></div><div class="valance"></div>
      </section>
      <div class="wrap"><div class="ticket">
        <div class="ticket-l"><div class="ticket-top"><span class="hand">${h.hand}</span><span class="mono small">${h.ticket}</span></div><p>${h.lead}</p></div>
        <div class="ticket-r"><a class="btn primary" href="#studio" id="createBtn">${h.create} ${ic('arrow', 'flip-rtl')}</a><a class="btn outline" href="#gallery">${h.choose}</a>
        ${hasDraft() ? `<a class="link" href="#studio">${h.resume}</a>` : ''}</div>
      </div></div>
      <section class="wrap split">
        <div class="split-txt"><span class="mono acc">${h.g_no}</span><h2 class="h2">${h.g_t}</h2><p class="lead">${h.g_p}</p><a class="btn outline" href="#library">${h.g_b} ${ic('arrow', 'flip-rtl')}</a></div>
        <div class="tiles">${tiles}</div>
      </section>
      <section class="wrap split rev">
        <div class="pills">${pills}</div>
        <div class="split-txt"><span class="mono acc">${h.f_no}</span><h2 class="h2">${h.f_t}</h2><p class="lead">${h.f_p}</p><a class="btn outline" href="#feelings">${h.f_b} ${ic('arrow', 'flip-rtl')}</a></div>
      </section>
      <section class="wrap duo">
        <a class="big-card pinkish" href="#gallery"><span class="mono">${h.c1_no}</span><h3 class="h2">${h.c1_t}</h3><p>${h.c1_p}</p><span class="round-go">${ic('arrow', 'flip-rtl')}</span></a>
        <a class="big-card sunny" href="#journal"><span class="mono">${h.c2_no}</span><h3 class="h2">${h.c2_t}</h3><p>${h.c2_p}</p><span class="round-go">${ic('arrow', 'flip-rtl')}</span></a>
      </section>` + footer();
  };

  function heroState() {
    const red = ['#8E1626', '#B3263A', '#4A0A14'], blush = ['#E9B8B4', '#F6DAD4', '#B77C78'], ivory = ['#F3ECE0', '#FFFFFF', '#C9C0AE'];
    const list = [['rose', red], ['rose', red], ['rose', red], ['rose', red], ['peony', blush], ['peony', blush], ['ranunculus', ivory], ['rose', blush], ['lily'], ['babysbreath'], ['babysbreath'], ['eucalyptus'], ['eucalyptus'], ['lisianthus']];
    const stems = list.map(([f, p], i) => ({ id: 'hero' + i, f, x: 300, y: 300, rot: 0, scale: 1, z: 0, ...(p ? { p } : {}) }));
    const design = { display: 'vase', shape: 'bubble', material: 'clear', vaseColor: '#E9EEF2', ribbons: [{ style: 'bow', color: '#C9A45C' }], arrange: 'smart' };
    return { stems: ART.smartLayout(stems, design), design };
  }

  P.library = () => {
    const t = T(), l = t.lib, q = S.libQ.trim().toLowerCase();
    const list = FLOWERS.filter((f) => (S.libType === 'all' || f.type === S.libType) && (!S.libFeel || f.feel.includes(S.libFeel)) &&
      (!q || [f.en, f.ar, f.m[0], f.m[1], f.d[0], f.d[1], ...f.c.flatMap((c) => [c[1], c[2], c[3], c[4]])].join(' ').toLowerCase().includes(q)));
    return `<div class="wrap page">${eyebrow(l.eye)}<h1 class="h1">${l.t1}<br><em>${l.t2}</em></h1><p class="lead narrow">${l.p}</p>
      <label class="search">${ic('search')}<input id="libQ" type="search" value="${esc(S.libQ)}" placeholder="${l.search}" aria-label="${l.search}"></label>
      <div class="filter-row"><span class="mono lbl">${l.type}</span><div class="seg" role="radiogroup" aria-label="${l.type}">${['all', 'focal', 'accent', 'green'].map((k) => `<button role="radio" aria-checked="${S.libType === k}" data-libtype="${k}">${l[k]}</button>`).join('')}</div></div>
      <div class="filter-row"><span class="mono lbl">${l.feeling}</span><div class="chips">${FEELINGS.map((f) => `<button class="chip" aria-pressed="${S.libFeel === f.id}" data-libfeel="${f.id}">${S.lang === 'ar' ? f.ar : f.en}</button>`).join('')}</div></div>
      <p class="count"><b>${num(list.length)}</b> ${l.count}</p>
      ${list.length ? `<div class="plates">${list.map(flowerCard).join('')}</div>` : `<div class="empty-box"><p>${l.none}</p><button class="btn outline" id="libClear">${l.clear}</button></div>`}
    </div>` + footer();
  };

  P.gallery = () => {
    const t = T(), g = t.gal;
    const cards = GALLERY.map((b) => {
      const st = galleryState(b);
      return `<article class="g-card">
        <div class="g-art" style="background:radial-gradient(70% 55% at 50% 55%, ${b.bg[1]}66, transparent 72%)">
          <span class="g-tag">${L(b.tag)}</span><span class="g-3d">3D</span>${snapB(st, 480, 600)}
        </div>
        <div class="g-body"><h2 class="g-title">${S.lang === 'ar' ? b.ar : b.en}</h2><p class="g-sub"><span lang="${S.lang === 'ar' ? 'en' : 'ar'}">${S.lang === 'ar' ? b.en : b.ar}</span> · ${num(b.flowers.length)} ${g.fl}</p>
          <div class="g-btns"><button class="btn primary sm" data-g3d="${b.id}">${g.see3d}</button><button class="btn outline sm" data-gedit="${b.id}">${ic('pen')} ${g.edit}</button></div></div>
      </article>`;
    }).join('');
    return `<div class="wrap page">${eyebrow(g.eye)}<h1 class="h1">${g.t1} <em>${g.t2}</em></h1><p class="lead narrow">${g.p}</p><div class="g-grid">${cards}</div></div>` + footer();
  };
  function galleryState(b) {
    const stems = b.flowers.map((fid, i) => ({ id: b.id + i, f: fid, x: 300, y: 300, rot: 0, scale: 1, z: 0 }));
    const design = { ...defaultDesign(), ...b.design, ribbons: b.design.ribbons.map((r) => ({ ...r })) };
    return { stems: ART.smartLayout(stems, design), design };
  }

  P.feelings = () => {
    const t = T(), fe = t.feel, cur = FEELINGS.find((f) => f.id === S.feeling) || FEELINGS[0];
    const list = FEELINGS.map((f, i) => `<button class="feel-row${f.id === cur.id ? ' on' : ''}" data-feeling="${f.id}" aria-pressed="${f.id === cur.id}"><span class="mono">${num(String(i + 1).padStart(2, '0'))}</span><span class="fr-name">${S.lang === 'ar' ? f.ar : f.en}</span><span class="fr-n">${num(f.flowers.length)} ${fe.fl}</span></button>`).join('');
    const st = feelingState(cur);
    const rows = cur.flowers.map(([fid, ci], i) => {
      const f = byId[fid], c = f.c[ci] || f.c[0];
      return `<li class="fl-row"><span class="mono">${num(String(i + 1).padStart(2, '0'))}</span><button class="fl-thumb" data-flower="${fid}" aria-label="${esc(fname(f))}">${snapF(fid, 160)}</button>
        <div class="fl-txt"><div class="fl-name">${esc(fname(f))} <small lang="${S.lang === 'ar' ? 'en' : 'ar'}">${esc(S.lang === 'ar' ? f.en : f.ar)}</small></div>
        <div class="fl-mean"><b>${esc(L(f.m))}</b> · ${esc(L(f.d))}</div><div class="fl-col"><i style="background:${c[0]}"></i>${fe.in} ${esc(S.lang === 'ar' ? c[2] : c[1].toLowerCase())}: ${esc(S.lang === 'ar' ? c[4] : c[3])}</div></div>
        <button class="circle-btn" data-addflower="${fid}" aria-label="${T().lib.add}: ${esc(fname(f))}">${ic('plus')}</button></li>`;
    }).join('');
    return `<div class="wrap page">${eyebrow(fe.eye)}<h1 class="h1">${fe.t}</h1><p class="lead narrow">${fe.p}</p>
      <div class="feel-grid"><div class="feel-list">${list}</div>
      <div><div class="feel-panel" style="--tint:${cur.vase}77"><h2 class="h1 sm">${S.lang === 'ar' ? cur.ar : cur.en}</h2><p class="hand big">${L(cur.tag)}</p>
        <div class="feel-scene">${snapB(st, 520, 560)}</div>
        <button class="btn primary wide" id="feelStart">${fe.start} ${ic('arrow', 'flip-rtl')}</button><p class="small muted">${fe.or}</p></div>
        <ol class="fl-list">${rows}</ol></div></div></div>` + footer();
  };
  function feelingState(fe) {
    const stems = fe.flowers.map(([fid], i) => ({ id: fe.id + i, f: fid, x: 300, y: 300, rot: 0, scale: 1, z: 0 }));
    const design = { ...defaultDesign(), shape: 'bubble', material: 'glossy', vaseColor: fe.vase, ribbons: [{ style: 'bow', color: '#C9A45C' }] };
    return { stems: ART.smartLayout(stems, design), design };
  }

  P.journal = () => {
    const t = T(), j = t.jr, items = store.get(LS.journal, []);
    const body = items.length ? `<div class="j-grid">${items.map((e) => `<article class="j-card">
        <div class="j-art">${snapB(layoutOf(e.b), 480, 480)}</div>
        <div class="j-body"><h2 class="g-title">${esc(e.name || '—')}</h2>${e.memory ? `<p class="mono small">${esc(e.memory)}</p>` : ''}${e.note ? `<p class="muted" dir="auto">${esc(e.note)}</p>` : ''}
        <p class="small muted">${num(e.b.stems.length)} ${j.fl} · ${new Date(e.at).toLocaleDateString(S.lang === 'ar' ? 'ar' : 'en-GB')}</p>
        <div class="g-btns"><button class="btn primary sm" data-jopen="${e.id}">${j.open}</button><button class="btn outline sm" data-j3d="${e.id}">3D</button><button class="btn ghost sm" data-jdel="${e.id}">${ic('trash')} ${j.del}</button></div></div></article>`).join('')}</div>`
      : `<div class="empty-box dashed">${ic('bag', 'big-ic')}<h2 class="h2">${j.empty}</h2><p class="muted">${j.emptyP}</p><a class="btn primary" href="#studio">${j.design} ${ic('arrow', 'flip-rtl')}</a></div>`;
    return `<div class="wrap page">${eyebrow(j.eye)}<h1 class="h1">${j.t}</h1><p class="lead narrow">${j.p}</p>${body}</div>` + footer();
  };
  const layoutOf = (b) => ({ stems: b.design.arrange === 'smart' ? ART.smartLayout(b.stems, b.design) : b.stems, design: b.design });

  // ---------- STUDIO ----------
  function snapshot() { return JSON.stringify({ stems: S.b.stems, design: S.b.design, freeLayout: S.b.freeLayout }); }
  function pushHist() { S.hist.push(snapshot()); if (S.hist.length > 80) S.hist.shift(); S.fut = []; }
  function restore(js) { const o = JSON.parse(js); S.b.stems = o.stems; S.b.design = o.design; S.b.freeLayout = o.freeLayout; }

  function addFlower(fid, at) {
    if (S.b.stems.length >= MAX) { toast(T().st.full); return false; }
    pushHist();
    const n = S.b.stems.length, f = byId[fid];
    const ang = (n * 137.5 * Math.PI) / 180, rad = 30 + (n % 6) * 14;
    const g = ART.geometry(S.b.design);
    const pos = at || { x: 300 + Math.cos(ang) * rad * 1.6, y: g.mouthY - 150 + Math.sin(ang) * rad * 0.8 };
    const maxZ = S.b.stems.reduce((m, s) => Math.max(m, s.z || 0), 0);
    const st = { id: newId(), f: fid, x: Math.max(50, Math.min(550, pos.x)), y: Math.max(60, Math.min(g.mouthY - 20, pos.y)), rot: (pos.x - 300) * 0.06, scale: f.type === 'focal' ? 1 : 0.92, z: maxZ + 1 };
    S.b.stems.push(st); S.sel = st.id; S.palInfo = fid;
    saveDraft();
    return true;
  }

  P.studio = () => {
    const t = T(), s = t.st, d = S.b.design;
    const pal = FLOWERS.filter((f) => S.palType === 'all' || f.type === S.palType).map((f) => `<button class="pal-item" draggable="true" data-pal="${f.id}" aria-label="${esc(fname(f))}: ${esc(L(f.m))}"><span class="pi-img">${snapF(f.id, 220)}</span><b>${esc(fname(f))}</b><small>${esc(L(f.m))}</small></button>`).join('');
    const info = byId[S.palInfo] || FLOWERS[0];
    const tool = (id, icon, label, needSel) => `<button class="tool" data-tool="${id}" aria-label="${label}" title="${label}" ${needSel ? 'data-needsel="1"' : ''}>${ic(icon)}</button>`;
    const shapeIcons = { cylinder: '<rect x="8" y="5" width="8" height="15" rx="1.5"/>', flask: '<path d="M10.5 4h3v5c3 1.2 4 3.5 4 6.5S16 20 14 20h-4c-2 0-3.5-1.5-3.5-4.5S7.5 10.2 10.5 9z"/>', bubble: '<path d="M10 5h4v3c3 1 4.5 3.5 4.5 6.5A6.5 6.5 0 0112 20a6.5 6.5 0 01-6.5-5.5C5.5 11.5 7 9 10 8z"/>', tall: '<path d="M10 3h4l-.6 17h-2.8z"/>', jar: '<path d="M7 6h10v2c1.5 1.5 1.5 9 0 11H7c-1.5-2-1.5-9.5 0-11z"/>' };
    const matCol = { clear: 'rgba(230,240,245,.5)', tinted: '#9C86D0', smoked: '#2E2A36', glossy: '#F4EFE6', matte: '#2F5D50', terracotta: '#A65A34' };
    const colours = ['#E9EEF2', '#141018', '#F4EFE6', '#6D3FE0', '#3B2A4F', '#C9A45C', '#7A1E2C', '#2F5D50', '#E8B4C0', '#8A9AA8'];
    const ribColours = ['#C9A45C', '#7A1E2C', '#141018', '#F4EFE6', '#6D3FE0', '#E8B4C0', '#2F5D50'];
    const vaseOpts = d.display === 'vase' ? `
      <details class="accd" open><summary><span>${s.shape}</span><span class="acc-v">${s.shapes[d.shape]} ${ic('chev')}</span></summary>
        <div class="opt-row">${Object.keys(s.shapes).map((k) => `<button class="opt sq${d.shape === k ? ' on' : ''}" data-shape="${k}" aria-pressed="${d.shape === k}"><svg viewBox="0 0 24 24" class="ic">${shapeIcons[k]}</svg><span>${s.shapes[k]}</span></button>`).join('')}</div></details>
      <details class="accd" open><summary><span>${s.material}</span><span class="acc-v">${s.materials[d.material]} ${ic('chev')}</span></summary>
        <div class="opt-row mats">${Object.keys(s.materials).map((k) => `<button class="opt mat${d.material === k ? ' on' : ''}" data-material="${k}" aria-pressed="${d.material === k}"><i class="sw" style="background:${matCol[k]}"></i><span>${s.materials[k]}</span></button>`).join('')}</div>
        <p class="small muted">${s.matNote[d.material]}</p></details>` : '';
    const colourBlock = d.display !== 'ribbon' ? `<details class="accd" open><summary><span>${d.display === 'wrap' ? s.wrapColour : s.vaseColour}</span><span class="acc-v"><i class="sw sm" style="background:${d.vaseColor}"></i> ${ic('chev')}</span></summary>
        <div class="sw-row">${colours.map((c) => `<button class="sw-btn${d.vaseColor.toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-vcol="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}
        <label class="any-col"><input type="color" id="vAny" value="${d.vaseColor}"><span>${s.any}</span></label></div></details>` : '';
    const ribs = d.ribbons.map((r, i) => `<div class="rib"><div class="rib-h"><b>${s.ribbon} ${num(i + 1)}</b><button class="btn outline xs" data-ribdel="${i}">${s.remove}</button></div>
        <div class="seg">${Object.keys(s.rstyles).map((k) => `<button role="radio" aria-checked="${r.style === k}" data-ribstyle="${i}:${k}">${s.rstyles[k]}</button>`).join('')}</div>
        <div class="sw-row">${ribColours.map((c) => `<button class="sw-btn${r.color.toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-ribcol="${i}:${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}
        <label class="any-col"><input type="color" data-ribany="${i}" value="${r.color}"><span>${s.any}</span></label></div></div>`).join('');
    return `<div class="wrap page studio">${eyebrow(`${s.step} ${num(1)} ${s.of} ${num(3)}`)}<h1 class="h1">${s.t1}</h1><p class="lead narrow">${s.p1}</p>
      <div class="studio-grid">
        <aside class="palette panel"><div class="pal-h"><h2 class="h3">${s.garden}</h2><span class="small">${num(FLOWERS.length)} ${t.lib.count}</span></div>
          <div class="pal-info"><b class="h3">${esc(fname(info))}</b><span lang="${S.lang === 'ar' ? 'en' : 'ar'}">${esc(S.lang === 'ar' ? info.en : info.ar)}</span><em>${esc(L(info.m))}</em><small>${esc(L(info.d))}</small></div>
          <div class="chips scroll-x">${['all', 'focal', 'accent', 'green'].map((k) => `<button class="chip${S.palType === k ? ' dark' : ''}" data-paltype="${k}" aria-pressed="${S.palType === k}">${t.lib[k]}</button>`).join('')}</div>
          <div class="pal-grid">${pal}</div><p class="small muted legend">${s.legend}</p></aside>
        <div class="work">
          <div class="toolbar panel">${tool('undo', 'undo', s.undo)}${tool('redo', 'redo', s.redo)}${tool('reset', 'reset', s.reset)}<span class="sep"></span>
            ${tool('zout', 'zout', s.zoomOut, 1)}${tool('zin', 'zin', s.zoomIn, 1)}${tool('rotl', 'rotl', s.rotL, 1)}${tool('rotr', 'rotr', s.rotR, 1)}<span class="sep"></span>
            ${tool('dup', 'dup', s.dup, 1)}${tool('fwd', 'up', s.fwd, 1)}${tool('back', 'down', s.back, 1)}${tool('del', 'trash', s.del, 1)}
            <span class="counter"><b id="cnt">${num(S.b.stems.length)}</b> / ${num(MAX)}</span></div>
          <div class="canvas panel" id="canvasWrap"><div id="canvas"></div><p class="canvas-tip">${s.tip}</p><p class="canvas-hint" id="cHint">${s.hint}</p></div>
          <div class="panel opts">
            <h3 class="mono lbl">${s.display}</h3>
            <div class="disp-row">${[['vase', s.inVase, '<path d="M9 4h6M10 4v4c-3 1.5-4 4-4 7 0 3 2.5 5 6 5s6-2 6-5c0-3-1-5.5-4-7V4"/>'], ['wrap', s.wrap, '<path d="M4 6h16l-8 15z"/><path d="M9 6l3 8 3-8"/>'], ['ribbon', s.ribbonOnly, '<path d="M12 11c-3-4-7-3-6 0s4 1 6 0zm0 0c3-4 7-3 6 0s-4 1-6 0zm0 0l-3 8m3-8l3 8"/>']].map(([k, l, svg]) =>
              `<button class="opt dsp${d.display === k ? ' on' : ''}" data-display="${k}" aria-pressed="${d.display === k}">${k === 'vase' ? `<span class="rec">${s.rec}</span>` : ''}<svg viewBox="0 0 24 24" class="ic lg">${svg}</svg><span>${l}</span></button>`).join('')}</div>
            ${vaseOpts}${colourBlock}
            <details class="accd" open><summary><span>${s.ribbons}</span><span class="acc-v">${d.ribbons.length ? num(d.ribbons.length) : s.none} ${ic('chev')}</span></summary>${ribs}
              ${d.ribbons.length < 3 ? `<button class="btn dashed sm" id="ribAdd">+ ${s.addRibbon}</button>` : ''}</details>
            <h3 class="mono lbl">${s.arrange}</h3>
            <div class="seg wide"><button role="radio" aria-checked="${d.arrange === 'free'}" data-arrange="free">${s.free}</button><button role="radio" aria-checked="${d.arrange === 'smart'}" data-arrange="smart">${s.smart}</button></div>
            <p class="small muted">${d.arrange === 'smart' ? s.smartNote : s.freeNote}</p>
            <button class="btn primary wide xl" id="toCard">${s.create} ${ic('arrow', 'flip-rtl')}</button>
          </div>
        </div>
      </div></div>`;
  };

  function viewStems() { return S.b.design.arrange === 'smart' ? ART.smartLayout(S.b.stems, S.b.design) : S.b.stems; }
  function refreshTools() {
    const smart = S.b.design.arrange === 'smart';
    $('#cHint').hidden = S.b.stems.length > 0;
    $('#cnt').textContent = num(S.b.stems.length);
    $$('.tool[data-needsel]').forEach((b) => { b.disabled = !S.sel || smart; });
    $('.tool[data-tool=undo]').disabled = !S.hist.length;
    $('.tool[data-tool=redo]').disabled = !S.fut.length;
    $('.tool[data-tool=reset]').disabled = !S.b.stems.length;
    const tc = $('#toCard'); if (tc) tc.classList.toggle('is-disabled', !S.b.stems.length);
  }
  function drawCanvas() {
    const el = $('#canvas'); if (!el) return;
    const smart = S.b.design.arrange === 'smart';
    if (!S.stage || S.stage.el !== el) S.stage = mount(el, { orbit: true, limitAzimuth: 0.85, fixedFrame: true, pad: 1.02, fov: 28 });
    S.stage.setBouquet({ stems: viewStems(), design: S.b.design }, { refit: false, selected: smart ? null : S.sel });
    refreshTools();
  }
  function bindCanvas() {
    const wrap = $('#canvasWrap');
    let drag = null;
    wrap.addEventListener('pointerdown', (e) => {
      const stg = S.stage; if (!stg || !e.target.closest('canvas')) return;
      const hit = stg.pick(e.clientX, e.clientY);
      if (!hit || !hit.stemId) { if (S.sel) { S.sel = null; stg.setSelected(null); refreshTools(); } return; }
      if (stg.controls) stg.controls.enabled = false;
      const id = hit.stemId;
      if (S.b.design.arrange === 'smart') { // freeze smart positions, switch to free
        pushHist(); S.b.freeLayout = JSON.parse(JSON.stringify(S.b.stems));
        S.b.stems = ART.smartLayout(S.b.stems, S.b.design); S.b.design.arrange = 'free'; toast(T().st.toFree); render();
        return;
      }
      S.sel = id; S.palInfo = hit.fid;
      const st = S.b.stems.find((x) => x.id === id), p = stg.canvasPoint(e.clientX, e.clientY, id);
      drag = { st, dx: st.x - p.x, dy: st.y - p.y, moved: false };
      wrap.setPointerCapture(e.pointerId); e.preventDefault();
      stg.setSelected(id); refreshTools(); updateInfo();
    }, true);
    wrap.addEventListener('pointermove', (e) => {
      if (!drag || !S.stage) return;
      const p = S.stage.canvasPoint(e.clientX, e.clientY, drag.st.id);
      if (!drag.moved) { pushHist(); drag.moved = true; }
      const g = ART.geometry(S.b.design);
      drag.st.x = Math.max(30, Math.min(570, p.x + drag.dx));
      drag.st.y = Math.max(40, Math.min(g.mouthY + 20, p.y + drag.dy));
      S.stage.updateStem(drag.st);
    });
    const end = () => { if (S.stage && S.stage.controls) S.stage.controls.enabled = true; if (drag) { drag = null; saveDraft(); refreshTools(); } };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
    // drag from palette (desktop)
    wrap.addEventListener('dragover', (e) => { e.preventDefault(); wrap.classList.add('drop'); });
    wrap.addEventListener('dragleave', () => wrap.classList.remove('drop'));
    wrap.addEventListener('drop', (e) => {
      e.preventDefault(); wrap.classList.remove('drop');
      const fid = e.dataTransfer.getData('text/plain');
      if (!byId[fid] || !S.stage) return;
      const p = S.stage.canvasPoint(e.clientX, e.clientY, null);
      if (addFlower(fid, { x: p.x, y: p.y })) { drawCanvas(); updateInfo(); }
    });
    // keyboard on the canvas
    wrap.tabIndex = 0;
    wrap.addEventListener('keydown', (e) => {
      if (!S.sel) return;
      const st = S.b.stems.find((x) => x.id === S.sel); if (!st) return;
      const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
      if (k) { e.preventDefault(); pushHist(); st.x += k[0]; st.y += k[1]; saveDraft(); S.stage.updateStem(st); refreshTools(); }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); tools.del(); }
    });
  }
  function updateInfo() {
    const f = byId[S.palInfo], box = $('.pal-info'); if (!f || !box) return;
    box.innerHTML = `<b class="h3">${esc(fname(f))}</b><span lang="${S.lang === 'ar' ? 'en' : 'ar'}">${esc(S.lang === 'ar' ? f.en : f.ar)}</span><em>${esc(L(f.m))}</em><small>${esc(L(f.d))}</small>`;
  }
  const selStem = () => S.b.stems.find((s) => s.id === S.sel);
  const tools = {
    undo() { if (!S.hist.length) return; S.fut.push(snapshot()); restore(S.hist.pop()); S.sel = null; saveDraft(); render(); },
    redo() { if (!S.fut.length) return; S.hist.push(snapshot()); restore(S.fut.pop()); saveDraft(); render(); },
    reset() { if (!S.b.stems.length || !confirm(T().st.resetQ)) return; pushHist(); S.b.stems = []; S.b.freeLayout = null; S.sel = null; saveDraft(); render(); },
    zout() { const s = selStem(); if (!s) return; pushHist(); s.scale = Math.max(0.5, +((s.scale || 1) - 0.1).toFixed(2)); saveDraft(); drawCanvas(); },
    zin() { const s = selStem(); if (!s) return; pushHist(); s.scale = Math.min(1.8, +((s.scale || 1) + 0.1).toFixed(2)); saveDraft(); drawCanvas(); },
    rotl() { const s = selStem(); if (!s) return; pushHist(); s.rot = (s.rot || 0) - 12; saveDraft(); drawCanvas(); },
    rotr() { const s = selStem(); if (!s) return; pushHist(); s.rot = (s.rot || 0) + 12; saveDraft(); drawCanvas(); },
    dup() { const s = selStem(); if (!s) return; if (S.b.stems.length >= MAX) return toast(T().st.full); pushHist(); const c = { ...s, id: newId(), x: s.x + 28, y: s.y - 14, z: (s.z || 0) + 1 }; S.b.stems.push(c); S.sel = c.id; saveDraft(); drawCanvas(); },
    fwd() { const s = selStem(); if (!s) return; pushHist(); s.z = S.b.stems.reduce((m, x) => Math.max(m, x.z || 0), 0) + 1; saveDraft(); drawCanvas(); },
    back() { const s = selStem(); if (!s) return; pushHist(); s.z = S.b.stems.reduce((m, x) => Math.min(m, x.z || 0), 0) - 1; saveDraft(); drawCanvas(); },
    del() { const s = selStem(); if (!s) return; pushHist(); S.b.stems = S.b.stems.filter((x) => x !== s); S.sel = null; saveDraft(); drawCanvas(); }
  };

  // ---------- CARD ----------
  function cardHTML(c, opts = {}) {
    const t = T().cd, cls = `card-paper tpl-${c.template} font-${c.font}`;
    const d = c.drawings ? `<span class="cd-doodle a">${ART.doodle(c.occasion, 30)}</span><span class="cd-doodle b">${ART.doodle(c.occasion, 22)}</span>` : '';
    const tags = c.template === 'tags' ? `<div class="cd-tags">${[...new Set((opts.stems || S.b.stems).map((s) => s.f))].slice(0, 5).map((fid) => snapF(fid, 120)).join('')}</div>` : '';
    return `<div class="${cls}" style="--paper:${c.paper}">${c.template === 'collage' ? '<span class="tape"></span>' : ''}${d}
      <div class="cd-to" dir="auto">${c.to ? esc(c.to) : `<span class="ph">${t.toPh}</span>`}</div>
      <div class="cd-msg" dir="auto">${c.message ? esc(c.message).replace(/\n/g, '<br>') : `<span class="ph">${t.bodyPh}</span>`}</div>
      ${tags}<div class="cd-from" dir="auto">${c.from ? esc(c.from) : `<span class="ph">${t.fromPh}</span>`}</div></div>`;
  }
  function envelopeBlock(c, open, opts = {}) {
    return `<div class="env-box${open ? ' open' : ''}">
      <div class="env-card">${cardHTML(c, opts)}</div>
      <div class="env-art">${ART.envelopeSVG(c.envStyle, c.envColor, open)}</div></div>`;
  }

  P.card = () => {
    if (!S.b.stems.length) { location.hash = '#studio'; return ''; }
    const t = T(), cd = t.cd, c = S.b.card;
    const papers = ['#FBF8F1', '#F4EADB', '#F3E6EA', '#E9EEE6', '#EFE6D2', '#E6E8F0'];
    const envCols = ['#3B2A4F', '#141018', '#7A1E2C', '#F4EFE6', '#2F5D50'];
    return `<div class="wrap page">${eyebrow(`${t.st.step} ${num(2)} ${t.st.of} ${num(3)}`)}<h1 class="h1">${cd.t}</h1><p class="lead narrow">${cd.p}</p>
      <div class="panel card-prev"><div class="cp-bouquet">${snapB(layoutOf(S.b), 480, 540)}</div>
        <div class="cp-env"><div class="cp-stage" id="cpStage">${envelopeBlock(c, S.envOpen)}</div>
        <button class="btn outline" id="envToggle">${ic('book')} ${S.envOpen ? cd.close : cd.open}</button></div></div>
      <div class="panel card-form">
        <h3 class="lbl2">${cd.occasion}</h3>
        <div class="occ-grid">${OCCASIONS.map((o) => `<button class="opt occ${c.occasion === o.id ? ' on' : ''}" data-occ="${o.id}" aria-pressed="${c.occasion === o.id}">${ART.doodle(o.id, 30)}<span>${S.lang === 'ar' ? o.ar : o.en}</span></button>`).join('')}</div>
        <div class="two"><label class="fld"><span>${cd.to}</span><input id="cTo" dir="auto" maxlength="40" value="${esc(c.to)}"></label><label class="fld"><span>${cd.from}</span><input id="cFrom" dir="auto" maxlength="40" value="${esc(c.from)}"></label></div>
        <label class="fld"><span class="fld-h">${cd.msg}<span class="mono small" id="cCount">${num(c.message.length)} / ${num(220)}</span></span><textarea id="cMsg" dir="auto" maxlength="220" rows="5" placeholder="${cd.ph}">${esc(c.message)}</textarea></label>
        <div class="fld-foot"><span class="small muted">${cd.dir}</span><button class="link" id="suggest">${ic('spark')} ${cd.suggest}</button></div>
        <h3 class="lbl2">${cd.design}</h3><p class="lbl3">${cd.template}</p>
        <div class="seg wide">${Object.keys(cd.templates).map((k) => `<button role="radio" aria-checked="${c.template === k}" data-tpl="${k}">${cd.templates[k]}</button>`).join('')}</div>
        <p class="lbl3">${cd.font}</p>
        <div class="font-row">${Object.keys(cd.fonts).map((k) => `<button class="opt font font-${k}${c.font === k ? ' on' : ''}" data-font="${k}" aria-pressed="${c.font === k}"><span class="aa">Aa أب</span><small>${cd.fonts[k]}</small></button>`).join('')}</div>
        <p class="lbl3">${cd.paper}</p>
        <div class="sw-row">${papers.map((p) => `<button class="sw-btn lg${c.paper === p ? ' on' : ''}" data-paper="${p}" style="--c:${p}" aria-label="${p}"></button>`).join('')}</div>
        <label class="toggle"><input type="checkbox" id="cDraw" ${c.drawings ? 'checked' : ''}><span class="tg"></span>${ic('leaf')} ${cd.drawings}</label>
        <p class="lbl3">${cd.envelope}</p>
        <div class="env-row">${Object.keys(cd.envs).map((k) => `<button class="opt env${c.envStyle === k ? ' on' : ''}" data-env="${k}" aria-pressed="${c.envStyle === k}"><span class="env-mini">${ART.envelopeSVG(k, c.envColor, false)}</span><span>${cd.envs[k]}</span></button>`).join('')}</div>
        <div class="sw-row">${envCols.map((p) => `<button class="sw-btn lg${c.envColor === p ? ' on' : ''}" data-envcol="${p}" style="--c:${p}" aria-label="${p}"></button>`).join('')}</div>
        <div class="form-nav"><a class="btn outline" href="#studio">${ic('back', 'flip-rtl')} ${cd.back}</a><a class="btn primary" href="#final">${cd.next} ${ic('arrow', 'flip-rtl')}</a></div>
      </div></div>`;
  };
  function refreshCardPreview() {
    const st = $('#cpStage'); if (st) { st.innerHTML = envelopeBlock(S.b.card, S.envOpen); FL.hydrate(st); }
    saveDraft();
  }

  // ---------- FINAL ----------
  P.final = () => {
    if (!S.b.stems.length) { location.hash = '#studio'; return ''; }
    const t = T(), fn = t.fn;
    return `<div class="wrap page">${eyebrow(`${t.st.step} ${num(3)} ${t.st.of} ${num(3)}`)}<h1 class="h1">${fn.t}</h1>
      ${giftStage(S.b, S.finalOpen)}
      <div class="final-actions">
        <button class="btn primary" id="sendGift">${ic('share')} ${fn.send}</button><button class="btn outline" id="see3d">${ic('spark')} ${fn.see3d}</button>
        <button class="btn outline" id="saveImg">${ic('dl')} ${fn.img}</button><button class="btn outline" id="openJ">${ic('book')} ${fn.save}</button>
        <button class="link" id="replay">${ic('replay')} ${fn.replay}</button></div>
      <div class="final-sub"><a class="link" href="#card">${ic('pen')} ${fn.editCard}</a><a class="link" href="#studio">${ic('back', 'flip-rtl')} ${fn.editBouquet}</a></div>
      <div id="jForm">${S.journalForm ? journalForm() : ''}</div></div>`;
  };
  function giftStage(b, open) {
    const fn = T().fn;
    return `<div class="gift-stage">
      <div class="arches" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="gs-bouquet" id="gsBouquet"><span class="view-hint">${T().fn.dragHint}</span><div class="meaning-pop" id="mPop" hidden></div></div>
      <div class="gs-env"><div class="gs-env-in" id="gsEnv">${envelopeBlock(b.card, open, { stems: b.stems })}</div>
        <button class="btn primary sm" id="gsOpen">${ic('mail')} ${open ? fn.close : fn.open}</button><p class="small muted">${fn.tap}</p></div></div>`;
  }
  function bindGiftStage(b) {
    const gs = $('#gsBouquet');
    const stg = mount(gs, { orbit: true, autoRotate: true, autoRotateSpeed: 0.7, pad: 1.12, fov: 28 });
    stg.setBouquet(layoutOf(b));
    stg.replay();
    S.giftStage = stg;
    let down = null;
    gs.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    gs.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const hit = stg.pick(e.clientX, e.clientY), pop = $('#mPop');
      if (!hit || !hit.fid) { pop.hidden = true; return; }
      const f = byId[hit.fid], pr = gs.getBoundingClientRect();
      pop.innerHTML = `<b>${esc(fname(f))}</b><em>${esc(L(f.m))}</em><small>${esc(L(f.d))}</small>`;
      pop.style.left = (e.clientX - pr.left) + 'px'; pop.style.top = (e.clientY - pr.top) + 'px'; pop.hidden = false;
    });
    $('#gsOpen').addEventListener('click', () => {
      const open = !$('.env-box', $('#gsEnv')).classList.contains('open');
      $('#gsEnv').innerHTML = envelopeBlock(b.card, open, { stems: b.stems }); FL.hydrate($('#gsEnv'));
      $('#gsOpen').innerHTML = `${ic('mail')} ${open ? T().fn.close : T().fn.open}`;
      if (b === S.b) S.finalOpen = open;
    });
  }
  function journalForm() {
    const fn = T().fn;
    return `<form class="panel j-form" id="jf"><h2 class="h2">${fn.jt}</h2><div class="two">
      <label class="fld"><span>${fn.name}</span><input name="name" dir="auto" maxlength="60" required placeholder="${fn.namePh}"></label>
      <label class="fld"><span>${fn.memory}</span><input name="memory" dir="auto" maxlength="60" placeholder="${fn.memoryPh}"></label></div>
      <label class="fld"><span>${fn.note}</span><input name="note" dir="auto" maxlength="140"></label>
      <div class="form-nav start"><button class="btn primary" type="submit">${ic('save')} ${fn.saveBtn}</button><button class="link" type="button" id="jCancel">${fn.cancel}</button></div></form>`;
  }

  // ---------- share links ----------
  function encodeGift(b) {
    const o = { s: b.stems.map((s) => [s.f, Math.round(s.x), Math.round(s.y), Math.round(s.rot || 0), +(s.scale || 1).toFixed(2), s.z || 0]), d: b.design, c: b.card };
    const bytes = new TextEncoder().encode(JSON.stringify(o));
    let bin = ''; bytes.forEach((x) => { bin += String.fromCharCode(x); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeGift(str) {
    try {
      const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      const stems = (o.s || []).filter((a) => byId[a[0]]).slice(0, MAX).map((a, i) => ({ id: 'g' + i, f: a[0], x: +a[1], y: +a[2], rot: +a[3], scale: +a[4] || 1, z: +a[5] || 0 }));
      if (!stems.length) return null;
      return { stems, design: { ...defaultDesign(), ...(o.d || {}) }, card: { ...defaultCard(), ...(o.c || {}) } };
    } catch (e) { return null; }
  }
  function giftLink(b) { return location.href.split('#')[0] + '#gift=' + encodeGift(b); }
  function showShare(b) {
    const fn = T().fn, link = giftLink(b);
    openModal(`<div class="share-box"><h2 class="h2">${fn.linkT}</h2><p class="muted">${fn.linkP}</p><input class="link-in" readonly value="${esc(link)}" aria-label="${fn.linkT}">
      <div class="form-nav start"><button class="btn primary" id="cpLink">${fn.copy}</button>${navigator.share ? `<button class="btn outline" id="natShare">${fn.share}</button>` : ''}</div></div>`, 'sm');
    $('#cpLink').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(link); } catch (e) { const i = $('.link-in'); i.select(); document.execCommand('copy'); }
      toast(fn.copied);
    });
    const ns = $('#natShare'); if (ns) ns.addEventListener('click', () => navigator.share({ title: T().brand, url: link }).catch(() => {}));
  }

  P.gift = () => {
    const g = T().gift, b = S.giftB;
    if (!b) return `<div class="wrap page"><div class="empty-box dashed"><h1 class="h2">${g.bad}</h1><a class="btn primary" href="#home">${T().nav.home}</a></div></div>`;
    return `<div class="wrap page">${eyebrow(g.eye)}<h1 class="h1">${b.card.to ? `${g.tTo} <em dir="auto">${esc(b.card.to)}</em>` : g.t}</h1>${b.card.from ? `<p class="lead">${g.from} <span dir="auto">${esc(b.card.from)}</span></p>` : ''}
      ${giftStage(b, false)}<div class="final-actions"><button class="btn primary" id="see3d">${ic('spark')} ${T().fn.see3d}</button><a class="btn outline" href="#studio" id="makeBack">${g.make}</a></div></div>`;
  };

  // ---------- save image ----------
  async function saveImage(b) {
    const url = await FL.exportPNG(layoutOf(b), 1000, 1200);
    const img = new Image();
    await new Promise((r) => { img.onload = r; img.src = url; });
    const W = 1200, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#F4F5F8'); bg.addColorStop(1, '#E6E9EE'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const glow = x.createRadialGradient(W / 2, H * 0.52, 40, W / 2, H * 0.52, 640); glow.addColorStop(0, 'rgba(239,179,200,.5)'); glow.addColorStop(1, 'rgba(239,179,200,0)'); x.fillStyle = glow; x.fillRect(0, 0, W, H);
    x.drawImage(img, 100, 90, 1000, 1200);
    const gold = x.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0); gold.addColorStop(0, '#F7E7B0'); gold.addColorStop(0.5, '#E2C27A'); gold.addColorStop(1, '#B98E4A');
    x.strokeStyle = gold; x.lineWidth = 1.5; x.strokeRect(40, 40, W - 80, H - 80);
    x.fillStyle = gold; x.textAlign = 'center'; x.font = '500 54px "Cormorant Garamond", "Reem Kufi", serif'; x.fillText(T().brand, W / 2, H - 130);
    x.fillStyle = '#5C5866'; x.font = 'italic 28px "Cormorant Garamond", "Reem Kufi", serif'; x.fillText(T().tagline, W / 2, H - 86);
    cv.toBlob((blob) => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'petalia-bouquet.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(T().fn.imgDone);
    }, 'image/png');
  }

  // ---------- 3D viewer ----------
  function open3D(b) {
    const v = T().v3;
    openModal(`<div class="v3" id="v3"><div class="v3-stage" id="v3Stage">
      <div class="v3-loading" id="v3Load"><span class="spinner"></span><p class="disp">${v.loading}</p></div><div class="meaning-pop" id="v3Pop" hidden></div></div>
      <p class="v3-hint" id="v3Hint">${v.hint}</p><button class="btn primary sm v3-btn" id="v3Btn">${ic('mail')} ${v.open}</button>
      <div class="v3-card" id="v3Card" hidden></div></div>`, 'xl');
    const host = $('#v3Stage');
    const stg = new FL.Stage(host, { orbit: true, zoom: true, autoRotate: true, autoRotateSpeed: 1.1, pad: 1.16, fov: 30 });
    stg.setBouquet(b.design.arrange === 'smart' ? layoutOf(b) : b); stg.replay();
    setTimeout(() => { const ld = $('#v3Load'); if (ld) ld.classList.add('done'); }, 500);
    let down = null, flipped = false;
    host.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    host.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const hit = stg.pick(e.clientX, e.clientY), pop = $('#v3Pop');
      if (!hit || !hit.fid) { pop.hidden = true; return; }
      const f = byId[hit.fid], sr = host.getBoundingClientRect();
      pop.innerHTML = `<b>${esc(fname(f))}</b><em>${esc(L(f.m))}</em><small>${esc(L(f.d))}</small>`;
      pop.style.left = (e.clientX - sr.left) + 'px'; pop.style.top = (e.clientY - sr.top) + 'px'; pop.hidden = false;
    });
    function cardFace() {
      const v3 = T().v3;
      if (!flipped) return `<div class="v3-card-in">${cardHTML(b.card, { stems: b.stems })}</div><div class="form-nav center"><button class="btn primary" id="v3Flip">${v3.flip}</button><button class="btn outline" id="v3Close">${ic('close')} ${v3.toBouquet}</button></div>`;
      const uniq = [...new Set(b.stems.map((s) => s.f))];
      return `<div class="v3-card-in"><div class="card-paper meanings" style="--paper:${b.card.paper}"><h3 class="disp">${v3.meanT}</h3><ul>${uniq.map((fid) => `<li><b>${esc(fname(byId[fid]))}</b><span class="lead-dots"></span><em>${esc(L(byId[fid].m))}</em></li>`).join('')}</ul></div></div>
        <div class="form-nav center"><button class="btn primary" id="v3Flip">${v3.back}</button><button class="btn outline" id="v3Close">${ic('close')} ${v3.toBouquet}</button></div>`;
    }
    function showCard() {
      const c = $('#v3Card'); c.hidden = false; c.innerHTML = cardFace(); FL.hydrate(c);
      $('#v3Btn').hidden = true;
      $('#v3Flip').addEventListener('click', () => {
        flipped = !flipped; c.classList.add('flip');
        setTimeout(() => { c.classList.remove('flip'); showCard(); }, 200);
      });
      $('#v3Close').addEventListener('click', () => {
        c.hidden = true; const bt = $('#v3Btn'); bt.hidden = false; bt.innerHTML = `${ic('replay')} ${T().v3.flip}`;
      });
    }
    $('#v3Btn').addEventListener('click', () => { const bt = $('#v3Btn'); flipped = bt.dataset.opened === '1'; bt.dataset.opened = '1'; showCard(); });
    modalCleanup = () => stg.dispose();
  }

  // ---------- modal ----------
  let modalCleanup = null, lastFocus = null;
  function openModal(html, size = '') {
    closeModal();
    lastFocus = document.activeElement;
    const m = document.createElement('div');
    m.className = 'modal-bg'; m.id = 'modal';
    m.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true"><button class="circle-btn modal-x" id="mClose" aria-label="${T().close}">${ic('close')}</button>${html}</div>`;
    document.body.appendChild(m); document.body.classList.add('no-scroll');
    m.addEventListener('click', (e) => { if (e.target === m) closeModal(); });
    $('#mClose').addEventListener('click', closeModal);
    setTimeout(() => { const b = $('#mClose'); if (b) b.focus(); }, 30);
  }
  function closeModal() {
    const m = $('#modal'); if (!m) return;
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    m.remove(); document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openFlower(id, list) {
    const ids = list || FLOWERS.map((f) => f.id), i = ids.indexOf(id), f = byId[id], l = T().lib;
    openModal(`<div class="fm"><div class="fm-art"><div class="fm-stage" id="fmStage"></div><p class="mono small">No. ${String(f.no).padStart(2, '0')} · <em>${esc(f.en)}</em></p></div>
      <div class="fm-txt"><h2 class="h1 sm">${esc(fname(f))}</h2><p class="fm-alt" lang="${S.lang === 'ar' ? 'en' : 'ar'}">${esc(S.lang === 'ar' ? f.en : f.ar)}</p>
      <p class="mono lbl">${l.meaning}</p><p class="fm-mean">${esc(L(f.m))}</p><p class="lead">${esc(L(f.d))}</p>
      <h3 class="lbl2">${l.colours}</h3><ul class="fm-cols">${f.c.map((c) => `<li><i style="background:${c[0]}"></i><b>${esc(S.lang === 'ar' ? c[2] : c[1])}</b> <span>${esc(S.lang === 'ar' ? c[4] : c[3])}</span></li>`).join('')}</ul>
      <div class="fact"><p class="mono small">${l.fact}</p><p>${esc(L(f.fact))}</p></div>
      <div class="chips">${f.feel.map((k) => { const fe = FEELINGS.find((x) => x.id === k); return `<a class="chip" href="#feelings" data-feel="${k}">${S.lang === 'ar' ? fe.ar : fe.en}</a>`; }).join('')}</div>
      <div class="fm-foot"><button class="btn primary" id="fmAdd">${ic('plus')} ${l.add}</button><span class="fm-nav"><button class="circle-btn" id="fmPrev" aria-label="${l.prev}">${ic('back', 'flip-rtl')}</button><button class="circle-btn" id="fmNext" aria-label="${l.next}">${ic('arrow', 'flip-rtl')}</button></span></div></div></div>`, 'lg');
    const fst = new FL.Stage($('#fmStage'), { orbit: true, autoRotate: true, autoRotateSpeed: 1.6, pad: 1.15, fov: 30, ground: false });
    fst.setFlower(f);
    modalCleanup = () => fst.dispose();
    $('#fmPrev').addEventListener('click', () => openFlower(ids[(i - 1 + ids.length) % ids.length], ids));
    $('#fmNext').addEventListener('click', () => openFlower(ids[(i + 1) % ids.length], ids));
    $('#fmAdd').addEventListener('click', () => { if (addFlower(id)) { closeModal(); toast(`${fname(f)} — ${l.added}`); location.hash = '#studio'; } });
    $$('#modal [data-feel]').forEach((a) => a.addEventListener('click', () => { S.feeling = a.dataset.feel; closeModal(); }));
  }

  // ---------- router ----------
  function route() {
    const h = location.hash.replace(/^#/, '');
    if (h.startsWith('gift=')) { S.giftB = decodeGift(h.slice(5)); return 'gift'; }
    return P[h] && h !== 'gift' ? h : 'home';
  }
  function render() {
    const r = route(), t = T();
    document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t.brand} · ${t.tagline}`;
    $('#skip').textContent = t.skip;
    $('#hdr').innerHTML = header(r);
    document.body.dataset.route = r;
    const html = P[r]();
    if (!html) return;
    killStages();
    $('#main').innerHTML = html;
    bindPage(r);
    FL.hydrate(document);
  }
  let lastRoute = null;
  window.addEventListener('hashchange', () => {
    const r = route(); closeModal();
    if (r !== 'final') S.journalForm = false;
    render(); if (r !== lastRoute) window.scrollTo(0, 0); lastRoute = r;
  });

  // ---------- events ----------
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('#modal')) closeModal(); else { const m = $('#menu'); if (m && !m.hidden) toggleMenu(false); } }
  });
  function toggleMenu(open) {
    const m = $('#menu'), b = $('#menuBtn'); if (!m) return;
    m.hidden = !open; b.setAttribute('aria-expanded', String(open)); b.innerHTML = ic(open ? 'close' : 'menu');
  }

  function bindPage(r) {
    $('#langBtn').addEventListener('click', () => { S.lang = S.lang === 'en' ? 'ar' : 'en'; store.set(LS.lang, S.lang); render(); });
    const mb = $('#menuBtn'); if (mb) mb.addEventListener('click', () => toggleMenu($('#menu').hidden));
    $$('[data-flower]').forEach((b) => b.addEventListener('click', () => {
      const list = r === 'library' ? $$('.plate').map((p) => p.dataset.flower) : null; openFlower(b.dataset.flower, list);
    }));
    $$('[data-feel]').forEach((a) => a.addEventListener('click', () => { S.feeling = a.dataset.feel; }));

    if (r === 'home') {
      const hs = mount($('#heroStage'), { spin: 0.0025, float: true, pedestal: true, pad: 1.02, fov: 28, static: true, dpr: 1.75 });
      hs.setBouquet(heroState());
      requestAnimationFrame(() => setTimeout(() => { const h = $('.hero'); if (h) h.classList.add('open'); }, 250));
    }
    if (r === 'library') {
      const q = $('#libQ');
      q.addEventListener('input', () => { S.libQ = q.value; const pos = q.selectionStart; render(); const n = $('#libQ'); n.focus(); n.setSelectionRange(pos, pos); });
      $$('[data-libtype]').forEach((b) => b.addEventListener('click', () => { S.libType = b.dataset.libtype; render(); }));
      $$('[data-libfeel]').forEach((b) => b.addEventListener('click', () => { S.libFeel = S.libFeel === b.dataset.libfeel ? null : b.dataset.libfeel; render(); }));
      const c = $('#libClear'); if (c) c.addEventListener('click', () => { S.libQ = ''; S.libType = 'all'; S.libFeel = null; render(); });
    }
    if (r === 'gallery') {
      $$('[data-g3d]').forEach((b) => b.addEventListener('click', () => { const g = GALLERY.find((x) => x.id === b.dataset.g3d); open3D({ ...galleryState(g), card: { ...defaultCard(), occasion: 'love' } }); }));
      $$('[data-gedit]').forEach((b) => b.addEventListener('click', () => {
        const g = GALLERY.find((x) => x.id === b.dataset.gedit), st = galleryState(g);
        if (S.b.stems.length) pushHist();
        S.b.stems = st.stems.map((s) => ({ ...s, id: newId() })); S.b.design = { ...st.design, arrange: 'free' }; S.b.freeLayout = null; S.sel = null;
        saveDraft(); location.hash = '#studio';
      }));
    }
    if (r === 'feelings') {
      $$('[data-feeling]').forEach((b) => b.addEventListener('click', () => { S.feeling = b.dataset.feeling; render(); }));
      $$('[data-addflower]').forEach((b) => b.addEventListener('click', () => { const f = byId[b.dataset.addflower]; if (addFlower(f.id)) { toast(`${fname(f)} — ${T().lib.added}`); location.hash = '#studio'; } }));
      $('#feelStart').addEventListener('click', () => {
        const fe = FEELINGS.find((f) => f.id === S.feeling), st = feelingState(fe);
        if (S.b.stems.length) pushHist();
        S.b.stems = st.stems.map((s) => ({ ...s, id: newId() })); S.b.design = { ...S.b.design, arrange: 'smart' }; S.sel = null;
        saveDraft(); location.hash = '#studio';
      });
    }
    if (r === 'journal') {
      const items = () => store.get(LS.journal, []);
      $$('[data-jdel]').forEach((b) => b.addEventListener('click', () => { if (!confirm(T().jr.delQ)) return; store.set(LS.journal, items().filter((e) => e.id !== b.dataset.jdel)); render(); }));
      $$('[data-jopen]').forEach((b) => b.addEventListener('click', () => { const e = items().find((x) => x.id === b.dataset.jopen); if (!e) return; S.b = JSON.parse(JSON.stringify(e.b)); saveDraft(); location.hash = '#final'; }));
      $$('[data-j3d]').forEach((b) => b.addEventListener('click', () => { const e = items().find((x) => x.id === b.dataset.j3d); if (e) open3D(layoutOf(e.b) && { ...e.b, stems: layoutOf(e.b).stems }); }));
    }
    if (r === 'studio') {
      drawCanvas(); bindCanvas();
      $$('.pal-item').forEach((b) => {
        b.addEventListener('click', () => { if (addFlower(b.dataset.pal)) { drawCanvas(); updateInfo(); } });
        b.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', b.dataset.pal); e.dataTransfer.effectAllowed = 'copy'; });
        b.addEventListener('mouseenter', () => { S.palInfo = b.dataset.pal; updateInfo(); });
        b.addEventListener('focus', () => { S.palInfo = b.dataset.pal; updateInfo(); });
      });
      $$('[data-paltype]').forEach((b) => b.addEventListener('click', () => { S.palType = b.dataset.paltype; render(); }));
      $$('.tool').forEach((b) => b.addEventListener('click', () => tools[b.dataset.tool]()));
      const D = S.b.design;
      const setD = (fn) => { pushHist(); fn(); saveDraft(); const y = window.scrollY; render(); window.scrollTo(0, y); };
      $$('[data-display]').forEach((b) => b.addEventListener('click', () => setD(() => { D.display = b.dataset.display; })));
      $$('[data-shape]').forEach((b) => b.addEventListener('click', () => setD(() => { D.shape = b.dataset.shape; })));
      $$('[data-material]').forEach((b) => b.addEventListener('click', () => setD(() => { D.material = b.dataset.material; })));
      $$('[data-vcol]').forEach((b) => b.addEventListener('click', () => setD(() => { D.vaseColor = b.dataset.vcol; })));
      const va = $('#vAny'); if (va) va.addEventListener('change', () => setD(() => { D.vaseColor = va.value; }));
      const ra = $('#ribAdd'); if (ra) ra.addEventListener('click', () => setD(() => { D.ribbons.push({ style: 'bow', color: '#B7412C' }); }));
      $$('[data-ribdel]').forEach((b) => b.addEventListener('click', () => setD(() => { D.ribbons.splice(+b.dataset.ribdel, 1); })));
      $$('[data-ribstyle]').forEach((b) => b.addEventListener('click', () => { const [i, k] = b.dataset.ribstyle.split(':'); setD(() => { D.ribbons[+i].style = k; }); }));
      $$('[data-ribcol]').forEach((b) => b.addEventListener('click', () => { const [i, c] = b.dataset.ribcol.split(':'); setD(() => { D.ribbons[+i].color = c; }); }));
      $$('[data-ribany]').forEach((inp) => inp.addEventListener('change', () => setD(() => { D.ribbons[+inp.dataset.ribany].color = inp.value; })));
      $$('[data-arrange]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.arrange; if (D.arrange === k) return;
        setD(() => {
          if (k === 'smart') { S.b.freeLayout = JSON.parse(JSON.stringify(S.b.stems)); }
          else if (S.b.freeLayout) { const keep = new Set(S.b.stems.map((s) => s.id)); const fl = S.b.freeLayout.filter((s) => keep.has(s.id)); S.b.stems = S.b.stems.map((s) => fl.find((x) => x.id === s.id) || s); }
          D.arrange = k;
        });
      }));
      $('#toCard').addEventListener('click', () => { if (!S.b.stems.length) { toast(T().st.needOne); return; } location.hash = '#card'; });
    }
    if (r === 'card') {
      const c = S.b.card;
      $('#envToggle').addEventListener('click', () => { S.envOpen = !S.envOpen; refreshCardPreview(); $('#envToggle').innerHTML = `${ic('book')} ${S.envOpen ? T().cd.close : T().cd.open}`; });
      const live = (id, key) => { const el = $(id); el.addEventListener('input', () => { c[key] = el.value; if (key === 'message') $('#cCount').textContent = `${num(el.value.length)} / ${num(220)}`; if (!S.envOpen) { S.envOpen = true; $('#envToggle').innerHTML = `${ic('book')} ${T().cd.close}`; } refreshCardPreview(); }); };
      live('#cTo', 'to'); live('#cFrom', 'from'); live('#cMsg', 'message');
      const rr = (fn) => { fn(); saveDraft(); const y = window.scrollY; render(); window.scrollTo(0, y); };
      $$('[data-occ]').forEach((b) => b.addEventListener('click', () => rr(() => { c.occasion = b.dataset.occ; })));
      $$('[data-tpl]').forEach((b) => b.addEventListener('click', () => rr(() => { c.template = b.dataset.tpl; })));
      $$('[data-font]').forEach((b) => b.addEventListener('click', () => rr(() => { c.font = b.dataset.font; })));
      $$('[data-paper]').forEach((b) => b.addEventListener('click', () => rr(() => { c.paper = b.dataset.paper; })));
      $$('[data-env]').forEach((b) => b.addEventListener('click', () => rr(() => { c.envStyle = b.dataset.env; })));
      $$('[data-envcol]').forEach((b) => b.addEventListener('click', () => rr(() => { c.envColor = b.dataset.envcol; })));
      $('#cDraw').addEventListener('change', (e) => rr(() => { c.drawings = e.target.checked; }));
      let si = 0;
      $('#suggest').addEventListener('click', () => {
        const list = SUGGEST[c.occasion] || SUGGEST.love; const pick = list[si++ % list.length];
        c.message = L(pick); const ta = $('#cMsg'); ta.value = c.message; ta.dispatchEvent(new Event('input'));
      });
    }
    if (r === 'final') {
      bindGiftStage(S.b);
      $('#see3d').addEventListener('click', () => open3D({ ...S.b, stems: layoutOf(S.b).stems }));
      $('#sendGift').addEventListener('click', () => showShare({ ...S.b, stems: layoutOf(S.b).stems }));
      $('#saveImg').addEventListener('click', () => saveImage(S.b));
      $('#replay').addEventListener('click', () => { if (S.giftStage) S.giftStage.replay(); });
      $('#openJ').addEventListener('click', () => { S.journalForm = true; $('#jForm').innerHTML = journalForm(); bindJForm(); $('#jf input').focus(); $('#jForm').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      if (S.journalForm) bindJForm();
    }
    if (r === 'gift' && S.giftB) {
      bindGiftStage(S.giftB);
      $('#see3d').addEventListener('click', () => open3D(S.giftB));
    }
  }
  function bindJForm() {
    $('#jCancel').addEventListener('click', () => { S.journalForm = false; $('#jForm').innerHTML = ''; });
    $('#jf').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), items = store.get(LS.journal, []);
      items.unshift({ id: 'j' + Date.now(), name: fd.get('name').trim(), memory: fd.get('memory').trim(), note: fd.get('note').trim(), at: Date.now(), b: JSON.parse(JSON.stringify(S.b)) });
      store.set(LS.journal, items); S.journalForm = false; $('#jForm').innerHTML = ''; toast(T().fn.saved);
    });
  }

  // boot
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${ART.DEFS}</svg>`);
  lastRoute = route();
  render();
  window.__petalia = { S, addFlower, encodeGift, decodeGift, saveImage }; // test hook
})();
