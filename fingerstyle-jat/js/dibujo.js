// Todo lo que se pinta: tablatura que corre, hoja, resumen de la canción, guitarra y mástil.
export const COL = { b: '#ffb347', m: '#45e3ee', a: '#5fe39a', r: '#ee7bea' }, TINTA = '#f3f6f8', GRIS = '#8b98a5';
const F = "'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif", CU = ['1ª', '2ª', '3ª', '4ª', '5ª', '6ª'];
export function lienzo(cv) {
  const d = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return { x, w, h };
}
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const lb = (v, t) => { let a = 0, z = v.length; while (a < z) { const k = a + z >> 1; v[k].t < t ? a = k + 1 : z = k; } return a; };
export function flecha(x, cx, y0, y1) { const s = Math.sign(y1 - y0); x.beginPath(); x.moveTo(cx, y0); x.lineTo(cx, y1); x.moveTo(cx - 4.5, y1 - 6 * s); x.lineTo(cx, y1); x.lineTo(cx + 4.5, y1 - 6 * s); x.stroke(); }

// Un tramo de tablatura entre dos momentos. ppq = píxeles por negra; e = tamaño
function tramo(x, S, x0, y0, tA, tB, ppq, e, ahora, w) {
  const { c, r } = S, X = t => x0 + (t - tA) / 960 * ppq, sep = 18.5 * e, yT = y0 + 27 * e, Y = s => yT + (5 - s) * sep, yB = Y(0);
  x.textBaseline = 'middle'; x.lineCap = 'round';
  for (let s = 0; s < 6; s++) { x.strokeStyle = 'rgba(176,196,212,.34)'; x.lineWidth = .8 + (5 - s) * .22; x.beginPath(); x.moveTo(X(tA), Y(s)); x.lineTo(Math.min(w, X(tB)), Y(s)); x.stroke(); }
  for (let i = Math.max(0, lb(c.bars, tA) - 1); i < c.bars.length && c.bars[i].t <= tB; i++) {
    const b = c.bars[i]; if (b.t < tA) continue;
    x.strokeStyle = 'rgba(200,215,228,.55)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(X(b.t), Y(5)); x.lineTo(X(b.t), yB); x.stroke();
    if (b.t < tB) { x.fillStyle = GRIS; x.font = `500 ${11.5 * e}px ${F}`; x.textAlign = 'left'; x.fillText(i + 1, X(b.t) + 3, y0 + 7 * e); }
  }
  x.font = `700 ${17 * e}px ${F}`; let ux = -99;
  for (let i = lb(r.acordes, tA); i < r.acordes.length && r.acordes[i].t < tB; i++) { const a = r.acordes[i], q = Math.max(ux + 6, X(a.t) + 22 * e); x.fillStyle = TINTA; x.fillText(a.n, q, y0 + 9 * e); ux = q + x.measureText(a.n).width; }
  const yp = yB + 17 * e;
  for (let i = lb(r.G, tA); i < r.G.length && r.G[i].t < tB; i++) {
    const g = r.G[i], gx = X(g.t) + 13 * e, pas = g.t + g.d < ahora, act = g.t <= ahora && !pas && !(r.G[i + 1]?.t <= ahora); x.globalAlpha = pas ? .45 : 1;
    if (g.ras) {
      const y5 = Y(g.n.at(-1).s), y6 = Y(g.n[0].s); x.fillStyle = act ? 'rgba(238,123,234,.34)' : 'rgba(238,123,234,.14)'; rr(x, gx - 11 * e, y5 - 10 * e, 22 * e, y6 - y5 + 20 * e, 9 * e); x.fill();
    }
    for (const n of g.n) {
      const y = Y(n.s), col = COL[n.voz], so = n.t <= ahora && ahora < n.t + n.d;
      if (!g.ras && n.d > 500) { x.strokeStyle = col; x.globalAlpha = (pas ? .15 : .32); x.lineWidth = 3; x.beginPath(); x.moveTo(gx + 10 * e, y); x.lineTo(Math.max(gx + 10 * e, Math.min(X(n.t + n.d) + 1, X(tB))), y); x.stroke(); x.globalAlpha = pas ? .45 : 1; }
      const tx = n.x ? '✕' : n.h ? '◇' + n.f : '' + n.f, aw = (tx.length > 1 ? 13 : 10) * e;
      x.fillStyle = so ? col : '#10161c'; rr(x, gx - aw, y - 9 * e, aw * 2, 18 * e, 8 * e); x.fill(); if (!g.ras || so) { x.strokeStyle = col; x.lineWidth = 1.5; x.stroke(); }
      if (S.mal?.has(g.t)) { x.strokeStyle = '#ff5a5a'; x.lineWidth = 3; rr(x, gx - aw - 2, y - 11 * e, aw * 2 + 4, 22 * e, 10 * e); x.stroke(); }
      x.fillStyle = so ? '#0a0f13' : col; x.font = `700 ${14.5 * e}px ${F}`; x.textAlign = 'center'; x.fillText(tx, gx, y + .8);
    }
    x.textAlign = 'center';
    if (g.ras) { x.strokeStyle = COL.r; x.lineWidth = 2.4; if (g.mute) { x.fillStyle = COL.r; x.font = `700 ${13 * e}px ${F}`; x.fillText('✕', gx, yp + 1); } else g.dir > 0 ? flecha(x, gx, yp - 7 * e, yp + 8 * e) : flecha(x, gx, yp + 8 * e, yp - 7 * e); }
    else { const k = g.n.filter(n => n.der); x.font = `600 ${13.5 * e}px ${F}`; k.forEach((n, j) => { x.fillStyle = COL[n.voz]; x.fillText(n.der, gx + (j - (k.length - 1) / 2) * 10 * e, yp); }); }
    x.globalAlpha = 1;
  }
  if (r.golpes.length) { x.font = `600 ${12.5 * e}px ${F}`; x.textAlign = 'center'; for (let i = lb(r.golpes, tA); i < r.golpes.length && r.golpes[i].t < tB; i++) { const q = r.golpes[i], gx = X(q.t) + 13 * e, w2 = x.measureText(q.k).width / 2 + 6, on = q.t <= ahora && ahora < q.t + 300; x.globalAlpha = q.t + 300 < ahora ? .45 : 1; x.fillStyle = on ? COL.r : 'rgba(238,123,234,.16)'; rr(x, gx - w2, yp + 10 * e, w2 * 2, 17 * e, 8 * e); x.fill(); x.fillStyle = on ? '#0a0f13' : COL.r; x.fillText(q.k, gx, yp + 19 * e); } x.globalAlpha = 1; }
  if (c.letra.length) { x.font = `500 ${14 * e}px ${F}`; x.textAlign = 'left'; let u = -9; for (let i = lb(c.letra, tA); i < c.letra.length && c.letra[i].t < tB; i++) { const l = c.letra[i], q = Math.max(u, X(l.t) + 4); x.fillStyle = l.t <= ahora ? TINTA : '#a9b6c2'; x.fillText(l.s.trim(), q, yp + (r.golpes.length ? 38 : 19) * e); u = q + x.measureText(l.s.trim()).width + 4; } }
  return { X, Y, yT, yB };
}
const altoTramo = (S, e) => (27 + 18.5 * 5 + 28 + (S.c.letra.length ? 18 : 0) + (S.r.golpes.length ? 20 : 0)) * e;

