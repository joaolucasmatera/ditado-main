# Confirmação de solicitações de cadastro — PER-41

Em **Usuários > Solicitações pendentes**, **Aprovar** abre uma confirmação que identifica o cadastro e informa que o acesso será de professor. O seletor de perfil foi removido. Solicitações legadas identificadas como de aluno continuam visíveis na lista, sem ação de aprovação. O professor cria as contas dos alunos em **Cadastrar alunos**.

**Excluir** fica disponível a administradores e exige confirmação explícita. A API permite ao administrador excluir a solicitação da sua escola e remove os vínculos inativos do cadastro na mesma gravação. Vínculos ativos ou fora do escopo impedem a exclusão da solicitação. Após o sucesso da operação, os contadores do menu e da aba são atualizados juntos.

## Validação

- Frontend: `Usuarios.vue`, `MenuLateral.vue`, store `solicitacoesAcesso.js` e E2E `menu-solicitacoes-pendentes.e2e.js`.
- Backend: `UsuarioService.cs`, documentação Swagger de `UsuariosController.cs` e testes de usuários/contexto escolar.
- Build npm aprovado. Playwright em preview npm com dados sintéticos confirmou cancelamento sem chamadas, aprovação como professor, exclusão, aluno legado sem aprovação e sincronização de contadores.
- .NET: 16 testes focados aprovados com banco em memória, incluindo Swagger, exclusão na própria escola e bloqueio fora do escopo. TRX `usuarios-confirmacao-solicitacoes-final.trx`.
- Validação local. A porta 5174 e a API em uso continuam com as versões publicadas anteriormente.
