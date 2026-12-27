// La versión de una sola guitarra de una canción grabada: melodía arriba, bajo con el pulgar, acordes con su ritmo y golpes.
import { figura, leerAcorde, preparar } from './analizar.js';
import { NORMAL, grupos, elegirMelodia } from './digitar.js';
// Una partitura con toda la banda (como los MIDI de karaoke) ya trae cada instrumento por separado: se prepara igual que una grabación
export function banda(c) {
  const mel = c.pistas.filter(p => !p.bateria && p.prog < 112), v = mel.find(p => /voz|vocal|voice|melod|canto|lead vox/i.test(p.nombre) && !/coro|back/i.test(p.nombre)) || (mel.length > 3 && elegirMelodia(c)); if (c.oido || mel.length < 3 || !v || v.notas.length < 30) return c;
  for (const p of c.pistas) p.golpes ||= []; const L0 = c.bars[0].len; if (c.bars.some(b => b.len !== L0)) return c; // con cambios de compás se toca tal como está escrita
  const bp = c.tempos.map(t => t.bpm).sort((a, b) => a - b)[c.tempos.length >> 1];
  if (bp >= 170 && L0 === 3840) { // escrita al doble de velocidad: se cuenta como se marca con el pie
    const h = x => { x.t /= 2; if (x.d) x.d /= 2; }; for (const p of c.pistas) { p.notas.forEach(h); p.golpes.forEach(h); } c.letra.forEach(h); c.acordes.forEach(h); c.tempos.forEach(t => { t.t /= 2; t.bpm /= 2; }); c.bars = c.bars.filter((_, i) => i % 2 === 0).map((b, i) => ({ ...b, t: i * 3840 }));
  }
  const L = c.bars[0].len, z = Math.floor(Math.min(...c.pistas.map(p => p.notas[0].t)) / L) * L; // compases vacíos del comienzo
  if (z) { for (const p of c.pistas) for (const n of p.notas.concat(p.golpes)) n.t -= z; c.letra = c.letra.map(l => ({ ...l, t: l.t - z })).filter(l => l.t >= 0); c.acordes.forEach(a => a.t = Math.max(0, a.t - z)); c.bars = c.bars.slice(z / L).map(b => ({ ...b, t: b.t - z })); const a = c.tempos.filter(t => t.t <= z).at(-1); c.tempos = [{ t: 0, bpm: a.bpm }, ...c.tempos.filter(t => t.t > z).map(t => ({ ...t, t: t.t - z }))]; }
  const t1 = v.notas[0].t; c.letra = c.letra.filter(l => l.t >= t1 - L); // los avisos del comienzo no son letra
  const fondo = mel.filter(p => p !== v && !/solo/i.test(p.nombre)), sol = mel.filter(p => p !== v && !(p.prog >= 32 && p.prog <= 39)), m = v.notas.map(n => ({ ...n }));
  if (c.acordes.length < 3) c.acordes = preparar({ ...c, acordes: [], pistas: fondo.filter(p => p.prog < 56 || p.prog > 79) }, v).acordes.map(a => ({ t: a.t, n: a.n }));
  for (const b of c.bars) { // donde la voz calla, canta el instrumento que lleva la melodía
    if (v.notas.some(n => n.t < b.t + L && n.t + n.d > b.t + L * .1)) continue; let mj = null, mx = 0;
    for (const p of sol) { const g = grupos(p.notas.filter(n => n.t >= b.t && n.t < b.t + L)).map(g => g.n.reduce((a, q) => q.m > a.m ? q : a)); if (g.length < 2) continue; const dif = new Set(g.map(n => n.m)).size, x = Math.min(dif, 5) + (/solo|lead/i.test(p.nombre) ? 5 : 0) + (p.prog >= 40 && p.prog <= 79 ? 1.5 : 0) - Math.max(0, g.length - 10) * .7; if (x > mx) { mx = x; mj = g; } }
    if (mj) m.push(...mj.map(n => ({ ...n, inst: 1, d: Math.min(n.d, b.t + L - n.t) })));
  }
  m.sort((a, b) => a.t - b.t);
  const gui = fondo.filter(p => p.prog >= 24 && p.prog <= 31).sort((a, b) => b.notas.length - a.notas.length)[0] || fondo[0], G = 240, cta = new Map(), bs = new Set(); for (const t of new Set(gui.notas.map(n => Math.round(n.t / G) * G))) { cta.set(t % L, (cta.get(t % L) || 0) + 1); bs.add(t / L | 0); }
  c.ritmo = [...cta].filter(([, x]) => x > bs.size * .5).map(x => x[0]).sort((a, b) => a - b); if (c.ritmo.length > 9) c.ritmo = c.ritmo.filter(u => u % 480 === 0);
  for (const p of c.pistas) if (p.bateria) for (const n of p.notas) if (n.m === 40 || n.m === 37) n.m = 38; else if (n.m === 35) n.m = 36;
  c.pistas.unshift({ nombre: 'Voz y melodía', prog: 53, bateria: false, notas: m, golpes: [], af: null, capo: 0, armada: true }); c.oido = { G, ini: 0, partitura: true }; return c;
}
// ————— El solista —————
// Reglas de Jorge: suena como un guitarrista en un escenario; nunca se queda callado; la guitarra hace de orquesta.
const TIPO = [[0, 4, 7], [0, 3, 7], [0, 4, 7, 10], [0, 3, 7, 10], [0, 4, 7, 11], [0, 3, 6]];
export function version(c, facil) {
  const mel = c.pistas.find(p => /^Voz y mel/.test(p.nombre)), bat = c.pistas.find(p => p.bateria), ac = c.acordes.map(a => ({ t: a.t, ...leerAcorde(a.n) })).filter(a => a.r >= 0), L = c.bars[0].len, fin = c.bars.at(-1).t + L; if (!ac.length || !mel) return null;
  // Cejilla: la que deja los acordes en figuras fáciles
  let capo = 0, mc = 1e18; for (let k = 0; k <= 5; k++) { let x = 0; ac.forEach((a, i) => { x += ((ac[i + 1]?.t ?? fin) - a.t) * (figura({ r: (a.r - k + 12) % 12, c: a.c }).includes(0) ? 0 : 1); }); x += k * fin * .035; if (x < mc) { mc = x; capo = k; } }
  const af = NORMAL.map(m => m + capo), en = t => { let q = ac[0]; for (const a of ac) if (a.t <= t + 10) q = a; else break; return q; };
  // Melodía: una nota a la vez, cada fuente en la octava que canta mejor en la guitarra
  const lin = grupos(mel.notas).map(g => ({ ...g.n.reduce((a, b) => b.m > a.m ? b : a), t: g.t })), oct = l => { const o = l.map(n => n.m).sort((a, b) => a - b), md = o[o.length >> 1] ?? 69; let s = 0; while (md + s > 75 + capo) s -= 12; while (md + s < 64 + capo) s += 12; return s; }, sv = oct(lin.filter(n => !n.inst)), si = oct(lin.filter(n => n.inst));
  const M = lin.map((n, i) => { let m = n.m + (n.inst ? si : sv); while (m < 57 + capo) m += 12; while (m > 79 + capo) m -= 12; return { t: n.t, d: Math.max(120, Math.min(n.d, (lin[i + 1]?.t ?? fin) - n.t)), m, inst: n.inst }; });
  const G = c.oido.G, neg = 60 / (c.tempos.map(t => t.bpm).sort((a, b) => a - b)[c.tempos.length >> 1]), hb = bat ? bat.notas : [], N16 = Math.round(L / G);
  // —— Cuánta fuerza lleva la canción en cada compás, y con qué ritmo acompaña ——
  const cor = c.pistas.filter(p => !p.bateria && p !== mel && p.nombre !== 'Bajo' && !(p.prog >= 32 && p.prog <= 39)), nb = c.bars.length, fue = new Float32Array(nb), toca = Array.from({ length: nb }, () => new Float32Array(N16));
  for (const p of cor) { const w = p.prog >= 24 && p.prog <= 31 ? 1.4 : p.prog < 8 ? 1 : .6; for (const g of grupos(p.notas)) { const b = Math.min(nb - 1, g.t / L | 0); toca[b][Math.round(g.t % L / G) % N16] += w * Math.min(3, g.n.length) * g.n[0].v; fue[b] += w * Math.min(3, g.n.length) * .5; } }
  for (const n of hb) if (n.m < 40) fue[Math.min(nb - 1, n.t / L | 0)] += 2.5;
  const alta = [...fue].sort((a, b) => a - b)[nb * .85 | 0] || 1, sua = fue.map((_, b) => { let s = 0, k = 0; for (let j = Math.max(0, b - 1); j <= Math.min(nb - 1, b + 1); j++) { s += fue[j]; k++; } return Math.min(1, s / k / alta); });
  const ritmo = b0 => { // se mira el compás con sus vecinos: así el patrón es el de esa parte de la canción
    const w = new Float32Array(N16); for (let b = Math.max(0, b0 - 3); b <= Math.min(nb - 1, b0 + 3); b++) for (let i = 0; i < N16; i++) w[i] += toca[b][i]; const mx = Math.max(...w); let r = []; if (mx > 0) for (let i = 0; i < N16; i++) if (w[i] > mx * .42) r.push([i * G, w[i] / mx]);
    const neg4 = Math.round(960 / G); if (neg * G / 960 < .115) r = r.filter(([u]) => u % (2 * G) === 0); // más rápido que eso, ninguna mano
    for (let i = 0; i < N16; i += neg4) if (!r.some(([u]) => u === i * G)) r.push([i * G, .55]); // el pie nunca queda sin nada
    for (let i = neg4 / 2 | 0; i < N16; i += neg4) if (r.length < N16 * .45 && G === 240 && !r.some(([u]) => u === i * G)) r.push([i * G, .4]); return r.sort((a, b) => a[0] - b[0]); };
  // —— Golpes: los que la batería repite; sin batería, el del 2 y el 4 ——
  const cu = m => { const h = new Map(); for (const n of hb) if (n.m === m) h.set(n.t % L, (h.get(n.t % L) || 0) + 1); return h; }, H36 = cu(36), H38 = cu(38), nbt = new Set(hb.map(n => n.t / L | 0)).size, pul = u => L === 3840 ? u === 960 || u === 2880 : u % 960 === 0 && u > 0;
  const el = (h, f) => [...h].filter(([u, x]) => u % 480 === 0 && x * f(u) > nbt * .4).sort((a, b) => b[1] * f(b[0]) - a[1] * f(a[0])).slice(0, 2).map(x => x[0]); let mas = el(H38, u => pul(u) ? 1.5 : (H36.get(u) || 0) > nbt * .3 ? .2 : .9); if (!mas.length) mas = L === 3840 ? [960, 2880] : [960]; const caja = el(H36, u => mas.includes(u) || pul(u) ? 0 : 1);

  // Rasgueo o arpegio: sin voz manda el rasgueo; con voz, arpegio en las partes más íntimas y rasgueo en las que crecen (por frases de 4 compases)
  const cant = c.bars.map(b => M.some(n => !n.inst && n.t < b.t + L && n.t + n.d > b.t)), fr = b => { const a = b - b % 4; let x = 0, k = 0; for (let j = a; j < Math.min(nb, a + 4); j++) { x += sua[j]; k++; } return x / k; }, fv = cant.map((q, b) => q ? fr(b) : -1).filter(x => x >= 0).sort((a, b) => a - b), corte = fv[fv.length * .45 | 0] ?? 0, movida = nbt > nb * .25 || [...fue].reduce((a, b) => a + b, 0) / nb > 14;
  // —— El motivo de los comienzos e intermedios ——
  // Cuando nadie canta y piano o guitarra golpean acordes, lo que se reconoce es el ritmo de esos golpes y su nota de arriba:
  // se rasguean esos acordes con esa nota cantando en la primera cuerda
  const motivo = new Map(), acN = (t) => { const a = en(t); return a.r * 6 + a.c; };
  for (let i = 0; i < nb;) {
    if (cant[i]) { i++; continue; } let j = i; while (j < nb && !cant[j] && j - i < 8) j++; if (nb - j < 2 && j < nb) j = Math.min(nb, j); let mj = null;
    for (const p of cor) { const gs = grupos(p.notas.filter(n => n.t >= c.bars[i].t && n.t < c.bars[j - 1].t + L && n.m >= 55), 60), llenos = gs.filter(g => new Set(g.n.map(n => n.m % 12)).size >= 2); if (gs.length < 6 || llenos.length < gs.length * .4) continue;
      const activos = new Set(gs.map(g => g.t / L | 0)).size, lug = new Float32Array(N16); for (const g of gs) lug[Math.round(g.t % L / G) % N16]++; if (lug.filter(q => q > activos * .5).length > N16 * .8) continue; /* toca en todos lados: es fondo, no motivo */ const x = llenos.reduce((a, g) => a + g.n.reduce((q, n) => q + n.v, 0), 0) * (p.prog < 8 ? 1.5 : 1); if (!mj || x > mj.x) mj = { x, gs, activos }; }
    if (mj) {
      const h = new Float32Array(N16); for (const g of mj.gs) h[Math.round(g.t % L / G) % N16] += Math.min(1.5, .5 + g.n.length * .25); const mx = Math.max(...h), pos0 = [...h.keys()].filter(q => h[q] > Math.max(mj.activos * .45, mx * .4));
      const arr = new Map(); for (const g of mj.gs) { const k = acN(g.t), a = en(g.t), pcs = TIPO[a.c].slice(0, 3).map(z => (z + a.r) % 12), t = g.n.filter(n => pcs.includes(n.m % 12) && n.m < 88).reduce((q, n) => !q || n.m > q.m ? n : q, null); if (!t) continue; const w = arr.get(k) || arr.set(k, new Float32Array(12)).get(k); w[t.m % 12] += t.v * (pos0.includes(Math.round(g.t % L / G) % N16) ? 1.5 : .5); }
      if (pos0.length >= 4 && pos0.length <= N16 * .8) for (let b = i; b < j; b++) for (const q of pos0) {
        const t = c.bars[b].t + q * G, w = arr.get(acN(t)), a = en(t); let pc = w ? w.indexOf(Math.max(...w)) : (a.r + TIPO[a.c][1]) % 12, m = 60 + pc; while (m < 67 + capo) m += 12; if (!motivo.has(b)) motivo.set(b, []); motivo.get(b).push({ t, m, inst: 1, mot: 1, d: G }); }
    }
    i = j;
  }
  // Si antes del primer motivo solo hay uno o dos compases de fondo (un coro, unas cuerdas), el solista entra de una vez con el motivo
  const pm = [...motivo.keys()].sort((a, b) => a - b)[0]; if (pm > 0 && pm <= 2) for (let b = pm - 1; b >= 0; b--) { const mo = motivo.get(pm).filter(n => acN(n.t) === acN(c.bars[pm].t)), m0 = (mo[0] || motivo.get(pm)[0]).m; motivo.set(b, motivo.get(pm).map(n => ({ ...n, t: n.t - (pm - b) * L, m: acN(n.t - (pm - b) * L) === acN(n.t) ? n.m : m0 }))); }
  if (motivo.size) { const q = M.filter(n => { const b = n.t / L | 0; return !motivo.has(b) || !n.inst && b >= (pm ?? 0) && !(b < 3 && pm > 0); }).concat(...motivo.values()).sort((a, b) => a.t - b.t); M.length = 0; for (const n of q) if (M.at(-1)?.t !== n.t) M.push(n); M.forEach((n, i) => { if (n.mot) n.d = Math.min(720, (M[i + 1]?.t ?? fin) - n.t); }); }
  const out = [], gol = [], pon = (t, s, f, v, voz, x) => out.push({ t, d: 960, s, f, m: af[s] + f, v: Math.min(1, v), voz, ...x });
  let pos = 0, vuelta = 0, antS = -1, antF = 0, antT = -9e9, kM = 0;
  const forma = (a, p) => { // el acorde en la parte del mástil donde está la melodía
    const k = (a.r - capo + 12) % 12, pcs = TIPO[a.c].map(i => (i + k) % 12), fg = figura({ r: k, c: a.c }); if (p <= 1) return fg;
    const o = [-1, -1, -1, -1, -1, -1]; for (let s = 0; s < 6; s++) { const pc = NORMAL[s] % 12; let mj = -1, mx = 99; for (const f of [0, p, p + 1, p + 2, p + 3]) { const q = pcs.indexOf((pc + f) % 12); if (q < 0) continue; const x = (f ? (f - p) * .5 : .8) + (s < 3 && q ? 1.2 : 0); if (x < mx) { mx = x; mj = f; } } o[s] = mj; }
    const b = [0, 1, 2].find(s => o[s] >= 0 && (NORMAL[s] + o[s]) % 12 === k) ?? 0; for (let s = 0; s < b; s++) o[s] = -1; return o; };
  const lugar = (m, p) => { let mj = null, mx = 99; for (let s = 5; s >= 2; s--) { const f = m - af[s]; if (f < 0 || f > 17) continue; const x = (f === 0 ? .3 : f < p ? (p - f) * 1.5 : f > p + 3 ? (f - p - 3) * 1.5 : 0) + (5 - s) * .35; if (x < mx) { mx = x; mj = [s, f]; } } return mj || [5, Math.max(0, m - af[5])]; };

  const conMotivo = (b, p) => { const m = motivo.get(b); if (!m) return p; const u = new Set(m.map(n => Math.round((n.t - c.bars[b].t) / G) * G)); return [...new Set([...u, 0, ...p.filter(x => x[0] % 480 === 0).map(x => x[0])])].sort((x, y) => x - y).map(x => [x, u.has(x) ? 1 : .3]); };
  for (let b = 0; b < nb; b++) {
    const t0 = c.bars[b].t, e = sua[b], pat = conMotivo(b, ritmo(b)), canta = cant[b], nueva = b % 8 === 0, cierre = b % 8 === 7 && b < nb - 1, ultimo = b === nb - 1, din = .72 + .28 * e;
    const fuerte = facil ? false : motivo.has(b) || (canta ? movida && fr(b) > corte : movida || e > .6); // con fuerza rasguea; en lo suave arpegia
    const medios = [...new Set([0, L === 3840 ? 1920 : 0, ...ac.filter(a => a.t > t0 && a.t < t0 + L).map(a => a.t - t0)])].sort((x, y) => x - y);
    for (let q = 0; q < medios.length; q++) {
      const a0 = t0 + medios[q], a1 = t0 + (medios[q + 1] ?? L), A = en(a0), mm = M.filter(n => n.t >= a0 && n.t < a1);
      if (mm.length) { let mj = pos, mx = 1e9; for (let p = 0; p <= 10; p++) { let x = Math.abs(p - pos) * .22 + p * .12; for (const n of mm) x += [3, 4, 5].some(s => { const f = n.m - af[s]; return f === 0 || f >= Math.max(1, p) && f <= Math.max(1, p) + 3; }) ? 0 : 3; if (x < mx) { mx = x; mj = p; } } pos = mj; } else if (pos > 4) pos = 0;
      const fg = forma(A, pos), ib = Math.max(0, fg.findIndex(f => f >= 0)), ib2 = [ib + 1, ib - 1].find(s => s >= 0 && s < 3 && fg[s] >= 0) ?? ib, den = [2, 3, 4, 5].filter(s => fg[s] >= 0 && s !== ib);
      // melodía
      const oc = new Map(); for (const n of mm) {
        const [s, f] = n.mot && n.m - af[5] >= 0 ? [5, n.m - af[5]] : lugar(n.m, pos), largo = n.d >= 1300 && n.inst && !n.mot && !facil && neg * .25 > .1; oc.set(n.t, s);
        const x = {}; if (s === antS && n.t - antT < 700 && Math.abs(f - antF) >= 3 && Math.abs(f - antF) <= 7 && f && antF && n.d >= 480) x.gl = antF - f; // arrastre
        else if (s === antS && n.t - antT <= 260 && Math.abs(f - antF) <= 2 && f !== antF) x.ho = 1; // ligado
        if (n.d >= 900 && f) x.vib = 1; pon(n.t, s, f, n.mot ? .9 : n.inst ? .86 : .95, 'm', x);
        if (largo) for (let u = 240; u < n.d - 120; u += 240) pon(n.t + u, s, f, .5 + .12 * Math.sin(u / n.d * Math.PI), 'm', { tr: 1 }); // trémolo: lo que harían los violines
        antS = s; antF = f; antT = n.t; }
      const viva = t => { while (kM < M.length - 1 && M[kM + 1].t <= t) kM++; const n = M[kM]; return n && n.t <= t && n.t + n.d > t ? n : null; };
      // acompañamiento
      for (const [u, w] of facil ? [[0, 1], [960, .6], [1920, .8], [2880, .6]].filter(x => x[0] < L) : pat) {
        const t = t0 + u; if (t < a0 || t >= a1) continue; const sm = oc.get(t), mv = viva(t), sMel = sm ?? (mv && !mv.mot ? lugar(mv.m, pos)[0] : 9), bajo = t === a0 || u % 1920 === 0, i16 = Math.round(u / G);
        if (ultimo && u > 0) continue;
        if (bajo) pon(t, u % 3840 === 1920 && t !== a0 ? ib2 : ib, fg[u % 3840 === 1920 && t !== a0 ? ib2 : ib], .82 * din, 'b', {});
        else if (facil && u % 960 === 0) { for (const s of den) if (s < sMel) pon(t, s, fg[s], .45, 'a', {}); continue; }
        if (facil) continue;
        if (fuerte) {
          const dir = G === 320 ? (i16 % 3 === 1 ? -1 : 1) : i16 % 2 ? -1 : i16 % 4 === 2 && !pat.some(([z]) => Math.round(z / G) % 2) ? -1 : 1, seco = mas.includes(u) && !bajo && !motivo.has(b);
          if (seco && sm === undefined) { gol.push({ t, k: 'apagado', v: .7 * din }); continue; } // el rasgueo seco del 2 y el 4
          const cs = [0, 1, 2, 3, 4, 5].filter(s => fg[s] >= 0 && s < sMel && !(mv?.mot && sm === undefined && s < 2 && !bajo) && (dir > 0 ? s > (bajo ? ib : ib + (w < .7 ? 1 : 0)) : s >= 2)); if (!cs.length) continue;
          const v = (.36 + .4 * w) * (motivo.has(b) ? Math.max(.8, din) : din) * (mv && !mv.mot ? .72 : 1) * (dir < 0 ? .85 : 1); for (const s of cs) pon(t, s, fg[s], v, 'r', { br: dir, ...(nueva && u === 0 ? { rg: 1 } : {}) });
        } else {
          const l = den.filter(s => s < sMel); if (!l.length || bajo && sm !== undefined) continue; if (bajo && l.length > 1 && !mv) { pon(t, l.at(-1), fg[l.at(-1)], .5 * din, 'a', {}); continue; } if (bajo) continue;
          const r = [0, 1, 2, 1, 2, 1][vuelta++ % 6]; pon(t, l[r % l.length], fg[l[r % l.length]], (.42 + .14 * w) * din, 'a', {}); if (!mv && u % 960 === 0 && l.length > 1) pon(t, l.at(-1), fg[l.at(-1)], .5 * din, 'a', {});
        }
      }
      if (ultimo && q === 0) { for (const s of [0, 1, 2, 3, 4, 5]) if (fg[s] >= 0 && !oc.has(a0)) pon(a0, s, fg[s], .8, 'r', { br: 1, rg: 1, fin: 1 }); }
    }
    if (facil || ultimo) continue;
    if (e > .15) { for (const u of caja) gol.push({ t: t0 + u, k: 'caja', v: .62 * din }); if (!fuerte) for (const u of mas) gol.push({ t: t0 + u, k: 'mástil', v: .5 * din }); }
    if (cierre && e > .3) { gol.push({ t: t0 + L - 480, k: 'caja', v: .55 }, { t: t0 + L - 240, k: 'tapa', v: .6 }); } // redoble que anuncia la parte que viene
  }
  // sin repetidos; cada cuerda suena hasta que se vuelve a tocar o cambia el acorde
  const v = new Map(); for (const n of out) { const q = n.t + '/' + n.s, o = v.get(q); if (!o || n.voz === 'm' || o.voz !== 'm' && n.voz === 'b') v.set(q, n); }
  let l = [...v.values()].sort((a, b) => a.t - b.t || a.s - b.s); const cam = [...ac.map(a => a.t), fin], ult = [];
  for (let i = l.length - 1; i >= 0; i--) { const n = l[i], sig = ult[n.s] ?? fin + 1920, k = cam.find(t => t > n.t + 10) ?? fin; n.d = Math.max(110, Math.min(sig - n.t, n.voz === 'm' || !n.f ? k + 240 - n.t : k - n.t, 3840)); if (n.fin) n.d = 3840; ult[n.s] = n.t; }
  // regla de no quedarse callada: si queda un hueco de más de un pulso, se llena con el acorde
  const ev = [...new Set(l.map(n => n.t).concat(gol.map(g => g.t)))].sort((a, b) => a - b), ex = []; for (let i = 0; i < ev.length - 1; i++) for (let t = ev[i] + 960; t < ev[i + 1] - 200; t += 960) { const a = en(t), fg = figura({ r: (a.r - capo + 12) % 12, c: a.c }); for (const s of [2, 3, 4]) if (fg[s] >= 0) ex.push({ t, d: 900, s, f: fg[s], m: af[s] + fg[s], v: .45, voz: 'a' }); }
  l = l.concat(ex).sort((a, b) => a.t - b.t || a.s - b.s);
  const gs = new Map(); for (const g of gol) if (!gs.has(g.t) || g.k === 'apagado') gs.set(g.t, g);
  return { nombre: facil ? 'Fácil' : 'Fingerstyle', prog: 24, notas: l, golpes: [...gs.values()].sort((a, b) => a.t - b.t), af, afD: af, capo, arreglo: true, usa: c.pistas };
}
