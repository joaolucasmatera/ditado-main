<template>
  <div class="resultado-ditado">
    <v-btn variant="text" prepend-icon="mdi-arrow-left" class="acao text-none mb-4" @click="voltar">
      {{ route.query.fichaAluno ? 'Voltar ao histórico' : route.query.relatorioTurma ? 'Voltar ao relatório da turma' : 'Voltar para Ditados' }}
    </v-btn>

    <div v-if="carregando" class="text-center py-12" role="status">
      <v-progress-circular indeterminate color="primary" aria-hidden="true" />
      <p class="mt-4">Carregando resultados da turma…</p>
    </div>

    <v-alert v-else-if="erroResultados" type="error" variant="tonal">{{ erroResultados }}</v-alert>
    <template v-else-if="detalhes">
      <header class="cabecalho">
        <div>
          <p class="contexto">Resultados do ditado</p>
          <h1>{{ detalhes.ditadoTitulo }}</h1>
          <p class="turma">{{ detalhes.turmaNome }} <span class="estado-ditado">{{ detalhes.vencido ? 'Encerrado' : 'Aberto' }}</span></p>
          <a href="#resultados-alunos" class="atalho-alunos" @click.prevent="tituloAlunos?.focus()">
            <span>Ver resultados por aluno</span>
            <v-icon icon="mdi-arrow-down" size="20" aria-hidden="true" />
          </a>
        </div>

        <dl class="resumo">
          <div>
            <dt>Alunos que concluíram</dt>
            <dd>{{ detalhes.alunosQueFizeram }} <span>de {{ detalhes.totalAlunos }}</span></dd>
            <dd v-if="detalhes.totalAlunos" class="resumo-nota">
              <div class="trilho trilho-participacao" aria-hidden="true"><div :style="{ width: detalhes.percentualConclusao + '%' }" /></div>
              {{ percentual(detalhes.percentualConclusao) }} da turma
            </dd>
          </div>
          <div>
            <dt>Nota média da turma</dt>
            <dd>{{ percentual(detalhes.notaMedia) }}</dd>
            <dd class="resumo-nota">{{ detalhes.notaMedia == null ? 'Nenhum aluno concluiu o ditado.' : 'Média da melhor nota de cada aluno que concluiu.' }}</dd>
          </div>
        </dl>
      </header>
      <section class="analise" aria-labelledby="erros-turma">
        <h2 id="erros-turma">Onde a turma mais errou</h2>
        <div class="graficos">
          <section class="quadro palavras" aria-labelledby="palavras-erros">
            <h3 id="palavras-erros">Palavras com mais erros</h3>
            <template v-if="palavrasOrdenadas.length">
              <p>Percentual de alunos que erraram cada palavra na melhor tentativa.</p>
              <div class="escala" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
              <ul class="lista-barras">
                <li v-for="(palavra, index) in palavrasOrdenadas" :key="index">
                  <div class="medida">
                    <strong>{{ palavra.palavra }}</strong>
                    <span>
                      {{ palavra.quantidadeErros }} de {{ detalhes.alunosQueFizeram }}
                      {{ detalhes.alunosQueFizeram === 1 ? 'aluno' : 'alunos' }}
                      {{ palavra.quantidadeErros === 1 ? 'errou' : 'erraram' }}
                      ({{ percentual(palavra.percentualErro) }})
                    </span>
                  </div>
                  <div class="trilho" aria-hidden="true"><div :style="{ width: palavra.percentualErro + '%' }" /></div>
                </li>
              </ul>
            </template>
            <p v-else>{{ detalhes.alunosQueFizeram ? 'Nenhum erro de escrita nas melhores tentativas.' : 'Ainda não há tentativas para analisar.' }}</p>
          </section>

          <section class="quadro tipos" aria-labelledby="erros-identificados">
            <h3 id="erros-identificados">Erros identificados</h3>
            <p>Ocorrências por tipo e origem da correção.</p>
            <ul v-if="errosOrdenados.length" class="lista-barras">
              <li v-for="erro in errosOrdenados" :key="erro.origem + ':' + (erro.erroCatalogoId ?? erro.tipoErroId)">
                <div class="medida">
                  <span><strong>{{ erro.descricaoCurta }}</strong> · {{ rotuloOrigemCorrecao(erro.origem) }}</span>
                  <strong>{{ erro.quantidade }}</strong>
                </div>
                <div class="trilho" aria-hidden="true"><div :style="{ width: (erro.quantidade / maiorContagem) * 100 + '%' }" /></div>
              </li>
            </ul>
            <p v-if="detalhes.lacunasIncorretasAguardandoLlm" class="situacao">
              Lacunas incorretas aguardando análise da IA: {{ detalhes.lacunasIncorretasAguardandoLlm }}
            </p>
            <p v-if="lacunasParaRevisar > 0" class="situacao">Lacunas incorretas sem classificação: {{ lacunasParaRevisar }}</p>
            <p v-if="!errosOrdenados.length && !detalhes.lacunasIncorretasSemClassificacao" class="situacao">Nenhum erro identificado.</p>
          </section>

          <section class="quadro categorias" aria-labelledby="erros-categoria">
            <h3 id="erros-categoria">Erros por categoria</h3>
            <p>Ocorrências por categoria pedagógica.</p>
            <ul v-if="detalhes.errosPorCategoria?.length" class="lista-barras">
              <li v-for="grupo in detalhes.errosPorCategoria" :key="JSON.stringify(grupo.categoriaPedagogica)">
                <div class="medida">
                  <span>{{ rotuloCategoriaPedagogica(grupo.categoriaPedagogica) }}</span>
                  <strong>{{ grupo.quantidade }}</strong>
                </div>
                <div class="trilho" aria-hidden="true"><div :style="{ width: (grupo.quantidade / maiorContagem) * 100 + '%' }" /></div>
              </li>
            </ul>
            <p v-else class="situacao">Nenhum erro classificado.</p>
          </section>
        </div>
      </section>

      <section class="quadro resultados-alunos" aria-labelledby="resultados-alunos">
        <h2 id="resultados-alunos" ref="tituloAlunos" tabindex="-1">Resultados por aluno</h2>
        <v-locale-provider locale="pt" :messages="{ pt }">
          <v-data-table
            :headers="headersAlunos"
            :items="detalhes.alunos"
            :items-per-page="-1"
            item-value="alunoId"
            no-data-text="Nenhum aluno nesta turma."
            hide-default-footer
            :mobile-breakpoint="700"
          >
            <template #item.nome="{ item }">
              <div class="aluno-celula">
                <strong>{{ item.nome }}</strong>
                <v-btn
                  v-if="item.fez"
                  variant="outlined"
                  class="acao text-none"
                  color="primary"
                  :aria-label="'Ver respostas de ' + item.nome"
                  @click="abrirDetalhesAluno(item, null, $event.currentTarget)"
                >Ver respostas</v-btn>
              </div>
              <details v-if="item.matricula || item.dataEntrega || item.erroMaisComum" class="detalhes-aluno">
                <summary :aria-label="'Mais detalhes de ' + item.nome">Mais detalhes</summary>
                <dl>
                  <div v-if="item.matricula"><dt>Matrícula</dt><dd>{{ item.matricula }}</dd></div>
                  <div v-if="item.dataEntrega"><dt>Entrega da melhor tentativa</dt><dd><time :datetime="item.dataEntrega">{{ formatarDataHora(item.dataEntrega) }}</time></dd></div>
                  <div v-if="item.erroMaisComum"><dt>Erro mais comum</dt><dd>{{ item.erroMaisComum }}</dd></div>
                </dl>
              </details>
            </template>
            <template #item.fez="{ item }">
              <span :class="{ atrasado: item.fez && item.atrasado }">
                {{ item.fez ? (item.atrasado ? 'Com atraso' : 'No prazo') : 'Não entregou' }}
              </span>
            </template>
            <template #item.nota="{ item }">{{ percentual(item.fez ? item.nota : null) }}</template>
          </v-data-table>
        </v-locale-provider>
      </section>

    </template>

    <HistoricoTentativasAluno v-model="dialogDetalhes" :turma-id="route.params.turmaId"
      :aluno-id="alunoSelecionado?.alunoId" :aluno-nome="alunoSelecionado?.nome"
      :ditado-id="route.params.ditadoId" :ditado-titulo="detalhes?.ditadoTitulo"
      :resultado-selecionado="resultadoSelecionado" recolher-tentativas @after-leave="devolverFoco" />
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pt } from 'vuetify/locale'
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
const tituloAlunos = ref(null)

