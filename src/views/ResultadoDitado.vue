<template>
  <div>
    <div class="d-flex align-center mb-4">
      <v-btn
        variant="text"
        prepend-icon="mdi-arrow-left"
        class="text-none mr-4"
        @click="voltar"
      >
        {{ route.query.fichaAluno ? 'Voltar ao histórico' : route.query.relatorioTurma ? 'Voltar ao relatório da turma' : 'Voltar para Ditados' }}
      </v-btn>
    </div>

    <div v-if="carregando" class="text-center py-12">
      <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
      <p class="text-grey mt-4">Carregando resultados da turma...</p>
    </div>

    <v-alert v-else-if="erroResultados" type="error" variant="tonal">{{ erroResultados }}</v-alert>
    <div v-else-if="detalhes">

      <v-card class="mb-6" elevation="1">
        <v-card-title class="bg-blue-grey-lighten-5 pa-4 font-weight-bold d-flex align-center">
          <v-icon class="mr-2" color="primary">mdi-chart-box-outline</v-icon>
          Resultados do Ditado: {{ detalhes.ditadoTitulo }}
        </v-card-title>

        <v-card-text class="pa-6">
          <v-row>
            <v-col cols="12" md="4">
              <div class="text-caption text-grey-darken-1 mb-1">Total de Alunos</div>
              <div class="text-h5 font-weight-bold mb-4">{{ detalhes.totalAlunos }}</div>

              <div class="text-caption text-grey-darken-1 mb-1">Nota Média da Turma</div>
              <div class="text-h4 font-weight-black" :class="getCorTextoNota(detalhes.notaMedia)">
                {{ detalhes.notaMedia?.toFixed(1) ?? '-' }}
              </div>
            </v-col>

            <v-col cols="12" md="4">
               <div class="text-caption text-grey-darken-1 mb-1">Alunos que Fizeram</div>
               <div class="text-h6 font-weight-bold mb-1">
                 {{ detalhes.alunosQueFizeram }} <span class="text-body-2 text-grey">/ {{ detalhes.totalAlunos }}</span>
               </div>
               <div class="text-caption text-grey-darken-1 mb-1">Percentual de Conclusão</div>
               <div class="d-flex align-center">
                  <span class="text-h5 font-weight-bold mr-3">{{ detalhes.percentualConclusao }}%</span>
                  <v-progress-linear
                    :model-value="detalhes.percentualConclusao"
                    :color="getCorProgresso(detalhes.percentualConclusao)"
                    height="10"
                    rounded
                    style="max-width: 150px"
                  ></v-progress-linear>
               </div>
            </v-col>

            <v-col cols="12" md="4" class="text-md-right">
               <v-chip class="mb-2" size="small" variant="outlined">{{ detalhes.turmaNome }}</v-chip>
               <br>
               <v-chip :color="detalhes.vencido ? 'error' : 'success'" variant="flat" class="font-weight-bold">
                 {{ detalhes.vencido ? 'Encerrado' : 'Aberto' }}
               </v-chip>
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <v-row class="mb-6">
        <!-- Erros identificados -->
        <v-col cols="12" md="6" lg="4">
          <v-card elevation="1" class="h-100">
            <v-card-title class="pa-6 d-flex align-center border-b">
              <v-icon class="mr-3" color="warning">mdi-alert-circle</v-icon>
              <span class="text-h6 font-weight-bold">Erros identificados</span>
            </v-card-title>
            <v-card-text class="pa-6 quadro-erros" role="region" aria-label="Erros identificados" tabindex="0">
              <div v-if="detalhes.errosPorTipo && detalhes.errosPorTipo.length > 0">
                <div class="erros-chart">
                  <div 
                    v-for="erro in errosOrdenados" 
                    :key="erro.origem + ':' + (erro.erroCatalogoId ?? erro.tipoErroId)"
                    class="erro-bar-container mb-3"
                  >
                    <div class="d-flex justify-space-between align-center mb-1">
                      <span class="text-body-2 font-weight-medium">
                        {{ erro.descricaoCurta }} · {{ rotuloOrigemCorrecao(erro.origem) }}
                      </span>
                      <span class="text-body-2 font-weight-bold">{{ erro.quantidade }}</span>
                    </div>
                    <div class="erro-bar-bg">
                      <div 
                        class="erro-bar" 
                        :style="{ width: calcularLarguraBarra(erro.quantidade) + '%' }"
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="detalhes.lacunasIncorretasSemClassificacao > 0" class="mt-3">
                <p v-if="detalhes.lacunasIncorretasAguardandoLlm" class="text-body-2">
                  Lacunas incorretas aguardando correção IA: {{ detalhes.lacunasIncorretasAguardandoLlm }}
                </p>
                <p v-if="lacunasParaRevisar > 0" class="text-body-2">
                  Lacunas incorretas sem classificação: {{ lacunasParaRevisar }}
                </p>
              </div>
              <div v-else-if="!errosOrdenados.length" class="text-center py-6">
                <v-icon size="48" color="grey-lighten-1">mdi-check-all</v-icon>
                <p class="text-body-1 text-grey mt-2">
                  {{ detalhes.alunosQueFizeram ? 'Nenhum erro registrado.' : 'Ainda não há tentativas.' }}
                </p>
              </div>
            </v-card-text>
          </v-card>
        </v-col>

        <v-col cols="12" md="6" lg="4">
          <v-card elevation="1" class="h-100">
            <v-card-title class="pa-6 d-flex align-center border-b">
              <v-icon class="mr-3" color="primary">mdi-shape-outline</v-icon>
              <span class="text-h6 font-weight-bold">Erros por categoria</span>
            </v-card-title>
            <v-card-text class="pa-6 quadro-erros" role="region" aria-label="Erros por categoria" tabindex="0">
              <p v-if="!detalhes.errosPorCategoria?.length" class="text-medium-emphasis">
                Nenhum achado de correção.
              </p>
              <ul v-else class="lista-correcao">
                <li v-for="grupo in detalhes.errosPorCategoria" :key="JSON.stringify(grupo.categoriaPedagogica)"
                  class="d-flex justify-space-between ga-3 mb-2">
                  <span>{{ rotuloCategoriaPedagogica(grupo.categoriaPedagogica) }}</span>
                  <strong>{{ grupo.quantidade }}</strong>
                </li>
              </ul>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Gráfico Erros por Palavra -->
        <v-col cols="12" md="6" lg="4">
          <v-card elevation="1" class="h-100">
            <v-card-title class="pa-6 d-flex align-center border-b">
              <v-icon class="mr-3" color="error">mdi-format-letter-case</v-icon>
              <span class="text-h6 font-weight-bold">Erros por Palavra</span>
            </v-card-title>
            <v-card-text class="pa-6 quadro-erros" role="region" aria-label="Erros por Palavra" tabindex="0">
              <div v-if="detalhes.errosPorPalavra && detalhes.errosPorPalavra.length > 0">
                <div class="erros-chart">
                  <div 
                    v-for="(palavra, index) in palavrasOrdenadas" 
                    :key="index" 
                    class="erro-bar-container mb-3"
                  >
                    <div class="d-flex justify-space-between align-center mb-1">
                      <span class="text-body-2 font-weight-medium">{{ palavra.palavra }}:</span>
                      <span class="text-body-2 font-weight-bold">
                        {{ palavra.quantidadeErros }} ({{ palavra.percentualErro.toFixed(1) }}%)
                      </span>
                    </div>
                    <div class="erro-bar-bg">
                      <div 
                        class="erro-bar-palavra" 
                        :style="{ width: calcularLarguraBarraPalavra(palavra.quantidadeErros) + '%' }"
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="text-center py-6">
                <v-icon size="48" color="grey-lighten-1">mdi-check-all</v-icon>
                <p class="text-body-1 text-grey mt-2">Nenhum erro registrado.</p>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <v-card elevation="1">
        <v-card-title class="pa-4 bg-white border-b d-flex align-center">
          <v-icon color="primary" class="mr-2">mdi-account-group</v-icon>
          Resultados dos Alunos
        </v-card-title>

        <v-data-table
          :headers="headersAlunos"
          :items="detalhes.alunos"
          items-per-page="-1"
          class="elevation-0 tabela-sem-paginacao"
          hide-default-footer
          density="comfortable"
        >
          <template v-slot:item.fez="{ item }">
            <v-icon :color="item.fez ? 'success' : 'error'">
              {{ item.fez ? 'mdi-check-circle' : 'mdi-close-circle' }}
            </v-icon>
          </template>

          <template v-slot:item.dataEntrega="{ item }">
            {{ item.dataEntrega ? formatarDataHora(item.dataEntrega) : '-' }}
          </template>

          <template v-slot:item.nota="{ item }">
            <v-chip
              v-if="item.fez"
              :color="obterCorNota(item.nota)"
              variant="flat"
              size="small"
              class="font-weight-bold"
            >
              {{ item.nota?.toFixed(1) }}%
            </v-chip>
            <span v-else>-</span>
          </template>

          <template v-slot:item.erroMaisComum="{ item }">
            <span v-if="item.fez && item.erroMaisComum" class="text-error font-weight-medium">
              {{ item.erroMaisComum }}
            </span>
            <span v-else class="text-grey-lighten-1">-</span>
          </template>

          <template v-slot:item.atrasado="{ item }">
            <div v-if="item.fez">
              <v-icon v-if="item.atrasado" color="error" title="Entregue com atraso">mdi-clock-alert</v-icon>
              <v-icon v-else color="success" title="No prazo">mdi-check</v-icon>
            </div>
            <span v-else>-</span>
          </template>

          <template v-slot:item.acoes="{ item }">
            <v-btn
              icon="mdi-eye"
              size="small"
              variant="text"
              color="primary"
              :disabled="!item.fez"
              @click="abrirDetalhesAluno(item)"
              title="Ver tentativas do aluno"
              aria-label="Ver tentativas do aluno"
            >
            </v-btn>
          </template>

        </v-data-table>
      </v-card>
    </div>

    <HistoricoTentativasAluno v-model="dialogDetalhes" :turma-id="route.params.turmaId"
      :aluno-id="alunoSelecionado?.alunoId" :aluno-nome="alunoSelecionado?.nome"
      :ditado-id="route.params.ditadoId" :ditado-titulo="detalhes?.ditadoTitulo"
      :resultado-selecionado="resultadoSelecionado" />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ditadoService } from '@/services/ditadoService'
