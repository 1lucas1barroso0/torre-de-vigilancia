import { originById, powerById, slug } from './entropy-data.mjs';
import { dcEntries } from './dc-data.mjs';
import { esc } from './ui.mjs';

export const jluSources = {
  book: { name: 'Livro Básico brasileiro', href: '/fontes#livro-basico' },
  vanguard: { name: 'Vanguard Bay · prévia', href: '/fontes#vanguard-bay' },
};

export const catalogAnchor = (group, id) => 'ficha-' + group + '-' + id;
export const ruleAnchor = (title) => 'regra-' + slug(title);
const master = (anchor) => '/manual?leitura=completa#' + encodeURIComponent(anchor);
export const catalogPath = (group, id) => '/manual#' + catalogAnchor(group, id);
export const rulePath = (title) => '/manual#' + ruleAnchor(title);
export const dcPath = (id) => '/random?referencia=' + encodeURIComponent(id) + '#referencia';
export const dcCreditPath = (id) => '/fontes?referencia=' + encodeURIComponent(id) + '#arte-da-referencia';
export const settingAnchor = (id) => 'cenario-' + slug(id);
const reference = (href, pages, source = 'book') => ({ href, pages, source });

export function manualLink(href, title = 'Consultar regra', className = 'inline-link') {
  return '<a class="' + esc(className) + '" href="' + esc(href) + '" target="_blank" rel="noopener"><span>' + esc(title) + '</span></a>';
}

export function sourceLabel(source, pages) {
  return jluSources[source].name + (pages ? ' · p. ' + pages : '');
}

export function sourceLink(source, pages) {
  return '<span class="rule-citation">' + sourceLabel(source, pages) + '</span>';
}

const atlas = {
  21: ['metropolis', 'gotham-city', 'nova-york'],
  22: ['blue-valley', 'coast-city', 'fawcett-city', 'ivy-town', 'keystone-city', 'central-city', 'opal-city', 'star-city', 'fortaleza-da-solidao'],
  23: ['themyscira', 'atlantida', 'oa', 'apokolips', 'nova-genese', 'belle-reve', 'gorila-city', 'rocha-da-eternidade'],
  27: ['torre-de-vigilancia'],
};
const teams = {
  27: ['liga-da-justica-sem-limites'],
  '27–28': ['aves-de-rapina'],
  28: ['demonios-do-mar', 'desafiadores-do-desconhecido', 'liga-da-justica-vermelha', 'liga-da-justica-da-china', 'titas', 'sociedade-da-justica-da-america'],
  29: ['tropa-dos-lanternas-verdes', 'sexteto-secreto'],
  30: ['legiao-do-mal'],
  31: ['esquadrao-suicida'],
};
const groupPages = (groups) => new Map(Object.entries(groups).flatMap(([page, ids]) => ids.map((id) => [id, page])));
const placePages = groupPages(atlas);
const teamPages = groupPages(teams);
const organizationPages = groupPages({ 30: ['corte-das-corujas', 'liga-dos-assassinos'], 31: ['a-r-g-u-s'] });
const storyPages = groupPages({ 24: ['a-noite-mais-densa', 'ponto-de-ignicao', 'novos-52'],
  '24–25': ['mal-eterno'], 25: ['metal', 'crise-sombria', 'crise-sombria-nas-infinitas-terras'],
  '25–26': ['planeta-de-lazaro'], 26: ['casa-de-brainiac', 'poder-absoluto', 'mundo-das-feras'] });