const headersAlunos = [
  { title: 'Aluno', key: 'nome' },
  { title: 'Entrega', key: 'fez' },
  { title: 'Melhor nota', key: 'nota', align: 'end' },
  { title: 'Tentativas', key: 'numeroTentativas', align: 'end' },
]

const errosOrdenados = computed(() =>
  [...(detalhes.value?.errosPorTipo ?? [])].sort((a, b) => b.quantidade - a.quantidade)
)

const maiorContagem = computed(() => Math.max(
  1,
  ...errosOrdenados.value.map(erro => erro.quantidade),
  ...(detalhes.value?.errosPorCategoria ?? []).map(grupo => grupo.quantidade)
))

const lacunasParaRevisar = computed(() =>
  (detalhes.value?.lacunasIncorretasSemClassificacao ?? 0) - (detalhes.value?.lacunasIncorretasAguardandoLlm ?? 0)
)

const palavrasOrdenadas = computed(() =>
  (detalhes.value?.errosPorPalavra ?? [])
    .filter(palavra => palavra.quantidadeErros > 0)
    .sort((a, b) => b.quantidadeErros - a.quantidadeErros)
)

const formatoPercentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

function percentual(valor) {
  return valor == null ? '—' : formatoPercentual.format(valor) + '%'
}

let botaoRespostas = null

