<template>
  <div class="cadastro-alunos">
    <header class="mb-3">
      <v-btn :to="{ name: 'Usuarios' }" variant="text" prepend-icon="mdi-arrow-left"
        class="text-none ml-n3 mb-1" :disabled="loteOcupado">Voltar para usuários</v-btn>
      <p class="text-body-2 text-medium-emphasis">
        Digite o nome e o número da chamada de cada aluno. A matrícula é opcional.
      </p>
    </header>
    <section class="bg-surface border rounded-lg pa-3 pa-sm-4 mb-4" aria-label="Turma e importação">
      <div class="d-flex flex-column flex-sm-row align-sm-center ga-2 mb-3">
        <v-select v-model="manualTurmaId" :items="turmasManuais" item-title="nome" item-value="id" label="Turma" variant="outlined" density="compact" no-data-text="Nenhuma turma ativa disponível" hide-details="auto" :loading="carregandoTurmas" :disabled="loteOcupado || carregandoTurmas" />
        <v-dialog v-model="dialogCriarTurmaManual" max-width="500" :persistent="salvandoTurmaManual" aria-label="Criar nova turma">
          <template #activator="{ props }">
            <v-btn v-bind="props" :disabled="loteOcupado || carregandoTurmas" variant="outlined" prepend-icon="mdi-plus" class="text-none" @click="prepararTurmaManual">
              Criar nova turma
            </v-btn>
          </template>
          <v-card title="Criar nova turma">
            <v-form @submit.prevent="salvarTurmaManual">
              <v-card-text>
                <CamposObrigatoriosTurma
                  v-model:nome="novaTurmaManual.nome"
                  v-model:serie="novaTurmaManual.serie"
                  v-model:ano-letivo="novaTurmaManual.anoLetivo"
                />
                <v-alert v-if="erroTurmaManual" type="error" variant="tonal">{{ erroTurmaManual }}</v-alert>
              </v-card-text>
              <v-card-actions>
                <v-spacer />
                <v-btn :disabled="salvandoTurmaManual" @click="dialogCriarTurmaManual = false">Cancelar</v-btn>
                <v-btn type="submit" color="primary" variant="flat" :loading="salvandoTurmaManual">Criar turma</v-btn>
              </v-card-actions>
            </v-form>
          </v-card>
        </v-dialog>
      </div>
      <input ref="inputImportacao" type="file" accept=".csv,.xls,.xlsx,.doc,.docx" class="d-none" @change="aoSelecionarImportacao" />
      <p class="text-body-2 mb-2">Você também pode importar a lista de chamada da turma para criar várias contas de alunos de uma vez só.</p>
      <div class="d-flex flex-wrap align-center ga-2">
        <v-btn type="button" variant="outlined" prepend-icon="mdi-file-upload" :disabled="salvandoManual"
          :loading="importandoAlunos" aria-describedby="formatos-importacao" @click="abrirSeletorImportacao">Selecionar arquivo</v-btn>
        <span class="text-body-2 text-grey-darken-1 text-break">{{ arquivoImportacaoNome || 'Nenhum arquivo selecionado' }}</span>
      </div>
      <p id="formatos-importacao" class="text-body-2 text-medium-emphasis mt-2">Use um arquivo CSV, XLS, XLSX, DOC ou DOCX.</p>
    </section>

    <section>
      <h2 id="titulo-alunos-adicionados" class="text-subtitle-1 font-weight-bold mb-1">
        Alunos adicionados ({{ linhasManuais.length }})
      </h2>
      <div v-if="linhasManuais.length" class="lote-lista-scroll lote-lista-scroll--adicionados" role="region"
        aria-labelledby="titulo-alunos-adicionados" tabindex="0">
        <v-table density="compact" class="lote-tabela">
          <thead role="rowgroup"><tr role="row">
            <th class="lote-col-chamada" role="columnheader">Chamada</th><th role="columnheader">Nome</th>
            <th class="lote-col-matricula" role="columnheader">Matrícula</th><th class="lote-col-excluir" role="columnheader">Ações</th>
          </tr></thead>
          <tbody role="rowgroup" @keydown="navegarCelulas">
            <tr v-for="(linha, indice) in linhasManuais" :key="linha.id" role="row">
              <td role="cell" data-label="Chamada">
                <v-text-field v-model="linha.numeroChamada" inputmode="numeric"
                  :aria-label="`Número da chamada, linha ${indice + 1}`" density="compact" variant="outlined" hide-details :disabled="loteOcupado" />
              </td>
              <td role="cell" data-label="Nome">
                <v-text-field v-model="linha.nome" :aria-label="`Nome, linha ${indice + 1}`"
                  density="compact" variant="outlined" hide-details :disabled="loteOcupado" />
              </td>
              <td role="cell" data-label="Matrícula" class="lote-celula-matricula">
                <v-text-field v-model="linha.matricula" :aria-label="`Matrícula, linha ${indice + 1}`"
                  density="compact" variant="outlined" hide-details :disabled="loteOcupado" />
              </td>
              <td role="cell" class="lote-celula-acoes">
                <v-btn icon="mdi-delete-outline" size="small" variant="text" color="error" :disabled="loteOcupado"
                  :aria-label="`Excluir aluno da linha ${indice + 1}`" @click="removerLinhaManual(indice)" />
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
      <p v-else class="text-body-2 text-medium-emphasis">Nenhum aluno adicionado.</p>
      <div class="mt-3 d-flex flex-wrap ga-2">
        <v-btn id="adicionar-linha-aluno" variant="text" prepend-icon="mdi-plus" :disabled="loteOcupado" @click="adicionarLinhaManual">Adicionar aluno</v-btn>
        <v-dialog v-model="dialogLimparAdicionados" max-width="440" aria-label="Limpar alunos adicionados">
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="text" color="error" prepend-icon="mdi-delete-sweep-outline"
              aria-label="Limpar tudo em Alunos adicionados" :disabled="loteOcupado || !linhasManuais.length">Limpar tudo</v-btn>
          </template>
          <v-card title="Limpar alunos adicionados?">
            <v-card-text>As linhas desta tabela serão removidas do lote.</v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn @click="dialogLimparAdicionados = false">Cancelar</v-btn>
              <v-btn color="error" @click="limparAdicionados">Limpar tudo</v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </div>
    </section>
    <section v-if="arquivoImportacaoNome" class="mt-5">
      <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-1">
        <h2 id="titulo-pendencias-alunos" tabindex="-1" class="text-subtitle-1 font-weight-bold">
          Pendentes para revisão ({{ linhasPendentes.length }})
        </h2>
        <v-dialog v-model="dialogLimparPendentes" max-width="440" aria-label="Limpar pendentes para revisão">
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="text" color="error" prepend-icon="mdi-delete-sweep-outline"
              aria-label="Limpar tudo em Pendentes para revisão" :disabled="loteOcupado || !linhasPendentes.length">Limpar tudo</v-btn>
          </template>
          <v-card title="Limpar pendentes para revisão?">
            <v-card-text>As linhas desta tabela serão removidas do lote.</v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn @click="dialogLimparPendentes = false">Cancelar</v-btn>
              <v-btn color="error" @click="limparPendentes">Limpar tudo</v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </div>
      <p v-if="linhasPendentes.length" class="text-body-2 text-medium-emphasis mb-2">Corrija os campos destacados e pressione Enter ou clique em Adicionar.</p>
      <span id="validacao-chamada" class="d-sr-only">Informe um número inteiro de 1 a 999.</span>
      <span id="validacao-nome" class="d-sr-only">Informe um nome de 3 a 200 caracteres.</span>
      <span id="validacao-matricula" class="d-sr-only">A matrícula deve ter até 20 caracteres.</span>
      <span role="status" class="d-sr-only">{{ erroRevisao }}</span>
      <div v-if="linhasPendentes.length" class="lote-lista-scroll lote-lista-scroll--pendentes" role="region"
        aria-labelledby="titulo-pendencias-alunos" tabindex="0">
        <v-table density="compact" class="lote-tabela">
          <thead role="rowgroup"><tr role="row">
            <th class="lote-col-chamada" role="columnheader">Chamada</th><th role="columnheader">Nome</th>
            <th class="lote-col-matricula" role="columnheader">Matrícula</th>
            <th class="lote-col-acoes" role="columnheader">Ações</th>
          </tr></thead>
          <tbody role="rowgroup" @keydown="navegarCelulas">
            <tr v-for="linha in linhasPendentes" :key="linha.id" role="row"
              @keydown.enter.prevent="corrigirLinhaImportada(linha)">
              <td role="cell" data-label="Chamada">
                <v-text-field v-model="linha.numeroChamada" :id="`pendencia-chamada-${linha.id}`"
                  :error="lerNumeroChamada(linha.numeroChamada) === null" :aria-invalid="lerNumeroChamada(linha.numeroChamada) === null"
                  :aria-describedby="lerNumeroChamada(linha.numeroChamada) === null ? 'validacao-chamada' : undefined" inputmode="numeric"
                  :aria-label="`Chamada, linha ${linha.linha} do arquivo`" density="compact" variant="outlined" hide-details :disabled="loteOcupado" />
              </td>
              <td role="cell" data-label="Nome">
                <v-text-field v-model="linha.nome" :id="`pendencia-nome-${linha.id}`"
                  :error="!nomeValido(linha.nome.trim())" :aria-invalid="!nomeValido(linha.nome.trim())"
                  :aria-describedby="!nomeValido(linha.nome.trim()) ? 'validacao-nome' : undefined"
                  :aria-label="`Nome, linha ${linha.linha} do arquivo`" density="compact" variant="outlined" hide-details :disabled="loteOcupado" />
              </td>
              <td role="cell" data-label="Matrícula" class="lote-celula-matricula">
                <v-text-field v-model="linha.matricula" :id="`pendencia-matricula-${linha.id}`"
                  :error="!matriculaValida(linha.matricula.trim())" :aria-invalid="!matriculaValida(linha.matricula.trim())"
                  :aria-describedby="!matriculaValida(linha.matricula.trim()) ? 'validacao-matricula' : undefined"
                  :aria-label="`Matrícula, linha ${linha.linha} do arquivo`" density="compact" variant="outlined" hide-details :disabled="loteOcupado" />
              </td>
              <td role="cell" class="lote-celula-acoes">
                <div class="d-flex align-center ga-1">
                  <v-btn size="small" color="primary" variant="tonal" :disabled="loteOcupado"
                    @keydown.enter.stop @click="corrigirLinhaImportada(linha)">Adicionar</v-btn>
                  <v-btn icon="mdi-delete-outline" size="small" variant="text" color="error" :disabled="loteOcupado"
                    :aria-label="`Excluir pendência da linha ${linha.linha}`" @keydown.enter.stop @click="removerPendencia(linha)" />
                </div>
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
      <p v-else class="text-body-2 text-medium-emphasis">Nenhuma linha pendente.</p>
    </section>
    <v-alert v-if="convitesManuais.length" type="success" variant="tonal" class="mt-4">
      <div class="font-weight-bold mb-2">Convites gerados</div>
      <div v-for="convite in convitesManuais" :key="convite.id">
        {{ convite.numeroChamada }} — {{ convite.nome }} — <strong>Matrícula:</strong> {{ convite.matricula || 'Não informada' }}
        <br /><strong>Código de entrada:</strong> {{ convite.codigoCadastro }}
      </div>
      <p class="text-body-2 mt-3">
        O código identifica a escola, a turma e o número da chamada.
        Para criar o PIN, o aluno escolhe <strong>Aluno</strong> e <strong>Primeiro login: criar PIN</strong> na tela de login
        e informa o código de entrada ou a matrícula.
      </p>
    </v-alert>
    <v-alert v-if="erroManual" type="error" variant="tonal" class="mt-4">{{ erroManual }}</v-alert>
    <v-alert v-if="cadastrosPendentes" type="warning" variant="tonal" class="mt-4" role="status">
      Alguns cadastros ficaram pendentes, favor revisar dados.
    </v-alert>

    <div class="d-flex justify-end mt-5">
      <v-btn id="confirmar-lote-alunos" color="primary" variant="flat" class="text-none"
        :loading="salvandoManual" :disabled="importandoAlunos" @click="salvarCadastroManual">
        Confirmar cadastro
      </v-btn>
    </div>

    <v-snackbar v-model="cadastroConcluido" color="success" :timeout="3000">
      Alunos cadastrados e convites gerados.
    </v-snackbar>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { usuarioService } from '@/services/usuarioService'
