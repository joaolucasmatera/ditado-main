const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5196';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, executablePath: process.env.E2E_CHROME_PATH });
  try {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      await page.goto(baseUrl + '/login');
      await expect(page.getByRole('heading', { name: 'Entrar no Ditado' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Professor', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Aluno', exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('seu@email.com')).toHaveCount(0);

      const professor = page.getByRole('button', { name: 'Professor', exact: true });
      const aluno = page.getByRole('button', { name: 'Aluno', exact: true });
      await professor.click();
      await expect(professor).toHaveAttribute('aria-pressed', 'true');
      await expect(aluno).toHaveAttribute('aria-pressed', 'false');
      await expect(page.getByText('Entrando como professor', { exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('seu@email.com')).toBeFocused();
      await expect(page.getByRole('button', { name: 'Entrar como professor', exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Cadastre-se', exact: true })).toHaveAttribute('href', '/cadastro');
      await page.getByRole('button', { name: 'Entrar como professor', exact: true }).click();
      await expect(page.getByText('Campo obrigatório', { exact: true }).first()).toBeVisible();

      await aluno.click();
      await expect(aluno).toHaveAttribute('aria-pressed', 'true');
      await expect(professor).toHaveAttribute('aria-pressed', 'false');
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
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      await page.close();
    }
    console.log('PASS: login começa por perfil, troca campos, foco, cadastro de aluno e responsividade.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
