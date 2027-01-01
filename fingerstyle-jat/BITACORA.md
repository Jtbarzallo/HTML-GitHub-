# Bitácora — Fingerstyle JAT

> Regla fija de Jorge para todas las aplicaciones: estar a la vanguardia, proponer mejoras, código liviano, respaldo de todo, pruebas duras antes de entregar.

## 1 ene 2027 — MuseScore vuelve
**Pedido de Jorge:** «Deja MuseScore. Ya estoy suscrito». Va primero en la lista de cada canción; debajo siguen las páginas gratis. `canciones/prueba.py` sin fallas.

## 1 ene 2027 — Solo páginas sin suscripción
**Pedido de Jorge:** «tiene que ser páginas que no pidan suscripción».
**Hecho:** se quitó MuseScore. Al tocar una canción que no tiene, salen debajo las páginas gratis y sin cuenta: GProTab (Guitar Pro), BitMidi, MIDI World y Google sin las que cobran (lista `CAT_NO` en `canciones/catalogo.js`). Otro toque las esconde.
**Revisado el 1 ene 2027:** BitMidi da el archivo directo; GProTab dice que no pide registro y se busca solo por título (con el artista casi no encuentra); MIDI World tiene menos canciones. Hay poca música en español en estas páginas. Google puede mostrar alguna página de pago que no esté en la lista.
**Pruebas:** `canciones/prueba.py` sin fallas.

## 1 ene 2027 — Buscar en otros sitios
**Pedido de Jorge:** «si no la encuentro en MuseScore, puede buscarla en otro lado»; «cualquier archivo que se pueda abrir en las aplicaciones».
**Otros sitios:** al tocar una canción se abre MuseScore y debajo de ella quedan los botones Todo Internet (Google con los formatos que la app abre), GProTab (Guitar Pro), BitMidi y MIDI World. Lo que no está en la lista se escribe en el buscador y se busca igual. Código en `canciones/catalogo.js`.
**Pruebas:** `canciones/prueba.py` sin fallas. **Límite:** la app no lee PDF, así que no se busca.

## 1 ene 2027 — Carpetas de canciones
**Pedido de Jorge (por voz):** carpetas para encontrar mejor las canciones, por artista o por nombre de canción, en orden alfabético, amigable en un teléfono pequeño.
**Hecho:** «Carpetas de canciones»: dos formas de verlas, buscador que no necesita tildes y ✔ en las que ya tiene. Las pedidas y las suyas van juntas; si no se sabe quién la canta, queda en «Sin artista», al final.
**Cómo está hecho:** `canciones/catalogo.js` es el mismo código para Piano y Fingerstyle; `canciones/repartir.py` lo pasa junto con la lista. Tablaturas JAT lleva su copia de la lista en su repositorio. Los «Años 80 y 90» pasaron a la carpeta de su artista.
**Pruebas:** `python3 canciones/prueba.py CARPETA_FOTOS` (320 y 568 puntos de ancho), sin fallas.

## 1 ene 2027 — Aprender: escucha la guitarra, escalera, rasgueos, afinador y cancionero
**Pedidos de Jorge (por voz):** lo mismo que Piano JAT para guitarra, con pentagrama y tablatura juntos y grandes; que la nota avance solo si suena la cuerda; calibrar; que grabe y marque en rojo lo fallado; que la velocidad suba sola; menos botones y alto contraste; rasgueo siempre que se pueda; canciones para escuchar normal o aprender; cancionero donde él pega la letra; dos versiones (completa y solo acompañamiento). Cada canción que pida va a Piano JAT y aquí.
**Hecho:** botón «Aprender» (`js/aprender.js`, `js/oido.js`, `js/cancionero.js`) y botón «Grande». Siete canciones de dominio público con melodía y rasgueo, cada una con versión para cantar; 24 escalas y 2 pentatónicas; 5 rasgueos.
**Canciones pedidas:** `canciones/pedidas.txt` es la lista única; `canciones/repartir.py` la pasa a las dos aplicaciones. Tienen dueño: no se incluyen sus notas ni sus letras, la lista lleva a buscarlas y reconoce las que ya tiene.
**Pruebas (`pruebas/aprender.cjs`, con la guitarra grabada entrando por un micrófono simulado):** 87 de 87 notas, 24 de 24 rasgueos, un acorde equivocado de tres pasó como bueno; afinador con 1 a 2 centésimas de error.
**Límite:** falta probar con la guitarra real de Jorge y el ruido de su casa.

