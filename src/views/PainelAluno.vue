<template>
  <v-container class="estacao-ditados">
    <h1>Meus Ditados</h1>

    <section v-if="proximoDitado" class="estacao-destaque" aria-labelledby="proximo-ditado">
      <div class="destaque-conteudo">
        <h2 id="proximo-ditado">{{ proximoDitado.titulo }}</h2>
        <ol class="passos-ditado" role="list" aria-label="Como fazer um ditado">
          <li><v-icon aria-hidden="true">mdi-headphones</v-icon> Ouça</li>
          <li><v-icon aria-hidden="true">mdi-pencil-outline</v-icon> Escreva</li>
          <li><v-icon aria-hidden="true">mdi-check</v-icon> Revise</li>
        </ol>
        <v-btn class="botao-estacao text-none" color="primary" variant="flat" prepend-icon="mdi-play"
          :to="{ name: 'RealizarDitado', params: { id: proximoDitado.ditadoId } }">
          Começar ditado
        </v-btn>
      </div>

      <svg class="marca-estacao" viewBox="0 0 184 152" aria-hidden="true" focusable="false">
        <rect x="23" y="72" width="130" height="61" rx="12" fill="#fff" stroke="#446b8e" stroke-width="3" />
        <path d="M40 91h75M40 107h54" stroke="#abc5df" stroke-width="3" stroke-linecap="round" />
        <path d="M29 75V60a43 43 0 0 1 86 0v15" fill="none" stroke="#23486d" stroke-width="10" stroke-linecap="round" />
        <rect x="19" y="62" width="22" height="32" rx="9" fill="#73b9f1" stroke="#23486d" stroke-width="3" />
        <rect x="103" y="62" width="22" height="32" rx="9" fill="#73b9f1" stroke="#23486d" stroke-width="3" />
        <path d="M106 117l12-20 40-39a8 8 0 0 1 11 11l-39 40z" fill="#ffd16d" stroke="#23486d" stroke-width="3" stroke-linejoin="round" />
        <path d="M110 111l4 3m39-51 11 11m-44 24 10 10" fill="none" stroke="#23486d" stroke-width="3" stroke-linecap="round" />
      </svg>
    </section>

    <div v-if="carregando" class="estado-estacao" role="status">
      <v-progress-circular indeterminate color="primary" size="28" aria-hidden="true" />
      <p>Carregando seus ditados…</p>
    </div>
    <div v-else-if="falha" class="estado-estacao">
      <p role="alert">Não foi possível carregar seus ditados.</p>
      <v-btn class="botao-estacao text-none" color="primary" variant="outlined" @click="buscarDitados">Tentar novamente</v-btn>
    </div>
    <p v-else-if="!ditados.length" class="estado-estacao">Você ainda não tem ditados para fazer.</p>

    <section v-else class="lista-estacao" aria-label="Lista de ditados">
      <div class="filtros-estacao" role="group" aria-label="Filtrar ditados"
        :style="{ '--filtro-ativo': filtroAtivo }">
        <button v-for="(filtro, indice) in filtros" :key="filtro" type="button"
          :aria-pressed="filtroAtivo === indice" @click="filtroAtivo = indice">
          {{ filtro }}
        </button>
      </div>
      <p class="quantidade-estacao" role="status">
        {{ ditadosVisiveis.length }} {{ ditadosVisiveis.length === 1 ? 'ditado' : 'ditados' }}
      </p>

      <ul v-if="ditadosVisiveis.length" class="cartoes-estacao" role="list">
        <li v-for="ditado in ditadosVisiveis" :key="ditado.ditadoId" class="ditado-card">
          <h2>{{ ditado.titulo }}</h2>
          <p v-if="ditado.descricao" class="descricao-estacao">{{ ditado.descricao }}</p>

          <dl class="dados-estacao">
            <div v-if="ditado.dataLimite">
              <dt>{{ ditado.atrasado ? 'Prazo vencido' : 'Entregar até' }}</dt>
              <dd :class="{ 'prazo-vencido': ditado.atrasado }">
                <time :datetime="ditado.dataLimite">{{ formatarData(ditado.dataLimite) }}</time>
              </dd>
            </div>
            <div v-if="ditado.turmas?.[0]?.dataAtribuicao">
              <dt>Atribuído em</dt>
              <dd><time :datetime="ditado.turmas[0].dataAtribuicao">{{ formatarData(ditado.turmas[0].dataAtribuicao) }}</time></dd>
            </div>
            <div v-if="ditado.status?.jaTentou && ditado.status.melhorNota != null">
              <dt>Melhor nota</dt>
              <dd>{{ formatoNota.format(ditado.status.melhorNota) }}%</dd>
            </div>
          </dl>

          <AcoesDitadoAluno na-estacao :ditado-id="ditado.ditadoId" :ja-tentou="ditado.status?.jaTentou" />
        </li>
      </ul>
      <p v-else class="estado-estacao">
        {{ filtroAtivo === 1 ? 'Não há ditados por fazer.' : 'Seus resultados aparecem aqui depois que você faz um ditado.' }}
      </p>
    </section>
  </v-container>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ditadoService } from '@/services/ditadoService'
