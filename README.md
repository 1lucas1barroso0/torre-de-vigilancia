# Torre de Vigilância

Site em português brasileiro para explorar a DC Comics e criar personagens de Justice League Unlimited RPG. Projeto de fãs, com a fase de Mark Waid e Dan Mora como ponto de partida. Reúne DC Random, DC Roletas, Fichas de Herói e o Manual do JLU RPG no [endereço principal](https://torre-de-vigilancia.vercel.app/). No domínio anterior, use Transferir dados para copiar o conteúdo local para o domínio novo.

## Executar

- `npm ci`
- `npm test`
- `npm run dev` para abrir em http://localhost:4173
- `npm run build` para gerar os arquivos estáticos em `dist/`

Na Vercel, importe o repositório torre-de-vigilancia como **Other**, com a raiz do repositório e Node.js 24.x. O arquivo `vercel.json` configura o build, o diretório publicado e o acesso direto às rotas. A aplicação usa o armazenamento do navegador e permite exportar ou importar arquivos JSON de fichas.

## De onde veio a estrutura

- **Marvel Random** forneceu a função de amostragem uniforme e a ideia de um catálogo verificável. O DC Random usa a união dos registros elegíveis no sorteio geral e preserva os atalhos à DC Database.
- **Marvel Roletas** forneceu o cálculo de proporções da roda, o desenho das fatias com rótulos radiais e o alinhamento da fatia sorteada com o ponteiro. A lógica de conceitos da DC usa combinações compatíveis e preserva as escolhas fixadas.
- **Arquivo de Heróis** forneceu as rotinas de leitura e gravação tolerantes a falhas do armazenamento local, o formato de backup versionado com importação como cópia e o fluxo de revisão antes de jogar ou imprimir. O modelo de regras foi escrito para Entropia.

## Referências e manutenção

- `app/dc-directory.mjs` guarda as 13 páginas do diretório da DC consultadas em 2 de dezembro de 2026. `app/dc-data.mjs` acrescenta as entradas com contexto, as edições e o recorte de Waid e Mora. Identificadores estáveis preservam o histórico, os favoritos e as referências nas fichas.
- `app/entropy-data.mjs` referencia o livro básico brasileiro de 336 páginas, em especial as páginas 48 a 199. `app/entropy.mjs` calcula PAX, atributos e valores derivados. Atualize os dois em conjunto quando a editora revisar a edição e mantenha a validação consistente com a ficha e as roletas.
- A prévia de **Vanguard Bay** acrescenta Experimento, Cria de Coral Gate, Bandoleiro, Repórter da VBN e o registro da Reputação coletiva. Meta-Animal segue a versão incorporada ao livro básico. Linhas de Defesa, Quickplay de agosto e A Czarnian and a Half foram consultados como material de apoio. Terra-24 foi consultada como continuidade de mesa à parte.
- O índice de habilidades em `app/power-index.mjs` leva à página pertinente do livro básico. As escolhas de Treinamento Marcial, Sentidos Especiais, Aliado Robótico e Exoesqueleto são preenchidas na ficha. Efeitos situacionais e exceções negociadas podem ser registrados nos detalhes e ajustes. O painel de mesa segue as regras de Recuperar-se, Condições, Status e recuperação de Interlúdio. A ficha para impressão usa papel A4.
- A leitura completa em `/manual?leitura=completa` e seus resultados de busca são compilados de `docs/JLU_RPG_Manual_Mestre.md`. A consulta rápida mantém as referências de habilidades e os controles do Dado de Crise.
- O painel **Em jogo** roda Testes e Ataques, registra consequências e mantém os usos e as Ações da ficha. No manual, a **Mesa do Editor** acompanha Relógio do Juízo Final, Desastre e Integridade. Os pontos elegíveis gastos pela ficha entram na checagem de Crise do mesmo navegador.
- O catálogo associa arte do diretório da DC e das publicações a cada resultado identificado. As imagens de contexto têm legenda própria. Os créditos aparecem em [Fontes e créditos](/fontes). O repositório contém recortes otimizados da arte promocional publicada pela DC, com origem identificada. O livro básico e as aventuras são consultados nas fontes da editora.

## Fontes centrais

- [Referências do JLURPG na Torre](https://torre-de-vigilancia.vercel.app/fontes)
- [D20 Culture · campanha internacional](https://gamefound.com/en/projects/d20-culture/dc-justice-league-unlimited-roleplaying-game)
- [DC Comics · prévia de Justice League Unlimited #1](https://www.dc.com/blog/2024/10/31/dc-preview-justice-league-unlimited-1-the-worlds-greatest-super-heroes-reunite-to-confront-the-threats-no-single-hero-can-face)
- [DC Comics · Justice League Unlimited #25](https://www.dc.com/comics/justice-league-unlimited-2024/justice-league-unlimited-2024-25)
- [DC Comics · diretório](https://www.dc.com/characters)

A ficha segue os sete passos de criação do livro e mantém acesso ao rascunho em JSON. A revisão sinaliza as pendências antes de liberar o painel de mesa e a impressão. Custos manuais e recursos personalizados devem ser registrados no modo Homebrew. O [manual](/manual) reúne guias de jogo e narração e um catálogo pesquisável com referências de páginas.

## Ben 10 Beyond

A página /ben10.html contém um hub independente do Quickstart v1, calculador de compras, resolução manual de testes e estado de cena local. As fichas de JLU não são alteradas e a página não implementa conversão automática ou catálogo completo de poderes.
