<template>
  <v-app>
    <!-- Barra superior -->
    <v-app-bar elevation="0" color="white" height="70">
      <v-container class="d-flex align-center justify-space-between">
        <div class="d-flex align-center">
          <v-icon size="30" class="mr-2">mdi-book-open-page-variant</v-icon>
          <span class="text-h5 font-weight-bold">Ditado</span>
        </div>
      </v-container>
    </v-app-bar>

    <!-- Conteúdo principal -->
    <v-main class="bg-grey-lighten-4">
      <v-container class="py-12">
        <v-card
          class="mx-auto pa-8"
          max-width="500"
          elevation="2"
        >
          <div class="text-center mb-8">
            <h1 class="text-h4 font-weight-bold mb-2">Entrar no Ditado</h1>
            <p class="text-body-1 text-grey-darken-1">
              {{ perfil ? 'Digite suas credenciais para continuar' : 'Escolha como deseja entrar' }}
            </p>
          </div>

          <div class="mb-6">
            <GuiaAjuda tipo="login" />
          </div>

          <div class="perfil-opcoes mb-6" role="group" aria-label="Escolha seu perfil">
            <v-btn :color="perfil === 'professor' ? 'primary' : undefined" :variant="perfil === 'professor' ? 'flat' : 'outlined'"
              :aria-pressed="perfil === 'professor'" class="text-none" @click="selecionarPerfil('professor')">
              Professor
            </v-btn>
            <v-btn :color="perfil === 'aluno' ? 'primary' : undefined" :variant="perfil === 'aluno' ? 'flat' : 'outlined'"
              :aria-pressed="perfil === 'aluno'" class="text-none" @click="selecionarPerfil('aluno')">
              Aluno
            </v-btn>
          </div>

          <v-form v-if="perfil" :key="perfil" validate-on="submit" @submit.prevent="fazerLogin" ref="formulario">
            <p class="text-body-2 text-medium-emphasis mb-4" role="status">
              Entrando como {{ perfil === 'professor' ? 'professor' : 'aluno' }}
            </p>
            <!-- Campo Login -->
            <div v-if="perfil === 'professor'" class="mb-6">
              <label class="text-body-2 text-grey-darken-2 mb-2 d-block">
                Email
              </label>
              <v-text-field
                v-model="login"
                ref="campoLogin"
                placeholder="seu@email.com"
                variant="outlined"
                density="comfortable"
                :rules="[regras.obrigatorio]"
                hide-details="auto"
              />
            </div>

            <!-- Campo Senha -->
            <div v-if="perfil === 'professor'" class="mb-8">
              <label class="text-body-2 text-grey-darken-2 mb-2 d-block">
                Senha
              </label>
              <v-text-field
                v-model="senha"
                placeholder="Digite sua senha"
                :type="mostrarSenha ? 'text' : 'password'"
                variant="outlined"
                density="comfortable"
                :append-inner-icon="mostrarSenha ? 'mdi-eye-off' : 'mdi-eye'"
                @click:append-inner="mostrarSenha = !mostrarSenha"
                :rules="[regras.obrigatorio]"
                hide-details="auto"
              />
            </div>
            <template v-else>
              <div v-if="!primeiroAcesso || !primeiroAcessoEtapa" class="mb-6">
                <label class="text-body-2 text-grey-darken-2 mb-2 d-block">Matrícula ou código de entrada</label>
                <v-text-field ref="campoMatricula" v-model="matriculaOuCodigo" placeholder="Matrícula ou código de entrada" variant="outlined" density="comfortable" :rules="[regras.obrigatorio]" hide-details="auto" />
                <p class="text-caption text-grey-darken-1 mt-2">O código de entrada identifica a escola, a turma e o número na chamada. Ex.: <strong>E12-T34-N003</strong></p>
              </div>
              <div v-if="!primeiroAcesso || primeiroAcessoEtapa" class="mb-8">
                <p v-if="primeiroAcessoEtapa" class="text-body-2 text-grey-darken-1 mb-4">Identificador confirmado. Agora crie seu PIN para acessar como aluno.</p>
                <label class="text-body-2 text-grey-darken-2 mb-2 d-block">{{ primeiroAcesso ? 'Criar PIN' : 'PIN' }}</label>
                <v-text-field v-model="pin" type="password" :placeholder="primeiroAcesso ? 'Crie seu PIN (mínimo 4 caracteres)' : 'Informe seu PIN'" variant="outlined" density="comfortable" :rules="[regras.obrigatorio, regras.pin]" hide-details="auto" />
              </div>
            </template>


            <!-- Botão Entrar -->
            <v-btn
              type="submit"
              color="primary"
              size="large"
              block
              :loading="carregando"
              class="mb-4 text-none"
              prepend-icon="mdi-login"
            >
              {{ perfil === 'professor' ? 'Entrar como professor' : (primeiroAcesso && !primeiroAcessoEtapa ? 'Continuar' : primeiroAcesso ? 'Criar PIN' : 'Entrar como aluno') }}
            </v-btn>
            <!-- Link Cadastro -->
            <div v-if="!(perfil === 'aluno' && primeiroAcesso)" class="text-center">
              <span class="text-body-2 text-grey-darken-1">
                Não tem conta? 
              </span>
              <a
                :href="router.resolve(linkCadastro).href"
                class="text-primary text-decoration-none font-weight-medium"
                @mousedown.prevent="abrirCadastro"
                @click.prevent="abrirCadastro"
              >
                Cadastre-se
              </a>
            </div>
          </v-form>

          <!-- Alertas -->
          <v-alert
            v-if="erro"
            role="alert"
            aria-live="assertive"
            type="error"
            class="mt-6"
            variant="tonal"
            closable
            @click:close="erro = null"
          >
            {{ erro }}
          </v-alert>
        </v-card>

        <!-- Rodapé informativo -->
        <div class="text-center mt-8">
          <v-card class="d-inline-flex align-center pa-3 mr-4" elevation="0" color="success-lighten-5">
            <v-icon color="success" class="mr-2">mdi-lock-check</v-icon>
            <span class="text-body-2">Seus dados estão seguros</span>
          </v-card>
          
          <v-card class="d-inline-flex align-center pa-3" elevation="0" color="info-lighten-5">
            <v-icon color="info" class="mr-2">mdi-volume-high</v-icon>
            <span class="text-body-2">Ouvimos melhor com fones de ouvido</span>
          </v-card>
        </div>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import GuiaAjuda from '@/components/GuiaAjuda.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const login = ref('')
