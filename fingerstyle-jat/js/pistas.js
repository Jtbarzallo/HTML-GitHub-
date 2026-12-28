// La mesa de pistas: ver, escuchar y escoger los instrumentos de una canción, y unir los que queden en una sola guitarra.
import { version } from './version.js';
import { preparar } from './analizar.js';
import { digitar, grupos, elegirMelodia, NORMAL, esGuitarra } from './digitar.js';
const esBajo = p => p.prog >= 32 && p.prog <= 39 || /bass|bajo/i.test(p.nombre), med = v => [...v].sort((a, b) => a - b)[v.length >> 1];
export const deMesa = c => c.pistas.filter(p => !p.bateria && p.prog < 112 && !p.armada && p.notas.length);
export const NIVELES = [['Completo', 'Melodía, bajo y acompañamiento'], ['Medio', 'Con menos acompañamiento, más cómodo'], ['Fácil', 'Solo melodía y bajo'], ['Con su ritmo', 'Melodía y bajo con el rasgueo de la canción; en las partes suaves, arpegio']];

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
  const m = { ps, fin, igual, sola: -1, partes: ps.map(parte), vol: ps.map((_, i) => volOk(e?.vol?.[i])), mudas: val(e?.mudas), ocultas: e ? val(e.ocultas) : new Set(igual.flatMap((x, i) => x < 0 ? [] : i)), melodia: ps[e?.melodia] ? e.melodia : mel() };
  m.quedan = () => ps.map((_, i) => i).filter(i => !m.ocultas.has(i) && !m.mudas.has(i));
  m.suena = i => m.sola >= 0 ? m.sola === i : !m.ocultas.has(i) && !m.mudas.has(i);
  m.buscaMelodia = l => l.includes(m.melodia) ? m.melodia : l.length ? ps.indexOf(elegirMelodia({ ...c, pistas: l.map(i => ps[i]) }) || ps[l[0]]) : -1;
  m.barras = ps.map(p => { const b = new Array(90).fill(0); for (const n of p.notas) b[Math.min(89, n.t / fin * 90 | 0)]++; const x = Math.max(...b); return b.map((v, i) => v ? `M${i + .5} 100V${100 - Math.round(20 + 80 * v / x)}` : '').join(''); });
  return m;
}
const volOk = v => typeof v === 'number' && v >= .2 && v <= 1.5 ? v : 1;
export const conRitmo = c => c.bars.every(b => b.len === c.bars[0].len) && c.bars[0].len % (c.oido?.G || 240) === 0; // el ritmo se busca compás por compás: tienen que ser iguales
// La melodía elegida sobre el ritmo que de verdad llevan las pistas elegidas (y los golpes de la guitarra, si es una grabación)
function ritmica(c, ps, pm) {
  if (!conRitmo(c)) return null; const G = c.oido?.G || 240, resto = ps.filter(p => p !== pm), gui = resto.concat(pm).some(p => /grabaci/.test(p.nombre) && p.prog === 25);
  const acordes = c.acordes.length > 2 ? c.acordes : preparar({ ...c, oido: null, acordes: [] }, { ...pm, arreglo: true }).acordes.map(a => ({ t: a.t, n: a.n }));
  const mel = { ...pm, nombre: 'Voz y melodía', notas: pm.notas.filter(n => !n.x).map(n => ({ ...n, inst: 0 })) };
  // ¿las guitarras escogidas rasguean en esta parte? (cuatro o más cuerdas a la vez, mirando también los compases vecinos)
  const L = c.bars[0].len, nb = c.bars.length, x = new Float32Array(nb), y = new Float32Array(nb); for (const p of resto) if (esGuitarra(p)) for (const g of grupos(p.notas, 60)) { const b = Math.min(nb - 1, g.t / L | 0); y[b]++; x[b] += g.n.length > 3; }
  const rasg = c.bars.map((_, b) => { let p = 0, q = 0; for (let j = Math.max(0, b - 2); j <= Math.min(nb - 1, b + 2); j++) { p += x[j]; q += y[j]; } return y[b] > 0 && p > q * .5; });
  const v = version({ ...c, acordes, pistas: [mel, ...resto, ...c.pistas.filter(p => p.bateria)], mano16: gui ? c.mano16 : null, vol: gui ? c.vol : null, oido: { ...c.oido, G, partitura: !c.mano16, rasg } }); if (!v) return null;
  const fuera = new Set(); for (const g of grupos(v.notas)) for (;;) { // lo que la mano no alcanza junto a la melodía, se quita
    const l = g.n.filter(n => n.f > 0 && !fuera.has(n)), a = Math.min(...l.map(n => n.f)), z = Math.max(...l.map(n => n.f)); if (l.length < 2 || z - a <= 4) break; const m = l.find(n => n.voz === 'm')?.f ?? l[0].f, o = l.filter(n => n.voz !== 'm').sort((p, q) => Math.abs(q.f - m) - Math.abs(p.f - m))[0]; if (!o) break; fuera.add(o); }
  return { ...v, notas: v.notas.filter(n => !fuera.has(n)) };
}
export const nombre = (p, i) => p.nombre || 'Pista ' + (i + 1);

