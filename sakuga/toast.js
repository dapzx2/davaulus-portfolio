// Sakuga Toast: a notification that streaks in from the left as a smear with speed lines behind it, lands in a cloud of dust with ズザッ
// in dotted letters, wobbles, and after a while leaves by shrinking.
//
// One file, no dependencies. Load it with a script tag, put <sakuga-toast></sakuga-toast> where the toast should appear, and call
// el.show('Saved successfully!'). It is a role="status" region, so the message is read out. The host keeps its place on the page while
// the toast is hidden; position it yourself (for example position: fixed; bottom: 24px; left: 24px).
(() => {
function component(fx) {
const { Spring, rnd, esc, lines, puff, shards, ticks, glint, sfx, wob, dotted } = fx;
const fixedRect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };

class SakugaToast extends fx.Base {
  static css = `
    :host { pointer-events: none; min-width: 220px; max-width: min(340px, calc(100vw - 32px)); width: max-content; height: 56px; }
    .toast { position: relative; display: flex; align-items: center; gap: 10px; min-width: 220px; max-width: min(340px, calc(100vw - 32px)); padding: 12px 14px; border: var(--sk-bw) solid var(--sk-ink); border-radius: var(--sk-r); background: var(--sk-card); box-shadow: var(--sk-sh); -webkit-backdrop-filter: var(--sk-backdrop, none); backdrop-filter: var(--sk-backdrop, none); font-weight: 700; font-size: 15px; white-space: nowrap; visibility: hidden; pointer-events: none; }
    .toast.on { visibility: visible; pointer-events: auto; }
    .ic { display: grid; place-items: center; flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--sk-pri); border: var(--sk-ic-bw, 2.4px) solid var(--sk-ink); }
    .ic svg { width: 15px; height: 15px; fill: none; stroke: var(--sk-on-pri); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .msg { overflow: hidden; text-overflow: ellipsis; }
    .x { margin-left: auto; flex: none; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: none; font-weight: 900; font-size: 15px; cursor: pointer; }
    .x:hover { background: var(--sk-track); }
    :host(.sk-glass) .toast { opacity: 0; transform: translate3d(0, 10px, 0) scale(.96); transition: opacity 220ms cubic-bezier(.22, 1, .36, 1), transform 220ms cubic-bezier(.22, 1, .36, 1), visibility 0s linear 220ms; }
    :host(.sk-glass) .toast.on { opacity: 1; transform: translate3d(0, 0, 0) scale(1); transition: opacity 220ms cubic-bezier(.22, 1, .36, 1), transform 220ms cubic-bezier(.22, 1, .36, 1), visibility 0s; }
    :host(.sk-glass) .ic { width: 22px; height: 22px; border: 0; }
    :host(.sk-glass) .ic svg { width: 13px; height: 13px; stroke-width: 3; }
    :host(.sk-glass) .x { font-weight: 600; font-size: 13px; }`;
  get open() { return this.state > 0 && this.state < 3; }
  render() { return `<div class="toast" part="toast"><span class="ic" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M3.5 10.5l4.5 4.5 8.5-10"/></svg></span><span class="msg" role="status"></span><button class="x" type="button" part="close" aria-label="Dismiss">✕</button></div>`; }
  setup() {
    this.toast = this.$('.toast'); this.msg = this.$('.msg'); this.sx = new Spring(-280, 280, 18); this.sy = new Spring(0, 380, 26); this.ss = new Spring(1, 420, 26); this.state = 0; this.at0 = 0; this.t = 0; this.glassTimer = 0;
    this.$('.x').addEventListener('click', () => this.hide());
  }
  // show a message. It stays for the duration attribute (2.6 seconds by default), or until hide().
  show(text) {
    if (!this.toast) return;
    const label = text ?? this.getAttribute('message') ?? 'Saved successfully!';
    if (fx.glass) {
      clearTimeout(this.glassTimer);
      this.msg.textContent = label;
      this.toast.style.transform = '';
      this.toast.classList.add('on');
      this.state = 2;
      const dur = (+this.getAttribute('duration') || 2.6) * 1000;
      this.glassTimer = setTimeout(() => this.hide(), dur);
      return;
    }
    this.wake();
    this.msg.textContent = label;
    if (this.open) {
      this.at0 = this.t;
      this.ss.to = 1;
      this.ss.v = Math.min(this.ss.v + 2.4, 6);
      return;
    }
    if (this.state === 3) {
      this.state = 2;
      this.at0 = this.t;
      this.sx.to = 0;
      this.sy.to = 0;
      this.ss.k = 420;
      this.ss.to = 1;
      this.ss.v = 4;
      return;
    }
    this.ss.k = 420;
    this.ss.v = 0;
    this.sx.x = -280; this.sx.v = 1000; this.sx.to = 0;
    this.sy.x = 0; this.sy.v = 0; this.sy.to = 0;
    this.ss.x = 1; this.ss.to = 1;
    if (fx.calm) { this.sx.x = 0; this.sx.v = 0; this.sy.x = 0; this.sy.v = 0; this.ss.x = 1; }
    this.toast.style.transform = `translate3d(${this.sx.x.toFixed(1)}px, ${this.sy.x.toFixed(1)}px, 0) scale(${this.ss.x.toFixed(3)})`;
    this.toast.classList.add('on');
    this.state = 1;
  }
  hide() {
    clearTimeout(this.glassTimer);
    if (!this.open) return;
    if (fx.glass) {
      this.state = 0;
      this.toast.classList.remove('on');
      this.toast.style.transform = '';
      return;
    }
    this.wake(); this.state = 3; this.ss.to = 0; this.ss.k = 500;
    const c = fixedRect(this.toast); (fx.fixed || ((f) => f()))(() => puff(c.x, c.y, { size: 9, n: 4, life: 0.5 }));
  }
  onStyleChange(glass) {
    clearTimeout(this.glassTimer);
    this.state = 0;
    this.toast?.classList.remove('on');
    if (this.toast) this.toast.style.transform = '';
    if (glass) this.sleep();
  }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.glassTimer); }
  frame(dt) {
    if (fx.glass) return false;
    this.t += dt; if (!this.state) return false; const x = this.sx.step(dt), y = this.sy.step(dt), sc = this.ss.step(dt);
    this.toast.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
    if (this.state === 1) {
      if (x > -10) { this.state = 2; this.at0 = this.t; const c = fixedRect(this.toast);
        (fx.fixed || ((f) => f()))(() => {
          lines(c.x - c.w / 2 - 4, c.y, { n: 4, dir: Math.PI, len: 34, spread: 12, life: 0.3 });
          puff(c.x - c.w * 0.38, c.y + c.h / 2 + 4, { size: 7.5, n: 3, vx: -14, vy: -6, life: 0.58 });
          puff(c.x + c.w * 0.42, c.y + 8, { size: 6, n: 2, vx: 14, vy: -4, life: 0.48 });
          sfx('zuza', c.x - 24, c.y - 44, { size: 64, rot: -0.08, life: 0.52, ...dotted() });
        }); } }
    else if (this.state === 2 && this.t - this.at0 > (+this.getAttribute('duration') || 2.6)) this.hide();
    else if (this.state === 3 && (sc < 0.03 || fx.calm)) { this.state = 0; this.toast.classList.remove('on'); this.toast.style.transform = ''; return false; }
  }
}
fx.define('sakuga-toast', SakugaToast);
}

// Shared engine is loaded once from core.js.
component(window.SakugaFX);
})();
