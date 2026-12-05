import { artifactReference, slug } from './entropy-data.mjs';
import { dcArtwork, dcArtworkSources } from './dc-artwork.mjs';
import { directory } from './dc-directory.mjs';

const dc = 'https://www.dc.com';
const series = dc + '/comics/justice-league-unlimited-2024/';
const volumes = dc + '/graphic-novels/justice-league-unlimited-2024/';
export const links = {
  publisher: 'https://catarse.com.br/JLURPG',
  gamefound: 'https://gamefound.com/en/projects/d20-culture/dc-justice-league-unlimited-roleplaying-game',
  quickplay: 'https://www.drivethrurpg.com/en/product/565209/justice-league-unlimited-the-roleplaying-game-quickplay',
  update: 'https://www.youtube.com/watch?v=Bcctb8LMZgs',
  directory: dc + '/characters',
  allin: dc + '/allin',
  issue1: series + 'justice-league-unlimited-1',
  issue25: series + 'justice-league-unlimited-2024-25',
  volume4: volumes + 'justice-league-unlimited-vol-4-villain-amnesty',
  intoInferno: volumes + 'justice-league-unlimited-vol-1-into-the-inferno',
  weAreYesterday: volumes + 'justice-league-unlimited-worlds-finest-we-are-yesterday',
  ko: volumes + 'dc-k-o-justice-league-unlimited',
  history: dc + '/blog/2025-09-24/a-complete-timeline-of-the-new-history-of-the-dc-universe',
  atlas: dc + '/blog/2024-05-08/where-are-dc-s-cities-located',
  preview: dc + '/blog/2024/10/31/dc-preview-justice-league-unlimited-1-the-worlds-greatest-super-heroes-reunite-to-confront-the-threats-no-single-hero-can-face',
  issue9: 'https://www-us-east-1.dcuniverseinfinite.com/comics/book/justice-league-unlimited-2024-9/8ec4902d-466a-4e16-8959-453037094373/story-justiceleague-weareyesterday-books',
  question: dc + '/graphic-novels/the-question-all-along-the-watchtower-2024/the-question-all-along-the-watchtower',
  weapons: dc + '/blog/2024/03/28/six-wild-dc-weapons-wielded-by-women',
  fandom: 'https://dc.fandom.com/wiki/',
};
export const art = {
  book: { image: '/assets/capa-rpg.webp', href: links.publisher, credit: 'Capa do livro básico · D20 Culture e DC' },
  vanguard: { image: '/assets/capa-vanguard.webp', href: links.publisher, credit: 'Capa da prévia de Vanguard Bay · D20 Culture e DC' },
  lee: { image: '/assets/capa-jim-lee.webp', href: links.preview, credit: 'Capa variante de Jim Lee para Justice League Unlimited #1 · DC' },
  hero: { image: '/assets/liga.webp', href: links.preview, credit: 'Dan Mora e Tamra Bonvillain · DC' },
  random: { image: '/assets/atlas.webp', href: links.atlas, credit: 'Atlas do Universo DC · DC' },
  roletas: { image: '/assets/roletas.webp', href: links.preview, credit: 'Dan Mora e Tamra Bonvillain · DC' },
  fichas: { image: '/assets/fichas.webp', href: links.preview, credit: 'Daniel Sampere · DC' },
  latest: { image: '/assets/edicao-25.webp', href: links.issue25, credit: 'Justice League Unlimited #25 · DC' },
};

export const categories = [
  ['characters', 'Personagens', 'person', 'Characters', 'Universo DC'],
  ['teams', 'Equipes', 'users', 'Teams', 'Universo DC'],
  ['organizations', 'Organizações', 'building', 'Organizations', 'Universo DC'],
  ['species', 'Espécies e povos', 'orbit', 'Races', 'Universo DC'],
  ['animals', 'Animais e pets', 'paw', 'Animals', 'Universo DC'],
  ['places', 'Locais', 'pin', 'Locations', 'Espaço e tempo'],
  ['stories', 'Sagas e eventos', 'book', 'Storylines', 'Espaço e tempo'],
  ['issues', 'Edições e encadernados', 'layers', 'Issues', 'Espaço e tempo'],
  ['items', 'Itens e artefatos', 'gem', 'Items', 'Inventário'],
  ['weapons', 'Armas', 'sword', 'Weapons', 'Inventário'],
  ['vehicles', 'Veículos', 'rocket', 'Vehicles', 'Inventário'],
  ['creators', 'Autores e artistas', 'pen', 'Creators', 'Produção'],
].map(([id, label, icon, wiki, group]) => ({ id, label, icon, wiki, group }));
export const categoryById = Object.fromEntries(categories.map((item) => [item.id, item]));

const official = (path) => path.startsWith('https://') ? path : dc + path;
function entry(category, name, url, text = '', current = false, extra = {}) {
  return { id: category + ':' + (extra.key ?? slug(name)), category, name, url: official(url), text, current, ...extra };
}

