import { expect, test, type Page } from '@playwright/test';
import { abrirGrupo } from './grupos';

test.beforeEach(async ({ page }) => {
  // Un martes, para que haya días antes y después en la misma semana.
  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00'));
  await page.goto('pruebas/navegador/');
});

const panel = (page: Page) => page.getByRole('dialog');
const martes = (page: Page) => page.getByRole('region', { name: 'Martes 5' });

async function ponerYogur(page: Page) {
  await page.getByRole('button', { name: 'Añadir a comida del martes 5' }).click();
  await panel(page)
    .getByRole('button', { name: /^Yogur con fruta/ })
    .click();
  await expect(panel(page).getByLabel('Quitar Yogur con fruta')).toBeVisible();
}

test('planifica una comida con un plato y un ingrediente suelto', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('4 al 10 de enero de 2027');
  await ponerYogur(page);
  await panel(page).getByRole('searchbox').fill('arroz');
  await panel(page)
    .getByRole('button', { name: /^Arroz 386/ })
    .click();
  await panel(page).getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(panel(page).getByText('Escribe un número mayor que 0')).toBeVisible();
  await panel(page).getByLabel('Cantidad de Arroz').fill('100');
  await expect(panel(page).getByText('Escribe un número mayor que 0')).toHaveCount(0);
  await panel(page).getByRole('button', { name: 'Añadir', exact: true }).click();

  // Cada persona tiene su cantidad.
  const arroz = panel(page).getByRole('listitem').filter({ hasText: 'Arroz' });
  await expect(arroz.getByLabel('Ana', { exact: true }).last()).toHaveValue('100');
  await arroz.getByRole('textbox', { name: 'Luis' }).fill('0');
  await arroz.getByRole('textbox', { name: 'Luis' }).press('Enter');
  await expect(arroz.getByRole('alert')).toBeVisible();
  await arroz.getByRole('textbox', { name: 'Luis' }).fill('50');
  await expect(arroz.getByRole('alert')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(martes(page).getByRole('button', { name: /^Ana: 461 kcal/ })).toBeVisible();
  await expect(
    martes(page).getByRole('button', { name: /^Luis: 268 kcal P\s9 · H\s31 · G\s0/ }),
  ).toBeVisible();

  await martes(page)
    .getByRole('button', { name: /^Luis:/ })
    .click();
  await expect(panel(page).getByRole('row', { name: /^Arroz, 50\sg 193/ })).toBeVisible();
  await expect(panel(page).getByRole('row', { name: /^Comida 268/ })).toBeVisible();
  await expect(panel(page).getByRole('row', { name: /^Yogur de prueba, 125\sg 75/ })).toBeVisible();
  // Sin las grasas del yogur no se puede saber el reparto.
  await expect(panel(page).getByText('%')).toHaveCount(0);
  await expect(panel(page).getByRole('row', { name: /^Total 268/ })).toBeVisible();
  await expect(panel(page).getByText('Faltan datos de: Yogur de prueba.')).toBeVisible();
});

test('asigna a una persona, cambia por otro, quita y deshace', async ({ page }) => {
  await ponerYogur(page);
  await panel(page).getByText('Luis', { exact: true }).first().click();
  await expect(panel(page).getByRole('textbox', { name: 'Ana' })).toHaveCount(0);
  await panel(page).getByRole('button', { name: 'Añadir nota' }).click();
  await panel(page).getByLabel('Nota').fill('sin azúcar');
  await panel(page).getByLabel('Nota').press('Enter');
  await panel(page).getByRole('button', { name: 'Cambiar Yogur con fruta por' }).click();
  await panel(page).getByRole('searchbox').fill('arroz');
  await panel(page)
    .getByRole('button', { name: /^Arroz 386/ })
    .click();
  await panel(page).getByLabel('Cantidad de Arroz').fill('80');
  await panel(page).getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(panel(page).getByRole('textbox', { name: 'Luis' })).toHaveValue('80');
  await expect(panel(page).getByLabel('Nota')).toHaveCount(0);

  await panel(page).getByLabel('Quitar Arroz').click();
  await expect(panel(page).getByLabel('Quitar Arroz')).toHaveCount(0);
  await panel(page).getByRole('button', { name: 'Deshacer' }).click();
  await expect(panel(page).getByRole('textbox', { name: 'Luis' })).toHaveValue('80');
});