export function tabla(cv, S, ahora, zoom) { // la tablatura corre y la línea se queda quieta
  const L = lienzo(cv); if (!L) return; const { x, w, h } = L, e = Math.min(zoom, h / altoTramo(S, 1)), ppq = S.ppq * e, px = Math.min(150, w * .3), y0 = (h - altoTramo(S, e)) / 2;
  const tA = ahora - (px - 13 * e) / ppq * 960, tB = tA + w / ppq * 960 + 200;
  if (S.motor.bucle) { const q = S.motor.bucle, a = (q[0] - tA) / 960 * ppq, b = (q[1] - tA) / 960 * ppq; x.fillStyle = 'rgba(69,227,238,.09)'; x.fillRect(a, 0, b - a, h); }
  x.save(); if (tA < 0) { const d = -tA / 960 * ppq; tramo(x, S, d, y0, 0, tB, ppq, e, ahora, w); } else tramo(x, S, 0, y0, tA, tB, ppq, e, ahora, w); x.restore();
  const yT = y0 + 27 * e, g = x.createLinearGradient(px - 18, 0, px + 18, 0); g.addColorStop(0, 'rgba(69,227,238,0)'); g.addColorStop(.5, 'rgba(69,227,238,.2)'); g.addColorStop(1, 'rgba(69,227,238,0)');
  x.fillStyle = g; x.fillRect(px - 18, yT - 12, 36, 5 * 18.5 * e + 24); x.strokeStyle = 'rgba(69,227,238,.9)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, yT - 14); x.lineTo(px, yT + 5 * 18.5 * e + 14); x.stroke();
  x.fillStyle = '#0c1116e6'; x.fillRect(0, yT - 12 * e, 25 * e, 5 * 18.5 * e + 24 * e); x.fillStyle = GRIS; x.font = `600 ${11.5 * e}px ${F}`; x.textAlign = 'left'; x.textBaseline = 'middle'; CU.forEach((s, i) => x.fillText(s, 4, yT + i * 18.5 * e));
  return t => tA + t / ppq * 960;
}

