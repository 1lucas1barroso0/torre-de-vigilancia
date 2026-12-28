import { damageEdgeInstruction, readEdgeSources } from './roll-edges.mjs';
import { edgeFields, showEdges } from './roll-edge-view.mjs';
import { reachOptions } from './rule-options.mjs';
import { tensionOptions } from './table-consult.mjs';
import {activationCost,powerEnabled,usageWindow,actionQuote,isMartialAttack,repairBlockReason,usageAbilityKey,abilityRestriction} from './power-play.mjs';
import { learned } from './hero-guide.mjs';
import { powerById,tierNumber,attributes, equipment, equipmentById } from './entropy-data.mjs';
import {manualLink,rulePath} from './jlu-reference.mjs';
import { sumText,attackQuote,testQuote,attackText,defenseValues,canReact,detCost,testContexts,actionPenalty, attackOptions, combatValues } from './combat.mjs';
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

const separateActions=new Set(['Golpe Preciso','Disparo Básico','Raio Místico','Descarga em Arco','Propulsão a Jato','Absorção Cinética']);
const isGuidedRule=(rule,dedicated)=>rule?.activation&&!/Passiva|Ativar sentido/.test(rule.activation)&&
  !dedicated.has(rule.title)&&!separateActions.has(rule.title);

export function usageAbilityOptions(sheet,item,stats){
  const table=stats.powerGrade?stats:{...stats,powerGrade:key=>stats.selected.powers.find(row=>row.key===key)?.grade??0};
  const dedicated=new Set(combatAbilities(sheet,table).map(a=>a.name));
  const choices=new Map();
  for(const [,,rule] of learned(sheet,item,stats)){
    if(isGuidedRule(rule,dedicated)) choices.set(usageAbilityKey(rule),rule.title);
  }
  return [...choices].map(([id,name])=>({id,name}));
}

// Use as mesmas opções da ficha. Custos variáveis continuam visíveis para decisão da mesa.
export function guidedActions(sheet,stats){
  const dedicated=new Set(combatAbilities(sheet,stats).map(a=>a.name));
  const entries=new Map();
  for(const item of stats.powerRows){
    if(!powerEnabled(sheet,item) || item.source) continue;
    for(const [,text,rule] of learned(sheet,item,stats,{availableOnly:true})){
      if(!isGuidedRule(rule,dedicated)) continue;
      const {activation,title,effect}=rule;
      const actions=/^Ação Livre|Cena/.test(activation)?0:Number(activation.match(/(\d+) Aç/)?.[1]||1);
      const reaction=/Reação/i.test(activation);
      const label=title+' · '+(item.name||powerById[item.key]?.name);
      const id='p'+rule.page+'-'+title.slice(0,52);
      const use=usageWindow(effect);
      const adaptation=activation==='Pela Cena';
      const charge=Number(rule.cost?.match(/^(\d+) de Carga/)?.[1]||0);
      const used=use && sheet.scene[use].includes(id);
      const ability=usageAbilityKey(rule);
      const restriction=abilityRestriction(sheet,item,ability)||(stats.martialRestricted&&isMartialAttack(rule)?
        stats.martialRestriction:title==='Protocolos de Autorreparo'?repairBlockReason(sheet,stats):'');
      const blocked=used?'Já usada':restriction|| (adaptation&&(sheet.scene.adaptations.includes(title)||sheet.scene.adaptations.length>=stats.powerGrade('mimetismo-animal'))?'Limite de adaptações':
        charge>sheet.scene.charge||title==='Detonação Total'&&!sheet.scene.charge?'Carga insuficiente':'');
      const android=title==='Androide de Combate';
      const entry={label,text,title,owner:item.id,ability,actions,det:activationCost(rule),use,id,blocked,adaptation,charge,condition:rule.cost==='1 Condição'};
      if(!reaction||/ou reação/i.test(activation)) entries.set(android?id+'-'+item.id:id,entry);
      if(reaction) entries.set(id+'-reaction',{...entry,reaction:true,label:label+' · Reação'});
    }
  }
  return [...entries.values()];
}

