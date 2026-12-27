// Trabaja aparte para no trabar la pantalla: separa un pedazo en 6 pistas (HT-Demucs 6) o escucha las notas de cada pista (Basic Pitch).
import * as ort from '../motor/ort.wasm.min.mjs';
import { oir } from './escuchar.js';
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('../motor/', import.meta.url).href; ort.env.logLevel = 'error';
const N = 343980, M = N / 2; let s;
onmessage = async ({ data: { red, x, P, notas } }) => {
  try {
    if (red) { s = await ort.InferenceSession.create(red, { graphOptimizationLevel: 'disabled', enableCpuMemArena: false, enableMemPattern: false }); postMessage({ listo: 1 }); }
    else if (x) { // sale en mono y a la mitad de muestras, en 16 bits para que guardarlo pese poco
      const r = await s.run({ mix: new ort.Tensor('float32', x, [1, 2, N]) }), z = r.stems.data, y = new Int16Array(6 * M), g = [], f = new Float32Array(M);
      for (let k = 0; k < 6; k++) { const a = k * 2 * N; let m = 1e-9; for (let q = 0; q < M; q++) { const j = a + 2 * q, v = f[q] = (z[j] + z[j + 1] + z[N + j] + z[N + j + 1]) / 4; m = Math.max(m, Math.abs(v)); } for (let q = 0; q < M; q++) y[k * M + q] = Math.round(f[q] / m * 32767); g.push(m); }
      r.stems.dispose?.(); postMessage({ y, g }, [y.buffer]);
    } else { const o = await ort.InferenceSession.create(notas, { logSeverityLevel: 3 }); postMessage({ c: await oir(P, o, ort, (p, t) => postMessage({ p, t })) }); }
  } catch (e) { postMessage({ e: String(e?.message || e) }); }
};
