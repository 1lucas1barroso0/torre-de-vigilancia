import { archetypeById, archetypes, originById, originElements, powerById, powers, slug, tiers } from './entropy-data.mjs';
import { dcById, dcEntries, links } from './dc-data.mjs';
import { blockedByOrigin, inOriginKit, newSheet, originBenefits, uid } from './entropy.mjs';
import { limitationExamples, missionTypes } from './rule-options.mjs';
import { weightedChoice } from './randomness.mjs';

export const stages = [
  { id: 'origin', name: 'Origem', icon: 'orbit', hint: 'De onde vêm as capacidades do personagem?' },
  { id: 'archetype', name: 'Arquétipo', icon: 'shield', hint: 'Que postura o herói adota diante do perigo?' },
  { id: 'power', name: 'Poder central', icon: 'zap', hint: 'Que capacidade define sua maneira de agir?' },
  { id: 'place', name: 'Base de atuação', icon: 'pin', hint: 'Onde essa história ganha raízes?' },
  { id: 'team', name: 'Equipe', icon: 'users', hint: 'Escolha uma equipe da DC como referência para a ficha.' },
  { id: 'job', name: 'Tipo de missão', icon: 'target', hint: 'Tipos de missão do livro básico, pp. 295–296.' },
  { id: 'limit', name: 'Limitação', icon: 'flag', hint: 'Em que situação seu poder ou seus princípios são postos à prova?' },
];
const stageIds = stages.map((item) => item.id);

export function nextRouletteStage(draft) {
  const index = stageIds.indexOf(draft.active);
  const ordered = [...stages.slice(index + 1), ...stages.slice(0, index + 1)];
  return ordered.find(({ id }) => !draft.picks[id]);
}

const teamIds = {
  liga: 'liga-da-justica-sem-limites', titans: 'titas', oa: 'tropa-dos-lanternas-verdes',
  rapina: 'aves-de-rapina', sociedade: 'sociedade-da-justica-da-america',
  desafiadores: 'desafiadores-do-desconhecido', 'teams:patrulha-do-destino': 'patrulha-do-destino',
  'teams:familia-shazam': 'familia-shazam', 'teams:renegados': 'renegados',
  'teams:comando-das-criaturas': 'comando-das-criaturas', 'teams:esquadrao-suicida': 'esquadrao-suicida',
};
const teams = Object.fromEntries(Object.entries(teamIds).map(([key, id]) => [key, dcById['teams:' + id]]));
teams.aurora = { name: 'Aurora Dourada', url: links.publisher, source: 'Vanguard Bay: A Cidade Dourada', theme: 'sea' };
const jobs = Object.fromEntries(missionTypes.map((item) => [item.id, item]));
const coreLimits = {
  kryptoniano: 'krypt', velocista: 'frio', marciano: 'fogo', 'novo-deus': 'radion',
  tamaraneano: 'sombra', 'meta-animal': 'estimulo',
};
const inherentNames = {
  krypt: 'Kryptonita verde, Sol Vermelho e privação de Sol Amarelo', frio: 'Vulnerabilidade a dano de frio',
  fogo: 'Pirofobia', radion: 'Vulnerabilidade a Rádion', sombra: 'Privação de ultravioleta',
  estimulo: 'Estímulos físicos súbitos e intensos',
};
const limits = Object.fromEntries(limitationExamples.map((example, i) => [slug(example.name), {
  ...example, page: i < 9 ? 196 : 197,
}]));
for (const [origin, id] of Object.entries(coreLimits)) {
  limits[id] = { name: inherentNames[id], page: originById[origin].page, inherent: true, origin };
}
const legacyTeams = Object.fromEntries(Object.entries(teamIds).map(([key, id]) => ['teams:' + id, key]));

