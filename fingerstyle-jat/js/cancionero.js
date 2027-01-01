// Canciones de dominio público para guitarra: la melodía encima del rasgueo, y las escalas con su tablatura.
const AF = [40, 45, 50, 55, 59, 64], N = 960, LT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const FG = { C: 'x32010', D: 'xx0232', E: '022100', G: '320003', A: 'x02220', F: '133211', Am: 'x02210', Dm: 'xx0231', Em: '022000', Bm: 'x24432', 'F#m': '244222', B7: 'x21202', D7: 'xx0212', G7: '320001', C7: 'x32310', E7: '020100', A7: 'x02020', 'F#dim': 'xx4545' };
const midi = w => { const m = /^([A-G])(#?)(\d)$/.exec(w); return LT[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1); };
// [id, título, detalle, pulsos por minuto, tiempos por compás, arranque, melodía (nota/tiempos), acordes (acorde/tiempos), escala]
export const LIBRES = [
  ['estrellita', 'Estrellita, ¿dónde estás?', 'Tradicional · muy fácil', 92, 4, 0, 'C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2 G4 G4 F4 F4 E4 E4 D4/2 G4 G4 F4 F4 E4 E4 D4/2 C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2', 'C/4 F/2 C/2 F/2 C/2 G/2 C/2 C/2 F/2 C/2 G/2 C/2 F/2 C/2 G/2 C/4 F/2 C/2 F/2 C/2 G/2 C/2', 'do'],
  ['himno', 'Himno a la alegría', 'Beethoven · muy fácil', 96, 4, 0, 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4/1.5 D4/.5 D4/2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/.5 C4/2', 'C/4 G/4 C/4 G/4 C/4 G/4 C/4 G/2 C/2', 'do'],
  ['cumple', 'Cumpleaños feliz', 'Hermanas Hill · fácil', 92, 3, 1, 'G3/.75 G3/.25 A3 G3 C4 B3/2 G3/.75 G3/.25 A3 G3 D4 C4/2 G3/.75 G3/.25 G4 E4 C4 B3 A3 F4/.75 F4/.25 E4 C4 D4 C4/2', 'C/3 G/3 G/3 C/3 C/3 F/3 C/2 G/1 C/2', 'do'],
  ['noche', 'Noche de paz', 'Gruber · fácil', 92, 3, 0, 'D4/1.5 E4/.5 D4 B3/3 D4/1.5 E4/.5 D4 B3/3 A4/2 A4 F#4/3 G4/2 G4 D4/3 E4/2 E4 G4/1.5 F#4/.5 E4 D4/1.5 E4/.5 D4 B3/3 E4/2 E4 G4/1.5 F#4/.5 E4 D4/1.5 E4/.5 D4 B3/3 A4/2 A4 C5/1.5 A4/.5 F#4 G4/3 B4/3 G4 D4 B3 D4/1.5 C4/.5 A3 G3/3 G3/3', 'G/12 D/6 G/6 C/6 G/6 C/6 G/6 D/6 G/6 G/3 D/3 G/6', 'sol'],
  ['jingle', 'Cascabeles (Jingle Bells)', 'Pierpont · fácil', 126, 4, 0, 'B3 B3 B3/2 B3 B3 B3/2 B3 D4 G3/1.5 A3/.5 B3/4 C4 C4 C4/1.5 C4/.5 C4 B3 B3 B3/.5 B3/.5 B3 A3 A3 B3 A3/2 D4/2 B3 B3 B3/2 B3 B3 B3/2 B3 D4 G3/1.5 A3/.5 B3/4 C4 C4 C4/1.5 C4/.5 C4 B3 B3 B3/.5 B3/.5 D4 D4 C4 A3 G3/4', 'G/16 C/4 G/4 A7/4 D/4 G/16 C/4 G/4 D/4 G/4', 'sol'],
  ['canon', 'Canon', 'Pachelbel · medio', 92, 4, 0, 'F#4/2 E4/2 D4/2 C#4/2 B3/2 A3/2 B3/2 C#4/2 D4/2 C#4/2 B3/2 A3/2 G3/2 F#3/2 G3/2 E3/2 D4/4', 'D/2 A/2 Bm/2 F#m/2 G/2 D/2 G/2 A/2 D/2 A/2 Bm/2 F#m/2 G/2 D/2 G/2 A/2 D/4', 're'],
  ['pasacalle', 'Pasacalle (Passacaglia)', 'Händel · medio', 84, 4, 0, ['E4 G4 B4 G4', 'E4 A4 C5 A4', 'D4 F#4 A4 F#4', 'D4 G4 B4 G4', 'C4 E4 G4 E4', 'C4 F#4 A4 F#4', 'B3 D#4 F#4 D#4', 'B3 E4 G4 E4'].map(x => x.split(' ').map(y => y + '/.5').join(' ')).join(' ') + ' E4/4', 'Em/2 Am/2 D/2 G/2 C/2 F#dim/2 B7/2 Em/2 Em/4', 'mim'],
];
const lee = x => x.split(' ').map(w => { const [a, d] = w.split('/'); return [a, +(d || 1)]; });
const armar = (titulo, artista, bpm, num, bars, n, acordes) => ({ titulo, artista, bars, tempos: [{ t: 0, bpm }], acordes, letra: [], pistas: [{ nombre: 'Guitarra', prog: 24, notas: n.sort((a, b) => a.t - b.t || a.s - b.s), golpes: [], af: AF, capo: 0 }] });
const alcanza = l => { const f = l.filter(x => x > 0); return !f.length || Math.max(...f) - Math.min(...f) <= 4; };
const pon = (t, d, s, f, x) => ({ t: Math.round(t), d: Math.round(d), s, f, m: AF[s] + f, v: .7, ...x });
/** modo: 'todo' (melodía con rasgueo) o 'canto' (solo el rasgueo, para cantar encima) */
export function hacer(k, modo = 'todo') {
  const [, titulo, det, bpm, num, ar, mel, aco] = k, n = [], ac = [], bars = [], M = []; let t = 0;
  for (const [a, d] of lee(mel)) { M.push({ t: t * N, d: d * N, m: midi(a) }); t += d; } const fin = t;
  for (let b = ar ? ar - num : 0; b < fin; b += num) bars.push({ t: (b + (ar ? num - ar : 0)) * N, len: num * N, num, den: 4 });
  const c0 = ar ? (num - ar) * N : 0; M.forEach(x => x.t += c0); t = ar;
  const figuras = [];
  for (const [a, d] of lee(aco)) { figuras.push({ a, t: t * N + c0, e: (t + d) * N + c0 }); ac.push({ t: t * N + c0, n: a }); t += d; }
  const fig = a => [...FG[a]].map(x => x === 'x' ? -1 : +x);
  const pos = (m, F) => { let mj = null; for (let s = 1; s < 6; s++) { const f = m - AF[s]; if (f < 0 || f > 9) continue; const c = (F[s] === f ? -3 : 0) + Math.max(0, f - 3) * 2 + (5 - s) * .3; if (!mj || c < mj.c) mj = { s, f, c }; } return mj; };
  if (modo === 'todo') for (const x of M) { const F = fig(figuras.findLast(q => q.t <= x.t + 1)?.a || figuras[0].a), p = pos(x.m, F); x.p = p; n.push(pon(x.t, x.d, p.s, p.f, { v: .95, voz: 'm' })); }
  for (const g of figuras) {
    const F = fig(g.a), bajo = F.findIndex(f => f >= 0);
    for (let u = g.t, i = 0; u < g.e - 1; u += N, i++) {
      const rel = Math.round((u - c0) / N + (ar ? num - ar : 0)) % num, fu = rel === 0, sobre = M.find(x => Math.abs(x.t - u) < 2), su = M.findLast(x => x.t <= u + 1 && x.t + x.d > u + 1);
      if (modo === 'canto') { // bajo y rasgueo: ↓ ↓↑ ↑↓↑ en cuatro; ↓ ↓↑ ↓↑ en tres
        const todas = F.flatMap((f, s) => f >= 0 ? [[s, f]] : []); todas.forEach(([s, f]) => n.push(pon(u, N / 2 - 10, s, f, { br: 1, v: fu ? .85 : .66 })));
        if (rel !== 0) todas.filter(([s]) => s > 1).forEach(([s, f]) => n.push(pon(u + N / 2, N / 2 - 10, s, f, { br: -1, v: .5 }))); continue;
      }
      const tope = su?.p ? su.p.s : 6, libres = F.flatMap((f, s) => f >= 0 && s < tope ? [[s, f]] : []);
      if (fu || i === 0) { if (bajo < tope) n.push(pon(u, Math.min(num, (g.e - u) / N) * N * .95, bajo, F[bajo], { v: .8, voz: 'b' })); }
      else if (!sobre && libres.length >= 3) libres.slice(-4).forEach(([s, f]) => n.push(pon(u, N * .9, s, f, { br: 1, v: .5, voz: 'r' }))); // la melodía está quieta: cabe un rasgueo
      else if (sobre && rel % 2 && libres.length >= 2 && alcanza([...libres.slice(-3).map(x => x[1]), sobre.p.f])) { libres.slice(-3).forEach(([s, f]) => n.push(pon(u, N * .9, s, f, { br: 1, v: .55, voz: 'r' }))); const q = n.find(z => z.voz === 'm' && z.t === Math.round(u)); if (q) q.br = 1; } // rasgueo que termina en la melodía
      else if (libres.length) { const [s, f] = libres.at(-1); n.push(pon(u, N * .8, s, f, { v: .45, voz: 'a' })); }
    }
  }
  for (let i = n.length; i--;) if (n[i].voz !== 'm' && n[i].voz !== 'b' && !n[i].br) { const ju = n.filter(z => z.t === n[i].t).map(z => z.f); if (!alcanza(ju)) n.splice(i, 1); }
  return armar(modo === 'canto' ? titulo + ' (para cantar)' : titulo, det, bpm, num, bars, n, ac);
}
// —— Escalas, en las primeras cuerdas y trastes ——
const MAY = [0, 2, 4, 5, 7, 9, 11, 12], MEN = [0, 2, 3, 5, 7, 8, 10, 12], PEN = [0, 3, 5, 7, 10, 12];
export const ESCALAS = [['do', 'Do mayor', 48, MAY], ['sol', 'Sol mayor', 43, MAY], ['re', 'Re mayor', 50, MAY], ['la', 'La mayor', 45, MAY], ['mi', 'Mi mayor', 40, MAY], ['fa', 'Fa mayor', 41, MAY], ['lam', 'La menor', 45, MEN], ['mim', 'Mi menor', 40, MEN], ['rem', 'Re menor', 50, MEN], ['pen', 'Pentatónica de La menor', 45, PEN], ['penm', 'Pentatónica de Mi menor', 40, PEN],
  ['si', 'Si mayor', 47, MAY], ['sib', 'Si♭ mayor', 46, MAY], ['mib', 'Mi♭ mayor', 51, MAY], ['lab', 'La♭ mayor', 44, MAY], ['reb', 'Re♭ mayor', 49, MAY], ['fas', 'Fa♯ mayor', 42, MAY], ['sim', 'Si menor', 47, MEN], ['fasm', 'Fa♯ menor', 42, MEN], ['dosm', 'Do♯ menor', 49, MEN], ['solsm', 'Sol♯ menor', 44, MEN], ['solm', 'Sol menor', 43, MEN], ['dom', 'Do menor', 48, MEN], ['fam', 'Fa menor', 41, MEN], ['sibm', 'Si♭ menor', 46, MEN], ['mibm', 'Mi♭ menor', 51, MEN]];
export const enBrazo = m => { let s = 5; while (s && m < AF[s]) s--; if (s < 5 && m - AF[s] > 4) s++; return { s, f: m - AF[s] }; };
export function escala(k) {
  const oct = k[2] + 24 <= 72 ? 2 : 1, sube = []; for (let o = 0; o < oct; o++) k[3].slice(o ? 1 : 0).forEach(x => sube.push(k[2] + x + 12 * o));
  const v = [...sube, ...sube.slice(0, -1).reverse()], n = [], bars = [], L = v.length + 1; v.forEach((m, i) => { const p = enBrazo(m); n.push(pon(i * N, i === v.length - 1 ? 1.8 * N : N * .95, p.s, p.f, { voz: 'm', v: .85, de: i % 2 + 1 })); });
  for (let b = 0; b < L; b += 4) bars.push({ t: b * N, len: 4 * N, num: 4, den: 4 }); const c = armar('Escala de ' + k[1], 'Una nota después de otra', 80, 4, bars, n, []); return c;
}
export const RASGUEOS = [['balada', 'Balada', '↓ ↓↑ ↑↓↑ · la mayoría de las canciones', 4, [[0, 1], [2, 1], [3, -1], [5, -1], [6, 1], [7, -1]], 84], ['vals', 'Vals', '↓ ↓↑ ↓↑ · tres tiempos', 3, [[0, 1], [2, 1], [3, -1], [4, 1], [5, -1]], 96], ['bolero', 'Bolero', 'como los de Luis Miguel', 4, [[0, 1], [1, -1], [2, 1], [4, 1], [6, 1], [7, -1]], 88], ['rock', 'Rock', 'todo hacia abajo, parejo', 4, [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1]], 112], ['rumba', 'Rumba flamenca', 'como los Gipsy Kings, con golpe apagado', 4, [[0, 1], [1, 1], [2, 0], [3, -1], [4, 1], [5, -1], [6, 0], [7, -1]], 104]];
export function rasgueo(k) { const n = [], ac = [], bars = [], L = k[3] * N; ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'C'].forEach((a, i, z) => { const t = i * L, F = [...(a === 'F' ? 'xx3211' : FG[a])].map(x => x === 'x' ? -1 : +x); bars.push({ t, len: L, num: k[3], den: 4 }); ac.push({ t, n: a }); for (const [u, d] of i === z.length - 1 ? [[0, 1]] : k[4]) F.forEach((f, s) => { if (f >= 0 && (d >= 0 || s > 1)) n.push(pon(t + u * N / 2, N / 2 - 15, s, f, { br: d || 1, x: d ? undefined : 1, v: u === 0 ? .85 : d < 0 ? .55 : .7 })); }); }); return armar('Rasgueo: ' + k[1], 'La menor, Fa, Do y Sol', k[5], k[3], bars, n, ac); }
/** Todo lo que se puede abrir por su clave, para volver a ponerlo al abrir la aplicación. */
export function porClave(id) { const [, t, k, m] = /^(li|es|ra)-([a-z]+)(-canto)?$/.exec(id || '') || []; if (t === 'li') { const q = LIBRES.find(x => x[0] === k); return q && hacer(q, m ? 'canto' : 'todo'); } if (t === 'es') { const q = ESCALAS.find(x => x[0] === k); return q && escala(q); } if (t === 'ra') { const q = RASGUEOS.find(x => x[0] === k); return q && rasgueo(q); } }
