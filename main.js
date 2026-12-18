/* Dendis Capital – homepage interactions */
(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- real viewport width (without scrollbar) for full-bleed bgs ---------- */
  const setVW = () => doc.style.setProperty('--vw', doc.clientWidth + 'px');
  setVW();
  addEventListener('resize', setVW);

  /* =========================================================
     LENIS smooth scroll
     ========================================================= */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ autoRaf: true, lerp: 0.1, smoothWheel: true });
  }
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  // anchor links through Lenis
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) { e.preventDefault(); lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(t, { offset: -100 }) : t.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* =========================================================
     NAVBAR – shrink when leaving y = 0 (500 ms in CSS)
     ========================================================= */
  const nav = document.getElementById('nav');
  const teaser = document.querySelector('.teaser');
  const onScroll = () => {
    const y = scrollY();
    nav.classList.toggle('is-compact', y > 0);
    // over the dark hero the compact bar keeps white type (Variant2), below it switches to dark (Variant3)
    nav.classList.toggle('is-dark', y > teaser.offsetHeight - 90);
  };
  if (lenis) lenis.on('scroll', onScroll);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* =========================================================
     TEXT SPLITTING for reveals
     ========================================================= */
  function splitWords(el) {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = part;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  }

  function splitLines(el) {
    const text = el.textContent.trim();
    el.innerHTML = text.split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const words = [...el.querySelectorAll('.w')];
    const lines = [];
    let top = null;
    words.forEach(w => {
      if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; }
      lines[lines.length - 1].push(w.textContent);
    });
    el.innerHTML = lines.map((l, i) => `<span class="ln"><span class="ln__i" style="--i:${i}">${l.join(' ')}</span></span>`).join('');
  }

  /* =========================================================
     REVEALS – blur → sharp from below, staggered siblings
     ========================================================= */
  document.querySelectorAll('[data-stagger]').forEach(group => {
    [...group.children].filter(c => !c.classList.contains('table__hl')).forEach((c, i) => {
      if (!c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', '');
      c.style.setProperty('--d', (i * 0.12).toFixed(2) + 's');
    });
  });
  // cards in the benefits column reveal individually; the 3 path cards are staggered above
  document.querySelectorAll('[data-reveal="words"]').forEach(splitWords);

  const startReveals = () => {
    document.querySelectorAll('[data-reveal="lines"]').forEach(splitLines);
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(startReveals));

  /* =========================================================
     WHEEL – auto-rotate, pause on hover, arrows, box fade
     ========================================================= */
  const LOGO = {
    casinvent: `<div class="tlogo" style="width:229px"><img src="assets/logo-casinvent.png" alt="Casinvent" style="width:173px;height:26px;object-fit:cover"></div>`,
    groundcom: `<div class="tlogo" style="width:185px"><span class="crop" style="width:143px;height:32px"><img src="assets/logo-groundcom.png" alt="Groundcom" style="width:119.92%;height:152.27%;left:-9.96%;top:-26.14%"></span></div>`,
    nuvinka:   `<div class="tlogo" style="width:180px;padding-bottom:17px"><img src="assets/logo-nuvinka.png" alt="NuvinkaDx" style="width:100%;aspect-ratio:1532/389;object-fit:cover"></div>`,
    alvie:     `<div class="tlogo" style="width:146px"><img src="assets/logo-alvie.png" alt="Alvie" style="width:74px;height:40px;object-fit:cover"></div>`,
  };
  const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Morbi scelerisque egestas facilisis. ';
  const CATS = [
    { name: 'Tech',      text: LOREM, logos: ['groundcom', 'alvie', 'casinvent'] },
    { name: 'SpaceTech', text: LOREM, logos: ['casinvent', 'nuvinka'] },
    { name: 'MedTech',   text: LOREM, logos: ['casinvent', 'groundcom', 'nuvinka', 'alvie'] },
    { name: 'BioTech',   text: LOREM, logos: ['nuvinka', 'alvie', 'groundcom'] },
    { name: 'FoodTech',  text: LOREM, logos: ['alvie', 'casinvent'] },
  ];
  const N = CATS.length;
  // Figma slot geometry (wheel__labels space): unrotated left edge, box centre Y, rotation
  const SLOTS = {               // k = -3 … 3  (±3 are invisible, only for wrapping)
    lx:  [-40, 9.65, 48.3, 59.42, 40.2, 3.1, -45],
    cy:  [-110, 44.36, 176.9, 330.39, 488.78, 653.07, 830],
    rot: [-23, -15, -7, 0, 7, 15, 23],
  };
  const WIDTH = { Tech: 108.53, SpaceTech: 212.7, MedTech: 196, BioTech: 189.6, FoodTech: 294.21 };
  const slot = (arr, k) => {
    const f = Math.max(-3, Math.min(3, k)) + 3, i = Math.min(5, Math.floor(f)), t = f - i;
    return arr[i] + (arr[i + 1] - arr[i]) * t;
  };

  const labelsWrap = document.getElementById('wheelLabels');
  const labels = CATS.map((c, i) => {
    const el = document.createElement('div');
    el.className = 'wheel__label';
    el.textContent = c.name;
    el.style.width = WIDTH[c.name] + 'px';
    el.addEventListener('click', () => goTo(i));
    labelsWrap.appendChild(el);
    return el;
  });

  const box = document.querySelector('.tags__box');
  const tTitle = document.getElementById('tagTitle');
  const tText = document.getElementById('tagText');
  const tLogos = document.getElementById('tagLogos');

  let pos = 2;          // continuous position (index at the centre)
  let target = 2;
  let active = 2;
  const wrap = (v, n) => ((v % n) + n) % n;

  function opacityFor(a) {
    if (a <= 1) return 1 - 0.6 * a;
    if (a <= 2) return 0.4 - 0.2 * (a - 1);
    if (a <= 2.5) return 0.2 * (1 - (a - 2) / 0.5);
    return 0;
  }
  function renderWheel() {
    labels.forEach((el, i) => {
      let k = wrap(i - pos + N / 2, N) - N / 2;     // -2.5 … 2.5
      el.style.transform = `translate(${slot(SLOTS.lx, k).toFixed(2)}px, ${(slot(SLOTS.cy, k) - 31.385).toFixed(2)}px) rotate(${slot(SLOTS.rot, k).toFixed(2)}deg)`;
      el.style.opacity = opacityFor(Math.abs(k));
      el.style.pointerEvents = Math.abs(k) > 2.2 ? 'none' : '';
    });
  }

  function fillBox(i) {
    const c = CATS[i];
    tTitle.textContent = c.name;
    tText.textContent = c.text;
    tLogos.innerHTML = c.logos.map(k => LOGO[k]).join('');
  }
  fillBox(2);
  renderWheel();

  let swapTimer = null;
  function setActive(i) {
    if (i === active) return;
    active = i;
    box.classList.add('is-switching');
    clearTimeout(swapTimer);
    swapTimer = setTimeout(() => { fillBox(i); box.classList.remove('is-switching'); }, 350);
  }

  // tween
  let anim = null;
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function animateTo(to) {
    const from = pos, dur = reduced ? 1 : 900, t0 = performance.now();
    cancelAnimationFrame(anim);
    const tick = now => {
      const t = Math.min(1, (now - t0) / dur);
      pos = from + (to - from) * easeInOut(t);
      renderWheel();
      if (t < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  function step(dir) {
    target += dir;
    animateTo(target);
    setActive(wrap(Math.round(target), N));
  }
  function goTo(i) {
    let d = wrap(i - wrap(target, N) + N / 2, N) - N / 2;
    if (Math.abs(d) < .01) return;
    step(Math.round(d));
  }

  document.getElementById('tagNext').addEventListener('click', () => { step(1); restartAuto(); });
  document.getElementById('tagPrev').addEventListener('click', () => { step(-1); restartAuto(); });

  let paused = false, auto = null;
  const AUTO_MS = 3000;
  function restartAuto() { clearInterval(auto); auto = setInterval(() => { if (!paused && !document.hidden) step(1); }, AUTO_MS); }
  restartAuto();
  [document.getElementById('wheel'), box].forEach(el => {
    el.addEventListener('mouseenter', () => { paused = true; });
    el.addEventListener('mouseleave', () => { paused = false; restartAuto(); });
  });

  /* =========================================================
     LOGO MARQUEE – endless, never stops
     ========================================================= */
  const track = document.getElementById('marquee');
  const firstSet = track.querySelector('.marquee__set');
  let setW = 0, base = 0, x = 0, last = performance.now();
  function layoutMarquee() {
    setW = firstSet.getBoundingClientRect().width;
    const vw = doc.clientWidth;
    while (track.children.length * setW < vw + setW * 2) {
      const c = firstSet.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    }
    // Figma: first logo starts 943.5 px left of the page centre
    base = wrap(vw / 2 - 943.5, setW) - setW;
  }
  const SPEED = 55; // px / s
  function marquee(now) {
    const dt = Math.min(64, now - last) / 1000; last = now;
    if (setW) {
      x -= SPEED * dt;
      if (x <= -setW) x += setW;
      track.style.transform = `translate3d(${(base + x).toFixed(2)}px,0,0)`;
    }
    requestAnimationFrame(marquee);
  }
  addEventListener('load', layoutMarquee);
  addEventListener('resize', layoutMarquee);
  layoutMarquee();
  requestAnimationFrame(marquee);

  /* =========================================================
     DNA TABLE – purple background glides to the row under the mouse
     ========================================================= */
  const table = document.getElementById('dnaTable');
  const hl = table.querySelector('.table__hl');
  const rows = [...table.querySelectorAll('.row')];
  let activeRow = rows[0];
  function moveHL(row, instant) {
    if (instant) hl.style.transition = 'none';
    hl.style.transform = `translateY(${row.offsetTop}px)`;
    hl.style.height = row.offsetHeight + 'px';
    rows.forEach(r => r.classList.toggle('is-active', r === row));
    activeRow = row;
    if (instant) { hl.offsetHeight; hl.style.transition = ''; }
  }
  rows.forEach(r => r.addEventListener('mouseenter', () => moveHL(r)));
  moveHL(rows[0], true);
  addEventListener('resize', () => moveHL(activeRow, true));
  // highlight reveals together with the first row
  hl.style.opacity = 0;
  const hlIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setTimeout(() => (hl.style.opacity = 1), 250); hlIO.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
  hlIO.observe(table);

})();
