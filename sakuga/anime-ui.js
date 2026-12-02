// Sakuga Anime UI: mobile slide-in manga sidebar, zero-reflow scroll meter & speed edges,
// panel scroll reveals, and lean SakugaFX click/hover VFX without idle CPU or GPU bloat.
(() => {
'use strict';

const byId = (id) => document.getElementById(id);
const fx = window.SakugaFX;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const isCalm = () => fx ? fx.calm : matchMedia('(prefers-reduced-motion: reduce)').matches;
const inSakugaHost = (el) => el?.closest('sakuga-button, sakuga-toggle, sakuga-checkbox, sakuga-rating, sakuga-slider, sakuga-toast');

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
    if (!fx || isCalm()) return;
    const now = performance.now();
    if (now - lastDrawerFx < 240) return;
    lastDrawerFx = now;
    const w = Math.min(300, innerWidth * 0.84);
    const seamX = scrollX + innerWidth - w;
    const midY = scrollY + Math.min(innerHeight * 0.42, 260);
    if (opening) {
      fx.lines(seamX + 18, midY, { n: 5, dir: Math.PI, len: 52, spread: 84, life: 0.38 });
      fx.puff(seamX + 6, scrollY + innerHeight * 0.72, { size: 8.5, n: 4, vx: -26, vy: -8, life: 0.58 });
      fx.ticks(seamX - 6, midY - 60, { dir: 2.8, n: 3, r: 6, len: 15, fan: 0.45, life: 0.48 });
      fx.sfx('shu', Math.max(scrollX + 86, seamX - 18), scrollY + 108, { size: 92, rot: -0.1, life: 0.68, ...fx.hollow() });
    } else {
      fx.lines(scrollX + innerWidth - 48, midY, { n: 4, dir: 0, len: 40, spread: 56, life: 0.32 });
      fx.puff(scrollX + innerWidth - 26, midY + 40, { size: 7, n: 3, vx: 20, vy: -4, life: 0.48 });
    }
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
    closeTimer = setTimeout(() => {
      if (!isOpen) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 460);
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
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeDrawer(true);
  });
  const desktopMq = matchMedia('(min-width: 641px)');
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
  if (!el || isCalm()) return;
  el.classList.remove('sk-pop');
  requestAnimationFrame(() => {
    el.classList.add('sk-pop');
    el.addEventListener('animationend', () => el.classList.remove('sk-pop'), { once: true });
  });
}

const clampPageY = (y) => Math.max(scrollY + 38, y);

