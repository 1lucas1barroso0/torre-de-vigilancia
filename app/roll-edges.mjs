import { slug } from './entropy-data.mjs';

export const edgeAdjustment = value => Math.sign(value)*Math.max(0,Math.abs(value)-1)*2;
export const edgeSource = (label, direction=1, details={}) => ({label,direction,...details});
export const edgeKinds = {test:'Teste comum',opposed:'Teste Oposto',rescue:'Teste de Resgate',attack:'Teste de Ataque',damage:'Dano'};

const aliases = new Map([
  ['investigacao','lupa-na-mao'],
  ['lupa-na-mao-investigacao','lupa-na-mao'],
]);
const sourceKey = label => {
  const key=slug(label);
  return aliases.get(key)??key;
};

export function readEdgeSources(data, prefix='roll') {
  return ['advantage','disadvantage'].flatMap((kind,index)=>
    String(data.get(prefix+'-'+kind)??'').split(/\r?\n/).map(name=>name.trim()).filter(Boolean).slice(0,20)
      .map(name=>edgeSource(name.slice(0,100),index?-1:1)));
}

export function settleEdges(sources=[], {fixed=false, legacy=0}={}) {
  const advantages=[], disadvantages=[], excluded=[];
  const seen=new Set();
  for(const source of sources) {
    if (!source?.label || ![1,-1].includes(source.direction)) continue;
    const key=source.direction+':'+sourceKey(source.label);
    if (seen.has(key)) {
      excluded.push({...source,reason:'Fonte já contada'});
      continue;
    }
    seen.add(key);
    if (source.reason) excluded.push(source);
    else (source.direction>0?advantages:disadvantages).push(source);
  }
  const net=advantages.length-disadvantages.length+legacy;
  return {advantages,disadvantages,excluded,net,fixed,canceled:Math.min(advantages.length,disadvantages.length),
    adjustment:edgeAdjustment(net),dice:fixed?0:net?2:1};
}

export function edgeInstruction(result, roll='d20') {
  const adjustment=result.adjustment;
  const add=adjustment ? (adjustment>0?' e some +':' e subtraia ')+Math.abs(adjustment)+' ao total' : '';
  if (result.fixed) return 'Use 20 fixo'+add+'.';
  return (result.dice===1?'Role 1'+roll:'Role 2'+roll+' e fique com o '+(result.net>0?'maior':'menor'))+add+'.';
}

export function damageEdgeInstruction(result,count,sides,mode) {
  const die='d'+sides;
  if (!result.net) return 'Role '+count+die+'.';
  const kept=result.net>0?'maior':'menor';
  const adjustment=result.adjustment?(result.adjustment>0?' Some +':' Subtraia ')+Math.abs(result.adjustment)+' uma vez, ao total.':'';
  if (count===1) return 'Role 2'+die+' e use o '+kept+'.'+adjustment;
  return (mode==='pool'?'Role dois conjuntos de '+count+die+' e use o '+kept+' total.':
    'Para cada um dos '+count+' dados, role 2'+die+' e use o '+kept+'.')+adjustment;
}

export function edgeSummary(result, roll, instruction=edgeInstruction(result,roll)) {
  const {advantages,disadvantages,canceled,excluded}=result;
  const names = (items) => items.map(item=>item.label).join(', ');
  return [
    advantages.length && 'Vantagem: '+names(advantages),
    disadvantages.length && 'Desvantagem: '+names(disadvantages),
    excluded.length && excluded.map(item=>item.label+' · '+item.reason).join(', '),
    canceled>0 && canceled+' '+(canceled===1?'par cancelado':'pares cancelados'),
    instruction,
  ].filter(Boolean).join(' · ');
}

export function sceneEdgeSources(sheet,stats,kind) {
  return sheet.scene.effects.filter(effect=>effect.edgeKind===kind&&effect.edgeDirection)
    .map(effect=>edgeSource(effect.name,effect.edgeDirection,{
      effectId:effect.id,once:effect.once,
      reason:effect.power&&!stats.powerGrade(effect.power)?'Poder suspenso':'',
    }));
}

export function consumeEdges(scene,result) {
  const consumed=new Set([...result.advantages,...result.disadvantages].filter(source=>source.once).map(source=>source.effectId));
  if (consumed.size) scene.effects=scene.effects.filter(effect=>!consumed.has(effect.id));
}
