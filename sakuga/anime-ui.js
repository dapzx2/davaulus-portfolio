// Sakuga Anime UI: mobile slide-in manga sidebar, zero-reflow scroll meter & speed edges,
// panel scroll reveals, and lean SakugaFX click/hover VFX without idle CPU or GPU bloat.
(() => {
'use strict';

const byId = (id) => document.getElementById(id);
const fx = window.SakugaFX;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isCalm = () => fx ? fx.calm : reducedMotion.matches;
const isGlass = () => document.documentElement.dataset.style === 'glass';
let remeasureNav = null;
let remeasurePipe = null;
const refreshCursors = () => { remeasureNav?.(); remeasurePipe?.(); };
const inSakugaHost = (el) => el?.closest('sakuga-button, sakuga-toggle, sakuga-checkbox, sakuga-rating, sakuga-slider, sakuga-toast');
const clampPageX = (x, margin = 16) => Math.max(scrollX + margin, Math.min(scrollX + innerWidth - margin, x));
const clampPageY = (y, topM = 16, botM = 16) => Math.max(scrollY + topM, Math.min(scrollY + innerHeight - botM, y));
const clampViewX = (x, margin = 16) => Math.max(margin, Math.min(innerWidth - margin, x));
const clampViewY = (y, topM = 16, botM = 16) => Math.max(topM, Math.min(innerHeight - botM, y));

let lastBurstAt = -1000;
function clickBurst(e, el, kind = 'tap') {
  if (!fx || isCalm() || isGlass()) return null;
  const now = performance.now();
  if (now - lastBurstAt < 80) return null;
  lastBurstAt = now;

  const isPinned = Boolean(el?.closest('.mast, .anime-drawer, .pdf-modal'));
  const hasPointer = Boolean(e && e.detail > 0 && (e.clientX || e.clientY));
  let x, y;
  if (hasPointer) {
    x = isPinned ? e.clientX : e.clientX + scrollX;
    y = isPinned ? e.clientY : e.clientY + scrollY;
  } else if (el) {
    const r = el.getBoundingClientRect();
    x = (isPinned ? r.left : r.left + scrollX) + r.width * 0.5;
    y = (isPinned ? r.top : r.top + scrollY) + r.height * 0.5;
  } else {
    return null;
  }
  x = (isPinned ? clampViewX : clampPageX)(x, 16);
  y = (isPinned ? clampViewY : clampPageY)(y, 16, 16);

  const run = (fn) => (isPinned && fx.fixed ? fx.fixed(fn) : fn());
  run(() => {
    if (kind === 'heavy') {
      fx.ring(x, y, { r: 21, life: 0.38, w: 2.6 });
      fx.slash(x, y, { len: 64, ang: -0.34, thick: 6.5, life: 0.36 });
      fx.shards(x, y, { n: 4, speed: 118, size: 4, life: 0.5, arc: 4.8, grav: 220 });
      fx.kira(x, y, { r: 8, life: 0.44, col: fx.P.accent });
    } else if (kind === 'accent') {
      fx.ring(x, y, { r: 17, life: 0.34, w: 2.3 });
      fx.ticks(x, y, { n: 4, r: 11, len: 9.5, dir: -Math.PI / 2, fan: 1.35, life: 0.36 });
      fx.kira(x, y, { r: 7, life: 0.38, col: fx.P.accent });
    } else {
      fx.ring(x, y, { r: 13, life: 0.3, w: 2 });
      fx.ticks(x, y, { n: 3, r: 9, len: 8, dir: -Math.PI / 2, fan: 0.95, life: 0.32 });
      fx.kira(x, y, { r: 5.5, life: 0.32, col: fx.P.accent });
    }
  });
  return { x, y, isPinned };
}

// ───────── Procedural Web Audio Anime Foley Synth (0 KB Assets, Zero Idle CPU) ─────────
let audioCtx = null;
let noiseBuf = null;
let lastSfxTime = -1000;
let sfxEnabled = (() => {
  try {
    const saved = localStorage.getItem('sfx');
    if (saved === 'off') return false;
    if (saved === 'on') return true;
  } catch {}
  return !isCalm();
})();

function ensureAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.055));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  noiseBuf = buf;
  return buf;
}

function playSfx(kind = 'tap') {
  if (!sfxEnabled || isGlass()) return;
  const nowMs = performance.now();
  if (nowMs - lastSfxTime < 40) return;
  lastSfxTime = nowMs;
  const ctx = ensureAudio();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const tone = (type, f0, f1, dur, vol, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + delay + dur);
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(vol, t + delay + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.01);
    };

    if (kind === 'glass') {
      tone('sine', 659.25, 668, 0.09, 0.036, 0);
      tone('sine', 987.77, 1002, 0.11, 0.032, 0.022);
      tone('sine', 1318.51, 1340, 0.14, 0.026, 0.046);
    } else if (isGlass()) {
      if (kind === 'tap') {
        tone('sine', 880, 1174.66, 0.032, 0.034);
      } else if (kind === 'kachi') {
        tone('sine', 783.99, 1046.5, 0.036, 0.036, 0);
        tone('sine', 1318.51, 1567.98, 0.048, 0.028, 0.018);
      } else if (kind === 'ink') {
        tone('sine', 523.25, 587.33, 0.036, 0.038, 0);
        tone('sine', 783.99, 880, 0.056, 0.04, 0.026);
      } else if (kind === 'scan') {
        tone('sine', 740, 1108.73, 0.055, 0.034, 0);
        tone('sine', 1480, 1661.22, 0.05, 0.022, 0.016);
      } else if (kind === 'shutter') {
        tone('sine', 659.25, 987.77, 0.05, 0.034, 0);
        tone('sine', 1318.51, 1760, 0.068, 0.028, 0.018);
      } else if (kind === 'don') {
        tone('sine', 440, 392, 0.095, 0.042, 0);
        tone('sine', 880, 1046.5, 0.072, 0.03, 0.012);
      }
    } else if (kind === 'tap') {
      tone('triangle', 480, 165, 0.026, 0.042);
    } else if (kind === 'kachi') {
      tone('triangle', 680, 320, 0.022, 0.042, 0);
      tone('sine', 1060, 740, 0.026, 0.036, 0.016);
    } else if (kind === 'ink') {
      tone('sine', 523.25, 587.33, 0.036, 0.042, 0);
      tone('sine', 783.99, 880, 0.056, 0.045, 0.026);
    } else if (kind === 'scan') {
      tone('sine', 580, 940, 0.046, 0.042);
    } else if (kind === 'shutter') {
      const src = ctx.createBufferSource();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = getNoiseBuffer(ctx);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1600, t);
      flt.Q.setValueAtTime(1.2, t);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
      src.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.052);
      tone('sine', 340, 680, 0.042, 0.036, 0.012);
    } else if (kind === 'don') {
      tone('sine', 142, 54, 0.085, 0.06, 0);
      tone('triangle', 880, 660, 0.045, 0.028, 0.01);
    }
  } catch {}
}

// ───────── Masthead Style Switch (#style-btn), Sound Toggle (#sfx-btn) & Live Ink Cycler (#ink-btn) ─────────
const styleBtn = byId('style-btn');
const syncStyleBtn = () => {
  if (!styleBtn) return;
  const glass = isGlass();
  styleBtn.setAttribute('aria-pressed', glass ? 'true' : 'false');
  styleBtn.setAttribute('aria-label', glass ? 'Switch to Manga theme' : 'Switch to Liquid Glass theme');
  styleBtn.dataset.tip = glass ? 'Manga' : 'Glass';
};
syncStyleBtn();

let applyThemeSeparation = () => {};
let desiredStyle = null;
let styleSeq = 0;

addEventListener('pageshow', (e) => {
  if (e.persisted) {
    ++styleSeq;
    desiredStyle = null;
    try {
      const s = localStorage.getItem('style') === 'glass' ? 'glass' : 'manga';
      if (s === 'glass') document.documentElement.dataset.style = 'glass';
      else delete document.documentElement.dataset.style;
    } catch {}
  }
  applyThemeSeparation();
  document.dispatchEvent(new CustomEvent('stylechange'));
  requestAnimationFrame(() => {
    syncStyleBtn();
    refreshCursors();
    measureLayout();
    syncScrollUI();
  });
});

