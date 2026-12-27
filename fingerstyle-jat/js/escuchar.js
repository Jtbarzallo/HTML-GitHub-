import { solo, esSolo, rumba } from './solo.js';
// De lo que se oye a la canción escrita: pulso, notas, melodía de la voz, acordes, golpes y silencios.
export const SR = 22050; const FPS = SR / 256, med = v => [...v].sort((a, b) => a - b)[v.length >> 1];
const PC = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const T = f => f / FPS;

function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += l) { let r = 1, q = 0; for (let u = i; u < i + l / 2; u++) { const v = u + l / 2, x = re[v] * r - im[v] * q, y = re[v] * q + im[v] * r; re[v] = re[u] - x; im[v] = im[u] - y; re[u] += x; im[u] += y; const t = r * wr - q * wi; q = r * wi + q * wr; r = t; } } } }
export function flujo(x, ba) { // cuánto «ataca» el sonido en cada cuadro, por bandas
  const nn = 1024, n = Math.max(0, (x.length - nn) / 256 | 0), o = ba.map(() => new Float64Array(n)), an = new Float64Array(24), re = new Float64Array(nn), im = new Float64Array(nn), ve = Float64Array.from({ length: nn }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / nn)), co = Array.from({ length: 25 }, (_, i) => (nn / 2) ** (i / 24) | 0);
  for (let f = 0; f < n; f++) { for (let i = 0; i < nn; i++) { re[i] = x[f * 256 + i] * ve[i]; im[i] = 0; } fft(re, im); for (let b = 0; b < 24; b++) { let e = 0; for (let i = co[b]; i < Math.max(co[b] + 1, co[b + 1]); i++) e += re[i] * re[i] + im[i] * im[i]; const l = Math.log(1e-3 + e), d = f ? Math.max(0, l - an[b]) : 0; ba.forEach(([p, q], k) => { if (b >= p && b < q) o[k][f] += d; }); an[b] = l; } }
  return o;
}
export function pulso(x) { // los tiempos de la canción, en segundos
  const [on] = flujo(x, [[0, 24]]), n = on.length, tot = x.length / SR, par = p => Array.from({ length: (tot / p | 0) + 3 }, (_, i) => i * p);
  const m = on.reduce((a, b) => a + b, 0) / (n || 1), de = Math.sqrt(on.reduce((a, b) => a + (b - m) ** 2, 0) / (n || 1)); if (n < 200 || de < 1e-6) return par(.5);
  for (let f = 0; f < n; f++) on[f] = (on[f] - m) / de;
  const ac = new Float64Array(200); for (let t = 20; t < 200; t++) { let s = 0; for (let f = t; f < n; f++) s += on[f] * on[f - t]; ac[t] = s / (n - t); }
  let per = 26, mv = -1e9; for (let t = 26; t < 95; t++) { const v = (ac[t] + .5 * ac[2 * t] + .25 * Math.max(ac[2 * t - 1], ac[2 * t + 1])) * Math.exp(-.5 * (Math.log2(60 * FPS / t / 100) / .75) ** 2); if (v > mv) { mv = v; per = t; } }
  const pt = new Float64Array(n), dv = new Int32Array(n); for (let f = 0; f < n; f++) { let mm = 0, k = -1; for (let g = Math.max(0, f - 2 * per); g <= f - (per >> 1); g++) { const q = Math.log((f - g) / per), v = pt[g] - 100 * q * q; if (k < 0 || v > mm) { mm = v; k = g; } } pt[f] = on[f] + (k >= 0 ? Math.max(0, mm) : 0); dv[f] = k >= 0 && mm > 0 ? k : -1; }
  let u = n - 1; for (let f = Math.max(0, n - 2 * per); f < n; f++) if (pt[f] > pt[u]) u = f; const b = []; while (u >= 0) { b.push((u * 256 + 512) / SR); u = dv[u]; } b.reverse(); const c = b.length; if (c < 9) return par(per / FPS);
  const s = b.map((_, i) => { const a = Math.max(0, i - 4), z = Math.min(c - 1, i + 4), k = z - a + 1; let mx = 0, my = 0, xy = 0, xx = 0; for (let j = a; j <= z; j++) { mx += j / k; my += b[j] / k; } for (let j = a; j <= z; j++) { xy += (j - mx) * (b[j] - my); xx += (j - mx) ** 2; } return my + (i - mx) * xy / xx; });
  const p0 = (s[8] - s[0]) / 8, p1 = (s[c - 1] - s[c - 9]) / 8, r = []; for (let i = Math.ceil(s[0] / p0); i > 0; i--) r.push(s[0] - i * p0); r.push(...s); for (let t = s[c - 1] + p1; t < tot + p1; t += p1) r.push(t); return r;
}

