const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { join } = require('node:path');
const { chromium, expect } = require('playwright/test');

const { E2E_API_URL: apiUrl, E2E_BASE_URL: baseUrl, E2E_CHROME_PATH, E2E_LISTAS_WORD: listasWord } = process.env;

async function api(method, route, status, data, token) {
  const response = await fetch(apiUrl + route, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  assert.equal(response.status, status, method + ' ' + route);
  return response.json();
}

async function run() {
  assert.ok(apiUrl && baseUrl, 'Use API e frontend de teste com dados sintéticos.');
  const login = `per67-${randomUUID()}@teste.invalid`;
  const senha = randomUUID();
  const professor = await api('POST', '/Usuarios/cadastro-professor', 200, {
    nome: 'Professor sintético', login, senha, opcaoEscola: 'CriarNova', nomeNovaEscola: 'Escola de teste PER-67'
  });
  const { token } = await api('POST', '/Usuarios/login', 200, { login, senha });
  const [{ escolaId }] = await api('GET', '/Usuarios/contexto-escolar', 200, undefined, token);

  const browser = await chromium.launch({ channel: 'chrome', headless: true, executablePath: E2E_CHROME_PATH });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);
    const pedidos = [];
    page.on('request', request => {
      if (request.method() === 'POST' && request.url().endsWith('/Usuarios/alunos-manual'))
        pedidos.push(request.postDataJSON());
    });
    await page.goto(baseUrl + '/login');
    await page.getByRole('button', { name: 'Professor', exact: true }).click();
    await page.getByPlaceholder('seu@email.com').fill(login);
    await page.getByPlaceholder('Digite sua senha').fill(senha);
    await page.getByRole('button', { name: 'Entrar como professor' }).click();
    await page.waitForURL('**/professor');
    await page.goto(baseUrl + '/usuarios');
    const abrir = page.getByRole('link', { name: 'Cadastrar alunos', exact: true });
    await abrir.click();
    await expect(page).toHaveURL(baseUrl + '/usuarios/cadastrar-alunos');
    const cadastro = page.locator('.cadastro-alunos');
    await expect(page.getByRole('banner').getByRole('heading', { level: 1, name: 'Cadastrar alunos', exact: true })).toBeVisible();
    await expect(cadastro.getByRole('heading', { name: 'Cadastrar alunos', exact: true })).toHaveCount(0);
    await expect(cadastro.getByText('Você também pode importar a lista de chamada da turma para criar várias contas de alunos de uma vez só.')).toBeVisible();
    await expect(cadastro.getByText('Use um arquivo CSV, XLS, XLSX, DOC ou DOCX.', { exact: true })).toBeVisible();
    await expect(cadastro.locator('input[type=file]')).toHaveAttribute('accept', '.csv,.xls,.xlsx,.doc,.docx');
    const turmaSelect = cadastro.getByRole('combobox', { name: 'Turma' });
    const confirmar = cadastro.getByRole('button', { name: 'Confirmar cadastro' });
    await expect(turmaSelect).toBeEnabled();
    await turmaSelect.press('ArrowDown');
    await expect(page.getByText('Nenhuma turma ativa disponível', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await confirmar.click();
    await expect(cadastro.getByText('Selecione uma turma para cadastrar os alunos.')).toBeVisible();
    assert.equal(pedidos.length, 0);
    await cadastro.getByRole('link', { name: 'Voltar para usuários', exact: true }).click();
    await expect(page).toHaveURL(baseUrl + '/usuarios');

    const turma = await api('POST', '/Turmas', 201, {
      nome: 'Turma de teste PER-67', serie: 3, anoLetivo: 2026, escolaId, professorResponsavelId: professor.id
    }, token);
    const recusa = await api('POST', '/Usuarios/alunos-manual', 400, {
      nome: '10', numeroChamada: 1, matricula: '12345', turmaId: turma.id
    }, token);
    assert.ok(Object.keys(recusa.errors ?? {}).some(campo => campo.toLowerCase() === 'nome'),
      'A API deve indicar que o nome de dois caracteres é inválido.');
    await abrir.click();
    await expect(turmaSelect).toBeEnabled();
    await turmaSelect.press('ArrowDown');
    await page.getByRole('option', { name: turma.nome, exact: true }).click();
    await confirmar.click();
    await expect(cadastro.getByText('Informe o nome na linha 1.')).toBeVisible();
    await cadastro.getByRole('button', { name: 'Adicionar aluno' }).click();
    const nomePrimeiro = cadastro.getByLabel('Nome, linha 1', { exact: true });
    const matriculaPrimeiro = cadastro.getByLabel('Matrícula, linha 1', { exact: true });
    await cadastro.getByLabel('Nome, linha 2', { exact: true }).fill('Segundo aluno de teste');
    const primeira = cadastro.getByLabel('Número da chamada, linha 1', { exact: true });
    const segunda = cadastro.getByLabel('Número da chamada, linha 2', { exact: true });
    await primeira.fill('001');
    await segunda.fill('999');
    await nomePrimeiro.fill(' 10 ');
    await confirmar.click();
    await expect(cadastro.getByText('O nome na linha 1 deve ter de 3 a 200 caracteres.')).toBeVisible();
    assert.equal(pedidos.length, 0);
    await nomePrimeiro.fill('Primeiro aluno de teste');
    await matriculaPrimeiro.fill('1'.repeat(21));
    await confirmar.click();
    await expect(cadastro.getByText('A matrícula na linha 1 deve ter até 20 caracteres.')).toBeVisible();
    assert.equal(pedidos.length, 0);
    await matriculaPrimeiro.fill('');
    for (const invalido of ['', 'teste', '0', '2.5', '1000', '1e2']) {
      await segunda.fill(invalido);
      await confirmar.click();
      await expect(cadastro.getByText('Informe um número da chamada inteiro de 1 a 999 na linha 2.')).toBeVisible();
      assert.equal(pedidos.length, 0);
    }
    await segunda.fill('999');
    await confirmar.click();
    await expect(cadastro.getByText('Convites gerados', { exact: true })).toBeVisible();
    await expect(cadastro.getByText(`E${escolaId}-T${turma.id}-N001`, { exact: false })).toBeVisible();
    await expect(cadastro.getByText(`E${escolaId}-T${turma.id}-N999`, { exact: false })).toBeVisible();
    assert.deepEqual(pedidos.map(p => [p.numeroChamada, p.turmaId, p.matricula]), [[1, turma.id, ''], [999, turma.id, '']]);

    const arquivo = cadastro.locator('input[type=file]');
    const csv = (texto) => arquivo.setInputFiles({ name: 'chamada.csv', mimeType: 'text/csv', buffer: Buffer.from(texto) });
    await csv([
      'numero_chamada,matricula,nome',
      '07,00042,Ana de teste',
      '08,00043,Bruno de teste',
      '09,M-44,Carla de teste',
      '2.5,00045,Daniel de teste',
      'texto,00046,',
      ',00047,Fabio de teste',
      '1000,00048,Gael de teste',
      ',00049,Hugo de teste',
    ].join('\n'));
    const pendentes = cadastro.getByRole('region', { name: 'Pendentes para revisão (5)' });
    const adicionados = cadastro.getByRole('region', { name: /Alunos adicionados/ });
    await expect(pendentes.getByRole('columnheader')).toHaveText(['Chamada', 'Nome', 'Matrícula', 'Ações']);
    await expect(adicionados.getByRole('columnheader')).toHaveText(['Chamada', 'Nome', 'Matrícula', 'Ações']);
    await expect(adicionados.getByLabel('Número da chamada, linha 1')).toHaveValue('7');
    await expect(adicionados.getByLabel('Nome, linha 1', { exact: true })).toHaveValue('Ana de teste');
    await expect(adicionados.getByLabel('Matrícula, linha 1', { exact: true })).toHaveValue('00042');

    const listaPendentes = cadastro.getByRole('region', { name: /Pendentes para revisão/ });
    expect(await adicionados.evaluate(elemento =>
      Boolean(elemento.compareDocumentPosition(document.getElementById('titulo-pendencias-alunos')) &
        Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    for (const largura of [390, 1280]) {
      await page.setViewportSize({ width: largura, height: 850 });
      for (const lista of [listaPendentes, adicionados]) {
        await expect(lista).toBeVisible();
        await expect.poll(() => lista.evaluate(elemento => getComputedStyle(elemento).overflowY === 'auto' &&
          elemento.clientWidth >= 270 && elemento.scrollWidth <= elemento.clientWidth)).toBe(true);
        if (largura === 390 && lista === listaPendentes)
          expect(await lista.evaluate(elemento => elemento.scrollHeight > elemento.clientHeight)).toBe(true);
      }
      expect(await cadastro.evaluate(elemento => elemento.scrollWidth <= elemento.clientWidth)).toBe(true);
      if (largura === 1280)
        expect(await listaPendentes.evaluate(elemento =>
          elemento.clientHeight >= elemento.querySelector('thead').offsetHeight +
            3 * elemento.querySelector('tbody tr').offsetHeight)).toBe(true);
    }

    const chamadaPendente = linha => listaPendentes.getByLabel(`Chamada, linha ${linha} do arquivo`, { exact: true });
    await expect(listaPendentes.getByLabel('Matrícula, linha 5 do arquivo')).toHaveValue('00045');
    const nomeAdicionado = linha => adicionados.getByLabel('Nome, linha ' + linha, { exact: true });
    const matriculaAdicionada = linha => adicionados.getByLabel('Matrícula, linha ' + linha, { exact: true });
    await nomeAdicionado(1).press('ArrowDown');
    await expect(nomeAdicionado(2)).toBeFocused();
    await nomeAdicionado(2).press('Home');
    await nomeAdicionado(2).press('ArrowRight');
    await expect(nomeAdicionado(2)).toBeFocused();
    assert.equal(await nomeAdicionado(2).evaluate(campo => campo.selectionStart), 1);
    await nomeAdicionado(2).press('Control+ArrowRight');
    await expect(nomeAdicionado(2)).toBeFocused();
    assert.ok(await nomeAdicionado(2).evaluate(campo => campo.selectionStart > 1));
    await nomeAdicionado(2).press('End');
    await nomeAdicionado(2).press('ArrowRight');
    await expect(matriculaAdicionada(2)).toBeFocused();
    assert.equal(await matriculaAdicionada(2).evaluate(campo => campo.selectionStart), 0);
    await matriculaAdicionada(2).press('ArrowLeft');
    await expect(nomeAdicionado(2)).toBeFocused();
    assert.ok(await nomeAdicionado(2).evaluate(campo => campo.selectionStart === campo.value.length));
    await nomeAdicionado(2).press('ArrowLeft');
    await expect(nomeAdicionado(2)).toBeFocused();
    await nomeAdicionado(2).press('End');
    await nomeAdicionado(2).press('Control+ArrowRight');
    await expect(matriculaAdicionada(2)).toBeFocused();
    await matriculaAdicionada(2).press('ArrowUp');
    await expect(matriculaAdicionada(1)).toBeFocused();
    await chamadaPendente(5).press('ArrowDown');
    await expect(chamadaPendente(6)).toBeFocused();
    await chamadaPendente(6).press('Control+ArrowRight');
    const nomePendente = listaPendentes.getByLabel('Nome, linha 6 do arquivo', { exact: true });
    await expect(nomePendente).toBeFocused();
    await nomePendente.press('Control+ArrowLeft');
    await expect(chamadaPendente(6)).toBeFocused();
    await chamadaPendente(6).press('ArrowUp');
    await expect(chamadaPendente(5)).toBeFocused();
    await expect(chamadaPendente(5)).toHaveValue('');
    await expect(chamadaPendente(5)).toHaveAttribute('aria-invalid', 'true');
    await expect(chamadaPendente(5)).toHaveAccessibleDescription('Informe um número inteiro de 1 a 999.');
    await expect(listaPendentes.getByLabel('Matrícula, linha 5 do arquivo')).toHaveAttribute('aria-invalid', 'false');
    await chamadaPendente(5).fill('12.5');
    await chamadaPendente(5).press('Enter');
    await expect(cadastro.getByRole('status').filter({ hasText: 'Informe um número da chamada inteiro de 1 a 999 na linha 5.' })).toHaveCount(1);
    await expect(chamadaPendente(5)).toBeFocused();
    assert.equal(pedidos.length, 2);
    for (const [linha, chamada] of [[5, '12'], [6, '13'], [7, '14']]) {
      await expect(chamadaPendente(linha)).toBeFocused();
      await chamadaPendente(linha).fill(chamada);
      await expect(chamadaPendente(linha)).toHaveAttribute('aria-invalid', 'false');
      await chamadaPendente(linha).press('Enter');
      if (linha === 6) {
        const nome = listaPendentes.getByLabel('Nome, linha 6 do arquivo', { exact: true });
        await expect(nome).toBeFocused();
        await expect(nome).toHaveValue('');
        await expect(nome).toHaveAttribute('aria-invalid', 'true');
        await nome.fill('Elisa de teste');
        await expect(nome).toHaveAttribute('aria-invalid', 'false');
        await nome.press('Enter');
      }
      await expect(chamadaPendente(linha)).toHaveCount(0);
      await expect(chamadaPendente(linha + 1)).toBeFocused();
    }
    await chamadaPendente(8).fill('15');
    await listaPendentes.getByRole('row').filter({ has: page.getByLabel('Chamada, linha 8 do arquivo', { exact: true }) })
      .getByRole('button', { name: 'Adicionar', exact: true }).click();
    await expect(chamadaPendente(9)).toBeFocused();
    await listaPendentes.getByRole('button', { name: 'Excluir pendência da linha 9' }).click();
    await expect(cadastro.getByText('Nenhuma linha pendente.')).toBeVisible();
    await expect(adicionados.getByLabel('Matrícula, linha 4', { exact: true })).toHaveValue('00045');
    await adicionados.getByRole('button', { name: 'Excluir aluno da linha 2' }).click();
    await expect(adicionados.getByLabel('Nome, linha 2', { exact: true })).toHaveValue('Carla de teste');
    await confirmar.click();
    await expect(cadastro.getByText(`E${escolaId}-T${turma.id}-N015`, { exact: false })).toBeVisible();
    await expect(cadastro.getByText(/12 — Daniel de teste — Matrícula: 00045/)).toBeVisible();
    assert.deepEqual(pedidos.slice(2).map(p => [p.numeroChamada, p.nome, p.matricula]), [
      [7, 'Ana de teste', '00042'], [9, 'Carla de teste', 'M-44'], [12, 'Daniel de teste', '00045'],
      [13, 'Elisa de teste', '00046'], [14, 'Fabio de teste', '00047'], [15, 'Gael de teste', '00048']
    ]);

    await csv('numero_chamada,matricula,nome\n20,00060,Aluno descartado\n0,00061,Pendência descartada\n');
    await expect(adicionados.getByLabel('Nome, linha 1', { exact: true })).toHaveValue('Aluno descartado');
    const limpar = cadastro.getByRole('button', { name: 'Limpar tudo em Alunos adicionados', exact: true });
    const limparPendentes = cadastro.getByRole('button', { name: 'Limpar tudo em Pendentes para revisão', exact: true });
    const confirmacaoLimpar = page.getByRole('dialog', { name: 'Limpar alunos adicionados' });
    const confirmarLimpezaPendentes = page.getByRole('dialog', { name: 'Limpar pendentes para revisão' });
    await limpar.click();
    await confirmacaoLimpar.getByRole('button', { name: 'Cancelar' }).click();
    await expect(adicionados).toBeVisible();
    await expect(listaPendentes).toBeVisible();
    await limpar.click();
    await confirmacaoLimpar.getByRole('button', { name: 'Limpar tudo', exact: true }).click();
    await expect(cadastro.getByText('Nenhum aluno adicionado.')).toBeVisible();
    await expect(listaPendentes).toBeVisible();
      await cadastro.getByRole('button', { name: 'Adicionar aluno' }).click();
    await nomeAdicionado(1).fill('Aluno preservado');
    await limparPendentes.click();
    await confirmarLimpezaPendentes.getByRole('button', { name: 'Limpar tudo', exact: true }).click();
    await expect(listaPendentes).toHaveCount(0);
    await expect(nomeAdicionado(1)).toHaveValue('Aluno preservado');
    await adicionados.getByRole('button', { name: 'Excluir aluno da linha 1' }).click();
    await expect(cadastro.getByText(`E${escolaId}-T${turma.id}-N015`, { exact: false })).toBeVisible();
    assert.equal(pedidos.length, 8);

    if (listasWord) {
      for (const extensao of ['doc', 'docx']) {
        await arquivo.setInputFiles(join(listasWord, 'chamada.' + extensao));
        await expect(cadastro.getByText('chamada.' + extensao, { exact: true })).toBeVisible();
        await expect(adicionados.getByLabel('Nome, linha 1', { exact: true })).toHaveValue('Ana de Teste');
        await expect(adicionados.getByLabel('Matrícula, linha 1', { exact: true })).toHaveValue('00042');
        await expect(adicionados.getByLabel('Nome, linha 2', { exact: true })).toHaveValue('João de Teste');
        await expect(chamadaPendente(4)).toHaveAttribute('aria-invalid', 'true');
        await expect(listaPendentes.getByLabel('Nome, linha 4 do arquivo', { exact: true })).toHaveValue('');
        await limpar.click();
        await confirmacaoLimpar.getByRole('button', { name: 'Limpar tudo', exact: true }).click();
        await expect(listaPendentes).toBeVisible();
        await limparPendentes.click();
        await confirmarLimpezaPendentes.getByRole('button', { name: 'Limpar tudo', exact: true }).click();
        await expect(listaPendentes).toHaveCount(0);
      }
      console.log('PASS: DOC e DOCX com duas linhas válidas e campos vazios para revisão.');
      assert.equal(pedidos.length, 8);
    }

    let recusarUltimo = true;
    await page.route('**/Usuarios/alunos-manual', route => route.request().method() === 'POST' &&
      route.request().postDataJSON().numeroChamada === 22 && recusarUltimo
      ? route.fulfill({ status: 400, json: { errors: { Nome: ['Erro de validação retornado pela API.'] } } })
      : route.continue());
    for (const [linha, numeroChamada, nome] of [[1, 21, 'Aluno confirmado'], [2, 22, 'Aluno com erro de API']]) {
      await cadastro.getByRole('button', { name: 'Adicionar aluno' }).click();
      await cadastro.getByLabel(`Nome, linha ${linha}`, { exact: true }).fill(nome);
      await cadastro.getByLabel(`Número da chamada, linha ${linha}`, { exact: true }).fill(String(numeroChamada));
    }
    await confirmar.click();
    await expect(cadastro.getByText('Erro de validação retornado pela API.')).toBeVisible();
    await expect(cadastro.getByText('Alguns cadastros ficaram pendentes, favor revisar dados.')).toBeVisible();
    await expect(cadastro.getByText(`E${escolaId}-T${turma.id}-N021`, { exact: false })).toBeVisible();
    await expect(cadastro.getByLabel('Nome, linha 1', { exact: true })).toHaveValue('Aluno com erro de API');
    await expect(cadastro.getByLabel('Nome, linha 2', { exact: true })).toHaveCount(0);
    recusarUltimo = false;
    await confirmar.click();
    await expect(cadastro.getByText(`E${escolaId}-T${turma.id}-N022`, { exact: false })).toBeVisible();
    assert.deepEqual(pedidos.slice(8).map(p => p.numeroChamada), [21, 22, 22]);
    console.log('PASS: cadastro manual, CSV com matrícula, setas, Enter e foco, rolagem, exclusões, limpeza independente e reenvio após erro.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
