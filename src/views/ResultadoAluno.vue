<template>
  <v-container class="pagina-resultado">
    <v-btn color="primary" size="large" variant="text" class="mb-4 text-none" prepend-icon="mdi-arrow-left"
      @click="voltarParaDitados">
      Voltar
    </v-btn>

    <div v-if="carregando && !resultado" class="text-center py-12">
      <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
      <p class="text-grey mt-4">Carregando resultado...</p>
    </div>

    <v-row v-else-if="resultado">
      <v-col cols="12">
        <!-- Resumo do Resultado -->
        <section class="resumo-resultado mb-6" aria-labelledby="titulo-resultado">
          <div class="cabecalho-resultado">
            <h1 id="titulo-resultado" class="titulo-resultado">Ditado Concluído!</h1>
            <v-select v-if="tentativas.length || carregandoHistorico"
              :model-value="resultado.respostaDitadoId" :items="opcoesTentativa"
              :loading="carregando || carregandoHistorico" :readonly="carregando || carregandoHistorico"
              label="Tentativa" variant="outlined" density="comfortable" hide-details="auto"
              class="seletor-tentativa" @update:model-value="selecionarTentativa">
              <template #selection="{ item }">
                <span v-if="item.raw.estrelas != null" class="tentativa-selecionada">
                  {{ item.title }}
                  <span class="estrelas-seletor" role="img" :aria-label="`${item.raw.estrelas} de 3 estrelas`">
                    <v-icon v-for="i in 3" :key="i" size="17" aria-hidden="true"
                      :class="{ 'estrela-seletor-ganha': i <= item.raw.estrelas }"
                      :icon="i <= item.raw.estrelas ? 'mdi-star' : 'mdi-star-outline'" />
                  </span>
                </span>
              </template>
              <template #item="{ props, item }">
                <v-list-item v-bind="props" role="option">
                  <template #append>
                    <span class="estrelas-seletor" role="img" :aria-label="`${item.raw.estrelas} de 3 estrelas`">
                      <v-icon v-for="i in 3" :key="i" size="17" aria-hidden="true"
                        :class="{ 'estrela-seletor-ganha': i <= item.raw.estrelas }"
                        :icon="i <= item.raw.estrelas ? 'mdi-star' : 'mdi-star-outline'" />
                    </span>
                  </template>
                </v-list-item>
              </template>
            </v-select>
            <p v-else-if="falhaHistorico" class="text-body-2" role="status">
              Não foi possível carregar as outras tentativas.
            </p>
          </div>
            <div class="painel-estrelas">
              <h2 class="incentivo-resultado">{{ incentivo }}</h2>
              <div class="estrelas-nota" role="img" :aria-label="`${estrelas} de 3 estrelas`">
                <span v-for="i in 3" :key="i" class="estrela-nota" aria-hidden="true"
                  :class="{ 'estrela-preenchida': i <= estrelas }"></span>
              </div>
              <p class="progresso-resultado">
                {{ resultado.acertos }} de {{ resultado.totalLacunas }}
                {{ resultado.totalLacunas === 1 ? 'palavra certa' : 'palavras certas' }}{{ resultado.nota === 100 ? ', incrível!' : '!' }}
              </p>
              <p v-if="resultado.nota <= 70 && faltamPalavras > 0" class="proximo-objetivo">
                {{ faltamPalavras === 1 ? 'Falta 1 palavra' : `Faltam ${faltamPalavras} palavras` }} para a terceira estrela.
              </p>
              <div v-if="comemorar" class="confetes-nota" aria-hidden="true"
                @animationend="comemorar = false" @animationcancel="comemorar = false">
                <span v-for="i in 12" :key="i" class="confete" :style="{ '--confete-i': i }"></span>
              </div>
            </div>
            <dl class="metricas-resultado">
              <div><dt>Nota</dt><dd>{{ notaTentativa.format(resultado.nota) }}%</dd></div>
              <div><dt>Acertos</dt><dd class="metrica-acertos">{{ resultado.acertos }}</dd></div>
              <div><dt>Erros</dt><dd class="metrica-erros">{{ resultado.erros }}</dd></div>
            </dl>
        </section>

        <!-- Respostas e dicas -->
        <section class="secao-palavras mb-6" aria-labelledby="titulo-palavras">
          <h2 id="titulo-palavras" class="titulo-secao">Suas palavras</h2>
            <ol class="lista-respostas" role="list">
              <li v-for="{ detalhe, escrita, resposta } in cartoesPalavras" :key="detalhe.segmentoId"
                class="resposta-palavra" :class="{ 'resposta-palavra--acerto': detalhe.correto }">
                <p class="titulo-palavra d-flex align-center ga-3">
                  <span class="selo-palavra" aria-hidden="true">
                    <v-icon>{{ detalhe.correto ? 'mdi-check-bold' : 'mdi-pencil-outline' }}</v-icon>
                  </span>
                  {{ detalhe.correto ? 'Você acertou!' : detalhe.respostaAusente ? 'Faltou responder' : 'A escrita ficou diferente' }}
                </p>
                <dl class="comparacao-palavras">
                  <div>
                    <dt>Você escreveu</dt>
                    <dd>{{ escrita[0] }}<span v-if="escrita[1]" class="trecho-palavra trecho-palavra--escrita">{{ escrita[1] }}</span>{{ escrita[2] }}</dd>
                  </div>
                  <div>
                    <dt>Resposta certa</dt>
                    <dd>{{ resposta[0] }}<span v-if="resposta[1]" class="trecho-palavra trecho-palavra--correta">{{ resposta[1] }}</span>{{ resposta[2] }}</dd>
                  </div>
                </dl>

                <template v-if="!detalhe.correto">
                  <p v-if="detalhe.errosIdentificados?.length" class="dica-palavra mt-3 mb-0">
                    <strong>{{ detalhe.errosIdentificados.length === 1 ? 'Erro identificado:' : 'Erros identificados:' }}</strong>
                    {{ detalhe.errosIdentificados.join('; ') }}
                  </p>
                  <div v-if="detalhe.dicas?.length" class="mt-3">
                    <p class="font-weight-bold mb-1">Dica do professor</p>
                    <p v-for="dica in detalhe.dicas" :key="dica" class="dica-palavra mb-1">{{ dica }}</p>
                  </div>
                  <div v-if="detalhe.feedbackPedagogicoErro" class="mt-3">
                    <p class="font-weight-bold mb-1">Dica da IA:</p>
                    <p class="dica-palavra mb-0">{{ detalhe.feedbackPedagogicoErro }}</p>
                  </div>
                  <p v-if="!detalhe.dicas?.length && !detalhe.feedbackPedagogicoErro && !estadosDica[detalhe.estadoDica]" class="mt-3 mb-0">
                    {{ explicarDiferenca(detalhe) }}
                  </p>
                  <p v-if="estadosDica[detalhe.estadoDica]" class="estado-dica d-flex align-start ga-2 mt-3 mb-0">
                    <v-icon :color="estadosDica[detalhe.estadoDica].cor" aria-hidden="true">
                      {{ estadosDica[detalhe.estadoDica].icone }}
                    </v-icon>
                    {{ estadosDica[detalhe.estadoDica].texto }}
                  </p>
                </template>
              </li>
            </ol>
        </section>

        <section v-if="paragrafosFeedback.length" class="feedback-tentativa mb-6" aria-labelledby="titulo-feedback">
          <h2 id="titulo-feedback" class="titulo-feedback">
            <span class="icone-feedback" aria-hidden="true"><v-icon>mdi-notebook-outline</v-icon></span>
            Feedback da IA sobre sua tentativa
          </h2>
          <div class="texto-feedback">
            <p v-for="(paragrafo, indice) in paragrafosFeedback" :key="indice">{{ paragrafo }}</p>
          </div>
        </section>

        <!-- Botões de Ação -->
        <v-btn color="primary" size="large" variant="flat" class="text-none" prepend-icon="mdi-arrow-left"
          @click="voltarParaDitados">
          Voltar para Meus Ditados
        </v-btn>
      </v-col>
    </v-row>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="3000">
      {{ snackbar.mensagem }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ditadoService } from '@/services/ditadoService';
