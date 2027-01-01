# 005. Ajustes, categorías, carpetas y favoritos, confirmados por Miguel el 1 de enero de 2027

## Ajustar un plato en una comida

- **Qué se cambia:** las cantidades, y también se quitan o se añaden ingredientes. Queda al menos uno.
  El plato guardado no cambia.
- **Para quién:** el ajuste es el mismo para los dos y cada uno conserva sus raciones. Las cantidades
  se escriben para una ración.
- **Si después se corrige la receta:** la comida ajustada no cambia. Los valores de sus ingredientes sí
  se recalculan, como en las demás.
- **Duplicar** la comida copia el ajuste. **Cambiar por otro** lo borra.
- **Platos con valores directos:** no se pueden ajustar, porque no tienen ingredientes.

## Categorías de los platos

- Se crean, se renombran y se eliminan. «Otro» es una más. Los nombres no se repiten.
- **Sin categoría:** está permitido, y así empiezan los platos nuevos.
- **Eliminar:** si tiene platos, avisa de cuántos y deja seguir. Los platos pasan a «Sin categoría».
- **Cómo se guarda:** se archiva y los platos conservan su id, así que deshacerlo los devuelve a ella.
  Las siete iniciales están en el código y solo se guardan si se cambian.

## Carpetas de los alimentos

- Empiezan sin ninguna y las crean ellos. Cada alimento está en una sola carpeta o en ninguna.
- También se pueden meter ingredientes de las tablas que aún no se han usado. Entonces entran en la
  lista de Alimentos.

## Favoritos

- Son comunes a los dos, de platos y de alimentos, y salen los primeros en las búsquedas.

## Pantallas Platos y Alimentos

- **Grupos:** primero los favoritos y después cada categoría o carpeta. Un favorito sale también en su
  grupo. Al entrar están cerrados, menos los favoritos, y cada dispositivo recuerda los que se abren.
- **Al buscar:** una sola lista, sin grupos.
- **Filas:** nombre, marca, calorías, estrella y avisos. Los macros están en la ficha.
- **Seleccionar varios:** los mueve juntos de categoría o de carpeta, y se deshace de una vez.

## Copias de seguridad

- Incluyen todo lo anterior. Las copias antiguas se siguen pudiendo importar y dejan las categorías
  iniciales.
