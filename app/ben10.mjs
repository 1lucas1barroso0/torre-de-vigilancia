import { attributeKeys, summarizeSheet, resolveTest } from './ben10-rules.mjs';
const labels=['Agilidade','Força','Mente','Precisão','Resistência','Espírito'];
const byId=id=>document.getElementById(id);
for (const [i,key] of attributeKeys.entries()) {
  const label=document.createElement('label'); label.textContent=labels[i]+' ('+key+')';
  const field=document.createElement('input'); Object.assign(field,{name:key,type:'number',min:'0',max:'3',value:'0'});label.append(field);byId('attributes').append(label);
}
const sheet=byId('sheet'),scene=byId('scene'),key='entropy:ben10:quickstart:v1';
const read=form=>Object.fromEntries([...form.elements].filter(e=>e.name).map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]));
function restore(form, data={}) { for(const e of form.elements) if(e.name && Object.hasOwn(data,e.name)){if(e.type==='checkbox') e.checked=!!data[e.name];else e.value=data[e.name];}}
try {const saved=JSON.parse(localStorage.getItem(key)||'{}');restore(sheet,saved.sheet);restore(scene,saved.scene);} catch{}
function save(){try{localStorage.setItem(key,JSON.stringify({sheet:read(sheet),scene:read(scene)}));byId('saveStatus').textContent='Salvo neste navegador.';}catch{byId('saveStatus').textContent='Armazenamento local indisponível; exporte sua ficha.';}}
function render(){const x=summarizeSheet(read(sheet));byId('pax').textContent=x.remaining;byId('energy').textContent=x.energy;byId('initiative').textContent=x.initiative;const budget=byId('budget');budget.className=x.remaining<0?'warning':'note';budget.textContent=x.remaining<0?'Orçamento excedido. Revise os gastos.':'Gasto: '+x.spent+' / 30 PAX. Inclua custos de aptidões e equipamento.';}
sheet.addEventListener('input',()=>{render();save()});scene.addEventListener('input',save);
byId('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({system:'ben-10-beyond-quickstart-v1',sheet:read(sheet),scene:read(scene),purchases:summarizeSheet(read(sheet))},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ben10-beyond-ficha.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
byId('clear').addEventListener('click',()=>{if(confirm('Limpar os dados da ficha?')){sheet.reset();render();save();}});
byId('nextTurn').addEventListener('click',()=>{scene.elements.actions.value='3';save()});
byId('newEpisode').addEventListener('click',()=>{scene.elements.omni.value='1';save()});
byId('resolution').addEventListener('submit',e=>{e.preventDefault();const d=read(e.currentTarget);const r=resolveTest(Number(d.die),Number(d.modifier),Number(d.tension));byId('result').textContent=r.outcome+' · Total '+r.total+' · Margem '+(r.margin>=0?'+':'')+r.margin;});
render();
