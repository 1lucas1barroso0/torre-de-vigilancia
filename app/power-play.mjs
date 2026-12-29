import {equipmentById,powerById} from './entropy-data.mjs';
import {effectivePower,linkedPowers} from './rule-options.mjs';

export function grantCondition(sheet,item){
  if(sheet.homebrew&&item.grantCondition&&(item.grantScope==='all'||linkedPowers(item).length))
    return {
      label:item.grantCondition,enabled:sheet.scene.customGrantStates?.[item.id]===true,custom:true,
      actions:item.grantActions||0,scope:item.grantScope==='all'?'all':'grants',
    };
  if(item.key==='pedra-filosofal')
    return {label:'Pedra em mãos',enabled:sheet.scene.grantStates?.[item.id]!==false,custom:false};
  return null;
}

export function powerConfiguration(sheet,item){
  if(!sheet.homebrew||item.configurationActions==null) return null;
  return {
    actions:item.configurationActions,
    name:sheet.scene.grantConfigurations?.[item.id]??'',
    used:!!item.configureOnce&&sheet.scene.mode!=='livre'&&sheet.scene.grantSwitches?.includes(item.id),
  };
}

export const usageContexts = {
  airborne:{label:'Enquanto estiver em voo',matches:scene=>scene.airborne},
  ground:{label:'Enquanto estiver em solo',matches:scene=>!scene.airborne},
  prone:{label:'Enquanto estiver Caído',matches:scene=>scene.statuses.includes('Caído')},
  blind:{label:'Enquanto estiver Cego',matches:scene=>scene.statuses.includes('Cego')},
  restrained:{label:'Enquanto estiver Imobilizado',matches:scene=>scene.statuses.includes('Imobilizado')},
};

export const usageAbilityKey = rule => rule.page+'|'+rule.title;

export function abilityRestriction(sheet,item,ability){
  const restriction=sheet.homebrew&&item?.usageLimits?.find(row=>
    row.ability===ability&&usageContexts[row.when]?.matches(sheet.scene));
  return restriction?'Bloqueada pela mesa · '+usageContexts[restriction.when].label.toLowerCase():'';
}

const martialAttacks = new Set(['Golpe Preciso','Chutes Acrobáticos','Punhos de Aço','Rasteira Veloz','Arremesso de Judô',
  'Pontos de Pressão','Golpe Martelo','Nocautes em Série','O Golpe dos Cinco Pontos']);
export const isMartialAttack=rule=>[74,75].includes(rule.page)&&martialAttacks.has(rule.title);

export function repairBlockReason(sheet,stats) {
  const suit=stats.powerRows.find(item=>item.key==='exoesqueleto'&&item.equipped&&
    item.choices?.some(choice=>choice.key==='exoesqueleto:protocolos-de-autorreparo'));
  if(!suit) return 'O traje precisa estar em uso';
  if(!sheet.scene.conditions.length&&!sheet.scene.extraMarked) return 'Nenhuma Condição marcada';
  return '';
}

export function equippedDependencies(sheet,item){
  const powers=(Array.isArray(sheet.powers)?sheet.powers:[]).filter(row=>row&&row.id!==item.id&&['exoesqueleto','equipamento-unico','armadura-egide','garra-de-horus'].includes(row.key));
  const equipment=(Array.isArray(sheet.equipment)?sheet.equipment:[]).filter(row=>row&&row.id!==item.id&&equipmentById[row.key]?.group==='Armadura');
  return [...powers.map(row=>({row,type:'powers',id:row.id,name:row.name||powerById[row.key]?.name||'Poder'})),
    ...equipment.map(row=>({row,type:'equipment',id:row.id,name:row.name||equipmentById[row.key]?.name||'Equipamento'}))];
}
export function powerAccessEnabled(sheet,item,seen=new Set(),ignoreOwnCondition=false){
  if(!sheet.homebrew) return true;
  if(!ignoreOwnCondition&&item.grantScope==='all'&&item.grantCondition&&sheet.scene?.customGrantStates?.[item.id]!==true) return false;
  if(!item.requiredEquipped) return true;
  if(seen.has(item.id)) return false;
  const target=equippedDependencies(sheet,item).find(entry=>entry.id===item.requiredEquipped);
  return !!target?.row.equipped&&(target.type==='equipment'||(
    !sheet.scene?.blockedPowers?.includes(target.row.key)&&powerAccessEnabled(sheet,target.row,new Set([...seen,item.id]))));
}
export function powerDependency(sheet,item){
  if(!sheet.homebrew||!item.requiredEquipped) return null;
  const target=equippedDependencies(sheet,item).find(entry=>entry.id===item.requiredEquipped);
  return {label:'Requer '+(target?.name||'equipamento não encontrado')+' em uso',enabled:powerAccessEnabled(sheet,item,new Set(),true)};
}
export function powerCanActivate(sheet,item){
  if(!powerAccessEnabled(sheet,item,new Set(),true)) return false;
  return !['exoesqueleto','equipamento-unico','armadura-egide','garra-de-horus'].includes(item.key)||item.equipped;
}
export function powerEnabled(sheet,item){
  if(!powerAccessEnabled(sheet,item)) return false;
  if(['exoesqueleto','equipamento-unico','armadura-egide','garra-de-horus'].includes(item.key)) return item.equipped;
  const gate={'ampulheta-do-homem-hora':'hour','mochila-a-jato':'jet','o-escaravelho':'scarab',
    'anel-do-lanterna-verde':'green-flight','anel-da-lanterna-violeta':'violet-flight'}[item.key];
  return !gate || (sheet.scene.sceneUses.includes(gate) && (gate!=='scarab'||sheet.scene.current!==0));
}

