// Sakuga Checkbox: tick it and two crescents swing round the box, crystals fly, the tick draws itself, and ズザッ lands in dotted letters.
// Untick it and it goes out in a small puff.
//
// One file, no dependencies. Load it with a script tag and use <sakuga-checkbox>Remember me</sakuga-checkbox>.
// Read el.checked. It fires change. With a name, it is sent with its form like a checkbox.
(() => {
function component(fx) {
const { Spring, later, at, puff, slash, lines, shards, kira, sfx, dotted } = fx;

class SakugaCheckbox extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static observedAttributes = ['checked', 'disabled'];
  static css = `
    label { display: flex; align-items: center; gap: 12px; cursor: pointer; user-select: none; -webkit-user-select: none; }
    input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
    .box { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border: var(--sk-bw) solid var(--sk-ink); border-radius: 9px; background: var(--sk-card); box-shadow: var(--sk-sh); }
    svg { width: 26px; height: 26px; fill: none; stroke: var(--sk-tick); stroke-width: 4.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 30; stroke-dashoffset: 30; transition: stroke-dashoffset .24s cubic-bezier(.2, .9, .3, 1) .08s; }
    input:checked + .box svg { stroke-dashoffset: 0; }
    input:focus-visible + .box { outline: 2.5px solid var(--sk-acc); outline-offset: 3px; }
    :host([disabled]) label { opacity: .5; cursor: not-allowed; }
    :host(.sk-glass) .box { width: 28px; height: 28px; border: 1.5px solid var(--sk-alt-line, rgba(60, 60, 67, .24)); border-radius: 9px; box-shadow: none; transition: background-color 180ms cubic-bezier(.22, 1, .36, 1), border-color 180ms cubic-bezier(.22, 1, .36, 1), transform 140ms ease; }
    :host(.sk-glass) svg { width: 17px; height: 17px; stroke-width: 3; transition: stroke-dashoffset .2s cubic-bezier(.22, 1, .36, 1); }
    :host(.sk-glass) label:active input:not(:disabled) + .box { transform: scale(.94); }
    :host(.sk-glass) input:focus-visible + .box { outline: 2px solid var(--sk-acc); outline-offset: 2px; }`;
  get checked() { return this.inp ? this.inp.checked : this.hasAttribute('checked'); }
  set checked(v) { if (this.inp) { this.inp.checked = !!v; this.form(); } else this.toggleAttribute('checked', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get value() { return this.getAttribute('value') || 'on'; }
  attributeChangedCallback(name) { if (!this.inp) return; if (name === 'checked') this.checked = this.hasAttribute('checked'); else this.inp.disabled = this.disabled; }
  form() { this.internals.setFormValue(this.checked ? this.value : null); }
  render() { return `<label part="label"><input type="checkbox"${this.hasAttribute('checked') ? ' checked' : ''}${this.disabled ? ' disabled' : ''}><span class="box" part="box"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10.5l4.5 4.5 8.5-10"/></svg></span><slot></slot></label>`; }
  setup() {
    const inp = this.inp = this.$('input'), box = this.box = this.$('.box'); this.s = new Spring(1, 600, 13); this.lastFx = -1; this.lastT = ''; this.form();
    inp.addEventListener('change', () => {
      this.form(); this.dispatchEvent(new Event('change', { bubbles: true }));
      if (fx.glass) return;
      this.s.x = 0.68; this.wake();
      if (fx.now - this.lastFx < 0.28) return;
      this.lastFx = fx.now;
      const c = at(box);
      if (!inp.checked) puff(c.x, c.y, { size: 7, n: 3, life: 0.4 });
      else {
        slash(c.x + 8, c.y + 2, { len: 150, ang: -0.42, thick: 13, life: 0.5 }); slash(c.x - 6, c.y + 12, { len: 110, ang: 2.72, thick: 7, life: 0.55 }); lines(c.x - 34, c.y + 26, { n: 6, dir: 2.75, len: 60, spread: 14 });
        shards(c.x, c.y, { n: 6, speed: 190, size: 6, arc: 6.28, grav: 260 }); later(380, () => { if (inp.checked) kira(c.x + 24, c.y - 22, { r: 9 }); });
        sfx('zuza', c.x + 30, c.y - 62, { size: 112, rot: -0.12, ...dotted() });
      }
    });
  }
  onStyleChange(glass) {
    if (!glass) return;
    this.sleep();
    if (this.s) { this.s.x = this.s.to = 1; this.s.v = 0; }
    this.lastT = '';
    if (this.box) this.box.style.transform = '';
  }
  frame(dt) {
    if (fx.glass) return false;
    const y = this.s.step(dt);
    const still = Math.abs(y - 1) < 0.001 && Math.abs(this.s.v) < 0.01;
    const t = still ? '' : `scale(${y.toFixed(4)}) rotate(${((1 - y) * 20).toFixed(2)}deg)`;
    if (t !== this.lastT) { this.lastT = t; this.box.style.transform = t; }
    if (still) return false;
  }
}
fx.define('sakuga-checkbox', SakugaCheckbox);
}

// Shared engine is loaded once from core.js.
component(window.SakugaFX);
})();
