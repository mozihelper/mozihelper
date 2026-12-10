/* ══════════════════════════════════════════════════════════════════════
   MoziHelper · mozi-app.js — общая часть страниц нового дизайна.
   • выбирает экран: телефон (< 900 px) или компьютер (≥ 900 px);
   • тема, цвет, тёплый оттенок, размер — общие ключи la_* для всех страниц;
   • «Настройки» на телефоне — экран поверх страницы (как в макете);
   • адреса страниц, прогресс «Знаю», «Продолжить», сохранение файлов
     для чтения без интернета, установка и обновление приложения.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var VERSION = 147;
  var H = document.documentElement, D = document;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch (e) {} }

  var MZ = window.MZ = { version: VERSION };

  /* ── тема ── */
  MZ.th = function () { return H.getAttribute('data-theme') === 'paper' ? 'd' : 'n'; };
  MZ.mode = function () { return get('la_tmode') === 'auto' ? 'a' : MZ.th(); };
  function paintBars() {
    var bg = { n: '#0b0b0d', d: '#f2f2f7', nw: '#14100c', dw: '#f4ecdd' }[MZ.th() + (get('la_warm') === '1' ? 'w' : '')];
    var list = D.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < list.length; i++) list[i].parentNode.removeChild(list[i]);
    var m = D.createElement('meta'); m.name = 'theme-color'; m.content = bg; D.head.appendChild(m);
  }
  MZ.paintBars = paintBars;
  var lastAW = null;
  function applyAttrs() {
    var w = get('la_warm') === '1';
    var aw = (get('la_acc') || 'b') + (w ? 'w' : '');
    /* чертежи живых доказательств следят за data-theme: при смене цвета или тёплого оттенка — тоже перерисовать */
    if (lastAW !== null && lastAW !== aw) setTimeout(function () { H.setAttribute('data-theme', H.getAttribute('data-theme') || 'dusk'); }, 0);
    lastAW = aw;
    if (w) H.setAttribute('data-warm', '1'); else H.removeAttribute('data-warm');
    var a = get('la_acc'); H.setAttribute('data-acc', /^[bov]$/.test(a || '') ? a : 'b');
    var sv = get('la_save') === '1', an = get('la_anim') !== '0';
    if (sv) H.setAttribute('data-save', '1'); else H.removeAttribute('data-save');
    H.setAttribute('data-motion', (sv || !an) ? 'calm' : 'full');
  }
  MZ.setTh = function (t, mode) {
    var v = t === 'd' ? 'paper' : 'dusk';
    put('la_theme', v);
    put('la_tmode', mode === 'a' ? 'auto' : null);
    if (H.getAttribute('data-theme') !== v) H.setAttribute('data-theme', v);
    paintBars();
  };
  /* после каждой отрисовки экрана: тема из состояния экрана → вся страница */
  MZ.sync = function (inst) {
    var st = inst && inst.state; if (!st) return;
    if (st.th && st.th !== MZ.th()) MZ.setTh(st.th, st.mode);
    else if (st.mode && (st.mode === 'a') !== (get('la_tmode') === 'auto')) MZ.setTh(st.th, st.mode);
    applyAttrs();
  };

  /* ── адреса ── */
  var URL = {
    Main: 'index.html', Menu: 'index.html', Desktop: 'index.html',
    Tickets: 'algebra-sem1.html', DesktopTk: 'algebra-sem1.html', Ticket: 'algebra-sem1.html', TicketAa: 'algebra-sem1.html',
    Tickets2: 'algebra-sem2.html', DeskTk2: 'algebra-sem2.html', Ticket79: 'algebra-sem2.html',
    Prep: 'algebra-sem1.html#prep', DeskPrep: 'algebra-sem1.html#prep', Quiz: 'algebra-sem1.html#prep', DeskQuiz: 'algebra-sem1.html#prep',
    Task: 'algebra-sem1.html#prep', DeskTask: 'algebra-sem1.html#prep',
    Demo: 'algebra-sem2.html#demo', DeskDemo: 'algebra-sem2.html#demo', Basics: 'algebra-sem2.html#basics', DeskBasics: 'algebra-sem2.html#basics',
    Lectures: 'lekcii-sem1.html', Lectures2: 'lekcii-sem2.html', DeskLect: 'lekcii-sem1.html',
    Literature: 'literatura.html', DeskLit: 'literatura.html', Notation: 'oboznacheniya.html', DeskNota: 'oboznacheniya.html',
    Links: 'links.html', DeskLinks: 'links.html', Settings: '#settings'
  };
  MZ.url = function (n) { return URL[n] || 'index.html'; };
  MZ.urls = function (o) { for (var k in o) URL[k] = o[k]; };

  /* ── прогресс «Знаю» и «Продолжить» ── */
  var PK = { 1: 'la_prog_s1_66', 2: 'la_prog' }, TOT = { 1: 66, 2: 93 };
  MZ.prog = function (sem) { try { return JSON.parse(get(PK[sem]) || '{}') || {}; } catch (e) { return {}; } };
  MZ.known = function (sem) { var p = MZ.prog(sem), n = 0; for (var k in p) if (p[k] === 'know' && +k <= TOT[sem]) n++; return n; };
  MZ.total = function (sem) { return TOT[sem]; };
  MZ.resume = function () {
    var r = null;
    try { r = JSON.parse(get('la_resume') || 'null'); } catch (e) {}
    if (!r) { /* старые записи без времени: берём ту, что есть */
      var a = null, b = null;
      try { a = JSON.parse(get('la_last_66') || 'null'); } catch (e) {}
      try { b = JSON.parse(get('la_last') || 'null'); } catch (e) {}
      if (a) { r = a; r.sem = 1; } else if (b) { r = b; r.sem = 2; }
    }
    if (!r || !r.href) return null;
    var m = /#b(\d+)/.exec(r.href); if (!m) return null;
    r.n = +m[1]; r.sem = r.sem || (/sem2/.test(r.href) ? 2 : 1);
    return r;
  };
  MZ.knownList = function (sem) { var p = MZ.prog(sem), a = []; for (var k in p) if (p[k] === 'know' && +k <= TOT[sem]) a.push(+k); return a; };
  MZ.setKnow = function (sem, n, on) { var p = MZ.prog(sem); if (on) p[n] = 'know'; else p[n] = 'read'; put(PK[sem], JSON.stringify(p)); };
  MZ.markRead = function (sem, n) { var p = MZ.prog(sem); if (p[n] !== 'know' && p[n] !== 'read') { p[n] = 'read'; put(PK[sem], JSON.stringify(p)); } };
  MZ.remember = function (sem, n, title) {
    var pad = (n < 10 ? '0' : '') + n;
    put(sem === 1 ? 'la_last_66' : 'la_last', JSON.stringify({ href: 'algebra-sem' + sem + '.html#b' + n, title: 'Вопрос ' + pad + ' · ' + title }));
  };
  var QK = { 1: 'la_quiz_s1', 2: 'la_quiz' };
  MZ.quizRes = function (sem) { try { return JSON.parse(get(QK[sem]) || '{}') || {}; } catch (e) { return {}; } };
  MZ.saveQuiz = function (sem, n, r) { var a = MZ.quizRes(sem); a[n] = r; put(QK[sem], JSON.stringify(a)); };

  /* ── карточки билетов: отдельный файл на семестр, грузится один раз ── */
  var CW = {};
  MZ.cardsReady = function (sem, defs, q) {
    var w = CW[sem] || (CW[sem] = {});
    if (defs && !D.getElementById('mz-defs' + sem)) { var box = D.createElement('div'); box.id = 'mz-defs' + sem; box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; box.innerHTML = defs; D.body.appendChild(box); }
    w.data = q; if (w.res) w.res(q);
  };
  MZ.cards = function (sem) {
    var w = CW[sem] || (CW[sem] = {});
    if (w.data) return Promise.resolve(w.data);
    if (!w.p) {
      w.p = new Promise(function (res) { w.res = res; });
      var s = D.createElement('script'); s.src = 'cards-sem' + sem + '.js'; s.async = true;
      s.onerror = function () { w.p = null; MZ.toast('Нет связи — текст билета не загрузился'); };
      D.head.appendChild(s);
    }
    return w.p;
  };
  /* вставить билет в контейнер: формулы уже готовы, скрипты живых доказательств — запускаем */
  MZ.fillCard = function (host, sem, n, q) {
    var c = q && q[n]; if (!host || !c) return false;
    host.innerHTML = '<div class="q-card open" data-q="' + n + '">' + c[0] + '</div>';
    if (c[2]) c[2].forEach(function (code) { var s = D.createElement('script'); s.text = code; host.appendChild(s); });
    host.__q = sem + ':' + n;
    return true;
  };
  /* раскрытие «Доказательства» внутри вставленного текста */
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.mzc-pb') : null; if (!b) return;
    var pf = b.parentNode, on = !pf.classList.contains('on');
    pf.classList.toggle('on', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
    var h = b.querySelector('.mzc-ph'); if (h) h.textContent = on ? 'скрыть' : 'показать';
    var ev; try { ev = new CustomEvent('mzproof', { bubbles: true }); } catch (x) { ev = D.createEvent('Event'); ev.initEvent('mzproof', true, true); }
    pf.dispatchEvent(ev);
  });

  MZ.resetKnow = function () {
    [1, 2].forEach(function (s) {
      var p = MZ.prog(s), ch = false;
      for (var k in p) if (p[k] === 'know') { p[k] = 'read'; ch = true; }
      if (ch) put(PK[s], JSON.stringify(p));
    });
  };
  MZ.knowLabel = function () {
    var a = MZ.known(1), b = MZ.known(2);
    return (a + b) ? '1 семестр: знаю ' + a + ' из 66 · 2 семестр: ' + b + ' из 93' : 'Отметок пока нет';
  };

  /* ── установка и обновление ── */
  MZ.inApp = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; };
  MZ.install = function () { if (typeof window.moziInstall === 'function') window.moziInstall(); };
  MZ.checkUpdate = function (cb) {
    if (!('serviceWorker' in navigator)) { cb('ok'); return; }
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) { cb('ok'); return; }
      reg.update().then(function () {
        var w = reg.installing || reg.waiting;
        if (!w) { cb('ok'); return; }
        cb('new');
        var go = function () { location.reload(); };
        if (w.state === 'installed' || w.state === 'activated') setTimeout(go, 500);
        else w.addEventListener('statechange', function () { if (w.state === 'installed' || w.state === 'activated') setTimeout(go, 500); });
      }, function () { cb('off'); });
    }, function () { cb('ok'); });
  };

  /* ── файлы для чтения без интернета (тот же кэш, что у service worker: mozi-files) ── */
  MZ.saved = function (urls) {
    if (!window.caches) return Promise.resolve({});
    return caches.open('mozi-files').then(function (c) {
      return Promise.all(urls.map(function (u) { return c.match(u).then(function (r) { return [u, !!r]; }); }));
    }).then(function (pairs) { var o = {}; pairs.forEach(function (p) { o[p[0]] = p[1]; }); return o; }, function () { return {}; });
  };
  MZ.save = function (urls) {
    if (!window.caches) return Promise.reject(new Error('no cache'));
    return caches.open('mozi-files').then(function (c) {
      return Promise.all(urls.map(function (u) {
        return fetch(u, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(r.status); return c.put(u, r); });
      }));
    });
  };

  /* ── скрипты по требованию (база квизов, задачи) и формулы в них ── */
  var LS = {};
  MZ.load = function (src) {
    if (LS[src]) return LS[src];
    return (LS[src] = new Promise(function (res, rej) {
      var s = D.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { LS[src] = null; rej(new Error(src)); };
      D.head.appendChild(s);
    }));
  };
  /* MathJax — только для квизов и задач (текст билетов отрисован заранее).
     Размеры переводим из ex в em по метрике MathJax — как у готовых формул. */
  var MJ = null;
  MZ.mj = function () {
    if (MJ) return MJ;
    window.MathJax = { tex: { inlineMath: [['$', '$'], ['\\(', '\\)']], displayMath: [['$$', '$$'], ['\\[', '\\]']], processEscapes: true, tags: 'none' },
      svg: { fontCache: 'global' }, options: { skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'] }, startup: { typeset: false } };
    var urls = ['https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js', 'https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js', 'https://unpkg.com/mathjax@3/es5/tex-svg.js'];
    MJ = new Promise(function (res, rej) {
      var i = 0;
      (function next() {
        if (i >= urls.length) { MJ = null; rej(new Error('mathjax')); return; }
        MZ.load(urls[i++]).then(function () { MathJax.startup.promise.then(res); }, next);
      })();
    });
    return MJ;
  };
  function emFix(root) {
    var k = 0.442 * 1.06, L = root.querySelectorAll('mjx-container > svg');
    for (var i = 0; i < L.length; i++) {
      var s = L[i];
      if (s.__em) continue; s.__em = 1;
      ['width', 'height'].forEach(function (a) { var v = s.getAttribute(a); if (v && /ex$/.test(v)) s.setAttribute(a, (parseFloat(v) * k).toFixed(3) + 'em'); });
      var va = s.style.verticalAlign; if (va && /ex$/.test(va)) s.style.verticalAlign = (parseFloat(va) * k).toFixed(3) + 'em';
      var c = s.parentNode; if (c.getAttribute('display') !== 'true' && parseFloat(s.getAttribute('width')) > 15) c.classList.add('mz-nwl');
    }
  }
  MZ.tex = function (els) {
    els = [].concat(els).filter(Boolean);
    if (!els.length) return Promise.resolve();
    var has = els.some(function (e) { return /\$|\\\(/.test(e.textContent); });
    if (!has) return Promise.resolve();
    return MZ.mj().then(function () {
      return MathJax.typesetPromise(els).then(function () { els.forEach(emFix); });
    }).catch(function () {});
  };

  /* живое доказательство: показать текущую строку под «плеером» */
  window.mzIntoView = function (l) {
    if (!l) return; var sc = l.closest('#mzd-rd') || l.closest('.mz-sc'); if (!sc) return;
    var w = l.closest('.mzp-wrap'), p = w && w.querySelector('.mzp-panel'), r = l.getBoundingClientRect();
    var top = p && getComputedStyle(p).position === 'sticky' ? p.getBoundingClientRect().bottom + 10 : sc.getBoundingClientRect().top + 80;
    var bot = window.innerHeight - 96;
    if (r.top < top || r.bottom > bot) sc.scrollBy({ top: r.top - (top + Math.max(0, (bot - top - r.height) * 0.35)), behavior: 'smooth' });
  };

  /* ── всплывающее сообщение (для экранов без своего) ── */
  var tEl, tT;
  MZ.toast = function (t) {
    if (!tEl) { tEl = D.createElement('div'); tEl.className = 'mz-app-toast'; tEl.setAttribute('role', 'status'); D.body.appendChild(tEl); }
    tEl.textContent = t; tEl.classList.add('on'); clearTimeout(tT);
    tT = setTimeout(function () { tEl.classList.remove('on'); }, 2000);
  };

  /* ── экраны ── */
  var app, cur = null, curKind = null, spec = null, deskMQ = window.matchMedia ? matchMedia('(min-width: 900px)') : null;
  function wrap(inst) {
    var r = inst.__render;
    inst.__render = function () { r(); MZ.sync(inst); };
    /* тема поменялась на другой странице/вкладке */
    inst.__onStore = function (e) {
      if (!e || (e.key !== 'la_theme' && e.key !== 'la_tmode')) return;
      var t = MZ.th(); if (inst.state.th !== t) inst.setState({ th: t, mode: MZ.mode() });
    };
    addEventListener('storage', inst.__onStore);
    return inst;
  }
  /* ── адрес внутри страницы семестра: #bN, #prep, #q28, #t14 … ── */
  MZ.route = function () {
    var h = (location.hash || '').replace(/^#/, ''), m;
    if (!h || h === 'settings') return { name: 'list' };
    if ((m = /^b(\d+)$/.exec(h))) return { name: 'ticket', n: +m[1] };
    if ((m = /^q(\d+)$/.exec(h))) return { name: 'quiz', n: +m[1] };
    if ((m = /^qt$/.exec(h))) return { name: 'quiz', n: 0, terms: true };
    if ((m = /^qc(\d+)$/.exec(h))) return { name: 'quiz', n: 0, chap: +m[1] };
    if ((m = /^t(\d+)(?:-(\d+))?$/.exec(h))) return { name: 'task', n: +m[1], i: m[2] ? +m[2] : 0 };
    if ((m = /^prep(?:-(quiz|var|tasks))?$/.exec(h))) return { name: 'prep', pane: m[1] || '' };
    if (h === 'demo' || h === 'basics') return { name: h };
    return { name: 'list' };
  };
  var memo = {};   /* прокрутка экранов, чтобы «назад» возвращал на то же место */
  function pick(kind) { var s = spec[kind] || spec.phone; return typeof s === 'function' ? s(MZ.route()) : s; }
  function mount(kind) {
    var s = pick(kind);
    if (cur) {
      var sc = app.querySelector('.mz-sc'); if (sc && cur.__key) memo[cur.__key] = sc.scrollTop;
      removeEventListener('storage', cur.__onStore); window.mzUnmount(cur); cur = null;
    }
    app.className = 'mz-' + (s[5] || kind);
    cur = wrap(window.mzMount(app, s[0], s[1], s[2] || {}));
    cur.__key = kind + ':' + (s[3] || s[0]);
    curKind = kind;
    MZ.sync(cur);
    var y = memo[cur.__key];
    if (y && s[4] !== false) requestAnimationFrame(function () { var sc = app.querySelector('.mz-sc'); if (sc) sc.scrollTop = y; });
  }
  MZ.boot = function (sp) {
    spec = sp; app = D.getElementById('mz-app');
    var kind = function () { return spec.desk && deskMQ && deskMQ.matches ? 'desk' : 'phone'; };
    mount(kind());
    if (deskMQ) {
      var on = function () { var k = kind(); if (k !== curKind) mount(k); };
      if (deskMQ.addEventListener) deskMQ.addEventListener('change', on); else if (deskMQ.addListener) deskMQ.addListener(on);
    }
    addEventListener('hashchange', function () {
      if (location.hash === '#settings') return;
      var s = pick(curKind), key = curKind + ':' + (s[3] || s[0]);
      if (cur && cur.__key === key) { if (cur.onRoute) cur.onRoute(MZ.route()); else cur.setState({ route: MZ.route() }); }
      else mount(curKind);
    });
    /* «Как в системе»: следуем за системой */
    var sys = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
    if (sys) {
      var onSys = function () { if (get('la_tmode') !== 'auto') return; var t = sys.matches ? 'd' : 'n'; MZ.setTh(t, 'a'); if (cur) cur.setState({ th: t }); if (set) set.setState({ th: t }); };
      if (sys.addEventListener) sys.addEventListener('change', onSys); else if (sys.addListener) sys.addListener(onSys);
    }
    addEventListener('pageshow', function (e) { if (e && e.persisted && cur) { var t = MZ.th(); cur.setState(Object.assign({ th: t }, cur.prefRead ? cur.prefRead() : {})); } });
    paintBars();
  };
  /* «назад» внутри страницы: если предыдущий адрес — тот, куда идём, то по истории (жест «назад» работает так же) */
  var stack = [location.hash || ''];
  addEventListener('hashchange', function () {
    var h = location.hash || '';
    if (stack.length > 1 && stack[stack.length - 2] === h) stack.pop(); else stack.push(h);
  });
  MZ.back = function (to) {
    to = to ? (to.charAt(0) === '#' ? to : '#' + to) : '';
    if (stack.length > 1 && stack[stack.length - 2] === to) history.back(); else location.hash = to;
  };
  MZ.current = function () { return cur; };

  /* ── «Настройки» на телефоне: экран поверх, въезжает справа ── */
  var over = null, set = null;
  MZ.openSettings = function (where) {
    if (!MZ.settingsSpec) return;
    if (curKind === 'desk' && cur && cur.state && 'set' in cur.state) { cur.setState({ set: true }); return; }
    if (!over) { over = D.createElement('div'); over.id = 'mz-over'; over.className = 'mz-phone'; D.body.appendChild(over); }
    if (set) return;
    set = wrap(window.mzMount(over, MZ.settingsSpec[0], MZ.settingsSpec[1], {}));
    over.classList.remove('out'); void over.offsetWidth; over.classList.add('in');
    if (where === 'about') setTimeout(function () { var sc = over.querySelector('.mz-sc'); if (sc) sc.scrollTop = sc.scrollHeight; }, 60);
    if (cur && cur.state && cur.state.menu) cur.setState({ menu: false });
  };
  MZ.closeSettings = function () {
    if (!set) return;
    over.classList.remove('in'); over.classList.add('out');
    var s = set; set = null;
    setTimeout(function () { removeEventListener('storage', s.__onStore); window.mzUnmount(s); over.classList.remove('out');
      /* экран под настройками перечитывает тему и цвета */
      if (cur) cur.setState(Object.assign({ th: MZ.th(), mode: MZ.mode() }, cur.prefRead ? cur.prefRead() : {})); }, 380);
  };
  /* ссылки «#settings» открывают настройки */
  D.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href="#settings"]') : null;
    if (!a) return; e.preventDefault(); MZ.openSettings(a.getAttribute('data-to'));
  }, true);
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && set) MZ.closeSettings(); });
  addEventListener('popstate', function () { if (set) MZ.closeSettings(); });

  /* ── учёт «Продолжить» со старых страниц семестров (пишут la_last / la_last_66) ── */
  try {
    var _set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      _set.call(this, k, v);
      if (this === window.localStorage && (k === 'la_last' || k === 'la_last_66')) {
        try { var d = JSON.parse(v); d.sem = k === 'la_last' ? 2 : 1; d.t = Date.now(); _set.call(this, 'la_resume', JSON.stringify(d)); } catch (e) {}
      }
    };
  } catch (e) {}
})();
