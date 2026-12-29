import { edgeKinds } from './roll-edges.mjs';
import { activeSceneEffects, effectWindows } from './scene-effects.mjs';
import {grantCondition,powerConfiguration,powerEnabled,powerState,usageContexts,equippedDependencies,powerDependency} from './power-play.mjs';
import {originPanel} from './origin-view.mjs';
import {originEffects} from './origin-play.mjs';
import { powerEffects } from './manual-catalog.mjs';
import { decisions,decisionText } from './decisions.mjs';
import { weaponModels, personalLimit, selectionPower, linkedPowers, attributeOptions, attributeLabel, techniqueField } from './rule-options.mjs';
import {
  archetypes, archetypeById, attributes, conditions, equipment, equipmentById, improvements,
  knowledge, knowledgeById, limitationTypes, originById, originElements, origins, pereneKnowledge, powers, powerById,
  slug, tierOrder, tiers, traits, traitById,
} from './entropy-data.mjs';
import { guides, skillText, resourceText, identityText, learned, quick } from './hero-guide.mjs';
import {combatAbilities} from './combat-abilities.mjs';
import { attackText,diceText,defenseValues,attackOptions, combatValues, canReact, canChangePowerAccess } from './combat.mjs';
import { canRepeatPurchase, catalogPlan, kitChoices, originBenefits, grantedOptions, royalOptions, labOptions, archetypeSlots, blockedByOrigin, calculate, inOriginKit, maxPowerGrade, powerQuote, quotePower, quoteResource, sheetIssues, sheetReview, sign } from './entropy.mjs';
import {
  additionalTrainingOptions, maxChoiceRank, needsAttribute, choiceCount, choicesForPower, damageTypes, limitationExamples, martialPowers, missionTypes,
  reachOptions, referenceForPower, statuses, uniqueEquipmentKinds, uniqueEquipmentPowers, weaponTypes,
} from './rule-options.mjs';
import { actionsForTurn, recoverChoices } from './play.mjs';
import { combatPanel, gadgetPanel, usageAbilityOptions } from './combat-view.mjs';
import { art, dcById, links } from './dc-data.mjs';
import { badge, button, esc, icon, input, link, options, section, select, textarea } from './ui.mjs';
import { inlineSheet, pageHeading } from './views.mjs';
import { catalogPath, dcPath, manualLink, rulePath, sourceLabel } from './jlu-reference.mjs';

export const tabs = [
  ['tier', 'Tier', 'layers', 'Quem conduz a aventura é o Editor. Pergunte qual Tier o grupo vai usar. O Tier define quantos pontos de criação (PAX) você pode gastar e até onde pode aumentar Atributos e Poderes.'],
  ['origin', 'Origem', 'orbit', 'A Origem explica de onde vêm seus poderes. Escolha uma para ver o que você recebe de graça e o que ainda precisa decidir.'],
  ['archetype', 'Arquétipo', 'shield', 'O Arquétipo define como o herói resolve problemas. Marque as Habilidades que quer usar. Para trocar uma, desmarque a anterior.'],
  ['stats', 'Atributos', 'layers', 'Cada aumento de +3 custa 5 PAX dentro do limite do Tier. Confira os valores de combate que mudam com a compra.'],
  ['powers', 'Poderes', 'zap', 'Sua Origem dá um Grau grátis em um dos Poderes do kit. Escolha onde usar esse Grau. Para ver o catálogo completo, toque em Adicionar.'],
  ['resources', 'Conhecimentos e recursos', 'book', 'Aqui você escolhe o que o herói sabe fazer, suas características e o que leva para a aventura. Só preencha as seções que se aplicam a ele.'],
  ['identity', 'Detalhes finais', 'person', 'Dê um nome ao herói. Se precisar definir uma Limitação, descreva quando ela acontece e o que muda para ele.'],
  ['review', 'Revisão', 'check'],
  ['play', 'Acompanhar', 'target'], ['pdf','Ver PDF','sheet'],
];
export const collections = {
  powers: { name: 'Poderes', singular: 'Poder', index: powerById, options: powers, glyph: 'zap' },
  knowledge: { name: 'Conhecimentos', singular: 'Conhecimento', index: knowledgeById, options: knowledge, glyph: 'book' },
  equipment: { name: 'Equipamentos', singular: 'Equipamento', index: equipmentById, options: equipment.filter((item) => item.group !== 'Modificação'), glyph: 'shield' },
  traits: { name: 'Traços', singular: 'Traço', index: traitById, options: traits, glyph: 'gem' },
  attacks: { name: 'Ataques', singular: 'Ataque', index: {}, options: [], glyph: 'sword' },
};

