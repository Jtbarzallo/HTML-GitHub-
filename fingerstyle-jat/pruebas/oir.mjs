// Oye las pistas ya separadas y escribe la canción lista: node oir.mjs CARPETA SALIDA.json [CANCION.mp3] [TITULO]
import fs from 'fs'; import path from 'path'; import * as ort from '../motor/ort.wasm.min.mjs'; import { oir } from '../js/escuchar.js';
const [D, sal, mp3, tit] = process.argv.slice(2), R = new URL('../motor/', import.meta.url); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = R.href; ort.env.wasm.wasmBinary = fs.readFileSync(new URL('ort-wasm-simd-threaded.wasm', R));
const P = {}; for (const k of ['voz', 'bajo', 'guitarra', 'piano', 'otros', 'bateria']) { const b = fs.readFileSync(`${D}/${k}.f32`); P[k] = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
const s = await ort.InferenceSession.create(fs.readFileSync(new URL('notas.bin', R)), { logSeverityLevel: 3 }), c = await oir(P, s, ort); c.titulo = tit || path.basename(mp3 || D).replace(/\.[^.]+$/, '');
fs.writeFileSync(sal, JSON.stringify({ app: 'fingerstyle-jat', version: 1, canciones: [{ id: 'c' + Date.now(), nombre: path.basename(mp3 || D), titulo: c.titulo, fecha: Date.now(), bytes: mp3 ? fs.readFileSync(mp3).toString('base64') : '', c }] }));
