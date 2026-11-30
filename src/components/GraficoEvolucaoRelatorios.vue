<template><canvas ref="canvas" :class="{ compacto: pontos.length < 3 }" aria-hidden="true" /></template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'

const { pontos } = defineProps({ pontos: { type: Array, required: true } })
const canvas = ref(null)
const dataCurta = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
let observador

function desenhar() {
  const elemento = canvas.value
  if (!elemento || !pontos.length || !elemento.clientWidth) return
  const { clientWidth: largura, clientHeight: altura } = elemento
  const escala = window.devicePixelRatio || 1
  elemento.width = largura * escala
  elemento.height = altura * escala
  const contexto = elemento.getContext('2d')
  contexto.scale(escala, escala)

  const valores = pontos.map(p => p.acertoMedio)
  const instantes = pontos.map(p => Date.parse(p.periodo))
  const duracao = instantes.at(-1) - instantes[0]
  const esquerda = 42
  const direita = largura - 20
  const piso = Math.max(0, Math.floor(Math.min(...valores) / 10) * 10 - 10)
  const teto = Math.min(100, Math.ceil(Math.max(...valores) / 10) * 10 + 10)
  const x = i => duracao ? esquerda + (instantes[i] - instantes[0]) * (direita - esquerda) / duracao : (esquerda + direita) / 2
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
  instantes.forEach((instante, i) => {
    const posicao = x(i)
    if (i === instantes.length - 1 || (posicao - ultimoRotulo >= 44 && direita - posicao >= 44)) {
      contexto.fillText(dataCurta.format(instante), posicao, altura - 8)
      ultimoRotulo = posicao
    }
  })

  contexto.strokeStyle = '#127873'
  contexto.lineWidth = 2
  contexto.beginPath()
  valores.forEach((valor, i) => {
    if (i && instantes[i] - instantes[i - 1] <= 7 * 86400000) contexto.lineTo(x(i), y(valor))
    else contexto.moveTo(x(i), y(valor))
  })
  contexto.stroke()
  contexto.fillStyle = '#fcfdff'
  valores.forEach((valor, i) => {
    contexto.beginPath()
    contexto.arc(x(i), y(valor), 3, 0, 2 * Math.PI)
    contexto.fill()
    contexto.stroke()
  })
}

onMounted(() => {
  observador = new ResizeObserver(desenhar)
  observador.observe(canvas.value)
})
onUnmounted(() => observador?.disconnect())
watch(() => pontos, desenhar, { flush: 'post' })
</script>

<style scoped>
canvas { display: block; width: 100%; height: 232px; }
canvas.compacto { height: 156px; }
</style>
