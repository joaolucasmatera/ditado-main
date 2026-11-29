# Relatório de ciclo — solicitações pendentes no menu

O menu lateral filtrava pelo campo `status`. O endpoint `GET /api/Usuarios/solicitacoes-pendentes` já devolve apenas solicitações pendentes, no formato `UsuarioResponse`, sem esse campo. O menu passou a contar os itens retornados, assim como a aba de Usuários.

- Frontend: `src/components/MenuLateral.vue`.
- Regressão: `tests/e2e/menu-solicitacoes-pendentes.e2e.js`.
- Build aprovado com `npm.cmd run build`.
- Playwright reproduziu a falha da versão anterior na porta 5174. No preview npm e na porta 5174 atualizada, o número 3 ficou visível na aba e no menu em 1280 px e 390 px. Com a lista vazia, o indicador ficou oculto. As respostas da API foram simuladas com o formato do contrato.
- A porta 5174 recebeu os arquivos estáticos no próprio container em execução. Se ele for substituído, a nova imagem deve incluir a correção do checkout.