const placeAliases = {
  torre: 'torre-de-vigilancia', gotham: 'gotham-city', metro: 'metropolis', central: 'central-city',
  keystone: 'keystone-city', harbor: 'amnesty-bay', atl: 'atlantida', them: 'themyscira',
  ivy: 'ivy-town', fawcett: 'fawcett-city', vanguard: 'vanguard-bay', coast: 'coast-city',
  blue: 'blue-valley', star: 'star-city', blud: 'bludhaven', gorila: 'gorila-city', oa: 'oa',
  gene: 'nova-genese', opal: 'opal-city',
};
const place = (key) => dcById['places:' + (Object.hasOwn(placeAliases, key) ? placeAliases[key] : key)];
const scenePlaces = dcEntries.filter((item) => item.category === 'places' && item.current);
const presentOption = (options, id) => Object.hasOwn(options, id) ? options[id] : undefined;
const stageOptions = {
  origin: (id) => presentOption(originById, id),
  archetype: (id) => presentOption(archetypeById, id),
  power: (id) => presentOption(powerById, id),
  place: (id) => place(id),
  team: (id) => presentOption(teams, id),
  job: (id) => presentOption(jobs, id),
  limit: (id) => presentOption(limits, id),
};

const places = [...new Set([...Object.keys(placeAliases), ...scenePlaces.map((entry) => {
  const key = entry.id.slice(7);
  return Object.keys(placeAliases).find((alias) => placeAliases[alias] === key) ?? key;
})])].filter(place);
const powerTheme = {
  aquamancia: 'sea', hidrocinese: 'sea', 'tridente-de-poseidon': 'sea',
  'forca-de-aceleracao': 'speed', 'ataque-supersonico': 'speed', 'manipulacao-cronal': 'speed',
  'empatia-animal': 'wild', 'mimetismo-animal': 'wild', 'o-verde': 'wild', 'presas-garras': 'wild',
  'anel-do-lanterna-verde': 'cosmic', 'anel-da-lanterna-violeta': 'cosmic', 'consciencia-cosmica': 'cosmic',
};
const originTheme = {
  atlante: 'sea', amazona: 'magic', 'homo-magi': 'magic', mitico: 'magic', humano: 'street',
  construto: 'science', clone: 'science', 'meta-animal': 'wild', velocista: 'speed',
  kryptoniano: 'cosmic', marciano: 'cosmic', 'novo-deus': 'cosmic', tamaraneano: 'cosmic', thanagariano: 'cosmic',
};
const archetypeTheme = {
  'anti-heroi': 'street', 'cavaleiro-das-trevas': 'street', detetive: 'street', genio: 'science',
  'avatar-escolhido': 'magic', 'emissario-da-paz': 'cosmic', viajante: 'cosmic', experimento: 'science',
  'campeao-do-amanha': 'city', novato: 'city', revolucionario: 'city',
};
export function normalizeDraft(raw = {}) {
  const oldPicks = raw.picks ?? {};
  const migrated = { ...oldPicks, team: Object.hasOwn(legacyTeams, oldPicks.team) ? legacyTeams[oldPicks.team] : oldPicks.team };
  const validStages = stageIds.filter((id) => stageKeys[id].includes(migrated[id]));
  return {
    tier: Object.hasOwn(tiers, raw.tier) ? raw.tier : 'D',
    expansion: raw.expansion === true,
    active: raw.active === 'drive' ? 'job' : stageIds.includes(raw.active) ? raw.active : 'origin',
    picks: Object.fromEntries(validStages.map((id) => [id, migrated[id]])),
    locks: validStages.filter((id) => Array.isArray(raw.locks) && raw.locks.includes(id)),
    ref: Object.hasOwn(dcById, raw.ref) ? raw.ref : '',
  };
}

const editorOnlyPowers = new Set(['treinamento-adicional', 'pedra-filosofal']);
const stageKeys = {
  origin: Object.keys(originById), archetype: archetypes.map(({ id }) => id),
  power: powers.map(({ id }) => id).filter((id) => !editorOnlyPowers.has(id)),
  place: places, team: Object.keys(teams), job: Object.keys(jobs), limit: Object.keys(limits),
};
const originSheets = Object.fromEntries(Object.keys(originById).map((origin) => [origin, newSheet({ origin })]));

