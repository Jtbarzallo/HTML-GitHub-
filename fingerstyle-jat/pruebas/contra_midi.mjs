// Compara una grabación ya oída con el MIDI de la misma canción: node contra_midi.mjs r.json cancion.mid
import fs from 'fs'; import { leerMidi } from '../js/midi.js'; import { banda, version } from '../js/version.js'; import { preparar } from '../js/analizar.js';
const c = JSON.parse(fs.readFileSync(process.argv[2])).canciones[0].c, d = banda(leerMidi(new Uint8Array(fs.readFileSync(process.argv[3])))), v = d.pistas.find(p => /voz$/i.test(p.nombre) && !p.armada);
const b = c.tempos.map(t => t.bpm).sort((x, y) => x - y); console.log('grabación:', b[b.length >> 1].toFixed(1), 'por min', c.bars[0].num + '/4', c.bars.length, 'compases, empieza', c.oido.ini.toFixed(2), 'rejilla', c.oido.G, 'ritmo', c.ritmo?.join(), '|', c.pistas.map(p => p.nombre + ':' + p.notas.length).join(' | ')); console.log('midi:', d.tempos[0].bpm.toFixed(1), d.bars.length, 'compases');
const O = c.pistas[0].notas; const S = new Map(); for (const n of O) { const k = Math.round(n.t / 240); (S.get(k) || S.set(k, []).get(k)).push(n.m); }
const en = (l, t) => { let a; for (const z of l) if (z.t <= t) a = z; return a; }, sim = a => a && /^([A-G][#b]?)(m(?!aj))?/.exec(a.n)[0], pre = process.argv[4];
// la grabación puede durar distinto en los intermedios: se calza por tramos de 8 compases, por acordes y voz
let ok = 0, ce = 0, oct = 0, NV = 0, ac = 0, T = 0, prev = 8; const lin = [], F8 = 8 * 3840;
for (let t0 = 0; t0 < d.bars.at(-1).t; t0 += F8) {
  const vs = v.notas.filter(n => n.t >= t0 && n.t < t0 + F8); let m = { x: -1 };
  for (let k = -24; k <= 24; k++) { const o = k * 960; let x = 0; for (let t = t0 + 480; t < t0 + F8; t += 960) x += sim(en(d.acordes, t)) === sim(en(c.acordes, t + o)) ? .6 : 0; for (const n of vs) if (S.get(Math.round((n.t + o) / 240))?.some(q => (q - n.m) % 12 === 0)) x++; x -= Math.abs(k - prev) * .12; if (x > m.x) m = { x, k }; }
  prev = m.k; const o = m.k * 960; let a = 0, b2 = 0, q8 = 0, h = 0;
  for (const n of vs) { const e = z => S.get(Math.round((n.t + o) / 240) + z)?.some(q => (q - n.m) % 12 === 0); if (e(0)) { a++; } else if ([1, -1, 2, -2].some(e)) b2++; }
  for (let t = t0 + 480; t < Math.min(d.bars.at(-1).t, t0 + F8); t += 960) { T++; if (sim(en(d.acordes, t)) === sim(en(c.acordes, t + o))) { ac++; h++; } }
  ok += a; ce += b2; NV += vs.length; lin.push(`c${t0 / 3840 + 1}: corrido ${m.k}, voz ${a}+${b2}/${vs.length}, acordes ${h}/32`);
}
console.log(lin.join('\n')); console.log('VOZ exactas', ok, 'casi a tiempo', ce, 'de', NV, '| ACORDES', ac, 'de', T);
const w = version(c), r = preparar(c, w); console.log('versión: cejilla', w.capo, r.tono, r.pct, 'notas', r.notas.length, 'golpes', w.golpes.length, w.golpes.slice(0, 4).map(g => g.t % 3840 + g.k).join(' ')); console.log(r.acordes.slice(0, 40).map(a => a.n + '@' + (Math.floor(a.t / c.bars[0].len) + 1)).join(' '));