export function juntas(cv, S, ahora, zoom) { // hasta cuatro pistas, una debajo de otra
  const L = lienzo(cv); if (!L) return; const { x, w, h } = L, J = S.juntas, alto = J.reduce((a, q) => a + altoTramo(q, 1) + 20, 0), e = Math.min(zoom, h / alto), ppq = S.ppq * e, px = Math.min(150, w * .3), tA = ahora - (px - 13 * e) / ppq * 960, tB = tA + w / ppq * 960 + 200, d = Math.max(0, -tA / 960 * ppq); let y = (h - alto * e) / 2;
  if (S.motor.bucle) { const q = S.motor.bucle, a = (q[0] - tA) / 960 * ppq; x.fillStyle = 'rgba(69,227,238,.09)'; x.fillRect(a, 0, (q[1] - q[0]) / 960 * ppq, h); }
  for (const q of J) {
    const al = (altoTramo(q, 1) + 20) * e, oye = S.motor.oye(q.i); x.fillStyle = oye ? '#5fe39a' : GRIS; x.font = `700 ${14 * Math.max(.9, e)}px ${F}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(q.n + (oye ? '' : ' (en silencio)'), 6, y + 9 * e);
    tramo(x, q, d, y + 20 * e, Math.max(0, tA), tB, ppq, e, ahora, w); const yT = y + 47 * e;
    x.strokeStyle = 'rgba(69,227,238,.9)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, yT - 12 * e); x.lineTo(px, yT + 104 * e); x.stroke();
    x.fillStyle = '#0c1116e6'; x.fillRect(0, yT - 12 * e, 25 * e, 116 * e); x.fillStyle = GRIS; x.font = `600 ${11.5 * e}px ${F}`; x.textAlign = 'left'; CU.forEach((s, i) => x.fillText(s, 4, yT + i * 18.5 * e));
    if (!oye) { x.fillStyle = 'rgba(12,17,22,.62)'; x.fillRect(0, y + 18 * e, w, al - 18 * e); } y += al;
  }
  return t => tA + t / ppq * 960;
}

export function hoja(cv, S, ahora, zoom) { // la tablatura entera por renglones
  const L = lienzo(cv); if (!L) return; const { x, w, h } = L, e = zoom, al = altoTramo(S, e) + 16 * e, B = S.c.bars, key = w + '/' + e;
  if (S.hk !== key) { S.hk = key; S.filas = []; let i = 0; while (i < B.length) { let j = i, q = 0; const cab = (w - 26) / (S.ppq * e * .72) * 960; do { q += B[j].len; j++; } while (j < B.length && q + B[j].len <= cab); S.filas.push({ a: B[i].t, b: B[j - 1].t + B[j - 1].len, len: Math.max(q, j === B.length ? cab : q) }); i = j; } }
  let k = S.filas.findIndex(f => ahora < f.b); if (k < 0) k = S.filas.length - 1;
  const caben = Math.max(1, Math.floor(h / al)), pag = Math.floor(k / caben) * caben, filas = S.filas.slice(pag, pag + caben);
  filas.forEach((f, i) => {
    const y = 6 + i * al, ppq = (w - 22) / f.len * 960; x.save();
    if (S.motor.bucle) { const [a, b] = S.motor.bucle, p = Math.max(a, f.a), q = Math.min(b, f.b); if (q > p) { x.fillStyle = 'rgba(69,227,238,.09)'; x.fillRect(8 + (p - f.a) / 960 * ppq, y, (q - p) / 960 * ppq, al - 8); } }
    const T = tramo(x, S, 8, y, f.a, f.b, ppq, e, ahora, w);
    if (ahora >= f.a && ahora < f.b) { const q = T.X(ahora) + 13 * e; x.strokeStyle = COL.m; x.lineWidth = 2; x.beginPath(); x.moveTo(q, T.yT - 12); x.lineTo(q, T.yB + 12); x.stroke(); } x.restore();
  });
  return (px, py) => { const f = filas[Math.floor((py - 6) / al)]; return f && f.a + (px - 8) / ((w - 22) / f.len); };
}

export function resumen(cv, S, ahora) { // cuánto suena en cada momento, de principio a fin
  const L = lienzo(cv); if (!L) return; const { x, w, h } = L, n = Math.floor(w / 4);
  if (S.rk !== n) { S.rk = n; S.barras = Array.from({ length: n }, () => ({ b: 0, m: 0, a: 0, r: 0 })); for (const q of S.r.notas) S.barras[Math.min(n - 1, Math.floor(q.t / S.r.fin * n))][q.voz] += q.voz === 'r' ? .35 : 1; S.bmx = Math.max(1, ...S.barras.map(b => b.b + b.m + b.a + b.r)); }
  if (S.motor.bucle) { x.fillStyle = 'rgba(69,227,238,.2)'; x.fillRect(S.motor.bucle[0] / S.r.fin * w, 0, (S.motor.bucle[1] - S.motor.bucle[0]) / S.r.fin * w, h); }
  S.barras.forEach((b, i) => { const t = b.b + b.m + b.a + b.r, v = Math.sqrt(t / S.bmx) * (h - 8); x.fillStyle = COL[['r', 'b', 'a', 'm'].reduce((p, q) => b[q] > b[p] ? q : p, 'm')]; x.globalAlpha = i / n * S.r.fin <= ahora ? .95 : .38; x.fillRect(i * 4 + .5, (h - Math.max(1.5, v)) / 2, 2.6, Math.max(1.5, v)); });
  x.globalAlpha = 1; x.fillStyle = '#fff'; x.fillRect(Math.min(w - 2, ahora / S.r.fin * w), 0, 2, h);
}

const punto = (x, a, b, R, col, tx, lleno, br = 1) => {
  if (lleno) { const g = x.createRadialGradient(a, b, R * .4, a, b, R * 2.3); g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00'); x.globalAlpha = br; x.fillStyle = g; x.beginPath(); x.arc(a, b, R * 2.3, 0, 7); x.fill(); x.globalAlpha = 1; }
  x.beginPath(); x.arc(a, b, R, 0, 7); if (lleno) { x.fillStyle = col; x.fill(); } else { x.setLineDash([3, 3]); x.strokeStyle = col; x.lineWidth = 1.6; x.globalAlpha = .75; x.stroke(); x.setLineDash([]); }
  if (tx) { x.fillStyle = lleno ? '#0a0f13' : col; x.font = `800 ${R * 1.25}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tx, a, b + .8); } x.globalAlpha = 1;
};
// notas que se están pisando ahora y las que vienen
export function manos(S, ahora) {
  const G = S.r.G; let i = lb(G, ahora + 1) - 1; const cur = G[i], viva = []; const us = new Set();
  for (let j = i; j >= 0 && j > i - 40; j--) for (const n of G[j].n) if (!us.has(n.s)) { us.add(n.s); if (n.t + n.d > ahora) viva.push(n); }
  const sig = G[i + 1]; return { i, cur, viva, sig };
}
const ventana = (S, M) => { let a = M.viva.concat(M.sig?.n || []).filter(n => n.f > 0).map(n => n.f); if (!a.length) a = [S.v0 || 1]; const mi = Math.min(...a), ma = Math.max(...a); let v = S.v0 || 1; if (ma <= 5) v = 1; else if (mi < v || ma > v + 4) v = Math.max(1, ma - mi <= 4 ? mi : ma - 4); return S.v0 = v; };