## 28 dic 2026 — Mis carpetas, ritmo original en la pista final y volumen por pista
**Pedido de Jorge:** «hazlo» a las dos ideas propuestas; y que reconozca las carpetas donde ya tiene archivos XML, MIDI y otros, «como cuando buscamos música».
**Mis carpetas (`js/carpeta.js`, `MainActivity.kt`):** en «Canciones» salen solas las carpetas del celular (y la tarjeta) que tienen MusicXML, MIDI o Guitar Pro; se entra, se busca por nombre y se abre con un toque. Pide una vez «acceso a todos los archivos»: Android no deja escoger la carpeta Descargas de otra manera. Solo lee. Un XML que no es música no se cuenta. Abrir dos veces el mismo archivo no lo repite en «Tus canciones». En computadora se escoge la carpeta.
**«Con su ritmo»:** cuarta forma de hacer la pista final, la primera de la lista. Usa el mismo arreglista de la aplicación, pero solo con las pistas escogidas: si la guitarra escogida rasguea debajo de la voz, la versión también. Solo se ofrece si todos los compases son iguales.
**Volumen por pista:** de 20 a 150 %, se oye al instante, se guarda por canción y cuenta en la pista final.
**Errores encontrados al probar:** el rasgueo se volvía arpegio cuando entraba la voz (89 rasgueos, ahora 211); posiciones que una mano no alcanza junto a la melodía (ahora se quita la nota de acompañamiento).
**Pruebas:** `pruebas/pistas.mjs` y `pruebas/pistas.py` sin fallas; carpetas en `pruebas/probar_app.py` (Android simulado).

## 27 dic 2026 (noche) — Mesa de pistas, como en Tablaturas JAT
**Pedido de Jorge:** mandó la pantalla de pistas de Tablaturas JAT: «Fingerstyle debe tener esta opción».
**Hecho (`js/pistas.js`):** botón «Pistas» cuando la canción trae varios instrumentos (partitura o grabación ya separada). Escuchar todas, callar, «Sola», «Melodía», «Ocultar», tocar el dibujo para oír desde ahí, ver hasta cuatro tablaturas juntas con silencio por pista, y «Hacer mi pista final» en tres niveles (completo, medio, fácil). Todo suena con la guitarra real de la aplicación.
**Reglas de la pista final:** la melodía elegida nunca se quita ni queda tapada; el bajo va con el pulgar; el resto acompaña por debajo. Las pistas repetidas empiezan ocultas. La batería no entra.
**Respaldo:** la elección se guarda por canción; al hacer la pista final va también en la copia de Descargas. Se guardan las últimas cinco.
**Ligero:** se guarda la receta, no las notas; abre en menos de 10 ms en canciones normales y 155 ms con 12 pistas y 72.000 notas (en computadora).
**Errores encontrados al probar:** la melodía quedaba tan aguda que la mano no alcanzaba el bajo (se bajó al registro medio); si se cerraba mientras cargaba el sonido, empezaba a sonar sola.
**Pruebas:** `pruebas/pistas.mjs` (notas, posiciones y melodía completa: 0 fallas) y `pruebas/pistas.py` (cuatro tamaños de pantalla, sonido medido, cerrar y abrir, borrar todo y recuperar: 0 fallas). Falta que Jorge la oiga en su celular.

## 27 dic 2026 — Aplicación de Android y avance que no se pierde
**Lo que dijo Jorge:** una canción puesta en la madrugada no terminó ni se guardó; tarda demasiado (la pantalla decía 52 minutos); en el navegador es lento, difícil de manejar y la imagen no es adecuada; pidió la aplicación para celular.
**Causa:** el navegador separaba con un solo núcleo y guardaba solo al final; si la página se cerraba, se perdía todo. El marco del navegador agrandaba y cortaba la pantalla.
**Aplicación (`android/`):** usa las mismas pantallas de esta carpeta (se copian al armar, no hay dos versiones). `Taller.kt` separa y escucha con el motor de Android, hasta 4 núcleos, con la pantalla apagada; cada pedazo queda guardado y hay fila para varias canciones. Descansa si el celular se calienta. Al terminar deja sola una copia en Descargas/Fingerstyle JAT. Recibe canciones con «Compartir». Se actualiza desde GitHub.
**Web:** también guarda cada pedazo y sigue donde quedó (`js/separar.js`); usa 2 o 3 obreros a la vez.
**Medido:** por pedazo, en la misma computadora: web 17 s, motor nativo 5,9 s con un núcleo y 3,3 s con dos. En el Android simulado, 5 a 14 s por pedazo. Falta medir en el Redmi Note 11.
**Comprobado:** las 539 notas de la canción de prueba son idénticas en web y en la aplicación. En Android simulado: matarla a medias, apagar la pantalla, pausar, desinstalar y recuperar con la copia, compartir, acostar la pantalla (`pruebas/probar_app.py`). En la web: cerrar a medias y seguir (`pruebas/a_medias.py`).
**Error encontrado:** en un Android sin actualizar no salían los avisos y se cortaba la subida; corregido.

