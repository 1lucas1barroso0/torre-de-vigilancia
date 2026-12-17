import { learned } from './hero-guide.mjs';
import { powerById,tierNumber,attributes, equipment, equipmentById } from './entropy-data.mjs';
import { detCost,testContexts,actionPenalty, attackOptions, combatValues } from './combat.mjs';
import { carriedGadgets, combatAbilities, hasTrait } from './combat-abilities.mjs';
import { equipmentRules } from './manual-catalog.mjs';
import { actionsForTurn } from './play.mjs';
import { button, esc, section } from './ui.mjs';

const option = (value, label) => '<option value="' + esc(value) + '">' + esc(label) + '</option>';
const select = (label, name, values) => '<label class="field">' + label + '<select name="' + name + '">' + values + '</select></label>';
const numeric = (label, name, value, min, max) => '<label class="field">' + label + '<input name="' + name +
  '" type="number" value="' + value + '" min="' + min + '" max="' + max + '" step="1" required inputmode="numeric"></label>';
const check = (name, label, checked = false) => '<label class="checkbox"><input name="' + name + '" type="checkbox"' +
  (checked ? ' checked' : '') + '> ' + label + '</label>';
const edge = numeric('Vantagens menos Desvantagens da situação', 'edge', 0, -10, 10);

// Use as mesmas opções da ficha. Custos variáveis continuam visíveis para decisão da mesa.
export function guidedActions(sheet,stats){
  const dedicated=new Set(combatAbilities(sheet,stats).map(a=>a.name));
  const entries=[];
  for(const item of stats.powerRows){
    if(['equipamento-unico','exoesqueleto'].includes(item.key)&&!item.equipped) continue;
    for(const [,text,rule] of learned(sheet,item,stats)){
      if(!rule?.activation || /Passiva|Cena|Ativar sentido/.test(rule.activation) || dedicated.has(rule.title) ||
         ['Golpe Preciso','Disparo Básico','Raio Místico','Descarga em Arco'].includes(rule.title)) continue;
      const cost=rule.cost?.match(/^(\d+) DET$/);
      const actions=rule.activation.startsWith('Ação Livre')?0:Number(rule.activation.match(/(\d+) Aç/)?.[1]||1);
      const reaction=/Reação/i.test(rule.activation);
      const label=rule.title+' · '+(item.name||powerById[item.key]?.name);
      const entry={label,text,actions,det:cost?Number(cost[1]):null};
      if(!reaction||/ou reação/i.test(rule.activation)) entries.push(entry);
      if(reaction) entries.push({...entry,reaction:true,label:label+' · Reação'});
    }
  }
  return entries;
}

export function updateActionFields(form,sheet){
  const stats=combatValues(sheet);
  const choice=guidedActions(sheet,stats)[Number(form.elements.preset.value)];
  const {label,actions,det,power,reaction,attack}=form.elements;
  label.value=choice?.label||'';
  actions.value=choice?.actions??1;
  det.value=choice?.det??0;
  label.readOnly=actions.readOnly=!!choice;
  det.readOnly=choice?.det!=null;
  power.checked=!!choice;
  reaction.checked=!!choice?.reaction;
  attack.checked=false;
  for(const input of [power,reaction]) input.closest('label').hidden=!!choice;
  const guide=form.querySelector('.action-guide');
  guide.textContent=choice?[choice.text,choice.det==null?'Confira o custo indicado e informe a DET necessária.':
    'Custo nesta Cena · '+detCost(sheet,choice.det,choice.actions,true)+' DET.'].join(' '):'';
}

