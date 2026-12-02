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
document.documentElement.dataset.theme = readTheme();
if (byId('dark')) {
  const toggle = byId('dark');
  toggle.checked = readTheme() === 'dark';
  toggle.addEventListener('change', () => {
    const theme = toggle.checked ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch {}
  });
  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('davaulus52@gmail.com');
      byId('copy').done();
      byId('notice').show('Email copied');
    } catch { byId('notice').show('Select the address to copy it'); }
  });
  const list = document.querySelector('.posts');
  const articles = Array.from(list.children);
  function filterWriting() {
    const query = byId('search').value.trim().toLowerCase();
    const sorted = byId('sort').value === 'old' ? articles.slice().reverse() : articles;
    for (const item of sorted) {
      item.hidden = !item.textContent.toLowerCase().includes(query);
      list.append(item);
    }
    byId('empty').hidden = articles.some(item => !item.hidden);
  }
  byId('search').addEventListener('input', filterWriting);
  byId('sort').addEventListener('change', filterWriting);
  function showTraining() {
    const courses = byId('training-tabs').value === 'courses';
    byId('courses').hidden = !courses;
    byId('stack').hidden = courses;
  }
  showTraining();
  byId('training-tabs').addEventListener('change', showTraining);
  function refreshProgress() {
    const count = articles.filter(item => load('read:' + item.querySelector('a').pathname, false)).length;
    byId('progress').set(count / articles.length, true);
    byId('count').textContent = count + ' of ' + articles.length + ' articles read';
  }
  refreshProgress();
  addEventListener('pageshow', refreshProgress);
  addEventListener('storage', refreshProgress);
}
if (byId('read')) {
  const read = byId('read'), rating = byId('rating');
  read.checked = Boolean(load('read:' + location.pathname, false));
  rating.value = load('rating:' + location.pathname, 0);
  read.addEventListener('change', () => save('read:' + location.pathname, read.checked));
  rating.addEventListener('change', () => save('rating:' + location.pathname, rating.value));
}

