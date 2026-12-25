# Bitácora de Etiquetas JAT

Reglas fijas: todo con respaldo, código liviano, revisar MEJORAS.md antes de cambiar, proponer siempre innovaciones.

## 25 dic 2026: primera versión
- Se escribe "BATAN SHOPPING 80 CAJAS" y se crean las etiquetas del 1 al 80, dos números por etiqueta (izquierda y derecha).
- Tamaño inicial 50 x 25 mm, calculado de la foto y de la regla de ZebraDesigner. Falta confirmarlo con regla.
- La letra del nombre se ajusta sola en 1 a 3 líneas y no toca el número.
- Los números van como dibujo desde la computadora, no con el contador de la Zebra (ese los corría a la derecha).
- Respaldo: archivo JSON en Descargas, una vez al día al imprimir, y botón para recuperarlo.
- Sello de cera azul (trabajo) con etiqueta cromada, y firma JanOceans.
- Pruebas (prueba.py): 15 formas de escribir, 10 nombres en 4 tamaños, impresión a PDF de 87 cajas y respaldo. Falta probar en la Zebra real.

## 25 dic 2026: corregido el corrido hacia abajo (primera prueba en la Zebra)
- Falla: MONAY salía unos 11 mm más abajo y el número se perdía. En la pantalla se veía bien.
- Causa probable, reproducida en PDF con papel de 48 mm de alto: el papel de la impresora está configurado más grande que la etiqueta y el navegador centraba el dibujo en él.
- Arreglo: el dibujo empieza siempre en la esquina de arriba, sin importar el papel. Probado con 4 tamaños de papel.
- Nuevo ajuste "Subir (mm)", incluido en el respaldo.
- Falta confirmar en la Zebra. Jorge imprime desde Edge.

## 25 dic 2026: corregida la mitad izquierda perdida (segunda prueba en la Zebra)
- Falla: solo salían 2, 4 y 6, en el lado izquierdo; la mitad con 1, 3 y 5 caía fuera de la etiqueta.
- Causa probable, calculada de la foto: el papel configurado mide unos 102 mm de ancho y el rollo pasa por el centro de la impresora.
- Arreglo: centrado a lo ancho y pegado arriba a lo alto. No volver a pegarlo a la izquierda.

## 25 dic 2026: imprimir más siguiendo la numeración
- Jorge confirmó que ya imprime bien en la Zebra.
- Uso real: calcula las cajas a ojo, no sabe el total. Si le faltan, necesita imprimir más sin repetir números.
- Nuevo: sección "¿Le faltaron etiquetas?" con el último número de cada local, y también se puede escribir "BATAN SHOPPING 10 MÁS".
- El último número se puede corregir a mano, reponer etiquetas dañadas no lo cambia, y un pedido nuevo empieza otra vez desde el 1. Va en el respaldo.
- Pruebas: prueba_mas.py (18 casos) y prueba.py.
