<template>
  <div>
    <v-card class="mb-6" elevation="1">
      <v-card-text class="pa-6">
        <h1 class="text-h4 font-weight-bold mb-2">
          Bem-vindo(a), {{ authStore.usuario?.nome?.split(" ")[0] }}
        </h1>
        <p class="text-body-1 text-grey-darken-1 mb-0">
          Gerencie ditados, turmas e acompanhe o aprendizado dos alunos.
        </p>
      </v-card-text>
    </v-card>

    <v-row>
      <v-col cols="12" md="4">
        <v-card elevation="1" class="h-100 action-card" hover @click="router.push('/cadastro-ditado')">
          <v-card-text class="pa-6 text-center">
            <v-icon size="64" color="primary" class="mb-4">mdi-file-document-plus</v-icon>
            <h2 class="text-h6 font-weight-bold mb-2">Cadastro de Ditados</h2>
            <p class="text-body-2 text-grey-darken-1">Crie e organize textos para suas turmas.</p>
            <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" class="mt-4 text-none">Novo ditado</v-btn>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card elevation="1" class="h-100 action-card" hover @click="router.push('/turmas')">
          <v-card-text class="pa-6 text-center">
            <v-icon size="64" color="success" class="mb-4">mdi-school</v-icon>
            <h2 class="text-h6 font-weight-bold mb-2">Gerenciamento de Turma</h2>
            <p class="text-body-2 text-grey-darken-1">Adicione alunos e organize suas turmas.</p>
            <v-btn color="success" variant="flat" prepend-icon="mdi-account-plus" class="mt-4 text-none">Ver turmas</v-btn>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card elevation="1" class="h-100 action-card" hover @click="router.push('/relatorios')">
          <v-card-text class="pa-6 text-center">
            <v-icon size="64" color="info" class="mb-4">mdi-chart-line</v-icon>
            <h2 class="text-h6 font-weight-bold mb-2">Relatórios</h2>
            <p class="text-body-2 text-grey-darken-1">Acompanhe a evolução das suas turmas.</p>
            <v-btn color="info" variant="flat" prepend-icon="mdi-chart-box" class="mt-4 text-none">Visão geral</v-btn>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
</script>

<style scoped>
.action-card {
  cursor: pointer;
  transition: transform 0.2s ease-in-out;
}

.action-card:hover {
  transform: translateY(-4px);
}
</style>
