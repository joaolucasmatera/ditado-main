const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL;
const mensagemSemVinculo = 'Você não é professor dessa turma. Peça para o professor responsável incluir você nas configurações da turma.';

async function configurarMock(page, payload, { falharPrimeira = false, antesDaFalhaAoRegenerar } = {}) {
  const chamadas = new Map();
  let feedbackSalvo;
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    chamadas.set(path, (chamadas.get(path) || 0) + 1);
    if (path.endsWith('/Professores/painel/feedback')) {
      assert.equal(route.request().method(), 'POST');
      const regenerar = url.searchParams.get('regenerar');
      if (regenerar === 'true') {
        if (chamadas.get(path) === 2 && antesDaFalhaAoRegenerar) {
          await antesDaFalhaAoRegenerar;
          return route.fulfill({ status: 503, json: { mensagem: 'indisponível' } });
        }
        feedbackSalvo = { texto: 'Prepare uma revisão com três exemplos.', criadoEm: '2026-11-25T14:00:00Z', provedor: 'Free-LLM Router', modelo: 'modelo-atualizado' };
      } else {
        assert.equal(regenerar, null);
        feedbackSalvo = { texto: 'Revise os exemplos da regra em duas frases curtas.', criadoEm: '2026-11-24T13:00:00Z', provedor: 'Free-LLM Router', modelo: 'command-a-plus-05-2026' };
      }
      return route.fulfill({ json: feedbackSalvo });
    }
    if (path.endsWith('/Professores/painel')) {
      if (falharPrimeira && chamadas.get(path) === 1) return route.fulfill({ status: 503, json: { mensagem: 'indisponível' } });
      const agrupamento = url.searchParams.get('agrupamento');
      if (agrupamento === 'dia') return route.fulfill({ json: { ...payload, evolucao: [
        payload.evolucao[0], payload.evolucao[1],
        { periodo: '2026-10-07T00:00:00Z', acertoMedio: 0, respostasAvaliadas: 12 },
        { periodo: '2026-10-08T00:00:00Z', acertoMedio: 100, respostasAvaliadas: 24 }
      ] } });
      if (agrupamento === 'mes') return route.fulfill({ json: { ...payload, evolucao: [
        { periodo: '2026-09-01T00:00:00Z', acertoMedio: 75, respostasAvaliadas: 986 }
      ] } });
      if (url.searchParams.get('paginaAlunos') === '2') return route.fulfill({ json: {
        ...payload, alunos: [{ ...payload.alunos[0], alunoId: 2, nome: 'Bruno' }], temMaisAlunos: false
      } });
      return route.fulfill({ json: { ...payload, feedback: feedbackSalvo } });
    }
    if (path.endsWith('/Professores/meus-ditados-atribuidos')) {
      return route.fulfill({ json: [{
        turmaId: 10, turmaNome: '5º Ano A', ditadoId: 2, ditadoTitulo: 'Ditado de revisão',
        dataLimite: '2026-12-01T12:00:00Z', vencido: false, alunosQueFizeram: 3,
        totalAlunos: 4, percentualConclusao: 75, notaMedia: 80
      }] });
    }
    const turma = { id: 10, nome: '5º Ano A', serie: 5, totalAlunos: 4, alunos: [] };
    const turmaSemVinculo = { id: 9, nome: 'Turma sem vínculo', serie: 5, anoLetivo: 2026, alunos: [] };
    if (path.endsWith('/Turmas/9')) {
      return route.request().method() === 'PUT'
        ? route.fulfill({ status: 403, json: { mensagem: mensagemSemVinculo } })
        : route.fulfill({ json: turmaSemVinculo });
    }
    if (path.endsWith('/Turmas/10')) return route.fulfill({ json: turma });
    if (path.endsWith('/Turmas/10/ditados')) return route.fulfill({ json: [{ id: 2, titulo: 'Ditado de revisão', dataLimite: '2026-12-01T12:00:00Z' }] });
    if (path.endsWith('/Turmas')) return route.fulfill({ json: [turma, turmaSemVinculo] });
    return route.fulfill({ json: [] });
  });
  return chamadas;
}

