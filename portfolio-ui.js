'use strict';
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

const darkToggle = byId('dark');

function syncTheme() {
  const theme = readTheme();
  document.documentElement.dataset.theme = theme;
  if (darkToggle) darkToggle.checked = theme === 'dark';
}

syncTheme();

if (darkToggle) {
  darkToggle.addEventListener('change', () => {
    const theme = darkToggle.checked ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch {}
  });
}

addEventListener('pageshow', syncTheme);
addEventListener('storage', (e) => {
  if (!e.key || e.key === 'theme') syncTheme();
});

const copyBtn = byId('copy');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const notice = byId('notice');
    try {
      await navigator.clipboard.writeText('davaulus52@gmail.com');
      copyBtn.done?.();
      notice?.show?.('Email copied');
    } catch {
      notice?.show?.('Select the address to copy it');
    }
  });
}

const readBox = byId('read');
const ratingStars = byId('rating');
if (readBox && ratingStars) {
  readBox.checked = Boolean(load('read:' + location.pathname, false));
  ratingStars.value = load('rating:' + location.pathname, 0);
  readBox.addEventListener('change', () => save('read:' + location.pathname, readBox.checked));
  ratingStars.addEventListener('change', () => save('rating:' + location.pathname, ratingStars.value));
}
