<template>
  <v-dialog v-model="aberto" max-width="960" :aria-label="resultadoSelecionado ? 'Melhor resultado do aluno' : 'Tentativas do aluno'"
    :transition="reduzirMovimento ? false : 'fade-transition'" scrollable @after-leave="emit('after-leave')">
    <v-card rounded="lg">
      <header class="painel-cabecalho">
        <div>
          <p>{{ resultadoSelecionado ? 'Melhor resultado do aluno' : 'Tentativas do aluno' }}</p>
          <h2>{{ alunoNome }}</h2>
          <p>{{ ditadoTitulo }}</p>
        </div>
        <v-btn color="primary" variant="outlined" class="acao-fechar text-none" @click="aberto = false">Fechar</v-btn>
      </header>

      <v-divider></v-divider>

      <v-card-text class="painel-conteudo">
        <v-select
          v-if="!resultadoSelecionado && !carregandoDetalhes && linhasTentativas.length"
          v-model="ordemTentativas"
          :items="opcoesOrdemTentativas"
          label="Ordem das tentativas"
          variant="outlined"
          density="comfortable"
          hide-details
          class="mb-4"
          max-width="280"
        />
        <div v-if="carregandoDetalhes" class="text-center py-12" role="status">
          <v-progress-circular indeterminate color="primary" aria-hidden="true" />
          <p class="mt-4">Carregando respostas…</p>
        </div>

        <div v-else-if="linhasTentativas.length" class="d-flex flex-column ga-4">
          <details v-for="linha in linhasOrdenadas" :key="linha.id" class="tentativa-grupo"
            :open="!recolherTentativas || !!resultadoSelecionado || linha.id === melhorTentativaId">
            <summary class="tentativa-cabecalho">
              <span class="tentativa-titulo">Tentativa {{ linha.numero }}</span>
              <span v-if="linha.id === melhorTentativaId" class="melhor-nota">Melhor nota</span>
              <span class="tentativa-meta">
                <time :datetime="linha.data">{{ formatarDataHora(linha.data) }}</time>
                <span>Nota {{ linha.nota.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) }}%
                  · {{ linha.acertos }} de {{ linha.total }} acertos</span>
              </span>
            </summary>
            <v-table class="tabela-tentativas">
              <thead>
                <tr>
                  <th scope="col">Lacuna</th>
                  <th scope="col">Resposta esperada</th>
                  <th scope="col">O aluno escreveu</th>
                  <th scope="col">Classificação</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(lacuna, index) in linha.lacunas" :key="lacuna.segmentoId">
                  <th scope="row"><span class="rotulo-celula" aria-hidden="true">Lacuna </span>{{ index + 1 }}</th>
                  <td>
                    <span class="rotulo-celula" aria-hidden="true">Resposta esperada</span>
                    {{ lacuna.respostaEsperada || '—' }}
                  </td>
                  <td :class="!lacuna.correto && 'text-error'">
                    <span class="rotulo-celula" aria-hidden="true">O aluno escreveu</span>
                    {{ lacuna.respostaAusente ? '(sem resposta)' : lacuna.respostaFornecida || '(vazio)' }}
                  </td>
                  <td>
                    <span class="rotulo-celula" aria-hidden="true">Classificação</span>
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
                      {{ lacuna.correto ? 'Correta' : 'Sem classificação' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </details>
        </div>
        <div v-else class="text-center py-8" role="status">
          <p class="mt-4">Não foi possível carregar o histórico de tentativas.</p>
        </div>
      </v-card-text>

    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ditadoService } from '@/services/ditadoService'
import { classificacoesVisiveis, estadosLlm, rotuloCategoriaPedagogica, rotuloOrigemCorrecao } from '@/utils/resultadosDitado'

const props = defineProps({ turmaId: [Number, String], alunoId: [Number, String], ditadoId: [Number, String],
  alunoNome: String, ditadoTitulo: String, resultadoSelecionado: String, recolherTentativas: Boolean })
const emit = defineEmits(['after-leave'])
const aberto = defineModel({ type: Boolean, default: false })
const reduzirMovimento = ref(false)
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
  reduzirMovimento.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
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
.painel-cabecalho {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 16px clamp(12px, 4vw, 24px);
}

.painel-cabecalho p { color: #40576b; }
.painel-cabecalho h2 { font-size: 1.5rem; overflow-wrap: anywhere; }
.acao-fechar { min-height: 44px; font-size: 1rem; letter-spacing: normal; }
.painel-conteudo { padding: clamp(12px, 4vw, 24px); max-height: 600px; }

.tentativa-grupo {
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  overflow: hidden;
}

.tentativa-cabecalho {
  display: list-item;
  cursor: pointer;
  min-height: 44px;
  padding: 10px 12px;
  background-color: #e8f1f8;
  color: #1d2939;
}

.tentativa-cabecalho:focus-visible, .acao-fechar:focus-visible {
  outline: 2px solid #15537a;
  outline-offset: -2px;
}

.tentativa-titulo { font-weight: 700; }
.melhor-nota {
  display: inline-block;
  margin-inline-start: 8px;
  padding-inline: 6px;
  border-radius: 4px;
  background-color: #d9efe9;
  color: #145249;
  font-weight: 600;
}
.tentativa-meta { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 4px; }
.tabela-tentativas { font-size: 1rem; }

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
  padding: 8px;
  overflow-wrap: anywhere;
}

.tabela-tentativas :deep(thead th:first-child) {
  width: 12%;
}

.tabela-tentativas :deep(thead th:nth-child(2)),
.tabela-tentativas :deep(thead th:nth-child(3)) {
  width: 22%;
}

.rotulo-celula { display: none; }

@media (max-width: 520px) {
  .tabela-tentativas :deep(thead) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .tabela-tentativas tbody tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tabela-tentativas :deep(.v-table__wrapper > table > tbody > tr > :is(th, td)) {
    height: auto;
    padding: 6px 8px;
    border: 0;
  }
  .tabela-tentativas tbody th { grid-column: 1 / -1; background: #f1f5f9; text-align: left; }
  .tabela-tentativas :deep(.v-table__wrapper > table > tbody > tr > td:last-child) {
    grid-column: 1 / -1;
    border-bottom: 1px solid #c6d7e5;
  }
  .rotulo-celula { display: block; font-weight: 600; color: #40576b; }
  th .rotulo-celula { display: inline; }
}

.lista-correcao {
  list-style: none;
  padding: 0;
}

.lista-correcao li + li {
  margin-top: 4px;
}

</style>
