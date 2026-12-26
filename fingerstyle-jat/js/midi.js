// Lee archivos MIDI (.mid) y los deja en el formato común de la app. Tiempos: 960 por negra.
export function leerMidi(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0;
  const id = () => { const s = String.fromCharCode(...bytes.subarray(p, p + 4)); p += 4; return s; };
  if (bytes.length < 14) throw Error('El archivo MIDI está vacío o cortado');
  if (id() === 'RIFF') { p = 20; id(); } // MIDI envuelto en RIFF
  p = Math.max(4, p);
  const hl = d.getUint32(p); p += 6;
  const nt = d.getUint16(p), div = d.getUint16(p + 2); p += hl - 2;
  if (!div || div & 0x8000) throw Error('Este MIDI usa un reloj de video que la app no lee');
  const k = 960 / div, snap = t => Math.round(t * k / 40) * 40; // rejilla fina: sirve a semicorcheas y tresillos
  const tempos = [], compases = [], letra = [], pistas = new Map(), dec = new TextDecoder('utf-8'), lat = new TextDecoder('latin1');
  const texto = b => { const s = dec.decode(b); return s.includes('\ufffd') ? lat.decode(b) : s; };
  let titulo = '';
  for (let n = 0; n < nt && p + 8 <= bytes.length; n++) {
    const marca = id(), fin = Math.min(bytes.length, p + 4 + d.getUint32(p)); p += 4;
    if (marca !== 'MTrk') { p = fin; n--; continue; }
    let t = 0, st = 0, nombre = '', prog = {}, abiertas = {};
    const u8 = () => { if (p >= fin) throw 0; return bytes[p++]; };
    const vl = () => { let v = 0, b, i = 0; do { b = u8(); v = v * 128 + (b & 127); } while (b & 128 && ++i < 5); return v; };
    const mias = [];
    const cerrar = (c, m) => {
      const a = abiertas[c * 128 + m]?.shift(); if (!a) return;
      const t0 = snap(a.t); a.pista.notas.push({ t: t0, d: Math.max(40, snap(t) - t0), m, v: a.v / 127 });
    };
    try {
      while (p < fin) {
        t += vl(); let b = u8();
        if (b === 0xff) {
          const q = u8(), l = vl(), a = bytes.subarray(p, Math.min(fin, p + l)); p += l;
          if (q === 0x51 && l > 2) tempos.push({ t: snap(t), bpm: 6e7 / ((a[0] << 16 | a[1] << 8 | a[2]) || 5e5) });
          else if (q === 0x58 && l > 1 && a[0]) compases.push({ t: snap(t), num: a[0], den: 2 ** Math.min(6, a[1]) });
          else if (q === 3) nombre ||= texto(a).replace(/\0/g, '').trim();
          else if ((q === 5 || q === 1) && l) { const s = texto(a); if (!/^[@]/.test(s)) letra.push({ t: snap(t), s, q }); }
          else if (q === 0x2f) break;
        } else if (b === 0xf0 || b === 0xf7) { const l = vl(); p += l; }
        else {
          if (b < 128) { if (!st) throw 0; p--; b = st; } else st = b;
          const c = b & 15, h = b >> 4, x = u8(), y = h === 12 || h === 13 ? 0 : u8();
          if (h === 12) prog[c] = x;
          else if (h === 9 && y) {
            const key = n + '/' + c; let q = pistas.get(key);
            if (!q) { pistas.set(key, q = { nombre: '', prog: prog[c] ?? 0, bateria: c === 9, notas: [] }); mias.push(q); }
            if (!q.notas.length) q.prog = prog[c] ?? 0;
            (abiertas[c * 128 + x] ||= []).push({ t, v: y, pista: q });
          } else if (h === 9 || h === 8) cerrar(c, x);
        }
      }
    } catch (e) { if (e !== 0) throw e; } // pista cortada: se usa lo que se alcanzó a leer
    for (const key in abiertas) while (abiertas[key].length) cerrar(key >> 7, key & 127);
    for (const q of mias) q.nombre = nombre;
    if (!mias.length && !titulo) titulo = nombre;
    p = fin;
  }
  const pl = [...pistas.values()].filter(x => x.notas.length);
  for (const x of pl) x.notas.sort((a, b) => a.t - b.t || a.m - b.m);
  const fin = Math.max(0, ...pl.map(x => x.notas.reduce((a, n) => Math.max(a, n.t + Math.min(n.d, 3840)), 0)));
  compases.sort((a, b) => a.t - b.t); if (!compases.length || compases[0].t > 0) compases.unshift({ t: 0, num: 4, den: 4 });
  const bars = [];
  for (let t = 0, i = 0; t < fin && bars.length < 3000;) {
    while (compases[i + 1] && compases[i + 1].t <= t + 20) i++;
    const c = compases[i]; let len = c.num * 3840 / c.den;
    if (compases[i + 1] && compases[i + 1].t < t + len) len = Math.max(240, compases[i + 1].t - t);
    bars.push({ t, len, num: c.num, den: c.den }); t += len;
  }
  const soloLetra = letra.some(l => l.q === 5) ? letra.filter(l => l.q === 5) : letra.length > 12 ? letra : [];
  tempos.sort((a, b) => a.t - b.t); if (!tempos.length || tempos[0].t > 0) tempos.unshift({ t: 0, bpm: tempos[0]?.bpm || 120 });
  return { titulo, artista: '', pistas: pl, bars, tempos, acordes: [], letra: soloLetra.map(l => ({ t: l.t, s: l.s.replace(/[\\/\r\n]/g, ' ') })) };
}
