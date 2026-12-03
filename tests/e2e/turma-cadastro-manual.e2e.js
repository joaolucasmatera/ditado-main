const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium, expect } = require('playwright/test');

const { E2E_API_URL: apiUrl, E2E_BASE_URL: baseUrl } = process.env;

async function run() {
  assert.ok(apiUrl && baseUrl, 'Informe a API e o frontend ligados a um banco sintético.');
  const marca = randomUUID().slice(0, 8);
  const login = `cadastro-turma-${marca}@teste.invalid`;
  const senha = randomUUID();
  const escola = await fetch(apiUrl + '/Usuarios/cadastro-professor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nome: 'Professor sintético', login, senha, opcaoEscola: 'CriarNova',
      nomeNovaEscola: `Escola sintética ${marca}`
    })
  });
  assert.equal(escola.status, 200);

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(10000);
    await page.goto(baseUrl + '/login');
    await page.getByRole('button', { name: 'Professor', exact: true }).click();
    await page.getByPlaceholder('seu@email.com').fill(login);
    await page.getByPlaceholder('Digite sua senha').fill(senha);
    await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
    await page.waitForURL('**/professor');
    await page.goto(baseUrl + '/usuarios');
    await page.getByRole('link', { name: 'Cadastrar alunos', exact: true }).click();

    const cadastro = page.locator('.cadastro-alunos');
    const nomeAluno = cadastro.getByLabel('Nome, linha 1', { exact: true });
    await nomeAluno.fill('Aluno de teste');
    await cadastro.getByLabel('Número da chamada, linha 1').fill('1');
    const abrirTurma = cadastro.getByRole('button', { name: 'Criar nova turma', exact: true });
    const novaTurma = page.getByRole('dialog', { name: 'Criar nova turma' });
    await abrirTurma.click();
    await novaTurma.getByRole('button', { name: 'Cancelar' }).click();
    await expect(novaTurma).toBeHidden();
    await expect(nomeAluno).toHaveValue('Aluno de teste');

    await abrirTurma.click();
    const nome = novaTurma.getByLabel('Nome da Turma', { exact: true });
    await nome.fill('5º Ano A');
    await novaTurma.getByRole('combobox', { name: 'Ano', exact: true }).press('ArrowDown');
    await page.getByRole('option', { name: '5', exact: true }).click();
    await novaTurma.getByLabel('Ano Letivo', { exact: true }).fill('2026');
    const criarTurma = novaTurma.getByRole('button', { name: 'Criar turma', exact: true });
    const salvandoTurma = page.waitForResponse(r => r.url().endsWith('/Turmas') && r.request().method() === 'POST');
    await criarTurma.click();
    const respostaTurma = await salvandoTurma;
    assert.equal(respostaTurma.status(), 201);
    const turma = await respostaTurma.json();
    assert.equal(turma.serie, 5);
    assert.equal(turma.anoLetivo, 2026);
    await expect(novaTurma).toBeHidden();
    await expect(cadastro.getByText('5º Ano A', { exact: true })).toBeVisible();
    await expect(nomeAluno).toHaveValue('Aluno de teste');

    const salvandoAluno = page.waitForResponse(r => r.url().endsWith('/Usuarios/alunos-manual') && r.request().method() === 'POST');
    await cadastro.getByRole('button', { name: 'Confirmar cadastro' }).click();
    const respostaAluno = await salvandoAluno;
    assert.equal(respostaAluno.status(), 200);
    assert.equal(respostaAluno.request().postDataJSON().turmaId, turma.id);
    await expect(cadastro.getByText('Convites gerados', { exact: true })).toBeVisible();
    await cadastro.getByRole('link', { name: 'Voltar para usuários', exact: true }).click();
    await page.getByRole('link', { name: 'Cadastrar alunos', exact: true }).click();
    const seletorTurma = cadastro.getByRole('combobox', { name: 'Turma', exact: true });
    await expect(seletorTurma).toBeEnabled();
    await seletorTurma.press('ArrowDown');
    await page.getByRole('option', { name: '5º Ano A', exact: true }).click();
    await expect(cadastro.getByText('5º Ano A', { exact: true })).toBeVisible();
    console.log('PASS: criar e selecionar turma sem perder o cadastro, confirmar aluno e selecionar turma existente.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
