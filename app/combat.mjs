import { consumeEdges, damageEdgeInstruction, edgeAdjustment, edgeSource, edgeSummary, sceneEdgeSources, settleEdges } from './roll-edges.mjs';
import { activeSceneEffects, applyEffectValues, tickEffects } from './scene-effects.mjs';
import { defendAgainst, resolveCheck } from './check-resolution.mjs';
import {withGrants,powerEnabled,powerAccessEnabled,powerCanActivate,actionQuote,grantCondition,powerConfiguration,usageContexts,abilityRestriction,repairBlockReason} from './power-play.mjs';
import {activePowers} from './origin-play.mjs';
import { attributes, knowledgeById, powerById, tierNumber, slug } from './entropy-data.mjs';
import { energyGrant, energyRank } from './rule-options.mjs';
import { calculate,normalizeRow } from './entropy.mjs';
import { conditionCount, actionsForTurn, markConditions, newTurn, setCurrentDetermination } from './play.mjs';
import { randomIndex } from './randomness.mjs';

export const rollDie = (sides, crypto) => randomIndex(sides, crypto) + 1;

export { edgeAdjustment };

export function rollCheck({ modifier, target, edge = 0, fixed = false, attack = false }, crypto) {
  const dice = fixed ? [20] : [rollDie(20, crypto)];
  if (!fixed && edge) dice.push(rollDie(20, crypto));
  const face = edge < 0 ? Math.min(...dice) : Math.max(...dice);
  const adjustment = edgeAdjustment(edge);
  const total = face + modifier + adjustment;
  return {dice,face,modifier:modifier+adjustment,total,target,...resolveCheck({total,target,face,fixed,attack})};
}

function attributeSources(sheet, attribute, attack=false) {
  const {conditions,statuses}=sheet.scene;
  return [
    sheet.scene.sensoryPenalty && edgeSource('Estímulo intenso',-1),
    conditions.includes('Ferido') && edgeSource('Ferido',-1,{reason:sheet.perfectBody?'Corpo Perfeito':''}),
    attack&&statuses.includes('Caído') && edgeSource('Caído',-1),
    statuses.includes('Abalado')&&['Mente','Espírito'].includes(attribute) && edgeSource('Abalado',-1),
    statuses.includes('Enfraquecido')&&attribute==='Potência' && edgeSource('Enfraquecido',-1),
    statuses.includes('Exausto')&&['Potência','Resistência','Mente'].includes(attribute) && edgeSource('Exausto',-1),
  ].filter(Boolean);
}

export function attributeEdge(sheet, attribute, attack=false) {
  return settleEdges(attributeSources(sheet,attribute,attack)).net;
}

function visibilitySources(sheet,stats,{visual,fear,unseen,needsSeen}={}) {
  const olfactory=stats.powerGrade('hiperosmia')>=2 ? 'Visão Olfativa' : '';
  const {statuses,environment}=sheet.scene;
  return [
    visual&&statuses.includes('Cego') && edgeSource('Cego',-1,{reason:olfactory}),
    unseen && edgeSource('Alvo invisível ou encoberto',-1,{reason:olfactory}),
    needsSeen&&statuses.includes('Invisível') && edgeSource('Invisível · precisa ser visto',-1),
    fear&&(statuses.includes('Assustado')||sheet.origin==='marciano'&&environment.fire) && edgeSource('Assustado · fonte do medo',-1),
  ].filter(Boolean);
}

const reportEdges = result => result.advantages.length || result.disadvantages.length || result.excluded.length ? edgeSummary(result) : '';

export function combatValues(sheet, stats = calculate(sheet)) {
  if(stats.inCombat) return stats;
  const blocked=sheet.scene.blockedPowers;
  const allowed=rows=>{const active=rows.filter(row=>!blocked.includes(row.key)&&powerAccessEnabled(sheet,row));return active.length===rows.length?rows:active;};
  const rows=allowed(activePowers(sheet,withGrants(sheet,allowed(stats.selected.powers))));
  const env=sheet.scene.environment;
  if(rows!==stats.powerRows){
    const active=calculate(sheet,rows);
    stats={...active,powerRows:active.selected.powers,spent:stats.spent,left:stats.left,costs:stats.costs,review:stats.review,errors:stats.errors,warnings:stats.warnings};
  }
  if(sheet.origin==='amazona' && env.sister){
    const bonus=Math.max(tierNumber(sheet.tier),tierNumber(env.sister));
    stats={...stats,maxDeterm:stats.maxDeterm+bonus,currentDeterm:sheet.scene.current??stats.maxDeterm+bonus};
  }
  const powerGrade = (key) => stats.powerRows.find((power) => power.key === key)?.grade ?? 0;
  const training=stats.powerRows.find(item=>item.key==='artes-marciais');
  const offenseRule=sheet.homebrew&&training?usageContexts[training.offenseBlockedWhen]:null;
  const grounded=!!offenseRule?.matches(sheet.scene);
  const effects=grounded?stats.effects.flatMap(line=>{
    if(line.startsWith('Artista Marcial •')) return ['Artista Marcial • Espírito +'+stats.martialArtist+' fora de ataques'];
    if(line.startsWith('Pugilista •')) return stats.suitStrength?[]:['Pugilista • Potência +'+stats.pugilist+' fora de ataques'];
    return [line];
  }):stats.effects;
  const mimic=powerGrade('mimetismo-animal');
  const adapted=name=>!!mimic&&sheet.scene.adaptations.includes(name);
  const energy=powerGrade('absorcao-de-energia');
  const charged=energy>=3?sheet.scene.energyBoost:'';
  const energyForm=energy>=4 && sheet.scene.energyRounds>0;
  const swarm=mimic>=3 && adapted('Forma de Enxame');
  const predator=mimic>=2 && adapted('Sentidos de Predador');
  const giant = sheet.scene.giant && stats.currentDeterm > 0 && !sheet.scene.conditions.includes('K.O.') ? powerGrade('forma-gigante') : 0;
  return applyEffectValues({
    ...stats, effects,inCombat:true, giant, powerGrade, rd: stats.rd + giant,
    swarm,predator,energyForm,adapted,mimic,
    martialRestricted:grounded,martialRestriction:grounded?offenseRule.label:'',precise:stats.precise&&!grounded,jab:stats.jab&&!grounded,
    defense:stats.defense+(adapted('Couro Reforçado')?mimic:0),
    die:sheet.scene.sceneUses.includes('skill-mundo-de-papelao')?({'1d6':'1d8','1d8':'1d10','1d10':'1d12','1d12':'1d20'}[stats.die]??stats.die):stats.die,
    initiative:stats.initiative+(sheet.scene.sceneUses.includes('skill-entrada-triunfal')?tierNumber(sheet.tier)+1:0)+(charged==='Agilidade'?energy:0),
    maxDeterm:stats.maxDeterm+(charged==='Resistência'?energy:0),
    currentDeterm:stats.currentDeterm+(charged==='Resistência'&&sheet.scene.current==null?energy:0),
    attrs: { ...stats.attrs, Potência: stats.attrs.Potência + 2 * giant+(charged==='Potência'?energy:0),
      Agilidade:stats.attrs.Agilidade+(charged==='Agilidade'?energy:0),
      Resistência: stats.attrs.Resistência + 2 * giant+(charged==='Resistência'?energy:0) },
  },activeSceneEffects(sheet.scene.effects.filter(effect=>!effect.power||powerGrade(effect.power)>0)));
}

