// La mesa de pistas: ver, escuchar y escoger los instrumentos de una canción, y unir los que queden en una sola guitarra.
import { digitar, grupos, elegirMelodia, NORMAL, esGuitarra } from './digitar.js';
const esBajo = p => p.prog >= 32 && p.prog <= 39 || /bass|bajo/i.test(p.nombre), med = v => [...v].sort((a, b) => a - b)[v.length >> 1];
export const deMesa = c => c.pistas.filter(p => !p.bateria && p.prog < 112 && !p.armada && p.notas.length);
export const NIVELES = [['Completo', 'Melodía, bajo y acompañamiento'], ['Medio', 'Con menos acompañamiento, más cómodo'], ['Fácil', 'Solo melodía y bajo']];

function parte(p) { // la pista lista para sonar, sin el análisis completo (así abre rápido)
  const af = p.af?.length === 6 && p.af[0] >= 34 && p.af[5] <= 69, d = af ? { notas: p.notas.filter(n => n.s >= 0 && n.s < 6), quitadas: 0, octava: 0 } : digitar(p.notas, NORMAL);
  const G = grupos(d.notas.map(n => ({ ...n, voz: 'a' }))).map(g => { const br = g.n.find(n => n.br)?.br || 0; g.n.sort((a, b) => a.s - b.s); return { ...g, ras: g.n.length > 2 && !!br, dir: br || 1 }; });
  const fuera = af ? 0 : p.notas.reduce((a, n) => a + (n.m + d.octava < 40 || n.m + d.octava > 83), 0);
  return { G, golpes: p.golpes || [], octava: d.octava, cabe: Math.max(0, Math.round(100 * (1 - (d.quitadas + fuera) / p.notas.length))) };
}
export function mesa(c, e) {
  const ps = deMesa(c), fin = c.bars.at(-1).t + c.bars.at(-1).len, hue = ps.map(p => new Set(p.notas.map(n => Math.round(n.t / 120) + '.' + n.m)));
  const igual = ps.map((_, i) => { for (let j = 0; j < i; j++) { const a = hue[i], b = hue[j]; if (Math.min(a.size, b.size) < Math.max(a.size, b.size) * .9) continue; let k = 0; for (const x of a) if (b.has(x)) k++; if (k > Math.max(a.size, b.size) * .9) return j; } return -1; });
  const val = l => new Set((Array.isArray(l) ? l : []).filter(i => ps[i])), mel = () => Math.max(0, ps.indexOf(elegirMelodia({ ...c, pistas: ps })));
  const m = { ps, fin, igual, sola: -1, partes: ps.map(parte), mudas: val(e?.mudas), ocultas: e ? val(e.ocultas) : new Set(igual.flatMap((x, i) => x < 0 ? [] : i)), melodia: ps[e?.melodia] ? e.melodia : mel() };
  m.quedan = () => ps.map((_, i) => i).filter(i => !m.ocultas.has(i) && !m.mudas.has(i));
  m.suena = i => m.sola >= 0 ? m.sola === i : !m.ocultas.has(i) && !m.mudas.has(i);
  m.buscaMelodia = l => l.includes(m.melodia) ? m.melodia : l.length ? ps.indexOf(elegirMelodia({ ...c, pistas: l.map(i => ps[i]) }) || ps[l[0]]) : -1;
  m.barras = ps.map(p => { const b = new Array(90).fill(0); for (const n of p.notas) b[Math.min(89, n.t / fin * 90 | 0)]++; const x = Math.max(...b); return b.map((v, i) => v ? `M${i + .5} 100V${100 - Math.round(20 + 80 * v / x)}` : '').join(''); });
  return m;
}
export const nombre = (p, i) => p.nombre || 'Pista ' + (i + 1);

