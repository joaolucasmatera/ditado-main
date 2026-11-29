<template>
  <v-text-field
    v-model="nome"
    label="Nome da Turma"
    placeholder="Ex: 5º Ano A"
    variant="outlined"
    density="comfortable"
    :rules="[validarNome]"
    class="mb-4"
  />
  <v-row class="mb-4">
    <v-col cols="12" sm="6">
      <v-select
        v-model="serie"
        label="Ano"
        :items="[1, 2, 3, 4, 5, 6, 7, 8, 9]"
        variant="outlined"
        density="comfortable"
        :rules="[v => !!v || 'Selecione o ano escolar.']"
        hide-details="auto"
      />
    </v-col>
    <v-col cols="12" sm="6">
      <v-text-field
        v-model.number="anoLetivo"
        label="Ano Letivo"
        type="number"
        variant="outlined"
        density="comfortable"
        :rules="[validarAnoLetivo]"
        hide-details="auto"
      />
    </v-col>
  </v-row>
</template>

<script setup>
const nome = defineModel('nome')
const serie = defineModel('serie')
const anoLetivo = defineModel('anoLetivo')

function validarNome(valor) {
  const tamanho = valor?.trim().length ?? 0
  return (tamanho >= 3 && tamanho <= 100) || 'Informe um nome de 3 a 100 caracteres.'
}

function validarAnoLetivo(valor) {
  const ano = Number(valor)
  return (Number.isInteger(ano) && ano >= 2000 && ano <= 2100) || 'Informe um ano letivo de 2000 a 2100.'
}
</script>
