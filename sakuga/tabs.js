// Sakuga Tabs: the raised tab itself slides to the one you pick, stretching as it goes, and lands with wedges above it, a puff at the side
// it came from and speed lines behind it.
//
// One file, no dependencies. Load it with a script tag, and list the tabs as <option>s inside it:
//   <sakuga-tabs label="Sections"><option>Home</option><option>Profile</option><option>Settings</option></sakuga-tabs>
// Read el.selected (the index) and el.value. It fires change; show the matching panel there.
(() => {
function component(fx) {
const { Spring, later, at, esc, ticks, puff, lines } = fx;

class SakugaTabs extends fx.Base {
  static fromChildren = true;
  static observedAttributes = ['selected'];
  static css = `
    :host { margin-top: 0; }
    .tabs { position: relative; display: flex; padding: 4px; gap: 4px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 14px; background: var(--sk-card); box-shadow: var(--sk-sh); }
    .ind { position: absolute; top: 4px; bottom: 4px; left: 0; width: 10px; border: 0; border-radius: 9px; background: var(--sk-pri); margin: 0; }
    button { position: relative; z-index: 1; padding: 8px 16px; border: 0; border-radius: 9px; background: none; color: var(--sk-ink); font: 600 15px/1.2 -apple-system, "Segoe UI", system-ui, sans-serif; white-space: nowrap; cursor: pointer; transition: color .18s ease; }
    button[aria-selected=true] { font-weight: 800; color: var(--sk-on-pri); }
    :host(.sk-glass) .tabs { padding: 3px; border-width: 1px; border-color: var(--sk-alt-line, rgba(0, 0, 0, .08)); border-radius: 12px; background: var(--sk-track, rgba(120, 120, 128, .16)); box-shadow: none; }
    :host(.sk-glass) .ind { top: 3px; bottom: 3px; border-radius: 9px; background: var(--sk-card); box-shadow: 0 2px 6px rgba(0, 0, 0, .12); transition: transform 220ms cubic-bezier(.22, 1, .36, 1), width 220ms cubic-bezier(.22, 1, .36, 1); }
    :host(.sk-glass) button { font-weight: 500; }
    :host(.sk-glass) button[aria-selected=true] { font-weight: 600; color: var(--sk-ink); }`;
  get selected() { return this.tabs ? this.tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true') : +(this.getAttribute('selected') || 0); }
  set selected(i) { if (this.tabs) this.go(+i, true); else this.setAttribute('selected', i); }
  get value() { const t = this.tabs?.[this.selected]; return t ? t.dataset.value : ''; }
  attributeChangedCallback(_, __, v) { if (this.tabs && +v !== this.selected) this.go(+v || 0, true); }
  render() {
    const opts = [...this.querySelectorAll('option')].map((o, i) => ({ v: o.value || String(i), t: o.textContent.trim() }));
    if (!opts.length) opts.push(...['Home', 'Profile', 'Settings'].map((t) => ({ v: t.toLowerCase(), t })));
    return `<div class="tabs" role="tablist" part="tabs" aria-label="${esc(this.getAttribute('label') || 'Tabs')}"><span class="ind" part="indicator"></span>${opts.map((o) => `<button type="button" role="tab" part="tab" aria-selected="false" tabindex="-1" data-value="${esc(o.v)}">${esc(o.t)}</button>`).join('')}</div>`;
  }
  go(i, quiet) {
    const tabs = this.tabs; i = Math.max(0, Math.min(tabs.length - 1, i)); if (i === this.selected && !quiet) return;
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
    const t = tabs[i];
    if (fx.glass) {
      this.pending = false;
      this.sx.x = this.sx.to = t.offsetLeft; this.sx.v = 0;
      this.sw.x = this.sw.to = t.offsetWidth; this.sw.v = 0;
      this.up.x = this.up.to = 0; this.up.v = 0;
      this.ind.style.transform = `translate(${t.offsetLeft}px, 0px)`;
      this.ind.style.width = t.offsetWidth + 'px';
      this.lastKey = '';
      if (!quiet) this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { index: i, value: t.dataset.value, label: t.textContent } }));
      return;
    }
    this.dir = Math.sign(t.offsetLeft - this.sx.to) || 1; this.sx.to = t.offsetLeft; this.sw.to = t.offsetWidth;
    if (quiet) { this.sx.x = this.sx.to; this.sw.x = this.sw.to; this.sx.v = 0; } else { this.pending = true; this.up.x = -5; this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { index: i, value: t.dataset.value, label: t.textContent } })); }
    this.wake();
  }
  setup() {
    this.ind = this.$('.ind'); this.tabs = this.$$('button[role=tab]');
    this.sx = new Spring(0, 320, 23); this.sw = new Spring(10, 320, 26); this.up = new Spring(0, 420, 13); this.pending = false; this.dir = 1; this.lastKey = '';
    this.tabs.forEach((t, i) => {
      t.addEventListener('click', () => this.go(i));
      t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (!d) return; e.preventDefault(); const n = Math.abs(d) > 1 ? (d < 0 ? 0 : this.tabs.length - 1) : (i + d + this.tabs.length) % this.tabs.length; this.go(n); this.tabs[n].focus(); });
    });
    this.go(+(this.getAttribute('selected') || 0), true);
    new ResizeObserver(() => this.go(this.selected, true)).observe(this.$('.tabs'));
  }
  onStyleChange(glass) {
    if (!this.tabs) return;
    this.pending = false;
    if (glass) this.sleep();
    this.go(Math.max(0, this.selected), true);
  }
  frame(dt) {
    if (fx.glass) return false;
    const sx = this.sx, x = sx.step(dt), w = this.sw.step(dt) + Math.min(46, Math.abs(sx.v) * 0.06);
    const up = this.up.step(dt);
    const tx = (x - (sx.v < 0 ? 0 : w - this.sw.x)).toFixed(2), tw = w.toFixed(2);
    const key = `${tx}:${tw}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.ind.style.transform = `translate(${tx}px, 0px)`;
      this.ind.style.width = tw + 'px';
    }
    if (this.pending && Math.abs(x - sx.to) < 3) {   // it has landed
      this.pending = false; this.up.x = -7; const c = at(this.tabs[this.selected]), dir = this.dir;
      ticks(c.x, c.y - c.h / 2 - 12, { dir: -Math.PI / 2, n: 3, r: 4, len: 15, fan: 0.5, life: 0.5 }); puff(c.x - dir * (c.w / 2 + 12), c.y - 6, { size: 9, n: 4, vx: -dir * 20, vy: -12, life: 0.7 });
      later(90, () => puff(c.x - dir * (c.w / 2 + 20), c.y + 14, { size: 6, n: 3, vx: -dir * 14, life: 0.55 })); lines(c.x - dir * c.w / 2, c.y, { n: 4, dir: dir > 0 ? Math.PI : 0, len: 34, spread: 10 });
    }
    if (!this.pending && Math.abs(sx.v) < 0.1 && Math.abs(this.sw.v) < 0.1 && Math.abs(up) < 0.05) return false;
  }
}
fx.define('sakuga-tabs', SakugaTabs);
}

// Shared engine is loaded once from core.js.
component(window.SakugaFX);
})();