addEventListener('storage', (e) => {
  if (!e.key || e.key === 'style') {
    ++styleSeq;
    desiredStyle = null;
    try {
      const s = localStorage.getItem('style') === 'glass' ? 'glass' : 'manga';
      if (s === 'glass') document.documentElement.dataset.style = 'glass';
      else delete document.documentElement.dataset.style;
    } catch {}
    applyThemeSeparation();
    document.dispatchEvent(new CustomEvent('stylechange'));
    requestAnimationFrame(() => {
      refreshCursors();
      measureLayout();
      syncScrollUI();
    });
  }
});

if (styleBtn) {
  let lastStyleEvent = null;

  const syncAfterTransition = () => {
    const seq = styleSeq;
    requestAnimationFrame(() => {
      if (seq !== styleSeq) return;
      refreshCursors();
      measureLayout();
      syncScrollUI();
    });
  };

  const applyFlip = (target) => {
    if (target === 'glass') document.documentElement.dataset.style = 'glass';
    else delete document.documentElement.dataset.style;
    applyThemeSeparation();
    document.dispatchEvent(new CustomEvent('stylechange'));
    refreshCursors();
    measureLayout();
    syncScrollUI();
    playSfx('glass');
    clickBurst(lastStyleEvent, styleBtn, 'accent');
    byId('notice')?.show?.(target === 'glass' ? 'Theme · Liquid Glass' : 'Theme · Manga Sakuga');
    syncAfterTransition();
  };

  const commitStyle = () => {
    if (!desiredStyle) return;
    const target = desiredStyle;
    desiredStyle = null;
    if ((isGlass() ? 'glass' : 'manga') !== target) applyFlip(target);
  };

  styleBtn.addEventListener('click', (e) => {
    ++styleSeq;
    lastStyleEvent = e;
    const current = desiredStyle || (isGlass() ? 'glass' : 'manga');
    const next = current === 'glass' ? 'manga' : 'glass';
    desiredStyle = next;
    try { localStorage.setItem('style', next); } catch {}
    commitStyle();
  });
}

const sfxBtn = byId('sfx-btn');
const syncSfxBtn = () => {
  if (!sfxBtn) return;
  if (isGlass()) {
    sfxBtn.disabled = true;
    sfxBtn.setAttribute('aria-disabled', 'true');
    sfxBtn.dataset.tip = 'Manga only';
    sfxBtn.setAttribute('aria-pressed', 'false');
    sfxBtn.setAttribute('aria-label', 'Sound effects available in Manga theme only');
    return;
  }
  sfxBtn.disabled = false;
  sfxBtn.setAttribute('aria-disabled', 'false');
  sfxBtn.dataset.tip = 'Sound';
  sfxBtn.setAttribute('aria-pressed', sfxEnabled ? 'true' : 'false');
  sfxBtn.setAttribute('aria-label', sfxEnabled ? 'Mute sound effects' : 'Enable sound effects');
};
syncSfxBtn();

sfxBtn?.addEventListener('click', (e) => {
  if (isGlass() || sfxBtn.disabled) return;
  sfxEnabled = !sfxEnabled;
  syncSfxBtn();
  try { localStorage.setItem('sfx', sfxEnabled ? 'on' : 'off'); } catch {}
  if (sfxEnabled) playSfx('ink');
  triggerPop(sfxBtn);
  clickBurst(e, sfxBtn, 'tap');
  byId('notice')?.show?.(sfxEnabled ? 'Sound FX · On' : 'Sound FX · Muted');
});

const inkBtn = byId('ink-btn');
if (inkBtn) {
  const INK_LIST = [
    { id: 'shu', label: 'Ink · Shu Vermilion' },
    { id: 'ruri', label: 'Ink · Ruri Cobalt' },
    { id: 'matcha', label: 'Ink · Matcha Jade' },
    { id: 'edo', label: 'Ink · Edo Violet' },
  ];
  inkBtn.addEventListener('click', (e) => {
    const cur = document.documentElement.dataset.ink || 'shu';
    const curIdx = Math.max(0, INK_LIST.findIndex((item) => item.id === cur));
    const next = INK_LIST[(curIdx + 1) % INK_LIST.length];
    if (next.id === 'shu') delete document.documentElement.dataset.ink;
    else document.documentElement.dataset.ink = next.id;
    try { localStorage.setItem('ink', next.id); } catch {}
    playSfx('ink');
    triggerPop(inkBtn);
    clickBurst(e, inkBtn, 'accent');
    byId('notice')?.show?.(next.label);
  });
}

document.addEventListener('change', (e) => {
  const t = e.target instanceof Element ? e.target : null;
  if (t?.matches('sakuga-toggle')) playSfx('kachi');
});

document.addEventListener('click', (e) => {
  const t = e.target instanceof Element ? e.target : null;
  if (t?.closest('sakuga-button')) playSfx('don');
});

// ───────── Mobile Anime Sidebar Drawer ─────────
const menuBtn = byId('menu-btn');
const drawer = byId('mobile-drawer');
const backdrop = byId('drawer-backdrop');
const closeBtn = byId('drawer-close');

