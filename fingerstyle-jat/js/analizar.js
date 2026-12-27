// Separa bajos, melodía, arpegio y rasgueo; saca acordes, dedos, patrones y cambios difíciles.
import { digitar, grupos, NORMAL } from './digitar.js';
export const PC = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ES = ['Do', 'Do sostenido', 'Re', 'Mi bemol', 'Mi', 'Fa', 'Fa sostenido', 'Sol', 'La bemol', 'La', 'Si bemol', 'Si'];
export const CLASES = [['', [0, 4, 7], 'mayor'], ['m', [0, 3, 7], 'menor'], ['7', [0, 4, 7, 10], 'séptima'], ['m7', [0, 3, 7, 10], 'menor séptima'], ['maj7', [0, 4, 7, 11], 'mayor séptima'], ['dim', [0, 3, 6], 'disminuido']];
export const nota = m => PC[m % 12];
const MANO = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
export const enEspanol = a => a && a.r >= 0 ? MANO[a.n[0]] + (/^.[#♯]/.test(a.n) ? ' sostenido' : /^.[b♭]/.test(a.n) ? ' bemol' : '') + ' ' + CLASES[a.c][2] : '';
export const DEDOS = { p: 'pulgar', i: 'índice', m: 'medio', a: 'anular' };

function acordeDe(w, bajo) {
  const tot = w.reduce((a, b) => a + b, 0); if (!tot) return null;
  let b = null, mx = -9;
  for (let r = 0; r < 12; r++) CLASES.forEach(([, ns], c) => {
    let x = 0; for (const i of ns) x += w[(r + i) % 12];
    x = x / tot - ns.filter(i => w[(r + i) % 12] < tot * .04).length * (ns.length > 3 ? .3 : .2) - (ns.length > 3 ? .06 : 0) - (c === 5 ? .08 : 0) + (bajo === r ? .22 : 0);
    if (x > mx) { mx = x; b = { r, c }; }
  });
  return mx > .55 ? { ...b, n: PC[b.r] + CLASES[b.c][0] } : null;
}
const FIG = { // figuras abiertas conocidas, de la 6ª a la 1ª cuerda
  C: 'x32010', D: 'xx0232', E: '022100', G: '320003', A: 'x02220', Am: 'x02210', Dm: 'xx0231', Em: '022000', C7: 'x32310', D7: 'xx0212', E7: '020100', G7: '320001', A7: 'x02020', B7: 'x21202',
  Am7: 'x02010', Dm7: 'xx0211', Em7: '020000', Cmaj7: 'x32000', Dmaj7: 'xx0222', Emaj7: '021100', Fmaj7: 'xx3210', Gmaj7: '320002', Amaj7: 'x02120', Bdim: 'x2343x'
};
const MOV = { E: ['022100', '022000', '020100', '020000', '021100'], A: ['x02220', 'x02210', 'x02020', 'x02010', 'x02120', 'x0121x'] };
export function figura(a) {
  if (!a) return null;
  const nm = PC[a.r] + CLASES[a.c][0];
  if (FIG[nm]) return [...FIG[nm]].map(x => x === 'x' ? -1 : +x);
  const e = (a.r - 4 + 12) % 12, q = (a.r - 9 + 12) % 12, usaE = MOV.E[a.c] && e <= q, [b, k] = usaE ? [MOV.E[a.c], e] : [MOV.A[a.c], q];
  return [...b].map(x => x === 'x' ? -1 : +x + k);
}

export function leerAcorde(s) {
  const m = /^([A-G])([#b♯♭]?)(.*)$/.exec(s.trim()); if (!m) return { r: -1, c: 0, n: s }; const q = m[3].split('/')[0];
  return { n: s, r: ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (/[#♯]/.test(m[2]) ? 1 : m[2] ? 11 : 0)) % 12, c: /^(maj[79]|M[79]|Maj[79]|Δ)/.test(q) ? 4 : /^(m|min|-)(7|9|11)/.test(q) ? 3 : /^(dim|°|o)/.test(q) ? 5 : /^(m(?!aj)|min|-)/.test(q) ? 1 : /^7|^9|^13/.test(q) ? 2 : 0 };
}
export function preparar(c, pista) {
  let af = pista.af, quitadas = 0, octava = 0, ns;
  if (af && af.length === 6 && af[0] >= 34 && af[5] <= 69) ns = pista.notas.filter(n => n.s >= 0 && n.s < 6).map(n => ({ ...n, f: Math.max(0, n.f) }));
  else { af = pista.afD || NORMAL; const r = digitar(pista.notas, af, pista.arreglo); ns = r.notas; quitadas = r.quitadas; octava = r.octava; }
  // una cuerda solo puede sonar una nota a la vez
  const ult = []; for (const n of ns) { const u = ult[n.s]; if (u && u.t + u.d > n.t && u.t < n.t) u.d = n.t - u.t; ult[n.s] = n; }
  const G = grupos(ns); let ib = 0;
  const barDe = t => { while (ib < c.bars.length - 1 && t >= c.bars[ib + 1].t) ib++; while (ib && t < c.bars[ib].t) ib--; return ib; };

  // —— Rasgueo y golpes ——
  const mono = G.filter(g => g.n.length === 1).length / Math.max(1, G.length);
  for (const g of G) {
    g.b = barDe(g.t); const b = c.bars[g.b], rel = g.t - b.t;
    const br = g.n.find(n => n.br)?.br || 0, seg = g.n.every((n, i) => !i || n.s - g.n[i - 1].s === 1);
    g.n.sort((x, y) => x.s - y.s); g.d = Math.max(...g.n.map(n => n.d));
    g.ras = g.n.length >= 3 && !!br || g.n.length >= 4 && seg || g.n.length >= 3 && g.n.every(n => n.x);
    if (g.ras) { const q = Math.round(rel / 240) % 4; g.dir = br || (q === 1 || q === 3 ? -1 : q === 2 && !(b.den === 8 && b.num % 3 === 0) ? -1 : 1); g.mute = g.n.every(n => n.x); }
  }
  // —— Voces: b bajo, m melodía, a arpegio, r rasgueo ——
  // solo una línea de notas seguidas (un solo): todo es melodía
  const saltos = G.slice(1).filter((g, i) => Math.abs(g.n.at(-1).m - G[i].n.at(-1).m) <= 4).length / Math.max(1, G.length - 1);
  const linea = !pista.arreglo && mono > .97 && saltos > .72;
  let i = 0, ultMel = null;
  while (i < G.length) {
    const b = c.bars[G[i].b], pulso = b.den === 8 && b.num % 3 === 0 ? 1440 : 960, k = Math.floor((G[i].t - b.t + 20) / pulso); let j = i;
    while (j < G.length && G[j].b === G[i].b && Math.floor((G[j].t - b.t + 20) / pulso) === k) j++;
    const w = G.slice(i, j).filter(g => !g.ras).flatMap(g => g.n); let top = -1;
    for (const n of w) top = Math.max(top, n.m);
    for (const g of G.slice(i, j)) for (const n of g.n) {
      if (g.ras) n.voz = n.voz === 'm' || n.voz === 'b' ? n.voz : 'r';
      else if (n.voz) { /* el arreglo ya lo sabe */ }
      else if (linea) n.voz = 'm';
      else if (n.s <= 2 && n === g.n[0] && n.m < top - 4) n.voz = 'b';
      else if (n === g.n.at(-1) && (n.m === top || ultMel && g.t - ultMel.t <= 960 && Math.abs(n.m - ultMel.m) <= 2 && n.m > top - 5)) { n.voz = n.s <= 1 && !ultMel ? 'b' : 'm'; if (n.voz === 'm') ultMel = n; }
      else n.voz = 'a';
    }
    i = j;
  }

  // —— Dedos ——
  for (let x = 0, pos = 1; x < G.length; x++) {
    const g = G[x];
    const cerca = []; for (let y = x; y < G.length && G[y].t < g.t + 960 && G[y].b === g.b; y++) for (const n of G[y].n) if (n.f > 0) cerca.push(n.f);
    const fr = g.n.filter(n => n.f > 0); let mi = cerca.length ? Math.min(...cerca) : pos;
    if (cerca.length && Math.max(...cerca) - mi > 4 && fr.length) mi = Math.min(...fr.map(n => n.f));
    pos = g.pos = Math.max(1, mi);
    const of = [...fr].sort((a, b) => a.f - b.f || a.s - b.s), ig = of.filter(n => n.f === of[0]?.f).length;
    const ceja = g.ceja = ig > 1 && of.length > 3 || ig > 2 ? of[0].f : 0; let u = 0;
    for (const n of of) { n.iz = n.li || Math.min(4, ceja && n.f === ceja ? 1 : Math.max(u + 1, n.f - pos + 1)); if (!(ceja && n.f === ceja)) u = n.iz; else u = 1; }
    if (g.ras) continue;
    const re = [...g.n];
    if (re[0].s <= 2 && (re[0].voz === 'b' || re.length > 1 || re[0].s < 2)) re.shift().der = 'p';
    if (re.length === 1) re[0].der = re[0].s <= 3 ? 'i' : re[0].s === 4 ? 'm' : 'a';
    else re.forEach((n, y) => { n.der = 'ima'[Math.min(2, re.length === 2 && re[1].s === 5 ? y + 1 : y)]; });
    for (const n of g.n) if (n.de >= 0 && n.de < 4) n.der = 'pima'[n.de];
  }

  // —— Acordes ——
  const nb = c.bars.length, acordes = [];
  if (c.acordes.length > 2 || c.oido) for (const a of c.acordes) {
    const o = leerAcorde(a.n); if ((pista.afD || pista.directo) && pista.capo && o.r >= 0) { o.r = (o.r - pista.capo + 12) % 12; o.n = PC[o.r] + CLASES[o.c][0]; } // con cejilla se nombra la figura que se pone
    if (acordes.at(-1)?.n !== o.n) acordes.push({ t: a.t, ...o });
  } else {
    const src = c.pistas.filter(p => !p.bateria && p.prog < 112).flatMap(p => p.notas).sort((a, b) => a.t - b.t); let s0 = 0;
    for (const b of c.bars) {
      const partes = b.len >= 3840 ? 2 : 1, L = b.len / partes, r = [];
      while (s0 < src.length && src[s0].t < b.t - 7680) s0++;
      const mide = (t0, t1) => { const w = new Array(12).fill(0); let bj = null; for (let q = s0; q < src.length && src[q].t < t1; q++) { const n = src[q], x = Math.min(t1, n.t + n.d) - Math.max(t0, n.t); if (x > 0 && !n.x) { w[n.m % 12] += x; if (!bj || n.m < bj.m) bj = n; } } return acordeDe(w, bj && bj.m % 12); };
      for (let q = 0; q < partes; q++) r.push(mide(b.t + q * L, b.t + (q + 1) * L));
      if (partes === 2 && (!r[0] || !r[1] || r[0].r === r[1].r)) { const e = mide(b.t, b.t + b.len) || r[0] || r[1]; r.length = 1; r[0] = e; }
      r.forEach((a, q) => { if (a && acordes.at(-1)?.n !== a.n) acordes.push({ t: b.t + q * L, ...a }); });
    }
  }

  // —— Tonalidad ——
  const W = new Array(12).fill(0); for (const p of c.pistas) if (!p.bateria) for (const n of p.notas) W[n.m % 12] += Math.min(1920, n.d);
  const KM = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], Km = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17], mw = W.reduce((a, b) => a + b) / 12;
  let tono = '', mt = -9; for (let r = 0; r < 12; r++) [KM, Km].forEach((K, q) => { const mk = K.reduce((a, b) => a + b) / 12; let x = 0, y = 0; for (let z = 0; z < 12; z++) { x += (W[(z + r) % 12] - mw) * (K[z] - mk); y += (K[z] - mk) ** 2; } x /= Math.sqrt(y) * Math.sqrt(W.reduce((a, b) => a + (b - mw) ** 2, 0) || 1); for (const a of [acordes[0], acordes.at(-1)]) if (a && a.r === r && (a.c === 1 || a.c === 3) === !!q) x += .14; if (x > mt) { mt = x; tono = ES[r] + (q ? ' menor' : ' mayor'); } });

  // —— Patrones más usados y dificultad por compás ——
  const pr = new Map(), pp = new Map(), dif = new Float32Array(nb), porBar = Array.from({ length: nb }, () => []);
  for (const g of G) porBar[g.b].push(g);
  let pa = null;
  porBar.forEach((gs, q) => {
    if (!gs.length) return; const b = c.bars[q], L = b.len / 240, ce = Array(Math.round(L)).fill('');
    if (gs.filter(g => g.ras).length > gs.length / 2) { for (const g of gs) if (g.ras) { const z = Math.min(ce.length - 1, Math.round((g.t - b.t) / 240)); ce[z] = g.mute ? 'x' : g.dir > 0 ? '↓' : '↑'; } const s = b.num + '/' + b.den + '|' + ce.join(','); pr.set(s, (pr.get(s) || 0) + 1); }
    else if (gs.length > 1) { const s = gs.map(g => g.ras ? '↓' : g.n.map(n => n.der + (6 - n.s)).join('+')).join(' '); pp.set(s, (pp.get(s) || 0) + 1); }
    let x = 0; for (const g of gs) { if (pa) { const dt = Math.max(.15, (g.t - pa.t) / 960); x += Math.abs(g.pos - pa.pos) * .5 / dt; } x += g.ceja ? .8 : 0; const fr = g.n.filter(n => n.f > 0).map(n => n.f); if (fr.length > 1) x += (Math.max(...fr) - Math.min(...fr)) * .15; pa = g; }
    dif[q] = x + gs.length * .12;
  });
  const top = m => [...m].sort((a, b) => b[1] - a[1])[0];
  const orden = [...dif.keys()].filter(q => dif[q] > 1.5).sort((a, b) => dif[b] - dif[a]), duros = [];
  for (const q of orden) { if (duros.length > 3) break; if (!duros.some(z => Math.abs(z.b - q) < 2 || porBar[z.b].map(g => g.n.map(n => n.s + '.' + n.f)).join() === porBar[q].map(g => g.n.map(n => n.s + '.' + n.f)).join())) duros.push({ b: q, x: dif[q] }); }
  const cuenta = { b: 0, m: 0, a: 0, r: 0 }; for (const g of G) if (g.ras) cuenta.r++; else for (const n of g.n) cuenta[n.voz]++; for (const g of G) if (g.ras) for (const n of g.n) if (n.voz !== 'r') cuenta[n.voz]++; cuenta.r += (pista.golpes || []).length;
  const tot = Object.values(cuenta).reduce((a, b) => a + b, 0) || 1, pct = {}; for (const v in cuenta) pct[v] = Math.round(cuenta[v] / tot * 100);
  const fin = c.bars.at(-1).t + c.bars.at(-1).len;
  return { af, ras: G.some(g => g.ras), capo: pista.capo || 0, G, notas: G.flatMap(g => g.n), porBar, acordes, tono, pct, cuenta, duros, rasgueo: top(pr), punteo: top(pp), quitadas, octava, fin, golpes: pista.golpes || [], directo: !!pista.directo };
}
