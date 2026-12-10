/* ══════════════════════════════════════════════════════════════════════
   MoziHelper · mozi-dc.js — движок экранов нового дизайна.
   Экраны сайта собраны из тех же шаблонов, что и макеты в Claude Design
   (холст «MoziHelper — дизайн в духе Дурова»): разметка с {{подстановками}},
   <sc-if> и <sc-for>, логика — класс Component extends DCLogic с renderVals().
   Движок обновляет только изменившиеся места: прокрутка, фокус, анимации
   и холсты не сбрасываются. Неизменные куски шаблона создаются один раз.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.mzMount) return;

  /* ── компонент ── */
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (u, cb) {
    var s = typeof u === 'function' ? u(this.state, this.props) : u;
    if (s) for (var k in s) this.state[k] = s[k];
    this.__sched(cb);
  };
  DCLogic.prototype.forceUpdate = function (cb) { this.__sched(cb); };
  DCLogic.prototype.__sched = function (cb) {
    var self = this;
    if (cb) (this.__cbs || (this.__cbs = [])).push(cb);
    if (this.__q) return;
    this.__q = true;
    Promise.resolve().then(function () {
      self.__q = false;
      if (self.__render && !self.__dead) self.__render();
      var c = self.__cbs; self.__cbs = null;
      if (c) for (var i = 0; i < c.length; i++) { try { c[i](); } catch (e) { console.error(e); } }
    });
  };
  window.DCLogic = DCLogic;

  /* ── подстановки ── */
  var HOLE = /\{\{([^}]+)\}\}/g;
  function look(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var parts = path.split('.'), o = scope;
    for (var i = 0; i < parts.length && o != null; i++) o = o[parts[i]];
    return o;
  }
  function parse(str) {
    if (str.indexOf('{{') < 0) return null;
    var m = /^\s*\{\{([^}]+)\}\}\s*$/.exec(str);
    if (m) return { raw: m[1] };
    var parts = [], last = 0, r;
    HOLE.lastIndex = 0;
    while ((r = HOLE.exec(str))) { if (r.index > last) parts.push(str.slice(last, r.index)); parts.push({ p: r[1] }); last = HOLE.lastIndex; }
    if (last < str.length) parts.push(str.slice(last));
    return { parts: parts };
  }
  function evalStr(d, scope) {
    if (d.raw !== undefined) { var v = look(d.raw, scope); return v; }
    var s = '';
    for (var i = 0; i < d.parts.length; i++) { var p = d.parts[i]; if (typeof p === 'string') s += p; else { var x = look(p.p, scope); s += x == null ? '' : String(x); } }
    return s;
  }

  /* ── разбор шаблона (один раз) ── */
  var uid = 0;
  var BOOL = { disabled: 1, checked: 1, hidden: 1, open: 1, selected: 1, readonly: 1, multiple: 1, required: 1, autofocus: 1 };
  var EVT = { change: 'input' };
  function compile(node) {
    if (node.nodeType === 3) {
      var p = parse(node.nodeValue);
      return p ? { k: 't', d: p, id: ++uid, dyn: true } : { k: 's', text: node.nodeValue, id: ++uid, dyn: false };
    }
    if (node.nodeType !== 1) return null;
    var tag = node.localName;
    if (tag === 'sc-if' || tag === 'sc-for') {
      var kids = compileKids(node);
      if (tag === 'sc-if') return { k: 'if', path: (node.getAttribute('value') || '').replace(/[{}]/g, ''), kids: kids, id: ++uid, dyn: true };
      return { k: 'for', path: (node.getAttribute('list') || '').replace(/[{}]/g, ''), as: node.getAttribute('as'), kids: kids, id: ++uid, dyn: true };
    }
    var d = { k: 'e', tag: tag, ns: node.namespaceURI, st: [], dy: [], ev: [], id: ++uid };
    for (var i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i], n = a.name;
      if (n.indexOf('hint-') === 0) continue;
      if (n.length > 2 && n.charCodeAt(0) === 111 && n.charCodeAt(1) === 110) { /* on… */
        var t = n.slice(2).toLowerCase(); d.ev.push({ t: EVT[t] || t, path: a.value.replace(/[{}]/g, '') }); continue;
      }
      var pp = parse(a.value);
      if (pp) d.dy.push({ n: n, d: pp }); else d.st.push({ n: n, v: a.value });
    }
    var src = tag === 'template' ? node.content : node;
    d.kids = compileKids(src);
    d.kdyn = d.kids.some(function (c) { return c.dyn; });
    d.dyn = d.dy.length > 0 || d.ev.length > 0 || d.kdyn;
    if (!d.dyn) d.proto = node.cloneNode(true);
    return d;
  }
  function compileKids(node) {
    var out = [], ch = node.childNodes;
    for (var i = 0; i < ch.length; i++) { var c = compile(ch[i]); if (c) out.push(c); }
    return out;
  }

  /* ── отрисовка ── */
  function expand(kids, scope, pre, out) {
    for (var i = 0; i < kids.length; i++) {
      var d = kids[i];
      if (d.k === 'if') { if (look(d.path, scope)) expand(d.kids, scope, pre + d.id + '.', out); }
      else if (d.k === 'for') {
        var list = look(d.path, scope) || [];
        for (var j = 0; j < list.length; j++) {
          var sc = Object.create(scope); sc[d.as] = list[j]; sc.$index = j;
          var it = list[j], key = it && typeof it === 'object' && it.key != null ? 'k' + it.key : j;
          expand(d.kids, sc, pre + d.id + '[' + key + '].', out);
        }
      } else out.push({ d: d, sc: scope, key: pre + d.id });
    }
    return out;
  }
  function create(d, sc) {
    if (d.k === 's') return document.createTextNode(d.text);
    if (d.k === 't') { var v = evalStr(d.d, sc); var t = document.createTextNode(v == null ? '' : String(v)); t.__v = t.nodeValue; return t; }
    if (!d.dyn) return d.proto.cloneNode(true);
    var el = d.ns && d.ns !== 'http://www.w3.org/1999/xhtml' ? document.createElementNS(d.ns, d.tag) : document.createElement(d.tag);
    for (var i = 0; i < d.st.length; i++) el.setAttribute(d.st[i].n, d.st[i].v);
    el.__a = {}; el.__h = {};
    return el;
  }
  function setAttr(el, n, v) {
    var old = el.__a[n];
    if (old === v) return;
    el.__a[n] = v;
    if (n === 'value' && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) {
      var s = v == null ? '' : String(v);
      if (el.value !== s && (document.activeElement !== el || el.type === 'range' || el.type === 'checkbox')) el.value = s;
      if (el.getAttribute('value') !== s) el.setAttribute('value', s);
      return;
    }
    if (BOOL[n]) {
      var on = v === true || v === 'true' || v === '' || v === n;
      if (on) el.setAttribute(n, ''); else el.removeAttribute(n);
      if (n in el && typeof el[n] === 'boolean') el[n] = on;
      return;
    }
    if (v == null) el.removeAttribute(n); else el.setAttribute(n, String(v));
  }
  function update(el, d, sc) {
    if (d.k === 't') { var v = evalStr(d.d, sc); v = v == null ? '' : String(v); if (el.__v !== v) { el.nodeValue = v; el.__v = v; } return; }
    if (d.k !== 'e' || !d.dyn) return;
    for (var i = 0; i < d.dy.length; i++) setAttr(el, d.dy[i].n, evalStr(d.dy[i].d, sc));
    for (var j = 0; j < d.ev.length; j++) {
      var e = d.ev[j], f = look(e.path, sc);
      if (!(e.t in el.__h)) {
        el.__h[e.t] = null;
        (function (t) {
          el.addEventListener(t, function (ev) { var fn = el.__h[t]; if (typeof fn === 'function') fn(ev); },
            t === 'scroll' || t === 'touchstart' || t === 'touchmove' ? { passive: true } : false);
        })(e.t);
      }
      el.__h[e.t] = f;
    }
    if (d.kdyn || !el.__built) { patch(el, d.kids, sc, ''); el.__built = true; }
  }
  function patch(parent, kids, scope, pre) {
    var items = expand(kids, scope, pre, []);
    var map = parent.__k || (parent.__k = {}), next = {};
    var cur = parent.firstChild;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], node = map[it.key];
      if (!node) { node = create(it.d, it.sc); }
      next[it.key] = node;
      update(node, it.d, it.sc);
      if (cur !== node) parent.insertBefore(node, cur); else cur = cur.nextSibling;
    }
    for (var k in map) if (!next[k] && map[k].parentNode === parent) parent.removeChild(map[k]);
    parent.__k = next;
  }

  /* ── подключение экрана ──
     mzMount(host, tplId, Comp, props) → экземпляр; host — элемент-контейнер,
     tplId — id <template> с разметкой экрана, Comp — класс логики. */
  var cache = {};
  function mzMount(host, tplId, Comp, props) {
    var c = cache[tplId];
    if (!c) {
      var tpl = document.getElementById(tplId);
      c = cache[tplId] = { kids: compileKids(tpl.content) };
    }
    var inst = new Comp(props || {});
    inst.__host = host;
    inst.__render = function () { patch(host, c.kids, inst.renderVals(), ''); };
    inst.__render();
    if (inst.componentDidMount) { try { inst.componentDidMount(); } catch (e) { console.error(e); } }
    return inst;
  }
  function mzUnmount(inst) {
    if (!inst || inst.__dead) return;
    if (inst.componentWillUnmount) { try { inst.componentWillUnmount(); } catch (e) { console.error(e); } }
    inst.__dead = true;
    var h = inst.__host; if (h) { h.innerHTML = ''; h.__k = null; }
  }
  window.mzMount = mzMount;
  window.mzUnmount = mzUnmount;
})();
