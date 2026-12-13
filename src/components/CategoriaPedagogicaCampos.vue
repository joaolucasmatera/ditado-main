<template>
  <div>
    <template v-if="!criando">
      <v-select :model-value="categoria.codigo ? chave(categoria) : null" :items="categoriasDisponiveis" :item-title="rotuloCategoriaPedagogica"
        :item-value="chave" label="Categoria pedagógica" variant="outlined" density="comfortable"
        :loading="carregando" :disabled="desabilitado || carregando || falha"
        :error-messages="validar && !categoria.codigo ? 'Selecione a categoria pedagógica.' : []"
        @update:model-value="selecionarCategoria" hide-details="auto" />
      <v-btn type="button" variant="outlined" color="primary" class="text-none mt-3"
        :disabled="desabilitado || carregando || falha" @click="iniciarCategoria">
        Nova categoria
      </v-btn>
    </template>
    <v-alert v-if="falha" type="error" variant="tonal" class="mt-2">
      Não foi possível carregar as categorias pedagógicas.
      <v-btn type="button" variant="text" class="text-none" @click="carregar">
        Tentar novamente
      </v-btn>
    </v-alert>
    <fieldset v-if="criando" class="pa-3">
      <legend>Nova categoria pedagógica</legend>
      <v-text-field v-model="categoria.nome" label="Nome da categoria" variant="outlined" density="comfortable"
        maxlength="200" :disabled="desabilitado"
        :error-messages="validar && !categoria.nome.trim() ? 'Informe o nome da categoria.' : []"
        hide-details="auto" />
      <v-select v-model="categoria.codigo" :items="tipos" label="Tipo da categoria" class="mt-3"
        variant="outlined" density="comfortable" :disabled="desabilitado"
        :error-messages="validar && !categoria.codigo ? 'Selecione o tipo da categoria.' : []" hide-details="auto" />
      <p class="mt-2">A categoria fica disponível para reutilização ao salvar o erro.</p>
      <v-btn type="button" variant="text" class="text-none mt-1" :disabled="desabilitado" @click="cancelarCategoria">
        Voltar às categorias existentes
      </v-btn>
    </fieldset>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { catalogoErrosService } from '@/services/catalogoErrosService'
import { categoriaParaEditar, NAO_ORTOGRAFICO, ORTOGRAFICO_PERSONALIZADO, rotuloCategoriaPedagogica } from '@/utils/categoriaPedagogica'

const categoria = defineModel({ type: Object, required: true })
defineProps({ desabilitado: Boolean, validar: Boolean })
const opcoes = ref([])
const carregando = ref(false)
const falha = ref(false)
const criando = ref(false)
let categoriaAnterior
const tipos = [
  { title: 'Ortográfica', value: ORTOGRAFICO_PERSONALIZADO },
  { title: 'Não ortográfica', value: NAO_ORTOGRAFICO }
]

const chave = opcao => JSON.stringify(categoriaParaEditar(opcao))
const categoriasDisponiveis = computed(() => {
  const disponiveis = opcoes.value.filter(opcao =>
    opcao.codigo !== NAO_ORTOGRAFICO || opcao.nome !== 'Não ortográfico')
  if (!criando.value && categoria.value.nome && !disponiveis.some(opcao => chave(opcao) === chave(categoria.value))) {
    disponiveis.push({
      ...categoria.value,
      familia: categoria.value.codigo === ORTOGRAFICO_PERSONALIZADO ? 'Ortográfica personalizada' : null
    })
  }
  return disponiveis
})

function selecionarCategoria(valor) {
  categoria.value = categoriaParaEditar(categoriasDisponiveis.value.find(opcao => chave(opcao) === valor))
}

function iniciarCategoria() {
  categoriaAnterior = categoria.value
  criando.value = true
  categoria.value = categoriaParaEditar()
}

function cancelarCategoria() {
  categoria.value = categoriaAnterior
  criando.value = false
}

async function carregar() {
  carregando.value = true
  falha.value = false
  try {
    opcoes.value = await catalogoErrosService.listarCategoriasPedagogicas()
  } catch {
    falha.value = true
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)
</script>
