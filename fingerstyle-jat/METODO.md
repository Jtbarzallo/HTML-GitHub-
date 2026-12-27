# Método para pasar una canción a una sola guitarra
Aprobado por Jorge el 26 dic 2026 con «No te vayas nunca» (versiones 7 y 8). Meta: que suene muy parecida a la original.

1. **Escuchar antes de escribir.** Compás por compás: dónde rasguea la guitarra y con qué golpes, dónde va la melodía y quién la lleva (voz, guitarra, vientos), acordes, bajo, y dónde se calla cada uno. Con MP3 y MIDI se comparan los dos.
2. **La introducción lleva su tema y su ritmo de verdad.** Nunca notas sueltas del acorde.
3. **El rasgueo va donde suena en el original** y se calla donde el original se calla. Con voz: más suave y solo en las cuerdas libres.
4. **La melodía cantada, en su altura cómoda:** trastes bajos, frases con respiración, ligados y vibrato suave. Nada tapa la melodía.
5. **Las frases que contestan a la voz** (requinto, saxo, violín) se tocan cuando la voz calla.
6. **Sonido:** grabaciones reales de guitarra. Acero para baladas pop; para rumba flamenca se prueba primero nailon.
7. **Tocable:** mano izquierda de 4 trastes como máximo.
8. **Confirmar el pulso antes de transcribir.** En rumba los golpes van 3 + 3 + 2 y el detector puede engañarse.
9. **Comprobar:** parecido de acordes con la original, melodía por encima del resto, y no cambiar lo que Jorge ya aprobó.
10. **Entregar:** MP3, tablatura, Guitar Pro, MIDI y MusicXML, con número de versión.

Herramientas: `pruebas/solista.mjs` (arreglo), `pruebas/acero.py` (sonido), `pruebas/a_gp.py` (Guitar Pro). Desde el 27 dic 2026 la app hace esto sola (`js/solo.js` y `js/version.js`); los guiones a mano quedan para casos especiales.

**Hechas:** «No te vayas nunca» (versión 8) y «Un Amor» de Gipsy Kings (versión 1; Jorge la oyó en Tablaturas JAT y dijo que suena bien, 27 dic 2026).

**Cuando hay audio y MIDI:** la grabación manda en forma, tempo y acordes; el MIDI sirve para punteos rápidos, adornos y golpes exactos. Si no coinciden, se mide contra la grabación.

**Guitarra sola en la grabación:** no se arregla nada; se copia nota por nota con el tiempo y la fuerza del guitarrista.
**Sonido:** siempre `pruebas/guitarra.py`, midiendo el timbre contra una guitarra real antes de entregar.
