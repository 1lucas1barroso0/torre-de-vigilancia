import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,chooseKitPower,maxPowerGrade,newSheet,normalizeSheet,powerPrice,powerQuote,quotePower,sheetIssues} from '../app/entropy.mjs';
import {analyzeBiochemistry,attackOptions,beginCombatRound,combatValues,recordAction,resolveIncomingAttack,rollAttribute,updateGrantAccess,useAlmost} from '../app/combat.mjs';
import {resolveCheck,tension} from '../app/check-resolution.mjs';
import {createBackup,parseBackup} from '../app/storage.mjs';
import {actorFromBook,actorRules,normalizeActor,runActor} from '../app/editor-actors.mjs';
import {publishedActors} from '../app/published-actors.mjs';
import {planBuild} from '../app/build-plan.mjs';
import {finishScene,newTurn} from '../app/play.mjs';
import {powerById} from '../app/entropy-data.mjs';
import {guidedActions} from '../app/combat-view.mjs';
import {priceDescription,printableSheet,sheetView} from '../app/sheet-view.mjs';

test('Pedra Filosofal em Homebrew conserva os Graus grátis e o custo ao evoluir e importar',()=>{
  const masked=newSheet({name:'Masked Magician',origin:'humano',tier:'C',homebrew:true,homebrewNote:'Artefato e limitações aprovados.',
    powers:[{key:'pedra-filosofal',grade:1,gradePax:12,
      approvedLimitations:Array.from({length:10},(_,i)=>'Limitação aprovada '+(i+1)).join('\n')}]});
  chooseKitPower(masked,'pedra-filosofal');
  assert.equal(masked.freePower,'pedra-filosofal');
  assert.equal(quotePower(masked,masked.powers[0]),0);
  masked.powers[0].grade=3;
  assert.deepEqual(powerPrice(masked,masked.powers[0]),{total:4,rate:2,paid:2,free:1});
  assert.equal(calculate(masked).costs.powers,4);
  assert.equal(calculate(masked).errors.length,0);
  const [restored]=parseBackup(createBackup([masked]));
  assert.equal(quotePower(restored,restored.powers[0]),4);
  restored.homebrew=false;
  assert.equal(quotePower(restored,restored.powers[0]),null);
  assert.ok(calculate(restored).warnings.includes('Informe o custo de Pedra Filosofal em PAX.'));
  restored.powers[0].limited=true;
  assert.ok(calculate(restored).errors.some(message=>message.includes('não se aplica a Artefatos')));
});

test('A Pedra Filosofal escala até o Grau 5, respeitando o Tier da ficha',()=>{
  const stone=powerById['pedra-filosofal'];
  const hero=newSheet({
    name:'Masked Magician',tier:'C',origin:'humano',freePower:stone.id,homebrew:true,
    homebrewNote:'A mesa definiu o custo do Artefato.',
    powers:[{key:stone.id,grade:1,gradePax:12,
      approvedLimitations:Array.from({length:10},(_,i)=>'Limitação '+(i+1)).join('\n')}],
  });
  assert.deepEqual(['D','C','B','A','S'].map(tier=>maxPowerGrade({...hero,tier},stone)),[2,3,4,5,5]);
  assert.match(sheetView(hero,'powers'),/Limite nesta ficha · Grau 3 · Tier C/);
  const row=hero.powers[0];
  row.grade=5;
  assert.ok(calculate(hero).errors.some(message=>message.includes('excede o Grau disponível')));
  assert.equal(calculate({...hero,tier:'A'}).errors.length,0);
  row.approvedGrade=5;
  assert.match(sheetView(hero,'powers'),/Limite nesta ficha · Grau 5 · autorizado pelo Editor/);
  assert.equal(maxPowerGrade({...hero,homebrew:false},stone),3);
  assert.equal(quotePower(hero,row),8);
  const current=combatValues(hero);
  assert.equal(current.powerGrade('criacao-tecnologica'),5);
  assert.equal(current.powerGrade('geocinese'),5);
});

