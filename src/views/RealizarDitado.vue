<template>
  <div class="realizar-ditado">
    <!-- Header -->
    <v-app-bar elevation="0" color="white" height="70" class="border-b">
      <v-container class="d-flex align-center justify-space-between">
        <div class="d-flex align-center">
          <v-icon size="24" class="mr-2">mdi-headphones</v-icon>
          <span class="text-h6 font-weight-bold"><span class="d-none d-sm-inline">Sessão de </span>Ditado<span class="d-none d-sm-inline"> • Aluno</span></span>
        </div>

        <div class="d-flex">
          <v-btn variant="text" prepend-icon="mdi-arrow-left" class="text-none" :disabled="submetendo" @click="voltarParaDitados">
            Voltar
          </v-btn>
          <v-btn variant="text" prepend-icon="mdi-exit-to-app" color="error" class="text-none" @click="sairDitado">
            Sair
          </v-btn>
        </div>
      </v-container>
    </v-app-bar>

    <!-- Loading -->
    <v-container v-if="carregando" class="py-12">
      <div class="text-center">
        <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
        <p class="text-grey mt-4">Carregando ditado...</p>
      </div>
    </v-container>

    <!-- Conteúdo Principal -->
    <v-container v-else class="py-8">
      <!-- Título e Informações -->
      <v-card class="mb-6" elevation="1">
        <v-card-text class="pa-6">
          <div class="d-flex align-start justify-space-between mb-2">
            <div>
              <h1 class="text-h4 font-weight-bold">{{ ditado?.titulo }}</h1>
            </div>
            <div class="d-flex align-center gap-2">
              <v-chip color="success" size="default" variant="flat">
                <v-avatar start>
                  <v-icon size="20">mdi-account</v-icon>
                </v-avatar>
                {{ authStore.usuario?.nome?.split(' ')[0] }} • {{ turma || '-' }}
              </v-chip>
            </div>
          </div>
          <p class="text-body-1 text-grey-darken-1 mb-0">
            Ouça as palavras e digite nos espaços vazios. Depois, clique em Submeter.
          </p>
        </v-card-text>
      </v-card>

      <v-card class="mb-6" color="white" elevation="1">
        <v-card-text class="pa-4">
          <h2 class="text-subtitle-1 font-weight-bold mb-2">Ouça o ditado</h2>
          <div class="controles-audio">
            <v-btn color="primary" variant="flat" class="acao-audio text-none"
              :prepend-icon="audioTocando ? 'mdi-pause' : 'mdi-play'" :aria-label="rotuloAudio"
              :disabled="!audioBase64" @click="alternarAudio">
              {{ rotuloAudio }}
            </v-btn>

            <v-menu v-model="menuVelocidade" location="bottom end" :offset="8"
              :close-on-content-click="false" transition="velocidade-popover">
              <template #activator="{ props }">
                <v-btn v-bind="props" variant="outlined" class="botao-velocidade text-none"
                  aria-haspopup="dialog" :disabled="!audioBase64">
                  Velocidade · {{ formatarVelocidade(velocidadeAudio) }}
                </v-btn>
              </template>
              <v-card class="ajuste-velocidade pa-4" elevation="6" role="dialog" aria-label="Velocidade do áudio">
                <strong class="valor-velocidade d-block text-center text-h6">{{ formatarVelocidade(velocidadeSelecionada) }}</strong>
                <input ref="seletorVelocidade" v-model.number="velocidadeSelecionada" type="range" min="75" max="125" step="5"
                  class="faixa-audio" aria-label="Velocidade do áudio"
                  :aria-valuetext="formatarVelocidade(velocidadeSelecionada)" @change="aplicarVelocidade">
                <div class="legendas-velocidade text-caption">
                  <span>Mais devagar</span>
                  <span>1×</span>
                  <span>Mais rápido</span>
                </div>
              </v-card>
            </v-menu>

            <div class="posicao-audio">
              <span class="text-caption" aria-hidden="true">{{ formatarTempo(tempoAtual) }}</span>
              <input type="range" class="faixa-audio" aria-label="Posição do áudio"
                min="0" :max="duracaoTotal || 1" step="any" :value="tempoAtual"
                :aria-valuetext="`${formatarTempo(tempoAtual)} de ${formatarTempo(duracaoTotal)}`"
                :disabled="!duracaoTotal || falhaAudio"
                @input="buscarPosicaoAudio($event.currentTarget.valueAsNumber)"
                @keydown.left.prevent="buscarPosicaoAudio(tempoAtual - 1)"
                @keydown.down.prevent="buscarPosicaoAudio(tempoAtual - 1)"
                @keydown.right.prevent="buscarPosicaoAudio(tempoAtual + 1)"
                @keydown.up.prevent="buscarPosicaoAudio(tempoAtual + 1)">
              <span class="text-caption" aria-hidden="true">{{ formatarTempo(duracaoTotal) }}</span>
            </div>
          </div>
          <p v-if="!audioBase64" class="text-body-2 mt-2 mb-0">O áudio deste ditado não está disponível.</p>
          <p v-else-if="falhaAudio" role="alert" class="text-body-2 text-error mt-2 mb-0">Não foi possível tocar o áudio.</p>
          <p v-else-if="carregandoAudio" role="status" class="text-body-2 mt-2 mb-0">Carregando áudio…</p>
        </v-card-text>
      </v-card>

      <!-- Texto do Ditado -->
      <v-card class="mb-6" elevation="1">
        <v-card-text class="pa-8">
          <div class="text-ditado">
            <template v-for="(segmento, index) in segmentos" :key="index">
              <!-- Texto fixo (segmentos sem segmentoId) -->
              <span v-if="segmento.segmentoId === null || segmento.segmentoId === undefined" class="texto-fixo">
                {{ segmento.conteudo }}
              </span>

              <!-- Lacuna para preenchimento (segmentos com segmentoId) -->
              <span v-else class="lacuna-container">
                <input v-model="respostas[segmento.segmentoId]" type="text" class="lacuna-input"
                  :placeholder="numeroDasLacunas[segmento.segmentoId]" @input="verificarPreenchimento" />
              </span>
            </template>
          </div>

          <!-- Info de preenchimento -->
          <v-alert v-if="!todasPreenchidas" type="info" variant="tonal" density="compact" class="mt-6">
            Você pode ouvir quantas vezes precisar.
          </v-alert>
        </v-card-text>
      </v-card>

      <!-- Ações -->
      <v-card elevation="1" class="mb-6">
        <v-card-actions class="pa-6 justify-space-between">
          <v-btn color="grey" variant="outlined" prepend-icon="mdi-eraser" class="text-none" @click="limparCampos">
            Limpar campos
          </v-btn>
          <v-btn color="primary" variant="flat" size="large" prepend-icon="mdi-send" class="text-none px-8"
            :disabled="!todasPreenchidas" :loading="submetendo" @click="submeterRespostas">
            Submeter respostas
          </v-btn>
        </v-card-actions>
      </v-card>

      <!-- Dicas de Ortografia -->
      <v-card v-if="ditado?.descricao" elevation="1">
        <v-card-title class="pa-4 bg-grey-lighten-5">
          <v-icon class="mr-2">mdi-lightbulb-on</v-icon>
          Dicas de ortografia
        </v-card-title>
        <v-card-text class="pa-6">
          <p class="text-body-1 mb-0">{{ ditado.descricao }}</p>
        </v-card-text>
      </v-card>
    </v-container>

    <audio ref="audioPlayer" :src="audioBase64 || undefined" hidden preload="metadata"
      :defaultPlaybackRate.prop="velocidadeAudio / 100" :playbackRate.prop="velocidadeAudio / 100"
      @play="inicioAudio" @playing="limparEsperaAudio" @waiting="aguardarAudio"
      @pause="pausarIndicadoresAudio" @error="registrarFalhaAudio"
      @durationchange="atualizarProgressoAudio" @timeupdate="atualizarProgressoAudio" @ended="finalizarAudio" />

    <!-- Snackbar -->
    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="3000">
      {{ snackbar.mensagem }}
    </v-snackbar>

    <!-- Dialog de Confirmação de Saída -->
    <v-dialog v-model="dialogSair" max-width="400">
      <v-card>
        <v-card-title class="bg-red-lighten-5 pa-4">
          <v-icon color="error" class="mr-2">mdi-alert</v-icon>
          Confirmar Saída
        </v-card-title>
        <v-card-text class="pa-6">
          <p class="text-body-1 mb-2">
            Tem certeza que deseja sair? Seu progresso será perdido.
          </p>
        </v-card-text>
        <v-card-actions class="pa-4 bg-grey-lighten-5">
          <v-btn variant="text" @click="dialogSair = false">
            Cancelar
          </v-btn>
          <v-spacer></v-spacer>
          <v-btn color="error" variant="flat" @click="confirmarSaida">
            Sair
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ditadoService } from '@/services/ditadoService'
import { marcarTentativaPerfeita } from '@/utils/comemoracaoResultado'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const audioPlayer = ref(null)
const ditado = ref(null)
const segmentos = ref([])
const respostas = ref({})
const carregando = ref(false)
const submetendo = ref(false)
const audioBase64 = ref(null)
const audioTocando = ref(false)
const audioFinalizado = ref(false)
const falhaAudio = ref(false)
const carregandoAudio = ref(false)
const menuVelocidade = ref(false)
const seletorVelocidade = ref(null)
const velocidadeAudio = ref(100)
const velocidadeSelecionada = ref(100)
const numeroVelocidade = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 })
const atrasoCarregamentoAudio = 300
let timerAudio = null

