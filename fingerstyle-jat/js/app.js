import { leer, TIPOS } from './leer.js';
import { arreglar, esGuitarra } from './digitar.js';
import { preparar, enEspanol, figura, nota, DEDOS, PC } from './analizar.js';
import { Motor, cargarSonidos, guitarraDe, salida } from './sonido.js';
import * as D from './dibujo.js';
import * as G from './guardar.js';
import * as Sep from './separar.js';
import { DEMOS } from './demos.js';
import { version, banda } from './version.js';
import { aMidi, aXml, aGp } from './exportar.js';
import * as P from './pistas.js';
import * as K from './carpeta.js';
import { grupos } from './digitar.js';
import * as A from './aprender.js';
import { porClave } from './cancionero.js';

const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
if (!HTMLElement.prototype.showPopover) { const a = $('aviso'); a.hidden = true; a.style.zIndex = 9; a.showPopover = () => { ($('hojaInf').open ? $('hojaInf') : document.body).append(a); a.hidden = false; }; a.hidePopover = () => { a.hidden = true; }; } // Android sin actualizar
guitarraDe(G.pref('guitarra') || 'acero');
const motor = new Motor(), S = { motor, ppq: 96, c: null, r: null, cual: 0 };
let hoja = !!G.pref('hoja'), zoom = G.pref('zoom') || 1.12, cuenta = G.pref('cuenta') ?? true, sucio = true, tAviso, aSitio;
const VOZ = [['b', 'Bajos'], ['m', 'Melodía'], ['a', 'Arpegio'], ['r', 'Rasgueo']], ORD = ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª'], IZ = ['', 'índice', 'medio', 'anular', 'meñique'];
const avisar = (t, ms = 4500) => { const a = $('aviso'); a.textContent = t; a.hidePopover(); a.showPopover(); clearTimeout(tAviso); tAviso = setTimeout(() => a.hidePopover(), ms); };
const pinta = () => { sucio = true; };

// —— Abrir una canción ——
function opciones(c) { // qué se puede tocar: cada guitarra, o un arreglo con toda la canción
  const o = [], mel = c.pistas.filter(p => !p.bateria && p.prog < 112), guis = mel.filter(esGuitarra);
  if (c.oido?.solo) return { o: [{ p: c.pistas[0], n: 'Tal como la toca el guitarrista' }], i: 0 };
  if (c.oido) { const v = version(c); if (v) return { o: [{ p: v, n: 'Fingerstyle: toda la canción en una guitarra' }, { p: version(c, false, true), n: 'Orquesta: imita también violines y tambores' }, { p: version(c, true), n: 'Fácil: solo melodía y bajo' }, ...mel.map((p, i) => ({ p, n: p.nombre || 'Pista ' + (i + 1) }))], i: 0 }; }
  const ar = mel.length > 1 || mel.length === 1 && !guis.length ? arreglar(c) : null;
  for (const p of guis.concat(mel.filter(p => !guis.includes(p)))) o.push({ p, n: p.nombre || 'Pista ' + (c.pistas.indexOf(p) + 1) });
  if (ar?.notas.length) o.push({ p: ar, n: 'Arreglo fingerstyle' });
  const val = x => Math.min(1500, x.p.notas.length) * (x.p.prog === 24 || x.p.prog === 25 || /acoust|acúst|cl[aá]sic|nylon|criolla/i.test(x.n) ? 2 : 1);
  const mejor = o.filter(x => guis.includes(x.p)).sort((a, b) => val(b) - val(a))[0];
  return { o, i: Math.max(0, mejor ? o.indexOf(mejor) : ar ? o.length - 1 : 0) };
}
function poner(c, id, audio) { A.parar(); motor.parar(); A.ponerLetra(c, id); if (S.url) URL.revokeObjectURL(S.url); S.url = null; motor.orig = null; motor.modo = 'g'; motor.compara = false; if (audio && c.oido && !c.oido.partitura) { S.url = URL.createObjectURL(new Blob([audio])); motor.orig = new Audio(S.url); motor.ini = c.oido.ini; } S.m = null; const { o, i } = conFinales(c, id, opciones(c)); S.c = c; S.op = o; S.id = id; $('bPistas').hidden = P.deMesa(c).length < 2; document.body.classList.toggle('varias', !$('bPistas').hidden); motor.voz = { b: true, m: true, a: true, r: true }; motor.banda = motor.sube = false; motor.vel = 1; S.pisada = null; elegir(i); $('titulo').textContent = c.titulo; G.pref('ultima', id); }
const resto = p => { const u = p.final || p.arreglo && !S.c.oido ? p.usa : [p]; return S.c.pistas.filter(q => !u.includes(q) && !q.armada); };
function elegir(i) {
  const v = motor.vel; S.juntas = null; S.cual = i; const p = S.op[i].p; S.r = preparar(S.c, p); S.hk = S.rk = S.gk = null; S.v0 = 1;
  motor.poner(S.c, S.r, resto(p)); motor.vel = v;
  // si las notas están muy juntas, se separan más para poder leerlas
  const dt = S.r.G.slice(1).map((g, k) => g.t - S.r.G[k].t).filter(x => x > 50).sort((a, b) => a - b); S.ppq = Math.max(70, Math.min(190, 30 * 960 / (dt[dt.length * .12 | 0] || 480)));
  const b = S.c.bars[0]; const afi = S.r.capo && S.r.notas[0] && S.r.notas[0].m - S.r.notas[0].f === S.r.af[S.r.notas[0].s] ? S.r.af.map(m => m - S.r.capo) : S.r.af; S.afi = afi.join() === '40,45,50,55,59,64' ? '' : afi.map(m => ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'][m % 12]).join(' '); $('datos').textContent = [S.afi ? 'Otra afinación' : '', S.r.capo ? 'Cejilla en ' + S.r.capo : '', Math.round(motor.bpm(0)) + ' BPM', b.num + '/' + b.den, S.r.capo ? '' : S.r.tono].filter(Boolean).join(' · ');
  voces(); botones(); pinta();
}
async function abrirBytes(bytes, nombre, guardado, lista) {
  if (lista) return poner(lista, guardado, bytes);
  const c = banda(await leer(bytes, nombre)), id = guardado || 'c' + Date.now() + Math.random().toString(36).slice(2, 6); poner(c, id);
  if (!guardado) await G.guardar({ id, nombre, titulo: c.titulo, fecha: Date.now(), bytes });
}
async function subir(fs) {
  let bien = 0; for (const f of fs) {
    if (f.size > 4e7) { avisar(`«${f.name}» pesa demasiado para ser una tablatura`); continue; }
    if (/\.json$/i.test(f.name)) { try { const { n, u } = await G.restaurar(await f.text()), z = (await G.lista()).find(c => c.id === u); if (z) await abrirBytes(z.bytes, z.nombre, z.id, z.c); $('hojaInf').close(); avisar(n > 1 ? `Recuperadas ${n} canciones` : 'Lista para tocar'); } catch { avisar('Ese archivo no es una canción de Fingerstyle JAT', 7000); } continue; }
    avisar('Abriendo ' + f.name + '…', 20000);
    try { await abrirBytes(new Uint8Array(await f.arrayBuffer()), f.name); bien++; } catch (e) { if (e.audio) { await grabacion(f); if (G.JAT) continue; return; } avisar(e.message, 8000); }
  }
  if (bien) { $('hojaInf').close(); const q = S.r.quitadas, a = S.op[S.cual]; avisar(P.deMesa(S.c).length > 1 ? `Lista. Trae ${P.deMesa(S.c).length} pistas: toca «Pistas» para escucharlas y escoger` : a.p.arreglo ? 'Lista. Armé la versión para guitarra con toda la canción' : q ? `Lista. Acomodé la música a la guitarra (${q} notas que una mano no alcanza quedaron fuera)` : 'Lista para tocar'); }
}

// —— Grabaciones: separar, escuchar y armar la versión de guitarra ——
let audioF; const MOVIL = /android|iphone|ipad|mobile/i.test(navigator.userAgent), sinExt = t => t.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(), pct = j => Math.round(100 * (j.hechas || 0) / (j.total || 1));
async function grabacion(f) {
  if (G.JAT) { G.mandar(await f.arrayBuffer()); G.JAT.separar('m' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), f.name); await vigila(); verFila(); $('aviso').hidePopover(); return; }
  audioF = f; $('aviso').hidePopover();
  mostrar('Pasar una grabación a guitarra', `<p>La aplicación separa la voz, el bajo, la batería, la guitarra, el piano y los demás instrumentos, escucha qué toca cada uno y arma una versión para una sola guitarra. Se hace una sola vez por canción.</p>
  ${MOVIL ? '<p><b>En el celular es lento y calienta.</b> En una computadora es mucho más rápido: abre allá esta misma aplicación, sube la canción y al terminar toca «Pasar al celular».</p>' : '<p>Tarda varios minutos. Deja esta pestaña abierta.</p>'}
  <p>El avance se guarda solo. Si se cierra a medio camino, al volver a abrir sigues donde quedó.</p>
  <button class="gr ${MOVIL ? '' : 'lleno'}" data-a="separar">${MOVIL ? 'Hacerlo aquí de todos modos' : 'Empezar'}</button>`);
}
const verAvance = () => mostrar('Pasando a guitarra', `<p id="oQue">${esc(Sep.activo?.t || 'Leyendo la canción')}</p><progress id="oBar" max="1" value="${Sep.activo?.p || 0}"></progress><p>El avance se va guardando. Puedes cerrar esta hoja: el trabajo continúa mientras la página siga abierta.</p><button class="gr" data-a="alto">Dejarlo para después</button>`);
// un sonido que no se oye, para que el celular no duerma la página con la pantalla apagada
let vela; const velar = on => { try { if (!on) { vela?.pause(); vela = null; return; } const n = 80000, b = new DataView(new ArrayBuffer(44 + n * 2)), t = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.round(22 * Math.sin(i * Math.PI * 60 / 8000)), true); vela = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); vela.loop = true; vela.play().catch(() => { }); } catch { } };
async function separar(j) {
  if (Sep.activo) { verAvance(); return avisar('Ya hay una canción en proceso. Espera a que termine', 7000); }
  velar(1); verAvance(); const mal = t => { velar(0); despierta(0); $('hojaInf').close(); avisar(t, 9000); };
  if (!j) j = { id: 'm' + Date.now(), nombre: audioF.name, bytes: new Uint8Array(await audioF.arrayBuffer()), fecha: Date.now() };
  let a; try { a = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(j.bytes.slice().buffer); } catch { return mal('No pude leer el sonido de ese archivo'); }
  if (a.duration > 900) return mal('Es muy larga: máximo 15 minutos'); if (a.duration < 8) return mal('Es muy corta: necesito al menos 8 segundos');
  const L = a.getChannelData(0), R = a.numberOfChannels > 1 ? a.getChannelData(1) : L; despierta(1); navigator.storage?.persist?.().catch(() => { });
  let c; try { c = await Sep.separar(j, L, R, MOVIL, (p, t) => { if ($('oBar')) { $('oBar').value = p; $('oQue').textContent = t; } }); } catch (e) { return mal(e.message); }
  if (!c) { j.desde = -1; await G.trabajo(j); return mal('Quedó guardada a medias. Para seguir: «Canciones» y tócala'); }
  c.titulo = sinExt(j.nombre); if (!c.oido.solo && !version(c)) { await G.quitarMedia(j.id); return mal('No encontré una melodía o acordes claros en esa grabación'); }
  const id = 'c' + Date.now(), ok = await G.guardar({ id, nombre: j.nombre, titulo: c.titulo, fecha: Date.now(), bytes: j.bytes, c }); if (ok) await G.quitarMedia(j.id); velar(0); despierta(0); poner(c, id, j.bytes);
  mostrar('Canción lista', `<p><b>${esc(c.titulo)}</b></p><p>${c.oido.solo ? 'Era una guitarra sola: copié lo que toca, nota por nota.' : 'Esta es la versión para una guitarra.'} ${ok ? 'Ya quedó guardada en «Canciones».' : '<b>Este navegador no me dejó guardarla: guarda la copia antes de cerrar.</b>'}</p><button class="gr lleno" data-a="copia">Guardar una copia en Descargas</button><p>La copia sirve para recuperarla si se borran los datos del navegador, y para abrirla en otro equipo sin volver a esperar.</p>`);
}