import { consumirTentativaPerfeita } from '@/utils/comemoracaoResultado';

const route = useRoute();
const router = useRouter();
const resultado = ref(null);
const carregando = ref(true);
const tentativas = ref([]);
const carregandoHistorico = ref(false);
const falhaHistorico = ref(false);
const comemorar = ref(false);
const faltamPalavras = computed(() => resultado.value.totalLacunas - resultado.value.acertos);
const notaTentativa = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const opcoesTentativa = computed(() => tentativas.value.map((tentativa, indice) => ({
  title: `Tentativa ${indice + 1} · ${notaTentativa.format(tentativa.nota)}%`,
  value: tentativa.tentativaId,
  estrelas: estrelasPorNota(tentativa.nota),
})).reverse());

function estrelasPorNota(nota) {
  if (nota === 0) return 0;
  if (nota === 100) return 3;
  return nota < 40 ? 1 : 2;
}

const estrelas = computed(() => estrelasPorNota(resultado.value.nota));

const incentivo = computed(() => {
  const nota = resultado.value.nota;
  if (nota === 100) return 'UAU! Você acertou tudo, deve ser um gênio do português!';
  if (nota > 70) return 'Nossa, mas foi quase! Mais uma tentativa e você consegue!';
  if (nota >= 40) return 'Uau, você é esperto, hein? Mas ainda precisa estudar mais.';
  return 'Todo mundo erra de vez em quando, o importante é não desistir!';
});

