const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL;

async function abrirPainel(page, payload) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/Professores/painel')) return route.fulfill({ json: payload });
    if (path.endsWith('/Professores/meus-ditados-atribuidos')) return route.fulfill({ json: [] });
    return route.fulfill({ json: [] });
  });
  await page.goto(`${baseUrl}/professor`);
  await expect(page.getByText('Painel do professor')).toBeVisible();
}

async function run() {
  assert.ok(baseUrl, 'Informe E2E_BASE_URL para o frontend de validação.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const payload = {
    periodoInicio: '2026-08-28T00:00:00Z', periodoFim: '2026-11-25T00:00:00Z',
    turmasAcompanhadas: 6, alunosAcompanhados: 126, acertoMedio: 78,
    respostasAvaliadas: 986, ditadosRealizados: 48,
    referenciaComparativa: 'Média das turmas autorizadas no período',
    evolucao: [
      { periodo: '2026-09-01T00:00:00Z', acertoMedio: 70, respostasAvaliadas: 300 },
      { periodo: '2026-10-01T00:00:00Z', acertoMedio: 78, respostasAvaliadas: 686 }
    ],
    turmas: [{ turmaId: 10, turmaNome: '5º Ano A', serie: 5, alunosAcompanhados: 20, ditadosRealizados: 8, respostasAvaliadas: 100, acertoMedio: 78 }]
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    page.on('pageerror', error => console.log('pageerror:', error.message));
    page.on('console', message => { if (message.type() === 'error') console.log('console error:', message.text()); });
    await page.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    await abrirPainel(page, payload);
    await page.getByRole('link', { name: 'Relatórios' }).click();
    await expect(page).toHaveURL(/\/relatorios$/);
    await expect(page.getByText('Painel do professor', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Turmas acompanhadas', exact: true })).toBeVisible();
    await expect(page.getByText('126', { exact: true })).toBeVisible();
    await expect(page.locator('.painel-metrica-valor').filter({ hasText: '78%' })).toBeVisible();
    await expect(page.getByText('986 respostas avaliadas', { exact: true })).toBeVisible();
    await expect(page.getByText('48', { exact: true })).toBeVisible();
    await expect(page.getByText('Evolução do acerto médio', { exact: true })).toBeVisible();
    await expect(page.getByText('Referência comparativa: Média das turmas autorizadas no período', { exact: true })).toBeVisible();
    await expect(page.getByText(/Posição na turma|Risco|Tendência/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Ver turma' }).click();
    console.log('URL após navegação da turma:', page.url());
    await expect(page).toHaveURL(/\/turmas\?turmaId=10$/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sem overflow horizontal desktop');

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await mobile.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    await abrirPainel(mobile, payload);
    await mobile.goto(`${baseUrl}/relatorios`);
    await expect(mobile.getByText('Painel do professor', { exact: true })).toBeVisible();
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sem overflow horizontal mobile');

    const vazio = { ...payload, turmasAcompanhadas: 0, alunosAcompanhados: 0, acertoMedio: null, respostasAvaliadas: 0, ditadosRealizados: 0, evolucao: [], turmas: [] };
    const empty = await browser.newPage({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await empty.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    await abrirPainel(empty, vazio);
    await expect(empty.getByText('Nenhuma turma disponível para acompanhamento.', { exact: true })).toBeVisible();
    await expect(empty.getByText('—', { exact: true })).toBeVisible();
    console.log('PASS: painel geral, evolução observada, comparação, escopo visual, navegação e estado vazio/base zero.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