export function actionPenalty(sheet) {
  return (sheet.scene.sceneUses.includes('feral') ? 4 : 5) * (sheet.scene.attackCount + sheet.scene.recoveryActions);
}

export const canReact = (sheet) => sheet.scene.mode!=='livre' && !sheet.scene.reacted && sheet.scene.actions > 0 && actionsForTurn(sheet) > 0;
export function detCost(sheet, cost, actions = 0, power = false) {
  const rescue = sheet.scene.mode === 'resgate';
  if (rescue && actions > 0 && !sheet.scene.actionTaken && sheet.skills.includes('Heroísmo Clássico')) return 0;
  const surcharge = rescue && power && sheet.archetype === 'anti-heroi' ? 2 : 0;
  const multiplier = sheet.scene.confusion >= 5 && sheet.scene.statuses.includes('Confuso') ? 2 : 1;
  return (cost + surcharge) * multiplier;
}

function canPayAction(sheet, stats, actions, det, reaction) {
  return Number.isInteger(actions) && actions >= 0 && (sheet.scene.mode === 'livre' ? actions <= 3 : actions <= sheet.scene.actions) &&
    Number.isInteger(det) && det >= 0 && det <= stats.currentDeterm && actionsForTurn(sheet) > 0 &&
    (!reaction || (sheet.scene.mode !== 'livre' && actions >= 1 && canReact(sheet)));
}

export function payAction(sheet, stats, actions, det = 0, reaction = false) {
  if (!canPayAction(sheet, stats, actions, det, reaction)) return false;
  if (sheet.scene.mode !== 'livre') sheet.scene.actions -= actions;
  if (actions > 0) sheet.scene.actionTaken = true;
  if (reaction) sheet.scene.reacted = true;
  if (det) setCurrentDetermination(sheet, stats.currentDeterm, stats.currentDeterm - det);
  sheet.scene.lastTest = 0;
  sheet.scene.lastTestCut = false;
  return true;
}

export function recordPlay(sheet, text) {
  sheet.scene.log = [text, ...sheet.scene.log].slice(0, 20);
}

export function canChangePowerAccess(sheet,item){
  if(!item||sheet.scene.blockedPowers.includes(item.key)||!activePowers(sheet,[item]).some(row=>row.id===item.id)) return false;
  return grantCondition(sheet,item)?.scope==='all'?powerCanActivate(sheet,item):powerEnabled(sheet,item);
}

export function updateGrantAccess(sheet,stats,id,configuration) {
  const item=calculate(sheet).selected.powers.find(row=>row.id===id);
  if(!canChangePowerAccess(sheet,item)) return false;
  const name=item.name||powerById[item.key]?.name||'Poder';
  if(configuration!==undefined){
    const setup=powerConfiguration(sheet,item);
    const next=configuration.trim().slice(0,100);
    if(!powerAccessEnabled(sheet,item)||!setup||!next||next.toLocaleLowerCase('pt-BR')===setup.name.toLocaleLowerCase('pt-BR')||setup.used||
      !payAction(sheet,stats,setup.actions)) return false;
    sheet.scene.grantConfigurations[id]=next;
    if(item.configureOnce&&sheet.scene.mode!=='livre') sheet.scene.grantSwitches.push(id);
    recordPlay(sheet,name+' · configuração '+next+' · '+setup.actions+(setup.actions===1?' Ação':' Ações'));
    return true;
  }
  const condition=grantCondition(sheet,item);
  if(!condition) return false;
  if(!condition.enabled&&condition.actions&&!payAction(sheet,stats,condition.actions)) return false;
  const states=condition.custom?sheet.scene.customGrantStates:sheet.scene.grantStates;
  states[id]=!condition.enabled;
  if(condition.scope==='all'&&sheet.scene.current!=null){
    const max=combatValues(sheet).maxDeterm;
    if(max<stats.maxDeterm) sheet.scene.current=Math.min(sheet.scene.current,max);
  }
  recordPlay(sheet,name+(condition.enabled?' · acesso encerrado':' · acesso ativado')+
    (!condition.enabled&&condition.actions?' · '+condition.actions+(condition.actions===1?' Ação':' Ações'):''));
  return true;
}

