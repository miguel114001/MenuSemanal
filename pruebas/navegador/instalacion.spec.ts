import { expect, test } from '@playwright/test';

test('se puede añadir a la pantalla de inicio con su icono', async ({ page, request }) => {
  await page.goto('');
  const enlaces = ['manifest', 'icon', 'apple-touch-icon'].map((tipo) =>
    page.locator(`link[rel="${tipo}"]`),
  );
  for (const enlace of enlaces) {
    const direccion = await enlace.evaluate((uno: HTMLLinkElement) => uno.href);
    expect((await request.get(direccion)).headers()['content-type']).not.toContain('text/html');
  }
  const sesion = await page.context().newCDPSession(page);
  const { errors } = await sesion.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  const { installabilityErrors } = await sesion.send('Page.getInstallabilityErrors');
  expect(installabilityErrors).toEqual([]);
});
