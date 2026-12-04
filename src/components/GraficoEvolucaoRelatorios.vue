<template>
  <div class="grafico">
    <canvas ref="canvas" :class="{ compacto: periodos.length < 3, selecionavel: detalhe }" aria-hidden="true"
      @pointermove="mostrarDetalhe" @pointerleave="detalhe = null" @click="abrirRespostas" />
    <div v-if="detalhe" class="detalhe-ponto" aria-hidden="true" :style="{ left: detalhe.x + 'px', top: detalhe.y + 'px' }">
      <strong>{{ rotuloPeriodo(detalhe.periodo) }}</strong>
      <p v-for="linha in detalhe.linhas" :key="linha.serie">
        {{ linha.serie }} · <strong>{{ percentual.format(linha.acertoMedio) }}%</strong>
        · {{ numero.format(linha.respostasAvaliadas) }} {{ linha.respostasAvaliadas === 1 ? 'resposta' : 'respostas' }}
      </p>
      <p>Clique no ponto para ver as respostas.</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  pontos: { type: Array, required: true },
  referencia: { type: Array, default: () => [] },
  agrupamento: { type: String, required: true },
  rotuloPonto: { type: String, default: '' },
  seriesCoincidem: { type: Boolean, default: false },
  nomeSerie: { type: String, required: true },
  nomeReferencia: { type: String, required: true },
  rotuloPeriodo: { type: Function, required: true },
})
const emit = defineEmits(['selecionar'])
const canvas = ref(null)
const dataCurta = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const mesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const percentual = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const detalhe = ref(null)
let alvos = []
function mostrarDetalhe(evento) {
  const area = canvas.value.getBoundingClientRect()
  const x = evento.clientX - area.left
  const y = evento.clientY - area.top
  let proximo
  let distancia = 16
  for (const alvo of alvos) {
    const atual = Math.hypot(x - alvo.x, y - alvo.y)
    if (atual < distancia) {
      distancia = atual
      proximo = alvo
    }
  }
  if (!proximo) {
    detalhe.value = null
    return
  }
  const { periodo } = proximo
  const largura = Math.min(280, area.width)
  detalhe.value = {
    periodo, x: Math.max(0, Math.min(proximo.x - largura / 2, area.width - largura)),
    y: proximo.y < area.height / 2 ? proximo.y + 12 : Math.max(0, proximo.y - 105),
    linhas: alvos.filter(alvo => alvo.periodo === periodo),
  }
  return proximo
}
function abrirRespostas(evento) {
  const ponto = mostrarDetalhe(evento)
  if (ponto) emit('selecionar', ponto)
}
const periodos = computed(() => [...new Set(
  [...props.pontos, ...props.referencia].map(ponto => ponto.periodo)
)].sort())
let observador

