// Entrada única: recibe los bytes de un archivo y devuelve la canción en el formato común.
// Guitar Pro (.gp3 .gp4 .gp5 .gpx .gp) y MusicXML (.musicxml .xml .mxl) los abre alphaTab; MIDI, midi.js.
import { leerMidi } from './midi.js';

export const TIPOS = '.gp,.gp3,.gp4,.gp5,.gpx,.mid,.midi,.kar,.musicxml,.mxl,.xml,.json,.mp3,.m4a,.wav,.flac,.ogg';
let cargando;
export const biblioteca = () => globalThis.alphaTab ? Promise.resolve(globalThis.alphaTab) : cargando ||= new Promise((ok, mal) => {
  const s = document.createElement('script'); s.src = 'alphatab.min.js';
  s.onload = () => ok(globalThis.alphaTab);
  s.onerror = () => { cargando = null; s.remove(); mal(Error('No se pudo cargar el lector de partituras. Revisa el internet y vuelve a intentar')); };
  document.head.append(s);
});

export async function leer(bytes, nombre = '') {
  const b = String.fromCharCode(...bytes.subarray(0, 4));
  if (!bytes.length) throw Error('El archivo está vacío');
  if (/^ID3/.test(b) || /^(OggS|fLaC)/.test(b) || bytes[0] === 255 && (bytes[1] & 224) === 224 && bytes[1] !== 254 || /\.(mp3|m4a|wav|flac|ogg|aac|opus)$/i.test(nombre)) { const e = Error('grabación'); e.audio = true; throw e; };
  if (b === '%PDF') throw Error('Ese es un PDF. Descarga la misma canción en MusicXML, MIDI o Guitar Pro');
  let c;
  if (b === 'MThd' || b === 'RIFF') c = leerMidi(bytes);
  else {
    const at = await biblioteca(); let s;
    try { s = at.importer.ScoreLoader.loadScoreFromBytes(bytes, new at.Settings()); }
    catch { throw Error('No pude leer ese archivo. Tiene que ser Guitar Pro, MIDI o MusicXML, y no estar dañado'); }
    c = deAlphaTab(at, s);
  }
  if (!c.pistas.some(p => !p.bateria && p.notas.length)) throw Error('El archivo abrió, pero no trae notas para tocar');
  if (/^(untitled|sin t[ií]tulo|no title|score|tempo track)?$/i.test((c.titulo || '').trim())) c.titulo = '';
  c.titulo ||= nombre.replace(/\.[^.]+$/, '').replace(/[\s_-]*(www\.)?[a-z0-9-]+\.(com|net|org|es)\b/gi, '').replace(/[_-]+/g, ' ').trim() || 'Sin título';
  return c;
}

export function deAlphaTab(at, score) {
  const set = new at.Settings(), mf = new at.midi.MidiFile();
  const g = new at.midi.MidiFileGenerator(score, set, new at.midi.AlphaSynthMidiFileHandler(mf, true));
  g.generate();
  const orden = g.tickLookup.masterBars.slice(0, 3000); // ya trae las repeticiones desplegadas
  const bars = [], tempos = [], letras = [], acordes = [];
  for (const m of orden) {
    const mb = m.masterBar;
    bars.push({ t: m.start, len: m.end - m.start, num: mb.timeSignatureNumerator, den: mb.timeSignatureDenominator, sec: mb.section?.text || mb.section?.marker || '' });
    for (const x of m.tempoChanges) if (x.tempo > 0 && tempos.at(-1)?.bpm !== x.tempo) tempos.push({ t: x.tick, bpm: x.tempo });
  }
  if (!tempos.length) tempos.push({ t: 0, bpm: score.tempo || 120 });
  tempos[0].t = 0;
  const pistas = score.tracks.map(tr => {
    const notas = [], golpes = []; let st = tr.staves;
    const bateria = st.some(s => s.isPercussion);
    // MuseScore guarda la guitarra dos veces (pentagrama y tablatura): se usa solo la tablatura
    const conCuerdas = st.filter(s => s.tuning.length && s.bars.some(b => b.voices.some(v => v.beats.some(q => q.notes.some(n => n.string > 0)))));
    if (conCuerdas.length) st = conCuerdas.slice(0, 1);
    const ult = new Map();
    let vistoL = false;
    for (const s of st) for (const m of orden) {
      const bar = s.bars[m.masterBar.index]; if (!bar) continue;
      for (const vz of bar.voices) for (const q of vz.beats) {
        const t = m.start + q.playbackStart;
        if (q.lyrics?.[0]) { (tr.L ||= []).push({ t, s: q.lyrics[0] }); vistoL = true; }
        if (q.chord?.name) acordes.push({ t, n: q.chord.name });
        const golpe = !!(q.golpe || q.deadSlapped);
        if (golpe) golpes.push({ t, k: 'tapa', v: .7 });
        if (q.isRest || t >= m.end) continue;
        const br = q.brushType === 1 || q.brushType === 3 ? (q.brushType === 1 ? -1 : 0) : q.brushType === 2 ? 1 : q.pickStroke === 1 ? -1 : q.pickStroke === 2 ? 1 : 0;
        for (const n of q.notes) {
          const cu = n.string > 0 && s.tuning.length ? n.string - 1 : -1, key = vz.index + '/' + s.index + '/' + (cu >= 0 ? cu : n.realValue), d = Math.max(60, q.playbackDuration);
          const o = ult.get(key);
          if (n.isTieDestination && o && o.t + o.d >= t - 60) { o.d = Math.max(o.d, t + d - o.t); continue; }
          const nn = { t, d, m: n.realValue, v: Math.min(1, .35 + n.dynamics * .08), vz: vz.index };
          if (cu >= 0) { nn.s = cu; nn.f = n.fret; }
          if (n.isDead) nn.x = 1;
          if (n.harmonicType) nn.h = 1;
          if (n.isPalmMute) nn.pm = 1;
          if (n.isHammerPullDestination) nn.ho = 1;
          if (n.slideOutType) nn.sl = 1;
          if (br && q.notes.length > 2) nn.br = br;
          if (q.slap || q.pop) nn.sp = 1;
          if (n.leftHandFinger > 0) nn.li = n.leftHandFinger;      // 1 índice … 4 meñique (0 = pulgar)
          if (n.rightHandFinger >= 0) nn.de = n.rightHandFinger;   // 0 p, 1 i, 2 m, 3 a
          notas.push(nn); ult.set(key, nn);
        }
      }
    }
    if (vistoL && tr.L.length > letras.length) { letras.length = 0; for (const l of tr.L) letras.push(l); }
    notas.sort((a, b) => a.t - b.t || a.m - b.m);
    const un = notas.filter((n, i) => { for (let j = i - 1; j >= 0 && notas[j].t === n.t; j--) if (notas[j].m === n.m && notas[j].s === n.s) return false; return true; });
    const af = conCuerdas.length ? [...st[0].tuning].reverse() : null;
    return { nombre: tr.name || '', prog: tr.playbackInfo.program, bateria, notas: un, golpes, af, capo: af ? st[0].capo : 0 };
  }).filter(p => p.notas.length);
  letras.sort((a, b) => a.t - b.t);
  acordes.sort((a, b) => a.t - b.t);
  return { titulo: score.title, artista: score.artist || score.music || '', pistas, bars, tempos, letra: letras, acordes };
}
