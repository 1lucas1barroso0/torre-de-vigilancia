import { androidUpgrades } from './android-upgrades.mjs';
import { attributes,powers,powerById } from './entropy-data.mjs';
import { choicesForPower, techniqueField, attributeOptions, attributeLabel, linkedPowers,traditions,senseList,effectivePower, damageTypes, referenceForPower, martialPowers } from './rule-options.mjs';
import { powerEffects } from './manual-catalog.mjs';
import { powerFacts } from './manual-power-facts.mjs';

const prompts = new Map(Object.entries({
  academico:'Área de especialidade',mentor:'Quem é seu mentor?',afiliacao:'Organização',
  'dupla-dinamica':'Parceiro com o mesmo Traço','frase-de-efeito':'Frase combinada com o Editor',
  'arma-iconica':'Arma escolhida','contato-confiavel':'Quem é o contato?',
  'forma-alternativa':'Gatilho da transformação'
}));
const pet=['Treinado','Grande','Voador','Super!','Elemental','Marinho','Parrudo','Astuto'];
const vehicle=['Carga','Propulsão Aérea','Sistemas Submersíveis','Armamento Tático','Blindagem','Motor','Modo Furtivo','Assento Ejetor'];
const systems=['Propulsão Aeroespacial','Canhão Principal','Camuflagem','Centro de Comando','Transporte em Massa'];
const spells=referenceForPower('feiticaria').filter(([rank])=>rank===1);
export const amuletSpells=[...spells,...referenceForPower('pacto-das-trevas').filter(([rank])=>rank===1)];
export function decisions(row,sheet) {
  const {key,grade,answers={}}=effectivePower(row);
  const result=[];
  const add=(id,label,options)=>result.push({id,label,options,value:answers[id]||''});
  function selectTechniques(id,power){
    const options=choicesForPower(power,1);
    let prev;
    for(let i=1;i<=2;i++){
      const k=id+'tech'+i;
      const available=options.filter(c=>!prev||(c!==prev&&!(prev.passive&&c.passive)));
      add(k,'Técnica '+i,available.map(c=>c.name));
      prev=available.find(c=>c.name===answers[k]);
      const detail=techniqueField(prev?.name);
      if(detail) add(k+'detail',...detail);
    }
  }
  if(key==='ocultismo') add('amulet','Amuleto Mágico · escolha uma magia gratuita por Edição',amuletSpells.map(x=>x[2]));
  if(prompts.has(key)) add('subject',prompts.get(key));
  if(key==='forma-alternativa') add('form','Forma alternativa e referência à ficha de 10 PAX');
  if(key==='metalutador') add('training','Treinamento gratuito',martialPowers.map(id=>powerById[id].name));
  if(key==='portador') add('artifact','Artefato autorizado',powers.filter(p=>p.group==='Artefato').map(p=>p.name));
  if(key==='iniciacao-magica') add('spell','Efeito de Feitiçaria de Grau 1',spells.map(x=>x[2]));
  if(key==='pet'||key==='veiculo-especial') {
    const first=sheet.traits.find(t=>t.key===key)?.id===row.id;
    if(first && key==='pet'){
      add('a','Primeiro Atributo +3',attributes);
      add('b','Segundo Atributo +3',attributes.filter(a=>a!==answers.a));
    }
    for(let i=1;i<=(first?2:1);i++){
      const id='upgrade'+i;
      add(id,(key==='pet'?'Característica ':'Melhoria ')+i,key==='pet'?pet:vehicle);
      if(key==='pet'){
        if(answers[id]==='Treinado') add(id+'attr','Atributo +2',attributes);
        if(answers[id]==='Super!'){
          const options=powers.filter(p=>p.group==='Superpoder'&&p.id!=='forca-de-aceleracao');
          add(id+'power','Superpoder do Pet · +1 Grau',options.map(p=>p.name));
          const power=options.find(p=>p.name===answers[id+'power']);
          if(power){
            const item={key:power.id,grade:1};
            if(attributeOptions(item).length) add(id+'attribute','Atributo de '+attributeLabel(item),attributeOptions(item));
            if(power.id==='explosao') add(id+'blast','Tipo de Dano',['Físico','Energético']);
            if(power.id.endsWith('-especial')) add(id+'sense','Função do sentido',choicesForPower(power.id,1).map(c=>c.name));
          }
        }
        if(answers[id]==='Elemental') add(id+'element','Elemento');
      }
    }
  }
  if(key==='veiculo-lendario') for(let i=1;i<=3;i++)
    add('sys'+i,'Sistema '+i,systems.filter(v=>!result.some(f=>f.value===v)));
  const links=linkedPowers(row);
  const has=id=>key===id||links.some(p=>p.key===id);
  if(key==='elmo-do-destino') add('magic','Tradição do Elmo',traditions.map(p=>p.name));
  if(key==='totem-tantu') add('sense','Sentido do Totem',senseList.map(p=>p.name));
  if(key==='anel-da-lanterna-violeta') add('bond','O que permite usar o Anel?',['Capacidade de sentir amor','Ligação profunda com outra pessoa']);
  if(key==='anel-da-lanterna-violeta'&&answers.bond==='Ligação profunda com outra pessoa') add('person','Com quem você tem essa ligação?');
  if(key==='explosao') add('blast','Tipo de Dano da Explosão',['Físico','Energético']);
  if(key==='presas-garras' && grade>=4) add('claws','Garras Elementais',['Fogo','Gelo','Eletricidade']);
  if(has('campo-de-forca') && grade>=5) add('shield','Campo Supremo · Dano reduzido à metade',damageTypes);
  if(has('invulnerabilidade') && grade>=3){
    add('half','Imunidade Parcial · tipo de Dano',damageTypes);
    if(grade>=5) add('immune','Intocável',['Imunidade ao primeiro tipo',...damageTypes.filter(t=>t!=='Elemental' && t!==answers.half).map(t=>'Metade também contra '+t)]);
  }
  const creationGrade=key==='criacao-tecnologica'?grade:links.find(power=>power.key==='criacao-tecnologica')?.grade;
  if(creationGrade>=3) {
    const selected=Array.from({length:Math.min(creationGrade,5)},(_,index)=>{
      const value=answers['android'+(index+1)];
      return value&&androidUpgrades.find(upgrade=>upgrade.name===value||upgrade.legacy===value);
    });
    for(const [index,choice] of selected.entries()){
      const id='android'+(index+1);
      const options=androidUpgrades.filter(upgrade=>upgrade.repeatable||!selected.includes(upgrade)||selected.indexOf(upgrade)===index)
        .map(upgrade=>upgrade.name);
      const value=choice?.name||answers[id]||'';
      const valid=options.includes(value);
      result.push({id,label:'Androide · aprimoramento '+(index+1),options,value,effect:valid?choice.effect(creationGrade):''});
      if(!valid) continue;
      if(choice.name==='Sistemas Aprimorados') add(id+'attr','Atributo físico',['Agilidade','Potência','Precisão','Resistência']);
      if(choice.name==='Protocolo de Combate Avançado'){
        add(id+'training','Treinamento do androide',martialPowers.map(k=>powerById[k].name));
        const training=martialPowers.find(k=>powerById[k].name===answers[id+'training']);
        if(training) selectTechniques(id,training);
      }
    }
  }
  return result;
}
export function androidDetails(item,sheet) {
  const fields=decisions(item,sheet);
  const configured=new Map();
  for(const field of fields.filter(f=>/^android[1-5]$/.test(f.id)&&f.effect)){
    const target=fields.find(f=>f.id===field.id+'attr')?.value;
    const key=field.value+'|'+(target||'');
    if(configured.has(key)) configured.get(key).count++;
    else configured.set(key,{name:field.value,target,effect:field.effect,count:1});
  }
  return [...configured.values()].map(({name,target,effect,count})=>
    [name+(count>1?' ×'+count:''),target,effect].filter(Boolean).join(' · '));
}

export function decisionText(item,sheet,{skipAndroid=false}={}){
  return decisions(item,sheet).filter(f=>!skipAndroid||!/^android[1-5](?:$|attr$)/.test(f.id)).map(({label,value,options,id,effect})=>{
    if(!value.trim() || options && !options.includes(value)) return label+' · pendente';
    const spell=id==='amulet'?amuletSpells.find(x=>x[2]===value):id==='spell'?spells.find(x=>x[2]===value):/tech[12]$/.test(id)?martialPowers.flatMap(referenceForPower).find(x=>x[2]===value):null;
    return [label,value,effect,...(spell?[...(id==='amulet'?['Sem custo · uma vez por Edição']:powerFacts[spell[1]]?.[value]||[]),powerEffects[spell[1]][value]]:[])].filter(Boolean).join(' · ');
  }).join('\n');
}