const lore = [
  ['places', 'Torre de Vigilância', links.issue1, 'A base orbital da Liga, onde equipes se reúnem e recebem missões.', 'cosmic'],
  ['places', 'Metropolis', links.atlas, 'A cidade do Planeta Diário e um ponto de encontro entre ciência e vida cotidiana.', 'city'],
  ['places', 'Gotham City', links.atlas, 'Uma cidade em que investigações, instituições e justiça de rua frequentemente se cruzam.', 'street'],
  ['places', 'Blüdhaven', links.atlas, 'A cidade protegida pelo Asa Noturna, com vida própria além da sombra de Gotham.', 'street'],
  ['places', 'Central City', links.atlas, 'Lar de Barry Allen e ponto de partida para histórias da Força de Aceleração.', 'speed'],
  ['places', 'Keystone City', links.atlas, 'Cidade irmã de Central City, ligada à tradição de Jay Garrick e de outros velocistas.', 'speed'],
  ['places', 'Coast City', links.atlas, 'Parte da história de Hal Jordan e dos Lanternas Verdes da Terra.', 'cosmic'],
  ['places', 'Star City', links.atlas, 'Uma boa base para histórias de vigilância urbana e conflitos políticos.', 'street'],
  ['places', 'Fawcett City', links.atlas, 'Lar associado à Família Shazam e a histórias em que a magia invade a vida comum.', 'magic'],
  ['places', 'Ivy Town', links.atlas, 'Cidade universitária associada aos heróis que carregam o manto do Átomo.', 'science'],
  ['places', 'Blue Valley', links.atlas, 'Cidade relacionada a Wally West e a Courtney Whitmore.', 'city'],
  ['places', 'Smallville', '/characters/superman', 'A cidade do Kansas onde Clark Kent cresceu.', 'city'],
  ['places', 'Opal City', links.atlas, 'A cidade associada às gerações de Starman.', 'city'],
  ['places', 'Amnesty Bay', links.atlas, 'Comunidade costeira ligada à família de Arthur Curry.', 'sea'],
  ['places', 'Themyscira', '/characters/wonder-woman', 'Ilha das Amazonas e ponto de partida para histórias de diplomacia e mito.', 'magic'],
  ['places', 'Atlântida', '/characters/aquaman', 'Civilização submarina ligada a Aquaman e Mera.', 'sea'],
  ['places', 'Oa', '/characters/green-lantern-corps', 'Planeta associado aos Guardiões do Universo e à Tropa dos Lanternas Verdes.', 'cosmic'],
  ['places', 'Apokolips', '/characters/darkseid', 'O mundo de Darkseid e dos parademônios.', 'cosmic'],
  ['places', 'Nova Gênese', '/characters/new-gods', 'Mundo dos Novos Deuses ligado ao Pai Celestial.', 'cosmic'],
  ['places', 'Gorila City', '/characters/gorilla-grodd', 'Comunidade secreta de gorilas superinteligentes.', 'wild'],
  ['places', 'Fortaleza da Solidão', '/characters/superman', 'Refúgio de Superman e ponto de encontro com a cultura kryptoniana.', 'science'],
  ['places', 'Rocha da Eternidade', '/characters/shazam', 'Centro de tradições mágicas ligadas ao Mago e a Shazam.', 'magic'],
  ['places', 'Belle Reve', '/characters/suicide-squad', 'Prisão relacionada à Força-Tarefa X.', 'street'],
  ['places', 'Vanguard Bay', links.publisher, 'Cidade da expansão em prévia da D20 Culture e cenário de Aurora Dourada.', 'sea', false, 'Vanguard Bay'],
  ['places', 'Dakota City', links.atlas, 'Cidade da Milestone, lar de Super Choque, Ícone e Hardware.', 'city', false],
  ['places', 'Krypton', '/characters/superman', 'O planeta de origem de Kal-El e Kara Zor-El.', 'cosmic', false],
  ['places', 'Zona Fantasma', '/characters/general-zod', 'Dimensão usada pelos kryptonianos como prisão.', 'cosmic', false],
  ['places', 'Batcaverna', '/characters/batman', 'A base subterrânea de Batman em Gotham.', 'street', false],

  ['teams', 'Liga da Justiça Sem Limites', links.issue1, 'A Liga reabre suas fileiras para enfrentar crises em escala mundial e além.', 'city'],
  ['teams', 'Titãs', '/characters/titans', 'Uma tradição de jovens heróis que cresceram como equipe.', 'city'],
  ['teams', 'Aves de Rapina', '/characters/birds-of-prey', 'Equipe de missões especiais associada a Canário Negro e Oráculo.', 'street'],
  ['teams', 'Sociedade da Justiça da América', '/characters/justice-society-of-america', 'O legado dos heróis da Era de Ouro e de seus sucessores.', 'city'],
  ['teams', 'Tropa dos Lanternas Verdes', '/characters/green-lantern-corps', 'Protetores de setores do universo, sediados em Oa.', 'cosmic'],
  ['teams', 'Desafiadores do Desconhecido', '/characters/challengers-of-the-unknown', 'Exploradores que investigam o que foge à compreensão comum.', 'science'],
  ['teams', 'Legião do Mal', links.weAreYesterday, 'Aliança de vilões que volta a ameaçar a Liga em We Are Yesterday.', 'city'],
  ['teams', 'Patrulha do Destino', '/characters/doom-patrol', 'Uma equipe de figuras improváveis envolvida com ameaças estranhas.', 'science', false],
  ['teams', 'Esquadrão Suicida', '/characters/suicide-squad', 'Força-Tarefa X, conhecida pelo recrutamento coercitivo de criminosos.', 'street', false],
  ['teams', 'Comando das Criaturas', '/characters/creature-commandos', 'Combatentes monstruosos com diferentes encarnações na DC.', 'magic', false],
  ['teams', 'Legião dos Super-Heróis', '/characters/legion-of-super-heroes', 'Equipe do futuro, ligada à inspiração deixada pelos heróis do presente.', 'cosmic', false],
  ['teams', 'Renegados', '/characters/batman', 'Equipe formada por Batman em sua história de atuação fora da Liga.', 'street', false],

  ['organizations', 'A.R.G.U.S.', '/characters/amanda-waller', 'Agência que opera na fronteira entre segurança pública e política metahumana.', 'street'],
  ['organizations', 'Corte das Corujas', '/characters/court-of-owls', 'Sociedade secreta enraizada no poder de Gotham.', 'street'],
  ['organizations', 'Liga dos Assassinos', '/characters/ras-al-ghul', 'Organização associada a Ra’s al Ghul e suas operações internacionais.', 'street'],
  ['organizations', 'Planeta Diário', '/characters/superman', 'A redação de Metropolis onde trabalha Clark Kent.', 'city'],
  ['organizations', 'LexCorp', '/characters/lex-luthor', 'Império empresarial associado a Lex Luthor e à tecnologia de Metropolis.', 'science'],
  ['organizations', 'Projeto Cadmus', links.publisher, 'Laboratório associado à clonagem e a experimentos do universo DC.', 'science'],
  ['organizations', 'S.T.A.R. Labs', '/characters/cyborg', 'Rede científica frequentemente ligada a investigações metahumanas.', 'science', false],
  ['organizations', 'Guardiões do Universo', '/characters/green-lantern-corps', 'Maltusianos associados à criação da Tropa dos Lanternas Verdes.', 'cosmic'],
  ['organizations', 'Intergangue', '/characters/darkseid', 'Rede criminosa historicamente ligada à tecnologia de Apokolips.', 'street', false],
  ['organizations', 'D.E.O.', '/characters/mister-terrific', 'Departamento de Operações Extranormais da DC.', 'science', false],

  ['species', 'Amazonas', '/characters/wonder-woman', 'Povo guerreiro de Themyscira.', 'magic'],
  ['species', 'Atlantes', '/characters/aquaman', 'Povo adaptado à vida submarina.', 'sea'],
  ['species', 'Kryptonianos', '/characters/superman', 'Povo de Krypton. Sob um sol amarelo, manifesta capacidades sobre-humanas.', 'cosmic'],
  ['species', 'Marcianos', '/characters/martian-manhunter', 'Povos de Marte associados a telepatia e metamorfose.', 'cosmic'],
  ['species', 'Novos Deuses', '/characters/new-gods', 'Povos de Apokolips e Nova Gênese ligados ao Quarto Mundo.', 'cosmic'],
  ['species', 'Tamaraneanos', '/characters/starfire', 'Povo de Tamaran, planeta de origem de Estelar.', 'cosmic'],
  ['species', 'Thanagarianos', '/characters/hawkman', 'Povo associado a Thanagar e ao Metal Enésimo.', 'cosmic'],
  ['species', 'Homo Magi', '/characters/zatanna', 'Linhagem humana com ligação especial com a magia.', 'magic'],
  ['species', 'Parademônios', links.ko, 'Tropas de Apokolips que chegam à Torre de Vigilância na fase de DC K.O.', 'cosmic'],
  ['species', 'Metahumanos', links.publisher, 'Termo usado para diferentes indivíduos com capacidades sobre-humanas. No RPG, o metagene define esta Origem.', 'science'],

  ['animals', 'Krypto', '/characters/krypto', 'O Supercão, companheiro da Família Superman.', 'cosmic'],
  ['animals', 'Ace, o Bat-Cão', '/characters/ace-the-bat-hound', 'Companheiro canino ligado à história de Batman.', 'street', false],
  ['animals', 'Streaky', '/characters/streaky', 'O Supergato, ligado à história de Supergirl.', 'cosmic', false],
  ['animals', 'Cometa', '/characters/comet-the-super-horse', 'O Supercavalo associado à era clássica de Supergirl.', 'cosmic', false],
  ['animals', 'Detective Chimp', '/characters/detective-chimp', 'Detetive símio que circula pelos casos sobrenaturais da DC.', 'magic'],
  ['animals', 'Gorila Grodd', '/characters/gorilla-grodd', 'Gorila telepata cuja versão atual está no centro de We Are Yesterday.', 'wild'],

  ['stories', 'Poder Absoluto', '/graphic-novels/absolute-power-2024/absolute-power', 'A campanha de Amanda Waller antecede a reabertura da Liga.', 'city'],
  ['stories', 'DC All In Special', links.allin, 'O ponto de partida editorial da fase atual do universo principal e do Universo Absolute.', 'cosmic'],
  ['stories', 'Into the Inferno', links.intoInferno, 'Primeiro encadernado da série de Mark Waid e Dan Mora.', 'city'],
  ['stories', 'We Are Yesterday', links.weAreYesterday, 'Grodd e a Legião do Mal ameaçam a Liga em uma crise através do tempo.', 'speed'],
  ['stories', 'DC K.O.', links.ko, 'A Liga precisa agir em meio ao torneio e a um ataque à Torre.', 'cosmic'],
  ['stories', 'Anistia para vilões', links.volume4, 'Depois de DC K.O., a possibilidade de acolher antigos inimigos divide a Liga.', 'city'],
  ['stories', 'A Noite Mais Densa', links.history, 'Crise ligada aos Lanternas Negros e ao espectro emocional.', 'cosmic', false],
  ['stories', 'Ponto de Ignição', links.history, 'Barry Allen altera a história ao mudar um evento de seu passado.', 'speed', false],
  ['stories', 'Crise Sombria nas Infinitas Terras', links.history, 'Crise recente da cronologia anterior à reformulação da Liga.', 'cosmic', false],
  ['stories', 'Planeta de Lázaro', links.history, 'Uma crise mágica que afeta diferentes personagens do universo principal.', 'magic', false],
  ['stories', 'Crise nas Infinitas Terras', links.history, 'A história que reorganizou o multiverso da DC em meados dos anos 1980.', 'cosmic', false],
  ['stories', 'Mal Eterno', links.history, 'Saga associada à chegada do Sindicato do Crime.', 'cosmic', false],

  ['items', 'Caixa Materna', '/characters/new-gods', 'Tecnologia dos Novos Deuses associada à comunicação e a Tubos de Explosão.', 'cosmic'],
  ['items', 'Kryptonita verde', '/characters/superman', 'Mineral capaz de debilitar kryptonianos sob condições conhecidas.', 'cosmic'],
  ['items', 'Metal Enésimo', '/characters/hawkman', 'Metal associado a Thanagar, aos Gaviões e à negação da gravidade.', 'cosmic'],
  ['items', 'Livro do Destino', links.publisher, 'Artefato tratado no livro básico de Justice League Unlimited RPG.', 'magic'],
  ['items', 'Orbe de Rá', links.publisher, 'Artefato ligado à alquimia e ao deus solar Rá.', 'magic', false],

  ['weapons', 'Batarangue', '/characters/batman', 'Ferramenta de arremesso do arsenal de Batman.', 'street'],
  ['weapons', 'Lança do Destino', links.publisher, 'Relíquia sobrenatural que aparece na lista de Artefatos do RPG.', 'magic', false],
  ['weapons', 'Espada Ceifadora de Almas', links.publisher, 'Relíquia listada no livro básico e associada a Katana.', 'magic', false],
  ['weapons', 'Cajado da Compreensão', links.weapons, 'Arma de Núbia que permite uma relação diferente com quem a enfrenta.', 'magic', false],
  ['weapons', 'Flechas especiais', '/characters/green-arrow', 'As flechas de função específica fazem parte do arsenal do Arqueiro Verde.', 'street'],

  ['vehicles', 'Batmóvel', '/characters/batman', 'Veículo de Batman com várias versões ao longo dos quadrinhos.', 'street'],
  ['vehicles', 'Batwing', '/characters/batman', 'Veículo aéreo associado ao arsenal de Batman.', 'street'],
  ['vehicles', 'Jato Invisível', '/characters/wonder-woman', 'Veículo historicamente associado à Mulher-Maravilha.', 'magic', false],
  ['vehicles', 'Esteira Cósmica', '/characters/the-flash', 'Dispositivo associado às viagens pelo tempo de velocistas.', 'speed', false],
  ['vehicles', 'Esfera do Tempo', '/characters/booster-gold', 'Tecnologia empregada em histórias de viagem no tempo.', 'speed', false],
  ['vehicles', 'Skull Ship de Brainiac', '/characters/brainiac', 'Nave em forma de crânio usada por Brainiac em diferentes versões.', 'cosmic', false],

  ['creators', 'Mark Waid', '/talent/mark-waid', 'Roteiro da fase atual de Justice League Unlimited e colaboração no RPG.', 'editorial'],
  ['creators', 'Dan Mora', '/talent/dan-mora', 'Artista de Justice League Unlimited, também responsável pela capa do livro básico do RPG.', 'editorial'],
  ['creators', 'Tamra Bonvillain', '/talent/tamra-bonvillain', 'Colorista da série Justice League Unlimited.', 'editorial'],
  ['creators', 'Nicole Maines', '/talent/nicole-maines', 'Roteirista do segmento de Dreamer na edição #25.', 'editorial'],
  ['creators', 'Fico Ossio', '/talent/fico-ossio', 'Artista do segmento de Dreamer na edição #25.', 'editorial'],
  ['creators', 'Matt Herms', '/talent/matt-herms', 'Colorista creditado em Justice League Unlimited #25.', 'editorial'],
  ['creators', 'Daniel Sampere', '/talent/daniel-sampere', 'Artista de DC All In Special e de capa variante de Justice League Unlimited #1.', 'editorial'],
  ['creators', 'Cian Tormey', '/talent/cian-tormey', 'Artista de The Question: All Along the Watchtower.', 'editorial'],
  ['creators', 'Alex Segura', '/talent/alex-segura', 'Roteirista de The Question: All Along the Watchtower.', 'editorial'],
  ['creators', 'Jim Lee', '/talent/jim-lee', 'Artista da prévia de Hush 2 em Justice League Unlimited #1.', 'editorial'],
  ['creators', 'Lucas Conti', links.publisher, 'Coautor e designer de Justice League Unlimited RPG.', 'editorial'],
  ['creators', 'Peterson Rodrigues', links.publisher, 'Coautor do RPG e designer principal do Sistema Entropia.', 'editorial'],
  ['creators', 'Cam Banks', links.publisher, 'Editor-chefe e colaborador de redação do RPG.', 'editorial'],
];