const senha = ref('')
const matriculaOuCodigo = ref('')
const pin = ref('')
const perfil = ref(route.query.perfil === 'aluno' ? 'aluno' : null)
const primeiroAcesso = ref(route.query.primeiroAcesso === '1')
const primeiroAcessoEtapa = ref(false)
const mostrarSenha = ref(false)
const carregando = ref(false)
const erro = ref(null)
const formulario = ref(null)
const campoLogin = ref(null)
const campoMatricula = ref(null)

const linkCadastro = computed(() => perfil.value === 'aluno'
  ? { name: 'Login', query: { perfil: 'aluno', primeiroAcesso: '1' } }
  : { name: 'Cadastro' })

const regras = {
  obrigatorio: v => !!v || 'Campo obrigatório',
  pin: v => String(v || '').length >= 4 || 'O PIN deve ter no mínimo 4 caracteres'
}

function limparFormulario() {
  formulario.value?.resetValidation()
  login.value = ''
  senha.value = ''
  matriculaOuCodigo.value = ''
  pin.value = ''
  primeiroAcesso.value = false
  primeiroAcessoEtapa.value = false
  erro.value = null
}

function selecionarPerfil(novoPerfil) {
  if (perfil.value === novoPerfil) return
  limparFormulario()
  perfil.value = novoPerfil
  router.replace({
    name: 'Login',
    query: novoPerfil === 'aluno' ? { perfil: 'aluno' } : {}
  })
}

function abrirCadastro() {
  if (perfil.value === 'professor') {
    router.push({ name: 'Cadastro' })
    return
  }
  if (primeiroAcesso.value) return
  primeiroAcesso.value = true
  primeiroAcessoEtapa.value = false
  pin.value = ''
  erro.value = null
  router.push(linkCadastro.value)
}

watch(perfil, async novoPerfil => {
  if (!novoPerfil) return
  await nextTick()
  formulario.value?.resetValidation()
  ;(novoPerfil === 'professor' ? campoLogin : campoMatricula).value?.focus()
}, { immediate: true })

function redirecionarUsuario() {
  if (authStore.ehAdministrador) router.push('/admin')
  else if (authStore.ehProfessor) router.push('/professor')
  else if (authStore.ehAluno) router.push('/aluno')
  else router.push('/')
}

async function fazerLogin() {
  const { valid } = await formulario.value.validate()
  
  if (!valid) return
  
  carregando.value = true
  erro.value = null
  
  try {
    if (perfil.value === 'aluno' && primeiroAcesso.value) {
      if (!primeiroAcessoEtapa.value) {
        await authStore.verificarPrimeiroAcessoAluno(matriculaOuCodigo.value)
        primeiroAcessoEtapa.value = true
        pin.value = ''
        return
      }
      await authStore.configurarPrimeiroAcessoAluno(matriculaOuCodigo.value, pin.value)
      await authStore.loginAluno(matriculaOuCodigo.value, pin.value)
      erro.value = null
      primeiroAcesso.value = false
      primeiroAcessoEtapa.value = false
      pin.value = ''
      redirecionarUsuario()
      return
    }
    if (perfil.value === 'aluno') await authStore.loginAluno(matriculaOuCodigo.value, pin.value)
    else await authStore.login(login.value, senha.value)
    
    redirecionarUsuario()
  } catch (e) {
    const mensagem = e.response?.data?.mensagem
    if (mensagem && !/^login ou senha\b/i.test(mensagem)) {
      erro.value = mensagem
    } else if (e.response?.status === 401) {
      erro.value = perfil.value === 'aluno' ? 'Confira a matrícula ou o código e o PIN.' : 'E-mail ou senha incorretos.'
    } else if (e.response?.data?.message) {
      erro.value = e.response.data.message
    } else if (e.response?.data?.title) {
      erro.value = e.response.data.title
    } else if (e.response?.data?.errors) {
      const mensagens = Object.values(e.response.data.errors).flat()
      erro.value = mensagens[0] || 'Dados inválidos. Verifique o PIN e tente novamente.'
    } else {
      erro.value = 'Erro ao fazer login. Tente novamente.'
    }
  } finally {
    carregando.value = false
  }
}
</script>

<style scoped>
.perfil-opcoes {
  display: flex;
  width: 100%;
}

.perfil-opcoes :deep(.v-btn) {
  flex: 1 1 0;
  min-height: 56px;
}

.gap-4 {
  gap: 16px;
}
</style>
