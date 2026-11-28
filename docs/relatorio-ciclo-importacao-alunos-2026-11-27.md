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