export function combatDialog(kind, sheet, base) {
  const stats = combatValues(sheet, base);
  const fear=sheet.scene.statuses.includes('Assustado')||sheet.origin==='marciano'&&sheet.scene.environment.fire;
  const penalty=(fear?check('fear','Contra a fonte do medo · Desvantagem'):'')+(sheet.scene.sensoryPenalty?'<p class="rule-hint">Estímulo intenso · Desvantagem automática nesta rolagem.</p>':'');

  if (kind === 'attack') {
    const attacks = attackOptions(sheet, stats);
    return penalty+select('Ataque', 'id', attacks.map(({ id, label }) => option(id, label)).join('')) +
      '<div class="form-grid two">' +
      select('Ações', 'actions', [1, 2, 3].slice(0, sheet.scene.actions).map((count, i) =>
        option(count, ['1 · Padrão', '2 · Concentrado', '3 · Total'][i])).join('')) +
      numeric('Defesa do alvo', 'target', 18, 0, 500) + edge + numeric('Outro ajuste de Ataque', 'modifier', 0, -100, 100) + '</div>' +
      '<p class="fine muted">A penalidade acumulada de −' + actionPenalty(sheet) + ' e os Status aplicáveis entram no cálculo.</p>' +
      '<p class="fine muted">Use 1 Ação para ataques de Poder com custo próprio. Conte alcance, cobertura e efeitos situacionais entre as Vantagens e Desvantagens. Para Tornado Escarlate, resolva o movimento alternativo e outros alvos com a mesma jogada na mesa.</p>' +
      (stats.precise ? check('precise','Golpe Preciso · marque só para Desarmado ou Presas / Garras. Gasta mais 1 Ação e 1 DET para somar ' + stats.die + ' ao ataque.') : '') +
      (stats.naturalWeaponBonus ? check('reroll', 'Rerrolar resultados 1 no Dano de Presas / Garras', true) : '') +
      (stats.powerGrade('superforca') ? check('powerful', 'Golpe Poderoso · +1 Ação e 1 DET no ataque corpo a corpo desarmado') : '');
  }
  if (kind === 'damage') {
    const trigger=new Map([['meta-animal','Pulso sônico, granada de luz e som ou ataque químico ou de gás agressivo'],['novo-deus','Rádion · ignora RD e dobra o Dano'],['mitico',[sheet.limitName,sheet.limitNote].filter(Boolean).join(' · ')],['marciano','Dano de fogo'],['velocista','Dano Elemental de frio']]).get(sheet.origin);
    return '<div class="form-grid two">' + numeric('Dano bruto', 'raw', '', 0, 100000) +
      select('Redução de Dano','rdMode',option('auto','Da ficha · '+stats.rd+(sheet.scene.brace?' + bônus contra Ataque':''))+
        option('ignore','Ignora RD')+option('custom','Outro valor'))+'</div>'+
      '<div data-rd-custom hidden>'+numeric('RD que vale contra esta fonte','rd',stats.rd,0,100000)+'</div>'+
      (trigger?check('trigger',esc(trigger)+(sheet.origin==='marciano'?' · Vulnerável se houver Dano':sheet.origin==='meta-animal'?' · Vulnerável neste ataque e Desvantagem na próxima rolagem':' · Vulnerável')):'')+
      (sheet.origin==='novo-deus'?check('immune','Doença não mágica, toxina ou perigo ambiental · imune, exceto Rádion'):
       sheet.origin==='tamaraneano'?check('immune','Vácuo espacial · imune a Dano ambiental e asfixia'):'')+
      check('isAttack', 'Dano de um Ataque', true) + check('critical', 'Foi uma Página Dupla de Ataque') +
      check('condition', 'Absorver todo o Dano do Ataque marcando uma Condição');
  }
  if (kind === 'action') {
    const presets=guidedActions(sheet,stats);
    return (presets.length?select('Usar uma habilidade','preset',option(-1,'Outra ação')+presets.map((p,i)=>option(i,p.label)).join(''))+
      '<p class="rule-hint action-guide" aria-live="polite"></p>':'')+'<label class="field">Ação, técnica ou poder<input name="label" required maxlength="180"></label>' +
      '<div class="form-grid two">' + numeric('Ações', 'actions', 1, 0, sheet.scene.actions) +
      numeric('Custo base em DET', 'det', 0, 0, 100000) + '</div>' +
      check('attack', 'Conta como um Ataque') + check('reaction', 'É uma Reação') + (sheet.origin==='mitico'&&sheet.scene.environment.lost?'<p>Reconecte-se à Fonte para ativar Poderes.</p>':check('power', 'Ativação de um Poder'));
  }
  if (kind === 'initiative') {
    return '<p>Iniciativa base ' + stats.initiative + '. Cada DET gasta no início do combate soma +1.</p>' +
      numeric('DET a gastar', 'det', 1, 1, stats.currentDeterm);
  }
  const rescue = sheet.scene.mode === 'resgate' ? select('Ações Heroicas de Resgate', 'actions',
    [option(0, 'Teste sem gastar Ações'), ...[1, 2, 3].slice(0, sheet.scene.actions)
      .map((count) => option(count, count + (count === 1 ? ' Ação' : ' Ações')))].join('')) : '';
  const contexts=testContexts(sheet,stats);
  const senses=stats.powerRows.filter(p=>['visao-especial','olfato-especial','audicao-especial'].includes(p.key));
  const ia=sheet.origin==='construto'&&sheet.constructUpgrade==='IA Tática';
  return penalty+'<div class="form-grid two">' + select('Atributo', 'attribute', attributes.map((item) => option(item, item)).join('')) +
    numeric('Tensão ou total do oponente', 'target', 15, -500, 500) + edge +
    numeric('Outro ajuste no Teste', 'modifier', 0, -100, 100) + rescue + '</div>' +
    (contexts.length?select('Situação', 'context',option('','Teste comum')+contexts.map(([id,label])=>option(id,label)).join('')):'')+
    (ia||senses.length?'<fieldset class="mind-options" disabled hidden><legend>Teste de Mente</legend>'+
      (senses.length?select('Sentido usado','sense',option('','Sem sentido especial')+senses.map(p=>option(p.key,powerById[p.key].name+' +'+2*p.grade+
        (p.key==='olfato-especial'&&sheet.scene.sceneUses.includes('scent')?' · já ativado':' · '+detCost(sheet,1,0,true)+' DET'))).join('')):'')+
      (ia?select('IA Tática','tactical',Array.from({length:1+Math.min(stats.currentDeterm,tierNumber(sheet.tier)*2)},(_,n)=>option(n,'+'+n+' · '+n+' DET')).join('')):'')+'</fieldset>':'')+
    check('opposed', 'Teste Oposto · compare os totais') +
    '<p class="fine muted">Escolha a Tensão com o Editor. Ferido e os Status ligados ao Atributo entram no cálculo.</p>';
}

