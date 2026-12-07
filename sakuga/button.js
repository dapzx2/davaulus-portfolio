// Sakuga Button: a button that reacts like an anime impact frame.
// Primary: press and it squashes flat with wedges above it. Let go and the button inverts for one frame and tilts, a spiky burst goes off
// behind it with crystals and four clouds, ドン! lands above it, then it springs tall and smoke rings drift off. Call done() for a check and a glint.
// Secondary (variant="secondary"): a small squash and three wedges at the corner.
//
// One file, no dependencies. Load it with a script tag and use <sakuga-button>Confirm</sakuga-button>.
// It fires an ordinary click. With type="submit" inside a form, it submits the form.
(() => {
function component(fx) {
const { rnd, later, at, esc, squashy, Spring, ticks, wob, lines, burst, shards, puff, sfx, donut, kira, glint } = fx;

class SakugaButton extends fx.Base {
  static delegates = true;
  static observedAttributes = ['disabled'];
  static css = `
    .btn { position: relative; padding: var(--sk-btn-pad, 14px 30px); border: var(--sk-bw) solid var(--sk-btn-line); border-radius: var(--sk-r); background: var(--sk-card); color: var(--sk-ink); font: var(--sk-btn-font, italic 800 19px/1.1 "Avenir Next", "Nunito", -apple-system, "Segoe UI", system-ui, sans-serif); letter-spacing: -.01em; box-shadow: var(--sk-btn-sh); -webkit-backdrop-filter: var(--sk-backdrop, none); backdrop-filter: var(--sk-backdrop, none); cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
    .btn.alt { border-color: var(--sk-alt-line); box-shadow: var(--sk-alt-sh); }
    .btn.inv { background: var(--sk-ink); color: var(--sk-card); box-shadow: none; }   /* the impact frame */
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .ok { display: inline-block; width: calc(var(--ok, 0) * 24px); height: 18px; margin-left: calc(var(--ok, 0) * 6px); vertical-align: -2px; overflow: visible; fill: none; stroke: var(--sk-acc); stroke-width: 4.4; stroke-linecap: round; stroke-linejoin: round; transform: scale(var(--ok, 0)); }
    :host(.sk-glass) .btn { transition: transform 140ms cubic-bezier(.22, 1, .36, 1), opacity 160ms ease, background-color 180ms ease; }
    :host(.sk-glass) .btn:active:not(:disabled) { transform: scale(.97); opacity: .88; }
    :host(.sk-glass) .ok { width: 0; height: 15px; margin-left: 0; opacity: 0; stroke: currentColor; stroke-width: 2.8; transform: scale(.6); transition: width 200ms cubic-bezier(.22, 1, .36, 1), margin-left 200ms cubic-bezier(.22, 1, .36, 1), opacity 180ms ease, transform 200ms cubic-bezier(.22, 1, .36, 1); }
    :host(.sk-glass) .btn.is-done .ok { width: 18px; margin-left: 7px; opacity: 1; transform: scale(1); }`;

  get primary() { return this.getAttribute('variant') !== 'secondary'; }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  attributeChangedCallback() { if (this.b) this.b.disabled = this.disabled; }

  render() {
    return `<button class="btn${this.primary ? '' : ' alt'}" type="button" part="button"${this.disabled ? ' disabled' : ''}><slot>${this.primary ? 'Confirm' : 'Cancel'}</slot>`
      + (this.primary ? '<svg class="ok" viewBox="0 0 24 18" aria-hidden="true"><path d="M3 9.5l6 6L21 2.5"/></svg>' : '') + '</button>';
  }
  setup() {
    const b = this.b = this.$('.btn');
    const ariaLabel = this.getAttribute('aria-label') || this.textContent?.trim();
    if (ariaLabel) b.setAttribute('aria-label', ariaLabel);
    this.ok = new Spring(0, 420, 14); this.seq = 0; this.doneSeq = 0; this.doneTimer = 0; this.lastImpact = -1; this.lastDown = -1; this.lastOk = '';
    if (!this.primary) {
      this.sq = squashy(b, { low: 0.72, wide: 0.3, onWake: () => this.wake() });
      b.addEventListener('click', () => { if (fx.glass) return; this.sq.s.x = Math.min(this.sq.s.x, 0.8); this.sq.s.v += 4; this.wake(); if (fx.now - this.lastImpact < 0.22) return; this.lastImpact = fx.now; const c = at(b, 1, 0); ticks(c.x - 8, c.y - 4, { dir: -1.05, n: 3, r: 5, len: 17, fan: 0.36, life: 0.5 }); });
    } else {
      this.sq = squashy(b, { low: 0.5, wide: 0.24, onWake: () => this.wake() }); this.back = this.backLayer();
      b.addEventListener('pointerdown', () => { if (b.disabled || fx.glass || fx.now - this.lastDown < 0.22) return; this.lastDown = fx.now; const c = at(b); ticks(c.x, c.y - c.h / 2 - 6, { dir: -Math.PI / 2, n: 3, r: 4, len: 14, fan: 0.5 }); wob(c.x - c.w / 2 - 6, c.y, { dir: -1, r: 10, life: 0.3 }); wob(c.x + c.w / 2 + 6, c.y, { dir: 1, r: 10, life: 0.3 }); lines(c.x, c.y + c.h / 2 + 10, { n: 3, dir: 0, len: 16, spread: 0.1, life: 0.25 }); });
      b.addEventListener('click', () => this.impact());
    }
    b.addEventListener('click', () => { if (this.getAttribute('type') === 'submit') this.closest('form')?.requestSubmit(); });
  }
  // the impact: what a click does. You can call it yourself.
  impact() {
    if (fx.glass) return;
    this.wake();
    const b = this.b, sq = this.sq, c = at(b);
    if (fx.now - this.lastImpact < 0.35) {
      sq.s.x = Math.min(sq.s.x, 0.78);
      sq.pop.x = Math.max(sq.pop.x, 1.1);
      return;
    }
    this.lastImpact = fx.now;
    const n = ++this.seq;
    if (this.ok.to !== 1) { this.ok.to = 0; this.ok.x = 0; }
    sq.s.x = Math.min(sq.s.x, 0.6); sq.pop.x = 1.24; sq.tilt.x = -5; b.classList.add('inv'); later(190, () => { if (n === this.seq) b.classList.remove('inv'); });
    burst(c.x, c.y, { r: 84, spikes: 13, life: 0.42, layer: this.back }); shards(c.x, c.y, { n: 5, speed: 230, size: 8, life: 0.72, arc: 6.28, grav: 300 });
      for (const [dx, dy] of [[-1, -0.5], [1, 0.8]]) puff(c.x + dx * (c.w / 2 + 6), c.y + dy * 22, { size: rnd(10, 13), n: 3, vx: dx * 38, vy: dy * 24 - 6, life: rnd(0.65, 0.85) });
      sfx('don', c.x + 10, c.y - 78, { size: 156, rot: -0.12, life: 0.9 }); ticks(c.x - 86, c.y - 64, { dir: -2.4, n: 2, r: 4, len: 18, life: 0.42 }); ticks(c.x + 96, c.y - 54, { dir: -0.7, n: 2, r: 4, len: 18, life: 0.42 });
    later(190, () => { if (n !== this.seq) return; sq.s.x = 1.18; this.wake(); wob(c.x - c.w / 2 - 8, c.y, { dir: -1 }); wob(c.x + c.w / 2 + 8, c.y, { dir: 1 });
      donut(c.x + 6, c.y - 42, { r: 24, vx: 20, vy: -46, life: 1.0 }); });
  }
  // a check lands on the button with a glint, and goes after a while. hold is how long it stays, in seconds.
  done(hold = 1.8) {
    if (!this.primary || !this.b) return;
    const d = ++this.doneSeq;
    clearTimeout(this.doneTimer);
    if (fx.glass) {
      this.b.classList.add('is-done');
      if (hold > 0) this.doneTimer = setTimeout(() => { if (d === this.doneSeq) this.b?.classList.remove('is-done'); }, hold * 1000);
      return;
    }
    this.wake();
    if (this.ok.to !== 1) {
      this.ok.to = 1;
      const q = at(this.b, 1, 0);
      kira(q.x - 16, q.y + 2, { r: 15, life: 1 });
      ticks(q.x - 2, q.y - 12, { dir: -0.8, n: 2, r: 6, len: 12 });
    }
    if (hold > 0) later(hold * 1000, () => { if (d === this.doneSeq) { this.ok.to = 0; this.wake(); } });
  }
  onStyleChange(glass) {
    clearTimeout(this.doneTimer);
    this.b?.classList.remove('inv', 'is-done');
    this.b?.style.removeProperty('--ok');
    if (this.b) this.b.style.transform = '';
    if (this.ok) { this.ok.x = this.ok.to = 0; this.ok.v = 0; }
    this.sq?.reset?.();
    if (glass) this.sleep();
  }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.doneTimer); }
  frame(dt) {
    if (fx.glass) return false;
    this.sq.step(dt);
    let okStill = true;
    if (this.primary) {
      const val = Math.max(0, this.ok.step(dt));
      const ok = val.toFixed(3);
      if (ok !== this.lastOk) { this.lastOk = ok; this.b.style.setProperty('--ok', ok); }
      okStill = Math.abs(this.ok.x - this.ok.to) < 0.001 && Math.abs(this.ok.v) < 0.005;
    }
    if (this.sq.isStill() && okStill) return false;
  }
}
fx.define('sakuga-button', SakugaButton);
}

// Shared engine is loaded once from core.js.
component(window.SakugaFX);
})();
