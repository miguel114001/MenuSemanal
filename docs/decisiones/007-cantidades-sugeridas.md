# 007. Cantidades sugeridas, gluten y lactosa

Aprobado por Miguel el 1 y el 2 de enero de 2027. El planteamiento completo está en el documento del proyecto.

## Qué se puede cambiar

1. Primero, los ingredientes de los platos que come una sola persona, los alimentos sueltos y cuánto toma cada una de los platos compartidos.
2. Si no basta, los ingredientes de los platos compartidos, con las mismas proporciones para las dos.
3. Si aún falta algo, se añaden hasta dos alimentos por persona, de la lista aprobada.

Lo que come una persona de cada ingrediente queda entre la mitad y el doble de la receta. Un alimento suelto se mueve hasta un 50 %. Los cambios valen solo en esa comida.

Miguel lo cambió el 2 de enero al probarlo: antes se cambiaban primero las raciones y el tope por ingrediente era del 50 %. Ahora un plato de una sola persona conserva su ración, y la pantalla enseña los gramos de cada ingrediente antes y después. Por dentro, un plato compartido sigue guardando raciones.

Cuando la proteína ya pasa de 2,2 g por kg, seguir subiéndola cuesta mucho, para que se suban antes los hidratos. Con poco coste, el buscador doblaba el pollo y dejaba igual la patata.

Los gramos van de 5 en 5, o de 1 en 1 por debajo de 20 g. Entre dos soluciones parecidas se elige la que menos cambia el día. Cada comida conserva su parte de las calorías, con un margen de una cuarta parte.

No se toca lo fijado, los platos con calorías a mano, lo que lleva algo que una persona debe evitar ni las recetas que también come alguien para quien no se está calculando.

## Día a medio planificar

Se reserva la parte habitual del desayuno, la comida y la cena que falten. Una media mañana o una merienda vacías se entienden como que no se hacen, salvo que se pida rellenarlas: entonces se proponen como explica la decisión 008.

## Cómo se busca

`dominio/sugerencias/buscador.ts` mejora el día paso a paso, siempre en el mismo orden, así que los mismos datos dan la misma propuesta. No usa IA ni red. Una prueba recorre muchos días y exige que casi todos cumplan.

## Los hidratos son el resto

Un día con más proteína de la mínima deja menos sitio para los hidratos. Antes se marcaban «Por debajo» aunque lo demás cumpliera. Ahora su margen se calcula con la proteína de ese día y, si lo demás cumple, también cumplen.

## Gluten y lactosa

`dominio/alimentos/datos-delicados.ts` marca los alimentos de las tablas: lleva, no lleva o sin confirmar.

- **Gluten:** los alimentos naturales no llevan. Harinas, especias molidas, embutidos, salsas, chocolates y otros procesados quedan sin confirmar, porque depende de la marca. La avena también.
- **Lactosa:** llevan la leche, el yogur, la nata y los quesos frescos o de untar. Los curados y la mantequilla tienen menos de 1 g por 100 g y cuentan como que no llevan. Se ha contrastado con CIQUAL 2025.

Lo que está sin confirmar se trata como no apto. En los alimentos añadidos a mano lo marca cada uno, dentro de su ficha, así que no cambian las reglas de Firestore.
