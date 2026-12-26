// Prueba dura: node pruebas/lectura.mjs CARPETA   (lee todos los archivos, digita y analiza)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
globalThis.alphaTab = createRequire(import.meta.url)('../alphatab.min.js');
const { leer } = await import('../js/leer.js'), { arreglar, digitar } = await import('../js/digitar.js'), { preparar } = await import('../js/analizar.js'), { DEMOS } = await import('../js/demos.js');
const fs_ = []; const rec = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? rec(p) : /\.(gp|gp3|gp4|gp5|gpx|mid|musicxml|mxl|xml)$/i.test(p) && fs_.push(p); } };
for (const a of process.argv.slice(2)) rec(a);
let ok = 0, notas = 0, quit = 0, pistas = 0, err = {}, mal = 0, lento = ['', 0];
const revisar = (c, p, f) => {
  const r = preparar(c, p); pistas++; notas += r.notas.length; quit += r.quitadas;
  for (const n of r.notas) if (!(n.s >= 0 && n.s < 6 && n.f >= 0 && n.f <= 36 && n.voz && n.d > 0) || !p.af && !n.h && r.af[n.s] + n.f !== n.m) { mal++; if (mal < 6) console.log('MAL', f, n); }
  if (!p.af) for (const g of r.G) { const fr = g.n.filter(n => n.f).map(n => n.f); if (fr.length && Math.max(...fr) - Math.min(...fr) > 4 || new Set(g.n.map(n => n.s)).size < g.n.length) { mal++; if (mal < 6) console.log('ESTIRÓN', f, g.n); } }
};
for (const f of fs_) {
  const t = Date.now(); let c;
  try { c = await leer(new Uint8Array(fs.readFileSync(f)), path.basename(f)); } catch (e) { (err[e.message.slice(0, 60)] ||= []).push(path.basename(f)); continue; }
  try { for (const p of c.pistas) if (!p.bateria) revisar(c, p, f); const a = arreglar(c); if (a?.notas.length) revisar(c, a, f + ' [arreglo]'); ok++; } catch (e) { console.log('FALLA', f, e.stack.split('\n').slice(0, 3).join(' ')); mal++; }
  const dt = Date.now() - t; if (dt > lento[1]) lento = [path.basename(f), dt];
}
console.log({ archivos: fs_.length, ok, pistas, notas, quitadas: quit, mal, lento }); for (const e in err) console.log(err[e].length, e, err[e].slice(0, 8).join(', '));
for (const d of DEMOS) { const c = d.hacer(), r = preparar(c, c.pistas[0]); console.log(d.titulo, r.tono, r.pct, r.rasgueo, r.punteo, r.duros, r.acordes.slice(0, 8).map(a => a.n).join(' ')); }
