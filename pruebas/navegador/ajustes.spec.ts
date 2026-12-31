import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { DIRECCION_GENERADA } from '../../playwright.config';

const CLARO = 'rgb(245, 247, 246)';
const OSCURO = 'rgb(18, 24, 22)';

test.use({ colorScheme: 'light' });

test('empieza con la versión del dispositivo y recuerda la elegida', async ({ page, viewport }) => {
  await page.goto('pruebas/navegador/');
  const fondo = page.locator('html');
  await expect(fondo).toHaveCSS('background-color', CLARO);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(fondo).toHaveCSS('background-color', OSCURO);
  await page.emulateMedia({ colorScheme: 'light' });

  if ((viewport?.width ?? 0) >= 800) {
    await page.getByRole('button', { name: 'Cambiar a la versión oscura' }).click();
    await expect(page.getByRole('button', { name: 'Cambiar a la versión clara' })).toBeVisible();
  } else {
    await expect(page.getByRole('button', { name: /^Cambiar a la versión/ })).toHaveCount(0);
    await page.getByRole('link', { name: 'Más' }).click();
    await page.getByRole('group', { name: 'Aspecto' }).getByText('Oscuro').click();
  }
  await expect(fondo).toHaveCSS('background-color', OSCURO);
  expect(await page.evaluate(() => localStorage.getItem('tema'))).toBe('oscuro');
});

test('al abrir se usa la versión elegida, aunque el dispositivo tenga otra', async ({ page }) => {
  await page.goto(DIRECCION_GENERADA);
  await expect(page.locator('html')).toHaveCSS('background-color', CLARO);
  await page.evaluate(() => {
    localStorage.setItem('tema', 'oscuro');
  });
  await page.reload();
  await expect(page.locator('html')).toHaveCSS('background-color', OSCURO);
});

test('descarga una copia de seguridad', async ({ page }) => {
  await page.goto('pruebas/navegador/#mas');
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar copia' }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toMatch(/^menu-semanal-\d{4}-\d{2}-\d{2}\.json$/);
  expect(JSON.parse(await readFile(await archivo.path(), 'utf8'))).toMatchObject({
    versionDatos: 1,
  });
  await expect(page.getByText('Copia descargada.')).toBeVisible();
});

test('importa una copia después de tres confirmaciones', async ({ page }) => {
  const elegir = (contenido: string) =>
    page.getByLabel('Importar copia').setInputFiles({
      name: 'copia.json',
      mimeType: 'application/json',
      buffer: Buffer.from(contenido),
    });
  await page.goto('pruebas/navegador/#mas');
  await elegir('{"otra": "cosa"}');
  await expect(page.getByRole('alert')).toHaveText(/no es una copia de seguridad válida/);

  await elegir(
    JSON.stringify({
      versionDatos: 1,
      creada: '2026-12-15T12:00:00.000Z',
      nombres: {},
      alimentos: {},
      platos: {},
      menus: { '2027-01-04': { huecos: {} } },
    }),
  );
  const primera = page.getByRole('dialog', { name: /^1 de 3/ });
  await expect(primera.getByText(/^Copia del 15 de diciembre de 2026/)).toBeVisible();
  await expect(primera.getByRole('row', { name: 'Semanas con comidas 0 1' })).toBeVisible();
  await primera.getByRole('button', { name: 'Continuar' }).click();

  const segunda = page.getByRole('dialog', { name: /^2 de 3/ });
  await expect(segunda.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  const descarga = page.waitForEvent('download');
  await segunda.getByRole('button', { name: 'Descargar copia actual' }).click();
  await descarga;
  await segunda.getByRole('button', { name: 'Continuar' }).click();

  const tercera = page.getByRole('dialog', { name: /^3 de 3/ });
  await expect(tercera.getByRole('button', { name: 'Sobrescribir todo' })).toBeDisabled();
  await tercera.getByLabel('Escribe SOBRESCRIBIR para continuar').fill('sobrescribir');
  await tercera.getByRole('button', { name: 'Sobrescribir todo' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText(
    'Copia importada. Todo está como el 15 de diciembre de 2026.',
  );
});