const rotuloAudio = computed(() => {
  if (falhaAudio.value) return 'Tentar de novo'
  if (audioTocando.value) return 'Pausar'
  return audioFinalizado.value ? 'Ouvir de novo' : 'Ouvir'
})
const tempoAtual = ref(0)
const duracaoTotal = ref(0)
const dialogSair = ref(false)

// Campos opcionais (ainda não implementados no backend)
const turma = ref('')

const snackbar = ref({
  show: false,
  mensagem: '',
  color: 'success'
})

const todasPreenchidas = computed(() => {
  const lacunas = segmentos.value.filter(s => s.segmentoId !== null && s.segmentoId !== undefined)
  if (lacunas.length === 0) return false

  return lacunas.every(lacuna => {
    const resposta = respostas.value[lacuna.segmentoId]
    return resposta && resposta.trim() !== ''
  })
})

const numeroDasLacunas = computed(() => {
  const mapa = {}
  let numero = 1
  segmentos.value.forEach(segmento => {
    if (segmento.segmentoId !== null && segmento.segmentoId !== undefined) {
      mapa[segmento.segmentoId] = `Palavra ${numero}`
      numero++
    }
  })
  return mapa
})

watch(menuVelocidade, async aberto => {
  if (!aberto) return
  velocidadeSelecionada.value = velocidadeAudio.value
  await nextTick()
  seletorVelocidade.value?.focus()
})