function powerOriginSheet(origin, power) {
  const sheet = originSheets[origin];
  return origin === 'construto' && originElements.includes(power) ? { ...sheet, constructElement: power } : sheet;
}

function legal(draft, picks) {
  const { origin, archetype, power, place: base, team, limit } = picks;
  if (!draft.expansion && (archetypeById[archetype]?.source === 'Vanguard Bay' || base === 'vanguard' || team === 'aurora')) return false;
  const spec = powerById[power];
  if (editorOnlyPowers.has(power)) return false;
  if (origin && spec && blockedByOrigin(powerOriginSheet(origin, power), spec)) return false;
  if (!origin && power && limit) return Object.keys(originById).some((id) => legal(draft, { ...picks, origin: id }));
  if (origin && limit) {
    if (coreLimits[origin]) return limit === coreLimits[origin];
    if (limits[limit].inherent) return false;
    if (origin === 'mitico') return limits[limit].types.includes('Vulnerabilidade');
  }
  return true;
}

function fixedPicks(draft, stage, preserve = true) {
  const earlier = preserve && stage ? stageIds.slice(0, stageIds.indexOf(stage)) : [];
  return Object.fromEntries([...new Set([...draft.locks, ...earlier])]
    .filter((id) => id !== stage && draft.picks[id]).map((id) => [id, draft.picks[id]]));
}

function optionTheme(stage, key) {
  const power = powerById[key];
  switch (stage) {
    case 'origin': return originTheme[key];
    case 'archetype': return archetypeTheme[key];
    case 'power': return powerTheme[key] ?? ({ Magia: 'magic', Tecnologia: 'science', 'Treinamento Marcial': 'street' })[power?.group];
    case 'place': return place(key)?.theme;
    case 'team': return teams[key]?.theme;
    default: return undefined;
  }
}

const bookMission = { 'places:gotham-city': 'resgate', 'places:gorila-city': 'infiltracao' };
const teamBase = {
  liga: 'places:torre-de-vigilancia', oa: 'places:oa', aurora: 'places:vanguard-bay',
  rapina: 'places:gotham-city', 'teams:esquadrao-suicida': 'places:belle-reve',
};

function chanceWeight(draft, stage, value, fixed) {
  const theme = optionTheme(stage, value);
  const ref = dcById[draft.ref];
  const matches = theme ? Object.entries(fixed).filter(([id, key]) => optionTheme(id, key) === theme).length : 0;
  let weight = 1 + matches * 2 + (theme && theme === ref?.theme ? 2 : 0);
  if (stage === 'place' && place(value)?.id === ref?.id) weight += 4;
  if (stage === 'power' && fixed.origin) {
    if (inOriginKit(powerOriginSheet(fixed.origin, value), powerById[value])) weight += 4;
    if (originBenefits(originSheets[fixed.origin]).powers[value]) weight += 2;
  }
  if (stage === 'team' && teamBase[value] && teamBase[value] === place(fixed.place)?.id) weight += 4;
  // Book examples pair Gotham with Resgate and Gorila City with Infiltração (p. 296).
  if (stage === 'job' && bookMission[place(fixed.place)?.id] === value) weight += 4;
  if (stage === 'place' && fixed.job && bookMission[place(value)?.id] === fixed.job) weight += 4;
  if (stage === 'place' && teamBase[fixed.team] === place(value)?.id) weight += 4;
  if (stage === 'limit' && fixed.power) {
    const group = powerById[fixed.power]?.group;
    if ((group === 'Tecnologia' || group === 'Artefato') && ['bateria', 'fonte-de-energia'].includes(value)) weight += 3;
  }
  return weight;
}

