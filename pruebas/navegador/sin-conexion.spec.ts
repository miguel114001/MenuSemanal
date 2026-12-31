import { expect, test } from '@playwright/test';
import { DIRECCION_GENERADA } from '../../playwright.config';

const FRANJA = 'Sin conexión. Tus cambios se guardarán al volver.';

test('la franja aparece sin conexión y se va al volver', async ({ page, context }) => {
  await page.goto('pruebas/navegador/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(FRANJA)).toHaveCount(0);
  await context.setOffline(true);
  await expect(page.getByText(FRANJA)).toBeVisible();
  await expect(page.getByText(/^Puede que esta semana tenga comidas/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(FRANJA)).toHaveCount(0);
});

test('la web se abre sin conexión después de haberla abierto una vez', async ({
  page,
  context,
}) => {
  await page.goto(DIRECCION_GENERADA);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Menú semanal' })).toBeVisible();
  await expect(page.getByText(FRANJA)).toBeVisible();
});
