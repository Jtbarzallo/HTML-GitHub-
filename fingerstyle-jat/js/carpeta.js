// Las partituras que ya están guardadas en el celular o la computadora: encontrarlas solas y abrirlas con un toque.
import { JAT, lista } from './guardar.js';
const TIPO = /\.(gp|gp3|gp4|gp5|gpx|mid|midi|kar|musicxml|mxl|xml)$/i, TIPOS = [['MusicXML', /\.(musicxml|mxl|xml)$/i], ['MIDI', /\.(midi?|kar)$/i], ['Guitar Pro', /\.gp/i]];
export let hay = null; let espera = null; // hay: null todavía no se ha buscado
export const permiso = () => !JAT || JAT.permisoArchivos();
export const clase = n => TIPOS.find(([, r]) => r.test(n))?.[0] || '';
export const deTipo = l => TIPOS.map(([t]) => [t, l.filter(x => clase(x.n) === t).length]).filter(x => x[1]);
const orden = l => l.sort((a, b) => b.t - a.t);
globalThis.JATcarpeta = l => { hay = orden(l.map(([d, n, s, t, i]) => ({ d, n, s, t, i }))); espera?.(hay); espera = null; };
export const buscar = () => new Promise(ok => { const antes = espera; espera = l => { antes?.(l); ok(l); }; if (!antes) JAT.buscarArchivos(); });
export async function deInput(fs) { // en el navegador, la persona escoge la carpeta
  const l = []; for (const f of fs) { if (!TIPO.test(f.name) || f.size > 4e7 || !f.size) continue; if (/\.xml$/i.test(f.name) && !/score-(partwise|timewise)/.test(await f.slice(0, 4096).text())) continue; l.push({ d: (f.webkitRelativePath || f.name).split('/').slice(0, -1).join('/') || 'Carpeta', n: f.name, s: f.size, t: f.lastModified, f }); } return hay = orden(l);
}
export const carpetas = () => { const m = new Map(); for (const x of hay || []) m.has(x.d) ? m.get(x.d).push(x) : m.set(x.d, [x]); return [...m].sort((a, b) => b[1].length - a[1].length); };
export async function traer(x) { // si ya se había abierto antes, devuelve la canción guardada para no repetirla
  let b; if (x.f) b = await x.f.arrayBuffer(); else { const r = await fetch('carpeta/' + x.i); if (!r.ok) throw Error('Ese archivo ya no está en la carpeta'); b = await r.arrayBuffer(); }
  const u = new Uint8Array(b), ya = (await lista()).find(c => c.nombre === x.n && c.bytes.length === u.length && c.bytes.every((v, i) => v === u[i])); return { ya, f: new File([b], x.n) };
}
