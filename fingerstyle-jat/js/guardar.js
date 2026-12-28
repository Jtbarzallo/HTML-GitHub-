// Canciones guardadas en el celular + archivo de respaldo que sobrevive si se borran los datos del navegador.
export const JAT = globalThis.JAT; // solo existe en la aplicación de Android
let db; const mem = new Map();
const abrir = () => db ||= new Promise(ok => { try { const r = indexedDB.open('fingerstyle-jat', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
const op = async (modo, f) => { const d = await abrir(); if (!d) return null; return new Promise((ok, mal) => { const t = d.transaction('c', modo), r = f(t.objectStore('c')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
export const lista = async () => { let l = null; try { l = await op('readonly', s => s.getAll()); } catch { } const m = new Map((l || []).map(x => [x.id, x])); for (const [k, v] of mem) m.set(k, v); return [...m.values()].sort((a, b) => b.fecha - a.fecha); };
export const guardar = async (c, sinCopia) => { try { if (await op('readwrite', s => s.put(c)) !== null) { if (JAT && !sinCopia) respaldar(c.id).then(() => pref('respaldo', c.fecha)).catch(() => { }); return true; } } catch { } mem.set(c.id, c); return false; }; // false: solo quedó en la memoria de esta visita
export const borrar = async id => { mem.delete(id); try { await op('readwrite', s => s.delete(id)); } catch { } };
// Trabajos a medias (separar una grabación): la canción y cada pedazo ya hecho. Va en otra base para no tocar la de las canciones.
let dbt; const memT = new Map(), abrirT = () => dbt ||= new Promise(ok => { try { const r = indexedDB.open('fingerstyle-jat-medias', 1); r.onupgradeneeded = () => { r.result.createObjectStore('j', { keyPath: 'id' }); r.result.createObjectStore('p'); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
const opT = async (al, modo, f) => { const d = await abrirT(); if (!d) return null; return new Promise((ok, mal) => { const t = d.transaction(al, modo), r = f(t.objectStore(al)); t.oncomplete = () => ok({ r: r.result }); t.onerror = t.onabort = () => mal(t.error); }); };
const rango = id => IDBKeyRange.bound([id, 0], [id, 1e6]);
export const trabajo = async j => { try { if (await opT('j', 'readwrite', s => s.put(j))) return true; } catch { } memT.set(j.id, j); return false; };
export const medias = async () => { let l = []; try { l = (await opT('j', 'readonly', s => s.getAll()))?.r || []; } catch { } for (const [k, v] of memT) if (typeof k === 'string' && !k.includes('/') && !l.some(x => x.id === k)) l.push(v); return l; };
export const partes = async id => { let l = []; try { l = ((await opT('p', 'readonly', s => s.getAllKeys(rango(id))))?.r || []).map(k => k[1]); } catch { } for (const k of memT.keys()) if (k.startsWith(id + '/')) l.push(+k.split('/')[1]); return l; };
export const ponParte = async (id, i, { y, g }) => { try { if (await opT('p', 'readwrite', s => s.put({ y, g }, [id, i]))) return; } catch { } memT.set(id + '/' + i, { y, g }); };
export const parte = async (id, i) => memT.get(id + '/' + i) || (await opT('p', 'readonly', s => s.get([id, i])))?.r;
export const quitarMedia = async id => { for (const k of [...memT.keys()]) if (k === id || k.startsWith(id + '/')) memT.delete(k); try { await opT('j', 'readwrite', s => s.delete(id)); await opT('p', 'readwrite', s => s.delete(rango(id))); } catch { } };
export const pref = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('fsj-' + k)); localStorage.setItem('fsj-' + k, JSON.stringify(v)); } catch { return null; } };
const a64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
export function mandar(d) { const b = typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength); JAT.abrir(); for (let i = 0; i < b.length; i += 393216) JAT.trozo(a64(b.subarray(i, i + 393216))); }
export async function bajar(filename, data, type) {
  if (JAT) { mandar(data instanceof Blob ? await data.arrayBuffer() : data); if (!JAT.guardar(filename, type)) throw Error('No se pudo guardar en Descargas. Revisa el espacio del celular'); return; }
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) throw Error('Aquí no se puede descargar'); await d.save({ filename, data }); }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); }
}
export async function respaldar(solo) {
  const l = (await lista()).filter(c => !solo || c.id === solo), data = JSON.stringify({ app: 'fingerstyle-jat', version: 1, canciones: l.map(c => ({ ...c, bytes: a64(c.bytes) })) }), f = new Date(), p = n => String(n).padStart(2, '0');
  const filename = solo ? `Cancion lista ${l[0].titulo.replace(/[^\p{L}\p{N} ._-]/gu, ' ').trim()}.json` : `Respaldo Fingerstyle JAT ${f.getFullYear()}-${p(f.getMonth() + 1)}-${p(f.getDate())}.json`;
  await bajar(filename, data, 'application/json');
  if (!solo) pref('respaldo', l.length ? Math.max(...l.map(c => c.fecha)) : 0); return l.length;
}
export async function restaurar(tx) {
  const j = JSON.parse(tx); if (j.app !== 'fingerstyle-jat' || !Array.isArray(j.canciones)) throw Error('Ese archivo no es un respaldo de Fingerstyle JAT'); let n = 0, u;
  for (const c of j.canciones) if (typeof c.id === 'string' && typeof c.bytes === 'string') { await guardar({ id: c.id, nombre: String(c.nombre), titulo: String(c.titulo), fecha: +c.fecha || 0, bytes: Uint8Array.from(atob(c.bytes), q => q.charCodeAt(0)), ...(c.c?.pistas && c.c?.bars?.length && c.c?.tempos?.length ? { c: c.c } : {}), ...(c.mesa && typeof c.mesa === 'object' ? { mesa: c.mesa } : {}) }, true); if (c.mesa) pref('mesa-' + c.id, c.mesa); n++; u = c.id; } return { n, u };
}
