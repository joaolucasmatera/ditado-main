const primeiroAcessoAluno = [
  'Peça ao professor a matrícula ou o código de entrada que ele recebeu ao cadastrar você na turma.',
  'Na tela de login, escolha Aluno e abra Primeiro login: criar PIN. Se aparecer Cadastre-se, esse link também leva ao primeiro acesso.',
  'Informe a matrícula ou o código, clique em Continuar e crie seu PIN. Guarde-o para os próximos acessos.'
]

export const topicosAjuda = {
  login: [
    {
      titulo: 'Entrar como professor',
      passos: [
        'Escolha Professor e informe o e-mail e a senha da sua conta.',
        'Clique em Entrar como professor. Se você solicitou acesso a uma escola existente, aguarde a aprovação da escola.'
      ]
    },
    {
      titulo: 'Criar uma conta de professor',
      passos: [
        'Na tela de login, escolha Professor e clique em Cadastre-se. Preencha seu nome, e-mail e senha.',
        'Se sua escola já está no Ditado, marque Selecionar escola existente, escolha a escola e clique em Criar Conta.',
        'Peça ao administrador da escola ou ao professor que a criou para aprovar sua solicitação em Usuários. Depois da aprovação, entre com seu e-mail e sua senha.',
        'Se a escola ainda não usa o Ditado, escolha Criar nova escola e informe o nome dela. Sua conta já fica ativa como administradora dessa escola.'
      ]
    },
    {
      titulo: 'Entrar como aluno',
      passos: [
        'Escolha Aluno na tela de login.',
        'Informe a matrícula ou o código de entrada e o PIN que você criou no primeiro acesso. Clique em Entrar como aluno.'
      ]
    },
    { titulo: 'Primeiro acesso do aluno', passos: primeiroAcessoAluno }
  ],
  equipe: [
    {
      titulo: 'Criar uma turma',
      passos: [
        'No menu lateral, abra Turmas e clique em + Turma.',
        'Preencha o nome, a série e o ano letivo. Confirme no formulário.',
        'Você também pode usar Criar nova turma na página Usuários → Cadastrar alunos.'
      ]
    },
    {
      titulo: 'Cadastrar alunos e entregar o código de entrada',
      passos: [
        'Abra Usuários → Cadastrar alunos. Selecione uma turma ou crie uma na mesma página.',
        'Preencha os dados dos alunos na lista ou use Selecionar arquivo para importar. Revise as pendências e clique em Confirmar cadastro.',
        'Entregue a cada aluno o código de entrada dele ou informe a matrícula cadastrada. O aluno cria o próprio PIN no primeiro login.'
      ]
    },
    {
      titulo: 'Aceitar uma solicitação de professor',
      passos: [
        'Abra Usuários → Solicitações Pendentes.',
        'Localize a solicitação da sua escola e clique em Aprovar.',
        'Revise a confirmação e clique em Aprovar acesso. O professor já pode entrar com o e-mail e a senha cadastrados.'
      ]
    },
    {
      titulo: 'Criar um erro no catálogo',
      passos: [
        'Abra Catálogo de erros → Publicar erro. Informe o nome e a descrição do erro.',
        'Selecione uma categoria pedagógica ou use Nova categoria para criar uma. Se quiser, inclua exemplos de escrita esperada e resposta do aluno.',
        'Escolha quem poderá encontrar o erro e clique em Publicar erro.'
      ]
    },
    {
      titulo: 'Criar um ditado',
      passos: [
        'Abra Ditados → Novo ditado.',
        'Preencha o título e o texto e marque as palavras que os alunos deverão escrever.',
        'Confira a visibilidade e clique em Salvar Ditado. Para a turma receber a atividade, faça a atribuição.'
      ]
    },
    {
      titulo: 'Atribuir um ditado a uma turma',
      passos: [
        'Em Ditados, encontre a atividade na biblioteca e use a ação Atribuir a uma turma.',
        'Selecione a turma, confira o prazo e confirme a atribuição. Se o ditado ainda estiver sem publicação, confirme também a publicação para a turma.'
      ]
    },
    {
      titulo: 'Entender a tela de Ditados',
      passos: [
        'Ditados atribuídos mostra as atividades recentes por turma, com prazo, status, participação e nota média. Use Ver texto para consultar o conteúdo.',
        'A Biblioteca de Ditados Cadastrados reúne os ditados disponíveis. Use o filtro para localizar um título e as ações da linha para ver detalhes ou atribuir.'
      ]
    },
    {
      titulo: 'Ver resultados e tentativas de um aluno',
      passos: [
        'Em Ditados atribuídos, clique em Ver resultados na linha da turma desejada.',
        'Confira a participação e a nota média. Em Resultados por aluno, escolha Ver respostas na linha do aluno para consultar suas respostas e tentativas.',
        'Pelo relatório individual, use Ver tentativas no Histórico de ditados para consultar um ditado específico.'
      ]
    },
    {
      titulo: 'Navegar nos relatórios',
      passos: [
        'Abra Relatórios no menu lateral para acompanhar o desempenho das turmas e os erros mais frequentes no período.',
        'Em Turmas acompanhadas, clique no nome da turma. Em Alunos da turma, clique no nome do aluno para abrir o relatório individual.',
        'Use Agrupar por para mudar o período dos pontos do gráfico. Em Consultar valores do gráfico, abra Ver respostas para consultar as respostas daquele período.',
        'Use Exportar PDF para levar uma cópia do relatório. Revise o conteúdo do feedback gerado por IA antes de usá-lo.'
      ]
    },
    {
      titulo: 'Exportar dados para pesquisa',
      somenteProfessor: true,
      passos: [
        'No menu lateral, abra Exportar Dados e clique em Baixar base de pesquisa.',
        'Aguarde o início do download. O ZIP contém as respostas e as classificações das tentativas das turmas que você acompanha.',
        'Em respostas.csv, confira a palavra esperada e a resposta do aluno. Em classificacoes.csv, encontre os erros e as categorias pelo mesmo código da lacuna.'
      ]
    }
  ],
  aluno: [
    {
      titulo: 'Fazer um ditado',
      passos: [
        'Na página inicial, abra Meus Ditados. Use Para fazer para encontrar as atividades pendentes.',
        'Clique em Começar ditado, ouça o áudio, escreva as palavras e envie suas respostas.'
      ]
    },
    {
      titulo: 'Ver meu resultado ou tentar novamente',
      passos: [
        'Em Já fiz, escolha um ditado e clique em Ver resultados para conferir suas respostas e as dicas.',
        'Use a lista Tentativa, quando disponível, para rever outra entrega. Para refazer o ditado, use Tentar novamente quando a opção estiver disponível.'
      ]
    },
    {
      titulo: 'Encontrar minhas turmas',
      passos: ['No menu lateral, abra Minhas Turmas para conferir as turmas em que você está cadastrado.']
    }
  ]
}