// Reúna as concessões antes de aplicar bônus. Um mesmo Poder só entra uma vez.
export function withGrants(sheet,rows){
  const byKey=new Map(rows.map(r=>[r.key,r]));
  let changed=false,flight=false;
  for(const item of rows){
    if(!powerEnabled(sheet,item)||['aliado-robotico','mecha-gigante'].includes(item.key)) continue;
    const granted=grantCondition(sheet,item)?.enabled===false ? [] : linkedPowers(item);
    if(item.key==='equipamento-unico') granted.push(effectivePower(item));
    for(const child of granted){
      const key=child.key;
      if(key==='voo' && item.key==='garra-de-horus'){flight=true;continue;}
      if(key==='disparo-energetico') continue;
      const prev=byKey.get(key);
      if(!prev || prev.grade<child.grade){
        const row={...child,id:'grant-'+item.id+'-'+key,source:item.key,parentId:item.id,pax:null,granted:true};
        byKey.set(key,row);
        changed=true;
      }
    }
  }
  const mimic=byKey.get('mimetismo-animal')?.grade||0;
  const wings=mimic>=2&&sheet.scene.adaptations.includes('Asas da Águia')?Math.min(4,mimic):0;
  const energy=sheet.scene.energyRounds&&byKey.get('absorcao-de-energia')?.grade>=4?3:0;
  const grade=Math.max(energy,wings);
  if(grade>(byKey.get('voo')?.grade||0)){
    byKey.set('voo',{key:'voo',grade,id:'scene-flight',choices:[],answers:{},pax:null});
    changed=true;
  }
  if(flight){
    const prev=byKey.get('voo');
    byKey.set('voo',{...(prev||{key:'voo',id:'grant-flight',source:'garra-de-horus',answers:{},choices:[],pax:null}),grade:(prev?.grade||0)+1});
    changed=true;
  }
  if(!changed) return rows;
  const additions=[...byKey.values()].filter(r=>!rows.includes(r));
  const replaced=new Set(additions.map(r=>r.key));
  return [...rows.filter(r=>!replaced.has(r.key)),...additions];
}

export function activationCost(rule){
  const raw=rule.cost||'';
  const fixed=raw.match(/^(\d+) (?:DET|de Determinação)(?: \+ Carga| \(.*)?$/);
  if(fixed) return Number(fixed[1]);
  if(raw==='–'||raw==='1 Condição'||/^\d+ de Carga$/.test(raw)) return 0;
  if(!raw && ['Recarga Energética','Absorção de Memória','Espírito Errante','Propulsão a Jato','Protocolos de Autorreparo'].includes(rule.title)) return 0;
  return null;
}
export function usageWindow(effect){
  const match=effect?.match(/^Uma vez por (Cena|Edição|Rodada|Turno)\b/i);
  return match && ({Cena:'sceneUses','Edição':'editionUses',Rodada:'roundUses',Turno:'turnUses'})[match[1]];
}

export function actionQuote(choice,quantity){
  const n=Number(quantity);
  const title=choice?.title;
  const det=title==='Respiração Aquática'||title==='Absorver a Dor'?n:choice?.det;
  const charge=['Detonação Total','Rajada Energética'].includes(title)?n:choice?.charge||0;
  return {det,charge,condition:choice?.condition||title==='Absorver a Dor'&&n===0};
}

export function powerState(sheet,stats){
  const scene=sheet.scene, active=scene.sceneUses;
  return [
    stats.powerGrade('absorcao-de-energia') && 'Carga Energética · '+scene.charge+' / '+5*stats.powerGrade('absorcao-de-energia'),
    stats.energyForm && 'Forma de Energia · '+scene.energyRounds+(scene.energyRounds===1?' Rodada restante':' Rodadas restantes')+' · intangível, sem interação física',
    stats.powerGrade('absorcao-de-energia')>=3 && scene.energyBoost && 'Aumento Físico · '+scene.energyBoost,
    stats.mimic && scene.adaptations.length && 'Adaptações · '+scene.adaptations.join(', '),
    active.includes('hour') && 'Hora Dourada · ao fim da Cena, 1 DET, Cansado e Ferido',
    active.includes('scarab') && 'Escaravelho ativo · 1 DET por Rodada',
    active.includes('memory') && 'Memória absorvida · Vantagem no próximo Teste',
    active.includes('jet') && 'Propulsão a Jato ativa',
    (active.includes('green-flight')||active.includes('violet-flight')) && 'Voo do Anel ativo'
  ].filter(Boolean);
}
