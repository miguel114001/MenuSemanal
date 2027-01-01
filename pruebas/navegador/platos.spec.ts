import { expect, test } from '@playwright/test';
import { abrirGrupo } from './grupos';

test.beforeEach(async ({ page }) => {
  await page.goto('pruebas/navegador/#platos');
});

test('crea un plato con sus ingredientes y calcula sus calorías por ración', async ({ page }) => {
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const panel = page.getByRole('dialog', { name: 'Nuevo plato' });
  await panel.getByLabel('Nombre').fill('Arroz con yogur');
  await panel.getByText('Más opciones').click();
  await panel.getByLabel('Categoría').selectOption('Plato único');
  await expect(panel.getByLabel('Raciones de la receta')).toHaveValue('2');

  const buscador = panel.getByRole('searchbox');
  await buscador.fill('arroz');
  await panel.getByRole('button', { name: /^Arroz 386/ }).click();
  await expect(panel.getByLabel('Cantidad de Arroz')).toBeFocused();
  await panel.getByLabel('Cantidad de Arroz').fill('100');
  await expect(panel.getByText('193 kcal por ración')).toBeVisible();

  await buscador.fill('yogur');
  await panel.getByRole('button', { name: /^Yogur de prueba/ }).click();
  await expect(panel.getByText('Escribe las raciones y la cantidad')).toBeVisible();
  await panel.getByLabel('Cantidad de Yogur de prueba').fill('2');
  await panel.getByLabel('Medida de Yogur de prueba').selectOption('uds.');
  await panel.getByLabel('Peso de una unidad de Yogur de prueba').fill('125');
  await expect(panel.getByText('268 kcal por ración')).toBeVisible();
  await expect(panel.getByText('Faltan datos de: Yogur de prueba.')).toBeVisible();
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await abrirGrupo(page, 'Plato único');
  const fila = page.getByRole('button', { name: /^Arroz con yogur/ });
  await expect(fila).toContainText('268 kcal');
  // El arroz se ha guardado al usarlo.
  await page.getByRole('link', { name: 'Alimentos' }).click();
  await expect(page.getByRole('list', { name: 'Alimentos' }).getByRole('listitem')).toHaveCount(2);
});

test('añade un ingrediente a mano sin perder el plato a medias', async ({ page }) => {
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const plato = page.getByRole('dialog', { name: 'Nuevo plato' });
  await plato.getByLabel('Nombre').fill('Tostada');
  await plato.getByRole('searchbox').fill('mermelada');
  await plato.getByRole('button', { name: 'Añadir «mermelada» a mano' }).click();
  const alimento = page.getByRole('dialog', { name: 'Añadir a mano' });
  await alimento.getByLabel('Calorías').fill('240');
  await alimento.getByRole('button', { name: 'Guardar' }).click();
  await expect(alimento).toHaveCount(0);
  await expect(plato.getByLabel('Cantidad de mermelada')).toBeVisible();
  await expect(plato.getByLabel('Nombre')).toHaveValue('Tostada');
});

test('crea un plato comprado, lo edita, lo elimina y lo recupera', async ({ page }) => {
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Nombre').fill('Pizza');
  await panel.getByText('Más opciones').click();
  await panel.getByLabel('Valores por ración').check();
  await panel.getByLabel('Calorías').fill('800');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Sin elegir categoría, no tiene ninguna.
  await abrirGrupo(page, 'Sin categoría');
  const fila = page.getByRole('button', { name: /^Pizza/ });
  await expect(fila).toContainText('Faltan datos');
  await fila.click();
  await panel.getByLabel('Calorías').fill('750');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(fila).toContainText('750 kcal');

  await fila.click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Has eliminado «Pizza»')).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(fila).toBeVisible();
});

test('duplica un plato, le cambia un ingrediente y conserva el original', async ({ page }) => {
  await abrirGrupo(page, 'Postre');
  await page.getByRole('button', { name: /^Yogur con fruta/ }).click();
  await page.getByRole('button', { name: 'Duplicar plato' }).click();
  const copia = page.getByRole('dialog', { name: 'Nuevo plato' });
  await expect(copia.getByLabel('Nombre')).toHaveValue('Yogur con fruta');
  await expect(copia.getByLabel('Cantidad de Yogur de prueba')).toHaveValue('125');
  await copia.getByRole('button', { name: 'Guardar' }).click();
  await expect(
    copia.getByText('Ya hay otro con ese nombre. Cambia el nombre para poder guardarlo.'),
  ).toBeVisible();

  await copia.getByLabel('Nombre').fill('Arroz con fruta');
  await copia.getByLabel('Quitar Yogur de prueba').click();
  await copia.getByRole('searchbox').fill('arroz');
  await copia.getByRole('button', { name: /^Arroz 386/ }).click();
  await copia.getByLabel('Cantidad de Arroz').fill('100');
  await copia.getByRole('button', { name: 'Guardar' }).click();
  await expect(copia).toHaveCount(0);
  // Conserva la categoría y las raciones, y el original sigue igual.
  const postres = page.getByRole('list', { name: 'Postre' });
  await expect(postres.getByRole('button', { name: /^Arroz con fruta.* 386 kcal/ })).toBeVisible();
  await expect(postres.getByRole('button', { name: /^Yogur con fruta.* 75 kcal/ })).toBeVisible();
});

