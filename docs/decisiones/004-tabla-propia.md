# 004. Tabla propia de macros, aprobada por Miguel el 30 de diciembre de 2026

- **Motivo:** varios valores de BEDCA son erróneos, como la pechuga de pollo con piel. Los mismos
  valores están en su web oficial.
- **Fuentes:** CIQUAL 2025 (Francia), USDA SR Legacy 2018 (EE. UU.), CoFID 2021 (Reino Unido) y BLS
  4.0 (Alemania). Permiten reutilizar los datos si se citan. BEDCA no permite modificar los suyos:
  solo se usa para comparar y, sin equivalente en las demás, su valor se deja como está.
- **Equivalentes:** solo se comparan alimentos iguales y en el mismo estado, por 100 g comestibles.
- **Valor:** la mediana si hay tres tablas o más, la media si hay dos y el único valor si hay una.
  Dos tablas con las mismas proteínas y grasas cuentan como una.
- **Hidratos:** sin fibra.
- **Calorías:** 4 por gramo de proteína e hidratos, 9 de grasa y 2 de fibra. En bebidas con alcohol,
  vinagres y chicle se usan las publicadas.
- **Confianza:** alta si coinciden tres tablas, media si coinciden dos y baja si no coinciden.
  «Coincidir» es diferir menos de un 20 %, o de 10 kcal. Con un solo dato se indica «sin contrastar».
- **Aplicación:** vale desde la semana del 28 de diciembre de 2026. Las anteriores no cambian. Está en
  `src/dominio/alimentos/tabla-propia-datos.ts` y se aplica al leer, sin cargar nada en Firebase.
- **Cambios a mano:** si Miguel cambia un ingrediente en la base de datos, esa ficha debe llevar
  `origen: "PROPIA"`. Si no, se le aplica la tabla.
- **Ocultos:** los erróneos sin equivalente y los repetidos están en `ocultos.ts`.
- **Corrección del 2 de enero de 2027:** el arroz integral crudo incluía por error el código 27017 de
  CIQUAL, que es un pescado. Sin él pasa de 333 a 345 kcal. Si ya estaba guardado con el valor
  erróneo, se corrige al leerlo.