export function playCorrectionFields(sheet, stats) {
  const { scene } = sheet;
  const used = [...new Map(combatAbilities(sheet, stats).filter(({ use }) => use)
    .map(({ id, name, use }) => [id, { id, name, use }])).values()];
  if (hasTrait(sheet, stats, 'apetrechos-de-bolso')) used.push({ id: 'pocket', name: 'Apetrechos de Bolso', use: 'sceneUses' });
  return '<div class="form-grid two">' +
    numeric('Determinação atual', 'current', stats.currentDeterm, 0, 100000) +
    numeric('Pontos de Roteiro', 'points', scene.points, 0, 999) +
    numeric('Ações disponíveis', 'actions', scene.actions, 0, 3) +
    numeric('Caixas de Condição marcadas', 'conditions', scene.extraMarked + scene.conditions.length, 0, sheet.extraConditions + 3) +
    numeric('Ataques que contam neste Turno', 'attackCount', scene.attackCount, 0, 30) +
    numeric('Ações gastas em Recuperar-se neste Turno', 'recoveryActions', scene.recoveryActions, 0, 3) +
    numeric('Ajuste de Iniciativa da Cena', 'initiativeBoost', scene.initiativeBoost, 0, 100000) +
    numeric('DET para Quase! (0 cancela)', 'lastTest', scene.lastTest, 0, 9) + '</div>' +
    '<div class="form-grid two">' + check('reacted', 'Reação usada nesta Rodada', scene.reacted) +
    check('recovered', 'Recuperar-se usado nesta Cena', scene.recovered) +
    check('actionTaken', 'Primeira Ação da Cena já realizada', scene.actionTaken) +
    (stats.powerGrade('forma-gigante') ? check('giant', 'Gigantificação ativa', scene.giant) : '') +
    (stats.powerGrade('resistencia-aprimorada') ? check('brace', 'Aguentar o Tranco ativo', scene.brace) : '') +
    (hasTrait(sheet, stats, 'imortal') ? check('immortalUsed', 'Retorno de Imortal indisponível nesta Edição', scene.immortalUsed) +
      check('immortalPending', 'Retorno de Imortal marcado para a próxima Rodada', scene.immortalPending) : '') + '</div>' +
    (used.length ? '<fieldset class="control-list"><legend>Habilidades com uso já registrado</legend>' +
      used.map(({ id, name, use }) => check(use + '-' + id, esc(name), scene[use].includes(id))).join('') + '</fieldset>' : '');
}