const cartoesPalavras = computed(() => (resultado.value?.detalhes ?? []).map(detalhe => {
  const esperado = detalhe.respostaEsperada;
  const escrito = !detalhe.respostaAusente && detalhe.respostaFornecida;
  if (!escrito) return { detalhe, escrita: ['Sem resposta'], resposta: [esperado] };
  if (detalhe.correto) return { detalhe, escrita: ['', escrito], resposta: ['', esperado] };

  const esquerda = Array.from(escrito.normalize('NFC'));
  const direita = Array.from(esperado.normalize('NFC'));
  const limite = Math.min(esquerda.length, direita.length);
  let inicio = 0;
  while (inicio < limite && esquerda[inicio] === direita[inicio]) inicio++;

  let sufixo = 0;
  while (sufixo < limite - inicio && esquerda.at(-1 - sufixo) === direita.at(-1 - sufixo)) sufixo++;

  const partes = letras => [
    letras.slice(0, inicio).join(''),
    letras.slice(inicio, letras.length - sufixo).join(''),
    letras.slice(letras.length - sufixo).join(''),
  ];

  return { detalhe, escrita: partes(esquerda), resposta: partes(direita) };
}));

const paragrafosFeedback = computed(() => {
  const texto = resultado.value?.feedbackPedagogicoTentativa?.trim();
  if (!texto) return [];
  if (typeof Intl.Segmenter !== 'function') return [texto];
  const frases = new Intl.Segmenter('pt-BR', { granularity: 'sentence' });
  return Array.from(frases.segment(texto), item => item.segment.trim()).filter(Boolean);
});

const estadosDica = {
  Aguardando: { texto: 'A dica da IA ainda está sendo preparada. Volte a este resultado mais tarde para ver a análise.', icone: 'mdi-clock-outline', cor: 'info' },
  EmRevisao: { texto: 'Esta palavra ainda está em revisão.', icone: 'mdi-magnify', cor: 'warning' },
  Indisponivel: { texto: 'Uma parte da correção não ficou pronta.', icone: 'mdi-alert-circle-outline', cor: 'error' },
};