if (menuBtn && drawer && backdrop) {
  let isOpen = false;
  let closeTimer = 0;
  let lastDrawerFx = -1000;

  const drawerVfx = (opening) => {
    if (!fx || isCalm() || isGlass()) return;
    const now = performance.now();
    if (now - lastDrawerFx < 240) return;
    lastDrawerFx = now;
    const w = Math.min(300, innerWidth * 0.84);
    const seamX = innerWidth - w;
    const midY = Math.min(innerHeight * 0.42, 260);
    (fx.fixed || ((fn) => fn()))(() => {
      if (opening) {
        fx.lines(seamX + 18, midY, { n: 5, dir: Math.PI, len: 52, spread: 84, life: 0.38 });
        fx.puff(seamX + 6, innerHeight * 0.72, { size: 8.5, n: 4, vx: -26, vy: -8, life: 0.58 });
        fx.ticks(seamX - 6, midY - 60, { dir: 2.8, n: 3, r: 6, len: 15, fan: 0.45, life: 0.48 });
        fx.sfx('shu', Math.max(86, seamX - 18), 108, { size: 92, rot: -0.1, life: 0.68, ...fx.hollow() });
      } else {
        fx.lines(innerWidth - 48, midY, { n: 4, dir: 0, len: 40, spread: 56, life: 0.32 });
        fx.puff(innerWidth - 26, midY + 40, { size: 7, n: 3, vx: 20, vy: -4, life: 0.48 });
      }
    });
  };

  const openDrawer = (keyboard = false) => {
    if (isOpen) return;
    isOpen = true;
    clearTimeout(closeTimer);
    backdrop.hidden = false;
    drawer.hidden = false;
    requestAnimationFrame(() => {
      if (!isOpen) return;
      backdrop.classList.add('open');
      drawer.classList.add('open');
      document.body.classList.add('drawer-open');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', 'Close menu');
      drawer.setAttribute('aria-hidden', 'false');
      drawerVfx(true);
      playSfx('kachi');
      if (keyboard && closeBtn) requestAnimationFrame(() => closeBtn.focus());
    });
  };

  const closeDrawer = (restoreFocus = false) => {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.remove('open');
    drawer.classList.remove('open');
    document.body.classList.remove('drawer-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    drawer.setAttribute('aria-hidden', 'true');
    drawerVfx(false);
    playSfx('kachi');
    closeTimer = setTimeout(() => {
      if (!isOpen) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 420);
    if (restoreFocus) menuBtn.focus({ preventScroll: true });
  };

  menuBtn.addEventListener('click', (e) => {
    if (isOpen) closeDrawer(false);
    else openDrawer(e.detail === 0);
  });
  closeBtn?.addEventListener('click', () => closeDrawer(true));
  backdrop.addEventListener('click', () => closeDrawer(false));
  drawer.addEventListener('click', (e) => {
    if (e.target.closest('.drawer-link')) closeDrawer(false);
  });

  // Single-pointer horizontal swipe dismissal with left-edge damping & momentum velocity
  let dragId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartTime = 0;
  let dragLocked = false;
  let dragDx = 0;
  let dragWidth = 300;

  const resetDrawerDrag = () => {
    dragId = null;
    dragLocked = false;
    dragDx = 0;
    drawer.style.transition = '';
    drawer.style.transform = '';
    backdrop.style.transition = '';
    backdrop.style.opacity = '';
  };

  drawer.addEventListener('pointerdown', (e) => {
    if (!isOpen || e.pointerType === 'mouse') return;
    if (!e.isPrimary || dragId !== null) {
      resetDrawerDrag();
      return;
    }
    dragId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartTime = performance.now();
    dragLocked = false;
    dragDx = 0;
    dragWidth = drawer.getBoundingClientRect().width || 300;
  });

  drawer.addEventListener('pointermove', (e) => {
    if (dragId !== e.pointerId || !isOpen) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (!dragLocked) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
        resetDrawerDrag();
        return;
      }
      if (Math.abs(dx) < 8) return;
      dragLocked = true;
      drawer.style.transition = 'none';
      backdrop.style.transition = 'none';
      try { drawer.setPointerCapture(e.pointerId); } catch {}
    }
    dragDx = dx;
    const tx = dx < 0 ? dx * 0.14 : Math.min(dragWidth, dx);
    drawer.style.transform = `translateX(${tx.toFixed(1)}px)`;
    if (dx > 0) {
      backdrop.style.opacity = String(Math.max(0, 1 - dx / dragWidth).toFixed(3));
    }
  });

  const endDrawerDrag = (e) => {
    if (dragId !== e.pointerId) return;
    const wasLocked = dragLocked;
    const dx = dragDx;
    const elapsed = Math.max(16, performance.now() - dragStartTime);
    const velocity = dx / elapsed;
    try {
      if (drawer.hasPointerCapture(e.pointerId)) drawer.releasePointerCapture(e.pointerId);
    } catch {}
    resetDrawerDrag();
    if (wasLocked && isOpen && (dx > 88 || velocity > 0.11)) {
      closeDrawer(false);
    }
  };

  drawer.addEventListener('pointerup', endDrawerDrag);
  drawer.addEventListener('pointercancel', endDrawerDrag);

  addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer(true);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [...drawer.querySelectorAll('a[href], button:not([disabled])')];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  const desktopMq = matchMedia('(min-width: 761px)');
  desktopMq.addEventListener?.('change', (e) => {
    if (e.matches && isOpen) {
      isOpen = false;
      clearTimeout(closeTimer);
      backdrop.classList.remove('open');
      drawer.classList.remove('open');
      document.body.classList.remove('drawer-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Open menu');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.hidden = true;
      backdrop.hidden = true;
    }
  });
}

// ───────── Anime Tactile Pop Helper (Reflow-Free) ─────────
function triggerPop(el) {
  if (!el || isCalm() || isGlass() || el === styleBtn) return;
  el.classList.remove('sk-pop');
  requestAnimationFrame(() => {
    if (isGlass()) return;
    el.classList.add('sk-pop');
    el.addEventListener('animationend', () => el.classList.remove('sk-pop'), { once: true });
  });
}

// ───────── Site-Wide Sakuga Click VFX (Exact Cursor-Centered Circular Impact) ─────────
if (fx) {
  document.addEventListener('click', (e) => {
    const rawTarget = e.target instanceof Element ? e.target : null;
    if (!rawTarget || inSakugaHost(rawTarget) || rawTarget.closest('#portrait-card, #nyiur-stage, .stack-filters, #style-btn, #ink-btn, #sfx-btn, .courses-drawer summary')) return;

    const major = rawTarget.closest('.cta-primary, .utility, .menu-btn, .drawer-close');
    const cardLink = rawTarget.closest('.post-link, .next-card');
    const actionLink = rawTarget.closest('.pill, [data-copy-email], .course-link, .pdf-btn, .pdf-retry, .email, .brand, .drawer-link, .reader-back, .code-copy, a');

    if (!(major || cardLink || actionLink)) return;

    const el = major || cardLink || actionLink;
    const brandAtTop = Boolean(actionLink?.matches('.brand') && actionLink.getAttribute('href') === '#home' && scrollY < 48);
    if (brandAtTop) e.preventDefault();

    if (major?.matches('.cta-primary') || brandAtTop) playSfx('don');
    else if (major?.matches('.menu-btn, .drawer-close')) {
      // Dedicated drawer handler plays 'kachi'
    } else {
      playSfx('tap');
    }

    if (major?.matches('.cta-primary') || brandAtTop || actionLink?.matches('[data-copy-email], .code-copy')) {
      triggerPop(el);
    }

    const kind = (major?.matches('.cta-primary') || brandAtTop)
      ? 'heavy'
      : (actionLink?.matches('[data-copy-email], .code-copy') ? 'accent' : 'tap');
    const pt = clickBurst(e, el, kind);

    if (brandAtTop && pt && !isCalm() && !isGlass() && !fx.glass) {
      (fx.fixed || ((fn) => fn()))(() => {
        fx.sfx('pon', clampViewX(pt.x + 28, 48), clampViewY(pt.y + 28, 44, 30), { size: 54, rot: -0.1, life: 0.54, ...fx.hollow() });
      });
    }
  });
}

// ───────── Anime Gliding Navbar Selector (.nav-cursor) ─────────
const mastNav = document.querySelector('.mast-nav');
if (mastNav && finePointer.matches) {
  const navCursor = document.createElement('span');
  navCursor.className = 'nav-cursor';
  navCursor.setAttribute('aria-hidden', 'true');
  mastNav.prepend(navCursor);
  mastNav.classList.add('has-cursor');

  const pills = [...mastNav.querySelectorAll('.pill')];
  let pillRects = new Map();
  let hotPill = null;
  let cursorLeft = 0;

  const measureNav = () => {
    pillRects = new Map(pills.map((p) => [p, { left: p.offsetLeft, width: p.offsetWidth }]));
  };
  measureNav();
  let navResizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(navResizeTimer);
    navResizeTimer = setTimeout(measureNav, 120);
  }, { passive: true });
  document.fonts?.ready?.then(measureNav);

  const activatePill = (pill) => {
    let box = pillRects.get(pill);
    if (!box || !box.width) { measureNav(); box = pillRects.get(pill); }
    if (!box || !box.width) return;

    if (hotPill && hotPill !== pill) hotPill.classList.remove('nav-hot');
    hotPill = pill;
    pill.classList.add('nav-hot');

    const skew = isGlass() ? '' : ' skewX(-10deg)';
    cursorLeft = box.left - 4;
    navCursor.style.width = `${box.width + 8}px`;
    navCursor.style.transform = `translate3d(${cursorLeft}px, -50%, 0)${skew} scale(1)`;
    navCursor.classList.add('on');
  };

  const clearNavCursor = () => {
    const skew = isGlass() ? '' : ' skewX(-10deg)';
    navCursor.classList.remove('on');
    navCursor.style.transform = `translate3d(${cursorLeft}px, -50%, 0)${skew} scale(.94)`;
    if (hotPill) {
      hotPill.classList.remove('nav-hot');
      hotPill = null;
    }
  };

  remeasureNav = () => {
    measureNav();
    if (hotPill) activatePill(hotPill);
    else navCursor.style.transform = `translate3d(${cursorLeft}px, -50%, 0)${isGlass() ? '' : ' skewX(-10deg)'} scale(.94)`;
  };

  mastNav.addEventListener('pointerover', (e) => {
    const pill = e.target instanceof Element ? e.target.closest('.pill') : null;
    if (pill && pill !== hotPill) activatePill(pill);
  });
  mastNav.addEventListener('focusin', (e) => {
    const pill = e.target instanceof Element ? e.target.closest('.pill') : null;
    if (pill && pill.matches(':focus-visible')) activatePill(pill);
  });
  mastNav.addEventListener('pointerleave', clearNavCursor);
  mastNav.addEventListener('focusout', (e) => {
    if (!mastNav.contains(e.relatedTarget)) clearNavCursor();
  });
}

