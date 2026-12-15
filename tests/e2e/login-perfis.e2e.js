const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5196';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, executablePath: process.env.E2E_CHROME_PATH });
  try {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      await page.route('**/api/**', async route => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        if (request.method() === 'POST' && path.endsWith('/Usuarios/login')) {
          return route.fulfill({ json: { token: 'mock-professor-token', usuario: { id: 10, nome: 'Professor mock', login: 'professor@mock.test', tipo: 2 } } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/login-aluno')) {
          return route.fulfill({ json: { token: 'mock-aluno-token', usuario: { id: 11, nome: 'Aluno mock', login: 'aluno-11@pendente.ditado', tipo: 3 } } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/primeiro-acesso-aluno/verificar')) {
          return route.fulfill({ json: { podeConfigurar: true } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/primeiro-acesso-aluno')) {
          return route.fulfill({ json: { sucesso: true } });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/cadastro-professor')) {
          return route.fulfill({ status: 201, json: { id: 99, status: 'Pendente' } });
        }
        if (request.method() === 'GET' && path.endsWith('/Usuarios/solicitacoes-pendentes')) {
          return route.fulfill({ json: [{ id: 99, nome: 'Professor sintético', escolaId: 7, status: 'Pendente' }] });
        }
        if (request.method() === 'POST' && path.endsWith('/Usuarios/solicitacoes/99/aprovar')) {
          return route.fulfill({ status: 204, body: '' });
        }
        return route.fulfill({ json: [] });
      });
      await page.goto(baseUrl + '/login');
      await expect(page.getByRole('heading', { name: 'Entrar no Ditado' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Professor', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Aluno', exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('seu@email.com')).toHaveCount(0);

      const ajudaLogin = page.getByRole('button', { name: 'Ajuda para entrar ou criar conta' });
      await ajudaLogin.click();
      const guiaLogin = page.getByRole('dialog', { name: 'Ajuda para acessar o Ditado' });
      await guiaLogin.getByText('Criar uma conta de professor', { exact: true }).click();
      await expect(guiaLogin.getByText(/Peça ao administrador da escola/)).toBeVisible();
      await guiaLogin.getByText('Primeiro acesso do aluno', { exact: true }).click();
      await expect(guiaLogin.getByText(/crie seu PIN/)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(ajudaLogin).toBeFocused();

      const professor = page.getByRole('button', { name: 'Professor', exact: true });
      const aluno = page.getByRole('button', { name: 'Aluno', exact: true });
      await professor.click();
      await expect(professor).toHaveClass(/v-btn--variant-flat/);
      await expect(aluno).toHaveClass(/v-btn--variant-outlined/);
      await expect(page.getByText('Entrando como professor', { exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('seu@email.com')).toBeFocused();
      await expect(page.getByRole('button', { name: 'Entrar como professor', exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Cadastre-se', exact: true })).toHaveAttribute('href', '/cadastro');
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByText('Campo obrigatório', { exact: true }).first()).toBeVisible();
      await page.getByPlaceholder('seu@email.com').fill('professor@mock.test');
      await page.getByPlaceholder('Digite sua senha').fill('senha-mock');
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page).toHaveURL(/\/professor$/);
      const guiaInterno = page.getByRole('dialog', { name: 'Guia do Ditado' });
      await expect(guiaInterno).toBeVisible();
      await expect(guiaInterno.getByText('Cadastrar alunos e entregar o código de entrada')).toBeVisible();
      await guiaInterno.getByRole('button', { name: 'Fechar ajuda' }).click();
      await page.reload();
      const ajudaInterna = page.getByRole('button', { name: 'Ajuda', exact: true });
      await expect(ajudaInterna).toBeVisible();
      await expect(guiaInterno).not.toBeVisible();
      await ajudaInterna.click();
      await expect(guiaInterno.getByText('Navegar nos relatórios')).toBeVisible();
      await guiaInterno.getByRole('button', { name: 'Fechar ajuda' }).click();
      await page.evaluate(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
      });
      await page.goto(baseUrl + '/login');
      await professor.click();
      await page.getByPlaceholder('seu@email.com').fill('professor@mock.test');
      await page.getByPlaceholder('Digite sua senha').fill('senha-mock');
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page).toHaveURL(/\/professor$/);
      await expect(ajudaInterna).toBeVisible();
      await expect(guiaInterno).not.toBeVisible();
      await page.evaluate(() => localStorage.clear());
      await page.goto(baseUrl + '/login');

      await aluno.click();
      await expect(aluno).toHaveClass(/v-btn--variant-flat/);
      await expect(professor).toHaveClass(/v-btn--variant-outlined/);
      await expect(page.getByText('Entrando como aluno', { exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('Matrícula ou código de entrada')).toBeFocused();
      await expect(page.getByPlaceholder('seu@email.com')).toHaveCount(0);
      await expect(page.getByText('Campo obrigatório', { exact: true })).toHaveCount(0);
      await expect(page.getByPlaceholder('Informe seu PIN')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Entrar como aluno', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Entrar como aluno', exact: true }).click();
      await expect(page.getByText('Campo obrigatório', { exact: true }).first()).toBeVisible();
      await professor.click();
      await expect(page.getByText('Campo obrigatório', { exact: true })).toHaveCount(0);
      await aluno.click();
      await expect(page.getByText('Campo obrigatório', { exact: true })).toHaveCount(0);
      const cadastroAluno = page.getByRole('link', { name: 'Cadastre-se', exact: true });
      await expect(cadastroAluno).toHaveAttribute('href', '/login?perfil=aluno&primeiroAcesso=1');
      await cadastroAluno.click();
      await expect(page).toHaveURL(/\/login\?perfil=aluno&primeiroAcesso=1$/);
      await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('Matrícula ou código de entrada')).toBeFocused();
      await expect(page.getByRole('link', { name: 'Cadastre-se', exact: true })).toHaveCount(0);
      await page.goto(baseUrl + '/login');
      await aluno.click();
      await page.getByPlaceholder('Matrícula ou código de entrada').fill('E1-T1-N001');
      await page.getByPlaceholder('Informe seu PIN').fill('1234');
      await page.getByRole('button', { name: 'Entrar como aluno', exact: true }).click();
      await expect(page).toHaveURL(/\/aluno$/);
      await expect(guiaInterno.getByText('Fazer um ditado')).toBeVisible();
      await expect(guiaInterno.getByText('Navegar nos relatórios')).toHaveCount(0);

      // Cadastro e aprovação sintéticos: o produto exige aprovador autorizado
      // (administrador da escola), então o E2E valida o contrato com fixtures.
      await page.evaluate(() => localStorage.clear());
      await page.goto(baseUrl + '/cadastro');
      await page.getByLabel('Nome completo').fill('Professor sintético');
      await page.getByLabel('E-mail').fill('professor-sintetico@mock.test');
      await page.getByLabel('Senha', { exact: true }).fill('senha-mock');
      await page.getByLabel('Confirmar senha', { exact: true }).fill('senha-mock');
      await page.getByLabel('Nome da nova escola').fill('Escola sintética');
      const cadastroResponse = page.waitForResponse(response => response.url().endsWith('/Usuarios/cadastro-professor'));
      await page.getByRole('button', { name: 'Criar Conta', exact: true }).click();
      expect((await cadastroResponse).status()).toBe(201);
      await expect(page.getByRole('heading', { name: 'Solicitação enviada com sucesso!' })).toBeVisible();
      await expect(page.getByText('Para acessar o Ditado, peça ao administrador da escola ou ao professor que criou a escola para aprovar seu cadastro na página de usuários. Aguarde a aprovação antes de tentar acessar o sistema.')).toBeVisible();
      const pendencias = await page.evaluate(async () => {
        const response = await fetch('/api/Usuarios/solicitacoes-pendentes');
        return { status: response.status, body: await response.json() };
      });
      assert.equal(pendencias.status, 200);
      assert.equal(pendencias.body[0].status, 'Pendente');
      const aprovacao = await page.evaluate(async () => {
        const response = await fetch('/api/Usuarios/solicitacoes/99/aprovar', { method: 'POST' });
        return response.status;
      });
      assert.equal(aprovacao, 204);
      await page.evaluate(() => localStorage.clear());
      await page.goto(baseUrl + '/login?perfil=aluno&primeiroAcesso=1');
      await page.getByPlaceholder('Matrícula ou código de entrada').fill('E1-T1-N001');
      await page.getByRole('button', { name: 'Continuar', exact: true }).click();
      await expect(page.getByText('Identificador confirmado.', { exact: false })).toBeVisible();
      await page.getByPlaceholder('Crie seu PIN (mínimo 4 caracteres)').fill('1234');
      await page.getByRole('button', { name: 'Criar PIN', exact: true }).click();
      await expect(page).toHaveURL(/\/aluno$/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      await page.close();
    }
    console.log('PASS: login por perfil, cadastro, foco e guias de ajuda em desktop e celular.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