const people = [
  ['Superman', 'superman', 'Clark Kent / Kal-El. Um dos fundadores da Liga e referência para a fase atual.', 'cosmic'],
  ['Batman', 'batman', 'Bruce Wayne. O detetive de Gotham e um dos principais articuladores da Liga.', 'street'],
  ['Mulher-Maravilha', 'wonder-woman', 'Diana de Themyscira. Guerreira, diplomata e fundadora da Liga.', 'magic'],
  ['Questão (Renée Montoya)', 'renee-montoya', 'Investigadora à frente de um caso na Torre de Vigilância.', 'street'],
  ['Asa Noturna', 'nightwing', 'Dick Grayson. De Robin a protetor de Blüdhaven e líder dos Titãs.', 'street'],
  ['Supergirl', 'supergirl', 'Kara Zor-El. Kryptoniana que constrói seu próprio lugar na Terra.', 'cosmic'],
  ['Canário Negro', 'black-canary', 'Heroína ligada à Liga e às Aves de Rapina.', 'street'],
  ['Capitão Átomo', 'captain-atom', 'Herói associado à energia quântica e a operações de grande escala.', 'science'],
  ['Aquaman', 'aquaman', 'Arthur Curry. Defensor dos oceanos e figura central de Atlântida.', 'sea'],
  ['Mera', 'mera', 'Heroína de Xebel e aliada de Atlântida.', 'sea'],
  ['Flash', 'the-flash', 'Um manto compartilhado por velocistas de diferentes gerações.', 'speed'],
  ['Lanterna Verde', 'green-lantern', 'Manto de protetores da Terra que atuam no contexto da Tropa.', 'cosmic'],
  ['Senhor Incrível', 'mister-terrific', 'Michael Holt. Na fase de DC K.O., lidera um grupo escolhido para uma missão crítica.', 'science'],
  ['Caçador de Marte', 'martian-manhunter', 'J’onn J’onzz. Herói marciano conhecido pela telepatia e pela metamorfose.', 'cosmic'],
  ['Estelar', 'starfire', 'Koriand’r. Tamaraneana e integrante marcante dos Titãs.', 'cosmic'],
  ['Ciborgue', 'cyborg', 'Victor Stone. Uma ponte entre tecnologia, poderes e vida humana.', 'science'],
  ['Zatanna', 'zatanna', 'Ilusionista e feiticeira que atua em ameaças sobrenaturais.', 'magic'],
  ['Arqueiro Verde', 'green-arrow', 'Oliver Queen. Vigilante ligado a Star City.', 'street'],
  ['Shazam', 'shazam', 'Billy Batson. Herói associado à Rocha da Eternidade.', 'magic'],
  ['Gavião Negro', 'hawkman', 'Herói de um legado que atravessa vidas e mundos.', 'cosmic'],
  ['Vixen', 'vixen', 'Mari McCabe usa o Totem Tantu para manifestar habilidades animais.', 'wild'],
  ['Ravena', 'raven', 'Integrante dos Titãs com uma ligação sobrenatural com Trigon.', 'magic'],
  ['Átomo', 'atom', 'Manto de heróis cientistas, com Ray Palmer entre seus portadores.', 'science'],
  ['Tornado Vermelho', 'red-tornado', 'Androide e herói de longa história com a Liga.', 'science'],
  ['Besouro Azul', 'blue-beetle', 'Manto de vários heróis. Jaime Reyes está ligado a um Escaravelho alienígena.', 'science'],
  ['Dreamer', 'dreamer', 'Nia Nal. Sua precognição é central ao chamado da Liga em Justice League Unlimited #25.', 'magic', links.issue25],
  ['Gorila Grodd', 'gorilla-grodd', 'É uma das ameaças centrais de We Are Yesterday.', 'wild', links.weAreYesterday],
  ['Darkseid', 'darkseid', 'Governante de Apokolips. Sua trajetória recente deflagra consequências para a Liga.', 'cosmic'],
  ['Neron', 'neron', 'A ameaça infernal que a equipe de Senhor Incrível encara em DC K.O.', 'magic', links.ko],
  ['Amanda Waller', 'amanda-waller', 'Suas ações em Poder Absoluto ajudam a explicar a reorganização da Liga.', 'street'],
  ['Lex Luthor', 'lex-luthor', 'Magnata e cientista ambicioso de Metropolis.', 'science'],
  ['Brainiac', 'brainiac', 'Adversário de Superman associado à coleção de cidades e culturas.', 'cosmic'],
  ['Guy Gardner', 'guy-gardner', 'Lanterna Verde que lidera uma missão galáctica no volume Villain Amnesty.', 'cosmic', links.volume4],
  ['Mulher-Gavião', 'hawkgirl', 'Heroína ligada ao Metal Enésimo e à história de Thanagar.', 'cosmic'],
];
const extraArtifacts = artifactReference.map(([name, who, description]) => ['items', name, '/characters/' + who, description, 'magic']);