export function archiveView(workspace, undoDelete = false) {
  const rows = workspace.characters.toSorted((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt.localeCompare(a.updatedAt));
  return pageHeading('Fichas de Herói', 'Crie, revise e acompanhe personagens de Justice League Unlimited RPG.', 'sheet', 'mint') +
    '<div class="archive-layout"><section class="panel archive-list"><div class="row-heading"><h2>Seu arquivo</h2>' +
    '<div class="button-row">'+button('Nova ficha', 'new-sheet', 'plus', 'btn primary') +
    button('Importar JSON','import-sheet','upload','btn')+'</div></div>' +
    (undoDelete ? '<div class="button-row">' +
      button('Restaurar ficha excluída', 'undo', 'history', 'btn compact', 'data-scope="deletedSheet"') + '</div>' : '') +
    (rows.length ? '<div class="mini-list">' + rows.map(sheet=>inlineSheet(sheet,true)).join('') + '</div>' :
      '<div class="archive-empty"><div class="empty-icon">' + icon('sheet') + '</div><h3>Quem vai atender ao chamado?</h3><p>Crie uma ficha em branco ou parta de um conceito das roletas.</p>' +
      link('Ir para DC Roletas', '/roletas', 'wheel', 'btn') + '</div>') +
    '</section><aside class="panel archive-side"><div class="row-heading"><h2>Transferir fichas</h2></div><p>As fichas ficam salvas neste navegador. Para levar um personagem para outro aparelho, toque em Exportar JSON na ficha dele.</p>' +
    '<p>No outro aparelho, toque em Importar JSON e escolha o arquivo. Se houver várias fichas, você pode trazer uma ou todas. As que já estão aqui ficam intactas.</p>' +
    '<div class="button-row">' + button('Exportar todas em JSON', 'export-all', 'download', 'btn', rows.length ? '' : 'disabled') + '</div>' +
    '<p class="context-rules">' + manualLink('/manual?leitura=completa#legados-ameaças-e-vilões-publicados', 'Consultar fichas oficiais de Legado, Ameaças e Vilões') + '</p></aside></div>';
}

const numeric = (label, field, value, min = 0, max = 10000, step = 1) => input(label, field, value,
  'type="number" inputmode="numeric" min="' + min + '" max="' + max + '" step="' + step + '"');
const countText = (value) => Number.isInteger(value) ? String(value) : value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const check = (name, field, value) => '<label class="checkbox"><input type="checkbox" data-field="' + esc(field) + '"' + (value ? ' checked' : '') + '> ' + esc(name) + '</label>';
const byPowers = (keys) => keys.map((key) => powerById[key]).filter(Boolean);

function originBox(sheet) {
  const origin = originById[sheet.origin];
  if (!origin) return '';
  let content = '<div class="field-brief"><b>' + esc(origin.name) + '</b><span>' +
    manualLink(catalogPath('origins', origin.id), sourceLabel('book', origin.page)) + '</span>' +
    (origin.detail ? '<p>' + esc(origin.detail) + '</p>' : '') +
    '<details class="learned"><summary>Ver Poderes do kit</summary><p>'+esc(powers.filter(p=>inOriginKit(sheet,p)&&!blockedByOrigin(sheet,p)).map(p=>p.name).join(' · '))+'</p></details>'+
    (origin.limit ? '<p class="limit-note"><b>Limitação da Origem</b> ' + esc(origin.limit) + '</p>' : '') + '</div>';
  if (origin.gift) content += select(origin.gift.label, 'originGift', byPowers(origin.gift.powers), sheet.originGift, 'Escolha um benefício');
  if (sheet.origin === 'humano') {
    content += '<div class="form-grid two">' + select('Conhecimento de Versatilidade', 'originKnowledge', knowledge, sheet.originKnowledge, 'Selecione') +
      select('Traço Simples de Versatilidade', 'humanTrait', traits.filter((item) => item.pax === 4 && (!item.expansion || sheet.expansion)), sheet.humanTrait, 'Selecione') + '</div>';
  }
  if (sheet.origin === 'construto') {
    content += '<div class="form-grid two">' + select('Poder elemental do kit', 'constructElement', byPowers(originElements), sheet.constructElement, 'Selecione') +
      select('Melhoria de Construto', 'constructUpgrade', improvements, sheet.constructUpgrade, 'Selecione') + '</div>';
  }
  if (sheet.origin === 'clone') {
    content += '<div class="form-grid two">' + input('Matriz original', 'cloneMatrix', sheet.cloneMatrix, 'placeholder="Herói Legado ou Vilão"') +
      select('Conhecimento herdado', 'originKnowledge', knowledge, sheet.originKnowledge, 'Selecione') +
      select('Poder de Algo Mais', 'cloneExtra', powers.filter((item) => item.group === 'Superpoder' && item.id!=='forca-de-aceleracao'), sheet.cloneExtra, 'Selecione') +
      '<label class="field">Kit de Poderes da matriz<select multiple size="5" data-field="cloneKit">' +
      powers.filter(p=>p.id!=='forca-de-aceleracao'||sheet.cloneKit.includes(p.id)).map((item) => '<option value="' + item.id + '"' + (sheet.cloneKit.includes(item.id) ? ' selected' : '') + '>' + esc(item.name) + '</option>').join('') + '</select></label></div>';
  }
  if (sheet.origin === 'mitico') content += input('Fonte de Poder', 'mythicSource', sheet.mythicSource,'placeholder="Ex. um pacto, um objeto ou a natureza"');
  if (sheet.origin === 'homo-magi') content += select('Tradição com desconto de 1 PAX por Grau', 'magicTradition',
    powers.filter((item) => item.group === 'Magia'), sheet.magicTradition, 'Escolha na criação');
  if (sheet.origin === 'novo-deus' && ['A', 'S'].includes(sheet.tier)) {
    content += select('Poder exclusivo de Ascensão Divina', 'exclusivePower', powers.filter((item) => !inOriginKit(sheet, item) && !blockedByOrigin(sheet,item)), sheet.exclusivePower, 'Opcional');
  }
  return content;
}

function limitFields(sheet) {
  const fixed=originById[sheet.origin]?.limit;
  const {example,types,question,effect}=personalLimit(sheet);
  const custom=sheet.limitChoice==='custom';
  const entries=limitationExamples.filter(e=>sheet.origin!=='mitico'||e.types.includes('Vulnerabilidade'));
  const fields=select('Limitação pessoal','limitChoice',[...entries.map(e=>e.name),{id:'custom',name:'Criar outra'}],sheet.limitChoice,'Escolha uma opção')+
    (custom?input('Nome da Limitação','limitName',sheet.limitName,'placeholder="Ex. Prata lunar"'):'')+
    (sheet.limitChoice?(types?.length===1?'<p class="rule-hint"><b>'+esc(types[0])+'</b></p>':
      select('Tipo da Limitação','limitType',types||limitationTypes,sheet.limitType,'Escolha com o Editor'))+
      (example?'<p>'+esc(effect)+'</p>'+manualLink(rulePath('limitação '+example.name),'Consultar no livro · p. '+example.page):'')+
      (sheet.origin==='mitico'?'<p class="rule-hint">Qualquer Dano da fonte que passar pela RD marca uma Condição.</p>':'')+
      (example?.name==='Dia/Noite'?select(question,'limitNote',[...new Set(['Luz','Escuridão',sheet.limitNote].filter(Boolean))],sheet.limitNote,'Escolha a exposição'):
       question||sheet.limitNote?textarea(question||'Detalhe pessoal','limitNote',sheet.limitNote,'rows="2"'):'')+
      button('Limpar Limitação pessoal','clear-personal-limit','x','btn compact'):'');
  return fixed?'<p class="rule-hint"><b>Da Origem</b> · '+esc(fixed)+'</p><details class="learned"'+(sheet.limitChoice?' open':'')+'><summary>Limitação pessoal opcional</summary>'+fields+'</details>':fields;
}

function identityView(sheet) {
  const referenceLinks = sheet.inspiration.filter((id) => dcById[id]).map((id) => {
    const item = dcById[id];
    return '<div class="button-row">' + manualLink(dcPath(item.id), item.name) +
      button('Remover referência', 'remove-sheet-reference', 'x', 'btn subtle compact', 'data-id="' + esc(id) + '"') + '</div>';
  }).join('');
  const artField = '<div class="portrait-edit"><div class="portrait ' + (sheet.portrait ? 'has-portrait' : '') + '">' +
    (sheet.portrait ? '<img src="' + esc(sheet.portrait) + '" alt="Retrato do herói">' : icon('person')) +
    '</div><div><p class="fine muted">Retrato opcional do personagem.</p><div class="button-row">' +
    button('Anexar retrato', 'portrait', 'image', 'btn compact') + (sheet.portrait ? button('Remover retrato', 'remove-portrait', 'x', 'btn subtle compact') : '') + '</div></div></div>';
  return section('Identidade', 'Nome, identidade civil e onde a história acontece.',
    '<div class="form-grid two">' + input('Nome de herói', 'name', sheet.name, 'maxlength="120" placeholder="Nome pelo qual o herói é conhecido"') +
    input('Nome civil', 'civil', sheet.civil, 'maxlength="120"') +
    select('Identidade', 'identity', ['Secreta', 'Pública'], sheet.identity) + '<p class="fine muted">' + esc(identityText(sheet.identity)) + '</p>' +
    input('Base de atuação', 'place', sheet.place) + input('Equipe ou afiliação', 'team', sheet.team) + '</div>' + artField, 'person') +
    section('Limitações', 'Registre quando cada uma entra em jogo.', limitFields(sheet), 'flag') +
    section('História e motivação', '',
      input('Motivação', 'mission', sheet.mission) +
      select('Tipo de missão', 'missionType', missionTypes, sheet.missionType, 'Opcional') +
      (sheet.missionType ? '<p>' + manualLink(rulePath('missão ' + sheet.missionType), 'Consultar este tipo de missão') + '</p>' : '') +
      textarea('Conceito', 'concept', sheet.concept, 'rows="3"') +
      textarea('História', 'history', sheet.history, 'rows="4"') +
      textarea('Aparência', 'appearance', sheet.appearance, 'rows="2"') +
      (referenceLinks ? '<div class="reference-list"><h3>Referências DC</h3>' + referenceLinks + '</div>' : ''), 'flag');
}

function tierView(sheet) {
  const tier = tiers[sheet.tier];
  return section('Escala da campanha', '', select('Tier', 'tier', tierOrder.map((id) => ({
    id, name: id + ' · ' + tiers[id].name,
  })), sheet.tier) + '<p>' + tier.pax + ' PAX iniciais · Defesa ' + tier.defense + ' · Dano ' + tier.die + '</p>' +
    check('Usar opções da prévia de Vanguard Bay', 'expansion', sheet.expansion), 'layers') +
    section('Homebrew', 'São regras criadas pelo grupo. Ative apenas se o Editor tiver aprovado uma opção fora do livro.',
      check('Habilitar Homebrew nesta ficha', 'homebrew', sheet.homebrew) +
      (sheet.homebrew ? textarea('Regras combinadas com o Editor', 'homebrewNote', sheet.homebrewNote, 'rows="4"') : ''), 'settings');
}

function characterOriginView(sheet) {
  return section('Origem', '', select('Origem', 'origin', origins, sheet.origin, 'Selecione') + originBox(sheet), 'orbit');
}

function specialFields(s) {
  const has = key => s.skills.includes(key);
  const gift = grantedOptions(s);
  return (s.archetype === 'detetive' ? textarea('Que caso ficou sem solução?', 'detectiveCase',s.detectiveCase,'rows="2" placeholder="Combine o mistério com o Editor."') +
    textarea('Como isso ainda afeta o herói?', 'caseImpact',s.caseImpact,'rows="2" placeholder="O que traz essas lembranças à tona?"') : '') +
    (s.archetype === 'revolucionario' ? textarea('Diretrizes do Manifesto','manifesto',s.manifesto) : '') +
    (s.archetype === 'campeao-do-amanha' ? select('Código de Conduta','conductCode',['Dar o Exemplo','A César o que é de César','Proteção'],s.conductCode,'Escolha um código') : '') +
    (gift.length ? select('Poder concedido pela Habilidade','skillPower',byPowers(gift),s.skillPower,'Escolha um Poder') : '') +
    (has('Criado em Laboratório') ? select('Conhecimento de laboratório','labKnowledge',labOptions.map(id=>knowledgeById[id]),s.labKnowledge,'Escolha um') : '') +
    (has('Cobaia Número 10') ? input('Aliado do experimento','experimentAlly',s.experimentAlly) : '') +
    (has('Herança Real') ? input('Forma da Herança Real','royalForm',s.royalForm)+select('Poder herdado','royalPower',byPowers(royalOptions),s.royalPower,'Escolha um') : '') +
    (has('Passos Ancestrais') ? select('Habilidade herdada','legacySkill',archetypes.filter(a=>a.id!==s.archetype && (!a.source || a.source!=='Vanguard Bay' || s.expansion)).flatMap(a=>a.skills),s.legacySkill,'Escolha uma') : '');
}
function archetypeView(sheet) {
  const archetype = archetypeById[sheet.archetype];
  const options = archetypes.filter((item) => item.source !== 'Vanguard Bay' || sheet.expansion || item.id === sheet.archetype);
  return section('Arquétipo', '', select('Arquétipo', 'archetype', options, sheet.archetype, 'Selecione') +
    (archetype ? '<div class="field-brief"><b>Escolha ' + archetypeSlots(sheet) + ' Habilidades · ' + sheet.skills.length + ' selecionadas</b><span>' +
      manualLink(catalogPath('archetypes', archetype.id), sourceLabel(archetype.source === 'Vanguard Bay' ? 'vanguard' : 'book', archetype.page)) + '</span>' +
      '<div class="skill-grid">' + archetype.skills.map((item) => '<label class="checkbox"><input type="checkbox" data-skill="' +
      esc(item) + '" ' + (sheet.skills.includes(item) ? 'checked' : sheet.skills.length>=archetypeSlots(sheet)?'disabled':'') + '> ' + '<span><b>' + esc(item) + '</b><small class="rule-hint">' + esc(skillText(archetype,item)) + '</small></span></label>').join('') + '</div></div><div class="limit-note"><b>Limitação do Arquétipo · ' + esc(archetype.limit) + '</b><p>' + esc(guides[archetype.id]?.[0]) + '</p></div>' + specialFields(sheet) : ''), 'shield');
}

const statLabels = {
  maxDeterm: 'Determinação', defense: 'Defesa', attack: 'Ataque base', initiative: 'Iniciativa', die: 'Dado de Dano', rd: 'RD',
};
const shownStat = (key, value) => key === 'attack' ? sign(value) : value;
function statStrip(stats) {
  return '<div class="stat-strip">' + Object.entries(statLabels).map(([key, name]) => '<div class="stat"><span>' + esc(name) +
    '</span><strong data-stat="' + key + '">' + shownStat(key, stats[key]) + '</strong></div>').join('') + '</div>';
}

function purchases(current,max,step,cost) {
  const values=Array.from({length:Math.floor(max/step)+1},(_,i)=>i*step);
  if(!values.includes(current)) values.push(current);
  return values.map(n=>({id:String(n),name:'+'+n+' · '+cost(n)+' PAX'}));
}

function statsView(sheet, stats) {
  const tier = tiers[sheet.tier];
  const costLabels = { attributes: 'Atributos', powers: 'Poderes', knowledge: 'Conhecimentos', traits: 'Traços', equipment: 'Equipamentos', determination: 'Determinação' };
  return section('Atributos', 'Escolha quanto comprar. O total inclui os modificadores da ficha.',
    '<div class="attribute-grid">' + attributes.map((attr) => '<article class="attribute"><div class="attribute-title"><h3>' + attr +
      '</h3><strong data-attr="' + attr + '">' + sign(stats.attrs[attr]) + '</strong></div>' +
      select('Comprado','attrs.'+attr,purchases(sheet.attrs[attr],sheet.tier==='S'?300:tier.attribute,3,
        n=>5*(n+Math.max(0,n-tier.attribute))/3),String(sheet.attrs[attr])) + '</article>').join('') + '</div>' +
      '<p class="fine muted">' + (sheet.tier === 'S' ? 'No Tier S, aumentos que ultrapassam +21 custam 10 PAX por +3.' : 'Limite de compra no Tier ' + sheet.tier + ' = +' + tier.attribute + '.') +
      '</p>', 'layers') +
    section('Pontos de Ascensão', 'Gastos de construção e PAX recebidos ao longo da campanha.',
      '<div class="pax-table">' + Object.entries(costLabels).map(([id, title]) => '<div><span>' + title +
        '</span><strong data-cost="' + id + '">' + countText(stats.costs[id]) + ' PAX</strong></div>').join('') + '</div>' +
      select('Comprar Determinação','determinationPax',purchases(sheet.determinationPax,
        Math.max(0,Math.floor((stats.left+stats.costs.determination)/2)),1,n=>2*n),String(sheet.determinationPax))+
      '<details class="learned"><summary>Evolução · '+sheet.earned+' PAX adicionais</summary>'+
      numeric('Total recebido do Editor durante a campanha','earned',sheet.earned)+'</details>', 'gem') +
    section('Valores derivados', 'O ataque base soma o bônus do Tier, a Precisão e os ajustes permanentes. Registre modificadores de uma técnica na seção de ataques.',
      statStrip(stats) + (sheet.homebrew || Object.values(sheet.bonus).some(Boolean) ? '<div class="form-grid three">' + numeric('Ajuste de Determinação', 'bonus.determ', sheet.bonus.determ, -100, 100) +
      numeric('Ajuste de Defesa', 'bonus.defense', sheet.bonus.defense, -100, 100) +
      numeric('Ajuste de RD', 'bonus.rd', sheet.bonus.rd, -100, 100) +
      numeric('Ajuste de Iniciativa', 'bonus.initiative', sheet.bonus.initiative, -100, 100) +
      numeric('Ajuste de Ataque', 'bonus.attack', sheet.bonus.attack, -100, 100) + '</div>' : '') +
      (sheet.homebrew||sheet.manualBoxes?numeric('Caixas extras além das automáticas', 'manualBoxes', sheet.manualBoxes, 0, 20):''), 'target');
}

function availableChoice(item, slot, sheet) {
  if (item.key === 'treinamento-adicional') return additionalTrainingOptions(sheet);
  const chosen = item.choices[slot]?.key;
  const acquired = new Set(item.choices.filter((_, index) => index !== slot).map((choice) => choice.key));
  const martial = martialPowers.includes(item.key);
  const basePas = martial && slot < 2 && item.choices[1 - slot]?.key &&
    choicesForPower(item.key, 1).some((choice) => choice.id === item.choices[1 - slot].key && choice.passive);
  const grade = maxChoiceRank(item.key, slot, item.grade);
  return choicesForPower(item.key, grade).filter((entry) => entry.id === chosen ||
    (entry.repeatable || !acquired.has(entry.id)) && !(basePas && entry.passive));
}

function powerChoices(item, sheet, prefix) {
  const extra = item.key === 'treinamento-adicional';
  const slots = extra ? 1 : choiceCount(item.key, item.grade);
  if (!slots) return '';
  const count = Math.min(slots, 15);
  const label = item.key==='artes-ocultas' ? 'Ritual' : extra || martialPowers.includes(item.key) ? 'Técnica' : item.key.endsWith('-especial') ? 'Sentido escolhido' : 'Melhoria';
  const guide = item.key==='artes-ocultas' ? 'Escolha dois rituais por Grau. Os efeitos instantâneos já vêm incluídos.' :
    item.key==='mecha-gigante' ? 'Escolha duas melhorias iniciais e mais uma por Grau seguinte.' : extra ? 'Escolha uma técnica de um Treinamento Marcial que o herói possua.' :
    martialPowers.includes(item.key) ? 'As duas primeiras técnicas são de Grau 1 e incluem até uma passiva.' : '';
  return '<fieldset class="row-choices"><legend>Escolhas do Poder</legend>' + (guide ? '<p class="fine muted">' + guide + '</p>' : '') +
    '<div class="form-grid two">' + Array.from({ length: count }, (_, slot) => {
      const values = availableChoice(item, slot, sheet);
      const choice = item.choices[slot];
      const setting = values.find((entry) => entry.id === choice?.key);
      const incomplete = choice?.key && !setting ? [{ id: choice.key, name: 'Escolha anterior · revisar' }] : [];
      const title = count === 1 ? label : label + ' ' + (slot + 1);
      return select(title, prefix + '.choices.' + slot + '.key', [...values, ...incomplete], choice?.key ?? '', 'Selecione') +
        decisionInput(techniqueField(setting?.name),prefix+'.choices.'+slot+'.detail',choice?.detail||'');
    }).join('') + '</div></fieldset>';
}

function decisionInput(field,path,value){
  if(!field) return '';
  const [label,options]=field;
  return options?select(label,path,options,value,'Selecione'):input(label,path,value,'maxlength="350"');
}

export function priceDescription(price,includeTotal=false) {
  const {total,rate,paid,freeSources,initialRate,customRate,rebates,manual,minimum,multiplier}=price;
  if (manual) return includeTotal?'Custo manual em uso · '+total+' PAX':'Custo manual em uso';
  const basis=initialRate==null?'':(customRate?'Base autorizada':'Base do catálogo')+' · '+initialRate+' PAX por Grau';
  const credits=freeSources.map(({amount,source})=>
    amount+(amount===1?' Grau grátis':' Graus grátis')+' · '+source);
  const discounts=rebates.map(({kind,amount,applied})=>{
    const label=kind==='limitations'?(amount===1?'1 limitação':amount+' limitações'):
      kind==='magic'?'Aptidão Mágica':'Desconto extra';
    const reduction=applied===amount?'−'+applied+' PAX por Grau':applied+' de '+amount+' PAX por Grau aplicados';
    return label+' · '+reduction;
  });
  const purchase=rate!=null&&paid?paid+(paid===1?' Grau pago':' Graus pagos')+' × '+rate+' PAX':'';
  return [
    basis,...credits,...discounts,
    minimum&&'Mínimo de '+minimum+' PAX por Grau',
    multiplier>1&&'Preço fora do kit · ×'+multiplier,
    total==null?'Defina o custo do Poder.':purchase+(includeTotal?(purchase?' = ':'')+total+' PAX':''),
  ].filter(Boolean).join('\n');
}

export const powerPriceLines = (price,includeTotal=false) => priceDescription(price,includeTotal).split('\n').filter(Boolean)
  .map(line=>'<p>'+esc(line)+'</p>').join('');

const usageTiming=Object.entries(usageContexts).map(([id,{label}])=>({id,name:label}));

export function availableUsageRules(sheet,item,stats,abilityOptions=usageAbilityOptions(sheet,item,stats)) {
  return [
    !item.usagePanels.includes('access')&&{id:'access',name:'Condição de acesso'},
    !item.usagePanels.includes('configuration')&&{id:'configuration',name:'Troca de configuração'},
    item.key==='artes-marciais'&&!item.usagePanels.includes('offense')&&{id:'offense',name:'Suspensão de benefícios ofensivos'},
    abilityOptions.length&&item.usageLimits.length<12&&{id:'ability',name:'Restrição de habilidade'},
    equippedDependencies(sheet,item).length&&!item.usagePanels.includes('dependency')&&{id:'dependency',name:'Depende de equipamento em uso'},
    !item.usagePanels.includes('written')&&{id:'written',name:'Regra escrita pela mesa'},
  ].filter(Boolean);
}

function powerUsageFields(item,sheet,stats,prefix) {
  const active=item.usagePanels;
  const panel=(id,title,fields)=>'<fieldset class="row-choices"><legend>'+esc(title)+'</legend><div class="power-config">'+fields+
    '<div class="button-row">'+button('Remover regra','remove-power-usage',null,'btn compact',
      'data-id="'+esc(item.id)+'" data-rule="'+esc(id)+'" aria-label="'+esc('Remover '+title)+'"')+'</div></div></fieldset>';
  const choices=usageAbilityOptions(sheet,item,stats);
  const kinds=availableUsageRules(sheet,item,stats,choices);
  return '<details class="power-usage" data-disclosure="usage-'+esc(item.id)+'"><summary>Regras de uso da mesa</summary><div class="power-config">'+
    (active.includes('access')?panel('access','Condição de acesso',
      input('Quando o acesso é permitido?',prefix+'.grantCondition',item.grantCondition,'maxlength="350"')+
      select('O que a condição restringe?',prefix+'.grantScope',[
        ...(linkedPowers(item).length||item.grantScope==='grants'?[{id:'grants',name:'Somente os Poderes concedidos'+(linkedPowers(item).length?'':' (nenhum)')}]:[]),
        {id:'all',name:'Todas as habilidades e efeitos do Poder'}],item.grantScope)+
      numeric('Ações para liberar o acesso',prefix+'.grantActions',item.grantActions,0,3)):'')+
    (active.includes('configuration')?panel('configuration','Troca de configuração',
      numeric('Ações para trocar',prefix+'.configurationActions',item.configurationActions??0,0,3)+
      check('Limitar a troca a uma vez por Turno',prefix+'.configureOnce',item.configureOnce)):'')+
    (active.includes('offense')?panel('offense','Suspensão de benefícios ofensivos',
      select('Quando suspender os bônus e as técnicas de ataque?',prefix+'.offenseBlockedWhen',usageTiming,item.offenseBlockedWhen,'Escolha a situação')):'')+
    item.usageLimits.map(({ability,when},i)=>panel('ability-'+i,'Restrição de habilidade',
      select('Habilidade registrada na mesa',prefix+'.usageLimits.'+i+'.ability',
        ability&&!choices.some(rule=>rule.id===ability)?[...choices,{id:ability,name:ability.split('|').at(-1)+' · indisponível'}]:choices,
        ability,'Escolha a habilidade')+
      select('Quando bloquear?',prefix+'.usageLimits.'+i+'.when',usageTiming,when,'Escolha a situação'))).join('')+
    (active.includes('dependency')?panel('dependency','Equipamento em uso',
      select('Qual equipamento libera os efeitos deste Poder?',prefix+'.requiredEquipped',equippedDependencies(sheet,item),item.requiredEquipped,'Escolha o equipamento')+
      '<p class="fine muted">Sem o equipamento, todos os efeitos deste Poder ficam suspensos. O custo em PAX não muda.</p>'):'')+
    (active.includes('written')?panel('written','Regra escrita pela mesa',
      textarea('Como funciona?',prefix+'.usageNote',item.usageNote,'rows="3" maxlength="1500"')+
      '<p class="fine muted">Aparece junto ao Poder. A mesa interpreta o texto durante o jogo.</p>'):'')+
    (kinds.length?'<form class="power-config" data-power-usage="'+esc(item.id)+'"><label class="field">Tipo de regra'+
      '<select name="rule" required>'+options(kinds,'','Escolha o que quer ajustar')+'</select></label>'+
      '<div class="button-row"><button type="submit" class="btn compact">Adicionar regra</button></div></form>':'')+
    '</div></details>';
}

function powerFields(item, sheet, stats, prefix, spec) {
  const unique = item.key === 'equipamento-unico';
  const key = item.key;
  const max = Math.max(maxPowerGrade(sheet, spec), stats.gifts.powers[key] ?? 0);
  const allowedGrades = Array.from({ length: Math.max(1, Number.isFinite(max) ? max : 100) }, (_, index) => String(index + 1));
  if (Number.isFinite(max) && item.grade > max && !allowedGrades.includes(String(item.grade))) {
    allowedGrades.push({ id: String(item.grade), name: item.grade + ' · revisar' });
  }
  const minimum=Math.min(item.grade,(stats.gifts.powers[key]||0)+Number(sheet.freePower===key)||1);
  const gradeControl = spec && max===minimum && item.grade===minimum ? '' : spec ? select('Grau', prefix + '.grade', allowedGrades.filter(g=>typeof g!=='string'||Number(g)>=minimum), String(item.grade)) :
    numeric('Grau', prefix + '.grade', item.grade, 1, Number.isFinite(max) ? Math.max(max, 1) : 100);
  const price=powerQuote(sheet,item,stats.gifts);
  const optional=item.limited||spec&&spec.group!=='Artefato'&&price.paid>0;
  const manualCost=sheet.homebrew||!spec||key==='pedra-filosofal'||item.pax!=null
    ? numeric('Custo total manual em PAX',prefix+'.pax',item.pax??'',0,10000,1):'';
  let content=gradeControl||manualCost?'<div class="form-grid two">'+gradeControl+manualCost+'</div>':'';
  if (optional||sheet.homebrew) {
    content+='<fieldset class="row-choices power-limitations"><legend>Limitações do Poder</legend><div class="power-config">'+
      (optional?check('Limitação opcional · p. 197',prefix+'.limited',item.limited):'')+
      (item.limited?'<div data-optional-description'+(price.limitations.mirrored?' hidden':'')+'>'+
        textarea('Restrição da limitação opcional',prefix+'.note',item.note,'rows="2" maxlength="1500"')+'</div>':'')+
      (sheet.homebrew?textarea('Limitações aprovadas, uma por linha',prefix+'.approvedLimitations',item.approvedLimitations,'rows="3" maxlength="4000"')+
        '<div data-price-decision="'+esc(item.id)+'"'+(price.limitations.overlap?'':' hidden')+'>'+
        select('Relação entre as limitações',prefix+'.limitationDecision',[
          {id:'included',name:'A limitação opcional já está na lista'},
          {id:'distinct',name:'A limitação opcional é outra e tem desconto próprio'},
        ],item.limitationDecision,'Escolha como contar a limitação opcional')+'</div>':'')+'</div></fieldset>';
  }
  if (sheet.homebrew) {
    content+='<details class="learned power-exceptions" data-disclosure="homebrew-'+esc(item.id)+'"><summary>Outros ajustes da mesa</summary>'+
      '<div class="power-config"><div class="form-grid two">'+numeric('PAX base por Grau',prefix+'.gradePax',item.gradePax??'',0,10000,1)+
      '<div class="power-field">'+numeric('Desconto extra em PAX por Grau',prefix+'.gradeDiscount',item.gradeDiscount,0,10000)+
        '<p class="fine muted">Preencha só para um desconto à parte. As limitações já entram na conta.</p></div>'+
      numeric('Graus grátis adicionais',prefix+'.extraFreeGrades',item.extraFreeGrades,0,100)+
      numeric('Grau máximo autorizado',prefix+'.approvedGrade',item.approvedGrade,0,100)+'</div>'+
      check('Usar as regras do kit para acesso, preço e Grau grátis da Origem',prefix+'.approvedAccess',item.approvedAccess)+
      powerUsageFields(item,sheet,stats,prefix)+
      '</div></details>';
  }
  content+='<div class="power-price" data-price-detail="'+esc(item.id)+'">'+powerPriceLines(price)+'</div>';
  if (unique) {
    content += input('Nome do Equipamento Único', prefix + '.name', item.name) + '<div class="form-grid two">' +
      select('Formato', prefix + '.equipmentKind', uniqueEquipmentKinds, item.equipmentKind, 'Selecione') +
      select('Poder incorporado', prefix + '.embeddedPower', uniqueEquipmentPowers, item.embeddedPower, 'Selecione') + '</div>' +
      check('Equipamento portado', prefix + '.equipped', item.equipped);
  }
  if(['armadura-egide','garra-de-horus'].includes(key)) content+=check('Em uso',prefix+'.equipped',item.equipped);
  if (key === 'exoesqueleto') content += check('Exoesqueleto em uso', prefix + '.equipped', item.equipped);
  if(attributeOptions(item).length) content+=select('Atributo de '+attributeLabel(item),prefix+'.damageAttribute',attributeOptions(item),item.damageAttribute,'Escolha para este Poder');
  if (spec) {
    if (Number.isFinite(max) && max>1) {
      const approved=sheet.homebrew && item.approvedGrade===max && max>maxPowerGrade({...sheet,homebrew:false},spec);
      const reason=approved?' · autorizado pelo Editor':max===tiers[sheet.tier].grade?' · Tier '+sheet.tier:'';
      content+='<p class="rule-hint">Limite nesta ficha · Grau '+max+reason+'</p>';
    }
    content+='<p class="fine muted">'+manualLink(catalogPath('powers',spec.id),sourceLabel('book',spec.page))+
      (sheet.origin&&!unique&&sheet.freePower!==key?' · '+(inOriginKit(sheet,spec)?'pertence ao kit':'fora do kit'):'')+'</p>';
  }
  return content;
}

function gearFields(item, prefix, spec,sheet) {
  if (spec?.group === 'Armadura') return check('Armadura em uso', prefix + '.equipped', item.equipped);
  if (spec?.group !== 'Arma') return '';
  const melee = item.key === 'arma-marcial';
  const materials = ['kryptonita', 'metal-enesimo', 'promecio'].filter((key) => melee || key !== 'metal-enesimo').map((key) => ({
    id: key, name: equipmentById[key].name + ' · +' + equipmentById[key].pax + ' PAX',
  }));
  const model=item.answers.model || (item.name!==spec.name || item.weaponType?'custom':'');
  return '<div class="form-grid two">' +
    select('Modelo da arma',prefix+'.answers.model',[...Object.keys(weaponModels[item.key]||{}),{id:'custom',name:'Personalizar'}],model,spec.name)+
    (model==='custom'?input('Nome da arma',prefix+'.name',item.name,'placeholder="Como ela se chama?"'):'')+
    select('Material especial', prefix + '.material', materials, item.material, 'Padrão') +
    (melee ? model && model!=='custom'?'<p class="rule-hint">'+esc(item.weaponType)+'</p>':select('Tipo de arma marcial', prefix + '.weaponType', weaponTypes, item.weaponType, 'Selecione') :
      check('Alcance Afastado · +5 PAX', prefix + '.expandedReach', item.expandedReach)) + (sheet.origin==='atlante'&&model!=='Tridente'?check('Arma atlante especializada · soma o Tier ao Ataque',prefix+'.atlante',item.atlante):'') + '</div>';
}

function rowEditor(type, item, sheet, stats) {
  const group = collections[type];
  const spec = group.index[item.key];
  const title = item.name || spec?.name || group.singular + ' personalizado';
  const prefix = type + '.' + item.id;
  const rowId = 'data-list="' + type + '" data-id="' + esc(item.id) + '"';
  const remove = item.granted || ((type==='knowledge'||type==='traits') && stats.gifts[type].has(item.key) && sheet[type].find(t=>t.key===item.key)?.id===item.id) ? '' : '<button class="icon-btn danger" type="button" data-action="remove-row" ' +
    rowId + ' aria-label="' + esc('Remover ' + title) + '">' + icon('trash') + '</button>';
  const reference = type === 'powers' && referenceForPower(item.key).length ? button(spec.detail?'Habilidades e progressão':'Todos os graus', 'power-reference', 'book', 'btn compact',
    'data-id="' + item.key + '" aria-label="' + esc('Consultar habilidades de ' + spec.name) + '"') : '';
  let fields = '';
  let currency = '';
  if (!spec && type !== 'powers') fields += input('Nome', prefix + '.name', item.name);
  if (type === 'powers') {
    const cost = powerQuote(sheet, item, stats.gifts).total;
    currency = (!stats.selected.powers.includes(item)?'Em revisão · fora do total':cost == null ? 'Definir custo' : cost + ' PAX') + ' · Grau ' + item.grade;
    if (!spec) fields += input('Nome', prefix + '.name', item.name);
    fields += powerFields(item, sheet, stats, prefix, spec);
  } else if (type === 'attacks') {
    fields += '<div class="form-grid two">' + numeric('Ajuste sobre o ataque base', prefix + '.attack', item.attack, -100, 100) +
      input('Dano', prefix + '.damage', item.damage, 'placeholder="Ex. 1d6 + 3"') +
      select('Tipo de Dano', prefix + '.damageType', damageTypes, item.damageType, 'Selecione') +
      input('Alcance', prefix + '.reach', item.reach, 'list="attack-reaches" placeholder="Escolha ou digite o alcance"') + '</div>';
    currency = sign(stats.attack + item.attack) + (item.damage ? ' · ' + diceText(item.damage) : '');
  } else {
    currency = quoteResource(sheet, type, item, stats.gifts) + ' PAX';
    if (spec) fields += '<p class="fine muted">' + manualLink(catalogPath(type, spec.id), 'Consultar ' + spec.name) + '</p>';
    if (sheet.homebrew || !spec || item.pax != null) fields += numeric('Custo em PAX', prefix + '.pax', item.pax ?? '', 0, 10000);
    if (type === 'equipment') fields += gearFields(item, prefix, spec,sheet);
  }
  fields += decisions(item,sheet).map(f=>{
    if(item.key==='portador' && f.id==='artifact'){
      const linked=sheet.powers.find(p=>powerById[p.key]?.name===f.value && !inOriginKit(sheet,powerById[p.key]) && !stats.gifts.powers[p.key] && p.key!=='equipamento-unico');
      if(linked) return '<p class="rule-hint">Vinculado a <b>'+esc(f.value)+'</b>. Para trocar, remova esse Artefato em Poderes.</p>';
    }
    if(item.key==='arma-iconica' && f.id==='subject'){
      const weapons=sheet.equipment.filter(w=>equipmentById[w.key]?.group==='Arma' && w.name.trim());
      const selected=item.answers.weaponId;
      return select('Arma Icônica',prefix+'.answers.weaponId',
        [...weapons.map((w,i)=>({id:w.id,name:(i+1)+' · '+w.name})),{id:'custom',name:'Outra arma'}],selected,'Escolha a arma')+
        (selected==='custom'?input('Nome da arma',prefix+'.answers.subject',f.value,'placeholder="Arma fora do equipamento"'):
         '<small class="rule-hint">'+(weapons.length?'A arma vinculada recebe +2 no Ataque e no Dano.':'Adicione uma arma em Equipamentos para calcular o bônus.')+'</small>');
    }
    return decisionInput([f.label,f.options],prefix+'.answers.'+f.id,f.value)+
      (f.effect?'<p class="rule-hint">'+esc(f.effect)+'</p>':'');
  }).join('');
  if(type==='traits'){
    const plan=catalogPlan(sheet,type,item.key,stats);
    if(plan.row) fields+=button('Adicionar '+plan.name+' · '+plan.cost+' PAX','add-row','plus','btn compact',
      'data-list="'+plan.list+'" data-id="'+plan.row.key+'"');
  }
  if(type==='traits' && ['metalutador','atirador-nato'].includes(item.key)){
    const training=stats.powerRows.find(p=>item.key==='atirador-nato'?p.key==='atirador':powerById[p.key]?.name===item.answers.training);
    const shared=item.key==='atirador-nato' && sheet.traits.some(t=>t.key==='metalutador'&&t.answers.training===powerById.atirador.name);
    if(training && !shared) fields+=powerChoices(training,sheet,'powers.'+training.id);
  }
  if(type==='powers'){
    const plan=catalogPlan(sheet,type,item.key,stats);
    if(plan.authorized) fields+='<p class="rule-hint">Portador já aplicado · custo normal por Grau.</p>';
    if(plan.row) fields+=button('Vincular Portador · '+plan.cost+' PAX','add-row','plus','btn compact','data-list="traits" data-id="portador"');
    fields+=powerChoices(selectionPower(item),sheet,prefix);
    const condition=grantCondition(sheet,item);
    const dependency=powerDependency(sheet,item);
    if(dependency) fields+='<p class="rule-hint">'+esc('Homebrew · '+dependency.label+' · '+(dependency.enabled?'Disponível':'Suspenso'))+'</p>';
    if(condition?.custom) fields+='<p class="rule-hint" data-grant-condition="'+esc(item.id)+'">'+esc('Homebrew · '+condition.label+(condition.scope==='all'?' · Poder inteiro · '+(condition.enabled?'Disponível':'Suspenso'):''))+'</p>';
  }
  if (type!=='powers'||!item.limited&&!powerQuote(sheet,item,stats.gifts).limitations.mirrored) {
    const notes=textarea('Detalhes',prefix+'.note',item.note,'rows="2"');
    fields+=item.note||!spec?notes:'<details class="optional-notes"><summary>Adicionar nota</summary>'+notes+'</details>';
  }
  return '<article class="resource-row" tabindex="-1" data-resource="' + esc(item.id) + '"><div class="resource-header"><div><h3 data-row-title="' + type + ':' +
    esc(item.id) + '">' + esc(title) + '</h3><p class="fine"' + (item.granted ? '' : ' data-row-value="' + type + ':' + esc(item.id) + '"') + '>' +
    esc(item.granted ? (type==='powers'?'Concedido · Grau ' + item.grade:'Concedido') : currency) + '</p></div><div class="button-row">' + reference + remove +
    '</div></div>' + fields + (type === 'powers' ? '<details class="learned"><summary>O que posso usar agora?</summary>'+learned(sheet,item,stats).map(([name,text]) =>
      '<p class="rule-hint"><b>'+esc(name)+'</b> '+esc(text)+'</p>').join('')+'</details>' :
      '<p class="rule-hint">'+esc(resourceText(type,spec?.name))+'</p>') + '</article>';
}

function resourcesView(sheet, stats, powersOnly = false) {
  const uniqueOptions = powersOnly ? kitChoices(sheet,stats.gifts.powers).map(p=>({id:p.id,name:p.name+(stats.gifts.powers[p.id]?' · Grau '+(stats.gifts.powers[p.id]+1):'')})) : [];
  const free = select('Grau gratuito do Kit de Poderes', 'freePower', [...uniqueOptions,{id:'sem-beneficio',name:'Prefiro seguir sem o Grau gratuito'}], sheet.freePower, uniqueOptions.length ? 'Escolha um Poder' : 'Confira sua Origem');
  const granted=Object.entries(stats.gifts.powers).filter(([key])=>powerById[key]).map(([key,grade])=>powerById[key].name+' · Grau '+grade);
  const freeRow=stats.powerRows.find(row=>row.key===sheet.freePower);
  const included=stats.gifts.powers[sheet.freePower]||0;
  const originGift=originById[sheet.origin]?.gift;
  const source=included===1 && sheet.originGift===sheet.freePower && originGift?.powers.includes(sheet.freePower)?originGift.label:'outros benefícios';
  const applied=freeRow && freeRow.pax==null && freeRow.grade>included && uniqueOptions.some(o=>o.id===freeRow.key);
  const kitHint=!sheet.origin?'Escolha a Origem para liberar a lista do kit.':sheet.freePower==='sem-beneficio'?'Você dispensou o Grau gratuito. Para usá-lo, escolha um Poder na lista.':
    applied?'Em '+powerById[freeRow.key].name+', '+(included?'você recebe '+(included+1)+' Graus gratuitos ('+included+' de '+source+' e 1 do kit).':'o kit concede 1 Grau gratuito.')+
      (freeRow.grade===included+1?' Você não paga PAX por esse Poder.':' A cobrança começa no Grau '+(included+2)+'.'):
    granted.length?'Você já recebeu '+granted.join(', ')+'. O Grau do kit é extra. Se um desses Poderes aparecer na lista, você pode usar o Grau grátis nele ou escolher outro Poder.':
    'O primeiro Grau do Poder escolhido sai de graça. O preço dos próximos aparece no próprio Poder.';
  const help={knowledge:'Conhecimentos dão opções em situações específicas, como investigar uma pista.',traits:'Traços são características especiais. Confira os requisitos em Ver efeitos antes de escolher.',equipment:'Marque a armadura que está usando para aplicar os bônus. Armas entram nos ataques automaticamente.'};
  return Object.entries(collections).filter(([type]) => (type === 'powers') === powersOnly).map(([type, config]) => {
    const rows = type === 'powers' ? stats.powerRows : sheet[type];
    const talents = type === 'knowledge' ? stats.gifts.knowledge : type === 'traits' ? stats.gifts.traits : new Set();
    const gifted = [...talents].filter((id) => !rows.some((item) => item.key === id));
    const addBtn = button('Adicionar', 'open-catalog', 'plus', 'btn compact', 'data-list="' + type + '" aria-label="Adicionar ' + config.singular + '"');
    const perene = type === 'knowledge' && (stats.gifts.traits.has('perene') || sheet.traits.some(({ key }) => key === 'perene'));
    return section(config.name, help[type]||'',
      (type === 'powers' ? '<p class="kit-note">'+esc(kitHint)+'</p>' + free : '') +
      (type === 'attacks' ? '<p class="fine">A Torre já lista ataques desarmados, armas e ataques de Poderes reconhecidos. Adicione só os que faltarem em Ataques e defesas na revisão.</p><datalist id="attack-reaches">' + reachOptions.map((value) => '<option>' + value + '</option>').join('') + '</datalist>' : '') +
      (type==='knowledge'&&(talents.has('tecnologia')||rows.some(k=>k.key==='tecnologia'))?
        select('Tecnologia · Apetrecho desta Edição','scene.techGadget',equipment.filter(k=>k.group==='Apetrecho'),sheet.scene.techGadget,'Escolha sem gastar PAX'):'')+
      (perene ? select('Conhecimento gratuito de Perene', 'pereneKnowledge', pereneKnowledge.map((id) => knowledgeById[id]),
        sheet.pereneKnowledge, 'Escolha um Conhecimento') : '') +
      gifted.map(key=>{
        if(type==='traits' && ['motorista-fantastico','atirador-nato','arma-iconica'].includes(key))
          return rowEditor(type,{key,id:'grant-'+key,answers:{},note:'',granted:true},sheet,stats);
        const name=config.index[key].name;
        const prompts=decisions({key},sheet);
        return '<div class="resource-row" data-resource="grant-'+key+'"><details class="learned"><summary>'+esc(name)+' · concedido</summary><p>'+esc(resourceText(type,name))+'</p></details>'+
          prompts.map(f=>decisionInput([f.label,f.options],type+'.grant-'+key+'.answers.'+f.id,'')).join('')+'</div>';
      }).join('')+
      (rows.length ? '<div class="resource-list">' + rows.map((item) => rowEditor(type, item, sheet, stats)).join('') + '</div>' :
        ''), config.glyph, addBtn);
  }).join('');
}

function tracker(label, key, value, description, min = 0, max = 100000) {
  const minus = 'data-key="' + key + '" data-delta="-1" aria-label="Diminuir ' + label + '"' + (Number(value) <= min ? ' disabled' : '');
  const plus = 'data-key="' + key + '" data-delta="1" aria-label="Aumentar ' + label + '"' + (Number(value) >= max ? ' disabled' : '');
  return '<div class="tracker"><span>' + esc(label) + '</span><div class="track-number">' +
    button('Diminuir ' + label, 'track', 'minus', 'icon-btn icon-only', minus) +
    '<button type="button" class="track-value" data-action="edit-counter" data-key="'+esc(key)+'" data-min="'+min+'" data-max="'+max+'" data-value="'+Number(String(value).replace('−','-'))+'" aria-label="Editar '+esc(label)+', '+esc(value)+'">'+esc(value)+'</button>' +
    button('Aumentar ' + label, 'track', 'plus', 'icon-btn icon-only', plus) +
    '</div><small>' + esc(description) + '</small></div>';
}

function playView(sheet, base, crisisLocked, undo) {
  const stats=combatValues(sheet,base);
  const choices = recoverChoices(sheet, stats);
  let recoveryHint = '';
  if (sheet.scene.recovered) recoveryHint = 'Recuperação já usada nesta cena.';
  else if (sheet.scene.statuses.includes('Exausto')) recoveryHint = 'Exausto impede recuperar Determinação.';
  else if (actionsForTurn(sheet) === 0) recoveryHint = 'Seu herói está sem condições de agir.';
  else if (stats.currentDeterm >= stats.maxDeterm) recoveryHint = 'Determinação já está no máximo.';
  else if (!choices.length) recoveryHint = 'Recuperar-se exige pelo menos uma Ação disponível.';
  const automatic = stats.currentDeterm === 0 && !sheet.scene.statuses.includes('Vulnerável');
  const active = [...new Set([...sheet.scene.statuses,...powerState(sheet,stats),...(stats.quickDraw&&!sheet.scene.firstAttackDone?['Saque Rápido · primeiro ataque com Vantagem']:[]),...(sheet.scene.sensoryPenalty?['Desvantagem na próxima rolagem']:[]), ...(automatic ? ['Vulnerável'] : [])])];
  const recoveryPenalty = sheet.scene.recoveryActions * 5;
  const temporary=sheet.scene.environment.temporary.map(item=>{
    const path='temporary.'+item.id;
    const fields=(attributeOptions(item).length?select('Atributo de '+attributeLabel(item),path+'.damageAttribute',attributeOptions(item),item.damageAttribute,'Escolha o Atributo'):'')+
      decisions(item,sheet).map(f=>decisionInput([f.label,f.options],path+'.answers.'+f.id,f.value)).join('')+powerChoices(item,sheet,path);
    return fields?section(powerById[item.key].name,'Escolhas válidas até o fim da Cena.',fields,'zap'):'';
  }).join('');
  const validEffects=new Set(activeSceneEffects(sheet.scene.effects));
  const accessControls=base.selected.powers.flatMap(item=>{
    const condition=grantCondition(sheet,item);
    const configuration=powerConfiguration(sheet,item);
    if(!condition&&!configuration) return [];
    const inaccessible=!canChangePowerAccess(sheet,item);
    const configurationUnavailable=inaccessible||!stats.powerRows.some(row=>row.id===item.id)||!powerEnabled(sheet,item);
    const canSpend=n=>!n||!!actionsForTurn(sheet)&&(sheet.scene.mode==='livre'||sheet.scene.actions>=n);
    const actionText=n=>n+(n===1?' Ação':' Ações');
    const toggle=condition?.enabled?'Encerrar acesso':condition?.actions?'Ativar · '+actionText(condition.actions):'Marcar condição cumprida';
    const switchCost=configuration?.actions;
    const limit=configuration?.used?'Configuração já trocada neste Turno.':switchCost!=null&&!canSpend(switchCost)?'Ações insuficientes para trocar.':'';
    return ['<div class="scene-grant"><p><strong>'+esc(item.name||powerById[item.key]?.name||'Poder')+
      '</strong>'+(condition?' · '+esc(condition.label+(condition.scope==='all'?' · '+(condition.enabled?'Disponível':'Suspenso'):'')):'')+'</p>'+
      (condition?'<div class="button-row">'+
        button(toggle,'scene-grant',null,'btn compact','data-id="'+esc(item.id)+'" aria-pressed="'+condition.enabled+'"'+
          (inaccessible||!condition.enabled&&!canSpend(condition.actions)?' disabled':''))+'</div>':'')+
      (configuration&&!configurationUnavailable?
        '<form class="power-config" data-grant-switch="'+esc(item.id)+'"><label class="field">Configuração do Poder'+
        '<input name="configuration" maxlength="100" required value="'+esc(configuration.name)+'"'+(limit?' disabled':'')+'></label>'+
        (limit?'<p class="fine muted">'+esc(limit)+'</p>':
          '<button type="submit" class="btn compact">'+esc(switchCost?'Trocar · '+actionText(switchCost):'Trocar configuração')+'</button>')+
        '</form>':'')+'</div>'];
  }).join('');
  const linkedEquipment=sheet.homebrew?base.selected.powers.filter(item=>item.requiredEquipped).flatMap(item=>equippedDependencies(sheet,item).filter(target=>target.id===item.requiredEquipped)):[];
  const equipmentControls=[...new Map(linkedEquipment.map(target=>[target.id,target])).values()].map(target=>check(target.name+' em uso',target.type+'.'+target.id+'.equipped',target.row.equipped)).join('');
  const canTrackFlight=sheet.scene.airborne||stats.powerGrade('voo')||
    sheet.homebrew&&stats.powerRows.some(item=>[item.offenseBlockedWhen,...item.usageLimits.filter(rule=>rule.ability).map(rule=>rule.when)]
      .some(when=>when==='airborne'||when==='ground'));
  const flightControl=canTrackFlight?'<div class="button-row">'+button(sheet.scene.airborne?'Marcar em solo':'Marcar em voo',
    'scene-flight',null,'btn compact','aria-pressed="'+sheet.scene.airborne+'"')+'</div>':'';
  const effectActions=section('Efeitos em cena','Registre mudanças que ainda dependem das escolhas do Editor.',
    '<div class="button-row">'+button('Registrar efeito','combat-dialog','plus','btn','data-id="effect"')+'</div>'+
    sheet.scene.effects.map(effect=>'<p><strong>'+esc(effect.name)+'</strong> · '+esc([
      effect.source,effect.target&&effect.target+' '+sign(effect.delta),effect.edgeKind&&effect.edgeDirection&&
      (effect.edgeDirection>0?'Vantagem':'Desvantagem')+' em '+edgeKinds[effect.edgeKind],effect.once?'Próxima rolagem':'',['turn','round'].includes(effect.window)?effect.remaining+' '+effectWindows[effect.window]:effectWindows[effect.window],
      !validEffects.has(effect)?'Fonte já registrada. Confira as duas entradas.':'',
      effect.power&&!stats.powerGrade(effect.power)?'Suspenso com o Poder':'',effect.note].filter(Boolean).join(' · '))+' '+
      button('Editar efeito','scene-edit-effect',null,'btn compact','data-id="'+esc(effect.id)+'"')+' '+
      button('Encerrar efeito','scene-end-effect',null,'btn compact','data-id="'+esc(effect.id)+'"')+'</p>').join('')+
    equipmentControls+accessControls+flightControl+(stats.martialRestricted?'<p class="fine muted">Benefícios ofensivos de Artes Marciais suspensos · '+esc(stats.martialRestriction)+'</p>':'')+(base.selected.powers.length?'<details data-disclosure="scene-powers"><summary>Suspender ou devolver um Poder</summary><div class="button-row">'+
      [...new Set(base.selected.powers.map(row=>row.key))].filter(key=>powerById[key]).map(key=>button(
        (sheet.scene.blockedPowers.includes(key)?'Restaurar ':'Suspender ')+powerById[key].name,'scene-block-power',null,'btn compact','data-id="'+key+'"')).join('')+
      '</div></details>':''),'zap');
  const reference='<details class="hero-help" data-disclosure="hero-reference"><summary>Consultar habilidades e efeitos</summary><div class="visual-sheet">'+printableSheet(sheet,base,true)+'</div></details>';
  const shortcuts = '<nav class="table-nav" aria-label="Atalhos da mesa">' +
    [['turn','Turno'],['roll','Combate'],['health','Condições'],['manage','Reiniciar'],['notes','Notas']]
      .map(([id,label])=>button(label,'table-jump',null,'table-link','data-id="'+id+'"')).join('') + '</nav>';
  return shortcuts + section('Painel de mesa', 'Toque no número para digitar um valor ou use − e + para mudar de um em um.',
    select('Tipo de Cena', 'scene.mode', [{ id: 'combate', name: 'Combate' }, { id: 'resgate', name: 'Resgate' }, { id:'livre', name:'Investigação ou Cena livre' }], sheet.scene.mode) +
    '<div class="track-grid">' +
    tracker('Determinação atual', 'current', stats.currentDeterm, 'Máximo da ficha · ' + stats.maxDeterm) +
    tracker('Pontos de Roteiro', 'points', sheet.scene.points, 'Use para mudar a história', 0, 999) +
    (sheet.scene.mode==='livre' ? '' : tracker('Ações', 'actions', sheet.scene.actions, 'Restam neste turno', 0, actionsForTurn(sheet))) + '</div>' +
    '<div class="button-row">' + (sheet.scene.mode==='livre'?'':button('Novo turno', 'turn', 'history', 'btn') +
    button('Recuperar-se', 'recover', 'plus', 'btn', choices.length ? '' : 'disabled')) +
    button('Gastar Ponto de Roteiro', 'combat-dialog', 'star', 'btn', 'data-id="plot"' +
      (sheet.scene.points && !crisisLocked ? '' : ' disabled')) +
    '</div>' +
    (undo ? '<div class="button-row">' +
      button('Desfazer alteração da ficha', 'undo', 'history', 'btn', 'data-scope="sheet:' + esc(sheet.id) + '"') + '</div>' : '') +
    (sheet.scene.mode==='livre'?'':'<p class="fine muted">Quando chegar sua vez, Novo turno repõe as Ações e aplica efeitos como Sangrando. '+manualLink(rulePath('Iniciativa, Turno e Rodada'),'Turnos e rodadas')+'</p>') +
    (!sheet.scene.points || crisisLocked ? '<p class="fine muted">'+(crisisLocked?'A Crise está ativa. Você poderá voltar a gastar Pontos de Roteiro quando o Editor iniciar a próxima Edição no Dado de Crise.':'Você precisa de 1 Ponto de Roteiro para gastar.')+' '+manualLink(rulePath('Pontos de Roteiro'),'Como ganhar e usar')+'</p>':'') +
    (recoveryHint ? '<p class="fine muted">' + recoveryHint + '</p>' : '') +
    (recoveryPenalty ? '<p class="fine muted">Recuperar-se acrescentou −' + recoveryPenalty +
      ' à penalidade dos ataques restantes neste Turno.</p>' :
      sheet.scene.recoveryTurn ? '<p class="fine muted">Conte uma penalidade de −5 por Ação gasta em Recuperar-se neste Turno.</p>' : ''), 'target') +
    combatPanel(sheet, stats, reference) + effectActions +
    section('Condições e Status', 'Marque a Condição que você recebeu. As anteriores entram junto. Desmarque para remover essa e as seguintes. Para efeitos como Sangrando, abra Marcar Status.',
      (sheet.extraConditions ? tracker('Caixas adicionais marcadas', 'extra', sheet.scene.extraMarked,
        sheet.scene.conditions.length ? 'Desmarque a trilha normal primeiro' : 'Cansado adicionais',
        sheet.scene.conditions.length ? sheet.extraConditions : 0, sheet.extraConditions) : '') +
      '<div class="condition-grid">' + conditions.map((name) =>
      '<label class="checkbox condition"><input type="checkbox" data-condition="' + esc(name) + '" ' +
      (sheet.scene.conditions.includes(name) ? 'checked' : '') + '> ' + esc(name) + '</label>').join('') + '</div>' +
      (active.length ? '<div class="badges">' + active.map((name) => badge(name + (name === 'Vulnerável' && automatic ? ' · sem Determinação' : ''), 'gold')).join('') + '</div>' : '') +
      '<details class="row-disclosure status-options" data-disclosure="status-' + esc(sheet.id) + '"><summary>Marcar Status · livro básico, pp. 216–217</summary><div class="status-grid">' +
      statuses.map((name) => '<label class="checkbox"><input type="checkbox" data-status="' + esc(name) + '"' +
        (sheet.scene.statuses.includes(name) ? ' checked' : '') + '> ' + esc(name) + '</label>').join('') + '</div></details>' +
      textarea('Outros efeitos e duração', 'scene.status', sheet.scene.status, 'rows="3"') +
      (active.length || sheet.scene.status || sheet.scene.conditions.length || sheet.scene.extraMarked ?
        '<div class="button-row">' +
        (sheet.scene.statuses.length || sheet.scene.status ? button('Limpar Status e efeitos', 'clear-statuses', 'x', 'btn compact') : '') +
        (sheet.scene.conditions.length || sheet.scene.extraMarked ? button('Limpar Condições', 'clear-conditions', 'x', 'btn compact') : '') + '</div>' : '') +
      (sheet.expansion ? tracker('Reputação do grupo', 'reputation', sign(sheet.scene.reputation), 'Vanguard Bay · de −3 a +3', -3, 3) : ''), 'shield') +
    originPanel(sheet,stats) + temporary + gadgetPanel(sheet, stats, tracker) +
    section('Reiniciar e ajustar', 'Escolha o que quer renovar. A ficha e as anotações ficam guardadas.',
      '<div class="restart-list" data-scene-flow>' + [
        [button('Novo turno','turn','history','btn'),'Chegou sua vez? Recupere as Ações e zere a penalidade de ataques. Efeitos do início do turno também acontecem.'],
        [button('Encerrar cena','combat-dialog','check','btn','data-id="scene"'),'Termine a cena atual para renovar habilidades e encerrar efeitos temporários.'],
        [button('Interlúdio','interlude','book','btn'),'O grupo descansou? Escolha como foi a pausa para recuperar Determinação e tratar Condições.'],
        [button('Nova Edição','combat-dialog','history','btn','data-id="edition"'),'Renove os usos por Edição e os Apetrechos. Os Pontos de Roteiro voltam a zero.'],
        [button('Corrigir valores e usos','combat-dialog','settings','btn','data-id="correct"'),'Marcou algo errado? Ajuste só o que precisa, sem avançar o jogo.'],
        [button('Reiniciar toda a mesa','combat-dialog','trash','btn danger','data-id="reset"'),'Limpe o jogo deste herói, inclusive o histórico. Você vai confirmar antes.']
      ].map(([action,hint])=>'<div>'+action+'<p class="fine muted">'+hint+'</p></div>').join('')+'</div>' +
      (undo ? button('Desfazer última alteração', 'undo', 'history', 'btn', 'data-scope="sheet:' + esc(sheet.id) + '"') : ''),'settings') +
    section('Ataques e anotações', '',
      (stats.swarm||stats.energyForm?'<p>Saia da forma atual para atacar.</p>':
        '<ul class="attack-list">'+attackOptions(sheet,stats).map(a=>'<li><b>'+esc(a.label)+'</b><span>'+esc(attackText(a))+'</span></li>').join('')+'</ul>') +
      textarea('Anotações', 'notes', sheet.notes, 'rows="6" placeholder="Pistas, nomes e planos para lembrar depois"') +
      button('Limpar anotações','clear-notes','trash','btn subtle'), 'book');
}

const stepTitle = (id) => tabs.find(([key]) => key === id)?.[1];
const stepRules = {
  tier: ['Compras e limites do Tier'], origin: ['Kit de Poderes e Origem'], archetype: ['Arquétipos e Habilidades'],
  stats: ['O que cada Atributo faz'], powers: ['Grau, ativação e custo', 'Kit de Poderes e Origem'],
  resources: ['Conhecimentos e Traços', 'Artefatos, Tecnologia e Equipamento Único'],
  identity: ['Tipos de Limitação', 'Sete tipos de missão'], play: ['Iniciativa, Turno e Rodada', 'Recuperação de Cena'],
};
const reviewLink = (issue, label, style = 'btn compact') => button(label, 'sheet-tab', null, style,
  'data-id="' + issue.step + '"' + (issue.resource ? ' data-resource="' + esc(issue.resource) + '"' : '') + (issue.field ? ' data-target="'+esc(issue.field)+'"' : ''));

export function sheetGuide(issues, id) {
  if (id === 'review' || id === 'play') return '';
  const current = issues.filter((issue) => issue.step === id);

  return current.length ? '<ul class="step-issues">' + current.map((issue,i) => '<li>' + (i===0?'<strong>Próximo passo</strong>':'') + esc(issue.message) +
    (issue.resource || issue.field ? ' ' + reviewLink(issue, issue.field ? 'Preencher' : 'Abrir item') : '') + '</li>').join('') + '</ul>' :
    '';
}

export function suggestedSheetStep(sheet) {
  const issues = sheetReview(sheet);
  return tabs.find(([id]) => issues.some(({ step }) => step === id))?.[0] ?? 'review';
}

function reviewView(sheet, stats, issues) {
  const ready = !issues.length;

  const reminders = sheet.freePower==='sem-beneficio' ? '<p>Você decidiu seguir sem o Grau gratuito do kit.</p>'+reviewLink({step:'powers',field:'freePower'},'Mudar escolha') : '';
  const prices='<details><summary>Custo dos Poderes</summary><div class="power-review-list">'+stats.selected.powers.map(item=>
    '<div class="manual-rule"><strong>'+esc(item.name||powerById[item.key]?.name||'Poder')+'</strong><div class="power-price">'+
    powerPriceLines(powerQuote(sheet,item,stats.gifts),true)+'</div></div>').join('')+'</div></details>';
  return section(ready ? 'Ficha pronta para a mesa' : 'O que falta na ficha', '',
    reminders + (ready ? '<p>Para mudar uma escolha, selecione a etapa acima. Para jogar ou consultar a ficha, use o menu no topo da tela.</p>' :
      tabs.map(([step,title]) => {
        const group=issues.filter(issue=>issue.step===step);
        if(!group.length) return '';
        return '<h3 class="review-group">'+esc(step==='review'?'Orçamento e limites':title)+'</h3><ul class="review-list">' + group.map((issue) =>
        '<li class="warning"><div><span>' + esc(issue.message) + '</span></div>' +
        (issue.step === 'review' ? '<div class="button-row">' + ['stats', 'powers', 'resources'].map((step) =>
          reviewLink({ step }, stepTitle(step))).join('') + '</div>' : reviewLink(issue, issue.field?'Abrir campo':issue.resource?'Abrir item':'Editar etapa')) + '</li>').join('') + '</ul>';
      }).join('')) +
    (stats.selected.powers.length?prices:'')+'<div class="button-row review-actions">' + (ready ? '' :
      '<details class="file-tools"><summary>Ajustar estado de mesa</summary><div class="button-row">' +
      button('Corrigir estado de mesa', 'combat-dialog', 'settings', 'btn', 'data-id="correct"') +
      button('Limpar estado de mesa', 'combat-dialog', 'trash', 'btn', 'data-id="reset"') + '</div></details>') +
    button(ready ? 'Exportar ficha JSON' : 'Exportar rascunho JSON', 'export-one', 'download', 'btn') +
    '<a href="/manual#criar" class="btn">Guia de criação</a></div>', ready ? 'check' : 'alert');
}

export function summary(stats) {
  return '<div class="summary-stat"><span>PAX gastos</span><strong data-stat="spent">' + countText(stats.spent) + '</strong></div>' +
    '<div class="summary-stat"><span>Orçamento</span><strong data-stat="budget">' + stats.budget + '</strong></div>' +
    '<div class="summary-stat ' + (stats.left < 0 ? 'over' : '') + '" id="pax-balance"><span>PAX restantes</span><strong data-stat="left">' + countText(stats.left) +
    '</strong></div>';
}

export function sheetView(sheet, tab, crisisLocked = false, undo = false) {
  const stats = calculate(sheet);
  const issues = sheetReview(sheet, stats);
  if (['play','pdf'].includes(tab) && issues.length) tab = 'review';
  const step = Math.max(0, tabs.findIndex(([id]) => id === tab));
  const [id, title, , hint] = tabs[step];
  const mode = ['play','pdf'].includes(id) ? id : 'edit';
  const navigation = '<nav class="sheet-modes" aria-label="Modo da ficha">' +
    '<a href="/fichas">‹ Fichas</a>' +
    [['edit','Editar'],['play','Acompanhar'],['pdf','Ver PDF']].map(([key,label])=>
      '<button type="button" data-action="sheet-tab" data-id="'+key+'"'+(mode===key?' aria-current="page"':'')+
      (issues.length&&key!=='edit'?' disabled':'')+'>'+label+'</button>').join('')+'</nav>';
  if(mode==='pdf') return navigation+'<section data-stage="pdf" class="document-view"><div class="document-tools"><div><h1>Prévia do PDF</h1><p>Baixe a ficha em A4 ou envie para a impressora.</p></div>'+
    '<div class="button-row">'+button('Baixar PDF','download-pdf','download','btn primary')+button('Imprimir','print','print','btn')+'</div>'+'</div>'+printableSheet(sheet,stats)+'</section>';
  if(mode==='play') return navigation+'<div class="editor-layout session-view" data-stage="play"><div class="editor-content"><header class="session-title"><h1 id="sheet-title">'+esc(sheet.name)+'</h1><span id="save-label" class="save-label"></span></header>'+
    playView(sheet,stats,crisisLocked,undo)+'</div></div>';
  const content = {
    tier: () => tierView(sheet), origin: () => characterOriginView(sheet), archetype: () => archetypeView(sheet),
    stats: () => statsView(sheet, stats), powers: () => resourcesView(sheet, stats, true),
    resources: () => resourcesView(sheet, stats), identity: () => identityView(sheet),
    review: () => reviewView(sheet, stats, issues),
  }[id]();
  const go = (target, label, style) => button(label, 'sheet-tab', null, style, 'data-id="' + target + '"');
  const progress = step < 7 ? '<div class="step-meter" aria-hidden="true">' +
    tabs.slice(0,7).map((_,i)=>'<i class="'+(i===step?'current':i<step?'past':'')+'"></i>').join('')+'</div>' : '';
  const guidance = id==='review' && issues.length ? 'Resolva os itens abaixo para liberar o jogo e a impressão. Você pode guardar o rascunho agora.' : hint;
  const stepNav = '<div class="sheet-step-picker">' + progress + '<label class="field"><span>' + (step < 7 ? 'Etapa ' + (step + 1) + ' de 7' : 'Etapa da ficha') + '</span><select id="sheet-step"' + (guidance ? ' aria-describedby="sheet-step-hint"' : '') + '>' +
    tabs.filter(([key]) => !['play','pdf'].includes(key)).map(([key, name], index) =>
      '<option value="' + key + '"' + (key === id ? ' selected' : '') + '>' + (index < 7 ? (index + 1) + '. ' : '') + name + '</option>').join('') +
    '</select></label>' + (guidance ? '<p id="sheet-step-hint">' + esc(guidance) + '</p>' : '') +
    (stepRules[id] ? '<details class="step-reading"><summary>Consultar as regras desta etapa</summary><div class="context-rules">' + stepRules[id].map((title) => manualLink(rulePath(title), title)).join('') + '</div></details>' : '') + '</div>' +
    (step < 7 ? '<div id="sheet-step-guide">' + sheetGuide(issues, id) + '</div>' : '');
  const stepButtons = '<nav class="sheet-step-buttons" aria-label="Etapas da ficha">' +
    (step > 0 ? go(tabs[step - 1][0], 'Voltar para ' + tabs[step - 1][1], 'btn') : '') +
    (step < 7 ? go(tabs[step + 1][0], step === 6 ? 'Revisar ficha' : 'Continuar para ' + tabs[step + 1][1], 'btn primary') : '') +
    '</nav>';
  return navigation + '<p class="mode-hint fine muted"'+(!issues.length||id==='review'?' hidden':'')+'>Para acompanhar o jogo ou abrir o PDF, conclua os itens indicados em '+button('Revisão','sheet-tab',null,'inline-link','data-id="review"')+'.</p>' +
    '<section class="editor-banner"><img src="' + art.fichas.image + '" alt=""><div class="editor-title">' +
    '<p class="eyebrow gold">FICHA DE HERÓI</p><h1 id="sheet-title">' + esc(sheet.name || 'Novo herói') + '</h1><p>' +
    ['Tier ' + sheet.tier + ' · ' + tiers[sheet.tier].name, originById[sheet.origin]?.name, archetypeById[sheet.archetype]?.name].filter(Boolean).map(esc).join(' · ') + '</p></div>' +
    '<div class="button-row editor-actions">' + button(sheet.favorite ? 'Favorita' : 'Favoritar', 'favorite', 'star', 'btn compact', 'aria-pressed="' + sheet.favorite + '"') +
    (undo && id !== 'play' ? button('Desfazer alteração da ficha', 'undo', 'history', 'btn compact', 'data-scope="sheet:' + esc(sheet.id) + '"') : '') +
    button('Duplicar', 'duplicate', 'copy', 'btn compact') + button('Planejar evolução','build-plan',null,'btn compact') + '</div></section>' +
    stepNav + '<div class="editor-layout" data-stage="'+id+'"><div class="editor-content">' + content + stepButtons + '</div><aside class="editor-side"><section class="panel sticky-summary">' +
    '<div class="row-heading"><h2>Orçamento da ficha</h2></div><div class="summary-row">' + summary(stats) + '</div>' +
    '<span id="save-label" class="save-label">' + icon('check') + ' Salva neste navegador</span>' +
    (id==='review'?'':'<div class="summary-actions">'+button('Revisar ficha', 'sheet-tab', 'check', 'btn primary', 'data-id="review"')+'</div>') +
    '<details class="file-tools"><summary>Gerenciar arquivo</summary><div class="summary-actions">' +
    (id==='review'?'':button('Exportar JSON', 'export-one', 'download', 'btn')) + button('Excluir ficha', 'delete-sheet', 'trash', 'btn subtle danger') + '</div></details></section></aside></div>';
}

export function printableSheet(sheet, base = calculate(sheet), effectsOnly = false) {
  const stats=combatValues(sheet,base);
  const issues=effectsOnly?[]:sheetIssues(sheet,base);
  const row = (key, value) => value ? '<div class="print-fact"'+(String(key).length+String(value).length>120?' data-wide':'')+'><b>' + esc(key) + '</b><span>' + esc(value) + '</span></div>' : '';
  const block = (name, body) => body ? '<section class="print-block" data-topic="'+esc(name)+'"><h3>' + esc(name) + '</h3>' + body + '</section>' : '';
  const detail = (title, text, source = '') => '<div class="printed-detail"'+(String(title).length+String(text).length>320?' data-wide':'')+'>' +
    (source ? '<div class="entry-title"><b>'+esc(title)+'</b><small>'+esc(source)+'</small></div>' : '<b>'+esc(title)+'</b>') +
    (text ? '<p>' + esc(text) + '</p>' : '') + '</div>';
  const abilityDetail = (title,text) => {
    const ref = title.match(/ · ((?:Grau \d+ · )?p\. [\d–-]+)$/);
    return ref ? detail(title.slice(0,ref.index),text,ref[1]) : detail(title,text);
  };
  const list = type => base.selected[type].map(item => {
    const name = collections[type].index[item.key]?.name;
    return detail(item.name || name || collections[type].singular, [decisionText(item,sheet),resourceText(type,name),item.note].filter(Boolean).join('\n'));
  }).join('');
  const has = name => sheet.skills.includes(name);
  const defenses=defenseValues(sheet,stats);
  const abilities=combatAbilities(sheet,stats);
  const defensive=abilities.filter(a=>(a.reaction && !['block','dodge'].includes(a.id)) || a.id==='brace');
  const defensesText=defensive
    .map(a=>detail([a.name,a.reaction?'Reação':a.actions+(a.actions===1?' Ação':' Ações'),a.det+' DET',a.disabled?'indisponível agora':''].filter(Boolean).join(' · '),
      defenses[a.id]?'Defesa '+defenses[a.id]+' contra ataques à distância.':a.note)).join('');
  const rolls=attackOptions(sheet,stats);
  const cards = content => content ? '<div class="attack-cards">'+content+'</div>' : '';
  const attacks=stats.swarm||stats.energyForm ? detail('Ataques suspensos','Saia da forma atual para voltar a atacar.') :
    rolls.map(a=>detail(a.label,attackText(a))).join('');
  const applied = (stats.effects || []).map(line=>{
    const [source,...effect]=line.split(/ [•·] /);
    return detail(source,effect.join(' · '));
  });
  if(stats.naturalWeaponBonus) applied.push(detail('Armas Naturais','+'+stats.naturalWeaponBonus+' no Ataque desarmado e com armas naturais.'));
  if(sheet.origin==='meta-animal') applied.push(detail('Adaptação Superior','+1 no Dano com presas, garras ou chifres.'));
  const piercing=rolls.find(a=>a.id==='natural')?.ignore;
  if(piercing) applied.push(detail('Rasgar Armadura','Presas e garras ignoram '+piercing+' de RD do alvo.'));
  const techniques=new Set();
  const covered=new Set(['Armas Naturais','Disparo Amplificado','Pugilista','Artista Marcial','Fortificação Corporal','Rasgar Armadura',...defensive.map(a=>a.name)]);
  if(stats.powerGrade('superforca')) covered.add('Golpe Poderoso');
  if(stats.precise) covered.add('Golpe Preciso');
  for(const item of stats.powerRows){
    if(!powerEnabled(sheet,item)) continue;
    for(const [,text,rule] of learned(sheet,item,stats,{availableOnly:true})){
      if(!rule || covered.has(rule.title) || !/acert|ataqu|atac|dano|defesa|bloque|esquiv|\bRD\b|golpe|contra-at|projétil|protej|proteç|barreira|reação/i.test(rule.title+' '+text)) continue;
      if(rolls.some(a=>a.label.split(' · ').includes(rule.title))) continue;
      techniques.add(rule.title+' (p. '+rule.page+')');
    }
  }
  const combatExtras=[];
  for(const skill of sheet.skills){
    const spec=archetypeById[sheet.archetype];
    if(/ataque|dano|defesa|bloqueio|esquiva/i.test(skillText(spec,skill))) combatExtras.push(skill+' (p. '+spec.page+')');
  }
  for(const [group,byId] of [['knowledge',knowledgeById],['traits',traitById]]){
    for(const key of new Set([...stats.gifts[group],...sheet[group].map(t=>t.key)])){
      const name=byId[key]?.name;
      if(!name||['arma-iconica','atirador-nato'].includes(key)) continue;
      const text=resourceText(group,name);
      if(/ataque|dano|defesa|bloqueio|esquiva/i.test(text)) combatExtras.push(name+' '+(text.match(/\(p\. [^)]+\)$/)?.[0]||''));
    }
  }
  const extra = [
    sheet.archetype==='detetive' && row('Caso em aberto',sheet.detectiveCase),
    sheet.archetype==='detetive' && row('Como afeta o herói',sheet.caseImpact),
    sheet.archetype==='campeao-do-amanha' && row('Código escolhido',sheet.conductCode),
    sheet.archetype==='revolucionario' && row('Manifesto',sheet.manifesto),
    has('Criado em Laboratório') && row('Conhecimento de laboratório',knowledgeById[sheet.labKnowledge]?.name),
    grantedOptions(sheet).includes(sheet.skillPower) && row('Poder concedido',powerById[sheet.skillPower]?.name),
    has('Cobaia Número 10') && row('Aliado',sheet.experimentAlly),
    has('Herança Real') && row('Herança',sheet.royalForm+' · '+(powerById[sheet.royalPower]?.name || '')),
    has('Passos Ancestrais') && sheet.legacySkill && detail(sheet.legacySkill,skillText(archetypes.find(a=>a.skills.includes(sheet.legacySkill)),sheet.legacySkill)),
  ].filter(Boolean).join('');
  const origin = originById[sheet.origin];
  const archetype = archetypeById[sheet.archetype];
  const activeStatuses = new Set([...sheet.scene.statuses,...originEffects(sheet),...powerState(sheet,stats)]);
  if(sheet.scene.sensoryPenalty) activeStatuses.add('Desvantagem na próxima rolagem');
  if (sheet.scene.sceneUses.includes('feral')) activeStatuses.add('Fúria Feral até o fim da Cena');
  if (stats.currentDeterm === 0) activeStatuses.add('Vulnerável');
  const originChoices = [row(origin?.gift?.label || 'Benefício',origin?.gift && powerById[sheet.originGift]?.name),
    row('Conhecimento de Origem',['humano','clone'].includes(sheet.origin) && knowledgeById[sheet.originKnowledge]?.name),
    row('Traço de Origem',sheet.origin==='humano' && traitById[sheet.humanTrait]?.name),
    row('Tradição',sheet.origin==='homo-magi' && powerById[sheet.magicTradition]?.name),row('Grau gratuito do kit', sheet.freePower==='sem-beneficio'?'Dispensado pelo jogador':powerById[sheet.freePower]?.name), row('Melhoria de Construto', sheet.origin==='construto' && sheet.constructUpgrade),
    row('Elemento do Construto', sheet.origin==='construto' && powerById[sheet.constructElement]?.name), row('Matriz do Clone', sheet.origin==='clone' && sheet.cloneMatrix),
    row('Kit da matriz', sheet.origin==='clone' && sheet.cloneKit.map((id) => powerById[id]?.name).filter(Boolean).join(' · ')),
    row('Algo Mais', sheet.origin==='clone' && powerById[sheet.cloneExtra]?.name), row('Fonte de Poder', sheet.origin==='mitico' && sheet.mythicSource),
    row('Ascensão Divina', sheet.origin==='novo-deus' && ['A','S'].includes(sheet.tier) && powerById[sheet.exclusivePower]?.name)].filter(Boolean).join('');
  const effects =
    (base.powerRows.some(p=>powerById[p.key]?.group==='Magia') ? block('Preço da Magia',detail('Por Edição','O Editor ganha 1 Ponto de Edição por personagem com magia, mesmo com várias tradições, até o limite normal.')) : '') +
    block('Poderes', [...base.selected.powers,...stats.powerRows.filter(p=>p.id.startsWith('scene-') && !base.selected.powers.some(b=>b.id===p.id))].map((item) => {
      const title = (item.name || powerById[item.key]?.name || 'Poder') + ' · Grau ' + item.grade+
        (!stats.powerGrade(item.key)?' · suspenso':stats.powerGrade(item.key)!==item.grade?' · Grau atual '+stats.powerGrade(item.key):'');
      const quote=powerQuote(sheet,item,base.gifts);
      const price=effectsOnly?'':priceDescription(quote,true);
      const condition=grantCondition(sheet,item);
      const configuration=powerConfiguration(sheet,item);
      const restrictions=quote.limitations.entries.map(({description})=>description).filter(Boolean);
      const notes=item.limited||quote.limitations.mirrored?'':item.note;
      return '<div class="power-summary">'+detail(title,[powerById[item.embeddedPower]?.name,item.equipmentKind,
        attributeOptions(item).includes(item.damageAttribute)&&attributeLabel(item)+' por '+item.damageAttribute,
        condition?.custom&&'Homebrew · '+condition.label+(condition.scope==='all'?' · Poder inteiro · '+(condition.enabled?'Disponível':'Suspenso'):''),
        powerDependency(sheet,item)&&'Homebrew · '+powerDependency(sheet,item).label+' · '+(powerDependency(sheet,item).enabled?'Disponível':'Suspenso'),
        configuration?.name&&'Configuração · '+configuration.name,
        price,decisionText(item,sheet,{skipAndroid:true}),notes].filter(Boolean).join('\n'))+
        (restrictions.length?detail('Limitações',restrictions.join('\n')):'')+
        (sheet.homebrew&&item.usageNote?detail('Regra da mesa',item.usageNote):'')+
        learned(sheet,item,stats).map(([name,text])=>abilityDetail(name,text)).join('')+'</div>';
    }).join('')) +
    block('Origem', (origin ? detail(origin.name,origin.detail,'p. '+origin.page) : '') + (originChoices ? '<div class="print-facts">'+originChoices+'</div>' : '')) +
    block('Habilidades de Arquétipo', sheet.skills.map(name => detail(name,skillText(archetype,name),[archetype?.source,archetype?.page && 'p. '+archetype.page].filter(Boolean).join(' '))).join('') + extra) +
    block('Conhecimentos', (sheet.scene.techGadget && (stats.gifts.knowledge.has('tecnologia')||sheet.knowledge.some(t=>t.key==='tecnologia'))?
      detail('Apetrecho da Edição · '+equipmentById[sheet.scene.techGadget].name,resourceText('equipment',equipmentById[sheet.scene.techGadget].name)):'')+[...stats.gifts.knowledge].filter((id) => !sheet.knowledge.some((item) => item.key === id)).map((id) => detail(knowledgeById[id].name, resourceText('knowledge',knowledgeById[id].name))).join('') + list('knowledge')) +
    block('Traços', [...stats.gifts.traits].filter((id) => !sheet.traits.some((item) => item.key === id)).map((id) => detail(traitById[id].name, resourceText('traits',traitById[id].name))).join('') + list('traits')) +
    block('Equipamentos', base.selected.equipment.map((item) => {
      const spec = equipmentById[item.key];
      return detail([...new Set([item.name, spec?.name].filter(Boolean))].join(' · ') || 'Equipamento',
        [item.weaponType, item.expandedReach ? '+1 no Ataque. Alcance Afastado. Desvantagem fora do alcance efetivo.' : resourceText('equipment',spec?.name),equipmentById[item.material]?.name,resourceText('equipment',equipmentById[item.material]?.name), item.equipped ? 'Em uso' : '',
          spec?.group === 'Apetrecho' ? sheet.scene.uses[item.id]===1 ? '1 uso restante' : (sheet.scene.uses[item.id] ?? 3) + ' usos restantes' : '', item.note].filter(Boolean).join(' · '));
    }).join('')) +
    block('Limitações', (origin?.limit ? detail('Da Origem', origin.limit) : '') + (archetype ? detail(archetype.limit, guides[archetype.id]?.[0]) : '') +
      (sheet.limitName ? detail([sheet.limitName, sheet.limitType].filter(Boolean).join(' · '), [...new Set([sheet.limitNote,personalLimit(sheet).effect].filter(Boolean))].join(' — ')) : ''));
  if(effectsOnly) return effects;
  return '<article class="print-sheet"><header class="printed-head"><div><p>Ficha de herói</p><h2>' +
    esc(sheet.name || 'Herói sem nome') + '</h2><p>' + esc([sheet.civil, 'Tier ' + sheet.tier + ' · ' + tiers[sheet.tier].name, sheet.homebrew ? 'Homebrew' : '', issues.length ? 'Rascunho' : ''].filter(Boolean).join(' / ')) +
    '</p></div>' + (sheet.portrait ? '<img src="' + esc(sheet.portrait) + '" alt="">' : '') + '<img class="sheet-brand" src="/assets/jlu.png" alt="Justice League Unlimited"></header>' +
    '<div class="print-facts">' + row('Origem', origin?.name) + row('Arquétipo', archetype?.name) + row('Identidade', sheet.identity) +
    row('Base', sheet.place) + row('Afiliação', sheet.team) + '</div><div class="pax-strip">' + row('PAX gastos', countText(stats.spent) + ' / ' + stats.budget) + row('PAX restantes',String(stats.left)) + '</div>' +
    (sheet.homebrew ? block('Regras da mesa', detail('Homebrew', sheet.homebrewNote)) : '') +
    (issues.length ? block('Pendências',issues.map(msg=>detail(msg,'')).join('')) : '') +
    block('Atributos', '<div class="print-attributes">' + attributes.map((attr) => row(attr, sign(stats.attrs[attr]))).join('') + '</div>') +
    block('Valores de jogo', '<div class="print-attributes">' + Object.entries(statLabels).map(([key, label]) => row(label, String(shownStat(key, stats[key])))).join('') + '</div>') +
    (applied.length?block('Bônus já aplicados','<div class="applied-list">'+applied.join('')+'</div>'):'') +
    block('Condições e cena', '<div class="print-facts">' + row('Determinação atual', stats.currentDeterm+' / '+stats.maxDeterm) + row('Pontos de Roteiro', String(sheet.scene.points)) +
    row('Ações',sheet.scene.actions+' / '+actionsForTurn(sheet)) + row('Reação',canReact(sheet)?'Disponível':'Indisponível') + row('Recuperar-se',sheet.scene.recovered?'Já usado nesta Cena':'□ Uma vez por Cena') + row('Condições', conditions.map((item) => (sheet.scene.conditions.includes(item) ? '☑\u00a0' : '□\u00a0') + item).join('  ')) +
    row('Status', [...activeStatuses, sheet.scene.airborne&&'Em voo', sheet.scene.status].filter(Boolean).join(' · ')) +
    (sheet.extraConditions ? row('Caixas adicionais', sheet.scene.extraMarked + ' / ' + sheet.extraConditions) : '') +
    (sheet.expansion ? row('Reputação do grupo', sign(sheet.scene.reputation)) : '') + '</div>') +
    block('Ataques e defesas',cards(detail('Esquiva '+defenses.dodge+' · Bloqueio físico '+defenses.block,
      'Para se esquivar ou bloquear, use uma Reação. Os valores já incluem a Defesa.'+(canReact(sheet)?'':' Reação indisponível agora.')) +
      (defenses.projectile?detail('Kevlar · RD '+(stats.rd+defenses.projectile),'Só contra projéteis físicos. Escolha essa opção em Receber Dano.'):'') +
      defensesText) + cards(attacks) + cards(
      (stats.powerGrade('superforca')?detail('Golpe Poderoso · 1 Ação e 1 DET','Some um dado de Dano ao acertar um ataque corpo a corpo.'):'')) + cards(
      (techniques.size?detail('Técnicas descritas em Poderes',[...techniques].join(' · ')) : '') +
      (combatExtras.length?detail('Outros recursos de combate',combatExtras.join(' · ')) : ''))) +
    effects +
    block('História e anotações', [row('Motivação', sheet.mission), row('Tipo de missão', missionTypes.find((item) => item.id === sheet.missionType)?.name), row('Conceito', sheet.concept), row('História', sheet.history), row('Aparência', sheet.appearance), row('Anotações', sheet.notes)].join('')) +
    '<div class="sheet-reference">' + block('Interlúdio',detail('Identidade '+sheet.identity,identityText(sheet.identity),'pp. 228–229')) +
    block('Consulta rápida',detail('Testes','Role 1d20 e some o Atributo. Se o total alcançar ou superar a Tensão, você consegue. Cada Vantagem cancela uma Desvantagem. Se sobrar Vantagem, role 2d20 e use o maior resultado. Se sobrar Desvantagem, use o menor dos dois. Cada Vantagem extra dá +2 e cada Desvantagem extra dá −2. DET é Determinação e RD é Redução de Dano.') +
      quick.map(([title,page,text])=>detail(title,text,(/[–-]/.test(page)?'pp. ':'p. ')+page)).join('')) +
    '</div></article>';
}