export function recordAction(sheet, stats, { label, actions, det, attack, reaction, power,choice,quantity,boost }) {
  const scene=sheet.scene;
  const quote=actionQuote(choice,quantity);
  const title=choice?.title;
  if(attack && (stats.swarm||stats.energyForm)) return false;
  if(choice){
    if(choice.owner&&!stats.powerRows.some(item=>item.id===choice.owner&&powerAccessEnabled(sheet,item))) return false;
    if(title==='Protocolos de Autorreparo'&&repairBlockReason(sheet,stats)) return false;
    if(abilityRestriction(sheet,stats.powerRows.find(item=>item.id===choice.owner),choice.ability)) return false;
    if(choice.blocked || (choice.adaptation && (scene.adaptations.includes(title)||scene.adaptations.length>=stats.mimic)) || (choice.use&&scene[choice.use].includes(choice.id))||
      !Number.isInteger(quote.charge)||quote.charge<0||quote.charge>scene.charge||
      (title==='Detonação Total'&&quote.charge<1)||(title==='Rajada Energética'&&quote.charge>1)||
      (title==='Respiração Aquática'&&quote.det<1)||(title==='Absorver a Dor'&&quote.det>10)||
      (title==='Aumento Físico'&&!['Potência','Agilidade','Resistência'].includes(boost))) return false;
    actions=choice.actions;
    label=choice.label;
    reaction=!!choice.reaction;
    power=true;
    det=quote.det??det;
  }
  if(power && sheet.origin==='mitico' && sheet.scene.environment.lost) return false;
  const cost = detCost(sheet, det, actions, power);
  if (!label || !payAction(sheet, stats, actions, cost, reaction)) return false;
  if(choice){
    scene.charge-=quote.charge;
    if(choice.use) scene[choice.use].push(choice.id);
    if(choice.adaptation) scene.adaptations.push(title);
    if(quote.condition) markConditions(sheet,conditionCount(sheet)+1);
    if(title==='Voo Tático') scene.airborne=true;
    if(title==='Protocolos de Autorreparo') markConditions(sheet,conditionCount(sheet)-1);
    if(title==='Aumento Físico') scene.energyBoost=boost;
    if(title==='Forma de Energia') scene.energyRounds=stats.powerGrade('absorcao-de-energia');
    if(title==='Rajada Energética'&&quote.charge) label+=' · dado aumentado em um passo';
    if(title==='Detonação Total'){
      label+=' · '+quote.charge+' Dados de Dano no Local, inclusive em você';
      if(!scene.statuses.includes('Exausto')){
        scene.statuses.push('Exausto');
        scene.sceneUses.push('exhaustion');
      }
    }
  }
  if (attack) {sheet.scene.attackCount++;sheet.scene.firstAttackDone=true;}
  recordPlay(sheet, label + ' · ' + actions + (actions===1?' Ação · ':' Ações · ') + cost + ' DET' + (reaction ? ' · Reação' : ''));
  return true;
}

export function boostInitiative(sheet, stats, amount) {
  if (!Number.isInteger(amount) || amount < 1 || sheet.scene.initiativeBoost || !payAction(sheet, stats, 0, amount)) return false;
  sheet.scene.initiativeBoost = amount;
  recordPlay(sheet, 'Iniciativa ' + (stats.initiative + amount) + ' · ' + amount + ' DET');
  return true;
}

const knowledgeSituations=[
  ['investigacao','clues','Procurar pistas'],
  ['espionagem','disguise','Disfarçar-se'],
  ['subterfugio','stealth','Esgueirar-se · Agilidade','Agilidade'],
  ['ocultismo','arcana','Investigar magia ou preparar ritual · Mente','Mente'],
  ['tecnologia','tech','Hackear ou decifrar com ferramentas'],
  ['acrobacia','acrobat','Escalar, saltar ou fazer acrobacias'],
  ['acrobacia','obstacles','Cruzar obstáculos depressa',null,5],
  ['diplomacia','authority','Interação com autoridade',null,5],
  ['mundo-do-crime','crime','Interação com criminosos ou informantes',null,5],
  ['ciencias-biologicas','bio','Análise biológica · Mente','Mente'],
  ['pilotagem','drive','Conduzir veículo'],
  ['artes','art','Teste artístico'],
  ['academico','research','Pesquisar na especialidade'],
  ['academico','peer','Interação com colegas da área',null,5],
  ['medicina','medical','Atendimento médico em resgate']
];
const knows=(sheet,stats,key)=>stats.gifts.knowledge.has(key)||sheet.knowledge.some(t=>t.key===key);
export function situationAttribute(context){
  return knowledgeSituations.find(row=>row[1]===context)?.[3];
}

export function testContexts(sheet,stats){
  const options=knowledgeSituations.filter(([key,id])=>knows(sheet,stats,key)&&(id!=='medical'||sheet.scene.mode==='resgate'))
    .map(([,id,label,,discount])=>[id,label+(discount?' · −5 Tensão':' · Vantagem')]);
  if(sheet.origin==='meta-animal') options.push(['wild','Orientação ou emboscada · Mente ou Agilidade']);
  if(knows(sheet,stats,'investigacao')||knows(sheet,stats,'sobrevivencia')||sheet.origin==='meta-animal'||stats.powerGrade('hiperosmia')||stats.powerGrade('olfato-especial'))
    options.push(['track','Rastrear · Investigação ou Sobrevivência']);
  if (sheet.scene.biochemicalTarget || sheet.archetype==='detetive' && sheet.scene.sceneUses.includes('case-active')) options.push(['social','Interagir com alguém']);
  if(sheet.skills.includes('Olhar do Forasteiro')) options.push(['search','Procurar ou perceber · Mente']);
  return options;
}
const knowledgeEdge=(key)=>edgeSource(key==='investigacao'?'Lupa na Mão (Investigação)':knowledgeById[key].name);