import { turmaService } from '@/services/turmaService'
import { useAuthStore } from '@/stores/auth'
import CamposObrigatoriosTurma from '@/components/CamposObrigatoriosTurma.vue'

const authStore = useAuthStore()
const carregandoTurmas = ref(true)
const cadastroConcluido = ref(false)
const turmasManuais = ref([])
const manualTurmaId = ref(null)
const dialogCriarTurmaManual = ref(false)
const novaTurmaManual = ref({})
const salvandoTurmaManual = ref(false)
const erroTurmaManual = ref(null)
const linhasManuais = ref([])
const convitesManuais = ref([])
const erroManual = ref(null)
const cadastrosPendentes = ref(false)
const salvandoManual = ref(false)
const importandoAlunos = ref(false)
const loteOcupado = computed(() => salvandoManual.value || importandoAlunos.value)
const inputImportacao = ref(null)
const arquivoImportacaoNome = ref('')
const linhasPendentes = ref([])
const erroRevisao = ref('')
const dialogLimparAdicionados = ref(false)
const dialogLimparPendentes = ref(false)
let proximaLinhaLote = 0

function adicionarLinhaManual() {
  linhasManuais.value.push({ id: ++proximaLinhaLote, nome: '', numeroChamada: null, matricula: '' })
}

function removerLinhaManual(indice) {
  linhasManuais.value.splice(indice, 1)
}

