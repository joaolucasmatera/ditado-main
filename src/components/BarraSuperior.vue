<template>
  <v-app-bar elevation="0" color="white" height="72" border="b">
    <v-app-bar-nav-icon 
      @click="emit('toggle-drawer')"
      class="ml-2"
    ></v-app-bar-nav-icon>

    <v-toolbar-title :tag="route.name === 'CadastroAlunos' ? 'h1' : 'div'" class="text-h6 font-weight-bold text-grey-darken-3">
      {{ tituloPagina }}
    </v-toolbar-title>

    <div class="flex-shrink-0 ml-2 mr-3">
      <GuiaAjuda :tipo="authStore.ehAluno ? 'aluno' : 'equipe'" />
    </div>
  </v-app-bar>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import GuiaAjuda from '@/components/GuiaAjuda.vue'

const emit = defineEmits(['toggle-drawer'])

const route = useRoute()
const authStore = useAuthStore()

const tituloPagina = computed(() => {
  const titulos = {
    'Perfil': 'Editar Perfil',
    'Usuarios': 'Gerenciar Usuários',
    'CadastroAlunos': 'Cadastrar alunos',
    'Ditados': 'Ditados',
    'Turmas': 'Turmas',
    'MinhasTurmas': 'Minhas Turmas',
    'ResultadoAluno': 'Resultado do ditado',
    'RelatoriosProfessor': 'Relatórios',
    'ExportacaoPesquisa': 'Exportar dados para pesquisa',
    'RelatorioTurmaProfessor': 'Relatórios',
    'RelatorioAlunoProfessor': 'Relatórios',
    'CadastroDitado': 'Cadastro de Ditado'
  }
  return titulos[route.name] || 'Início'
})
</script>
