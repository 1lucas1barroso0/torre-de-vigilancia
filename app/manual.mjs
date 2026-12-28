import { rosterView } from './editor-roster.mjs';
import { tableConsult } from './table-consult.mjs';
import { crisisTable } from './crisis.mjs';
import { archetypes, attributes, conditions, equipment, knowledge, limitationTypes, origins, powers, tiers, traits } from './entropy-data.mjs';
import { equipmentRules, knowledgeRules, powerEffects, traitRules } from './manual-catalog.mjs';
import { powerFacts } from './manual-power-facts.mjs';
import { manualRules } from './manual-rules.mjs';
import { damageTypes, limitationExamples, missionTypes, reachOptions, referenceForPower, statuses } from './rule-options.mjs';
import { button, esc, link } from './ui.mjs';
import { editorView } from './editor-view.mjs';
import { catalogAnchor, dcPath, jluSources, ruleAnchor, rulePath, settingAnchor, settingEntries, settingRule, sourceLink } from './jlu-reference.mjs';

const chapter = (id, title, page, body) => '<section id="' + id + '" class="panel manual-chapter"><h2>' + title +
  '</h2>' + body + '<p class="manual-page">Livro básico · ' + page + '</p></section>';
const sub = (title, text) => '<h3>' + title + '</h3><p>' + text + '</p>';
const list = (items, ordered = false) => '<' + (ordered ? 'ol' : 'ul') + '>' + items.map((item) => '<li>' + item + '</li>').join('') + '</' + (ordered ? 'ol' : 'ul') + '>';

const playing = chapter('jogar', 'Como jogar', 'pp. 33–44, 209–229', [
  sub('Quando rolar', 'Diga o que seu herói faz e como pretende conseguir. O Editor decide se há risco ou incerteza. Para um Teste, role 1d20, some o Atributo indicado e os bônus aplicáveis. Se igualar ou superar a dificuldade que o Editor definiu (a Tensão), você consegue. Em Testes Opostos, compare os resultados dos dois lados.'),
  sub('Exemplo', 'Você tenta desarmar um painel durante uma evacuação. O Editor pede Mente contra Tensão 15. Seu bônus é +3 e o dado cai em 12. Com 15, você desarma o painel.'),
  sub('Vantagem e Desvantagem', 'Role 2d20 e fique com o maior na Vantagem ou o menor na Desvantagem. Cada Vantagem cancela uma Desvantagem. Se empatar, role só 1d20. Depois da primeira Vantagem que sobrar, some +2 por Vantagem extra. Para cada Desvantagem extra, aplique −2. Por exemplo, com duas Vantagens e uma Desvantagem, sobra uma Vantagem. Role 2d20 e use o maior. Quando uma regra se aplicar ao Dano, use o dado de Dano pertinente.'),
  sub('Página Dupla', 'Um Teste bem-sucedido com 20 natural (20 no dado, antes dos bônus) ou que supere a Tensão por pelo menos 10 gera um sucesso crítico. Num ataque, role os dados de Dano duas vezes e some os resultados.'),
  sub('Pontos de Roteiro', 'Gaste-os para mudar a situação na ficção. Por exemplo, Queridinho do Roteiro pode transformar uma falha em sucesso, e Introduzir um Fato acrescenta um detalhe plausível à Cena. <a href="#testes">Consulte as Reviravoltas</a>.'),
  sub('Combate', 'Organize a Iniciativa. Cada personagem tem um Turno na Rodada e normalmente começa seu Turno com 3 Ações. Você pode combinar movimento, ataques, Poderes e apoio. Um ataque soma Precisão e Bônus de Ataque ao resultado do dado e compara com a Defesa.'),
  list(['<b>Padrão, 1 Ação.</b> Faça o Teste de Ataque normal.',
    '<b>Concentrado, 2 Ações.</b> Faça o Teste com Vantagem.',
    '<b>Total, 3 Ações.</b> Use 20 como resultado do d20 e some os modificadores. Se empatar com a Defesa, acerta. Para conseguir uma Página Dupla com o Ataque Total, seu resultado precisa passar da Defesa (p. 219).',
    '<b>Ataques múltiplos.</b> O segundo ataque do Turno recebe −5. O terceiro recebe −10. Habilidades específicas podem alterar esses valores.']),
  sub('Dano e Condições', 'Se você recebe 7 de Dano e tem 2 de Redução de Dano (RD), perde 5 de Determinação (DET). Para ignorar todo o Dano de um ataque, você pode marcar a próxima Condição (p. 216). Cansado, Ferido e K.O. formam a trilha básica. Registre Status separadamente.'),
  sub('Recuperar-se', 'Você pode usar de 1 a 3 Ações uma vez por Cena. Role um Dado de Dano do Tier por Ação gasta e recupere o total até seu máximo de Determinação. Cada Ação de Recuperar-se conta para ataques múltiplos. Se usar 2 Ações para recuperar 2d6, seu próximo ataque já parte de −10.'),
  sub('Resgate e Interlúdio', 'Num resgate, diga quem precisa de ajuda e descreva a ação que pode salvá-lo. O Editor define o Atributo e a Tensão. No Interlúdio, trate feridas, procure aliados ou dê atenção à vida civil. A duração e a atividade mudam o que se recupera.'),
].join(''));