test('Duke usa Quase! e testa o olfato com Lupa; Análise Bioquímica tem efeito independente',()=>{
  const duke=newSheet({name:'Duke',tier:'C',knowledge:[{key:'investigacao'}],
    powers:[{key:'hiperosmia'},{key:'olfato-especial'}],scene:{mode:'livre',current:15}});
  assert.equal(tension('C',1),18);
  assert.equal(tension('S',1,9),17);
  const check={attribute:'Mente',target:17,edge:0,modifier:0,context:'clues'};
  assert.equal(rollAttribute(duke,combatValues(duke),{...check,enteredFace:14}).almost,3);
  assert.ok(useAlmost(duke,combatValues(duke)));
  assert.equal(duke.scene.current,12);
  assert.ok(analyzeBiochemistry(duke,combatValues(duke),{subject:'Amostra',adjacent:true}));
  assert.equal(duke.scene.biochemicalTarget,'');
  assert.equal(duke.scene.actions,3);
  const scent=rollAttribute(duke,combatValues(duke),{...check,enteredFace:18,sense:'olfato-especial'});
  assert.equal(scent.total,20);
  assert.equal(scent.outcome,'Sucesso');
  assert.match(duke.scene.log[0],/Investigação.*Olfato Especial/);
  assert.equal(duke.scene.current,10);
});

test('Ataque Total com 25 falha contra Bloqueio 28 e uma Reação só é gasta uma vez',()=>{
  const duke=newSheet({tier:'C',attrs:{Resistência:9},bonus:{defense:1},homebrew:true});
  const result=resolveIncomingAttack(duke,combatValues(duke),{total:25,fixed:true,reaction:'block',physical:true});
  assert.equal(result.target,28);
  assert.equal(result.hit,false);
  assert.equal(duke.scene.actions,2);
  assert.equal(resolveIncomingAttack(duke,combatValues(duke),{total:25,face:20,reaction:'dodge'}),false);
  const cut=resolveCheck({total:6,target:17,face:4});
  assert.equal(cut.almost,2);
  assert.equal(cut.mitigates,true);
  assert.equal(resolveCheck({total:10,target:17,face:1}).almost,0);
});

test('Mudanças temporárias afetam os valores da mesa e expiram, sem alterar a ficha base',()=>{
  const hero=newSheet({powers:[{key:'superforca'}],scene:{
    blockedPowers:['superforca'],effects:[{id:'forma',name:'Forma',target:'Defesa',delta:3,window:'round',remaining:1}],
  }});
  assert.equal(calculate(hero).attrs.Potência,2);
  assert.equal(combatValues(hero).attrs.Potência,0);
  assert.equal(combatValues(hero).defense,18);
  beginCombatRound(hero);
  assert.equal(combatValues(hero).defense,15);
  finishScene(hero);
  assert.equal(combatValues(hero).attrs.Potência,2);
});

test('Fichas publicadas conservam atributos e regras próprias na mesa do Editor',()=>{
  const fromBook=id=>actorFromBook(publishedActors.find(actor=>actor.id===id));
  const barda=fromBook('grande-barda');
  assert.deepEqual([barda.det,barda.defense,barda.rd,barda.initiative],[54,29,4,16]);
  const darkseid=fromBook('darkseid');
  assert.equal(darkseid.tier,'S+');
  assert.deepEqual(actorRules(darkseid),{boxes:6,actions:4,extra:true});
  const used=runActor(darkseid,{action:'extra',hero:4});
  assert.equal(runActor(normalizeActor(used),{action:'extra',hero:4}).extraUsed,used.extraUsed);
  const clone=fromBook('clone-defeituoso');
  const crypto={getRandomValues(buffer){buffer[0]=2;return buffer;}};
  const changed=runActor(clone,{action:'damage',value:4,condition:true},crypto);
  assert.equal(changed.temporary,'Forma Gigante');
  assert.equal(runActor(runActor(changed,{action:'turn'}),{action:'turn'}).temporary,'');
  const capanga=fromBook('capanga-de-rua');
  assert.equal(actorRules(capanga).actions,1);
  assert.ok(runActor(capanga,{action:'damage',value:1}).ko);
});

test('A evolução simula compras, benefícios e pré-requisitos sem alterar a ficha de origem',()=>{
  const before=newSheet({tier:'C',origin:'metahumano',attrs:{Precisão:3}});
  const plan=planBuild(before,{tokens:['traits:atirador-nato','attribute:Precisão'],earned:3,goal:'ataque'});
  assert.equal(plan.after.spent-plan.before.spent,21);
  assert.equal(plan.score,3);
  assert.equal(plan.next.powers[0].key,'atirador');
  assert.equal(before.powers.length,0);
  assert.equal(before.attrs.Precisão,3);
});

