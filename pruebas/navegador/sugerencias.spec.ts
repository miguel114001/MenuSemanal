import { expect, test, type Page } from '@playwright/test';
import { TEXTOS } from '../../src/interfaz/comun/textos';

const { perfil: textos, pesos: textosPesos, ...sugerencias } = TEXTOS.sugerencias;

async function rellenarPerfil(page: Page) {
  await page.goto('pruebas/navegador/#sugerencias');
  await page.getByRole('button', { name: sugerencias.rellenar }).click();
  const panel = page.getByRole('dialog', { name: sugerencias.miPerfil });
  await panel.getByLabel(textos.nacimiento).fill('1991-06-15');
  await panel.getByLabel(textos.altura).fill('165');
  await panel.getByLabel(textos.peso).fill('62');
  await panel.getByRole('group', { name: textos.sexo }).getByText(textos.sexos.MUJER).click();
  await panel.getByRole('radio', { name: new RegExp(`^${textos.actividades.MODERADO}`) }).check();
  await panel
    .getByRole('group', { name: textos.objetivo })
    .getByText(textos.objetivos.MANTENER)
    .click();
  return panel;
}

test('rellena el perfil y compara el día con el objetivo', async ({ page }) => {
  const panel = await rellenarPerfil(page);
  await expect(panel.getByRole('radio', { name: textos.objetivos.GANAR_MUSCULO })).toBeDisabled();
  await expect(panel.getByText(/^2\D?170/)).toBeVisible();
  await panel.getByRole('button', { name: TEXTOS.guardar }).click();
  await expect(panel).toHaveCount(0);

  const ana = page.getByRole('region', { name: 'Ana' });
  await expect(ana.getByText(/2\D?170/).first()).toBeVisible();
  await expect(ana.getByText(sugerencias.nadaPara('Ana'))).toBeVisible();
  await expect(page.getByRole('region', { name: 'Luis' })).toContainText(
    sugerencias.sinObjetivo('Luis'),
  );
  await page.getByRole('group', { name: TEXTOS.semana.ver }).getByText('Ana').click();
  await expect(page.getByRole('region', { name: 'Luis' })).toHaveCount(0);
});

test('avisa de lo que falta y de un objetivo a mano demasiado bajo', async ({ page }) => {
  const panel = await rellenarPerfil(page);
  const guardar = panel.getByRole('button', { name: TEXTOS.guardar });
  await panel.getByLabel(textos.altura).fill('1,65');
  await guardar.click();
  await expect(panel.getByRole('alert')).toHaveText(textos.sinAltura);
  await panel.getByLabel(textos.altura).fill('165');
  await panel.getByRole('button', { name: textos.aMano }).click();
  await panel.getByLabel(textos.kcal, { exact: true }).fill('1100');
  await panel.getByLabel(textos.proteinas, { exact: true }).fill('70');
  await guardar.click();
  await expect(panel.getByRole('alert')).toHaveText(sugerencias.motivos.DEMASIADO_BAJA);
  await panel.getByLabel(textos.kcal, { exact: true }).fill('1900');
  await guardar.click();
  await expect(page.getByRole('region', { name: 'Ana' })).toContainText(/1\D?900/);
});

test('con la casilla de salud no hay objetivo, y explica por qué', async ({ page }) => {
  const panel = await rellenarPerfil(page);
  await panel.getByRole('checkbox', { name: textos.necesitaProfesional }).check();
  await panel.getByRole('button', { name: TEXTOS.guardar }).click();
  await expect(page.getByRole('region', { name: 'Ana' })).toContainText(
    sugerencias.motivos.NECESITA_PROFESIONAL,
  );
});