onMounted(async () => {
  adicionarLinhaManual()
  try {
    turmasManuais.value = await turmaService.listarTodas(true)
  } catch {
    erroManual.value = 'Não foi possível carregar as turmas.'
  } finally {
    carregandoTurmas.value = false
  }
})

onBeforeRouteLeave(() => !loteOcupado.value && !salvandoTurmaManual.value)

function prepararTurmaManual() {
  erroTurmaManual.value = null
  novaTurmaManual.value = { nome: '', serie: null, anoLetivo: new Date().getFullYear() }
}

async function salvarTurmaManual(validacao) {
  if (salvandoTurmaManual.value) return

  salvandoTurmaManual.value = true
  erroTurmaManual.value = null
  try {
    const { valid } = await validacao
    if (!valid) return

    const [contexto] = await usuarioService.listarContextosEscolares()
    if (!contexto?.escolaId) {
      erroTurmaManual.value = 'Não foi possível identificar a escola ativa para criar a turma.'
      return
    }
    const turma = await turmaService.criar({
      ...novaTurmaManual.value,
      nome: novaTurmaManual.value.nome.trim(),
      anoLetivo: Number(novaTurmaManual.value.anoLetivo),
      professorResponsavelId: authStore.usuario.id,
      escolaId: contexto.escolaId
    })
    turmasManuais.value.push(turma)
    manualTurmaId.value = turma.id
    erroManual.value = null
    dialogCriarTurmaManual.value = false
  } catch (erro) {
    erroTurmaManual.value = erro.response?.data?.mensagem || 'Não foi possível criar a turma. Tente novamente.'
  } finally {
    salvandoTurmaManual.value = false
  }
}

