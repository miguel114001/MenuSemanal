# Menú semanal

Aplicación web para que dos personas planifiquen las comidas de la semana y vean sus calorías y
macros.

## Empezar

Hace falta [Node.js](https://nodejs.org) 22.13 o posterior.

```
npm ci
npm run comprobar
```

## Órdenes

| Orden               | Qué hace                                                   |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | Abre la aplicación en este ordenador, para probar cambios  |
| `npm run comprobar` | Pasa todos los controles: formato, estilo, tipos y pruebas |
| `npm run pruebas`   | Pasa solo las pruebas                                      |
| `npm run formato`   | Corrige el formato de los archivos                         |
| `npm run generar`   | Genera la web en `dist/`                                   |

## Publicación

Cada cambio pasa los controles en GitHub. `npm run pruebas:datos` prueba las reglas de seguridad y el guardado con un emulador de Firestore, y
necesita Java 21. Los que llegan a la rama `main` se publican solos en
GitHub Pages.

## Capas

Cada capa es una carpeta de `src/`, que se crea cuando tiene contenido. ESLint impide que una capa
use otra que no le corresponde.

| Capa              | Contenido                            | Puede usar           |
| ----------------- | ------------------------------------ | -------------------- |
| `dominio`         | Clases, reglas y cálculo nutricional | Nada más             |
| `aplicacion`      | Servicios que usan las pantallas     | Dominio              |
| `infraestructura` | Firestore, acceso y fuentes de datos | Dominio              |
| `interfaz`        | Pantallas y componentes, sin reglas  | Aplicación y dominio |

Las pruebas de cada clase están junto a ella. Las decisiones importantes se explican en
`docs/decisiones/`.
