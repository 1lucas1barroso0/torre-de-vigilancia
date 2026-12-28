export const tiers = {
  D: { name: 'Ano Um', pax: 40, determ: 12, defense: 15, attack: 1, die: '1d6', attribute: 6, grade: 2 },
  C: { name: 'Herói Local', pax: 60, determ: 15, defense: 18, attack: 2, die: '1d6', attribute: 9, grade: 3 },
  B: { name: 'Titãs', pax: 100, determ: 20, defense: 21, attack: 3, die: '1d8', attribute: 12, grade: 4 },
  A: { name: 'Melhores do Mundo', pax: 150, determ: 30, defense: 25, attack: 4, die: '1d8', attribute: 18, grade: 5 },
  S: { name: 'Lendas', pax: 250, determ: 50, defense: 30, attack: 5, die: '1d12', attribute: 21, grade: null },
};
export const tierOrder = Object.keys(tiers);
export const tierNumber = (tier) => tierOrder.indexOf(tier) + 1;
export const attributes = ['Agilidade', 'Potência', 'Mente', 'Precisão', 'Resistência', 'Espírito'];
export const conditions = ['Cansado', 'Ferido', 'K.O.'];
export const limitationTypes = ['Vulnerabilidade', 'Fraqueza', 'Anulação', 'Debilitação', 'Impossibilidade'];
export const slug = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const index = (items) => Object.fromEntries(items.map((item) => [item.id, item]));

