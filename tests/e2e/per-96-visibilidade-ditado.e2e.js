const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5298';
const mensagem = 'Ajuste os erros selecionados para a visibilidade escolhida.';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', executablePath: process.env.E2E_CHROME_PATH });
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 7, nome: 'Professor', tipo: 'Professor' }));
    });
    const erros = [
      { id: 1, nome: 'Erro público', nivelVisibilidade: 'PublicoGeral', ativo: true },
      { id: 2, nome: 'Erro institucional', nivelVisibilidade: 'Instituicao', ativo: true }
    ];
    const envios = [];
    await page.route('**/api/**', route => {
      const req = route.request();
      const path = new URL(req.url()).pathname.toLowerCase();
      if (path.endsWith('/ditados/31/visualizar')) {
        return route.fulfill({ json: { titulo: 'Ditado de teste', textoComMarcacoes: 'Um [teste].',
          audioBase64: 'SUQz', errosCatalogo: erros } });
      }
      if (path.endsWith('/ditados/31') && req.method() === 'PUT') {
        const payload = req.postDataJSON();
        envios.push(payload);
        return payload.visibilidade.nivel === 1
          ? route.fulfill({ status: 400, json: { mensagem } })
          : route.fulfill({ json: { id: 31, nivelVisibilidade: 'Turmas' } });
      }
      if (path.endsWith('/usuarios/contexto-escolar')) return route.fulfill({ json: [{ escolaId: 9, nome: 'Escola A' }] });
      if (path.endsWith('/erroscatalogo')) return route.fulfill({ json: erros });
      if (path.endsWith('/turmas')) return route.fulfill({ json: [{ id: 10, nome: 'Turma A' }, { id: 11, nome: 'Turma B' }] });
      return route.fulfill({ json: [] });
    });
    await page.goto(baseUrl + '/cadastro-ditado');
    await expect(page.getByRole('combobox', { name: 'Visibilidade do ditado' })).toBeVisible();
    await expect(page.getByText('Salvar sem publicar', { exact: true })).toBeVisible();
    await page.goto(baseUrl + '/cadastro-ditado/31');
    const visibilidade = page.getByRole('combobox', { name: 'Nova visibilidade' });
    await visibilidade.press('ArrowDown');
    await page.getByRole('option', { name: 'Público geral', exact: true }).click();
    const salvar = page.getByRole('button', { name: 'Salvar Ditado' });
    await salvar.click();
    await expect(page.getByText(mensagem, { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/cadastro-ditado\/31$/);
    assert.deepEqual(envios[0].visibilidade, { nivel: 1, escolaId: null, turmaIds: [] });

    await visibilidade.press('ArrowDown');
    await page.getByRole('option', { name: 'Turmas', exact: true }).click();
    await expect(page.getByText('Escola A', { exact: true })).toBeVisible();
    const turmas = page.getByRole('combobox', { name: 'Turmas da publicação' });
    await turmas.press('ArrowDown');
    await page.getByRole('option', { name: 'Turma A', exact: true }).click();
    await page.getByRole('option', { name: 'Turma B', exact: true }).click();
    await turmas.press('Escape');
    await salvar.click();
    await expect(page).toHaveURL(/\/ditados$/);
    assert.deepEqual(envios[1].visibilidade, { nivel: 3, escolaId: 9, turmaIds: [10, 11] });
    console.log('PASS: rascunho, aviso de seleção incompatível e salvamento para duas turmas.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