// —— En la aplicación de Android el celular separa por su cuenta: aquí se ve la fila y se arma lo que ya está ——
const fallo = new Map(); let armando = 0, tr = []; const EST = { va: j => j.t, espera: () => 'En la fila, espera su turno', pausa: j => `Pausada en ${Math.round(j.p * 100)}%`, oida: j => fallo.get(j.id) || 'Armando la guitarra…', error: j => j.error };
const filas = () => tr.map(j => `<div class="fila"><div class="n">${esc(sinExt(j.nombre))}<small>${esc(EST[j.estado](j))}</small>${j.estado === 'va' ? `<progress max="1" value="${j.p}"></progress>` : ''}</div><button class="red" data-a="borrarFila" data-i="${esc(j.id)}" aria-label="Quitar ${esc(sinExt(j.nombre))}">✕</button></div>`).join('') + (tr.some(j => /pausa|error/.test(j.estado)) ? '<button class="gr lleno" data-a="seguirFila">Seguir</button>' : tr.some(j => /va|espera/.test(j.estado)) ? '<button class="gr" data-a="pausarFila">Pausar</button>' : '');
const verFila = () => { mostrar('Pasando a guitarra', `<div id="fila">${filas()}</div><p>El celular trabaja aunque apagues la pantalla o uses otras aplicaciones. El avance se guarda solo: si se corta, sigue donde quedó.</p><button class="gr" data-a="subir">Agregar otra canción</button>`); };
async function vigila() {
  if (!G.JAT) return; tr = JSON.parse(G.JAT.trabajos()); const d = $('fila'); if (d && !d.querySelector('[data-si]')) d.innerHTML = filas() || '<p>No hay canciones en la fila.</p>';
  const rs = JSON.parse(G.JAT.recibidos()); if (rs.length && !vigila.r) { vigila.r = 1; try { const l = []; for (const n of rs) { l.push(new File([await (await fetch('recibidos/' + encodeURIComponent(n))).arrayBuffer()], n)); G.JAT.recibido(n); } await subir(l); } finally { vigila.r = 0; } }
  const j = tr.find(j => j.estado === 'oida' && !fallo.has(j.id)); if (!j || armando) return; armando = 1;
  try {
    const c = await new Promise((ok, mal) => { const w = new Worker(new URL('obrero-app.js', import.meta.url), { type: 'module' }); w.onerror = e => mal(Error(e.message)); w.onmessage = ({ data: d }) => { w.terminate(); d.c ? ok(d.c) : mal(Error(d.e)); }; w.postMessage({ id: j.id, solo: j.solo }); });
    c.titulo = sinExt(j.nombre); if (!c.oido.solo && !version(c)) { G.JAT.quitar(j.id); throw Error('No encontré una melodía o acordes claros en esa grabación'); }
    const bytes = new Uint8Array(await (await fetch(`pistas/${j.id}/cancion`)).arrayBuffer()), id = 'c' + Date.now(); if (!await G.guardar({ id, nombre: j.nombre, titulo: c.titulo, fecha: Date.now(), bytes, c })) throw Error('No hay espacio para guardar la canción');
    const libre = !motor.on && !S.m; G.JAT.quitar(j.id); if (libre) poner(c, id, bytes); if ($('fila')) $('hojaInf').close(); avisar(`«${c.titulo}» está lista${!libre ? ': la encuentras en Canciones' : ''}. Copia guardada en Descargas`, 9000);
  } catch (e) { fallo.set(j.id, e.message + '. Al volver a abrir la aplicación lo intento otra vez'); avisar(`«${sinExt(j.nombre)}»: ${e.message}`, 12000); } finally { armando = 0; vigila(); }
}
if (G.JAT) { setInterval(() => vigila().catch(e => console.error(e)), 1500); window.JATatras = () => { const d = $('hojaInf'); if (d.open) { d.close(); return true; } return false; }; }

