# 006. Perfil físico y objetivo diario, confirmados por Miguel el 1 y el 2 de enero de 2027

Primera de las entregas de la sección «Sugerencias». Aún no sugiere nada: calcula el objetivo de cada
persona y compara con él lo planificado un día. Es una orientación, no un consejo médico.

## Cálculo

- **Gasto diario:** ecuaciones para adultos de las
  [Academias Nacionales de EE. UU., 2023](https://www.nationalacademies.org/read/26818/chapter/7), por
  sexo y cuatro niveles de actividad. Sustituyen a Mifflin-St Jeor por un factor, que encadenaba dos
  estimaciones.
- **Objetivo:** perder grasa resta un 10 o un 20 %, ganar músculo suma un 10 o un 15 %, y nunca más de
  500 kcal ([metaanálisis](https://www.pubmed.gov/34623696/)). Se redondea a 10 kcal.
- **Proteína mínima por kg:** 1,6 g para ganar músculo o para perder grasa entrenando fuerza, 1,3 g para
  perder grasa sin ella y 1,2 g para mantener ([49 ensayos](https://www.pubmed.gov/28698222/),
  [47 estudios](https://pesquisa.bvsalud.org/portal/resource/e/mdl-39002131)). Con un índice de masa
  corporal mayor de 30 se usa el peso que correspondería a 30.
- **Grasa e hidratos:** la grasa, del 20 al 35 % de las calorías. Los hidratos, el resto.
- **Escrito a mano:** calorías y proteína. Sustituye al calculado, con los mismos límites.
- **El día cumple** si las calorías quedan a menos de un 5 %. Pasarse de proteína no cuenta como fallo.
- **Cuándo vale:** desde el lunes de la semana en que cambia. Las anteriores conservan el suyo.

## Límites de seguridad

- Mínimo de 1200 kcal en mujeres y 1500 en hombres
  ([guía estadounidense](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/)). También lo exigen las
  reglas de Firestore.
- Solo desde los 18 años. Perder grasa no se ofrece con más de 65 ni con un índice de masa corporal
  menor de 20. Ganar músculo necesita entrenar fuerza.
- Con la casilla de salud marcada no hay objetivo. No se guarda el motivo. La diabetes va ahí.
- Sin rachas, premios ni avisos en rojo.

## Privacidad

- **`perfiles/{persona}`:** peso, altura, edad, patologías y lo demás. Solo lo lee su dueño.
- **`objetivos/{persona}`:** calorías, proteína, alimentos excluidos y reglas como «sin gluten». Lo leen
  los dos y solo lo cambia su dueño. Nunca lleva el nombre de una patología.
- **Copia de seguridad:** lleva el perfil de quien la descarga. Al importarla, cada uno recupera solo el
  suyo, y siempre junto con su objetivo.
- **Borrar el perfil** borra también el objetivo.
- **Salir de la cuenta** borra los datos guardados en ese navegador. Si quedan cambios sin enviar, no
  deja salir, porque se perderían.

## Fibra, grasa saturada y sal

- Están en `datos-complementarios.ts`, con el mismo criterio que la tabla propia (decisión 004): la
  mediana de las tablas oficiales. 707 de los 731 alimentos tienen los tres datos.
- No cuentan para cumplir el objetivo. Si falta alguno, se escribe «al menos».
- La sal no incluye la que se añade al cocinar.
