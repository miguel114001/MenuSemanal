import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('pruebas/navegador/#alimentos');
});

test('busca en las tablas y añade el ingrediente a la lista', async ({ page }) => {
  await page.getByRole('searchbox').fill('arroz');
  const resultados = page.getByRole('list', { name: 'Resultados' }).getByRole('button');
  await expect(resultados).toHaveCount(2);
  await resultados.first().click();
  const panel = page.getByRole('dialog', { name: 'Arroz' });
  await expect(panel.getByRole('row', { name: 'Hidratos 50,3 g' })).toBeVisible();
  await panel.getByRole('button', { name: 'Añadir a vuestra lista' }).click();
  await panel.getByLabel('Peso de una unidad').fill('0');
  await panel.getByRole('button', { name: 'Guardar peso' }).click();
  await expect(panel.getByText('Escribe un número mayor que 0')).toBeVisible();
  await panel.getByLabel('Peso de una unidad').fill('2,5');
  await panel.getByRole('button', { name: 'Guardar peso' }).click();
  await expect(panel.getByText('Guardado.')).toBeVisible();
  // Los ingredientes de las tablas son fijos.
  await expect(panel.getByRole('button', { name: 'Eliminar' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await page.getByRole('searchbox').fill('');
  await expect(page.getByRole('list', { name: 'Alimentos' }).getByRole('button')).toHaveCount(2);
});

test('añade uno a mano, lo corrige, lo elimina y lo recupera', async ({ page }) => {
  await page.getByRole('searchbox').fill('galletas');
  await page.getByRole('button', { name: 'Añadir «galletas» a mano' }).click();
  await page.getByLabel('Calorías').fill('cien');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Escribe solo números')).toBeVisible();
  await page.getByLabel('Calorías').fill('450,5');
  await expect(page.getByText('Escribe solo números')).toHaveCount(0);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const fila = page.getByRole('button', { name: /^galletas/ });
  await expect(fila).toContainText('Faltan datos');

  await fila.click();
  await page.getByLabel('Nombre').fill('Galletas de avena');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: /^Galletas de avena/ }).click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Has eliminado «Galletas de avena»')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Galletas de avena/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByRole('button', { name: /^Galletas de avena/ })).toBeVisible();
});

test('antes de eliminar enseña los platos que lo llevan, y repetir el nombre ofrece recuperarlo', async ({
  page,
}) => {
  await page.getByRole('button', { name: /^Yogur de prueba/ }).click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Lo llevan estos platos: Yogur con fruta')).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar igualmente' }).click();
  await expect(page.getByText('Eliminados (1)')).toBeVisible();

  await page.getByRole('button', { name: 'Añadir a mano' }).click();
  await page.getByLabel('Nombre').fill('yogur de prueba');
  await page.getByLabel('Marca').fill('marca');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Recuperar' }).click();
  await expect(page.getByRole('button', { name: /^Yogur de prueba/ })).toBeVisible();
});

test('no deja añadir otro «Arroz» y limita los resultados', async ({ page }) => {
  await page.getByRole('button', { name: 'Añadir a mano' }).click();
  await page.getByLabel('Nombre').fill('ARROZ');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Ese nombre ya está en las tablas')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('searchbox').fill('prueba');
  await expect(page.getByText('Hay 11 más')).toBeVisible();
});

test('se mueve entre pantallas sin desbordar', async ({ page }) => {
  for (const nombre of ['Más', 'Platos', 'Alimentos']) {
    await page.getByRole('link', { name: nombre }).click();
    await expect(page.getByRole('heading', { name: nombre, level: 1 })).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBe(0);
  }
});