export function testQuote(sheet,stats,{attribute,target,edge=0,modifier,opposed,actions=0,context='',sense='',predator=false,
    paid=false,tactical=0,subject='',sources=[],visual=false,fear=false,needsSeen=false}) {
  if (!attributes.includes(attribute)||!Number.isInteger(target)||!Number.isInteger(edge)||!Number.isInteger(modifier)) return null;
  const mind=attribute==='Mente';
  const tracking=context==='track';
  const found=[];
  const situation=knowledgeSituations.find(([key,id])=>id===context&&knows(sheet,stats,key));
  if (situation) {
    const [key,id,,attr,discount]=situation;
    if (attr&&attribute!==attr || id==='medical'&&sheet.scene.mode!=='resgate') return null;
    if (discount) {if (!opposed) target-=discount;}
    else found.push(knowledgeEdge(key));
  }
  if (tracking) for (const key of ['investigacao','sobrevivencia']) if (knows(sheet,stats,key)) found.push(knowledgeEdge(key));
  if (predator&&stats.predator) found.push(edgeSource('Sentidos de Predador'));
  if (attribute==='Potência'&&stats.adapted('Força do Urso')||attribute==='Agilidade'&&stats.adapted('Agilidade Felina')) modifier+=stats.mimic;
  if (sheet.scene.sceneUses.includes('memory')) found.push(edgeSource('Absorção de Memória'));
  if (sheet.origin==='meta-animal'&&(mind||attribute==='Agilidade')&&(tracking||context==='wild')) found.push(edgeSource('Sobrevivência Selvagem'));
  if (mind&&['search','clues'].includes(context)&&sheet.skills.includes('Olhar do Forasteiro')) {
    found.push(edgeSource('Olhar do Forasteiro'));
    if (knows(sheet,stats,'investigacao') && context==='search') found.push(knowledgeEdge('investigacao'));
  }
  if (mind&&tracking&&stats.powerGrade('hiperosmia')) found.push(edgeSource('Rastreador Supremo'));
  const social=['social','disguise','authority','crime','peer'].includes(context);
  const biochemical=social&&subject.trim()&&slug(subject)===slug(sheet.scene.biochemicalTarget);
  if (biochemical) found.push(edgeSource('Análise Bioquímica'));
  const sensory=stats.powerRows.find(row=>['visao-especial','olfato-especial','audicao-especial'].includes(row.key)&&row.key===sense);
  if (sense&&(!sensory||!mind)) return null;
  if (tracking&&sensory?.choices?.some(c=>c.key==='olfato-especial:faro-rastreador')) found.push(edgeSource('Faro Rastreador'));
  if (!Number.isInteger(tactical)||tactical<0||tactical>2*tierNumber(sheet.tier)||
     (tactical&&(!mind||sheet.origin!=='construto'||sheet.constructUpgrade!=='IA Tática'))) return null;
  const prepaid=sense==='olfato-especial'&&sheet.scene.sceneUses.includes('scent');
  const det=tactical+(sensory&&!paid&&!prepaid?detCost(sheet,1,0,true):0);
  if (sheet.origin==='tamaraneano'&&sheet.scene.environment.emotion) found.push(edgeSource('Empatia Volátil'));
  if (social&&sheet.scene.sceneUses.includes('case-active')) found.push(edgeSource('Caso Arquivado',-1));
  if (actions===2) found.push(edgeSource('2 Ações de Resgate'));
  const kind=opposed?'opposed':sheet.scene.mode==='resgate'?'rescue':'test';
  const edges=settleEdges([...found,...attributeSources(sheet,attribute),...visibilitySources(sheet,stats,{fear,visual,needsSeen}),
    ...sceneEdgeSources(sheet,stats,kind),...sources],{fixed:actions===3,legacy:edge});
  const bonus=stats.attrs[attribute]+modifier+2*(sensory?.grade||0)+tactical;
  return {edges,bonus,target,det,prepaid,sensory,biochemical};
}

export function rollAttribute(sheet,stats,args,crypto) {
  const {attribute,opposed,actions=0,enteredFace=0,tactical=0}=args;
  if (actionsForTurn(sheet)===0) return false;
  if (actions&&(sheet.scene.mode!=='resgate'||opposed||!canPayAction(sheet,stats,actions,0,false))) return false;
  if (enteredFace&&(!Number.isInteger(enteredFace)||enteredFace<1||enteredFace>20||actions===3)) return false;
  const quote=testQuote(sheet,stats,args);
  if (!quote) return false;
  const {edges,bonus,target,det,prepaid,sensory,biochemical}=quote;
  if (det>stats.currentDeterm) return false;
  const roll=enteredFace?{
    dice:[enteredFace],face:enteredFace,modifier:bonus+edges.adjustment,total:enteredFace+bonus+edges.adjustment,target,
  }:rollCheck({modifier:bonus,target,edge:edges.net,fixed:edges.fixed},crypto);
  Object.assign(roll,resolveCheck({...roll,fixed:edges.fixed,opposed}),{edges});
  if (biochemical) sheet.scene.biochemicalTarget='';
  sheet.scene.sceneUses=sheet.scene.sceneUses.filter(id=>id!=='memory'&&(!prepaid||id!=='scent'));
  if (actions||det) payAction(sheet,stats,actions,det);
  consumeEdges(sheet.scene,edges);
  afterOriginRoll(sheet,roll);
  sheet.scene.sensoryPenalty=false;
  sheet.scene.lastTest=roll.almost||0;
  sheet.scene.lastTestCut=!!roll.mitigates;
  recordPlay(sheet,[attribute,reportEdges(edges),sensory&&powerById[sensory.key].name+' +'+2*sensory.grade,
    tactical&&'IA +'+tactical,det&&'−'+det+' DET'].filter(Boolean).join(' · ')+' · '+checkText(roll)+
    (opposed?' · total oposto ':' · Tensão ')+target);
  return roll;
}

export function useAlmost(sheet, stats) {
  const cost = sheet.scene.lastTest;
  const mitigates = sheet.scene.lastTestCut;
  if (cost < 1 || cost > stats.currentDeterm || actionsForTurn(sheet) === 0) return false;
  setCurrentDetermination(sheet, stats.currentDeterm, stats.currentDeterm - cost);
  sheet.scene.lastTest = 0;
  sheet.scene.lastTestCut = false;
  recordPlay(sheet, 'Quase! · ' + cost + ' DET · ' + (mitigates ? 'Corte Editorial reduzido a Fracasso' : 'Fracasso convertido em Sucesso'));
  return true;
}

function checkText(roll) {
  return 'd20 [' + roll.dice.join(', ') + '], valeu ' + sumText(roll.face,roll.modifier) + ' = ' + roll.total + ' · ' + roll.outcome;
}

// Modificadores isolados usam sign(). Em contas, o operador separa dois termos.
export const sumText = (base,value) => String(base)+(value ? (value<0?' − ':' + ')+Math.abs(value) : '');
export const diceText = text => text?.replace(/(\b\d*d\d+)\s*([+−-])\s*(\d+)/gi,(_,die,op,n)=>sumText(die,op==='+'?Number(n):-Number(n)));
export function attackText(a) {
  const damage=a.manualDamage || (a.fixedDamage ?? sumText(a.count+'d'+a.sides,a.bonus));
  return ['Ataque '+sumText('1d20',a.attack),'Dano '+damage,a.type,a.ignore && 'Ignora '+a.ignore+' de RD',a.note].filter(Boolean).join(' · ');
}
export function defenseValues(sheet,stats){
  const block=stats.defense+stats.attrs.Resistência;
  return {block,projectile:sheet.equipment.some(t=>t.equipped&&t.key==='traje-reforcado-com-kevlar')?2:0,dodge:stats.defense+stats.attrs.Agilidade,
    deflect:stats.defense+2*tierNumber(sheet.tier)+1,
    sonic:block+stats.powerGrade('ataque-supersonico')+1};
}