test('Uma limitação idêntica nas duas regras tem um desconto, e redações incertas exigem revisão',()=>{
  const base='Base Marcial: benefícios ofensivos suspensos enquanto Caído.';
  const repair='Reparo em Repouso: só em solo, fora de voo.';
  const draft=newSheet({name:'Ficha de validação',origin:'humano',archetype:'emissario-da-paz',tier:'C',
    skills:['Fluidez Marcial','Voz do Embaixador'],skillPower:'artes-marciais',homebrew:true,
    powers:[
      {key:'artes-marciais',id:'martial',grade:3,limited:true,note:base,approvedLimitations:base.toLowerCase()+'\n'+base},
      {key:'exoesqueleto',id:'armor',grade:3,limited:true,note:base,approvedLimitations:repair},
    ]});
  const [artes,exo]=draft.powers;
  assert.equal(powerQuote(draft,artes).limitations.entries.length,1);
  assert.equal(quotePower(draft,artes),10);
  assert.equal(quotePower(draft,exo),21);
  assert.equal(calculate(draft).costs.powers,31);
  assert.match(sheetIssues(draft).join(),/Confirme se a limitação opcional de Exoesqueleto/);
  assert.equal(exo.note,base);
  exo.note=repair;
  const imported=parseBackup(createBackup([draft]))[0];
  const restored=normalizeSheet(JSON.parse(JSON.stringify(imported)));
  assert.equal(calculate(restored).costs.powers,31);
  assert.doesNotMatch(sheetIssues(restored).join(),/Confirme se a limitação opcional/);
  assert.equal((printableSheet(restored).match(/Reparo em Repouso/g)||[]).length,1);
  assert.match(sheetView(restored,'powers'),/21 PAX · Grau 3/);
  assert.match(sheetView(restored,'review'),/2 Graus pagos × 5 PAX = 10 PAX/);
  assert.match(sheetView(restored,'review'),/3 Graus pagos × 7 PAX = 21 PAX/);
  restored.powers[1].pax=19;
  assert.equal(calculate(restored).costs.powers,29);
  assert.match(printableSheet(restored),/Custo manual em uso · 19 PAX/);
});

test('A condição de acesso e as escolhas concedidas sobrevivem à importação sem mudar o catálogo',()=>{
  const stone='pedra-filosofal';
  const custom=newSheet({tier:'C',homebrew:true,origin:'humano',freePower:stone,powers:[{
    key:stone,id:'stone',grade:3,gradePax:12,grantCondition:'Enquanto estiver transformado',
    approvedLimitations:Array.from({length:10},(_,i)=>'Restrição de teste '+(i+1)).join('\n'),
    answers:{android1:'Módulo de Voo',android2:'Blindagem Reforçada',android3:'Sincronicidade'},
  }]});
  const official=newSheet({tier:'C',powers:[{key:stone,id:'stone',grade:3,pax:36}]});
  const alternate=newSheet({...custom,powers:[{...custom.powers[0],grantCondition:'Durante a configuração alternativa'}]});
  assert.equal(combatValues(custom).powerGrade('geocinese'),0);
  assert.equal(combatValues(alternate).powerGrade('geocinese'),0);
  assert.equal(combatValues(official).powerGrade('geocinese'),3);
  custom.scene.customGrantStates.stone=true;
  const [imported]=parseBackup(createBackup([custom]));
  assert.equal(quotePower(imported,imported.powers[0]),4);
  for(const key of ['criacao-tecnologica','geocinese']) assert.equal(combatValues(imported).powerGrade(key),3);
  const action=guidedActions(imported,combatValues(imported)).find(x=>x.title==='Androide de Combate');
  for(const output of [printableSheet(imported),printableSheet(imported,calculate(imported),true),action.text]){
    for(const name of ['Módulo de Voo','Blindagem Reforçada','Sincronicidade'])
      assert.equal(output.split(name).length-1,1);
  }
  assert.match(printableSheet(imported),/Homebrew · Enquanto estiver transformado/);
  assert.doesNotMatch(printableSheet(imported),/Segurando a Pedra/);
  assert.match(printableSheet(official),/Segurando a Pedra/);
  assert.equal(combatValues(alternate).powerGrade('geocinese'),0);
  Object.assign(imported.powers[0].answers,{android1:'Estrutura Robusta',android2:'Estrutura Robusta',android3:'Módulo de Voo'});
  assert.match(printableSheet(imported),/Estrutura Robusta ×2/);
  imported.powers[0].grantCondition='';
  assert.match(printableSheet(imported),/Segurando a Pedra/);
  assert.doesNotMatch(printableSheet(imported),/Enquanto estiver transformado/);
});