export function notas({ F, O, nT }, ot = .5, ft = .3, ml = 8) { // instrumentos que tocan varias notas a la vez
  const una = (ot) => { const pk = []; for (let t = 1; t < nT - 1; t++) for (let k = 0; k < 88; k++) { const v = O[t * 88 + k]; if (v >= ot && v > O[(t - 1) * 88 + k] && v >= O[(t + 1) * 88 + k]) pk.push([t, k, v]); }
    const re = F.slice(), ev = []; for (let q = pk.length - 1; q >= 0; q--) { const [t, k, v] = pk[q]; let i = t + 1, c = 0; while (i < nT - 1 && c < 11) { c = re[i * 88 + k] < ft ? c + 1 : 0; i++; } i -= c; if (i - t <= ml) continue; let a = 0; for (let j = t; j < i; j++) { a += F[j * 88 + k]; re[j * 88 + k] = 0; } ev.push({ s: t, e: i, m: k + 21, a: a / (i - t), o: v }); }
    ev.sort((a, b) => a.s - b.s || a.m - b.m); return ev.filter((x, i) => { for (const d of [-1, 1]) for (let j = i + d; ev[j] && Math.abs(ev[j].s - x.s) <= 5; j += d) { const y = ev[j]; if ([12, 19, 24].includes(x.m - y.m) && x.a < y.a * 1.05 && (x.m - y.m !== 12 || x.a < y.a * .8)) return false; } return true; }); };
  const unir = ev => { const fin = {}, o = []; for (const x of ev) { const z = fin[x.m]; if (z && x.s <= z.e + 12 && x.o < .75) { z.e = Math.max(z.e, x.e); continue; } const y = { ...x }; o.push(y); fin[x.m] = y; } return o; };
  const f = unir(una(ot)), d = unir(una(.3)).filter(x => x.o < ot && x.a >= .5); for (const x of d) if (!f.some(y => y.m === x.m && y.s - 12 <= x.s && x.s <= y.e + 12)) f.push(x);
  return f.sort((a, b) => a.s - b.s || a.m - b.m);
}
export function linea({ F, O, nT }, lo, hi, um = .32, costo = 1.6, repite = () => true) { // una sola voz: el camino más creíble de nota en nota, con silencios
  const K = hi - lo + 1, SI = K, c = new Float32Array(K + 1), at = []; for (let t = 0; t < nT; t++) {
    const p = new Uint8Array(K + 1); let mx = 0; for (let k = 1; k <= K; k++) if (c[k] > c[mx]) mx = k; const sal = c[mx] - costo, base = c[mx];
    for (let k = 0; k <= K; k++) { if (c[k] >= sal) p[k] = k; else { p[k] = mx; c[k] = sal; } c[k] += (k === SI ? um : F[t * 88 + k + lo - 21] - .35 * (k + 12 < K && F[t * 88 + k + 12 + lo - 21] > F[t * 88 + k + lo - 21] ? 1 : 0)) - base; }
    at.push(p);
  }
  let k = c.indexOf(Math.max(...c)); const v = new Int16Array(nT); for (let t = nT - 1; t >= 0; t--) { v[t] = k; k = at[t][k]; }
  const o = []; for (let t = 0, a = 0; t <= nT; t++) { const m = t < nT ? v[t] : -1, m0 = v[a], ata = t < nT && t > a + 9 && m !== SI && O[t * 88 + m + lo - 21] > .5 && O[t * 88 + m + lo - 21] >= O[Math.min(nT - 1, t + 1) * 88 + m + lo - 21] && repite(t); if (m !== m0 || ata) { if (m0 !== SI && t - a >= 6) { let q = 0; for (let j = a; j < t; j++) q += F[j * 88 + m0 + lo - 21]; o.push({ s: a, e: t, m: m0 + lo, a: q / (t - a), o: 1 }); } a = t; } }
  return o;
}
// La altura del canto cuadro por cuadro (método YIN): sirve porque la voz ya viene sola
export function canto(x, { F, O, nT }) {
  const W = 1024, K = 49, LO = 40, FF = new Float32Array(nT * 88), re = new Float64Array(4096), im = new Float64Array(4096), T0 = 24, T1 = 300, alt = new Float32Array(nT), cla = new Float32Array(nT), niv = new Float32Array(nT); let mx = 0;
  for (let t = 0; t < nT; t++) { const a = t * 256 - 512; let e = 0; for (let i = 0; i < W; i++) { const v = x[a + i] || 0; e += v * v; } niv[t] = Math.sqrt(e / W); }
  const ord = [...niv].sort((a, b) => a - b), piso = Math.max(.004, ord[ord.length * .9 | 0] * .09);
  for (let t = 0; t < nT; t++) {
    if (niv[t] < piso) continue; const a = t * 256 - W; re.fill(0); im.fill(0); // correlación por Fourier de un pedazo con el mismo pedazo corrido
    for (let i = 0; i < W + T1; i++) { const v = x[a + i + 256] || 0; re[i] = v; } for (let i = 0; i < W; i++) im[i] = re[i];
    const s2 = new Float64Array(T1 + 1); let e0 = 0, e1 = 0; for (let i = 0; i < W; i++) { e0 += re[i] * re[i]; } e1 = e0; for (let q = 0; q <= T1; q++) { s2[q] = e1; e1 += (re[q + W] || 0) ** 2 - re[q] ** 2; }
    fft(re, im); const pr = new Float64Array(4096), pi = new Float64Array(4096); for (let k = 0; k < 4096; k++) { const j = (4096 - k) & 4095, ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; pr[k] = ar * br + ai * bi; pi[k] = -(ai * br - ar * bi); } fft(pr, pi);
    let ac = 0, bt = 0, bv = 1; const d = new Float64Array(T1 + 1); d[0] = 1; for (let q = 1; q <= T1; q++) { const v = e0 + s2[q] - 2 * pr[q] / 4096; ac += v; d[q] = v * q / (ac || 1); }
    for (let q = T0; q < T1; q++) if (d[q] < .18 && d[q] <= d[q + 1]) { bt = q; bv = d[q]; break; } if (!bt) for (let q = T0; q < T1; q++) if (d[q] < bv && d[q] <= d[q + 1] && d[q] <= d[q - 1]) { bv = d[q]; bt = q; }
    if (!bt || bv > .45) continue; const p = d[bt - 1], q = d[bt], w = d[bt + 1], c = bt + (p - w) / (2 * (p - 2 * q + w) || 1); alt[t] = 69 + 12 * Math.log2(SR / c / 440); cla[t] = 1 - bv;
  }
  // el vibrato sube y baja 5 o 6 veces por segundo: se promedia en una vuelta para no contarlo como notas distintas
  const cru = alt.slice(); for (let t = 0; t < nT; t++) if (cla[t]) { let s = 0, k = 0; for (let j = Math.max(0, t - 7); j <= Math.min(nT - 1, t + 7); j++) if (cla[j] && Math.abs(cru[j] - cru[t]) < 1.3) { s += cru[j]; k++; } alt[t] = s / k; }
  let sx = 0, sy = 0; for (let t = 0; t < nT; t++) if (cla[t] > .8) { sx += Math.cos(2 * Math.PI * alt[t]); sy += Math.sin(2 * Math.PI * alt[t]); } const des = Math.atan2(sy, sx) / 2 / Math.PI; // si la grabación está un poco más alta o baja que el La 440
  for (let t = 0; t < nT; t++) { if (!cla[t]) continue; for (let k = 0; k < K; k++) { const z = alt[t] - des - k - LO; if (Math.abs(z) < 1.6) FF[t * 88 + k + LO - 21] = cla[t] * Math.exp(-z * z / .5); } for (let k = 0; k < K; k++) FF[t * 88 + k + LO - 21] = .8 * FF[t * 88 + k + LO - 21] + .3 * F[t * 88 + k + LO - 21]; }
  // una sílaba nueva en la misma nota se nota porque la voz baja un instante
  const silaba = t => { let mi = 9, ma = 0; for (let j = Math.max(0, t - 8); j <= t; j++) mi = Math.min(mi, niv[j]); for (let j = t; j < Math.min(nT, t + 10); j++) ma = Math.max(ma, niv[j]); return mi < ma * .5; };
  return linea({ F: FF, O, nT }, LO + 3, LO + K - 5, .3, 2.6, silaba);
}
function acordes({ F, nT }, b) { // el camino de acordes más creíble; de paso, el compás y dónde está el «uno»
  const m = b.length - 1, h = [], g = [], hay = [], TI = [[0, 4, 7], [0, 3, 7], [0, 4, 7, 10], [0, 3, 7, 10], [0, 4, 7, 11]], NA = 60;
  for (let i = 0; i < m; i++) { const x = new Float64Array(12), y = new Float64Array(12), a = Math.max(0, Math.round(b[i] * FPS)), z = Math.min(nT, Math.round(b[i + 1] * FPS)), l = Math.max(1, z - a); for (let f = a; f < z; f++) for (let k = 7; k < 76; k++) { const v = F[f * 88 + k]; if (v <= .3) continue; const q = (k + 21) % 12; if (k >= 12) x[q] += v / l; if (k < 28) y[q] += v * (f - a < l * .5 ? 2 : 1) / l; } h.push(x); g.push(y); hay.push(x.reduce((p, q) => p + q, 0)); }
  const V = [], W = []; for (let i = 0; i < m; i++) { const sh = hay[i] + .15, sg = g[i].reduce((p, q) => p + q, 0) + .1, v = new Float64Array(NA), w = new Float64Array(NA); for (let a = 0; a < NA; a++) { const r = a % 12, c = a / 12 | 0, n = TI[c], x = j => h[i][(r + j) % 12]; v[a] = (x(0) + x(n[1]) + .8 * x(7) - .35 * x(n[1] === 4 ? 3 : 4) + (c > 1 ? .75 * x(n[3]) - .04 * sh : 0)) / sh - (c > 1 ? .1 : 0); w[a] = (1.1 * g[i][r] + .1 * g[i][(r + 7) % 12]) / sg; } V.push(v); W.push(w); }
  let mej = -1e18, R = null; for (const met of [4, 3]) for (let f = 0; f < met; f++) {
    const p = [], baja = 1 + 1.5 / met; let x = new Float64Array(NA); for (let i = 0; i < m; i++) { const q = (i - f + met) % met, c = q === 0 ? .3 : q * 2 === met ? .8 : 1.6; let j = 0; for (let a = 1; a < NA; a++) if (x[a] > x[j]) j = a; const s = x[j] - (i ? c : 0), y = new Float64Array(NA), z = new Uint8Array(NA); for (let a = 0; a < NA; a++) { if (x[a] >= s) { z[a] = a; y[a] = x[a]; } else { z[a] = j; y[a] = s; } y[a] += V[i][a] + W[i][a] * (q ? 1 : 2.5) / baja; } p.push(z); x = y; }
    let k = x.indexOf(Math.max(...x)); const s = x[k] * (met === 4 ? 1.012 : 1); if (s > mej) { mej = s; const ac = new Array(m); for (let i = m - 1; i >= 0; i--) { ac[i] = k; k = p[i][k]; } R = { met, f, ac }; }
  }
  const pi = .25 * med(hay); return { ...R, hay: hay.map(x => x > pi) };
}

