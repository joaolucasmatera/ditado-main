# Relatório de ciclo — login por perfil

## Estado

Implementado no frontend em `codex/resultado-aluno-dicas`.

## Mudança

A tela de login começa mostrando apenas o título e as opções **Professor** e **Aluno**. Os campos de credencial e o botão correspondente só aparecem depois da escolha do perfil. A troca de perfil limpa os valores e erros anteriores e foca o primeiro campo do novo formulário.

O link “Não tem conta? Cadastre-se” continua disponível para professor e aluno. No fluxo de aluno, ele abre a configuração de PIN do primeiro acesso já existente.

## Validação

- `npm.cmd run build`: aprovado, 698 módulos.
- `node tests/e2e/login-perfis.e2e.js`: aprovado em desktop e viewport de 390 px.
- A porta local 5196 foi atualizada no processo existente, sem criar outro Docker.

## Limitação

Os fluxos que dependem da API real, incluindo a confirmação do primeiro acesso, não foram executados nesta rodada porque a API sintética/Docker estava indisponível. O teste focal cobre a seleção, troca, foco, link de aluno e responsividade.

## Correção de credenciais incorretas

O cliente HTTP distingue uma resposta 401 no login ou primeiro acesso de uma resposta 401 em uma rota protegida. O formulário de Professor ou Aluno preserva a seleção e os campos digitados e mostra o erro. Se uma sessão expirar no uso de uma rota protegida, o redirecionamento ao login continua funcionando.

O build npm, `login-perfis.e2e.js` e `login-credenciais-invalidas.e2e.js` passaram em desktop e celular. O teste focal usa respostas 401 sintéticas, verifica a mensagem, preservação dos campos, nova tentativa bem-sucedida e expiração de sessão.