test('no deja repetir el nombre de un plato al crearlo ni al renombrarlo', async ({ page }) => {
  const panel = page.getByRole('dialog');
  const aviso = panel.getByText(
    'Ya hay otro con ese nombre. Cambia el nombre para poder guardarlo.',
  );
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  await panel.getByLabel('Nombre').fill(' YOGUR con fruta');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await expect(aviso).toBeVisible();
  await panel.getByLabel('Nombre').fill('Sopa');
  await expect(aviso).toHaveCount(0);
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await expect(panel).toHaveCount(0);

  await abrirGrupo(page, 'Postre');
  await abrirGrupo(page, 'Sin categoría');
  await page.getByRole('button', { name: /^Sopa/ }).click();
  await panel.getByLabel('Nombre').fill('Yogur con fruta');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await expect(aviso).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Sopa/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Yogur con fruta/ })).toHaveCount(1);
});

test('repetir el nombre de un plato eliminado ofrece recuperarlo', async ({ page }) => {
  await abrirGrupo(page, 'Postre');
  await page.getByRole('button', { name: /^Yogur con fruta/ }).click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Nombre').fill('yogur con fruta');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  // Al cambiar el nombre desaparece, y vuelve si se intenta otra vez.
  await panel.getByLabel('Nombre').fill('yogur');
  await expect(panel.getByRole('button', { name: 'Recuperar' })).toHaveCount(0);
  await panel.getByLabel('Nombre').fill('yogur con fruta');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await panel.getByRole('button', { name: 'Recuperar' }).click();
  await expect(page.getByRole('button', { name: /^Yogur con fruta/ })).toBeVisible();
});

test('busca por nombre sin abrir grupos, y recuerda los que se dejan abiertos', async ({
  page,
}) => {
  const fila = page.getByRole('button', { name: /^Yogur con fruta/ });
  await expect(page.getByRole('button', { name: 'Postre 1' })).toBeVisible();
  await expect(fila).toHaveCount(0);
  await page.getByRole('searchbox').fill('lentejas');
  await expect(page.getByText('No hay ningún plato así')).toBeVisible();
  await page.getByRole('searchbox').fill('frutas');
  await expect(fila).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await abrirGrupo(page, 'Postre');
  await page.reload();
  await expect(fila).toBeVisible();
});

test('crea, renombra y elimina categorías sin perder los platos', async ({ page }) => {
  await page.getByRole('button', { name: 'Categorías' }).click();
  const panel = page.getByRole('dialog', { name: 'Categorías' });
  await panel.getByRole('button', { name: 'Nueva categoría' }).click();
  await panel.getByLabel('Nombre de la categoría nueva').fill('postre');
  await panel.getByRole('button', { name: 'Crear' }).click();
  await expect(panel.getByText('Ya hay otro con ese nombre.')).toBeVisible();
  await panel.getByLabel('Nombre de la categoría nueva').fill('Cenas rápidas');
  await panel.getByRole('button', { name: 'Crear' }).click();
  const categorias = panel.getByRole('list', { name: 'Categorías' });
  await expect(categorias.getByText('Cenas rápidas')).toBeVisible();
  // Una vacía se elimina sin preguntar.
  await panel.getByRole('button', { name: 'Eliminar Cenas rápidas' }).click();
  await expect(categorias.getByText('Cenas rápidas')).toHaveCount(0);

  await panel.getByRole('button', { name: 'Cambiar el nombre de Postre' }).click();
  await panel.getByLabel('Nombre nuevo de Postre').fill('Postres');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await panel.getByRole('button', { name: 'Eliminar Postres' }).click();
  const pregunta = page.getByRole('dialog', { name: '¿Eliminar «Postres»?' });
  await expect(pregunta.getByText('La tiene 1 plato.')).toBeVisible();
  await pregunta.getByRole('button', { name: 'Cancelar' }).click();
  await expect(categorias.getByText('Postres')).toBeVisible();
  await panel.getByRole('button', { name: 'Eliminar Postres' }).click();
  await pregunta.getByRole('button', { name: 'Eliminar igualmente' }).click();
  await expect(categorias.getByText('Postres')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Sin categoría 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByRole('button', { name: 'Postres 1' })).toBeVisible();
});