test('apunta un peso, lo quita y borra el perfil', async ({ page }) => {
  const perfil = await rellenarPerfil(page);
  await perfil.getByRole('button', { name: TEXTOS.guardar }).click();
  await page.getByRole('button', { name: sugerencias.apuntarPeso }).click();
  const panel = page.getByRole('dialog', { name: textosPesos.titulo });
  const filas = panel.getByRole('list', { name: textosPesos.apuntados }).getByRole('listitem');
  await expect(filas).toHaveCount(1);
  await expect(filas.getByRole('button')).toHaveCount(0);
  await panel.getByLabel(textosPesos.peso, { exact: true }).fill('64,5');
  await panel.getByLabel(textosPesos.dia).fill('2026-12-28');
  await panel.getByRole('button', { name: textosPesos.apuntar }).click();
  await expect(filas).toHaveCount(2);
  await expect(filas.last()).toContainText('64,5');
  await filas.last().getByRole('button').click();
  await expect(filas).toHaveCount(1);
  await panel.getByRole('button', { name: TEXTOS.cerrar }).click();

  await page.getByRole('button', { name: sugerencias.miPerfil }).click();
  await page.getByRole('button', { name: textos.borrar }).click();
  await page
    .getByRole('dialog', { name: textos.preguntaBorrar })
    .getByRole('button', { name: textos.borrar })
    .click();
  await expect(page.getByText(sugerencias.empieza)).toBeVisible();
});

test('no se desplaza a los lados, con perfil y sin él, en ningún ancho', async ({ page }) => {
  const anchos = [360, 800, 1000, 1280, 1920];
  const sobra = async () => {
    const medidas: number[] = [];
    for (const width of anchos) {
      await page.setViewportSize({ width, height: 900 });
      medidas.push(
        await page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement;
          return scrollWidth - clientWidth;
        }),
      );
    }
    return medidas;
  };
  const nada = anchos.map(() => 0);
  // Un lunes, para que la primera comida de la semana sea la de hoy.
  await page.clock.setFixedTime(new Date('2027-01-04T12:00:00'));
  await page.goto('pruebas/navegador/');
  await page
    .getByRole('button', { name: /^Añadir a comida/ })
    .first()
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Yogur con fruta/ })
    .click();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Sugerencias' }).click();
  await expect(page.getByText(sugerencias.empieza)).toBeVisible();
  expect(await sobra()).toEqual(nada);
  const panel = await rellenarPerfil(page);
  expect(await sobra()).toEqual(nada);
  await panel.getByRole('button', { name: TEXTOS.guardar }).click();
  await expect(panel).toHaveCount(0);
  expect(await sobra()).toEqual(nada);
});

const { ajuste } = sugerencias;

/** Hoy es lunes y las dos personas tienen objetivo y cuatro comidas. */
async function abrirEjemplo(page: Page, opciones = '') {
  await page.clock.setFixedTime(new Date('2027-01-04T12:00:00'));
  await page.goto(`pruebas/navegador/?ejemplo${opciones}#sugerencias`);
  await expect(page.getByRole('button', { name: ajuste.aplicar, exact: true })).toBeVisible();
  const comida = page.getByRole('region', { name: 'Comida', exact: true });
  return { comida, luis: page.getByRole('region', { name: 'Luis' }) };
}

test('aplica solo las comidas elegidas y lo deshace', async ({ page }) => {
  const { comida, luis } = await abrirEjemplo(page);
  await expect(luis.getByText(/^1479 → \d+ de/)).toBeVisible();
  // El detalle se ve antes de aplicar nada.
  const ingredientes = comida.getByRole('list', {
    name: ajuste.ingredientesDe('Lentejas con arroz', 'Luis'),
  });
  await expect(ingredientes).toContainText(/Lenteja70\sg → \d+\sg/);
  await expect(comida).not.toContainText('raci');
  await page.getByRole('checkbox', { name: ajuste.aplicarEn('Comida') }).uncheck();
  await expect(page.getByText(ajuste.elegidas(4))).toBeVisible();
  await page.getByRole('button', { name: ajuste.aplicar, exact: true }).click();
  await expect(page.getByText(ajuste.aplicados)).toBeVisible();
  await expect(ingredientes).toContainText(/Lenteja70\sg → /);
  const cena = page.getByRole('region', { name: 'Cena' });
  await expect(cena).not.toContainText('→');

  await page.getByRole('button', { name: TEXTOS.deshacer }).click();
  await expect(luis.getByText(/^1479/)).toBeVisible();
  await expect(cena).toContainText(' → ');
});

test('fijar una comida la deja fuera y dice por qué', async ({ page }) => {
  const { comida } = await abrirEjemplo(page);
  const candado = comida.getByRole('button', { name: ajuste.fijar(ajuste.comidas.COMIDA) });
  await candado.click();
  await expect(candado).toHaveAttribute('aria-pressed', 'true');
  await expect(comida).not.toContainText('→');
  await expect(comida.getByRole('checkbox')).toHaveCount(0);
  await expect(comida).toContainText(ajuste.sinCambio.NO_SE_PUEDE);
  await candado.click();
  await expect(comida).toContainText('→');
});