async function previsualizarImportacao(arquivo) {
  if (loteOcupado.value) return
  importandoAlunos.value = true
  erroRevisao.value = ''
  erroManual.value = null
  let primeiraPendencia
  try {
    const linhas = await usuarioService.importarAlunosPreview(arquivo)
    const existentes = linhasManuais.value.filter(linha =>
      linha.nome?.trim() || String(linha.numeroChamada ?? '').trim() || linha.matricula?.trim())
    linhasManuais.value = existentes
    for (const linha of linhas) {
      const importada = { ...linha, ...normalizarLinhaLote(linha), id: ++proximaLinhaLote }
      if (linha.valida) {
        linhasManuais.value.push(importada)
      } else {
        linhasPendentes.value.push(importada)
        primeiraPendencia ??= importada
      }
    }
    arquivoImportacaoNome.value = arquivo.name
  } catch (erro) {
    erroManual.value = erro.response?.data?.mensagem || 'Não foi possível ler o arquivo.'
  } finally {
    importandoAlunos.value = false
  }
  if (primeiraPendencia) await focarPendencia(primeiraPendencia)
}

async function corrigirLinhaImportada(linha) {
  if (loteOcupado.value) return
  const dados = normalizarLinhaLote(linha)
  const pendencia = validarLinhaLote(dados, linha.linha)
  erroRevisao.value = pendencia ?? ''
  if (pendencia) {
    await focarPendencia(linha)
    return
  }
  erroManual.value = null
  linhasManuais.value.push({ ...dados, id: linha.id })
  await removerPendencia(linha)
}