onMounted(carregarDitado)
onBeforeUnmount(() => {
  limparEsperaAudio()
  audioPlayer.value?.pause()
})

async function carregarDitado() {
  carregando.value = true
  try {
    const id = route.params.id
    const dados = await ditadoService.buscarParaRealizar(id)

    ditado.value = dados
    segmentos.value = dados.segmentos || []

    // Converter base64 para data URL se necessário
    if (dados.audioBase64) {
      // Verificar se já tem o prefixo data:
      if (dados.audioBase64.startsWith('data:')) {
        audioBase64.value = dados.audioBase64
      } else {
        // Tentar diferentes formatos de áudio
        audioBase64.value = `data:audio/mpeg;base64,${dados.audioBase64}`
      }
    }

    // Inicializar respostas apenas para segmentos com segmentoId
    segmentos.value
      .filter(s => s.segmentoId !== null && s.segmentoId !== undefined)
      .forEach(lacuna => {
        respostas.value[lacuna.segmentoId] = ''
      })
  } catch (erro) {
    console.error('Erro ao carregar ditado:', erro)
    mostrarSnackbar('Erro ao carregar ditado', 'error')
    setTimeout(() => router.push('/aluno'), 2000)
  } finally {
    carregando.value = false
  }
}

function formatarVelocidade(valor) {
  return `${numeroVelocidade.format(valor / 100)}×`
}

