import { expect, test } from '@playwright/test';
import { abrirGrupo } from './grupos';

test.beforeEach(async ({ page }) => {
  await page.goto('pruebas/navegador/#alimentos');
});

test('busca en las tablas y enseña el ingrediente', async ({ page }) => {
  await page.getByRole('searchbox').fill('arroz');
  const resultados = page.getByRole('list', { name: 'Resultados' }).getByRole('button', {
    name: /^Arroz/,
  });
  await expect(resultados).toHaveCount(2);
  await resultados.first().click();
  const panel = page.getByRole('dialog', { name: 'Arroz' });
  await expect(panel.getByRole('row', { name: 'Hidratos 50,3 g' })).toBeVisible();
  // Los ingredientes de las tablas son fijos y no hace falta añadirlos para usarlos.
  await expect(panel.getByRole('button', { name: /Guardar|Añadir|Eliminar/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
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
  await page.getByRole('button', { name: 'Salir sin guardar' }).click();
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

test('marca favoritos, que salen los primeros y en su grupo', async ({ page }) => {
  const resultados = page.getByRole('list', { name: 'Resultados' });
  await page.getByRole('searchbox').fill('arroz');
  await expect(resultados.getByRole('listitem').first()).toHaveText(/^Arroz386/);
  await resultados.getByRole('button', { name: 'Favorito: Arroz integral, crudo' }).click();
  await expect(resultados.getByRole('listitem').first()).toHaveText(/^Arroz integral, crudo/);

  await page.getByRole('searchbox').fill('');
  const favoritos = page.getByRole('list', { name: 'Favoritos' });
  await expect(favoritos.getByRole('listitem')).toHaveCount(1);
  await favoritos.getByRole('button', { name: /^Arroz integral/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Quitar de favoritos' }).click();
  await expect(favoritos).toHaveCount(0);
});

test('mete varios alimentos en una carpeta nueva y lo deshace de una vez', async ({ page }) => {
  await page.getByRole('button', { name: 'Seleccionar varios' }).click();
  await expect(page.getByRole('button', { name: 'Mover a una carpeta' })).toBeDisabled();
  await page.getByRole('checkbox', { name: /^Yogur de prueba/ }).check();
  // Lo elegido se conserva al buscar, también entre los ingredientes de las tablas.
  await page.getByRole('searchbox').fill('arroz');
  await page.getByRole('checkbox', { name: /^Arroz 386/ }).check();
  await expect(page.getByText('2 elegidos')).toBeVisible();
  await page.getByRole('button', { name: 'Mover a una carpeta' }).click();
  const mover = page.getByRole('dialog', { name: 'Mover a una carpeta' });
  await mover.getByRole('button', { name: 'Nueva carpeta' }).click();
  await mover.getByLabel('Nombre de la carpeta nueva').fill('Básicos');
  await mover.getByRole('button', { name: 'Crear' }).click();
  await expect(mover).toHaveCount(0);
  await expect(page.getByText('2 alimentos en «Básicos»')).toBeVisible();

  await page.getByRole('searchbox').fill('');
  await abrirGrupo(page, 'Básicos');
  const basicos = page.getByRole('list', { name: 'Básicos' });
  await expect(basicos.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(basicos).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sin carpeta 2' })).toBeVisible();
});

test('elige la carpeta en la ficha de un alimento', async ({ page }) => {
  await page.getByRole('button', { name: /^Yogur de prueba/ }).click();
  const ficha = page.getByRole('dialog', { name: 'Yogur de prueba' });
  await ficha.getByRole('button', { name: 'Nueva carpeta' }).click();
  await ficha.getByLabel('Nombre de la carpeta nueva').fill('Lácteos');
  await ficha.getByLabel('Nombre de la carpeta nueva').press('Enter');
  await expect(ficha.getByLabel(/^Carpeta/).locator(':checked')).toHaveText('Lácteos');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Lácteos 1' })).toBeVisible();
});