export function attackOptions(sheet, stats) {
  if(stats.martialRestricted) stats={...stats,martialArtist:0,pugilist:0,attrs:{
    ...stats.attrs,
    Potência:stats.attrs.Potência-(stats.suitStrength?0:stats.pugilist),
    Espírito:stats.attrs.Espírito-stats.martialArtist,
  }};
  const sides = Number(stats.die.slice(2));
  const melee = { melee:true, count: 1, sides, bonus: stats.attrs.Potência, type: 'Físico' };
  const attack = stats.attack + stats.martialArtist + stats.naturalWeaponBonus;
  const bonus = melee.bonus + stats.pugilist;
  const attacks = [{ id: 'unarmed', label: 'Desarmado', attack, ...melee, bonus }];
  if(stats.adapted('Garras da Fera')){
    attacks[0].sides=({4:6,6:8,8:10,10:12,12:20})[sides]||sides;
    attacks[0].type='Cortante ou Perfurante';
  }
  const natural={...melee,sides:attacks[0].sides,type:attacks[0].type};
  if(sheet.origin==='meta-animal' && !stats.naturalWeaponBonus) attacks.push({id:'natural',label:'Armas naturais · presas, garras ou chifres',attack,...natural,bonus:bonus+1});
  if (stats.naturalWeaponBonus) attacks.push({ id: 'natural', label: 'Presas / Garras', attack, ...natural, bonus: bonus + Number(sheet.origin === 'meta-animal'), natural: true, ignore: stats.naturalWeaponBonus >= 3 ? stats.naturalWeaponBonus : 0 });
  for (const item of stats.selected.equipment) {
    const ranged = item.key === 'arma-a-distancia';
    if (!ranged && item.key !== 'arma-marcial') continue;
    const atlante = sheet.origin==='atlante' && (item.atlante||item.answers?.model==='Tridente') ? tierNumber(sheet.tier) : 0;
    const iconic = slug(item.name||'') && sheet.traits.some(t=>t.key==='arma-iconica' && t.answers?.weaponId===item.id) ? 2 : 0;
    const reach = ranged ? ['Próximo','Afastado','Distante'][Number(item.expandedReach)+Number(!!stats.sniper)] : 'Adjacente';
    const marksman=ranged && sheet.traits.some(t=>t.key==='atirador-nato') ? Math.max(0,Math.min(3,stats.attrs.Precisão)) : 0;
    const pierce=!ranged && item.weaponType==='Perfurante'?stats.pierce:0;
    const impact=!ranged && item.weaponType==='Contundente'?stats.impact:0;
    const weapon={ id: 'gear-' + item.id, label: (item.name || (ranged ? 'Arma à distância' : 'Arma marcial')) + ' · ' + reach,
      ...melee, melee:!ranged, ranged, reach, ignore:impact+(item.material==='promecio'?tierNumber(sheet.tier):0),
      note:[item.weaponType,item.material==='kryptonita'?'Kryptonita · fraqueza kryptoniana (p. 70)':'',
        ranged && ['promecio','kryptonita'].includes(item.material)?'Munição especial · no fim da Cena de uso, role '+stats.die+'. Com 1, ela acaba.':''].filter(Boolean).join(' · '),
      attack: stats.attack + Number(ranged) + atlante + iconic + pierce, bonus: (ranged ? stats.aim : melee.bonus + 1 + stats.rhythm) + iconic + pierce };
    attacks.push(weapon);
    if(marksman) attacks.push({...weapon,id:'marksman-'+item.id,label:weapon.label+' · Atirador Nato · 1 DET',bonus:weapon.bonus+marksman,traitCost:1});
  }
  const claws=stats.powerRows.find(p=>p.key==='presas-garras'&&p.grade>=4)?.answers?.claws;
  if(claws) attacks.find(a=>a.id==='natural').type='Elemental ('+claws+')';
  if (stats.powerGrade('forca-de-aceleracao') >= 2) {
    attacks.push({ id: 'instant', label: 'Soco Instantâneo · Afastado · 2 DET', attack: stats.attack, ...melee, det: 2 });
    attacks.push({ id: 'tornado', label: 'Tornado Escarlate · Próximo · 2 DET', attack: stats.attack,
      fixedDamage: Math.floor(stats.attrs.Agilidade / 2), type: 'Físico', det: 2 });
  }
  for (const item of stats.powerRows.filter(energyGrant)) {
    if (!powerEnabled(sheet,item) || !item.damageAttribute || (['exoesqueleto','equipamento-unico'].includes(item.key) && !item.equipped)) continue;
    const boost = 1 + energyRank(item);
    const origin = item.key === 'arma-de-energia' ? 'Arma de Energia' : item.name || item.key.replaceAll('-',' ');
    const label = origin + ' · Adjacente ou Próximo';
    attacks.push({ id:'beam-'+item.id, label:label+' · Disparo Básico · 1 DET', attack:stats.attack+boost,
      count:1,sides,bonus:stats.attrs[item.damageAttribute]+boost,type:'Energético',det:1 });
    attacks.push({ id:'simple-'+item.id, label:label+' · Disparo simples · sem DET', attack:stats.attack,
      count:1,sides,bonus:0,type:'Energético' });
  }
  if(stats.powerGrade('feiticaria') || sheet.traits.some(t=>t.key==='iniciacao-magica' && t.answers?.spell==='Raio Místico') ||
    stats.powerRows.some(t=>t.key==='lanca-do-destino'||t.key==='elmo-do-destino'&&t.answers?.magic==='Feitiçaria')){
    attacks.push({id:'mystic',label:'Raio Místico · Próximo · 1 DET',attack:stats.attack-stats.attrs.Precisão+stats.attrs.Espírito,
      attribute:'Espírito',type:'Mágico',count:1,sides,bonus:stats.attrs.Espírito,det:1});
  }
  const arc = stats.powerRows.find((row) => row.key === 'eletrocinese' && row.damageAttribute);
  if (arc) {
    for (const attr of ['Precisão', 'Potência', 'Espírito']) {
      attacks.push({ id: 'arc-' + slug(attr), label: 'Descarga em Arco · ' + attr + ' · 1 DET',
        attack: stats.attack - stats.attrs.Precisão + stats.attrs[attr], attribute: attr,
        count: 1, sides, bonus: stats.attrs[arc.damageAttribute], type: 'Elemental (Elétrico)', det: 1, arc: true });
    }
  }
  const fire=stats.powerRows.find(p=>p.key==='pirocinese');
  const sound=stats.powerRows.find(p=>p.key==='ataque-supersonico');
  if(fire?.damageAttribute) attacks.push({id:'fire',label:'Disparo de Fogo · Próximo · 2 DET',det:2,
    attack:stats.attack+fire.grade,count:1,sides,bonus:stats.attrs[fire.damageAttribute],type:'Elemental (Fogo)'});
  if(sound?.damageAttribute) attacks.push({id:'sonic',label:'Impacto Sônico · Próximo · 2 Ações · 1 DET',det:1,required:2,
    attack:stats.attack,count:1,sides,bonus:stats.attrs[sound.damageAttribute],type:'Som',
    note:'Ao acertar, dispute Espírito contra Resistência para empurrar o alvo (p. 83).'});
  if(stats.powerGrade('aquamancia')>=4) attacks.push({id:'dehydrate',label:'Desidratação · 6 DET',det:6,
    attack:stats.attack,count:1,sides,bonus:stats.attrs.Espírito,type:'Elemental (Água)',note:'Ignora RD física. Acerto deixa o alvo Enfraquecido por uma Rodada.'});
  const strength=stats.powerGrade('superforca');
  if(strength>=5) attacks.push({...melee,id:'super-punch',label:'Super-Soco · 8 DET',det:8,attack:stats.attack+2*strength,
    bonus:melee.bonus+2*strength,note:'Ignora RD. Resolva o empurrão conforme a p. 129.'});
  if(stats.powerGrade('velocidade-sobre-humana')>=3) attacks.push({...melee,id:'momentum',label:'Impacto de Momentum · Próximo · 4 DET',
    attack:stats.attack,sides:({4:6,6:8,8:10,10:12,12:20})[sides]||sides,det:4});
  const flight=stats.powerGrade('voo');
  if(flight>=3) attacks.push({...melee,id:'dive',label:'Mergulho de Rapina · em voo · Próximo · 2 Ações · 4 DET',
    attack:stats.attack+flight,det:4,required:2,criticalCount:3});
  if(stats.giant>=4) attacks.push({...melee,melee:false,id:'hurl',label:'Arremesso Colossal · até Afastado · 6 DET',
    attack:stats.attack,det:6,count:2,criticalCount:3,note:'Requer um objeto enorme.'});
  if(stats.attached) for(const option of attacks){
    if(option.fixedDamage!=null) option.fixedDamage+=stats.attached;
    else option.bonus+=stats.attached;
  }
  for (const item of stats.selected.attacks) {
    const damage = parseDamage(item.damage);
    attacks.push({ id: 'custom-' + item.id, label: [item.name||'Ataque',item.reach].filter(Boolean).join(' · '), note:item.note, attack: stats.attack + item.attack,
      ...damage, type: item.damageType, manualDamage: damage ? '' : item.damage });
  }
  return attacks;
}

