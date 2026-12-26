# Bitácora — Fingerstyle JAT

> Regla fija de Jorge para todas las aplicaciones: estar a la vanguardia, proponer mejoras, código liviano, respaldo de todo, pruebas duras antes de entregar.

## 26 dic 2026 — Primera versión
**Pedido de Jorge:** aplicación web para tocar en guitarra canciones a partir de archivos Guitar Pro, MIDI y MusicXML, estilo fingerstyle, con tablatura que corre, vertical y horizontal, y análisis de punteo y rasgueo. Mandó dos imágenes de referencia.
**Decisión de Jorge:** suspender los arreglos de las otras aplicaciones; si esta sale bien, ya no serían necesarias.
**Decisiones técnicas:** módulos de JavaScript sin React ni compilación, por la regla de código liviano. alphaTab 1.8.0 (licencia MPL 2.0) solo se descarga al abrir un Guitar Pro o MusicXML; el MIDI lo lee `js/midi.js`.

| Archivo | Qué hace |
|---|---|
| `js/leer.js`, `js/midi.js` | Abren los archivos y los pasan a un formato común |
| `js/digitar.js` | Acomoda las notas en las 6 cuerdas y arma el arreglo fingerstyle |
| `js/analizar.js` | Bajos, melodía, arpegio, rasgueo, dedos, acordes, tonalidad y cambios difíciles |
| `js/sonido.js` | Sonido, velocidad, repetición, metrónomo, acompañamiento |
| `js/dibujo.js` | Tablatura, hoja, guitarra y mástil |
| `js/guardar.js` | Canciones guardadas y archivo de respaldo |
| `js/app.js` | Botones y pantallas |

**Sonidos:** guitarra española de FreePats (CC0), los mismos de Tablaturas JAT, 15 notas en MP3. Se corrige la desafinación de cada grabación (hasta 25 centésimas).
**Pruebas:** `pruebas/lectura.mjs` (492 archivos: 392 abren y se analizan, 98 no traen notas, 2 se rechazan con aviso; en lo que acomoda la app no quedó ninguna posición imposible), `pruebas/oido.py` (graba el sonido y busca cada nota), `pruebas/pantalla.py` (celular vertical, chico, acostado y computadora; respaldo ida y vuelta).
**Respaldo:** botón «Guardar respaldo» en Canciones; baja un archivo con todas las canciones y se recupera con «Recuperar respaldo».
**Límites:** no abre grabaciones (MP3). Los dedos, acordes y voces son calculados cuando el archivo no los trae.
**Ícono:** sello de cera roja con guitarra cromada, dibujado por código.