function desenhar() {
  detalhe.value = null
  alvos = []
  const elemento = canvas.value
  if (!elemento || !periodos.value.length || !elemento.clientWidth) return
  const { clientWidth: largura, clientHeight: altura } = elemento
  const escala = window.devicePixelRatio || 1
  elemento.width = largura * escala
  elemento.height = altura * escala
  const contexto = elemento.getContext('2d')
  contexto.scale(escala, escala)

  const valores = [...props.pontos, ...props.referencia].map(p => p.acertoMedio)
  const total = periodos.value.length
  const esquerda = 42
  const direita = largura - 24
  const distancia = (direita - esquerda) / Math.max(1, total - 1)
  const piso = Math.max(0, Math.floor(Math.min(...valores) / 10) * 10 - 10)
  const teto = Math.min(100, Math.ceil(Math.max(...valores) / 10) * 10 + 10)
  const x = i => total > 1 ? esquerda + i * distancia : (esquerda + direita) / 2
  const y = valor => 12 + (teto - valor) * (altura - 44) / (teto - piso)

  contexto.font = '12px Aptos, Segoe UI, sans-serif'
  contexto.fillStyle = '#4d5867'
  contexto.strokeStyle = '#d6dee8'
  for (let valor = piso; valor <= teto; valor += teto - piso > 60 ? 20 : 10) {
    contexto.beginPath()
    contexto.moveTo(esquerda, y(valor))
    contexto.lineTo(direita, y(valor))
    contexto.stroke()
    contexto.fillText(valor + '%', 0, y(valor) + 4)
  }

  contexto.textAlign = 'center'
  let ultimoRotulo = -Infinity
  periodos.value.forEach((periodo, i) => {
    const posicao = x(i)
    if (i === total - 1 || (posicao - ultimoRotulo >= 44 && direita - posicao >= 44)) {
      const formato = props.agrupamento === 'mes' ? mesCurto : dataCurta
      contexto.fillText(formato.format(new Date(periodo)), posicao, altura - 8)
      ultimoRotulo = posicao
    }
  })

  const raio = Math.min(3, distancia / 3)
  const posicoes = new Map(periodos.value.map((periodo, i) => [periodo, x(i)]))
  alvos = [
    ...props.pontos.map(ponto => ({ ...ponto, serie: props.nomeSerie })),
    ...props.referencia.map(ponto => ({ ...ponto, serie: props.nomeReferencia, referencia: true })),
  ].map(ponto => ({ ...ponto, x: posicoes.get(ponto.periodo), y: y(ponto.acertoMedio) }))
  function desenharSerie(pontos, cor, { espessura = 2, destacar = false, raioPonto = raio } = {}) {
    if (!pontos.length) return
    contexto.strokeStyle = cor
    contexto.lineWidth = espessura
    contexto.beginPath()
    pontos.forEach(({ periodo, acertoMedio }, i) => {
      const posicao = posicoes.get(periodo)
      if (i === 0) contexto.moveTo(posicao, y(acertoMedio))
      else contexto.lineTo(posicao, y(acertoMedio))
    })
    contexto.stroke()
    contexto.lineWidth = Math.min(2, raio)
    contexto.fillStyle = '#fcfdff'
    pontos.forEach(({ periodo, acertoMedio }) => {
      contexto.beginPath()
      if (destacar) {
        contexto.arc(posicoes.get(periodo), y(acertoMedio), 7, 0, 2 * Math.PI)
        contexto.fillStyle = '#fcfdff'
        contexto.fill()
        contexto.beginPath()
        contexto.fillStyle = cor
      }
      contexto.arc(posicoes.get(periodo), y(acertoMedio), destacar ? 5 : raioPonto, 0, 2 * Math.PI)
      contexto.fill()
      contexto.stroke()
    })
  }
  desenharSerie(props.referencia, '#8d4b29',
    props.seriesCoincidem ? { espessura: 5, raioPonto: 6 } : {})
  desenharSerie(props.pontos, '#127873', { destacar: Boolean(props.rotuloPonto) })
  if (props.rotuloPonto) {
    const ponto = props.pontos[0]
    const px = posicoes.get(ponto.periodo)
    const py = y(ponto.acertoMedio)
    contexto.font = '600 12px Aptos, Segoe UI, sans-serif'
    const tamanho = contexto.measureText(props.rotuloPonto).width
    const centro = Math.max(esquerda + tamanho / 2 + 6, Math.min(px, largura - tamanho / 2 - 6))
    const base = py >= 36 ? py - 13 : py + 24
    contexto.fillStyle = '#fcfdff'
    contexto.fillRect(centro - tamanho / 2 - 5, base - 12, tamanho + 10, 16)
    contexto.fillStyle = '#127873'
    contexto.fillText(props.rotuloPonto, centro, base)
  }
}

onMounted(() => {
  observador = new ResizeObserver(desenhar)
  observador.observe(canvas.value)
})
onUnmounted(() => observador?.disconnect())
watch(() => [props.pontos, props.referencia, props.agrupamento, props.rotuloPonto, props.seriesCoincidem],
  desenhar, { flush: 'post' })
</script>

<style scoped>
canvas { display: block; width: 100%; height: 232px; }
canvas.compacto { height: 156px; }
canvas.selecionavel { cursor: pointer; }
.grafico { position: relative; }
.detalhe-ponto { position: absolute; width: min(280px, 100%); padding: 8px 10px; z-index: 1;
  pointer-events: none; background: #fcfdff; color: #162e48; border: 1px solid #8aa4b6; border-radius: 6px;
  box-shadow: 0 2px 5px #162e4826; font-size: .8125rem; overflow-wrap: anywhere; }
.detalhe-ponto p { margin: 2px 0 0; }
@media print { .detalhe-ponto { display: none; } }
</style>