test('crea un plato desde una comida y lo deja puesto', async ({ page }) => {
  await page.getByRole('button', { name: 'Añadir a comida del martes 5' }).click();
  await panel(page).getByRole('searchbox').fill('Arroz blanco');
  await panel(page).getByRole('button', { name: 'Crear plato «Arroz blanco»' }).click();
  const nuevo = page.getByRole('dialog', { name: 'Nuevo plato' });
  await expect(nuevo.getByLabel('Nombre')).toHaveValue('Arroz blanco');
  await nuevo.getByRole('searchbox').fill('arroz');
  await nuevo.getByRole('button', { name: /^Arroz 386/ }).click();
  await nuevo.getByLabel('Cantidad de Arroz').fill('200');
  await expect(nuevo.getByText('386 kcal por ración')).toBeVisible();
  // El segundo panel llega hasta abajo, como el primero.
  const caja = await nuevo.boundingBox();
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeCloseTo(page.viewportSize()?.height ?? 0, 0);
  await nuevo.getByRole('button', { name: 'Guardar y añadir a la comida' }).click();
  await expect(nuevo).toHaveCount(0);
  await expect(panel(page).getByLabel('Quitar Arroz blanco')).toBeVisible();
  await expect(panel(page).getByRole('textbox', { name: 'Luis' })).toHaveValue('1');

  // También sirve para cambiar uno por otro, y queda en la lista de platos.
  await panel(page).getByRole('button', { name: 'Cambiar Arroz blanco por' }).click();
  await panel(page).getByRole('button', { name: 'Crear un plato nuevo' }).click();
  await nuevo.getByLabel('Nombre').fill('Sopa');
  await nuevo.getByRole('button', { name: 'Guardar y cambiarlo' }).click();
  await expect(panel(page).getByLabel('Quitar Sopa')).toBeVisible();
  await expect(panel(page).getByLabel('Quitar Arroz blanco')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Platos' }).click();
  await abrirGrupo(page, 'Sin categoría');
  await expect(page.getByRole('button', { name: /^Arroz blanco/ })).toBeVisible();
});

test('edita un plato puesto, en el original o como plato nuevo', async ({ page }) => {
  await ponerYogur(page);
  await panel(page).getByRole('button', { name: 'Editar receta de Yogur con fruta' }).click();
  const editar = page.getByRole('dialog', { name: 'Editar plato' });
  await editar.getByLabel('Cantidad de Yogur de prueba').fill('250');
  await editar.getByRole('button', { name: 'Guardar cambios en el plato' }).click();
  await expect(editar).toHaveCount(0);
  await expect(panel(page).getByText('150 kcal', { exact: true })).toHaveCount(2);

  await panel(page).getByText('Luis', { exact: true }).first().click();
  await panel(page).getByRole('button', { name: 'Editar receta de Yogur con fruta' }).click();
  // Escape cierra solo el panel de arriba.
  await page.keyboard.press('Escape');
  await expect(editar).toHaveCount(0);
  await panel(page).getByRole('button', { name: 'Editar receta de Yogur con fruta' }).click();
  await editar.getByLabel('Cantidad de Yogur de prueba').fill('500');
  await editar.getByRole('button', { name: 'Guardar como plato nuevo' }).click();
  await expect(
    editar.getByText('Ya hay otro con ese nombre. Cambia el nombre para poder guardarlo.'),
  ).toBeVisible();
  await editar.getByLabel('Nombre').fill('Yogur enorme');
  await editar.getByRole('button', { name: 'Guardar como plato nuevo' }).click();
  await expect(editar).toHaveCount(0);

  // Ocupa el sitio del original, para la misma persona, y el original sigue en la lista.
  await expect(panel(page).getByLabel('Quitar Yogur enorme')).toBeVisible();
  await expect(panel(page).getByLabel('Quitar Yogur con fruta')).toHaveCount(0);
  await expect(panel(page).getByRole('textbox', { name: 'Ana' })).toHaveCount(0);
  await expect(
    panel(page).getByRole('button', { name: /^Yogur con fruta 150 kcal/ }),
  ).toBeVisible();
  await panel(page).getByRole('button', { name: 'Deshacer' }).click();
  await expect(panel(page).getByLabel('Quitar Yogur con fruta')).toBeVisible();
});

test('no ofrece crear un plato que ya existe', async ({ page }) => {
  await page.getByRole('button', { name: 'Añadir a comida del martes 5' }).click();
  await panel(page).getByRole('searchbox').fill('yogur');
  await expect(panel(page).getByRole('button', { name: 'Crear plato «yogur»' })).toBeVisible();
  await panel(page).getByRole('searchbox').fill('Yogúr con  fruta');
  await expect(panel(page).getByRole('button', { name: /^Crear/ })).toHaveCount(0);
  await expect(
    panel(page).getByRole('button', { name: 'Duplicar el plato Yogur con fruta' }),
  ).toBeVisible();
});

test('duplica un plato al elegirlo y pone la copia en la comida', async ({ page }) => {
  await page.getByRole('button', { name: 'Añadir a comida del martes 5' }).click();
  await panel(page).getByRole('button', { name: 'Duplicar el plato Yogur con fruta' }).click();
  const copia = page.getByRole('dialog', { name: 'Nuevo plato' });
  await expect(copia.getByLabel('Cantidad de Yogur de prueba')).toHaveValue('125');
  await copia.getByLabel('Nombre').fill('Yogur grande');
  await copia.getByLabel('Cantidad de Yogur de prueba').fill('250');
  await copia.getByRole('button', { name: 'Guardar y añadir a la comida' }).click();
  await expect(copia).toHaveCount(0);
  await expect(panel(page).getByLabel('Quitar Yogur grande')).toBeVisible();
  await expect(panel(page).getByLabel('Quitar Yogur con fruta')).toHaveCount(0);
  await expect(panel(page).getByRole('button', { name: /^Yogur con fruta 75 kcal/ })).toBeVisible();
});

test('duplica en varios días, pregunta en el ocupado y lo deshace de una vez', async ({ page }) => {
  await ponerYogur(page);
  await panel(page).getByRole('button', { name: 'Duplicar', exact: true }).click();
  const duplicar = page.getByRole('dialog', { name: 'Duplicar comida del martes 5' });
  await expect(duplicar.getByRole('button', { name: /^martes 5 de enero/ })).toBeDisabled();
  await duplicar.getByRole('button', { name: 'jueves 7 de enero' }).click();
  await duplicar.getByRole('button', { name: 'Duplicar en 1 día' }).click();
  await expect(duplicar).toHaveCount(0);

  // El jueves ya tiene algo.
  await martes(page)
    .getByRole('button', { name: /^Yogur con fruta/ })
    .click();
  await panel(page).getByRole('button', { name: 'Duplicar', exact: true }).click();
  await duplicar.getByRole('button', { name: 'jueves 7 de enero, ya planificado' }).click();
  await duplicar.getByRole('button', { name: 'Mes siguiente' }).click();
  await duplicar.getByRole('button', { name: 'lunes 1 de febrero' }).click();
  await duplicar.getByRole('button', { name: 'Duplicar en 2 días' }).click();
  await expect(duplicar.getByText('Elige qué hacer en cada día')).toBeVisible();
  await duplicar.getByText('Añadir', { exact: true }).click();
  await expect(duplicar.getByText('Elige qué hacer en cada día')).toHaveCount(0);
  await duplicar.getByRole('button', { name: 'Duplicar en 2 días' }).click();

  const jueves = page.getByRole('region', { name: 'Jueves 7' });
  const abrirJueves = async () => {
    const dia = page.getByRole('button', { name: /^jueves 7(,|$)/ });
    if (await dia.isVisible()) await dia.click();
  };
  await abrirJueves();
  await expect(jueves.getByText('Yogur con fruta')).toHaveCount(2);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(jueves.getByText('Yogur con fruta')).toHaveCount(1);
  await page.getByLabel('Ir a una fecha').fill('2027-02-01');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 al 7 de febrero de 2027');
  await expect(page.getByText('Yogur con fruta')).toHaveCount(0);
});

test('filtra por persona, vacía la comida y no se desborda', async ({ page }) => {
  await ponerYogur(page);
  await panel(page).getByText('Luis', { exact: true }).first().click();
  await page.keyboard.press('Escape');
  await page.getByText('Ana', { exact: true }).click();
  await expect(martes(page).getByText('Solo para la otra persona')).toBeVisible();
  await expect(martes(page).getByRole('button', { name: /^Luis:/ })).toHaveCount(0);
  await martes(page).getByText('Solo para la otra persona').click();
  await panel(page).getByRole('button', { name: 'Vaciar' }).click();
  await expect(panel(page).getByLabel('Quitar Yogur con fruta')).toHaveCount(0);
  const desborde = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desborde).toBe(0);
});

