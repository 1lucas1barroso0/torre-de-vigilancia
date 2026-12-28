import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,chooseKitPower,maxPowerGrade,newSheet,powerPrice,quotePower} from '../app/entropy.mjs';
import {analyzeBiochemistry,beginCombatRound,combatValues,resolveIncomingAttack,rollAttribute,useAlmost} from '../app/combat.mjs';
import {resolveCheck,tension} from '../app/check-resolution.mjs';
import {createBackup,parseBackup} from '../app/storage.mjs';
import {actorFromBook,actorRules,normalizeActor,runActor} from '../app/editor-actors.mjs';
import {publishedActors} from '../app/published-actors.mjs';
import {planBuild} from '../app/build-plan.mjs';
import {finishScene} from '../app/play.mjs';
import {powerById} from '../app/entropy-data.mjs';
import {sheetView} from '../app/sheet-view.mjs';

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