// —— Hojas de información ——
function mostrar(t, html, mesa) { if (!mesa) cerrarMesa(); $('hojaInf').classList.toggle('mesa', !!mesa); $('hTit').textContent = t; $('hCuerpo').innerHTML = html; const d = $('hojaInf'); if (!d.open) d.showModal(); d.scrollTop = 0; }
const FIRMA = `<div class="firma"><svg viewBox="0 0 150 22"><path d="M4 9q12-9 24 0t24 0 24 0 24 0 24 0 22 0M16 17q12-7 24 0t24 0 24 0 24 0 22 0"/></svg><b><i>Jan</i>Oceans</b><br>JAT – Jorge Andrés Toledo<br>Cuenca, Ecuador · diciembre de 2026</div>`;
async function verCanciones() {
  const l = await G.lista(), med = await G.medias(), pend = l.some(c => c.fecha > (G.pref('respaldo') || 0));
  mostrar('Canciones', `<div class="zona"><button class="gr lleno" data-a="subir">Subir una canción</button><p>Tablaturas (Guitar Pro, MIDI, MusicXML) o grabaciones (MP3).${G.JAT ? ' También puedes tocar «Compartir» en otra aplicación y elegir Fingerstyle JAT.' : ' En computadora también puedes arrastrarlos a la pantalla.'}</p></div>
  <h3>Mis carpetas</h3><div id="kCarp"></div>
  ${tr.length ? `<h3>Pasando a guitarra</h3><div id="fila">${filas()}</div>` : ''}
  ${med.length ? '<h3>A medias</h3>' + med.map(j => { const va = Sep.activo?.id === j.id; return `<div class="fila"><button class="n" data-a="seguir" data-i="${esc(j.id)}">${esc(sinExt(j.nombre))}<small>${va ? 'En proceso: toca para ver' : `Va en ${pct(j)}%: toca para seguir`}</small></button>${va ? '' : `<button class="red" data-a="borrarMedia" data-i="${esc(j.id)}" aria-label="Quitar ${esc(sinExt(j.nombre))}">✕</button>`}</div>`; }).join('') : ''}
  <h3>Para empezar</h3>${DEMOS.map(d => `<div class="fila"><button class="n" data-a="demo" data-i="${d.id}">${d.titulo}<small>${d.sub}</small></button></div>`).join('')}
  <h3>Tus canciones</h3><button class="gr cian" data-a="L:carpetas">📁 Carpetas de canciones</button><p>Por artista o por canción, de la A a la Z.</p>${l.length ? l.map(c => `<div class="fila"><button class="n" data-a="abrir" data-i="${esc(c.id)}">${esc(c.titulo)}<small>${esc(c.nombre)}</small></button><button class="red" data-a="borrar" data-i="${esc(c.id)}" aria-label="Quitar ${esc(c.titulo)}">✕</button></div>`).join('') : '<p>Las que subas se quedan guardadas aquí.</p>'}
  <h3>Respaldo</h3><p>${l.length ? pend ? 'Tienes canciones nuevas sin respaldar. ' : 'Todo está respaldado. ' : ''}El respaldo es un archivo que se guarda en tus Descargas: ${G.JAT ? 'cada canción nueva deja sola una copia en Descargas, carpeta «Fingerstyle JAT». Si desinstalas la aplicación, con «Recuperar respaldo» eliges esos archivos y vuelven todas.' : 'si se borran los datos del navegador, con él recuperas todas tus canciones.'}</p>
  <div class="dos"><button data-a="resp" ${l.length ? '' : 'disabled'}${pend ? ' class="ambar"' : ''}>Guardar respaldo</button><button data-a="rest">Recuperar respaldo</button></div>${FIRMA}`);
  enCanciones();
}

