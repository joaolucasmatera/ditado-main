const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL;

async function run() {
  assert.ok(baseUrl, 'Informe a URL do frontend com E2E_BASE_URL.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 850 }, serviceWorkers: 'block' });
    const origem = new URL(baseUrl).origin;
    await page.addInitScript(origem => {
      if (location.origin !== origem) return;
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Aluno de teste', tipo: 'Aluno' }));
      window.comemoracoes = 0;
      document.addEventListener('animationstart', evento => {
        if (evento.target.matches('.confete:first-child')) window.comemoracoes++;
      });
    }, origem);

    const turma = { id: 2, nome: 'Turma de teste' };
    const turmas = [{ turmaId: turma.id }];
    const feitos = { ditadoId: 3, titulo: 'Ditado entregue', turmas, status: { jaTentou: true, melhorNota: 80 } };
    const novo = { ditadoId: 4, titulo: 'Ditado a fazer', turmas, status: { jaTentou: false } };
    const escritas = [];
    let consultas = 0;
    let estadoDica = 'Aguardando';
    let nota = 60;
    let ultimaTentativa = 12;

    function resultadoFixture(tentativaId) {
      const detalhes = [{
        segmentoId: 7, respostaEsperada: 'chegaram', respostaFornecida: 'chegou', correto: false,
        estadoDica,
        errosIdentificados: ['Concordância verbal'],
        dicas: estadoDica === null ? ['Quando são várias pessoas, escreva chegaram.'] : [],
        feedbackPedagogicoErro: estadoDica === null && tentativaId !== 11 ? 'Combine o verbo com o sujeito da frase.' : null
      }, {
        segmentoId: 8, respostaEsperada: 'café', respostaFornecida: 'cafe', correto: false,
        dicas: ['A palavra café leva acento no e.']
      }, {
        segmentoId: 9, respostaEsperada: 'porta', respostaFornecida: 'pota', correto: false, dicas: []
      }, {
        segmentoId: 10, respostaEsperada: 'chave', respostaFornecida: 'x'.repeat(185), correto: false, dicas: []
      }, {
        segmentoId: 11, respostaEsperada: 'sino', respostaFornecida: 'sino', correto: true, dicas: []
      }];
      if (nota === 100) {
        for (const detalhe of detalhes) Object.assign(detalhe, {
          respostaFornecida: detalhe.respostaEsperada, correto: true, estadoDica: null, dicas: []
        });
      } else if (nota === 0) {
        Object.assign(detalhes[4], { respostaFornecida: 'sinu', correto: false });
      }
      const acertos = detalhes.filter(detalhe => detalhe.correto).length;
      if (tentativaId === 11) detalhes[0].respostaFornecida = 'chegarão';
      return { respostaDitadoId: tentativaId, ditadoId: 3, nota: tentativaId === 11 ? 80 : nota,
        totalLacunas: 5, acertos, erros: 5 - acertos, detalhes,
        feedbackPedagogicoTentativa: estadoDica === null && tentativaId !== 11 ? 'Você escreveu sino corretamente. Releia a primeira frase.' : null };
    }

    await page.route('**/api/**', async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (request.method() !== 'GET') {
        escritas.push(request.method() + ' ' + path);
        if (request.method() === 'POST' && path.endsWith('/Ditados/3/submeter')) {
          return route.fulfill({ json: resultadoFixture(++ultimaTentativa) });
        }
        return route.abort();
      }
      if (path.endsWith('/Alunos/meus-ditados')) return route.fulfill({ json: [feitos, novo] });
      if (path.endsWith('/Turmas/aluno/1')) return route.fulfill({ json: [turma] });
      if (path.endsWith('/Alunos/ditados/3/minhas-tentativas')) {
        if (++consultas === 1) return route.fulfill({ status: 503, json: {} });
        return route.fulfill({ json: [
          { tentativaId: 11, nota: 80, dataRealizacao: '2026-11-26T12:00:00Z' },
          { tentativaId: ultimaTentativa, nota, dataRealizacao: '2026-11-27T12:00:00Z' }
        ] });
      }
      const detalheTentativa = path.match(/\/Alunos\/tentativas\/(\d+)\/resultado$/);
      if (detalheTentativa) {
        return route.fulfill({ json: resultadoFixture(Number(detalheTentativa[1])) });
      }
      if (path.endsWith('/Ditados/3/realizar')) {
        return route.fulfill({ json: { titulo: feitos.titulo, segmentos: [{ segmentoId: 7, tipo: 'Lacuna' }] } });
      }
      return route.fulfill({ json: [] });
    });

    const navegacoes = [];
    page.on('request', request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navegacoes.push(request.url());
    });
    await page.goto(baseUrl + '/aluno');
    const cartao = page.locator('.ditado-card').filter({ hasText: feitos.titulo });
    const aindaNaoFez = page.locator('.ditado-card').filter({ hasText: novo.titulo });
    const resultados = cartao.getByRole('button', { name: 'Ver resultados', exact: true });
    await expect(page.locator('.estacao-destaque').getByRole('link', { name: 'Começar ditado' })).toHaveAttribute('href', '/realizar-ditado/4');
    await expect(cartao.getByRole('link', { name: 'Tentar novamente' })).toHaveAttribute('href', '/realizar-ditado/3');
    await expect(cartao.getByRole('link', { name: 'Tentar novamente' })).toHaveCSS('border-top-style', 'solid');
    await expect(aindaNaoFez.getByRole('link', { name: 'Começar ditado' })).toBeVisible();
    await expect(aindaNaoFez.getByRole('button', { name: 'Ver resultados', exact: true })).toHaveCount(0);
    const filtros = page.getByRole('group', { name: 'Filtrar ditados' });
    await filtros.getByRole('button', { name: 'Para fazer' }).click();
    await expect(filtros.getByRole('button', { name: 'Para fazer' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.ditado-card h2')).toHaveText([novo.titulo]);
    await filtros.getByRole('button', { name: 'Já fiz' }).focus();
    await page.keyboard.press('Space');
    await expect(page.locator('.ditado-card h2')).toHaveText([feitos.titulo]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await filtros.getByRole('button', { name: 'Todos' }).click();
    await expect(page.locator('.ditado-card h2')).toHaveText([feitos.titulo, novo.titulo]);
    expect(await filtros.evaluate(grupo => getComputedStyle(grupo, '::after').transitionDuration)).toBe('0s');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await resultados.click();
    await expect(cartao.getByRole('alert')).toHaveText('Não foi possível abrir o resultado. Tente novamente.');
    await expect(page).toHaveURL(baseUrl + '/aluno');

    await resultados.click();
    await expect(page).toHaveURL(baseUrl + '/resultado-aluno?tentativa=12');
    await expect(page.getByText('A dica da IA ainda está sendo preparada. Volte a este resultado mais tarde para ver a análise.')).toBeVisible();
    await expect(page.locator('.resposta-palavra').filter({ hasText: 'chegaram' })).toContainText('Erro identificado: Concordância verbal');
    const voltarNoTopo = page.getByRole('button', { name: 'Voltar', exact: true });
    await expect(voltarNoTopo).toBeInViewport();
    await voltarNoTopo.click();
    await expect(page).toHaveURL(baseUrl + '/aluno');
    estadoDica = 'EmRevisao';
    await resultados.click();
    await expect(page.getByText('Esta palavra ainda está em revisão.')).toBeVisible();
    await page.getByRole('button', { name: 'Voltar para Meus Ditados' }).click();
    estadoDica = 'Indisponivel';
    await resultados.click();
    await expect(page.getByText('Uma parte da correção não ficou pronta.')).toBeVisible();
    await page.getByRole('button', { name: 'Voltar para Meus Ditados' }).click();
    estadoDica = null;
    await resultados.click();

    const palavras = page.locator('.resposta-palavra');
    await expect(palavras).toHaveCount(5);
    await expect(page.locator('.v-toolbar-title')).toHaveText('Resultado do ditado');
    await expect(page.getByRole('heading', { level: 1, name: 'Ditado Concluído!' })).toBeVisible();
    const chegou = palavras.filter({ hasText: 'chegaram' });
    await expect(chegou).toContainText('Você escreveu');
    await expect(chegou).toContainText('chegou');
    await expect(chegou).toContainText('Resposta certa');
    await expect(chegou).toContainText('A escrita ficou diferente');
    await expect(chegou.getByText('Quando são várias pessoas, escreva chegaram.', { exact: true })).toBeVisible();
    await expect(chegou.getByText('Dica do professor', { exact: true })).toBeVisible();
    await expect(chegou.getByText('Dica da IA:', { exact: true })).toBeVisible();
    await expect(chegou).toContainText('Combine o verbo com o sujeito da frase.');
    const feedback = page.getByRole('region', { name: 'Feedback da IA sobre sua tentativa' });
    await expect(feedback.locator('p')).toHaveText(['Você escreveu sino corretamente.', 'Releia a primeira frase.']);
    const cafe = palavras.filter({ hasText: 'café' });
    await expect(cafe).toContainText('A palavra café leva acento no e.');
    await expect(cafe.locator('dd')).toHaveText(['cafe', 'café']);
    await expect(cafe.locator('.trecho-palavra')).toHaveText(['e', 'é']);
    const porta = palavras.filter({ hasText: 'porta' });
    await expect(porta).toContainText('Faltou a letra “r” para escrever “porta”.');
    await expect(porta.locator('.trecho-palavra')).toHaveText(['r']);
    await expect(porta).not.toContainText('Erro identificado:');
    const sino = palavras.filter({ hasText: 'sino' });
    await expect(sino).toHaveClass(/resposta-palavra--acerto/);
    await expect(sino).toContainText('Você acertou!');
    await expect(sino.locator('.trecho-palavra')).toHaveText(['sino', 'sino']);
    await expect(sino.locator('.trecho-palavra').first()).toHaveCSS('text-decoration-line', 'underline');
    await page.setViewportSize({ width: 320, height: 850 });
    expect(await page.locator('.v-toolbar-title__placeholder').evaluate(titulo => titulo.scrollWidth <= titulo.clientWidth)).toBe(true);
    expect(await palavras.evaluateAll(cartoes => cartoes.every(cartao => cartao.scrollWidth <= cartao.clientWidth))).toBe(true);
    expect(await feedback.evaluate(cartao => cartao.scrollWidth <= cartao.clientWidth)).toBe(true);
    await page.setViewportSize({ width: 390, height: 850 });
    await expect(page.getByText(/Categoria:|Correção IA|Correção tradicional|Modelo:/)).toHaveCount(0);
    const seletor = page.getByRole('combobox', { name: 'Tentativa', exact: true });
    const selecao = page.locator('.seletor-tentativa .v-select__selection');
    await expect(selecao).toContainText('Tentativa 2');
    await seletor.press('ArrowDown');
    const anterior = page.getByRole('option', { name: /Tentativa 1 · 80%/ });
    await expect(anterior).not.toContainText('26/11/2026');
    await expect(anterior.getByRole('img', { name: '2 de 3 estrelas' })).toBeVisible();
    await anterior.click();
    await expect(page).toHaveURL(baseUrl + '/resultado-aluno?tentativa=11');
    await expect(selecao).toContainText('Tentativa 1');
    await expect(page.getByText('80%', { exact: true })).toBeVisible();
    await expect(chegou).toContainText('chegarão');
    await expect(page.getByRole('heading', { name: 'Feedback da IA sobre sua tentativa' })).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(baseUrl + '/resultado-aluno?tentativa=12');
    await expect(selecao).toContainText('Tentativa 2');
    await expect(page.getByText('60%', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    assert.deepEqual(navegacoes, [baseUrl + '/aluno']);

    await page.goto(baseUrl + '/minhas-turmas');
    await page.getByRole('button', { name: 'Ver Ditados' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Resultados', exact: true }).click();
    await expect(page).toHaveURL(baseUrl + '/resultado-aluno?tentativa=12');
    await page.getByRole('button', { name: 'Voltar para Meus Ditados' }).click();
    await cartao.getByRole('link', { name: 'Tentar novamente' }).click();
    await expect(page).toHaveURL(baseUrl + '/realizar-ditado/3');
    const voltar = page.getByRole('button', { name: 'Voltar', exact: true });
    const lacuna = page.locator('.lacuna-input');
    await lacuna.fill('chegaram');
    await voltar.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
    await expect(lacuna).toHaveValue('chegaram');
    await lacuna.fill('');
    await voltar.click();
    await expect(page).toHaveURL(baseUrl + '/aluno');
    assert.deepEqual(escritas, []);
    console.log('PASS: Resultados no painel e na turma, última tentativa, dicas e estados sem texto técnico, tela móvel sem overflow, erro recuperável e ação Tentar novamente.');

    const incentivoBaixo = 'Todo mundo erra de vez em quando, o importante é não desistir!';
    const incentivoMedio = 'Uau, você é esperto, hein? Mas ainda precisa estudar mais.';
    const incentivoAlto = 'Nossa, mas foi quase! Mais uma tentativa e você consegue!';
    const incentivoPerfeito = 'UAU! Você acertou tudo, deve ser um gênio do português!';
    const confetes = page.locator('.confetes-nota');
    const totalComemoracoes = () => page.evaluate(() => window.comemoracoes);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const [pontuacao, estrelas, incentivo] of [
      [0, 0, incentivoBaixo], [39.99, 1, incentivoBaixo],
      [40, 2, incentivoMedio], [70, 2, incentivoMedio],
      [70.01, 2, incentivoAlto], [99.99, 2, incentivoAlto], [100, 3, incentivoPerfeito]
    ]) {
      nota = pontuacao;
      await page.goto(baseUrl + '/resultado-aluno?tentativa=12');
      const imagem = page.locator('.painel-estrelas').getByRole('img', { name: `${estrelas} de 3 estrelas` });
      await expect(imagem).toBeVisible();
      await expect(imagem.locator('.estrela-nota')).toHaveCount(3);
      await expect(imagem.locator('.estrela-preenchida')).toHaveCount(estrelas);
      const notaFormatada = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(pontuacao);
      await expect(page.locator('.metricas-resultado').getByText(`${notaFormatada}%`, { exact: true })).toBeVisible();
      const frase = page.getByRole('heading', { name: incentivo, exact: true });
      const progresso = page.getByText(pontuacao === 100 ? '5 de 5 palavras certas, incrível!' : `${pontuacao === 0 ? 0 : 1} de 5 palavras certas!`, { exact: true });
      await expect(frase).toBeVisible();
      await expect(progresso).toBeVisible();
      await expect(page.getByText(`Faltam ${pontuacao === 0 ? 5 : 4} palavras para a terceira estrela.`, { exact: true }))
        .toHaveCount(pontuacao <= 70 ? 1 : 0);
      const caixas = await Promise.all([frase.boundingBox(), imagem.boundingBox(), progresso.boundingBox()]);
      expect(caixas[0].y + caixas[0].height).toBeLessThanOrEqual(caixas[1].y);
      expect(caixas[1].y + caixas[1].height).toBeLessThanOrEqual(caixas[2].y);
      await expect(confetes).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }

    async function concluirDitado(pontuacao) {
      nota = pontuacao;
      await page.goto(baseUrl + '/realizar-ditado/3');
      await page.locator('.lacuna-input').fill('chegaram');
      await page.getByRole('button', { name: 'Submeter respostas' }).click();
      await expect(page.getByText('Ditado Concluído!', { exact: true })).toBeVisible();
      await expect(page).toHaveURL(baseUrl + '/resultado-aluno?tentativa=' + ultimaTentativa);
    }

    await concluirDitado(99.99);
    await expect(page.locator('.metricas-resultado')).toContainText('99,99%');
    await expect(confetes).toHaveCount(0);
    assert.equal(await totalComemoracoes(), 0);

    await concluirDitado(100);
    await expect.poll(totalComemoracoes).toBe(1);
    await expect(confetes).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(baseUrl + '/realizar-ditado/3');
    await page.goForward();
    await expect(page.locator('.painel-estrelas').getByRole('img', { name: '3 de 3 estrelas' })).toBeVisible();
    await expect(confetes).toHaveCount(0);
    assert.equal(await totalComemoracoes(), 1);

    await page.getByRole('button', { name: 'Voltar para Meus Ditados' }).click();
    await resultados.click();
    await expect(page.locator('.painel-estrelas').getByRole('img', { name: '3 de 3 estrelas' })).toBeVisible();
    await expect(confetes).toHaveCount(0);
    assert.equal(await totalComemoracoes(), 1);
    await page.reload();
    await expect(page.getByText(incentivoPerfeito, { exact: true })).toBeVisible();
    await expect(confetes).toHaveCount(0);
    assert.equal(await totalComemoracoes(), 0);

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await concluirDitado(100);
    await expect(page.locator('.painel-estrelas').getByRole('img', { name: '3 de 3 estrelas' })).toBeVisible();
    await expect(confetes).toHaveCount(0);
    assert.equal(await totalComemoracoes(), 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    console.log('PASS: limites 40/70/100, três estrelas acessíveis, frases, confete único e movimento reduzido.');
  } finally {
    await browser.close();
  }
}

run().catch(erro => { console.error(erro.stack); process.exitCode = 1; });
