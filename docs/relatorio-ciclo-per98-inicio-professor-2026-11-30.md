# PER-98 — Restauração da página inicial do professor

Em 30/11/2026, a rota `/professor` recuperou a tela anterior à PER-98, usando o commit `3aadfa4` como referência. Voltaram a saudação, os atalhos e a seção Ditados passados com filtros. A lista faz uma única chamada por abertura da página. As estatísticas continuam disponíveis em `/relatorios`, pelo menu lateral.

Arquivos alterados

- `src/views/InicioProfessor.vue`
- `src/router/index.js`
- `tests/e2e/per98-painel.e2e.js`

O build com `npm.cmd run build` e o E2E Playwright com API simulada passaram. O teste verificou a lista e o filtro do início, a separação das chamadas entre as rotas e os estados de Relatórios. A validação usou o build servido localmente com Vite.