import AcoesDitadoAluno from '@/components/AcoesDitadoAluno.vue'

const ditados = ref([])
const carregando = ref(true)
const falha = ref(false)
const filtros = ['Todos', 'Para fazer', 'Já fiz']
const filtroAtivo = ref(0)
const formatoNota = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const proximoDitado = computed(() => ditados.value.find(ditado => !ditado.status?.jaTentou && !ditado.atrasado))
const ditadosVisiveis = computed(() => ditados.value.filter(ditado =>
  filtroAtivo.value === 0 || Boolean(ditado.status?.jaTentou) === (filtroAtivo.value === 2)
))

onMounted(buscarDitados)

async function buscarDitados() {
  carregando.value = true
  falha.value = false
  try {
    ditados.value = await ditadoService.listarMeusDitados()
  } catch {
    falha.value = true
  } finally {
    carregando.value = false
  }
}

function formatarData(dataISO) {
  return new Date(dataISO).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}
</script>

<style scoped>
.estacao-ditados {
  --tempo-pressao: 120ms;
  --tempo-filtro: 180ms;
  --curva-resposta: cubic-bezier(0.32, 0.72, 0, 1);
  max-inline-size: 58rem;
  padding: clamp(1rem, 3vw, 1.5rem);
  color: #162e48;
}

.estacao-ditados h1 {
  margin-bottom: 1rem;
  font-size: 1.75rem;
  line-height: 1.2;
}

.estacao-destaque {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(7rem, 10rem);
  align-items: center;
  gap: 1rem;
  padding: clamp(1rem, 4vw, 1.75rem);
  border: 1px solid #aecee8;
  border-radius: 16px;
  background: #dfedfb;
}

.destaque-conteudo h2 {
  font-size: 1.625rem;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.marca-estacao {
  width: 100%;
  height: auto;
}

.passos-ditado {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.875rem;
  margin: 0.75rem 0 1rem;
  padding: 0;
  list-style: none;
  font-size: 1rem;
  font-weight: 600;
}

.passos-ditado li {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.passos-ditado .v-icon {
  color: #24557c;
  font-size: 1.125rem;
}

.botao-estacao {
  min-height: 44px;
  letter-spacing: normal;
}

.lista-estacao {
  margin-top: 1.25rem;
}

.filtros-estacao {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  position: relative;
  max-inline-size: 27rem;
  border-bottom: 1px solid #b8c9da;
}

.filtros-estacao::after {
  position: absolute;
  inset: auto auto -1px 0;
  width: calc(100% / 3);
  height: 3px;
  border-radius: 2px;
  background: #246093;
  transform: translateX(calc(var(--filtro-ativo) * 100%));
  pointer-events: none;
  content: "";
}

.filtros-estacao button {
  min-height: 44px;
  padding: 0.25rem;
  border-radius: 8px 8px 0 0;
  color: #3e5369;
  font-size: 1rem;
}

.filtros-estacao button[aria-pressed="true"] {
  background: #e8f2fc;
  color: #173d60;
  font-weight: 700;
}

.filtros-estacao button:focus-visible {
  outline: 2px solid #24557c;
  outline-offset: -3px;
}

.quantidade-estacao {
  margin: 0.5rem 0 0.75rem;
  color: #3e5369;
}

.cartoes-estacao {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
  gap: 1rem;
  padding: 0;
  list-style: none;
}

.ditado-card,
.estado-estacao {
  min-inline-size: 0;
  padding: 1rem;
  border: 1px solid #abbfd2;
  border-radius: 12px;
  background: #fff;
}

.ditado-card {
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
}

.ditado-card h2 {
  font-size: 1.125rem;
  line-height: 1.35;
}

.descricao-estacao {
  margin-top: 0.25rem;
  color: #3e5369;
}

.dados-estacao {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  margin: 0.75rem 0 1rem;
  font-variant-numeric: tabular-nums;
}

.dados-estacao dt {
  color: #3e5369;
  font-size: 0.875rem;
}

.dados-estacao dd {
  font-weight: 600;
}

.prazo-vencido {
  color: #95332a;
}

.estado-estacao {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
}

@media (max-width: 520px) {
  .estacao-destaque {
    grid-template-columns: minmax(0, 1fr) 4.25rem;
    gap: 0.5rem;
  }

  .destaque-conteudo h2 {
    font-size: 1.25rem;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .filtros-estacao::after {
    transition: transform var(--tempo-filtro) var(--curva-resposta);
  }

  .botao-estacao {
    transition: transform var(--tempo-pressao) var(--curva-resposta);
  }

  .botao-estacao:active {
    transform: scale(0.97);
  }
}

@media (hover: hover) and (pointer: fine) {
  .filtros-estacao button:hover {
    background: #e8f2fc;
  }
}
</style>