// ───────── Zero-Reflow Scroll Engine (Meter, Cached Scrollspy, GPU Speed Edges, Reveals) ─────────
const meter = document.querySelector('.scroll-meter');
const sectionIds = ['work', 'blog', 'skills', 'contact'];
const sections = sectionIds.map((id) => byId(id)).filter(Boolean);
const desktopLinks = [...document.querySelectorAll('.mast-nav a[href^="#"]')];
const drawerLinks = [...document.querySelectorAll('.drawer-nav a[href^="#"]')];

const revealEls = [...document.querySelectorAll('.case-emblem, .case-pipeline, .posts li, .stack-panel, .courses-drawer, .signoff, .workbench, .reader-actions')];
const pendingReveal = [];
let revealIO = null;

if (!isCalm() && !isGlass()) {
  for (const el of revealEls) {
    if (el.getBoundingClientRect().top > innerHeight * 0.92) {
      el.classList.add('sk-reveal');
      pendingReveal.push(el);
    }
  }
}

const revealEl = (el) => {
  if (!el.classList.contains('sk-reveal') || el.classList.contains('sk-in')) return;
  el.classList.add('sk-in');
};

const revealAll = () => {
  for (const el of pendingReveal) revealEl(el);
};

const clearReveals = () => {
  revealAll();
  if (revealIO) {
    revealIO.disconnect();
    revealIO = null;
  }
  for (const el of revealEls) el.classList.remove('sk-reveal', 'sk-in');
  pendingReveal.length = 0;
};

if (pendingReveal.length && 'IntersectionObserver' in window) {
  revealIO = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        revealEl(entry.target);
        revealIO?.unobserve(entry.target);
      }
    }
  }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
  for (const el of pendingReveal) revealIO.observe(el);
} else {
  revealAll();
}

let cachedMaxScroll = 1;
let cachedHeaderH = 88;
let cachedOffsets = [];

const measureLayout = () => {
  cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  cachedHeaderH = innerWidth <= 640 ? 78 : 88;
  cachedOffsets = sections.map((sec) => ({
    id: sec.id,
    top: Math.round(sec.getBoundingClientRect().top + scrollY),
  }));
};

let measureTimer = 0;
const scheduleMeasure = () => {
  clearTimeout(measureTimer);
  measureTimer = setTimeout(() => { measureLayout(); syncScrollUI(true); }, 100);
};

addEventListener('resize', scheduleMeasure, { passive: true });
document.fonts?.ready?.then(() => { measureLayout(); syncScrollUI(true); });
addEventListener('load', () => { measureLayout(); syncScrollUI(true); }, { once: true });
document.querySelector('.courses-drawer')?.addEventListener('toggle', () => {
  requestAnimationFrame(() => { measureLayout(); syncScrollUI(true); });
});

let lastCurrent = '';
let preferredBandId = location.hash === '#skills' ? 'skills' : 'blog';
let navTargetId = '';
let navLockUntil = 0;
let userScrolledManually = false;
let scrollRaf = 0;

const setCurrentSection = (id) => {
  if (id === lastCurrent) return;
  lastCurrent = id;
  for (const link of [...desktopLinks, ...drawerLinks]) {
    link.classList.toggle('section-current', Boolean(id) && link.getAttribute('href') === `#${id}`);
  }
};

for (const link of [...desktopLinks, ...drawerLinks]) {
  link.addEventListener('click', () => {
    const id = (link.getAttribute('href') || '').replace(/^#/, '');
    if (!id) return;
    if (id === 'blog' || id === 'skills') preferredBandId = id;
    navTargetId = id;
    navLockUntil = performance.now() + 950;
    userScrolledManually = false;
    setCurrentSection(id);
  });
}

const unlockManualScroll = () => {
  navLockUntil = 0;
  userScrolledManually = true;
};
addEventListener('wheel', unlockManualScroll, { passive: true });
addEventListener('touchstart', unlockManualScroll, { passive: true });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'Home' || e.key === 'End' || e.key === ' ') {
    unlockManualScroll();
  }
}, { passive: true });

function syncScrollUI() {
  const now = performance.now();
  const y = scrollY;
  const progress = Math.max(0, Math.min(1, y / cachedMaxScroll));

  if (meter) meter.style.transform = `scale3d(${progress.toFixed(4)}, 1, 1)`;

  if (cachedOffsets.length) {
    if (navTargetId && now < navLockUntil) {
      setCurrentSection(navTargetId);
    } else {
      let current = '';
      const marker = y + cachedHeaderH + 28;
      let prevTop = -Infinity;
      for (const sec of cachedOffsets) {
        if (sec.top <= marker) {
          if (Math.abs(sec.top - prevTop) < 24 && (sec.id === 'blog' || sec.id === 'skills')) {
            current = preferredBandId;
          } else {
            current = sec.id;
          }
          prevTop = sec.top;
        }
      }
      const atBottom = progress >= 0.99 && cachedMaxScroll > 80;
      const contactTop = cachedOffsets[cachedOffsets.length - 1]?.top ?? Infinity;
      if (atBottom && (userScrolledManually || navTargetId === 'contact' || contactTop <= marker)) {
        current = cachedOffsets[cachedOffsets.length - 1].id;
        revealAll();
      }
      setCurrentSection(current);
    }
  } else if (progress >= 0.96) {
    revealAll();
  }
}

addEventListener('hashchange', () => requestAnimationFrame(() => {
  const hashId = location.hash.replace(/^#/, '');
  if (hashId === 'blog' || hashId === 'skills') preferredBandId = hashId;
  measureLayout();
  revealAll();
  syncScrollUI(true);
}));
addEventListener('scroll', () => {
  if (!scrollRaf) {
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      syncScrollUI();
    });
  }
}, { passive: true });

measureLayout();
syncScrollUI();

// ───────── Lightweight Anime Certificates Accordion ─────────
const certsDrawer = byId('certs-drawer');
const certsSummary = certsDrawer?.querySelector(':scope > summary');
const certsClip = certsDrawer?.querySelector('.courses-clip');

if (certsDrawer && certsSummary) {
  let certsClosingTimer = 0;
  let certsOpen = certsDrawer.open;
  const syncCertsInert = () => {
    if (certsClip) certsClip.inert = !certsDrawer.open;
  };
  if (certsOpen) certsDrawer.classList.add('is-open');
  syncCertsInert();
  certsDrawer.addEventListener('toggle', syncCertsInert);

  certsSummary.addEventListener('click', (e) => {
    e.preventDefault();
    playSfx('kachi');
    if (isCalm()) {
      certsOpen = !certsDrawer.open;
      certsDrawer.open = certsOpen;
      certsDrawer.classList.toggle('is-open', certsOpen);
      syncCertsInert();
      measureLayout();
      syncScrollUI();
      return;
    }

    clearTimeout(certsClosingTimer);
    if (!certsOpen) {
      certsOpen = true;
      certsDrawer.open = true;
      syncCertsInert();
      requestAnimationFrame(() => {
        if (certsOpen) certsDrawer.classList.add('is-open');
      });
      triggerPop(certsSummary.querySelector('.courses-count'));
      clickBurst(e, certsSummary, 'accent');
      certsClosingTimer = setTimeout(() => {
        measureLayout();
        syncScrollUI();
      }, 300);
    } else {
      certsOpen = false;
      certsDrawer.classList.remove('is-open');
      if (certsClip) certsClip.inert = true;
      clickBurst(e, certsSummary, 'tap');
      certsClosingTimer = setTimeout(() => {
        if (!certsOpen) {
          certsDrawer.open = false;
          syncCertsInert();
          measureLayout();
          syncScrollUI();
        }
      }, 280);
    }
  });
}