function aplicarVelocidade() {
  velocidadeAudio.value = velocidadeSelecionada.value
}

function aguardarAudio() {
  if (!audioTocando.value || timerAudio !== null || carregandoAudio.value) return
  timerAudio = setTimeout(() => {
    timerAudio = null
    carregandoAudio.value = true
  }, atrasoCarregamentoAudio)
}

function limparEsperaAudio() {
  clearTimeout(timerAudio)
  timerAudio = null
  carregandoAudio.value = false
}

function inicioAudio() {
  audioTocando.value = true
  aguardarAudio()
}

function pausarIndicadoresAudio() {
  audioTocando.value = false
  limparEsperaAudio()
}

function registrarFalhaAudio() {
  pausarIndicadoresAudio()
  falhaAudio.value = Boolean(audioBase64.value)
}

async function alternarAudio() {
  const audio = audioPlayer.value
  if (!audio || !audioBase64.value) return

  if (falhaAudio.value) {
    falhaAudio.value = false
    audio.load()
  } else if (!audio.paused) {
    audio.pause()
    pausarIndicadoresAudio()
    return
  }
  if (audioFinalizado.value) {
    audioFinalizado.value = false
    audio.currentTime = 0
  }

  try {
    const reproducao = audio.play()
    if (!audio.paused) inicioAudio()
    await reproducao
  } catch (erro) {
    if (erro.name !== 'AbortError') registrarFalhaAudio()
  }
}

function finalizarAudio() {
  pausarIndicadoresAudio()
  atualizarProgressoAudio()
  audioFinalizado.value = true
}