export function available(draft, id, preserve = true) {
  const fixed = fixedPicks(draft, id, preserve);
  const keys = draft.locks.includes(id) && draft.picks[id] ? [draft.picks[id]] : stageKeys[id];
  return keys.filter((value) => legal(draft, { ...fixed, [id]: value }))
    .map((value) => {
      const option = stageOptions[id](value);
      let detail = '';
      if (id === 'power' && fixed.origin) {
        if (fixed.origin === 'clone') detail = option.group === 'Superpoder' ? 'Superpoder adicional do Clone' : 'Confira o kit da matriz';
        else if (fixed.origin === 'construto' && originElements.includes(value)) detail = 'Escolha elemental do Construto';
        else detail = inOriginKit(originSheets[fixed.origin], option) ? 'Do kit da Origem' : 'Fora do kit da Origem';
      }
      const canon = id === 'place' || id === 'team';
      const sourceName = option.source === 'Vanguard Bay' || value === 'aurora' || value === 'vanguard'
        ? 'Vanguard Bay: A Cidade Dourada' : canon ? 'DC Comics' : 'Livro básico';
      const sourceUrl = option.url || links.publisher;
      return { ...option, key: value, detail, sourceName, sourceUrl, weight: chanceWeight(draft, id, value, fixed) };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function draftOption(stage, id) {
  return stageOptions[stage]?.(id);
}

export function compatibleDraft(draft) {
  return legal(draft, draft.picks);
}

export function settle(draft, active, chosen, preserveExisting = Boolean(active)) {
  if (active && draft.locks.includes(active) && chosen !== draft.picks[active]) return null;
  const picks = fixedPicks(draft, active, preserveExisting);
  const working = { ...draft, picks };
  if (active) {
    const options = available(working, active, preserveExisting);
    const selected = chosen ? options.find((item) => item.key === chosen) : options.length && weightedChoice(options);
    if (!selected) return null;
    picks[active] = selected.key;
  }
  if (!legal(draft, picks)) return null;
  for (const id of stageIds) {
    if (picks[id]) continue;
    if (preserveExisting) {
      const old = draft.picks[id];
      if (old && legal(draft, { ...picks, [id]: old })) picks[id] = old;
    } else {
      const options = available(working, id);
      if (!options.length) return null;
      picks[id] = weightedChoice(options).key;
    }
  }
  return working;
}

export function currentConcept(draft) {
  if (!stageIds.every((id) => draft.picks[id]) || !compatibleDraft(draft)) return null;
  const power = powerById[draft.picks.power];
  const city = place(draft.picks.place);
  const team = teams[draft.picks.team];
  const job = jobs[draft.picks.job];
  const drawback = limits[draft.picks.limit];
  const origin = originById[draft.picks.origin];
  const archetype = archetypeById[draft.picks.archetype];
  return { power, city, team, job, drawback, origin, archetype };
}

export function conceptToSheet(draft) {
  const idea = currentConcept(draft);
  if (!idea) return null;
  const seed = {
    place: idea.city.name, team: idea.team.name,
    missionType: idea.job.id, tier: draft.tier,
    origin: idea.origin.id, archetype: idea.archetype.id, expansion: draft.expansion,
    limitName: idea.origin.limit ? '' : idea.drawback.name,
    limitType: idea.origin.limit ? '' : idea.origin.id === 'mitico' ? 'Vulnerabilidade' :
      idea.drawback.types.length === 1 ? idea.drawback.types[0] : '',
    powers: [{ id: uid(), key: idea.power.id, grade: 1 }],
    inspiration: [...new Set([draft.ref, idea.city.id, idea.team.id].filter(Boolean))],
  };
  if (seed.origin === 'clone') {
    if (idea.power.group === 'Superpoder') seed.cloneExtra = idea.power.id;
    else seed.cloneKit = [seed.powers[0].key];
  }
  if (seed.origin === 'construto' && originElements.includes(idea.power.id)) seed.constructElement = idea.power.id;
  if (idea.power.group === 'Artefato' && !inOriginKit(newSheet(seed), idea.power) && idea.power.id !== 'equipamento-unico') {
    seed.traits = [{ id: uid(), key: 'portador' }];
  }
  const sheet = newSheet(seed);
  const free = idea.power;
  if (inOriginKit(sheet, free) && !originBenefits(sheet).powers[free.id] && !['equipamento-unico', 'treinamento-adicional'].includes(free.id)) sheet.freePower = free.id;
  return sheet;
}
