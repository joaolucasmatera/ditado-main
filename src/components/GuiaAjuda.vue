<template>
  <v-dialog v-model="aberto" max-width="640" scrollable :aria-label="titulo">
    <template #activator="{ props: ativador }">
      <v-btn
        v-bind="ativador"
        :block="noLogin"
        :variant="noLogin ? 'tonal' : 'outlined'"
        color="primary"
        prepend-icon="mdi-help-circle-outline"
        class="text-none"
        min-height="44"
      >
        {{ noLogin ? 'Ajuda para entrar ou criar conta' : 'Ajuda' }}
      </v-btn>
    </template>

    <v-card>
      <v-card-title class="pa-4 d-flex align-center justify-space-between ga-2">
        <h2 class="text-h6 text-wrap">{{ titulo }}</h2>
        <v-btn icon="mdi-close" variant="text" aria-label="Fechar ajuda" @click="aberto = false" />
      </v-card-title>

      <v-card-text class="px-4 pb-4 pt-0">
        <p class="mb-4">Escolha o que você quer fazer.</p>
        <details v-for="topico in topicos" :key="topico.titulo" class="topico">
          <summary>{{ topico.titulo }}</summary>
          <ol class="passos">
            <li v-for="passo in topico.passos" :key="passo">{{ passo }}</li>
          </ol>
        </details>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { topicosAjuda } from '@/utils/topicosAjuda'

const props = defineProps({
  tipo: { type: String, required: true }
})

const auth = useAuthStore()
const aberto = ref(false)
const noLogin = computed(() => props.tipo === 'login')
const titulo = computed(() => noLogin.value ? 'Ajuda para acessar o Ditado' : 'Guia do Ditado')
const topicos = computed(() => topicosAjuda[props.tipo]
  .filter(topico => !topico.somenteProfessor || auth.ehProfessor))

onMounted(() => {
  if (noLogin.value || !auth.usuario?.id || !auth.consumirEntradaRecente()) return

  const chave = `ditado:guia-visto:${auth.usuario.id}`
  if (localStorage.getItem(chave)) return

  localStorage.setItem(chave, '1')
  aberto.value = true
})
</script>

<style scoped>
.topico {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.16);
}

.topico:last-child {
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.16);
}

.topico summary {
  cursor: pointer;
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
  padding: 0.8rem 0.25rem;
}

.passos {
  padding: 0 0.25rem 0.9rem 1.7rem;
}

.passos li + li {
  margin-top: 0.4rem;
}
</style>
