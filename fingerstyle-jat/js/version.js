// La versión de una sola guitarra de una canción grabada: melodía arriba, bajo con el pulgar, acordes con su ritmo y golpes.
import { figura, leerAcorde, PC, CLASES } from './analizar.js';
import { NORMAL, grupos } from './digitar.js';
export function version(c) {
  const mel = c.pistas.find(p => /^Voz y mel/.test(p.nombre)), bat = c.pistas.find(p => p.bateria);
  const ac = c.acordes.map(a => ({ t: a.t, ...leerAcorde(a.n) })).filter(a => a.r >= 0), fin = c.bars.at(-1).t + c.bars.at(-1).len; if (!ac.length || !mel) return null;
  // Cejilla: la que deja los acordes en figuras fáciles, como haría un guitarrista
  let capo = 0, mc = 1e18; for (let k = 0; k <= 5; k++) { let x = 0; ac.forEach((a, i) => { const f = figura({ r: (a.r - k + 12) % 12, c: a.c }), d = (ac[i + 1]?.t ?? fin) - a.t; x += d * (f.includes(0) ? 0 : 1); }); x += k * fin * .035; if (x < mc) { mc = x; capo = k; } }
  const af = NORMAL.map(m => m + capo), en = t => { let q = ac[0]; for (const a of ac) if (a.t <= t) q = a; else break; return q; };
  const lin = grupos(mel.notas).map(g => ({ ...g.n.reduce((a, b) => b.m > a.m ? b : a), t: g.t })), ord = lin.map(n => n.m).sort((a, b) => a - b), md = ord[ord.length >> 1]; let sh = 0; while (md + sh > 75 + capo) sh -= 12; while (md + sh < 63 + capo) sh += 12;
  const out = lin.map((n, i) => { let m = n.m + sh; while (m < 57 + capo) m += 12; while (m > 81 + capo) m -= 12; return { t: n.t, d: Math.max(60, Math.min(n.d, (lin[i + 1]?.t ?? fin) - n.t)), m, v: .95, voz: 'm' }; }), ML = out.slice();
  const suena = new Uint8Array(Math.ceil(fin / 960) + 1); for (const p of c.pistas) for (const n of p.notas) for (let i = n.t / 960 | 0; i < (n.t + n.d) / 960 && i < suena.length; i++) suena[i] = 1;
  const G = c.oido.G, seg = 60 / (c.tempos.map(t => t.bpm).sort((a, b) => a - b)[c.tempos.length >> 1]), gol = [], L = c.bars[0].len;
  let rit = (c.ritmo || []).filter(u => seg * G / 960 > .17 || u % 480 === 0); if (rit.length < 3) rit = Array.from({ length: L / (G === 320 ? 320 : 480) }, (_, i) => i * (G === 320 ? 320 : 480));
  // Golpes: los de la batería que se repiten; si no hay batería, uno suave de mástil donde el pie marca
  const hb = bat ? bat.notas : [], cu = m => { const h = new Map(); for (const n of hb) if (n.m === m) h.set(n.t % L, (h.get(n.t % L) || 0) + 1); return h; }, H36 = cu(36), H38 = cu(38), nbt = new Set(hb.map(n => n.t / L | 0)).size;
  const pul = u => L === 3840 ? u === 960 || u === 2880 : u % 960 === 0 && u > 0; // la caja casi siempre cae en el 2 y el 4
  const el = (h, f) => [...h].filter(([u, x]) => u % 480 === 0 && x * f(u) > nbt * .4).sort((a, b) => b[1] * f(b[0]) - a[1] * f(a[0])).slice(0, 2).map(x => x[0]);
  let mas = el(H38, u => pul(u) ? 1.5 : (H36.get(u) || 0) > nbt * .3 ? .2 : .9); if (!mas.length) mas = L === 3840 ? [960, 2880] : [960];
  const caja = el(H36, u => mas.includes(u) || pul(u) ? 0 : 1);
  let im = 0, vuelta = 0;
  for (const b of c.bars) {
    const con = hb.filter(n => n.t >= b.t && n.t < b.t + L && n.m < 40).length, callado = t => !suena[t / 960 | 0];
    let antes = null;
    for (const u of new Set([0, ...rit, ...c.acordes.filter(a => a.t > b.t && a.t < b.t + L).map(a => a.t - b.t)].sort((a, b) => a - b))) {
      const t = b.t + u; if (callado(t)) continue; const a = en(t), k = (a.r - capo + 12) % 12, fg = figura({ r: k, c: a.c }), sig = Math.min(b.t + L, t + 1920);
      const cambia = antes !== null && antes !== a, medio = u === L / 2 && L === 3840; antes = a;
      if (u === 0 || cambia || medio) { // el pulgar: la raíz del acorde, y a mitad de compás la otra cuerda gruesa
        let s = fg.findIndex(f => f >= 0); if (medio && !cambia) { const q = [s + 1, s - 1].find(z => z >= 0 && z < 3 && fg[z] >= 0); if (q !== undefined) s = q; }
        const m = af[s] + fg[s];
        out.push({ t, d: Math.min(L / 2, b.t + L - t), m, v: .8, voz: 'b' });
      }
      while (im < ML.length - 1 && ML[im + 1].t <= t) im++; const viva = ML[im] && ML[im].t <= t && ML[im].t + ML[im].d > t ? ML[im] : null, cae = ML.some(n => Math.abs(n.t - t) < 100);
      const den = [2, 3, 4].filter(s => fg[s] >= 0).map(s => af[s] + fg[s]).filter(m => !viva || m < viva.m - 1); if (!den.length || cae && u) continue;
      const libre = !viva, r = [0, 2, 1, 2][vuelta++ % 4]; // cuando no canta nadie, el acorde se llena más
      if (libre && u % 960 === 0 && u) for (const m of den.slice(-2)) out.push({ t, d: Math.min(960, sig - t), m, v: .55, voz: 'a' }); else if (u) out.push({ t, d: Math.min(960, sig - t), m: den[r % den.length], v: .48, voz: 'a' });
    }
    if (hb.length && !con || callado(b.t)) continue; const f = hb.length ? .75 : .42;
    for (const u of caja) gol.push({ t: b.t + u, k: 'caja', v: f }); for (const u of mas) if (!callado(b.t + u)) gol.push({ t: b.t + u, k: 'mástil', v: f });
  }
  const v = new Map(); for (const n of out) { const q = n.t + '/' + n.m; if (!v.has(q) || n.voz === 'm') v.set(q, n); }
  return { nombre: 'Fingerstyle', prog: 24, notas: [...v.values()].sort((a, b) => a.t - b.t || a.m - b.m), golpes: gol.sort((a, b) => a.t - b.t), af: null, afD: af, capo, arreglo: true, usa: c.pistas };
}
