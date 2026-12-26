// Acomoda cualquier melodía o partitura en las 6 cuerdas, con posiciones que una mano alcanza,
// y arma un arreglo fingerstyle cuando la canción trae varias pistas.
export const NORMAL = [40, 45, 50, 55, 59, 64];

export function grupos(notas, tol = 25) {
  const g = [];
  for (const n of notas) { const u = g.at(-1); if (u && n.t - u.t <= tol) u.n.push(n); else g.push({ t: n.t, n: [n] }); }
  return g;
}

// Todas las formas de tocar juntas unas notas (de grave a aguda) que la mano alcanza
function formas(ms, af) {
  const out = [], N = af.length, act = [];
  const rec = i => {
    if (out.length > 400) return;
    if (i === ms.length) {
      const fr = act.filter(a => a[1] > 0).map(a => a[1]);
      let c = 0, pos = 0;
      if (fr.length) {
        const mi = Math.min(...fr), ma = Math.max(...fr);
        if (ma - mi > (mi >= 5 ? 4 : 3)) return;
        const enMin = act.filter(a => a[1] === mi).length;
        const dedos = fr.length - enMin + 1, ceja = enMin > 1 && !act.some(a => a[1] === 0);
        if ((ceja ? dedos : fr.length) > 4) return;
        pos = mi; c = (ma - mi) * .7 + mi * .16 + (ceja ? 1.2 : 0) + fr.length * .15 + Math.max(0, ma - 12) * .6;
      }
      out.push({ a: act.map(a => a.slice()), pos, c }); return;
    }
    for (let s = i ? act[i - 1][0] + 1 : 0; s < N; s++) {
      const f = ms[i] - af[s]; if (f < 0 || f > 19) continue;
      act.push([s, f]); rec(i + 1); act.pop();
    }
  };
  rec(0);
  return out.sort((x, y) => x.c - y.c).slice(0, 22);
}

export function digitar(notas, af = NORMAL, fijarOctava = false) {
  const lo = af[0], hi = af.at(-1) + 17;
  let k = 0, mejor = -1;
  if (!fijarOctava) for (const x of [0, -12, 12, -24, 24]) {
    const q = notas.reduce((a, n) => a + (n.m + x >= lo && n.m + x <= hi ? 1 : 0), 0);
    if (q > mejor + notas.length * .03) { mejor = q; k = x; }
  }
  const quitadas = { n: 0 }, capas = [], salida = [], memo = new Map();
  for (const g of grupos(notas.map(n => ({ ...n, m: n.m + k })))) {
    for (const n of g.n) { while (n.m < lo) n.m += 12; while (n.m > hi) n.m -= 12; }
    const v = new Map();
    for (const n of g.n) { const o = v.get(n.m); if (!o) v.set(n.m, n); else o.d = Math.max(o.d, n.d); }
    let ns = [...v.values()].sort((a, b) => a.m - b.m), op;
    quitadas.n += g.n.length - ns.length;
    for (;;) {
      while (ns.length > af.length) { ns.splice(ns.length >> 1, 1); quitadas.n++; }
      const key = ns.map(n => n.m).join();
      op = memo.get(key); if (!op) memo.set(key, op = formas(ns.map(n => n.m), af));
      if (op.length) break;
      ns.splice(ns.length === 2 ? 0 : ns.length >> 1, 1); quitadas.n++; // la melodía nunca se quita; el bajo, solo si no hay otra salida
    }
    capas.push({ t: g.t, ns, op });
  }
  // Camino más cómodo de principio a fin (Viterbi): mover poco la mano y dejar sonar las notas largas
  let ant = null;
  for (const c of capas) {
    c.best = c.op.map(o => {
      if (!ant) return { c: o.c, i: -1, pos: o.pos };
      let bc = 1e9, bi = 0, bp = 0; const hueco = Math.min(1, (c.t - ant.t) / 960);
      for (let i = 0; i < ant.op.length; i++) {
        const b = ant.best[i]; let x = b.c;
        if (o.pos && b.pos) x += Math.min(6, Math.abs(o.pos - b.pos) * (1.1 - hueco * .5));
        for (let j = 0; j < ant.ns.length; j++) if (ant.ns[j].t + ant.ns[j].d > c.t + 60) for (const a of o.a) if (a[0] === ant.op[i].a[j][0]) { x += .9; break; }
        if (x < bc) { bc = x; bi = i; bp = b.pos; }
      }
      return { c: bc + o.c, i: bi, pos: o.pos || bp };
    });
    ant = c;
  }
  let i = ant ? ant.best.reduce((a, b, j, r) => b.c < r[a].c ? j : a, 0) : 0;
  for (let q = capas.length - 1; q >= 0; q--) {
    const c = capas[q], o = c.op[i];
    c.ns.forEach((n, j) => { n.s = o.a[j][0]; n.f = o.a[j][1]; salida.push(n); });
    i = c.best[i].i;
  }
  salida.sort((a, b) => a.t - b.t || a.s - b.s);
  return { notas: salida, quitadas: quitadas.n, octava: k };
}

