# Cuestionario MCMI-IV

Abre `index.html` con doble clic. No necesita instalación ni conexión, y no envía datos a ningún sitio:
las respuestas se guardan solo en el navegador. Hay un botón para borrarlas.

En los resultados, «Guardar PDF» abre la impresión del navegador: elige «Guardar como PDF» como destino.
El PDF incluye los resultados y todas las respuestas.

## Para el profesional que revise el resultado

Es un pre-análisis. La corrección oficial solo se hace en la plataforma de Pearson. Diferencias conocidas:

1. **Ítems inversos deducidos.** El anexo B del manual lista los ítems de cada escala, pero no dice cuáles puntúan
   al responder Falso. Se han deducido del contenido. Control: el manual (cap. 4) dice que en las escalas 4A, 5 y 7
   son el 22 %; aquí son 10 de 46 (21,7 %). El caso más dudoso es el ítem 162 en Deseabilidad (Y), tomado como inverso;
   solo afecta a ese índice, en 1 punto.

   | Escala | Puntúan con Falso |
   |---|---|
   | 1 | 30, 154 |
   | 2A | 46, 67, 154 |
   | 2B | 53 |
   | 3 | 67 |
   | 4A | 6, 15, 24, 26, 139, 178, 195 |
   | 4B | 26, 120, 178 |
   | 6A | 48, 158 |
   | 7 | 83, 147, 152 |
   | 8B | 20, 75 |
   | H | 20 |
   | D | 75 |
   | T | 158 |
   | Y | 65, 71, 90, 99, 159, 162, 187 |

   En las facetas se sigue el mismo criterio (números negativos en `baremos.js`). En «TDAH» el ítem 63 cuenta si es Falso.
2. **Tasas base sin ajustar.** El manual indica cuándo se ajustan (X < 21 o X > 60; A y CC por encima de 75) y en qué
   sentido, pero no cuánto. La web avisa y marca las escalas afectadas con ↑ o ↓.
3. **Ítems sin responder.** El sistema oficial les asigna una respuesta típica no publicada. Aquí cuentan 0 puntos.
4. **Sinceridad (X)** se calcula como el número de respuestas Verdadero en sus 121 ítems, según los capítulos 4 y 5.

Los textos, la composición de escalas y las tablas D.1 a D.4 se transcribieron de las páginas escaneadas.

## Archivos

`items.js` frases · `baremos.js` escalas y tablas · `scoring.js` corrección · `report.js` texto para copiar · `app.js` y `styles.css` interfaz