test('en los platos de una persona cambia los gramos', async ({ page }) => {
  const { comida } = await abrirEjemplo(page, '&solo');
  await page.getByRole('group', { name: TEXTOS.semana.ver }).getByText('Luis').click();
  await expect(comida).toContainText(/Lenteja70\sg → /);
  await page.getByRole('button', { name: ajuste.aplicar, exact: true }).click();
  await expect(page.getByText(ajuste.aplicados)).toBeVisible();
  await expect(comida).not.toContainText('→');
});

test('avisa de lo que no conviene a una persona', async ({ page }) => {
  await abrirEjemplo(page, '&gluten');
  const merienda = page.getByRole('region', { name: 'Merienda' });
  await expect(merienda).toContainText(sugerencias.avisos.GLUTEN('Pan blanco', 'Ana'));
  await page.getByRole('group', { name: TEXTOS.semana.ver }).getByText('Luis').click();
  await expect(merienda).not.toContainText('gluten');
});

test('las sugerencias caben en cualquier ancho', async ({ page }) => {
  await abrirEjemplo(page, '&gluten&sin=MERIENDA');
  await page.getByRole('region', { name: 'Merienda' }).getByText(relleno.otras).click();
  for (const width of [360, 800, 1000, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const sobra = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(sobra).toBe(0);
  }
});

const { relleno } = sugerencias;

test('rellena una merienda vacía, deja elegir otra opción y lo deshace', async ({ page }) => {
  const { comida } = await abrirEjemplo(page, '&sin=MERIENDA');
  const merienda = page.getByRole('region', { name: 'Merienda' });
  await expect(merienda).toContainText(relleno.nueva);
  const propuesta = merienda.locator('.plato-sugerido').first();
  const primera = await propuesta.textContent();
  await merienda.getByText(relleno.otras).click();
  const opciones = merienda.getByRole('listitem').getByRole('button');
  expect(await opciones.count()).toBeLessThanOrEqual(3);
  const elegida = (await opciones.first().locator('strong').textContent()) ?? '';
  await opciones.first().click();
  const [parte = ''] = elegida.split(' + ');
  await expect(merienda.locator('.plato-sugerido').first()).toContainText(parte);
  await expect(propuesta).not.toHaveText(primera ?? '');

  // Solo se aplica la merienda.
  for (const nombre of ['Desayuno', 'Comida', 'Cena']) {
    const casilla = page.getByRole('checkbox', { name: ajuste.aplicarEn(nombre) });
    if (await casilla.count()) await casilla.uncheck();
  }
  await page.getByRole('button', { name: ajuste.aplicar, exact: true }).click();
  await expect(page.getByText(ajuste.aplicados)).toBeVisible();
  await expect(merienda).not.toContainText(relleno.nueva);
  await expect(merienda).toContainText(parte);
  await page.getByRole('button', { name: TEXTOS.deshacer }).click();
  await expect(merienda).toContainText(relleno.nueva);
  await expect(comida).toBeVisible();
});

test('solo rellena las comidas marcadas', async ({ page }) => {
  await abrirEjemplo(page, '&sin=DESAYUNO,COMIDA,MERIENDA,CENA');
  const casillas = page.getByRole('group', { name: relleno.titulo });
  await expect(casillas.getByRole('checkbox')).toHaveCount(5);
  await expect(page.getByRole('region', { name: 'Media mañana' })).toBeVisible();
  await casillas.getByLabel('Media mañana').uncheck();
  await expect(page.getByRole('region', { name: 'Media mañana' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Cena' })).toContainText(relleno.nueva);
});

test('cambia un plato por otro parecido y permite volver', async ({ page }) => {
  const { comida } = await abrirEjemplo(page);
  await comida.getByText(relleno.otras).click();
  await comida.getByRole('listitem').getByRole('button').first().click();
  await expect(comida).toContainText(relleno.seQuita('Lentejas con arroz'));
  await comida.getByRole('button', { name: relleno.dejar }).click();
  await expect(comida).not.toContainText(relleno.nueva);
  await expect(comida).toContainText('Lentejas con arroz');
});