function parseDamage(value) {
  const text = value.trim().replace(/\s+/g, '').replace('−', '-');
  if (/^\d{1,5}$/.test(text)) return { fixedDamage: Number(text) };
  const match = /^(\d{0,2})[dD](4|6|8|10|12|20|100)([+-]\d{1,5})?$/.exec(text);
  if (!match || match[1] === '0' || match[1] === '00') return null;
  return { count: Number(match[1] || 1), sides: Number(match[2]), bonus: Number(match[3] || 0) };
}

export function attackQuote(sheet,stats,attack,{actions,edge=0,precise=false,powerful=false,penaltyStep=5,
    sources=[],damageSources=[],fear=false,visual=true,unseen=false,range=''}) {
  const id=attack.id;
  const extra = Boolean(powerful && attack.melee && stats.powerGrade('superforca'));
  if (!Number.isInteger(penaltyStep) || penaltyStep < 0 || penaltyStep > 5) return null;
  const unarmed = id === 'unarmed' || id === 'natural';
  if (precise && (!unarmed || !stats.precise)) return null;
  const costActions = actions + Number(extra) + Number(precise);
  const costDet = detCost(sheet, (attack.det ?? attack.traitCost ?? 0) + Number(extra) + Number(precise), costActions, Boolean(attack.det || extra || precise));
  if ((stats.naturalWeaponBonus>=2 && sheet.scene.sceneUses.includes('feral')) || (unarmed && stats.jab)) penaltyStep = Math.min(4,penaltyStep);
  const penalty = penaltyStep * (sheet.scene.attackCount + sheet.scene.recoveryActions);
  const sourcesHere=[
    ...attributeSources(sheet,attack.attribute||'Precisão',true),
    ...visibilitySources(sheet,stats,{visual,unseen,fear}),
    ...sceneEdgeSources(sheet,stats,'attack'),
  ];
  if (sheet.origin==='tamaraneano'&&sheet.scene.environment.emotion) sourcesHere.push(edgeSource('Empatia Volátil'));
  if (stats.quickDraw&&!sheet.scene.firstAttackDone) sourcesHere.push(edgeSource('Saque Rápido'));
  if (actions===2&&!attack.required) sourcesHere.push(edgeSource('Ataque Concentrado'));
  const distance=['Adjacente','Próximo','Afastado','Distante'];
  if (attack.ranged===true&&distance.includes(range)&&(range==='Adjacente'||distance.indexOf(range)>distance.indexOf(attack.reach)))
    sourcesHere.push(edgeSource('Alcance do ataque à distância',-1));
  const edges=settleEdges([...sourcesHere,...sources],{fixed:actions===3,legacy:edge});
  const damageEdges=settleEdges([...sceneEdgeSources(sheet,stats,'damage'),...damageSources]);
  return {extra,costActions,costDet,penalty,edge:edges.net,edges,damageEdges};
}