async function devolverFoco() {
  await nextTick()
  botaoRespostas?.focus()
  botaoRespostas = null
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

function abrirDetalhesAluno(aluno, resultado = null, botao = null) {
  botaoRespostas = botao
  alunoSelecionado.value = aluno
  resultadoSelecionado.value = resultado
  dialogDetalhes.value = true
}
</script>

<style scoped>
.resultado-ditado {
  max-width: 1120px;
  margin-inline: auto;
  color: #192b3c;
  font-size: 1rem;
  line-height: 1.5;
}

.cabecalho {
  padding: clamp(16px, 4vw, 32px);
  background: #eaf3f4;
  border: 1px solid #c8dddf;
  border-radius: 12px;
}
.cabecalho .contexto, .turma { color: #385961; }
.cabecalho h1 {
  font-size: clamp(1.9rem, 5vw, 2.75rem);
  line-height: 1.15;
  margin-block: 4px 8px;
  overflow-wrap: anywhere;
}
.estado-ditado {
  display: inline-block;
  margin-inline-start: 6px;
  padding: 2px 9px;
  background: #fff;
  border: 1px solid #acc9ca;
  border-radius: 999px;
  font-size: .875rem;
  font-weight: 600;
}

.atalho-alunos {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 8px;
  padding: 6px 10px;
  border: 1px solid currentColor;
  border-radius: 6px;
  color: #155369;
  font-weight: 600;
  text-decoration: none;
}
.atalho-alunos:hover { background: #d8e9eb; }
.atalho-alunos .v-icon { flex: none; }
.resultados-alunos h2 { scroll-margin-top: 88px; }
.resultados-alunos h2:focus-visible, .atalho-alunos:focus-visible {
  outline: 2px solid #155369;
  outline-offset: 3px;
}
.resumo {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 16px 24px;
  margin-top: 12px;
  padding-top: 16px;
  border-top: 1px solid #b9d3d6;
}
.resumo dt { font-weight: 600; }
.resumo dd { font-size: 2rem; line-height: 1.2; font-weight: 700; font-variant-numeric: tabular-nums; }
.resumo dd > span { font-size: 1.25rem; color: #385961; font-weight: 500; }
.resumo .resumo-nota { margin-top: 4px; color: #40576b; font-size: 1rem; font-weight: 400; }

.quadro {
  padding: clamp(12px, 3vw, 24px);
  border: 1px solid #cad8dc;
  border-radius: 12px;
  background: #fff;
}
.analise, .resultados-alunos { margin-block: 24px; }
.analise h2, .quadro h2 { font-size: 1.5rem; margin-bottom: 10px; }
.quadro h3 { font-size: 1.125rem; margin-bottom: 4px; }
.acao { min-height: 44px; letter-spacing: normal; font-size: 1rem; }
.quadro :deep(.v-table) { font-size: 1rem; }
.quadro :deep(td) { padding-block: 8px; overflow-wrap: anywhere; }
.quadro :deep(th) { white-space: normal; }
.quadro :deep(.v-data-table__td-title) { color: #40576b; }
.aluno-celula { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; }
.atrasado { color: #8a371f; }

summary {
  display: list-item;
  cursor: pointer;
  color: #15537a;
  padding-block: 10px;
  min-height: 44px;
}
summary:focus-visible, .acao:focus-visible {
  outline: 2px solid #15537a;
  outline-offset: 2px;
}
.detalhes-aluno dl { padding-bottom: 8px; }
.detalhes-aluno dl > div + div { margin-top: 4px; }
.detalhes-aluno dt { font-weight: 600; }

.graficos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.palavras { grid-column: 1 / -1; --cor-barra: #18736e; }
.tipos { --cor-barra: #375e84; }
.categorias { --cor-barra: #73518b; }
.graficos p { color: #40576b; }
.lista-barras { list-style: none; padding: 0; display: grid; gap: 14px; margin-top: 16px; }
.escala {
  display: flex;
  justify-content: space-between;
  margin-top: 16px;
  color: #40576b;
  font-size: .875rem;
  font-variant-numeric: tabular-nums;
}
.escala + .lista-barras { margin-top: 8px; }
.medida {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 12px;
  overflow-wrap: anywhere;
}
.trilho { height: 12px; margin-top: 4px; border-radius: 6px; background: #e7edf0; overflow: hidden; }
.trilho > div { height: 100%; background: var(--cor-barra, #18736e); }
.trilho-participacao { max-width: 260px; background: #d1e3e5; height: 8px; margin: 8px 0 4px; }
.situacao { margin-top: 12px; }

@media (min-width: 980px) {
  .cabecalho { display: grid; grid-template-columns: 1fr 1.35fr; align-items: center; gap: 24px; }
  .resumo { margin: 0; padding: 0 0 0 24px; border-top: 0; border-left: 1px solid #b9d3d6; }
  .graficos { grid-template-columns: 1.25fr 1fr 1fr; }
  .palavras { grid-column: auto; }
}
@media (max-width: 600px) {
  .graficos { grid-template-columns: minmax(0, 1fr); }
}

@media (max-width: 700px) {
  .resultados-alunos :deep(tbody > .v-data-table__tr--mobile) {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-block: 8px 12px;
    padding: 12px;
    border: 1px solid #cad8dc;
    border-radius: 8px;
  }
  .resultados-alunos :deep(.v-table__wrapper > table > tbody > .v-data-table__tr--mobile > td) {
    display: block;
    min-height: 0;
    border-bottom: 0;
    padding: 0 4px;
  }
  .resultados-alunos :deep(.v-table__wrapper > table > tbody > .v-data-table__tr--mobile > td:first-child) {
    grid-column: 1 / -1;
    padding: 0 0 8px;
    margin-bottom: 8px;
    border-bottom: 1px solid #cad8dc !important;
  }
  .resultados-alunos :deep(tbody > .v-data-table__tr--mobile > td:first-child .v-data-table__td-title) { display: none; }
  .resultados-alunos :deep(tbody .v-data-table__td-value) { text-align: start; }
  .resultados-alunos :deep(tbody .v-data-table__td-title) { font-size: .875rem; }
  .resultados-alunos .aluno-celula { justify-content: space-between; }
  .resultados-alunos .detalhes-aluno summary { width: fit-content; }
}
@media (max-width: 420px) {
  .resultados-alunos :deep(tbody .v-data-table__td-title) { min-height: 3em; }
}
</style>
