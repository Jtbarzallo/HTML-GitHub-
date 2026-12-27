// Separa la canción por pedazos. Cada pedazo terminado queda guardado: si se apaga la pantalla o se cierra la página, sigue donde quedó.
import * as G from './guardar.js';
const N = 343980, ENC = N / 8, PASO = N - ENC, M = N / 2, NOM = ['bateria', 'bajo', 'otros', 'voz', 'guitarra', 'piano'];
export let activo = null; // trabajo en marcha: { id, p, t }
let gente = [], cortar;
export const pausar = () => { gente.forEach(w => w.terminate()); gente = []; cortar?.(null); };
async function motor(f, avisa) { // el separador pesa 63 MB: se guarda para no bajarlo otra vez
  const u = new URL('../motor/' + f, import.meta.url).href; let k = null; try { k = await caches.open('fsj-motor'); const r = await k.match(u); if (r) return new Uint8Array(await r.arrayBuffer()); } catch { }
  const r = await fetch(u); if (!r.ok) throw Error('No se pudo bajar el separador. Revisa el internet'); const v = [], q = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await q.read(); if (done) break; v.push(value); n += value.length; avisa?.(n); }
  const o = new Uint8Array(n); n = 0; for (const x of v) { o.set(x, n); n += x.length; } try { await k?.put(u, new Response(o)); } catch { } return o;
}
const obrero = () => { const w = new Worker(new URL('obrero.js', import.meta.url), { type: 'module' }); gente.push(w); return w; };

// j: { id, nombre, bytes }. Devuelve la canción oída, o null si se pausó.
export async function separar(j, L, R, movil, decir) {
  const n = L.length, total = Math.max(1, Math.ceil((n - ENC) / PASO)), va = activo = { id: j.id, p: 0, t: '' }, di = (p, t) => { if (activo !== va) return; va.p = p; va.t = t; decir(p, t); };
  let pausa; const alto = new Promise(ok => pausa = cortar = ok);
  const trabajo = async () => {
    const hechas = new Set(await G.partes(j.id)), faltan = []; for (let i = 0; i < total; i++) if (!hechas.has(i)) faltan.push(i);
    const cab = (navigator.hardwareConcurrency || 2) >> 1, mem = navigator.deviceMemory || 4;
    // si la vez pasada se cayó sin terminar ni un pedazo, fue por memoria: va de uno en uno
    let k = j.desde === hechas.size ? 1 : Math.max(1, Math.min(cab, mem < 4 ? 1 : movil || mem < 8 ? 2 : 3, faltan.length));
    j.desde = hechas.size; j.total = total; j.hechas = hechas.size; await G.trabajo(j);
    if (faltan.length) {
      di(.06 * hechas.size / total, 'Preparando el separador'); let b0 = 0; const av = b => di(.06 * Math.min(1, (b0 + b) / 63.4e6), 'Bajando el separador (solo la primera vez)');
      const a = await motor('seis0.bin', av); b0 = a.length; const b = await motor('seis1.bin', av), red = new Uint8Array(a.length + b.length); red.set(a); red.set(b, a.length); if (activo !== va) return null;
      const t0 = performance.now(); let nuevas = 0;
      const cuenta = () => { const s = nuevas ? (performance.now() - t0) / nuevas * (total - j.hechas) / 1000 : 0; di(.06 + .8 * j.hechas / total, `Separando los instrumentos: ${j.hechas} de ${total} pedazos` + (s ? s > 90 ? ` · faltan unos ${Math.ceil(s / 60)} min` : ' · falta poco' : '')); }; cuenta();
      await new Promise((ok, mal) => {
        let vivos = k; const lanzar = () => {
          const w = obrero(); let i = -1; const sale = e => { w.terminate(); gente = gente.filter(x => x !== w); if (i >= 0) faltan.unshift(i); vivos--; if (vivos < 1) mal(Error(/memory|alloc|range/i.test(e) ? 'A este equipo le faltó memoria. Cierra otras aplicaciones y pestañas y toca «Seguir»: lo hecho está guardado' : 'La separación se detuvo. Lo hecho está guardado: toca «Seguir»')); };
          const dar = () => {
            if (!faltan.length) { w.terminate(); gente = gente.filter(x => x !== w); i = -1; if (--vivos < 1) j.hechas === total ? ok() : mal(Error('La separación se detuvo')); return; }
            i = faltan.shift(); const ini = i * PASO, x = new Float32Array(2 * N); x.set(L.subarray(ini, ini + N)); x.set(R.subarray(ini, ini + N), N); w.postMessage({ x }, [x.buffer]);
          };
          w.onerror = e => sale(e.message); w.onmessage = async ({ data: d }) => { if (d.e) return sale(d.e); if (d.y) { const q = i; i = -1; try { await G.ponParte(j.id, q, d); } catch (e) { return mal(e); } if (activo !== va) return; j.hechas++; nuevas++; cuenta(); G.trabajo(j).catch(() => { }); } dar(); };
          const c = red.slice(); w.postMessage({ red: c }, [c.buffer]);
        }; for (let q = 0; q < k; q++) lanzar();
      });
    }
    di(.86, 'Uniendo los pedazos'); const P = NOM.map(() => new Float32Array((n >> 1) + 1));
    for (let i = 0; i < total; i++) { const d = await G.parte(j.id, i), ini = i * PASO, pri = !i, ult = i === total - 1; if (!d) throw Error('Falta un pedazo guardado. Toca «Seguir»'); for (let k = 0; k < 6; k++) { const o = P[k], g = d.g[k] / 32767; for (let q = 0; q < M; q++) { const jj = 2 * q; if (ini + jj + 1 >= n) break; let v = d.y[k * M + q] * g; if (!pri && jj < ENC) v *= jj / ENC; if (!ult && jj >= PASO) v *= 1 - (jj - PASO) / ENC; o[(ini + jj) >> 1] += v; } } }
    const T = Object.fromEntries(NOM.map((q, k) => [q, P[k]])); if (window.PRUEBA) window.PISTAS = Object.fromEntries(NOM.map((q, k) => [q, P[k].slice()]));
    const notas = await motor('notas.bin'), w = obrero();
    return new Promise((ok, mal) => { w.onerror = e => mal(Error('No se pudo escuchar la canción. ' + (e.message || ''))); w.onmessage = ({ data: d }) => { if (d.c) ok(d.c); else if (d.e) mal(Error('No se pudo escuchar la canción. ' + d.e)); else di(.86 + .14 * d.p, d.t); }; w.postMessage({ P: T, notas }, P.map(x => x.buffer)); });
  };
  try { return await Promise.race([trabajo(), alto]); } finally { gente.forEach(w => w.terminate()); gente = []; if (activo === va) activo = null; if (cortar === pausa) cortar = null; }
}