// —— La mesa de pistas: escuchar cada instrumento, dejar los que sirven y hacer una sola guitarra ——
const elec = id => { const e = G.pref('mesa-' + id); return e && typeof e === 'object' ? e : null; };
function conFinales(c, id, r) { // las pistas finales se guardan como receta y se arman al abrir
  const n = P.deMesa(c).length, l = (elec(id)?.finales || []).filter(f => Array.isArray(f?.p) && f.p.length > 1 && f.p.every(i => i >= 0 && i < n) && f.p.includes(f.m) && P.NIVELES[f.n]).map(f => P.unir(c, f.p, f.m, f.n, f.v)).filter(Boolean).map(p => ({ p, n: p.nombre }));
  return l.length ? { o: [...l, ...r.o], i: 0 } : r;
}
const anotar = finales => { const m = S.m, e = { mudas: [...m.mudas], ocultas: [...m.ocultas], melodia: m.melodia, vol: m.vol, finales: finales || elec(S.id)?.finales || [] }; G.pref('mesa-' + S.id, e); return e; };
function abrirMesa() {
  const antes = { pos: motor.ahora(), bucle: motor.bucle, juntas: S.juntas }; motor.parar(); motor.modo = 'g'; motor.compara = false;
  S.m = P.mesa(S.c, elec(S.id)); S.m.antes = antes; motor.poner(S.c, { G: [], golpes: [], fin: S.m.fin }, [], S.m.partes); motor.oye = S.m.suena; motor.vol = i => S.m?.vol[i] ?? 1; pintarMesa(true);
}
function cerrarMesa(deja) { const m = S.m; if (!m) return; S.m = null; motor.parar(); despierta(0); if (deja) return; if (m.antes.juntas) verJuntas(m.antes.juntas.map(q => q.o), m); else elegir(S.cual); motor.pos = Math.min(m.antes.pos, S.r.fin); motor.bucle = m.antes.bucle; botones(); }
function pintarMesa(arriba) {
  const m = S.m, y = $('hojaInf').scrollTop, q = m.quedan(), oc = [...m.ocultas].sort((a, b) => a - b);
  mostrar(S.c.titulo, `<p>Escucha y oculta las que no te sirvan. Con las que queden haces tu pista.</p><button class="gr" id="mOir" data-a="mTodas"></button>
  ${m.ps.map((p, i) => { if (m.ocultas.has(i)) return ''; const n = esc(P.nombre(p, i)), o = m.suena(i), [t, k] = P.CABE(m, i); return `<div class="pista${o ? '' : ' callada'}"><button class="mudo" data-a="mMudo" data-i="${i}" aria-label="${o ? 'Callar' : 'Hacer sonar'} ${n}">${o ? '🔊' : '🔇'}</button><button class="nom" data-a="mUna" data-i="${i}">${P.esGuitarra(p) ? '🎸' : '🎵'} ${n}<small class="${k}">${esc(t)}</small></button><div class="mini" data-a="mMini" data-i="${i}" role="img" aria-label="Dónde suena ${n}. Toca para oír desde ahí"><svg viewBox="0 0 90 100" preserveAspectRatio="none"><path d="${m.barras[i]}"/></svg><i></i></div><label class="vol"><span>Volumen</span><input type="range" min="20" max="150" step="10" value="${Math.round(m.vol[i] * 100)}" data-vol="${i}" aria-label="Volumen de ${n}"><output>${Math.round(m.vol[i] * 100)}%</output></label><button data-a="mSola" data-i="${i}" aria-pressed="${m.sola === i}">🎧 Sola</button><button data-a="mMel" data-i="${i}" aria-pressed="${m.melodia === i}">⭐ Melodía</button><button data-a="mOcultar" data-i="${i}">✕ Ocultar</button></div>`; }).join('')}
  ${oc.length ? `<h3>Ocultas</h3><p>Toca una para volver a mostrarla.</p><div class="dos">${oc.map(i => `<button data-a="mVer" data-i="${i}">${esc(P.nombre(m.ps[i], i))}</button>`).join('')}</div>` : ''}
  <button class="gr cian" data-a="mJuntas">👁 Ver sus tablaturas juntas</button><p>Toca el nombre de una pista para ver solo su tablatura. ⭐ Melodía es la que lleva el canto: en tu pista final nunca se quita.</p>${FIRMA}
  <div class="pie"><button class="gr lleno" data-a="mFinal"${q.length ? '' : ' disabled'}>🎸 Hacer mi pista final (${q.length} ${q.length === 1 ? 'pista' : 'pistas'})</button></div>`, true);
  $('hojaInf').scrollTop = arriba ? 0 : y; moverMesa(true);
}
let oirAnt; function moverMesa(ya) {
  const m = S.m; if (!motor.on && motor.pos >= m.fin - 20) { motor.pos = 0; if (m.sola >= 0) { m.sola = -1; return pintarMesa(); } }
  const k = (motor.on ? 'on' : motor.pidiendo ? 'ya' : 'no') + m.sola; if (ya || k !== oirAnt) { oirAnt = k; $('mOir').textContent = motor.on ? m.sola >= 0 ? `⏸ Parar «${P.nombre(m.ps[m.sola], m.sola)}»` : '⏸ Parar' : motor.pidiendo ? 'Preparando el sonido…' : '▶ Escuchar todas'; $('mOir').classList.toggle('cian', !motor.on); }
  const x = 100 * motor.ahora() / m.fin; for (const i of document.querySelectorAll('.mini i')) { i.style.left = x + '%'; i.hidden = !motor.on && !motor.pos; }
}
async function oirMesa(t) { const m = S.m; if (t !== undefined) { motor.parar(); motor.pos = t; } try { await motor.tocar(0); } catch { avisar('No se pudo cargar el sonido. Revisa el internet'); } if (S.m === m && motor.on) despierta(1); }
async function tocaMesa(a, i, e) {
  const m = S.m; i = +i;
  if (a === 'mTodas') { if (motor.on) { motor.parar(); despierta(0); m.sola = -1; return pintarMesa(); } if (!m.quedan().length) return avisar('No queda ninguna pista sonando'); m.sola = -1; return oirMesa(); }
  if (a === 'mMini') { const b = e.target.closest('.mini').getBoundingClientRect(); if (m.sola >= 0 && m.sola !== i || !m.suena(i)) { m.sola = i; pintarMesa(); } motor.mezcla(); return oirMesa(Math.max(0, Math.min(m.fin - 100, (e.clientX - b.left) / b.width * m.fin))); }
  if (a === 'mUna') { const p = m.ps[i]; let k = S.op.findIndex(o => o.p === p); if (k < 0) k = S.op.push({ p, n: P.nombre(p, i) }) - 1; cerrarMesa(true); $('hojaInf').close(); return elegir(k); }
  if (a === 'mJuntas') { const q = m.quedan(); if (!q.length) return avisar('No queda ninguna pista'); if (q.length === 1) return tocaMesa('mUna', q[0]); if (q.length > 4) return avisar(`Son ${q.length} pistas: no se leerían bien. Oculta o calla hasta que queden 4`, 7000); cerrarMesa(true); $('hojaInf').close(); return verJuntas(q, m); }
  if (a === 'mFinal') { const q = m.quedan(); if (q.length === 1) return tocaMesa('mUna', q[0]); const im = m.buscaMelodia(q); motor.parar(); return mostrar('¿Cómo hago tu pista?', `<p>Voy a unir <b>${q.map(i => esc(P.nombre(m.ps[i], i))).join(' + ')}</b> en una sola guitarra.</p><p>⭐ La melodía la lleva <b>${esc(P.nombre(m.ps[im], im))}</b>.</p>${[3, 0, 1, 2].filter(k => k < 3 || P.conRitmo(S.c)).map(k => [k, ...P.NIVELES[k]]).map(([k, n, d]) => `<div class="fila"><button class="n" data-a="mNivel" data-i="${k}">🎸 ${n}<small>${d}</small></button><button class="cian pild" data-a="mNivel" data-i="${k}">Hacer</button></div>`).join('')}<button class="gr" data-a="mVolver">Volver a las pistas</button>`, true); }
  if (a === 'mVolver') return pintarMesa(true);
  if (a === 'mNivel') return hacerFinal(i);
  if (a === 'mMudo') { if (m.sola >= 0) { const s = m.sola; m.sola = -1; if (s !== i) m.mudas.delete(i); } else if (!m.mudas.delete(i)) m.mudas.add(i); }
  else if (a === 'mSola') { if (m.sola === i && motor.on) { motor.parar(); m.sola = -1; } else { m.sola = i; if (!motor.on) { const n = m.partes[i].G, t = motor.pos; pintarMesa(); motor.mezcla(); return oirMesa(t > n[0].t && t < n.at(-1).t ? t : n[0].t); } } }
  else if (a === 'mMel') { m.melodia = i; m.mudas.delete(i); avisar(`«${P.nombre(m.ps[i], i)}» lleva la melodía`); }
  else if (a === 'mOcultar') { m.ocultas.add(i); if (m.sola === i) m.sola = -1; const q = m.quedan(); if (m.melodia === i && q.length) m.melodia = m.buscaMelodia(q); if (!q.length) motor.parar(); }
  else if (a === 'mVer') m.ocultas.delete(i);
  anotar(); motor.mezcla(); pintarMesa();
}
async function hacerFinal(n) {
  const m = S.m, id = S.id, q = m.quedan(), f = { p: q, m: m.buscaMelodia(q), n, v: q.map(i => m.vol[i]) }, cual = x => JSON.stringify([x.p, x.m, x.n]), k = cual(f), p = P.unir(S.c, f.p, f.m, n, f.v); if (!p) return avisar(n === 3 ? 'No encontré acordes claros en esas pistas. Prueba con «Completo»' : 'La pista de la melodía no trae notas', 7000);
  const e = anotar([f, ...(elec(id)?.finales || []).filter(x => cual(x) !== k)].slice(0, 5)); cerrarMesa(true); $('hojaInf').close(); S.op = [{ p, n: p.nombre }, ...S.op.filter(o => o.n !== p.nombre)].filter((o, i) => !o.p.final || i < 5); elegir(0);
  let ok = true; const z = (await G.lista()).find(c => c.id === id); if (z) ok = await G.guardar({ ...z, mesa: e, fecha: Date.now() });
  avisar(ok ? 'Tu pista final está lista y guardada. La encuentras también en «Sonido»' : 'Tu pista final está lista, pero no hubo espacio para guardarla', 7000);
}
function verJuntas(q, m) {
  S.r = preparar(S.c, m.ps[q[0]]); S.juntas = q.map((i, k) => ({ i, n: P.nombre(m.ps[i], i), c: k ? { ...S.c, letra: [] } : S.c, r: k ? preparar(S.c, m.ps[i]) : S.r }));
  const ns = S.juntas.flatMap(j => j.r.notas).sort((a, b) => a.t - b.t || a.m - b.m); S.r = { ...S.r, notas: ns, G: grupos(ns).map(g => ({ ...g, d: Math.max(...g.n.map(n => n.d)) })), golpes: [], fin: m.fin }; S.hk = S.rk = S.gk = null; const v = motor.vel, calla = new Set();
  motor.poner(S.c, S.r, [], S.juntas.map(j => j.r)); motor.vel = v; motor.oye = k => !calla.has(k); S.juntas.forEach((j, k) => { j.o = j.i; j.i = k; });
  motor.vol = k => m.vol[q[k]]; S.juntas.calla = calla; $('datos').textContent = `${q.length} pistas juntas · ${Math.round(motor.bpm(0))} BPM`; voces(); botones(); pinta();
}
// —— Partituras que ya están guardadas en el celular ——
let enCarp = null; const LUG = d => d.replace(/^Download(?=\/|$)/, 'Descargas').replace(/^Documents(?=\/|$)/, 'Documentos').replace(/^Music(?=\/|$)/, 'Música') || 'Memoria del celular', cuantos = l => K.deTipo(l).map(([t, n]) => `${n} ${t}`).join(' · ');
async function verCarpetas(nueva) {
  enCarp = null; if (!K.permiso()) return mostrar('Partituras de mi celular', '<p>Para encontrar tus partituras, Android pide un permiso que solo tú puedes dar.</p><p>1. Toca el botón de abajo.<br>2. En la pantalla que se abre, <b>enciende el interruptor</b> de Fingerstyle JAT.<br>3. Regresa con la flecha de atrás: la búsqueda empieza sola.</p><p>Android lo llama «acceso a todos los archivos». La aplicación solo busca y lee partituras: no cambia, borra ni envía nada.</p><button class="gr lleno" data-a="permiso">Dar permiso</button>');
  if (G.JAT && (!K.hay || nueva)) { mostrar('Partituras de mi celular', '<p id="kBusca">Buscando en tus carpetas…</p><progress></progress>'); await K.buscar(); if (!$('hojaInf').open || !$('kBusca')) return; }
  if (!K.hay) return $('archivoCarp').click();
  const [l, u] = ordenCarp();
  mostrar(`Partituras de mi ${G.JAT || MOVIL ? 'celular' : 'computadora'}`, (l.length ? `<p>Encontré <b>${K.hay.length} ${K.hay.length === 1 ? 'partitura' : 'partituras'}</b>. Toca una carpeta para ver lo que tiene.</p>${l.length > 1 ? `<div class="fila"><button class="n" data-a="verCarp" data-i="-1">🎼 Todas juntas<small>${cuantos(K.hay)}</small></button></div>` : ''}${l.map((x, i) => filaCarp(x, i, u)).join('')}` : '<p>No encontré partituras. Tienen que ser MusicXML, MIDI o Guitar Pro (los PDF no sirven).</p>') + `<button class="gr" data-a="otraCarp">${G.JAT ? 'Buscar otra vez' : 'Escoger otra carpeta'}</button><button class="gr" data-a="canciones">Volver a Canciones</button>`);
}
// Como en un reproductor de música: las carpetas salen ahí mismo, en «Canciones», y se refrescan solas
const filaCarp = ([d, x], i, u) => `<div class="fila"><button class="n" data-a="verCarp" data-i="${i}">📁 ${esc(LUG(d))}<small>${cuantos(x)}${d === u ? ' · la última que abriste' : ''}</small></button></div>`;
function ordenCarp() { const l = K.carpetas(), u = G.pref('carpeta'), k = l.findIndex(([d]) => d === u); if (k > 0) l.unshift(...l.splice(k, 1)); S.carps = l; return [l, u]; }
async function enCanciones() {
  const pon = () => { const d = $('kCarp'); if (!d) return; if (!K.hay) { d.innerHTML = K.permiso() && G.JAT ? '<p>Buscando partituras en tu celular…</p>' : `<button class="gr cian" data-a="carpeta">📁 Mostrar mis carpetas</button><p>Encuentra los archivos MusicXML, MIDI y Guitar Pro que ya tienes guardados.</p>`; return; }
    const [l, u] = ordenCarp(), M = 6; d.innerHTML = l.slice(0, M).map((x, i) => filaCarp(x, i, u)).join('') + `<button class="gr" data-a="carpeta">${l.length > M ? `Ver las ${l.length} carpetas` : l.length ? 'Ver todas las partituras' : 'No encontré partituras: buscar otra vez'}</button>`; };
  pon(); if (G.JAT && K.permiso()) { await K.buscar(); pon(); }
}
function verCarpeta(i) { enCarp = i < 0 ? ['Todas juntas', K.hay] : S.carps[i]; if (i >= 0) G.pref('carpeta', enCarp[0]); mostrar(i < 0 ? enCarp[0] : LUG(enCarp[0]), `<input type="search" id="kFiltro" placeholder="Buscar por nombre" aria-label="Buscar por nombre" autocomplete="off"><p>Las más nuevas van primero. Toca una para abrirla.</p><div id="kLista"></div><button class="gr" data-a="canciones">Volver a Canciones</button>`); listaCarp(''); }
function listaCarp(q) {
  const lim = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), ps = lim(q).split(/\s+/).filter(Boolean), l = enCarp[1].filter(x => { const n = lim(x.n); return ps.every(p => n.includes(p)); }), M = 150;
  $('kLista').innerHTML = l.slice(0, M).map(x => `<div class="fila"><button class="n" data-a="abrirCarp" data-i="${enCarp[1].indexOf(x)}">${esc(sinExt(x.n))}<small>${K.clase(x.n)} · ${new Date(x.t).toLocaleDateString('es')}</small></button></div>`).join('') + (l.length > M ? `<p>Hay ${l.length - M} más: escribe parte del nombre para encontrarlas.</p>` : l.length ? '' : '<p>Ninguna se llama así.</p>');
}
async function abrirCarp(x) { avisar('Abriendo ' + x.n + '…', 20000); const { ya, f } = await K.traer(x); if (!ya) return subir([f]); await abrirBytes(ya.bytes, ya.nombre, ya.id, ya.c); $('hojaInf').close(); avisar('Lista para tocar'); }
window.JATvuelve = () => { if ($('hojaInf').open && document.querySelector('[data-a=permiso]') && K.permiso()) verCanciones(); }; // regresó de dar el permiso
const nBar = t => S.c.bars.findIndex(b => t < b.t + b.len);
function verAnalisis() {
  const r = S.r, c = S.c, vistos = new Map(); for (const a of r.acordes) if (a.r >= 0 && !vistos.has(a.n)) vistos.set(a.n, a);
  const mel = r.notas.filter(n => n.voz === 'm').slice(0, 48); let h = `${S.afi ? `<p><b>Antes de tocar, afina la guitarra así</b> (de la 6ª cuerda, la gruesa, a la 1ª, la delgada): <b>${S.afi}</b>. Es como la tiene el guitarrista en la grabación.</p>` : ''}<p>Tonalidad: <b>${r.tono}</b>. ${r.ras ? 'Lleva rasgueo' + (r.pct.r < 60 ? ' y punteo' : '') : 'Es de punteo, sin rasgueo'}.${r.capo ? ` Va con la cejilla en el traste ${r.capo}: los trastes y las figuras se cuentan desde ella.` : ''}</p>`;
  if (r.duros.length) h += `<h3>Los cambios más difíciles</h3><p>Al tocar uno, ese pedazo se repite despacio (60%) y sube solo la velocidad en cada vuelta.</p>${r.duros.map(d => `<div class="fila"><button class="n" data-a="duro" data-i="${d.b}">Compás ${d.b + 1}<small>${esc(razon(d.b))}</small></button><button class="cian pild" data-a="duro" data-i="${d.b}">Practicar</button></div>`).join('')}`;
  if (r.rasgueo) { const [m, p] = r.rasgueo[0].split('|'), q = +m.split('/')[1] === 8 ? 2 : 4; h += `<h3>Rasgueo que más se usa</h3><p>↓ la mano baja, ↑ sube, x golpe apagado. Con raya abajo: el pulso del pie.</p><div class="pat">${p.split(',').map((x, i) => `<span${i % q ? '' : ' class="t"'}>${x || '·'}</span>`).join('')}</div>`; }
  if (r.punteo) h += `<h3>Punteo que más se usa</h3><p>Letra = dedo de la mano derecha: p pulgar, i índice, m medio, a anular. Número = cuerda.</p><div class="pun">${r.punteo[0].split(' ').slice(0, 24).map(x => `<span>${x.split('+').map(y => y === '↓' ? y : `${y[0]}<small>${y.slice(1)}ª</small>`).join(' + ')}</span>`).join('')}</div>`;
  if (vistos.size) h += `<h3>Acordes de la canción</h3><p>Punto celeste: dónde pisar. ○ cuerda al aire, × no se toca.</p><div class="acs">${[...vistos.values()].slice(0, 24).map(a => { const f = figura(a); return `<div>${f ? D.acordeSVG(f) : ''}<b>${esc(a.n)}</b><small>${enEspanol(a)}</small></div>`; }).join('')}</div>`;
  if (mel.length) h += `<h3>Melodía, nota por nota</h3><p>Toca una para oírla. Abajo dice cuerda y traste.</p><div class="mel">${mel.map(n => `<button data-a="mel" data-i="${r.notas.indexOf(n)}">${nota(n.m)}<small>${ORD[n.s]} · ${n.f || 'aire'}</small></button>`).join('')}</div>`;
  mostrar('Análisis', h);
}
function razon(b) { const gs = S.r.porBar[b], p = S.r.porBar[b - 1]?.at(-1), q = [p, ...gs].filter(Boolean); let mx = 0, de, a; for (let i = 1; i < q.length; i++) { const x = Math.abs(q[i].pos - q[i - 1].pos); if (x > mx) { mx = x; de = q[i - 1].pos; a = q[i].pos; } } const cj = gs.find(g => g.ceja); return mx > 1 ? `La mano salta del traste ${de} al ${a}` + (cj ? ', con cejilla' : '') : cj ? `Cejilla en el traste ${cj.ceja}` : 'Muchas notas seguidas'; }
function verRepetir() {
  const b = nBar(motor.ahora()) + 1, k = motor.bucle;
  mostrar('Repetir un pedazo', `<p>Sirve para practicar una parte hasta que salga. Empieza en el compás donde estás (${b}).</p><div class="dos">${[1, 2, 4, 8].map(n => `<button data-a="rep" data-i="${n}">${n === 1 ? 'Este compás' : n + ' compases'}</button>`).join('')}</div>
  <label class="sw"><span>Subir la velocidad sola<small>En cada vuelta sube un poco, hasta llegar a 100%</small></span><input type="checkbox" id="sSube" ${motor.sube ? 'checked' : ''}></label>
  <button class="gr" data-a="norep" ${k ? '' : 'disabled'}>Dejar de repetir</button>`);
}
function verSonido() {
  const otras = resto(S.op[S.cual].p);
  mostrar('Sonido y guitarra', `${$('bPistas').hidden ? '' : '<button class="gr ambar" data-a="pistas">Escoger las pistas</button><p>Escucha cada instrumento, quita los que no quieras y une los demás en una sola guitarra.</p>'}${S.op.length > 1 ? `<h3>Qué toca la guitarra</h3><p>La opción de fingerstyle junta la melodía, el bajo y los acordes de toda la canción en una sola guitarra.</p>${S.op.map((o, i) => `<label class="sw"><span>${esc(o.n)}</span><input type="radio" name="pista" data-p="${i}" ${i === S.cual ? 'checked' : ''}></label>`).join('')}` : ''}
  ${motor.orig ? `<h3>Qué se oye</h3>${[['g', 'La guitarra'], ['o', 'La canción original'], ['l', 'Las dos juntas']].map(([m, n]) => `<label class="sw"><span>${n}</span><input type="radio" name="modo" data-m="${m}" ${m === motor.modo && !motor.compara ? 'checked' : ''}></label>`).join('')}<button class="gr cian" data-a="comparar">Comparar un pedazo</button><p>Suenan 4 compases de la canción original y enseguida los mismos en guitarra, una y otra vez. Para terminar, toca «Repitiendo».</p>` : ''}
  <h3>Qué guitarra suena</h3>${[['acero', 'Cuerdas de acero', 'Brillante, como la guitarra electroacústica'], ['nailon', 'Cuerdas de nailon', 'Suave y cálida, como la guitarra española']].map(([k, n, q]) => `<label class="sw"><span>${n}<small>${q}</small></span><input type="radio" name="gui" data-g="${k}" ${(G.pref('guitarra') || 'acero') === k ? 'checked' : ''}></label>`).join('')}
  <label class="sw"><span>Acompañamiento<small>${otras.length ? 'Que suenen también los otros instrumentos' : 'Esta canción solo trae la guitarra'}</small></span><input type="checkbox" id="sBanda" ${motor.banda ? 'checked' : ''} ${otras.length ? '' : 'disabled'}></label>
  <label class="sw"><span>Metrónomo<small>Un toque en cada pulso, para no perder el ritmo</small></span><input type="checkbox" id="sMetro" ${motor.metro ? 'checked' : ''}></label>
  <label class="sw"><span>Contar antes de empezar<small>Da los golpes de un compás para prepararte</small></span><input type="checkbox" id="sCuenta" ${cuenta ? 'checked' : ''}></label>
  ${S.c.oido && !S.c.oido.partitura ? '<h3>Usarla en otro equipo</h3><p>Guarda la canción ya lista en un archivo, para no volver a separarla.</p><button class="gr" data-a="pasar">Pasar al celular</button>' : ''}
  <h3>Llevarla a otro programa</h3><p>Guarda en tus Descargas la guitarra que estás viendo.</p><div class="dos"><button data-a="sacar" data-i="gp">Guitar Pro</button><button data-a="sacar" data-i="mid">MIDI</button><button data-a="sacar" data-i="musicxml">MusicXML</button><button data-a="sacar" data-i="wav">Sonido (WAV)</button></div><p>Para Tablaturas JAT usa MIDI o MusicXML. El WAV es la guitarra grabada, para oírla en cualquier parte.</p>
  <h3>Tamaño de los números</h3><div class="dos">${[['Normal', 1], ['Grande', 1.12], ['Muy grande', 1.35]].map(([n, z]) => `<button data-a="zoom" data-i="${z}" ${z === zoom ? 'class="cian"' : ''}>${n}</button>`).join('')}</div>`);
}
function verAyuda() {
  const n = (x, y, t, c) => `<circle cx="${x}" cy="${y}" r="9" fill="#0c1116" stroke="${c}"/><text x="${x}" y="${y + 4.5}" font-size="12" font-weight="700" text-anchor="middle" fill="${c}" stroke="none">${t}</text>`, C = D.COL, cu = [14, 26, 38, 50].map(y => `<path d="M4 ${y}H88" stroke="#4b5863" stroke-width="1"/>`).join('');
  const f = (s, t) => `<div class="ay"><svg viewBox="0 0 92 64">${s}</svg><p>${t}</p></div>`;
  mostrar('Para qué sirve cada cosa', f(cu + n(34, 14, 3, C.m) + n(64, 50, 0, C.b) + `<path d="M34 2v58" stroke="${C.m}"/>`, 'Cada línea es una cuerda; la de arriba es la más delgada (1ª). El número es el traste que pisas; 0 es la cuerda al aire. Se toca cuando llega a la raya celeste.')
    + f(n(18, 20, 3, C.b) + n(18, 46, 7, C.m) + n(62, 20, 0, C.a) + n(62, 46, 2, C.r) + `<g fill="#f3f6f8" stroke="none" font-size="11"><text x="30" y="24">bajo</text><text x="30" y="50">canto</text></g>`, 'Colores: naranja el bajo (pulgar), celeste la melodía, verde el arpegio, rosado el rasgueo. Toca su tarjeta para callar o volver a oír esa parte.')
    + f(`<g fill="${C.b}" stroke="none" font-size="22" font-weight="800"><text x="10" y="40">p</text><text x="32" y="40">i</text><text x="48" y="40">m</text><text x="74" y="40">a</text></g>`, 'Dedos de la mano derecha: p pulgar, i índice, m medio, a anular.')
    + f(`<g fill="${C.r}" stroke="none" font-size="14" font-weight="700" text-anchor="middle"><text x="46" y="20">caja</text><text x="46" y="39">mástil</text><text x="46" y="57">tapa</text></g>`, 'Golpes: «caja» es un golpe con la palma en la madera; «mástil», una palmada a las cuerdas contra los trastes; «tapa», con los dedos en la madera de adelante.')
    + f(n(24, 32, 1, C.m) + n(46, 32, 2, C.m) + n(68, 32, 3, C.m), 'En la guitarra dibujada, el círculo celeste dice qué dedo izquierdo pisa: 1 índice, 2 medio, 3 anular, 4 meñique. El círculo punteado es la nota que viene.')
    + f(`<path d="m24 18-12 14 12 14M68 18l12 14-12 14" stroke="#f3f6f8" stroke-width="3"/><text x="46" y="37" font-size="13" text-anchor="middle" fill="#f3f6f8" stroke="none">nota</text>`, 'Avanza o retrocede una nota a la vez. Suena y te dice qué cuerda, qué traste y qué dedo.')
    + f(`<rect x="8" y="8" width="76" height="20" rx="5" stroke="${C.a}" stroke-width="2"/><rect x="8" y="36" width="76" height="20" rx="5" stroke="${C.b}" stroke-width="2"/><path d="M18 23v-6M26 23V13M34 23v-8M42 23V14M50 23v-5M58 23V13M66 23v-6M18 51v-8M26 51v-6M34 51V41M42 51v-7M50 51V41M58 51v-6M66 51v-9" stroke="#f3f6f8" stroke-width="3"/>`, '«Pistas» sale cuando la canción trae varios instrumentos: los escuchas uno por uno, ocultas los que no sirven y con los demás haces una sola guitarra.')
    + f(`<path d="M22 24h44a10 10 0 0 1 0 20H26M30 14 20 24l10 10" stroke="${C.m}" stroke-width="3"/>`, '«Repetir» toca el mismo pedazo una y otra vez para practicarlo.')
    + f(`<text x="46" y="40" font-size="22" font-weight="800" text-anchor="middle" fill="#f3f6f8" stroke="none">60%</text>`, 'Con − y + cambias la velocidad. El tono de la guitarra no cambia.')
    + f(`<rect x="14" y="16" width="64" height="32" rx="5" stroke="#f3f6f8" stroke-width="2"/><path d="M14 26h64M14 36h64" stroke="#4b5863"/>`, 'Acuesta el celular para ver la tablatura más ancha y el mástil completo.') + (G.JAT ? `<button class="gr" data-a="actual">Buscar actualización</button><p>Tienes la versión ${G.JAT.version()}.</p>` : '') + FIRMA);
}