const editing = chapter('narrar', 'Como narrar', 'pp. 33–44, 209–229, 275–325', [
  sub('Prepare uma Edição', 'Combine o Tier, a versão do universo DC e o tipo de missão. Dê ao grupo um chamado concreto, uma ameaça capaz de agir e algo que importe aos heróis. Prepare situações que possam mudar conforme as decisões da equipe.'),
  list(['<b>Abra com um problema visível.</b> Em Metrópolis, um trem para sobre uma ponte enquanto o rio sobe.',
    '<b>Deixe a equipe escolher.</b> Alguém pode evacuar os passageiros, sustentar a ponte ou investigar a falha que parou o trem.',
    '<b>Mostre as consequências.</b> Resolva o risco imediato, mostre quem foi ajudado e deixe a causa do incidente render outra Cena se fizer sentido.'], true),
  sub('Escolha a Tensão', 'Use a tabela do Tier nas pp. 210–211 e considere escala, pressa, oposição e preparo. Peça um Teste quando o resultado puder mudar a Cena. Conte aos jogadores o que está em risco. Em caso de falha, mostre o que piora ou o que ainda precisa ser feito.'),
  sub('Divida o espaço em zonas', 'Descreva as áreas que importam e o que divide uma da outra. Indique quem está Adjacente, Próximo, Afastado ou Distante. Mude a descrição quando uma zona alagar, pegar fogo ou perder cobertura.'),
  sub('Use o Relógio do Juízo Final', 'Em uma crise com várias etapas, nomeie a consequência que o grupo quer evitar. O livro sugere 2, 4, 6 ou 8 segmentos de acordo com a complexidade. Na ponte, “o vagão cai” pode ser um relógio de 4 segmentos. Mostre o avanço com sinais que os heróis possam perceber.'),
  sub('Dê função às Ameaças', 'Um Capanga pressiona o grupo de um jeito diferente de um Chefão, um Grupo ou uma Catástrofe. Use os Arquétipos de Ameaça e o Tier para escolher valores. Defina o objetivo da Ameaça e quando ela recua, muda de alvo ou pede ajuda.'),
  sub('Pontos de Edição', 'O Editor ganha Pontos de Edição com os gastos de Pontos de Roteiro dos Heróis. O total que pode acumular é igual ao número de jogadores. Se os Heróis ativarem uma crise com o gasto de Pontos de Roteiro, use o <a href="#dado-de-crise">Dado de Crise</a>.'),
  sub('Feche a missão', 'Compare o resultado com o objetivo declarado, dê espaço às consequências e decida se cabe um Interlúdio. Registre o que mudou, os PAX concedidos e os ganchos para outra Edição.'),
].join(''));

export function crisisResult(rolls) {
  if (!rolls.length) return '';
  return '<ol class="crisis-outcomes" aria-label="Resultados do d20">' + rolls.map((face) => {
    const [name, effect] = crisisTable[face - 1];
    return '<li class="crisis-outcome"><span class="crisis-face">' + face + '</span><div><strong>' +
      esc(name) + '</strong><p>' + esc(effect) + '</p></div></li>';
  }).join('') + '</ol>';
}

