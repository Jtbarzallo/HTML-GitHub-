// Dos piezas para empezar sin subir nada. «Romance» es una melodía tradicional de dominio público.
const s6 = { e: 5, B: 4, G: 3, D: 2, A: 1, E: 0 }, AF = [40, 45, 50, 55, 59, 64];
const nn = (t, d, s, f, x) => ({ t, d, s, f, m: AF[s] + f, v: .7, ...x });
function romance() {
  // por compás: melodía (1ª cuerda), traste en 2ª y 3ª, bajo [cuerda, traste]
  const C = [[[7, 7, 7], 0, 0, 'E', 0], [[7, 5, 3], 0, 0, 'E', 0], [[3, 2, 0], 0, 0, 'E', 0], [[0, 3, 7], 0, 0, 'E', 0], [[12, 12, 12], 0, 0, 'E', 0], [[12, 10, 8], 0, 0, 'E', 0], [[8, 7, 5], 5, 5, 'A', 0], [[5, 7, 8], 5, 5, 'A', 0],
    [[7, 8, 7], 7, 8, 'E', 7], [[11, 8, 7], 7, 8, 'E', 7], [[7, 5, 3], 0, 0, 'E', 0], [[3, 2, 0], 0, 0, 'E', 0], [[2, 2, 2], 0, 2, 'A', 2], [[2, 3, 2], 0, 2, 'A', 2], [[0, 0, 0], 0, 0, 'E', 0], [[0, 0, 0], 0, 0, 'E', 0]];
  const n = [], bars = [], ac = []; const N = ['Em', 'Em', 'Em', 'Em', 'Em', 'Em', 'Am', 'Am', 'B7', 'B7', 'Em', 'Em', 'B7', 'B7', 'Em', 'Em']; let t = 0;
  for (let r = 0; r < 2; r++) C.forEach(([m, b, g, bc, bf], i) => {
    bars.push({ t, len: 2880, num: 3, den: 4 }); ac.push({ t, n: N[i] });
    n.push(nn(t, 2880, s6[bc], bf, { v: .75, de: 0 }));
    if (r && i === 15) { n.push(nn(t, 2880, 5, 0, { v: .9, de: 3 }), nn(t, 2880, 4, 0, { de: 2 }), nn(t, 2880, 3, 0, { de: 1 })); }
    else m.forEach((f, q) => { const u = t + q * 960; n.push(nn(u, 960, 5, f, { v: .95, de: 3 }), nn(u + 320, 640, 4, b, { v: .5, de: 2 }), nn(u + 640, 320, 3, g, { v: .5, de: 1 })); });
    t += 2880;
  });
  n.sort((a, b) => a.t - b.t || a.s - b.s);
  return { titulo: 'Romance', artista: 'Tradicional', bars, tempos: [{ t: 0, bpm: 92 }], acordes: ac, letra: [], pistas: [{ nombre: 'Guitarra', prog: 24, notas: n, golpes: [], af: AF, capo: 0 }] };
}
function rumba() {
  const F = { Am: [-1, 0, 2, 2, 1, 0], G: [3, 2, 0, 0, 0, 3], F: [1, 3, 3, 2, 1, 1], E: [0, 2, 2, 1, 0, 0] }, n = [], bars = [], ac = []; let t = 0;
  const P = [[0, 1], [480, 1], [720, -1], [960, 0], [1440, -1], [1920, 1], [2160, -1], [2400, -1], [2880, 0], [3360, -1]];
  const R = [[0, 5, 0], [480, 4, 3], [960, 4, 1], [1440, 4, 0], [1920, 3, 2], [2400, 4, 0], [2880, 4, 1], [3360, 4, 3]];
  const ras = (a, u, d, x) => F[a].forEach((f, s) => { if (f >= 0) n.push(nn(u, d, s, f, x)); });
  const bar = a => { bars.push({ t, len: 3840, num: 4, den: 4 }); ac.push({ t, n: a }); };
  for (let v = 0; v < 3; v++) for (const a of ['Am', 'G', 'F', 'E']) {
    bar(a);
    if (v === 1 && a !== 'E') { // vuelta punteada: bajo + arpegio
      const [b, k] = a === 'Am' ? [1, 0] : a === 'G' ? [0, 3] : [0, 1]; n.push(nn(t, 1920, b, k, { v: .8 }), nn(t + 1920, 1920, 2, F[a][2], { v: .7 }));
      R.forEach(([u, s, f]) => { if (a !== 'Am') f = F[a][s]; if (s > 2) n.push(nn(t + u, 480, s, f, { v: s === 5 ? .9 : .65 })); });
    } else P.forEach(([u, d]) => d ? ras(a, t + u, 460, { br: d, v: u % 960 ? .6 : .85 }) : ras(a, t + u, 200, { br: 1, x: 1, v: .8 }));
    t += 3840;
  }
  bar('Am'); ras('Am', t, 3840, { br: 1, v: .9 });
  n.sort((a, b) => a.t - b.t || a.s - b.s);
  return { titulo: 'Rumba en La menor', artista: 'Ejercicio de rasgueo', bars, tempos: [{ t: 0, bpm: 104 }], acordes: ac, letra: [], pistas: [{ nombre: 'Guitarra', prog: 24, notas: n, golpes: [], af: AF, capo: 0 }] };
}
export const DEMOS = [{ id: 'demo-romance', titulo: 'Romance', sub: 'Punteo y arpegio · tradicional', hacer: romance }, { id: 'demo-rumba', titulo: 'Rumba en La menor', sub: 'Rasgueo con golpes y una vuelta punteada', hacer: rumba }];