export function rollAttack(sheet,stats,args,crypto) {
  const {id,actions,target,modifier,edge=0,reroll,precise=false,damageMode='die'}=args;
  if(stats.energyForm||stats.swarm) return false;
  const attack = attackOptions(sheet, stats).find((item) => item.id === id);
  if (!attack || ![1, 2, 3].includes(actions) || !Number.isInteger(target) || !Number.isInteger(modifier) ||
      !Number.isInteger(edge) || (attack.det && actions !== (attack.required||1))) return false;
  const quote=attackQuote(sheet,stats,attack,args);
  if(!quote) return false;
  const {extra,costActions,costDet,penalty,edges,damageEdges}=quote;
  if (!canPayAction(sheet, stats, costActions, costDet, false)) return false;
  const precisionDie = precise ? rollDie(attack.sides,crypto) : 0;
  const roll = rollCheck({ modifier: attack.attack + modifier + precisionDie - penalty, target,
    edge:quote.edge,
    fixed: actions === 3, attack: true }, crypto);
  afterOriginRoll(sheet,roll);
  sheet.scene.sensoryPenalty=false;
  roll.edges=edges;
  const attackEdges=reportEdges(edges);
  let message=attack.label+(precise?' · Golpe Preciso +'+precisionDie:'')+(attackEdges?' · '+attackEdges:'')+
    ' · '+checkText(roll)+' · Defesa '+target;
  const critical = roll.outcome === 'Página Dupla';
  if (roll.total >= target) {
    if (attack.manualDamage) message += ' · Dano a resolver na mesa: ' + attack.manualDamage;
    else if (attack.fixedDamage != null) message += ' · Dano fixo ' + attack.fixedDamage;
    else {
      const count=(critical?(attack.criticalCount??attack.count*2):attack.count)+Number(extra)*(critical?2:1);
      const damage=rollDamage({count,sides:attack.sides,modifier:attack.bonus,reroll:attack.natural&&reroll,
        edges:damageEdges,mode:damageMode},crypto);
      if (reportEdges(damageEdges)) message+=' · Fontes do Dano: '+
        edgeSummary(damageEdges,'d'+attack.sides,damageEdgeInstruction(damageEdges,count,attack.sides,damageMode));
      message+=' · Dano '+damage.total+' '+attack.type+' antes de RD ['+damage.dice+']'+
        (damage.modifier?' '+(damage.modifier>0?'+':'−')+' '+Math.abs(damage.modifier):'');
      roll.damage=damage;
      consumeEdges(sheet.scene,damageEdges);
    }
    if (attack.note) message += ' · '+attack.note;
    if (attack.ignore) message += ' · Ignora ' + attack.ignore + ' de RD';
    if (attack.arc && critical) message += ' · Alvo Atordoado por 1 Rodada';
  }
  payAction(sheet, stats, costActions, costDet);
  consumeEdges(sheet.scene,edges);
  sheet.scene.attackCount++;
  sheet.scene.firstAttackDone=true;
  recordPlay(sheet, message);
  return roll;
}

export function rollDamage({count,sides,modifier,edges,mode='die',reroll},crypto) {
  const die=()=>{
    const first=rollDie(sides,crypto);
    if (!reroll||first!==1) return {value:first,text:String(first)};
    const second=rollDie(sides,crypto);
    return {value:second,text:'1→'+second};
  };
  const choose=(a,b)=>edges.net>0?a.value>=b.value?a:b:a.value<=b.value?a:b;
  const pool=()=>{
    const dice=Array.from({length:count},()=>{
      const first=die();
      if (!edges.net||mode==='pool') return first;
      const second=die();
      const chosen=choose(first,second);
      return {value:chosen.value,text:first.text+'/'+second.text+'→'+chosen.value};
    });
    return {value:dice.reduce((sum,d)=>sum+d.value,0),text:dice.map(d=>d.text).join(', ')};
  };
  const first=pool();
  let value=first.value,dice=first.text;
  if (edges.net&&mode==='pool') {
    const second=pool();
    value=choose(first,second).value;
    dice=first.text+' / '+second.text+' → '+value;
  }
  const bonus=modifier+edges.adjustment;
  return {total:Math.max(0,value+bonus),modifier:bonus,dice};
}

export function resolveIncomingAttack(sheet, stats, {total, face, fixed, reaction, physical}) {
  if (!Number.isInteger(total) || (face && (!Number.isInteger(face) || face < 1 || face > 20))) return false;
  const defenses = defenseValues(sheet,stats);
  const result = defendAgainst({total,defense:stats.defense,bonus:(defenses[reaction] ?? stats.defense)-stats.defense,
    reaction,physical,canReact:sheet.scene.mode!=='livre' && canReact(sheet),
    face:fixed ? 20 : face,fixed});
  if (reaction && !result.accepted) return false;
  if (result.accepted && !payAction(sheet,stats,1,0,true)) return false;
  recordPlay(sheet, 'Ataque recebido · '+total+' contra '+(result.accepted ? (reaction==='block'?'Bloqueio ':'Esquiva ') : 'Defesa ')+
    result.target+' · '+(result.hit ? result.outcome+' · aplique o Dano' : 'Errou · sem Dano do ataque'));
  return result;
}

export function analyzeBiochemistry(sheet, stats, {subject, social, adjacent}) {
  if (!stats.powerGrade('hiperosmia') || !adjacent || !subject?.trim() || !payAction(sheet,stats,1,detCost(sheet,1,1,true))) return false;
  if (social) sheet.scene.biochemicalTarget = subject.trim();
  recordPlay(sheet, 'Análise Bioquímica · '+subject.trim()+' · '+(social ?
    'Detecta mentira pelo suor. Vantagem na próxima interação social com esse alvo.' :
    'A composição química é identificada. O Editor informa o que foi encontrado.'));
  return true;
}