const curated = [
  ...lore.map(([category, name, url, text, theme, current = true, source = 'DC Comics']) => entry(category, name, url, text, current, { theme, source })),
  ...extraArtifacts.map(([category, name, url, text, theme]) => entry(category, name, url, text, true, { theme, source: 'Livro básico · Artefatos' })),
  ...people.map(([name, id, text, theme, url]) => entry('characters', name, url ?? '/characters/' + id, text, true, { theme, key: id, source: 'DC Comics' })),
  entry('issues', 'Justice League Unlimited #1', links.issue1, 'A reabertura da Liga e a nova Torre de Vigilância dão início à série.', true, { image: art.hero.image, source: 'DC Comics' }),
  entry('issues', 'Justice League Unlimited #25', links.issue25, 'Dreamer e as visões após DC K.O. entram no centro da trama.', true, { image: art.latest.image, source: 'DC Comics' }),
  entry('issues', 'Justice League Unlimited Vol. 4: Villain Amnesty', links.volume4, 'Encadernado lançado em 1º de dezembro de 2026.', true, { source: 'DC Comics' }),
  entry('issues', 'The Question: All Along the Watchtower', links.question, 'Renée Montoya investiga uma ameaça dentro da nova sede orbital.', true, { source: 'DC Comics' }),
  entry('characters', 'Arqueiro Verde (Connor Hawke)', dc + '/blog/2022/05/13/connor-hawke-and-the-green-arrow-legacy',
    'Filho de Oliver Queen e sucessor do manto do Arqueiro Verde.', true, { key: 'green-arrow-connor-hawke', theme: 'street', source: 'DC Comics',
      image: 'https://static.dc.com/sites/default/files/imce/2022/05-MAY/Hawke_7_6275d15493f449.42888108.jpg' }),
  entry('characters', 'Onda Aérea', dc + '/blog/2024/12/02/in-justice-league-unlimited-the-future-has-never-looked-so-bright',
    'Harold Jordan Levey usa tecnologia para se transformar em um sinal de rádio.', true, { key: 'air-wave', theme: 'science', source: 'DC Comics',
      image: 'https://static.dc.com/2024-11/20241202_DC_News_JLUnlimited3.jpg' }),
  entry('characters', 'Poderosa', dc + '/graphic-novels/power-girl-returns',
    'Karen Starr, a Kara Zor-L da Terra-2, atua sob o nome de Poderosa.', true, { key: 'power-girl', theme: 'cosmic', source: 'DC Comics',
      image: 'https://static.dc.com/2023-10/PWRGIRL_CE%20%28Cover%29.jpg' }),
];
const periodical = Array.from({ length: 23 }, (_, index) => index + 2).map((number) => {
  const path = 'justice-league-unlimited-' + (number <= 7 ? '' : '2024-') + number;
  const href = number === 9 ? links.issue9 : series + path;
  return entry('issues', 'Justice League Unlimited #' + number, href,
    'Edição da série iniciada em 2024, na fase de Mark Waid e Dan Mora.', true, { source: number === 9 ? 'DC Universe Infinite' : 'DC Comics' });
});
const collected = [
  ['Justice League Unlimited Vol. 1: Into the Inferno', links.intoInferno],
  ['Justice League Unlimited Vol. 2: The Omega Act', volumes + 'justice-league-unlimited-vol-2-the-omega-act'],
  ['Justice League Unlimited: DC K.O.', links.ko],
  ["Justice League Unlimited / World's Finest: We Are Yesterday", links.weAreYesterday],
].map(([name, url]) => entry('issues', name, url, 'Encadernado da fase atual.', true, { source: 'DC Comics' }));

