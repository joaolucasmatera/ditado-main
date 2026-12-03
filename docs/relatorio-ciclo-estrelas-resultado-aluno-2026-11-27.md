# Estrelas no resultado do aluno

O cartão **Ditado Concluído** mostra a frase de incentivo acima das três estrelas e o progresso em palavras abaixo. Nota, Acertos e Erros aparecem em uma linha separada. A quantidade preenchida também tem nome acessível para leitor de tela.

| Nota | Estrelas preenchidas |
| --- | --- |
| 0% | 0 |
| Acima de 0% e abaixo de 40% | 1 |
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

## Revisão visual do cartão

- O painel usa o azul do Ditado como base, o azul-marinho existente no texto e o tom de aviso nas estrelas preenchidas. A estrutura segue as referências com a estrela central maior e contornos nas estrelas que faltam.
- O progresso em palavras aparece em todas as faixas. Até 70%, o painel também informa quantas palavras faltam para a terceira estrela.
- O preview da revisão usa a porta 5193. O E2E focal confirma a ordem do conteúdo, as faixas e a regra de exibição do confete. O cartão foi conferido em 390 e 1440 px.
- As medições de contraste com Charles Color Analysis deram 9,34:1 para o texto sobre o tom mais escuro do painel e 4,0:1 para o contorno da estrela vazia. Os indicadores de acertos e erros ficaram acima de 5:1 sobre o branco.

## Seleção de tentativa

- O seletor **Tentativa** fica acima do painel de estrelas. Cada opção mostra número, nota e a quantidade de estrelas com ícones. A lista começa pela mais recente e mantém a numeração cronológica.
- Trocar a seleção atualiza a nota, as estrelas, as respostas e as dicas. O endereço continua identificando a tentativa exibida e preserva a navegação pelo histórico do navegador.
- A API agora inclui `ditadoId` no resultado do aluno para abrir o seletor até em links que contêm apenas o ID da tentativa. A lista e o detalhe aplicam o mesmo escopo de acesso, incluindo as tentativas legadas acessíveis.
- O build e o E2E do resultado passaram no preview isolado, com troca de nota e respostas entre tentativas, retorno pelo histórico do navegador e preservação da celebração na nova tentativa perfeita.
- A revisão cobriu zero acertos com três contornos vazios e o mesmo texto de incentivo da faixa abaixo de 40%. O teste também verifica que o menu mostra as estrelas da opção e omite a data, mesmo quando ela chega pela API.

## Cartões por palavra

Em 01/12/2026, os dois protótipos aprovados foram aplicados em `ResultadoAluno.vue`. No acerto, um visto verde acompanha as duas palavras sublinhadas. Na revisão, o cartão sublinha só os trechos diferentes, mantém o nome do erro quando confirmado e separa as dicas do professor e da IA. Os cartões usam os campos existentes da API e a confirmação visual também aparece em texto.

O build do frontend e `resultados-cartao-aluno.e2e.js` passaram no preview local em 5315. O roteiro verifica os dois cartões, o sublinhado e a leitura das palavras completas, além de testar a largura dos cartões em 320 px.

## Página de resultado

A revisão aprovada usa a linguagem visual de um caderno. O cabeçalho identifica o resultado do ditado. O resumo reúne a tentativa, as estrelas e as métricas, com a nota em formato brasileiro. A lista mantém os dois cartões aprovados, sem a caixa externa. O sublinhado continua mostrando o trecho que mudou na palavra. O feedback geral e a ação de voltar mantêm a ordem e os campos existentes.

O botão **Voltar** no topo de `ResultadoAluno.vue` leva a **Meus Ditados**, inclusive enquanto o resultado carrega. O roteiro focal verifica que o botão fica visível ao abrir o resultado e retorna a `/aluno`.

O roteiro focal verifica o seletor, as notas decimais, as faixas de estrelas, os cartões e a largura do título em 320 px. A tentativa 58 foi conferida no navegador em 320, 390 e 1280 px.

## Meus Ditados

A página `/aluno` destaca o próximo ditado disponível com a sequência **Ouça, Escreva e Revise**. Os filtros **Todos**, **Para fazer** e **Já fiz** atualizam a lista e a contagem. A seleção pode ser feita por toque ou teclado e é imediata quando o dispositivo pede movimento reduzido.

Nos cartões de **Meus Ditados**, o botão **Tentar novamente** usa o mesmo contorno de **Começar ditado**. O teste focal verifica a borda e a navegação para a sessão.

O build e o E2E focal passaram no preview npm da porta 5315. A página autenticada foi conferida em 320, 390 e 1280 px, sem rolagem horizontal.
