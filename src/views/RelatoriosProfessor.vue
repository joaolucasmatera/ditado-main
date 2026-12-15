<template>
  <div class="relatorios">
    <header class="cabecalho">
      <div>
        <RouterLink v-if="turmaId" class="voltar" :to="alunoId
          ? { name: 'RelatorioTurmaProfessor', params: { turmaId } }
          : { name: 'RelatoriosProfessor' }">{{ alunoId ? 'Voltar à turma' : 'Voltar aos relatórios' }}</RouterLink>
        <h1>{{ titulo }}</h1>
        <p class="contexto">Últimos 90 dias · {{ alunoId ? turmaNome : turmaId ? 'Comparação com a média geral' : 'Todas as turmas' }}</p>
      </div>
      <button type="button" :disabled="!painel || carregando" @click="imprimir">Exportar PDF</button>
    </header>

    <p v-if="carregando" role="status">Carregando relatórios…</p>
    <p v-else-if="indisponivel" role="alert">Este relatório está indisponível para seu acesso.</p>
    <div v-else-if="falha" role="alert">
      <p>{{ falha }}</p>
      <button type="button" @click="carregar">Tentar novamente</button>
    </div>

    <template v-else-if="painel">
      <dl class="metricas">
        <div v-if="!turmaId"><dt>Turmas acompanhadas</dt><dd>{{ numero(painel.turmasAcompanhadas) }}</dd></div>
        <div v-if="!alunoId">
          <dt>{{ turmaId ? 'Alunos na turma' : 'Alunos acompanhados' }}</dt>
          <dd>{{ numero(turmaId ? painel.alunosComDitado : painel.alunosAcompanhados) }}</dd>
          <small v-if="turmaId">de {{ numero(painel.alunosAcompanhados) }} alunos ativos</small>
        </div>
        <div>
          <dt>{{ turmaId && !alunoId ? 'Acerto médio da turma' : 'Acerto médio' }}</dt><dd>{{ percentual(painel.acertoMedio) }}</dd>
          <small>{{ numero(painel.respostasAvaliadas) }} respostas avaliadas</small>
          <small v-if="alunoId"> · Média da turma {{ percentual(painel.acertoReferencia) }}</small>
        </div>
        <div><dt>{{ turmaId && !alunoId ? 'Ditados concluídos' : 'Ditados realizados' }}</dt><dd>{{ numero(painel.ditadosRealizados) }}</dd>
          <small v-if="alunoId">de {{ numero(painel.ditadosPrevistos) }} previstos</small>
        </div>
        <div v-if="alunoId"><dt>Erros identificados</dt><dd>{{ numero(totalErros) }}</dd><small>em {{ numero(painel.respostasAvaliadas) }} respostas</small></div>
        <div v-else-if="turmaId"><dt>Participação</dt><dd>{{ percentual(participacao) }}</dd><small>{{ painel.alunosComDitado }} de {{ painel.alunosAcompanhados }} alunos</small></div>
      </dl>

      <div class="layout-relatorio">
        <div class="coluna" :class="{ 'coluna-turma': turmaId && !alunoId }">
          <div class="graficos" :class="{ 'graficos-turma': turmaId && !alunoId }">
            <section aria-labelledby="rel-evolucao">
              <h2 id="rel-evolucao">{{ alunoId ? 'Evolução individual' : turmaId ? 'Evolução do desempenho da turma' : 'Evolução do acerto médio' }}</h2>
              <div v-if="painel.evolucao.length || evolucaoReferencia.length" class="controles-evolucao">
                <div>
                  <p class="legenda" :class="{ 'legenda-ponto': pontoDoAluno }">{{ rotuloPrincipal }}<strong v-if="turmaId && painel.acertoMedio != null"> · {{ percentual(painel.acertoMedio) }} no período</strong></p>
                  <p v-if="evolucaoReferencia.length" class="legenda referencia">{{ rotuloReferencia }}<strong v-if="painel.acertoReferencia != null"> · {{ percentual(painel.acertoReferencia) }} no período</strong></p>
                  <p v-if="pontoDoAluno" class="contexto">O ponto verde é a única medição do aluno neste agrupamento.</p>
                  <p v-if="seriesCoincidem" class="contexto">As duas séries têm os mesmos valores neste agrupamento.</p>
                </div>
                <label class="contexto agrupamento">
                  Agrupar por
                  <select v-model="agrupamento" @change="carregarEvolucao">
                    <option value="dia">Dia</option>
                    <option value="semana">Semana</option>
                    <option value="mes">Mês</option>
                  </select>
                </label>
              </div>
              <p v-if="carregandoEvolucao" class="contexto" role="status">Atualizando gráfico…</p>
              <div v-else-if="falhaEvolucao" role="alert">
                <p class="contexto">Não foi possível atualizar o gráfico.</p>
                <button type="button" class="mais" @click="carregarEvolucao">Tentar novamente</button>
              </div>
              <template v-else-if="painel.evolucao.length || evolucaoReferencia.length">
                <GraficoEvolucaoRelatorios :pontos="painel.evolucao" :referencia="evolucaoReferencia"
                  :agrupamento="agrupamento" :rotulo-ponto="pontoDoAluno ? 'Aluno · ' + percentual(pontoDoAluno.acertoMedio) : ''"
                  :series-coincidem="seriesCoincidem" :nome-serie="rotuloPrincipal" :nome-referencia="rotuloReferencia"
                  :rotulo-periodo="periodoEvolucao" @selecionar="abrirRespostasPeriodo" />
                <p v-if="!painel.evolucao.length" class="contexto">Nenhuma medição no recorte selecionado.</p>
                <details>
                  <summary>Consultar valores do gráfico</summary>
                  <div class="rolagem">
                    <table>
                      <thead><tr><th>{{ rotulosPeriodo[agrupamento] }}</th><th v-if="evolucaoReferencia.length">Série</th><th class="num">Acerto médio</th><th class="num">Respostas</th><th>Abrir respostas</th></tr></thead>
                      <tbody>
                        <tr v-for="ponto in pontosTabela" :key="ponto.serie + ponto.periodo">
                          <td>{{ periodoEvolucao(ponto.periodo) }}</td>
                          <td v-if="evolucaoReferencia.length">{{ ponto.serie }}</td>
                          <td class="num">{{ percentual(ponto.acertoMedio) }}</td>
                          <td class="num">{{ numero(ponto.respostasAvaliadas) }}</td>
                          <td><button class="link-tentativas" type="button" @click="abrirRespostasPeriodo(ponto, $event.currentTarget)"
                            :aria-label="'Ver respostas de ' + ponto.serie + ' · ' + periodoEvolucao(ponto.periodo)">Ver respostas</button></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </details>
              </template>
              <p v-else class="contexto">Nenhuma medição disponível no recorte.</p>
            </section>

            <section class="categorias-secao" aria-labelledby="rel-categorias">
              <h2 id="rel-categorias">Erros por categoria</h2>
              <template v-if="categorias.length">
                <p v-if="baseComparacao" class="contexto">Percentual de ocorrências por categoria. Em cada série, dividimos as ocorrências pelo total de respostas avaliadas.</p>
                <div class="legendas-categorias">
                  <div>
                    <p class="legenda">{{ rotuloPrincipal }}</p>
                    <p class="contexto">{{ numero(totalCategorias) }} {{ totalCategorias === 1 ? 'ocorrência com categoria' : 'ocorrências com categoria' }}<template v-if="baseComparacao"> em {{ numero(painel.respostasAvaliadas) }} respostas</template></p>
                  </div>
                  <div v-if="baseComparacao">
                    <p class="legenda referencia">{{ rotuloReferencia }}</p>
                    <p class="contexto">{{ numero(totalCategoriasReferencia) }} ocorrências com categoria em {{ numero(painel.respostasReferencia) }} respostas</p>
                  </div>
                </div>
                <div class="rolagem barras-rolagem" tabindex="0" role="region" aria-label="Gráfico de categorias">
                  <div class="categorias" :class="{ 'categorias-comparadas': baseComparacao }" aria-hidden="true">
                    <div v-for="categoria in categorias" :key="categoria.codigo" class="categoria">
                      <div class="fundo-barra">
                        <div class="par-barras">
                          <div class="barra" :style="{ height: alturaCategoria(categoria.ocorrencias) }">
                            <span v-if="!baseComparacao" class="contagem-barra">{{ numero(categoria.ocorrencias) }} de {{ numero(totalCategorias) }}</span>
                          </div>
                          <div v-if="baseComparacao" class="barra referencia" :style="{ height: alturaCategoria(categoria.referencia, true) }"></div>
                        </div>
                      </div>
                      <small>{{ categoria.nome }}</small>
                      <div v-if="baseComparacao" class="valores-categoria">
                        <p class="legenda">{{ alunoId ? 'Aluno' : 'Turma' }} <strong>{{ percentual(taxaCategoria(categoria.ocorrencias)) }}</strong></p>
                        <p class="legenda referencia">{{ alunoId ? 'Turma' : 'Geral' }} <strong>{{ percentual(taxaCategoria(categoria.referencia, true)) }}</strong></p>
                      </div>
                    </div>
                  </div>
                </div>
                <details>
                  <summary>Ver contagens e bases</summary>
                  <div class="rolagem">
                    <table>
                      <thead><tr><th>Categoria</th><th class="num">{{ baseComparacao ? rotuloPrincipal : 'Ocorrências' }}</th><th v-if="baseComparacao" class="num">{{ rotuloReferencia }}</th></tr></thead>
                      <tbody>
                        <tr v-for="categoria in categorias" :key="categoria.codigo">
                          <td>{{ categoria.nome }}</td>
                          <td class="num">{{ contagemCategoria(categoria.ocorrencias, totalCategorias) }}</td>
                          <td v-if="baseComparacao" class="num">{{ contagemCategoria(categoria.referencia, totalCategoriasReferencia, true) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </details>
              </template>
              <p v-else class="contexto">{{ painel.respostasAvaliadas ? 'Nenhuma categoria pedagógica registrada no recorte.' : 'Nenhuma resposta avaliada no recorte.' }}</p>
            </section>
          </div>

          <section v-if="!turmaId" aria-labelledby="rel-turmas">
            <h2 id="rel-turmas">Turmas acompanhadas</h2>
            <p v-if="painel.turmas?.length" class="contexto">As tentativas incluem todas as entregas dos últimos 90 dias.</p>
            <div v-if="painel.turmas?.length" class="rolagem tabela-turmas" tabindex="0" role="region" aria-label="Tabela de turmas acompanhadas">
              <table>
                <thead><tr>
                  <th v-for="coluna in colunasTurmas" :key="coluna.chave" scope="col"
                    :class="{ num: coluna.numerica }" :aria-sort="ariaOrdem(ordemTurmas, coluna.chave)">
                    <button class="ordenar-coluna" type="button" @click="ordemTurmas = proximaOrdem(ordemTurmas, coluna.chave)">
                      {{ coluna.rotulo }}<span aria-hidden="true">{{ simboloOrdem(ordemTurmas, coluna.chave) }}</span>
                    </button>
                  </th>
                </tr></thead>
                <tbody>
                  <tr v-for="turma in turmasOrdenadas" :key="turma.turmaId">
                    <td><RouterLink :to="{ name: 'RelatorioTurmaProfessor', params: { turmaId: turma.turmaId } }">{{ turma.turmaNome }}</RouterLink></td>
                    <td class="num">{{ numero(turma.alunosAcompanhados) }}</td>
                    <td class="num">{{ turma.totalTentativas == null ? '—' : numero(turma.totalTentativas) }}</td>
                    <td class="num">{{ percentual(turma.acertoMedio) }}</td>
                    <td>
                      <details class="ditados-turma" @toggle="$event.target.open && carregarDitadosTurma(turma.turmaId)">
                        <summary :aria-label="'Ver ditados atribuídos a ' + turma.turmaNome">
                          <span>Ver ditados</span> <small v-if="turma.ditadosAtribuidos != null">({{ numero(turma.ditadosAtribuidos) }})</small>
                        </summary>
                        <p v-if="ditadosPorTurma[turma.turmaId]?.carregando" class="contexto" role="status">Carregando ditados…</p>
                        <template v-else-if="ditadosPorTurma[turma.turmaId]?.erro">
                          <p class="contexto" role="alert">Não foi possível carregar os ditados.</p>
                          <button type="button" @click="carregarDitadosTurma(turma.turmaId)">Tentar novamente</button>
                        </template>
                        <ul v-else-if="ditadosPorTurma[turma.turmaId]?.lista?.length" class="ditados-turma-lista">
                          <li v-for="ditado in ditadosPorTurma[turma.turmaId].lista" :key="ditado.ditadoId">
                            <RouterLink :to="{ name: 'ResultadosDitadoProfessor', params: { turmaId: turma.turmaId, ditadoId: ditado.ditadoId } }">
                              {{ ditado.ditadoTitulo }}
                            </RouterLink>
                          </li>
                        </ul>
                        <p v-else-if="ditadosPorTurma[turma.turmaId]?.lista" class="contexto">Nenhum ditado atribuído.</p>
                      </details>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="contexto">Nenhuma turma acompanhada no recorte.</p>
          </section>

          <section v-if="!alunoId" class="alunos-secao" aria-labelledby="rel-alunos">
            <h2 id="rel-alunos">{{ turmaId ? 'Alunos da turma' : 'Alunos acompanhados' }}</h2>
            <div v-if="alunos.length" class="rolagem tabela-alunos" tabindex="0" role="region" aria-label="Tabela de alunos acompanhados">
              <table>
                <thead><tr>
                  <th v-for="coluna in colunasAlunos" :key="coluna.chave" scope="col"
                    :class="{ num: coluna.numerica }" :aria-sort="ariaOrdem(ordemAlunos, coluna.chave)">
                    <button class="ordenar-coluna" type="button" :disabled="paginas.alunos.carregando" @click="ordenarLista('alunos', coluna.chave)">
                      {{ coluna.rotulo }}<span aria-hidden="true">{{ simboloOrdem(ordemAlunos, coluna.chave) }}</span>
                    </button>
                  </th>
                </tr></thead>
                <tbody>
                  <tr v-for="aluno in alunos" :key="aluno.turmaId + ':' + aluno.alunoId">
                    <td><RouterLink :to="{ name: 'RelatorioAlunoProfessor', params: { turmaId: aluno.turmaId, alunoId: aluno.alunoId } }">{{ aluno.nome }}</RouterLink></td>
                    <td v-if="!turmaId"><RouterLink :to="{ name: 'RelatorioTurmaProfessor', params: { turmaId: aluno.turmaId } }">{{ aluno.turmaNome }}</RouterLink></td>
                    <td class="num">{{ percentual(aluno.acertoMedio) }}</td>
                    <td>{{ data(aluno.ultimoDitado) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="contexto">Nenhum aluno acompanhado no recorte.</p>
            <p v-if="paginas.alunos.erro" role="alert">Não foi possível {{ paginas.alunos.erro === 'ordem' ? 'ordenar os alunos' : 'carregar mais alunos' }}.</p>
            <button v-if="paginas.alunos.mais" type="button" class="mais" :disabled="paginas.alunos.carregando" @click="carregarMais('alunos')">
              {{ paginas.alunos.carregando ? 'Carregando…' : paginas.alunos.erro === 'pagina' ? 'Tentar novamente' : 'Ver mais alunos' }}
            </button>
          </section>
          <section v-else aria-labelledby="rel-historico">
            <h2 id="rel-historico">Histórico de ditados</h2>
            <div v-if="painel.ditados.length" class="rolagem tabela-alunos" tabindex="0" role="region" aria-label="Histórico de ditados">
              <table>
                <thead><tr><th>Data</th><th>Ditado</th><th>Categoria</th><th class="num">Nota</th><th class="num">Erros</th><th>Tentativas</th></tr></thead>
                <tbody><tr v-for="ditado in painel.ditados" :key="ditado.ditadoId">
                  <td>{{ data(ditado.data) }}</td>
                  <td><RouterLink :to="destinoDitado(ditado)" title="Clique para ir à página de resultados do ditado">{{ ditado.titulo }}</RouterLink></td>
                  <td>{{ ditado.categorias.join(', ') || '—' }}</td><td class="num">{{ percentual(ditado.nota) }}</td>
                  <td class="num">{{ ditado.erros }} de {{ ditado.lacunas }}</td>
                  <td><button class="link-tentativas" type="button" :aria-label="'Ver tentativas de ' + ditado.titulo"
                    @click="abrirTentativas(ditado, $event.currentTarget)">Ver tentativas</button></td>
                </tr></tbody>
              </table>
            </div>
            <p v-else class="contexto">Nenhum ditado realizado no recorte.</p>
          </section>
        </div>

        <div class="coluna">
          <section v-if="turmaId && !alunoId" aria-labelledby="rel-ditados">
            <h2 id="rel-ditados">Ditados</h2>
            <p v-if="!painel.ditados.length" class="contexto">Nenhum ditado no recorte.</p>
            <ul v-else class="lista-ditados" tabindex="0" aria-label="Ditados do mais recente ao mais antigo">
              <li v-for="ditado in painel.ditados" :key="ditado.ditadoId">
                <div><RouterLink :to="destinoDitado(ditado)" title="Clique para ir à página de resultados do ditado">{{ ditado.titulo }}</RouterLink>
                  <p class="contexto">{{ data(ditado.data) }}<template v-if="ditado.categorias.length"> · {{ ditado.categorias.join(', ') }}</template></p></div>
                <span class="num">{{ percentual(ditado.nota) }}</span>
              </li>
            </ul>
          </section>
          <section aria-labelledby="rel-erros">
            <h2 id="rel-erros">{{ alunoId ? 'Erros mais frequentes do aluno' : 'Erros mais frequentes' }}</h2>
            <p v-if="erros.length" class="contexto">{{ numero(totalErros) }} {{ totalErros === 1 ? 'erro registrado' : 'erros registrados' }}</p>
            <p v-else class="contexto">Nenhum erro registrado no recorte.</p>
            <ul v-if="erros.length" class="erros-lista" tabindex="0" aria-label="Tipos de erro por frequência">
              <li v-for="(erro, i) in erros" :key="erro.nome">
                <span>{{ erro.nome }}</span>
                <progress :value="erro.ocorrencias" :max="totalErros" aria-hidden="true" :style="{ '--cor-erro': coresErros[i % coresErros.length] }" />
                <span class="num contexto">{{ numero(erro.ocorrencias) }} de {{ numero(totalErros) }}</span>
              </li>
            </ul>
            <p v-if="painel.respostasAguardandoClassificacao" class="contexto pendencia">
              Respostas aguardando classificação: {{ numero(painel.respostasAguardandoClassificacao) }}
            </p>
          </section>

          <section aria-labelledby="rel-palavras">
            <h2 id="rel-palavras">{{ alunoId ? 'Palavras com mais erros do aluno' : 'Palavras com mais erros' }}</h2>
            <p class="contexto">{{ alunoId ? 'Todas as tentativas do aluno no período' : 'Todas as tentativas do período' }}</p>
            <div v-if="palavras.length" class="rolagem" tabindex="0" role="region" aria-label="Tabela de palavras com mais erros">
              <table>
                <thead><tr>
                  <th v-for="coluna in colunasPalavras" :key="coluna.chave" scope="col" :class="{ num: coluna.chave !== 'palavra' }"
                    :aria-sort="ariaOrdem(ordemPalavras, coluna.chave)">
                    <button class="ordenar-coluna" type="button" :disabled="paginas.palavras.carregando" @click="ordenarLista('palavras', coluna.chave)">
                      {{ coluna.rotulo }}<span aria-hidden="true">{{ simboloOrdem(ordemPalavras, coluna.chave) }}</span>
                    </button>
                  </th>
                </tr></thead>
                <tbody>
                  <tr v-for="palavra in palavras" :key="palavra.palavra">
                    <td><strong>{{ palavra.palavra }}</strong></td><td class="num">{{ numero(palavra.erros) }}</td>
                    <td class="num">{{ numero(palavra.avaliacoes) }}</td><td class="num">{{ percentual(palavra.percentualErros) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="contexto">Nenhuma palavra com erro no recorte.</p>
            <p v-if="paginas.palavras.erro" role="alert">Não foi possível {{ paginas.palavras.erro === 'ordem' ? 'ordenar as palavras' : 'carregar mais palavras' }}.</p>
            <button v-if="paginas.palavras.mais" type="button" class="mais" :disabled="paginas.palavras.carregando" @click="carregarMais('palavras')">
              {{ paginas.palavras.carregando ? 'Carregando…' : paginas.palavras.erro === 'pagina' ? 'Tentar novamente' : 'Ver mais palavras' }}
            </button>
          </section>

          <section aria-labelledby="rel-feedback">
            <h2 id="rel-feedback">Feedback personalizado do professor</h2>
            <p class="aviso-ia"><strong>Feedback gerado por inteligência artificial.</strong> Revise a interpretação e as sugestões antes de usá-las no planejamento pedagógico.</p>
            <p class="contexto">{{ alunoId ? 'Análise do desempenho individual.' : turmaId ? 'Análise do desempenho da turma.' : 'Análise do recorte geral das turmas.' }}</p>
            <p v-if="!painel.respostasAvaliadas" class="contexto">O feedback fica disponível quando houver respostas avaliadas.</p>
            <p v-else-if="feedbackFalhou" role="alert">Não foi possível gerar o feedback. Tente novamente.</p>
            <article v-if="feedback?.texto" ref="feedbackTexto" tabindex="-1">{{ feedback.texto }}</article>
            <p v-if="feedback?.texto" class="feedback-modelo">
              Feedback gerado utilizando modelo de IA <strong>{{ feedback.modelo || 'não informado' }}</strong>.
              <template v-if="feedback.criadoEm">
                Gerado em <time :datetime="feedback.criadoEm">{{ formatadorFeedback.format(new Date(feedback.criadoEm)) }}</time>.
              </template>
            </p>
            <button v-if="painel.respostasAvaliadas" type="button" class="mais" :disabled="gerando" @click="gerarFeedback">
              {{ gerando ? 'Gerando feedback…' : feedback?.texto ? 'Gerar novamente' : feedbackFalhou ? 'Tentar novamente' : 'Gerar feedback' }}
            </button>
          </section>
        </div>
      </div>
      <HistoricoTentativasAluno v-if="alunoId && ditadoSelecionado" v-model="tentativasAbertas"
        :turma-id="turmaId" :aluno-id="alunoId" :aluno-nome="painel.nomeAluno"
        :ditado-id="ditadoSelecionado.ditadoId" :ditado-titulo="ditadoSelecionado.titulo"
        @after-leave="focarBotaoTentativas" />
      <v-dialog v-model="respostasAbertas" max-width="1040" scrollable aria-label="Respostas do período" @after-leave="voltarAoPeriodo">
        <v-card v-if="periodoSelecionado" class="respostas-periodo">
          <v-card-title>Respostas do período</v-card-title>
          <v-card-subtitle>{{ periodoSelecionado.rotulo }} · {{ periodoSelecionado.serie }}</v-card-subtitle>
          <v-card-text>
            <p class="contexto">{{ numero(periodoSelecionado.respostasAvaliadas) }} respostas no gráfico · Horário UTC</p>
            <p v-if="consultandoRespostas" role="status">Carregando respostas…</p>
            <div v-if="erroRespostas">
              <p role="alert">Não foi possível carregar as respostas deste período.</p>
              <button type="button" @click="carregarRespostasPeriodo">Tentar novamente</button>
            </div>
            <p v-else-if="!consultandoRespostas && !respostasPeriodo.length">Nenhuma resposta avaliada neste período.</p>
            <div v-if="respostasPeriodo.length" class="rolagem respostas-periodo-tabela" role="region" tabindex="0" aria-label="Tabela de respostas avaliadas">
              <table>
                <thead><tr><th scope="col">Data</th><th scope="col">Turma</th><th scope="col">Aluno</th><th scope="col">Ditado</th><th scope="col">Esperada</th><th scope="col">Resposta</th><th scope="col">Resultado</th></tr></thead>
                <tbody><tr v-for="r in respostasPeriodo" :key="r.id">
                  <td>{{ data(r.data) }}</td><td>{{ r.turma }}</td><td>{{ r.aluno }}</td><td>{{ r.ditado }}</td>
                  <td>{{ r.esperada }}</td><td>{{ r.ausente ? 'Sem resposta' : r.fornecida }}</td><td>{{ r.correta ? 'Acerto' : 'Erro' }}</td>
                </tr></tbody>
              </table>
            </div>
            <button v-if="maisRespostas && !erroRespostas" type="button" class="mais" :disabled="consultandoRespostas" @click="carregarRespostasPeriodo">Ver mais respostas</button>
          </v-card-text>
          <v-card-actions><v-spacer /><v-btn @click="respostasAbertas = false">Fechar</v-btn></v-card-actions>
        </v-card>
      </v-dialog>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import GraficoEvolucaoRelatorios from '@/components/GraficoEvolucaoRelatorios.vue'
import HistoricoTentativasAluno from '@/components/HistoricoTentativasAluno.vue'
import { ditadoService } from '@/services/ditadoService'

const formatador = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const formatoPercentual = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' })
const numero = valor => formatador.format(valor)
const percentual = valor => valor == null ? '—' : formatoPercentual.format(valor) + '%'
const data = valor => valor ? formatoData.format(new Date(valor)) : '—'
const coresErros = ['#185781', '#8d4b29', '#127873', '#71538c', '#456a35', '#80516c']
const imprimir = () => {
  document.querySelectorAll('.relatorios details:not(.ditados-turma)').forEach(detalhe => { detalhe.open = true })
  window.print()
}

const painel = ref(null)
const ditadosPorTurma = reactive({})
async function carregarDitadosTurma(id) {
  if (ditadosPorTurma[id]?.carregando || ditadosPorTurma[id]?.lista) return
  ditadosPorTurma[id] = { carregando: true }
  try {
    const ditados = await ditadoService.listarMeusDitadosAtribuidos(id)
    const daTurma = ditados.filter(ditado => ditado.turmaId === id)
    ditadosPorTurma[id] = { lista: [...new Map(daTurma.map(ditado => [ditado.ditadoId, ditado])).values()] }
  } catch {
    ditadosPorTurma[id] = { erro: true }
  }
}
const { turmaId, alunoId } = useRoute().params
const recorte = { turmaId, alunoId }
const turmaNome = computed(() => painel.value?.turmas?.[0]?.turmaNome || 'Turma')
const titulo = computed(() => alunoId ? painel.value?.nomeAluno || 'Ficha do aluno' : turmaId ? turmaNome.value : 'Relatórios')
const rotuloPrincipal = computed(() => turmaId ? titulo.value : 'Todas as turmas')
const rotuloReferencia = alunoId ? 'Média da turma' : 'Média geral'
const evolucaoReferencia = computed(() => painel.value?.evolucaoReferencia ?? [])
const pontoDoAluno = computed(() => alunoId && painel.value?.evolucao.length === 1 ? painel.value.evolucao[0] : null)
const seriesCoincidem = computed(() => {
  const pontos = painel.value?.evolucao ?? []
  return pontos.length > 0 && pontos.length === evolucaoReferencia.value.length &&
    pontos.every((ponto, i) => ponto.periodo === evolucaoReferencia.value[i].periodo &&
      ponto.acertoMedio === evolucaoReferencia.value[i].acertoMedio)
})
const pontosTabela = computed(() => [
  ...painel.value.evolucao.map(ponto => ({ ...ponto, serie: rotuloPrincipal.value })),
  ...evolucaoReferencia.value.map(ponto => ({ ...ponto, serie: rotuloReferencia, referencia: true })),
])
const participacao = computed(() => painel.value.alunosAcompanhados
  ? painel.value.alunosComDitado / painel.value.alunosAcompanhados * 100 : null)
const ditadoSelecionado = ref(null)
const tentativasAbertas = ref(false)
let ultimoBotaoTentativas
function abrirTentativas(ditado, botao) {
  ultimoBotaoTentativas = botao
  ditadoSelecionado.value = ditado
  tentativasAbertas.value = true
}
function focarBotaoTentativas() {
  ultimoBotaoTentativas?.focus()
}
function destinoDitado(ditado) {
  return {
    name: 'ResultadosDitadoProfessor',
    params: { turmaId, ditadoId: ditado.ditadoId },
    query: alunoId
      ? { fichaAluno: alunoId, resultado: ditado.melhorTentativaId }
      : { relatorioTurma: '1' },
  }
}
const agrupamento = ref('semana')
const rotulosPeriodo = { dia: 'Dia', semana: 'Semana', mes: 'Mês' }
const carregandoEvolucao = ref(false)
const falhaEvolucao = ref(false)
let consultaEvolucao = 0
function intervaloEvolucao(valor) {
  const primeiro = new Date(valor)
  const fim = new Date(primeiro)
  if (agrupamento.value === 'mes') fim.setUTCMonth(fim.getUTCMonth() + 1)
  else fim.setUTCDate(fim.getUTCDate() + (agrupamento.value === 'semana' ? 7 : 1))
  const de = new Date(Math.max(+primeiro, +new Date(painel.value.periodoInicio)))
  const ate = new Date(Math.min(+fim, +new Date(painel.value.periodoFim)) - 86400000)
  return { de, ate }
}
function periodoEvolucao(valor) {
  const { de, ate } = intervaloEvolucao(valor)
  return agrupamento.value === 'dia' ? 'Dia ' + data(de) :
    `${rotulosPeriodo[agrupamento.value]} de ${data(de)} a ${data(ate)}`
}
const respostasAbertas = ref(false)
const respostasPeriodo = ref([])
const periodoSelecionado = ref(null)
const consultandoRespostas = ref(false)
const erroRespostas = ref(false)
const maisRespostas = ref(false)
let paginaRespostas = 1
let controlePeriodo
function abrirRespostasPeriodo(ponto, botao) {
  const { de, ate } = intervaloEvolucao(ponto.periodo)
  const escopo = ponto.referencia ? { turmaId: alunoId ? turmaId : undefined } : recorte
  periodoSelecionado.value = {
    ...ponto, botao, rotulo: periodoEvolucao(ponto.periodo),
    params: { ...escopo, de: de.toISOString().slice(0, 10), ate: ate.toISOString().slice(0, 10) },
  }
  paginaRespostas = 1
  respostasPeriodo.value = []
  maisRespostas.value = false
  respostasAbertas.value = true
  carregarRespostasPeriodo()
}
function voltarAoPeriodo() {
  controlePeriodo = null
  periodoSelecionado.value?.botao?.focus()
}
async function carregarRespostasPeriodo() {
  const controle = {}
  controlePeriodo = controle
  consultandoRespostas.value = true
  erroRespostas.value = false
  try {
    const dados = await ditadoService.listarRespostasDoPeriodo({ ...periodoSelecionado.value.params, pagina: paginaRespostas })
    if (controlePeriodo !== controle || !respostasAbertas.value) return
    respostasPeriodo.value.push(...dados.respostas)
    maisRespostas.value = dados.temMais
    paginaRespostas += 1
  } catch {
    if (controlePeriodo === controle) erroRespostas.value = true
  } finally {
    if (controlePeriodo === controle) consultandoRespostas.value = false
  }
}
const carregando = ref(true)
const falha = ref('')
const indisponivel = ref(false)
const alunos = ref([])
const palavras = ref([])
const erros = computed(() => painel.value?.erros ?? [])
const categorias = computed(() => {
  const principais = painel.value?.categorias ?? []
  const referencia = new Map((baseComparacao.value ? painel.value.categoriasReferencia ?? [] : []).map(c => [c.codigo, c]))
  const codigos = new Set(principais.map(c => c.codigo))
  return [
    ...principais.map(c => ({ ...c, referencia: referencia.get(c.codigo)?.ocorrencias ?? 0 })),
    ...[...referencia.values()].filter(c => !alunoId && !codigos.has(c.codigo))
      .map(c => ({ ...c, ocorrencias: 0, referencia: c.ocorrencias })),
  ]
})
const totalErros = computed(() => erros.value.reduce((total, erro) => total + erro.ocorrencias, 0))
const totalCategorias = computed(() => categorias.value.reduce((total, categoria) => total + categoria.ocorrencias, 0))
const totalCategoriasReferencia = computed(() => (painel.value?.categoriasReferencia ?? [])
  .reduce((total, categoria) => total + categoria.ocorrencias, 0))
const baseComparacao = computed(() => painel.value?.respostasAvaliadas > 0 && painel.value?.respostasReferencia > 0)
const escalaCategoria = computed(() => Math.max(1, ...categorias.value.flatMap(c => [
  taxaCategoria(c.ocorrencias),
  taxaCategoria(c.referencia, true),
])))
function alturaCategoria(ocorrencias, referencia = false) {
  if (!baseComparacao.value) return (totalCategorias.value ? ocorrencias / totalCategorias.value * 100 : 0) + '%'
  return (taxaCategoria(ocorrencias, referencia) / escalaCategoria.value * 100) + '%'
}
function taxaCategoria(ocorrencias, referencia = false) {
  const respostas = referencia ? painel.value.respostasReferencia : painel.value.respostasAvaliadas
  return respostas ? ocorrencias * 100 / respostas : 0
}
function contagemCategoria(ocorrencias, total, referencia = false) {
  if (!baseComparacao.value) return `${numero(ocorrencias)} de ${numero(total)} ocorrências categorizadas`
  const respostas = referencia ? painel.value.respostasReferencia : painel.value.respostasAvaliadas
  const unidade = ocorrencias === 1 ? 'ocorrência' : 'ocorrências'
  return `${numero(ocorrencias)} ${unidade} em ${numero(respostas)} respostas (${percentual(taxaCategoria(ocorrencias, referencia))})`
}
const colunasPalavras = [
  { chave: 'palavra', rotulo: 'Palavra' }, { chave: 'erros', rotulo: 'Erros' },
  { chave: 'avaliacoes', rotulo: 'Avaliações' }, { chave: 'percentual', rotulo: '% de erros' },
]
const colunasTurmas = [
  { chave: 'turmaNome', rotulo: 'Turma' }, { chave: 'alunosAcompanhados', rotulo: 'Alunos', numerica: true },
  { chave: 'totalTentativas', rotulo: 'Tentativas', numerica: true }, { chave: 'acertoMedio', rotulo: 'Acerto médio', numerica: true },
  { chave: 'ditadosAtribuidos', rotulo: 'Ditados atribuídos' },
]
const colunasAlunos = [
  { chave: 'nome', rotulo: 'Aluno' }, ...(!turmaId ? [{ chave: 'turma', rotulo: 'Turma' }] : []),
  { chave: 'acerto', rotulo: 'Acerto médio', numerica: true }, { chave: 'ultimoDitado', rotulo: 'Último ditado' },
]
const ordemTurmas = ref({ coluna: 'turmaNome', direcao: 'asc' })
const ordemAlunos = ref({ coluna: 'acerto', direcao: 'asc' })
const ordemPalavras = ref({ coluna: 'erros', direcao: 'desc' })
const ordens = { alunos: ordemAlunos, palavras: ordemPalavras }
const colunasTexto = ['turmaNome', 'nome', 'turma', 'palavra']
const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })
const turmasOrdenadas = computed(() => {
  const { coluna, direcao } = ordemTurmas.value
  return [...(painel.value?.turmas ?? [])].sort((a, b) => {
    const esquerda = a[coluna]
    const direita = b[coluna]
    const desempate = collator.compare(a.turmaNome, b.turmaNome) || a.turmaId - b.turmaId
    if (esquerda == null || direita == null) return Number(esquerda == null) - Number(direita == null) || desempate
    const comparacao = coluna === 'turmaNome' ? collator.compare(esquerda, direita) : esquerda - direita
    return comparacao * (direcao === 'asc' ? 1 : -1) || desempate
  })
})
function proximaOrdem(atual, coluna) {
  if (atual.coluna === coluna) return { coluna, direcao: atual.direcao === 'asc' ? 'desc' : 'asc' }
  return { coluna, direcao: colunasTexto.includes(coluna) ? 'asc' : 'desc' }
}
const ariaOrdem = (ordem, coluna) => ordem.coluna === coluna
  ? (ordem.direcao === 'asc' ? 'ascending' : 'descending') : undefined
const simboloOrdem = (ordem, coluna) => ordem.coluna === coluna ? (ordem.direcao === 'asc' ? '↑' : '↓') : '↕'
const paginas = reactive({
  alunos: { atual: 1, mais: false, carregando: false, erro: false },
  palavras: { atual: 1, mais: false, carregando: false, erro: false },
})

async function carregar() {
  carregando.value = true
  falha.value = ''
  painel.value = null
  indisponivel.value = false
  try {
    const dados = await ditadoService.obterPainelProfessor({ ...recorte, agrupamento: agrupamento.value })
    if (turmaId && (!Array.isArray(dados.ditados) ||
      dados.turmas?.length !== 1 || String(dados.turmas[0].turmaId) !== turmaId ||
      (alunoId && !dados.nomeAluno))) {
      falha.value = 'A API conectada ainda não oferece este recorte do relatório.'
      return
    }
    painel.value = dados
    feedback.value = dados.feedback
    alunos.value = dados.alunos
    palavras.value = dados.palavras
    paginas.alunos.mais = dados.temMaisAlunos
    paginas.palavras.mais = dados.temMaisPalavras
  } catch (erro) {
    indisponivel.value = erro.response?.status === 404 || erro.response?.status === 403
    if (!indisponivel.value) falha.value = 'Não foi possível carregar os relatórios.'
  } finally {
    carregando.value = false
  }
}

async function carregarEvolucao() {
  const consulta = ++consultaEvolucao
  carregandoEvolucao.value = true
  falhaEvolucao.value = false
  try {
    const dados = await ditadoService.obterPainelProfessor({ ...recorte, agrupamento: agrupamento.value })
    if (consulta === consultaEvolucao) {
      painel.value.evolucao = dados.evolucao
      painel.value.evolucaoReferencia = dados.evolucaoReferencia
    }
  } catch {
    if (consulta === consultaEvolucao) falhaEvolucao.value = true
  } finally {
    if (consulta === consultaEvolucao) carregandoEvolucao.value = false
  }
}

async function carregarMais(chave) {
  const pagina = paginas[chave]
  pagina.carregando = true
  pagina.erro = false
  try {
    const proxima = pagina.atual + 1
    const dados = await ditadoService.obterPainelProfessor({
      ...recorte, [chave === 'alunos' ? 'paginaAlunos' : 'paginaPalavras']: proxima,
      ...parametrosOrdem(chave, ordens[chave].value),
    })
    if (chave === 'alunos') {
      alunos.value.push(...dados.alunos)
      pagina.mais = dados.temMaisAlunos
    } else {
      palavras.value.push(...dados.palavras)
      pagina.mais = dados.temMaisPalavras
    }
    pagina.atual = proxima
  } catch {
    pagina.erro = 'pagina'
  } finally {
    pagina.carregando = false
  }
}

const parametrosOrdem = (chave, { coluna, direcao }) => chave === 'alunos'
  ? { ordenarAlunos: coluna, direcaoAlunos: direcao }
  : { ordenarPalavras: coluna, direcaoPalavras: direcao }
async function ordenarLista(chave, coluna) {
  const pagina = paginas[chave]
  if (pagina.carregando) return
  const ordem = proximaOrdem(ordens[chave].value, coluna)
  pagina.carregando = true
  pagina.erro = false
  try {
    const dados = await ditadoService.obterPainelProfessor({ ...recorte, ...parametrosOrdem(chave, ordem) })
    if (chave === 'alunos') {
      alunos.value = dados.alunos
      pagina.mais = dados.temMaisAlunos
    } else {
      palavras.value = dados.palavras
      pagina.mais = dados.temMaisPalavras
    }
    ordens[chave].value = ordem
    pagina.atual = 1
  } catch {
    pagina.erro = 'ordem'
  } finally {
    pagina.carregando = false
  }
}

const formatadorFeedback = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const feedback = ref(null)
const feedbackTexto = ref(null)
const feedbackFalhou = ref(false)
const gerando = ref(false)

async function gerarFeedback() {
  if (gerando.value) return
  gerando.value = true
  feedbackFalhou.value = false
  try {
    feedback.value = await ditadoService.gerarFeedbackProfessor(Boolean(feedback.value?.texto), recorte)
    await nextTick()
    feedbackTexto.value?.focus()
  } catch {
    feedbackFalhou.value = true
  } finally {
    gerando.value = false
  }
}

onMounted(() => {
  document.body.classList.add('pagina-relatorios')
  carregar()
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
.feedback-modelo { margin-top: 12px; color: var(--secundario); font-size: .875rem; }
.aviso-ia { margin-bottom: 12px; padding: 8px 12px; border-inline-start: 3px solid var(--acao); background: #eef4fa; font-size: .875rem; }
.ordenar-coluna { display: inline-flex; align-items: center; gap: 5px; padding: 4px 0; border: 0; white-space: nowrap; }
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
.legenda-ponto::before { width: 10px; height: 10px; margin-inline: 4px 12px; border-radius: 50%; }
.legenda.referencia::before, .barra.referencia { background: #8d4b29; }
.legendas-categorias { display: flex; flex-wrap: wrap; gap: 4px 24px; margin-block: 8px 12px; }
.par-barras { display: flex; align-items: end; justify-content: center; gap: 4px; width: 100%; height: 80%; }
.par-barras .barra { max-width: 32%; position: relative; }
.contagem-barra { position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); white-space: nowrap; }
.valores-categoria { display: grid; justify-content: center; gap: 2px; padding-inline: 4px; }
.valores-categoria .legenda { display: grid; grid-template-columns: 10px 3em auto; align-items: center; gap: 4px; margin: 0; text-align: left; font-size: .75rem; }
.valores-categoria .legenda::before { width: 10px; height: 8px; margin: 0; border-radius: 2px; }
.valores-categoria strong { justify-self: end; white-space: nowrap; }
.link-tentativas { padding: 4px 0; border: 0; white-space: nowrap; text-decoration: underline; text-underline-offset: 4px; }
.graficos.graficos-turma { display: contents; }
.coluna-turma .alunos-secao { grid-row: 2; }
.lista-ditados { padding: 0; list-style: none; }
.tabela-turmas { max-height: 320px; }
.respostas-periodo-tabela table { min-width: 720px; }
.respostas-periodo-tabela td { overflow-wrap: anywhere; }
.tabela-turmas table { min-width: 540px; }
.ditados-turma { min-width: 120px; }
.ditados-turma-lista { margin: 4px 0; padding-inline-start: 16px; }
.lista-ditados { max-height: 320px; overflow: auto; }
.lista-ditados li { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--borda); }
.voltar { display: inline-block; margin-bottom: 8px; }
.controles-evolucao { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; margin-bottom: 8px; }
.agrupamento { display: inline-flex; align-items: center; gap: 8px; }
.agrupamento select { appearance: auto; color: var(--acao); background: var(--superficie); border: 1px solid #8aa4b6; border-radius: 4px; min-height: 36px; padding: 4px 8px; }
.agrupamento select:hover { background: #e5eef6; }
.barras-rolagem { margin-block: 8px; }
.categorias { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(76px, 1fr); width: 100%; }
.categorias-comparadas { grid-auto-columns: minmax(112px, 1fr); }
.categoria { display: grid; grid-template-rows: 156px auto; gap: 4px; min-width: 0; text-align: center; }
.categoria small { font-size: .75rem; overflow-wrap: anywhere; padding-inline: 4px; }
.fundo-barra { display: flex; flex-direction: column; align-items: center; justify-content: end; gap: 4px; border-bottom: 1px solid #8aa4b6; background: repeating-linear-gradient(to top, transparent 0 calc(25% - 1px), var(--borda) calc(25% - 1px) 25%); }
.fundo-barra span { font-size: .75rem; overflow-wrap: anywhere; }
.barra { width: 28px; background: var(--grafico); }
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
  .metricas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media print {
  :global(.pagina-relatorios .v-app-bar), :global(.pagina-relatorios .v-navigation-drawer) { display: none !important; }
  :global(.pagina-relatorios .v-main) { padding: 0 !important; background: white !important; }
  .relatorios button:not(.ordenar-coluna), .agrupamento { display: none; }
  .ordenar-coluna span { display: none; }
  .layout-relatorio, .graficos, .coluna { display: block; }
  .rolagem, .erros-lista { max-height: none; overflow: visible; }
  section { break-inside: avoid; margin-bottom: 12px; }
}
</style>