const names = {
  'big-barda': 'grande-barda', 'black-canary': 'canario-negro', 'black-lightning': 'raio-negro',
  'black-manta': 'arraia-negra', 'blue-beetle': 'besouro-azul', 'booster-gold': 'gladiador-dourado-e-skeets',
  'captain-atom': 'capitao-atomo', 'captain-cold': 'capitao-frio', 'ciborgue': 'cyborg', 'deathstroke': 'exterminador-slade-wilson',
  'dreamer': 'sonhadora', 'green-arrow': 'arqueiro-verde-oliver-queen', 'green-arrow-connor-hawke': 'arqueiro-verde-connor-hawke',
  'green-lantern': 'lanterna-verde-guy-gardner-hal-jordan-e-john-stewart',
  'guy-gardner': 'lanterna-verde-guy-gardner-hal-jordan-e-john-stewart',
  'hal-jordan': 'lanterna-verde-guy-gardner-hal-jordan-e-john-stewart',
  'john-stewart': 'lanterna-verde-guy-gardner-hal-jordan-e-john-stewart',
  'alan-scott': 'lanterna-verde-alan-scott', 'killer-croc': 'crocodilo', 'cheetah': 'mulher-leopardo',
  'hawkman': 'gaviao-negro', 'hawkgirl': 'moca-gaviao', 'joker': 'coringa', 'mary-bromfield': 'mary-marvel',
  'martian-manhunter': 'cacador-de-marte', 'mister-terrific': 'senhor-incrivel', 'nightwing': 'asa-noturna',
  'plastic-man': 'homem-borracha', 'power-girl': 'poderosa', 'red-hood': 'capuz-vermelho',
  'red-tornado': 'tornado-vermelho', 'renee-montoya': 'questao', 'the-question': 'questao',
  'shazam': 'capitao-marvel', 'static': 'super-choque', 'supergirl': 'supergirl-kara-zor-el',
  'swamp-thing': 'monstro-do-pantano', 'the-flash': 'flash', 'wonder-woman': 'mulher-maravilha',
  'zatanna': 'zatanna-zatara', 'air-wave': 'onda-aerea',
};

export function settingRule(item) {
  const id = item.id?.split(':').at(-1);
  const href = '/manual#' + settingAnchor(item.id ?? '');
  if (item.id === 'places:vanguard-bay') return reference(href, '5–33', 'vanguard');
  if (item.id === 'teams:aurora-dourada') return reference(href, '5–7', 'vanguard');
  const pages = Object.hasOwn(settingPages, item.category) && settingPages[item.category].get(id);
  return pages ? reference(href, pages) : null;
}

const settingPages = { places: placePages, teams: teamPages, organizations: organizationPages, stories: storyPages };
export const settingEntries = dcEntries.filter(settingRule);

export function dcRule(item, profiles = {}) {
  const id = item.id?.split(':').at(-1);
  const setting = settingRule(item);
  if (setting) return setting;
  if (item.category === 'items' || item.category === 'weapons') {
    const power = powerById[slug(item.name)];
    if (power?.group === 'Artefato') return reference(catalogPath('powers', power.id), power.page);
  }
  if (item.category === 'species') {
    const key = { amazonas: 'amazona', atlantes: 'atlante', kryptonianos: 'kryptoniano', marcianos: 'marciano',
      metahumanos: 'metahumano', thanagarianos: 'thanagariano', tamaraneanos: 'tamaraneano', 'novos-deuses': 'novo-deus' }[id];
    if (key) return reference(catalogPath('origins', key), originById[key].page);
  }
  if (item.category === 'characters') {
    const key = names[id] ?? names[slug(item.name)] ?? slug(item.name);
    if (Object.hasOwn(profiles, key)) return reference(master(profiles[key].id), profiles[key].pages);
  }
  return null;
}

export function rouletteRule(stage, item) {
  const key = { origin: 'origins', archetype: 'archetypes', power: 'powers' }[stage];
  if (key) return reference(catalogPath(key, item.key), item.page, item.sourceName.startsWith('Vanguard Bay') ? 'vanguard' : 'book');
  if (stage === 'job') return reference(rulePath('missão ' + item.key), item.page);
  if (stage === 'limit') return reference(item.origin ? catalogPath('origins', item.origin) + '-limitacao' : rulePath('limitação ' + item.key), item.page);
  return dcRule(item);
}