export function guitarra(cv, S, ahora, M) { // de frente, con el brazo hacia arriba (como las figuras de acordes)
  const L = lienzo(cv); if (!L) return; const { x, w, h } = L, cx = w / 2, bw = Math.min(170, w * .375), sep = bw / 6, hB = h * .66, SX = s => cx + (s - 2.5) * sep, v = ventana(S, M), alto = hB / 5.4, FY = f => (f - v + 1.2) * alto;
  const fk = w + '/' + h; if (S.gk !== fk) { // el cuerpo de madera se pinta una sola vez
    S.gk = fk; const o = S.gf = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1); o.width = w * d; o.height = h * d; const y = o.getContext('2d'); y.scale(d, d);
    const W = Math.min(w * .465, 235), t = hB - 20; y.beginPath(); const P = new Path2D(); P.moveTo(cx - bw / 2, t); P.bezierCurveTo(cx - W * .75, t - 14, cx - W * .98, t + h * .08, cx - W * .86, t + h * .24); P.bezierCurveTo(cx - W * .8, t + h * .34, cx - W * 1.02, t + h * .42, cx - W, h + 30); P.lineTo(cx + W, h + 30); P.bezierCurveTo(cx + W * 1.02, t + h * .42, cx + W * .8, t + h * .34, cx + W * .86, t + h * .24); P.bezierCurveTo(cx + W * .95, t + h * .08, cx + W * .72, t - 14, cx + bw / 2, t); P.closePath();
    const g = y.createRadialGradient(cx, h * .95, 20, cx, h * .9, W * 1.25); g.addColorStop(0, '#8a5428'); g.addColorStop(.55, '#4d2c17'); g.addColorStop(1, '#1b100a'); y.fillStyle = g; y.fill(P); y.save(); y.clip(P); y.strokeStyle = 'rgba(0,0,0,.13)'; for (let q = -W; q < W; q += 5) { y.lineWidth = 1 + (q * 7 % 3 + 3) % 3 * .5; y.beginPath(); y.moveTo(cx + q, t - 20); y.lineTo(cx + q * 1.02, h); y.stroke(); } y.restore(); y.strokeStyle = '#d9b98c'; y.lineWidth = 2; y.stroke(P);
    const R = Math.min(bw * .62, h * .21), by = hB + R * .62; y.fillStyle = '#080605'; y.beginPath(); y.arc(cx, by, R, 0, 7); y.fill(); for (const [k, c] of [[5, '#d9b98c'], [9, '#2b1a10'], [12, '#d9b98c']]) { y.strokeStyle = c; y.lineWidth = 2; y.beginPath(); y.arc(cx, by, R + k, 0, 7); y.stroke(); }
    const n = y.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0); n.addColorStop(0, '#1a1210'); n.addColorStop(.5, '#33241d'); n.addColorStop(1, '#1a1210'); y.fillStyle = n; y.fillRect(cx - bw / 2, 0, bw, hB);
  }
  x.drawImage(S.gf, 0, 0, w, h);
  for (let f = v - 1; f <= v + 5; f++) { const y = FY(f); if (y < 0 || y > hB) continue; x.fillStyle = f === 0 ? '#f1e6d0' : '#a9b0b5'; x.fillRect(cx - bw / 2, y - (f ? 1 : 3), bw, f ? 2 : 5); }
  x.textBaseline = 'middle'; for (let f = v; f < v + 5; f++) { const y = FY(f) - alto / 2; x.fillStyle = '#d5dee5'; x.font = `600 13px ${F}`; x.textAlign = 'right'; x.fillText(f, cx - bw / 2 - 8, y); if ([3, 5, 7, 9, 15, 17].includes(f) || f === 12) { x.fillStyle = 'rgba(230,220,200,.25)'; x.beginPath(); x.arc(cx, y, 4, 0, 7); x.fill(); } }
  const vib = new Set(M.viva.map(n => n.s)); for (let s = 0; s < 6; s++) { x.strokeStyle = vib.has(s) ? '#fff' : s < 3 ? '#c9a877' : '#c9d2d8'; x.lineWidth = 2.6 - s * .33 + (vib.has(s) ? .6 : 0); x.beginPath(); x.moveTo(SX(s), 0); x.lineTo(SX(s), h); x.stroke(); }
  const R = Math.min(alto * .42, sep * .47); const cj = M.cur?.ceja;
  if (cj && M.viva.filter(n => n.f === cj).length > 1) { const z = M.viva.filter(n => n.f === cj).map(n => n.s); x.strokeStyle = 'rgba(69,227,238,.4)'; x.lineWidth = R * 1.7; x.lineCap = 'round'; x.beginPath(); x.moveTo(SX(Math.min(...z)), FY(cj) - alto / 2); x.lineTo(SX(Math.max(...z)), FY(cj) - alto / 2); x.stroke(); }
  if (M.sig) for (const n of M.sig.n) if (n.f > 0 && !M.viva.some(q => q.s === n.s && q.f === n.f)) punto(x, SX(n.s), FY(n.f) - alto / 2, R, '#9fb3c1', '', false);
  for (const n of M.viva) if (n.f > 0) punto(x, SX(n.s), FY(n.f) - alto / 2, R, COL.m, n.iz || '', true, Math.max(.3, 1 - (ahora - n.t) / n.d));
  const go = S.r.golpes[lb(S.r.golpes, ahora + 1) - 1]; if (go && ahora - go.t < 420) { const p = go.k === 'mástil' ? [cx, hB * .82] : go.k === 'caja' ? [cx - bw * .95, h - 26] : [cx + bw * .95, h - 26]; punto(x, ...p, 17, COL.r, '', true, 1 - (ahora - go.t) / 420); x.fillStyle = '#0a0f13'; x.font = `700 11px ${F}`; x.textAlign = 'center'; x.fillText(go.k, p[0], p[1] + 1); }
  const g = M.cur; if (g && ahora < g.t + g.d) { const y = hB + Math.min(bw * .62, h * .21) * .62, br = Math.max(.25, 1 - (ahora - g.t) / 900);
    if (g.ras) { x.globalAlpha = .4 + br * .6; x.strokeStyle = COL.r; x.lineWidth = 5; const a = SX(0) - 10, b = SX(5) + 10, [p, q] = g.dir > 0 ? [a, b] : [b, a], s = Math.sign(q - p); x.lineCap = 'round'; x.beginPath(); x.moveTo(p, y); x.lineTo(q, y); x.moveTo(q - 12 * s, y - 9); x.lineTo(q, y); x.lineTo(q - 12 * s, y + 9); x.stroke(); x.globalAlpha = 1; }
    else g.n.forEach((n) => n.der && punto(x, SX(n.s), y, Math.min(14, sep * .47), COL.b, n.der, true, br)); }
}