const byUrl = new Map();
for (const item of [...directory, ...curated, ...periodical, ...collected]) {
  const previous = byUrl.get(item.id);
  byUrl.set(item.id, { ...previous, ...item, image: item.image ?? previous?.image ?? dcArtwork[item.id] });
}
export const dcEntries = [...byUrl.values()];
export const dcById = Object.fromEntries(dcEntries.map((item) => [item.id, item]));
export const randomWiki = (category) => links.fandom + (category === 'all' ? 'Special:Random' : 'Special:RandomInCategory/' + categoryById[category].wiki);

const contextArt = {
  'places:belle-reve': ['teams:esquadrao-suicida', 'Esquadrão Suicida, ligado à prisão de Belle Reve'],
  'places:vanguard-bay': ['vanguard', 'Capa da prévia ambientada em Vanguard Bay'],
  'places:oa': ['teams:tropa-dos-lanternas-verdes', 'Tropa dos Lanternas Verdes, sediada em Oa'],
  'organizations:guardioes-do-universo': ['teams:tropa-dos-lanternas-verdes', 'Tropa fundada pelos Guardiões'],
  'items:livro-do-destino': ['book', 'Livro básico, que descreve o artefato na p. 179'],
  'weapons:lanca-do-destino': ['book', 'Livro básico, que descreve a relíquia na p. 179'],
  'creators:cian-tormey': ['issues:the-question-all-along-the-watchtower', 'The Question: All Along the Watchtower, com arte de Cian Tormey'],
  'creators:alex-segura': ['issues:the-question-all-along-the-watchtower', 'The Question: All Along the Watchtower, com roteiro de Alex Segura'],
  'creators:jim-lee': ['lee', 'Capa variante de Jim Lee para a edição #1'],
  'creators:lucas-conti': ['book', 'Livro básico, coescrito por Lucas Conti'],
  'creators:peterson-rodrigues': ['book', 'Livro básico, coescrito por Peterson Rodrigues'],
  'creators:cam-banks': ['book', 'Livro básico, com edição-chefe de Cam Banks'],
  'issues:justice-league-unlimited-9': ['issues:justice-league-unlimited-world-s-finest-we-are-yesterday', 'Capa do encadernado que reúne esta edição'],
  'issues:justice-league-unlimited-16': ['issues:justice-league-unlimited-dc-k-o', 'Capa do encadernado que reúne esta edição'],
  'places:torre-de-vigilancia': ['hero', 'A Liga na fase da nova Torre de Vigilância'],
  'stories:we-are-yesterday': ['issues:justice-league-unlimited-world-s-finest-we-are-yesterday', 'Capa do arco'],
  'stories:anistia-para-viloes': ['issues:justice-league-unlimited-vol-4-villain-amnesty', 'Capa do encadernado'],
  'stories:dc-k-o': ['issues:justice-league-unlimited-dc-k-o', 'O arco da Liga durante DC K.O.'],
  'characters:neron': ['issues:justice-league-unlimited-dc-k-o', 'Arco em que a Liga enfrenta Neron'],
  'species:parademonios': ['issues:justice-league-unlimited-dc-k-o', 'Arco em que os Parademônios atacam a Torre'],
  'teams:legiao-do-mal': ['issues:justice-league-unlimited-world-s-finest-we-are-yesterday', 'Arco com a Legião do Mal'],
  'stories:into-the-inferno': ['issues:justice-league-unlimited-vol-1-into-the-inferno', 'Capa do arco'],
  'items:anel-do-lanterna-verde': ['characters:green-lantern', 'Um portador do anel'],
  'items:anel-do-coracao-estelar': ['characters:alan-scott', 'Portador do anel'],
  'items:laco-da-verdade': ['characters:wonder-woman', 'Portadora do Laço'],
  'items:braceletes-da-submissao': ['characters:wonder-woman', 'Portadora dos braceletes'],
  'items:tridente-de-poseidon': ['characters:aquaman', 'Um portador do Tridente'],
  'items:elmo-do-destino': ['characters:doctor-fate', 'Portador do elmo'],
  'items:totem-tantu': ['characters:vixen', 'Portadora do Totem'],
  'items:o-escaravelho': ['characters:blue-beetle', 'Herói ligado ao Escaravelho'],
  'weapons:batarangue': ['characters:batman', 'Herói que usa o Batarangue'],
  'weapons:flechas-especiais': ['characters:green-arrow', 'Herói que usa as flechas'],
  'creators:mark-waid': ['hero', 'Justice League Unlimited #1, com roteiro de Mark Waid'],
  'creators:dan-mora': ['hero', 'Arte de Dan Mora em Justice League Unlimited #1'],
  'creators:tamra-bonvillain': ['hero', 'Cores de Tamra Bonvillain em Justice League Unlimited #1'],
  'creators:nicole-maines': ['latest', 'Justice League Unlimited #25, com roteiro de Nicole Maines'],
  'creators:fico-ossio': ['latest', 'Justice League Unlimited #25, com arte de Fico Ossio'],
  'creators:matt-herms': ['latest', 'Justice League Unlimited #25, com cores de Matt Herms'],
  'creators:daniel-sampere': ['fichas', 'Capa variante de Daniel Sampere para a edição #1'],
};