## 27 dic 2026 — La app hace sola lo que antes se hacía a mano
**Pedido de Jorge:** «ya con esto continúa ya con el final de la aplicación», con Hotel California, Dancing Queen, Fragile e If You Leave Me Now como prueba; y que deje de sonar a sintetizador.
- **Sonido:** guitarra de acero real (198 grabaciones, cuerda por cuerda, tres fuerzas), también de nailon; barrido del rasgueo, tomas alternadas y sala con resonancia (`pruebas/hacer_bancos.py`). Se elige en «Sonido». Medida de timbre contra una guitarra real (menos es más parecido; entre guitarras reales da de 5 a 18): 6,5 a 15.
- **Guitarra sola** (`js/solo.js`): si la grabación es una sola guitarra, la copia nota por nota con el tiempo y la fuerza del guitarrista. Reconoce sola la afinación y la cejilla. Parecido de notas: If You Leave Me Now 0,89 (azar 0,61), Dancing Queen 0,87 (0,65), Hotel California 0,87 (0,70), Fragile 0,84 (0,66). Hecho a mano, Hotel California daba 0,85.
- **Canción con banda** (`js/version.js`): estilo limpio de siempre; el rasgueo sale de lo que golpea la guitarra de la grabación, también debajo de la voz, y cada compás lleva la fuerza de la original. «Orquesta» y «Fácil» quedan como opciones. Parecido: «No te vayas nunca» 0,79 (azar 0,71) y «Un Amor» 0,79 (0,64).
- **Rumba:** reconoce el 3 + 3 + 2; «Un Amor» sale sola a 92 pulsos (antes 123).
- **Llevarla a otro programa** (`js/exportar.js`): Guitar Pro, MIDI, MusicXML y WAV. Al volver a abrirlos salen las mismas notas en las seis canciones, sin compases mal escritos.
- **Pruebas:** subida completa en navegador con dos pedazos (45 s: 1,8 min; 50 s: 2,2 min), pantallas sin errores, botones de descarga y cambio a nailon mientras toca.
- **Límite:** nadie lo ha oído todavía; las medidas no reemplazan el oído de Jorge. No probado en su celular.

## 27 dic 2026 — Guitarra de verdad y «Hotel California» (guitarra sola)
**Lo que dijo Jorge:** el sonido sigue siendo de sintetizador y se repite cada vez; arreglarlo y seguir con «Hotel California», sin MIDI.
**Sonido nuevo (`pruebas/guitarra.py`):** grabaciones Meta Steel Guitar (CC0), cuerda por cuerda y traste por traste, con tres fuerzas; volumen natural de cada nota, barrido de la mano en los rasgueos, cuerdas que resuenan entre sí, sala con rebotes calculados y color igualado al de una guitarra de disco.
**Medida del timbre (menos es más parecido):** dos guitarras reales entre sí 5 a 18; versión anterior 17 a 36; nueva 8 a 20.
**«Hotel California»:** la grabación es una guitarra sola, sin voz. Se transcribe nota por nota con su tiempo y fuerza reales (`crudas.mjs`, `solo_guitarra.py`, `digita_solo.mjs`). Parecido de notas 0,85 (al azar 0,61). Los acordes salieron solos y son los de la canción.
**También:** «No te vayas nunca» versión 9 y «Un Amor» versión 2, mismas notas con la guitarra nueva. Tablaturas JAT: ver su bitácora.
**Pendiente:** pasar esta guitarra a la app Fingerstyle JAT.