// Une las pistas elegidas: la melodía manda y nunca se quita; el bajo va con el pulgar; el resto acompaña por debajo del canto.
export function unir(c, idx, im, nivel) {
  const todas = deMesa(c), ps = idx.map(i => todas[i]), pm = todas[im], lin = [], acc = [], vivo = p => p.notas.filter(n => !n.x);
  for (const g of grupos(vivo(pm))) { const top = g.n.reduce((a, b) => b.m > a.m ? b : a); lin.push({ ...top, t: g.t }); for (const n of g.n) if (n !== top) acc.push({ ...n, t: g.t }); }
  if (!lin.length) return null;
  const mm = med(lin.map(n => n.m)); let sh = 0; while (mm + sh > 72) sh -= 12; while (mm + sh < 60) sh += 12; // registro medio: así la mano alcanza también el bajo
  const M = lin.map((n, i) => { let m = n.m + sh; while (m < 45) m += 12; while (m > 79) m -= 12; return { t: n.t, d: Math.max(60, Math.min(n.d, (lin[i + 1]?.t ?? 1e12) - n.t)), m, v: Math.max(.75, Math.min(1, n.v)), voz: 'm' }; });
  for (const p of ps) if (p !== pm) { const b = esBajo(p); for (const n of vivo(p)) acc.push({ ...n, b, m: n.m + (b && n.m >= 52 ? -12 : 0) }); }
  acc.sort((a, b) => a.t - b.t || a.m - b.m);
  const out = [], bpm = med(c.tempos.map(t => t.bpm)), junto = .115 * bpm / 60 * 960; let i = 0, ib = 0, ult = -1e9, ub = null, vent = -1;
  for (const g of grupos(acc, 40)) {
    while (i < M.length - 1 && M[i + 1].t <= g.t + 40) i++; while (ib < c.bars.length - 1 && g.t >= c.bars[ib + 1].t) ib++;
    const a = M[i], con = Math.abs(a.t - g.t) <= 40, t = con ? a.t : g.t, canta = con || a.t <= t && a.t + a.d > t + 30, hueco = !con && (t < a.t || t > a.t + a.d + 1440), rel = t - c.bars[ib].t, techo = canta ? a.m : 84;
    const w = ib * 100 + Math.floor((rel + 40) / 1920); if (nivel === 2 && w === vent) continue;
    if (nivel === 1 && !hueco && (rel + 40) % 960 > 80) continue;
    if (t - ult < junto && !(con && t > ult)) continue;
    const vs = new Map(); for (const n of g.n) { let m = n.m; while (m < 40) m += 12; while (m >= techo) m -= 12; if (m >= 40) { const o = vs.get(m); if (!o || n.b) vs.set(m, { ...n, m }); } }
    const l = [...vs.values()].sort((x, y) => x.m - y.m); if (!l.length) continue;
    let bj = l.find(n => n.b) || (l[0].m <= 54 || nivel === 2 || l.length > 2 && rel % 1920 < 60 ? l[0] : null); if (nivel === 2 && bj) while (bj.m > 52) bj.m -= 12;
    const r = l.filter(n => n !== bj && (!bj || n.m > bj.m)), cl = new Set([bj?.m % 12, canta ? a.m % 12 : -1]), k = nivel === 2 ? 0 : nivel ? 1 : 3, el = r.filter(n => !cl.has(n.m % 12)).slice(-k || 1e9); if (k && !el.length && !bj && r.length) el.push(r.at(-1));
    if (bj) { if (ub) ub.d = Math.min(ub.d, t - ub.t); out.push(ub = { t, d: Math.max(480, Math.min(3840, bj.d)), m: bj.m, v: .78, voz: 'b' }); vent = w; }
    el.forEach((n, j) => out.push({ t, d: Math.max(120, Math.min(1920, n.d)), m: n.m, v: hueco && j === el.length - 1 ? .8 : .5, voz: hueco && j === el.length - 1 ? 'm' : 'a' }));
    if (bj || el.length) ult = t;
  }
  const ns = M.concat(out).sort((a, b) => a.t - b.t || a.m - b.m), nom = ps.map(p => nombre(p, todas.indexOf(p))).join(' + ');
  return { nombre: `Mi pista final: ${nom.length > 44 ? ps.length + ' pistas' : nom} (${NIVELES[nivel][0]})`, prog: 24, notas: ns, golpes: [], af: null, capo: 0, arreglo: true, final: true, usa: ps };
}
export const CABE = (m, i) => m.igual[i] >= 0 ? ['Repetida: es igual a «' + nombre(m.ps[m.igual[i]], m.igual[i]) + '»', ''] : m.partes[i].cabe >= 90 ? [m.partes[i].octava ? `✔ Cabe, tocada más ${m.partes[i].octava > 0 ? 'aguda' : 'grave'}` : '✔ Cabe bien en la guitarra', 'ok'] : m.partes[i].cabe >= 60 ? ['Cabe con algunos cambios', ''] : ['Casi no cabe: hay que cambiarla mucho', 'mal'];
export { esGuitarra };
