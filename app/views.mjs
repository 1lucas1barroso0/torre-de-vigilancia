import { art, categories, categoryById, dcById, dcEntries, illustrationFor, links, randomWiki } from './dc-data.mjs';
import { available, currentConcept, draftOption, nextRouletteStage, stages } from './concept.mjs';
import { archetypeById, originById, tierOrder, tiers } from './entropy-data.mjs';
import { calculate, sheetIssues } from './entropy.mjs';
import { badge, button, esc, external, icon, link, options } from './ui.mjs';
import { dcRule, jluSources, manualLink, sourceLabel } from './jlu-reference.mjs';

const areas = [
  { name: 'DC Random', icon: 'shuffle', path: '/random', theme: 'blue', image: 'random', action: 'Sortear referências',
    body: 'Encontre personagens, lugares, relíquias e histórias nas fontes da DC.' },
  { name: 'DC Roletas', icon: 'wheel', path: '/roletas', theme: 'gold', image: 'roletas', action: 'Girar roletas',
    body: 'Sorteie opções do RPG e do universo DC para montar a ficha.' },
  { name: 'Fichas de Herói', icon: 'sheet', path: '/fichas', theme: 'mint', image: 'fichas', action: 'Abrir fichas',
    body: 'Crie e acompanhe seus heróis de Justice League Unlimited RPG.' },
];
const home = { name: 'Início', icon: 'home', path: '/' };

export function header(route) {
  return '<div class="top-inner"><a class="brand" href="/"><img src="/assets/jlu.png" width="79" height="29" alt=""><span><strong>Torre de Vigilância</strong><small>JUSTICE LEAGUE UNLIMITED RPG</small></span></a>' +
    '<nav class="top-nav" aria-label="Navegação principal">' +
    [home, ...areas].map((item) => '<a href="' + item.path + '"' + (route === item.path ? ' aria-current="page"' : '') + '>' + icon(item.icon) + '<span>' + item.name + '</span></a>').join('') +
    '</nav><a class="top-source" href="/manual" ' + (route === '/manual' ? 'aria-current="page"' : '') + '>' + icon('book') + '<span>Manual</span></a></div>';
}

export function footer() {
  return '<div class="footer-inner"><span>Projeto de fãs para Justice League Unlimited RPG.</span><a href="/fontes">Fontes e créditos das artes</a><span>DC Comics · D20 Culture</span></div>';
}

const cardArt = (key) => '<img src="' + art[key].image + '" alt="" loading="lazy" decoding="async">';
const crumb = (page) => '<nav aria-label="Localização" class="breadcrumb"><a href="/">Torre de Vigilância</a><span aria-hidden="true">/</span>' + esc(page) + '</nav>';
export function pageHeading(title, detail, glyph, theme = 'blue') {
  return crumb(title) + '<div class="page-heading theme-' + theme + '"><div class="page-glyph">' + icon(glyph) +
    '</div><div><h1>' + esc(title) + '</h1><p>' + esc(detail) + '</p></div></div>';
}

function toolkitCard(area) {
  return '<a class="tool-card theme-' + area.theme + '" href="' + area.path + '"><div class="tool-art">' + cardArt(area.image) + '</div>' +
    '<div class="tool-body"><div class="tool-icon">' + icon(area.icon) + '</div><h3>' + area.name + '</h3><p>' + area.body +
    '</p><span class="tool-action">' + area.action + icon('arrow') + '</span></div></a>';
}

function inlineSheet(sheet) {
  const stats = calculate(sheet);
  const facts = ['Tier ' + sheet.tier, originById[sheet.origin]?.name, archetypeById[sheet.archetype]?.name].filter(Boolean).join(' · ');
  return '<button type="button" class="sheet-mini" data-action="open-sheet" data-id="' + esc(sheet.id) + '"><span class="mini-icon">' +
    (sheet.portrait ? '<img src="' + esc(sheet.portrait) + '" alt="">' : icon('sheet')) + '</span><span><strong>' + esc(sheet.name || 'Herói sem nome') +
    '</strong><small>' + esc(facts) + '</small></span><span class="mini-state" title="Estado da ficha">' +
    (sheetIssues(sheet, stats).length ? 'Rascunho' : sheet.homebrew ? 'Homebrew' : 'Pronta') + '</span></button>';
}

