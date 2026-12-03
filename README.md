# Carteira de Pedidos

Protótipo de uma melhoria no relatório Carteira de Pedidos, para o desafio de Design Engineer da Areco. Um analista descreve os pedidos que quer acompanhar, revisa os critérios sugeridos e pode salvar ou compartilhar a definição do filtro.

**Vídeo da apresentação** — pendente de gravação e inclusão do link. A apresentação terá até dez minutos.

## Problema e proposta

A pessoa considerada é uma analista comercial que precisa encontrar itens de pedidos com determinada condição de entrega. A hipótese é que montar e reconstruir esses critérios pode exigir esforço e produzir recortes diferentes entre colegas. O vídeo de referência mostra a estrutura do gerador, mas não comprova esse custo. A investigação realizada foi documental; entrevistas e observação de usuários ainda estão pendentes.

A proposta acrescenta **Adaptar com IA** ao gerador existente. A pessoa descreve o recorte em linguagem natural, confere o que foi entendido e decide aplicar à consulta. Filtros salvos, links e sugestões apoiam a reutilização dos critérios. A interface reaproveita o fluxo do ERP apresentado na referência.

O benefício esperado é chegar ao resultado correto com menos esforço, preservando a revisão humana. O plano de avaliação e os critérios para considerar a hipótese favorável, refutada ou inconclusiva estão no [DISCOVERY.md](./DISCOVERY.md#como-testar). Nenhum ganho de produtividade foi medido.

## Executar

Use Node.js 22.13 ou superior. O projeto usa React, TypeScript, Tailwind CSS e Vite.

```sh
git clone https://github.com/ToneRevetler/desafio-arco.git
cd desafio-arco
npm ci
npm run dev
```

Abra o endereço local mostrado pelo Vite. Os comandos seguintes validam o código e geram a versão de distribuição.

```sh
npm test
npm run build
npm run preview
```

O build gera `dist/index.html` com o JavaScript e o CSS incorporados. Para disponibilizar o protótipo a outras pessoas, sirva o build em um endereço que elas possam acessar. Um endereço em localhost pertence à máquina que o abre.

Para avaliar a partir do GitHub, baixe ou clone o repositório e execute os comandos acima. O avaliador pode gerar seus próprios filtros e links na aplicação local. Cada navegador mantém seus registros de demonstração. O funcionamento do endereço curto depende desse registro local, descrito em Permissões e persistência.

## Percurso de demonstração

1. A demonstração começa na lista **Relatórios Avançados**, com o menu da **Carteira de Pedidos** aberto. Escolha **Propriedades** e depois **Editar Consulta**. O **Gerador de Consultas** abre na aba **Resultado**, sobre a mesma lista. Para reabrir o menu, clique no nome do relatório ou use o botão direito sobre a linha 30143. A consulta 30093 alimenta o relatório 30143. **Gerar Consulta** preenche a área de SQL.
2. Abra **Filtros** para ler as condições da consulta-base. Depois de aplicar uma adaptação, essa aba também mostra os critérios acrescentados. Os intervalos de empresa, cliente e datas aparecem como parâmetros. As dez abas podem ser percorridas com o mouse ou as setas do teclado.
3. Na aba **Resultado**, abra **Adaptar com IA**. Escreva “Mostre os pedidos atrasados” e clique em **Enviar**. Experimente refinar com “Só da Aurora”, “Orion” ou “Pedidos da Orion” e depois “Todos os clientes”. A troca de cliente preserva os critérios de prazo e saldo da conversa. Pedir todos os clientes e um cliente específico na mesma frase solicita uma reformulação. A coluna **Filtros sugeridos** oferece comandos de exemplo e comandos pessoais reutilizáveis.
4. Após **Interpretando seu pedido…**, leia a **Consulta proposta**. Ela explicita o campo de data, o período e o saldo quando fazem parte do filtro. Você pode corrigir o pedido pelo chat, usar **Ver prévia** para inspecionar os itens ou escolher **Aplicar à consulta** diretamente. Aplicar pelo chat ou pela prévia retorna ao **Gerador de Consultas**, com o SQL atualizado. Feche o gerador pelo **X** para voltar às propriedades e use **Teste de Impressão**. **Desfazer** continua disponível no gerador e nas propriedades depois da impressão. Nas propriedades, o **X**, **Fechar** e **Esc** retornam à lista.
5. Use **Salvar filtro** no chat ou na prévia e dê um nome à definição. A confirmação aparece no próprio chat ou na prévia. A definição fica disponível em **Filtros salvos**, no rodapé da demonstração, e em **Meus comandos**, no chat. Salvar guarda a definição no navegador. A decisão de aplicá-la à consulta é uma ação própria.
6. Use **Gerar link do filtro** e copie o endereço curto ilustrativo. No mesmo navegador e endereço do protótipo, abra **Usar link de filtro** nas propriedades ou em **Filtros salvos** para carregar a definição. O perfil analista também pode colar o link no chat. Geração, cópia e importação do link aparecem no histórico.
7. Abrir um filtro salvo ou recebido mostra uma prévia para conferência. Fechar ou cancelar essa prévia preserva a consulta que estava em uso. O perfil analista pode confirmar **Aplicar à consulta** e voltar ao gerador. O perfil leitor usa **Ver relatório** para consultar os registros permitidos ao seu perfil com aquele recorte.

## Referência visual

As abas, os dados da consulta, a grade de dependências, as condições e a posição dos comandos foram estudados nos quadros entre 0:21 e 0:38. A interface foi implementada em React com campos, tabulação por teclado, grades e seções reutilizáveis. Gerar Consulta tem o comportamento observado no vídeo. Testar Consulta aparece na faixa Operações e permanece inativo, pois o vídeo não mostra esse comando em uso. Adaptar com IA é a ação proposta. A consulta-base está disponível para leitura. Criar e gravar a estrutura de outras consultas fica fora deste recorte. [Demonstração da Areco](https://www.youtube.com/watch?v=QpcC_8txLrc&t=24s)

## Como a IA participa

A interpretação de linguagem natural é simulada por regras locais. O interpretador reconhece um vocabulário limitado em português para cliente, atraso, saldo a entregar e entregas nos próximos cinco dias. “Com saldo” e “com saldo a entregar” consideram a quantidade ainda pendente de entrega. O protótipo dá retorno quando a solicitação excede esse vocabulário.

A lateral do chat inclui **Sugestões**, com um ícone de IA no mesmo tom roxo do botão **Adaptar com IA**. A interface mostra os comandos sugeridos. Para demonstrar a recorrência, o protótipo usa um histórico fictício de consultas nas quartas-feiras anteriores à data fixa. A recomendação considera o perfil, o dia da semana e pelo menos três datas distintas de uso nos últimos 28 dias. Selecionar o comando preenche a mensagem. A pessoa pode editá-la e enviar antes de conferir os critérios e decidir aplicar. Esse histórico fictício fica separado da auditoria das interações reais com o protótipo.

A IA propõe os critérios a partir da mensagem. A pessoa confere a interpretação, pode reformular o pedido e decide aplicar, salvar ou gerar um link. O sistema valida os campos da definição e usa o perfil e a data fixa de 02/12/2026 para selecionar os registros da demonstração. A proposta limita a IA a consultas de leitura. Alterar permissões ou gravar dados operacionais exige regras e autorizações próprias do ERP, pois essas ações podem afetar outras pessoas e a integridade dos dados.

A classificação de atraso acontece por item e considera pendência de entrega, inclusive entrega parcial. O protótipo monta um SQL ilustrativo a partir dos mesmos critérios usados na seleção local. A prévia usa dados em memória. Uma integração futura usaria o gerador do ERP.

## Permissões e persistência

Os perfis, unidades e informações comerciais são fictícios. A troca de perfil serve para testar o desenho da experiência. O perfil analista pode adaptar e aplicar critérios à consulta. O perfil leitor pode importar uma definição, revisar a prévia e abrir **Ver relatório** com o recorte permitido ao seu perfil. As propriedades e a área **Filtros salvos** oferecem a entrada por link aos dois perfis.

Os filtros nomeados, os comandos recentes e o histórico dos últimos 200 eventos ficam no navegador. Aplicar um filtro lembra automaticamente o comando em **Meus comandos**. **Salvar filtro** guarda explicitamente uma definição com o nome escolhido e permite reabri-la em **Filtros salvos**. Aplicar mantém os critérios na sessão do aplicativo. Abrir uma prévia mantém a consulta anterior até a decisão de aplicar. O relatório aberto pelo leitor usa o filtro recebido para aquela leitura. A consulta cadastrada 30093 serve de referência para a demonstração.

Os registros mostram a hora real da interação. Se o armazenamento do navegador falhar, o histórico continua disponível na sessão em memória. A demonstração usa 02/12/2026 como data de negócio fixa. O endereço curto usa o domínio fictício `https://areco.example/f/<codigo>`. Seu código aponta para uma definição validada guardada no armazenamento local do navegador. Importar esse endereço na mesma aplicação recupera o filtro e reavalia os registros conforme o perfil atual e essa data fixa.

Esse endereço ilustra o formato de compartilhamento. Ele depende do armazenamento do mesmo navegador e da mesma origem da aplicação. O GitHub distribui o código e a documentação do projeto. O registro local que relaciona um código curto ao filtro permanece no navegador em que foi criado. Por isso, o avaliador gera e importa os próprios links durante o teste local. Resolver um link criado por outra pessoa ou oferecer redirecionamento público exige uma integração futura com servidor. Os links longos das versões anteriores continuam aceitos por compatibilidade.

Um produto em produção exigiria autenticação, autorização no servidor a cada consulta, armazenamento de filtros com identificadores revogáveis e auditoria persistente. Este protótipo de front-end não oferece isolamento para dados reais.

## Discovery e decisões

A hipótese, as limitações da pesquisa, as referências de Microsoft e Odoo e a proposta de teste estão em [DISCOVERY.md](./DISCOVERY.md).

## Uso de IA no desenvolvimento

Foi usada IA como apoio à interpretação do desafio, à pesquisa de precedentes, à construção do protótipo e à revisão do código. O feedback sobre a experiência e a revisão do código levaram às seguintes correções:

- Uma primeira alternativa mudava demais a interface do produto. A implementação foi refeita para reaproveitar a lista, as propriedades, as abas e os controles apresentados no vídeo de referência.
- Outra alternativa pedia escolher entre a data do pedido e o prazo de entrega. Essa escolha adicionava atrito ao exemplo de pedidos atrasados. O fluxo passou a explicitar a interpretação em linguagem natural, permitindo revisão antes de aplicar.
- A expressão “com saldo” era aceita sem ativar a condição de quantidade pendente. A interpretação foi corrigida e ganhou um teste de regressão que confere a explicação, os itens e o SQL gerado.

Os testes cobrem interpretação, seleção de itens, permissões simuladas, links, sugestões e continuidade do histórico quando o armazenamento falha. O comando `npm run build` também verifica os tipos TypeScript.

## Com mais tempo

Com mais tempo, a primeira etapa seria observar analistas e consultores usando o relatório atual e testar o mesmo cenário manualmente e com a proposta. Uma integração real poderia receber do modelo uma regra estruturada, validá-la contra o catálogo de campos permitido e submetê-la ao gerador de consultas existente.

Acompanhar um pedido ou item e receber notificações de mudanças é uma possível evolução. Esse fluxo ficou fora do recorte porque exige definir eventos relevantes, frequência, canais e controles de acesso. A versão atual concentra a experiência na consulta e na reutilização de critérios.
