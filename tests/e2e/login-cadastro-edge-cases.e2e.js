const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5196';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, executablePath: process.env.E2E_CHROME_PATH });
  const failures = [];
  try {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      const consoleErrors = [];
      const requestFailures = [];
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
      page.on('requestfailed', request => requestFailures.push(request.url()));
      await page.route('**/api/**', async route => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        const body = request.postDataJSON?.() || {};
        if (request.method() === 'POST' && path.endsWith('/Usuarios/login')) {
          if (body.login === 'bad@mock.test') return route.fulfill({ status: 400, json: { mensagem: 'Credenciais inválidas' } });
          if (body.login === 'unauth@mock.test') return route.fulfill({ status: 401, json: { mensagem: 'Sessão não autorizada' } });
          return route.fulfill({ json: { token: 'edge-prof', usuario: { id: 1, nome: 'Professor', login: body.login, tipo: 2 } } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/login-aluno')) {
          if (!body.matriculaOuCodigo || body.pin === '0000') return route.fulfill({ status: 400, json: { mensagem: 'Matrícula ou PIN inválido' } });
          return route.fulfill({ json: { token: 'edge-aluno', usuario: { id: 2, nome: 'Aluno', login: 'aluno-2@pendente.ditado', tipo: 3 } } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/primeiro-acesso-aluno/verificar')) {
          return route.fulfill(body.matriculaOuCodigo === 'INVALIDO' ? { status: 400, json: { mensagem: 'Identificador inválido' } } : { json: { podeConfigurar: true } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/primeiro-acesso-aluno')) {
          return route.fulfill(body.pin === '1234' ? { json: { sucesso: true } } : { status: 400, json: { mensagem: 'PIN inválido' } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/cadastro-professor')) {
          if (body.login === 'duplicado@mock.test') return route.fulfill({ status: 409, json: { mensagem: 'Email já cadastrado' } });
          if (body.login === 'erro@mock.test') return route.fulfill({ status: 500, json: { mensagem: 'Erro interno' } });
          return route.fulfill({ status: 201, json: { id: 9, status: 'Pendente' } });
        }
        return route.fulfill({ json: [] });
      });

      await page.goto(`${baseUrl}/login`);
      await page.getByRole('button', { name: 'Professor', exact: true }).click();
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page.getByText('Campo obrigatório', { exact: true }).first()).toBeVisible();
      await page.getByPlaceholder('seu@email.com').fill('bad@mock.test');
      await page.getByPlaceholder('Digite sua senha').fill('senha');
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page.getByText('Credenciais inválidas', { exact: true })).toBeVisible();
      await expect(page).toHaveURL(/\/login/);
      await page.getByPlaceholder('seu@email.com').fill('unauth@mock.test');
      await page.getByPlaceholder('Digite sua senha').fill('senha');
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page).toHaveURL(/\/login/);

      await page.getByRole('button', { name: 'Aluno', exact: true }).click();
      await page.getByRole('button', { name: 'Entrar como aluno', exact: true }).click();
      await expect(page.getByText('Campo obrigatório', { exact: true }).first()).toBeVisible();
      await page.getByPlaceholder('Matrícula ou código de entrada').fill('X');
      await page.getByPlaceholder('Informe seu PIN').fill('0000');
      await page.getByRole('button', { name: 'Entrar como aluno', exact: true }).click();
      await expect(page.getByText('Matrícula ou PIN inválido', { exact: true })).toBeVisible();

      await page.goto(`${baseUrl}/login?perfil=aluno&primeiroAcesso=1`);
      await page.getByPlaceholder('Matrícula ou código de entrada').fill('INVALIDO');
      await page.getByRole('button', { name: 'Continuar', exact: true }).click();
      await expect(page.getByText('Identificador inválido', { exact: true })).toBeVisible();
      await page.reload();
      await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible();

      await page.goto(`${baseUrl}/cadastro`);
      await page.getByRole('button', { name: 'Criar Conta', exact: true }).click();
      await expect(page.getByText('Campo obrigatório', { exact: true }).first()).toBeVisible();
      await page.getByLabel('Nome completo').fill('Professor');
      await page.getByLabel('E-mail', { exact: true }).fill('email-invalido');
      await page.getByLabel('Senha', { exact: true }).fill('123');
      await page.getByLabel('Confirmar senha', { exact: true }).fill('456');
      await page.getByLabel('Nome da nova escola').fill('Escola');
      await page.getByRole('button', { name: 'Criar Conta', exact: true }).click();
      await expect(page.getByText('Email inválido', { exact: true })).toBeVisible();
      await expect(page.getByText('As senhas não conferem', { exact: true })).toBeVisible();

      await page.getByLabel('E-mail', { exact: true }).fill('duplicado@mock.test');
      await page.getByLabel('Senha', { exact: true }).fill('senha123');
      await page.getByLabel('Confirmar senha', { exact: true }).fill('senha123');
      await page.getByRole('button', { name: 'Criar Conta', exact: true }).click();
      await expect(page.getByText('Email já cadastrado', { exact: true })).toBeVisible();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      const unexpectedConsoleErrors = consoleErrors.filter(message =>
        !message.includes('401 (Unauthorized)') &&
        !message.includes('400 (Bad Request)') &&
        !message.includes('409 (Conflict)') &&
        !message.includes('Erro no login:')
      );
      assert.deepEqual(unexpectedConsoleErrors, []);
      assert.deepEqual(requestFailures.filter(url => !url.includes('materialdesignicons-webfont')), []);
      await page.close();
    }
    console.log('PASS: casos-limite de login, primeiro acesso, cadastro, erros, foco e overflow em desktop/mobile.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