export function homeView(workspace) {
  const recent = workspace.characters.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);
  return '<section class="hero"><img class="hero-image" src="' + art.hero.image + '" alt="" fetchpriority="high"><div class="hero-content">' +
    '<p class="eyebrow gold"><span></span> JUSTICE LEAGUE UNLIMITED RPG</p><h1>Torre de<br>Vigilância</h1>' +
    '<p class="hero-description">Explore o universo DC, crie seu herói e leve a ficha para a mesa.</p><div class="hero-actions">' +
    link('Criar ficha', '/fichas?novo=1', 'plus', 'btn primary') + link('Girar roletas', '/roletas', 'wheel', 'btn hero-secondary') +
    '</div></div>' + external(art.hero.href, art.hero.credit, 'hero-credit') + '</section>' +
    '<section class="home-toolkit" aria-labelledby="tools-heading"><div class="row-heading"><h2 id="tools-heading">Ferramentas da Liga</h2></div>' +
    '<div class="tool-grid">' + areas.map(toolkitCard).join('') + '</div></section>' +
    '<div class="home-columns"><section class="panel home-block"><div class="row-heading"><h2>Suas fichas</h2><a href="/fichas">Ver arquivo ' + icon('arrow') + '</a></div>' +
    (recent.length ? '<div class="mini-list">' + recent.map(inlineSheet).join('') + '</div>' :
      '<div class="small-empty"><span class="empty-icon">' + icon('sheet') + '</span><div><strong>Nenhuma ficha criada</strong><p>Comece em branco ou traga um conceito das roletas.</p></div></div>') +
    '</section><section class="panel home-block reading"><div class="row-heading"><h2>Na estante</h2><a href="/fontes">Ver fontes ' + icon('arrow') + '</a></div>' +
    '<div class="reading-row">' + cardArt('latest') + '<div><p class="eyebrow gold">WAID &amp; MORA</p><h3>Justice League Unlimited #25</h3><p>Dreamer entra no centro da trama após DC K.O.</p>' +
    external(links.issue25, 'Ficha da edição', 'inline-link') + '</div></div></section></div>';
}

export function randomPool(category, scope) {
  const eligible = dcEntries.filter((item) => (scope !== 'current' || item.current) && (category === 'all' || item.category === category));
  if (category !== 'all') return eligible;
  const unique = new Map();
  for (const item of eligible) {
    const key = item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (!unique.has(key)) unique.set(key, item);
  }
  return [...unique.values()];
}

