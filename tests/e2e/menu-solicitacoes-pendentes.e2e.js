const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5297';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', executablePath: process.env.E2E_CHROME_PATH });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      let pendentes = [1, 2, 3].map(id => ({
        id, nome: `Professor ${id}`, login: `professor${id}@mock.test`, tipo: 'AcessoSolicitado', ativo: false
      }));
      await page.addInitScript(() => {
        localStorage.setItem('token', 'sessao-sintetica');
        localStorage.setItem('usuario', JSON.stringify({ id: 10, nome: 'Professor', tipo: 'Professor' }));
      });
      await page.route('**/api/**', route => route.fulfill({
        json: new URL(route.request().url()).pathname.endsWith('/Usuarios/solicitacoes-pendentes')
          ? pendentes
          : []
      }));

      async function abrirUsuarios() {
        await page.goto(baseUrl + '/usuarios');
        await expect(page.getByRole('heading', { name: 'Gerenciar Usuários' })).toBeVisible();
        if (width === 390) await page.locator('.v-app-bar-nav-icon').click();
      }

      await abrirUsuarios();
      const aba = page.getByRole('tab', { name: /Solicitações Pendentes/i });
      const item = page.locator('nav a[href="/usuarios"]');
      const indicador = item.getByText('3', { exact: true });
      await expect(aba.getByText('3', { exact: true })).toBeVisible();
      await expect(indicador).toBeVisible();
      await expect(indicador).toBeInViewport();

      pendentes = [];
      const listaVazia = page.waitForResponse(response => response.url().endsWith('/Usuarios/solicitacoes-pendentes'));
      await abrirUsuarios();
      await listaVazia;
      await expect(item.getByText('Usuários')).toBeVisible();
      await expect(item.locator('.solicitacoes-indicador')).toHaveCount(0);
      await page.close();
      console.log(`PASS ${width}px: contador 3 na aba e no menu, oculto com a lista vazia.`);
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
