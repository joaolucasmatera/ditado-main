import { defineStore } from 'pinia'
import { ref } from 'vue'
import { usuarioService } from '@/services/usuarioService'

export const useSolicitacoesAcessoStore = defineStore('solicitacoesAcesso', () => {
  const solicitacoesPendentes = ref([])
  const carregando = ref(false)
  let ultimaConsulta = 0

  async function carregar(usuarioId) {
    const consulta = ++ultimaConsulta
    solicitacoesPendentes.value = []
    carregando.value = Boolean(usuarioId)
    if (!usuarioId) return

    const dados = await usuarioService.listarSolicitacoesPendentes()
    if (consulta !== ultimaConsulta) return
    solicitacoesPendentes.value = dados
    carregando.value = false
  }

  return { solicitacoesPendentes, carregando, carregar }
})
