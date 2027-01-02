# 008. Comidas vacías y otras opciones

Aprobado por Miguel el 1 y el 2 de enero de 2027. Sigue sin usar IA.

## De dónde salen las propuestas

- **Vuestros platos**, si tienen todos los datos y no llevan nada que no convenga a quien lo come.
- **Combinaciones de ingredientes** de la lista aprobada, como pollo con arroz y calabacín. Están en `dominio/sugerencias/ingredientes.ts` y `combinaciones.ts`. Al aplicarlas se añaden como alimentos sueltos, con los gramos de cada persona.

Un plato vale para una comida si ya se ha puesto en ella en las últimas doce semanas. Si no se ha usado nunca, decide su categoría: «Desayuno» para el desayuno, «Postre» para la media mañana y la merienda, y «Primero», «Segundo» y «Plato único» para la comida y la cena. Falta que Miguel confirme esta regla.

## Qué comidas se rellenan

Solo las vacías que estén marcadas. Al principio lo están todas, y la última elección se guarda en el perfil privado. Lo que ya está puesto no se cambia por otra cosa si no se pide en «Otras opciones».

Cada comida recibe su parte habitual de las calorías que quedan. Se prueban varias combinaciones del día, se ajustan las cantidades con el cálculo de la decisión 007 y se queda la mejor. Se evita repetir lo del día anterior y el siguiente.

## Otras opciones

Cada comida ofrece hasta tres, con calorías parecidas. Al elegir una, las demás propuestas se mantienen y solo se reajustan sus cantidades. Si lo que se sustituye también lo come alguien para quien no se está calculando, su parte no se toca.

## Lactosa y gluten

Quien tiene intolerancia a la lactosa puede apuntar los lácteos que tolera. Se guardan en su objetivo, que ve el resto del hogar, porque hacen falta para calcular para los dos.

`dominio/alimentos/anadidos.ts` añade pan y avena sin gluten, que faltaban en BEDCA y CIQUAL. Los valores del pan son la media de USDA y BLS. Los de la avena son los de los copos normales.

## Reglas de Firestore

El perfil admite `comidas` y el objetivo admite `tolerados`. Hay que publicar `firestore.rules` antes de usar esta versión. Solo se escriben si tienen algo, así que lo demás funciona aunque falte.
