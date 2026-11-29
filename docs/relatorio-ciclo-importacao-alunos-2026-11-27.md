# Revisão do cadastro em lote de alunos

A [PER-43](https://linear.app/joaomoutinho/issue/PER-43/importacao-de-chamada-melhorar-extracao-de-matricula-e-edicao-de) acompanha a melhoria da importação. O CSV de referência começa com `numero_chamada,matricula,nome`. A prévia reconhecia `numero da chamada` e `chamada`, por isso o cabeçalho com sublinhado deixava a chamada vazia.

## Comportamento

- A prévia reconhece o cabeçalho com sublinhado e mantém o intervalo inteiro de 1 a 999. O fluxo continua aceitando CSV, XLS e XLSX.
- O modal mostra **Pendentes para revisão** e **Alunos adicionados** com rolagem própria e campos na ordem **Chamada, Nome, Matrícula**. **Adicionar** e Enter aplicam as mesmas validações e levam o foco à próxima pendência.
- Excluir e **Limpar tudo** atuam sobre os rascunhos. A limpeza requer confirmação. Se o cadastro for interrompido após salvar parte do lote, os convites já emitidos ficam visíveis e a próxima confirmação tenta apenas as linhas restantes.
- Criar uma turma no modal a deixa selecionada. A matrícula aparece nas linhas prontas e no resumo dos convites.

## Arquivos

- Frontend: `src/views/Usuarios.vue`, `tests/e2e/per67-cadastro-alunos.e2e.js` e `tests/e2e/turma-cadastro-manual.e2e.js`.
- API: `Ditado.API/Controllers/UsuariosController.cs` para a prévia CSV e Swagger e `Ditado.Testes/Controllers/Cor01ControllerTests.cs` para a regressão de parser.

## Ambiente de validação

Preview em `http://127.0.0.1:5195/usuarios`, com API na porta 5091 e MySQL sintético. A prévia reutiliza o endpoint de importação e o cadastro existente. A revisão atual resolve a detecção do cabeçalho de referência. Mapeamento manual de colunas e divisão do fluxo em telas continuam decisões da PER-43.

- `docker build -t ditado-api:per43-cadastro-preview .` e `dotnet test Ditado.Testes/Ditado.Testes.csproj --filter FullyQualifiedName~Cor01ControllerTests` passaram. Foram 18 testes focados e conferência do Swagger gerado.
- `npm run build` passou no frontend. `node tests/e2e/per67-cadastro-alunos.e2e.js` validou cadastro manual, CSV com matrícula incluindo zeros iniciais, três correções por Enter, botão Adicionar, rolagem em 390 px e desktop, exclusão, confirmação de limpeza e retomada após falha parcial.
- `node tests/e2e/turma-cadastro-manual.e2e.js` confirmou a criação e seleção automática da turma e o vínculo do aluno cadastrado.
- A cobertura nova da importação usou CSV. As portas compartilhadas 5173 e 5174 seguiram atendidas pelas imagens anteriores.

## Página de cadastro

O botão **Cadastrar alunos** em **Gerenciar Usuários** abre `/usuarios/cadastrar-alunos`, com retorno à lista de usuários. Professores e administradores continuam selecionando a turma, importando, revisando e confirmando o lote no mesmo fluxo. O texto junto ao botão de importação informa os formatos CSV, XLS e XLSX. A página reutiliza a API revisada na PER-43.

Em telas pequenas, o menu lateral abre sobre o conteúdo para que o cadastro aproveite a largura disponível.

O build e os dois E2Es de cadastro passaram no preview isolado com a API sintética. A validação cobriu o link de entrada, os formatos visíveis, o retorno a Usuários, a revisão em 390 px e desktop e a criação de turma pela página.

## Ajustes da página e importação do Word

- **Cadastrar alunos** aparece na barra superior enquanto a página está aberta. O bloco de turma e importação ficou mais compacto e informa que uma lista de chamada pode criar várias contas de uma vez.
- **Alunos adicionados** aparece acima de **Pendentes para revisão**. A revisão tem mais altura e destaca os campos inválidos com borda vermelha. As correções continuam disponíveis por Enter ou **Adicionar**, com foco automático na próxima pendência.
- O endpoint de prévia lê a primeira tabela do Word com cabeçalhos de chamada e nome. A coluna de matrícula é opcional e mantém os zeros à esquerda. Suporta Word 97–2003 (DOC) e DOCX, além de CSV, XLS e XLSX. A prévia mantém os limites de 10 MB e 1000 linhas.
- Os ajustes da página estão em `CadastroAlunos.vue` e `BarraSuperior.vue`. A API usa `TabelaChamada.cs` na prévia atual. O Swagger descreve os dois tipos Word no mesmo endpoint.
- Build do frontend e da imagem da API aprovados. A suíte `Cor01ControllerTests` passou com 22 testes. Os dois E2Es passaram em 5198 com a API em 5093 e MySQL sintético dedicado. O roteiro de importação usou `E2E_LISTAS_WORD` apontando para `Ditado.Testes/Fixtures/ImportacaoAlunos` no backend e enviou DOC e DOCX pelo seletor de arquivos.
- A instância 5196 segue com a API anterior. A revisão automática bloqueou a troca que reutilizaria credenciais de um contêiner existente. O preview da revisão usa um banco de teste separado.

## Espaçamento das linhas

O estilo de `CadastroAlunos.vue` acrescenta 6 px acima e abaixo dos campos nas duas tabelas em desktop. O build passou, e o Playwright confirmou 13 px entre caixas de linhas consecutivas em 1015 px, pelo menos três linhas visíveis na revisão e ausência de overflow horizontal em 390 px. O preview 5196 serve o build atualizado com a API existente.

## Navegação, limpeza por lista e prévia Word

As duas tabelas aceitam setas acima e abaixo na mesma coluna, e setas laterais nas extremidades do texto. **Alunos adicionados** mostra mais linhas antes da rolagem. Cada tabela tem confirmação própria para **Limpar tudo**, limitada às suas linhas e preservando o restante do lote e os convites emitidos.

A correção da API reconhece **Nº chamada**. A prévia do DOCX enviado para validação leu 35 linhas, 30 válidas e 5 pendentes, sem cadastrar alunos. O pacote original não integra o repositório. Os builds passaram. Os 24 testes da API e o roteiro Playwright com a API sintética já existente passaram, incluindo CSV, DOC, DOCX, navegação e limpeza independente.

## Navegação direta e atualização do preview

As quatro setas mudam diretamente o foco entre os campos. **F2** permite mover o cursor no campo atual e **Esc** retoma a navegação. O botão **Limpar tudo** dos pendentes fica no cabeçalho da própria tabela. Em 1015 × 678 px, o teste mostrou sete linhas completas em **Alunos adicionados** antes da rolagem.

O link **Início** já apontava para o painel correto. Uma aba aberta com o build anterior ainda requisitava o módulo antigo do painel, que recebia HTML no lugar de JavaScript. O preview 5196 voltou a servir os assets com hash dos builds anteriores. A publicação copiou os arquivos novos para a pasta ativa e trocou apenas o `index.html` após a verificação. O Playwright confirmou a navegação com o build anterior e com o atual, além de validar o cadastro em 1015 e 390 px.

Na revisão seguinte, as setas laterais passaram a mover o cursor no próprio campo e só mudam de célula no início ou no fim do texto, conforme a direção. As setas verticais continuam mudando de linha na mesma coluna. O modo F2 e sua indicação na tela foram removidos. Ctrl + ←/→ também muda de célula nas extremidades e mantém o salto por palavra dentro do campo.