async function removerPendencia(linha) {
  if (loteOcupado.value) return
  const indice = linhasPendentes.value.findIndex(item => item.id === linha.id)
  if (indice < 0) return
  erroRevisao.value = ''
  linhasPendentes.value.splice(indice, 1)
  await focarPendencia(linhasPendentes.value[indice] ?? linhasPendentes.value[0])
}

async function focarPendencia(linha) {
  await nextTick()
  if (!linha) {
    document.getElementById('confirmar-lote-alunos')?.focus()
    return
  }
  const dados = normalizarLinhaLote(linha)
  const campo = dados.numeroChamada === null ? 'chamada'
    : !nomeValido(dados.nome) ? 'nome'
      : !matriculaValida(dados.matricula) ? 'matricula' : 'chamada'
  document.getElementById(`pendencia-${campo}-${linha.id}`)?.focus()
}

function navegarCelulas(evento) {
  const campo = evento.target
  if (!(campo instanceof HTMLInputElement) || evento.isComposing ||
      evento.altKey || evento.metaKey || evento.shiftKey) return
  if (evento.ctrlKey && evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return

  const celula = campo.closest('td')
  const linha = celula?.parentElement
  if (!linha) return
  let indiceLinha = linha.sectionRowIndex
  let indiceColuna = celula.cellIndex
  switch (evento.key) {
    case 'ArrowUp': indiceLinha--; break
    case 'ArrowDown': indiceLinha++; break
    case 'ArrowLeft':
      if (campo.selectionStart !== 0 || campo.selectionEnd !== 0) return
      indiceColuna--
      break
    case 'ArrowRight':
      if (campo.selectionStart !== campo.value.length || campo.selectionEnd !== campo.value.length) return
      indiceColuna++
      break
    default: return
  }

  const destino = evento.currentTarget.rows[indiceLinha]?.cells[indiceColuna]?.querySelector('input:not(:disabled)')
  if (!destino) return

  evento.preventDefault()
  destino.focus()
  if (evento.key === 'ArrowLeft') destino.setSelectionRange(destino.value.length, destino.value.length)
  if (evento.key === 'ArrowRight') destino.setSelectionRange(0, 0)
}

async function limparAdicionados() {
  linhasManuais.value = []
  erroManual.value = null
  dialogLimparAdicionados.value = false
  await nextTick()
  document.getElementById('adicionar-linha-aluno')?.focus()
}

async function limparPendentes() {
  linhasPendentes.value = []
  erroRevisao.value = ''
  dialogLimparPendentes.value = false
  await nextTick()
  document.getElementById('titulo-pendencias-alunos')?.focus()
}

function abrirSeletorImportacao() {
  inputImportacao.value?.click()
}

function aoSelecionarImportacao(evento) {
  const arquivo = evento.target.files?.[0]
  evento.target.value = ''
  if (arquivo) previsualizarImportacao(arquivo)
}

function lerNumeroChamada(valor) {
  const texto = String(valor ?? '').trim()
  const numero = /^\d+$/.test(texto) ? Number(texto) : 0
  return numero >= 1 && numero <= 999 ? numero : null
}

function normalizarLinhaLote(linha) {
  return {
    numeroChamada: lerNumeroChamada(linha.numeroChamada),
    nome: linha.nome?.trim() ?? '',
    matricula: linha.matricula?.trim() ?? ''
  }
}

function nomeValido(nome) {
  return nome.length >= 3 && nome.length <= 200
}

function matriculaValida(matricula) {
  return matricula.length <= 20
}

function validarLinhaLote(linha, numeroLinha) {
  if (!linha.nome) return `Informe o nome na linha ${numeroLinha}.`
  if (!nomeValido(linha.nome))
    return `O nome na linha ${numeroLinha} deve ter de 3 a 200 caracteres.`
  if (linha.numeroChamada === null)
    return `Informe um número da chamada inteiro de 1 a 999 na linha ${numeroLinha}.`
  if (!matriculaValida(linha.matricula)) return `A matrícula na linha ${numeroLinha} deve ter até 20 caracteres.`
  return null
}

async function salvarCadastroManual() {
  if (loteOcupado.value) return
  erroManual.value = null
  cadastrosPendentes.value = false
  if (!manualTurmaId.value) {
    erroManual.value = 'Selecione uma turma para cadastrar os alunos.'
    return
  }
  if (!linhasManuais.value.length) {
    erroManual.value = 'Adicione pelo menos um aluno.'
    return
  }
  const dados = linhasManuais.value.map(linha => ({
    ...normalizarLinhaLote(linha),
    turmaId: manualTurmaId.value
  }))
  for (const [indice, linha] of dados.entries()) {
    const pendencia = validarLinhaLote(linha, indice + 1)
    if (pendencia) {
      erroManual.value = pendencia
      return
    }
  }
  salvandoManual.value = true
  try {
    for (const linha of dados) {
      const usuario = await usuarioService.cadastrarAlunoManual(linha)
      convitesManuais.value.push({ ...usuario, numeroChamada: linha.numeroChamada })
      linhasManuais.value.shift()
    }
    cadastroConcluido.value = true
  } catch (erro) {
    const resposta = erro.response?.data
    const validacao = Object.values(resposta?.errors ?? {}).flat().join(' ')
    erroManual.value = resposta?.mensagem || validacao || 'Não foi possível cadastrar todos os alunos.'
    cadastrosPendentes.value = linhasManuais.value.length > 0
  } finally {
    salvandoManual.value = false
  }
}

</script>

<style scoped>
.lote-lista-scroll {
  overflow-y: auto;
  max-height: clamp(12rem, 44vh, 24rem);
  border: 1px solid rgba(var(--v-theme-on-surface), 0.18);
  border-radius: 6px;
}

.lote-lista-scroll--pendentes {
  max-height: clamp(14rem, 49vh, 26rem);
}

.lote-tabela :deep(.v-table__wrapper) {
  overflow: visible;
}

.lote-tabela :deep(table) {
  table-layout: fixed;
}

.lote-tabela th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: rgb(var(--v-theme-surface));
}