test('los nombres se cambian en «Más» y se ven en la semana', async ({ page }) => {
  await page.getByRole('link', { name: 'Más' }).click();
  await page.getByLabel('Nombre de luis@example.com').fill('Lucas');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado.')).toBeVisible();
  await page.getByRole('link', { name: 'Semana' }).click();
  await expect(martes(page).getByRole('button', { name: /^Lucas: —/ })).toBeVisible();
});

test('muestra los macros del día y su reparto', async ({ page }) => {
  const ana = martes(page).getByRole('button', { name: /^Ana:/ });
  await expect(ana).toHaveText('Ana: —');
  await page.getByRole('button', { name: 'Añadir a comida del martes 5' }).click();
  await panel(page).getByRole('searchbox').fill('arroz');
  await panel(page)
    .getByRole('button', { name: /^Arroz 386/ })
    .click();
  await panel(page).getByLabel('Cantidad de Arroz').fill('100');
  await panel(page).getByRole('button', { name: 'Añadir', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(ana).toHaveText(/P\s7 · H\s50 · G\s1/);
  await ana.click();
  await expect(panel(page).getByText('7 g · 12 %')).toBeVisible();
  await expect(panel(page).getByText('50,3 g · 85 %')).toBeVisible();
  await expect(panel(page).getByText('0,9 g · 4 %')).toBeVisible();
});

test('no muestra la media de la semana', async ({ page }) => {
  await expect(martes(page).getByRole('button', { name: /^Ana:/ })).toBeVisible();
  await expect(page.getByText('Media de la semana')).toHaveCount(0);
});

/* Vuelve a hacer falta si se recupera «Media de la semana».
test('muestra la media de la semana de cada persona y su detalle', async ({ page }) => {
  const medias = page.locator('.medias');
  await expect(medias.getByRole('button', { name: /^Ana:/ })).toHaveText('Ana: —');
  for (const [dia, gramos] of [
    ['martes 5', '100'],
    ['miércoles 6', '200'],
  ] as const) {
    if (dia !== 'martes 5' && !(await page.getByRole('region', { name: dia }).isVisible())) {
      await page.getByRole('button', { name: dia, exact: true }).click();
    }
    await page.getByRole('button', { name: `Añadir a comida del ${dia}` }).click();
    await panel(page).getByRole('searchbox').fill('arroz');
    await panel(page)
      .getByRole('button', { name: /^Arroz 386/ })
      .click();
    await panel(page).getByLabel('Cantidad de Arroz').fill(gramos);
    await panel(page).getByRole('button', { name: 'Añadir', exact: true }).click();
    await page.keyboard.press('Escape');
  }
  await medias.getByRole('button', { name: /^Ana:/ }).click();
  const detalle = page.getByRole('dialog', { name: 'Resumen de la semana' });
  await expect(detalle.getByText('Es la media de 2 días con comidas.')).toBeVisible();
  await expect(detalle.getByRole('row', { name: /^Lunes 4 — — — —/ })).toBeVisible();
  const kcal = async (fila: RegExp) =>
    Number(await detalle.getByRole('row', { name: fila }).getByRole('cell').first().innerText());
  const [uno, dos] = [await kcal(/^Martes 5/), await kcal(/^Miércoles 6/)];
  expect(uno).toBeGreaterThan(0);
  expect(Math.abs((await kcal(/^Media por día/)) - (uno + dos) / 2)).toBeLessThanOrEqual(1);
  expect(Math.abs((await kcal(/^Total/)) - uno - dos)).toBeLessThanOrEqual(1);
  await detalle.getByRole('radio', { name: 'Luis' }).check({ force: true });
  await expect(detalle.getByRole('radio', { name: 'Luis' })).toBeChecked();
});
*/

test('deshace lo añadido y vuelve al mismo día desde otra pantalla', async ({ page }) => {
  await ponerYogur(page);
  await expect(panel(page).getByText('Has añadido «Yogur con fruta»')).toBeVisible();
  await panel(page).getByRole('button', { name: 'Deshacer' }).click();
  await expect(panel(page).getByLabel('Quitar Yogur con fruta')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Semana siguiente' }).click();
  const titulo = page.getByRole('heading', { level: 1 });
  await expect(titulo).toHaveText('11 al 17 de enero de 2027');
  await page.getByRole('link', { name: 'Platos' }).click();
  await expect(titulo).toHaveText('Platos');
  await page.getByRole('link', { name: 'Semana' }).click();
  await expect(titulo).toHaveText('11 al 17 de enero de 2027');
});

test('duplica una comida sin abrirla', async ({ page }) => {
  await ponerYogur(page);
  await page.keyboard.press('Escape');
  await martes(page).getByRole('button', { name: 'Duplicar' }).click();
  await expect(page.getByRole('dialog', { name: 'Duplicar comida del martes 5' })).toBeVisible();
});

test('sigue con la próxima comida vacía sin cerrar el panel', async ({ page }) => {
  await ponerYogur(page);
  await panel(page).getByRole('button', { name: 'Siguiente: merienda del martes 5' }).click();
  await expect(page.getByRole('dialog', { name: 'Martes 5, merienda' })).toBeVisible();
  await panel(page).getByRole('button', { name: 'Siguiente: cena del martes 5' }).click();
  await panel(page).getByRole('button', { name: 'Siguiente: desayuno del miércoles 6' }).click();
  await expect(page.getByRole('dialog', { name: 'Miércoles 6, desayuno' })).toBeVisible();
});

test('en el ordenador se cambia de comida con el panel abierto', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1280, 'Solo caben a la vez en pantallas anchas.');
  await ponerYogur(page);
  // Lo que se estaba escribiendo se guarda al pasar a otra comida.
  await panel(page).getByRole('textbox', { name: 'Ana' }).fill('2');
  await page.getByRole('button', { name: 'Añadir a cena del jueves 7' }).click();
  await expect(page.getByRole('dialog', { name: 'Jueves 7, cena' })).toBeVisible();
  await expect(panel(page).getByRole('searchbox')).toBeFocused();
  await expect(martes(page).getByRole('button', { name: /^Ana: 150 kcal/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
});

test('la semana ocupa todo el ancho en una pantalla grande', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 950 });
  const domingo = page.getByRole('region', { name: 'Domingo 10' });
  const hastaDonde = async () => {
    const caja = await domingo.boundingBox();
    return caja ? caja.x + caja.width : 0;
  };
  await expect(domingo).toBeVisible();
  expect(await hastaDonde()).toBeGreaterThan(1880);
  // Con el panel abierto, llega justo hasta él.
  await ponerYogur(page);
  const abierto = await panel(page).boundingBox();
  const hueco = (abierto?.x ?? 0) - (await hastaDonde());
  expect(hueco).toBeGreaterThan(0);
  expect(hueco).toBeLessThan(40);
});

test('en el ordenador el detalle del día no tapa la semana', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1280, 'Solo caben a la vez en pantallas anchas.');
  await ponerYogur(page);
  await martes(page).getByRole('button', { name: /^Ana:/ }).click();
  const detalle = page.getByRole('dialog', { name: 'Calorías y macros del martes 5' });
  await expect(detalle.getByRole('radio', { name: 'Ana' })).toBeChecked();
  await martes(page)
    .getByRole('button', { name: /^Luis:/ })
    .click();
  await expect(detalle.getByRole('radio', { name: 'Luis' })).toBeChecked();
  await martes(page).getByRole('button', { name: 'Duplicar' }).click();
  await expect(page.getByRole('dialog', { name: 'Duplicar comida del martes 5' })).toBeVisible();
  await expect(panel(page)).toHaveCount(1);
});

