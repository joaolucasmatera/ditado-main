import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { usuarioService } from '@/services/usuarioService'

function normalizarTipoUsuario(tipo) {
  const mapa = {
    1: 'Administrador',
    2: 'Professor',
    3: 'Aluno',
    4: 'AcessoSolicitado',
    '1': 'Administrador',
    '2': 'Professor',
    '3': 'Aluno',
    '4': 'AcessoSolicitado',
    Admin: 'Administrador',
    Administrador: 'Administrador',
    Professor: 'Professor',
    Aluno: 'Aluno',
    AcessoSolicitado: 'AcessoSolicitado'
  }

  return mapa[String(tipo)] ?? tipo
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || null)
  const usuario = ref(JSON.parse(localStorage.getItem('usuario') || 'null'))
  let entradaRecente = false

  if (token.value) {
    console.log('[Auth] Token carregado do localStorage:', token.value.substring(0, 20) + '...')
  } else {
    console.warn('[Auth] ⚠️ Nenhum token no localStorage')
  }

  const estaAutenticado = computed(() => !!token.value)
  const tipoUsuario = computed(() => normalizarTipoUsuario(usuario.value?.tipo))
  const ehAdministrador = computed(() => tipoUsuario.value === 'Administrador')
  const ehProfessor = computed(() => tipoUsuario.value === 'Professor')
  const ehAluno = computed(() => tipoUsuario.value === 'Aluno')

  async function login(login, senha) {
    const resposta = await usuarioService.login(login, senha)
    definirUsuario(resposta.usuario, resposta.token)
    return true
  }

  async function loginAluno(matriculaOuCodigo, pin) {
    const resposta = await usuarioService.loginAluno(matriculaOuCodigo, pin)
    definirUsuario(resposta.usuario, resposta.token)
    return true
  }

  async function configurarPrimeiroAcessoAluno(matriculaOuCodigo, pin) {
    return usuarioService.configurarPrimeiroAcessoAluno(matriculaOuCodigo, pin)
  }

  async function verificarPrimeiroAcessoAluno(matriculaOuCodigo) {
    return usuarioService.verificarPrimeiroAcessoAluno(matriculaOuCodigo)
  }


  function logout() {
    entradaRecente = false
    token.value = null
    usuario.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
  }

  async function atualizarUsuario(id, dados) {
    try {
      const usuarioAtualizado = await usuarioService.atualizar(id, dados)
      usuario.value = usuarioAtualizado
      localStorage.setItem('usuario', JSON.stringify(usuarioAtualizado))
      return usuarioAtualizado
    } catch (erro) {
      console.error('Erro ao atualizar usuário:', erro)
      throw erro
    }
  }

  function definirUsuario(novoUsuario, novoToken) {
    entradaRecente = true
    usuario.value = novoUsuario
    token.value = novoToken
    localStorage.setItem('token', novoToken)
    localStorage.setItem('usuario', JSON.stringify(novoUsuario))
  }

  function consumirEntradaRecente() {
    const ocorreuEntrada = entradaRecente
    entradaRecente = false
    return ocorreuEntrada
  }

  return {
    token,
    usuario,
    estaAutenticado,
    tipoUsuario,
    ehAdministrador,
    ehProfessor,
    ehAluno,
    login,
    loginAluno,
    verificarPrimeiroAcessoAluno,
    configurarPrimeiroAcessoAluno,
    logout,
    consumirEntradaRecente,
    atualizarUsuario,
    definirUsuario
  }
})