function crisisView(rolls, edition, undo) {
  const latest = edition.log.find((item) => item.edition === edition.edition);
  return chapter('dado-de-crise', 'Dado de Crise', 'pp. 43–44 e 287', [
    '<div data-manual-record="Dado de Crise"><p>No fim de uma Cena em que houve gasto de Pontos de Roteiro, role 1d6. Se sair um valor igual ou menor que o total de Pontos de Roteiro gastos na Edição, role o Dado de Crise.</p>' +
    '<p>Depois que a crise é ativada, novos Pontos de Roteiro só podem ser usados na próxima Edição. Zere a contagem no início dela.</p></div>',
    '<div class="context-rules">' + sourceLink('book', '43–44 e 287') + '</div>',
    '<h3>Checagem de fim de Cena</h3><p>Edição ' + edition.edition + ' · ' + edition.total + (edition.total===1?' ponto gasto que conta para a Crise.':' pontos gastos que contam para a Crise.') + '</p>' +
    (edition.locked ? '<p><strong>Crise ativa.</strong> O uso de Pontos de Roteiro fica suspenso até a próxima Edição.</p>' : '') +
    (edition.locked?'':edition.pending ? '<p>Já incluímos '+edition.pending+(edition.pending===1?' ponto':' pontos')+' das fichas. Informe só os gastos que faltam. Se já estiver tudo contado, toque em Checar Crise.</p>' :
      '<p>Informe quantos Pontos de Roteiro contam para a Crise nesta Cena. Se ninguém gastou pontos que contam, pule a checagem.</p>') +
    '<div class="crisis-controls"><label class="field">' +
    (edition.pending ? 'Pontos adicionais desta Cena' : 'Pontos elegíveis gastos nesta Cena') +
    '<input type="number" id="crisis-spent" min="0" max="999" step="1" inputmode="numeric"' +
    (edition.locked ? ' disabled' : '') + '></label>' +
    button('Checar Crise', 'check-crisis', 'shuffle', 'btn primary', edition.pending && !edition.locked ? '' : 'disabled') +
    button('Iniciar próxima Edição', 'next-crisis-edition', 'history', 'btn') + '</div>' +
    '<div class="button-row">' +
    button('Editar contagem e Crise', 'edit-crisis', 'settings', 'btn') +
    (edition.total || edition.pending || edition.locked ? button('Reiniciar Edição atual', 'reset-crisis', 'history', 'btn') : '') +
    (undo ? button('Desfazer alteração da Crise', 'undo', 'history', 'btn', 'data-scope="crisisEdition"') : '') + '</div>' +
    '<div role="status" aria-atomic="true">' + (latest ?
      '<p>d6: ' + latest.d6 + ' · ' + (latest.rolls.length ? 'Crise ativada.' : 'Sem Crise.') + '</p>' + crisisResult(latest.rolls) : '') + '</div>' +
    (edition.log.length ? '<details class="crisis-table" data-disclosure="crisis-history"><summary>Histórico de checagens</summary><ol>' +
      edition.log.map(({ edition: number, total, d6, rolls: faces }, index) => '<li>Edição ' + number + ' · ' + total +
        (total===1?' ponto acumulado':' pontos acumulados')+' · d6: ' + d6 + (faces.length ? ' · ' + esc(faces.map((face) => crisisTable[face - 1][0]).join(' · ')) : ' · Sem Crise') +
        ' ' + button('Excluir registro', 'remove-crisis-log', 'x', 'btn subtle compact', 'data-index="' + index + '"') +
        '</li>').join('') + '</ol>' + button('Limpar histórico da Crise', 'clear-crisis-log', 'trash', 'btn') +
      '<p class="fine muted">Apagar registros preserva a contagem e o estado atuais da Crise.</p></details>' : '') +
    '<h3>Rolagem direta</h3>',
    '<div class="crisis-controls">' + button('Rolar Dado de Crise', 'roll-crisis', 'shuffle', 'btn primary') +
      '<span class="fine muted">d20 · 5% por face</span>' +
      button('Limpar rolagem direta', 'clear-direct-crisis', 'x', 'btn', rolls.length ? '' : 'hidden') + '</div>',
    '<div id="crisis-result" role="status" aria-atomic="true">' + crisisResult(rolls) + '</div>',
    '<details class="crisis-table"><summary>Consultar os 20 efeitos</summary><ol>' +
      crisisTable.map(([name, effect]) => '<li><article class="crisis-rule" data-manual-record="' + esc(name) + '"><strong>' +
        esc(name) + '</strong> ' + esc(effect) + '</article></li>').join('') + '</ol></details>',
  ].join(''));
}

