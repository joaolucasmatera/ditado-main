const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5298';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', executablePath: process.env.E2E_CHROME_PATH });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.route('**/api/**', route => {
        const request = route.request();
        const path = new URL(request.url()).pathname.toLowerCase();
        if (path.endsWith('/usuarios/login')) {
          const { login, senha } = request.postDataJSON();
          return senha === 'senha-valida'
            ? route.fulfill({ json: { token: 'sessao-sintetica', usuario: { id: 1, nome: 'Professor', login, tipo: 2 } } })
            : route.fulfill({ status: 401, json: { mensagem: 'Login ou senha inválidos.' } });
        }
        if (path.endsWith('/usuarios/login-aluno')) {
          return route.fulfill({ status: 401, json: { mensagem: 'Matrícula ou código de cadastro, ou PIN, inválido.' } });
        }
        if (path.endsWith('/api/usuarios') && request.method() === 'GET') {
          return route.fulfill({ status: 401, json: { mensagem: 'Sessão expirada' } });
        }
        return route.fulfill({ json: [] });
      });

      await page.goto(baseUrl + '/login');
      await page.getByRole('button', { name: 'Professor', exact: true }).click();
      const email = page.getByPlaceholder('seu@email.com');
      const senha = page.getByPlaceholder('Digite sua senha');
      const entrarProfessor = page.getByRole('button', { name: 'Entrar como professor' });
      await email.fill('professor@mock.test');
      await senha.fill('senha-incorreta');
      await entrarProfessor.click();
      await expect(page.getByRole('alert').filter({ hasText: 'E-mail ou senha incorretos.' })).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
      await expect(email).toHaveValue('professor@mock.test');
      await expect(senha).toHaveValue('senha-incorreta');

      await page.getByRole('button', { name: 'Aluno', exact: true }).click();
      const matricula = page.getByPlaceholder('Matrícula ou código de entrada');
      const pin = page.getByPlaceholder('Informe seu PIN');
      await matricula.fill('E1-T1-N001');
      await pin.fill('0000');
      await page.getByRole('button', { name: 'Entrar como aluno' }).click();
      await expect(page.getByRole('alert').filter({ hasText: 'ou PIN, inválido.' })).toBeVisible();
      await expect(matricula).toHaveValue('E1-T1-N001');
      await expect(pin).toHaveValue('0000');
      await expect(page).toHaveURL(baseUrl + '/login?perfil=aluno');

      await page.getByRole('button', { name: 'Professor', exact: true }).click();
      await email.fill('professor@mock.test');
      await senha.fill('senha-valida');
      await entrarProfessor.click();
      await expect(page).toHaveURL(/\/professor$/);
      await page.goto(baseUrl + '/usuarios');
      await expect(page).toHaveURL(/\/login$/);
      await expect.poll(() => page.evaluate(() => localStorage.getItem('token'))).toBeNull();
      await page.close();
      console.log(`PASS ${width}px: credenciais inválidas preservam os campos, nova tentativa funciona e sessão expirada volta ao login.`);
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