const characterContext = {
  'places:smallville': ['superman', 'Clark Kent, criado em Smallville'],
  'places:themyscira': ['wonder-woman', 'Diana, de Themyscira'],
  'places:atlantida': ['aquaman', 'Aquaman, da Atlântida'],
  'places:apokolips': ['darkseid', 'Darkseid, soberano de Apokolips'],
  'places:gorila-city': ['gorilla-grodd', 'Gorila Grodd, de Gorilla City'],
  'places:fortaleza-da-solidao': ['superman', 'Superman, dono da Fortaleza'],
  'places:rocha-da-eternidade': ['shazam', 'Shazam, ligado à Rocha da Eternidade'],
  'places:krypton': ['superman', 'Superman, nascido em Krypton'],
  'places:zona-fantasma': ['general-zod', 'Zod, prisioneiro da Zona Fantasma'],
  'places:batcaverna': ['batman', 'Batman, que usa a Batcaverna como base'],
  'organizations:a-r-g-u-s': ['amanda-waller', 'Amanda Waller'],
  'places:nova-genese': ['mister-miracle', 'Senhor Milagre, filho do Pai Celestial de Nova Gênese'],
  'teams:renegados': ['batman', 'Batman, fundador dos Renegados'],
  'organizations:liga-dos-assassinos': ['ra-s-al-ghul', 'Ra’s al Ghul, líder da Liga'],
  'organizations:projeto-cadmus': ['superboy', 'Superboy, ligado aos experimentos do Projeto Cadmus'],
  'organizations:s-t-a-r-labs': ['cyborg', 'Ciborgue, filho do cientista Silas Stone'],
  'organizations:intergangue': ['darkseid', 'Darkseid, ligado à origem da tecnologia da Intergangue'],
  'species:metahumanos': ['black-canary', 'Canário Negro, exemplo de metahumana'],
  'animals:ace-o-bat-cao': ['batman', 'Batman, companheiro do Bat-Cão'],
  'animals:streaky': ['supergirl', 'Supergirl, companheira de Streaky'],
  'animals:cometa': ['supergirl', 'Supergirl, ligada às histórias do Supercavalo'],
  'items:caixa-materna': ['mister-miracle', 'Senhor Milagre, um usuário da tecnologia dos Novos Deuses'],
  'organizations:planeta-diario': ['lois-lane', 'Lois Lane, repórter do Planeta Diário'],
  'organizations:lexcorp': ['lex-luthor', 'Lex Luthor, fundador da LexCorp'],
  'species:amazonas': ['wonder-woman', 'Diana, uma amazona'],
  'species:atlantes': ['aquaman', 'Aquaman, de ascendência atlante'],
  'species:kryptonianos': ['superman', 'Superman, um kryptoniano'],
  'species:marcianos': ['martian-manhunter', 'Caçador de Marte, um marciano'],
  'species:tamaraneanos': ['starfire', 'Estelar, uma tamaraneana'],
  'species:thanagarianos': ['hawkman', 'Gavião Negro, ligado a Thanagar'],
  'species:homo-magi': ['zatanna', 'Zatanna, uma Homo Magi'],
  'animals:gorila-grodd': ['gorilla-grodd', 'Gorila Grodd'],
  'items:kryptonita-verde': ['superman', 'Superman, vulnerável à kryptonita'],
  'items:metal-enesimo': ['hawkman', 'Gavião Negro, que usa Metal Enésimo'],
  'items:cajado-cosmico': ['stargirl', 'Stargirl, portadora do Cajado'],
  'items:orbe-de-ra': ['metamorpho', 'Metamorfo, ligado ao Orbe de Rá'],
  'vehicles:batmovel': ['batman', 'Batman, piloto do Batmóvel'],
  'vehicles:batwing': ['batman', 'Batman, piloto da aeronave'],
  'vehicles:jato-invisivel': ['wonder-woman', 'Mulher-Maravilha, piloto do Jato Invisível'],
  'vehicles:esteira-cosmica': ['the-flash', 'Flash, que usa a Esteira Cósmica'],
  'vehicles:esfera-do-tempo': ['booster-gold', 'Gladiador Dourado, que viaja no tempo'],
  'vehicles:skull-ship-de-brainiac': ['brainiac', 'Brainiac, comandante da nave'],
};
for (const [key, [id, label]] of Object.entries(characterContext)) contextArt[key] = ['characters:' + id, label];