const powerGroups = [
  ['Treinamento Marcial', [
    ['Artes Marciais', 6, 74], ['Armas Brancas', 6, 75], ['Atirador', 6, 77], ['Treinamento Adicional', 3, 78, 1],
  ]],
  ['Superpoder', [
    ['Absorção de Energia', 5, 80], ['Absorção de Poderes', 7, 80], ['Aerocinese', 5, 82],
    ['Ataque Supersônico', 3, 83], ['Autossustento', 2, 84], ['Aquamancia', 4, 85],
    ['Campo de Força', 3, 86], ['Consciência Cósmica', 5, 88], ['Controle do Equilíbrio', 4, 89],
    ['Controle de Feromônios', 4, 90], ['Criação Tecnológica', 5, 92], ['Criocinese', 5, 94],
    ['Disparo Energético', 4, 95], ['Duplicação', 5, 96], ['Empatia Animal', 3, 97],
    ['Elasticidade', 5, 98], ['Empatia Sombria', 3, 100], ['Eletrocinese', 5, 101], ['Explosão', 5, 102],
    ['Força de Aceleração', 12, 103], ['Forma Gigante', 5, 105], ['Forma Minúscula', 4, 106],
    ['Presas / Garras', 4, 107], ['Geocinese', 5, 108], ['Hidrocinese', 5, 110], ['Ilusionismo', 4, 111],
    ['Intangibilidade', 6, 112], ['Invisibilidade', 5, 113], ['Invulnerabilidade', 12, 114], ['Fotocinese', 5, 115],
    ['Manipulação de Densidade', 6, 116], ['Manipulação de Gravidade', 6, 118], ['A Matriz Nuclear', 15, 119],
    ['O Verde', 5, 121], ['Manipulação de Sombras', 4, 122], ['Magnetismo', 5, 123],
    ['Manipulação Climática', 6, 125], ['Manipulação Cronal', 12, 126], ['Metamorfose Corporal', 4, 127],
    ['Superforça', 3, 128], ['Resistência Aprimorada', 3, 129], ['Precognição', 5, 130],
    ['Velocidade Sobre-Humana', 3, 130], ['Voo', 4, 132], ['Portais', 5, 133], ['Supersalto', 2, 134],
    ['Oniromancia', 5, 134], ['Visão Especial', 3, 136], ['Audição Especial', 2, 136], ['Olfato Especial', 2, 136],
    ['Simbiose Urbana', 4, 137], ['Tecnopatia', 5, 138], ['Teletransporte', 5, 140], ['Telepatia', 4, 141],
    ['Telecinese', 4, 142], ['Mimetismo Animal', 3, 143], ['Pirocinese', 5, 144], ['Radiocinese', 5, 145],
    ['Projeção Espiritual', 5, 147], ['Regeneração', 6, 149], ['Restauração', 5, 149], ['Hiperosmia', 3, 150],
    ['Supersopro', 4, 151], ['Toxinas', 4, 152],
  ]],
  ['Magia', [['Feitiçaria', 6, 154], ['Artes Ocultas', 6, 158], ['Pacto das Trevas', 6, 162]]],
  ['Tecnologia', [
    ['Aliado Robótico', 4, 166], ['Arma de Energia', 4, 166], ['Exoesqueleto', 8, 166],
    ['Esferas Tecnológicas', 4, 167], ['Mochila a Jato', 4, 168], ['Mecha Gigante', 10, 168],
  ]],
  ['Artefato', [
    ['Ampulheta do Homem-Hora', 10, 171], ['Anel do Lanterna Verde', 12, 171], ['Anel da Lanterna Violeta', 12, 174],
    ['Armadura Égide', 12, 176], ['Braceletes da Submissão', 5, 176], ['Cajado Cósmico', 12, 177],
    ['Espada Ceifadora de Almas', 12, 177], ['Elmo do Destino', 12, 177], ['Laço da Verdade', 12, 178],
    ['Garra de Hórus', 12, 179], ['Lança do Destino', 15, 179], ['Livro do Destino', 12, 179],
    ['Anel do Coração Estelar', 12, 180], ['Tridente de Poseidon', 10, 180], ['Orbe de Rá', 12, 181],
    ['Pedra Filosofal', null, 181, 5,
      'A Pedra pode chegar ao Grau 5 conforme o Tier da ficha. Suas habilidades próprias são apresentadas no Grau 1. O Núcleo da Criação concede Criação Tecnológica e Geocinese no Grau da Pedra enquanto ela estiver em mãos. O Catalisador Alquímico continua restrito a efeitos de Grau 1. A p. 181 deixa o preço em PAX em aberto.'],
    ['Totem Tantu', 12, 181], ['O Escaravelho', 15, 182], ['Equipamento Único', null, 182],
  ]],
];
export const powers = powerGroups.flatMap(([group, entries]) => entries.map(([name, pax, page, max = 5, detail]) => ({
  id: slug(name), name, group, pax, page, max, ...(detail ? { detail } : {}),
})));
export const powerById = index(powers);
const sense = ['visao-especial', 'audicao-especial', 'olfato-especial'];
const elemental = ['aerocinese', 'criocinese', 'eletrocinese', 'hidrocinese', 'pirocinese'];
const commonBody = ['resistencia-aprimorada', 'superforca', 'velocidade-sobre-humana'];
export const origins = [
  { id: 'amazona', name: 'Amazona', page: 54, kit: [...commonBody, 'Treinamento Marcial'],
    grants: { powers: { 'braceletes-da-submissao': 1 }, traits: ['perene'] }, gift: { label: 'Treinamento de Amazona', powers: ['armas-brancas', 'atirador'] },
    detail: 'Herança Amazona concede Braceletes da Submissão 1 sem Portador. Longevidade Divina concede Perene. Escolha Armas Brancas ou Atirador em Grau 1. Irmandade • Com outra Amazona no mesmo Local, some à Determinação o maior Tier entre as Amazonas presentes.' },
  { id: 'atlante', name: 'Atlante', page: 54, kit: [...commonBody, 'aquamancia', 'armas-brancas'],
    detail: 'Corpo Anfíbio permite respirar sob a água. Submerso, ganhe um Grau de Velocidade Sobre-Humana. Tridentes já recebem o bônus. Marque outras armas atlantes para somar seu Tier ao Ataque com elas.' },
  { id: 'clone', name: 'Clone', page: 54, kit: [], choice: 'clone',
    limit: 'Matriz Imperfeita · Ao tirar 1 no d20, teste Resistência contra a Tensão do Editor. Se falhar, sofra um Dado de Dano sem RD. Só marcar uma Condição evita esse Dano. Nesse caso, receba um Superpoder escolhido pelo Editor até o fim da Cena.',
    detail: 'Matriz Imperfeita usa os Poderes de um Herói Legado ou Vilão como kit, até Grau 4. Herde um Conhecimento dele. Algo Mais inclui um Superpoder no kit sem esse teto especial.' },
  { id: 'construto', name: 'Construto', page: 55,
    kit: ['autossustento', 'disparo-energetico', 'exoesqueleto', 'superforca', 'resistencia-aprimorada', 'tecnopatia', 'voo'],
    choice: 'element', detail: 'Escolha um Poder elemental e uma Melhoria. Computador Embutido concede Tecnologia. Arma Acoplada soma o Tier à Precisão e ao Dano. Com IA Tática, gaste até duas vezes seu Tier em DET para somar o valor gasto ao próximo teste de Mente.' },
  { id: 'homo-magi', name: 'Homo Magi', page: 55, kit: ['campo-de-forca', 'ilusionismo', 'Magia', 'portais', 'voo'],
    grants: { knowledge: ['ocultismo'] }, detail: 'Aptidão Mágica concede Ocultismo. Escolha uma tradição para pagar 1 PAX a menos por Grau.' },
  { id: 'humano', name: 'Humano', page: 55, kit: ['Artefato', 'Tecnologia', 'artes-ocultas', 'pacto-das-trevas', 'Treinamento Marcial'],
    strict: true, detail: 'Versatilidade concede um Conhecimento e um Traço Simples. Apenas Humano restringe as compras ao kit.' },
  { id: 'kryptoniano', name: 'Kryptoniano', page: 56,
    kit: [...commonBody, ...sense, 'autossustento', 'disparo-energetico', 'invulnerabilidade', 'supersopro', 'voo'],
    limit: 'Kryptonita verde suspende os Superpoderes e deixa você Vulnerável. Um sol vermelho suspende os Superpoderes. Sem luz de sol amarelo, reduza todos os Superpoderes em um Grau por Cena, até zero. Combine com o Editor os efeitos de sóis de outras cores.',
    detail: 'Sangue de Krypton soma o número do Tier à Potência e à RD.' },
  { id: 'marciano', name: 'Marciano', page: 56,
    kit: [...commonBody, ...sense, 'disparo-energetico', 'invisibilidade', 'intangibilidade', 'metamorfose-corporal', 'regeneracao', 'telecinese', 'telepatia', 'voo'],
    limit: 'Pirofobia • Fogo ao alcance Próximo deixa você Assustado. Se sofrer Dano de fogo, marque Vulnerável.' },
  { id: 'meta-animal', name: 'Meta-Animal', page: 57, kit: [...commonBody, ...sense, 'empatia-animal', 'presas-garras', 'mimetismo-animal', 'Treinamento Marcial', 'hiperosmia'],
    gift: { label: 'Adaptação Superior', powers: ['presas-garras', ...sense] }, detail: 'Adaptação Superior dá o Grau 1 escolhido e +1 no Dano com presas, garras ou chifres, mesmo se escolher um sentido. Sobrevivência Selvagem dá Vantagem em Mente ou Agilidade para se orientar na cidade ou na natureza, rastrear presas e perceber emboscadas.',
    limit: 'Você fica Vulnerável a pulsos sônicos (como Ataque Supersônico), granadas de luz e som, ataques químicos e gases agressivos. Se sofrer qualquer Dano, marque uma Condição. Mesmo que não sofra Dano, sua próxima rolagem tem Desvantagem.' },
  { id: 'metahumano', name: 'Metahumano', page: 57, kit: ['Superpoder'],
    detail: 'O kit inclui todos os Superpoderes, exceto Força de Aceleração. Escolha uma Limitação, ligada ou não aos Poderes. Na criação, apenas um Poder pode atingir o teto do Tier.' },
  { id: 'mitico', name: 'Mítico', page: 57, kit: [...commonBody, ...sense, 'autossustento', 'disparo-energetico', 'empatia-sombria', 'invulnerabilidade', 'Magia', 'manipulacao-de-sombras', 'o-verde', 'regeneracao', 'teletransporte'],
    grants: { knowledge: ['ocultismo'] }, detail: 'Herança Sobrenatural concede Ocultismo. Defina com o Editor de onde vêm seus Poderes. Sem acesso à Fonte de Poder, suspenda todos os Poderes até restabelecer a conexão. Em Detalhes finais, defina sua Vulnerabilidade sobrenatural.' },
  { id: 'novo-deus', name: 'Novo Deus', page: 58, kit: [...commonBody, ...sense, 'autossustento', 'invulnerabilidade', 'Treinamento Marcial', 'voo'],
    grants: { powers: { autossustento: 1 }, traits: ['perene'] }, limit: 'Contra Rádion, fique Vulnerável, ignore sua RD e sofra o dobro do Dano.',
    detail: 'Perfeição da Fonte concede Perene, interrompe o envelhecimento na maturidade e dá imunidade a doenças não mágicas, toxinas e perigos ambientais. Fisiologia Sublimada concede Autossustento 1. Ao morrer, o corpo se desfaz em energia sem deixar vestígios. Ascensão Divina permite escolher um Poder exclusivo fora do kit pelo custo normal nos Tiers A e S.' },
  { id: 'velocista', name: 'Velocista', page: 59, kit: ['forca-de-aceleracao', 'intangibilidade', 'manipulacao-cronal', 'eletrocinese', 'resistencia-aprimorada', 'regeneracao'],
    grants: { powers: { 'forca-de-aceleracao': 1 } }, limit: 'Ao entrar em contato com Dano Elemental de frio, marque Vulnerável.',
    detail: 'Tocado pela Força de Aceleração concede Grau 1 nesse Poder. Só os Superpoderes do kit estão disponíveis.' },
  { id: 'tamaraneano', name: 'Tamaraneano', page: 59, kit: ['disparo-energetico', 'resistencia-aprimorada', 'superforca', 'Treinamento Marcial', 'voo'],
    detail: 'Assimilação Tátil custa 1 Ação de contato pele a pele com uma criatura senciente. Fale, leia e compreenda o idioma nativo dela até o fim da Edição. Empatia Volátil dá Vantagem uma vez por Cena num Ataque ou Teste de Atributo movido por emoção intensa. Com Sustento Ultravioleta, dispense ar e ignore asfixia e Dano ambiental no vácuo.', limit: 'Após três Rodadas consecutivas em escuridão total, submerso longe da luz ou sob frio de zero absoluto, suspenda Voo e Disparo Energético até descansar por uma Cena de Interlúdio sob luz solar direta ou radiação ultravioleta artificial.' },
  { id: 'thanagariano', name: 'Thanagariano', page: 59, kit: ['superforca', 'resistencia-aprimorada', ...sense, 'Treinamento Marcial', 'voo'],
    grants: { powers: { voo: 1, 'armas-brancas': 1 } }, detail: 'Treinamento Thanagariano concede Armas Brancas 1. Asas de Metal Enésimo concedem Voo 1 sem gastar o Grau gratuito do kit. Se forem destruídas, suspenda o Voo.' },
];
export const originById = index(origins);
export const originElements = elemental;
export const pereneKnowledge = ['psicologia', 'ocultismo', 'academico', 'sobrevivencia'];
export const improvements = ['Computador Embutido', 'Arma Acoplada', 'IA Tática'];
export const archetypes = [
  ['Anti-Herói', 'Má Reputação', 60, ['Amigo de um Amigo', 'Jogo Sujo', 'Eu Sigo Outras Regras', 'Lobo Solitário']],
  ['Avatar Escolhido', 'Vontade Superior', 61, ['Assistência Superior', 'Visão do Destino', 'Marca do Escolhido', 'Dádiva Poderosa']],
  ['Campeão do Amanhã', 'Código de Conduta', 61, ['Presença Inspiradora', 'Ninguém Fica Para Trás!', 'Heroísmo Clássico', 'Verdade e Justiça']],
  ['Cavaleiro das Trevas', 'Pés no Chão', 62, ['Eu sou a Noite', 'Artista Marcial', 'Cinto de Utilidades', 'Preparo']],
  ['Detetive', 'Caso Arquivado', 62, ['Elementar!', 'Inquisidor', 'Só Mais Uma Coisa…', 'Caderno de Anotações']],
  ['Emissário da Paz', 'Código do Diplomata', 63, ['Frente Unificada', 'Voz do Embaixador', 'Fluidez Marcial', 'Requisição Soberana']],
  ['Enfurecido', 'Efeito Colateral', 64, ['Tudo no Ringue', 'Quebra-Correntes', 'Vermelho de Raiva', 'Mundo de Papelão']],
  ['Gênio', 'Entrando em Parafuso', 65, ['Xeque-Mate', 'É Trivial!', 'Conhecimento Tecnológico', 'Bláblalogia']],
  ['Herdeiro do Manto', 'Peso da Expectativa', 65, ['Estilo Novo!', 'Honrando o Manto', 'Passos Ancestrais', 'Peso do Símbolo']],
  ['Nobre', 'Pesada é a Coroa', 65, ['Sangue Azul', 'Você Sabe Com Quem Está Falando?', 'Herança Real', 'Aura Soberana']],
  ['Novato', 'Inexperiência', 66, ['Sorte de Principiante', 'É Meu Primeiro Dia!', 'Elemento Surpresa!', 'Só Eu Achei Isso Estranho?']],
  ['Performista', 'Natureza Performática', 67, ['Entrada Triunfal', 'Distração Engraçadinha', 'Conquistando o Público', 'Gran Finale']],
  ['Revolucionário', 'Manifesto', 67, ['Contra a Máquina', 'Discurso Bombástico', 'Pela Causa', 'Conversão Convincente']],
  ['Soldado da Causa', 'O Dever Chama', 68, ['Auxílio da Tropa', 'O Juramento', 'Formação!', 'Vida na Linha de Frente']],
  ['Viajante', 'Desconexão', 69, ['Olhar do Forasteiro', 'Lá Na Minha Terra…', 'Força dos Ancestrais', 'Técnica Ancestral']],
  ['Experimento', 'Instabilidade Experimental', 35, ['Cobaia Número 10', 'Sobrecarga', 'Criado em Laboratório'], 'Vanguard Bay'],
].map(([name, limit, page, skills, source = 'Livro básico']) => ({ id: slug(name), name, limit, page, skills, source }));
export const archetypeById = index(archetypes);
export const knowledge = [
  'Acadêmico', 'Acrobacia', 'Artes', 'Ciências Biológicas', 'Mundo Corporativo', 'Diplomacia', 'Engenharia', 'Espionagem', 'Estratégia',
  'Investigação', 'Liderança', 'Medicina', 'Mundo do Crime', 'Ocultismo', 'Pilotagem', 'Psicologia', 'Subterfúgio', 'Sobrevivência', 'Tecnologia',
].map((name) => ({ id: slug(name), name, pax: 4 }));
export const knowledgeById = index(knowledge);
export const traits = [
  ...[
    'Atirador Nato', 'Beleza Rara', 'Casca-Grossa', 'Contato Confiável', 'Dupla Dinâmica', 'Afiliação', 'Frase de Efeito',
    'Apetrechos de Bolso', 'Influencer', 'Magia Falada', 'Motorista Fantástico', 'Poliglota', 'Voz da Multidão',
  ].map((name) => [name, 4]),
  ...[
    'Arma Icônica', 'Base de Operações', 'Fama', 'Forma Alternativa', 'Iniciação Mágica', 'Mentor', 'Metalutador',
    'Moral de Aço', 'Portador', 'Pet', 'Recursos Financeiros', 'Sidekick', 'Perene', 'Veículo Especial',
  ].map((name) => [name, 6]),
  ...['Bilionário', 'Destino Profetizado', 'Intelecto Brilhante', 'Força Interior', 'Imortal', 'Fortaleza Oculta',
    'Rede Global de Espiões', 'Mordomo', 'Veículo Lendário'].map((name) => [name, 12]),
  ['Cria de Coral Gate', 4, true], ['Bandoleiro', 6, true], ['Repórter da VBN', 6, true],
].map(([name, pax, expansion]) => ({ id: slug(name), name, pax, expansion }));
export const traitById = index(traits);
export const equipment = [
  ['Arma marcial', 1, 'Arma'], ['Arma à distância', 1, 'Arma'],
  ['Alcance de arma: Afastado', 5, 'Modificação'], ['Kryptonita', 10, 'Modificação'],
  ['Metal Enésimo', 5, 'Modificação'], ['Promécio', 7, 'Modificação'],
  ['Armadura Amazona', 4, 'Armadura', 1, 1, 1],
  ['Armadura de Batalha de Apokolips', 5, 'Armadura', 3, 3, 0],
  ['Traje Reforçado com Kevlar', 2, 'Armadura', 1, 1],
  ['Armadura de Promécio', 4, 'Armadura', 2, 2],
  ['Armadura de Metal Enésimo', 6, 'Armadura', 1, 1],
  ...['Arpéu', 'Bomba Adesiva', 'Bombas de Fumaça', 'Gás do Sono', 'Holograma Pessoal', 'Kit Médico',
    'Máscara Alteradora', 'P.E.M.', 'Rastreador', 'Respirador', 'Sequenciador Criptográfico'].map((name) => [name, 1, 'Apetrecho']),
].map(([name, pax, group, defense = 0, rd = 0, agility = 0]) => ({
  id: slug(name), name, pax, group, defense, rd, agility,
}));
export const equipmentById = index(equipment);

export const artifactReference = [
  ['Anel do Lanterna Verde', 'green-lantern', 'A vontade do portador dá forma aos construtos.'],
  ['Braceletes da Submissão', 'wonder-woman', 'Parte do equipamento icônico das Amazonas.'],
  ['Laço da Verdade', 'wonder-woman', 'O laço de Diana é associado à verdade e à contenção.'],
  ['Elmo do Destino', 'doctor-fate', 'O elmo liga seu portador ao Senhor da Ordem Nabu.'],
  ['Tridente de Poseidon', 'aquaman', 'Arma simbólica associada ao poder dos mares.'],
  ['Cajado Cósmico', 'stargirl', 'Relíquia do legado de Starman, usada por Stargirl.'],
  ['Totem Tantu', 'vixen', 'Amuleto que conecta Vixen às capacidades dos animais.'],
  ['O Escaravelho', 'blue-beetle', 'Artefato que se liga a Jaime Reyes e lhe concede uma armadura.'],
  ['Anel do Coração Estelar', 'alan-scott', 'O poder de Alan Scott tem origem no Coração Estelar.'],
];
