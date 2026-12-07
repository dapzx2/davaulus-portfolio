'use strict';
if ((location.protocol === 'http:' || location.protocol === 'https:') && /\.html$/i.test(location.pathname)) {
  const cleanPath = location.pathname.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
  try { history.replaceState(null, '', cleanPath + location.search + location.hash); } catch {}
}
const byId = id => document.getElementById(id);

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function readTheme() {
  try { return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'; }
  catch { return 'light'; }
}

function readInk() {
  try {
    const k = localStorage.getItem('ink');
    return (k === 'ruri' || k === 'matcha' || k === 'edo') ? k : 'shu';
  } catch {
    return 'shu';
  }
}

function readStyle() {
  try { return localStorage.getItem('style') === 'glass' ? 'glass' : 'manga'; }
  catch { return 'manga'; }
}

const darkToggle = byId('dark');
const styleBtn = byId('style-btn');

function syncTheme() {
  const theme = readTheme();
  document.documentElement.dataset.theme = theme;
  if (darkToggle) darkToggle.checked = theme === 'dark';
}

function syncInk() {
  const ink = readInk();
  if (ink === 'shu') delete document.documentElement.dataset.ink;
  else document.documentElement.dataset.ink = ink;
}

function syncStyle() {
  const prevGlass = document.documentElement.dataset.style === 'glass';
  const glass = readStyle() === 'glass';
  if (glass) document.documentElement.dataset.style = 'glass';
  else delete document.documentElement.dataset.style;
  if (styleBtn) {
    styleBtn.setAttribute('aria-pressed', String(glass));
    styleBtn.setAttribute('aria-label', glass ? 'Switch to Manga theme' : 'Switch to Liquid Glass theme');
    styleBtn.dataset.tip = glass ? 'Manga' : 'Glass';
  }
  if (prevGlass !== glass) {
    document.dispatchEvent(new CustomEvent('stylechange'));
  }
}

syncTheme();
syncInk();
syncStyle();

if (darkToggle) {
  darkToggle.addEventListener('change', () => {
    const theme = darkToggle.checked ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch {}
  });
}

addEventListener('pageshow', () => { syncTheme(); syncInk(); syncStyle(); });
addEventListener('storage', (e) => {
  if (!e.key || e.key === 'theme') syncTheme();
  if (!e.key || e.key === 'ink') syncInk();
  if (!e.key || e.key === 'style') syncStyle();
});

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const copyBtn = byId('copy');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const notice = byId('notice');
    if (await copyText('davaulus52@gmail.com')) {
      copyBtn.done?.();
      notice?.show?.('Email copied');
    } else {
      notice?.show?.('Select the address to copy it');
    }
  });
}

for (const pillBtn of document.querySelectorAll('[data-copy-email]')) {
  let copyTimer = 0;
  pillBtn.addEventListener('click', async () => {
    const email = pillBtn.dataset.copyEmail || 'davaulus52@gmail.com';
    const notice = byId('notice');
    const label = pillBtn.querySelector('.pill-label');
    if (await copyText(email)) {
      pillBtn.classList.add('is-copied');
      if (label) label.textContent = 'Copied ✓';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        pillBtn.classList.remove('is-copied');
        if (label) label.textContent = 'Email';
      }, 1800);
      notice?.show?.('Email copied');
    } else {
      location.href = `mailto:${email}`;
    }
  });
}

const readBox = byId('read');
const ratingStars = byId('rating');
if (readBox && ratingStars) {
  const pageKey = location.pathname.replace(/\.html$/i, '');
  readBox.checked = Boolean(load('read:' + pageKey, load('read:' + pageKey + '.html', false)));
  ratingStars.value = load('rating:' + pageKey, load('rating:' + pageKey + '.html', 0));
  readBox.addEventListener('change', () => save('read:' + pageKey, readBox.checked));
  ratingStars.addEventListener('change', () => save('rating:' + pageKey, ratingStars.value));
}