export function libraryRows(type, query, sheet) {
  const group = collections[type];
  const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const search = normalize(query.trim());
  const stats=calculate(sheet);
  const gifts=stats.gifts;
  const priority=item=>{
    if(!search) return type==='powers' && sheet.origin ? (blockedByOrigin(sheet,item)?3:inOriginKit(sheet,item)?0:1) : 0;
    const name=normalize(item.name);
    if(name.startsWith(search)) return 0;
    if(name.split(/[^a-z0-9]+/).some(part=>part.startsWith(search))) return 1;
    if(search.length===1) return 9;
    if(name.includes(search)||normalize(item.group||'').includes(search)) return 2;
    if(search.length>=3 && normalize(type==='powers'?referenceForPower(item.id).map(r=>r[2]).join(' '):resourceText(type,item.name)).includes(search)) return 3;
    return 9;
  };
  const available=group.options.filter(item=>(!item.expansion||sheet.expansion)&&priority(item)<9)
    .sort((a,b)=>priority(a)-priority(b));
  return available.length ? available.map((item) => {
    const duplicateAllowed=canRepeatPurchase(type,item.id);
    const duplicate = !duplicateAllowed && (sheet[type].some((row) => row.key === item.id) || (type==='powers'?!!gifts.powers[item.id]:gifts[type]?.has(item.id)));
    const plan=duplicate?{}:catalogPlan(sheet,type,item.id,stats);
    const exception=sheet.homebrew && type==='powers' && plan.reason;
    const blocked=plan.reason && !exception;
    const gift=gifts.powers[item.id]||0;
    const price=plan.authorized||plan.row?.key==='portador'?item.pax:type==='powers'?quotePower(sheet,{key:item.id,grade:gift||1},gifts.powers):quoteResource(sheet,type,{key:item.id},gifts);
    const details = [item.group, plan.row?
      (price==null?'Custo a definir':price+' PAX')+' + '+plan.name+' ('+plan.cost+' PAX)'+(price==null?'':' · Total inicial '+(price+plan.cost)+' PAX'):
      price==null?(item.id==='equipamento-unico'?'Escolha o Poder do item. Cada Grau custa o preço básico dele mais 2 PAX.':'Combine o custo com o Editor.'):price===0?'Já concedido':price+' PAX'+(type==='powers' && item.max>1?'/Grau':''),
      duplicate ? (type==='powers'?'Já está na ficha. Para melhorar, altere o Grau na etapa Poderes.':'Já está na ficha.') : '',
      item.page ? 'p. ' + item.page : '', item.expansion ? 'Vanguard Bay' : '',
      (exception?'Exige autorização no Poder':blocked) || (type === 'powers' && sheet.origin ? (inOriginKit(sheet, item) ? 'Do kit' : 'Fora do kit') : '')];
    const description=type==='powers'?referenceForPower(item.id).filter(([rank,,name])=>rank<=1 || (search.length>=3 && normalize(name).includes(search)))
      .map(([rank,page,name])=>'<p><b>'+esc(name)+(rank?' · Grau '+rank:'')+'</b><br>'+esc(powerEffects[page]?.[name])+'</p>').join(''):
      '<p>'+esc(resourceText(type,item.name))+'</p>';
    return '<div class="wheel-option"><button type="button" class="catalog-row" data-action="add-row" data-list="' + type + '" data-id="' + item.id + '"' +
      (duplicate || blocked ? ' disabled' : '') + '><span><strong>' + esc(item.name) + '</strong><small>' + esc(details.filter(Boolean).join(' · ')) +
      '</small></span>' + icon(duplicate ? 'check' : 'plus') + '</button>' +
      '<details class="catalog-info"><summary>Ver efeitos</summary>'+description+
      manualLink(catalogPath(type, item.id), 'Consultar ' + item.name, 'wheel-citation inline-link') + '</details></div>';
  }).join('') : '<p class="fine muted empty-line">Nenhuma opção encontrada. Apague a busca para ver a lista ou digite parte do nome.</p>';
}