test('al cambiar de semana se cierra la comida abierta', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1280, 'Solo caben a la vez en pantallas anchas.');
  await ponerYogur(page);
  await page.getByRole('button', { name: 'Semana siguiente' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('11 al 17 de enero de 2027');
  await expect(panel(page)).toHaveCount(0);
});

test('la persona está en el mismo sitio con nombres cortos y largos', async ({
  page,
  viewport,
}) => {
  test.skip((viewport?.width ?? 0) >= 992, 'En la tabla va debajo del nombre.');
  await page.getByRole('link', { name: 'Platos' }).click();
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const largo = 'Melón con frutos secos, queso fresco y arándanos';
  await panel(page).getByLabel('Nombre').fill(largo);
  await panel(page).getByRole('button', { name: 'Guardar' }).click();
  await expect(panel(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Semana' }).click();

  const derechas: number[] = [];
  for (const [comida, plato] of [
    ['comida', 'Yogur con fruta'],
    ['cena', largo],
  ] as const) {
    await page.getByRole('button', { name: `Añadir a ${comida} del martes 5` }).click();
    await panel(page)
      .getByRole('button', { name: new RegExp(`^${plato}`) })
      .click();
    await panel(page).getByText('Ana', { exact: true }).first().click();
    await page.keyboard.press('Escape');
    const boton = martes(page).getByRole('button', { name: new RegExp(`^${plato}`) });
    const nombre = await boton.getByText(plato).boundingBox();
    const persona = await boton.getByText('Ana', { exact: true }).boundingBox();
    if (!nombre || !persona) throw new Error('No se ve el plato.');
    expect(Math.abs(persona.y - nombre.y)).toBeLessThan(6);
    expect(persona.x).toBeGreaterThan(nombre.x + nombre.width);
    derechas.push(Math.round(persona.x + persona.width));
  }
  expect(derechas[0]).toBe(derechas[1]);
});

test('en la tabla, toda la casilla abre la comida menos el icono', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 992, 'En el móvil no hay tabla.');
  await ponerYogur(page);
  await page.keyboard.press('Escape');
  const abrir = martes(page).getByRole('button', { name: /^Yogur con fruta/ });
  const caja = await abrir.boundingBox();
  const icono = await martes(page).getByRole('button', { name: 'Duplicar' }).boundingBox();
  if (!caja || !icono) throw new Error('No se ve la comida.');
  // El icono va en la esquina, sin ocupar una fila propia.
  expect(icono.y).toBeLessThan(caja.y + 4);
  await abrir.click({ position: { x: caja.width / 2, y: caja.height - 4 } });
  await expect(page.getByRole('dialog', { name: 'Martes 5, comida' })).toBeVisible();
});

