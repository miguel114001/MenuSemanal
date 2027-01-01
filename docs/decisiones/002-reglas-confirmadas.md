# 002. Reglas confirmadas por Miguel el 30 de diciembre de 2026

Completan el planteamiento. Si algo no coincide con él, vale lo que dice aquí.

- **Unidades:** además de gramos y mililitros, un ingrediente se puede poner por unidades, como «2
  huevos». El peso de una unidad se escribe una vez en cada alimento. Sin él, no admite unidades.
- **Nombres:** no puede haber dos platos con el mismo nombre, ni dos alimentos con el mismo nombre y
  marca. Si el que existe está eliminado, se ofrece recuperarlo.
- **Correcciones:** corregir un alimento o una receta recalcula la semana actual entera y las
  siguientes. Las semanas anteriores conservan sus calorías. Por eso se guardan las versiones, cada
  una con el lunes desde el que vale (`Historial`).
- **Cambios de nombre:** se ven en todas las semanas, también en las pasadas.
- **Datos que faltan:** se suma lo que se sabe y se avisa.
- **Media semanal:** cuenta solo los días en que esa persona tiene algún plato.
- **Sustituir un plato:** mantiene para quién es y las raciones, y borra la nota.
- **Duplicar:** en cada día ya planificado se elige por separado añadir, reemplazar o saltar. Los
  platos eliminados de la lista se copian igualmente.
- **Deshacer:** si la otra persona ha cambiado después ese mismo plato, el programa avisa y pregunta
  si deshacerlo de todos modos.
- **La ñ:** al comparar nombres no cuentan las mayúsculas ni las tildes, pero la ñ sí: «Piña» y «Pina»
  son distintos.
- **Plato sin ingredientes:** muestra «faltan datos», no 0 kcal.
- **Mismo alimento dos veces en una receta:** no se repite. La cantidad nueva sustituye a la anterior.
  Miguel lo deja así de momento, por lo que puede cambiar.
- **Platos y comidas:** cualquier plato sirve para cualquier comida. No se guarda para cuáles es.
- **Ingredientes sueltos:** en una comida se pueden poner ingredientes sin crear un plato, con una
  cantidad para cada persona. Se duplican y se deshacen igual que los platos.
- **Crear un plato:** se puede hacer desde una comida de la semana, y queda puesto en ella. Solo se piden
  el nombre y los ingredientes. Si no se elige categoría, se queda sin ella (decisión 005).
- **Duplicar un plato:** se puede desde Platos y al elegir un plato en la semana. Crea otro nuevo que empieza igual y se guarda con otro nombre. El original no
  cambia.
- **Editar un plato desde una comida:** se puede guardar en el original o como plato nuevo con otro
  nombre.
- **Buscar un plato que ya existe:** se ofrece añadirlo o duplicarlo, no crearlo otra vez.
- **Para quién es:** lo que se añade empieza siendo para los dos, con 1 ración o la misma cantidad.
- **Nombres:** los escriben ellos en la pantalla «Más», porque el código es público.
- **Facilidad de uso:** en el ordenador, la pantalla y su panel lateral se ven a la vez, desde 1280
  píxeles de ancho. Con menos, el panel va encima. Todos los paneles se abren igual. «Siguiente» lleva a la próxima comida vacía de la
  semana.
- **Salir de un formulario:** pregunta solo si hay algo escrito sin guardar.
- **Platos más usados:** al añadir, van primero los favoritos (decisión 005) y después los que están en
  más comidas de esta semana y las tres anteriores.
- **Ingredientes de las tablas:** se guardan solos al usarlos, sin un botón para añadirlos.
- **Para quién es, en la semana:** solo se indica cuando no es para los dos o, en la tabla del
  ordenador, cuando no comen la misma cantidad. En esa tabla se ven las calorías de cada plato.
- **Ancho:** en el ordenador, cada pantalla ocupa todo el ancho. Las listas se reparten en columnas.
- **Copiar una semana entera:** se deja para una fase futura. Hay bocetos, pero quedan dudas por
  confirmar: si «Reemplazar» quita las comidas que no están en el día copiado, si se copia a varias
  semanas a la vez y si hay un atajo para responder lo mismo en todos los días.
- **Importar una copia:** la puede importar cualquiera de las dos personas, con tres confirmaciones.
  Antes hay que descargar una copia de lo actual. Los menús quedan como en la copia, los alimentos y
  platos posteriores pasan a «Eliminados» y los nombres de las personas no cambian.