import { rotuloCategoriaPedagogica, rotuloOrigemCorrecao } from '@/utils/resultadosDitado'
import HistoricoTentativasAluno from '@/components/HistoricoTentativasAluno.vue'

const route = useRoute()
const router = useRouter()

const carregando = ref(true)
const detalhes = ref(null)
const erroResultados = ref('')

const dialogDetalhes = ref(false)
const alunoSelecionado = ref(null)
const resultadoSelecionado = ref(null)

const headersAlunos = [
  { title: 'Nome do Aluno', key: 'nome', align: 'start' },
  { title: 'Matrícula', key: 'matricula', align: 'start' },
  { title: 'Fez o Ditado', key: 'fez', align: 'center' },
  { title: 'Entrega do melhor resultado', key: 'dataEntrega', align: 'center' },
  { title: 'Melhor nota', key: 'nota', align: 'center' },
  { title: 'Tentativas', key: 'numeroTentativas', align: 'center' },
  { title: 'Erro Mais Comum', key: 'erroMaisComum', align: 'start' },
  { title: 'Entregou Atrasado', key: 'atrasado', align: 'center' },
  { title: 'Respostas', key: 'acoes', align: 'center', sortable: false },
]

// Erros ordenados por quantidade (maior para menor)
const errosOrdenados = computed(() => {
  if (!detalhes.value?.errosPorTipo) return []
  return [...detalhes.value.errosPorTipo].sort((a, b) => b.quantidade - a.quantidade)
})