## 26 dic 2026 (noche 10) — Segunda canción: «Un Amor», de Gipsy Kings (versión 1)
**Punto de partida:** el audio; después Jorge mandó un MIDI con voz, punteo y guitarras de ritmo por separado.
**Error encontrado:** el detector de ritmo marcó 121 por minuto; la canción va a 92. Se enganchó a los golpes de tres del 3 + 3 + 2 de la rumba. Se corrigió a mano y se volvió a transcribir; `escuchar.js` ahora acepta un pulso ya corregido (`P.compas`).
**Cómo se combinaron:** forma, tempo y acordes de la grabación (la rueda Bm-E-A-D-Bm-C#-F#m; el MIDI la simplifica y se comprobó con seis vueltas del coro); punteos, adornos de la voz y rasgueo del MIDI. El rasgueo sacado de oído coincidió con el del MIDI: golpes 1, 4, 6, 7 y 8, y en el 7 se levantan dos dedos.
**Hecho:** guitarra de nailon, en La menor (tres semitonos arriba del disco).
**Comprobado:** parecido de notas con la original 0,81 (al azar daría 0,68); melodía por encima del resto; ningún estirón mayor de 4 trastes; «No te vayas nunca» no cambió.

## 26 dic 2026 (noche 9) — Versión 8: el rasgueo también bajo la voz
**Lo que dijo Jorge:** la introducción de la versión 7 está excelente, así suena la guitarra en la canción; ese ritmo se repite en muchas partes y quiere ponerlo donde aparece.
**Encontrado:** en el original el rasgueo suena en casi toda la canción; solo para en los compases 43 a 45, 95, 110 y en el final.
**Arreglo:** el mismo rasgueo debajo de la voz, más suave, solo en las cuerdas que la melodía deja libres; rasgueados de cinco golpes donde la voz calla al cerrar una vuelta. La melodía y la introducción no cambiaron (comparadas nota por nota).
**Comprobado:** en estrofas, coros y puente la melodía queda de 1 a 4 decibelios por encima de todo lo demás junto; ningún estirón mayor de 4 trastes.

## 26 dic 2026 (noche 8) — Versión 7: introducción con rasgueo flamenco
**Lo que dijo Jorge:** la parte cantada suena muy bien; antes de ella son notas sueltas que no van con la canción; debería ir un rasgueo flamenco parecido a la original.
**Causa:** en la versión 6 se quitó el tema de la introducción (Mi-Re-Do-Re en el original, lo tocan saxofón y metales) y el rasgueo continuo de la guitarra.
**Arreglo:** rasgueo de rumba (abajo, arriba, apagado) con el tema en la primera cuerda, rasgueados de cinco golpes al cerrar cada vuelta y ritmo debajo del punteo. Igual en el interludio y, más suave, en el final. La parte cantada no se tocó.
**Comprobado:** parecido de acordes con la introducción original: 0,69 antes, 0,84 ahora.
**Regla para todas las canciones:** una introducción se arma con su tema y su ritmo de verdad, nunca con notas sueltas del acorde.

## 26 dic 2026 (noche 7) — Versión 6: una sola guitarra, de cuerdas de acero
**Pedido de Jorge:** introducción con menos notas y largas; todo en una guitarra (pulgar e i-m-a); golpes, rasgueos y X escritos; armónicos; mano humana; fuerzas por oficio; nada de sonido de sintetizador.
**Hecho:** `pruebas/solista.mjs` (arreglo, MIDI de una pista, MusicXML, tablatura), `pruebas/acero.py` (graba con Shinyguitar acústica, CC0: 240 tomas reales, 4 fuerzas y 4 tomas por nota) y `pruebas/a_gp.py` (Guitar Pro con X, armónicos, ligados y vibratos). Los armónicos salen de la toma real de la cuerda, dejando solo los parciales pares.
**Error encontrado:** al pasar de MusicXML a Guitar Pro se perdían X, armónicos y ligados (también los ligados de la versión 5). Ahora se escriben directo y se cuentan al volver a abrir.
**Comprobado:** 1000 notas; introducción de 15 a 5 notas por compás; ningún estirón mayor de 4 trastes, ningún dedo repetido; adelantos y atrasos de -15 a +42 ms.
**Pendiente:** es prueba de esta canción; no está en la app.

## 26 dic 2026 (noche 6) — Prueba de estilo limpio (versión 5)
**Pedido de Jorge:** dejar el enfoque de la versión 4; melodía nítida al frente, bajos alternados simples, huecos antes de cada frase, dinámica por secciones, rasgueos y golpes solo en los picos. Entregar MIDI de tres pistas, MusicXML y tablatura.
**Hecho:** `pruebas/limpio.mjs` (arreglo y archivos, con un plan por canción) y `pruebas/limpio.py` (graba con guitarras reales y saca el Guitar Pro). Se escribe en Mi menor: la voz queda en los trastes 0 a 8. Cejilla 5 para el tono del disco. En `sonido.js`, vibrato estrecho solo si la nota trae `vb`.
**Comprobado:** 1218 notas (la versión 4 tenía 2905), ningún estirón mayor de 4 trastes, ninguna nota por encima de la melodía, compases completos en MusicXML, Guitar Pro abierto de nuevo con las mismas notas.
**Pendiente:** es una prueba solo de esta canción. No está dentro de la app hasta que Jorge diga qué salió bien y qué salió mal.

## 26 dic 2026 (noche 5) — La voz en su altura, el punteo adelante y un sonido más bonito
**Lo que dijo Jorge:** mejoró, pero la parte cantada suena a sintetizador y muy aguda; falta el punteo, que es muy bonito; que la guitarra suene más bonita.
**Causas:** la voz se tocaba una octava más arriba que Perales; llevaba un vibrato hecho por computadora, uña dura y agudos subidos; y el motivo rasgueado (noche 4) tapaba las frases de guitarra solista.
**Arreglo (todas las canciones):** la voz va en la altura real del cantante, con toque de yema, sin vibrato artificial y sin picotear sílabas; se acompaña por debajo de ella. Se busca la línea que «camina» entre los instrumentos (guitarra, saxo, violín) y se pone adelante donde la voz calla. Sala más amplia. La primera grabación salió opaca (la voz grave cargaba los tonos bajos): se bajaron los graves y se subió el brillo hasta quedar cálida sin taparse.
**Comprobado:** la voz en la guitarra tiene la misma altura media que la de Perales (Do central) y pasa del traste 8 al 3. El punteo del compás 11 y 12 sale igual que el escrito en el MIDI.

## 26 dic 2026 (noche 4) — El motivo del comienzo, rasgueado y con la primera cuerda
**Lo que dijo Jorge:** al inicio debería sonar la primera cuerda, y esa parte es rasgueada porque tocan guitarra y piano. Tenía razón.
**Causa:** el separador deja la guitarra en silencio los primeros 13 segundos (la mezcla con el piano), y para los intermedios se elegía una sola nota por vez, como en un solo: salía un Mi de adentro del acorde.
**Arreglo (todas las canciones):** cuando nadie canta y se golpean acordes, se busca el ritmo que se repite y la nota de arriba de cada acorde, y se rasguea con esa nota en la primera cuerda. En esta canción: Do sobre La menor, La sobre Fa, Si sobre Sol. Si antes solo hay un fondo de coro, el motivo entra desde el primer compás.
**Comprobado:** desde el MP3 y desde el MIDI salen las mismas notas en la primera cuerda.

## 26 dic 2026 (noche 3) — Guitarra de verdad y un solista que no se calla
**Lo que dijo Jorge:** «no suena a guitarra, suena como un sintetizador»; al comienzo le falta rasgueo; un artista en un escenario no se queda callado; tiene que usar todos los recursos para que la guitarra suene como una orquesta; los golpes de tapa y de mástil y el apagado deben sonar como los reales.
**Mi error:** los golpes eran sonidos creados por computadora y había 15 muestras muy comprimidas para toda la guitarra. Eso lo pidió desde el principio y no se revisó.
> 📌 **Reglas de Jorge para TODAS las canciones:** suena a guitarra real, con grabaciones reales; nunca se queda callada; donde la canción no trae guitarra, igual rasguea, arpegia o golpea; la guitarra hace de orquesta.

**Sonidos nuevos** (`sonidos/LEEME.md`, uso libre CC0): guitarra española real grabada cuerda por cuerda con tres fuerzas (186 notas), golpes de caja y tapa, cuerdas contra el mástil, cuerdas apagadas y arrastre de dedos. Cada nota sale de la cuerda y el traste donde se toca. Mano humana: ni el tiempo ni la fuerza se repiten igual.
**El solista** (`version()`): rasguea con el ritmo de esa parte de la canción en los comienzos, intermedios y partes fuertes; arpegia en las íntimas; golpes, rasgueo seco, redoble antes de cada parte, arrastres, ligados, vibrato y trémolo donde cantan los violines. El acorde se arma en la zona del mástil donde está la melodía.
**Medido con «No te vayas nunca»:** el hueco más largo sin tocar es de 1 pulso. Color del sonido (graves a agudos): original 0 −4 −7 −8 −8; versión anterior 0 −3 −18 −21 −26; nueva 0 −1 −6 −6 −9.
**Límites:** las tablaturas escritas para guitarra se tocan tal como están. Los golpes son de otra guitarra, de caja arqueada. Bajan 4,8 MB la primera vez.

## 26 dic 2026 (noche 2) — Prueba de fuego: «No te vayas nunca» desde el MP3
**Pedido de Jorge:** que suene como la canción original. Mandó la grabación (4:20).
**Separación:** la voz queda en silencio total en los intermedios. En la computadora tardó 3 minutos y medio.
**Medido contra el MIDI de la misma canción** (`pruebas/contra_midi.mjs`): mismo tono (La menor), 105,9 por minuto contra 105, y 376 de 456 acordes iguales. Melodía de la voz: 269 de 361 notas (129 en el lugar exacto y 140 casi a tiempo; Perales canta más libre que el MIDI). Antes de las mejoras eran 245, con 191 notas de más.
**Mejoras para la voz real:** la altura se sigue con el método YIN, el vibrato se promedia, las sílabas repetidas se distinguen por la bajada de volumen, y se quitan los roces y los saltos de octava sueltos. La melodía de los intermedios va en su propia octava.
**Nuevo:** «Comparar un pedazo» en Sonido: 4 compases de la original y los mismos en guitarra.
**Error corregido:** después de tocar una vez, saltar a otra parte o volver al comienzo dejaba de funcionar.
**Límites:** el parecido final lo decide el oído de Jorge. La canción no se sube a GitHub (derechos de autor).

## 26 dic 2026 (noche) — «No te vayas nunca» en una sola guitarra
**Qué mandó Jorge:** un MIDI de karaoke con 13 pistas (no un MP3). Trae cada instrumento escrito, así que no hay que separar nada.
**Mejora:** cualquier MIDI o partitura con toda la banda pasa ahora por la misma versión de una guitarra que las grabaciones (`banda()` en `js/version.js`): voz como melodía, instrumentos solistas donde la voz calla, bajo, acordes, ritmo y golpes. Si está escrita al doble de velocidad (210), se cuenta como se marca con el pie (105).
**Nuevo:** opción «Fácil: solo melodía y bajo». La melodía ya no se quita nunca al acomodarla (antes se perdían 10 notas de 505).
**Resultado:** La menor, sin cejilla, 505 de 505 notas de la melodía, 10 notas de relleno fuera. El archivo no se sube a GitHub: tiene derechos de autor.
**Prueba:** sonó sin errores en pantalla de celular simulado; los 392 archivos de antes siguen bien.

## 26 dic 2026 (tarde) — De la grabación (MP3) a una sola guitarra
**Pedido de Jorge:** partir del MP3 y separar las pistas desde cero, encontrar los silencios, y que quede como «Joaquín Sabina tocando Mamma Mia de ABBA»: toda la canción en una guitarra, con golpes de caja y de mástil, y que la app la toque para oírla sin tener guitarra. El trabajo pesado **no** se hace en el celular (se calienta). Canción de prueba: «No te vayas nunca», José Luis Perales.
**Aprobado:** centrarse en la voz como melodía, el bajo y el ritmo.
**Cómo funciona:** `js/obrero.js` separa en 6 pistas con el motor de Separador de Pistas JAT (HT-Demucs 6, carpeta `motor/`); `js/escuchar.js` saca pulso, compás, acordes, melodía, ritmo y golpes; `js/version.js` arma la guitarra: elige cejilla, bajo con el pulgar, acordes con el ritmo de la canción y golpes. Donde la voz calla, la melodía la lleva el instrumento que más canta.
**Fuera del celular:** se separa en una computadora y «Pasar al celular» guarda la canción lista en un archivo. En el celular avisa que calienta.
**Prueba dura** con una balada inventada de 2:20 (`pruebas/inventar.py`): ritmo exacto, 96 de 96 acordes, 308 de 384 notas de guitarra, 66 de 108 de la voz (es una voz de sintetizador, que el motor confunde con otros instrumentos). La canción original y la guitarra van juntas con 9 milésimas de diferencia. Separar tardó unos 5 minutos en el navegador.
**Mejorar Demucs:** se probó separar dos veces y promediar: tarda el doble y mejora 0,1 a 0,2 dB en unas pistas y empeora en otras. Descartado.
**Límites:** violines y trompetas salen juntos. Falta oírlo con una canción real.
**Respaldo:** la canción lista y su MP3 entran en «Guardar respaldo».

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
**Límites:** los dedos, acordes y voces son calculados cuando el archivo no los trae.
**Ícono:** sello de cera roja con guitarra cromada, dibujado por código.