test('la tabla muestra las calorías de cada plato', async ({ page, viewport }) => {
  const plato = martes(page).getByRole('button', { name: /^Yogur con fruta/ });
  await ponerYogur(page);
  await page.keyboard.press('Escape');
  if ((viewport?.width ?? 0) < 992) {
    // En el móvil no caben: se ven al abrir la comida.
    await expect(plato).not.toHaveAccessibleName(/kcal/);
    return;
  }
  // Una sola cifra si comen lo mismo, y una por persona si no.
  await expect(plato).toHaveAccessibleName(/^Yogur con fruta\s*75\skcal$/);
  await plato.click();
  await panel(page).getByRole('textbox', { name: 'Luis' }).fill('2');
  await page.keyboard.press('Escape');
  await expect(plato).toHaveAccessibleName(/^Yogur con fruta\s*Ana\s*75\skcal\s*Luis\s*150\skcal$/);
  await page.getByText('Luis', { exact: true }).first().click();
  await expect(plato).toHaveAccessibleName(/^Yogur con fruta\s*150\skcal$/);
});

test('ajusta un plato solo en una comida y vuelve a la receta', async ({ page }) => {
  await ponerYogur(page);
  const abrir = () =>
    panel(page).getByRole('button', { name: 'Ajustar Yogur con fruta en esta comida' }).click();
  await abrir();
  const ajuste = page.getByRole('dialog', { name: 'Yogur con fruta, solo en esta comida' });
  await ajuste.getByLabel('Cantidad de Yogur de prueba').fill('250');
  await expect(ajuste.getByText('En el plato: 125')).toBeVisible();
  await ajuste.getByRole('searchbox').fill('arroz');
  await ajuste.getByRole('button', { name: /^Arroz 386/ }).click();
  await ajuste.getByRole('button', { name: 'Guardar en esta comida' }).click();
  await expect(ajuste.getByText('Revisa las cantidades')).toBeVisible();
  await ajuste.getByLabel('Cantidad de Arroz').fill('100');
  await expect(ajuste.getByText('536 kcal por ración')).toBeVisible();
  await ajuste.getByRole('button', { name: 'Guardar en esta comida' }).click();
  await expect(ajuste).toHaveCount(0);
  await expect(panel(page).getByText('536 kcal', { exact: true })).toHaveCount(2);
  // El plato guardado sigue igual.
  await expect(panel(page).getByRole('button', { name: /^Yogur con fruta 75 kcal/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(martes(page).getByText('Ajustado')).toBeVisible();

  await martes(page)
    .getByRole('button', { name: /^Yogur con fruta/ })
    .click();
  await abrir();
  await ajuste.getByRole('button', { name: 'Volver a la receta del plato' }).click();
  await expect(ajuste).toHaveCount(0);
  await expect(panel(page).getByText('Ajustado', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(panel(page).getByText('536 kcal', { exact: true })).toHaveCount(2);
});

test('elige platos por su categoría, también los que no tienen', async ({ page }) => {
  await page.getByRole('button', { name: 'Añadir a comida del martes 5' }).click();
  const fila = panel(page).getByRole('button', { name: /^Yogur con fruta/ });
  await panel(page).getByLabel('Categoría').selectOption('Sin categoría');
  await expect(fila).toHaveCount(0);
  await panel(page).getByLabel('Categoría').selectOption('Postre');
  await expect(fila).toBeVisible();
});