export function updateActionFields(form,sheet,reset=true){
  const stats=combatValues(sheet);
  const choice=guidedActions(sheet,stats)[Number(form.elements.preset.value)];
  const {label,actions,det,power,reaction,attack}=form.elements;
  const extra=form.querySelector('.action-extra');
  const title=choice?.title;
  if(reset){
    extra.innerHTML=title==='Respiração Aquática'?numeric('Quantos alvos?', 'quantity',1,1,10000):
      title==='Detonação Total'?numeric('Cargas a gastar · disponíveis '+sheet.scene.charge,'quantity',1,1,sheet.scene.charge):
      title==='Rajada Energética'?select('Aumentar o dado de Dano','quantity',option(0,'Manter o dado')+(sheet.scene.charge?option(1,'Gastar 1 Carga'):'')):
      title==='Aumento Físico'?select('Atributo até o fim da Cena','boost',['Potência','Agilidade','Resistência'].map(a=>option(a,a)).join('')):
      title==='Absorver a Dor'?select('O que você assume?', 'quantity',option(0,'Uma Condição até Ferido')+Array.from({length:10},(_,i)=>option(i+1,(i+1)+' DET')).join('')):'';
  }
  const quote=actionQuote(choice,form.elements.quantity?.value);
  label.value=choice?.label||'';
  actions.value=choice?.actions??1;
  det.value=quote.det??0;
  label.readOnly=actions.readOnly=!!choice;
  det.readOnly=quote.det!=null;
  if(power) power.checked=!!choice;
  reaction.checked=!!choice?.reaction;
  attack.checked=false;
  for(const input of [power,reaction].filter(Boolean)) input.closest('label').hidden=!!choice;
  const guide=form.querySelector('.action-guide');
  guide.textContent=choice?[choice.text,quote.det==null?'Informe a DET definida pela regra.':
    'Custo nesta Cena · '+detCost(sheet,quote.det,choice.actions,true)+' DET.'].join(' '):'';
}
export function rollArgs(data,kind) {
  const common={
    actions:Number(data.get('actions')),target:Number(data.get('target')),modifier:Number(data.get('modifier')),
    fear:data.has('fear'),sources:readEdgeSources(data),
  };
  if (kind==='attack') return {...common,id:data.get('id'),unseen:data.has('unseen'),
    visual:!data.has('nonvisual'),range:data.get('range')||'',reroll:data.has('reroll'),
    precise:data.has('precise'),powerful:data.has('powerful'),damageSources:readEdgeSources(data,'damage'),
    damageMode:data.get('damageMode')||'die'};
  return {...common,attribute:data.get('attribute'),opposed:data.has('opposed'),
    enteredFace:Number(data.get('enteredFace')),subject:data.get('subject')||'',
    predator:data.has('predator'),context:data.get('context'),sense:data.get('sense'),tactical:Number(data.get('tactical')),
    visual:data.has('visual'),needsSeen:data.has('needsSeen')};
}

export function updateTestPreview(form,sheet) {
  const data=new FormData(form);
  const args=rollArgs(data,'test');
  const quote=testQuote(sheet,combatValues(sheet),args);
  if (!quote) return;
  showEdges(form,'roll',quote.edges);
  const modifier=quote.bonus+quote.edges.adjustment;
  const joined=(args.opposed?'Total a superar ':'Tensão ')+quote.target;
  form.querySelector('[data-test-total]').textContent=sumText(args.actions===3?'20':'Face escolhida',modifier)+
    ' · '+joined+(quote.det?' · '+quote.det+' DET':'');
  const face=form.elements.enteredFace;
  face.disabled=quote.edges.fixed;
  face.closest('label').hidden=quote.edges.fixed;
}

