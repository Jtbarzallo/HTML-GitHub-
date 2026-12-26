// Reproductor: guitarra con sonidos reales (CC0, FreePats), acompañamiento sencillo, metrónomo, velocidad y repetición.
const BASE = [40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82];
const DESAF = [1, 6, 25, 25, 2, -13, 12, 18, 1, 3, -1, 9, 4, -2, 4]; // centésimas que cada grabación está desafinada: se corrigen al tocar
let ctx, sal, gGui, gBan, gMet, eco, ruido, bufs = null, cargando;

export function contexto() {
  if (ctx) return ctx;
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  sal = ctx.createGain(); sal.gain.value = .95; sal.connect(comp);
  gGui = ctx.createGain(); gBan = ctx.createGain(); gMet = ctx.createGain(); gBan.gain.value = .35;
  const L = ctx.sampleRate * 1.3 | 0, ir = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3.5; }
  const cv = ctx.createConvolver(); cv.buffer = ir; eco = ctx.createGain(); eco.gain.value = .16;
  gGui.connect(sal); gGui.connect(cv); cv.connect(eco); eco.connect(sal); gBan.connect(sal); gMet.connect(sal);
  ruido = ctx.createBuffer(1, ctx.sampleRate * .3 | 0, ctx.sampleRate); const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
  return ctx;
}
export const salida = () => ({ ctx, sal }); // para las pruebas
export function cargarSonidos() {
  contexto();
  return cargando ||= Promise.all(BASE.map(async (m, k) => {
    const r = await fetch(`sonidos/${m}.mp3`); if (!r.ok) throw Error('sonido ' + m);
    const b = await ctx.decodeAudioData(await r.arrayBuffer()); const d = b.getChannelData(0);
    let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; // salta el silencio que agrega el MP3
    let mx = 0; for (let j = 0; j < Math.min(d.length, b.sampleRate); j++) mx = Math.max(mx, Math.abs(d[j]));
    return { m: m + DESAF[k] / 100, b, ini: Math.max(0, i / b.sampleRate - .002), g: .55 / (mx || 1) };
  })).then(x => bufs = x).catch(e => { cargando = null; throw e; });
}