async function abrirPainel(page, payload) {
  await configurarMock(page, payload);
  await page.goto(`${baseUrl}/relatorios`);
  await expect(page.getByRole('heading', { name: 'Relatórios', exact: true })).toBeVisible();
}

async function verificarLarguraCategorias(page) {
  const grafico = page.getByRole('region', { name: 'Gráfico de categorias' });
  await expect(grafico.locator('.categoria')).toHaveCount(2);
  await expect.poll(() => grafico.evaluate((area) => {
    const ultima = area.querySelector('.categoria:last-child').getBoundingClientRect();
    return Math.abs(area.getBoundingClientRect().right - ultima.right);
  })).toBeLessThan(1);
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
      { periodo: '2026-10-06T00:00:00Z', acertoMedio: 78, respostasAvaliadas: 500 },
      { periodo: '2026-10-13T00:00:00Z', acertoMedio: 80, respostasAvaliadas: 186 }
    ],
    alunos: [{ turmaId: 10, alunoId: 1, nome: 'Ana', turmaNome: '5º Ano A', acertoMedio: 78, ultimoDitado: '2026-11-24T12:00:00Z' }],
    temMaisAlunos: true,
    erros: [
      { nome: 'Substituição', ocorrencias: 9, respostasAvaliadas: 986 },
      { nome: 'Acentuação em palavras', ocorrencias: 1, respostasAvaliadas: 986 },
      { nome: 'Concordância verbal', ocorrencias: 2, respostasAvaliadas: 986 },
      { nome: 'Uso de s e ss', ocorrencias: 1, respostasAvaliadas: 986 }
    ],
    categorias: [
      { codigo: 'ACENTUACAO', nome: 'Acentuação', ocorrencias: 1, respostasAvaliadas: 986 },
      { codigo: 'CONCORDANCIA', nome: 'Concordância verbal', ocorrencias: 2, respostasAvaliadas: 986 }
    ],
    palavras: [{ palavra: 'necessário', erros: 6, avaliacoes: 24, percentualErros: 25 }]
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    page.on('pageerror', error => console.log('pageerror:', error.message));
    page.on('console', message => { if (message.type() === 'error') console.log('console error:', message.text()); });
    await page.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    let liberarFalha;
    const antesDaFalhaAoRegenerar = new Promise(resolve => { liberarFalha = resolve; });
    const chamadas = await configurarMock(page, payload, { antesDaFalhaAoRegenerar });
    await page.goto(`${baseUrl}/professor`);
    await expect(page.getByRole('heading', { name: 'Bem-vindo(a), Professor' })).toBeVisible();
    await expect(page.getByText('Ditados passados', { exact: true })).toBeVisible();
    const ditadoPassado = page.getByText('Ditado de revisão', { exact: false });
    await expect(ditadoPassado).toBeVisible();
    const filtro = page.getByRole('textbox', { name: 'Filtrar por ditado ou turma' });
    await filtro.fill('ditado inexistente');
    await expect(ditadoPassado).toHaveCount(0);
    await filtro.clear();
    await expect(ditadoPassado).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Relatórios', exact: true })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Evolução do acerto médio' })).toHaveCount(0);
    assert.equal(chamadas.get('/api/Professores/painel') || 0, 0, 'a página inicial não consulta estatísticas');
    await page.getByRole('link', { name: 'Relatórios', exact: true }).click();
    await expect(page).toHaveURL(/\/relatorios$/);
    await expect(page.getByRole('heading', { name: 'Relatórios', exact: true })).toBeVisible();
    await expect(page.getByText('Ditados por turma', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Turmas acompanhadas', { exact: true })).toBeVisible();
    assert.equal(chamadas.get('/api/Professores/painel'), 1, 'uma chamada do painel em Relatórios');
    assert.equal(chamadas.get('/api/Professores/meus-ditados-atribuidos'), 1, 'Relatórios não consulta ditados por turma');
    await expect(page.getByText('126', { exact: true })).toBeVisible();
    await expect(page.locator('.metricas').getByText('78%', { exact: true })).toBeVisible();
    await expect(page.getByText('986 respostas avaliadas', { exact: true })).toBeVisible();
    await expect(page.getByText('48', { exact: true })).toBeVisible();
    await expect(page.getByText('Evolução do acerto médio', { exact: true })).toBeVisible();
    const escala = page.getByRole('combobox', { name: 'Agrupar por' });
    await expect(escala).toHaveValue('semana');
    for (const [modo, coluna, total] of [['dia', 'Dia', 4], ['mes', 'Mês', 1], ['semana', 'Semana a partir de', 3]]) {
      const resposta = page.waitForResponse(r => new URL(r.url()).searchParams.get('agrupamento') === modo);
      await escala.selectOption(modo);
      await resposta;
      const grafico = page.locator('section[aria-labelledby="rel-evolucao"]');
      const detalhes = grafico.locator('details');
      await expect(detalhes).toBeVisible();
      if (!await detalhes.evaluate(item => item.open)) await detalhes.locator('summary').click();
      await expect(grafico.getByRole('columnheader', { name: coluna, exact: true })).toBeVisible();
      await expect(grafico.locator('tbody tr')).toHaveCount(total);
      await expect(grafico.locator('canvas')).toBeVisible();
      await expect(page.getByText('986 respostas avaliadas', { exact: true })).toBeVisible();
    }
    const categorias = page.locator('[aria-labelledby="rel-categorias"]');
    await expect(categorias.getByText('3 ocorrências com categoria', { exact: true })).toBeVisible();
    await verificarLarguraCategorias(page);
    await expect(categorias.locator('.categoria').filter({ hasText: 'Acentuação' })).toContainText('1 de 3');
    await categorias.getByText('Ver contagens e bases', { exact: true }).click();
    await expect(categorias.getByRole('row').filter({ hasText: 'Acentuação' })).toContainText('1 de 3');
    const erros = page.locator('[aria-labelledby="rel-erros"]');
    await expect(erros.getByText('13 erros registrados', { exact: true })).toBeVisible();
    const substituicao = erros.getByRole('listitem').filter({ hasText: 'Substituição' });
    await expect(substituicao).toContainText('9 de 13');
    await expect(substituicao.locator('progress')).toHaveAttribute('max', '13');
    const secoes = await page.locator('.layout-relatorio h2').allTextContents();
    assert.deepEqual(secoes, [
      'Evolução do acerto médio', 'Erros por categoria', 'Alunos acompanhados',
      'Erros mais frequentes', 'Palavras com mais erros', 'Feedback personalizado do professor'
    ]);
    if (process.env.E2E_RELATORIOS_PROTOTIPO) {
      const referencia = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await referencia.goto(pathToFileURL(process.env.E2E_RELATORIOS_PROTOTIPO).href + '#relatorios');
      await expect(referencia.locator('#app h1')).toHaveText('Relatórios');
      assert.deepEqual(secoes, await referencia.locator('#app .layout h2').allTextContents());
      assert.deepEqual(await page.locator('.metricas dt').allTextContents(), await referencia.locator('#app .metrics dt').allTextContents());
      await referencia.close();
    }
    await expect(page.getByText(/Posição na turma|Risco|Tendência/)).toHaveCount(0);
    await expect(page.getByRole('cell', { name: 'necessário' })).toBeVisible();
    await page.getByRole('button', { name: 'Ver mais alunos' }).click();
    await expect(page.getByRole('cell', { name: 'Bruno' })).toBeVisible();
    assert.equal(chamadas.get('/api/Professores/painel/feedback') || 0, 0);
    await page.getByRole('button', { name: 'Gerar feedback' }).click();
    await expect(page.getByText('Revise os exemplos da regra em duas frases curtas.')).toBeFocused();
    await expect(page.getByText('Feedback gerado utilizando modelo de IA command-a-plus-05-2026.')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Revise os exemplos da regra em duas frases curtas.')).toBeVisible();
    await expect(page.getByText('Feedback gerado utilizando modelo de IA command-a-plus-05-2026.')).toBeVisible();
    assert.equal(chamadas.get('/api/Professores/painel/feedback'), 1, 'reabrir o painel não gera outro feedback');
    const secaoFeedback = page.getByRole('region', { name: 'Feedback personalizado do professor' });
    const feedbackAnterior = secaoFeedback.getByText('Revise os exemplos da regra em duas frases curtas.');
    await expect(secaoFeedback.locator('time')).toHaveAttribute('datetime', '2026-11-24T13:00:00Z');
    await secaoFeedback.getByRole('button', { name: 'Gerar novamente' }).click();
    const progresso = secaoFeedback.getByRole('button', { name: 'Gerando feedback…' });
    await expect(progresso).toBeDisabled();
    await expect(feedbackAnterior).toBeVisible();
    await expect.poll(() => chamadas.get('/api/Professores/painel/feedback')).toBe(2);
    liberarFalha();
    await expect(secaoFeedback.getByRole('alert')).toBeVisible();
    await expect(feedbackAnterior).toBeVisible();
    await expect(secaoFeedback.locator('time')).toHaveAttribute('datetime', '2026-11-24T13:00:00Z');

    await secaoFeedback.getByRole('button', { name: 'Gerar novamente' }).click();
    await expect(secaoFeedback.getByText('Prepare uma revisão com três exemplos.')).toBeFocused();
    await expect(secaoFeedback.getByText(/modelo-atualizado/)).toBeVisible();
    await expect(secaoFeedback.locator('time')).toHaveAttribute('datetime', '2026-11-25T14:00:00Z');
    await expect(feedbackAnterior).toHaveCount(0);
    await page.reload();
    await expect(secaoFeedback.getByText('Prepare uma revisão com três exemplos.')).toBeVisible();
    assert.equal(chamadas.get('/api/Professores/painel/feedback'), 3);

    await page.evaluate(() => { window.print = () => { window.imprimiu = true; }; });
    await page.getByRole('button', { name: 'Exportar PDF' }).click();
    assert.ok(await page.evaluate(() => window.imprimiu));
    assert.equal(await page.locator('.relatorios details').evaluateAll(items => items.every(item => item.open)), true, 'detalhes expandidos para impressão');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sem overflow horizontal desktop');
    await page.getByRole('link', { name: '5º Ano A' }).first().click();
    await expect(page).toHaveURL(/\/turmas\?turmaId=10$/);
    await expect(page.getByRole('dialog').getByText('5º Ano A', { exact: true })).toBeVisible();

    const drill = await browser.newPage({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await drill.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    await configurarMock(drill, payload);
    await drill.goto(`${baseUrl}/turmas`);
    await expect(drill.getByRole('heading', { name: 'Turmas' })).toBeVisible();
    const linhaSemVinculo = drill.getByRole('row').filter({ hasText: 'Turma sem vínculo' });
    const aguardarAtualizacaoTurma9 = () => drill.waitForResponse(resposta =>
      new URL(resposta.url()).pathname.endsWith('/Turmas/9') && resposta.request().method() === 'PUT');

    await linhaSemVinculo.getByRole('button', { name: 'Editar turma' }).click();
    const editar = drill.getByRole('dialog').filter({ hasText: 'Editar Turma' });
    const retornoEdicao = aguardarAtualizacaoTurma9();
    await editar.getByRole('button', { name: 'Atualizar' }).click();
    assert.equal((await retornoEdicao).status(), 403);
    await expect(drill.getByText(mensagemSemVinculo, { exact: true })).toBeVisible();
    await editar.getByRole('button', { name: 'Cancelar' }).click();

    await linhaSemVinculo.getByRole('button', { name: 'Gerenciar alunos' }).click();
    await expect(drill).toHaveURL(/\/inseriraluno\/9$/);
    const retornoMatricula = aguardarAtualizacaoTurma9();
    await drill.getByRole('button', { name: 'Salvar', exact: true }).click();
    assert.equal((await retornoMatricula).status(), 403);
    await expect(drill.getByText(mensagemSemVinculo, { exact: true })).toBeVisible();
    await drill.goto(`${baseUrl}/turmas`);
    await drill.getByRole('row').filter({ hasText: '5º Ano A' })
      .getByRole('button', { name: 'Ver ditados atribuídos' }).click();
    await expect(drill.getByText('Ditados — 5º Ano A', { exact: true })).toBeVisible();
    await drill.getByText('Ditado de revisão', { exact: true }).click();
    await expect(drill).toHaveURL(/\/turmas\/10\/ditados\/2\/resultados$/);
    await drill.close();

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await mobile.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
      const arc = CanvasRenderingContext2D.prototype.arc;
      CanvasRenderingContext2D.prototype.arc = function (x, ...args) {
        if (this.canvas.closest('[aria-labelledby="rel-evolucao"]')) {
          (this.canvas.pontosX ??= []).push(x);
        }
        return arc.call(this, x, ...args);
      };
      const lineTo = CanvasRenderingContext2D.prototype.lineTo;
      CanvasRenderingContext2D.prototype.lineTo = function (x, y) {
        if (this.strokeStyle === '#127873' && this.canvas.closest('[aria-labelledby="rel-evolucao"]')) {
          (this.canvas.segmentos ??= []).push({ x, continuo: this.getLineDash().length === 0 });
        }
        return lineTo.call(this, x, y);
      };
    });
    await abrirPainel(mobile, payload);
    await verificarLarguraCategorias(mobile);
    await expect(mobile.getByRole('heading', { name: 'Alunos acompanhados' })).toBeVisible();
    const escalaMobile = mobile.getByRole('combobox', { name: 'Agrupar por' });
    const graficoMobile = mobile.locator('section[aria-labelledby="rel-evolucao"]');
    for (const [modo, total] of [['semana', 3], ['dia', 4], ['mes', 1]]) {
      await escalaMobile.selectOption(modo);
      await expect(graficoMobile.locator('tbody tr')).toHaveCount(total);
      if (total > 1) {
        await expect.poll(() => graficoMobile.locator('canvas').evaluate((canvas, n) => {
          const pontos = canvas.pontosX?.slice(-n) ?? [];
          if (pontos.length !== n) return false;
          const distancia = pontos[1] - pontos[0];
          const segmentos = canvas.segmentos?.slice(-(n - 1)) ?? [];
          return distancia >= 12 && pontos.slice(1).every((x, i) =>
            Math.abs(x - pontos[i] - distancia) < 1 && segmentos[i]?.x === x && segmentos[i].continuo);
        }, total)).toBe(true);
      }
    }
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sem overflow horizontal mobile');

    const vazio = { ...payload, turmasAcompanhadas: 0, alunosAcompanhados: 0, acertoMedio: null, respostasAvaliadas: 0, ditadosRealizados: 0, evolucao: [], alunos: [], erros: [], categorias: [], palavras: [], temMaisAlunos: false };
    const empty = await browser.newPage({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await empty.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    await abrirPainel(empty, vazio);
    await expect(empty.getByText('Nenhum aluno acompanhado no recorte.', { exact: true })).toBeVisible();
    await expect(empty.getByText('—', { exact: true })).toBeVisible();

    const retry = await browser.newPage({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await retry.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Professor de teste', tipo: 'Professor' }));
    });
    await configurarMock(retry, payload, { falharPrimeira: true });
    await retry.goto(`${baseUrl}/relatorios`);
    await expect(retry.getByText('Não foi possível carregar os relatórios.', { exact: true })).toBeVisible();
    await retry.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(retry.getByText('Evolução do acerto médio', { exact: true })).toBeVisible();
    console.log('PASS: início do professor com ditados passados e filtro; Relatórios com navegação, indicadores, mobile, estado vazio e retry.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
