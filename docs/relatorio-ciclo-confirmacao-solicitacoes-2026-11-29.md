# Confirmação de solicitações de cadastro — PER-41

Em **Usuários > Solicitações pendentes**, **Aprovar** abre uma confirmação que identifica o cadastro e informa que o acesso será de professor. O seletor de perfil foi removido. Solicitações legadas identificadas como de aluno continuam visíveis na lista, sem ação de aprovação. O professor cria as contas dos alunos em **Cadastrar alunos**.

**Excluir** fica disponível a administradores e exige confirmação explícita. A API permite ao administrador excluir a solicitação da sua escola e remove os vínculos inativos do cadastro na mesma gravação. Vínculos ativos ou fora do escopo impedem a exclusão da solicitação. Após o sucesso da operação, os contadores do menu e da aba são atualizados juntos.

## Validação

- Frontend: `Usuarios.vue`, `MenuLateral.vue`, store `solicitacoesAcesso.js` e E2E `menu-solicitacoes-pendentes.e2e.js`.
- Backend: `UsuarioService.cs`, documentação Swagger de `UsuariosController.cs` e testes de usuários/contexto escolar.
- Build npm aprovado. Playwright em preview npm com dados sintéticos confirmou cancelamento sem chamadas, aprovação como professor, exclusão, aluno legado sem aprovação e sincronização de contadores.
- .NET: 16 testes focados aprovados com banco em memória, incluindo Swagger, exclusão na própria escola e bloqueio fora do escopo. TRX `usuarios-confirmacao-solicitacoes-final.trx`.

## Publicação local

- Frontend `7ba52f5` na porta 5174 e API `50d6845` na porta 5031, nos containers existentes. Só a API foi reiniciada para carregar os binários.
- Swagger da API publicado retornou HTTP 200 com a descrição da nova exclusão. O proxy do frontend retornou HTTP 401 sem sessão no endpoint protegido. O Playwright passou também na porta 5174 com dados sintéticos.
- O MySQL e os demais serviços permaneceram em execução. A atualização dos arquivos persiste ao reiniciar os mesmos containers. Se forem recriados, as imagens precisam ser construídas com os commits acima.

## Revisão — exclusão pelo professor

Professores e administradores podem excluir solicitações pendentes da sua escola após confirmar. A rota `DELETE /api/Usuarios/solicitacoes-pendentes/{id}` rejeita contas que já saíram da fila. A exclusão geral de usuários continua disponível a administradores.

Build npm e Playwright aprovados com sessão sintética de professor. Os 18 testes da API passaram, incluindo Swagger, exclusão na própria escola, bloqueio de aluno e outra escola, e proteção de contas já processadas.
