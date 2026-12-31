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
