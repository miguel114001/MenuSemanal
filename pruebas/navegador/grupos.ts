import type { Page } from '@playwright/test';

/** Abre un grupo de la lista de platos o de alimentos, que al entrar están cerrados. */
export async function abrirGrupo(page: Page, nombre: string) {
  await page
    .getByRole('main')
    .getByRole('button', { name: new RegExp(`^${nombre} \\d+$`), expanded: false })
    .click();
}
