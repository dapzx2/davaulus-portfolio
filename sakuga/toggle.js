// Sakuga Toggle: 60fps cel-shaded Canvas 2D anime switch matching Sumi + Manga Paper + Vermilion.
// Anticipation squash on press -> high-speed smear dash + cel-shaded liquid slosh flood ->
// wall-slam impact frameflash, burst behind pill, liquid droplets, shards, ticks, カチッ SFX & glint.
(() => {
function component(fx) {
const { Spring, clamp, lerp, rnd, later, at, esc, burst, shards, puff, lines, ticks, wob, kira, glint, sfx, hollow, TAU } = fx;

const INKS = {
  shu: {
    light: { pri: '#e6392a', priShade: '#b52216', priHi: '#ff968a' },
    dark: { pri: '#ff5442', priShade: '#b52e20', priHi: '#ff9e92', sh: '#ff5442' },
  },
  ruri: {
    light: { pri: '#1d56d8', priShade: '#133b96', priHi: '#8eb4ff' },
    dark: { pri: '#689eff', priShade: '#3263c7', priHi: '#b3cfff', sh: '#689eff' },
  },
  matcha: {
    light: { pri: '#16794b', priShade: '#0e5232', priHi: '#7ee0ae' },
    dark: { pri: '#3dd68c', priShade: '#1d9159', priHi: '#9bf0c6', sh: '#3dd68c' },
  },
  edo: {
    light: { pri: '#7a28cb', priShade: '#53188f', priHi: '#cc9eff' },
    dark: { pri: '#be82ff', priShade: '#7c44ba', priHi: '#e1c2ff', sh: '#be82ff' },
  },
};
const PAL = {
  light: {
    ink: '#141311',
    track: '#d9d1c2',
    card: '#fffdf8',
    paper: '#f5f0e6',
    sh: '#141311',
    knobShade: '#d9d1c2',
  },
  dark: {
    ink: '#f3eee4',
    track: '#302c28',
    card: '#1c1a18',
    paper: '#121110',
    knobShade: '#3d3731',
  },
};

const CW = 96, CH = 60;
const PW = 62, PH = 32, PR = 16;

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

class SakugaToggle extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static observedAttributes = ['checked', 'disabled', 'label'];
  static css = `
    :host { display: inline-flex; align-items: center; }
    .tog { position: relative; display: inline-flex; align-items: center; justify-content: center; min-width: 66px; min-height: 44px; padding: 0; border: 0; border-radius: 999px; background: none; cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
    .tog:disabled { cursor: not-allowed; opacity: .45; }
    canvas.face { position: absolute; left: 50%; top: 50%; width: ${CW}px; height: ${CH}px; margin: -${CH / 2}px 0 0 -${CW / 2}px; pointer-events: none; }
    .ios-track { display: none; align-items: center; width: 54px; height: 28px; padding: 2px; border-radius: 999px; background: var(--sk-track, rgba(120, 120, 128, .24)); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .05); transition: background-color 220ms cubic-bezier(.22, 1, .36, 1); pointer-events: none; }
    .ios-thumb { width: 24px; height: 24px; border-radius: 50%; background: #ffffff; box-shadow: 0 2px 5px rgba(0, 0, 0, .22), 0 .5px 1px rgba(0, 0, 0, .12); transition: transform 220ms cubic-bezier(.22, 1, .36, 1); }
    :host(.sk-glass) canvas.face { display: none !important; }
    :host(.sk-glass) .ios-track { display: inline-flex; }
    :host(.sk-glass) .tog[aria-checked="true"] .ios-track { background: var(--sk-pri, #34c759); }
    :host(.sk-glass) .tog[aria-checked="true"] .ios-thumb { transform: translateX(26px); }`;

  get checked() { return this.hasAttribute('checked'); }
  set checked(v) { this.toggleAttribute('checked', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get value() { return this.getAttribute('value') || 'on'; }

  attributeChangedCallback(name) {
    if (!this.b) return;
    if (name === 'checked') {
      const on = this.checked;
      this.b.setAttribute('aria-checked', String(on));
      if (!this.flipping && this.pos) {
        this.pos.x = this.pos.to = on ? 1 : 0;
        this.pos.v = 0;
        this.flood.x = this.flood.to = on ? 1 : 0;
        this.flood.v = 0;
        this.slosh.x = 0;
        this.slosh.v = 0;
        this.slamPending = false;
        this.dirty = true;
        if (!fx.glass) this.wake();
      }
      this.form();
    }
    if (name === 'disabled') {
      this.b.disabled = this.disabled;
      this.dirty = true;
      if (!fx.glass) this.wake();
    }
    if (name === 'label') this.b.setAttribute('aria-label', this.getAttribute('label') || 'Toggle');
  }

  form() { this.internals.setFormValue(this.checked ? this.value : null); }

  render() {
    return `<button class="tog" type="button" role="switch" part="switch" aria-checked="${this.checked}" aria-label="${esc(this.getAttribute('label') || 'Toggle')}"${this.disabled ? ' disabled' : ''}>`
      + `<span class="ios-track" part="track" aria-hidden="true"><span class="ios-thumb" part="thumb"></span></span>`
      + `<canvas class="face" aria-hidden="true"></canvas></button>`;
  }

  sizeCanvas() {
    if (!this.cv) return;
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    if (this.dpr !== dpr || this.cv.width !== Math.round(CW * dpr)) {
      this.dpr = dpr;
      this.cv.width = Math.round(CW * dpr);
      this.cv.height = Math.round(CH * dpr);
      this.dirty = true;
    }
  }

  setup() {
    this.b = this.$('.tog');
    this.cv = this.$('canvas.face');
    this.ctx = this.cv.getContext('2d');
    this.back = this.backLayer();
    this.dpr = 0;
    this.t = 0;
    this.invT = 0;
    this.lastFx = -1;
    this.seq = 0;
    this.slamPending = false;
    this.slamDir = 1;
    this.dirty = true;

    const init = this.checked ? 1 : 0;
    this.pos = new Spring(init, 420, 20);
    this.flood = new Spring(init, 320, 22);
    this.slosh = new Spring(0, 240, 8.5);
    this.slam = new Spring(0, 560, 16);
    this.coil = new Spring(0, 520, 16);
    this.shift = new Spring(0, 480, 17);
    this.sq = new Spring(1, 520, 15);
    this.pop = new Spring(1, 340, 13);
    this.tilt = new Spring(0, 300, 11);

    this.sizeCanvas();
    this.resizeTimer = 0;
    this.onResize = () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        if (fx.glass) return;
        this.sizeCanvas();
        this.wake();
      }, 100);
    };
    addEventListener('resize', this.onResize, { passive: true });

    this.themeObs = new MutationObserver(() => {
      if (fx.glass) return;
      this.dirty = true;
      this.wake();
    });
    this.themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-ink'] });

    this.b.addEventListener('pointerdown', () => {
      if (this.disabled || fx.glass) return;
      this.sq.to = 0.84;
      this.coil.to = this.checked ? 0.12 : -0.12;
      this.dirty = true;
      this.wake();
      if (!fx.calm && fx.now - this.lastFx >= 0.22) {
        const c = at(this.b, 0.5, 0.65);
        ticks(c.x + (this.checked ? 18 : -18), c.y + 12, { dir: this.checked ? 0.5 : 2.6, n: 2, r: 4, len: 10, fan: 0.4, life: 0.24 });
        wob(c.x + (this.checked ? 34 : -34), c.y + 4, { dir: this.checked ? 1 : -1, r: 7, life: 0.24 });
      }
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) {
      this.b.addEventListener(ev, () => {
        if (fx.glass) return;
        if (this.sq.to !== 1 || this.coil.to !== 0) {
          this.sq.to = 1;
          this.coil.to = 0;
          this.dirty = true;
          this.wake();
        }
      });
    }
    this.b.addEventListener('click', () => this.flip());
    this.form();
    if (!fx.glass) this.draw();
    this.dirty = false;
  }

  onStyleChange(glass) {
    if (!this.pos) return;
    const on = this.checked ? 1 : 0;
    this.pos.x = this.pos.to = on;
    this.pos.v = 0;
    this.flood.x = this.flood.to = on;
    this.flood.v = 0;
    this.slosh.x = this.slosh.v = 0;
    this.slam.x = this.slam.v = 0;
    this.coil.x = this.coil.v = this.coil.to = 0;
    this.shift.x = this.shift.v = 0;
    this.sq.x = this.sq.to = 1;
    this.sq.v = 0;
    this.pop.x = this.pop.to = 1;
    this.pop.v = 0;
    this.tilt.x = this.tilt.v = 0;
    this.invT = 0;
    this.slamPending = false;
    if (glass) {
      this.sleep();
      this.dirty = false;
      return;
    }
    this.sizeCanvas();
    this.dirty = true;
    this.draw();
    this.dirty = false;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.resizeTimer);
    removeEventListener('resize', this.onResize);
    this.themeObs?.disconnect();
  }

  flip() {
    if (this.disabled) return;
    const on = !this.checked;
    const dir = on ? 1 : -1;
    const n = ++this.seq;
    this.flipping = true;
    this.checked = on;
    this.flipping = false;
    this.b.setAttribute('aria-checked', String(on));
    this.form();
    this.dispatchEvent(new Event('change', { bubbles: true }));

    this.sq.to = 1;
    this.coil.to = 0;

    if (fx.glass) {
      this.pos.x = this.pos.to = on ? 1 : 0;
      this.pos.v = 0;
      this.flood.x = this.flood.to = on ? 1 : 0;
      this.flood.v = 0;
      this.slosh.x = this.slosh.v = 0;
      this.slam.x = this.shift.x = this.tilt.x = 0;
      this.pop.x = 1;
      this.invT = 0;
      this.slamPending = false;
      this.dirty = false;
      return;
    }

    this.wake();

    if (fx.calm) {
      this.pos.x = this.pos.to = on ? 1 : 0;
      this.pos.v = 0;
      this.flood.x = this.flood.to = on ? 1 : 0;
      this.flood.v = 0;
      this.slosh.x = this.slosh.v = 0;
      this.slam.x = this.shift.x = this.tilt.x = 0;
      this.pop.x = 1;
      this.invT = 0;
      this.slamPending = false;
      this.dirty = true;
      return;
    }

    // Launch fast dash & liquid wave
    this.pos.to = on ? 1 : 0;
    this.pos.v = dir * Math.max(4.5, Math.abs(this.pos.v));
    this.flood.to = on ? 1 : 0;
    this.slosh.v += dir * 6.5;
    this.pop.x = Math.max(this.pop.x, 1.09);
    this.tilt.x = dir * -4.5;
    this.slamPending = true;
    this.slamDir = dir;
    this.slamSeq = n;
    this.dirty = true;

    if (fx.now - this.lastFx >= 0.24) {
      const c = at(this.b, 0.5, 0.62);
      lines(c.x - dir * 10, c.y + 4, { n: 5, dir: dir > 0 ? Math.PI : 0, len: 28, spread: 8, life: 0.24 });
    }
  }

  impact(dir, seq) {
    if (fx.glass) return;
    this.invT = 0.08;
    this.slam.x = 1;
    this.shift.x = dir * 3.8;
    this.tilt.x = dir * 5.5;
    this.pop.x = 1.15;
    this.sq.x = 0.88;
    this.slosh.v += dir * 13;

    if (fx.calm || fx.now - this.lastFx < 0.24) return;
    this.lastFx = fx.now;

    const c = at(this.b, 0.5, 0.56);
    const endX = c.x + dir * 20;

    // Burst cleanly behind the switch, anchored slightly low so it never clips at y = 0.
    burst(c.x + dir * 8, c.y + 8, { r: 28, spikes: 13, life: 0.34, layer: this.back });
    wob(c.x + dir * 34, c.y + 4, { dir, r: 9, life: 0.32 });
    ticks(endX + dir * 8, c.y + 16, { dir: dir > 0 ? 0.6 : 2.54, n: 4, r: 6, len: 14, fan: 0.5, life: 0.38 });
    shards(endX, c.y + 10, { n: 6, speed: 140, size: 4.5, life: 0.52, dir: Math.PI / 2, arc: 1.5, grav: 290 });
    puff(endX, c.y + 14, { size: 7.5, n: 4, vx: dir * 18, vy: 12, life: 0.55 });
    sfx('kachi', c.x - 16, c.y + 42, { size: 78, rot: dir > 0 ? -0.1 : 0.1, life: 0.72, ...hollow() });
    later(210, () => {
      if (seq !== this.seq) return;
      kira(endX + dir * 4, c.y + 16, { r: 8.5, life: 0.48, col: fx.P.accent });
    });
  }

  frame(dt) {
    if (fx.glass) return false;
    this.t += dt;
    if (this.invT > 0) {
      this.invT = Math.max(0, this.invT - dt);
      this.dirty = true;
    }

    const p = this.pos.step(dt);
    const fl = this.flood.step(dt);
    const sl = this.slosh.step(dt);
    const sm = this.slam.step(dt);
    const cl = this.coil.step(dt);
    const sh = this.shift.step(dt);
    const sq = this.sq.step(dt);
    const pp = this.pop.step(dt);
    const tl = this.tilt.step(dt);

    if (this.slamPending) {
      if ((this.slamDir > 0 && p >= 0.88) || (this.slamDir < 0 && p <= 0.12)) {
        this.slamPending = false;
        this.impact(this.slamDir, this.slamSeq);
      }
    }

    const moving = Math.abs(this.pos.v) > 0.005 || Math.abs(p - this.pos.to) > 0.001
      || Math.abs(this.flood.v) > 0.005 || Math.abs(fl - this.flood.to) > 0.001
      || Math.abs(this.slosh.v) > 0.015 || Math.abs(sl) > 0.004
      || Math.abs(this.slam.v) > 0.01 || Math.abs(sm) > 0.002
      || Math.abs(this.coil.v) > 0.01 || Math.abs(cl) > 0.002
      || Math.abs(this.shift.v) > 0.01 || Math.abs(sh) > 0.01
      || Math.abs(this.sq.v) > 0.01 || Math.abs(sq - 1) > 0.001
      || Math.abs(this.pop.v) > 0.01 || Math.abs(pp - 1) > 0.001
      || Math.abs(this.tilt.v) > 0.02 || Math.abs(tl) > 0.02
      || this.invT > 0;

    if (moving || this.dirty) {
      this.draw();
      this.dirty = false;
    }
    if (!moving && !this.slamPending) return false;
  }

  drawIcon(ctx, isMoon, x, y, r, color, alpha, rot, lw = 1.75) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (!isMoon) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.moveTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, -0.55, Math.PI + 0.55);
      ctx.arc(r * 0.34, -r * 0.22, r * 0.54, Math.PI + 0.4, -0.35, true);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGlass(ctx, pal, dark) {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);

    // 58x32 logical iOS 26 / Glisse switch box centered inside 96x60 canvas
    const ox = (CW - 58) / 2, oy = (CH - 32) / 2;
    const tx = 2, ty = 2, tw = 54, th = 28, tr = 14;
    const p = clamp(this.pos.x, 0, 1);
    const kp = clamp(this.pos.x, -0.04, 1.04);
    const accent = fx.P?.accent || pal.pri;

    ctx.save();
    ctx.translate(ox, oy);

    // 1. Recessed iOS 26 capsule track (clipped, zero shadowBlur)
    ctx.save();
    roundRectPath(ctx, tx, ty, tw, th, tr);
    ctx.clip();

    ctx.fillStyle = dark ? 'rgba(120, 120, 128, 0.34)' : 'rgba(120, 120, 128, 0.20)';
    ctx.fillRect(tx, ty, tw, th);

    if (p > 0.004) {
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = accent;
      ctx.fillRect(tx, ty, tw, th);
      ctx.restore();
    }

    // Subtle recessed top inner depth gradient
    const depth = ctx.createLinearGradient(0, ty, 0, ty + 6);
    depth.addColorStop(0, dark ? 'rgba(0, 0, 0, 0.24)' : 'rgba(0, 0, 0, 0.07)');
    depth.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = depth;
    ctx.fillRect(tx, ty, tw, 6);

    // Minimal optical track sun/moon cues (left sun when dark/ON, right moon when light/OFF)
    this.drawIcon(ctx, false, 12.5, 16, 4.4, '#ffffff', 0.86 * p, 0, 1.35);
    this.drawIcon(ctx, true, 45.5, 16, 4.4, dark ? 'rgba(255, 255, 255, 0.56)' : 'rgba(29, 29, 31, 0.42)', 1 - p, 0, 1.35);

    ctx.restore(); // end track clip

    // 2. Crisp 1px inner specular rim around track
    roundRectPath(ctx, tx + 0.5, ty + 0.5, tw - 1, th - 1, tr - 0.5);
    ctx.lineWidth = 1;
    ctx.strokeStyle = dark
      ? `rgba(255, 255, 255, ${lerp(0.14, 0.22, p).toFixed(3)})`
      : `rgba(255, 255, 255, ${lerp(0.68, 0.38, p).toFixed(3)})`;
    ctx.stroke();

    // 3. iOS 26 Capsule Pill Thumb (31x24, r=12) + Signature Glisse Liquid-Lens Morph
    const cx = lerp(19.5, 38.5, kp);
    const cy = 16;
    const kw = 31, kh = 24, kr = 12;
    const kx0 = -kw / 2, ky0 = -kh / 2;
    const lens = clamp(Math.abs(this.pos.v) * 0.09 + Math.max(0, 1 - this.sq.x) * 3.2, 0, 1);
    const ksx = 1 + 0.10 * lens;
    const ksy = 1 + 0.06 * lens;
    const fillA = 1 - 0.62 * lens;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(ksx, ksy);

    // Single lightweight drop shadow on the capsule thumb
    ctx.save();
    ctx.shadowColor = dark
      ? `rgba(0, 0, 0, ${lerp(0.38, 0.26, lens).toFixed(3)})`
      : `rgba(0, 0, 0, ${lerp(0.16, 0.12, lens).toFixed(3)})`;
    ctx.shadowBlur = lerp(4, 6, lens);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = lerp(1.5, 2.5, lens);
    roundRectPath(ctx, kx0, ky0, kw, kh, kr);
    ctx.fillStyle = `rgba(255, 255, 255, ${fillA.toFixed(3)})`;
    ctx.fill();
    ctx.restore();

    // Hairline top sheen inside capsule thumb
    ctx.save();
    roundRectPath(ctx, kx0 + 0.5, ky0 + 0.5, kw - 1, kh - 1, kr - 0.5);
    ctx.clip();
    const sheen = ctx.createLinearGradient(0, ky0, 0, ky0 + 8);
    sheen.addColorStop(0, `rgba(255, 255, 255, ${lerp(0.92, 0.76, lens).toFixed(3)})`);
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(kx0, ky0, kw, 8);
    ctx.restore();

    // Subtle capsule resting edge definition
    roundRectPath(ctx, kx0, ky0, kw, kh, kr);
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = dark
      ? `rgba(255, 255, 255, ${lerp(0.18, 0.42, lens).toFixed(3)})`
      : `rgba(0, 0, 0, ${lerp(0.06, 0.04, lens).toFixed(3)})`;
    ctx.stroke();

    // Glisse liquid-lens Fresnel white specular rim + subtle cyan/coral dispersion rim
    if (lens > 0.05) {
      ctx.save();
      ctx.globalAlpha = 0.44 * lens;
      const disp = ctx.createLinearGradient(kx0, ky0, kx0 + kw, ky0 + kh);
      disp.addColorStop(0, '#7dd3fc');
      disp.addColorStop(0.42, 'rgba(255, 255, 255, 0.22)');
      disp.addColorStop(0.58, 'rgba(255, 255, 255, 0.22)');
      disp.addColorStop(1, '#fda4af');
      roundRectPath(ctx, kx0 + 0.6, ky0 + 0.6, kw - 1.2, kh - 1.2, kr - 0.6);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = disp;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.88 * lens;
      roundRectPath(ctx, kx0 + 0.5, ky0 + 0.5, kw - 1, kh - 1, kr - 0.5);
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    }

    // Crisp sun/moon glyph inside pearl capsule (recedes slightly during liquid-lens translucency)
    const moonA = clamp((kp - 0.35) / 0.35, 0, 1);
    const glyphFade = 1 - 0.55 * lens;
    const glyphRot = clamp(this.pos.v * 0.025, -0.22, 0.22);
    this.drawIcon(ctx, false, 0, 0, 4.9, '#1d1d1f', (1 - moonA) * glyphFade, glyphRot, 1.4);
    this.drawIcon(ctx, true, 0, 0, 4.9, '#1d1d1f', moonA * glyphFade, glyphRot, 1.4);

    ctx.restore();
    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;
    if (!ctx || !this.dpr) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const mode = dark ? 'dark' : 'light';
    const ink = INKS[document.documentElement.dataset.ink] || INKS.shu;
    const pal = { ...PAL[mode], ...ink[mode] };
    if (fx.glass) { this.drawGlass(ctx, pal, dark); return; }
    const inv = this.invT > 0;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);

    const x0 = -PW / 2, y0 = -PH / 2;
    const sq = this.sq.x, pp = this.pop.x;
    const sx = (1 + (1 - sq) * 0.22) * pp;
    const sy = sq * pp;

    ctx.save();
    ctx.translate(CW / 2 + this.shift.x, CH / 2 - 1);
    ctx.rotate((this.tilt.x * Math.PI) / 180);
    ctx.scale(sx, sy);

    // 1. Manga hard offset shadow
    roundRectPath(ctx, x0 + 3, y0 + 3, PW, PH, PR);
    ctx.fillStyle = inv ? pal.card : pal.sh;
    ctx.fill();

    // 2. Pill interior (clipped)
    ctx.save();
    roundRectPath(ctx, x0, y0, PW, PH, PR);
    ctx.clip();

    // Track base
    ctx.fillStyle = inv ? pal.ink : pal.track;
    ctx.fillRect(x0, y0, PW, PH);

    // Subtle track cues (Sun left, Moon right)
    this.drawIcon(ctx, false, x0 + 14.5, 0, 6.2, pal.ink, 0.42, 0);
    this.drawIcon(ctx, true, x0 + PW - 14.5, 0, 6.2, pal.ink, 0.42, 0);

    // 3. Cel-shaded liquid flood with damped slosh wave
    const fl = clamp(this.flood.x, 0, 1);
    const sl = this.slosh.x;
    if (inv) {
      ctx.fillStyle = pal.ink;
      ctx.fillRect(x0, y0, PW, PH);
    } else if (fl >= 0.996 && Math.abs(sl) <= 0.015) {
      ctx.fillStyle = pal.pri;
      ctx.fillRect(x0, y0, PW, PH);
      this.drawIcon(ctx, false, x0 + 14.5, 0, 6.2, pal.card, 0.72, 0);
    } else if (fl > 0.005) {
      const fxX = lerp(x0 - 8, x0 + PW + 8, fl);
      const slAmp = clamp(sl, -1.6, 1.6);
      const drawWave = (offsetX, fill) => {
        ctx.beginPath();
        ctx.moveTo(x0 - 12, y0 - 2);
        for (let i = 0; i <= 14; i++) {
          const u = i / 14;
          const yy = y0 + u * PH;
          const wave = slAmp * 8.5 * Math.sin(u * Math.PI * 1.35 + this.t * 15)
            + Math.abs(slAmp) * 3.5 * Math.cos(u * Math.PI * 2.6 - this.t * 10);
          ctx.lineTo(fxX + offsetX + wave, yy);
        }
        ctx.lineTo(x0 - 12, y0 + PH + 2);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      drawWave(3.4, pal.priHi);
      drawWave(0.6, pal.pri);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(x0, y0 + PH - 5, clamp(fxX - x0, 0, PW), 5);
      if (fl > 0.35) this.drawIcon(ctx, false, x0 + 14.5, 0, 6.2, pal.card, Math.min(0.72, fl), 0);
    }

    // 4. Torn comet / smear tail trailing fast knob movement
    const kp = clamp(this.pos.x + this.coil.x, -0.08, 1.08);
    const kv = this.pos.v;
    const kx = lerp(x0 + 15.5, x0 + PW - 15.5, kp);
    const kr = 11.2;

    if (Math.abs(kv) > 0.35 && !fx.calm) {
      const dir = Math.sign(kv);
      const tLen = clamp(Math.abs(kv) * 3.8, 4, 34);
      const tailX = kx - dir * tLen;
      ctx.beginPath();
      ctx.moveTo(kx, -kr * 0.92);
      ctx.quadraticCurveTo(kx - dir * tLen * 0.45, -kr * 0.55, tailX - dir * 2, -kr * 0.42);
      ctx.lineTo(tailX + dir * 4, -kr * 0.14);
      ctx.lineTo(tailX - dir * 5, 0);
      ctx.lineTo(tailX + dir * 4, kr * 0.14);
      ctx.lineTo(tailX - dir * 2, kr * 0.42);
      ctx.quadraticCurveTo(kx - dir * tLen * 0.45, kr * 0.55, kx, kr * 0.92);
      ctx.closePath();
      ctx.fillStyle = inv ? pal.card : (dir > 0 ? pal.priHi : pal.card);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.ink;
      ctx.stroke();
    }

    // Top inner manga highlight hairline
    ctx.strokeStyle = inv ? pal.priHi : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x0 + 2, y0 + 2, PW - 4, PH - 4, PR - 2);
    ctx.stroke();

    ctx.restore(); // end clip

    // Outer pill border
    roundRectPath(ctx, x0, y0, PW, PH, PR);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    // 5. Cel-shaded spring knob with wall-slam squash + Sun/Moon glyphs
    const velSt = 1 + Math.min(0.42, Math.abs(kv) * 0.042);
    const slam = clamp(this.slam.x, -0.4, 1.2);
    const ksx = velSt * (1 - slam * 0.26);
    const ksy = (1 / Math.sqrt(velSt)) * (1 + slam * 0.24);

    ctx.save();
    ctx.translate(kx, 0);
    ctx.scale(ksx, ksy);

    ctx.beginPath();
    ctx.arc(0, 0, kr, 0, TAU);
    ctx.fillStyle = inv ? pal.pri : pal.card;
    ctx.fill();

    // Cel crescent shadow on lower-right inside knob
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, kr - 0.5, 0, TAU);
    ctx.clip();
    ctx.fillStyle = inv ? pal.priShade : pal.knobShade;
    ctx.beginPath();
    ctx.arc(0, 0, kr + 1, 0, TAU);
    ctx.arc(-2.6, -2.6, kr - 1.2, 0, TAU, true);
    ctx.fill('evenodd');
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, kr, 0, TAU);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    const moonA = clamp((kp - 0.35) / 0.35, 0, 1);
    const glyphCol = inv ? pal.card : pal.ink;
    const glyphRot = clamp(kv * 0.04, -0.35, 0.35);
    this.drawIcon(ctx, false, 0, 0, 6.6, glyphCol, 1 - moonA, glyphRot);
    this.drawIcon(ctx, true, 0, 0, 6.6, glyphCol, moonA, glyphRot);

    ctx.restore();
    ctx.restore();
  }
}
fx.define('sakuga-toggle', SakugaToggle);
}

// Shared engine is loaded once from core.js.
component(window.SakugaFX);
})();