// ───────── Site-Wide Sakuga Click & Selective Hover VFX ─────────
if (fx) {
  let lastClickFx = -1000;
  let lastTapFx = -1000;
  let lastHoverFx = -1000;
  const hoverSeen = new WeakMap();

  document.addEventListener('click', (e) => {
    if (isCalm()) return;
    const rawTarget = e.target instanceof Element ? e.target : null;
    if (!rawTarget || inSakugaHost(rawTarget) || rawTarget.closest('#portrait-card')) return;

    const now = performance.now();
    const major = rawTarget.closest('.cta-primary, .utility, .menu-btn, .drawer-close, .courses-drawer summary');
    const cardLink = rawTarget.closest('.post-link, .next-card');
    const actionLink = rawTarget.closest('.pill, .course-link, .pdf-btn, .email, .brand, .drawer-link, a');

    if (major || cardLink || actionLink) {
      if (now - lastClickFx < 140) return;
      lastClickFx = now;
      const el = major || cardLink || actionLink;
      const center = fx.at(el);
      const px = e.clientX ? e.clientX + scrollX : center.x;
      const py = clampPageY(e.clientY ? e.clientY + scrollY : center.y);

      if (major) {
        triggerPop(major.matches('.courses-drawer summary') ? major.querySelector('.courses-count') : major);
        if (major.matches('.cta-primary')) {
          fx.slash(center.x, center.y, { len: 88, ang: -0.32, thick: 9, life: 0.46 });
          fx.shards(px, py, { n: 5, speed: 138, size: 4.8, life: 0.64, arc: 5.5, grav: 240 });
          fx.puff(center.x - center.w * 0.42, center.y + 8, { size: 6.5, n: 3, vx: -18, vy: -4, life: 0.56 });
          fx.ticks(center.x + center.w * 0.45, py, { dir: -0.5, n: 3, r: 6, len: 13, fan: 0.45, life: 0.48 });
          fx.kira(center.x + center.w * 0.38, center.y - 10, { r: 9.5, life: 0.66, col: fx.P.fill });
        } else {
          const downDir = center.y < scrollY + 90 ? 0.85 : -0.85;
          fx.ticks(px, py, { dir: downDir, n: 3, r: 7, len: 12, fan: 0.52, life: 0.46 });
          fx.shards(px, py, { n: 4, speed: 115, size: 4.2, life: 0.58, dir: center.y < scrollY + 90 ? Math.PI / 2 : -Math.PI / 2, arc: 2.0, grav: 220 });
          fx.ring(px, py, { rx: 16, ry: 9, life: 0.40, w: 2.8 });
          fx.kira(px + 10, py + (center.y < scrollY + 90 ? 12 : -10), { r: 7.5, life: 0.58 });
        }
      } else if (cardLink) {
        fx.lines(center.x + center.w * 0.35, py, { n: 4, dir: 0, len: 38, spread: 12, life: 0.36 });
        fx.shards(px, py, { n: 3, speed: 108, size: 4, life: 0.54, arc: 4.5, grav: 210 });
        fx.ticks(px, py, { dir: -0.7, n: 2, r: 6, len: 11, fan: 0.45, life: 0.44 });
      } else {
        const downHalf = center.y < scrollY + 90;
        fx.ticks(px, py, { dir: downHalf ? 0.75 : -0.85, n: 3, r: 6, len: 10, fan: 0.45, life: 0.42 });
        fx.shards(px, py, { n: 3, speed: 92, size: 3.6, life: 0.52, dir: downHalf ? Math.PI / 2 : -Math.PI / 2, arc: 1.6, grav: 210 });
        fx.ring(px, py, { rx: 13, ry: 7.5, life: 0.36, w: 2.2 });
      }
      return;
    }

    if (e.clientX && e.clientY && now - lastTapFx >= 180) {
      lastTapFx = now;
      const px = e.clientX + scrollX;
      const py = clampPageY(e.clientY + scrollY);
      fx.ring(px, py, { rx: 12, ry: 12, life: 0.38, w: 2.2 });
      fx.ticks(px, py, { dir: -Math.PI / 4, n: 2, r: 6, len: 8.5, fan: 0.65, life: 0.36 });
    }
  });

  if (finePointer.matches) {
    const HOVER_SEL = '.cta-primary, .utility, .menu-btn, .post-link, .next-card, .brand, .links .pill, .signoff .email, .course-link, .pdf-btn';
    document.addEventListener('pointerover', (e) => {
      if (isCalm()) return;
      const rawTarget = e.target instanceof Element ? e.target : null;
      if (!rawTarget || inSakugaHost(rawTarget)) return;
      const el = rawTarget.closest(HOVER_SEL);
      if (!el || (e.relatedTarget instanceof Element && el.contains(e.relatedTarget))) return;

      const now = performance.now();
      const prev = hoverSeen.get(el) || 0;
      if (now - lastHoverFx < 140 || now - prev < 380) return;
      lastHoverFx = now;
      hoverSeen.set(el, now);

      const c = fx.at(el);
      const topSafe = c.y < scrollY + 90;

      if (el.matches('.post-link, .next-card')) {
        fx.ticks(c.x + c.w * 0.46, c.y - 6, { dir: -0.45, n: 2, r: 5, len: 9, fan: 0.4, life: 0.42 });
      } else if (el.matches('.brand')) {
        fx.kira(c.x + c.w * 0.5, clampPageY(c.y + 10), { r: 7, life: 0.58, col: fx.P.accent });
      } else if (el.matches('.links .pill, .signoff .email, .course-link, .pdf-btn')) {
        const hx = c.x + c.w * 0.48;
        const hy = clampPageY(c.y - c.h * 0.42);
        fx.ticks(hx, hy, { dir: -0.65, n: 2, r: 5, len: 9.5, fan: 0.45, life: 0.44 });
        fx.kira(c.x + c.w * 0.42, clampPageY(c.y - c.h * 0.36), { r: 6.5, life: 0.56, col: fx.P.accent });
      } else {
        const hx = c.x + c.w * 0.42;
        const hy = clampPageY(topSafe ? c.y + c.h * 0.38 : c.y - c.h * 0.38);
        fx.ticks(hx, hy, { dir: topSafe ? 0.65 : -0.7, n: 3, r: 5, len: 10, fan: 0.45, life: 0.44 });
        fx.kira(hx - 6, hy, { r: 7, life: 0.58, col: fx.P.fill });
      }
    });
  }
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
  let lastNavSpark = -1000;
  let hotPill = null;
  let cursorLeft = 0;
  let cursorScale = 0.85;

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

    if (fx && !isCalm()) {
      const now = performance.now();
      if (now - lastNavSpark >= 150) {
        lastNavSpark = now;
        const c = fx.at(pill);
        const sy = clampPageY(c.y + 14);
        fx.ticks(c.x + c.w * 0.38, sy, { dir: 0.65, n: 2, r: 4, len: 8, fan: 0.45, life: 0.38 });
        fx.kira(c.x - c.w * 0.34, sy, { r: 6, life: 0.52, col: fx.P.accent });
      }
    }

    if (hotPill && hotPill !== pill) hotPill.classList.remove('nav-hot');
    hotPill = pill;
    pill.classList.add('nav-hot');

    cursorLeft = box.left;
    cursorScale = box.width / 80;
    navCursor.style.transform = `translate3d(${cursorLeft}px, -50%, 0) skewX(-12deg) scaleX(${cursorScale.toFixed(4)}) scaleY(1)`;
    navCursor.classList.add('on');
  };

  const clearNavCursor = () => {
    navCursor.classList.remove('on');
    navCursor.style.transform = `translate3d(${cursorLeft}px, -50%, 0) skewX(-12deg) scaleX(${(cursorScale * 0.92).toFixed(4)}) scaleY(.86)`;
    if (hotPill) {
      hotPill.classList.remove('nav-hot');
      hotPill = null;
    }
  };

  mastNav.addEventListener('pointerover', (e) => {
    const pill = e.target instanceof Element ? e.target.closest('.pill') : null;
    if (pill && pill !== hotPill) activatePill(pill);
  });
  mastNav.addEventListener('focusin', (e) => {
    const pill = e.target instanceof Element ? e.target.closest('.pill') : null;
    if (pill) activatePill(pill);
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

let edgeLeft = null, edgeRight = null, edgeTimer = 0;
if (!isCalm() && document.body) {
  edgeLeft = document.createElement('span');
  edgeLeft.className = 'speed-edge left';
  edgeLeft.setAttribute('aria-hidden', 'true');
  edgeRight = document.createElement('span');
  edgeRight.className = 'speed-edge right';
  edgeRight.setAttribute('aria-hidden', 'true');
  document.body.append(edgeLeft, edgeRight);
}

const revealEls = [...document.querySelectorAll('.case-emblem, .case-pipeline, .posts li, .stack-list li, .signoff, .workbench, .reader-actions')];
const pendingReveal = [];

if (!isCalm()) {
  for (const el of revealEls) {
    if (el.getBoundingClientRect().top > innerHeight * 0.92) {
      el.classList.add('sk-reveal');
      pendingReveal.push(el);
    }
  }
}

let lastRevealFx = -1000;
const revealEl = (el, withFx, rect) => {
  if (!el.classList.contains('sk-reveal') || el.classList.contains('sk-in')) return;
  el.classList.add('sk-in');
  if (!withFx || !fx || isCalm()) return;
  const now = performance.now();
  if (el.matches('.case-pipeline, .signoff, .workbench') && now - lastRevealFx >= 300) {
    lastRevealFx = now;
    const c = rect
      ? { x: rect.left + scrollX + rect.width * 0.5, y: rect.top + scrollY + rect.height * 0.5, w: rect.width, h: rect.height }
      : fx.at(el);
    fx.ticks(c.x + c.w * 0.44, clampPageY(c.y - c.h * 0.36), { dir: -0.75, n: 3, r: 6, len: 11, fan: 0.48, life: 0.3 });
  }
};

const revealAll = () => {
  for (const el of pendingReveal) revealEl(el, false);
};

if (pendingReveal.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        revealEl(entry.target, true, entry.boundingClientRect);
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
  for (const el of pendingReveal) io.observe(el);
} else {
  revealAll();
}

let cachedMaxScroll = 1;
let cachedHeaderH = 88;
let cachedOffsets = [];
let accAnimating = false;

const measureLayout = () => {
  cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  cachedHeaderH = innerWidth <= 640 ? 78 : 88;
  cachedOffsets = sections.map((sec) => ({ id: sec.id, top: sec.offsetTop }));
};

let measureTimer = 0;
const scheduleMeasure = () => {
  if (accAnimating) return;
  clearTimeout(measureTimer);
  measureTimer = setTimeout(() => { measureLayout(); syncScrollUI(true); }, 100);
};

if ('ResizeObserver' in window && document.body) {
  new ResizeObserver(scheduleMeasure).observe(document.body);
}
addEventListener('resize', scheduleMeasure, { passive: true });
document.querySelector('.courses-drawer')?.addEventListener('toggle', () => {
  if (accAnimating) return;
  requestAnimationFrame(() => { measureLayout(); syncScrollUI(true); });
});

let lastCurrent = '';
let lastY = scrollY;
let lastTime = performance.now();
let scrollRaf = 0;

function syncScrollUI(skipVelocity = false) {
  const now = performance.now();
  const y = scrollY;
  const progress = Math.max(0, Math.min(1, y / cachedMaxScroll));

  if (meter) meter.style.transform = `scale3d(${progress.toFixed(4)}, 1, 1)`;

  if (cachedOffsets.length) {
    let current = '';
    if (progress >= 0.96) {
      current = cachedOffsets[cachedOffsets.length - 1].id;
      revealAll();
    } else {
      const marker = y + cachedHeaderH + 24;
      for (const sec of cachedOffsets) {
        if (sec.top <= marker) current = sec.id;
      }
    }
    if (current !== lastCurrent) {
      lastCurrent = current;
      for (const link of [...desktopLinks, ...drawerLinks]) {
        link.classList.toggle('section-current', Boolean(current) && link.getAttribute('href') === `#${current}`);
      }
    }
  } else if (progress >= 0.96) {
    revealAll();
  }

  if (!skipVelocity && edgeLeft && edgeRight) {
    const dt = Math.max(16, now - lastTime);
    const velocity = ((y - lastY) / dt) * 1000;
    if (Math.abs(velocity) > 1650) {
      edgeLeft.classList.add('on');
      edgeRight.classList.add('on');
      clearTimeout(edgeTimer);
      edgeTimer = setTimeout(() => {
        edgeLeft.classList.remove('on');
        edgeRight.classList.remove('on');
      }, 220);
    }
  }

  lastY = y;
  lastTime = now;
}

addEventListener('hashchange', () => requestAnimationFrame(() => { revealAll(); syncScrollUI(true); }));
addEventListener('scroll', () => {
  if (!scrollRaf) {
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      syncScrollUI(false);
    });
  }
}, { passive: true });