async function sacar(t) {
  const n = `${S.c.titulo.replace(/[^\p{L}\p{N} ._-]/gu, ' ').trim() || 'Cancion'} - guitarra.${t}`; if (t === 'wav') avisar('Grabando la guitarra…', 60000); let d;
  if (t === 'mid') d = aMidi(S.c, S.r); else if (t === 'gp') d = await aGp(S.c, S.r); else if (t === 'musicxml') d = aXml(S.c, S.r);
  else { const a = await motor.grabar(), k = a.length, v = new DataView(new ArrayBuffer(44 + k * 4)), L = a.getChannelData(0), R = a.getChannelData(1), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + k * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, 44100, true); v.setUint32(28, 176400, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, k * 4, true); for (let i = 0; i < k; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); } d = new Uint8Array(v.buffer); botones(); }
  await G.bajar(n, d, { mid: 'audio/midi', wav: 'audio/wav', musicxml: 'application/xml', gp: 'application/octet-stream' }[t]); avisar('Guardada en tus Descargas: ' + n, 7000);
}
// —— Reproducción ——
function voces() { if (S.juntas) { $('voces').innerHTML = S.juntas.map((j, k) => `<button class="voz" style="--c:var(--a)" data-j="${k}" aria-pressed="${motor.oye(k)}"><span>${motor.oye(k) ? '🔊' : '🔇'} ${esc(j.n)}</span></button>`).join(''); return; } $('voces').innerHTML = VOZ.map(([v, n]) => `<button class="voz" style="--c:var(--${v})" data-v="${v}" aria-pressed="${motor.voz[v]}"${S.r.cuenta[v] ? '' : ' disabled'}><span>${v === 'r' && !S.r.ras && S.r.golpes.length ? 'Golpes' : n}</span><i>${'<s></s>'.repeat(6)}</i><small>${S.r.pct[v]}%</small></button>`).join(''); }
function botones() {
  $('icoTocar').setAttribute('d', motor.on ? 'M7 4h3v16H7zM14 4h3v16h-3z' : 'M7 4v16l13-8z'); $('bTocar').setAttribute('aria-label', motor.on ? 'Pausa' : 'Tocar');
  $('vel').textContent = Math.round(motor.vel * 100) + '%'; $('bRepetir').setAttribute('aria-pressed', !!motor.bucle); $('bRepetir').textContent = motor.bucle ? 'Repitiendo' : 'Repetir'; $('bHoja').textContent = hoja ? 'Correr' : 'Ver hoja'; document.body.classList.toggle('hoja', enHoja()); document.body.classList.toggle('juntas', !!S.juntas); pinta();
}
const enHoja = () => hoja && !S.juntas;
let wake; const despierta = async on => { if (!on && Sep.activo) return; if (G.JAT) return G.JAT.despierta(!!on); try { if (on) wake = await navigator.wakeLock?.request('screen'); else { await wake?.release(); wake = null; } } catch { } };
async function tocar() {
  if (motor.on) { motor.parar(); despierta(0); } else { const b = S.c.bars[Math.max(0, nBar(motor.pos))], n = b.den === 8 && b.num % 3 === 0 ? b.num / 3 : b.num; try { await motor.tocar(cuenta ? Math.max(2, Math.min(8, n)) : 0); despierta(1); } catch { avisar('No se pudo cargar el sonido. Revisa el internet y vuelve a tocar el botón'); } }
  botones();
}
async function paso(d) {
  if (motor.on) motor.parar(); const g = S.r.G, a = motor.pos; let i; if (d > 0) i = S.pisada === a ? g.findIndex(x => x.t > a + 1) : g.findIndex(x => x.t >= a - 1); else { i = g.length - 1; while (i >= 0 && g[i].t >= a - 1) i--; }
  if (i < 0) i = d > 0 ? g.length - 1 : 0; motor.pos = S.pisada = g[i].t; botones(); try { await motor.sonar(g[i]); } catch { avisar('No se pudo cargar el sonido. Revisa el internet'); }
}
async function repetir(b, n, vel, sube) { const B = S.c.bars, z = B[Math.min(B.length - 1, b + n - 1)]; motor.parar(); motor.bucle = [B[b].t, z.t + z.len]; if (sube !== undefined) motor.sube = sube; if (vel) motor.vel = vel; motor.pos = B[b].t; $('hojaInf').close(); botones(); await tocar(); }
motor.alFin = () => { despierta(0); botones(); }; motor.alVuelta = () => { botones(); if (motor.compara) quien(); }; const quien = () => avisar(motor.modo === 'o' ? 'Ahora: la canción original' : 'Ahora: la guitarra', 3500);

