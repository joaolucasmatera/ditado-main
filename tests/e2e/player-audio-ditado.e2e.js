const assert = require('node:assert/strict');
const { chromium, expect } = require('playwright/test');

const baseUrl = process.env.E2E_BASE_URL;

// WAV PCM de 8 segundos gerado em memória para testar o player do navegador.
function audioSintetico() {
  const amostras = 8000 * 8;
  const wav = Buffer.alloc(44 + amostras, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(amostras, 40);
  return 'data:audio/wav;base64,' + wav.toString('base64');
}

async function run() {
  assert.ok(baseUrl, 'Informe E2E_BASE_URL para o frontend de validação.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await page.addInitScript(() => {
      localStorage.setItem('token', 'sessao-sintetica');
      localStorage.setItem('usuario', JSON.stringify({ id: 1, nome: 'Aluno de teste', tipo: 'Aluno' }));
      window.transicoesVelocidade = [];
      document.addEventListener('transitionend', event => {
        if (event.propertyName === 'opacity' && event.target.matches('.v-overlay__content')) {
          window.transicoesVelocidade.push(event.elapsedTime);
        }
      });
    });
    const audioBase64 = audioSintetico();
    await page.route('**/api/**', route => {
      const semAudio = new URL(route.request().url()).pathname.endsWith('/Ditados/4/realizar');
      return route.fulfill({ json: {
        titulo: 'Ditado de teste', segmentos: [{ segmentoId: 1, tipo: 'Lacuna' }],
        audioBase64: semAudio ? null : audioBase64
      } });
    });

    const controle = page.locator('.controles-audio');
    const botao = controle.getByRole('button', { name: /^(Ouvir|Pausar|Ouvir de novo|Tentar de novo)$/ });
    const gatilho = controle.getByRole('button', { name: /Velocidade ·/ });
    const posicao = controle.getByRole('slider', { name: 'Posição do áudio' });
    const menu = page.getByRole('dialog', { name: 'Velocidade do áudio' });
    const velocidade = menu.getByRole('slider', { name: 'Velocidade do áudio' });
    const audio = page.locator('audio');
    const lerAudio = () => audio.evaluate(el => ({
      pausado: el.paused, posicao: el.currentTime, velocidade: el.playbackRate, duracao: el.duration
    }));
    const checarVelocidade = valor => expect.poll(async () => (await lerAudio()).velocidade).toBe(valor);

    await page.goto(baseUrl + '/realizar-ditado/3');
    await expect(page.getByRole('heading', { name: 'Ouça o ditado' })).toBeVisible();
    const cabecalho = page.locator('.realizar-ditado .v-app-bar');
    const sair = cabecalho.getByRole('button', { name: 'Sair', exact: true });
    await expect(sair).toBeVisible();
    await expect(cabecalho.getByRole('button', { name: /^(Perfis|Sessões|Resultados)$/ })).toHaveCount(0);
    await expect(page.getByText(/Tempo estimado/)).toHaveCount(0);
    await expect(botao).toHaveAccessibleName('Ouvir');
    const acaoMobile = await botao.boundingBox();
    const velocidadeMobile = await gatilho.boundingBox();
    const posicaoMobile = await posicao.boundingBox();
    expect(acaoMobile.y).toBe(velocidadeMobile.y);
    expect(posicaoMobile.y).toBeGreaterThan(acaoMobile.y);
    expect([acaoMobile, velocidadeMobile, posicaoMobile].every(c => c.height >= 48)).toBe(true);
    expect(await controle.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(gatilho).toHaveAccessibleName('Velocidade · 1,00×');
    await checarVelocidade(1);
    await expect.poll(async () => (await lerAudio()).duracao).toBe(8);

    await gatilho.press('Enter');
    await expect(velocidade).toBeFocused();
    await expect(velocidade).toHaveValue('100');
    for (const rotulo of ['Mais devagar', '1×', 'Mais rápido']) {
      await expect(menu.getByText(rotulo, { exact: true })).toBeVisible();
    }
    expect((await posicao.boundingBox()).y).toBe(posicaoMobile.y);
    await expect.poll(() => page.evaluate(() => window.transicoesVelocidade)).toContain(0.16);
    await velocidade.press('ArrowLeft');
    await checarVelocidade(0.95);
    await expect(menu.getByText('0,95×', { exact: true })).toBeVisible();
    await velocidade.press('ArrowRight');
    await velocidade.press('ArrowRight');
    await checarVelocidade(1.05);
    await velocidade.press('Home');
    await checarVelocidade(0.75);
    await velocidade.press('End');
    await checarVelocidade(1.25);
    for (let i = 0; i < 5; i++) await velocidade.press('ArrowLeft');
    await checarVelocidade(1);

    const trilho = await velocidade.boundingBox();
    const meioY = trilho.y + trilho.height / 2;
    await page.mouse.move(trilho.x + trilho.width / 2, meioY);
    await page.mouse.down();
    await page.mouse.move(trilho.x + trilho.width - 1, meioY, { steps: 8 });
    await expect(velocidade).toHaveValue('125');
    await expect(menu.getByText('1,25×', { exact: true })).toBeVisible();
    expect(await lerAudio()).toMatchObject({ pausado: true, posicao: 0, velocidade: 1 });
    await page.mouse.up();
    await checarVelocidade(1.25);
    await page.touchscreen.tap(trilho.x + 2, meioY);
    await checarVelocidade(0.75);
    expect(await lerAudio()).toMatchObject({ pausado: true, posicao: 0 });
    await velocidade.press('Escape');
    await expect(menu).toBeHidden();
    await expect(gatilho).toBeFocused();
    const duracaoSaida = await page.evaluate(() => {
      const amostra = document.createElement('div');
      amostra.hidden = true;
      amostra.className = 'v-overlay__content velocidade-popover-leave-active';
      document.body.append(amostra);
      const duracao = getComputedStyle(amostra).transitionDuration;
      amostra.remove();
      return duracao.split(',').map(valor => valor.trim());
    });
    expect(duracaoSaida).toEqual(['0.12s', '0.12s']);

    await botao.press('Enter');
    await expect(botao).toHaveAccessibleName('Pausar');
    await expect(botao.locator('.mdi-pause')).toBeVisible();
    await expect(botao).toBeFocused();
    expect((await botao.boundingBox()).width).toBe(acaoMobile.width);
    await expect.poll(async () => (await lerAudio()).posicao).toBeGreaterThan(0.2);
    await audio.evaluate(el => el.dispatchEvent(new Event('waiting')));
    await expect(page.getByRole('status').filter({ hasText: 'Carregando áudio…' })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Carregando áudio…' })).toBeVisible();
    await audio.evaluate(el => el.dispatchEvent(new Event('playing')));
    await expect(page.getByRole('status').filter({ hasText: 'Carregando áudio…' })).toHaveCount(0);

    await botao.press('Space');
    await expect(botao).toHaveAccessibleName('Ouvir');
    const pausado = await lerAudio();
    assert.equal(pausado.pausado, true);
    await gatilho.press('Enter');
    await velocidade.press('Home');
    await checarVelocidade(0.75);
    expect(await lerAudio()).toMatchObject({ pausado: true, posicao: pausado.posicao });
    await velocidade.press('Escape');
    await botao.press('Enter');
    await expect(botao).toHaveAccessibleName('Pausar');
    await expect.poll(async () => (await lerAudio()).posicao).toBeGreaterThan(pausado.posicao + 0.1);
    await gatilho.press('Enter');
    await velocidade.press('ArrowRight');
    await checarVelocidade(0.8);
    expect(await lerAudio()).toMatchObject({ pausado: false });
    await velocidade.press('Escape');

    await botao.press('Space');
    const trilhoPosicao = await posicao.boundingBox();
    await page.mouse.click(trilhoPosicao.x + trilhoPosicao.width / 2, trilhoPosicao.y + trilhoPosicao.height / 2);
    const antesSeta = (await lerAudio()).posicao;
    expect(antesSeta).toBeGreaterThan(3.5);
    expect(antesSeta).toBeLessThan(4.5);
    await posicao.press('ArrowRight');
    await expect.poll(async () => (await lerAudio()).posicao - antesSeta).toBeCloseTo(1, 4);
    await botao.press('Enter');
    await audio.evaluate(el => { el.currentTime = el.duration - 0.05; });
    await expect(botao).toHaveAccessibleName('Ouvir de novo');
    await expect(posicao).toHaveValue('8');
    expect((await botao.boundingBox()).width).toBe(acaoMobile.width);
    await botao.press('Enter');
    await expect(botao).toHaveAccessibleName('Pausar');
    expect((await lerAudio()).posicao).toBeLessThan(1);

    await page.goto(baseUrl + '/realizar-ditado/4');
    await expect(page.getByText('O áudio deste ditado não está disponível.')).toBeVisible();
    await expect(botao).toBeDisabled();
    await expect(gatilho).toBeDisabled();
    await expect(posicao).toBeDisabled();

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(baseUrl + '/realizar-ditado/3');
    const acaoDesktop = await botao.boundingBox();
    const posicaoDesktop = await posicao.boundingBox();
    const velocidadeDesktop = await gatilho.boundingBox();
    expect(acaoDesktop.y).toBe(posicaoDesktop.y);
    expect(acaoDesktop.y).toBe(velocidadeDesktop.y);
    expect(posicaoDesktop.x).toBeGreaterThan(acaoDesktop.x);
    expect(velocidadeDesktop.x).toBeGreaterThan(posicaoDesktop.x);
    await gatilho.press('Enter');
    await expect(velocidade).toBeFocused();
    const overlay = page.locator('.v-overlay__content').filter({ has: menu });
    await expect(overlay).toHaveCSS('transition-duration', '0s');
    await velocidade.press('Escape');
    await expect(gatilho).toBeFocused();
    await expect(menu).toBeHidden();

    const lacuna = page.locator('.lacuna-input').first();
    await lacuna.fill('Minha resposta');
    await audio.evaluate(el => {
      const tocar = el.play.bind(el);
      el.play = () => {
        el.play = tocar;
        return Promise.reject(new DOMException('Falha sintética', 'NotSupportedError'));
      };
    });
    await botao.press('Enter');
    await expect(botao).toHaveAccessibleName('Tentar de novo');
    await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível tocar o áudio.' })).toBeVisible();
    await botao.press('Enter');
    await expect(botao).toHaveAccessibleName('Pausar');
    await expect(lacuna).toHaveValue('Minha resposta');
    await sair.press('Enter');
    const confirmacao = page.getByRole('dialog').filter({ hasText: 'Confirmar Saída' });
    await expect(confirmacao).toBeVisible();
    await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
    await expect(confirmacao).toBeHidden();
    await expect(lacuna).toHaveValue('Minha resposta');

    console.log('PASS: 390 px e desktop, popover e movimento reduzido, velocidades por arraste e teclado, posição, pausa, repetição, espera, ausência e recuperação.');
  } finally {
    await browser.close();
  }
}

run().catch(erro => { console.error(erro.stack); process.exitCode = 1; });