export function updateAttackPreview(form,sheet) {
  const stats=combatValues(sheet);
  const selected=form.elements.namedItem('id').value;
  for(const name of ['precise','powerful','reroll']){
    const field=form.elements.namedItem(name);
    if(!field) continue;
    if(name==='reroll') field.disabled=selected!=='natural';
    field.closest('label').hidden=field.disabled;
  }
  const attack=attackOptions(sheet,stats).find(a=>a.id===selected);
  if(!attack) return;
  const range=form.elements.range;
  range.disabled=!attack.ranged;
  range.closest('label').hidden=range.disabled;
  const canRollDamage=attack.fixedDamage==null&&!attack.manualDamage;
  for (const field of form.querySelectorAll('[data-damage-options]')) {
    field.hidden=!canRollDamage;
    for (const input of field.querySelectorAll('textarea,select')) input.disabled=!canRollDamage;
  }
  const data=new FormData(form);
  const args=rollArgs(data,'attack');
  const {actions}=args;
  const quote=attackQuote(sheet,stats,attack,args);
  if(!quote) return;
  const {costActions,costDet,penalty,extra,edges,damageEdges}=quote;
  showEdges(form,'roll',edges);
  if (canRollDamage) {
    const instruction=damageEdgeInstruction(damageEdges,attack.count+Number(extra),attack.sides,args.damageMode);
    showEdges(form,'damage',damageEdges,'d'+attack.sides,instruction);
  }
  const missing=costActions-sheet.scene.actions;
  const need=costDet-stats.currentDeterm;
  const info=[costActions+(costActions===1?' Ação':' Ações')+' · '+costDet+' DET.'];
  if(penalty) info.push('Penalidade de −'+penalty+' já descontada no acerto.');
  if(data.has('precise')) info.push('A Torre também rola 1d'+attack.sides+' e soma ao acerto.');
  const blockers=[];
  if(missing>0) blockers.push((missing===1?'Falta 1 Ação.':'Faltam '+missing+' Ações.')+(costActions>actionsForTurn(sheet)?' Esta combinação ultrapassa o limite do turno. Escolha menos Ações ou desmarque uma técnica.':' Escolha uma opção mais barata ou espere seu próximo turno.'));
  if(need>0) blockers.push((need===1?'Falta 1 ponto':'Faltam '+need+' pontos')+' de Determinação. Escolha um ataque mais barato.');
  const preview={...attack,attack:attack.attack+args.modifier-penalty+edges.adjustment,count:attack.count+Number(extra),bonus:attack.bonus+(canRollDamage?damageEdges.adjustment:0)};
  const tornado=form.querySelector('[data-tornado]');
  if(tornado) tornado.hidden=attack.id!=='tornado';
  form.querySelector('[data-attack-preview]').textContent=attackText(preview).replace('1d20',actions===3?'20':'1d20');
  form.querySelector('[data-attack-cost]').textContent=info.join(' ');
  form.querySelector('[data-attack-block]').textContent=blockers.join(' ');
  form.querySelector('[type=submit]').disabled=need>0||missing>0;
}