export class Motor {
  constructor() { this.vel = 1; this.voz = { b: true, m: true, a: true, r: true }; this.banda = false; this.metro = false; this.bucle = null; this.sube = false; this.modo = 'g'; this.compara = false; this.ini = 0; this.pos = 0; this.on = false; this.vivas = new Set(); this.alFin = () => {}; this.alVuelta = () => {}; }
  poner(c, r, resto) {
    this.parar(); this.pos = 0; this.bucle = null;
    let s = 0; this.mapa = c.tempos.map((x, i, a) => { if (i) s += (x.t - a[i - 1].t) / 960 * 60 / a[i - 1].bpm; return { t: x.t, s, bpm: x.bpm }; });
    this.fin = r.fin;
    this.ev = [];
    for (const g of r.G) g.n.forEach((n, i) => { // rasgueo: las cuerdas salen una tras otra
      const k = g.ras ? (g.dir > 0 ? i : g.n.length - 1 - i) : 0; this.ev.push({ t: g.t, d: n.d, n, ret: g.ras ? k * .011 : 0, ras: g.ras, dir: g.dir });
    });
    for (const x of r.golpes) this.ev.push({ t: x.t, golpe: x.k, v: x.v });
    this.ev.sort((a, b) => a.t - b.t);
    this.res = resto.flatMap(p => p.notas.map(n => ({ t: n.t, d: n.d, n, p }))).sort((a, b) => a.t - b.t);
    this.pul = c.bars.flatMap(b => { const p = b.den === 8 && b.num % 3 === 0 ? 1440 : 3840 / b.den, o = []; for (let t = 0; t < b.len - 10; t += p) o.push({ t: b.t + t, f: !t }); return o; });
  }
  seg(t) { const m = this.mapa; let a = 0, b = m.length - 1; while (a < b) { const k = a + b + 1 >> 1; m[k].t <= t ? a = k : b = k - 1; } return m[a].s + (t - m[a].t) / 960 * 60 / m[a].bpm; }
  tick(s) { const m = this.mapa; let a = 0, b = m.length - 1; while (a < b) { const k = a + b + 1 >> 1; m[k].s <= s ? a = k : b = k - 1; } return m[a].t + (s - m[a].s) * m[a].bpm / 60 * 960; }
  bpm(t = this.ahora()) { let x = this.mapa[0].bpm; for (const m of this.mapa) if (m.t <= t) x = m.bpm; return x; }
  ahora() {
    if (!this.on) return this.pos;
    const q = ctx.currentTime - (ctx.outputLatency || 0); while (this.an.length > 1 && this.an[1].c <= q) { this.an.shift(); if (this.compara && this.orig) { this.modo = this.modo === 'o' ? 'g' : 'o'; gGui.gain.value = this.modo === 'o' ? 0 : 1; if (this.modo === 'o') this.orig.play().catch(() => { }); else this.orig.pause(); } if (this.orig && this.modo !== 'g') { this.orig.playbackRate = this.an[0].v; this.orig.currentTime = this.ini + this.an[0].s; } this.alVuelta(); }
    const a = this.an[0]; return Math.min(this.fin, this.tick(Math.max(a.s, a.s + (q - a.c) * a.v)));
  }
  async tocar(cuenta) {
    if (this.on || this.pidiendo) return; this.pidiendo = true;
    try { contexto(); await ctx.resume(); await cargarSonidos(); } finally { this.pidiendo = false; }
    if (this.pos >= this.fin - 20) this.pos = 0;
    if (this.bucle && (this.pos < this.bucle[0] || this.pos >= this.bucle[1] - 20)) this.pos = this.bucle[0];
    let c = ctx.currentTime + .12;
    if (cuenta) { const p = 60 / this.bpm(this.pos) / this.vel, n = cuenta; for (let i = 0; i < n; i++) this.clic(c + i * p, !i, .5); c += n * p; }
    if (this.modo !== 'g' && this.orig) { const o = this.orig; o.playbackRate = this.vel; o.preservesPitch = true; o.currentTime = Math.max(0, this.ini + this.seg(this.pos)); this.tO = setTimeout(() => o.play().catch(() => { }), Math.max(0, (c - ctx.currentTime) * 1000)); } gGui.gain.value = this.modo === 'o' ? 0 : 1;
    this.on = true; this.an = [{ c, s: this.seg(this.pos), v: this.vel }]; this.pone(this.pos);
    this.reloj = setInterval(() => this.agenda(), 40); this.agenda();
  }
  pone(t) { const b = (v) => { let a = 0, z = v.length; while (a < z) { const k = a + z >> 1; v[k].t < t - 1 ? a = k + 1 : z = k; } return a; }; this.qe = b(this.ev); this.qr = b(this.res); this.qp = b(this.pul); }
  agenda() {
    const hasta = ctx.currentTime + (document.hidden ? 1.6 : .22);
    for (let v = 0; v < 50; v++) {
      const a = this.an.at(-1), tope = this.bucle ? this.bucle[1] : this.fin, ct = t => a.c + (this.seg(t) - a.s) / a.v;
      const va = (l, k, f) => { while (this[k] < l.length && l[this[k]].t < tope - 1 && ct(l[this[k]].t) < hasta) { const e = l[this[k]++]; f(e, Math.max(ctx.currentTime, ct(e.t)), a.v); } };
      va(this.ev, 'qe', (e, c, r) => this.guitarra(e, c, r));
      va(this.res, 'qr', (e, c, r) => this.banda && this.instrumento(e, c, r));
      va(this.pul, 'qp', (e, c) => this.metro && this.clic(c, e.f, .35));
      const cf = ct(tope);
      if (cf >= hasta) break;
      if (this.bucle) { if (this.sube && this.vel < 1) this.vel = Math.min(1, +(this.vel + .05).toFixed(2)); this.an.push({ c: cf, s: this.seg(this.bucle[0]), v: this.vel }); this.pone(this.bucle[0]); }
      else { if (ctx.currentTime > cf + .5) { this.parar(); this.pos = this.fin; this.alFin(); } break; }
    }
  }
  guitarra(e, c, r = 1) {
    if (e.golpe) return this.voz.r && this.golpe(c, e.v, e.golpe);
    const n = e.n; if (!this.voz[n.voz]) return;
    const d = e.d / 960 * 60 / this.bpm(e.t) / r;
    this.cuerda(n, c + e.ret * (e.dir < 0 ? .8 : 1), e.ras ? d : Math.max(d, .3), n.v * (e.ras ? .5 : n.voz === 'm' ? 1 : n.voz === 'b' ? .85 : .6));
  }
  cuerda(n, c, d, v) {
    let s = bufs[0]; for (const x of bufs) if (Math.abs(x.m - n.m) < Math.abs(s.m - n.m)) s = x;
    const o = ctx.createBufferSource(), g = ctx.createGain(); o.buffer = s.b; o.playbackRate.value = 2 ** ((n.m - s.m) / 12);
    let sa = o; const vol = v * s.g * (n.ho ? .7 : 1);
    if (n.x || n.pm) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = n.x ? 700 : 1100; o.connect(f); sa = f; d = n.x ? .05 : Math.min(d, .22); if (n.x === 1) this.golpe(c, v * .35); }
    sa.connect(g); g.connect(gGui); g.gain.setValueAtTime(vol, c); g.gain.setValueAtTime(vol, c + d); g.gain.setTargetAtTime(0, c + d, n.x ? .02 : .07);
    if (n.sl && !n.x) o.playbackRate.setTargetAtTime(o.playbackRate.value * 1.06, c + d * .8, .05);
    o.start(c, s.ini); o.stop(c + d + .5); this.guarda(o);
  }
  guarda(o) { this.vivas.add(o); o.onended = () => this.vivas.delete(o); }
  golpe(c, v, k = 'apagado') { // cada parte de la guitarra resuena distinto
    const M = { caja: [[92, 1, .16], [184, .55, .1], [262, .25, .06]], tapa: [[205, .8, .09], [330, .5, .06], [540, .3, .04]], 'mástil': [[165, .35, .05], [410, .2, .03]], apagado: [] }[k] || [], g = ctx.createGain(); g.gain.value = v; g.connect(gGui);
    for (const [f, a, d] of M) { const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.setValueAtTime(f * 1.12, c); o.frequency.exponentialRampToValueAtTime(f, c + .02); h.gain.setValueAtTime(0, c); h.gain.linearRampToValueAtTime(a, c + .002); h.gain.setTargetAtTime(0, c + .002, d / 2); o.connect(h); h.connect(g); o.start(c); o.stop(c + d * 5); this.guarda(o); }
    const R = { caja: ['lowpass', 380, 1, .5, .05], tapa: ['bandpass', 900, .8, .5, .035], 'mástil': ['bandpass', 2600, .7, .75, .035], apagado: ['lowpass', 420, 3, .8, .09] }[k] || ['lowpass', 500, 1, .6, .05], o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createGain(); o.buffer = ruido; f.type = R[0]; f.frequency.value = R[1]; f.Q.value = R[2]; o.connect(f); f.connect(h); h.connect(g); h.gain.setValueAtTime(R[3], c); h.gain.setTargetAtTime(0, c, R[4] / 2); o.start(c); o.stop(c + .28); this.guarda(o);
    if (k === 'mástil') for (const m of [45, 50, 55]) this.cuerda({ m, x: 2 }, c, .05, v * .5); // las cuerdas chocan con los trastes
  }
  clic(c, f, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f ? 1500 : 1000; o.connect(g); g.connect(gMet); g.gain.setValueAtTime(v, c); g.gain.exponentialRampToValueAtTime(.001, c + .06); o.start(c); o.stop(c + .07); this.guarda(o); }
  instrumento(e, c, r) {
    if (e.p.mudo || this.vivas.size > 90) return; const n = e.n, d = Math.min(4, e.d / 960 * 60 / this.bpm(e.t) / r);
    if (e.p.bateria) {
      const m = n.m, o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      if (m <= 36) { const q = ctx.createOscillator(); q.frequency.setValueAtTime(130, c); q.frequency.exponentialRampToValueAtTime(45, c + .1); q.connect(g); g.connect(gBan); g.gain.setValueAtTime(1.3 * n.v, c); g.gain.exponentialRampToValueAtTime(.001, c + .2); q.start(c); q.stop(c + .22); return this.guarda(q); }
      const caja = m >= 37 && m <= 40; o.buffer = ruido; f.type = caja ? 'bandpass' : 'highpass'; f.frequency.value = caja ? 1800 : 7000; o.connect(f); f.connect(g); g.connect(gBan); g.gain.setValueAtTime((caja ? .9 : .3) * n.v, c); g.gain.exponentialRampToValueAtTime(.001, c + (caja ? .16 : .06)); o.start(c); o.stop(c + .2); return this.guarda(o);
    }
    if (e.p.prog >= 24 && e.p.prog <= 31) return this.cuerda({ ...n, m: Math.max(36, Math.min(88, n.m)) }, c, Math.max(.2, d), n.v * .35);
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), largo = e.p.prog >= 40 && e.p.prog < 96, v = n.v * (e.p.prog >= 32 && e.p.prog < 40 ? .8 : .32);
    o.type = largo ? 'sawtooth' : 'triangle'; o.frequency.value = 440 * 2 ** ((n.m - 69) / 12); f.type = 'lowpass'; f.frequency.value = largo ? 1400 : 2600; o.connect(f); f.connect(g); g.connect(gBan);
    g.gain.setValueAtTime(0, c); g.gain.linearRampToValueAtTime(v, c + (largo ? .04 : .006)); if (!largo) g.gain.setTargetAtTime(v * .25, c + .01, .5); g.gain.setTargetAtTime(0, c + d, .05); o.start(c); o.stop(c + d + .35); this.guarda(o);
  }
  async sonar(g) { contexto(); await ctx.resume(); await cargarSonidos(); this.calla(); gGui.gain.value = 1; const c = ctx.currentTime + .02; g.n.forEach((n, i) => { const k = g.ras ? (g.dir > 0 ? i : g.n.length - 1 - i) * .02 : 0; this.cuerda(n, c + k, Math.max(.8, Math.min(2.2, g.d / 960 * .7)), n.v * (g.ras ? .55 : .95)); }); }
  calla() { for (const o of this.vivas) try { o.stop(); } catch { } this.vivas.clear(); }
  parar() { if (!this.on) return; const p = this.ahora(); this.on = false; clearInterval(this.reloj); clearTimeout(this.tO); this.orig?.pause(); this.calla(); this.pos = p; }
  async ir(t) { const o = this.on; if (o) this.parar(); this.pos = Math.max(0, Math.min(this.fin, t)); if (o) await this.tocar(); }
  async velocidad(v) { const o = this.on; if (o) this.parar(); this.vel = Math.max(.25, Math.min(1.5, v)); if (o) await this.tocar(); }
}