function formatarTempo(segundos) {
  const mins = Math.floor(segundos / 60)
  const secs = Math.floor(segundos % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function atualizarProgressoAudio() {
  const audio = audioPlayer.value
  if (!audio) return
  duracaoTotal.value = Number.isFinite(audio.duration) ? audio.duration : 0
  tempoAtual.value = audio.currentTime
}

function buscarPosicaoAudio(valor) {
  const audio = audioPlayer.value
  if (!audio || !duracaoTotal.value || falhaAudio.value) return

  const posicao = Math.min(Math.max(valor, 0), duracaoTotal.value)
  audio.currentTime = posicao
  tempoAtual.value = posicao
  audioFinalizado.value = posicao === duracaoTotal.value
}

function verificarPreenchimento() {
  // Método chamado a cada digitação para atualizar o estado
}

function limparCampos() {
  Object.keys(respostas.value).forEach(key => {
    respostas.value[key] = ''
  })
  mostrarSnackbar('Campos limpos', 'info')
}

async function submeterRespostas() {
  // 1. Validação básica (mantida do seu código)
  if (!todasPreenchidas.value) {
    mostrarSnackbar('Por favor, preencha todas as lacunas', 'warning')
    return
  }

  submetendo.value = true

  try {
    const id = route.params.id

    // 2. CORREÇÃO DO FORMATO: 
    // Usamos 'textoDigitado' (padrão mais comum) em vez de 'resposta'.
    // E parseamos o ID para garantir que é número.
    const respostasArray = Object.entries(respostas.value).map(([segmentoId, valor]) => ({
      segmentoId: parseInt(segmentoId),
      resposta: valor
    }))

    // 3. ENVIO:
    // O backend DEVE retornar o objeto da tentativa criada (incluindo o ID dela)
    const resultado = await ditadoService.submeterResposta(id, respostasArray)

    mostrarSnackbar('Respostas submetidas com sucesso!', 'success')
    
    // Navegar para a tela de resultado do aluno passando os dados via state
    setTimeout(() => {
      if (resultado.nota === 100) marcarTentativaPerfeita(resultado.respostaDitadoId)
      router.push({
        path: '/resultado-aluno',
        query: { tentativa: resultado.respostaDitadoId },
        state: { resultado }
      })
    }, 1500)
  } catch (erro) {
    console.error('Erro ao submeter:', erro)

    if (erro.response?.data?.errors) {
      const erros = erro.response.data.errors
      const msg = Object.values(erros).flat().join(', ')
      mostrarSnackbar(msg, 'error')
    } else {
      mostrarSnackbar('Erro ao processar respostas. Tente novamente.', 'error')
    }
  } finally {
    submetendo.value = false
  }
}

function sairDitado() {
  dialogSair.value = true
}

function voltarParaDitados() {
  if (Object.values(respostas.value).some(resposta => resposta?.trim())) {
    sairDitado()
  } else {
    confirmarSaida()
  }
}

function confirmarSaida() {
  dialogSair.value = false
  router.push('/aluno')
}

function mostrarSnackbar(mensagem, cor = 'success') {
  snackbar.value = {
    show: true,
    mensagem,
    color: cor
  }
}
</script>

<style scoped>
.realizar-ditado {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.border-b {
  border-bottom: 1px solid #e0e0e0;
}

.gap-4 {
  gap: 16px;
}

.gap-3 {
  gap: 12px;
}

.gap-2 {
  gap: 8px;
}

.text-ditado {
  font-size: 1.25rem;
  line-height: 2.5;
  color: #424242;
  font-weight: 400;
}

.texto-fixo {
  color: #616161;
}

.lacuna-container {
  display: inline-block;
  margin: 0 4px;
}

.lacuna-input {
  border: none;
  border-bottom: 2px solid #1976d2;
  background-color: transparent;
  font-size: 1.25rem;
  font-weight: 500;
  color: #000;
  min-width: 60px;
  max-width: 200px;
  width: auto;
  height: 2.2rem;
  text-align: center;
  outline: none;
  transition: border-color 0.3s;
}

.lacuna-input:focus {
  border-bottom-color: #1565c0;
  background-color: #e3f2fd;
}

.lacuna-input::placeholder {
  color: #9e9e9e;
  font-weight: 400;
  font-size: 1rem;
}

.controles-audio {
  display: grid;
  grid-template-areas: "acao posicao velocidade";
  grid-template-columns: 9rem minmax(0, 1fr) max-content;
  align-items: center;
  gap: 8px 16px;
}

.acao-audio {
  grid-area: acao;
  width: 100%;
  padding-inline: 8px;
}

.botao-velocidade {
  grid-area: velocidade;
  font-variant-numeric: tabular-nums;
}

.acao-audio,
.botao-velocidade {
  min-height: 48px;
}

.posicao-audio {
  grid-area: posicao;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  font-variant-numeric: tabular-nums;
}

.faixa-audio {
  width: 100%;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  accent-color: rgb(var(--v-theme-primary));
}

.ajuste-velocidade {
  width: min(18rem, calc(100vw - 32px));
  color: rgb(var(--v-theme-on-surface));
}

.valor-velocidade {
  font-variant-numeric: tabular-nums;
}

.legendas-velocidade {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 4px;
  align-items: start;
}

.legendas-velocidade span:nth-child(2)::before {
  display: block;
  width: 1px;
  height: 5px;
  margin: -4px auto 2px;
  background: currentColor;
  content: "";
}

.legendas-velocidade span:last-child {
  text-align: end;
}

@media (max-width: 599px) {
  .controles-audio {
    grid-template-areas: "acao velocidade" "posicao posicao";
    grid-template-columns: minmax(0, 9rem) minmax(0, 1fr);
    gap: 4px 8px;
  }

  .botao-velocidade {
    padding-inline: 8px;
    white-space: normal;
  }
}

:global(.velocidade-popover-enter-active) {
  --tempo-popover: 160ms;
  --curva-popover: cubic-bezier(0.16, 1, 0.3, 1);
}

:global(.velocidade-popover-leave-active) {
  --tempo-popover: 120ms;
  --curva-popover: cubic-bezier(0.4, 0, 1, 1);
  pointer-events: none;
}

:global(.velocidade-popover-enter-active),
:global(.velocidade-popover-leave-active) {
  transition: opacity var(--tempo-popover) var(--curva-popover), transform var(--tempo-popover) var(--curva-popover);
}

:global(.velocidade-popover-enter-from),
:global(.velocidade-popover-leave-to) {
  opacity: 0;
  transform: translateY(-4px) scale(0.95);
}

@media (prefers-reduced-motion: reduce) {
  :global(.velocidade-popover-enter-active),
  :global(.velocidade-popover-leave-active) {
    transition: none;
  }
}
</style>
