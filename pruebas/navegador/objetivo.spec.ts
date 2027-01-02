import { expect, test } from '@playwright/test';
import { TEXTOS } from '../../src/interfaz/comun/textos';

const { objetivo, sugerencias } = TEXTOS;
const PAGINA = 'pruebas/navegador/';

test('enseña solo el objetivo de quien ha entrado y cómo va el día', async ({ page }) => {
  await page.goto(`${PAGINA}?ejemplo`);
  await page.getByRole('link', { name: objetivo.titulo }).click();
  const principal = page.getByRole('main');
  await expect(principal.getByText(/de 1\D?830/)).toBeVisible();
  await expect(principal.getByText(objetivo.alMenos('99 g'))).toBeVisible();
  await expect(principal.getByText(/entre \d+ y \d+/)).toHaveCount(2);
  await expect(principal.getByText(sugerencias.estados.FALTA).first()).toBeVisible();
  await expect(principal.getByText('Luis')).toHaveCount(0);
  await expect(principal.getByText(/→/)).toHaveCount(0);

  // El día siguiente está vacío: se sigue viendo el objetivo, sin decir si se cumple.
  await page.getByRole('button', { name: sugerencias.diaSiguiente }).click();
  await expect(principal.getByText(objetivo.nada)).toBeVisible();
  await expect(principal.getByText(/de 1\D?830/)).toBeVisible();
  await expect(principal.getByText(sugerencias.estados.FALTA)).toHaveCount(0);

  // El día elegido es el mismo en las dos pantallas.
  const dia = await page.getByRole('heading', { level: 1 }).textContent();
  await page.getByRole('link', { name: sugerencias.titulo }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(dia ?? '');
});

test('sin perfil lleva a rellenarlo', async ({ page }) => {
  await page.goto(`${PAGINA}#objetivo`);
  await page.getByRole('link', { name: sugerencias.rellenar }).click();
  await expect(page.getByRole('button', { name: sugerencias.rellenar })).toBeVisible();
});

test('no se desplaza a los lados en ningún ancho', async ({ page }) => {
  await page.goto(`${PAGINA}?ejemplo#objetivo`);
  await expect(page.getByText(/de 1\D?830/)).toBeVisible();
  for (const width of [360, 800, 1000, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBe(0);
  }
});
