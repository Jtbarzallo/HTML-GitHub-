// Canciones guardadas en el celular + archivo de respaldo que sobrevive si se borran los datos del navegador.
let db; const mem = new Map();
const abrir = () => db ||= new Promise(ok => { try { const r = indexedDB.open('fingerstyle-jat', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
const op = async (modo, f) => { const d = await abrir(); if (!d) return null; return new Promise((ok, mal) => { const t = d.transaction('c', modo), r = f(t.objectStore('c')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
export const lista = async () => { let l = null; try { l = await op('readonly', s => s.getAll()); } catch { } const m = new Map((l || []).map(x => [x.id, x])); for (const [k, v] of mem) m.set(k, v); return [...m.values()].sort((a, b) => b.fecha - a.fecha); };
export const guardar = async c => { try { if (await op('readwrite', s => s.put(c)) === null) mem.set(c.id, c); } catch { mem.set(c.id, c); } };
export const borrar = async id => { mem.delete(id); try { await op('readwrite', s => s.delete(id)); } catch { } };
export const pref = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('fsj-' + k)); localStorage.setItem('fsj-' + k, JSON.stringify(v)); } catch { return null; } };
const a64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
export async function bajar(filename, data, type) {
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
  for (const c of j.canciones) if (typeof c.id === 'string' && typeof c.bytes === 'string') { await guardar({ id: c.id, nombre: String(c.nombre), titulo: String(c.titulo), fecha: +c.fecha || 0, bytes: Uint8Array.from(atob(c.bytes), q => q.charCodeAt(0)), ...(c.c?.pistas && c.c?.bars?.length && c.c?.tempos?.length ? { c: c.c } : {}) }); n++; u = c.id; } return { n, u };
}
