# Discovery · Filtros reutilizáveis na Carteira de Pedidos

## Pessoa e tarefa

Uma analista comercial precisa encontrar itens que ainda devem ser entregues a um cliente e cujo prazo já venceu. Um colega de outra unidade precisa repetir esse acompanhamento no dia seguinte. Reconstruir os critérios pode levar a recortes diferentes entre colegas e dificultar o acompanhamento diário das entregas. Esse custo é uma hipótese a validar. O cenário é fictício e serve para testar a proposta.

## O que foi observado

Na demonstração da Areco, o apresentador abre as propriedades de um relatório existente e a consulta vinculada. O gerador exibe SQL e separa campos, filtros e ordenação em abas. A prévia de impressão organiza itens de pedidos e apresenta informações de entrega e saldo. A gravação não mostra como duas pessoas compartilham um recorte nem estabelece o tempo necessário para montá-lo. [Vídeo da Areco, a partir de 0:23](https://www.youtube.com/watch?v=QpcC_8txLrc&t=23s)

O Microsoft Dynamics 365 Business Central usa o Copilot para propor uma análise a partir de linguagem natural. A documentação ilustra como uma expressão como estoque baixo se traduz em um critério numérico e mostra que o usuário pode corrigir a análise. O protótipo aproveita o percurso de descrever, revisar e reformular a análise antes de aceitá-la. [Microsoft Learn — Analisar listas com o Copilot](https://learn.microsoft.com/pt-br/dynamics365/business-central/analysis-assist#examples)

O Dynamics 365 Sales documenta a pesquisa em linguagem natural junto à grade e orienta conferir as condições interpretadas. O desenho escolhido para o desafio usa um chat com comandos reutilizáveis e entrada por link. A pessoa confere a interpretação no chat e pode revisar as linhas em uma prévia opcional. Ao aplicar, retorna ao Gerador de Consultas para conferir o SQL e os filtros. Depois, pode fechar o gerador e abrir o Teste de Impressão pelas propriedades. [Microsoft Learn — Pesquisa na grade](https://learn.microsoft.com/en-us/dynamics365/sales/find-data-with-ai)

O Odoo documenta o compartilhamento de uma visualização por link com filtros e agrupamentos. Ao abrir, os direitos do destinatário determinam os registros visíveis. A decisão adotada aqui foi compartilhar a definição da consulta e reaplicá-la com o perfil do destinatário. A demonstração usa a data fixa de 02/12/2026. [Odoo — Share search results](https://www.odoo.com/documentation/saas-19.3/applications/essentials/search.html#share-search-results)

## Hipóteses

| Parte da proposta | Hipótese | Como avaliar |
| --- | --- | --- |
| Linguagem natural | Descrever e revisar o recorte permite chegar ao relatório correto com menos esforço. | Comparar o caminho atual com a proposta, observando acerto, tempo até o resultado correto, correções e ajuda necessária. |
| Reutilização de filtros | Reabrir uma definição salva ou recebida evita reconstruir os mesmos critérios. | Comparar a reconstrução do recorte com sua reutilização e conferir os itens permitidos ao perfil de quem consulta. |
| Sugestões recorrentes | Oferecer um comando pertinente ajuda a retomar uma tarefa habitual. | Comparar a retomada com e sem sugestão, registrando relevância, correções, descartes e esforço até o resultado correto. |

Esses benefícios precisam ser avaliados separadamente. Ganhar tempo ao reabrir um filtro pronto não comprova um ganho da interpretação por IA. Para o exercício, assume-se que o procedimento atual não oferece esses atalhos. A pesquisa documental dá um precedente de design, mas não comprova essa ausência na Areco. Entrevistas e observação com usuários reais ainda estão pendentes.

## Como testar

Definir o resultado esperado antes das sessões. Um cenário é obter o relatório de itens de todos os clientes com prazo de entrega vencido e saldo ainda a entregar. Na massa fictícia de 02/12/2026, o perfil analista deve encontrar **8041/01, 8043/01 e 8050/02**. O perfil leitor de Campinas deve encontrar apenas **8041/01**. Itens já entregues e itens cujo prazo ainda não venceu devem ficar fora desse recorte.

Dar a analistas ou consultores tarefas equivalentes pelo caminho atual e pela proposta, alternando a ordem para reduzir o efeito de aprendizado. Medir desde a apresentação da tarefa até obter o relatório correto, incluindo escrever, revisar, corrigir e conferir os critérios. Registrar conclusão com os itens esperados, critérios omitidos ou acrescentados, reformulações e ajuda necessária. Pedir que a pessoa explique o recorte aplicado para observar se entendeu a proposta e consegue detectar uma interpretação incorreta.

A comparação manual exige acesso ao fluxo atual funcionando em um ambiente de teste do ERP, com dados equivalentes. A consulta-base deste protótipo é somente leitura e não oferece uma referência manual válida para medir ganho de produtividade. A versão atual permite avaliar a compreensão e a usabilidade inicial do percurso. O vocabulário local e a latência simulada não medem a precisão nem o tempo de resposta de um modelo real.

Para a reutilização, observar se a pessoa recupera os critérios sem reconstruí-los e chega ao recorte correto para seu perfil. O recebimento em outro dispositivo e a repetição no dia seguinte são **etapas futuras de validação**: o endereço curto atual depende do mesmo navegador e origem da aplicação, e a data de negócio é fixa. Para as sugestões, observar a retomada de uma tarefa recorrente com e sem o comando oferecido. O histórico fictício demonstra o comportamento proposto, sem comprovar aprendizado real de hábitos.

Há evidência favorável quando a pessoa chega ao resultado correto com menos esforço, sem perder a compreensão dos critérios. Um percurso mais rápido com resultado incorreto aceito pela pessoa contraria a hipótese. O aumento de erros, correções ou ajuda necessária também exige rever a solução. Resultados equivalentes ou inconsistentes deixam a hipótese inconclusiva. Nenhum ganho de tempo, acerto ou produtividade foi medido até aqui.

## Recorte

O protótipo concentra a demonstração no relatório 30143, na consulta vinculada 30093 e no acompanhamento por item. Reaproveita a lista de Relatórios Avançados, as propriedades, as abas e a faixa Operações do gerador para situar a melhoria no fluxo existente. O botão Adaptar com IA ocupa o espaço disponível à direita de Testar Consulta. Como o vídeo apresenta Testar Consulta sem demonstrar seu acionamento, esse comando permanece inativo no recorte.

A IA interpreta a mensagem e propõe critérios. A pessoa pode reformular, abrir uma prévia opcional e decidir aplicar. Trocar o cliente na conversa preserva os critérios de prazo e saldo. Condições contraditórias sobre todos os clientes e um cliente específico pedem uma reformulação. O retorno ao Gerador de Consultas permite conferir o SQL e as condições acrescentadas na aba Filtros. Desfazer permite recuperar a regra anterior. O Teste de Impressão continua acessível pelas propriedades do relatório.

Salvar um filtro nomeado e gerar seu link são ações explícitas. Aplicar também lembra o comando recente no navegador para facilitar a repetição da tarefa. Abrir um filtro salvo ou recebido apresenta uma prévia e preserva a consulta atual até a decisão da pessoa. O perfil analista pode aplicar os critérios. O perfil leitor pode importar o link pelas propriedades ou pela área Filtros salvos e usar Ver relatório para consultar o recorte dentro das permissões do seu perfil.

**Sugestões** demonstra outra forma de reutilização. O título usa um ícone de IA no mesmo tom roxo do botão **Adaptar com IA**, e a interface apresenta os comandos sugeridos. O histórico fictício da analista contém a consulta de pedidos atrasados em três quartas-feiras anteriores. O protótipo identifica a recorrência no mesmo dia da semana, considerando pelo menos três datas distintas de uso nos últimos 28 dias. Esse histórico fictício permanece separado da auditoria. A pessoa escolhe se quer usar a sugestão, pode editar a mensagem e continua responsável por revisar e aplicar os critérios. A hipótese é reduzir o esforço de lembrar e reescrever consultas recorrentes. Para avaliá-la, seria necessário observar se as sugestões são relevantes, se são corrigidas e se ajudam a chegar ao resultado correto com menos esforço. Não foram medidos esses efeitos.

O endereço curto ilustrativo aponta para uma definição guardada no armazenamento local. Ao importá-lo no mesmo navegador e origem da aplicação, o protótipo recupera os critérios e reavalia os dados conforme o perfil e a data fixa de 02/12/2026. Geração, cópia e importação ficam no histórico local, com continuidade em memória durante a sessão se o armazenamento falhar. Essa reutilização dispensa uma nova interpretação pela IA. O avaliador que baixar o código pelo GitHub pode gerar os próprios links para testar esse percurso. O compartilhamento entre pessoas, em produção, exigiria um identificador resolvido pelo servidor, com autorização e possibilidade de revogação.

A proposta limita a IA a consultas de leitura. Permissões e integridade dos dados ficam a cargo das regras do sistema. Investigar causas de bloqueio de um pedido individual, escrever SQL livre, automatizar ações no ERP e editar o layout de impressão exigiriam outras regras e outro contexto de uso. Esses pontos ficam para uma investigação posterior.

O acompanhamento de pedidos ou itens por notificações também fica como evolução futura. Exige definir eventos, frequência, destinatários e permissões do acompanhamento. A decisão neste prazo é concluir a experiência de propor, revisar e reutilizar critérios antes de abrir essa outra frente.
