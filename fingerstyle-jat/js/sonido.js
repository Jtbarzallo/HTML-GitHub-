// Reproductor: todo son grabaciones de guitarra real (ver sonidos/LEEME.md). Acompañamiento sencillo, metrónomo, velocidad y repetición.
let ctx, sal, gGui, gBan, gMet, cv0, ruido, banco = null, cargando, tipo = 'acero', salaB = null; const notas = new Map(), golpes = {}, bancos = {}, AFI = [40, 45, 50, 55, 59, 64], GAN = 1.6;

function mesa(c) { // guitarra → madera → sala → salida
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 2; comp.attack.value = .012; comp.release.value = .2; const tot = c.createGain(); tot.gain.value = .62; comp.connect(tot); tot.connect(c.destination);
  const sal = c.createGain(); sal.gain.value = .5; sal.connect(comp); const gGui = c.createGain(), gBan = c.createGain(), gMet = c.createGain(); gBan.gain.value = .3;
  const a = c.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 52; gGui.connect(a); a.connect(sal);
  const cv = c.createConvolver(), eco = c.createGain(); cv.normalize = false; if (salaB) cv.buffer = salaB; eco.gain.value = .177; a.connect(cv); cv.connect(eco); eco.connect(sal); gBan.connect(sal); gMet.connect(sal); return { sal, gGui, gBan, gMet, cv };
}
export function contexto() {
  if (ctx) return ctx; ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ({ sal, gGui, gBan, gMet, cv: cv0 } = mesa(ctx));
  ruido = ctx.createBuffer(1, ctx.sampleRate * .3 | 0, ctx.sampleRate); const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1; return ctx;
}
export const salida = () => ({ ctx, sal }); // para las pruebas
const abre = (a, n, b = banco.b) => ctx.decodeAudioData(b.slice(a, a + n)).then(b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .004) i++; return { b, ini: Math.max(0, i / b.sampleRate - .0015) }; });
const trae = async (f, j) => { const r = await fetch('sonidos/' + f); if (!r.ok) throw Error('sonido'); return j ? r.json() : r.arrayBuffer(); };
export const guitarraDe = t => { if (t === tipo) return; tipo = t; banco = null; notas.clear(); cargando = null; }; // 'acero' o 'nailon'
export function cargarSonidos() {
  contexto(); const t = tipo;
  return cargando ||= (async () => {
    if (!golpes.caja) { const [j, b, i] = await Promise.all([trae('golpes.json', 1), trae('golpes.bin'), trae('sala.mp3')]); salaB = await ctx.decodeAudioData(i); cv0.buffer = salaB; for (const k in j.g) golpes[k] = await Promise.all(j.g[k].map(([a, n]) => abre(a, n, b))); }
    if (!bancos[t]) { const [j, b] = await Promise.all([trae(t + '.json', 1), trae(t + '.bin')]); bancos[t] = { b, n: new Map(j.n.map(x => [x[0] + '.' + x[1] + '.' + x[2], x])) }; }
    if (t === tipo) banco = bancos[t];
  })().catch(e => { cargando = null; throw e; });
}
// Cada nota sale de la misma cuerda y el mismo traste (o el de al lado) donde se toca, con la fuerza que toca
// alt: 0 la toma de ese traste, 1 y 2 las de los trastes vecinos. Así la misma nota nunca suena calcada dos veces
const donde = (s, f, v, alt) => { f = Math.max(0, Math.min(19, f)); let q = f >= 19 ? 19 : f % 2 ? f + (alt ? 1 : -1) : f + (alt === 2 && f > 1 ? -2 : alt && f ? 2 : 0); if (q > 18) q = 19; return s + '.' + q + '.' + v; };
const capa = (v, x = {}) => x.ras ? v > .92 ? 3 : v > .56 ? 2 : 1 : x.voz === 'm' ? v > 1.0 ? 3 : v > .45 ? 2 : 1 : v > .86 ? 2 : 1;
async function preparaNotas(l) { const pide = new Set(), b = banco; for (const n of l) for (const v of [capa(n.v * .93, n), capa(n.v * 1.07, n)]) for (const a of [0, 1, 2]) pide.add(donde(n.s, n.fr, v, a)); await Promise.all([...pide].filter(k => !notas.has(k) && b.n.has(k)).map(async k => { const x = b.n.get(k), y = { ...await abre(x[3], x[4], b.b), m: AFI[x[0]] + x[1] + x[5] / 100 }; if (b === banco) notas.set(k, y); })); }
const cuerdaDe = m => { let s = 5; while (s && m < AFI[s]) s--; return { s, fr: Math.max(0, Math.min(19, Math.round(m - AFI[s]))) }; };