function resultCard(item, workspace, category, canDraw, profiles) {
  if (!item) return '<div class="random-empty"><span class="empty-icon">' + icon('shuffle') + '</span><h2>Pronto para sortear</h2><p>O resultado aparece aqui com a fonte para você explorar.</p></div>';
  const ico = categoryById[item.category];
  const saved = workspace.bookmarks.includes(item.id);
  const illustration = illustrationFor(item);
  const rule = dcRule(item, profiles);
  const visual = illustration ? '<figure class="random-visual"><img src="' + esc(illustration.src) +
    '" alt="" decoding="async" referrerpolicy="no-referrer"><figcaption>' +
    external(illustration.href, illustration.label, 'inline-link') + '</figcaption></figure>' : '';
  return '<article class="random-result' + (illustration ? '' : ' no-art') +
    '" tabindex="-1" aria-labelledby="random-heading">' + visual + '<div class="random-copy">' +
    '<div class="badges">' + badge(ico?.label ?? 'DC Comics', 'blue') + (item.current ? badge('Fase atual', 'gold') : '') + '</div><h2 id="random-heading">' + esc(item.name) + '</h2>' +
    (item.text ? '<p>' + esc(item.text) + '</p>' : '') +
    (item.original ? '<p class="muted fine">' + esc(item.original) + '</p>' : '') +
    '<div class="button-row">' + external(item.url, item.source?.startsWith('Livro básico') ? 'Ver na DC' : item.source ?? 'Abrir fonte', 'btn primary') +
    (rule ? manualLink(rule.href, 'No JLURPG · ' + sourceLabel(rule.source, rule.pages), 'btn') : '') +
    button('Usar nas roletas', 'use-reference', 'wheel', 'btn', 'data-id="' + esc(item.id) + '"') +
    button(saved ? 'Salvo' : 'Salvar', 'bookmark', 'bookmark', 'btn', 'data-id="' + esc(item.id) + '" aria-pressed="' + saved + '"') +
    (canDraw ? button('Sortear novamente', 'draw', 'shuffle', 'btn') : '') + '</div>' +
    (category !== 'all' && category !== item.category ? '<p class="fine muted">Resultado recuperado do histórico.</p>' : '') + '</div></article>';
}

export function randomView(workspace, state, undoRecent = false, undoSaved = false, profiles) {
  const category = state.category;
  const scope = workspace.randomScope;
  const pool = randomPool(category, scope);
  const list = state.archive === 'saved' ? workspace.bookmarks : workspace.history;
  const rows = list.map((id) => dcById[id]).filter(Boolean);
  const groups = [...new Set(categories.map((item) => item.group))];
  return pageHeading('DC Random', 'Descubra uma referência e leve a ideia para a sua mesa.', 'shuffle') +
    '<div class="random-layout"><section class="panel random-controls"><div class="row-heading"><h2>O que sortear</h2></div>' +
    '<div class="segmented" aria-label="Recorte do catálogo">' +
    button('Fase atual', 'random-scope', null, scope === 'current' ? 'seg active' : 'seg', 'data-scope="current" aria-pressed="' + (scope === 'current') + '"') +
    button('Todo o catálogo', 'random-scope', null, scope === 'all' ? 'seg active' : 'seg', 'data-scope="all" aria-pressed="' + (scope === 'all') + '"') + '</div>' +
    '<div class="category-groups"><button class="category all ' + (category === 'all' ? 'active' : '') + '" type="button" data-action="category" data-id="all" aria-pressed="' + (category === 'all') +
    '">' + icon('shuffle') + '<span>Qualquer categoria</span></button>' + groups.map((group) => '<div class="category-group"><h3>' + group + '</h3>' +
      categories.filter((item) => item.group === group).map((item) => '<button type="button" class="category ' + (item.id === category ? 'active' : '') +
        '" data-action="category" data-id="' + item.id + '" aria-pressed="' + (item.id === category) + '">' + icon(item.icon) + '<span>' + item.label + '</span></button>').join('') + '</div>').join('') +
    '</div><div class="draw-bar">' + button('Sortear', 'draw', 'shuffle', 'btn primary', pool.length ? '' : 'disabled') +
    '<span>' + pool.length + (pool.length === 1 ? ' entrada' : ' entradas') + '</span></div>' +
    (!pool.length ? '<p class="fine muted">Veja todo o catálogo para ampliar este recorte.</p>' : '') +
    '<div class="wiki-link">' + external(randomWiki(category), 'Sortear na DC Database', 'inline-link') + '<p class="fine muted">Sorteio externo na enciclopédia de fãs.</p></div></section>' +
    '<div class="random-content"><section class="panel random-output">' + resultCard(dcById[state.result], workspace, category, pool.length > 0, profiles) +
    (state.result ? '<div class="button-row">' + button('Limpar resultado', 'clear-random-result', 'x', 'btn compact') + '</div>' : '') + '</section>' +
    '<section class="panel random-history"><div class="row-heading"><h2>Arquivo de sorteios</h2></div><div class="segmented" aria-label="Arquivo de sorteios">' +
    button('Recentes', 'random-archive', 'history', state.archive === 'recent' ? 'seg active' : 'seg', 'data-id="recent" aria-pressed="' + (state.archive === 'recent') + '"') +
    button('Salvos', 'random-archive', 'bookmark', state.archive === 'saved' ? 'seg active' : 'seg', 'data-id="saved" aria-pressed="' + (state.archive === 'saved') + '"') + '</div>' +
    (rows.length ? '<div class="history-list" role="region" aria-label="' + (state.archive === 'saved' ? 'Referências salvas' : 'Sorteios recentes') + '">' + rows.map((item) =>
      '<div class="history-item">' + button(item.name, 'random-show', categoryById[item.category]?.icon, 'history-entry', 'data-id="' + esc(item.id) + '"') +
      button('Remover ' + item.name, 'remove-random-entry', 'x', 'icon-btn icon-only', 'data-id="' + esc(item.id) +
        '" aria-label="' + esc('Remover ' + item.name) + '"') + '</div>').join('') + '</div>' :
      '<p class="muted empty-line">' + (state.archive === 'saved' ? 'Suas referências salvas aparecem aqui.' : 'O histórico aparece após o primeiro sorteio.') + '</p>') +
    '<div class="button-row">' +
    (rows.length ? button(state.archive === 'saved' ? 'Limpar referências salvas' : 'Limpar sorteios recentes', 'clear-random-archive', 'trash', 'btn compact') : '') +
    ((state.archive === 'saved' ? undoSaved : undoRecent) ? button('Desfazer alteração do arquivo', 'undo', 'history', 'btn compact',
      'data-scope="' + (state.archive === 'saved' ? 'bookmarks' : 'history') + '"') : '') + '</div></section></div></div>';
}