.lote-tabela td {
  overflow-wrap: anywhere;
}

@media (width > 740px) {
  .lote-lista-scroll--adicionados {
    max-height: clamp(16rem, 65vh, 36rem);
  }

  .lote-tabela :deep(.v-table__wrapper > table > tbody > tr > td) {
    padding-block: 6px;
  }
}

.lote-col-chamada { width: 7.4rem; }
.lote-col-matricula { width: 9.2rem; }
.lote-col-acoes { width: 10.25rem; }
.lote-col-excluir { width: 4.6rem; }

@media (max-width: 740px) {
  .lote-tabela thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .lote-tabela :deep(table),
  .lote-tabela tbody {
    display: block;
  }

  .lote-tabela tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    align-items: stretch;
    gap: 10px 12px;
    padding: 12px 10px;
    border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  }

  .lote-tabela tbody td {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    min-width: 0;
    height: auto;
    min-height: 4.4rem;
    padding: 0;
    border-bottom: 0;
  }

  .lote-tabela td[data-label]::before {
    content: attr(data-label);
    display: block;
    margin-bottom: 4px;
    line-height: 1rem;
    font-weight: 600;
    font-size: 0.75rem;
  }

  .lote-celula-matricula { grid-column: 1; }
  .lote-celula-acoes {
    grid-column: 2;
    justify-content: flex-end;
    flex-direction: row !important;
    align-items: flex-end;
    gap: 4px;
  }
}

</style>
