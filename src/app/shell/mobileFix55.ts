// @ts-nocheck
/**
 * نقل حرفي لسكربت الموبايل «ig-mob-fix55-js» من البرنامج القديم (≤700px).
 * القديم بيظبط شكل الشاشات على الموبايل وقت العرض بكتابة أنماط inline بـ !important
 * (الداشبورد، الكروت، التبويبات، الجداول، النوافذ…) — وبيسيب شاشة أمر البيع والموافقات.
 * الكود هنا هو نفس الكود من غير تغيير، علشان الموبايل يطلع زي القديم بالظبط.
 */
function igSet(e, p, v) { if (!e || !e.style) return; v = String(v); var s = e.style, k = e.__igS || (e.__igS = {}), q = k[p]; if (q && q[0] === v && s.getPropertyPriority(p) === 'important' && s.getPropertyValue(p) === q[1]) return; s.setProperty(p, v, 'important'); k[p] = [v, s.getPropertyValue(p)] }
let booted = false
export function bootFix55() {
  if (booted) return
  booted = true

  var W = 700;
  function isMob() { return window.innerWidth <= W; }
  function set(el, prop, val) { try { if (el && el.closest && el.closest('.modal.igmx-txm,#content .overdue-summary-page,#content .igcb')) return; igSet(el, prop, val); } catch (e) { } }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function fixTopbar() {
    all('.topbar').forEach(function (t) { set(t, 'box-sizing', 'border-box'); set(t, 'height', '48px'); set(t, 'min-height', '48px'); set(t, 'padding', '4px 10px'); });
    all('.topbar .sidebar-toggle').forEach(function (b) { set(b, 'width', '36px'); set(b, 'height', '36px'); });
  }

  function fixStats() {
    all('#content .fgrid').forEach(function (g) {
      set(g, 'grid-template-columns', 'repeat(2, minmax(0, 1fr))');
      set(g, 'grid-auto-flow', 'row');
      set(g, 'gap', '8px');
    });
    all('#content .stat-card').forEach(function (c) { set(c, 'min-width', '0'); set(c, 'padding', '8px 10px'); });
    all('#content .stat-card small').forEach(function (s) {
      set(s, 'display', 'block'); set(s, 'font-size', '11px'); set(s, 'line-height', '1.35');
      set(s, 'white-space', 'normal'); set(s, 'overflow', 'visible'); set(s, 'text-overflow', 'clip');
      set(s, 'overflow-wrap', 'anywhere');
    });
    all('#content .stat-card strong').forEach(function (s) { set(s, 'display', 'block'); set(s, 'font-size', '16px'); set(s, 'white-space', 'nowrap'); set(s, 'overflow', 'visible'); });
  }

  function fixReportHead() {
    all('#content .trade-report > .page-head').forEach(function (h) { set(h, 'padding', '6px 8px'); set(h, 'gap', '6px'); set(h, 'min-height', '0'); });
    all('#content .trade-report > .page-head .btn').forEach(function (b) { set(b, 'padding', '4px 8px'); set(b, 'font-size', '11.5px'); set(b, 'min-height', '30px'); });
    all('#content .trade-report > .card').forEach(function (c) { set(c, 'padding', '6px 8px'); set(c, 'margin-bottom', '6px'); });
  }

  function fixWideTables() {
    all('#content table').forEach(function (t) {
      if (t.classList.contains('igmx-cards') || t.classList.contains('inv-bal')) return;
      var wrap = t.parentElement;
      var wide = t.scrollWidth > (wrap ? wrap.clientWidth : window.innerWidth) + 4 || t.offsetWidth > window.innerWidth + 4;
      if (!wide) return;
      set(t, 'min-width', '0'); set(t, 'width', '100%'); set(t, 'max-width', '100%'); set(t, 'table-layout', 'auto'); set(t, 'font-size', '11px');
      all('th,td', t).forEach(function (c) { set(c, 'padding', '3px 5px'); set(c, 'font-size', '11px'); set(c, 'line-height', '1.3'); });
      var first = all('tr', t).map(function (r) { return r.children[0]; }).filter(Boolean);
      first.forEach(function (c) {
        set(c, 'position', 'sticky'); set(c, 'right', '0'); set(c, 'z-index', '3');
        set(c, 'background', c.tagName === 'TH' ? '#2e75b6' : '#fff');
        set(c, 'box-shadow', '-6px 0 8px -6px rgba(8,21,43,.35)');
        set(c, 'max-width', '118px'); set(c, 'white-space', 'normal'); set(c, 'overflow-wrap', 'anywhere');
      });
    });
  }

  function fixListCards() {
    all('#content table.igmx-cards > tbody > tr').forEach(function (r) { set(r, 'padding', '3px 8px 4px'); });
    all('#content table.igmx-cards > tbody > tr > td.igmx-act .td-actions').forEach(function (a) { set(a, 'gap', '6px'); set(a, 'flex-wrap', 'nowrap'); });
    all('#content table.igmx-cards > tbody > tr > td.igmx-act .td-actions > *').forEach(function (b) {
      set(b, 'flex', '0 0 auto'); set(b, 'min-height', '26px'); set(b, 'height', '26px'); set(b, 'line-height', '1'); set(b, 'padding', '2px 10px'); set(b, 'font-size', '11px');
    });
    all('#content table.igmx-cards > tbody > tr > td.igmx-act').forEach(function (td) { set(td, 'padding', '2px 0 0'); });
    all('#content table.igmx-cards > tbody > tr > td.igmx-title').forEach(function (td) { set(td, 'padding', '0'); });
  }

  function fixStageStrip() {
    var nav = document.querySelector('#g2Steps');
    if (nav) {
      var bar = nav.closest('.g2-bar') || nav.parentElement;
      if (bar) { set(bar, 'height', 'auto'); set(bar, 'min-height', '0'); set(bar, 'padding-bottom', '8px'); set(bar, 'overflow', 'visible'); }
      set(nav, 'padding-bottom', '2px');
      set(nav, 'display', 'flex');
      set(nav, 'align-items', 'center');
      set(nav, 'justify-content', 'space-between');
      set(nav, 'gap', '0');
      set(nav, 'padding', '0 4px');
      set(nav, 'width', '100%');
      set(nav, 'box-sizing', 'border-box');
      set(nav, 'overflow', 'visible');
      all('.g2-step', nav).forEach(function (s) {
        set(s, 'flex', '1 1 0');
        set(s, 'min-width', '0');
        set(s, 'max-width', '56px');
        set(s, 'display', 'flex');
        set(s, 'flex-direction', 'column');
        set(s, 'align-items', 'center');
        set(s, 'justify-content', 'center');
        set(s, 'gap', '1px');
        set(s, 'font-size', '8.5px');
        set(s, 'line-height', '1.2');
        set(s, 'white-space', 'nowrap');
        set(s, 'text-align', 'center');
      });
      all('.g2-step', nav).forEach(function (c) { set(c, 'font-size', '9px'); set(c, 'line-height', '1.2'); });
      all('.g2-step *', nav).forEach(function (c) { set(c, 'font-size', '8px'); set(c, 'line-height', '1.15'); set(c, 'white-space', 'nowrap'); set(c, 'max-width', '100%'); });
      set(nav, 'height', 'auto'); set(nav, 'min-height', '44px'); set(nav, 'max-height', 'none'); set(nav, 'padding-bottom', '5px'); set(nav, 'padding-left', '10px'); set(nav, 'padding-right', '10px');
      if (bar) { set(bar, 'height', 'auto'); set(bar, 'max-height', 'none'); set(bar, 'min-height', '0'); }
      all('.g2-step svg, .g2-step i, .g2-step .dot', nav).forEach(function (i) { set(i, 'width', '14px'); set(i, 'height', '14px'); set(i, 'flex', '0 0 14px'); });
    }
    var p = document.querySelector('#gzSoPipe .gz-pipe');
    if (p) {
      set(p, 'display', 'flex'); set(p, 'justify-content', 'space-between'); set(p, 'gap', '0'); set(p, 'width', '100%'); set(p, 'box-sizing', 'border-box');
      all('.gz-pipe-step', p).forEach(function (s) { set(s, 'flex', '1 1 0'); set(s, 'min-width', '0'); set(s, 'max-width', '62px'); });
      all('.gz-pipe-t', p).forEach(function (t) { set(t, 'font-size', '9px'); set(t, 'white-space', 'nowrap'); });
      all('.gz-pipe-ic', p).forEach(function (i) { set(i, 'width', '18px'); set(i, 'height', '18px'); });
    }
  }

  function fixSoHead() {
    all('#content .so-head-grid, #content .gz-so-head').forEach(function (g) {
      set(g, 'display', 'grid'); set(g, 'grid-template-columns', '1fr 1fr'); set(g, 'gap', '6px');
    });
  }

  

  function fixSoMetrics() {
    // #ig22so is rendered at zoom .9; sizes are chosen so the screen lands on the same visual
    // scale as the approved design sample at 390px
    all('#ig22so .g2-f > label').forEach(function (l) { set(l, 'font-size', '13px'); set(l, 'line-height', '1.35'); set(l, 'margin-bottom', '5px'); });
    all('#ig22so .g2-box').forEach(function (b) { set(b, 'height', '51px'); set(b, 'min-height', '51px'); set(b, 'border-radius', '13px'); set(b, 'font-size', '16.5px'); set(b, 'padding', '0 13px'); });
    all('#ig22so .g2-box .inp, #ig22so .g2-box input, #ig22so .g2-box select').forEach(function (i) { set(i, 'font-size', '16.5px'); set(i, 'font-weight', '700'); set(i, 'height', '49px'); });
    all('#ig22so .g2-party').forEach(function (p) { set(p, 'height', '68px'); set(p, 'min-height', '68px'); set(p, 'border-radius', '15px'); set(p, 'padding', '9px 11px'); });
    all('#ig22so .g2-ava').forEach(function (a) { set(a, 'width', '48px'); set(a, 'height', '48px'); set(a, 'min-width', '48px'); set(a, 'border-radius', '14px'); set(a, 'font-size', '19px'); });
    all('#ig22so .g2-party .who').forEach(function (w) { set(w, 'display', 'flex'); set(w, 'flex-direction', 'column'); set(w, 'justify-content', 'center'); set(w, 'gap', '2px'); set(w, 'min-width', '0'); });
    all('#ig22so .g2-party .name').forEach(function (n) { set(n, 'font-size', '16.5px'); set(n, 'font-weight', '800'); set(n, 'line-height', '1.25'); });
    all('#ig22so .g2-party .meta').forEach(function (n) { set(n, 'font-size', '12.5px'); set(n, 'line-height', '1.3'); });
    all('#ig22so .g2-box').forEach(function (b) { set(b, 'gap', '6px'); set(b, 'padding', '0 10px'); });
    fitBoxValues();
    fixAttBox();
    all('#ig22so .g2-tabs').forEach(function (t) { set(t, 'height', '48px'); set(t, 'padding', '4px'); });
    all('#ig22so .g2-tab').forEach(function (t) { set(t, 'height', '40px'); set(t, 'font-size', '15px'); set(t, 'border-radius', '11px'); });
  }

  function fixAttBox() {
    var box = document.querySelector('#ig22so #g2AttBox');
    if (!box) return;
    var inp = box.querySelector('input');
    if (inp) {
      try {
        var ta = document.createElement('textarea');
        ta.className = inp.className;
        if (inp.id) ta.id = inp.id;
        ta.placeholder = inp.placeholder || '';
        ta.value = inp.value || '';
        ta.rows = 2;
        ['oninput', 'onchange', 'onkeydown', 'onblur'].forEach(function (ev) {
          var v = inp.getAttribute(ev);
          if (v) ta.setAttribute(ev, v);
        });
        inp.parentNode.replaceChild(ta, inp);
      } catch (e) { }
    }
    var t = box.querySelector('textarea');
    if (t) {
      set(t, 'width', '100%'); set(t, 'min-width', '0'); set(t, 'max-width', '100%');
      set(t, 'font-size', '11px'); set(t, 'line-height', '1.35'); set(t, 'font-weight', '700');
      set(t, 'height', 'auto'); set(t, 'min-height', '32px'); set(t, 'resize', 'none');
      set(t, 'border', '0'); set(t, 'background', 'transparent'); set(t, 'padding', '0');
      set(t, 'overflow', 'hidden'); set(t, 'text-align', 'start'); set(t, 'box-sizing', 'border-box');
      set(t, 'white-space', 'pre-wrap'); set(t, 'overflow-wrap', 'anywhere');
    }
    set(box, 'height', 'auto'); set(box, 'min-height', '48px'); set(box, 'padding', '6px 10px');
    set(box, 'align-items', 'flex-start');
  }

  // keep the whole value readable inside its box: shrink the type first, wrap to a second line only if needed
  function fitBoxValues() {
    all('#ig22so .g2-box .val').forEach(function (v) {
      set(v, 'min-width', '0'); set(v, 'flex', '1 1 auto'); set(v, 'text-align', 'start'); set(v, 'font-weight', '700');
      set(v, 'overflow', 'visible'); set(v, 'text-overflow', 'clip');
      var box = v.parentElement;
      if (!box) return;
      set(box, 'height', 'auto'); set(box, 'min-height', '46px'); set(box, 'padding-top', '4px'); set(box, 'padding-bottom', '4px');
      set(v, 'white-space', 'nowrap');
      var sizes = [12.5, 12, 11.5, 11, 10.5, 10, 9.5, 9];
      for (var i = 0; i < sizes.length; i++) {
        set(v, 'font-size', sizes[i] + 'px'); set(v, 'line-height', '1.25');
        if (v.scrollWidth <= v.clientWidth + 1) return;
      }
      set(v, 'white-space', 'normal'); set(v, 'overflow-wrap', 'anywhere'); set(v, 'line-height', '1.2');
      set(box, 'min-height', '52px');
    });
    // inputs that live directly inside a picker box (e.g. عناية) must shrink and stay inside it
    all('#ig22so .g2-box input').forEach(function (inp) {
      set(inp, 'min-width', '0'); set(inp, 'width', '100%'); set(inp, 'max-width', '100%');
      set(inp, 'font-size', '11px'); set(inp, 'text-align', 'start'); set(inp, 'padding', '0');
      set(inp, 'overflow', 'hidden'); set(inp, 'text-overflow', 'ellipsis');
      var bx = inp.parentElement;
      if (bx) { set(bx, 'padding-top', '0'); set(bx, 'padding-bottom', '0'); }
    });
  }

  // ---- sales-order approval list: card layout + credit warning (data from the screen's own state) ----
  function apCardWarn(card) {
    if (card.getAttribute('data-igwarn') === '1') return;
    card.setAttribute('data-igwarn', '1');
    try {
      // read the three figures the card already shows; no new source, no new rule
      var num = function (txt) {
        var t = String(txt || '').replace(/[,\s]/g, '');
        if (!t || t === '—' || t.indexOf('غير') === 0) return null;
        var v = parseFloat(t.replace(/[^0-9.\-]/g, ''));
        return isFinite(v) ? v : null;
      };
      var lim = null, bal = null, val = null;
      all('.ig68-r', card).forEach(function (r) {
        var l = (r.querySelector('.ig68-l') || {}).textContent || '';
        var v = num((r.querySelector('.ig68-v') || {}).textContent);
        if (l.indexOf('حد الائتمان') >= 0) lim = v;
        else if (l.indexOf('رصيد المديونية') >= 0) bal = v;
        else if (l.indexOf('قيمة الأمر') >= 0) val = v;
      });
      if (!(lim > 0) || bal == null || !(val > 0) || bal + val <= lim + 0.004) return;
      var host = card.querySelector('.ig68-acts');
      if (!host) return;
      var w = document.createElement('div');
      w.className = 'igx-creditwarn';
      w.textContent = '! تحذير ائتمان: الرصيد + قيمة الأمر تعدّى حد الائتمان';
      w.style.setProperty('display', 'flex', 'important');
      w.style.setProperty('align-items', 'center', 'important');
      w.style.setProperty('gap', '6px', 'important');
      w.style.setProperty('margin', '6px 0 0', 'important');
      w.style.setProperty('padding', '6px 9px', 'important');
      w.style.setProperty('border-radius', '10px', 'important');
      w.style.setProperty('background', '#fdeceb', 'important');
      w.style.setProperty('color', '#b42318', 'important');
      w.style.setProperty('border', '1px solid #f5c2bd', 'important');
      w.style.setProperty('font-size', '11px', 'important');
      w.style.setProperty('font-weight', '800', 'important');
      w.style.setProperty('line-height', '1.4', 'important');
      host.parentNode.insertBefore(w, host);
    } catch (e) { }
  }

  function fixApCards() {
    var cards = all('#content .ig68-cards .apr-c');
    if (!cards.length) return;
    cards.forEach(function (c) {
      set(c, 'padding', '10px 11px');
      set(c, 'border-radius', '14px');
      set(c, 'min-height', '0');
      set(c, 'height', 'auto');
      set(c, 'margin-bottom', '8px');
      var top = c.querySelector('.ig68-top');
      if (top) { set(top, 'display', 'flex'); set(top, 'align-items', 'center'); set(top, 'gap', '8px'); set(top, 'min-height', '24px'); }
      var no = c.querySelector('.ig68-no a');
      if (no) { set(no, 'font-size', '15px'); set(no, 'font-weight', '900'); set(no, 'color', '#b8860b'); }
      var dt = c.querySelector('.apr-dt');
      if (dt) { set(dt, 'font-size', '11.5px'); set(dt, 'white-space', 'nowrap'); }
      var cu = c.querySelector('.apr-cu');
      if (cu) { set(cu, 'font-size', '14px'); set(cu, 'font-weight', '800'); set(cu, 'margin', '2px 0 6px'); set(cu, 'line-height', '1.35'); }
      var g = c.querySelector('.apr-g');
      if (g) {
        set(g, 'display', 'grid');
        set(g, 'grid-template-columns', 'repeat(2, minmax(0, 1fr))');
        set(g, 'gap', '5px');
        set(g, 'margin', '0 0 6px');
        all('.ig68-r', g).forEach(function (r) {
          set(r, 'display', 'flex');
          set(r, 'flex-direction', 'column');
          set(r, 'align-items', 'flex-start');
          set(r, 'gap', '1px');
          set(r, 'padding', '5px 8px');
          set(r, 'border-radius', '9px');
          set(r, 'background', '#f5f7fb');
          set(r, 'min-width', '0');
          set(r, 'min-height', '0'); set(r, 'height', 'auto');
        });
        all('.ig68-l', g).forEach(function (l) { set(l, 'font-size', '10px'); set(l, 'color', '#6b7a90'); set(l, 'line-height', '1.3'); set(l, 'white-space', 'nowrap'); });
        all('.ig68-v', g).forEach(function (v) { set(v, 'font-size', '12px'); set(v, 'font-weight', '800'); set(v, 'line-height', '1.3'); set(v, 'white-space', 'normal'); set(v, 'overflow-wrap', 'anywhere'); set(v, 'max-width', '100%'); });
      }
      var st = c.querySelector('.apr-st .chip');
      if (st) { set(st, 'font-size', '10.5px'); set(st, 'padding', '4px 8px'); set(st, 'min-height', '0'); }
      var la = c.querySelector('.apr-la');
      if (la) { set(la, 'font-size', '10.5px'); set(la, 'margin', '4px 0 0'); set(la, 'color', '#6b7a90'); }
      var acts = c.querySelector('.ig68-acts');
      if (acts) {
        set(acts, 'display', 'grid');
        set(acts, 'grid-template-columns', 'repeat(3, minmax(0, 1fr))');
        set(acts, 'gap', '6px');
        set(acts, 'margin', '8px 0 0');
        all('button', acts).forEach(function (b) {
          set(b, 'width', '100%');
          set(b, 'height', '38px');
          set(b, 'font-size', '12px');
          set(b, 'padding', '0 6px');
          set(b, 'justify-content', 'center');
          set(b, 'gap', '4px');
        });
      }
      apCardWarn(c);
    });
  }

  function fixSoItems() {
    // the item grid is a column-template component: keep its layout intact, only tighten type
    // and keep everything inside the card.
    all('#content #soItemsWrap').forEach(function (w) { set(w, 'max-width', '100%'); });
    all('#content #soItemsWrap .so-item-row .mini, #content #soItemsWrap .so-item-row input, #content #soItemsWrap .so-item-row select').forEach(function (e) { set(e, 'font-size', '11px'); });
    all('#content #soItemsWrap .so-tot-row').forEach(function (r) { set(r, 'min-width', '0'); set(r, 'max-width', '100%'); });
    all('#content #soItemsWrap .so-item-row input, #content #soItemsWrap .so-item-row select').forEach(function (i) { set(i, 'max-width', '100%'); set(i, 'box-sizing', 'border-box'); });
  }

  function fixInstHead() {
    all('#content .sales-inst-table-head').forEach(function (h) {
      set(h, 'display', 'flex'); set(h, 'align-items', 'center'); set(h, 'gap', '8px');
      set(h, 'flex-wrap', 'nowrap'); set(h, 'min-width', '0');
    });
    all('#content .sales-inst-table-head .count').forEach(function (c) {
      var tx = (c.textContent || '').trim();
      var cut = tx.split(' · ')[0];
      if (cut && cut !== tx) c.textContent = cut;
      c.removeAttribute('title');
      set(c, 'white-space', 'nowrap'); set(c, 'overflow', 'hidden'); set(c, 'text-overflow', 'ellipsis');
      set(c, 'min-width', '0'); set(c, 'flex', '1 1 auto'); set(c, 'font-size', '11px');
    });
    all('body:not(.page-shipments) #content table.items td, body:not(.page-shipments) #content table.items th').forEach(function (c) {
      set(c, 'padding', '2px 4px'); set(c, 'font-size', '10.5px');
    });
    all('body:not(.page-shipments) #content table.items input, body:not(.page-shipments) #content table.items select').forEach(function (i) {
      set(i, 'font-size', '10.5px'); set(i, 'max-width', '100%'); set(i, 'box-sizing', 'border-box');
    });
  }

  function fixG2Items() {
    if (!isMob()) return;
    all('#content #g2Items .g2-grid2, #content #g2Items .g2-grid').forEach(function (g) {
      set(g, 'display', 'block'); set(g, 'width', 'auto'); set(g, 'max-width', '100%');
    });
    all('#content #g2Items .g2-item').forEach(function (card) {
      set(card, 'padding', '7px 9px');
      all('.g2-f', card).forEach(function (f) {
        set(f, 'display', 'flex'); set(f, 'flex-direction', 'row'); set(f, 'flex-wrap', 'nowrap');
        set(f, 'align-items', 'center'); set(f, 'justify-content', 'space-between');
        set(f, 'gap', '8px'); set(f, 'width', 'auto'); set(f, 'max-width', '100%');
        set(f, 'padding', '0'); set(f, 'margin', '0');
        set(f, 'height', '34px'); set(f, 'min-height', '34px'); set(f, 'max-height', '34px');
        var kids = all(':scope > *', f);
        if (kids.length > 1) {
          var lab = kids[0], ctl = kids[kids.length - 1];
          set(lab, 'flex', '0 0 auto'); set(lab, 'max-width', '48%'); set(lab, 'white-space', 'nowrap');
          set(lab, 'overflow', 'hidden'); set(lab, 'text-overflow', 'ellipsis');
          set(lab, 'color', '#6b7a90'); set(lab, 'font-weight', '600'); set(lab, 'font-size', '10.5px'); set(lab, 'margin', '0'); set(lab, 'line-height', '1.2');
          set(ctl, 'flex', '1 1 auto'); set(ctl, 'max-width', '52%'); set(ctl, 'min-width', '0');
        }
        all('input, select, textarea', f).forEach(function (i) {
          set(i, 'font-size', '10.5px'); set(i, 'min-height', '0'); set(i, 'max-width', '100%'); set(i, 'box-sizing', 'border-box');
          set(i, 'height', '29px'); set(i, 'padding', '2px 6px');
        });
        all('.g2-box', f).forEach(function (bx) {
          set(bx, 'height', '29px'); set(bx, 'min-height', '0'); set(bx, 'font-size', '10.5px');
          set(bx, 'padding', '2px 6px'); set(bx, 'display', 'flex'); set(bx, 'align-items', 'center');
        });
      });
    });
  }

  function fixPrTabs() {
    if (!isMob()) return;
    all('#content .pr-mode-tabs').forEach(function (t) {
      set(t, 'display', 'flex'); set(t, 'flex-wrap', 'wrap'); set(t, 'overflow-x', 'visible');
      set(t, 'overflow-y', 'visible'); set(t, 'height', 'auto'); set(t, 'max-height', 'none');
      set(t, 'width', 'auto'); set(t, 'max-width', '100%'); set(t, 'gap', '5px');
      set(t, 'padding', '0'); set(t, 'white-space', 'normal');
      all(':scope > *', t).forEach(function (b) {
        set(b, 'flex', '0 0 auto'); set(b, 'font-size', '11px'); set(b, 'padding', '4px 9px');
        set(b, 'height', 'auto'); set(b, 'min-height', '0'); set(b, 'white-space', 'nowrap');
        set(b, 'line-height', '1.2'); set(b, 'width', 'auto'); set(b, 'min-width', '0');
        set(b, 'max-width', '100%'); set(b, 'display', 'inline-flex');
        set(b, 'align-items', 'center'); set(b, 'justify-content', 'center');
      });
    });
  }

  function fixConProj() {
    if (!isMob()) return;
    if (!document.querySelector('#content .igpd')) return;
    // explanatory strips: long notes are deleted, not shortened
    all('#content .igpd-src').forEach(function (e) { set(e, 'display', 'none'); });
    all('#content .chip.igmx-dot').forEach(function (c) {
      var t = (c.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length > 55) { set(c, 'display', 'none'); return; }
      set(c, 'white-space', 'normal'); set(c, 'height', 'auto'); set(c, 'max-width', '100%');
    });
    // segmented tabs: wrap instead of scrolling
    all('#content .igpd-tabs').forEach(function (t) {
      set(t, 'display', 'flex'); set(t, 'flex-wrap', 'wrap'); set(t, 'overflow', 'visible');
      set(t, 'overflow-x', 'visible'); set(t, 'height', 'auto'); set(t, 'max-height', 'none');
      set(t, 'width', 'auto'); set(t, 'max-width', '100%'); set(t, 'gap', '4px');
      set(t, 'white-space', 'normal');
      all(':scope > *', t).forEach(function (b) {
        set(b, 'flex', '0 0 auto'); set(b, 'width', 'auto'); set(b, 'min-width', '0');
        set(b, 'max-width', '100%'); set(b, 'white-space', 'nowrap');
        set(b, 'font-size', '11px'); set(b, 'padding', '4px 9px');
        set(b, 'height', 'auto'); set(b, 'min-height', '0'); set(b, 'line-height', '1.2');
        set(b, 'display', 'inline-flex'); set(b, 'align-items', 'center');
      });
    });
    all('#content .igpd-box').forEach(function (b) { set(b, 'padding', '7px 9px'); set(b, 'min-height', '0'); set(b, 'height', 'auto'); });
    all('#content .igpd-grid > *').forEach(function (b) { set(b, 'min-width', '0'); });
  }

  function fixAnyTabs() {
    if (!isMob()) return;
    all('#content [class*="tabs"], #content [class*="chips"], #content .igmx-seg, #content [class*="seg"]').forEach(function (t) {
      var cs = getComputedStyle(t);
      if (t.scrollWidth <= t.clientWidth + 2 && cs.overflowX === 'visible' && cs.flexWrap === 'wrap') return;
      set(t, 'display', 'flex'); set(t, 'flex-wrap', 'wrap');
      set(t, 'overflow', 'visible'); set(t, 'overflow-x', 'visible'); set(t, 'overflow-y', 'visible');
      set(t, 'height', 'auto'); set(t, 'max-height', 'none');
      set(t, 'width', 'auto'); set(t, 'max-width', '100%');
      set(t, 'gap', '4px'); set(t, 'white-space', 'normal'); set(t, 'padding-bottom', '0');
      all(':scope > *', t).forEach(function (b) {
        set(b, 'flex', '0 0 auto'); set(b, 'width', 'auto'); set(b, 'min-width', '0'); set(b, 'max-width', '100%');
        set(b, 'white-space', 'nowrap'); set(b, 'font-size', '11px');
        set(b, 'height', 'auto'); set(b, 'min-height', '0'); set(b, 'line-height', '1.2');
        set(b, 'padding', '4px 9px'); set(b, 'display', 'inline-flex'); set(b, 'align-items', 'center');
      });
    });
  }

  function fixModal() {
    if (!isMob()) return;
    all('.modal-backdrop, .modal, .msheet').forEach(function (m) {
      var vis = m.getBoundingClientRect().height > 40;
      if (!vis) return;
      all('.mbody', m).forEach(function (b) {
        set(b, 'padding-bottom', '14px');
        set(b, 'overflow-y', 'auto');
        set(b, 'max-height', 'calc(100vh - 128px)');
      });
      all('.mbody .chip, .mbody .note, .mbody .hint, .mbody .ig-note', m).forEach(function (c) {
        var t = (c.textContent || '').replace(/\s+/g, ' ').trim();
        if (t.length > 60 && !c.querySelector('input,select,button,textarea')) { set(c, 'display', 'none'); return; }
        set(c, 'white-space', 'normal'); set(c, 'height', 'auto'); set(c, 'max-width', '100%');
      });
      all('.mbody .muted, .mbody .desc, .mbody p', m).forEach(function (c) {
        var t = (c.textContent || '').replace(/\s+/g, ' ').trim();
        if (t.length > 70 && !c.querySelector('input,select,button,textarea,table')) { set(c, 'display', 'none'); }
      });
      all('.mbody div', m).forEach(function (d) {
        if (!d.querySelector('table')) return;
        var own = '';
        for (var i = 0; i < d.childNodes.length; i++) { var n = d.childNodes[i]; if (n.nodeType === 3) own += n.nodeValue; }
        if (own.replace(/\s+/g, ' ').trim().length > 20) {
          for (var j = 0; j < d.childNodes.length; j++) { if (d.childNodes[j].nodeType === 3) d.childNodes[j].nodeValue = ''; }
        }
        all('table', d).forEach(function (t) { if (!all('tbody tr', t).length) set(t, 'display', 'none'); });
        var anyTbl = all('table', d).some(function (t) { return t.getBoundingClientRect().height > 0; });
        var anyCtl = d.querySelector('input,select,textarea,button');
        if (!anyTbl && !anyCtl && !(d.textContent || '').trim()) set(d, 'display', 'none');
      });
      all('.mbody label', m).forEach(function (l) { set(l, 'font-size', '11px'); set(l, 'line-height', '1.25'); set(l, 'margin', '0 0 1px'); });
      all('.mbody input, .mbody select, .mbody textarea', m).forEach(function (i) {
        set(i, 'height', '32px'); set(i, 'min-height', '0'); set(i, 'font-size', '12px');
        set(i, 'padding', '3px 7px'); set(i, 'box-sizing', 'border-box');
      });
      all('.mbody .row, .mbody .grid, .mbody .fgrid', m).forEach(function (g) { set(g, 'row-gap', '5px'); });
      all('.mbody .toolbar', m).forEach(function (tb) {
        set(tb, 'background', 'transparent'); set(tb, 'border', '0');
        set(tb, 'padding', '0'); set(tb, 'min-height', '0'); set(tb, 'height', 'auto');
        set(tb, 'display', 'flex'); set(tb, 'justify-content', 'flex-start');
        set(tb, 'align-items', 'center'); set(tb, 'box-shadow', 'none');
      });
      all('.mfoot', m).forEach(function (f) {
        set(f, 'padding', '6px 8px'); set(f, 'gap', '6px');
        set(f, 'position', 'sticky'); set(f, 'bottom', '0');
      });
      all('.mfoot button, .mfoot .btn', m).forEach(function (b) {
        set(b, 'height', '34px'); set(b, 'min-height', '0'); set(b, 'font-size', '12px');
        set(b, 'padding', '4px 10px'); set(b, 'line-height', '1.2');
      });
    });
  }

  function fixLongNotes() {
    all('#content p, #content small, #content .si-small-note, #content span.note, #content div.note').forEach(function (el) {
      if (el.children.length) return;
      if (el.closest('table')) return;
      if (el.closest('input, select, textarea, label')) return;
      var tx = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (tx.length >= 90 && /[،؛.؟]/.test(tx)) { set(el, 'display', 'none'); return; }
      if (tx.length < 60) return;
      if (!/[.!؟]|ملحوظة|اختياري|يمكن|تأكد|اضغط|شروط/.test(tx)) return;
      set(el, 'display', 'none');
    });
  }

  function fixActbar() {
    all('#content .page-head.igmx-actbar').forEach(function (h) {
      set(h, 'display', 'flex'); set(h, 'flex-wrap', 'wrap');
      set(h, 'align-items', 'center'); set(h, 'gap', '6px');
      set(h, 'padding', '6px 8px'); set(h, 'min-height', '0'); set(h, 'height', 'auto');
      all(':scope > .ig-back', h).forEach(function (b) { set(b, 'order', '1'); set(b, 'flex', '0 0 auto'); });
      all(':scope > h2, :scope > .h2', h).forEach(function (t) { set(t, 'order', '1'); set(t, 'flex', '1 1 auto'); set(t, 'font-size', '14px'); set(t, 'margin', '0'); set(t, 'text-align', 'start'); });
      all(':scope > .chip', h).forEach(function (c) { set(c, 'order', '1'); set(c, 'flex', '0 0 auto'); set(c, 'font-size', '10.5px'); });
      all(':scope > .spacer', h).forEach(function (c) { set(c, 'display', 'none'); });
      all(':scope > .igmx-ovbtn', h).forEach(function (c) { set(c, 'order', '1'); set(c, 'flex', '0 0 auto'); });
      all(':scope > .ig-actions', h).forEach(function (c) { set(c, 'order', '2'); set(c, 'flex', '1 0 100%'); });
      all(':scope > .card', h).forEach(function (c) { set(c, 'order', '3'); set(c, 'flex', '1 0 100%'); });
    });
    all('#content .igmx-actbar .ig-actions').forEach(function (a) {
      set(a, 'display', 'flex'); set(a, 'flex-wrap', 'wrap'); set(a, 'gap', '6px');
      set(a, 'align-items', 'center'); set(a, 'height', 'auto'); set(a, 'min-height', '0');
      set(a, 'justify-content', 'flex-start'); set(a, 'width', 'auto');
    });
    all('#content .igmx-actbar .ig-act-group, #content .igmx-actbar .ig-act-main').forEach(function (a) {
      set(a, 'display', 'flex'); set(a, 'flex-wrap', 'nowrap'); set(a, 'gap', '6px');
      set(a, 'height', 'auto'); set(a, 'width', 'auto'); set(a, 'flex', '0 0 auto');
      set(a, 'align-items', 'center');
    });
    all('#content .igmx-actbar button').forEach(function (b) {
      set(b, 'height', '32px'); set(b, 'min-height', '0'); set(b, 'padding', '4px 10px');
      set(b, 'font-size', '11.5px'); set(b, 'line-height', '1.2'); set(b, 'width', 'auto');
      set(b, 'flex', '0 0 auto');
    });
  }

  function fixItemsGrid() {
    all('#content table.items').forEach(function (t) {
      if (document.body.classList.contains("page-shipments") && t.getAttribute("data-rs-key") === "shipment-item-lines2") return;
      var heads = all('thead th', t).map(function (th) { return (th.textContent || '').replace(/\s+/g, ' ').trim(); });
      if (!heads.length) return;
      t.classList.add('igx-itbl');
      all('tbody tr', t).forEach(function (tr) {
        set(tr, 'display', 'block');
        set(tr, 'background', '#fff');
        set(tr, 'border', '1px solid #e4e9f2');
        set(tr, 'border-radius', '12px');
        set(tr, 'padding', '6px 8px');
        set(tr, 'margin', '0 0 6px');
        all('td', tr).forEach(function (td, i) {
          var lab = heads[i] || '';
          if (!lab) { set(td, 'display', 'none'); return; }
          td.setAttribute('data-l', lab);
          set(td, 'padding', '2px 0');
          set(td, 'border', '0');
          set(td, 'font-size', '11.5px');
          set(td, 'min-width', '0');
          set(td, 'width', 'auto');
        });
      });
    });
    if (!document.getElementById('igx-itbl-css')) {
      var css = document.createElement('style');
      css.id = 'igx-itbl-css';
      css.textContent = '@media (max-width:700px){table.igx-itbl{display:block!important;width:100%!important;min-width:0!important}table.igx-itbl thead{display:none!important}table.igx-itbl tbody{display:block!important;width:100%!important}table.igx-itbl tr{display:block!important;width:auto!important}table.igx-itbl td[data-l]{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:space-between!important;gap:8px!important}table.igx-itbl td[data-l]::before{content:attr(data-l);color:#6b7a90;font-weight:600;font-size:11px;flex:0 0 auto;max-width:46%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-inline-end:8px}table.igx-itbl td[data-l] input,table.igx-itbl td[data-l] select,table.igx-itbl td[data-l] .mini{max-width:52%!important;box-sizing:border-box!important;font-size:11px!important}table.igx-itbl tr.ig-bulk-price-row{display:none!important}}';
      (document.head || document.documentElement).appendChild(css);
    }
  }

  function fixPartyCards() {
    all('#content table.igmx-cards tbody tr').forEach(function (tr) {
      set(tr, 'display', 'block');
      set(tr, 'padding', '7px 9px');
      set(tr, 'border-radius', '12px');
      set(tr, 'background', '#fff');
      set(tr, 'border', '1px solid #e4e9f2');
      set(tr, 'margin', '0 0 6px');
    });
    all('#content table.igmx-cards td[data-l]').forEach(function (td) {
      var lab = td.getAttribute('data-l') || '';
      if (!lab) return;
      if (td.classList.contains('igmx-empty')) return; // empty fields stay hidden, as they were
      set(td, 'display', 'flex');
      set(td, 'align-items', 'baseline');
      set(td, 'gap', '6px');
      set(td, 'padding', '1px 0');
      set(td, 'font-size', '11.5px');
      set(td, 'line-height', '1.35');
    });
    all('#content table.igmx-cards td.igmx-title').forEach(function (td) {
      set(td, 'font-size', '14px');
      set(td, 'font-weight', '800');
      set(td, 'padding', '0 0 3px');
    });
  }

  function fixLedgerTables() {
    all('#content table.sales-inst-table, #content table.nr-tbl').forEach(function (t) {
      all('th, td', t).forEach(function (c) {
        set(c, 'padding', '3px 5px');
        set(c, 'font-size', '10.5px');
        set(c, 'line-height', '1.3');
        set(c, 'white-space', 'nowrap');
      });
      all('th', t).forEach(function (c) { set(c, 'font-size', '10px'); set(c, 'font-weight', '800'); });
    });
  }

  function ensureCardCss() {
    if (document.getElementById('igx-cardcss')) return;
    var st = document.createElement('style');
    st.id = 'igx-cardcss';
    st.textContent = '@media (max-width:700px){table.igx-cardified{display:none!important}}' +
      '@media print{table.igx-cardified{display:table!important}.igx-doccards{display:none!important}}' +
      '.igx-doccards{display:flex!important;flex-direction:column!important;gap:6px!important}' +
      '.igx-doccard{background:#fff!important;border:1px solid #e4e9f2!important;border-radius:12px!important;padding:8px 10px!important}' +
      '.igx-doccard .igx-dc-hd{font-size:12.5px!important;font-weight:800!important;color:#14233b!important;margin:0 0 4px!important;line-height:1.3!important;display:block!important}' +
      '.igx-doccard .igx-dc-rw{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:baseline!important;justify-content:space-between!important;gap:10px!important;font-size:11.5px!important;line-height:1.5!important;padding:1px 0!important;margin:0!important}' +
      '.igx-doccard .igx-dc-rw .igx-dc-l{color:#6b7a90!important;font-weight:600!important;flex:0 0 auto!important;max-width:50%!important;white-space:nowrap!important;font-size:11.5px!important}' +
      '.igx-doccard .igx-dc-rw .igx-dc-v{font-weight:800!important;color:#14233b!important;text-align:end!important;flex:1 1 auto!important;min-width:0!important;overflow-wrap:anywhere!important;font-size:11.5px!important;direction:ltr!important;unicode-bidi:embed!important}' +
      '.igx-doccard .igx-dc-rw.igx-dc-tot{border-top:1px dashed #e4e9f2!important;margin-top:3px!important;padding-top:4px!important}';
    document.head.appendChild(st);
  }

  function cardifyTable(t) {
    ensureCardCss();
    var wrap = t.parentElement;
    if (!wrap) return;
    var heads = all('thead th', t).map(function (th) { return (th.textContent || '').replace(/\s+/g, ' ').trim(); });
    var trs = all('tbody tr', t);
    if (!trs.length || !heads.length) return;
    var sig = trs.length + '|' + heads.join(',') + '|' + (trs[0].textContent || '').replace(/\s+/g, ' ').slice(0, 60);
    var old = wrap.querySelector('.igx-doccards');
    if (old && old.getAttribute('data-sig') === sig) return;
    if (old) old.parentNode.removeChild(old);
    var list = document.createElement('div');
    list.className = 'igx-doccards';
    list.setAttribute('data-sig', sig);
    trs.forEach(function (tr) {
      var cells = all('td', tr);
      if (!cells.length) return;
      var card = document.createElement('div');
      card.className = 'igx-doccard';
      var title = '';
      var rows = [];
      cells.forEach(function (td, i) {
        var txt = (td.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) return;
        var lab = (heads[i] || '').replace(/\s+/g, ' ').trim();
        if (!lab) { if (!title) title = txt; return; }
        rows.push({ l: lab, v: txt });
      });
      if (title) {
        var hd = document.createElement('div');
        hd.className = 'igx-dc-hd';
        hd.textContent = title;
        card.appendChild(hd);
      }
      rows.forEach(function (r) {
        var rw = document.createElement('div');
        rw.className = 'igx-dc-rw' + (/إجمالي|الرصيد|المتأخر/.test(r.l) ? ' igx-dc-tot' : '');
        var l = document.createElement('span'); l.className = 'igx-dc-l'; l.textContent = r.l;
        var v = document.createElement('span'); v.className = 'igx-dc-v'; v.textContent = r.v;
        rw.appendChild(l); rw.appendChild(v);
        card.appendChild(rw);
      });
      list.appendChild(card);
    });
    t.classList.add('igx-cardified');
    wrap.insertBefore(list, t);
  }

  function hideHintBlocks() {
    all('#content *').forEach(function (el) {
      if (el.querySelector && el.querySelector('table')) return;
      var own = '';
      for (var i = 0; i < el.childNodes.length; i++) {
        var n = el.childNodes[i];
        if (n.nodeType === 3) own += n.nodeValue;
      }
      own = own.replace(/\s+/g, ' ').trim();
      if (!own) return;
      if (/اسحب الجدول|يمينا ويسارا|يمينًا ويسارًا|تمرير افقي|تمرير أفقي|اسحب لرؤية|باقي الأعمدة/.test(own)) {
        if (el.children.length === 0) set(el, 'display', 'none');
        else el.childNodes.forEach(function (n) { if (n.nodeType === 3) n.nodeValue = ''; });
      }
    });
  }

  function hideEmptyTable(t) {
    var trs = all('tbody tr', t);
    if (trs.length) return false;
    set(t, 'display', 'none');
    return true;
  }

  function fixWideLedgers() {
    if (!isMob()) return;
    hideHintBlocks();
    all('#content table.sales-inst-table:not(.inv-bal), #content table.nr-tbl').forEach(function (t) {
      if (!hideEmptyTable(t)) cardifyTable(t);
    });
    all('#content *').forEach(function (e) {
      if (e.children.length) return;
      var t = (e.textContent || '').trim();
      if (t.indexOf('اسحب الجدول') >= 0 && t.length < 90) { set(e, 'display', 'none'); if (e.parentElement && !e.parentElement.querySelector('table')) set(e.parentElement, 'display', 'none'); }
    });
  }

  function fixFilterBoxes() {
    all('#content .igmx-flt, #content .igmx-flt-off').forEach(function (f) {
      set(f, 'min-height', '0'); set(f, 'padding', '4px 6px'); set(f, 'row-gap', '4px');
    });
    all('#content .card > div').forEach(function (d) {
      if (!d.children.length && !(d.textContent || '').trim()) { set(d, 'display', 'none'); }
    });
  }

  function fixPeriods() {
    all('#content .dx-periods').forEach(function (p) { set(p, 'flex-wrap', 'wrap'); set(p, 'overflow', 'visible'); set(p, 'gap', '4px'); set(p, 'max-width', '100%'); });
    all('#content .dx-periods button').forEach(function (b) { set(b, 'min-height', '30px'); set(b, 'padding', '5px 10px'); set(b, 'font-size', '11.5px'); });
  }

  function fixKpi() {
    all('#content .dx-kpi-body, #content .dx-kpi').forEach(function (k) { set(k, 'min-width', '0'); set(k, 'max-width', '100%'); set(k, 'overflow', 'hidden'); });
    all('#content .dx-kpi-body small, #content .dx-kpi small').forEach(function (s) {
      set(s, 'display', 'block'); set(s, 'max-width', '100%'); set(s, 'overflow', 'hidden');
      set(s, 'text-overflow', 'ellipsis'); set(s, 'white-space', 'nowrap');
    });
    all('#content .dx-kpi-body strong').forEach(function (s) { set(s, 'white-space', 'nowrap'); set(s, 'font-size', '15px'); });
  }

  function fixGlNotes() {
    // GL module: delete pure explanation strips (his rule: long notes/hints are not wanted)
    if (!document.body.classList.contains('page-gl')) return;
    // known pure-explanation blocks in the GL module
    all('#content .ig-v15-finscope, #content .gld-note').forEach(function (e) { set(e, 'display', 'none'); });
    var re = /(^|\s)(gl|gld|gls)?-?(note|notes|hint|hints|tip|tips|explain|explainer|desc-note|help)(\s|$)/;
    all('#content div, #content p, #content section, #content aside').forEach(function (e) {
      var cls = (e.className || '').toString();
      if (!re.test(cls)) return;
      if (e.querySelector('input,select,textarea,button,table')) return;
      var t = (e.innerText || '').trim();
      if (t.length < 70) return;
      set(e, 'display', 'none');
    });
  }

  function fixHeadBack() {
    if (!isMob()) return;
    all('#content .gl-head-card, #content .page-head, #content [class*="head-card"], #content [class*="pagehead"], #content .card-ttl').forEach(function (h) {
      var heads = all('h1, h2, h3', h);
      if (!heads.length) return;
      var btns = all('button, a, .btn, .chip', h).filter(function (b) {
        if (b.querySelector('h1,h2,h3')) return false;
        var t = (b.textContent || '').replace(/\s+/g, ' ').trim();
        return t.length > 0 && t.length <= 45 && /رجوع|عودة|الرجوع/.test(t);
      });
      if (!btns.length) return;
      var bar = btns[0].parentElement;
      if (!bar || bar === h) return;
      set(bar, 'order', '-1'); set(bar, 'align-self', 'flex-start'); set(bar, 'flex', '0 0 auto');
      set(bar, 'display', 'flex'); set(bar, 'flex-wrap', 'wrap'); set(bar, 'gap', '4px');
      set(bar, 'width', 'auto'); set(bar, 'min-width', '0'); set(bar, 'max-width', '100%');
      var wrap = bar.parentElement;
      if (wrap) {
        set(wrap, 'display', 'flex'); set(wrap, 'flex-direction', 'column');
        set(wrap, 'align-items', 'stretch'); set(wrap, 'row-gap', '4px');
        set(wrap, 'flex-wrap', 'nowrap'); set(wrap, 'width', 'auto'); set(wrap, 'max-width', '100%');
      }
      heads.forEach(function (t) {
        var holder = t.parentElement;
        if (holder && holder !== wrap) {
          set(holder, 'order', '2'); set(holder, 'flex', '1 1 100%');
          set(holder, 'width', '100%'); set(holder, 'max-width', '100%'); set(holder, 'min-width', '0');
        }
        set(t, 'order', '2'); set(t, 'width', '100%'); set(t, 'max-width', '100%');
        set(t, 'min-width', '0'); set(t, 'white-space', 'normal');
        set(t, 'overflow', 'visible'); set(t, 'text-overflow', 'clip');
        set(t, 'font-size', '15px'); set(t, 'line-height', '1.3'); set(t, 'height', 'auto');
        set(t, 'margin', '0');
      });
      btns.forEach(function (b) {
        set(b, 'white-space', 'nowrap'); set(b, 'width', 'auto'); set(b, 'min-width', '0');
        set(b, 'max-width', '100%'); set(b, 'flex', '0 0 auto');
        set(b, 'font-size', '11px'); set(b, 'padding', '3px 9px');
        set(b, 'height', '28px'); set(b, 'min-height', '0'); set(b, 'line-height', '1.2');
        set(b, 'overflow', 'visible'); set(b, 'text-overflow', 'clip');
      });
    });
  }

  function fixGlHead() {
    if (!document.body.classList.contains('page-gl')) return;
    all('#content .gl-head-actions button, #content .gl-head-actions .btn').forEach(function (b) {
      set(b, 'width', 'auto'); set(b, 'min-width', '0'); set(b, 'max-width', 'none');
      set(b, 'white-space', 'nowrap'); set(b, 'flex', '0 0 auto');
      set(b, 'font-size', '11px'); set(b, 'padding', '3px 8px');
      set(b, 'height', '30px'); set(b, 'min-height', '0'); set(b, 'line-height', '1.2');
    });
    all('#content .gl-head-actions').forEach(function (a) { set(a, 'flex', '0 0 auto'); set(a, 'width', 'auto'); set(a, 'min-width', '0'); });
    all('#content .gl-head-card').forEach(function (h) { set(h, 'padding', '6px 8px'); set(h, 'min-height', '0'); set(h, 'margin-bottom', '6px'); });
    all('#content .gl-head-card h2, #content .gl-head-card h3').forEach(function (t) { set(t, 'font-size', '14px'); set(t, 'margin', '0'); });
    all('#content .gl-head-card .btn').forEach(function (b) { set(b, 'min-height', '30px'); set(b, 'padding', '3px 9px'); set(b, 'font-size', '11.5px'); });
  }

  function fixNotices() {
    all('#content [class*="notice"], #content [class*="alert"], #content [class*="warn"], #content .note, #content .ig-note').forEach(function (n) {
      set(n, 'max-width', '100%');
      set(n, 'white-space', 'normal');
      set(n, 'overflow-wrap', 'anywhere');
      set(n, 'height', 'auto');
      set(n, 'flex-wrap', 'wrap');
      set(n, 'row-gap', '6px');
      set(n, 'box-sizing', 'border-box');
    });
  }

  function unclipText() {
    all('#content .chip, #content small, #content [class*="note"], #content [class*="status"], #content [class*="hint"]').forEach(function (e) {
      if (e.querySelector('input,select,textarea,button,table')) return;
      if (e.scrollWidth <= e.clientWidth + 3) return;
      var cs = getComputedStyle(e);
      if (cs.whiteSpace !== 'nowrap') return;
      set(e, 'white-space', 'normal'); set(e, 'height', 'auto'); set(e, 'max-width', '100%');
      set(e, 'display', 'inline-block'); set(e, 'line-height', '1.35');
    });
  }

  function fixFontFloor() {
    all('#content small').forEach(function (s) { set(s, 'font-size', '11px'); });
  }

  function fixBottomBar() {
    var c = document.getElementById('content');
    if (!c) return;
    var bar = document.querySelector('.ig-actbar');
    var vis = bar && bar.getBoundingClientRect().height > 0 && getComputedStyle(bar).display !== 'none';
    set(c, 'padding-bottom', vis ? '64px' : '10px');
  }

  try { window.__igFit = function () { fitBoxValues(); fixApCards(); try{fixWideLedgers();}catch(e){} }; } catch (e) { }

  var running = false;
  function apply() {
    if (running) return;
    running = true;
    try {
      if (!isMob()) { running = false; return; }
      if (document.body.classList.contains('page-salesApproval') || document.body.classList.contains('page-saleOrder')) { running = false; return; }
      [fixTopbar, fixStats, fixReportHead, fixWideTables, fixListCards,
        fixStageStrip, fixSoHead, fixSoMetrics, fixSoItems, fixApCards, fixPartyCards,
        fixLedgerTables, fixWideLedgers, fixFilterBoxes, fixPeriods, fixKpi, fixGlHead,
        fixGlNotes, fixNotices, fixInstHead, fixItemsGrid, fixActbar, fixLongNotes, fixG2Items, fixPrTabs, fixConProj, fixModal, unclipText, fixHeadBack, fixAnyTabs, fixFontFloor, fixBottomBar].forEach(function (fn) {
        try { fn(); (window.__igLog = window.__igLog || []).push('ok:' + fn.name); } catch (e) { (window.__igLog = window.__igLog || []).push('ERR:' + fn.name + ':' + e.message); }
      });
    } catch (e) { }
    running = false;
  }

  var t = null;
  function sched() { clearTimeout(t); t = setTimeout(apply, 120); } (window.__igPass = window.__igPass || []).push(apply);
  function boot() {
    var c = document.getElementById('content');
    if (window.MutationObserver) new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', sched);
    document.addEventListener('click', function () { [120, 400, 900, 1600].forEach(function (d) { setTimeout(apply, d); }); }, true);
    document.addEventListener('change', function () { [120, 400, 900].forEach(function (d) { setTimeout(apply, d); }); }, true);
    sched();
    setTimeout(sched, 800);
  }
  boot();
}
