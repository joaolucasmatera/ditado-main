# Ajuda no login e nas páginas autenticadas

Em 14/12/2026, o frontend passou a oferecer ajuda no cartão de login e na barra superior do leiaute autenticado. A mudança responde à dificuldade de encontrar os passos de acesso, cadastro e acompanhamento das atividades.

- `src/components/GuiaAjuda.vue` apresenta os tópicos em um diálogo, com expansão pelo teclado, botão para fechar e suporte à tecla Escape.
- `src/utils/topicosAjuda.js` reúne as instruções de acesso, administração escolar, ditados e relatórios, além de um guia voltado ao aluno.
- `src/views/Login.vue` e `src/components/BarraSuperior.vue` exibem os botões. `src/stores/auth.js` sinaliza a entrada para que o guia seja exibido automaticamente uma vez por conta em cada navegador. O navegador registra a exibição localmente.
- `tests/e2e/login-perfis.e2e.js` valida a ajuda com respostas de API simuladas em 1280 e 390 pixels. O teste cobre o botão do login, o conteúdo de acesso, o retorno de foco, a abertura inicial, o segundo login e o guia do aluno.

O build e o cenário Playwright passaram localmente. A validação foi no frontend, com contas sintéticas.
