<template>
  <div>
    <header class="cabecalho-ditados mb-6">
      <h1 class="text-h4 font-weight-bold">Ditados</h1>
      <v-btn color="primary" variant="outlined" prepend-icon="mdi-plus"
        to="/cadastro-ditado" class="acao-ditado text-none">Novo ditado</v-btn>
    </header>

    <v-card tag="section" aria-labelledby="titulo-atribuidos" class="atribuicoes mb-6" variant="outlined">
      <div class="cabecalho-atribuicoes">
        <h2 id="titulo-atribuidos">Ditados atribuídos</h2>
        <p>Últimos 30 dias</p>
      </div>

      <div v-if="erroAtribuidos" class="pa-4">
        <p role="alert">Não foi possível carregar os ditados atribuídos.</p>
        <v-btn class="acao-ditado text-none mt-2" variant="outlined" @click="carregarDitadosAtribuidos">Tentar novamente</v-btn>
      </div>
      <v-locale-provider v-else locale="pt" :messages="{ pt }">
        <v-data-table
          :headers="headersAtribuidos"
          :items="ditadosAtribuidos"
          :loading="carregandoAtribuidos"
          loading-text="Carregando ditados atribuídos…"
          :mobile-breakpoint="800"
          density="comfortable"
        >
          <template v-slot:item.ditadoTitulo="{ item }">
            <div class="atribuicao">
              <strong>{{ item.ditadoTitulo }}</strong>
              <p>{{ item.turmaNome }}</p>
              <div class="acoes-atribuicao">
                <v-btn
                  :to="{ name: 'ResultadosDitadoProfessor', params: { turmaId: item.turmaId, ditadoId: item.ditadoId } }"
                  :aria-label="`Ver resultados de ${item.ditadoTitulo} na turma ${item.turmaNome}`"
                  variant="flat" color="primary" class="acao-ditado text-none"
                >Ver resultados</v-btn>
                <v-btn
                  :aria-label="`Ver texto de ${item.ditadoTitulo} na turma ${item.turmaNome}`"
                  variant="outlined" color="primary" class="acao-ditado text-none"
                  @click="abrirDetalhesDitado(null, { item }, { mostrarAtribuir: false })"
                >Ver texto</v-btn>
              </div>
            </div>
          </template>

          <template v-slot:item.dataLimite="{ item }">
            <div :class="item.vencido ? 'text-error font-weight-bold' : ''">
              {{ formatarData(item.dataLimite) }}
              <v-icon v-if="item.vencido" size="small" color="error" class="ml-1" title="Prazo encerrado">
                mdi-clock-alert
              </v-icon>
            </div>
          </template>

          <template v-slot:item.vencido="{ item }">
            <v-chip
              :color="item.vencido ? 'grey' : 'success'"
              size="small"
              variant="flat"
            >
              {{ item.vencido ? 'Encerrado' : 'Aberto' }}
            </v-chip>
          </template>

          <template v-slot:item.percentualConclusao="{ item }">
            <div class="d-flex align-center" style="min-width: 140px">
              <v-progress-linear
                :model-value="item.percentualConclusao"
                :color="getCorProgresso(item.percentualConclusao)"
                height="8"
                rounded
                class="mr-2 flex-grow-1"
              ></v-progress-linear>
              <span class="text-caption font-weight-bold" style="min-width: 35px">
              {{ percentualAtribuicao.format(item.percentualConclusao / 100) }}
              </span>
            </div>
            <div class="atribuicao-info mt-1">
               {{ item.alunosQueFizeram }} de {{ item.totalAlunos }} alunos
            </div>
          </template>

          <template v-slot:item.notaMedia="{ item }">
            <v-chip
              v-if="item.notaMedia != null && item.alunosQueFizeram > 0"
              :color="obterCorNota(item.notaMedia)"
              variant="outlined"
              size="small"
              class="font-weight-bold"
            >
               {{ percentualAtribuicao.format(item.notaMedia / 100) }}
            </v-chip>
            <span v-else-if="!item.alunosQueFizeram" class="atribuicao-info">Sem respostas</span>
            <span v-else class="atribuicao-info">Sem nota</span>
          </template>

          <template v-slot:no-data>
            <div class="text-center pa-6 atribuicao-info">
              <p>Nenhum ditado atribuído nos últimos 30 dias.</p>
            </div>
          </template>
        </v-data-table>
      </v-locale-provider>
    </v-card>

    <v-card class="mb-6" elevation="1">
      <v-card-text class="pa-6">
        <v-row class="g-4">
          <v-col cols="12" md="6">
            <v-text-field
              v-model="pesquisa"
              prepend-inner-icon="mdi-magnify"
              placeholder="Filtrar ditados cadastrados"
              variant="outlined"
              density="comfortable"
              @update:model-value="filtrarDitados"
              clearable
              hide-details
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <v-card elevation="1">
      <v-card-title class="bg-grey-lighten-5 pa-4">
        <v-icon class="mr-2">mdi-file-document-multiple</v-icon>
        Biblioteca de Ditados Cadastrados
      </v-card-title>

      <v-card-text class="pa-2 pt-0">
      </v-card-text>

      <v-data-table
        v-if="ditadosFiltrados.length > 0"
        :headers="headers"
        :items="ditadosFiltrados"
        :loading="carregando"
        class="elevation-0"
        density="comfortable"
      >
        <template v-slot:header.acoes>
          <div class="acoes-header text-center">Ações</div>
        </template>
        <template v-slot:item.titulo="{ item }">
          <div class="font-weight-bold">{{ item.titulo }}</div>
        </template>

        <template v-slot:item.nivelVisibilidade="{ item }">
          <v-chip :color="corPrivacidade(item.nivelVisibilidade)" size="small" variant="tonal">
            {{ rotuloPrivacidade(item.nivelVisibilidade) }}
          </v-chip>
        </template>

        <template v-slot:item.descricao="{ item }">
          <div class="text-truncate" style="max-width: 300px; white-space: normal;">
            {{ item.descricao || '-' }}
          </div>
        </template>

        <template v-slot:item.dataCriacao="{ item }">
          {{ formatarData(item.dataCriacao) }}
        </template>

        <template v-slot:item.acoes="{ item }">
          <div class="d-flex gap-2 justify-center" @click.stop>
            <v-btn
              icon="mdi-magnify"
              size="small"
              variant="text"
              color="primary"
              title="Visualizar ditado"
              @click.stop="abrirDetalhesDitado(null, { item }, { mostrarAtribuir: true })"
            />
            <v-btn
              icon="mdi-eye"
              size="small"
              variant="text"
              color="info"
              title="Visualizar detalhes"
              @click="abrirDetalhesDitado($event, { item })"
            />
            <v-btn
              icon="mdi-school"
              size="small"
              variant="text"
              color="primary"
              title="Atribuir a uma turma"
              @click="abrirDialogAtribuirTurma(item)"
            />
            <v-btn
              icon="mdi-pencil"
              size="small"
              variant="text"
              color="info"
              title="Editar ditado"
              :to="`/cadastro-ditado/${item.id}`"
              @click.stop
            />
            <v-tooltip :text="podeDelete(item) ? 'Excluir ditado' : 'Você só pode excluir ditados criados por você.'" location="top">
              <template #activator="{ props }">
                <span v-bind="props">
                  <v-btn
                    icon="mdi-delete"
                    size="small"
                    variant="text"
                    color="error"
                    :disabled="!podeDelete(item)"
                    @click="deletarDitado(item)"
                  />
                </span>
              </template>
            </v-tooltip>
          </div>
        </template>

        <template v-slot:no-data>
          <v-row class="pa-6">
            <v-col cols="12" class="text-center">
              <v-icon size="64" color="grey-lighten-1" class="mb-4">
                mdi-file-document-outline
              </v-icon>
              <p class="text-h6 text-grey-darken-1 mb-2">Nenhum ditado cadastrado</p>
              <p class="text-body-2 text-grey-darken-2 mb-4">
                Crie seu primeiro ditado clicando no botão acima
              </p>
              <v-btn
                color="primary"
                to="/cadastro-ditado"
                prepend-icon="mdi-plus"
                class="text-none"
              >
                Criar Ditado
              </v-btn>
            </v-col>
          </v-row>
        </template>
      </v-data-table>

      <div v-else class="pa-6 text-center">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">
          mdi-magnify
        </v-icon>
        <p class="text-h6 text-grey-darken-1 mb-2">Nenhum ditado encontrado</p>
        <p class="text-body-2 text-grey-darken-2">
          Tente ajustar os filtros de busca
        </p>
      </div>
    </v-card>

    <v-dialog v-model="dialogDetalhes" max-width="600">
      <v-card v-if="ditadoDetalhes">
        <v-card-title class="bg-primary text-white pa-4 d-flex justify-space-between align-center">
          <span>
            <v-icon class="mr-2">mdi-headphones</v-icon>
            Visualizar Ditado
          </span>
          <v-btn icon="mdi-close" variant="text" color="white" @click="dialogDetalhes = false"></v-btn>
        </v-card-title>
        
        <v-card-text class="pa-6">
          <h2 class="text-h5 font-weight-bold mb-2">{{ ditadoDetalhes.titulo }}</h2>

          <p v-if="ditadoDetalhes.descricao" class="text-body-2 mb-4 text-grey-darken-2">
            {{ ditadoDetalhes.descricao }}
          </p>

          <v-divider class="my-4"></v-divider>

          <div class="bg-grey-lighten-4 pa-4 rounded mb-4">
            <div class="text-caption text-grey-darken-1 mb-2 font-weight-bold">TEXTO ORIGINAL (COM MARCAÇÕES):</div>
            <p class="font-italic text-body-2" style="white-space: pre-wrap;">
              {{ ditadoDetalhes.textoComMarcacoes || 'Texto não disponível' }}
            </p>
          </div>

          <div class="text-center">
            <div class="text-caption text-grey-darken-1 mb-2">ÁUDIO DO DITADO</div>
            <audio 
              v-if="ditadoDetalhes.audioBase64" 
              controls 
              class="w-100"
              :src="getAudioSrc(ditadoDetalhes.audioBase64)"
            >
              Seu navegador não suporta o elemento de áudio.
            </audio>
            <div v-else class="text-error pa-4 border border-error rounded">
              <v-icon>mdi-volume-off</v-icon> Áudio não disponível para este ditado.
            </div>
          </div>
        </v-card-text>

        <v-card-actions class="pa-4 bg-grey-lighten-5" v-if="mostrarAtribuir">
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="flat"
            @click="atribuirDoDetalhe(ditadoDetalhes)"
          >
            Atribuir Ditado
          </v-btn>
        </v-card-actions>

      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogAtribuirTurma" max-width="500" persistent>
      <v-card>
        <v-card-title class="bg-primary text-white pa-4">
          <v-icon class="mr-2">mdi-school</v-icon>
          Atribuir Ditado a uma Turma
        </v-card-title>
        <v-card-text class="pa-6">
          <p class="text-body-2 mb-4">
            Ditado: <strong>{{ ditadoSelecionado?.titulo }}</strong>
          </p>
          
          <v-select
            v-model="turmaParaAtribuir"
            :items="turmas"
            item-title="nome"
            item-value="id"
            label="Selecione a turma"
            placeholder="Escolha uma turma"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="atribuindoTurma"
            class="mb-4"
          />

          <v-text-field
            v-model="dataLimiteAtribuicao"
            type="date"
            label="Data limite para entrega"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="atribuindoTurma"
          />
          <v-alert v-if="publicarNaAtribuicao" type="info" variant="tonal" class="mt-4">
            Este ditado ainda não foi publicado. Ao confirmar, ele será publicado somente para a turma selecionada e atribuído a ela.
          </v-alert>
          <v-alert v-else-if="ditadoSelecionado && !ditadoSelecionado.nivelVisibilidade" type="warning" variant="tonal" class="mt-4">
            Peça ao autor para publicar este ditado antes da atribuição.
          </v-alert>
          <v-alert v-if="erroAtribuicao" type="error" variant="tonal" class="mt-4">{{ erroAtribuicao }}</v-alert>
        </v-card-text>
        <v-card-actions class="pa-4 bg-grey-lighten-5">
          <v-btn variant="text" :disabled="atribuindoTurma" @click="fecharDialogAtribuirTurma">
            Cancelar
          </v-btn>
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="flat"
            :loading="atribuindoTurma"
            :disabled="!turmaParaAtribuir || (!ditadoSelecionado?.nivelVisibilidade && !publicarNaAtribuicao)"
            @click="confirmarAtribuicaoTurma"
          >
            {{ publicarNaAtribuicao ? 'Publicar para esta turma e atribuir' : 'Confirmar atribuição' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="3000">
      {{ snackbar.mensagem }}
    </v-snackbar>

    <v-dialog v-model="dialogDelete" max-width="400">
      <v-card>
        <v-card-title class="bg-red-lighten-5 pa-4">
          <v-icon color="error" class="mr-2">mdi-alert</v-icon>
          Confirmar Exclusão
        </v-card-title>
        <v-card-text class="pa-6">
          <p class="text-body-1 mb-2">
            Tem certeza que deseja excluir o ditado <strong>{{ ditadoSelecionado?.titulo }}</strong>?
          </p>
          <p class="text-body-2 text-grey-darken-1">
            Esta ação não pode ser desfeita.
          </p>
        </v-card-text>
        <v-card-actions class="pa-4 bg-grey-lighten-5">
          <v-btn
            variant="text"
            @click="dialogDelete = false"
          >
            Cancelar
          </v-btn>
          <v-spacer></v-spacer>
          <v-btn
            color="error"
            variant="flat"
            :loading="deletando"
            @click="confirmarDelecao"
          >
            Excluir
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { pt } from 'vuetify/locale'
import { useAuthStore } from '@/stores/auth'
import { ditadoService } from '@/services/ditadoService'
import { turmaService } from '@/services/turmaService'
import { usuarioService } from '@/services/usuarioService'

const authStore = useAuthStore()

// --- ESTADOS ---

// Tabela de Ditados Cadastrados
const ditados = ref([])
const ditadosFiltrados = ref([])
const carregando = ref(false)
const pesquisa = ref('')
const ditadoSelecionado = ref(null)
const dialogDelete = ref(false)
const deletando = ref(false)

// Detalhes do Ditado (Visualização)
const dialogDetalhes = ref(false)
const ditadoDetalhes = ref(null)

// Tabela de Ditados Atribuídos
const ditadosAtribuidos = ref([])
const carregandoAtribuidos = ref(false)
const erroAtribuidos = ref(false)
const percentualAtribuicao = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

// Auxiliares
const turmas = ref([])
const dialogAtribuirTurma = ref(false)
const turmaParaAtribuir = ref(null)
const dataLimiteAtribuicao = ref('')
const atribuindoTurma = ref(false)
const erroAtribuicao = ref('')
const publicarNaAtribuicao = computed(() => !!ditadoSelecionado.value?.autorId &&
  ditadoSelecionado.value.autorId === authStore.usuario?.id && !ditadoSelecionado.value.nivelVisibilidade)
const mostrarAtribuir = ref(true)

const snackbar = ref({
  show: false,
  mensagem: '',
  color: 'success'
})

// --- DEFINIÇÃO DE COLUNAS (HEADERS) ---

const headers = [
  { title: 'Título', key: 'titulo', sortable: true },
  { title: 'Descrição', key: 'descricao' },
  { title: 'Privacidade', key: 'nivelVisibilidade', sortable: false },
  { title: 'Data de Criação', key: 'dataCriacao', sortable: true },
  { title: 'Ações', key: 'acoes', align: 'center', sortable: false }
]

const headersAtribuidos = [
  { title: 'Ditado', key: 'ditadoTitulo' },
  { title: 'Prazo', key: 'dataLimite', align: 'center' },
  { title: 'Status', key: 'vencido', align: 'center' },
  { title: 'Participação', key: 'percentualConclusao', align: 'center', minWidth: '150px' },
  { title: 'Nota média', key: 'notaMedia', align: 'center' }
]

// --- INICIALIZAÇÃO ---

onMounted(async () => {
  await Promise.all([
    carregarDitados(), 
    carregarDitadosAtribuidos(),
    carregarTurmas()
  ])
})

// --- CARREGAMENTO DE DADOS ---

async function carregarDitados() {
  carregando.value = true
  try {
    const dados = await ditadoService.listarTodos()
    ditados.value = dados
    filtrarDitados()
  } catch (erro) {
    console.error('Erro ao carregar ditados:', erro)
    mostrarSnackbar('Erro ao carregar ditados', 'error')
  } finally {
    carregando.value = false
  }
}

async function carregarDitadosAtribuidos() {
  carregandoAtribuidos.value = true
  erroAtribuidos.value = false
  try {
    const dados = await ditadoService.listarMeusDitadosAtribuidos()
    ditadosAtribuidos.value = dados
  } catch (erro) {
    erroAtribuidos.value = true
    console.error('Erro ao carregar ditados atribuídos:', erro)
  } finally {
    carregandoAtribuidos.value = false
  }
}

async function carregarTurmas() {
  try {
    const dados = await turmaService.listarTodas(true) // apenas ativas
    turmas.value = dados || []
  } catch (erro) {
    console.error('Erro ao carregar turmas:', erro)
    turmas.value = []
  }
}

// --- LÓGICA DE VISUALIZAÇÃO DE DETALHES ---

async function abrirDetalhesDitado(event, { item }, options = {}) {
  try {
    const idParaBuscar = item.id || item.ditadoId;
    
    if (!idParaBuscar) {
      mostrarSnackbar('Erro: ID do ditado inválido.', 'error');
      return;
    }

    // Define se deve mostrar o botão de atribuir (padrão: true)
    mostrarAtribuir.value = options?.mostrarAtribuir ?? true

    // Abre o modal
    dialogDetalhes.value = true;

    // Usa o novo endpoint /api/Ditados/{id}/visualizar
    const dadosCompletos = await ditadoService.visualizar(idParaBuscar);
    
    console.log('Dados completos recebidos:', dadosCompletos);

    // Se a API retornar `segmentos`, reconstruímos o texto original
    let textoComMarcacoes = '';
    if (Array.isArray(dadosCompletos.segmentos) && dadosCompletos.segmentos.length > 0) {
      // Ordena por ordem e concatena os conteúdos
      // Se o segmento for do tipo 'Lacuna', garante que venha com colchetes: [palavra]
      textoComMarcacoes = dadosCompletos.segmentos
        .slice()
        .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
        .map(s => {
          const tipo = (s.tipo || '').toString().toLowerCase()
          const conteudo = s.conteudo || ''
          if (tipo === 'lacuna' || tipo === 'lacunas') {
            // já tem colchetes?
            if (conteudo.startsWith('[') && conteudo.endsWith(']')) return conteudo
            return `[${conteudo}]`
          }
          return conteudo
        })
        .join('');
    } else {
      // Fallbacks: preferir textoComMarcacoes, depois texto, depois descricao
      textoComMarcacoes = dadosCompletos.textoComMarcacoes || dadosCompletos.texto || dadosCompletos.descricao || '';
    }

    // Atualiza o modal com os dados completos do endpoint e o texto reconstruído
    ditadoDetalhes.value = {
      ...item,
      ...dadosCompletos,
      textoComMarcacoes,
      segmentos: dadosCompletos.segmentos || []
    };
    
  } catch (erro) {
    console.error('Erro ao carregar detalhes do ditado:', erro);
    mostrarSnackbar('Não foi possível carregar os detalhes do ditado.', 'warning');
  }
}

function getAudioSrc(base64) {
  if (!base64) return ''
  // Verifica se já tem o prefixo data URI
  if (base64.startsWith('data:audio')) return base64
  // Se não tiver, adiciona
  return `data:audio/mp3;base64,${base64}`
}

function atribuirDoDetalhe(ditado) {
  dialogDetalhes.value = false
  abrirDialogAtribuirTurma(ditado)
}

// --- LÓGICA DE NEGÓCIO ---

function filtrarDitados() {
  let resultado = [...ditados.value]

  if (pesquisa.value.trim()) {
    const termo = pesquisa.value.toLowerCase()
    resultado = resultado.filter(d =>
      d.titulo.toLowerCase().includes(termo) ||
      (d.descricao && d.descricao.toLowerCase().includes(termo))
    )
  }

  resultado.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao))
  ditadosFiltrados.value = resultado
}

