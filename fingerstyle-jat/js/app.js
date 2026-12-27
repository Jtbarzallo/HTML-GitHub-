import { leer, TIPOS } from './leer.js';
import { arreglar, esGuitarra } from './digitar.js';
import { preparar, enEspanol, figura, nota, DEDOS, PC } from './analizar.js';
import { Motor, cargarSonidos, guitarraDe, salida } from './sonido.js';
import * as D from './dibujo.js';
import * as G from './guardar.js';
import { DEMOS } from './demos.js';
import { version, banda } from './version.js';
import { aMidi, aXml, aGp } from './exportar.js';

const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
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
function poner(c, id, audio) { motor.parar(); if (S.url) URL.revokeObjectURL(S.url); S.url = null; motor.orig = null; motor.modo = 'g'; motor.compara = false; if (audio && c.oido && !c.oido.partitura) { S.url = URL.createObjectURL(new Blob([audio])); motor.orig = new Audio(S.url); motor.ini = c.oido.ini; } const { o, i } = opciones(c); S.c = c; S.op = o; S.id = id; motor.voz = { b: true, m: true, a: true, r: true }; motor.banda = motor.sube = false; motor.vel = 1; S.pisada = null; elegir(i); $('titulo').textContent = c.titulo; G.pref('ultima', id); }
const resto = p => { const u = p.arreglo && !S.c.oido ? p.usa : [p]; return S.c.pistas.filter(q => !u.includes(q) && !q.armada); };
function elegir(i) {
  const v = motor.vel; S.cual = i; const p = S.op[i].p; S.r = preparar(S.c, p); S.hk = S.rk = S.gk = null; S.v0 = 1;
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
    try { await abrirBytes(new Uint8Array(await f.arrayBuffer()), f.name); bien++; } catch (e) { if (e.audio) { grabacion(f); return; } avisar(e.message, 8000); }
  }
  if (bien) { $('hojaInf').close(); const q = S.r.quitadas, a = S.op[S.cual]; avisar(a.p.arreglo ? 'Lista. Armé la versión para guitarra con toda la canción' : q ? `Lista. Acomodé la música a la guitarra (${q} notas que una mano no alcanza quedaron fuera)` : 'Lista para tocar'); }
}

// —— Grabaciones: separar, escuchar y armar la versión de guitarra ——
let obrero, audioF; const MOVIL = /android|iphone|ipad|mobile/i.test(navigator.userAgent);
function grabacion(f) {
  audioF = f; $('aviso').hidePopover();
  mostrar('Pasar una grabación a guitarra', `<p>La aplicación separa la voz, el bajo, la batería, la guitarra, el piano y los demás instrumentos, escucha qué toca cada uno y arma una versión para una sola guitarra. Se hace una sola vez por canción.</p>
  ${MOVIL ? '<p><b>Es un trabajo pesado y calienta el celular.</b> Mejor hazlo en una computadora: abre allá esta misma aplicación, sube la canción y al terminar toca «Pasar al celular».</p>' : '<p>Tarda varios minutos. Deja esta pestaña abierta.</p>'}
  <button class="gr ${MOVIL ? '' : 'lleno'}" data-a="separar">${MOVIL ? 'Hacerlo aquí de todos modos' : 'Empezar'}</button>`);
}
async function separar() {
  const f = audioF, bytes = new Uint8Array(await f.arrayBuffer()); mostrar('Pasando a guitarra', `<p id="oQue">Leyendo la canción</p><progress id="oBar" max="1" value="0"></progress><button class="gr" data-a="alto">Cancelar</button>`); $('hojaInf').oncancel = e => obrero && e.preventDefault();
  let a; try { a = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(bytes.slice().buffer); } catch { $('hojaInf').close(); return avisar('No pude leer el sonido de ese archivo', 7000); }
  if (a.duration > 900) { $('hojaInf').close(); return avisar('Es muy larga: máximo 15 minutos', 7000); } if (a.duration < 8) { $('hojaInf').close(); return avisar('Es muy corta: necesito al menos 8 segundos', 7000); }
  const L = a.getChannelData(0).slice(), R = (a.numberOfChannels > 1 ? a.getChannelData(1) : a.getChannelData(0)).slice(); a = null; despierta(1);
  obrero = new Worker(new URL('obrero.js', import.meta.url), { type: 'module' }); const fin = t => { obrero?.terminate(); obrero = null; despierta(0); $('hojaInf').close(); if (t) avisar(t, 9000); };
  obrero.onerror = () => fin('No se pudo separar la canción en este equipo'); obrero.postMessage({ L, R, prueba: window.PRUEBA }, [L.buffer, R.buffer]);
  obrero.onmessage = async ({ data: d }) => { if (d.P) { window.PISTAS = d.P; return; } if (d.e) return fin(d.e); if (d.c) { const c = d.c; c.titulo = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(); if (!c.oido.solo && !version(c)) return fin('No encontré una melodía o acordes claros en esa grabación'); const id = 'c' + Date.now(); await G.guardar({ id, nombre: f.name, titulo: c.titulo, fecha: Date.now(), bytes, c }); poner(c, id, bytes); return fin(c.oido.solo ? 'Lista. Era una guitarra sola: copié lo que toca, nota por nota' : 'Lista. Esta es la versión para una guitarra'); } if ($('oBar')) { $('oBar').value = d.p; $('oQue').textContent = d.t; } };
}