// Pasa una pista por Basic Pitch: qué suena (F) y qué empieza (O), 88 teclas por cuadro
export async function cuadros(s, ort, a) {
  const M = 43844, SOL = 7680, MP = M - SOL, nT = a.length / 256 | 0, F = new Float32Array(nT * 88), O = new Float32Array(nT * 88), e = s.inputNames[0], so = s.outputNames.find(x => x.endsWith(':1')), ao = s.outputNames.find(x => x.endsWith(':2'));
  for (let i = 0; Math.round(i / 256) < nT; i += MP) { // cada ventana avanza 141,27 cuadros: se coloca por su tiempo real, para que no se vaya corriendo
    const c = Math.round(i / 256), w = new Float32Array(M), k = i - SOL / 2; let hay = 0; for (let j = 0; j < M; j++) { const v = a[k + j] || 0; w[j] = v; if (v > .004 || v < -.004) hay = 1; }
    const u = Math.min(142, nT - c); if (!hay) continue;
    const r = await s.run({ [e]: new ort.Tensor('float32', w, [1, M, 1]) }, [so, ao]); F.set(r[so].data.subarray(15 * 88, (15 + u) * 88), c * 88); O.set(r[ao].data.subarray(15 * 88, (15 + u) * 88), c * 88);
  }
  return { F, O, nT };
}
// H0: notas que ya escuchó la aplicación de Android ({ solo, cu(nombre) })
export async function oir(P, s, ort, decir = () => { }, H0) {
  const cu = (k, a) => H0 ? H0.cu(k) : cuadros(s, ort, a);
  decir(0, 'Buscando el ritmo'); const n = P.voz.length, mez = new Float32Array(n), arm = new Float32Array(n), niv = {}; let mx = 0;
  for (const k in P) { if (k === "compas") continue; let e = 0; for (const v of P[k]) e += v * v; niv[k] = Math.sqrt(e / n); }
  for (let i = 0; i < n; i++) { arm[i] = P.bajo[i] + P.piano[i] + 1.6 * P.guitarra[i] + .7 * P.otros[i]; mez[i] = P.bateria[i] + arm[i]; mx = Math.max(mx, Math.abs(arm[i])); }
  if (mx > 1e-3) for (let i = 0; i < n; i++) arm[i] *= .7 / mx;
  if (H0 ? H0.solo : esSolo(niv)) { decir(.1, 'Es una guitarra sola: copio lo que toca'); const x = new Float32Array(n); let m = 0; for (const k in P) if (k !== 'bateria' && k !== 'compas') for (let i = 0; i < n; i++) x[i] += P[k][i]; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= .8 / (m || 1); const h = await cu('solo', x); decir(.9, 'Armando la tablatura'); return solo(P, h, niv); }
  let b = P.compas || pulso(mez); const H = {}; let q = 0; for (const l of ['voz', 'bajo', 'guitarra', 'piano', 'otros']) { decir(.1 + .14 * q++, 'Escuchando las notas: ' + l); H[l] = await cu(l, P[l]); }
  decir(.8, 'Escuchando los acordes'); H.arm = await cu('arm', arm); decir(.97, 'Armando la guitarra'); if (!P.compas) b = rumba(arm, P, H, b) || b; return armar(H, P, b, niv);
}