test('Registros importados iguais não duplicam o custo, efeitos independentes mantêm suas fontes',()=>{
  const draft=newSheet({homebrew:true,powers:[
    {key:'superforca',id:'power1',grade:1},{key:'superforca',id:'power2',grade:1},{key:'superforca',id:'power2',grade:2},
  ],scene:{effects:[
    {id:'effect1',name:'Amparo',source:'Aliada',target:'Defesa',delta:2},
    {id:'effect2',name:'Amparo',source:'Aliada',target:'Defesa',delta:2},
    {id:'effect3',name:'Amparo',source:'Talismã',target:'Defesa',delta:3},
  ]}});
  const [imported]=parseBackup(createBackup([draft]));
  const stats=calculate(imported);
  assert.equal(imported.powers.length,2);
  assert.equal(stats.selected.powers.length,1);
  assert.match(sheetIssues(imported).join(),/Confira qual deve contar/);
  assert.equal(stats.attrs.Potência,2);
  assert.equal(imported.scene.effects.length,3);
  assert.equal(combatValues(imported,stats).defense,stats.defense+5);
});

test('A conta agrupa limitações e mostra só o desconto que altera o preço',()=>{
  const key='pedra-filosofal';
  const sheet=newSheet({tier:'C',origin:'humano',freePower:key,homebrew:true,powers:[{
    key,grade:3,approvedAccess:true,gradePax:12,gradeDiscount:10,
    approvedLimitations:Array.from({length:10},(_,i)=>'Limitação de teste '+(i+1)).join('\n'),
  }]});
  const row=sheet.powers[0];
  let price=powerQuote(sheet,row);
  assert.equal(price.total,4);
  assert.deepEqual(price.rebates,[
    {kind:'limitations',amount:10,applied:10},
    {kind:'extra',amount:10,applied:0},
  ]);
  const description=priceDescription(price,true);
  assert.match(description,/10 limitações · −10 PAX por Grau/);
  assert.match(description,/Desconto extra · 0 de 10 PAX por Grau aplicados/);
  assert.match(description,/2 Graus pagos × 2 PAX = 4 PAX/);
  assert.doesNotMatch(description,/Limitação de teste/);
  assert.equal(printableSheet(sheet).split('Limitação de teste 1\n').length,2);
  row.gradePax=14;
  price=powerQuote(sheet,row);
  assert.equal(price.total,4);
  assert.equal(price.rebates[1].applied,2);
  assert.match(priceDescription(price),/Desconto extra · 2 de 10 PAX por Grau aplicados/);
  row.gradeDiscount=0;
  assert.equal(powerQuote(sheet,row).total,8);
  row.pax=7;
  assert.equal(priceDescription(powerQuote(sheet,row),true),'Custo manual em uso · 7 PAX');
});

test('Ativação e troca configuradas na ficha gastam Ações separadas e preservam o acesso oficial',()=>{
  const key='pedra-filosofal';
  const sheet=newSheet({tier:'C',homebrew:true,powers:[{
    key,id:'pedra',grade:3,grantCondition:'Enquanto estiver transformado',grantActions:1,configurationActions:1,configureOnce:true,
  }],scene:{blockedPowers:[key]}});
  const toggle=()=>updateGrantAccess(sheet,combatValues(sheet),'pedra');
  const switchTo=name=>updateGrantAccess(sheet,combatValues(sheet),'pedra',name);
  assert.equal(toggle(),false);
  sheet.scene.blockedPowers=[];
  assert.equal(sheet.scene.actions,3);
  assert.equal(toggle(),true);
  assert.equal(sheet.scene.actions,2);
  assert.equal(combatValues(sheet).powerGrade('geocinese'),3);
  assert.equal(switchTo('Configuração de teste'),true);
  assert.equal(sheet.scene.actions,1);
  assert.equal(switchTo('Outra'),false);
  assert.equal(sheet.scene.grantConfigurations.pedra,'Configuração de teste');
  newTurn(sheet);
  assert.equal(switchTo('configuração de teste'),false);
  assert.equal(switchTo('Outra'),true);
  assert.equal(sheet.scene.actions,2);
  assert.equal(toggle(),true);
  assert.equal(sheet.scene.actions,2);
  assert.equal(combatValues(sheet).powerGrade('geocinese'),0);
  const [restored]=parseBackup(createBackup([sheet]));
  assert.match(printableSheet(restored),/Configuração · Outra/);
  restored.homebrew=false;
  assert.equal(combatValues(restored).powerGrade('geocinese'),3);
  assert.doesNotMatch(printableSheet(restored),/Configuração · Outra|Enquanto estiver transformado/);
  const old=normalizeSheet({...sheet,scene:{grantStates:{pedra:true}}});
  assert.equal(combatValues(old).powerGrade('geocinese'),3);
  assert.ok(!Object.hasOwn(old.scene.grantStates,'pedra'));
});

