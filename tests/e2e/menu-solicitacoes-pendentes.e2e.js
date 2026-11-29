const { chromium, expect } = require('playwright/test');
const assert = require('node:assert/strict');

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

    const page = await browser.newPage();
    const pendentes = [
      { id: 21, nome: 'Professor aprovação', tipo: 'AcessoSolicitado', ativo: false },
      { id: 22, nome: 'Professor exclusão', tipo: 'AcessoSolicitado', ativo: false },
      { id: 23, nome: 'Aluno legado', tipo: 'AcessoSolicitado', ativo: false, matricula: '0023' }
    ];
    const alteracoes = [];
    await page.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 10, nome: 'Professor', tipo: 'Professor' }));
    });
    await page.route('**/api/**', route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (request.method() === 'POST' && path.endsWith('/Usuarios/21/aprovar-acesso')) {
        alteracoes.push(request.postDataJSON());
        return route.fulfill({ json: { id: 21, tipo: 'Professor', ativo: true } });
      }
      if (request.method() === 'DELETE' && path.endsWith('/Usuarios/solicitacoes-pendentes/22')) {
        alteracoes.push('excluído');
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({ json: path.endsWith('/Usuarios/solicitacoes-pendentes') ? pendentes : [] });
    });
    await page.goto(baseUrl + '/usuarios');
    await page.getByRole('tab', { name: /Solicitações Pendentes/i }).click();
    const cartao = (nome) => page.locator('.v-card').filter({
      has: page.getByText(nome, { exact: true })
    }).last();
    const menu = page.locator('nav a[href="/usuarios"]');
    const aprovar = cartao('Professor aprovação').getByRole('button', { name: 'Aprovar', exact: true });
    const excluir = cartao('Professor exclusão').getByRole('button', { name: 'Excluir', exact: true });
    const aprovacao = page.getByRole('dialog', { name: 'Aprovar acesso?' });
    const exclusao = page.getByRole('dialog', { name: 'Excluir solicitação?' });
    await expect(cartao('Aluno legado').getByText('Aluno legado', { exact: true })).toBeVisible();
    await expect(cartao('Aluno legado').getByRole('button', { name: 'Aprovar', exact: true })).toHaveCount(0);
    await aprovar.click();
    await expect(aprovacao.getByText('Professor aprovação', { exact: true })).toBeVisible();
    await aprovacao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(aprovacao).toBeHidden();
    await excluir.click();
    await expect(exclusao.getByText('Professor exclusão', { exact: true })).toBeVisible();
    await exclusao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(exclusao).toBeHidden();
    assert.deepEqual(alteracoes, []);
    await aprovar.click();
    await aprovacao.getByRole('button', { name: 'Aprovar acesso' }).click();
    await expect(page.getByText('Professor aprovação', { exact: true })).toHaveCount(0);
    await expect(menu.getByText('2', { exact: true })).toBeVisible();
    await excluir.click();
    await exclusao.getByRole('button', { name: 'Excluir solicitação' }).click();
    await expect(page.getByText('Professor exclusão', { exact: true })).toHaveCount(0);
    await expect(menu.getByText('1', { exact: true })).toBeVisible();
    assert.deepEqual(alteracoes, [{ novoTipo: 2 }, 'excluído']);
    await page.close();
    console.log('PASS: cancelar e confirmar aprovação e exclusão, aluno legado preservado e contadores atualizados.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
