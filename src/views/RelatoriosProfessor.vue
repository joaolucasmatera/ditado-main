<template>
  <div class="relatorios">
    <header class="cabecalho">
      <div>
        <h1>Relatórios</h1>
        <p class="contexto">Últimos 90 dias · Todas as turmas</p>
      </div>
      <button type="button" :disabled="!painel || carregando" @click="imprimir">Exportar PDF</button>
    </header>

    <p v-if="carregando" role="status">Carregando relatórios…</p>
    <div v-else-if="falha" role="alert">
      <p>Não foi possível carregar os relatórios.</p>
      <button type="button" @click="carregar">Tentar novamente</button>
    </div>

    <template v-else-if="painel">
      <dl class="metricas">
        <div><dt>Turmas acompanhadas</dt><dd>{{ numero(painel.turmasAcompanhadas) }}</dd></div>
        <div><dt>Alunos acompanhados</dt><dd>{{ numero(painel.alunosAcompanhados) }}</dd></div>
        <div>
          <dt>Acerto médio</dt><dd>{{ percentual(painel.acertoMedio) }}</dd>
          <small>{{ numero(painel.respostasAvaliadas) }} respostas avaliadas</small>
        </div>
        <div><dt>Ditados realizados</dt><dd>{{ numero(painel.ditadosRealizados) }}</dd></div>
      </dl>

      <section aria-labelledby="rel-ditados" class="secao-ditados">
        <div class="secao-cabecalho">
          <div>
            <h2 id="rel-ditados">Ditados por turma</h2>
            <p class="contexto">Escolha uma turma para consultar os ditados atribuídos.</p>
          </div>
          <button type="button" class="mais" :aria-expanded="mostrarTurmas" @click="mostrarTurmas = !mostrarTurmas">
            {{ mostrarTurmas ? 'Ocultar turmas' : 'Ver ditados por turma' }}
          </button>
        </div>
        <div v-if="mostrarTurmas" class="turmas-relatorios">
          <p v-if="!turmasDitados.length" class="contexto">Nenhum ditado atribuído às suas turmas.</p>
          <div v-for="turma in turmasDitados" :key="turma.turmaId" class="turma-relatorio">
            <button type="button" class="turma-opcao" :aria-expanded="turmaAberta === turma.turmaId" @click="turmaAberta = turmaAberta === turma.turmaId ? null : turma.turmaId">
              <span>{{ turma.turmaNome }}</span><span class="contexto">{{ turma.ditados.length }} {{ turma.ditados.length === 1 ? 'ditado' : 'ditados' }}</span>
            </button>
            <div v-if="turmaAberta === turma.turmaId" class="ditados-card">
              <button v-for="ditado in turma.ditados" :key="ditado.ditadoId" type="button" class="ditado-opcao" @click="abrirResultados(turma, ditado)">
                <span>{{ ditado.ditadoTitulo }}</span><small>Prazo: {{ data(ditado.dataLimite) }}</small>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div class="layout-relatorio">
        <div class="coluna">
          <div class="graficos">
            <section aria-labelledby="rel-evolucao">
              <h2 id="rel-evolucao">Evolução do acerto médio</h2>
              <template v-if="painel.evolucao.length">
                <p class="legenda">Todas as turmas</p>
                <GraficoEvolucaoRelatorios :pontos="painel.evolucao" />
                <details>
                  <summary>Consultar valores do gráfico</summary>
                  <div class="rolagem">
                    <table>
                      <thead><tr><th>Data</th><th class="num">Todas as turmas</th></tr></thead>
                      <tbody>
                        <tr v-for="ponto in painel.evolucao" :key="ponto.periodo">
                          <td>{{ data(ponto.periodo) }}</td><td class="num">{{ percentual(ponto.acertoMedio) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </details>
              </template>
              <p v-else class="contexto">Nenhuma medição disponível no recorte.</p>
            </section>

            <section aria-labelledby="rel-categorias">
              <h2 id="rel-categorias">Erros por categoria</h2>
              <template v-if="erros.length">
                <p class="contexto">Ocorrências registradas</p>
                <p class="legenda">Todas as turmas · {{ numero(painel.respostasAvaliadas) }} respostas</p>
                <div class="rolagem barras-rolagem" tabindex="0" role="region" aria-label="Gráfico de categorias">
                  <div class="categorias" aria-hidden="true">
                    <div v-for="erro in erros" :key="erro.nome" class="categoria">
                      <div class="fundo-barra">
                        <div class="barra" :style="{ height: (erro.ocorrencias / (maiorErro * 1.2) * 100) + '%' }">
                          <span>{{ numero(erro.ocorrencias) }}</span>
                        </div>
                      </div>
                      <small>{{ erro.nome }}</small>
                    </div>
                  </div>
                </div>
                <details>
                  <summary>Ver contagens e bases</summary>
                  <div class="rolagem">
                    <table>
                      <thead><tr><th>Tipo cadastrado</th><th class="num">Todas as turmas</th></tr></thead>
                      <tbody>
                        <tr v-for="erro in erros" :key="erro.nome">
                          <td>{{ erro.nome }}</td>
                          <td class="num">{{ numero(erro.ocorrencias) }} de {{ numero(erro.respostasAvaliadas) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </details>
              </template>
              <p v-else class="contexto">{{ painel.respostasAvaliadas ? 'Nenhum erro por categoria registrado no recorte.' : 'Nenhuma resposta avaliada no recorte.' }}</p>
            </section>
          </div>

          <section aria-labelledby="rel-alunos">
            <h2 id="rel-alunos">Alunos acompanhados</h2>
            <div v-if="alunos.length" class="rolagem tabela-alunos" tabindex="0" role="region" aria-label="Tabela de alunos acompanhados">
              <table>
                <thead><tr><th>Aluno</th><th>Turma</th><th class="num">Acerto médio</th><th>Último ditado</th></tr></thead>
                <tbody>
                  <tr v-for="aluno in alunos" :key="aluno.turmaId + ':' + aluno.alunoId">
                    <td>{{ aluno.nome }}</td>
                    <td><RouterLink :to="{ name: 'Turmas', query: { turmaId: aluno.turmaId } }">{{ aluno.turmaNome }}</RouterLink></td>
                    <td class="num">{{ percentual(aluno.acertoMedio) }}</td>
                    <td>{{ data(aluno.ultimoDitado) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="contexto">Nenhum aluno acompanhado no recorte.</p>
            <p v-if="paginas.alunos.erro" role="alert">Não foi possível carregar mais alunos.</p>
            <button v-if="paginas.alunos.mais" type="button" class="mais" :disabled="paginas.alunos.carregando" @click="carregarMais('alunos')">
              {{ paginas.alunos.carregando ? 'Carregando…' : paginas.alunos.erro ? 'Tentar novamente' : 'Ver mais alunos' }}
            </button>
          </section>
        </div>

        <div class="coluna">
          <section aria-labelledby="rel-erros">
            <h2 id="rel-erros">Erros mais frequentes</h2>
            <p class="contexto">{{ erros.length ? 'Ocorrências em respostas avaliadas' : 'Nenhum erro registrado no recorte.' }}</p>
            <ul v-if="erros.length" class="erros-lista" tabindex="0" aria-label="Tipos de erro por frequência">
              <li v-for="(erro, i) in erros" :key="erro.nome">
                <span>{{ erro.nome }}</span>
                <progress :value="erro.ocorrencias" :max="maiorErro" aria-hidden="true" :style="{ '--cor-erro': coresErros[i % coresErros.length] }" />
                <span class="num contexto">{{ numero(erro.ocorrencias) }} de {{ numero(erro.respostasAvaliadas) }}</span>
              </li>
            </ul>
            <p v-if="painel.respostasAguardandoClassificacao" class="contexto pendencia">
              Respostas aguardando classificação: {{ numero(painel.respostasAguardandoClassificacao) }}
            </p>
          </section>

          <section aria-labelledby="rel-palavras">
            <h2 id="rel-palavras">Palavras com mais erros</h2>
            <p class="contexto">Todas as tentativas do período</p>
            <div v-if="palavras.length" class="rolagem" tabindex="0" role="region" aria-label="Tabela de palavras com mais erros">
              <table>
                <thead><tr><th>Palavra</th><th class="num">Erros</th><th class="num">Avaliações</th><th class="num">% de erros</th></tr></thead>
                <tbody>
                  <tr v-for="palavra in palavras" :key="palavra.palavra">
                    <td><strong>{{ palavra.palavra }}</strong></td><td class="num">{{ numero(palavra.erros) }}</td>
                    <td class="num">{{ numero(palavra.avaliacoes) }}</td><td class="num">{{ percentual(palavra.percentualErros) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="contexto">Nenhuma palavra com erro no recorte.</p>
            <p v-if="paginas.palavras.erro" role="alert">Não foi possível carregar mais palavras.</p>
            <button v-if="paginas.palavras.mais" type="button" class="mais" :disabled="paginas.palavras.carregando" @click="carregarMais('palavras')">
              {{ paginas.palavras.carregando ? 'Carregando…' : paginas.palavras.erro ? 'Tentar novamente' : 'Ver mais palavras' }}
            </button>
          </section>

          <section aria-labelledby="rel-feedback">
            <h2 id="rel-feedback">Feedback personalizado do professor</h2>
            <p class="contexto">Análise do recorte geral das turmas.</p>
            <p v-if="!painel.respostasAvaliadas" class="contexto">O feedback fica disponível quando houver respostas avaliadas.</p>
            <p v-else-if="feedbackFalhou" role="alert">Não foi possível gerar o feedback. Tente novamente.</p>
            <article v-if="feedback" ref="feedbackTexto" tabindex="-1">{{ feedback }}</article>
            <p v-if="feedback" class="feedback-modelo">Feedback gerado utilizando modelo de IA <strong>{{ feedbackModelo || 'não informado' }}</strong>.</p>
            <button v-if="painel.respostasAvaliadas && !feedback" type="button" class="mais" :disabled="gerando" @click="gerarFeedback">
              {{ gerando ? 'Gerando feedback…' : feedbackFalhou ? 'Tentar novamente' : 'Gerar feedback' }}
            </button>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import GraficoEvolucaoRelatorios from '@/components/GraficoEvolucaoRelatorios.vue'
import { ditadoService } from '@/services/ditadoService'

const formatador = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const numero = valor => formatador.format(valor)
const percentual = valor => valor == null ? '—' : numero(valor) + '%'
const data = valor => valor ? formatoData.format(new Date(valor)) : '—'
const coresErros = ['#185781', '#8d4b29', '#127873', '#71538c', '#456a35', '#80516c']
const imprimir = () => window.print()

const painel = ref(null)
const router = useRouter()
const carregando = ref(true)
const falha = ref(false)
const alunos = ref([])
const palavras = ref([])
const ditadosAtribuidos = ref([])
const mostrarTurmas = ref(false)
const turmaAberta = ref(null)
const turmasDitados = computed(() => {
  const mapa = new Map()
  for (const ditado of ditadosAtribuidos.value ?? []) {
    const turmaId = ditado.turmaId
    if (!mapa.has(turmaId)) mapa.set(turmaId, { turmaId, turmaNome: ditado.turmaNome || `Turma ${turmaId}`, ditados: [] })
    mapa.get(turmaId).ditados.push(ditado)
  }
  return [...mapa.values()]
})
const erros = computed(() => painel.value?.erros ?? [])
const maiorErro = computed(() => Math.max(1, ...erros.value.map(erro => erro.ocorrencias)))
const paginas = reactive({
  alunos: { atual: 1, mais: false, carregando: false, erro: false },
  palavras: { atual: 1, mais: false, carregando: false, erro: false },
})

async function carregar() {
  carregando.value = true
  falha.value = false
  try {
    const dados = await ditadoService.obterPainelProfessor()
    painel.value = dados
    feedback.value = dados.feedback?.texto ?? ''
    feedbackModelo.value = dados.feedback?.modelo ?? ''
    alunos.value = dados.alunos
    palavras.value = dados.palavras
    paginas.alunos.mais = dados.temMaisAlunos
    paginas.palavras.mais = dados.temMaisPalavras
  } catch {
    falha.value = true
  } finally {
    carregando.value = false
  }
}

async function carregarMais(chave) {
  const pagina = paginas[chave]
  pagina.carregando = true
  pagina.erro = false
  try {
    const proxima = pagina.atual + 1
    const dados = await ditadoService.obterPainelProfessor(chave === 'alunos'
      ? { paginaAlunos: proxima }
      : { paginaPalavras: proxima })
    if (chave === 'alunos') {
      alunos.value.push(...dados.alunos)
      pagina.mais = dados.temMaisAlunos
    } else {
      palavras.value.push(...dados.palavras)
      pagina.mais = dados.temMaisPalavras
    }
    pagina.atual = proxima
  } catch {
    pagina.erro = true
  } finally {
    pagina.carregando = false
  }
}

const feedback = ref('')
const feedbackModelo = ref('')
const feedbackTexto = ref(null)
const feedbackFalhou = ref(false)
const gerando = ref(false)

async function gerarFeedback() {
  gerando.value = true
  feedbackFalhou.value = false
  try {
    const resultado = await ditadoService.gerarFeedbackProfessor()
    feedback.value = resultado.texto
    feedbackModelo.value = resultado.modelo ?? ''
    await nextTick()
    feedbackTexto.value?.focus()
  } catch {
    feedbackFalhou.value = true
  } finally {
    gerando.value = false
  }
}

async function carregarDitadosAtribuidos() {
  try {
    ditadosAtribuidos.value = await ditadoService.listarMeusDitadosAtribuidos()
  } catch {
    ditadosAtribuidos.value = []
  }
}

function abrirResultados(turma, ditado) {
  router.push({ name: 'ResultadosDitadoProfessor', params: { turmaId: turma.turmaId, ditadoId: ditado.ditadoId } })
}

onMounted(() => {
  document.body.classList.add('pagina-relatorios')
  carregar()
  carregarDitadosAtribuidos()
})
onUnmounted(() => document.body.classList.remove('pagina-relatorios'))
</script>

<style scoped>
.relatorios {
  --texto: #161b24; --secundario: #4d5867; --acao: #185781; --grafico: #127873;
  --borda: #d6dee8; --superficie: #fcfdff;
  margin: 0 auto;
  max-width: 1472px;
  color: var(--texto);
  font: 16px/1.5 Aptos, 'Segoe UI', sans-serif;
  font-variant-numeric: tabular-nums;
}
.cabecalho { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
h1, h2, p { margin: 0; }
h1 { font-size: 2.5rem; line-height: 1.15; font-weight: 600; letter-spacing: -.02em; }
h2 { font-size: 1.25rem; line-height: 1.25; font-weight: 600; margin-bottom: 12px; }
.contexto, .legenda, small { color: var(--secundario); font-size: .875rem; }
.cabecalho .contexto { margin-top: 8px; }
button { color: var(--acao); background: var(--superficie); border: 1px solid #8aa4b6; border-radius: 4px; padding: 8px 12px; }
button:hover:enabled, a:hover { background: #e5eef6; }
button:disabled { opacity: .65; }
a, summary { color: var(--acao); text-underline-offset: 4px; }
summary { cursor: pointer; padding-block: 4px; }
.relatorios :focus-visible { outline: 2px solid var(--acao); outline-offset: 2px; }
.metricas { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px 24px; border-block: 1px solid var(--borda); padding: 16px 0; margin: 0 0 24px; }
.metricas dt { font-size: .875rem; color: var(--secundario); }
.metricas dd { margin: 0; font-size: 1.75rem; line-height: 1.25; font-weight: 600; }
.layout-relatorio { display: grid; grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr); gap: 24px; align-items: start; }
.coluna, .graficos { display: grid; gap: 24px; min-width: 0; }
section { min-width: 0; background: var(--superficie); border: 1px solid var(--borda); border-radius: 6px; padding: 20px; }
.secao-ditados { margin-bottom: 24px; }
.secao-cabecalho { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.turmas-relatorios { display: grid; gap: 8px; margin-top: 16px; }
.turma-relatorio { border: 1px solid var(--borda); border-radius: 4px; overflow: hidden; }
.turma-opcao, .ditado-opcao { display: flex; align-items: center; justify-content: space-between; width: 100%; text-align: left; border: 0; border-radius: 0; }
.turma-opcao { font-weight: 600; }
.ditados-card { display: grid; gap: 4px; padding: 8px; background: #f4f8fb; border-top: 1px solid var(--borda); }
.ditado-opcao { background: var(--superficie); }
.ditado-opcao small { margin-left: 12px; white-space: nowrap; }
.feedback-modelo { margin-top: 12px; color: var(--secundario); font-size: .875rem; }
.rolagem { overflow: auto; }
.tabela-alunos { max-height: 440px; }
.tabela-alunos table { min-width: 510px; }
.tabela-alunos th { position: sticky; top: 0; background: var(--superficie); }
details .rolagem { max-height: 320px; }
table { border-collapse: collapse; width: 100%; text-align: left; }
th, td { padding: 8px; border-bottom: 1px solid var(--borda); vertical-align: middle; }
th { font-weight: 600; font-size: .875rem; color: var(--secundario); }
tbody tr:last-child td { border-bottom: 0; }
.num { text-align: right; white-space: nowrap; }
.legenda { margin: 4px 0; }
.legenda::before { content: ''; display: inline-block; width: 18px; height: 3px; margin-right: 8px; vertical-align: middle; background: var(--grafico); }
.barras-rolagem { margin-block: 8px; }
.categorias { display: grid; grid-auto-flow: column; grid-auto-columns: 76px; width: max-content; }
.categoria { display: grid; grid-template-rows: 156px auto; gap: 4px; min-width: 0; text-align: center; }
.categoria small { font-size: .75rem; overflow-wrap: anywhere; padding-inline: 4px; }
.fundo-barra { display: flex; align-items: end; justify-content: center; border-bottom: 1px solid #8aa4b6; background: repeating-linear-gradient(to top, transparent 0 calc(25% - 1px), var(--borda) calc(25% - 1px) 25%); }
.barra { position: relative; width: 28px; background: var(--grafico); }
.barra span { position: absolute; inset: auto auto calc(100% + 4px) 50%; transform: translateX(-50%); font-size: .75rem; }
.erros-lista { list-style: none; max-height: 240px; padding: 0; margin: 8px 0 0; overflow: auto; }
.erros-lista li { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(32px, 1fr) max-content; align-items: center; gap: 8px; padding: 5px 0; border-bottom: 1px solid var(--borda); font-size: .875rem; }
.erros-lista li:last-child { border-bottom: 0; }
progress { appearance: none; width: 100%; height: 10px; border: 0; border-radius: 2px; overflow: hidden; }
progress::-webkit-progress-bar { background: #e3eaf1; }
progress::-webkit-progress-value { background: var(--cor-erro); }
progress::-moz-progress-bar { background: var(--cor-erro); }
.mais, .pendencia { margin-top: 12px; }
article { white-space: pre-wrap; overflow-wrap: anywhere; margin-top: 12px; }
@media (min-width: 1320px) { .graficos { grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); } }
@media (max-width: 1000px) { .layout-relatorio { grid-template-columns: 1fr; } }
@media (max-width: 560px) {
  .cabecalho { align-items: start; }
  h1 { font-size: 1.85rem; }
  section { padding: 12px; }
  .secao-cabecalho { align-items: start; flex-direction: column; }
  .secao-cabecalho .mais { margin-top: 8px; }
  .turma-opcao, .ditado-opcao { gap: 8px; align-items: flex-start; }
  .ditado-opcao small { white-space: normal; text-align: right; }
  .metricas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media print {
  :global(.pagina-relatorios .v-app-bar), :global(.pagina-relatorios .v-navigation-drawer) { display: none !important; }
  :global(.pagina-relatorios .v-main) { padding: 0 !important; background: white !important; }
  .relatorios button { display: none; }
  .layout-relatorio, .graficos, .coluna { display: block; }
  .rolagem, .erros-lista { max-height: none; overflow: visible; }
  section { break-inside: avoid; margin-bottom: 12px; }
}
</style>