export function roletasView(draft, undo = false) {
  const stage = stages.find((item) => item.id === draft.active);
  const choices = available(draft, stage.id);
  const idea = currentConcept(draft);
  const ref = dcById[draft.ref];
  const selected = choices.find((item) => item.key === draft.picks[stage.id]);
  const locked = draft.locks.includes(stage.id);
  const only = choices.length === 1 ? choices[0] : null;
  const filled = Object.keys(draft.picks).length;
  const next = nextRouletteStage(draft);
  const canSpinAll = draft.locks.length < stages.length;
  return pageHeading('DC Roletas', 'Gire uma roleta, escolha pela lista ou use Girar personagem para preencher as sete etapas de uma vez. O giro completo preserva as escolhas fixadas.', 'wheel', 'gold') +
    '<div class="roleta-toolbar panel"><label class="field tier-select">Tier<select data-draft="tier">' +
    options(tierOrder.map((id) => ({ id, name: id + ' · ' + tiers[id].name })), draft.tier) + '</select></label>' +
    '<label class="checkbox"><input type="checkbox" data-draft="expansion"' + (draft.expansion ? ' checked' : '') + '> Incluir prévia de Vanguard Bay</label>' +
    '<div class="roleta-toolbar-end">' + button('Girar personagem', 'spin-all', 'shuffle', 'btn primary gold-btn', canSpinAll ? '' : 'disabled') + '</div></div>' +
    (ref ? '<div class="reference-strip">' + icon('bookmark') + '<p><strong>Inspiração</strong> ' + esc(ref.name) + '</p>' +
      external(ref.url, 'Ver fonte', 'inline-link') + button('Remover', 'clear-reference', 'x', 'btn subtle compact') + '</div>' : '') +
    '<div class="roleta-layout"><section class="panel wheel-panel"><div class="row-heading"><div><h2 id="wheel-heading" tabindex="-1">' + stage.name + '</h2></div>' +
    button('Ver opções (' + choices.length + ')', 'wheel-options', 'settings', 'btn compact', choices.length ? '' : 'disabled') + '</div><p class="muted">' + stage.hint + '</p>' +
    '<div class="wheel-wrap"><div class="wheel-pointer" aria-hidden="true"></div><canvas width="790" height="790" id="wheel" aria-hidden="true"></canvas>' +
    '<button type="button" class="wheel-center" data-action="spin-one"' + (locked || !choices.length ? ' disabled' : '') + '>' +
    icon('wheel') + (locked ? 'Fixada' : only ? 'Aplicar' : 'Girar') + '</button></div><div class="wheel-result"><div aria-live="polite">' +
    (selected ? '<span>Resultado</span><strong>' + esc(selected.name) + '</strong>' : choices.length ?
      (only ? '<strong>' + esc(only.name) + '</strong>' : '<p class="muted">Gire ou escolha uma opção da lista.</p>') :
      '<p class="muted">Mude uma escolha anterior ou desafixe uma roleta para abrir novas combinações.</p>') +
    (only && !locked ? '<p class="fine muted">Única opção · 100%</p>' : '') +
    '</div><p id="wheel-label-note" class="fine muted" hidden>Veja os nomes e as chances em Ver opções.</p>' +
    (selected && next ? button('Continuar para ' + next.name, 'next-stage', null, 'btn compact') : '') + '</div></section>' +
    '<section class="panel concept-panel"><div class="row-heading"><h2>Seu personagem</h2><p class="fine muted" aria-live="polite">' +
    filled + ' de ' + stages.length + ' escolhas</p></div><div class="stage-list">' +
    stages.map((item) => {
      const fixed = draft.locks.includes(item.id);
      const value = draftOption(item.id, draft.picks[item.id])?.name;
      return '<div class="stage-row ' + (draft.active === item.id ? 'active' : '') + '"><button class="stage-select" type="button" data-action="stage" data-id="' + item.id +
        '" aria-pressed="' + (draft.active === item.id) + '">' +
        icon(item.icon) + '<span><span>' + item.name + '</span><strong>' + esc(value ?? 'A sortear') + '</strong></span></button>' +
        '<button type="button" class="icon-btn ' + (fixed ? 'fixed' : '') + '" title="' + (fixed ? 'Desafixar ' : 'Fixar ') + item.name +
        '" aria-label="' + (fixed ? 'Desafixar ' : 'Fixar ') + item.name + '" aria-pressed="' + fixed + '" data-action="lock" data-id="' + item.id + '"' +
        (value ? '' : ' disabled') + '>' + icon(fixed ? 'lock' : 'unlock') + '</button>' +
        (value ? button('Limpar ' + item.name, 'clear-stage', 'x', 'icon-btn icon-only',
          'data-id="' + item.id + '" aria-label="' + esc('Limpar ' + item.name) + '"') : '') + '</div>';
    }).join('') + '</div>' +
    (idea ? '<p class="concept-handoff fine muted">As escolhas passam para um rascunho editável. A ficha indica o que falta para jogar.</p>' : '') +
    '<div class="button-row">' + button('Levar para ficha', 'concept-sheet', 'sheet', 'btn primary', idea ? '' : 'disabled') +
    (filled ? button('Limpar escolhas', 'reset-concept', 'x', 'btn subtle') : '') +
    (undo ? button('Desfazer alteração das roletas', 'undo', 'history', 'btn subtle', 'data-scope="draft"') : '') + '</div></section></div>';
}