export function armar(H, P, b, niv) {
  const A = acordes(H.arm, b), { met, f } = A, nb = b.length - 1, ini = f ? f - met : 0; // el primer compás puede venir incompleto
  const ap = i => (i - ini) * 960, tk = s => { let a = 0, z = nb; while (a < z - 1) { const k = a + z >> 1; b[k] <= s ? a = k : z = k; } return ap(a) + (s - b[a]) / (b[a + 1] - b[a]) * 960; };
  // cada negra se acomoda a semicorcheas o a tresillos, lo que mejor calce con lo que se tocó
  const todo = [...notas(H.guitarra), ...notas(H.piano)], pos = Array.from({ length: nb + 9 }, () => []); for (const n of todo) { const t = tk(T(n.s)); if (t >= 0) pos[Math.min(nb + 8, t / 960 | 0)]?.push(t % 960); }
  const err = (v, g) => v.reduce((a, x) => a + Math.abs(x - Math.round(x / g) * g), 0), t3 = pos.filter(v => v.length > 2 && err(v, 320) < err(v, 240) * .6).length > pos.filter(v => v.length > 2).length * .45, G = t3 ? 320 : 240;
  const cua = (l, min = 0) => { const o = []; for (const n of l) { const t = Math.max(0, Math.round(tk(T(n.s)) / G) * G), e = tk(T(n.e)); if (e - t < min) continue; o.push({ t, d: Math.max(G * .9, e - t), m: n.m, v: Math.min(1, .35 + n.a * .6) }); } const u = new Map(); for (const n of o) { const k = n.t + '/' + n.m, z = u.get(k); if (!z || z.d < n.d) u.set(k, n); } return [...u.values()].sort((a, b) => a.t - b.t || a.m - b.m); };
  const mono = l => { const o = []; for (const n of l) { const u = o.at(-1); if (u && u.t === n.t) { if (n.d > u.d) o[o.length - 1] = n; } else o.push(n); } o.forEach((n, i) => { if (o[i + 1]) n.d = Math.min(n.d, o[i + 1].t - n.t); }); return o; };
  // adornos muy cortos pegados a la nota principal se le suman
  const limpiar = l => { for (let i = 0; i < l.length; i++) { const a = l[i - 1], n = l[i], z = l[i + 1], jun = z && z.t - n.t - n.d < G; if (a && z && Math.abs(n.m - a.m) >= 10 && Math.abs(n.m - z.m) >= 10 && Math.abs(a.m - z.m) < 8 && z.t - a.t < 3840) n.m += n.m > a.m ? -12 : 12; // salto de octava suelto: error de oído
      if (n.d <= G && jun && z.t - n.t <= G && z.m - n.m > 0 && z.m - n.m < 4 && z.d > G) l.splice(i--, 1); } // la voz sube a la nota desde abajo: es una sola
    for (let i = 1; i < l.length; i++) { const a = l[i - 1], n = l[i], z = l[i + 1]; if (n.d <= G && Math.abs(n.m - a.m) <= 2 && a.t + a.d >= n.t - 10 && z && z.t - n.t <= G && (z.m === a.m || Math.abs(z.m - n.m) === 1 && Math.abs(a.m - n.m) === 1)) { a.d = n.t + n.d - a.t; l.splice(i--, 1); } } return l; };
  const mayor = Math.max(...Object.values(niv)), hayP = k => niv[k] > mayor * .035 && niv[k] > .002;
  const voz = hayP('voz') ? limpiar(mono(cua(canto(P.voz, H.voz), G * .4))) : [], bajo = hayP('bajo') ? mono(cua(linea(H.bajo, 28, 60, .28), G * .5)) : [], gui = hayP('guitarra') ? cua(notas(H.guitarra)) : [], pia = hayP('piano') ? cua(notas(H.piano)) : [], otr = hayP('otros') ? cua(notas(H.otros)) : [];
  const fin = ap(nb), bars = []; for (let t = 0; t < fin; t += met * 960) bars.push({ t, len: met * 960, num: met, den: 4 }); const L = met * 960, fT = bars.at(-1).t + L;
  const ac = []; A.ac.forEach((a, i) => { if (!A.hay[i]) return; const n = PC[a % 12] + ['', 'm', '7', 'm7', 'maj7'][a / 12 | 0]; if (ac.at(-1)?.n !== n) ac.push({ t: ap(i), n }); }); if (ac[0]) ac[0].t = 0;
  // Donde la voz calla, la melodía la lleva el instrumento que más canta en ese momento (violín, trompeta, piano o guitarra)
  const mel = voz.slice(), cor = [['otros', otr], ['piano', pia], ['guitarra', gui]].filter(([, l]) => l.length).map(([k, l]) => { const s = mono(cua(linea(H[k], 55, 88, .34), G * .7)); s.fuerza = k === 'otros' ? 1.3 : 1; return s; }); for (let i = 0; i < bars.length; i++) { const t0 = bars[i].t, t1 = t0 + L, v = voz.reduce((a, n) => a + Math.max(0, Math.min(t1, n.t + n.d) - Math.max(t0, n.t)), 0); if (v > L * .18) continue;
    let mj = null, mx = 0; for (const l of cor) { const w = l.filter(n => n.t >= t0 && n.t < t1), x = w.reduce((a, n) => a + n.v * Math.min(960, n.d), 0) * l.fuerza; if (x > mx) { mx = x; mj = w; } }
    if (mj) for (const n of mj) if (!voz.some(q => q.t <= n.t && q.t + q.d > n.t || q.t >= n.t && q.t < n.t + G)) mel.push({ ...n, d: Math.min(n.d, t1 - n.t), inst: 1 }); }
  mel.sort((a, b) => a.t - b.t);
  // una nota corta fuera de la escala y del acorde casi siempre es un roce al pasar: va a la vecina
  const pc = new Float64Array(12); for (const l of [gui, pia, bajo, voz]) for (const n of l) pc[n.m % 12] += n.d; let es = [], eb = -1; for (let q = 0; q < 12; q++) { const z = [0, 2, 4, 5, 7, 9, 11].map(i => (i + q) % 12), x = z.reduce((a, i) => a + pc[i], 0); if (x > eb) { eb = x; es = z; } }
  for (const n of mel) if (n.d <= 480 && !es.includes(n.m % 12)) { let a; for (const z of ac) if (z.t <= n.t) a = z; const ra = a ? PC.indexOf(/^[A-G][#b]?/.exec(a.n)[0]) : 0, ter = (ra + (/^[A-G][#b]?m(?!aj)/.test(a?.n || '') ? 3 : 4)) % 12; if (n.m % 12 !== ter) n.m += es.includes((n.m + 11) % 12) ? -1 : 1; }
  // Batería: bombo y caja, que en la guitarra son golpes en la tapa
  const bat = []; if (hayP('bateria')) { const Q = flujo(P.bateria, [[0, 11], [14, 19], [20, 24]]), um = Q.map(q => { const s = [...q].filter(x => x > .3).sort((a, b) => a - b); return Math.max(1.5, s[s.length * .8 | 0] || 9); }); [36, 38, 42].forEach((m, k) => { const q = Q[k]; let u = -9; for (let i = 2; i < q.length - 2; i++) if (q[i] > um[k] * (k === 2 ? 1 : 1.15) && q[i] >= q[i - 1] && q[i] > q[i + 1] && i - u > 6) { u = i; const t = Math.round(tk((i * 256 + 512) / SR) / G) * G; if (t >= 0 && t < fT && !bat.some(z => z.t === t && z.m === m)) bat.push({ t, d: 120, m, v: .8 }); } }); bat.sort((a, b) => a.t - b.t); }
  // Con qué ritmo acompaña la canción: los lugares del compás donde casi siempre se toca
  const pasos = L / G, pat = l => { const c = new Float32Array(pasos), us = new Set(); for (const n of l) us.add(n.t); const bs = new Set([...us].map(t => t / L | 0)); for (const t of us) c[Math.round(t % L / G) % pasos]++; return bs.size < 4 ? null : [...c.keys()].filter(i => c[i] >= bs.size * .38); };
  const ritmo = [pat(gui), pat(pia), pat(otr)].filter(p => p && p.length > 2)[0]?.map(i => i * G) || null;
  const N = (nombre, prog, notas) => ({ nombre, prog, bateria: false, notas, golpes: [], af: null, capo: 0 }), dentro = l => l.filter(n => n.t < fT);
  const pistas = [N('Voz y melodía', 53, dentro(mel)), N('Guitarra de la grabación', 25, dentro(gui)), N('Piano', 0, dentro(pia)), N('Bajo', 33, dentro(bajo)), N('Violines, trompetas y otros', 48, dentro(otr)), { ...N('Batería', 0, dentro(bat)), bateria: true }].filter(p => p.notas.length > 3);
    // los compases vacíos del comienzo se quitan
  let z = 0; const cuan = t => pistas.reduce((a, p) => a + p.notas.filter(n => n.t >= t && n.t < t + L).length, 0); while (z < L * 8 && cuan(z) < 5) z += L; for (const p of pistas) p.notas = p.notas.filter(n => n.t >= z); let quit = 0;
  if (z > 0) { quit = z; for (const p of pistas) for (const n of p.notas) n.t -= z; bars.splice(0, z / L); for (const x of bars) x.t -= z; const u = ac.filter(a => a.t <= z).at(-1); ac.splice(0, ac.length, ...(u ? [{ ...u, t: 0 }] : []), ...ac.filter(a => a.t > z).map(a => ({ ...a, t: a.t - z }))); }
  const i0 = Math.max(0, quit / 960 + ini), tempos = []; for (let i = i0; i < nb; i++) tempos.push({ t: ap(i) - quit, bpm: 60 / (b[i + 1] - b[i]) }); if (tempos[0].t > 0) tempos.unshift({ t: 0, bpm: tempos[0].bpm });
  // cuánto golpea la mano del guitarrista en cada semicorchea, y qué tan fuerte va cada compás: de ahí sale el rasgueo y la fuerza de la versión
  const s0 = b[i0] - (ap(i0) - quit) / 960 * (b[i0 + 1] - b[i0]), sg = t => { const i = Math.max(0, Math.min(nb - 1, (t + quit) / 960 + ini | 0)); return b[i] + ((t + quit) / 960 + ini - i) * (b[i + 1] - b[i]); }, mano = new Float32Array(P.guitarra.length), conG = hayP('guitarra'); for (let i = 0; i < mano.length; i++) mano[i] = conG ? P.guitarra[i] : P.piano[i] + P.otros[i]; const [oG] = flujo(mano, [[0, 24]]), mano16 = [], vol = [];
  for (const z of bars) { for (let u = 0; u < L; u += G) { const f = Math.round((sg(z.t + u) * SR - 512) / 256); let m = 0; for (let j = -3; j <= 3; j++) m = Math.max(m, oG[f + j] || 0); mano16.push(+m.toFixed(2)); } const a = Math.max(0, sg(z.t) * SR | 0), y = Math.min(mano.length, sg(z.t + L) * SR | 0); let e = 0; for (let i = a; i < y; i += 3) e += (P.bajo[i] + P.piano[i] + P.guitarra[i] + P.otros[i] + P.bateria[i]) ** 2; let g = 0; for (let i = a; i < y; i += 3) g += mano[i] ** 2; vol.push([+Math.sqrt(3 * e / (y - a || 1)).toFixed(4), +Math.sqrt(3 * g / (y - a || 1)).toFixed(4)]); }
  return { mano16, vol, titulo: '', artista: '', bars, tempos, letra: [], acordes: ac, pistas, ritmo, oido: { ini: s0, G, niv, voz: voz.length } };
}
