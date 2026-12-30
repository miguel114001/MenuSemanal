import { expect, test } from '@playwright/test';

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

  const fila = page.getByRole('button', { name: /^Arroz con yogur/ });
  await expect(fila).toContainText('Plato único');
  await expect(fila).toContainText('268 kcal');
  // El arroz se ha guardado al usarlo.
  await page.getByRole('link', { name: 'Alimentos' }).click();
  await expect(page.getByRole('list', { name: 'Alimentos' }).getByRole('button')).toHaveCount(2);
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
  await expect(
    page.getByRole('button', { name: /^Arroz con fruta Postre.* 386 kcal/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Yogur con fruta Postre.* 75 kcal/ }),
  ).toBeVisible();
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

  await page.getByRole('button', { name: /^Sopa/ }).click();
  await panel.getByLabel('Nombre').fill('Yogur con fruta');
  await panel.getByRole('button', { name: 'Guardar' }).click();
  await expect(aviso).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Sopa/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Yogur con fruta/ })).toHaveCount(1);
});

test('repetir el nombre de un plato eliminado ofrece recuperarlo', async ({ page }) => {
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

test('filtra por categoría y nombre', async ({ page }) => {
  const fila = page.getByRole('button', { name: /^Yogur con fruta/ });
  await page.getByLabel('Categoría').selectOption('Primero');
  await expect(page.getByText('No hay ningún plato así')).toBeVisible();
  await page.getByLabel('Categoría').selectOption('Todas');
  await page.getByRole('searchbox').fill('frutas');
  await expect(fila).toBeVisible();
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
