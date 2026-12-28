// Prueba dura de «pista final»: node pruebas/pistas.mjs archivos…
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; globalThis.alphaTab = createRequire(import.meta.url)('../alphatab.min.js');
const { leer } = await import('../js/leer.js'), P = await import('../js/pistas.js'), { preparar } = await import('../js/analizar.js'), { banda } = await import('../js/version.js'), { grupos } = await import('../js/digitar.js'); let mal = 0;
// «Con su ritmo»: ¿el acompañamiento cae donde de verdad tocan las pistas elegidas?, ¿sigue estando la melodía?
function ritmo(c, q, im, z) {
  if (!P.conRitmo(c)) { if (!z) console.log('   compases distintos: no se ofrece «Con su ritmo»'); return; } const p = P.unir(c, q, im, 3); if (!p) { if (!z) console.log('   sin acordes claros'); return; }
  const r = preparar(c, p), ps = P.deMesa(c), L = c.bars[0].len, G = c.oido?.G || 240, N = L / G, h = l => { const w = new Array(N).fill(0); for (const x of l) w[Math.round(x.t % L / G) % N]++; return w; }, co = (a, b) => { const A = a.reduce((x, y) => x + y) / N, B = b.reduce((x, y) => x + y) / N; let x = 0, y = 0, k = 0; a.forEach((v, i) => { x += (v - A) * (b[i] - B); y += (v - A) ** 2; k += (b[i] - B) ** 2; }); return x / Math.sqrt(y * k || 1); };
  const ori = h(q.filter(i => i !== im).flatMap(i => grupos(ps[i].notas))), mio = h(r.G.filter(g => g.n.some(n => n.voz !== 'm')).concat(p.golpes)), vs = r.notas.filter(n => n.voz === 'm'), on = grupos(ps[im].notas), hay = on.filter(g => vs.some(n => Math.abs(n.t - g.t) < 130 && g.n.some(x => (x.m - n.m) % 12 === 0))).length / on.length;
  let est = 0; for (const g of r.G) { const fr = g.n.filter(x => x.f).map(x => x.f); if (fr.length && Math.max(...fr) - Math.min(...fr) > 4 || new Set(g.n.map(x => x.s)).size < g.n.length) est++; } const inv = r.notas.filter(x => !(x.s >= 0 && x.s < 6 && x.f >= 0 && x.f <= 22 && x.d > 0 && x.voz)).length; if (inv || est) { mal++; console.log('  MAL ritmo', q, im, { inv, est }); }
  if (!z) console.log('   Con su ritmo: golpes', r.G.length, 'rasgueos', r.G.filter(g => g.ras).length, 'parecido del ritmo', co(ori, mio).toFixed(2), 'melodía que sigue', hay.toFixed(2), r.rasgueo?.[0], '| cejilla', r.capo);
}
for (const f of process.argv.slice(2)) {
  const c = banda(await leer(new Uint8Array(fs.readFileSync(f)), path.basename(f))), ps = P.deMesa(c); if (!ps.length) continue; const m = P.mesa(c), todas = ps.map((_, i) => i), casos = [[m.quedan(), m.melodia], ...todas.map(i => [todas, i]), ...todas.slice(1).map(i => [[0, i], 0])].slice(0, 24); console.log(path.basename(f), ps.map((p, i) => p.nombre + ' ' + m.partes[i].cabe).join(' | '), 'melodía:', ps[m.melodia].nombre, 'ocultas:', [...m.ocultas]);
  casos.forEach(([q, im], z) => { for (let n = 0; n < 4; n++) {
    if (n === 3) { ritmo(c, q, im, z); continue; }
    const p = P.unir(c, q, im, n), r = preparar(c, p), quiere = p.notas.filter(x => x.voz === 'm' && x.v >= .75 && ps[im].notas.some(y => y.t === x.t)), hay = new Set(r.notas.map(x => x.t + '.' + x.m)), falta = quiere.filter(x => !hay.has(x.t + '.' + x.m)).length, B = c.tempos[0].bpm;
    let est = 0, rep = 0, ju = 0; for (const g of r.G) { const fr = g.n.filter(x => x.f).map(x => x.f); if (fr.length && Math.max(...fr) - Math.min(...fr) > 4) est++; if (new Set(g.n.map(x => x.s)).size < g.n.length) rep++; const mm = g.n.find(x => x.voz === 'm'); if (mm && g.n.some(x => x.m > mm.m)) ju++; }
    const inv = r.notas.filter(x => !(x.s >= 0 && x.s < 6 && x.f >= 0 && x.f <= 19 && x.d > 0 && x.voz)).length; if (falta || est || rep || inv) { mal++; console.log('  MAL', q, im, n, { falta, de: quiere.length, est, rep, inv }); }
    if (!z) console.log('  ', P.NIVELES[n][0], 'notas', r.notas.length, 'golpes', r.G.length, 'melodía', quiere.length, 'quitadas', r.quitadas, 'acompaña por encima', ju, r.cuenta, Math.round(r.G.length / (r.fin / 960 * 60 / B) * 10) / 10 + ' por segundo');
  } });
}
console.log('MAL', mal);