const lacunasParaRevisar = computed(() =>
  (detalhes.value?.lacunasIncorretasSemClassificacao ?? 0) - (detalhes.value?.lacunasIncorretasAguardandoLlm ?? 0)
)

// Calcula a largura da barra baseado no máximo
const maxErros = computed(() => {
  if (!errosOrdenados.value.length) return 1
  return Math.max(...errosOrdenados.value.map(e => e.quantidade))
})

function calcularLarguraBarra(quantidade) {
  return (quantidade / maxErros.value) * 100
}

// Palavras ordenadas por quantidade de erros (maior para menor)
const palavrasOrdenadas = computed(() => {
  if (!detalhes.value?.errosPorPalavra) return []
  return [...detalhes.value.errosPorPalavra].sort((a, b) => b.quantidadeErros - a.quantidadeErros)
})

// Calcula a largura da barra de palavras baseado no máximo
const maxErrosPalavra = computed(() => {
  if (!palavrasOrdenadas.value.length) return 1
  return Math.max(...palavrasOrdenadas.value.map(p => p.quantidadeErros))
})

function calcularLarguraBarraPalavra(quantidade) {
  return (quantidade / maxErrosPalavra.value) * 100
}

onMounted(async () => {
  await carregarDetalhes()
  if (route.query.tentativas === '1' || route.query.resultado) {
    const aluno = detalhes.value?.alunos?.find(item => String(item.alunoId) === route.query.fichaAluno)
    if (aluno?.fez) await abrirDetalhesAluno(aluno, route.query.resultado || null)
  }
})