// —— Texto grande de «qué hago ahora» ——
let lineaAnt = '';
function linea(M, t) {
  let h = ''; const g = M.cur, A = S.r.acordes; let i = -1; while (A[i + 1] && A[i + 1].t <= t + 1) i++; const ac = A[i], nx = A[i + 1];
  if (!S.juntas && !motor.on && g && S.pisada === g.t && motor.pos === g.t) h = g.ras ? `<b>${g.mute ? 'Golpe apagado: apoya la mano y rasguea' : g.dir > 0 ? 'Rasguea hacia abajo ↓' : 'Rasguea hacia arriba ↑'}</b>${ac ? `<span class="s">${esc(ac.n)} · ${enEspanol(ac)}</span>` : ''}`
    : g.n.map(n => `<span><b style="color:${D.COL[n.voz]}">${ORD[n.s]} cuerda ${n.f ? 'traste ' + n.f : 'al aire'}</b> <span class="s">${n.f ? IZ[n.iz] + ' pisa, ' : ''}${DEDOS[n.der] || 'dedo'} toca</span></span>`).join('');
  else if (ac) h = `<span class="c">${esc(ac.n)}</span><span>${enEspanol(ac)}</span>${nx ? `<span class="s">viene <b>${esc(nx.n)}</b> ${enEspanol(nx)}</span>` : ''}`;
  if (h !== lineaAnt) { $('linea').innerHTML = lineaAnt = h; }
}
let nivel = { b: 0, m: 0, a: 0, r: 0 }, gAnt = -1, goA = -1;
function cuadro() {
  requestAnimationFrame(cuadro); if ($('hojaInf').open && S.r) A.cada(motor.ahora()); if (S.m) { if ($('mOir')) moverMesa(); return; } if (!S.r || !motor.on && !sucio) return; sucio = false;
  const t = motor.ahora(), M = D.manos(S, t), an = matchMedia('(orientation:landscape)').matches;
  aSitio = S.juntas ? D.juntas($('tab'), S, t, zoom * 1.15) : hoja ? D.hoja($('tab'), S, t, zoom) : D.tabla($('tab'), S, t, an && innerHeight > 600 ? 1.9 : zoom * 1.15);
  D.resumen($('resumen'), S, t); if (S.juntas) return linea(M, t); if (!hoja) (an ? D.mastil : D.guitarra)($('guitarra'), S, t, M); linea(M, t);
  { const k = D.golpeEn(S, t); if (k !== goA) { goA = k; if (k >= 0 && motor.on) nivel.r = 6; } }
  if (M.i !== gAnt) { gAnt = M.i; if (M.cur && M.cur.t + 200 > t) for (const n of M.cur.n) if (motor.voz[n.voz]) nivel[n.voz] = 3 + n.v * 3.4; }
  for (const b of $('voces').children) { const v = b.dataset.v, k = Math.round(nivel[v]); if (b.k !== k) { b.k = k;[...b.querySelectorAll('s')].forEach((s, i) => { s.style.height = 30 + i * 14 + '%'; s.className = i < k ? 'on' : ''; }); } nivel[v] = Math.max(0, nivel[v] - .16); if (nivel[v] && !motor.on) sucio = true; }
}