// Une las pistas elegidas: la melodía manda y nunca se quita; el bajo va con el pulgar; el resto acompaña por debajo del canto.
export function unir(c, idx, im, nivel, vols) {
  const todas = deMesa(c), fu = idx.map((_, i) => volOk(vols?.[i])), ps = idx.map(i => todas[i]), pm = todas[im], nom = ps.map(p => nombre(p, todas.indexOf(p))).join(' + '), listo = { nombre: `Mi pista final: ${nom.length > 44 ? ps.length + ' pistas' : nom} (${NIVELES[nivel][0]})`, arreglo: true, final: true, usa: ps };
  if (nivel === 3) { const q = ps.map((p, i) => fu[i] === 1 ? p : { ...p, notas: p.notas.map(n => ({ ...n, v: Math.min(1, n.v * fu[i]) })) }), r = ritmica(c, q, q[idx.indexOf(im)]); return r && { ...r, ...listo }; }
  const lin = [], acc = [], vivo = p => p.notas.filter(n => !n.x);
  for (const g of grupos(vivo(pm))) { const top = g.n.reduce((a, b) => b.m > a.m ? b : a); lin.push({ ...top, t: g.t }); for (const n of g.n) if (n !== top) acc.push({ ...n, t: g.t, w: fu[idx.indexOf(im)] }); }
  if (!lin.length) return null;
  const mm = med(lin.map(n => n.m)); let sh = 0; while (mm + sh > 72) sh -= 12; while (mm + sh < 60) sh += 12; // registro medio: así la mano alcanza también el bajo
  const M = lin.map((n, i) => { let m = n.m + sh; while (m < 45) m += 12; while (m > 79) m -= 12; return { t: n.t, d: Math.max(60, Math.min(n.d, (lin[i + 1]?.t ?? 1e12) - n.t)), m, v: Math.max(.75, Math.min(1, n.v)), voz: 'm' }; });
  ps.forEach((p, ip) => { if (p === pm) return; const b = esBajo(p); for (const n of vivo(p)) acc.push({ ...n, b, w: fu[ip], m: n.m + (b && n.m >= 52 ? -12 : 0) }); });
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
    if (bj) { if (ub) ub.d = Math.min(ub.d, t - ub.t); out.push(ub = { t, d: Math.max(480, Math.min(3840, bj.d)), m: bj.m, v: Math.min(1, .78 * bj.w), voz: 'b' }); vent = w; }
    el.forEach((n, j) => out.push({ t, d: Math.max(120, Math.min(1920, n.d)), m: n.m, v: Math.min(1, (hueco && j === el.length - 1 ? .8 : .5) * n.w), voz: hueco && j === el.length - 1 ? 'm' : 'a' }));
    if (bj || el.length) ult = t;
  }
  const ns = M.concat(out).sort((a, b) => a.t - b.t || a.m - b.m);
  return { prog: 24, notas: ns, golpes: [], af: null, capo: 0, ...listo };
}
export const CABE = (m, i) => m.igual[i] >= 0 ? ['Repetida: es igual a «' + nombre(m.ps[m.igual[i]], m.igual[i]) + '»', ''] : m.partes[i].cabe >= 90 ? [m.partes[i].octava ? `✔ Cabe, tocada más ${m.partes[i].octava > 0 ? 'aguda' : 'grave'}` : '✔ Cabe bien en la guitarra', 'ok'] : m.partes[i].cabe >= 60 ? ['Cabe con algunos cambios', ''] : ['Casi no cabe: hay que cambiarla mucho', 'mal'];
export { esGuitarra };