export function receiveDamage(sheet, stats, { raw, rd, condition, critical, isAttack, trigger=false, immune=false, absorb, physical }) {
  if(immune && !trigger && ['novo-deus','tamaraneano'].includes(sheet.origin)){
    recordPlay(sheet,'Imunidade da Origem · nenhum Dano');
    return true;
  }
  if(rd===undefined) rd=stats.rd+(isAttack && sheet.scene.brace?stats.powerGrade('resistencia-aprimorada'):0);
  if(rd==='projectile') rd=stats.rd+defenseValues(sheet,stats).projectile+(isAttack && sheet.scene.brace?stats.powerGrade('resistencia-aprimorada'):0);
  if (!Number.isInteger(raw) || raw < 0 || !Number.isInteger(rd) || rd < 0) return false;
  if(physical&&stats.swarm) rd+=5;
  const source=trigger?sheet.origin:'';
  if(absorb){
    const rank=stats.powerGrade('absorcao-de-energia');
    if(!rank || absorb==='energy'&&rank<2 || !payAction(sheet,stats,1,detCost(sheet,1,1,true),true)) return false;
    const ignored=Math.max(0,Math.min(raw,stats.attrs.Resistência));
    sheet.scene.charge=Math.min(rank*5,sheet.scene.charge+Math.floor(ignored/5));
    raw-=ignored;
    stats=combatValues(sheet);
    recordPlay(sheet,'Absorção Cinética · '+ignored+' de Dano ignorado · '+sheet.scene.charge+' Cargas');
  }
  const sensory=source==='meta-animal' && isAttack;
  if(sensory) sheet.scene.sensoryPenalty=true;
  if(source==='novo-deus'){rd=0;raw*=2;}
  const net = Math.max(0, raw - rd);
  if((source==='marciano'&&net>0)||source==='velocista'||source==='novo-deus'){
    if(!sheet.scene.statuses.includes('Vulnerável')) sheet.scene.statuses.push('Vulnerável');
  }
  const vulnerable=(sheet.origin==='kryptoniano'&&sheet.scene.environment.green)||sensory||source==='novo-deus'||source==='velocista'||source==='mitico'||source==='kryptoniano'||(source==='marciano'&&net>0);
  if (isAttack) sheet.scene.brace = false;
  const before = conditionCount(sheet);
  const hadDeterm = stats.currentDeterm > 0;
  if (net && !sheet.scene.conditions.includes('K.O.')) {
    if (critical && isAttack && !hadDeterm) markConditions(sheet, sheet.extraConditions + 3);
    else if (vulnerable || (condition && isAttack) || !hadDeterm || sheet.scene.statuses.includes('Vulnerável')) markConditions(sheet, before + 1);
    else setCurrentDetermination(sheet, stats.currentDeterm, Math.max(0, stats.currentDeterm - net));
  }
  sheet.scene.lastTest = 0;
  sheet.scene.lastTestCut = false;
  const effect = conditionCount(sheet) > before ? ' · Condição marcada' : '';
  recordPlay(sheet, 'Dano recebido · ' + raw + ' − RD ' + rd + ' = ' + net + effect + (vulnerable?' · Vulnerável contra esta fonte':'')+(sensory?' · Desvantagem na próxima rolagem':''));
  return true;
}

export function beginCombatTurn(sheet, crypto) {
  const stats = combatValues(sheet);
  if (stats.giant && stats.currentDeterm > 0 && !sheet.scene.conditions.includes('K.O.')) {
    setCurrentDetermination(sheet, stats.currentDeterm, stats.currentDeterm - 1);
    recordPlay(sheet, 'Gigantificação · 1 DET de manutenção');
  }
  if (sheet.scene.current === 0 || sheet.scene.conditions.includes('K.O.')) sheet.scene.giant = false;
  newTurn(sheet);
  if (sheet.scene.statuses.includes('Sangrando') && !sheet.scene.conditions.includes('K.O.')) {
    const current = combatValues(sheet).currentDeterm;
    const loss = Math.min(current, tierNumber(sheet.tier));
    setCurrentDetermination(sheet, current, current - loss);
    if (loss) recordPlay(sheet, 'Sangrando · perdeu ' + loss + ' DET no início do Turno');
  }
  if (sheet.scene.statuses.includes('Confuso') && actionsForTurn(sheet) > 0) {
    sheet.scene.confusion = rollDie(6, crypto);
    const result = sheet.scene.confusion <= 4 ? 'use as Ações para atacar o aliado mais próximo' : 'dobre o custo em DET das Ações';
    recordPlay(sheet, 'Confuso · d6 ' + sheet.scene.confusion + ' · ' + result);
  }
}

export function beginCombatRound(sheet) {
  tickEffects(sheet.scene,'round');
  if(sheet.scene.energyRounds>0) sheet.scene.energyRounds--;
  if(sheet.scene.sceneUses.includes('scarab')){
    const det=combatValues(sheet).currentDeterm;
    if(det>0) setCurrentDetermination(sheet,det,det-1);
    if(det<=1) sheet.scene.sceneUses=sheet.scene.sceneUses.filter(x=>x!=='scarab');
    recordPlay(sheet,det>1?'Escaravelho · manutenção de 1 DET':'Escaravelho desligado · DET esgotada');
  }
  const env=sheet.scene.environment;
  if(sheet.origin==='tamaraneano' && env.deprived && env.rounds<3) env.rounds++;
  const stats = combatValues(sheet);
  sheet.scene.reacted = false;
  sheet.scene.roundUses = [];
  if (sheet.scene.immortalPending && sheet.scene.conditions.includes('K.O.')) {
    markConditions(sheet, sheet.extraConditions + 2);
    setCurrentDetermination(sheet, stats.currentDeterm, 1);
    recordPlay(sheet, 'Imortal · retornou com 1 DET e Ferido');
  }
  if (sheet.scene.immortalOffered) sheet.scene.immortalUsed = true;
  sheet.scene.immortalOffered = false;
  sheet.scene.immortalPending = false;
}

function afterOriginRoll(sheet,roll){
  const env=sheet.scene.environment;
  if(sheet.origin==='clone' && roll.face===1) env.tests++;
  if(sheet.origin==='tamaraneano' && env.emotion){
    env.emotion=false;
    sheet.scene.sceneUses.push('emotion');
  }
}

export function cloneTest(sheet,stats,target,crypto){
  const env=sheet.scene.environment;
  if(sheet.origin!=='clone'||!env.tests||env.damage||!Number.isInteger(target)) return false;
  const roll=rollCheck({modifier:stats.attrs.Resistência,target,edge:attributeEdge(sheet,'Resistência')},crypto);
  env.tests--;
  afterOriginRoll(sheet,roll);
  if(roll.face===1||roll.total<target) env.damage=rollDie(Number(stats.die.slice(2)),crypto);
  recordPlay(sheet,'Matriz Imperfeita · Resistência · '+checkText(roll)+(env.damage?' · Dano '+env.damage:''));
  return roll;
}

export function cloneResolve(sheet,stats,key='',grade=0){
  const env=sheet.scene.environment;
  if(sheet.origin!=='clone'||!env.damage) return false;
  if(key){
    if(key==='forca-de-aceleracao'||stats.powerGrade(key)||powerById[key]?.group!=='Superpoder'||!Number.isInteger(grade)||grade<1||grade>(powerById[key].max??100)) return false;
    markConditions(sheet,conditionCount(sheet)+1);
    env.temporary.push(normalizeRow({key,grade,id:'scene-'+key}));
    recordPlay(sheet,'Condição marcada · '+powerById[key].name+' até o fim da Cena');
  }else receiveDamage(sheet,stats,{raw:env.damage,rd:0,isAttack:false});
  env.damage=0;
  return true;
}