test('Limitações de Caído e solo são opcionais e afetam apenas os usos indicados',()=>{
  const choices=(key,names)=>names.map(name=>({key:key+':'+name}));
  const sheet=newSheet({tier:'C',homebrew:true,attrs:{Precisão:6,Potência:3},scene:{statuses:['Caído'],conditions:['Cansado'],airborne:true},
    powers:[
      {key:'artes-marciais',grade:3,proneOffense:true,choices:choices('artes-marciais',
        ['artista-marcial','golpe-preciso','fortificacao-corporal','pugilista'])},
      {key:'exoesqueleto',grade:3,equipped:true,repairOnGround:true,choices:choices('exoesqueleto',
        ['sistemas-de-forca','blindagem-composta','protocolos-de-autorreparo','propulsores-de-voo'])},
    ]});
  const stats=combatValues(sheet);
  assert.equal(stats.precise,false);
  assert.equal(stats.martialRestricted,true);
  assert.equal(attackOptions(sheet,stats)[0].attack,stats.attack);
  assert.equal(attackOptions(sheet,stats)[0].bonus,16);
  assert.equal(stats.rd,5);
  const repair=()=>guidedActions(sheet,combatValues(sheet)).find(choice=>choice.title==='Protocolos de Autorreparo');
  assert.match(repair().blocked,/enquanto estiver em voo/);
  assert.equal(recordAction(sheet,stats,{choice:repair()}),false);
  sheet.homebrew=false;
  assert.ok(combatValues(sheet).precise);
  assert.equal(repair().blocked,'');
  sheet.homebrew=true;
  sheet.scene.airborne=false;
  assert.equal(recordAction(sheet,combatValues(sheet),{choice:repair()}),true);
  assert.deepEqual(sheet.scene.conditions,[]);
  assert.equal(sheet.scene.actions,2);
  assert.equal(repair().blocked,'Já usada');
  const flight=guidedActions(sheet,combatValues(sheet)).find(choice=>choice.title==='Voo Tático');
  assert.equal(recordAction(sheet,combatValues(sheet),{choice:flight}),true);
  assert.equal(sheet.scene.airborne,true);
  finishScene(sheet);
  assert.equal(sheet.scene.airborne,false);
});

