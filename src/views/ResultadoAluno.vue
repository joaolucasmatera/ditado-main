<template>
  <v-container>
    <div v-if="carregando" class="text-center py-12">
      <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
      <p class="text-grey mt-4">Carregando resultado...</p>
    </div>

    <v-row v-else-if="resultado">
      <v-col cols="12">
        <!-- Card de Nota Perfeita -->
        <v-card v-if="resultado.nota === 100" elevation="4" class="mb-6 perfection-card">
          <v-card-text class="pa-8 text-center">
            <div class="trophy-container">
              <v-icon size="80" color="amber-darken-1" class="trophy-icon">mdi-trophy</v-icon>
            </div>
            <h2 class="text-h4 font-weight-bold mt-4 mb-2 text-amber-darken-2">🎉 Nota Perfeita! 🎉</h2>
            <p class="text-h6 mb-3">Você acertou todas as palavras!</p>
            <div class="stars-container">
              <v-icon v-for="i in 3" :key="i" size="32" color="amber" class="star-icon">mdi-star</v-icon>
            </div>
          </v-card-text>
        </v-card>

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
                  <v-list-item-title class="text-h4 font-weight-bold" :class="obterCorNota(resultado.nota)">
                    {{ resultado.nota?.toFixed(1) }}%
                  </v-list-item-title>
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
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ditadoService } from '@/services/ditadoService';

const route = useRoute();
const router = useRouter();
const resultado = ref(null);
const carregando = ref(true);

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
  try {
    resultado.value = route.query.tentativa
      ? await ditadoService.obterMeuResultado(route.query.tentativa)
      : window.history.state?.resultado;
    if (!resultado.value) mostrarSnackbar('Resultado indisponível.', 'error');
  } catch {
    mostrarSnackbar('Resultado indisponível.', 'error');
  } finally {
    carregando.value = false;
  }
});

function obterCorNota(nota) {
  if (nota >= 80) return 'success';
  if (nota >= 60) return 'warning';
  return 'error';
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

/* Card de nota perfeita */
.perfection-card {
  background: linear-gradient(135deg, #fff9c4 0%, #fff59d 100%);
  border: 2px solid #ffc107;
  position: relative;
  overflow: hidden;
}

.perfection-card::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255, 193, 7, 0.1) 0%, transparent 70%);
  animation: shimmer 3s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(10%, 10%);
  }
}

.trophy-container {
  position: relative;
  display: inline-block;
}

.trophy-icon {
  animation: float 2s ease-in-out infinite;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
}

.stars-container {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
}

.star-icon {
  animation: pulse 1.5s ease-in-out infinite;
}

.star-icon:nth-child(2) {
  animation-delay: 0.3s;
}

.star-icon:nth-child(3) {
  animation-delay: 0.6s;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.15);
  }
}
</style>