// —— Hojas de información ——
function mostrar(t, html) { $('hTit').textContent = t; $('hCuerpo').innerHTML = html; const d = $('hojaInf'); if (!d.open) d.showModal(); d.scrollTop = 0; }
const FIRMA = `<div class="firma"><svg viewBox="0 0 150 22"><path d="M4 9q12-9 24 0t24 0 24 0 24 0 24 0 22 0M16 17q12-7 24 0t24 0 24 0 24 0 22 0"/></svg><b><i>Jan</i>Oceans</b><br>JAT – Jorge Andrés Toledo<br>Cuenca, Ecuador · diciembre de 2026</div>`;
async function verCanciones() {
  const l = await G.lista(), pend = l.some(c => c.fecha > (G.pref('respaldo') || 0));
  mostrar('Canciones', `<div class="zona"><button class="gr lleno" data-a="subir">Subir una canción</button><p>Tablaturas (Guitar Pro, MIDI, MusicXML) o grabaciones (MP3). En computadora también puedes arrastrarlos a la pantalla.</p></div>
  <h3>Para empezar</h3>${DEMOS.map(d => `<div class="fila"><button class="n" data-a="demo" data-i="${d.id}">${d.titulo}<small>${d.sub}</small></button></div>`).join('')}
  <h3>Tus canciones</h3>${l.length ? l.map(c => `<div class="fila"><button class="n" data-a="abrir" data-i="${esc(c.id)}">${esc(c.titulo)}<small>${esc(c.nombre)}</small></button><button class="red" data-a="borrar" data-i="${esc(c.id)}" aria-label="Quitar ${esc(c.titulo)}">✕</button></div>`).join('') : '<p>Las que subas se quedan guardadas aquí.</p>'}
  <h3>Respaldo</h3><p>${l.length ? pend ? 'Tienes canciones nuevas sin respaldar. ' : 'Todo está respaldado. ' : ''}El respaldo es un archivo que se guarda en tus Descargas: si se borran los datos del navegador, con él recuperas todas tus canciones.</p>
  <div class="dos"><button data-a="resp" ${l.length ? '' : 'disabled'}${pend ? ' class="ambar"' : ''}>Guardar respaldo</button><button data-a="rest">Recuperar respaldo</button></div>${FIRMA}`);
}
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
  mostrar('Sonido y guitarra', `${S.op.length > 1 ? `<h3>Qué toca la guitarra</h3><p>La opción de fingerstyle junta la melodía, el bajo y los acordes de toda la canción en una sola guitarra.</p>${S.op.map((o, i) => `<label class="sw"><span>${esc(o.n)}</span><input type="radio" name="pista" data-p="${i}" ${i === S.cual ? 'checked' : ''}></label>`).join('')}` : ''}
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
    + f(`<path d="M22 24h44a10 10 0 0 1 0 20H26M30 14 20 24l10 10" stroke="${C.m}" stroke-width="3"/>`, '«Repetir» toca el mismo pedazo una y otra vez para practicarlo.')
    + f(`<text x="46" y="40" font-size="22" font-weight="800" text-anchor="middle" fill="#f3f6f8" stroke="none">60%</text>`, 'Con − y + cambias la velocidad. El tono de la guitarra no cambia.')
    + f(`<rect x="14" y="16" width="64" height="32" rx="5" stroke="#f3f6f8" stroke-width="2"/><path d="M14 26h64M14 36h64" stroke="#4b5863"/>`, 'Acuesta el celular para ver la tablatura más ancha y el mástil completo.') + FIRMA);
}

async function sacar(t) {
  const n = `${S.c.titulo.replace(/[^\p{L}\p{N} ._-]/gu, ' ').trim() || 'Cancion'} - guitarra.${t}`; if (t === 'wav') avisar('Grabando la guitarra…', 60000); let d;
  if (t === 'mid') d = aMidi(S.c, S.r); else if (t === 'gp') d = await aGp(S.c, S.r); else if (t === 'musicxml') d = aXml(S.c, S.r);
  else { const a = await motor.grabar(), k = a.length, v = new DataView(new ArrayBuffer(44 + k * 4)), L = a.getChannelData(0), R = a.getChannelData(1), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + k * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, 44100, true); v.setUint32(28, 176400, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, k * 4, true); for (let i = 0; i < k; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); } d = new Uint8Array(v.buffer); botones(); }
  await G.bajar(n, d, { mid: 'audio/midi', wav: 'audio/wav', musicxml: 'application/xml', gp: 'application/octet-stream' }[t]); avisar('Guardada en tus Descargas: ' + n, 7000);
}
// —— Reproducción ——
function voces() { $('voces').innerHTML = VOZ.map(([v, n]) => `<button class="voz" style="--c:var(--${v})" data-v="${v}" aria-pressed="${motor.voz[v]}"${S.r.cuenta[v] ? '' : ' disabled'}><span>${v === 'r' && !S.r.ras && S.r.golpes.length ? 'Golpes' : n}</span><i>${'<s></s>'.repeat(6)}</i><small>${S.r.pct[v]}%</small></button>`).join(''); }
function botones() {
  $('icoTocar').setAttribute('d', motor.on ? 'M7 4h3v16H7zM14 4h3v16h-3z' : 'M7 4v16l13-8z'); $('bTocar').setAttribute('aria-label', motor.on ? 'Pausa' : 'Tocar');
  $('vel').textContent = Math.round(motor.vel * 100) + '%'; $('bRepetir').setAttribute('aria-pressed', !!motor.bucle); $('bRepetir').textContent = motor.bucle ? 'Repitiendo' : 'Repetir'; $('bHoja').textContent = hoja ? 'Correr' : 'Ver hoja'; document.body.classList.toggle('hoja', hoja); pinta();
}
let wake; const despierta = async on => { try { if (on) wake = await navigator.wakeLock?.request('screen'); else { await wake?.release(); wake = null; } } catch { } };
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
  if (!motor.on && g && S.pisada === g.t && motor.pos === g.t) h = g.ras ? `<b>${g.mute ? 'Golpe apagado: apoya la mano y rasguea' : g.dir > 0 ? 'Rasguea hacia abajo ↓' : 'Rasguea hacia arriba ↑'}</b>${ac ? `<span class="s">${esc(ac.n)} · ${enEspanol(ac)}</span>` : ''}`
    : g.n.map(n => `<span><b style="color:${D.COL[n.voz]}">${ORD[n.s]} cuerda ${n.f ? 'traste ' + n.f : 'al aire'}</b> <span class="s">${n.f ? IZ[n.iz] + ' pisa, ' : ''}${DEDOS[n.der] || 'dedo'} toca</span></span>`).join('');
  else if (ac) h = `<span class="c">${esc(ac.n)}</span><span>${enEspanol(ac)}</span>${nx ? `<span class="s">viene <b>${esc(nx.n)}</b> ${enEspanol(nx)}</span>` : ''}`;
  if (h !== lineaAnt) { $('linea').innerHTML = lineaAnt = h; }
}
let nivel = { b: 0, m: 0, a: 0, r: 0 }, gAnt = -1, goA = -1;
function cuadro() {
  requestAnimationFrame(cuadro); if (!S.r || !motor.on && !sucio) return; sucio = false;
  const t = motor.ahora(), M = D.manos(S, t), an = matchMedia('(orientation:landscape)').matches;
  aSitio = hoja ? D.hoja($('tab'), S, t, zoom) : D.tabla($('tab'), S, t, an && innerHeight > 600 ? 1.9 : zoom * 1.15);
  D.resumen($('resumen'), S, t); if (!hoja) (an ? D.mastil : D.guitarra)($('guitarra'), S, t, M); linea(M, t);
  { const k = D.golpeEn(S, t); if (k !== goA) { goA = k; if (k >= 0 && motor.on) nivel.r = 6; } }
  if (M.i !== gAnt) { gAnt = M.i; if (M.cur && M.cur.t + 200 > t) for (const n of M.cur.n) if (motor.voz[n.voz]) nivel[n.voz] = 3 + n.v * 3.4; }
  for (const b of $('voces').children) { const v = b.dataset.v, k = Math.round(nivel[v]); if (b.k !== k) { b.k = k;[...b.querySelectorAll('s')].forEach((s, i) => { s.style.height = 30 + i * 14 + '%'; s.className = i < k ? 'on' : ''; }); } nivel[v] = Math.max(0, nivel[v] - .16); if (nivel[v] && !motor.on) sucio = true; }
}

// —— Toques ——
$('archivo').accept = /android/i.test(navigator.userAgent) ? '' : TIPOS; // Android esconde los .gp si se le pone filtro
$('archivo').onchange = e => { const f = [...e.target.files]; e.target.value = ''; subir(f); };
$('archivoResp').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const { n } = await G.restaurar(await f.text()); G.pref('respaldo', Date.now()); avisar(`Recuperadas ${n} canciones`); verCanciones(); } catch (x) { avisar(x instanceof SyntaxError ? 'Ese archivo no es un respaldo de Fingerstyle JAT' : x.message); } };
$('bCanciones').onclick = verCanciones; $('bAyuda').onclick = verAyuda; $('bAnalisis').onclick = verAnalisis; $('bRepetir').onclick = verRepetir; $('bSonido').onclick = verSonido;
$('bHoja').onclick = () => { hoja = !hoja; G.pref('hoja', hoja); botones(); }; $('bTocar').onclick = tocar; $('bAnt').onclick = () => paso(-1); $('bSig').onclick = () => paso(1);
$('bAtras').onclick = () => { S.pisada = null; motor.ir(motor.bucle ? motor.bucle[0] : 0); pinta(); };
const vel = async d => { await motor.velocidad(Math.round((motor.vel + d) * 20) / 20); botones(); }; $('bLento').onclick = () => vel(-.05); $('bRapido').onclick = () => vel(.05);
$('voces').onclick = e => { const b = e.target.closest('.voz'); if (!b) return; const v = b.dataset.v; motor.voz[v] = !motor.voz[v]; b.setAttribute('aria-pressed', motor.voz[v]); };
$('hCerrar').onclick = () => $('hojaInf').close(); $('hojaInf').onclick = e => { if (e.target === $('hojaInf')) $('hojaInf').close(); };
$('hCuerpo').onchange = e => { const t = e.target; if (t.id === 'sBanda') motor.banda = t.checked; else if (t.id === 'sMetro') motor.metro = t.checked; else if (t.id === 'sCuenta') G.pref('cuenta', cuenta = t.checked); else if (t.id === 'sSube') motor.sube = t.checked; else if (t.dataset.g) { const o = motor.on; motor.parar(); G.pref('guitarra', t.dataset.g); guitarraDe(t.dataset.g); if (o) motor.tocar().catch(() => avisar('No se pudo cargar el sonido. Revisa el internet')); } else if (t.dataset.m) { const o = motor.on; motor.parar(); motor.modo = t.dataset.m; if (motor.compara) { motor.compara = false; motor.bucle = null; botones(); } if (o) motor.tocar(); } else if (t.dataset.p) { elegir(+t.dataset.p); verSonido(); } };
$('hCuerpo').onclick = async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = b.dataset.i;
  try {
    if (a === 'subir') $('archivo').click(); else if (a === 'rest') $('archivoResp').click();
    else if (a === 'demo') { poner(DEMOS.find(d => d.id === i).hacer(), i); $('hojaInf').close(); }
    else if (a === 'abrir') { const c = (await G.lista()).find(c => c.id === i); await abrirBytes(c.bytes, c.nombre, i, c.c); $('hojaInf').close(); }
    else if (a === 'separar') await separar(); else if (a === 'alto') { obrero?.terminate(); obrero = null; despierta(0); $('hojaInf').close(); }
    else if (a === 'sacar') await sacar(i);
    else if (a === 'pasar') { await G.respaldar(S.id); avisar('Pásate ese archivo al celular y ábrelo con «Subir una canción»', 8000); }
    else if (a === 'borrar') { if (b.dataset.si) { await G.borrar(i); verCanciones(); } else { b.dataset.si = 1; b.textContent = '¿Quitar?'; b.style.width = '92px'; } }
    else if (a === 'resp') { const n = await G.respaldar(); avisar(`Respaldo de ${n} ${n === 1 ? 'canción' : 'canciones'} listo`); verCanciones(); }
    else if (a === 'rep') await repetir(Math.max(0, nBar(Math.min(motor.ahora(), S.r.fin - 1))), +i, 0); else if (a === 'comparar') { const b = Math.max(0, nBar(Math.min(motor.ahora(), S.r.fin - 1))); motor.parar(); motor.modo = 'o'; motor.compara = true; const cu = cuenta; cuenta = false; await repetir(b, 4, 1, false); cuenta = cu; quien(); }
    else if (a === 'norep') { motor.bucle = null; motor.sube = false; if (motor.compara) { motor.parar(); motor.compara = false; motor.modo = 'g'; botones(); } if (motor.on) await motor.ir(motor.ahora()); $('hojaInf').close(); botones(); }
    else if (a === 'duro') await repetir(Math.max(0, +i - 1), +i ? 2 : 1, .6, true);
    else if (a === 'mel') { const n = S.r.notas[i]; motor.parar(); motor.pos = S.pisada = S.r.G.findLast(g => g.t <= n.t + 1).t; botones(); await motor.sonar({ n: [n], d: 960 }); }
    else if (a === 'zoom') { G.pref('zoom', zoom = +i); verSonido(); pinta(); }
  } catch (x) { avisar(x.message || 'No se pudo hacer'); }
};
const irA = t => { S.pisada = null; motor.ir(t); pinta(); };
{ // arrastrar la tablatura con el dedo, o tocar un punto
  let p = null; const c = $('tab'); c.onpointerdown = e => { p = { x: e.clientX, t: motor.ahora(), on: motor.on, mov: 0 }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!p || hoja) return; const d = e.clientX - p.x; if (!p.mov && Math.abs(d) < 8) return; if (!p.mov) { p.mov = 1; motor.parar(); } const q = aSitio(0), z = aSitio(100); S.pisada = null; motor.pos = Math.max(0, Math.min(S.r.fin - 1, p.t - d * (z - q) / 100)); pinta(); };
  c.onpointerup = e => { if (!p) return; const q = c.getBoundingClientRect(); if (p.mov) { if (p.on) motor.tocar(); botones(); } else { const t = aSitio?.(e.clientX - q.left - (hoja ? 0 : 13), e.clientY - q.top); if (t >= 0 && t < S.r.fin) irA(hoja ? S.r.G.findLast(g => g.t <= t)?.t ?? 0 : t); } p = null; }; c.onpointercancel = () => p = null;
  const r = $('resumen'); const f = e => irA((e.offsetX / r.clientWidth) * S.r.fin); r.onpointerdown = f;
}
let prof = 0; addEventListener('dragenter', e => { e.preventDefault(); prof++; $('soltar').hidden = false; }); addEventListener('dragover', e => e.preventDefault()); addEventListener('dragleave', () => { if (--prof <= 0) { prof = 0; $('soltar').hidden = true; } }); addEventListener('drop', e => { e.preventDefault(); prof = 0; $('soltar').hidden = true; if (e.dataTransfer.files.length) subir([...e.dataTransfer.files]); });
addEventListener('keydown', e => { if ($('hojaInf').open || e.target.closest('input')) return; if (e.code === 'Space') { e.preventDefault(); tocar(); } else if (e.key === 'ArrowRight') paso(1); else if (e.key === 'ArrowLeft') paso(-1); });
new ResizeObserver(pinta).observe(document.body); addEventListener('resize', () => { S.gk = null; pinta(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (motor.on) despierta(1); pinta(); } });

const u = G.pref('ultima'); poner(DEMOS[0].hacer(), DEMOS[0].id); requestAnimationFrame(cuadro);
{ const d = DEMOS.find(d => d.id === u); G.pref('ultima', u); if (d) poner(d.hacer(), d.id); else if (u) G.lista().then(l => { const c = l.find(c => c.id === u); if (c) return abrirBytes(c.bytes, c.nombre, u, c.c); }).catch(() => { }); }
if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js');
window.FSJ = { S, motor, abrirBytes, repetir, salida, cargarSonidos }; // para las pruebas
