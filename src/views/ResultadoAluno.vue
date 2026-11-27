<template>
  <v-container>
    <div v-if="carregando" class="text-center py-12">
      <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
      <p class="text-grey mt-4">Carregando resultado...</p>
    </div>

    <v-row v-else-if="resultado">
      <v-col cols="12">
        <!-- Resumo do Resultado -->
        <v-card elevation="1" class="mb-6">
          <v-card-title class="pa-6 d-flex align-center border-b bg-success-lighten-5">
            <v-icon class="mr-3" color="success" size="large">mdi-check-circle</v-icon>
            <span class="text-h5 font-weight-bold">Ditado Concluído!</span>
          </v-card-title>
          <v-card-text class="pa-6">
            <v-row>
              <v-col cols="12" md="3">
                <v-list-item>
                  <v-list-item-subtitle class="text-caption">Sua Nota</v-list-item-subtitle>
                  <div class="d-flex align-center flex-wrap ga-2">
                    <span class="text-h4 font-weight-bold">{{ resultado.nota }}%</span>
                    <span class="estrelas-nota" role="img" :aria-label="`${estrelas} de 3 estrelas`">
                      <v-icon v-for="i in 3" :key="i" size="20" aria-hidden="true"
                        :class="{ 'estrela-preenchida': i <= estrelas }"
                        :icon="i <= estrelas ? 'mdi-star' : 'mdi-star-outline'" />
                    </span>
                  </div>
                </v-list-item>
              </v-col>
              <v-col cols="12" md="3">
                <v-list-item>
                  <v-list-item-subtitle>Total de Palavras</v-list-item-subtitle>
                  <v-list-item-title class="text-h6">{{ resultado.totalLacunas }}</v-list-item-title>
                </v-list-item>
              </v-col>
              <v-col cols="12" md="3">
                <v-list-item>
                  <v-list-item-subtitle>Acertos</v-list-item-subtitle>
                  <v-list-item-title class="text-h6 text-success">{{ resultado.acertos }}</v-list-item-title>
                </v-list-item>
              </v-col>
              <v-col cols="12" md="3">
                <v-list-item>
                  <v-list-item-subtitle>Erros</v-list-item-subtitle>
                  <v-list-item-title class="text-h6 text-error">{{ resultado.erros }}</v-list-item-title>
                </v-list-item>
              </v-col>
            </v-row>
            <p class="text-body-1 font-weight-medium px-4 mt-4 mb-0">{{ incentivo }}</p>
          </v-card-text>
          <div v-if="comemorar" class="confetes-nota" aria-hidden="true"
            @animationend="comemorar = false" @animationcancel="comemorar = false">
            <span v-for="i in 8" :key="i" class="confete" :style="{ '--confete-i': i }"></span>
          </div>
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
import { computed, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ditadoService } from '@/services/ditadoService';
import { consumirTentativaPerfeita } from '@/utils/comemoracaoResultado';

const route = useRoute();
const router = useRouter();
const resultado = ref(null);
const carregando = ref(true);
const comemorar = ref(false);

const estrelas = computed(() => {
  const nota = resultado.value.nota;
  if (nota === 100) return 3;
  return nota < 40 ? 1 : 2;
});

const incentivo = computed(() => {
  const nota = resultado.value.nota;
  if (nota === 100) return 'Incrível! Você deve ser um gênio do português!';
  if (nota > 70) return 'Nossa, mas foi quase! Mais uma tentativa e você consegue!';
  if (nota >= 40) return 'Uau, você é esperto, hein? Ainda precisa estudar mais.';
  return 'Todo mundo erra de vez em quando. O importante é não desistir!';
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

onMounted(async () => {
  const tentativa = route.query.tentativa;
  const tentativaPerfeita = consumirTentativaPerfeita(tentativa);
  try {
    resultado.value = tentativa
      ? await ditadoService.obterMeuResultado(tentativa)
      : window.history.state?.resultado;
    if (!resultado.value) mostrarSnackbar('Resultado indisponível.', 'error');
    comemorar.value = tentativaPerfeita && resultado.value?.nota === 100 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    mostrarSnackbar('Resultado indisponível.', 'error');
  } finally {
    carregando.value = false;
  }
});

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

.estrelas-nota {
  display: inline-flex;
  gap: 3px;
  color: rgba(var(--v-theme-on-surface), 0.68);
}

.estrela-preenchida {
  color: #805300;
}

.confetes-nota {
  --duracao-confetes: 480ms;
  position: absolute;
  top: 108px;
  left: 106px;
  pointer-events: none;
}

.confete {
  --distancia-x: calc((var(--confete-i) - 4.5) * 19px);
  position: absolute;
  width: 6px;
  height: 9px;
  border-radius: 2px;
  background: #c18000;
  opacity: 0;
  animation: espalhar-confete var(--duracao-confetes) cubic-bezier(0.32, 0.72, 0, 1) both;
}

.confete:nth-child(2n) {
  background: #236e67;
}

.confete:nth-child(3n) {
  background: #7f4a87;
}

@keyframes espalhar-confete {
  0% {
    transform: scale(0.35);
  }
  18% {
    opacity: 1;
  }
  100% {
    transform: translate(var(--distancia-x), calc(-46px + var(--confete-i) * 5px))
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