const sourceCard = (name, description, url, label = 'Abrir fonte') => '<article class="source-card panel"><h3>' + esc(name) +
  '</h3><p>' + esc(description) + '</p>' + external(url, label, 'inline-link') + '</article>';
export function sourcesView() {
  return pageHeading('Fontes e créditos', 'Referências para o universo, as regras e as artes usadas no projeto.', 'book') +
    '<section class="source-section"><div class="row-heading"><h2>Justice League Unlimited RPG</h2></div><div class="source-grid">' +
    sourceCard('Livro Básico brasileiro', 'Referência principal da Torre. O Manual Mestre reúne o mapa de capítulos, os catálogos e o índice de fichas publicadas com as páginas desta edição.', jluSources.book.url, 'Abrir Livro Básico') +
    sourceCard('Vanguard Bay: A Cidade Dourada', 'Prévia oficial com cenário, Arquétipo Experimento, Traços e regras de Reputação e Manchetes. Para Meta-Animal, a ficha usa a versão do Livro Básico.', jluSources.vanguard.url, 'Abrir prévia de Vanguard Bay') +
    sourceCard('Materiais de lançamento', 'A campanha internacional reúne atualizações da editora. O Quickplay de agosto, Linhas de Defesa e A Czarnian and a Half servem como referência histórica e de aventura.', links.gamefound, 'Atualizações da campanha') +
    sourceCard('Quickplay e ficha da editora', 'Material introdutório gratuito. Os exemplos de ficha do livro básico orientam os campos e a validação desta ferramenta.', links.quickplay, 'DriveThruRPG') +
    sourceCard('Índice por capítulo', 'Localize o conteúdo de cada capítulo, inclusive fichas de Legado, Ameaças, Galeria de Vilões e a aventura Desastre em Dose Dupla.', '/manual?leitura=completa#mapa-do-livro', 'Abrir mapa do livro') +
    sourceCard('Materiais anunciados pela D20 Culture', 'Acompanhe as entregas da editora, incluindo materiais com fichas adicionais. A página do projeto descreve o escopo de cada publicação.', links.gamefound + '/updates', 'Ver comunicados da editora') +
    '</div></section><section class="source-section"><div class="row-heading"><h2>Universo DC</h2></div><div class="source-grid">' +
    sourceCard('Mark Waid e Dan Mora', 'A série iniciada em 2024, depois de Poder Absoluto e DC All In, orienta os sorteios. As edições mais recentes podem inspirar a mesa no ponto da cronologia escolhido pelo Editor.', links.issue1, 'Justice League Unlimited #1') +
    sourceCard('Justice League Unlimited #25', 'Edição de 25 de novembro de 2026. Inclui a história de Dreamer por Nicole Maines, Fico Ossio e Matt Herms.', links.issue25, 'Ver edição') +
    sourceCard('Villain Amnesty', 'O volume 4 saiu em 1º de dezembro de 2026 e acompanha o debate da Liga sobre a anistia após DC K.O.', links.volume4, 'Ver encadernado') +
    sourceCard('Diretório e cronologia', 'Os perfis, equipes e Terras da DC estão presentes no catálogo completo. Cada resultado aponta para a publicação ou diretório consultado.', links.directory, 'Diretório da DC') +
    sourceCard('História do Universo DC', 'A cronologia oficial conecta a fase atual a outros períodos do universo principal.', links.history, 'Linha do tempo da DC') +
    sourceCard('DC Database', 'Referência comunitária para um sorteio externo no acervo amplo, incluindo outras publicações e continuidades.', links.fandom + 'DC_Comics_Database', 'DC Database') +
    '</div></section><section class="source-section"><div class="row-heading"><h2>Artes</h2></div><div class="source-grid art-grid">' +
    '<article class="panel art-credit logo-credit"><img src="/assets/jlu.png" alt="Justice League Unlimited"><div><strong>Marca de Justice League Unlimited</strong>' +
      external(links.publisher, 'Capa do livro básico · DC e D20 Culture', 'inline-link') + '</div></article>' +
    Object.entries(art).map(([key, value]) => '<article class="panel art-credit">' + cardArt(key) + '<div><strong>' + esc(value.credit) +
      '</strong>' + external(value.href, 'Publicação de origem', 'inline-link') + '</div></article>').join('') +
    '</div></section>';
}

export { inlineSheet };