measureLayout();
syncScrollUI(true);

// ───────── Animated Certificates Accordion ─────────
const certsDrawer = byId('certs-drawer');
const certsSummary = certsDrawer?.querySelector(':scope > summary');
const certsBody = certsDrawer?.querySelector(':scope > .courses-body');

if (certsDrawer && certsSummary && certsBody) {
  let accAnim = null;
  let expanding = certsDrawer.open;
  if (expanding) certsDrawer.classList.add('is-open');

  certsSummary.addEventListener('click', (e) => {
    e.preventDefault();
    if (isCalm() || !certsBody.animate) {
      expanding = !certsDrawer.open;
      certsDrawer.open = expanding;
      certsDrawer.classList.toggle('is-open', expanding);
      certsDrawer.classList.remove('is-closing');
      requestAnimationFrame(() => { measureLayout(); syncScrollUI(true); });
      return;
    }

    const curH = certsDrawer.open ? certsBody.getBoundingClientRect().height : 0;
    if (accAnim) {
      accAnim.onfinish = null;
      accAnim.cancel();
      accAnim = null;
    }

    if (!expanding) {
      expanding = true;
      accAnimating = true;
      certsDrawer.classList.remove('is-closing');
      certsDrawer.open = true;
      certsDrawer.classList.add('is-open');
      const endH = certsBody.scrollHeight;
      certsBody.style.contain = 'layout paint';
      certsBody.style.overflow = 'hidden';
      accAnim = certsBody.animate(
        [{ height: `${curH}px`, opacity: curH ? 1 : 0 }, { height: `${endH}px`, opacity: 1 }],
        { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
      accAnim.onfinish = () => {
        accAnim = null;
        accAnimating = false;
        certsBody.style.contain = '';
        certsBody.style.overflow = '';
        measureLayout();
        syncScrollUI(true);
      };
      if (fx) {
        const c = fx.at(certsSummary);
        fx.puff(c.x - c.w * 0.36, c.y + 18, { size: 7, n: 3, vx: -16, vy: 8, life: 0.54 });
      }
    } else {
      expanding = false;
      accAnimating = true;
      certsDrawer.classList.remove('is-open');
      certsDrawer.classList.add('is-closing');
      certsBody.style.contain = 'layout paint';
      certsBody.style.overflow = 'hidden';
      accAnim = certsBody.animate(
        [{ height: `${curH}px`, opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: 360, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
      );
      accAnim.onfinish = () => {
        accAnim = null;
        accAnimating = false;
        certsDrawer.open = false;
        certsDrawer.classList.remove('is-closing');
        certsBody.style.contain = '';
        certsBody.style.overflow = '';
        measureLayout();
        syncScrollUI(true);
      };
      if (fx) {
        const c = fx.at(certsSummary);
        fx.puff(c.x + c.w * 0.38, c.y + 8, { size: 6, n: 3, vx: 14, vy: -4, life: 0.48 });
      }
    }
  });
}

// ───────── Built-In Manga PDF.js Canvas Reader Modal ─────────
const pdfModal = byId('pdf-modal');
const pdfBackdrop = byId('pdf-backdrop');
const pdfStage = byId('pdf-stage');
const pdfPages = byId('pdf-pages');
const pdfLoading = byId('pdf-loading');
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
      pdfjsPromise = import(new URL('vendor/pdfjs/pdf.min.js', location.href).href).then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', location.href).href;
        return lib;
      });
    }
    return pdfjsPromise;
  };

  let activeIdx = 0;
  let activeZoom = 1;
  let activeDoc = null;
  let renderSeq = 0;
  let modalOpen = false;
  let modalCloseTimer = 0;
  let lastOpener = null;

  const updateZoomLabel = () => {
    if (pdfZoomReset) pdfZoomReset.textContent = `${Math.round(activeZoom * 100)}%`;
  };

  const renderPages = async (doc, seq) => {
    if (!doc || seq !== renderSeq || !modalOpen) return;
    pdfPages.textContent = '';
    const pad = innerWidth <= 640 ? 28 : 56;
    const availW = Math.max(240, (pdfStage.clientWidth || Math.min(1080, innerWidth - 40)) - pad);
    const dpr = Math.min(2, devicePixelRatio || 1);

    const firstPage = await doc.getPage(1);
    if (seq !== renderSeq || !modalOpen) return;
    const baseVp = firstPage.getViewport({ scale: 1 });
    const fitScale = Math.min(2.2, availW / baseVp.width);
    const viewScale = fitScale * activeZoom;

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
    }

    if (pdfPageInfo) {
      pdfPageInfo.textContent = doc.numPages === 1 ? '1 page' : `${doc.numPages} pages`;
    }
    pdfLoading.hidden = true;
    pdfStage.scrollTop = 0;
  };

  const renderCert = async (idx) => {
    if (!certItems.length) return;
    const seq = ++renderSeq;
    activeIdx = ((idx % certItems.length) + certItems.length) % certItems.length;
    activeZoom = 1;
    updateZoomLabel();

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
    pdfLoading.hidden = false;

    try {
      const lib = await loadPdfJs();
      if (seq !== renderSeq || !modalOpen) return;
      const task = lib.getDocument(new URL(item.pdfUrl, location.href).href);
      const doc = await task.promise;
      if (seq !== renderSeq || !modalOpen) {
        doc.destroy();
        return;
      }
      activeDoc = doc;
      await renderPages(doc, seq);
    } catch {
      if (seq !== renderSeq || !modalOpen) return;
      pdfLoading.hidden = true;
      const err = document.createElement('p');
      err.className = 'pdf-error';
      err.textContent = 'Unable to render preview inline. Use "Save PDF" or "↗" above to open the certificate directly.';
      pdfPages.replaceChildren(err);
    }
  };

  const setZoom = (nextZoom) => {
    if (!modalOpen || !activeDoc) return;
    const clamped = Math.max(0.75, Math.min(2.25, Math.round(nextZoom * 4) / 4));
    if (clamped === activeZoom) return;
    activeZoom = clamped;
    updateZoomLabel();
    pdfLoading.hidden = false;
    const seq = ++renderSeq;
    renderPages(activeDoc, seq);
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
      if (fx && !isCalm()) {
        const c = fx.at(pdfModal);
        fx.ticks(c.x + c.w * 0.44, clampPageY(c.y - c.h * 0.44), { dir: -0.7, n: 3, r: 6, len: 12, fan: 0.45, life: 0.44 });
        fx.kira(c.x + c.w * 0.4, clampPageY(c.y - c.h * 0.4), { r: 9, life: 0.62 });
      }
    });
  };

  const closeModal = () => {
    if (!modalOpen) return;
    modalOpen = false;
    ++renderSeq;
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
        pdfLoading.hidden = false;
      }
    }, 440);
    lastOpener?.focus?.({ preventScroll: true });
  };

  const stepCert = (delta) => {
    if (!modalOpen) return;
    renderCert(activeIdx + delta);
    if (fx && !isCalm()) {
      const btn = delta > 0 ? pdfNext : pdfPrev;
      const c = fx.at(btn);
      fx.lines(c.x, clampPageY(c.y + 18), { n: 3, dir: delta > 0 ? 0 : Math.PI, len: 24, spread: 6, life: 0.34 });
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
  });
}