function explicarDiferenca({ respostaEsperada, respostaFornecida, respostaAusente }) {
  if (respostaAusente) return 'Releia a frase e tente preencher esta palavra.';

  const esperado = respostaEsperada.trim().normalize('NFC');
  const escrito = respostaFornecida.trim().normalize('NFC');
  const letras = Array.from(esperado);
  const letrasEscritas = Array.from(escrito);
  if (escrito && letras.length === letrasEscritas.length + 1) {
    const posicao = letras.findIndex((letra, i) => letra !== letrasEscritas[i]);
    const [letra] = letras.splice(posicao, 1);
    if (/^\p{L}$/u.test(letra) && letras.join('') === escrito) {
      return `Faltou a letra “${letra}” para escrever “${esperado}”.`;
    }
  }

  return `Nesta frase, a resposta era “${esperado}”. Compare com “${escrito}”.`;
}

const snackbar = ref({
  show: false,
  mensagem: '',
  color: 'info',
});

watch(() => route.query.tentativa, async (tentativa, _, onCleanup) => {
  let ativa = true;
  onCleanup(() => { ativa = false; });

  const tentativaPerfeita = consumirTentativaPerfeita(tentativa);
  const anterior = resultado.value?.respostaDitadoId;
  comemorar.value = false;
  if (anterior != null && tentativa === String(anterior)) {
    carregando.value = false;
    return;
  }

  carregando.value = true;
  try {
    const novoResultado = tentativa != null
      ? await ditadoService.obterMeuResultado(Number(tentativa))
      : window.history.state?.resultado;
    if (!ativa) return;
    if (!novoResultado) throw new Error('Resultado indisponível.');
    resultado.value = novoResultado;
    comemorar.value = tentativaPerfeita && novoResultado.nota === 100 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    if (!ativa) return;
    mostrarSnackbar('Resultado indisponível.', 'error');
    if (anterior != null) {
      await router.replace({ query: { ...route.query, tentativa: anterior } });
    }
  } finally {
    if (ativa) carregando.value = false;
  }
}, { immediate: true });

watch(() => resultado.value?.ditadoId, async (ditadoId, _, onCleanup) => {
  tentativas.value = [];
  falhaHistorico.value = false;
  if (!ditadoId) return;

  let ativa = true;
  onCleanup(() => { ativa = false; });
  carregandoHistorico.value = true;
  try {
    const historico = await ditadoService.listarMinhasTentativas(ditadoId);
    if (ativa) tentativas.value = historico;
  } catch {
    if (ativa) falhaHistorico.value = true;
  } finally {
    if (ativa) carregandoHistorico.value = false;
  }
});

function selecionarTentativa(tentativa) {
  if (tentativa === resultado.value?.respostaDitadoId) return;
  return router.push({ query: { ...route.query, tentativa } });
}

function voltarParaDitados() {
  router.push('/aluno');
}

function mostrarSnackbar(mensagem, cor = 'info') {
  snackbar.value = {
    show: true,
    mensagem,
    color: cor,
  };
}
</script>

<style scoped>
.pagina-resultado {
  max-inline-size: 56rem;
  padding: clamp(0.75rem, 3vw, 1.5rem);
  color: #162e48;
}

.titulo-secao {
  margin-bottom: 0.75rem;
  font-size: clamp(1.125rem, 2.5vw, 1.375rem);
  font-weight: 700;
  line-height: 1.3;
}

.lista-respostas {
  display: grid;
  gap: 12px;
  list-style: none;
  padding: 0;
}

.resposta-palavra {
  min-width: 0;
  padding: clamp(0.75rem, 3vw, 1.25rem);
  border: 1px solid #abbfd2;
  border-radius: 16px;
  background: #fff;
  font-size: 1rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.titulo-palavra {
  margin-bottom: 0.75rem;
  color: #162e48;
  font-size: clamp(1rem, 3vw, 1.375rem);
  line-height: 1.3;
  font-weight: 700;
}

.selo-palavra {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 8px;
  color: #784303;
  background: #fff1d8;
}

.resposta-palavra--acerto .selo-palavra {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  color: #166534;
  background: #c3f0b5;
}

.comparacao-palavras {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 12rem));
  gap: 12px;
}

