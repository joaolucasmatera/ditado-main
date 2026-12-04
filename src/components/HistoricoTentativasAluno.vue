<template>
  <v-dialog v-model="aberto" max-width="1100" :aria-label="resultadoSelecionado ? 'Melhor resultado do aluno' : 'Tentativas do aluno'" scrollable>
    <v-card rounded="lg">
      <v-card-title class="pt-5 px-6 text-h5 font-weight-bold">
        {{ resultadoSelecionado ? 'Melhor resultado do aluno' : 'Tentativas do aluno' }}
      </v-card-title>
      <v-card-subtitle class="px-6 pb-4">
        {{ alunoNome }} · {{ ditadoTitulo }}
      </v-card-subtitle>

      <v-divider></v-divider>

      <v-card-text class="pa-6" style="max-height: 600px;">
        <v-select
          v-if="!resultadoSelecionado && !carregandoDetalhes && linhasTentativas.length"
          v-model="ordemTentativas"
          :items="opcoesOrdemTentativas"
          label="Ordem das tentativas"
          variant="outlined"
          density="compact"
          hide-details
          class="mb-4"
          max-width="280"
        />
        <div v-if="carregandoDetalhes" class="text-center py-12">
          <v-progress-circular indeterminate color="primary"></v-progress-circular>
          <p class="text-grey mt-4">Carregando respostas...</p>
        </div>

        <div v-else-if="linhasTentativas.length" class="d-flex flex-column ga-4">
          <section v-for="linha in linhasOrdenadas" :key="linha.id" class="tentativa-grupo"
            :aria-labelledby="`tentativa-${linha.id}`">
            <header class="tentativa-cabecalho d-flex flex-wrap align-center justify-space-between ga-2 px-3 py-2">
              <h3 :id="`tentativa-${linha.id}`" class="text-subtitle-2 font-weight-bold">
                Tentativa {{ linha.numero }} · <time :datetime="linha.data">{{ formatarDataHora(linha.data) }}</time>
                <span v-if="linha.id === melhorTentativaId"> · Melhor nota</span>
              </h3>
              <v-chip size="small" variant="flat" :color="linha.nota === 100 ? 'success' : 'surface'" class="font-weight-bold">
                Nota {{ linha.nota.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) }}%
                ({{ linha.acertos }} de {{ linha.total }})
              </v-chip>
            </header>
            <v-table density="compact" class="tabela-tentativas">
              <thead>
                <tr>
                  <th scope="col">Lacuna</th>
                  <th scope="col">Esperado</th>
                  <th scope="col">Resposta</th>
                  <th scope="col">Classificação</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(lacuna, index) in linha.lacunas" :key="lacuna.segmentoId">
                  <th scope="row">{{ index + 1 }}</th>
                  <td>{{ lacuna.respostaEsperada || '—' }}</td>
                  <td :class="!lacuna.correto && 'text-error'">
                    {{ lacuna.respostaAusente ? '(sem resposta)' : lacuna.respostaFornecida || '(vazio)' }}
                  </td>
                  <td>
                    <ul v-if="lacuna.classificacoes.length" class="lista-correcao">
                      <li v-for="erro in lacuna.classificacoes" :key="`${erro.origem}:${erro.id}`">
                        {{ erro.nome }}
                        <v-chip :color="erro.origem === 'LLM' ? 'info' : 'warning'" size="x-small" variant="tonal">
                          {{ rotuloOrigemCorrecao(erro.origem) }}
                        </v-chip>
                        <span class="d-block text-caption text-medium-emphasis">
                          <template v-if="erro.categoriaPedagogica">Categoria: </template>{{ rotuloCategoriaPedagogica(erro.categoriaPedagogica) }}
                        </span>
                        <span v-if="erro.origem === 'LLM'" class="d-block text-caption text-medium-emphasis">
                          {{ erro.modeloLlm ? `Modelo: ${erro.modeloLlm}` : 'Modelo não registrado' }}
                        </span>
                      </li>
                    </ul>
                    <span v-if="lacuna.estadoLlm" class="d-block text-caption text-medium-emphasis">
                      {{ lacuna.estadoLlm }}
                    </span>
                    <span v-if="!lacuna.classificacoes.length && !lacuna.estadoLlm" class="text-medium-emphasis">
                      {{ lacuna.correto ? '—' : 'Sem classificação' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </section>
        </div>
        <div v-else class="text-center py-12 text-grey">
          <v-icon size="64" color="grey-lighten-1">mdi-alert-circle-outline</v-icon>
          <p class="mt-4">Não foi possível carregar o histórico de tentativas.</p>
        </div>
      </v-card-text>

      <v-divider></v-divider>

      <v-card-actions class="px-6 py-4">
        <v-spacer></v-spacer>
        <v-btn color="primary" variant="flat" class="text-none" @click="aberto = false">Fechar</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ditadoService } from '@/services/ditadoService'
import { classificacoesVisiveis, estadosLlm, rotuloCategoriaPedagogica, rotuloOrigemCorrecao } from '@/utils/resultadosDitado'

const props = defineProps({ turmaId: [Number, String], alunoId: [Number, String], ditadoId: [Number, String],
  alunoNome: String, ditadoTitulo: String, resultadoSelecionado: String })
const aberto = defineModel({ type: Boolean, default: false })
const resultadoSelecionado = computed(() => props.resultadoSelecionado)
const carregandoDetalhes = ref(false)
const tentativas = ref([])
const melhorTentativaId = computed(() => tentativas.value.reduce((melhor, item) =>
  !melhor || item.resultado.nota >= melhor.resultado.nota ? item : melhor, null)?.resultado.respostaDitadoId)
const ordemTentativas = ref('recentes')
const opcoesOrdemTentativas = [
  { title: 'Mais recentes primeiro', value: 'recentes' },
  { title: 'Mais antigas primeiro', value: 'antigas' }
]

const linhasTentativas = computed(() => tentativas.value.map(({ dataRealizacao, resultado }, index) => ({
  id: resultado.respostaDitadoId,
  numero: tentativas.value.length - index,
  data: dataRealizacao,
  nota: resultado.nota,
  acertos: resultado.acertos,
  total: resultado.totalLacunas,
  lacunas: resultado.detalhes.map(lacuna => {
    const classificacoes = classificacoesVisiveis(lacuna)
    const estado = lacuna.estadoAnaliseLlm
    const rotulo = estado === 'Concluida' && !classificacoes.some(erro => erro.origem === 'LLM')
      ? 'Concluída · sem achados'
      : estadosLlm[estado] || estado

    return {
      ...lacuna,
      classificacoes,
      estadoLlm: rotulo && (!lacuna.correto || estado !== 'Concluida') ? `Correção IA · ${rotulo}` : null
    }
  })
})).filter(linha => !resultadoSelecionado.value || String(linha.id) === resultadoSelecionado.value))

const linhasOrdenadas = computed(() => ordemTentativas.value === 'antigas'
  ? [...linhasTentativas.value].reverse()
  : linhasTentativas.value)


function formatarDataHora(data) {
  if (!data) return '-'
  const dataUtc = /(?:Z|[+-]\d{2}:\d{2})$/i.test(data) ? data : `${data}Z`
  return new Date(dataUtc).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

watch(() => [aberto.value, props.turmaId, props.alunoId, props.ditadoId], async ([visivel, turmaId, alunoId, ditadoId], _, limpar) => {
  if (!visivel) return
  let ativa = true
  limpar(() => { ativa = false })
  tentativas.value = []
  ordemTentativas.value = 'recentes'
  carregandoDetalhes.value = true
  try {
    const historico = await ditadoService.buscarTentativasAlunoProfessor(turmaId, alunoId, ditadoId)
    if (ativa) tentativas.value = historico
  } catch {
    // O cartão apresenta o estado de histórico indisponível.
  } finally {
    if (ativa) carregandoDetalhes.value = false
  }
}, { immediate: true })
</script>

<style scoped>
.tentativa-grupo {
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  overflow: hidden;
}

.tentativa-cabecalho {
  background-color: #d4e0ef;
  color: #1d2939;
}

.tabela-tentativas :deep(table) {
  table-layout: fixed;
  width: 100%;
}

.tabela-tentativas :deep(thead) {
  background-color: #e7eef7;
  color: #1d2939;
}

.tabela-tentativas :deep(th),
.tabela-tentativas :deep(td) {
  padding: 6px 8px;
  overflow-wrap: anywhere;
}

.tabela-tentativas :deep(thead th:first-child) {
  width: 15%;
}

.tabela-tentativas :deep(thead th:nth-child(2)),
.tabela-tentativas :deep(thead th:nth-child(3)) {
  width: 22%;
}

.lista-correcao {
  list-style: none;
  padding: 0;
}

.lista-correcao li + li {
  margin-top: 4px;
}

</style>
