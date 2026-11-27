<template>
  <v-container>
    <div v-if="carregando && !resultado" class="text-center py-12">
      <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
      <p class="text-grey mt-4">Carregando resultado...</p>
    </div>

    <v-row v-else-if="resultado">
      <v-col cols="12">
        <!-- Resumo do Resultado -->
        <v-card elevation="1" class="mb-6">
          <v-card-title class="titulo-resultado d-flex align-center border-b">
            <v-icon class="mr-3" color="success" size="large">mdi-check-circle</v-icon>
            <span class="text-h5 font-weight-bold">Ditado Concluído!</span>
          </v-card-title>
          <v-card-text class="resumo-resultado">
            <v-select v-if="tentativas.length || carregandoHistorico"
              :model-value="resultado.respostaDitadoId" :items="opcoesTentativa"
              :loading="carregando || carregandoHistorico" :readonly="carregando || carregandoHistorico"
              label="Tentativa" variant="outlined" density="comfortable" hide-details="auto"
              class="seletor-tentativa mb-4" @update:model-value="selecionarTentativa">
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
            <p v-else-if="falhaHistorico" class="text-body-2 mb-4" role="status">
              Não foi possível carregar as outras tentativas.
            </p>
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
              <div><dt>Nota</dt><dd>{{ resultado.nota }}%</dd></div>
              <div><dt>Acertos</dt><dd class="metrica-acertos">{{ resultado.acertos }}</dd></div>
              <div><dt>Erros</dt><dd class="metrica-erros">{{ resultado.erros }}</dd></div>
            </dl>
          </v-card-text>
        </v-card>

        <!-- Respostas e dicas -->
        <v-card elevation="1" class="mb-6">
          <v-card-title class="px-4 px-sm-6 pt-5 text-h6 font-weight-bold">Suas palavras</v-card-title>
          <v-card-text class="px-4 px-sm-6">
            <ol class="lista-respostas">
              <li v-for="detalhe in resultado.detalhes" :key="detalhe.segmentoId" class="resposta-palavra">
                <p class="d-flex align-center ga-2 font-weight-bold mb-2">
                  <v-icon :color="detalhe.correto ? 'success' : 'warning'" aria-hidden="true">
                    {{ detalhe.correto ? 'mdi-check-circle-outline' : 'mdi-pencil-outline' }}
                  </v-icon>
                  {{ detalhe.correto ? 'Você acertou!' : detalhe.respostaAusente ? 'Faltou responder' : 'A escrita ficou diferente' }}
                </p>
                <dl class="comparacao-palavras">
                  <div>
                    <dt>Você escreveu</dt>
                    <dd>{{ detalhe.respostaAusente || !detalhe.respostaFornecida ? 'Sem resposta' : detalhe.respostaFornecida }}</dd>
                  </div>
                  <div>
                    <dt>Resposta certa</dt>
                    <dd>{{ detalhe.respostaEsperada }}</dd>
                  </div>
                </dl>

                <template v-if="!detalhe.correto">
                  <div v-if="detalhe.dicas?.length" class="mt-3">
                    <p class="font-weight-bold mb-1">{{ detalhe.dicas.length === 1 ? 'Dica' : 'Dicas' }}</p>
                    <p v-for="dica in detalhe.dicas" :key="dica" class="dica-palavra mb-1">{{ dica }}</p>
                  </div>
                  <p v-else-if="!estadosDica[detalhe.estadoDica]" class="mt-3 mb-0">
                    Leia a resposta certa e tente escrever de novo.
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
          </v-card-text>
        </v-card>

        <!-- Botões de Ação -->
        <v-row>
          <v-col cols="12" class="text-center">
            <v-btn color="primary" size="large" prepend-icon="mdi-home" @click="voltarParaDitados">
              Voltar para Meus Ditados
            </v-btn>
          </v-col>
        </v-row>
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

