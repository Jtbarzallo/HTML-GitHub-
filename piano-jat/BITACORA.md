# Bitácora de Piano JAT
Reglas fijas: todo con respaldo, código liviano, revisar MEJORAS.md antes de cambiar, proponer siempre innovaciones.
Dirección: https://jtbarzallo.github.io/HTML-GitHub-/piano-jat/ · Copia en Claude: https://claude.ai/artifact/L97gfzP6SQWKnnMdjsryRD (es el mismo contenido, sin la cabecera de index.html)

## 1 ene 2027: MuseScore vuelve
**Pedido de Jorge:** «Deja MuseScore. Ya estoy suscrito». Va primero en la lista de cada canción; debajo siguen las páginas gratis. `canciones/prueba.py` sin fallas.

## 1 ene 2027 (tarde 5): solo páginas sin suscripción
**Pedido de Jorge:** «tiene que ser páginas que no pidan suscripción».
**Hecho:** se quitó MuseScore. Al tocar una canción que no tiene, salen debajo las páginas gratis y sin cuenta: BitMidi, MIDI World y Google sin las que cobran (lista `CAT_NO` en `canciones/catalogo.js`). Otro toque las esconde.
**Revisado el 1 ene 2027:** BitMidi da el archivo directo; MIDI World tiene menos canciones. Hay poca música en español en estas páginas. Google puede mostrar alguna página de pago que no esté en la lista.
**Pruebas:** `canciones/prueba.py` sin fallas.

## 1 ene 2027 (tarde 4): buscar en otros sitios
**Pedido de Jorge:** «si no la encuentro en MuseScore, puede buscarla en otro lado»; «cualquier archivo que se pueda abrir en las aplicaciones».
**Otros sitios:** al tocar una canción se abre MuseScore y debajo de ella quedan los botones Todo Internet (Google con los formatos que la app abre), BitMidi y MIDI World. Lo que no está en la lista se escribe en el buscador y se busca igual. Código en `canciones/catalogo.js`.
**Pruebas:** `canciones/prueba.py` sin fallas. **Límite:** la app no lee PDF, así que no se busca.

## 1 ene 2027 (tarde 3): carpetas de canciones
**Pedido de Jorge (por voz):** carpetas para encontrar mejor las canciones, por artista o por nombre de canción, en orden alfabético, amigable en un teléfono pequeño.
**Hecho:** «Carpetas de canciones»: dos formas de verlas, buscador que no necesita tildes y ✔ en las que ya tiene. Las pedidas y las suyas van juntas; si no se sabe quién la canta, queda en «Sin artista», al final.
**Cómo está hecho:** `canciones/catalogo.js` es el mismo código para Piano y Fingerstyle; `canciones/repartir.py` lo pasa junto con la lista. Tablaturas JAT lleva su copia de la lista en su repositorio. Los «Años 80 y 90» pasaron a la carpeta de su artista.
**Pruebas:** `python3 canciones/prueba.py CARPETA_FOTOS` (320 y 568 puntos de ancho), sin fallas.

## 1 ene 2027 (tarde 2): cancionero, versión para cantar y lista única de canciones
- Botón «Letra»: Jorge pega la letra, se reparte por sílabas sobre la melodía y lleva los acordes encima (deducidos de las notas). Cada línea se puede corregir mientras suena.
- «Completa» o «Para cantar»: calla la nota más alta de la mano derecha (la melodía).
- Las canciones pedidas salen de `canciones/pedidas.txt` (`python3 canciones/repartir.py` las pasa a Piano JAT y Fingerstyle JAT).

## 1 ene 2027 (tarde): aplicación para Android, escalera para leer partituras y escalas
- **Android (Xiaomi)**, carpeta `android/`: la misma página dentro de una APK; abre sin internet, encuentra sola las XML y MIDI, «Abrir con», micrófono, pantalla completa, respaldo solo en Descargas/Piano JAT y botón de actualizar. Se compila y prueba sola en GitHub (`piano.yml`).
- **Aprender** ahora abre tres caminos: la canción por pedazos, la escalera (11 escalones, de Do-Re-Mi a pedazos de la canción abierta) y escalas.
- **Escalas:** 12 mayores y 12 menores naturales con sus dedos, y canciones de dominio público para practicarlas. Todo va: escuchar, derecha, izquierda, juntas, a tiempo.
- Las canciones con dueño que pidió Jorge no se copian: la lista lleva a buscarlas y, si ya están en «Mis canciones», las abre.
- Claves y notas del pentagrama: fuente Bravura (licencia OFL).
- Pruebas: `pruebas/escalera.js` (sube los 11 escalones parado y acostado) y `pruebas/probar_app.py`.

## 1 ene 2027: aplicación con ícono, pantalla completa y carpeta
- Las canciones pasan de la memoria chica del navegador (5 MB) a su base de datos; las viejas se pasan solas.
- Pantalla completa: quedan solo «Tocar» y «Salir». En Android también esconde el navegador. El iPhone no deja hacerlo a una página: ahí se logra con «Agregar a Inicio».
- Lo guardado en la dirección de Claude, en Safari y en la aplicación instalada son lugares distintos: se pasa con «Guardar copia en un archivo».
- Pruebas en celular simulado: 300 canciones, recargar, repetidas, borrar; parado, acostado y pantalla completa. Falta el iPhone real.