export function mastil(cv, S, ahora, M) { // acostado, mismo orden que la tablatura
  const L = lienzo(cv); if (!L) return; const { x, w, h } = L, iz = 34, N = Math.max(12, Math.min(19, Math.max(...S.r.notas.map(n => n.f)))), an = (w - iz - 6) / N, yT = 22, sep = (h - yT - 14) / 5, Y = s => yT + (5 - s) * sep, X = f => f ? iz + (f - .5) * an : 17;
  const g = x.createLinearGradient(0, yT, 0, h); g.addColorStop(0, '#241814'); g.addColorStop(.5, '#38271f'); g.addColorStop(1, '#1f1410'); x.fillStyle = g; x.fillRect(iz, yT - 9, w - iz, h - yT + 4);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let f = 0; f <= N; f++) { x.fillStyle = f ? '#8d959b' : '#f1e6d0'; x.fillRect(iz + f * an - (f ? 1 : 3), yT - 9, f ? 2 : 5, h - yT + 4); if (f) { x.fillStyle = '#c3ced6'; x.font = `600 12px ${F}`; x.fillText(f, iz + (f - .5) * an, 6); if ([3, 5, 7, 9, 15, 17].includes(f)) { x.fillStyle = 'rgba(230,220,200,.22)'; x.beginPath(); x.arc(iz + (f - .5) * an, Y(2.5), 4, 0, 7); x.fill(); } if (f === 12) for (const s of [1.5, 3.5]) { x.fillStyle = 'rgba(230,220,200,.22)'; x.beginPath(); x.arc(iz + (f - .5) * an, Y(s), 4, 0, 7); x.fill(); } } }
  const R = Math.min(sep * .62, an * .4, 15), vib = new Set(M.viva.map(n => n.s));
  for (let s = 0; s < 6; s++) { x.strokeStyle = vib.has(s) ? '#fff' : s < 3 ? '#c9a877' : '#c9d2d8'; x.lineWidth = 2.6 - s * .33; x.beginPath(); x.moveTo(iz, Y(s)); x.lineTo(w, Y(s)); x.stroke(); if (!vib.has(s)) { x.fillStyle = GRIS; x.font = `600 12px ${F}`; x.fillText(CU[5 - s], 15, Y(s)); } }
  if (M.sig) for (const n of M.sig.n) if (!M.viva.some(q => q.s === n.s && q.f === n.f)) punto(x, X(n.f), Y(n.s), R, '#9fb3c1', '', false);
  for (const n of M.viva) punto(x, X(n.f), Y(n.s), R, COL[n.voz], n.f ? n.iz || '' : '0', true, Math.max(.3, 1 - (ahora - n.t) / n.d));
}

export const golpeEn = (S, t) => lb(S.r.golpes, t + 1) - 1;
export function acordeSVG(fr) { // figura del acorde para el análisis
  const ok = fr.filter(f => f > 0), b = Math.max(...ok) > 4 ? Math.min(...ok) : 1; let s = '';
  for (let i = 0; i < 6; i++) s += `<path d="M${18 + i * 12} 20V80" stroke="#93a1ad"/>`; for (let i = 0; i < 6; i++) s += `<path d="M18 ${20 + i * 12}H78" stroke="#93a1ad" stroke-width="${i || b > 1 ? 1 : 4}"/>`;
  if (b > 1) s += `<text x="13" y="31" text-anchor="end" font-size="12" fill="#f3f6f8">${b}</text>`;
  fr.forEach((f, i) => { const X = 18 + i * 12; s += f > 0 ? `<circle cx="${X}" cy="${26 + (f - b) * 12}" r="5" fill="#45e3ee"/>` : `<text x="${X}" y="14" text-anchor="middle" font-size="12" fill="#c3ced6">${f ? '×' : '○'}</text>`; });
  return `<svg viewBox="0 0 88 86" aria-hidden="true">${s}</svg>`;
}