test('Regras de uso são opcionais e aproveitam o mesmo editor em poderes diferentes',()=>{
  const rows=[
    {id:'stone',key:'pedra-filosofal',grade:3,gradePax:12},
    {id:'arts',key:'artes-marciais',grade:3},
    {id:'suit',key:'exoesqueleto',grade:3,choices:[{key:'exoesqueleto:protocolos-de-autorreparo'}]},
    {id:'strength',key:'superforca',grade:2,configurationActions:1},
    {id:'ice',key:'criocinese',grade:2,usageNote:'Regra desta mesa para o gelo.'},
  ];
  const sheet=newSheet({tier:'C',homebrew:true,powers:rows});
  const editor=sheetView(sheet,'powers');
  assert.doesNotMatch(editor,/data-field="powers\.stone\.grantActions"|data-field="powers\.arts\.offenseBlockedWhen"|data-field="powers\.suit\.usageLimits/);
  assert.match(editor,/data-field="powers\.strength\.configurationActions"/);
  assert.match(editor,/data-field="powers\.ice\.usageNote"/);
  assert.equal(updateGrantAccess(sheet,combatValues(sheet),'strength','Configuração independente'),true);
  assert.equal(sheet.scene.actions,2);
  assert.match(printableSheet(sheet),/Regra desta mesa para o gelo\./);
  assert.doesNotMatch(printableSheet({...sheet,homebrew:false}),/Configuração independente|Regra desta mesa para o gelo/);
});

test('O mesmo bloqueio situacional funciona para habilidades de fontes diferentes',()=>{
  const sheet=newSheet({homebrew:true,tier:'C',scene:{statuses:['Cego']},powers:[
    {key:'criacao-tecnologica',id:'technology',grade:3,usageLimits:[
      {ability:'92|Drone de Distração',when:'blind'}, {ability:'92|Drone de Distração',when:'blind'},
    ]},
    {key:'voo',id:'flight',grade:3,usageLimits:[{ability:'132|Voo Tático',when:'blind'}]},
  ]});
  const [restored]=parseBackup(createBackup([sheet]));
  assert.equal(restored.powers[0].usageLimits.length,1);
  let actions=guidedActions(restored,combatValues(restored));
  for(const name of ['Drone de Distração','Voo Tático'])
    assert.match(actions.find(choice=>choice.title===name).blocked,/enquanto estiver cego/i);
  assert.equal(actions.find(choice=>choice.title==='Androide de Combate').blocked,'');
  restored.homebrew=false;
  actions=guidedActions(restored,combatValues(restored));
  assert.equal(actions.find(choice=>choice.title==='Voo Tático').blocked,'');
});

test('Dependência de equipamento é individual, suspende efeitos e não altera PAX',()=>{
  const hero=newSheet({tier:'C',origin:'humano',homebrew:true,powers:[
    {id:'arts',key:'artes-marciais',grade:3,requiredEquipped:'suit',
      choices:['artista-marcial','golpe-preciso','fortificacao-corporal','pugilista'].map(key=>({key:'artes-marciais:'+key}))},
    {id:'suit',key:'exoesqueleto',grade:3,equipped:false},
    {id:'strength',key:'superforca',grade:1},
  ]});
  const off=combatValues(hero),spent=calculate(hero).spent;
  assert.equal(off.powerGrade('artes-marciais'),0);
  assert.equal(off.pugilist,0);assert.equal(off.martialArtist,0);assert.equal(off.precise,false);
  assert.equal(off.powerGrade('superforca'),1);
  assert.equal(off.spent,spent);
  assert.match(sheetView(hero,'powers'),/data-field="powers\.arts\.requiredEquipped"/);
  assert.match(printableSheet(hero),/Requer Exoesqueleto em uso · Suspenso/);
  hero.powers.find(p=>p.id==='suit').equipped=true;
  const on=combatValues(hero);
  assert.equal(on.spent,spent);assert.equal(on.powerGrade('artes-marciais'),3);
  assert.equal(on.pugilist,3);assert.equal(on.martialArtist,3);assert.equal(on.precise,true);
  assert.equal(on.attrs.Espírito-off.attrs.Espírito,3);
  assert.equal(on.maxDeterm-off.maxDeterm,6);assert.equal(on.rd-off.rd,3);
  assert.match(printableSheet(hero),/Requer Exoesqueleto em uso · Disponível/);
  const [restored]=parseBackup(createBackup([hero]));
  assert.equal(restored.powers.find(p=>p.id==='arts').requiredEquipped,'suit');
  restored.powers.find(p=>p.id==='suit').equipped=false;
  assert.equal(combatValues(restored).powerGrade('artes-marciais'),0);
  const official={...restored,homebrew:false};
  assert.equal(combatValues(official).powerGrade('artes-marciais'),3);
  assert.doesNotMatch(sheetView(official,'powers'),/requiredEquipped/);
  const other=newSheet({tier:'C',homebrew:true,powers:[{key:'artes-marciais',grade:3}]});
  assert.equal(combatValues(other).powerGrade('artes-marciais'),3);
});

test('Condição de acesso integral preserva o custo, libera a ativação e suspende habilidades próprias e concedidas',()=>{
  const stone='pedra-filosofal';
  const hero=newSheet({name:'Teste',tier:'C',origin:'humano',archetype:'emissario-da-paz',
    skills:['Frente Unificada','Voz do Embaixador'],originKnowledge:'tecnologia',humanTrait:'casca-grossa',
    limitChoice:'custom',limitName:'Limite de teste',limitType:'Fraqueza',limitNote:'Regra de teste.',
    scene:{techGadget:'kit-medico'},homebrew:true,homebrewNote:'Condição aprovada.',freePower:stone,
    powers:[{key:stone,id:'stone',grade:3,gradePax:12,grantCondition:'Enquanto estiver transformado',grantScope:'all',
      grantActions:1,configurationActions:1,configureOnce:true,
      approvedLimitations:Array.from({length:10},(_,i)=>'Limitação '+(i+1)).join('\n'),
      answers:{android1:'Módulo de Voo',android2:'Blindagem Reforçada',android3:'Sincronicidade'}}]});
  assert.deepEqual(sheetIssues(hero),[]);
  const off=combatValues(hero),spent=calculate(hero).spent;
  for(const key of [stone,'criacao-tecnologica','geocinese']) assert.equal(off.powerGrade(key),0);
  const titles=()=>guidedActions(hero,combatValues(hero)).map(a=>a.title);
  assert.ok(!titles().includes('Transmutação Irrestrita'));
  assert.match(printableSheet(hero),/Pedra Filosofal · Grau 3 · suspenso/);
  assert.match(printableSheet(hero),/Poder inteiro · Suspenso/);
  assert.match(sheetView(hero,'powers'),/data-field="powers\.stone\.grantScope"/);
  assert.match(sheetView(hero,'play'),/data-action="scene-grant"[^>]*data-id="stone"[^>]*aria-pressed="false">/);
  assert.equal(updateGrantAccess(hero,off,'stone','Configuração'),false);
  assert.equal(updateGrantAccess(hero,off,'stone'),true);
  assert.equal(hero.scene.actions,2);
  const on=combatValues(hero);
  for(const key of [stone,'criacao-tecnologica','geocinese']) assert.equal(on.powerGrade(key),3);
  assert.equal(on.spent,spent);
  const transmutation=guidedActions(hero,on).find(a=>a.title==='Transmutação Irrestrita');
  assert.equal(transmutation.actions,2);assert.equal(transmutation.det,4);
  assert.equal(recordAction(hero,on,{choice:transmutation}),true);
  assert.equal(hero.scene.current,on.currentDeterm-4);
  newTurn(hero);
  assert.equal(updateGrantAccess(hero,combatValues(hero),'stone','Configuração'),true);
  assert.equal(hero.scene.actions,2);
  assert.equal(updateGrantAccess(hero,combatValues(hero),'stone'),true);
  assert.equal(hero.scene.actions,2);
  assert.equal(recordAction(hero,on,{choice:transmutation}),false);
  assert.ok(!titles().includes('Transmutação Irrestrita'));
  const [restored]=parseBackup(createBackup([hero]));
  assert.equal(restored.powers[0].grantScope,'all');
  assert.equal(combatValues(restored).powerGrade(stone),0);
  assert.equal(calculate(restored).spent,spent);
  restored.homebrew=false;
  assert.equal(combatValues(restored).powerGrade(stone),3);
  assert.equal(combatValues(restored).powerGrade('geocinese'),3);
  restored.homebrew=true;restored.powers[0].grantScope='grants';
  assert.equal(combatValues(restored).powerGrade(stone),3);
  assert.equal(combatValues(restored).powerGrade('geocinese'),0);
});

test('Acesso integral funciona também em Poder sem concessões e não interfere em outras fichas',()=>{
  const hero=newSheet({tier:'C',homebrew:true,powers:[
    {id:'strength',key:'superforca',grade:2,grantCondition:'Modo de força',grantScope:'all',grantActions:1},
    {id:'resistance',key:'resistencia-aprimorada',grade:1},
  ]});
  let stats=combatValues(hero);
  assert.equal(stats.powerGrade('superforca'),0);
  assert.equal(stats.attrs.Potência,0);
  assert.equal(stats.powerGrade('resistencia-aprimorada'),1);
  assert.equal(updateGrantAccess(hero,stats,'strength'),true);
  stats=combatValues(hero);
  assert.equal(stats.attrs.Potência,4);
  assert.equal(stats.powerGrade('superforca'),2);
  assert.equal(updateGrantAccess(hero,stats,'strength'),true);
  assert.equal(combatValues(hero).attrs.Potência,0);
  const ordinary=newSheet({tier:'C',homebrew:true,powers:[{key:'superforca',grade:2}]});
  assert.equal(combatValues(ordinary).attrs.Potência,4);
});
