<template>
  <canvas ref="canvas" :class="{ compacto: pontos.length < 3 }" aria-hidden="true" />
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  pontos: { type: Array, required: true },
  agrupamento: { type: String, required: true },
})
const canvas = ref(null)
const dataCurta = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const mesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
const datas = computed(() => props.pontos.map(ponto => new Date(ponto.periodo)))
let observador

function desenhar() {
  const elemento = canvas.value
  if (!elemento || !props.pontos.length || !elemento.clientWidth) return
  const { clientWidth: largura, clientHeight: altura } = elemento
  const escala = window.devicePixelRatio || 1
  elemento.width = largura * escala
  elemento.height = altura * escala
  const contexto = elemento.getContext('2d')
  contexto.scale(escala, escala)

  const valores = props.pontos.map(p => p.acertoMedio)
  const esquerda = 42
  const direita = largura - 24
  const distancia = (direita - esquerda) / Math.max(1, valores.length - 1)
  const piso = Math.max(0, Math.floor(Math.min(...valores) / 10) * 10 - 10)
  const teto = Math.min(100, Math.ceil(Math.max(...valores) / 10) * 10 + 10)
  const x = i => valores.length > 1 ? esquerda + i * distancia : (esquerda + direita) / 2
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
  datas.value.forEach((data, i) => {
    const posicao = x(i)
    if (i === valores.length - 1 || (posicao - ultimoRotulo >= 44 && direita - posicao >= 44)) {
      const formato = props.agrupamento === 'mes' ? mesCurto : dataCurta
      contexto.fillText(formato.format(data), posicao, altura - 8)
      ultimoRotulo = posicao
    }
  })

  contexto.strokeStyle = '#127873'
  contexto.lineWidth = 2
  contexto.beginPath()
  contexto.moveTo(x(0), y(valores[0]))
  for (let i = 1; i < valores.length; i++) contexto.lineTo(x(i), y(valores[i]))
  contexto.stroke()
  const raio = Math.min(3, distancia / 3)
  contexto.lineWidth = Math.min(2, raio)
  contexto.fillStyle = '#fcfdff'
  valores.forEach((valor, i) => {
    contexto.beginPath()
    contexto.arc(x(i), y(valor), raio, 0, 2 * Math.PI)
    contexto.fill()
    contexto.stroke()
  })
}

onMounted(() => {
  observador = new ResizeObserver(desenhar)
  observador.observe(canvas.value)
})
onUnmounted(() => observador?.disconnect())
watch([datas, () => props.agrupamento], desenhar, { flush: 'post' })
</script>

<style scoped>
canvas { display: block; width: 100%; height: 232px; }
canvas.compacto { height: 156px; }
</style>
