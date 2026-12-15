<template>
  <main class="pesquisa">
    <h1>Exportar dados para pesquisa</h1>
    <p class="descricao">Baixe as respostas e as classificações de todas as tentativas das turmas que você acompanha.</p>

    <section class="exportacao" aria-labelledby="titulo-base">
      <h2 id="titulo-base">Base de tentativas</h2>
      <p>Um arquivo ZIP com dois CSVs prontos para cruzar.</p>
      <v-btn color="primary" prepend-icon="mdi-download" min-height="48" class="acao text-none"
        :aria-disabled="preparando" @click="baixar">
        {{ preparando ? 'Preparando arquivo…' : 'Baixar base de pesquisa' }}
      </v-btn>
      <p v-if="erro" role="alert" class="mensagem">{{ erro }}</p>
      <p v-else class="mensagem" role="status">{{ status }}</p>
    </section>

    <section class="conteudo" aria-labelledby="titulo-conteudo">
      <h2 id="titulo-conteudo">O que vem no arquivo</h2>
      <div class="arquivos">
        <article>
          <h3>respostas.csv</h3>
          <p>Palavra esperada e resposta do aluno como foi digitada. Inclui acertos, erros e lacunas em branco.</p>
        </article>
        <article>
          <h3>classificacoes.csv</h3>
          <p>Erros encontrados e suas categorias. Uma mesma resposta pode ter mais de um erro registrado.</p>
        </article>
      </div>
      <p class="descricao nota">O código da lacuna liga os dois arquivos. Os alunos aparecem por código.</p>
    </section>
  </main>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import api from '@/services/api'

const endpoint = '/exportacoes/pesquisa'
const preparando = ref(false)
const status = ref('')
const erro = ref('')
let requisicao

onBeforeUnmount(() => requisicao?.abort())

async function baixar() {
  if (preparando.value) return
  preparando.value = true
  status.value = 'O download começa assim que o arquivo estiver pronto.'
  erro.value = ''
  requisicao = new AbortController()
  const { signal } = requisicao
  try {
    const { data: { id } } = await api.post(endpoint, null, { signal })
    while (!signal.aborted) {
      await new Promise(resolve => setTimeout(resolve, 2500))
      if (signal.aborted) return
      const { data } = await api.get(`${endpoint}/${id}`, { signal })
      if (data.estado === 'falhou') throw new Error('Falha na geração')
      if (data.estado !== 'pronto') continue
      const arquivo = await api.get(`${endpoint}/${id}/arquivo`, {
        signal, responseType: 'blob', timeout: 0
      })
      const url = URL.createObjectURL(arquivo.data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'ditado-base-de-pesquisa.zip'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      status.value = 'Download do ZIP iniciado.'
      return
    }
  } catch (falha) {
    if (signal.aborted) return
    const codigo = falha.response?.status
    erro.value = codigo === 409
      ? 'O servidor está preparando outra exportação. Tente novamente em instantes.'
      : codigo === 403
        ? 'Você precisa ter acesso às turmas para baixar a base.'
        : 'Não foi possível baixar a base. Tente novamente.'
  } finally {
    preparando.value = false
  }
}
</script>

<style scoped>
.pesquisa { max-width: 818px; margin: 0 auto; }
h1 { font-size: clamp(2rem, 5vw, 2.75rem); line-height: 1.15; margin-bottom: .65rem; }
h2 { font-size: 1.25rem; margin-bottom: .35rem; }
h3 { font-size: 1rem; color: #086765; margin-bottom: .35rem; }
.descricao, article p { color: #455e69; }
.exportacao { margin-top: 1.5rem; padding: clamp(1rem, 4vw, 1.75rem); background: #eaf5f3; border: 1px solid #b9d4d1; border-radius: 16px; }
.acao { margin-top: 1rem; }
.acao[aria-disabled="true"] { cursor: wait; opacity: .75; }
.mensagem { margin-top: .6rem; }
.mensagem:empty { display: none; }
.conteudo { margin-top: 1.8rem; }
.arquivos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem; margin-top: .85rem; }
article { background: #fff; border: 1px solid #d5e1e2; border-radius: 12px; padding: 1rem; }
.nota { margin-top: .9rem; }
@media (max-width: 560px) { .arquivos { grid-template-columns: 1fr; } .acao { width: 100%; } }
</style>