const estadosDica = {
  Aguardando: { texto: 'Sua dica ainda está sendo preparada.', icone: 'mdi-clock-outline', cor: 'info' },
  EmRevisao: { texto: 'Esta palavra ainda está em revisão.', icone: 'mdi-magnify', cor: 'warning' },
  Indisponivel: { texto: 'Uma parte da correção não ficou pronta.', icone: 'mdi-alert-circle-outline', cor: 'error' },
};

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
.lista-respostas {
  display: grid;
  gap: 12px;
  list-style: none;
  padding: 0;
}

.resposta-palavra {
  min-width: 0;
  padding: 14px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 12px;
  overflow-wrap: anywhere;
}

.comparacao-palavras {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.comparacao-palavras dt {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), 0.74);
}

.comparacao-palavras dd {
  font-weight: 600;
}

.dica-palavra {
  white-space: pre-line;
}

.estado-dica {
  font-size: 0.875rem;
}
.border-b {
  border-bottom: 1px solid #e0e0e0;
}

.titulo-resultado,
.resumo-resultado {
  padding: clamp(1rem, 3vw, 2rem);
}

.titulo-resultado {
  white-space: normal;
}

.seletor-tentativa {
  max-width: 30rem;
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
  --estrela-forma: polygon(50% 0%, 66% 33%, 100% 38%, 75% 63%, 81% 98%, 50% 81%, 19% 98%, 25% 63%, 0% 38%, 34% 33%);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 18px;
  padding: clamp(1.35rem, 3vw, 2.2rem) clamp(0.85rem, 4vw, 2rem);
  text-align: center;
  color: var(--marinho);
  background: radial-gradient(ellipse at center, #f8fcff, color-mix(in srgb, var(--azul) 16%, white));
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

.painel-estrelas::before,
.painel-estrelas::after {
  content: '';
  position: absolute;
  z-index: -1;
  bottom: 0;
  width: min(26%, 220px);
  height: clamp(28px, 5vw, 54px);
  background:
    radial-gradient(ellipse at 29% 139%, #e0f1fb 52%, transparent 53%),
    radial-gradient(ellipse at 57% 120%, #d7ebfa 49%, transparent 50%),
    radial-gradient(ellipse at 0 100%, #cde7f8 57%, transparent 58%);
}

.painel-estrelas::before { left: 0; }
.painel-estrelas::after { right: 0; transform: scaleX(-1); }

.incentivo-resultado {
  max-width: 29ch;
  margin: 0 auto;
  font-family: 'Trebuchet MS', sans-serif;
  font-size: clamp(1.2rem, 3vw, 2.55rem);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.estrelas-nota {
  --estrela-tamanho: clamp(50px, 15vw, 120px);
  display: flex;
  justify-content: center;
  align-items: end;
  gap: clamp(4px, 1.2vw, 12px);
  margin: clamp(0.9rem, 2vw, 1.4rem) 0;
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
  background: #edf7fd;
}

.estrela-preenchida {
  filter: drop-shadow(0 5px 6px color-mix(in srgb, var(--ouro) 34%, transparent));
}

.estrela-preenchida::before {
  background: linear-gradient(145deg, #fff5cb, var(--ouro) 52%,
    color-mix(in srgb, var(--ouro) 72%, var(--marinho)));
}

.estrela-preenchida::after {
  inset: 4% 4% 7%;
  background: radial-gradient(ellipse at 34% 28%, #fff5b8, transparent 48%),
    linear-gradient(145deg, #fff0a0 12%, color-mix(in srgb, var(--ouro) 48%, #ffed83) 46%, var(--ouro) 91%);
}

.progresso-resultado {
  font-size: clamp(1.05rem, 2vw, 1.6rem);
  font-weight: 800;
  line-height: 1.2;
}

.proximo-objetivo {
  margin-top: 0.35rem;
  font-size: clamp(0.875rem, 1.5vw, 1.1rem);
  line-height: 1.4;
}

.metricas-resultado {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.35rem;
  margin-top: clamp(1rem, 2vw, 1.65rem);
  text-align: center;
}

.metricas-resultado dt {
  color: rgb(var(--v-theme-primary));
  font-size: clamp(0.875rem, 1.5vw, 1.05rem);
}

.metricas-resultado dd {
  font-size: clamp(1.3rem, 3vw, 2.4rem);
  line-height: 1.15;
  font-weight: 800;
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
