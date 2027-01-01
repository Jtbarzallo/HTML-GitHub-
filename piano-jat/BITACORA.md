# Bitácora de Piano JAT
Reglas fijas: todo con respaldo, código liviano, revisar MEJORAS.md antes de cambiar, proponer siempre innovaciones.
Dirección: https://jtbarzallo.github.io/HTML-GitHub-/piano-jat/ · Copia en Claude: https://claude.ai/artifact/L97gfzP6SQWKnnMdjsryRD (es el mismo contenido, sin la cabecera de index.html)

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
