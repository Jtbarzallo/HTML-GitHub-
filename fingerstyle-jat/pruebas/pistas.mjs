// Prueba dura de «pista final»: node pruebas/pistas.mjs archivos…
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; globalThis.alphaTab = createRequire(import.meta.url)('../alphatab.min.js');
const { leer } = await import('../js/leer.js'), P = await import('../js/pistas.js'), { preparar } = await import('../js/analizar.js'), { banda } = await import('../js/version.js'), { grupos } = await import('../js/digitar.js'); let mal = 0;
for (const f of process.argv.slice(2)) {
  const c = banda(await leer(new Uint8Array(fs.readFileSync(f)), path.basename(f))), ps = P.deMesa(c); if (!ps.length) continue; const m = P.mesa(c), todas = ps.map((_, i) => i), casos = [[m.quedan(), m.melodia], ...todas.map(i => [todas, i]), ...todas.slice(1).map(i => [[0, i], 0])].slice(0, 24); console.log(path.basename(f), ps.map((p, i) => p.nombre + ' ' + m.partes[i].cabe).join(' | '), 'melodía:', ps[m.melodia].nombre, 'ocultas:', [...m.ocultas]);
  casos.forEach(([q, im], z) => { for (let n = 0; n < 3; n++) {
    const p = P.unir(c, q, im, n), r = preparar(c, p), quiere = p.notas.filter(x => x.voz === 'm' && x.v >= .75 && ps[im].notas.some(y => y.t === x.t)), hay = new Set(r.notas.map(x => x.t + '.' + x.m)), falta = quiere.filter(x => !hay.has(x.t + '.' + x.m)).length, B = c.tempos[0].bpm;
    let est = 0, rep = 0, ju = 0; for (const g of r.G) { const fr = g.n.filter(x => x.f).map(x => x.f); if (fr.length && Math.max(...fr) - Math.min(...fr) > 4) est++; if (new Set(g.n.map(x => x.s)).size < g.n.length) rep++; const mm = g.n.find(x => x.voz === 'm'); if (mm && g.n.some(x => x.m > mm.m)) ju++; }
    const inv = r.notas.filter(x => !(x.s >= 0 && x.s < 6 && x.f >= 0 && x.f <= 19 && x.d > 0 && x.voz)).length; if (falta || est || rep || inv) { mal++; console.log('  MAL', q, im, n, { falta, de: quiere.length, est, rep, inv }); }
    if (!z) console.log('  ', P.NIVELES[n][0], 'notas', r.notas.length, 'golpes', r.G.length, 'melodía', quiere.length, 'quitadas', r.quitadas, 'acompaña por encima', ju, r.cuenta, Math.round(r.G.length / (r.fin / 960 * 60 / B) * 10) / 10 + ' por segundo');
  } });
}
console.log('MAL', mal);