// ───────── Built-In Manga PDF.js Canvas Reader Modal ─────────
const pdfModal = byId('pdf-modal');
const pdfBackdrop = byId('pdf-backdrop');
const pdfStage = byId('pdf-stage');
const pdfPages = byId('pdf-pages');
const pdfLoading = byId('pdf-loading');
const pdfLoadText = byId('pdf-load-text');
const pdfPageInfo = byId('pdf-page-info');
const pdfTitle = byId('pdf-title');
const pdfSub = byId('pdf-sub');
const pdfIndex = byId('pdf-index');
const pdfPrev = byId('pdf-prev');
const pdfNext = byId('pdf-next');
const pdfZoomOut = byId('pdf-zoom-out');
const pdfZoomReset = byId('pdf-zoom-reset');
const pdfZoomIn = byId('pdf-zoom-in');
const pdfVerify = byId('pdf-verify');
const pdfDownload = byId('pdf-download');
const pdfExternal = byId('pdf-external');
const pdfClose = byId('pdf-close');

if (pdfModal && pdfBackdrop && pdfStage && pdfPages && certsDrawer) {
  const certItems = [...certsDrawer.querySelectorAll('.courses > li')].map((li) => {
    const trigger = li.querySelector('a[data-pdf-trigger]');
    const verify = [...li.querySelectorAll('.course-link')].find((a) => !a.hasAttribute('data-pdf-trigger'));
    return {
      title: li.querySelector('.course-name')?.textContent?.trim() || 'Certificate',
      sub: li.querySelector('.course-info small')?.textContent?.trim() || '',
      pdfUrl: trigger?.getAttribute('href') || '',
      verifyUrl: verify?.getAttribute('href') || '',
      trigger,
    };
  }).filter((item) => item.pdfUrl);

  let pdfjsPromise = null;
  const loadPdfJs = () => {
    if (!pdfjsPromise) {
      pdfjsPromise = import(new URL('vendor/pdfjs/pdf.min.js', location.href).href)
        .then((lib) => {
          lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', location.href).href;
          return lib;
        })
        .catch((err) => {
          pdfjsPromise = null;
          throw err;
        });
    }
    return pdfjsPromise;
  };

  // Pre-warm PDF.js when user expands Certificates drawer
  certsDrawer.addEventListener('toggle', () => {
    if (certsDrawer.open) loadPdfJs().catch(() => {});
  }, { once: true });

  let activeIdx = 0;
  let activeZoom = 1;
  let activeDoc = null;
  let activeAbort = null;
  let activeLoadingTask = null;
  let renderSeq = 0;
  let modalOpen = false;
  let modalCloseTimer = 0;
  let lastOpener = null;

  const setLoadingState = (loading, msg) => {
    pdfLoading.hidden = !loading;
    if (msg && pdfLoadText) pdfLoadText.textContent = msg;
  };

  const cancelActiveLoad = () => {
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    if (activeLoadingTask) {
      const task = activeLoadingTask;
      activeLoadingTask = null;
      try { task.destroy?.(); } catch {}
    }
  };

  const updateZoomLabel = () => {
    if (pdfZoomReset) pdfZoomReset.textContent = `${Math.round(activeZoom * 100)}%`;
  };

  const renderPages = async (doc, seq) => {
    if (!doc || seq !== renderSeq || !modalOpen) return;
    pdfPages.textContent = '';
    const pad = innerWidth <= 640 ? 28 : 56;
    const availW = Math.max(240, (pdfStage.clientWidth || Math.min(1080, innerWidth - 40)) - pad);
    const dpr = Math.min(2, devicePixelRatio || 1);

    try {
      const firstPage = await doc.getPage(1);
      if (seq !== renderSeq || !modalOpen) return;
      const baseVp = firstPage.getViewport({ scale: 1 });
      const fitScale = Math.min(2.2, availW / baseVp.width);
      const viewScale = fitScale * activeZoom;

      if (pdfPageInfo) {
        pdfPageInfo.textContent = doc.numPages === 1 ? '1 page' : `${doc.numPages} pages`;
      }

      for (let num = 1; num <= doc.numPages; num++) {
        if (seq !== renderSeq || !modalOpen) return;
        const page = num === 1 ? firstPage : await doc.getPage(num);
        if (seq !== renderSeq || !modalOpen) return;

        const cssVp = page.getViewport({ scale: viewScale });
        const renderVp = page.getViewport({ scale: viewScale * dpr });
        const canvas = document.createElement('canvas');
        canvas.className = 'pdf-page';
        canvas.width = Math.ceil(renderVp.width);
        canvas.height = Math.ceil(renderVp.height);
        canvas.style.width = `${Math.round(cssVp.width)}px`;
        canvas.style.height = `${Math.round(cssVp.height)}px`;
        canvas.setAttribute('aria-label', `${pdfTitle.textContent} — Page ${num} of ${doc.numPages}`);

        const ctx = canvas.getContext('2d', { alpha: false });
        await page.render({ canvasContext: ctx, viewport: renderVp }).promise;
        if (seq !== renderSeq || !modalOpen) return;
        pdfPages.append(canvas);
        if (num === 1) {
          setLoadingState(false);
          pdfStage.scrollTop = 0;
        }
      }
    } finally {
      if (seq === renderSeq) setLoadingState(false);
    }
  };

  const renderCert = async (idx) => {
    if (!certItems.length) return;
    const seq = ++renderSeq;
    activeIdx = ((idx % certItems.length) + certItems.length) % certItems.length;
    activeZoom = 1;
    updateZoomLabel();

    cancelActiveLoad();
    const prevDoc = activeDoc;
    activeDoc = null;
    prevDoc?.destroy?.();

    const item = certItems[activeIdx];
    pdfIndex.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(certItems.length).padStart(2, '0')}`;
    pdfTitle.textContent = item.title;
    pdfSub.textContent = item.sub;
    pdfDownload.href = item.pdfUrl;
    pdfDownload.setAttribute('download', item.pdfUrl.split('/').pop() || 'certificate.pdf');
    pdfExternal.href = item.pdfUrl;
    if (item.verifyUrl) {
      pdfVerify.hidden = false;
      pdfVerify.href = item.verifyUrl;
    } else {
      pdfVerify.hidden = true;
      pdfVerify.removeAttribute('href');
    }
    if (pdfPageInfo) pdfPageInfo.textContent = 'Page —';
    pdfPages.textContent = '';
    setLoadingState(true, 'Loading PDF…');

    const ctrl = new AbortController();
    activeAbort = ctrl;
    const timeoutId = setTimeout(() => {
      ctrl.abort(new DOMException('PDF load timed out', 'TimeoutError'));
    }, 15000);

    try {
      const fullUrl = new URL(item.pdfUrl, location.href).href;
      const [lib, res] = await Promise.all([
        loadPdfJs(),
        fetch(fullUrl, { signal: ctrl.signal }),
      ]);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = new Uint8Array(await res.arrayBuffer());
      if (seq !== renderSeq || !modalOpen) return;

      setLoadingState(true, 'Rendering PDF…');
      const task = lib.getDocument({ data, useSystemFonts: true });
      activeLoadingTask = task;
      const doc = await task.promise;
      if (activeLoadingTask === task) activeLoadingTask = null;
      if (seq !== renderSeq || !modalOpen) {
        doc.destroy();
        return;
      }
      activeDoc = doc;
      await renderPages(doc, seq);
    } catch (err) {
      if (seq !== renderSeq || !modalOpen) return;
      setLoadingState(false);
      const wrap = document.createElement('div');
      wrap.className = 'pdf-error';
      const msg = document.createElement('p');
      msg.textContent = err?.name === 'TimeoutError'
        ? 'Preview timed out. Retry inline loading or open the PDF directly.'
        : 'Unable to render preview inline. Use "Save PDF" or "↗" above to open directly.';
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'pdf-retry';
      retryBtn.textContent = 'Retry preview';
      retryBtn.addEventListener('click', () => renderCert(activeIdx));
      wrap.append(msg, retryBtn);
      pdfPages.replaceChildren(wrap);
    } finally {
      clearTimeout(timeoutId);
      if (activeAbort === ctrl) activeAbort = null;
    }
  };

  const setZoom = (nextZoom) => {
    if (!modalOpen || !activeDoc) return;
    const clamped = Math.max(0.75, Math.min(2.25, Math.round(nextZoom * 4) / 4));
    if (clamped === activeZoom) return;
    activeZoom = clamped;
    updateZoomLabel();
    setLoadingState(true, 'Rendering PDF…');
    const seq = ++renderSeq;
    renderPages(activeDoc, seq).catch(() => {});
  };

  const openModal = (idx, opener) => {
    lastOpener = opener || certItems[idx]?.trigger || null;
    clearTimeout(modalCloseTimer);
    modalOpen = true;
    pdfBackdrop.hidden = false;
    pdfModal.hidden = false;
    requestAnimationFrame(() => {
      if (!modalOpen) return;
      pdfBackdrop.classList.add('open');
      pdfModal.classList.add('open');
      document.body.classList.add('modal-open');
      pdfModal.setAttribute('aria-hidden', 'false');
      pdfClose?.focus({ preventScroll: true });
      renderCert(idx);
      if (fx && !isCalm() && !isGlass()) {
        const r = pdfModal.getBoundingClientRect();
        (fx.fixed || ((fn) => fn()))(() => {
          fx.ticks(clampViewX(r.right - 22, 30), clampViewY(r.top + 22, 34), { dir: -0.7, n: 3, r: 6, len: 12, fan: 0.45, life: 0.44 });
          fx.kira(clampViewX(r.right - 36, 26), clampViewY(r.top + 32, 30), { r: 9, life: 0.62 });
        });
      }
    });
  };

  const closeModal = () => {
    if (!modalOpen) return;
    modalOpen = false;
    ++renderSeq;
    cancelActiveLoad();
    const prevDoc = activeDoc;
    activeDoc = null;
    prevDoc?.destroy?.();
    pdfBackdrop.classList.remove('open');
    pdfModal.classList.remove('open');
    document.body.classList.remove('modal-open');
    pdfModal.setAttribute('aria-hidden', 'true');
    modalCloseTimer = setTimeout(() => {
      if (!modalOpen) {
        pdfModal.hidden = true;
        pdfBackdrop.hidden = true;
        pdfPages.textContent = '';
        setLoadingState(true, 'Loading PDF…');
      }
    }, 440);
    lastOpener?.focus?.({ preventScroll: true });
  };

  const stepCert = (delta) => {
    if (!modalOpen) return;
    renderCert(activeIdx + delta);
    const btn = delta > 0 ? pdfNext : pdfPrev;
    if (fx && !isCalm() && !isGlass() && btn) {
      const r = btn.getBoundingClientRect();
      (fx.fixed || ((fn) => fn()))(() => {
        fx.lines(clampViewX(r.left + r.width * 0.5, 30), clampViewY(r.top + r.height * 0.5 + 18, 40), { n: 3, dir: delta > 0 ? 0 : Math.PI, len: 24, spread: 6, life: 0.34 });
      });
    }
  };

  document.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const raw = e.target instanceof Element ? e.target : null;
    const trigger = raw?.closest('a[data-pdf-trigger]');
    if (!trigger) return;
    const idx = certItems.findIndex((item) => item.trigger === trigger);
    if (idx >= 0) {
      e.preventDefault();
      openModal(idx, trigger);
    }
  });

  pdfPrev?.addEventListener('click', () => stepCert(-1));
  pdfNext?.addEventListener('click', () => stepCert(1));
  pdfZoomOut?.addEventListener('click', () => setZoom(activeZoom - 0.25));
  pdfZoomIn?.addEventListener('click', () => setZoom(activeZoom + 0.25));
  pdfZoomReset?.addEventListener('click', () => setZoom(1));
  pdfClose?.addEventListener('click', closeModal);
  pdfBackdrop.addEventListener('click', closeModal);
  addEventListener('keydown', (e) => {
    if (!modalOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepCert(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepCert(1); }
    else if (e.key === '=' || e.key === '+') { e.preventDefault(); setZoom(activeZoom + 0.25); }
    else if (e.key === '-') { e.preventDefault(); setZoom(activeZoom - 0.25); }
    else if (e.key === '0') { e.preventDefault(); setZoom(1); }
    else if (e.key === 'Tab') {
      const focusables = [...pdfModal.querySelectorAll('a[href]:not([hidden]), button:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])')]
        .filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !pdfModal.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

// ───────── Interactive Manga Portrait (3D Tilt, Halftone Parallax & Print Modes) ─────────
const portrait = byId('portrait-card');
const portraitFrame = portrait?.querySelector('.print-frame');
const portraitHalftone = portrait?.querySelector('.print-halftone');
const portraitGlint = portrait?.querySelector('.print-glint');
const portraitBadge = byId('portrait-badge');
const portraitBadgeLabel = portraitBadge?.querySelector('.badge-label') || portraitBadge;
let syncPortraitStyle = () => {};

if (portrait && portraitFrame) {
  const MODES = [
    { id: 'ink', label: '01 / INK', sfx: 'pon' },
    { id: 'color', label: '02 / COLOR', sfx: 'don' },
    { id: 'tone', label: '03 / TONE', sfx: 'gogo' },
  ];
  let modeIdx = 0;
  let lastSwitch = -1000;
  let rect = null;
  let tx = 0, ty = 0, cx = 0, cy = 0, clickBoost = 0;
  let tiltRaf = 0;
  let lastTiltTime = 0;

  const clampUnit = (v) => Math.max(-1, Math.min(1, v));

  const clearPortraitTransforms = () => {
    portraitFrame.style.transform = '';
    if (portraitHalftone) portraitHalftone.style.transform = '';
    if (portraitGlint) portraitGlint.style.transform = '';
  };

  const writeTilt = (settled = false) => {
    if (isGlass()) {
      clearPortraitTransforms();
      return;
    }
    if (settled) {
      portraitFrame.style.transform = '';
      if (portraitHalftone) portraitHalftone.style.transform = 'translate3d(0, 0, 0)';
      if (portraitGlint) portraitGlint.style.transform = 'translate3d(0, 0, 0)';
      return;
    }
    const sc = (1 + clickBoost).toFixed(4);
    portraitFrame.style.transform = `perspective(900px) rotateX(${(-cy * 6.5).toFixed(3)}deg) rotateY(${(cx * 7.5).toFixed(3)}deg) scale(${sc})`;
    if (portraitHalftone) {
      portraitHalftone.style.transform = `translate3d(${(cx * -14).toFixed(2)}px, ${(cy * -14).toFixed(2)}px, 0)`;
    }
    if (portraitGlint) {
      portraitGlint.style.transform = `translate3d(${(cx * 90).toFixed(1)}px, ${(cy * 90).toFixed(1)}px, 0)`;
    }
  };

  const stepTilt = (now) => {
    if (isGlass() || isCalm() || !finePointer.matches) {
      tiltRaf = 0;
      clearPortraitTransforms();
      return;
    }
    const dt = lastTiltTime ? Math.min(0.034, (now - lastTiltTime) / 1000) : 1 / 60;
    lastTiltTime = now;
    const alpha = 1 - Math.exp(-12 * dt);
    cx += (tx - cx) * alpha;
    cy += (ty - cy) * alpha;
    clickBoost *= Math.exp(-14 * dt);
    if (Math.abs(clickBoost) < 0.0005) clickBoost = 0;
    if (Math.abs(tx - cx) < 0.0015 && Math.abs(ty - cy) < 0.0015 && clickBoost === 0) {
      cx = tx;
      cy = ty;
      lastTiltTime = 0;
      writeTilt(tx === 0 && ty === 0);
      tiltRaf = 0;
      return;
    }
    writeTilt(false);
    tiltRaf = requestAnimationFrame(stepTilt);
  };

  const kickTilt = () => {
    if (isGlass() || isCalm() || !finePointer.matches) return;
    if (!tiltRaf) {
      lastTiltTime = 0;
      tiltRaf = requestAnimationFrame(stepTilt);
    }
  };

  const pulsePortrait = () => {
    if (isGlass() || isCalm() || !finePointer.matches) return;
    clickBoost = -0.028;
    kickTilt();
  };

  const cacheRect = () => {
    const b = portrait.getBoundingClientRect();
    rect = { left: b.left + scrollX, top: b.top + scrollY, width: b.width, height: b.height };
  };
  const clearCachedRect = () => { rect = null; };
  addEventListener('resize', clearCachedRect, { passive: true });
  document.addEventListener('stylechange', clearCachedRect);

  portrait.addEventListener('pointerenter', () => {
    if (isGlass() || isCalm() || !finePointer.matches) return;
    cacheRect();
    portrait.classList.add('is-tilting');
    kickTilt();
  });

  portrait.addEventListener('pointermove', (e) => {
    if (isGlass() || isCalm() || !finePointer.matches) return;
    if (!rect || !rect.width) cacheRect();
    tx = clampUnit(((e.clientX + scrollX - rect.left) / rect.width) * 2 - 1);
    ty = clampUnit(((e.clientY + scrollY - rect.top) / rect.height) * 2 - 1);
    kickTilt();
  });

  portrait.addEventListener('pointerleave', () => {
    if (isGlass() || isCalm() || !finePointer.matches) return;
    tx = 0;
    ty = 0;
    rect = null;
    portrait.classList.remove('is-tilting');
    kickTilt();
  });

  const cycleMode = (e) => {
    if (isGlass()) return;
    const now = performance.now();
    if (now - lastSwitch < 220) return;
    lastSwitch = now;

    modeIdx = (modeIdx + 1) % MODES.length;
    const mode = MODES[modeIdx];
    portrait.dataset.mode = mode.id;
    if (portraitBadgeLabel) portraitBadgeLabel.textContent = mode.label;
    if (finePointer.matches && !isCalm()) pulsePortrait();
    else triggerPop(portraitBadge);
    playSfx('shutter');

    const pt = clickBurst(e, portraitFrame, 'heavy');
    if (pt && fx && !isCalm() && !isGlass() && !fx.glass) {
      fx.sfx(mode.sfx, clampPageX(pt.x, 54), clampPageY(pt.y - 34, 44, 24), { size: 56, rot: -0.12, life: 0.55, ...fx.hollow() });
    }
  };

  portrait.addEventListener('click', cycleMode);
  portrait.addEventListener('keydown', (e) => {
    if (isGlass()) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      cycleMode();
    }
  });

  syncPortraitStyle = () => {
    if (isGlass()) {
      if (tiltRaf) {
        cancelAnimationFrame(tiltRaf);
        tiltRaf = 0;
      }
      tx = 0;
      ty = 0;
      cx = 0;
      cy = 0;
      clickBoost = 0;
      lastTiltTime = 0;
      rect = null;
      portrait.classList.remove('is-tilting');
      clearPortraitTransforms();
      modeIdx = 0;
      portrait.dataset.mode = 'ink';
      if (portraitBadgeLabel) portraitBadgeLabel.textContent = MODES[0].label;
      portrait.removeAttribute('tabindex');
      portrait.removeAttribute('role');
      portrait.removeAttribute('aria-label');
    } else {
      portrait.setAttribute('tabindex', '0');
      portrait.setAttribute('role', 'button');
      portrait.setAttribute('aria-label', 'Interactive portrait — click to switch print mode');
    }
  };
}

// ───────── Interactive NyiurCare Pipeline Stage (Gliding Cursor & Decoupled Spring Loupe) ─────────
const nyiurStage = byId('nyiur-stage');
let syncNyiurStyle = () => {};
if (nyiurStage) {
  const nyiurEmblem = byId('nyiur-emblem');
  const nyiurHud = byId('nyiur-hud');
  const emblemScene = nyiurEmblem?.querySelector('.emblem-scene');
  const nyiurLoupe = nyiurEmblem?.querySelector('.emblem-loupe');
  const pipeList = nyiurStage.querySelector('.pipeline-steps');
  const pipeCursor = pipeList?.querySelector('.pipe-cursor');
  const pipeSteps = [...nyiurStage.querySelectorAll('.pipe-step')];
  let stageIdx = Number(nyiurStage.dataset.stage) || 0;
  let hudSwapTimer = 0;

  const movePipeCursor = (idx, instant = false) => {
    if (!pipeList || !pipeCursor || !pipeSteps[idx]) return;
    const step = pipeSteps[idx];
    const w = step.offsetWidth;
    const h = step.offsetHeight;
    if (!w || !h) return;
    if (instant) pipeCursor.style.transition = 'none';
    pipeCursor.style.width = `${w}px`;
    pipeCursor.style.height = `${h}px`;
    pipeCursor.style.transform = `translate3d(${step.offsetLeft}px, ${step.offsetTop}px, 0)`;
    if (!pipeList.classList.contains('has-cursor')) pipeList.classList.add('has-cursor');
    if (instant) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => { pipeCursor.style.transition = ''; });
      });
    }
  };

  if (pipeList && pipeCursor && pipeSteps.length) {
    movePipeCursor(stageIdx, true);
    remeasurePipe = () => movePipeCursor(stageIdx, true);
    let pipeResizeT = 0;
    const syncPipeLayout = () => {
      clearTimeout(pipeResizeT);
      pipeResizeT = setTimeout(() => movePipeCursor(stageIdx, true), 60);
    };
    addEventListener('resize', syncPipeLayout, { passive: true });
    document.fonts?.ready?.then(() => movePipeCursor(stageIdx, true));
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => movePipeCursor(stageIdx, true)).observe(pipeList);
    }
  }

  const setStage = (nextIdx, { focus = false, vfx = true, event = null, triggerEl = null, burstKind = 'tap' } = {}) => {
    if (!pipeSteps.length) return;
    const idx = ((nextIdx % pipeSteps.length) + pipeSteps.length) % pipeSteps.length;
    stageIdx = idx;
    nyiurStage.dataset.stage = String(idx);

    pipeSteps.forEach((step, i) => {
      const active = i === idx;
      step.classList.toggle('is-active', active);
      step.setAttribute('aria-selected', active ? 'true' : 'false');
      step.tabIndex = active ? 0 : -1;
    });
    movePipeCursor(idx, false);

    const activeStep = pipeSteps[idx];
    if (nyiurHud && activeStep?.dataset.hud) {
      clearTimeout(hudSwapTimer);
      if (isCalm() || isGlass()) {
        nyiurHud.textContent = activeStep.dataset.hud;
        nyiurHud.classList.remove('is-swapping');
      } else {
        nyiurHud.classList.add('is-swapping');
        hudSwapTimer = setTimeout(() => {
          nyiurHud.textContent = activeStep.dataset.hud;
          nyiurHud.classList.remove('is-swapping');
        }, 70);
      }
    }
    if (focus && activeStep) activeStep.focus();
    if (vfx) {
      playSfx('scan');
      clickBurst(event, triggerEl || activeStep, burstKind);
    }
  };

  if (nyiurEmblem && emblemScene && nyiurLoupe) {
    let eRect = null;
    let scanning = false;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    let targetLx = 0, targetLy = 0, lx = 0, ly = 0;
    let emblemRaf = 0;
    let lastEmblemT = 0;

    const clampUnit = (v) => Math.max(-1, Math.min(1, v));

    const clearEmblemTransforms = () => {
      emblemScene.style.transform = '';
      nyiurLoupe.style.transform = '';
    };

    const writeEmblem = (settled = false) => {
      if (isGlass()) {
        clearEmblemTransforms();
        return;
      }
      if (settled) {
        emblemScene.style.transform = '';
        nyiurEmblem.classList.remove('is-parallax');
        return;
      }
      if (scanning) {
        nyiurLoupe.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
      }
      emblemScene.style.transform = `translate3d(${(-cx * 7).toFixed(2)}px, ${(-cy * 7).toFixed(2)}px, 0)`;
    };

    const stepEmblem = (now) => {
      if (isGlass() || isCalm() || !finePointer.matches) {
        emblemRaf = 0;
        clearEmblemTransforms();
        return;
      }
      const dt = lastEmblemT ? Math.min(0.034, (now - lastEmblemT) / 1000) : 1 / 60;
      lastEmblemT = now;
      const aScene = 1 - Math.exp(-12 * dt);
      cx += (tx - cx) * aScene;
      cy += (ty - cy) * aScene;
      if (scanning) {
        const aLoupe = 1 - Math.exp(-20 * dt);
        lx += (targetLx - lx) * aLoupe;
        ly += (targetLy - ly) * aLoupe;
      }
      const sceneDone = Math.abs(tx - cx) < 0.0015 && Math.abs(ty - cy) < 0.0015;
      const loupeDone = !scanning || (Math.abs(targetLx - lx) < 0.25 && Math.abs(targetLy - ly) < 0.25);
      if (sceneDone && loupeDone) {
        cx = tx;
        cy = ty;
        if (scanning) { lx = targetLx; ly = targetLy; }
        lastEmblemT = 0;
        writeEmblem(!scanning && tx === 0 && ty === 0);
        emblemRaf = 0;
        return;
      }
      writeEmblem(false);
      emblemRaf = requestAnimationFrame(stepEmblem);
    };

    const kickEmblem = () => {
      if (isGlass() || isCalm() || !finePointer.matches) return;
      if (!emblemRaf) {
        lastEmblemT = 0;
        emblemRaf = requestAnimationFrame(stepEmblem);
      }
    };

    const cacheEmblemRect = () => {
      const b = nyiurEmblem.getBoundingClientRect();
      eRect = { left: b.left + scrollX, top: b.top + scrollY, width: b.width, height: b.height };
    };
    const clearEmblemRect = () => { eRect = null; };
    addEventListener('resize', clearEmblemRect, { passive: true });
    document.addEventListener('stylechange', clearEmblemRect);

    const readPointer = (e) => {
      if (!eRect || !eRect.width) cacheEmblemRect();
      const px = e.clientX + scrollX;
      const py = e.clientY + scrollY;
      targetLx = Math.max(-eRect.width * 0.48, Math.min(eRect.width * 0.48, px - (eRect.left + eRect.width * 0.5)));
      targetLy = Math.max(-eRect.height * 0.48, Math.min(eRect.height * 0.48, py - (eRect.top + eRect.height * 0.5)));
      tx = clampUnit(((px - eRect.left) / eRect.width) * 2 - 1);
      ty = clampUnit(((py - eRect.top) / eRect.height) * 2 - 1);
    };

    nyiurEmblem.addEventListener('pointerenter', (e) => {
      if (isGlass() || isCalm() || !finePointer.matches) return;
      cacheEmblemRect();
      readPointer(e);
      lx = targetLx;
      ly = targetLy;
      nyiurLoupe.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
      scanning = true;
      nyiurEmblem.classList.add('is-parallax', 'is-scanning');
      kickEmblem();
    });

    nyiurEmblem.addEventListener('pointermove', (e) => {
      if (isGlass() || isCalm() || !finePointer.matches) return;
      readPointer(e);
      kickEmblem();
    });

    nyiurEmblem.addEventListener('pointerleave', () => {
      if (isGlass() || isCalm() || !finePointer.matches) return;
      scanning = false;
      nyiurEmblem.classList.remove('is-scanning');
      tx = 0;
      ty = 0;
      eRect = null;
      kickEmblem();
    });

    syncNyiurStyle = () => {
      if (isGlass()) {
        if (emblemRaf) {
          cancelAnimationFrame(emblemRaf);
          emblemRaf = 0;
        }
        scanning = false;
        tx = 0;
        ty = 0;
        cx = 0;
        cy = 0;
        targetLx = 0;
        targetLy = 0;
        lx = 0;
        ly = 0;
        lastEmblemT = 0;
        eRect = null;
        nyiurEmblem.classList.remove('is-parallax', 'is-scanning');
        clearEmblemTransforms();
        clearTimeout(hudSwapTimer);
        if (nyiurHud && pipeSteps[stageIdx]?.dataset.hud) {
          nyiurHud.textContent = pipeSteps[stageIdx].dataset.hud;
          nyiurHud.classList.remove('is-swapping');
        }
      }
    };
  }

  pipeSteps.forEach((step, idx) => {
    step.addEventListener('click', (e) => setStage(idx, { vfx: true, event: e, triggerEl: step, burstKind: 'tap' }));
  });

  nyiurEmblem?.addEventListener('click', (e) => {
    setStage(stageIdx + 1, { vfx: true, event: e, triggerEl: nyiurEmblem, burstKind: 'accent' });
  });

  pipeList?.addEventListener('keydown', (e) => {
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = stageIdx + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = stageIdx - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = pipeSteps.length - 1;
    if (next === null) return;
    e.preventDefault();
    setStage(next, { focus: true, vfx: true, triggerEl: pipeSteps[((next % pipeSteps.length) + pipeSteps.length) % pipeSteps.length], burstKind: 'tap' });
  });
}

// ───────── Interactive Stack Spotlight Filter (Zero Reflow) ─────────
const stackFilterBar = document.querySelector('.stack-filters');
const stackChips = [...document.querySelectorAll('#stack-chips .stack-chip')];
if (stackFilterBar && stackChips.length) {
  const filterBtns = [...stackFilterBar.querySelectorAll('.filter-btn')];
  let activeCat = 'all';

  const applyFilter = (cat, clickedBtn = null, event = null) => {
    activeCat = cat;
    for (const btn of filterBtns) {
      const on = btn.dataset.filter === cat;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    for (const chip of stackChips) {
      const dim = cat !== 'all' && chip.dataset.cat !== cat;
      const lit = cat !== 'all' && chip.dataset.cat === cat;
      chip.classList.toggle('is-dim', dim);
      chip.classList.toggle('is-lit', lit);
    }
    if (clickedBtn) {
      playSfx('tap');
      triggerPop(clickedBtn);
      clickBurst(event, clickedBtn, 'tap');
    }
  };

  for (const btn of filterBtns) {
    btn.addEventListener('click', (e) => {
      const target = btn.dataset.filter || 'all';
      const next = target !== 'all' && target === activeCat ? 'all' : target;
      applyFilter(next, btn, e);
    });
  }
}

// ───────── Blog Article Meta (Reading Time) & Code Block Copy ─────────
const article = document.querySelector('.reader .article');
if (article) {
  const timeEl = article.querySelector(':scope > time');
  if (timeEl && !article.querySelector('.article-meta')) {
    const words = [...article.querySelectorAll(':scope > p, :scope > h2, :scope > li')]
      .map((el) => el.textContent.trim())
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 200));
    const meta = document.createElement('div');
    meta.className = 'article-meta';
    timeEl.replaceWith(meta);
    const readSpan = document.createElement('span');
    readSpan.className = 'read-time';
    readSpan.textContent = `${mins} min read`;
    meta.append(timeEl, readSpan);
  }

  for (const pre of article.querySelectorAll('pre')) {
    if (pre.parentElement?.classList.contains('code-wrap')) continue;
    const wrap = document.createElement('div');
    wrap.className = 'code-wrap';
    pre.replaceWith(wrap);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy';
    btn.setAttribute('aria-label', 'Copy code snippet');
    btn.textContent = 'Copy';
    let copyTimer = 0;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent || '');
        btn.classList.add('is-copied');
        btn.textContent = 'Copied ✓';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          btn.classList.remove('is-copied');
          btn.textContent = 'Copy';
        }, 1800);
        byId('notice')?.show?.('Code copied');
      } catch {
        byId('notice')?.show?.('Select code to copy');
      }
    });
    wrap.append(btn, pre);
  }
}

applyThemeSeparation = () => {
  if (isGlass()) {
    window.SakugaFX?.clearFX?.();
    clearReveals();
    for (const el of document.querySelectorAll('.sk-pop')) el.classList.remove('sk-pop');
  }
  syncStyleBtn();
  syncSfxBtn();
  syncPortraitStyle();
  syncNyiurStyle();
};

applyThemeSeparation();
document.addEventListener('stylechange', applyThemeSeparation);
if ('MutationObserver' in window) {
  new MutationObserver(() => {
    applyThemeSeparation();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-style'] });
}
})();