// —— Toques ——
$('archivo').accept = /android/i.test(navigator.userAgent) ? '' : TIPOS; // Android esconde los .gp si se le pone filtro
$('archivo').onchange = e => { const f = [...e.target.files]; e.target.value = ''; subir(f); };
$('archivoResp').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; if (!l.length) return; let n = 0, m = ''; for (const f of l) try { n += (await G.restaurar(await f.text())).n; } catch (x) { m = x instanceof SyntaxError ? 'Ese archivo no es un respaldo de Fingerstyle JAT' : x.message; } if (n) { G.pref('respaldo', Date.now()); verCanciones(); } avisar(n ? `Recuperadas ${n} canciones` : m); };
$('bCanciones').onclick = verCanciones; $('bAyuda').onclick = verAyuda; $('bAnalisis').onclick = verAnalisis; $('bRepetir').onclick = verRepetir; $('bSonido').onclick = verSonido; $('bPistas').onclick = abrirMesa; $('hojaInf').addEventListener('close', () => cerrarMesa());
$('bHoja').onclick = () => { hoja = !hoja; G.pref('hoja', hoja); botones(); }; $('bTocar').onclick = tocar; $('bAnt').onclick = () => paso(-1); $('bSig').onclick = () => paso(1);
$('bAtras').onclick = () => { S.pisada = null; motor.ir(motor.bucle ? motor.bucle[0] : 0); pinta(); };
const vel = async d => { await motor.velocidad(Math.round((motor.vel + d) * 20) / 20); botones(); }; $('bLento').onclick = () => vel(-.05); $('bRapido').onclick = () => vel(.05);
$('voces').onclick = e => { const b = e.target.closest('.voz'); if (!b) return; if (S.juntas) { const k = +b.dataset.j; S.juntas.calla.delete(k) || S.juntas.calla.add(k); motor.mezcla(); voces(); return pinta(); } const v = b.dataset.v; motor.voz[v] = !motor.voz[v]; b.setAttribute('aria-pressed', motor.voz[v]); };
$('hCerrar').onclick = () => $('hojaInf').close(); $('hojaInf').onclick = e => { if (e.target === $('hojaInf')) $('hojaInf').close(); };
$('archivoCarp').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; await K.deInput(l); verCarpetas(); };
$('hCuerpo').oninput = e => { if (e.target.id === 'kFiltro') return listaCarp(e.target.value); const i = e.target.dataset.vol; if (!i || !S.m) return; S.m.vol[i] = e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value + '%'; motor.mezcla(); };
$('hCuerpo').onchange = e => { const t = e.target; if (t.dataset.vol) { if (S.m) anotar(); } else if (t.id === 'sBanda') motor.banda = t.checked; else if (t.id === 'sMetro') motor.metro = t.checked; else if (t.id === 'sCuenta') G.pref('cuenta', cuenta = t.checked); else if (t.id === 'sSube') motor.sube = t.checked; else if (t.dataset.g) { const o = motor.on; motor.parar(); G.pref('guitarra', t.dataset.g); guitarraDe(t.dataset.g); if (o) motor.tocar().catch(() => avisar('No se pudo cargar el sonido. Revisa el internet')); } else if (t.dataset.m) { const o = motor.on; motor.parar(); motor.modo = t.dataset.m; if (motor.compara) { motor.compara = false; motor.bucle = null; botones(); } if (o) motor.tocar(); } else if (t.dataset.p) { elegir(+t.dataset.p); verSonido(); } };
$('hCuerpo').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = b.dataset.i;
  try {
    if (a.startsWith('L:')) return await A.clic(a.slice(2), i);
    if (S.m && a[0] === 'm' && a !== 'mel') return await tocaMesa(a, i, e); if (a === 'pistas') return abrirMesa();
    if (a === 'carpeta') return await verCarpetas(); if (a === 'otraCarp') return G.JAT ? await verCarpetas(true) : $('archivoCarp').click(); if (a === 'verCarp') return verCarpeta(+i); if (a === 'abrirCarp') return await abrirCarp(enCarp[1][i]); if (a === 'permiso') return G.JAT.pedirArchivos(); if (a === 'canciones') return await verCanciones();
    if (a === 'subir') $('archivo').click(); else if (a === 'rest') $('archivoResp').click();
    else if (a === 'demo') { poner(DEMOS.find(d => d.id === i).hacer(), i); $('hojaInf').close(); }
    else if (a === 'abrir') { const c = (await G.lista()).find(c => c.id === i); await abrirBytes(c.bytes, c.nombre, i, c.c); $('hojaInf').close(); }
    else if (a === 'separar') await separar(); else if (a === 'alto') Sep.pausar();
    else if (a === 'seguir') { if (Sep.activo?.id === i) verAvance(); else { const j = (await G.medias()).find(j => j.id === i); if (j) await separar(j); } }
    else if (a === 'pausarFila' || a === 'seguirFila') { G.JAT.pausar(a === 'pausarFila'); await vigila(); }
    else if (a === 'borrarFila') { if (b.dataset.si) { G.JAT.quitar(i); b.removeAttribute('data-si'); await vigila(); } else { b.dataset.si = 1; b.textContent = '¿Quitar?'; b.style.width = '92px'; setTimeout(() => b.removeAttribute('data-si'), 4000); } }
    else if (a === 'actual') G.JAT.actualizar();
    else if (a === 'copia') { await G.respaldar(S.id); avisar('Copia guardada en Descargas'); }
    else if (a === 'sacar') await sacar(i);
    else if (a === 'pasar') { await G.respaldar(S.id); avisar('Pásate ese archivo al celular y ábrelo con «Subir una canción»', 8000); }
    else if (a === 'borrar' || a === 'borrarMedia') { if (b.dataset.si) { await (a === 'borrar' ? G.borrar : G.quitarMedia)(i); verCanciones(); } else { b.dataset.si = 1; b.textContent = '¿Quitar?'; b.style.width = '92px'; } }
    else if (a === 'resp') { const n = await G.respaldar(); avisar(`Respaldo de ${n} ${n === 1 ? 'canción' : 'canciones'} listo`); verCanciones(); }
    else if (a === 'rep') await repetir(Math.max(0, nBar(Math.min(motor.ahora(), S.r.fin - 1))), +i, 0); else if (a === 'comparar') { const b = Math.max(0, nBar(Math.min(motor.ahora(), S.r.fin - 1))); motor.parar(); motor.modo = 'o'; motor.compara = true; const cu = cuenta; cuenta = false; await repetir(b, 4, 1, false); cuenta = cu; quien(); }
    else if (a === 'norep') { motor.bucle = null; motor.sube = false; if (motor.compara) { motor.parar(); motor.compara = false; motor.modo = 'g'; botones(); } if (motor.on) await motor.ir(motor.ahora()); $('hojaInf').close(); botones(); }
    else if (a === 'duro') await repetir(Math.max(0, +i - 1), +i ? 2 : 1, .6, true);
    else if (a === 'mel') { const n = S.r.notas[i]; motor.parar(); motor.pos = S.pisada = S.r.G.findLast(g => g.t <= n.t + 1).t; botones(); await motor.sonar({ n: [n], d: 960 }); }
    else if (a === 'zoom') { G.pref('zoom', zoom = +i); verSonido(); pinta(); }
  } catch (x) { avisar(x.message || 'No se pudo hacer'); }
};
const S0 = [40, 45, 50, 55, 59, 64], irA = t => { S.pisada = null; motor.ir(t); pinta(); };
{ // arrastrar la tablatura con el dedo, o tocar un punto
  let p = null; const c = $('tab'); c.onpointerdown = e => { p = { x: e.clientX, t: motor.ahora(), on: motor.on, mov: 0 }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!p || enHoja()) return; const d = e.clientX - p.x; if (!p.mov && Math.abs(d) < 8) return; if (!p.mov) { p.mov = 1; motor.parar(); } const q = aSitio(0), z = aSitio(100); S.pisada = null; motor.pos = Math.max(0, Math.min(S.r.fin - 1, p.t - d * (z - q) / 100)); pinta(); };
  c.onpointerup = e => { if (!p) return; const q = c.getBoundingClientRect(); if (p.mov) { if (p.on) motor.tocar(); botones(); } else { const t = aSitio?.(e.clientX - q.left - (enHoja() ? 0 : 13), e.clientY - q.top); if (t >= 0 && t < S.r.fin) irA(enHoja() ? S.r.G.findLast(g => g.t <= t)?.t ?? 0 : t); } p = null; }; c.onpointercancel = () => p = null;
  const r = $('resumen'); const f = e => irA((e.offsetX / r.clientWidth) * S.r.fin); r.onpointerdown = f;
}
let prof = 0; addEventListener('dragenter', e => { e.preventDefault(); prof++; $('soltar').hidden = false; }); addEventListener('dragover', e => e.preventDefault()); addEventListener('dragleave', () => { if (--prof <= 0) { prof = 0; $('soltar').hidden = true; } }); addEventListener('drop', e => { e.preventDefault(); prof = 0; $('soltar').hidden = true; if (e.dataTransfer.files.length) subir([...e.dataTransfer.files]); });
addEventListener('keydown', e => { if ($('hojaInf').open || e.target.closest('input')) return; if (e.code === 'Space') { e.preventDefault(); tocar(); } else if (e.key === 'ArrowRight') paso(1); else if (e.key === 'ArrowLeft') paso(-1); });
new ResizeObserver(pinta).observe(document.body); addEventListener('resize', () => { S.gk = null; pinta(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.JAT && motor.on) tocar(); if (!document.hidden) { if (motor.on || Sep.activo) despierta(1); pinta(); } });