export function combatPanel(sheet, base) {
  const stats = combatValues(sheet, base);
  const available = actionsForTurn(sheet) > 0;
  const actions = available && sheet.scene.actions > 0;
  const choices = combatAbilities(sheet, stats);
  const statuses = sheet.scene.statuses;
  const turns = '<div class="button-row">' +
    button('Rolar Teste', 'combat-dialog', 'shuffle', 'btn', 'data-id="test"' + (available ? '' : ' disabled')) +
    button('Rolar Ataque', 'combat-dialog', 'target', 'btn', 'data-id="attack"' + (actions ? '' : ' disabled')) +
    button('Receber Dano', 'combat-dialog', 'shield', 'btn', 'data-id="damage"') +
    button('Registrar Ação', 'combat-dialog', 'plus', 'btn', 'data-id="action"' + (available ? '' : ' disabled')) +
    button('Nova Rodada', 'combat-round', 'history', 'btn') + '</div>';
  const details = '<details class="learned" data-disclosure="quick-actions"><summary>Movimentos e habilidades</summary><div class="button-row">' + choices.map(({ id, name, det, actions, disabled, use }) =>
    button(name + (use && sheet.scene[use].includes(id) ? ' · usado' : '') + (actions ? ' · '+actions+(actions===1?' Ação':' Ações') : '') + (det ? ' · ' + det + ' DET' : ''), 'combat-ability', null, 'btn', 'data-id="' + id + '"' +
      (disabled || !available ? ' disabled' : ''))).join('') +
    (stats.giant ? button('Voltar ao tamanho normal', 'combat-ability', null, 'btn', 'data-id="end-giant"') : '') + '</div></details>';
  const initiative = stats.initiative + sheet.scene.initiativeBoost;
  const facts = '<p>Iniciativa ' + initiative + ' · Defesa ' + stats.defense + ' · Bloqueio ' + (stats.defense + stats.attrs.Resistência) +
    ' · Esquiva ' + (stats.defense + stats.attrs.Agilidade) + ' · RD ' + stats.rd + '</p><p class="fine muted">' +
    (sheet.scene.reacted ? 'Reação usada nesta Rodada.' : 'Reação disponível com uma Ação em reserva.') +
    ' Penalidade do próximo Ataque: ' + (actionPenalty(sheet) ? '−' + actionPenalty(sheet) : '0') + '.</p>' +
    (stats.giant ? '<p class="fine">Forma Gigante · Potência ' + stats.attrs.Potência + ' · Resistência ' + stats.attrs.Resistência +
      ' · 1 DET de manutenção ao avançar o turno.</p>' : '') +
    (sheet.scene.brace ? '<p class="fine">Aguentar o Tranco · +' + stats.powerGrade('resistencia-aprimorada') + ' RD contra o próximo ataque.</p>' : '') +
    (stats.powerGrade('forca-de-aceleracao') >= 3 ? '<p class="fine">Força de Aceleração · ' +
      (stats.powerGrade('forca-de-aceleracao') >= 5 ? 'deslocamento sem limite por Zonas conforme a escala do Poder' :
        (stats.powerGrade('forca-de-aceleracao') >= 4 ? '3' : '2') + ' Zonas por Ação de Movimento') + '.</p>' : '') +
    (statuses.some((status) => ['Congelado', 'Envenenado', 'Envolto', 'Queimado'].includes(status)) ?
      '<p class="fine">Resolva em Receber Dano os efeitos contínuos da Rodada e informe a RD aplicável à fonte.</p>' : '');
  const boost = available && stats.currentDeterm > 0 && !sheet.scene.initiativeBoost ?
    button('Aumentar Iniciativa', 'combat-dialog', null, 'btn', 'data-id="initiative"') : '';
  const almost = sheet.scene.lastTest && sheet.scene.lastTest <= stats.currentDeterm && available ?
    button('Quase! · ' + sheet.scene.lastTest + ' DET', 'combat-almost', 'plus', 'btn') : '';
  const immortal = sheet.scene.immortalPending ? '<p class="fine">Imortal · retorno previsto na próxima Rodada.</p>' +
    button('Cancelar retorno de Imortal', 'combat-immortal', 'x', 'btn subtle') :
    sheet.scene.immortalOffered && sheet.scene.conditions.includes('K.O.') ?
      button('Escolher retorno de Imortal', 'combat-immortal', 'plus', 'btn') : '';
  const log = sheet.scene.log.length ? '<details data-disclosure="log-' + esc(sheet.id) +
    '" open><summary>Últimas ações e rolagens</summary><ol class="combat-log">' +
    sheet.scene.log.map((entry, index) => '<li>' + esc(entry) + ' ' +
      button('Excluir registro', 'remove-combat-log', 'x', 'btn subtle compact', 'data-index="' + index + '"') + '</li>').join('') +
    '</ol>' + button('Limpar histórico de jogo', 'clear-combat-log', 'trash', 'btn') + '</details>' : '';
  return section('Combate e Testes', '', turns + facts + details + boost + almost + immortal + log, 'target');
}

