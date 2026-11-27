# Estrelas no resultado do aluno

O resumo do resultado mostra três estrelas junto da nota e uma frase de incentivo. A quantidade preenchida também tem nome acessível para leitor de tela.

| Nota | Estrelas preenchidas |
| --- | --- |
| Abaixo de 40% | 1 |
| De 40% a 70%, inclusive | 2 |
| Acima de 70% e abaixo de 100% | 2, com outra frase de incentivo |
| 100% | 3 |

A celebração com confetes dura 480 ms, sem som, e só acontece ao concluir uma nova tentativa com 100%. O sinal é consumido na primeira abertura da tentativa e fica na memória da página. A preferência por movimento reduzido mantém o incentivo e as estrelas visíveis com a animação desativada.

A tela continua mostrando os totais, a escrita e as dicas de cada lacuna, com **Voltar para Meus Ditados**. A nota mantém a precisão entregue pela API para distinguir os limites de faixa. A entrega usa o contrato existente da API.

Arquivos principais: `src/views/ResultadoAluno.vue`, `src/views/RealizarDitado.vue` e `src/utils/comemoracaoResultado.js`.

## Validação

- `npm run build` gerou o bundle para o preview local na porta 5191. A porta 5174 segue atendida pela imagem `resultado-aluno-dicas-c87792b`.
- Com `E2E_BASE_URL=http://127.0.0.1:5191`, `node tests/e2e/resultados-cartao-aluno.e2e.js` passou com notas de 0, 39,99, 40, 70, 70,01, 99,99 e 100. O teste verifica as frases, o nome acessível, a animação na nova tentativa perfeita, o histórico do navegador, a recarga, a escolha de movimento reduzido e a largura do conteúdo em 390 px e desktop.
- `node tests/e2e/player-audio-ditado.e2e.js` passou no mesmo preview. O teste de resultado preserva a conferência das dicas pedagógicas, dos estados de correção e do retorno à lista.
- `node tests/e2e/per64-classificacao.e2e.js` passou com MySQL sintético e IA simulada. A dica permanece após a retomada da análise e a nota continua com a precisão da API. A tentativa permanece restrita ao aluno autorizado.