async function carregarDetalhes() {
  carregando.value = true
  try {
    const { turmaId, ditadoId } = route.params

    detalhes.value = await ditadoService.buscarResultadosDitadoProfessor(turmaId, ditadoId)

  } catch {
    erroResultados.value = 'Não foi possível carregar os resultados desta turma.'
  } finally {
    carregando.value = false
  }
}

function voltar() {
  const { turmaId } = route.params
  if (route.query.fichaAluno) {
    router.push({ name: 'RelatorioAlunoProfessor', params: { turmaId, alunoId: route.query.fichaAluno } })
    return
  }
  if (route.query.relatorioTurma) {
    router.push({ name: 'RelatorioTurmaProfessor', params: { turmaId } })
    return
  }
  router.back()
}

function formatarDataHora(data) {
  if (!data) return '-'
  const dataUtc = /(?:Z|[+-]\d{2}:\d{2})$/i.test(data) ? data : `${data}Z`
  return new Date(dataUtc).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function getCorProgresso(valor) {
  if (valor >= 80) return 'success'
  if (valor >= 50) return 'primary'
  return 'warning'
}

function obterCorNota(nota) {
  if (!nota && nota !== 0) return ''
  if (nota >= 80) return 'success'
  if (nota >= 60) return 'warning'
  return 'error'
}

function getCorTextoNota(nota) {
  if (!nota && nota !== 0) return ''
  if (nota >= 80) return 'text-success'
  if (nota >= 60) return 'text-warning'
  return 'text-error'
}

function abrirDetalhesAluno(aluno, resultado = null) {
  alunoSelecionado.value = aluno
  resultadoSelecionado.value = resultado
  dialogDetalhes.value = true
}
</script>

<style scoped>
.border-b {
  border-bottom: 1px solid #e0e0e0;
}

.erros-chart {
  max-width: 500px;
}

.erro-bar-bg {
  background-color: #e0e0e0;
  border-radius: 4px;
  height: 20px;
  overflow: hidden;
}

.erro-bar {
  background: linear-gradient(90deg, #7c4dff, #536dfe);
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.erro-bar-palavra {
  background: linear-gradient(90deg, #f44336, #e91e63);
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

/* Esconde paginação */
.tabela-sem-paginacao :deep(.v-data-table-footer) {
  display: none !important;
}

.quadro-erros {
  max-height: 320px;
  overflow-y: auto;
}


.lista-correcao {
  list-style: none;
  padding: 0;
}

.lista-correcao li + li {
  margin-top: 4px;
}

</style>