// ───────── Interactive Manga Portrait (3D Tilt, Halftone Parallax & Print Modes) ─────────
const portrait = byId('portrait-card');
const portraitFrame = portrait?.querySelector('.print-frame');
const portraitBadge = byId('portrait-badge');

if (portrait && portraitFrame) {
  const MODES = [
    { id: 'ink', label: '01 / INK', sfx: 'pon' },
    { id: 'color', label: '02 / COLOR', sfx: 'don' },
    { id: 'tone', label: '03 / TONE', sfx: 'gogo' },
  ];
  let modeIdx = 0;
  let lastSwitch = -1000;

  if (finePointer.matches && !isCalm()) {
    let rect = null;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    let tiltRaf = 0;

    const clampUnit = (v) => Math.max(-1, Math.min(1, v));

    const writeTilt = () => {
      portrait.style.setProperty('--px', cx.toFixed(4));
      portrait.style.setProperty('--py', cy.toFixed(4));
      portrait.style.setProperty('--rx', `${(-cy * 6.5).toFixed(3)}deg`);
      portrait.style.setProperty('--ry', `${(cx * 7.5).toFixed(3)}deg`);
      portrait.style.setProperty('--gx', `${((cx * 0.5 + 0.5) * 100).toFixed(1)}%`);
      portrait.style.setProperty('--gy', `${((cy * 0.5 + 0.5) * 100).toFixed(1)}%`);
    };

    const stepTilt = () => {
      cx += (tx - cx) * 0.14;
      cy += (ty - cy) * 0.14;
      if (tx === 0 && ty === 0 && Math.abs(cx) < 0.002 && Math.abs(cy) < 0.002) {
        cx = 0;
        cy = 0;
        writeTilt();
        tiltRaf = 0;
        return;
      }
      writeTilt();
      tiltRaf = requestAnimationFrame(stepTilt);
    };

    const kickTilt = () => {
      if (!tiltRaf) tiltRaf = requestAnimationFrame(stepTilt);
    };

    portrait.addEventListener('pointerenter', () => {
      rect = portrait.getBoundingClientRect();
      portrait.classList.add('is-tilting');
      kickTilt();
    });

    portrait.addEventListener('pointermove', (e) => {
      if (!rect || !rect.width) rect = portrait.getBoundingClientRect();
      tx = clampUnit(((e.clientX - rect.left) / rect.width) * 2 - 1);
      ty = clampUnit(((e.clientY - rect.top) / rect.height) * 2 - 1);
      kickTilt();
    });

    portrait.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      rect = null;
      portrait.classList.remove('is-tilting');
      kickTilt();
    });
  }

  const cycleMode = (e) => {
    const now = performance.now();
    if (now - lastSwitch < 220) return;
    lastSwitch = now;

    modeIdx = (modeIdx + 1) % MODES.length;
    const mode = MODES[modeIdx];
    portrait.dataset.mode = mode.id;
    if (portraitBadge) portraitBadge.textContent = mode.label;
    triggerPop(portraitFrame);

    if (fx && !isCalm()) {
      const c = fx.at(portraitFrame);
      const px = e?.clientX ? e.clientX + scrollX : c.x + c.w * 0.25;
      const py = clampPageY(e?.clientY ? e.clientY + scrollY : c.y - c.h * 0.25);
      fx.ticks(c.x + c.w * 0.44, clampPageY(c.y - c.h * 0.42), { dir: -0.68, n: 3, r: 6, len: 13, fan: 0.48, life: 0.44 });
      fx.kira(c.x - c.w * 0.36, clampPageY(c.y - c.h * 0.36), { r: 8.5, life: 0.58, col: fx.P.accent });
      fx.puff(c.x + c.w * 0.38, clampPageY(c.y + c.h * 0.38), { size: 6.5, n: 3, vx: 16, vy: -8, life: 0.5 });
      fx.sfx(mode.sfx, Math.min(c.x + c.w * 0.28, scrollX + innerWidth - 70), clampPageY(py - 28), { size: 68, rot: -0.14, life: 0.62, ...fx.hollow() });
    }
  };

  portrait.addEventListener('click', cycleMode);
  portrait.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      cycleMode();
    }
  });
}
})();