test('marca un plato como favorito y cambia la categoría de varios', async ({ page }) => {
  await abrirGrupo(page, 'Postre');
  await page.getByRole('button', { name: 'Favorito: Yogur con fruta' }).click();
  const favoritos = page.getByRole('list', { name: 'Favoritos' });
  await expect(favoritos.getByRole('button', { name: /^Yogur con fruta/ })).toBeVisible();

  await page.getByRole('button', { name: 'Seleccionar varios' }).click();
  await favoritos.getByRole('checkbox', { name: /^Yogur con fruta/ }).check();
  await expect(page.getByText('1 elegido')).toBeVisible();
  await page.getByRole('button', { name: 'Cambiar la categoría' }).click();
  const mover = page.getByRole('dialog', { name: 'Cambiar la categoría' });
  await mover.getByRole('button', { name: 'Segundo' }).click();
  await expect(page.getByRole('button', { name: 'Segundo 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByRole('button', { name: 'Postre 1' })).toBeVisible();
});

test('crea una categoría mientras se escribe un plato', async ({ page }) => {
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const panel = page.getByRole('dialog', { name: 'Nuevo plato' });
  await panel.getByLabel('Nombre').fill('Gazpacho');
  await panel.getByText('Más opciones').click();
  await panel.getByRole('button', { name: 'Nueva categoría' }).click();
  await panel.getByLabel('Nombre de la categoría nueva').fill('Verano');
  await panel.getByRole('button', { name: 'Crear' }).click();
  await expect(panel.getByLabel(/^Categoría/).locator(':checked')).toHaveText('Verano');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('button', { name: 'Verano 1' })).toBeVisible();
});

test('pregunta antes de perder un plato a medio escribir', async ({ page }) => {
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  const nuevo = page.getByRole('dialog', { name: 'Nuevo plato' });
  const pregunta = page.getByRole('dialog', { name: '¿Salir sin guardar?' });
  const enlace = page.getByRole('link', { name: 'Alimentos' });
  // Sin nada escrito no pregunta.
  await page.keyboard.press('Escape');
  await expect(nuevo).toHaveCount(0);

  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  await nuevo.getByLabel('Nombre').fill('Lentejas');
  const alLado = (page.viewportSize()?.width ?? 0) >= 1280;
  for (const salir of [
    () => page.keyboard.press('Escape'),
    () => nuevo.getByRole('button', { name: 'Cerrar' }).click(),
    () => (alLado ? enlace.click() : page.mouse.click(5, 5)),
  ]) {
    await salir();
    await pregunta.getByRole('button', { name: 'Seguir escribiendo' }).click();
    await expect(pregunta).toHaveCount(0);
  }
  await expect(nuevo.getByLabel('Nombre')).toHaveValue('Lentejas');

  // Seleccionar texto arrastrando hasta fuera no es querer salir.
  const campo = await nuevo.getByLabel('Nombre').boundingBox();
  if (!campo) throw new Error('No se ve el nombre.');
  await page.mouse.move(campo.x + 50, campo.y + 10);
  await page.mouse.down();
  await page.mouse.move(5, 5);
  await page.mouse.up();
  await expect(pregunta).toHaveCount(0);
  await expect(nuevo).toBeVisible();

  await page.keyboard.press('Escape');
  await pregunta.getByRole('button', { name: 'Salir sin guardar' }).click();
  await expect(nuevo).toHaveCount(0);
});

test('en el ordenador se cambia de plato con el panel abierto', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1280, 'Solo caben a la vez en pantallas anchas.');
  const pregunta = page.getByRole('dialog', { name: '¿Salir sin guardar?' });
  const yogur = page.getByRole('button', { name: /^Yogur con fruta/ });
  await abrirGrupo(page, 'Postre');
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  await yogur.click();
  const editar = page.getByRole('dialog', { name: 'Yogur con fruta' });
  await expect(editar.getByLabel('Nombre')).toHaveValue('Yogur con fruta');

  await editar.getByLabel('Nombre').fill('Yogur solo');
  await page.getByRole('button', { name: 'Nuevo plato' }).click();
  await pregunta.getByRole('button', { name: 'Seguir escribiendo' }).click();
  await expect(editar.getByLabel('Nombre')).toHaveValue('Yogur solo');
  // Al salir se abre lo que se había pulsado, sin nada de lo anterior.
  await yogur.click();
  await pregunta.getByRole('button', { name: 'Salir sin guardar' }).click();
  await expect(editar.getByLabel('Nombre')).toHaveValue('Yogur con fruta');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