.resposta-palavra--acerto .comparacao-palavras {
  max-inline-size: 27rem;
  padding: 0.75rem;
  border-radius: 10px;
  background: #e8f8e9;
  color: #162e48;
}

.comparacao-palavras dt {
  font-size: 1rem;
  line-height: 1.35;
  font-weight: 500;
}

.comparacao-palavras dd {
  margin-top: 0.25rem;
  font-size: clamp(1.25rem, 4.4vw, 2.25rem);
  line-height: 1.4;
  font-weight: 700;
}

.trecho-palavra {
  border-radius: 0.2em;
  text-decoration: underline;
  text-underline-offset: 0.16em;
  text-decoration-thickness: 0.09em;
}

.trecho-palavra--escrita {
  background: #ffebbb;
  color: #432904;
}

.trecho-palavra--correta {
  background: #d7edf9;
  color: #143a56;
}

.resposta-palavra--acerto .trecho-palavra {
  background: transparent;
  color: inherit;
  text-decoration-color: #247636;
}

.feedback-tentativa {
  padding: clamp(1rem, 3vw, 1.75rem);
  border: 1px solid #abbfd2;
  border-radius: 16px;
  background: #eef6fc;
  color: #162e48;
}

.titulo-feedback {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  font-size: clamp(1.125rem, 3vw, 1.375rem);
  line-height: 1.3;
  font-weight: 700;
  text-wrap: balance;
}

.icone-feedback {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  inline-size: 2.25rem;
  block-size: 2.25rem;
  border-radius: 8px;
  background: #d8ecf9;
  color: #14516f;
}

