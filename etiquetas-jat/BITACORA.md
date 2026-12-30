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

## 30 dic 2026: imprime directo en la Zebra, sin configurar nada
- Pedido de Jorge: en la ventana de Edge no se puede configurar la impresión (el papel solo dice "Custom"); lo debe hacer el programa.
- Nuevo programa de Windows (windows/EtiquetasJAT.ps1): abre la misma pantalla en localhost:8765 y manda las etiquetas a la Zebra. Usa el papel que ya tiene el controlador, centrado a lo ancho y pegado arriba, igual que salía bien desde Edge.
- Instalado en Escritorio, "accesos directos", "Etiquetas JAT programa". Ícono: "Etiquetas JAT Zebra".
- La primera vez trae los pedidos que estaban guardados en Edge. Si la Zebra no está o sale desconectada, avisa y no cuenta esos números.
- Respaldo: datos.json junto al programa y copia en Documentos, "Respaldo Etiquetas JAT.json".
- Pruebas: windows/probar.py en Windows real de GitHub, con impresora a PDF. Falta confirmar en la Zebra de Jorge.

## 30 dic 2026: escoge sola la Zebra conectada
- Falla: Jorge imprimió desde la página web y Edge mandó a "ZDesigner ZD220-203dpi ZPL (Copiar 1)", una copia repetida, que quedó en error. El ícono nuevo no se había abierto.
- Arreglo: el programa mira los puertos USB vivos, si está fuera de línea y si hay pedidos trabados, y escoge la mejor. Si la Zebra no recibe, quita el pedido, avisa y no cuenta los números.
- Botón para borrar pedidos de etiquetas trabados. El ícono viejo también abre el programa. La página web avisa que se use el ícono.
- Para revisar fallas: diagnostico.txt, junto al programa (impresoras, puertos y cola).

## 30 dic 2026: letras más grandes
- Jorge confirmó que imprime al escoger la segunda Zebra (no la "Copiar 1"). Pidió letras más grandes.
- El nombre pasa de 4,2 mm a 7,5 (una línea) o 6,2 (dos líneas); el número, de 8 a 14 o 12. Usa casi toda la etiqueta de 50 x 25.
- Pendiente: el programa del ícono todavía no se ha abierto en su computadora (no existe diagnostico.txt); sigue usando la página de internet.