const media = p => p.notas.reduce((a, n) => a + n.m, 0) / p.notas.length;
const poli = p => p.notas.length / grupos(p.notas).length;
export const esGuitarra = p => !p.bateria && (p.prog >= 24 && p.prog <= 31 || /guit/i.test(p.nombre));

export function elegirMelodia(c) {
  const fin = c.bars.at(-1).t + c.bars.at(-1).len; let b = null, mx = -1e9;
  for (const p of c.pistas) {
    if (p.bateria || p.prog >= 32 && p.prog <= 39 || p.prog >= 112) continue;
    const cub = grupos(p.notas).reduce((a, g) => a + Math.min(960, g.n[0].d), 0) / fin;
    const x = (/voz|voc|melod|lead|canto|sing|lyric|solo/i.test(p.nombre) ? 4 : 0) + (p.prog >= 52 && p.prog <= 54 || p.prog >= 56 && p.prog <= 87 ? 1 : 0)
      + Math.min(1, cub) * 3 - (poli(p) - 1) * 1.6 + (media(p) - 60) / 12 * .8 - (/coro|choir|back|harm/i.test(p.nombre) ? 2 : 0) - (/bass|bajo/i.test(p.nombre) ? 9 : 0);
    if (x > mx) { mx = x; b = p; }
  }
  return b;
}

// Melodía + bajo con el pulgar + relleno con los dedos, a partir de todas las pistas
export function arreglar(c) {
  const pl = c.pistas.filter(p => !p.bateria && p.prog < 112), mel = elegirMelodia(c); if (!mel) return null;
  const todas = pl.flatMap(p => p.notas).sort((a, b) => a.t - b.t);
  const pb = pl.filter(p => p !== mel && (p.prog >= 32 && p.prog <= 39 || /bass|bajo/i.test(p.nombre) || media(p) < 48)).sort((a, b) => media(a) - media(b))[0];
  const lin = grupos(mel.notas).map(g => ({ ...g.n.reduce((a, b) => b.m > a.m ? b : a), t: g.t }));
  const ord = lin.map(n => n.m).sort((a, b) => a - b), med = ord[ord.length >> 1];
  let sh = 0; while (med + sh > 74) sh -= 12; while (med + sh < 62) sh += 12;
  const out = lin.map((n, i) => ({ t: n.t, d: Math.max(60, Math.min(n.d, (lin[i + 1]?.t ?? 1e12) - n.t)), m: n.m + sh, v: .85, voz: 'm' }));
  let ia = 0, im = 0, bajoAnt = null;
  for (const b of c.bars) {
    const paso = b.den === 8 && b.num % 3 === 0 ? 1440 : b.num === 3 && b.den === 4 ? b.len : b.len > 2880 ? b.len / 2 : b.len;
    for (let t = b.t; t < b.t + b.len - 100; t += paso) {
      const fin = Math.min(b.t + b.len, t + paso);
      while (ia < todas.length && todas[ia].t < t - 7680) ia++;
      const w = new Float32Array(12); let bajo = null;
      for (let j = ia; j < todas.length && todas[j].t < fin; j++) {
        const n = todas[j], x = Math.min(fin, n.t + n.d) - Math.max(t, n.t); if (x <= 0) continue;
        w[n.m % 12] += x * (n.m < 52 ? 1.5 : 1);
        if (n.t < t + paso / 3 && (!bajo || n.m < bajo.m)) bajo = n;
      }
      if (pb) for (const n of pb.notas) if (n.t + n.d > t && n.t < t + paso / 3) { bajo = n; break; }
      if (!bajo) { bajoAnt = null; continue; }
      let mb = bajo.m; while (mb >= 52) mb -= 12; while (mb < 40) mb += 12;
      out.push({ t, d: fin - t, m: mb, v: .8, voz: 'b' }); bajoAnt = mb;
      const mx = Math.max(...w), pcs = [...w.keys()].filter(q => w[q] > mx * .3 && q !== mb % 12).sort((a, b) => w[b] - w[a]).slice(0, 3); pcs.push(mb % 12);
      const rell = []; for (let m = 52; m <= 64; m++) if (pcs.includes(m % 12)) rell.push(m);
      if (!rell.length) continue;
      const orden = [0, 2, 1, 2]; let q = 0;
      for (let u = t + 480; u < fin - 100; u += 480, q++) {
        while (im < out.length && im < lin.length && lin[im].t + 200 < u) im++;
        if (lin[im] && Math.abs(lin[im].t - u) < 200) continue; // ahí ya suena la melodía
        const viva = lin[im - 1], techo = viva && viva.t + viva.d > u ? viva.m + sh - 2 : 66;
        const r = rell.filter(m => m < techo); if (!r.length) continue;
        const l = r.slice(-3); out.push({ t: u, d: Math.min(960, fin - u), m: l[orden[q % 4] % l.length], v: .5, voz: 'a' });
      }
    }
  }
  out.sort((a, b) => a.t - b.t || a.m - b.m);
  return { nombre: 'Arreglo fingerstyle', prog: 24, notas: out, golpes: [], af: null, capo: 0, arreglo: true, usa: [mel, pb].filter(Boolean) };
}
