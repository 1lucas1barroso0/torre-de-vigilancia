import { attributes, knowledge, powerById, powers, tiers, traits } from './entropy-data.mjs';
import { calculate, catalogPlan, normalizeRow, normalizeSheet, sheetReview, uid } from './entropy.mjs';
import { esc, options } from './ui.mjs';
import { catalogPath, manualLink } from './jlu-reference.mjs';

const selections = {powers,knowledge,traits};
const goals = {
  ataque:['Ataque',s=>s.attack], defesa:['Defesa',s=>s.defense],
  rd:['Redução de Dano',s=>s.rd], det:['Determinação',s=>s.maxDeterm],
  investigacao:['Mente',s=>s.attrs.Mente], iniciativa:['Iniciativa',s=>s.initiative],
};

function buy(next,token,stats) {
  const [type,key]=token.split(':');
  if (type==='attribute' && attributes.includes(key)) {
    next.attrs[key]+=3;
    return key+' +3';
  }
  if (type==='determ') {
    next.determinationPax++;
    return 'Determinação +1';
  }
  const spec=selections[type]?.find(item=>item.id===key && (!item.expansion || next.expansion));
  if (!spec) return '';
  const existing=next[type].find(row=>row.key===key);
  if (type==='powers' && existing) {
    existing.grade++;
    return spec.name+' · Grau '+existing.grade;
  }
  if (existing || type!=='powers' && stats.gifts[type].has(key)) return '';
  const plan=catalogPlan(next,type,key,stats);
  if (plan.reason) return '';
  const row=normalizeRow({id:uid(),key,grade:type==='powers'?(stats.gifts.powers[key]??0)+1:1});
  next[type].push(row);
  if (plan.row) next[plan.list].push(normalizeRow({...plan.row,addedFor:row.id}));
  return spec.name+(plan.row?' + '+plan.name:'');
}

export function planBuild(sheet,{tier=sheet.tier,earned=0,tokens=[],goal='ataque'}={}) {
  const next=normalizeSheet({...structuredClone(sheet),tier:Object.hasOwn(tiers,tier)?tier:sheet.tier,
    earned:sheet.earned+Math.max(0,Math.min(10000,Math.trunc(Number(earned))||0))});
  const before=calculate(sheet);
  let after=calculate(next);
  const names=[], unavailable=[];
  for (const token of tokens.filter(Boolean)) {
    const name=buy(next,token,after);
    if (name) {names.push(name); after=calculate(next);}
    else unavailable.push(token);
  }
  const prior=new Set(sheetReview(sheet,before).map(item=>item.message));
  const review=sheetReview(next,after).filter(item=>!prior.has(item.message));
  const good=!unavailable.length && !after.errors.length && after.left>=0;
  const score=goals[goal]?.[1]??goals.ataque[1];
  return {next,before,after,names,unavailable,review,good,score:score(after)-score(before)};
}

export function rankBuys(sheet,settings) {
  const common=[...attributes.map(name=>'attribute:'+name),'determ',
    ...['superforca','resistencia-aprimorada','invulnerabilidade','velocidade-sobre-humana','forca-de-aceleracao'].map(id=>'powers:'+id),
    ...['forca-interior','casca-grossa','intelecto-brilhante','saque-rapido'].map(id=>'traits:'+id)];
  return common.map(token=>planBuild(sheet,{...settings,tokens:[token]}))
    .filter(result=>result.good && result.score>0)
    .sort((a,b)=>b.score-a.score || a.after.spent-b.after.spent).slice(0,5);
}

export function buildFields(sheet) {
  const groups=[
    ['Atributos',attributes.map(name=>({id:'attribute:'+name,name:name+' +3'})).concat({id:'determ',name:'Determinação +1'})],
    ...Object.entries(selections).map(([type,items])=>[
      {powers:'Poderes',knowledge:'Conhecimentos',traits:'Traços'}[type],
      items.filter(item=>!item.expansion||sheet.expansion).map(item=>({id:type+':'+item.id,name:item.name})),
    ]),
  ];
  const purchase='<option value="">Nenhuma compra</option>'+groups.map(([label,items])=>'<optgroup label="'+label+'">'+options(items)+'</optgroup>').join('');
  return '<form id="build-plan"><div class="form-grid two">'+
    '<label class="field">Objetivo<select name="goal">'+options(Object.entries(goals).map(([id,[name]])=>({id,name})))+'</select></label>'+
    '<label class="field">Tier da evolução<select name="tier">'+options(Object.keys(tiers),sheet.tier)+'</select></label>'+
    '<label class="field">PAX que espera ganhar<input name="earned" type="number" min="0" max="10000" value="0" required></label></div>'+
    '<p>Compare duas opções. Você pode combinar até duas compras em cada uma. A ficha atual continua disponível enquanto você planeja.</p>'+
    '<div class="form-grid two">'+['A','B'].map(side=>'<fieldset><legend>Opção '+side+'</legend>'+
    [1,2].map(n=>'<label class="field">Compra '+n+'<select name="'+side+'">'+purchase+'</select></label>').join('')+'</fieldset>').join('')+'</div>'+
    '<button class="btn primary" type="submit">Comparar</button><div data-build-result aria-live="polite"></div></form>';
}

export function buildResult(sheet,data) {
  const settings={tier:data.get('tier'),earned:data.get('earned'),goal:data.get('goal')};
  const sums=[
    ['PAX gastos',s=>s.spent],['PAX restantes',s=>s.left],
    ...Object.values(goals),
  ];
  const plans=['A','B'].map(side=>planBuild(sheet,{...settings,tokens:data.getAll(side)}));
  return '<div class="manual-reference-grid">'+plans.map((plan,i)=>{
    const title='Opção '+(i?'B':'A');
    const newEffects=plan.after.effects.filter(effect=>!plan.before.effects.includes(effect));
    const newPowers=plan.after.powerRows.filter(row=>row.grade>(plan.before.powerRows.find(p=>p.key===row.key)?.grade??0));
    return '<article class="manual-rule"><h3>'+title+'</h3><p>'+esc(plan.names.join(' + ')||'Sem compras')+'</p><dl class="combat-numbers">'+
      sums.map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+value(plan.before)+' → '+value(plan.after)+'</dd></div>').join('')+'</dl>'+
      (plan.unavailable.length?'<p>Uma das opções já foi comprada ou exige um requisito que a ficha ainda não cumpre.</p>':'')+
      [...new Set([...newEffects,...plan.after.errors,...plan.review.map(item=>item.message)])].map(text=>'<p>'+esc(text)+'</p>').join('')+
      newPowers.filter(row=>powerById[row.key]).map(row=>'<p>'+manualLink(catalogPath('powers',row.key),powerById[row.key].name+' · Grau '+row.grade)+'</p>').join('')+
      (plan.good?'<button type="submit" name="save" value="'+(i?'B':'A')+'" class="btn">Criar rascunho '+(i?'B':'A')+'</button>':'')+'</article>';
  }).join('')+'</div>'+
  '<details open><summary>Compras com ganho direto no objetivo</summary>'+
  (rankBuys(sheet,settings).map(plan=>'<p>'+esc(plan.names[0]+' · +'+plan.score+' · '+(plan.after.spent-plan.before.spent)+' PAX a mais')+'</p>').join('')||
    '<p>Nenhuma das compras diretas testadas cabe nesta ficha e no orçamento selecionado.</p>')+
  '<p class="fine muted">Use os efeitos e requisitos para comparar as sinergias das duas compras. Vantagens situacionais e decisões do Editor dependem da Cena.</p></details>';
}