export class Motor {
  constructor() { this.vel = 1; this.voz = { b: true, m: true, a: true, r: true }; this.banda = false; this.metro = false; this.bucle = null; this.sube = false; this.modo = 'g'; this.compara = false; this.ini = 0; this.pos = 0; this.on = false; this.vivas = new Set(); this.alFin = () => {}; this.alVuelta = () => {}; }
  poner(c, r, resto, partes) { // partes: varias pistas a la vez, cada una con su propio volumen (la mesa de pistas)
    this.parar(); this.pos = 0; this.bucle = null; this.partes = partes; this.oye = null; this.canales?.forEach(g => g.disconnect()); this.canales = null;
    let s = 0; this.mapa = c.tempos.map((x, i, a) => { if (i) s += (x.t - a[i - 1].t) / 960 * 60 / a[i - 1].bpm; return { t: x.t, s, bpm: x.bpm }; });
    this.fin = r.fin;
    // mano humana: nadie toca dos veces igual, ni clavado en el reloj
    const hum = t => { const x = Math.sin(t * 12.9898) * 43758.5453; return x - Math.floor(x) - .5; };
    this.ev = []; const c1 = r.directo; // una guitarra copiada: cada nota va con el atraso y la fuerza que le dio el guitarrista
    (partes || [r]).forEach((r, pi) => { for (const g of r.G) { const fu = Math.max(...g.n.map(n => n.v)); g.n.forEach((n, i) => { // rasgueo: las cuerdas salen una tras otra
      const k = g.ras ? (g.dir > 0 ? i : g.n.length - 1 - i) : 0; this.ev.push({ pi, t: g.t, d: n.d, n: { ...n, s: n.s, fr: Math.max(0, Math.min(19, n.m - AFI[n.s])) }, ret: c1 ? n.o || 0 : g.ras ? (n.rg ? .13 : .034 - .016 * Math.min(1, fu)) * (.9 + hum(g.t + 7) * .4) * (k / Math.max(1, g.n.length - 1)) ** .85 : g.n.length > 1 ? i * .004 : 0, pe: g.ras && !c1 ? g.dir > 0 ? .88 + .2 * k / Math.max(1, g.n.length - 1) : 1.08 - .34 * k / Math.max(1, g.n.length - 1) : 1, ras: g.ras && !c1, dir: g.dir, h: hum(g.t + n.s * 31) });
    }); }
    for (const x of r.golpes) this.ev.push({ pi, t: x.t, golpe: x.k, v: x.v }); });
    if (c1) { const sig = []; for (let i = this.ev.length; i--;) { const e = this.ev[i]; if (e.golpe) continue; const s = e.n.s, z = sig[s] ?? 1e12; sig[s] = e.t; e.d = Math.min(z - e.t, Math.max(e.d + 960, 1920)); } } // la cuerda queda sonando hasta que se vuelve a tocar
    this.directo = c1;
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
    if (this.on || this.pidiendo) return; this.pidiendo = true; const ev = this.ev;
    try { contexto(); await ctx.resume(); await this.lista(); } finally { this.pidiendo = false; }
    if (ev !== this.ev) return; // se cambió de canción o se cerró la mesa mientras cargaba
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
    if (this.partes) { if (this.oye && !this.oye(e.pi) || this.vivas.size > 110) return; this.dest = this.canal(e.pi); try { return this.suelta(e, c, r); } finally { this.dest = null; } }
    if (e.golpe ? this.voz.r : this.voz[e.n.voz]) this.suelta(e, c, r);
  }
  canal(i) { this.canales ||= this.partes.map((_, k) => { const g = ctx.createGain(); g.gain.value = !this.oye || this.oye(k) ? 1 / Math.sqrt(Math.min(4, this.partes.length)) : 0; g.connect(gGui); return g; }); return this.canales[i]; }
  mezcla() { this.canales?.forEach((g, k) => g.gain.setTargetAtTime(!this.oye || this.oye(k) ? 1 / Math.sqrt(Math.min(4, this.partes.length)) : 0, ctx.currentTime, .015)); } // callar una pista se oye al instante
  suelta(e, c, r) {
    if (e.golpe) return this.golpe(c, e.v ?? .6, e.golpe);
    const n = e.n; const d = e.d / 960 * 60 / this.bpm(e.t) / r, v = Math.max(.08, Math.min(1.15, n.v * (1 + e.h * (this.directo ? .04 : .12))));
    if (n.x) return e.ret === 0 ? this.golpe(c, v * .7, 'apagado') : null;
    const q = { ...n, v, ras: e.ras }, g = v ** 1.5 * e.pe * (this.directo ? n.voz === 'm' ? 1.5 : 1.05 : n.voz === 'm' ? 1.55 : e.ras ? .66 : n.voz === 'b' ? 1.05 : .9) * (capa(v, q) === 1 ? 1.2 : 1);
    this.cuerda(q, Math.max(ctx.currentTime, c + (this.directo ? 0 : .005 + e.h * .009) + e.ret / r), Math.max(d, .12), g);
  }
  cuerda(n, c, d, v) {
    const q = n.s >= 0 && n.fr >= 0 ? n : { ...n, ...cuerdaDe(n.m) }, w = this.tomas ||= {}, kk = q.s + '.' + q.fr, alt = [0, 1, 0, 2][w[kk] = ((w[kk] ?? -1) + 1) % 4]; let x; for (const l of [capa(n.v ?? v, q), 2, 1, 3])
      if (x = notas.get(donde(q.s, q.fr, l, alt)) || notas.get(donde(q.s, q.fr, l, 0)) || notas.get(donde(q.s, q.fr, l, 1))) break;
    if (!x) { let mj = 99; for (const y of notas.values()) if (Math.abs(y.m - n.m) < mj) { mj = Math.abs(y.m - n.m); x = y; } if (!x) return; }
    const o = ctx.createBufferSource(), g = ctx.createGain(), p = 2 ** ((n.m - x.m + (Math.random() - .5) * .05) / 12); o.buffer = x.b; o.playbackRate.value = p; let sa = o, ini = x.ini, vol = v * GAN;
    if (n.gl) { const t = Math.min(.13, d * .3); o.playbackRate.setValueAtTime(p * 2 ** (n.gl / 12), c); o.playbackRate.setValueAtTime(p * 2 ** (n.gl / 12), c + .03); o.playbackRate.exponentialRampToValueAtTime(p, c + .03 + t); this.golpe(c, .16, 'arrastre'); } // el dedo se arrastra hasta la nota
    else if (n.sl) o.playbackRate.setTargetAtTime(p * 1.06, c + d * .8, .05);
    if (n.vb && d > 1) { const l = ctx.createOscillator(), h = ctx.createGain(); l.frequency.value = 4.7 + Math.random() * .5; h.gain.setValueAtTime(0, c + .4); h.gain.linearRampToValueAtTime(6, c + .9); l.connect(h); h.connect(o.detune); l.start(c); l.stop(c + d + .3); } // vibrato estrecho: 6 centésimas de semitono, solo en notas largas
    if (n.ho) { ini += .018; vol *= .75; } // ligado: suena sin el ataque de la uña
    if (n.pm) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; o.connect(f); sa = f; d = Math.min(d, .2); }
    sa.connect(g); g.connect(this.dest || gGui); g.gain.setValueAtTime(n.ho || n.gl ? 0 : vol, c); if (n.ho || n.gl) g.gain.linearRampToValueAtTime(vol, c + .006); g.gain.setValueAtTime(vol, c + d); g.gain.setTargetAtTime(0, c + d, n.ras ? .03 : .06); o.start(c, ini); o.stop(c + d + .35); this.guarda(o);
  }
  guarda(o) { this.vivas.add(o); o.onended = () => this.vivas.delete(o); }
  golpe(c, v, k = 'apagado') { // grabaciones de golpes de verdad; cada vez una toma distinta
    const l = golpes[k] || golpes.apagado; if (!l) return; this.tg = ((this.tg || 0) + 1 + (Math.random() * 2 | 0)) % l.length; const x = l[this.tg], o = ctx.createBufferSource(), g = ctx.createGain(); o.buffer = x.b; o.playbackRate.value = (k === 'caja' ? .82 : 1) * (.97 + Math.random() * .06); g.gain.value = v * ({ caja: 1.1, tapa: .8, 'mástil': .8, apagado: .85, arrastre: .5 }[k] || .7); o.connect(g); g.connect(this.dest || gGui); o.start(c, x.ini); this.guarda(o);
  }
  clic(c, f, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f ? 1500 : 1000; o.connect(g); g.connect(gMet); g.gain.setValueAtTime(v, c); g.gain.exponentialRampToValueAtTime(.001, c + .06); o.start(c); o.stop(c + .07); this.guarda(o); }
  instrumento(e, c, r) {
    if (e.p.mudo || this.vivas.size > 90) return; const n = e.n, d = Math.min(4, e.d / 960 * 60 / this.bpm(e.t) / r);
    if (e.p.bateria) {
      const m = n.m, o = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      if (m <= 36) { const q = ctx.createOscillator(); q.frequency.setValueAtTime(130, c); q.frequency.exponentialRampToValueAtTime(45, c + .1); q.connect(g); g.connect(gBan); g.gain.setValueAtTime(1.3 * n.v, c); g.gain.exponentialRampToValueAtTime(.001, c + .2); q.start(c); q.stop(c + .22); return this.guarda(q); }
      const caja = m >= 37 && m <= 40; o.buffer = ruido; f.type = caja ? 'bandpass' : 'highpass'; f.frequency.value = caja ? 1800 : 7000; o.connect(f); f.connect(g); g.connect(gBan); g.gain.setValueAtTime((caja ? .9 : .3) * n.v, c); g.gain.exponentialRampToValueAtTime(.001, c + (caja ? .16 : .06)); o.start(c); o.stop(c + .2); return this.guarda(o);
    }
    if (e.p.prog >= 24 && e.p.prog <= 31) return this.cuerda({ m: Math.max(40, Math.min(83, n.m)), v: n.v }, c, Math.max(.2, d), n.v * .3);
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), largo = e.p.prog >= 40 && e.p.prog < 96, v = n.v * (e.p.prog >= 32 && e.p.prog < 40 ? .8 : .32);
    o.type = largo ? 'sawtooth' : 'triangle'; o.frequency.value = 440 * 2 ** ((n.m - 69) / 12); f.type = 'lowpass'; f.frequency.value = largo ? 1400 : 2600; o.connect(f); f.connect(g); g.connect(gBan);
    g.gain.setValueAtTime(0, c); g.gain.linearRampToValueAtTime(v, c + (largo ? .04 : .006)); if (!largo) g.gain.setTargetAtTime(v * .25, c + .01, .5); g.gain.setTargetAtTime(0, c + d, .05); o.start(c); o.stop(c + d + .35); this.guarda(o);
  }
  async lista() { await cargarSonidos(); if (this.hecha !== this.ev || this.hechaT !== tipo) { const ev = this.ev, l = ev.filter(e => e.n).map(e => ({ ...e.n, ras: e.ras })); if (this.res.some(e => e.p.prog >= 24 && e.p.prog <= 31)) for (const m of new Set(this.res.filter(e => e.p.prog >= 24 && e.p.prog <= 31).map(e => e.n.m))) l.push({ ...cuerdaDe(m), v: .6, voz: 'a' }); await preparaNotas(l); this.hecha = ev; this.hechaT = tipo; } }
  // Graba la versión completa sin esperar a que suene (la usan las pruebas y las muestras)
  async grabar(hasta = this.fin) {
    this.parar(); contexto(); await this.lista(); const real = { ctx, sal, gGui, gBan, gMet }, D = this.seg(hasta) + 3, oc = new OfflineAudioContext(2, D * 44100 | 0, 44100); ctx = oc; ({ sal, gGui, gBan, gMet } = mesa(oc));
    try { for (const e of this.ev) if (e.t < hasta) this.guitarra(e, .1 + this.seg(e.t)); } finally { ({ ctx, sal, gGui, gBan, gMet } = real); this.vivas.clear(); } return oc.startRendering();
  }
  async sonar(g) { contexto(); await ctx.resume(); await this.lista(); this.calla(); gGui.gain.value = 1; const c = ctx.currentTime + .02; g.n.forEach((n, i) => { const k = g.ras ? (g.dir > 0 ? i : g.n.length - 1 - i) * .02 : 0; this.cuerda({ ...n, fr: Math.max(0, Math.min(19, n.m - AFI[n.s])) }, c + k, Math.max(.8, Math.min(2.2, g.d / 960 * .7)), n.v ** 1.5 * (g.ras ? .66 : 1.3)); }); }
  calla() { for (const o of this.vivas) try { o.stop(); } catch { } this.vivas.clear(); }
  parar() { if (!this.on) return; const p = this.ahora(); this.on = false; clearInterval(this.reloj); clearTimeout(this.tO); this.orig?.pause(); this.calla(); this.pos = p; }
  async ir(t) { const o = this.on; if (o) this.parar(); this.pos = Math.max(0, Math.min(this.fin, t)); if (o) await this.tocar(); }
  async velocidad(v) { const o = this.on; if (o) this.parar(); this.vel = Math.max(.25, Math.min(1.5, v)); if (o) await this.tocar(); }
}