const creation = chapter('criar', 'Criar um herói', 'pp. 47–71, 73–199', list([
  'Combine o Tier com o Editor.',
  'Escolha a Origem e confira kit, benefícios e Limitação.',
  'Escolha o Arquétipo e as Habilidades disponíveis no Tier.',
  'Compre Atributos em aumentos de +3 e confira a reserva de PAX.',
  'Compre Poderes, registre Graus e resolva as escolhas de cada Poder.',
  'Escolha Conhecimentos, Traços e Equipamentos que serão úteis na campanha.',
  'Complete a identidade, a história e as Limitações. Resolva as pendências na revisão da ficha.',
], true) + '<a class="btn primary" href="/fichas?novo=1">Criar ficha</a>');

const tensionTable = '<div class="guide-table"><table class="guide-tier-matrix"><caption>Tensão por Tier</caption><thead><tr><th>Dificuldade</th><th>D</th><th>C</th><th>B</th><th>A</th><th>S</th></tr></thead><tbody>' +
  [['Rotineiro',12,15,18,21,5],['Desafiador',15,18,21,25,8],['Difícil',18,21,24,29,10],
    ['Heroico',21,24,27,33,15],['Impossível','26+','28+','31+','36+',20]].map(([name, ...values]) =>
    '<tr><th scope="row">' + name + '</th>' + values.map((value, index) =>
      '<td>' + value + (index === 4 ? ' + Atributo Base' : '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';

const threatTable = '<div class="guide-table"><table class="guide-values"><caption>Valores iniciais das Ameaças</caption><thead><tr><th>Tier</th><th>DET</th><th>Defesa</th><th>Ataque</th><th>Dano</th></tr></thead><tbody>' +
  Object.entries({ E: { determ: 5, defense: 12, attack: 0, die: '1d6' }, ...tiers }).map(([tier, info]) =>
    '<tr><th scope="row">' + tier + '</th>' + [info.determ, info.defense, '+' + info.attack, info.die].map((value) => '<td>' + value + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>';

const glossary = chapter('consulta', 'Consulta rápida', 'pp. 37–44, 49–50, 209–229 e 299', '<div class="guide-table"><table class="guide-values"><caption>Valores iniciais dos Heróis</caption><thead><tr><th>Tier</th><th>PAX</th><th>DET</th><th>Defesa</th><th>Ataque</th><th>Dano</th><th>Grau</th></tr></thead><tbody>' +
  Object.entries(tiers).map(([tier, info]) => '<tr><th scope="row">' + tier + '</th>' +
    [info.pax, info.determ, info.defense, '+' + info.attack, info.die, info.grade ?? 'Ver Poder'].map((value) => '<td>' + value + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>' + tensionTable + threatTable +
  sub('Atributos', attributes.join(', ') + '.') + sub('Alcances', reachOptions.join(', ') + '.') +
  sub('Tipos de Dano', damageTypes.join(', ') + '.') + sub('Condições', conditions.join(', ') + '.') +
  sub('Status', statuses.join(', ') + '. Consulte os efeitos nas pp. 216–217.') +
  sub('Limitações', limitationTypes.join(', ') + '.'));

function powerReference([rank, page, title], source) {
  const [activation, cost] = source === 'Livro básico' ? powerFacts[page]?.[title] ?? [] : [];
  const effect = source === 'Livro básico' ? powerEffects[page]?.[title] : '';
  return '<strong>' + esc(title) + '</strong> <span class="fine muted">' +
    esc([rank ? 'Grau ' + rank : '', 'p. ' + page].filter(Boolean).join(' · ')) + '</span>' +
    (activation || cost ? '<p class="fine">' + esc([activation, cost].filter(Boolean).join(' · ')) + '</p>' : '') +
    (effect ? '<p>' + esc(effect) + '</p>' : '');
}

function entry(item, group, key) {
  const skillIndex = group === 'Poderes';
  const refs = skillIndex ? referenceForPower(item.id) : [];
  const [page, effect] = ({ Conhecimentos: knowledgeRules, Traços: traitRules, Equipamentos: equipmentRules })[group]?.[item.name] ?? [];
  const source = item.source ?? (item.expansion ? 'Vanguard Bay' : 'Livro básico');
  return '<article class="manual-entry" id="' + catalogAnchor(key, item.id) + '" tabindex="-1" data-manual-record="' + esc(item.name) + '"><h4>' + esc(item.name) + '</h4><p>' +
    esc([item.group, item.pax != null ? item.pax + (skillIndex ? ' PAX por Grau' : ' PAX') : ''].filter(Boolean).join(' · ')) +
    '</p>' + (item.detail ? '<p>' + esc(item.detail) + '</p>' : '') +
    (effect ? '<p>' + esc(effect) + '</p>' : '') +
    (item.group === 'Apetrecho' ? '<p class="fine muted">1 Ação e 1 uso. Recupera os 3 usos no início da Edição.</p>' : '') +
    (item.limit ? '<p id="' + catalogAnchor(key, item.id) + '-limitacao" tabindex="-1"><b>Limitação</b> ' + esc(item.limit) + '</p>' : '') +
    (item.skills ? '<p>' + esc(item.skills.join(' · ')) + '</p>' : '') +
    (refs.length ? '<details><summary>Habilidades por Grau</summary>' +
      list(refs.map((ref) => powerReference(ref, source))) + '</details>' : '') +
    '<p class="fine muted">' + sourceLink(source === 'Vanguard Bay' ? 'vanguard' : 'book', page ?? item.page) + '</p></article>';
}

function rulesReference() {
  return manualRules.map(([id, title, records]) => '<section id="' + id + '" class="panel manual-chapter"><h2>' +
    esc(title) + '</h2><div class="manual-reference-grid">' + records.map(([name, page, content]) =>
      '<article class="manual-rule" id="' + ruleAnchor(name) + '" tabindex="-1" data-manual-record="' + esc(name) + '"><h3>' + esc(name) + '</h3><p>' +
      esc(content) + '</p><small>' + sourceLink('book', page) + '</small></article>').join('') + '</div></section>').join('');
}

function referenceEntry(id, name, content, source, page, extra = '') {
  return '<article class="manual-rule" id="' + id + '" tabindex="-1" data-manual-record="' + esc(name) + '">' +
    '<h3>' + esc(name) + '</h3><p>' + esc(content) + '</p><small>' + sourceLink(source, page) + '</small>' + extra + '</article>';
}

function specificReferences() {
  return '<section id="tipos-de-missao" class="panel manual-chapter"><h2>Tipos de missão</h2><div class="manual-reference-grid">' +
    missionTypes.map(({ id, name, detail, page }) => referenceEntry(ruleAnchor('missão ' + id), name, detail, 'book', page)).join('') +
    '</div></section><section id="exemplos-de-limitacao" class="panel manual-chapter"><h2>Exemplos de Limitação pessoal</h2><div class="manual-reference-grid">' +
    limitationExamples.map(({ name, types, detail, page }) => referenceEntry(ruleAnchor('limitação ' + name), name, types.join(' ou ') + '. ' + detail, 'book', page)).join('') +
    '</div></section><section id="cenario-jlu" class="panel manual-chapter"><h2>Cenário do JLURPG</h2>' +
    '<details><summary>Locais, equipes, organizações e eventos</summary><div class="manual-reference-grid">' +
    settingEntries.map((item) => {
      const { source, pages } = settingRule(item);
      return referenceEntry(settingAnchor(item.id), item.name, item.text, source, pages,
        '<p>' + link('Ver referência DC', dcPath(item.id), null, 'inline-link') + '</p>');
    }).join('') + '</div></details></section>';
}

export function manualView(crisisRolls, edition, master = null, scenes = [], undo = {}, actors = []) {
  const groups = [['Origens', origins, 'origins'], ['Arquétipos', archetypes, 'archetypes'], ['Poderes', powers, 'powers'],
    ['Conhecimentos', knowledge, 'knowledge'], ['Traços', traits, 'traits'], ['Equipamentos', equipment, 'equipment']];
  return '<div class="page-heading"><div><h1>' + (master ? 'Manual mestre do JLU RPG' : 'Manual da Torre') +
    '</h1><p>Livro Básico brasileiro · 336 páginas</p></div></div>' +
    '<div class="manual-lookup panel"><label class="field">Buscar no manual' +
    '<input id="manual-find" type="search" placeholder="Ex. Bloquear, Imortal ou PAX" autocomplete="off"></label>' +
    '<a class="btn" href="' + (master ? '/manual' : '/manual?leitura=completa') + '">' +
    (master ? 'Consulta rápida' : 'Ler manual completo') + '</a>' +
    '<a class="btn" href="' + (master ? '/manual' : '') + '#resolver-na-mesa">Resolver um caso</a>' +
    '<a class="btn" href="' + (master ? '/manual' : '') + '#dado-de-crise">Dado de Crise</a>' +
    '<a class="btn" href="' + (master ? '/manual' : '') + '#mesa-do-editor">Mesa do Editor</a></div>' +
    '<section id="manual-results" class="manual-results" aria-label="Resultados da busca" hidden>' +
    '<p id="manual-match-count" role="status"></p><div id="manual-matches" class="manual-reference-grid"></div></section>' +
    '<div id="manual-reader">' + (master ? masterView(master) : '<nav class="manual-nav" aria-label="Seções do manual">' +
    [['jogar','Como jogar'], ['narrar','Como narrar'], ['dado-de-crise','Dado de Crise'], ['criar','Criar um herói'], ['consulta','Tabelas'],
      ...manualRules.map(([id, title]) => [id, title]), ['tipos-de-missao','Tipos de missão'], ['exemplos-de-limitacao','Exemplos de Limitação'],
      ['cenario-jlu','Cenário do JLURPG'], ['catalogos','Catálogos']].map(([id, label]) => '<a class="btn" href="#' + id + '">' + label + '</a>').join('') + '</nav>' +
    '<div class="manual-content">' + tableConsult() + playing + editing + crisisView(crisisRolls, edition, undo.crisis) + editorView(scenes, undo.editor) + rosterView(actors,scenes,undo.actors) + creation + glossary + rulesReference() + specificReferences() +
    '<section id="catalogos" class="panel manual-chapter"><h2>Catálogos</h2><p>Consulte os efeitos de Conhecimentos, Traços e Equipamentos. Em Poderes, abra a lista por Grau para ver as Habilidades, as páginas e os custos disponíveis. As opções de Vanguard Bay vêm da prévia.</p>' +
    '<label class="field manual-search">Buscar em todos os catálogos<input id="manual-query" type="search" placeholder="Nome ou grupo"></label>' +
    '<p id="manual-empty" hidden>Nenhum resultado. Tente uma palavra do título ou apague a busca para ver todos os assuntos.</p>' +
    groups.map(([name, items, key]) => '<details class="manual-group"><summary>' + name + '</summary><div class="manual-grid">' +
      items.map((item) => entry(item, name, key)).join('') + '</div></details>').join('') +
    '</section><section class="panel manual-chapter"><h2>Material da editora</h2><div class="button-row">' +
    link('Livro Básico brasileiro', jluSources.book.href) + link('Vanguard Bay · prévia', jluSources.vanguard.href) +
    link('Quickplay e aventuras de apoio', '/fontes#materiais-de-apoio') + link('Tipos de missão', rulePath('Sete tipos de missão')) +
    '</div></section></div>') + '</div>';
}

function masterView(master) {
  return '<nav class="manual-nav" aria-label="Seções do manual mestre">' +
    master.sections.filter(({ depth }) => depth === 2).map(({ id, title }) =>
      '<a class="btn" href="#' + esc(id) + '">' + esc(title) + '</a>').join('') +
    '<a class="btn" href="/assets/JLU_RPG_Manual_Mestre.md" download>Baixar Markdown</a></nav>' +
    '<article class="panel manual-chapter manual-master">' + master.html + '</article>';
}
