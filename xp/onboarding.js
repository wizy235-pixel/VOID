/* VOID Experimental onboarding: five short, skippable, interactive steps. Opens only after a verified activation (or when replayed). */
(function () {
  'use strict';
  window.VOID_XP_TOUR = function (done) {
    if (document.getElementById('xpTour')) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = [
      { k: 'HOME', t: 'A new way in', p: 'Home is now a bento: one large New note key, Quick and Folders beside it, and a command-style search bar. Try tapping the key below.', demo: 'key' },
      { k: 'NAVIGATION', t: 'A dock that flows', p: 'The dock carries a liquid light between Home, Notes and Settings. The + key stays separate so it is always within thumb reach.', demo: 'dock' },
      { k: 'NOTES & FOLDERS', t: 'Cards with an edge', p: 'Tap a note and it expands from its card into the editor. Menus grow from the control you touched. Press and hold a card to select several.', demo: 'cards' },
      { k: 'GESTURES', t: 'Pull down to refresh', p: 'Pull down from the top and a liquid drop stretches from the edge. It only moves when something is really loading.', demo: 'pull' },
      { k: 'RETURN ANYTIME', t: 'Standard is one tap away', p: 'Settings → Experimental Mode → Switch to Standard. Your notes, folders and settings are never touched either way.', demo: 'back' }
    ];
    const el = document.createElement('div'); el.id = 'xpTour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'xpTourT');
    el.innerHTML = '<style>#xpTour{position:fixed;inset:0;z-index:99996;display:grid;place-items:end center;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 16px);background:rgba(2,1,6,.72);opacity:0;transition:opacity .35s ease;font-family:var(--xfont,system-ui)}#xpTour.in{opacity:1}'
      + '#xpTour .c{width:min(420px,100%);padding:22px 20px 16px;border-radius:30px;color:#f1ecff;background:linear-gradient(160deg,rgba(255,255,255,.07),transparent 42%),#0e0a18;border:1px solid rgba(196,174,255,.34);box-shadow:0 30px 70px -20px #000,0 0 40px -22px rgba(130,84,255,.6);transform:translateY(28px) scale(.97);transition:transform .7s cubic-bezier(.3,1.35,.45,1)}#xpTour.in .c{transform:none}'
      + '#xpTour small{display:block;font:500 10px var(--mono,monospace);letter-spacing:.22em;color:#c3a6ff}#xpTour h2{margin:6px 0 8px;font-size:23px;font-weight:800;letter-spacing:-.045em}#xpTour p{margin:0 0 16px;font-size:13.5px;line-height:1.55;color:#b9b0cf}'
      + '#xpTour .demo{height:84px;margin:0 0 16px;border-radius:20px;border:1px solid rgba(196,174,255,.2);background:#09070f;display:grid;place-items:center;overflow:hidden}#xpTour .demo button{border:0;border-radius:18px 18px 18px 6px;padding:14px 22px;font:800 14px inherit;color:#0b0618;background:linear-gradient(135deg,#e9deff,#a98aff 40%,#6c3cff);transition:transform .4s cubic-bezier(.3,1.35,.45,1)}#xpTour .demo button:active{transform:scale(.9)}'
      + '#xpTour .demo i{display:block;width:46px;height:34px;border-radius:12px;background:#181226;border:1px solid rgba(196,174,255,.3);margin:0 5px;animation:xt 1.8s cubic-bezier(.3,1.35,.45,1) infinite alternate}@keyframes xt{to{transform:translateY(-10px);border-color:#9a6bff}}'
      + '#xpTour .dots{display:flex;gap:6px;margin-bottom:14px}#xpTour .dots b{height:5px;flex:1;border-radius:3px;background:rgba(196,174,255,.18);transition:background .3s}#xpTour .dots b.on{background:#9a6bff}'
      + '#xpTour .row{display:flex;gap:10px}#xpTour .row button{flex:1;height:48px;border-radius:15px;font:800 14px inherit;border:1px solid rgba(196,174,255,.3);background:#181226;color:#f1ecff;cursor:pointer;transition:transform .35s cubic-bezier(.3,1.35,.45,1)}#xpTour .row button:active{transform:scale(.95)}#xpTour .row .go{background:linear-gradient(135deg,#e9deff,#a98aff 40%,#6c3cff);color:#0b0618;border:0}'
      + ':root[data-theme=light] #xpTour{background:rgba(40,30,70,.4)}:root[data-theme=light] #xpTour .c{color:#1d1536;background:linear-gradient(160deg,rgba(255,255,255,.9),#f6f2ff 60%),#fff;border-color:rgba(98,71,201,.25);box-shadow:0 30px 60px -24px rgba(60,40,120,.45)}:root[data-theme=light] #xpTour p{color:#5b5275}:root[data-theme=light] #xpTour small{color:#6247c9}:root[data-theme=light] #xpTour .demo{background:#f3eeff;border-color:rgba(98,71,201,.2)}:root[data-theme=light] #xpTour .demo i,:root[data-theme=light] #xpTour .row button{background:#fff;color:#1d1536;border-color:rgba(98,71,201,.25)}:root[data-theme=light] #xpTour .row .go,:root[data-theme=light] #xpTour .demo button{color:#fff;background:linear-gradient(135deg,#8a63ff,#6247c9)}:root[data-theme=light] #xpTour .dots b{background:rgba(98,71,201,.16)}:root[data-theme=light] #xpTour .dots b.on{background:#6247c9}'
      + '@media (prefers-reduced-motion:reduce){#xpTour,#xpTour .c,#xpTour i{transition:none;animation:none}}</style>'
      + '<div class="c"><div class="dots"></div><small id="xpTourK"></small><h2 id="xpTourT"></h2><p id="xpTourP"></p><div class="demo" id="xpTourD" aria-hidden="true"></div><div class="row"><button type="button" id="xpTourSkip">Skip</button><button type="button" class="go" id="xpTourNext">Next</button></div></div>';
    document.body.appendChild(el);
    const q = s => el.querySelector(s), dots = q('.dots'); steps.forEach(() => dots.appendChild(document.createElement('b')));
    let i = 0, finished = false;
    const demo = d => d === 'key' ? '<button type="button" id="xpDemoKey">New note</button>' : d === 'back' ? '<button type="button" id="xpDemoKey">Switch to Standard</button>' : '<i></i><i style="animation-delay:.2s"></i><i style="animation-delay:.4s"></i>';
    function show() {
      const s = steps[i]; q('#xpTourK').textContent = s.k; q('#xpTourT').textContent = s.t; q('#xpTourP').textContent = s.p; q('#xpTourD').innerHTML = demo(s.demo);
      [...dots.children].forEach((b, n) => b.classList.toggle('on', n <= i)); q('#xpTourNext').textContent = i === steps.length - 1 ? 'Start exploring' : 'Next'; q('#xpTourSkip').hidden = i === steps.length - 1;
    }
    function finish() { if (finished) return; finished = true; el.classList.remove('in'); document.removeEventListener('keydown', key); setTimeout(() => { el.remove(); }, reduce ? 0 : 380); try { done && done(); } catch (_) {} }
    const key = e => { if (e.key === 'Escape') finish(); };
    q('#xpTourNext').onclick = () => { if (i >= steps.length - 1) finish(); else { i++; show(); } };
    q('#xpTourSkip').onclick = finish; document.addEventListener('keydown', key);
    show(); requestAnimationFrame(() => el.classList.add('in')); q('#xpTourNext').focus();
  };
})();