export function gadgetDialog(sheet) {
  return select('Apetrecho a obter', 'id', equipment.filter(({ group, id }) => group === 'Apetrecho' && !sheet.scene.pocket.includes(id))
    .map((item) => option(item.id, item.name)).join(''));
}

export function gadgetPanel(sheet, stats, tracker) {
  const gadgets = carriedGadgets(sheet);
  const pocket = hasTrait(sheet, stats, 'apetrechos-de-bolso');
  if (!gadgets.length && !pocket) return '';
  const add = pocket ? button('Obter Apetrecho · 1 DET', 'combat-dialog', 'plus', 'btn', 'data-id="pocket"' +
    (sheet.scene.sceneUses.includes('pocket') || stats.currentDeterm < 1 || !actionsForTurn(sheet) ? ' disabled' : '')) : '';
  const rows = gadgets.map(({ id, key }) => {
    const uses = sheet.scene.uses[id] ?? 3;
    return '<div>' + tracker(equipmentById[key].name, 'use:' + id, uses, 'Usos restantes', 0, 3) +
      button('Usar · 1 Ação', 'combat-gadget', null, 'btn', 'data-id="' + esc(id) + '"' +
        (uses && sheet.scene.actions && actionsForTurn(sheet) ? '' : ' disabled')) +
      (id.startsWith('pocket:') ? button('Remover ' + equipmentById[key].name, 'drop-gadget', 'x', 'btn subtle compact',
        'data-id="' + esc(key) + '"') : '') +
      '<details data-disclosure="gadget-' + esc(id) + '" open><summary>Efeito</summary><p class="fine">' +
      esc(equipmentRules[equipmentById[key].name]?.[1] || '') + '</p></details></div>';
  }).join('');
  return section('Apetrechos', 'Recarregam no início da Edição.', add + '<div class="track-grid">' + rows + '</div>', 'gem');
}