const publicationArt = {
  "animals:detective-chimp": {
    "src": "https://static.dc.com/dc/files/default_images/JLDARK_06_300-001_HD_5bfd90a8326416.78827777.jpg?w=640",
    "href": "https://www.dc.com/comics/justice-league-dark-2018/justice-league-dark-6",
    "label": "Justice League Dark #6, com Detective Chimp"
  },
  "organizations:d-e-o": {
    "src": "https://static.dc.com/dc/files/default_images/INFFRNT_02%2520%2528COVER%2529_60dcb160615213.22648504.jpg?w=640",
    "href": "https://www.dc.com/comics/infinite-frontier-2021/infinite-frontier-2",
    "label": "Infinite Frontier #2, com o D.E.O. de Diretor Bones"
  }
};

export function illustrationFor(item) {
  if (item.image) return { src: item.image, href: dcArtworkSources[item.id] ?? item.url, label: 'Arte da DC' };
  if (publicationArt[item.id]) return publicationArt[item.id];
  const context = contextArt[item.id] ?? (item.url === links.atlas ? ['random', 'Mapa das cidades da DC'] : undefined);
  if (!context) return null;
  const [key, label] = context;
  const image = art[key];
  const record = dcById[key];
  if (image) return { src: image.image, href: image.href, label };
  if (record?.image) return { src: record.image, href: dcArtworkSources[record.id] ?? record.url, label };
  return null;
}