.texto-feedback {
  display: grid;
  gap: 0.5rem;
  max-inline-size: 68ch;
  font-size: 1rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.dica-palavra {
  white-space: pre-line;
}

.estado-dica {
  font-size: 0.875rem;
}
.resumo-resultado {
  padding: clamp(1rem, 3vw, 1.5rem);
  border: 1px solid #abbfd2;
  border-radius: 16px;
  background: #fff;
}

.cabecalho-resultado {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 1rem;
}

.titulo-resultado {
  font-size: clamp(1.25rem, 3vw, 1.75rem);
  line-height: 1.2;
  font-weight: 700;
}

.seletor-tentativa {
  flex: 1 1 16rem;
  min-inline-size: 0;
  max-inline-size: 20rem;
}

.tentativa-selecionada {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2rem 0.6rem;
}

.estrelas-seletor {
  display: inline-flex;
  flex-shrink: 0;
  gap: 0.1rem;
  color: rgb(var(--v-theme-primary));
}

.estrela-seletor-ganha {
  color: color-mix(in srgb, rgb(var(--v-theme-warning)) 66%, rgb(var(--v-theme-primary)));
}

.painel-estrelas {
  --azul: rgb(var(--v-theme-accent));
  --marinho: rgb(var(--v-theme-primary));
  --ouro: rgb(var(--v-theme-warning));
  --fundo-estrelas: #eef6fc;
  --estrela-forma: polygon(50% 0%, 66% 33%, 100% 38%, 75% 63%, 81% 98%, 50% 81%, 19% 98%, 25% 63%, 0% 38%, 34% 33%);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 12px;
  padding: clamp(0.75rem, 2vw, 1.25rem) 0.75rem;
  text-align: center;
  color: var(--marinho);
  background: var(--fundo-estrelas);
}

@supports (clip-path: shape(from 0 0, line to 100% 100%, close)) {
  .painel-estrelas {
    --estrela-forma: shape(from 44% 9%, curve to 56% 9% with 47% 2% / 53% 2%,
      line to 67% 31%, curve to 72% 35% with 68% 33% / 70% 34%,
      line to 93% 39%, curve to 97% 51% with 100% 40% / 102% 46%,
      line to 80% 67%, curve to 79% 73% with 78% 69% / 78% 71%,
      line to 82% 91%, curve to 73% 98% with 84% 98% / 79% 101%,
      line to 53% 88%, curve to 47% 88% with 51% 87% / 49% 87%,
      line to 27% 98%, curve to 18% 91% with 21% 101% / 16% 98%,
      line to 21% 73%, curve to 20% 67% with 22% 71% / 22% 69%,
      line to 3% 51%, curve to 7% 39% with -2% 46% / 0% 40%,
      line to 28% 35%, curve to 33% 31% with 30% 34% / 32% 33%, close);
  }
}

.incentivo-resultado {
  max-width: 36ch;
  margin: 0 auto;
  font-size: clamp(1.125rem, 2.5vw, 1.625rem);
  font-weight: 700;
  line-height: 1.25;
  text-wrap: balance;
}

.estrelas-nota {
  --estrela-tamanho: clamp(44px, 12vw, 68px);
  display: flex;
  justify-content: center;
  align-items: end;
  gap: 0.5rem;
  margin: 0.75rem 0;
}

.estrela-nota {
  position: relative;
  width: var(--estrela-tamanho);
  aspect-ratio: 1;
}

.estrela-nota:nth-child(2) {
  width: calc(1.28 * var(--estrela-tamanho));
}

.estrela-nota::before,
.estrela-nota::after {
  content: '';
  position: absolute;
  clip-path: var(--estrela-forma);
}

.estrela-nota::before {
  inset: 0;
  background: color-mix(in srgb, var(--azul) 66%, var(--marinho));
}

.estrela-nota::after {
  inset: 7%;
  background: var(--fundo-estrelas);
}

.estrela-preenchida::before {
  background: #925309;
}

.estrela-preenchida::after {
  inset: 5%;
  background: #ffcb61;
}

.progresso-resultado {
  font-size: clamp(1rem, 2vw, 1.25rem);
  font-weight: 700;
  line-height: 1.2;
}

.proximo-objetivo {
  margin-top: 0.25rem;
  font-size: 1rem;
  line-height: 1.4;
}

.metricas-resultado {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.25rem;
  margin: 0.75rem auto 0;
  max-inline-size: 27rem;
  text-align: center;
}

.metricas-resultado dt {
  color: rgb(var(--v-theme-primary));
  font-size: 1rem;
}

.metricas-resultado dd {
  font-size: clamp(1.125rem, 2.8vw, 1.625rem);
  line-height: 1.15;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.metrica-acertos {
  color: color-mix(in srgb, rgb(var(--v-theme-success)) 55%, rgb(var(--v-theme-primary)));
}

.metrica-erros {
  color: color-mix(in srgb, rgb(var(--v-theme-error)) 74%, rgb(var(--v-theme-primary)));
}

.confetes-nota {
  --duracao-confetes: 480ms;
  position: absolute;
  top: 52%;
  left: 50%;
  pointer-events: none;
}

.confete {
  --distancia-x: calc((var(--confete-i) - 6.5) * clamp(19px, 4vw, 42px));
  position: absolute;
  width: 6px;
  height: 9px;
  border-radius: 2px;
  background: var(--ouro);
  opacity: 0;
  animation: espalhar-confete var(--duracao-confetes) cubic-bezier(0.32, 0.72, 0, 1) both;
}

.confete:nth-child(2n) {
  background: var(--azul);
}

.confete:nth-child(3n) {
  background: rgb(var(--v-theme-success));
}

@keyframes espalhar-confete {
  0% {
    transform: scale(0.35);
  }
  18% {
    opacity: 1;
  }
  100% {
    transform: translate(var(--distancia-x), calc(-54px + var(--confete-i) * 9px))
      rotate(calc(var(--confete-i) * 41deg));
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .confete {
    animation: none;
  }
}
</style>