export function combatDialog(kind, sheet, base) {
  const stats = combatValues(sheet, base);
  const fear=sheet.scene.statuses.includes('Assustado')||sheet.origin==='marciano'&&sheet.scene.environment.fire;
  const penalty=fear?check('fear','A ação é contra a fonte do medo'):'';

  if (kind === 'attack') {
    const attacks = attackOptions(sheet, stats);
    return select('Ataque', 'id', attacks.map(a => a.required>sheet.scene.actions ?
      '<option disabled>'+esc(a.label)+' · faltam Ações</option>':option(a.id,a.label.replace(/ · (?:sem DET|\d+ DET)$/,''))).join('')) +
      '<p class="rule-hint" data-attack-preview>'+esc(attackText(attacks[0]))+'</p>' +
      '<div class="form-grid two">' +
      select('Ações', 'actions', [1, 2, 3].slice(0, sheet.scene.actions).map((count, i) =>
        option(count, ['1 · Padrão', '2 · Concentrado', '3 · Total'][i])).join('')) +
      numeric('Defesa do alvo', 'target', 18, 0, 500) + numeric('Outro bônus ou penalidade no acerto', 'modifier', 0, -100, 100) +
      select('Distância do alvo','range',option('','Escolher distância')+reachOptions.map(value=>option(value,value)).join(''))+'</div>' +
      '<p class="rule-hint" data-attack-cost role="status"></p><p data-attack-block role="alert"></p>' +
      penalty+check('unseen','Alvo invisível, encoberto ou fortemente camuflado')+
      (sheet.scene.statuses.includes('Cego')?check('nonvisual','O ataque efetivamente usa outro sentido'):'')+
      edgeFields('roll','Fontes do acerto')+
      '<details data-damage-options><summary>Fontes do Dano</summary>'+edgeFields('damage','Aplique apenas ao Dano')+
      select('Se houver mais de um dado de Dano','damageMode',option('die','Rolar duas vezes cada dado')+
        option('pool','Rolar duas vezes o conjunto'))+
      '<p class="fine muted">A p. 209 explica a Vantagem para um dado. Se houver vários, confirme com o Editor como a mesa aplica a regra. O ajuste de +2 ou −2 entra uma vez no total.</p></details>'+
      (stats.powerGrade('forca-de-aceleracao')>=2?'<p data-tornado hidden class="fine muted">Tornado Escarlate usa a mesma jogada contra os demais alvos. Resolva o movimento alternativo na mesa.</p>':'') +
      (stats.precise ? check('precise','Golpe Preciso · marque só para Desarmado ou Presas / Garras. Usa mais 1 Ação para somar ' + stats.die + ' ao ataque.') : '') +
      (stats.naturalWeaponBonus ? check('reroll', 'Rolar de novo cada 1 no Dano de Presas / Garras e manter o novo resultado', true) : '') +
      (stats.powerGrade('superforca') ? check('powerful', 'Golpe Poderoso · use mais 1 Ação para somar um dado de Dano no corpo a corpo') : '');
  }
  if (kind === 'defend') {
    const defense=defenseValues(sheet,stats);
    return '<div class="form-grid two">'+numeric('Total do ataque recebido','total','',-500,500)+
      '<label class="field">Dado que valeu (opcional)<input name="face" type="number" min="1" max="20"></label>'+
      select('Como se defender?','reaction',option('','Defesa passiva · '+stats.defense)+
        (canReact(sheet)?option('block','Bloqueio físico · '+defense.block)+option('dodge','Esquiva · '+defense.dodge):''))+'</div>'+
      check('physical','É um golpe físico')+check('fixed','Foi um Ataque Total · 20 fixo')+
      '<p class="fine muted">Bloquear ou esquivar gasta 1 Ação e a Reação da Rodada. Se o ataque acertar, use Receber Dano.</p>';
  }
  if (kind === 'biochem') return '<label class="field">O que está analisando?<input name="subject" required maxlength="120"></label>'+
    check('adjacent','A fonte está ao alcance Próximo ou mais perto',true)+
    check('social','Estou detectando uma mentira pelo suor desta pessoa')+
    '<p class="fine muted">Custa 1 Ação e 1 DET. A composição química é identificada sem Teste. Se detectar uma mentira, registre o mesmo nome na próxima interação social com o alvo.</p>';
  if (kind === 'damage') {
    const trigger=new Map([['meta-animal','Pulso sônico, granada de luz e som ou ataque químico ou de gás agressivo'],['novo-deus','Rádion · ignora RD e dobra o Dano'],['mitico',[sheet.limitName,sheet.limitNote].filter(Boolean).join(' · ')],['marciano','Dano de fogo'],['velocista','Dano Elemental de frio']]).get(sheet.origin);
    return '<p>Digite o dano antes de descontar a proteção. A Torre aplica a Redução de Dano (RD) que você escolher abaixo.</p><div class="form-grid two">' + numeric('Dano bruto', 'raw', '', 0, 100000) +
      select('Redução de Dano','rdMode',option('auto','Da ficha · '+stats.rd+(sheet.scene.brace?' + bônus contra Ataque':''))+
        (defenseValues(sheet,stats).projectile?option('projectile','Projétil físico · Kevlar · RD '+(stats.rd+2)):'')+
        option('ignore','Ignora RD')+option('custom','Outro valor'))+'</div>'+
      '<div data-rd-custom hidden>'+numeric('RD que vale contra esta fonte','rd',stats.rd,0,100000)+'</div>'+
      (stats.powerGrade('absorcao-de-energia')?select('Absorção Cinética · Reação por 1 DET','absorb',option('','Não absorver')+option('physical','Dano físico')+(stats.powerGrade('absorcao-de-energia')>=2?option('energy','Dano energético'):'')):'')+
      (stats.swarm?check('physical','Dano físico · RD 5 da Forma de Enxame'):'')+
      (trigger?check('trigger',esc(trigger)+(sheet.origin==='marciano'?' · Vulnerável se houver Dano':sheet.origin==='meta-animal'?' · Vulnerável neste ataque e Desvantagem na próxima rolagem':' · Vulnerável')):'')+
      (sheet.origin==='novo-deus'?check('immune','Doença não mágica, toxina ou perigo ambiental · imune, exceto Rádion'):
       sheet.origin==='tamaraneano'?check('immune','Vácuo espacial · imune a Dano ambiental e asfixia'):'')+
      check('isAttack', 'Dano de um Ataque', true) + check('critical', 'Foi uma Página Dupla de Ataque') +
      check('condition', 'Absorver todo o Dano do Ataque marcando uma Condição');
  }
  if (kind === 'action') {
    const presets=guidedActions(sheet,stats);
    return '<p>Use esta opção para gastar os recursos de uma ação feita fora da Torre. Se já rolou o ataque aqui, o custo já foi descontado.</p>'+(presets.length?select('Usar uma habilidade','preset',option(-1,'Outra ação')+presets.map((p,i)=>p.blocked?'<option disabled>'+esc(p.label+' · '+p.blocked)+'</option>':option(i,p.label)).join(''))+
      '<p class="rule-hint action-guide" aria-live="polite"></p><div class="action-extra"></div>':'')+'<label class="field">Ação, técnica ou poder<input name="label" required maxlength="180"></label>' +
      '<div class="form-grid two">' + numeric('Ações', 'actions', 1, 0, sheet.scene.mode==='livre'?3:sheet.scene.actions) +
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
  return '<p>A Tensão é o número que você precisa alcançar. Pergunte ao Editor qual é a Tensão. Se estiver disputando com alguém, informe o total que essa pessoa tirou.</p><div class="form-grid two">' + select('Atributo', 'attribute', attributes.map((item) => option(item, item)).join('')) +
    numeric('Tensão ou total do oponente', 'target', 15, -500, 500) +
    select('Referência de dificuldade · Tier '+sheet.tier,'difficulty',tensionOptions(sheet.tier,sheet.attrs[attributes[0]])) +
    (stats.predator?check('predator','Teste de visão ou olfato · Vantagem'):'')+
    numeric('Outro ajuste no Teste', 'modifier', 0, -100, 100) + rescue + '</div>' +
    (contexts.length?select('Situação', 'context',option('','Teste comum')+contexts.map(([id,label])=>option(id,label)).join('')):'')+
    (ia||senses.length?'<fieldset class="mind-options" disabled hidden><legend>Teste de Mente</legend>'+
      (senses.length?select('Sentido usado','sense',option('','Sem sentido especial')+senses.map(p=>option(p.key,powerById[p.key].name+' · '+sumText('1d20',stats.attrs.Mente+2*p.grade)+
        (p.key==='olfato-especial'&&sheet.scene.sceneUses.includes('scent')?' · já ativado':' · '+detCost(sheet,1,0,true)+' DET'))).join(''))+'<p class="rule-hint">A rolagem já inclui Mente e o bônus do sentido. A Torre desconta o custo ao rolar, a menos que você já tenha pago.</p>':'')+
      (ia?select('IA Tática','tactical',Array.from({length:1+Math.min(stats.currentDeterm,tierNumber(sheet.tier)*2)},(_,n)=>option(n,'+'+n+' · '+n+' DET')).join('')):'')+'</fieldset>':'')+
    (sheet.scene.biochemicalTarget ? '<label class="field">Alvo da interação<input name="subject" maxlength="120" value="'+esc(sheet.scene.biochemicalTarget)+'"></label>' : '')+
    '<label class="field">Dado que valeu (se já rolou)<input type="number" name="enteredFace" min="1" max="20"></label>'+
    check('opposed', 'Teste Oposto · compare os totais')+penalty+
    (sheet.scene.statuses.includes('Cego')?check('visual','A ação depende da visão'):'')+
    (sheet.scene.statuses.includes('Invisível')?check('needsSeen','A ação depende de alguém me ver'):'')+
    edgeFields()+'<p class="fine muted" data-test-total></p>';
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
    numeric('DET para Quase! (0 cancela)', 'lastTest', scene.lastTest, 0, 1000) + '</div>' +
    '<div class="form-grid two">' + check('reacted', 'Reação usada nesta Rodada', scene.reacted) +
    check('lastTestCut','Quase! reduz Corte a Fracasso',scene.lastTestCut) +
    check('recovered', 'Recuperar-se usado nesta Cena', scene.recovered) +
    check('actionTaken', 'Primeira Ação da Cena já realizada', scene.actionTaken) +
    (stats.powerGrade('forma-gigante') ? check('giant', 'Gigantificação ativa', scene.giant) : '') +
    (stats.powerGrade('resistencia-aprimorada') ? check('brace', 'Aguentar o Tranco ativo', scene.brace) : '') +
    (hasTrait(sheet, stats, 'imortal') ? check('immortalUsed', 'Retorno de Imortal indisponível nesta Edição', scene.immortalUsed) +
      check('immortalPending', 'Retorno de Imortal marcado para a próxima Rodada', scene.immortalPending) : '') + '</div>' +
    (used.length ? '<fieldset class="control-list"><legend>Habilidades com uso já registrado</legend>' +
      used.map(({ id, name, use }) => check(use + '-' + id, esc(name), scene[use].includes(id))).join('') + '</fieldset>' : '');
}

export function combatPanel(sheet, base, reference = '') {
  const stats = combatValues(sheet, base);
  const available = actionsForTurn(sheet) > 0;
  const actions = sheet.scene.mode!=='livre' && available && sheet.scene.actions > 0 && !stats.swarm && !stats.energyForm;
  const choices = combatAbilities(sheet, stats);
  const statuses = sheet.scene.statuses;
  const turns = '<div class="button-row">' +
    button('Rolar Teste', 'combat-dialog', 'shuffle', 'btn', 'data-id="test"' + (available ? '' : ' disabled')) +
    button('Rolar Ataque', 'combat-dialog', 'target', 'btn', 'data-id="attack"' + (actions ? '' : ' disabled')) +
    (sheet.scene.mode!=='livre' ? button('Resolver ataque recebido','combat-dialog','shield','btn','data-id="defend"') : '')+
    button('Receber Dano', 'combat-dialog', 'shield', 'btn', 'data-id="damage"') +
    (stats.powerGrade('hiperosmia') ? button('Análise Bioquímica','combat-dialog',null,'btn','data-id="biochem"'+(available?'':' disabled')) : '')+
    button('Registrar Ação', 'combat-dialog', 'plus', 'btn', 'data-id="action"' + (available ? '' : ' disabled')) +
    (sheet.scene.mode!=='livre' ? button('Nova Rodada', 'combat-round', 'history', 'btn') : '') + '</div>';
  const details = '<details class="learned" data-disclosure="quick-actions"><summary>Movimentos e habilidades</summary><p class="fine muted">Toque para usar. A Torre desconta o custo indicado. Para conferir o efeito antes, abra Minha ficha e efeitos logo acima.</p><div class="button-row ability-buttons">' + choices.filter(({id})=>id!=='biochem').map(({ id, name, det, actions, disabled, reason }) =>
    button(name + (reason ? ' · '+reason : '') + (actions ? ' · '+actions+(actions===1?' Ação':' Ações') : '') + (det ? ' · ' + det + ' DET' : ''), 'combat-ability', null, 'btn', 'data-id="' + id + '"' +
      (disabled || !available ? ' disabled' : ''))).join('') +
    (stats.giant ? button('Voltar ao tamanho normal', 'combat-ability', null, 'btn', 'data-id="end-giant"') : '') + '</div></details>';
  const defenses=defenseValues(sheet,stats);
  const initiative = stats.initiative + sheet.scene.initiativeBoost;
  const reason=!available ? (sheet.scene.conditions.includes('K.O.')?'Seu herói está em K.O.':'Seu herói está Adormecido.')+' Só volte a agir quando esse efeito acabar.' :
    stats.swarm||stats.energyForm?'Saia da forma atual para voltar a atacar.':sheet.scene.mode!=='livre'&&!sheet.scene.actions?'Você usou todas as Ações. Quando chegar sua vez, toque em Novo turno.':'';
  const facts = (reason?'<p class="rule-hint">'+reason+'</p>':'')+
    '<dl class="combat-numbers">'+[
      ['Iniciativa',initiative],['Defesa',stats.defense],['Redução de Dano',stats.rd],
      ['Bloqueio',defenses.block],['Esquiva',defenses.dodge],
      ['Ataque base',stats.attack>=0?'+'+stats.attack:stats.attack],['Dado de Dano',stats.die],
      ['Penalidade de ataque',actionPenalty(sheet)?'−'+actionPenalty(sheet):'0']
    ].map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
    choices.filter(a=>['sonic','deflect'].includes(a.id)).map(a=>'<p class="fine">'+esc(a.name)+' · Defesa '+defenses[a.id]+' contra ataques à distância · '+a.det+' DET'+(a.disabled?' · indisponível agora':'')+'</p>').join('')+
    (sheet.scene.mode==='livre'?'':'<p class="fine muted">'+(sheet.scene.reacted?'Você já reagiu. A Reação volta na próxima Rodada.':canReact(sheet)?'Guarde 1 Ação para reagir com Bloqueio ou Esquiva.':'Você não pode reagir agora. Confira suas Ações e Condições.')+'</p>')+
    '<details class="learned" data-disclosure="combat-help"><summary>Como usar estes valores?</summary>'+
    '<p>Iniciativa define quem age primeiro. Para acertar você, o ataque precisa alcançar sua Defesa. A Redução de Dano (RD) diminui o dano recebido.</p>'+
    '<p>Bloqueio e Esquiva já incluem sua Defesa. Use uma Reação para escolher um deles. A Torre desconta a penalidade no próximo ataque. Ela zera no seu novo turno.</p>'+
    '<p>Use Rolar Teste para tentar algo arriscado. Para usar um poder sem atacar, escolha Registrar Ação. DET significa Determinação.</p>'+
    '<div class="context-rules">'+['Atacar','Múltiplos Ataques','Dano e RD','Ações livres e Reações'].map(t=>manualLink(rulePath(t),t)).join('')+'</div></details>'+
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
    button((sheet.scene.lastTestCut ? 'Atenuar Corte Editorial · ' : 'Quase! · ') + sheet.scene.lastTest + ' DET', 'combat-almost', 'plus', 'btn') : '';
  const immortal = sheet.scene.immortalPending ? '<p class="fine">Imortal · retorno previsto na próxima Rodada.</p>' +
    button('Cancelar retorno de Imortal', 'combat-immortal', 'x', 'btn subtle') :
    sheet.scene.immortalOffered && sheet.scene.conditions.includes('K.O.') ?
      button('Escolher retorno de Imortal', 'combat-immortal', 'plus', 'btn') : '';
  const log = sheet.scene.log.length ? '<details data-disclosure="log-' + esc(sheet.id) +
    '" open><summary>Últimas ações e rolagens</summary><p class="fine muted">Apagar um registro só limpa a lista. Para voltar atrás, use Desfazer no painel de mesa.</p><ol class="combat-log">' +
    sheet.scene.log.map((entry, index) => '<li>' + esc(entry) + ' ' +
      button('Excluir registro', 'remove-combat-log', 'x', 'btn subtle compact', 'data-index="' + index + '"') + '</li>').join('') +
    '</ol>' + button('Limpar histórico de jogo', 'clear-combat-log', 'trash', 'btn') + '</details>' : '';
  return section('Combate e Testes', sheet.scene.mode==='livre'?'Role quando houver risco. O Editor define o Atributo e a Tensão.':'Quando todos tiverem jogado, use Nova Rodada. Isso libera a Reação e os usos por Rodada. Quando chegar sua vez, use Novo turno.', turns + facts + reference + details + boost + almost + immortal + log, 'target');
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
        (uses && (sheet.scene.mode==='livre'||sheet.scene.actions) && actionsForTurn(sheet) ? '' : ' disabled')) +
      (id.startsWith('pocket:') ? button('Remover ' + equipmentById[key].name, 'drop-gadget', 'x', 'btn subtle compact',
        'data-id="' + esc(key) + '"') : '') +
      '<details data-disclosure="gadget-' + esc(id) + '" open><summary>Efeito</summary><p class="fine">' +
      esc(equipmentRules[equipmentById[key].name]?.[1] || '') + '</p></details></div>';
  }).join('');
  return section('Apetrechos', 'Recarregam no início da Edição.', add + '<div class="track-grid">' + rows + '</div>', 'gem');
}

export function technologyChoice(sheet){
  const stats=combatValues(sheet);
  if(!stats.gifts.knowledge.has('tecnologia')&&!sheet.knowledge.some(t=>t.key==='tecnologia')) return '';
  return select('Tecnologia · escolha o Apetrecho para a nova Edição','gadget',equipment.filter(e=>e.group==='Apetrecho')
    .map(e=>'<option value="'+e.id+'"'+(sheet.scene.techGadget===e.id?' selected':'')+'>'+esc(e.name)+'</option>').join(''));
}