A.iniciar({ S, motor, G, mostrar, avisar, botones, pinta, esc, elegir, voces, despierta, tocar, abreClave: k => poner(porClave(k), k), abreMia: async i => { const c = (await G.lista()).find(c => c.id === i); await abrirBytes(c.bytes, c.nombre, i, c.c); },
  suena: async (m, s) => { let k = s ?? 5; while (k && m < S0[k]) k--; try { await motor.sonar({ n: [{ s: k, m, v: .9, voz: 'm' }], d: 1900 }); } catch { avisar('No se pudo cargar el sonido. Revisa el internet'); } } });
const grande = v => { G.pref('grande', v); document.body.classList.toggle('grande', v); $('bGrande').textContent = v ? 'Normal' : 'Grande'; zoom = v ? 1.75 : G.pref('zoom') || 1.12; S.gk = null; pinta(); }; $('bGrande').onclick = () => grande(!document.body.classList.contains('grande')); if (G.pref('grande')) grande(true);
const u = G.pref('ultima'); poner(DEMOS[0].hacer(), DEMOS[0].id); requestAnimationFrame(cuadro);
{ const d = DEMOS.find(d => d.id === u), k = porClave(u); G.pref('ultima', u); if (k) poner(k, u); else if (d) poner(d.hacer(), d.id); else if (u) G.lista().then(l => { const c = l.find(c => c.id === u); if (c) return abrirBytes(c.bytes, c.nombre, u, c.c); }).catch(() => { }); }
G.medias().then(l => { const j = l[0]; if (j) mostrar('Tienes una canción a medias', `<p><b>${esc(sinExt(j.nombre))}</b> va en ${pct(j)}%. Lo hecho está guardado.</p><button class="gr lleno" data-a="seguir" data-i="${esc(j.id)}">Seguir donde quedó</button><p>También la encuentras en «Canciones», donde puedes quitarla.</p>`); }).catch(() => { });
if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js');
window.FSJ = { A, S, motor, subir, abrirBytes, repetir, salida, cargarSonidos }; // para las pruebas