function podeDelete(ditado) {
  if (authStore.ehAdministrador) return true
  return ditado.autorId === authStore.usuario?.id
}

function deletarDitado(ditado) {
  ditadoSelecionado.value = ditado
  dialogDelete.value = true
}

async function confirmarDelecao() {
  deletando.value = true
  try {
    ditados.value = ditados.value.filter(d => d.id !== ditadoSelecionado.value.id)
    filtrarDitados()
    mostrarSnackbar('Ditado excluído com sucesso!', 'success')
    dialogDelete.value = false
  } catch (erro) {
    console.error('Erro ao deletar ditado:', erro)
    mostrarSnackbar('Erro ao excluir ditado', 'error')
  } finally {
    deletando.value = false
    ditadoSelecionado.value = null
  }
}

// --- AUXILIARES VISUAIS ---

function formatarData(data) {
  if (!data) return '-'
  return new Date(data).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

function rotuloPrivacidade(nivel) {
  return {
    PublicoGeral: 'Público geral',
    Instituicao: 'Instituição',
    Turmas: 'Turmas'
  }[nivel] || 'Não publicado'
}

function corPrivacidade(nivel) {
  return { PublicoGeral: 'success', Instituicao: 'primary', Turmas: 'deep-purple' }[nivel] || 'grey'
}

function obterCorNota(nota) {
  if (nota >= 80) return 'success'
  if (nota >= 60) return 'warning'
  return 'error'
}

function getCorProgresso(percentual) {
  if (percentual >= 80) return 'success'
  if (percentual >= 40) return 'primary'
  return 'warning'
}

// --- DIALOGS E FEEDBACK ---

function abrirDialogAtribuirTurma(ditado) {
  ditadoSelecionado.value = ditados.value.find(item => item.id === ditado.id) ?? ditado
  turmaParaAtribuir.value = null
  dataLimiteAtribuicao.value = ''
  erroAtribuicao.value = ''
  dialogAtribuirTurma.value = true
}

function fecharDialogAtribuirTurma() {
  dialogAtribuirTurma.value = false
  ditadoSelecionado.value = null
  turmaParaAtribuir.value = null
  dataLimiteAtribuicao.value = ''
}

async function confirmarAtribuicaoTurma() {
  if (atribuindoTurma.value || !ditadoSelecionado.value || !turmaParaAtribuir.value ||
      (!ditadoSelecionado.value.nivelVisibilidade && !publicarNaAtribuicao.value)) return

  const ditadoId = ditadoSelecionado.value.id
  const turmaId = turmaParaAtribuir.value
  erroAtribuicao.value = ''
  let publicado = false

  atribuindoTurma.value = true
  try {
    let dataLimite = null
    if (dataLimiteAtribuicao.value) {
      dataLimite = new Date(dataLimiteAtribuicao.value).toISOString()
    }
    
    if (publicarNaAtribuicao.value) {
      const [contextos, biblioteca] = await Promise.all([
        usuarioService.listarContextosEscolares(),
        ditadoService.listarTodos()
      ])
      const atual = biblioteca.find(item => item.id === ditadoId)
      if (!atual || atual.autorId !== authStore.usuario?.id) {
        throw new Error('Somente o autor pode publicar este ditado a partir deste diálogo.')
      }
      if (!atual.nivelVisibilidade) {
        if (contextos.length !== 1 || !contextos[0].escolaId) {
          throw new Error('Não foi possível identificar a escola para publicar o ditado.')
        }
        await ditadoService.publicarParaTurma(ditadoId, contextos[0].escolaId, turmaId)
        atual.nivelVisibilidade = 'Turmas'
        publicado = true
      }
      ditadoSelecionado.value.nivelVisibilidade = atual.nivelVisibilidade
    }
    await turmaService.atribuirDitado(turmaId, ditadoId, dataLimite)
    await carregarDitadosAtribuidos()
    
    mostrarSnackbar(`Ditado atribuído à turma com sucesso`, 'success')
    fecharDialogAtribuirTurma()
  } catch (erro) {
    const mensagem = erro.response?.data?.mensagem || erro.message || 'Erro ao atribuir ditado à turma.'
    erroAtribuicao.value = publicado ? `O ditado foi publicado para a turma. A atribuição falhou: ${mensagem}` : mensagem
  } finally {
    atribuindoTurma.value = false
  }
}

function mostrarSnackbar(mensagem, cor = 'success') {
  snackbar.value = { show: true, mensagem, color: cor }
}
</script>

<style scoped>
.cabecalho-ditados, .acoes-atribuicao {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.cabecalho-ditados { justify-content: space-between; }
.atribuicoes { border-color: #cad8dc; border-radius: 12px; }
.cabecalho-atribuicoes { padding: 16px; background: #eaf3f4; }
.cabecalho-atribuicoes h2 { font-size: 1.25rem; line-height: 1.4; }
.atribuicao-info, .atribuicao p, .cabecalho-atribuicoes p { color: #40576b; }
.atribuicao { padding: 12px 0; font-size: 1rem; overflow-wrap: anywhere; text-align: start; }
.acoes-atribuicao { margin-top: 8px; }
.acao-ditado { min-height: 44px; font-size: 1rem; letter-spacing: normal; }
.acao-ditado:focus-visible { outline: 2px solid #155369; outline-offset: 2px; }
.atribuicoes :deep(.v-table) { font-size: 1rem; }
.atribuicoes :deep(.v-data-table__tr--mobile > td) {
  min-height: 36px;
  padding-block: 4px;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px;
}
.atribuicoes :deep(.v-data-table__tr--mobile > td:first-child) { display: block; }
.atribuicoes :deep(.v-data-table__tr--mobile > td:first-child .v-data-table__td-title) { display: none; }
.atribuicoes :deep(.v-data-table__tr--mobile > td:last-child) { padding-bottom: 12px; }
.atribuicoes :deep(.v-data-table__tr--mobile .acoes-atribuicao) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.atribuicoes :deep(.v-data-table__tr--mobile .acoes-atribuicao .acao-ditado) {
  padding-inline: 6px;
  min-width: 0;
  white-space: normal;
}
.gap-2 { gap: 8px; }
.text-truncate { overflow: hidden; text-overflow: ellipsis; }
.cursor-pointer-row :deep(tbody tr) {
  /* removed pointer cursor */
}
.cursor-pointer-row :deep(tbody tr:hover) {
  /* removed hover background color */
}
.acoes-header { padding-right: 0px; }

/* Prevent Vuetify data-table row hover/selection visual changes */
:deep(.v-data-table) :deep(tbody tr[aria-selected="true"]) {
  background: transparent !important;
}
:deep(.v-data-table) :deep(tbody tr.v-data-table__selected) {
  background: transparent !important;
}
:deep(.v-data-table) :deep(tbody tr:hover) {
  background: transparent !important;
}
</style>
