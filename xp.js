/* VOID Experimental runtime. Loaded from the verified package cache only while Experimental Mode is active.
   Presentation only: it never reads or writes notes, folders, attachments or settings. Exposes window.VOID_XP. */
(function () {
  'use strict';
  if (window.VOID_XP) return;
  const root = document.documentElement, nav = document.querySelector('.bottom-nav');
  let mo = null, ro = null;
  const cleanups = [];
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); cleanups.push(() => t.removeEventListener(e, f, o)); };

  /* wavy gradient defs used by progress waves */
  function mountDefs() {
    if (document.getElementById('xpDefs')) return;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.id = 'xpDefs'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<defs><linearGradient id="xpWaveG" x1="0" x2="1"><stop offset="0" stop-color="#e9deff"/><stop offset="1" stop-color="#8a5cff"/></linearGradient></defs>';
    document.body.appendChild(s);
  }

  /* navigation: the existing indicator already travels; we only make sure it re-measures on resize / split-screen */
  function mountNav() {
    if (!nav || ro) return;
    if ('ResizeObserver' in window) { ro = new ResizeObserver(() => dispatchEvent(new Event('resize'))); ro.observe(nav); }
    /* tactile press feedback: a tiny haptic where the device supports it, never required */
    on(nav, 'pointerdown', e => { if (e.target.closest('.nav-btn') && navigator.vibrate) try { navigator.vibrate(6); } catch (_) {} }, { passive: true });
  }

  /* real-state wavy progress. set(0..1) is driven only by genuine progress; indeterminate() when the size is unknown */
  function wave(el) {
    el.innerHTML = '<svg class="xp-wave" viewBox="0 0 240 14" preserveAspectRatio="none" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><path class="tr" d="M0 7 Q10 0 20 7 T40 7 T60 7 T80 7 T100 7 T120 7 T140 7 T160 7 T180 7 T200 7 T220 7 T240 7"/><path class="fl" pathLength="240" stroke-dasharray="24 24" d=""/></svg>';
    const svg = el.firstChild, fl = svg.querySelector('.fl'), d = svg.querySelector('.tr').getAttribute('d');
    fl.setAttribute('d', d); fl.setAttribute('stroke-dasharray', '240 240'); fl.style.animation = 'none';
    return {
      set(p) { p = Math.max(0, Math.min(1, p)); fl.setAttribute('stroke-dashoffset', String(240 - 240 * p)); svg.setAttribute('aria-valuenow', String(Math.round(p * 100))); },
      indeterminate() { svg.removeAttribute('aria-valuenow'); fl.setAttribute('stroke-dasharray', '48 192'); fl.setAttribute('stroke-dashoffset', '0'); fl.style.animation = ''; }
    };
  }

  function mountFeedback() {
  /* ---- v1.1: feedback driven only by real state changes ---- */
  /* save confirmation: when the editor reports "saved", pop the status pill and give a tiny haptic */
  const ss = document.getElementById('saveState');
  if (ss && 'MutationObserver' in window) {
    let last = ss.dataset.state;
    mo = new MutationObserver(() => {
      const s = ss.dataset.state; if (s === last) return; last = s;
      if (s === 'saved') { ss.classList.remove('xp-pop'); void ss.offsetWidth; ss.classList.add('xp-pop'); if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {} }
    });
    mo.observe(ss, { attributes: true, attributeFilter: ['data-state'] });
  }
  /* notifications: the line under a toast shows the real time left before it hides (same formula the app uses) */
  const ts = document.getElementById('toast'); let tmo = null;
  if (ts && 'MutationObserver' in window) {
    tmo = new MutationObserver(() => { if (ts.classList.contains('show')) ts.style.setProperty('--xp-td', Math.min(5200, 2200 + (ts.textContent || '').length * 40) + 'ms'); });
    tmo.observe(ts, { attributes: true, attributeFilter: ['class'] });
    cleanups.push(() => tmo.disconnect());
  }
  /* selection: a short haptic tick when a note card becomes selected */
  const grid = document.getElementById('notesGrid');
  if (grid) on(grid, 'click', e => { if (e.target.closest('.nc-chk') && navigator.vibrate) try { navigator.vibrate(5); } catch (_) {} }, { passive: true });
  }
  /* v1.2: gooey filter for the liquid reloader + a tick when it starts and finishes (real state only) */
  function mountLiquid() {
    if (!document.getElementById('xpGooDefs')) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'xpGooDefs'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<defs><filter id="xpGoo" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"/></filter></defs>';
      document.body.appendChild(s);
    }
    const p = document.getElementById('ptr');
    if (p && 'MutationObserver' in window) { let l = p.dataset.state; const m = new MutationObserver(() => { const v = p.dataset.state; if (v === l) return; l = v; if ((v === 'loading' || v === 'done') && navigator.vibrate) try { navigator.vibrate(v === 'done' ? 10 : 6); } catch (_) {} }); m.observe(p, { attributes: true, attributeFilter: ['data-state'] }); cleanups.push(() => m.disconnect()); }
  }
  function mount() { mountDefs(); mountNav(); mountFeedback(); mountLiquid(); }
  function unmount() {
    cleanups.splice(0).forEach(f => { try { f(); } catch (_) {} });
    if (ro) { ro.disconnect(); ro = null; } if (mo) { mo.disconnect(); mo = null; }
    ['xpDefs', 'xpGooDefs'].forEach(i => { const d = document.getElementById(i); if (d) d.remove(); });
    delete window.VOID_XP;
  }
  window.VOID_XP = { version: '1.2.0', mount, unmount, wave };
  mount();
})();
