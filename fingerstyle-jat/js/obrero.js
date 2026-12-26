// Trabaja aparte para no trabar la pantalla: separa la canción en 6 pistas (HT-Demucs 6) y escucha las notas de cada una (Basic Pitch).
import * as ort from '../motor/ort.wasm.min.mjs';
import { oir } from './escuchar.js';
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('../motor/', import.meta.url).href; ort.env.logLevel = 'error';
const N = 343980, ENC = N / 8, PASO = N - ENC, NOM = ['bateria', 'bajo', 'otros', 'voz', 'guitarra', 'piano'];
const decir = (p, t) => postMessage({ p, t }), OP = { graphOptimizationLevel: 'disabled', enableCpuMemArena: false, enableMemPattern: false };
const bajar = async (l, p0, p1) => { const v = []; let k = 0; for (const f of l) { const r = await fetch(new URL('../motor/' + f, import.meta.url)); if (!r.ok) throw Error('motor'); const q = r.body.getReader(); for (;;) { const { done, value } = await q.read(); if (done) break; v.push(value); k += value.length; if (p1) decir(p0 + (p1 - p0) * Math.min(1, k / 63.4e6), 'Bajando el separador (solo la primera vez)'); } } const o = new Uint8Array(k); let i = 0; for (const x of v) { o.set(x, i); i += x.length; } return o; };

// pasadas: con 2 se corre medio pedazo y se promedia. Medido el 26 dic 2026: tarda el doble y casi no mejora (0,1 a 0,2 dB), por eso va con 1
async function separar(L, R, pasadas) {
  const n = L.length, m = n >> 1, P = NOM.map(() => new Float32Array(m + 1));
  const s = await ort.InferenceSession.create(await bajar(['seis0.bin', 'seis1.bin'], 0, .06), OP); const t0 = performance.now(); let h = 0; const lista = [];
  for (let q = 0; q < pasadas; q++) { const c = -q * 2 * Math.round(PASO / pasadas / 2), k = Math.max(1, Math.ceil((n - c - ENC) / PASO)); for (let i = 0; i < k; i++) lista.push([c + i * PASO, i === 0, i === k - 1]); }
  for (const [ini, pri, ult] of lista) {
    const x = new Float32Array(2 * N), z = Math.max(0, -ini); x.set(L.subarray(ini + z, ini + N), z); x.set(R.subarray(ini + z, ini + N), N + z);
    const seg = h ? (performance.now() - t0) / h * (lista.length - h) / 1000 : 0; decir(.06 + .8 * h++ / lista.length, 'Separando los instrumentos' + (seg ? seg > 90 ? ` · faltan unos ${Math.ceil(seg / 60)} min` : ' · falta poco' : ''));
    const r = await s.run({ mix: new ort.Tensor('float32', x, [1, 2, N]) }), y = r.stems.data;
    for (let k = 0; k < 6; k++) { const a = k * 2 * N, d = P[k]; for (let j = z; j < N && ini + j + 1 < n; j += 2) { let v = (y[a + j] + y[a + j + 1] + y[a + N + j] + y[a + N + j + 1]) / 4; if (!pri && j < ENC) v *= j / ENC; if (!ult && j >= PASO) v *= 1 - (j - PASO) / ENC; d[(ini + j) >> 1] += v / pasadas; } }
    r.stems.dispose?.();
  }
  await s.release(); return Object.fromEntries(NOM.map((q, k) => [q, P[k]]));
}
onmessage = async ({ data: { L, R, pasadas = 1, prueba } }) => {
  try {
    const P = await separar(L, R, pasadas); if (prueba) postMessage({ P }); const s = await ort.InferenceSession.create(await bajar(['notas.bin']), { logSeverityLevel: 3 });
    const c = await oir(P, s, ort, (p, t) => decir(.86 + .14 * p, t)); await s.release(); postMessage({ c });
  } catch (e) { postMessage({ e: /memory|alloc/i.test(e) ? 'A este equipo le faltó memoria para separar la canción. Cierra otras aplicaciones, o hazlo en una computadora' : 'No se pudo separar la canción. ' + (e.message || e) }); }
};
