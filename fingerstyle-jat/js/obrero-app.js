// Solo en la aplicación de Android: el celular ya separó y escuchó; aquí se arma la canción con esas notas.
import { oir } from './escuchar.js';
const baja = async u => { const r = await fetch(u); if (!r.ok) throw Error('Falta un pedazo de la canción'); return new Float32Array(await r.arrayBuffer()); };
onmessage = async ({ data: { id, solo } }) => { try {
  const u = new URL(`../pistas/${id}/`, import.meta.url).href, P = {}; for (const k of ['bateria', 'bajo', 'otros', 'voz', 'guitarra', 'piano']) P[k] = await baja(u + k + '.f32');
  postMessage({ c: await oir(P, null, null, () => { }, { solo, cu: async k => { const x = await baja(u + k + '.not'), m = x.length / 2; return { F: x.subarray(0, m), O: x.subarray(m), nT: m / 88 }; } }) });
} catch (e) { postMessage({ e: String(e?.message || e) }); } };
