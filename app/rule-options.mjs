import { powerById, powers, slug } from './entropy-data.mjs';
import { powerIndex } from './power-index.mjs';

export const statuses = [
  'Abalado', 'Adormecido', 'Assustado', 'Atordoado', 'Caído', 'Cego', 'Confuso', 'Congelado', 'Controlado',
  'Enfraquecido', 'Envenenado', 'Envolto', 'Exausto', 'Imobilizado', 'Invisível', 'Lento', 'Queimado', 'Sangrando', 'Vulnerável',
];

export const reachOptions = ['Adjacente', 'Próximo', 'Afastado', 'Distante'];
export const damageTypes = ['Elemental', 'Energético', 'Físico', 'Mágico', 'Psíquico'];
export const weaponModels = {
  'arma-marcial': {Espada:'Cortante',Machado:'Cortante',Bastão:'Contundente',Martelo:'Contundente',Lança:'Perfurante',Tridente:'Perfurante'},
  'arma-a-distancia': {Arco:'',Besta:'',Pistola:'',Rifle:''}
};
export const weaponTypes = ['Cortante', 'Contundente', 'Perfurante'];
export const uniqueEquipmentKinds = ['Arma', 'Armadura', 'Apetrecho'];
export const uniqueEquipmentPowers = powers.filter((power) => !['Artefato', 'Magia'].includes(power.group) &&
  !['forca-de-aceleracao', 'treinamento-adicional'].includes(power.id));
export const embeddedPowerById = Object.fromEntries(uniqueEquipmentPowers.map((item) => [item.id, item]));

export const missionTypes = [
  ['Resgate', 295, 'Retire do perigo a pessoa, criatura ou bem que a missão pede para salvar.'],
  ['Escolta', 295, 'Leve o alvo até o destino respeitando as condições de segurança da missão.'],
  ['Controle de Danos', 295, 'Contenha o desastre e reduza a perda de vidas, serviços ou estruturas.'],
  ['Proteção de Local', 296, 'Defenda uma área até o fim do período ou até o evento combinado.'],
  ['Neutralização', 296, 'Tire a Ameaça de condições de cumprir seu plano.'],
  ['Infiltração', 296, 'Entre, cumpra o objetivo e saia dentro do nível de exposição aceito.'],
  ['Diplomacia', 296, 'Resolva ou estabilize o conflito por negociação, mediação ou acordo.'],
].map(([name, page, detail]) => ({ id: slug(name), name, page, detail }));

export const limitationExamples = [
  ['Elemento', ['Vulnerabilidade', 'Anulação'], 'Escolha a fonte elemental e defina se ela torna o herói Vulnerável ou anula seus Poderes.'],
  ['Som', ['Vulnerabilidade', 'Fraqueza'], 'Certas frequências provocam dano dobrado ou impõem Enfraquecido, conforme a Limitação.'],
  ['Cor', ['Vulnerabilidade'], 'A cor combinada deixa o herói Vulnerável quando é usada contra ele.'],
  ['Código de Conduta', ['Fraqueza'], 'Quebrar a diretriz de conduta deixa o herói Abalado até a próxima Edição.'],
  ['Conectividade', ['Anulação'], 'O uso dos Poderes exige a conexão definida com o Editor.'],
  ['Magia', ['Vulnerabilidade'], 'O herói fica Vulnerável quando é alvo de efeitos mágicos.'],
  ['Dia/Noite', ['Debilitação'], 'O herói fica Cansado e não se recupera dessa Condição enquanto estiver exposto à luz ou escuridão escolhida.'],
  ['Anacronismo', ['Impossibilidade'], 'O herói não adquire Conhecimentos ou Traços tecnológicos, falha ao lidar com tecnologia e sofre um Dado de Dano adicional de ataques dessa fonte.'],
  ['Plantas', ['Vulnerabilidade'], 'Ataques ou efeitos que usem plantas diretamente deixam o herói Vulnerável.'],
  ['Palavra-Chave', ['Anulação'], 'Ativar ou desativar os Poderes depende de dizer a palavra combinada, o que consome 2 Ações.'],
  ['Ilusões', ['Fraqueza'], 'Quando exposto a ilusões, o herói fica Abalado.'],
  ['Símbolo', ['Fraqueza'], 'O símbolo combinado deixa o herói Abalado quando é exposto a ele.'],
  ['Fonte de Energia', ['Anulação'], 'Perder contato com a fonte de energia deixa o herói sem seus Poderes pelo restante da Cena.'],
  ['Pessoa Importante', ['Fraqueza'], 'Quando uma Ameaça põe a pessoa escolhida em risco, o herói fica Abalado.'],
  ['Bateria', ['Anulação'], 'Quando a Determinação chega a zero, recarregar a bateria exige um Interlúdio.'],
  ['Excesso de Confiança', ['Fraqueza'], 'Uma vez por Edição, o Editor pode impor Desvantagem a uma rolagem de ataque ou defesa por excesso de confiança.'],
  ['Poder Incontrolável', ['Anulação'], 'Sob estresse intenso, o Editor pode pedir um Teste de Espírito. Se falhar, o herói perde o acesso aos Poderes por uma Rodada.'],
  ['Fisiologia Exótica', ['Debilitação'], 'Se o herói ficar privado de sua necessidade biológica por mais de uma Edição, fica Exausto.'],
  ['Paranoia', ['Fraqueza'], 'Quando precisar confiar cegamente, faça um Teste Desafiador de Mente. Uma falha deixa o herói Abalado.'],
  ['Fobia', ['Fraqueza'], 'Diante da fonte do medo, faça um Teste Desafiador de Mente com Desvantagem. Em caso de falha, fique Assustado até o fim da Cena.'],
].map(([name, types, detail], index) => ({ name, types, detail, page: index < 9 ? 196 : 197 }));

export const martialPowers = ['artes-marciais', 'armas-brancas', 'atirador'];
const senses = ['visao-especial', 'audicao-especial', 'olfato-especial'];
const technologyChoices = ['aliado-robotico', 'exoesqueleto'];
export const choicePowers = [...martialPowers, ...senses, ...technologyChoices,'artes-ocultas','mecha-gigante'];
export const referenceForPower = (id) => Object.hasOwn(powerIndex, id) ? powerIndex[id] : [];

export function choicesForPower(id, grade = 5) {
  if (!choicePowers.includes(id)) return [];
  return referenceForPower(id).filter(([rank,,name]) => rank <= grade && isSelection(id,name)).map(([rank, page, label]) => ({
    id: id + ':' + slug(label.replace(/\s*\(.*\)$/, '')), name: label, rank, page,
    passive: label.includes('(Passiva)'), repeatable: id==='mecha-gigante' && /^(Sistema de Voo|Mecha Gigante Mesmo)/.test(label) || id === 'atirador' && label.startsWith('Tiro Elemental'),
  }));
}

export function choiceCount(id, grade) {
  if (id==='artes-ocultas') return 2*grade;
  if (id==='mecha-gigante') return grade+1;
  if (senses.includes(id)) return 1;
  if (martialPowers.includes(id) || technologyChoices.includes(id)) return grade + 1;
  return 0;
}

export function additionalTrainingOptions(sheet) {
  return sheet.powers.filter((item) => martialPowers.includes(item.key)).flatMap((item) => {
    const learned = new Set(item.choices.map((choice) => choice.key));
    return choicesForPower(item.key, item.grade)
      .filter((choice) => choice.repeatable || !learned.has(choice.id))
      .map((choice) => ({ ...choice, group: powerById[item.key].name }));
  });
}

export const splitChoices = ['artes-ocultas','mecha-gigante'];
export const isSelection = (key,name) => key==='artes-ocultas' ? name.includes('(Ritual') :
  key==='mecha-gigante' ? name.includes('(Aprimoramento)') : choicePowers.includes(key);
export const maxChoiceRank = (id,slot,grade) => id==='artes-ocultas' ? Math.min(grade,Math.floor(slot/2)+1) :
  martialPowers.includes(id) || id==='mecha-gigante' ? Math.min(grade,Math.max(1,slot)) : grade;
export const energyGrant = item => ['arma-de-energia','disparo-energetico','cajado-cosmico','esferas-tecnologicas','o-escaravelho'].includes(item.key) ||
  item.key==='exoesqueleto' && item.choices?.some(c=>c.key==='exoesqueleto:armamento-acoplado') ||
  item.key==='equipamento-unico' && item.embeddedPower==='disparo-energetico';
export const energyRank = item => item.key==='o-escaravelho' ? Math.max(1,item.grade-1) : item.grade;
export const needsAttribute = item => energyGrant(item) || ['aerocinese','ataque-supersonico','criocinese','eletrocinese','hidrocinese','pirocinese'].includes(item.key);

export const effectivePower = item => item.key==='equipamento-unico' && item.embeddedPower ?
  {...item,key:item.embeddedPower,embeddedPower:''} : item;
export function attributeOptions(item) {
  const p=effectivePower(item);
  if(p.key==='fotocinese') return ['Precisão','Mente','Espírito'];
  if(p.key==='telepatia') return ['Espírito','Mente'];
  return needsAttribute(p) ? ['Potência','Espírito'] : [];
}
export const attributeLabel = item => effectivePower(item).key==='criocinese' ? 'Ataque' :
  effectivePower(item).key==='fotocinese' ? 'Ataque e Dano' : 'Dano';
export function techniqueField(name='') {
  if (/^(Tiro Elemental|Núcleo de Energia Natural)/.test(name)) return ['Elemento'];
  if (/^Arma Emblemática/.test(name)) return ['Tipo de arma'];
  if (/^Fama de Duelista/.test(name)) return ['Arma escolhida'];
  if (name==='Arma Embutida') return ['Tipo de Dano',damageTypes];
  if (name==='Pacote de Sensores'||name==='Sensores Avançados') return ['Sentido e função',
    (name==='Pacote de Sensores'?senses:['visao-especial']).flatMap(id=>choicesForPower(id,1).map(c=>powerById[id].name+' · '+c.name))];
}

// Poderes do objeto durante o uso. Não são novas compras do personagem.
const grants=new Map(Object.entries({
  'ampulheta-do-homem-hora':['superforca','resistencia-aprimorada','velocidade-sobre-humana'],
  'anel-do-lanterna-verde':['voo'],'anel-da-lanterna-violeta':['voo'],
  'armadura-egide':['resistencia-aprimorada','campo-de-forca','invulnerabilidade'],
  'cajado-cosmico':['campo-de-forca','manipulacao-de-gravidade','resistencia-aprimorada','voo'],
  'espada-ceifadora-de-almas':['armas-brancas','projecao-espiritual'],
  'elmo-do-destino':['voo'],
  'garra-de-horus':['invulnerabilidade','magnetismo','superforca'],
  'lanca-do-destino':['feiticaria','armas-brancas'],
  'livro-do-destino':['precognicao'],
  'tridente-de-poseidon':['aquamancia','armas-brancas','empatia-animal'],
  'orbe-de-ra':['metamorfose-corporal','toxinas','regeneracao'],
  'pedra-filosofal':['criacao-tecnologica','geocinese'],
  'totem-tantu':['empatia-animal','mimetismo-animal','resistencia-aprimorada'],
  'o-escaravelho':['resistencia-aprimorada','superforca','velocidade-sobre-humana','voo'],
  'mochila-a-jato':['voo']
}));
export const traditions=powers.filter(p=>p.group==='Magia');
export const senseList=senses.map(id=>powerById[id]);
export function linkedPowers(row){
  const {key,grade,choices=[],answers={}}=effectivePower(row);
  const rows=(grants.get(key)||[]).map(id=>({key:id,grade:energyRank({key,grade}),choices,answers}));
  const add=(id,rank=grade)=>{if(id&&rank)rows.push({key:id,grade:rank,choices,answers})};
  const count=id=>choices.filter(c=>c.key===key+':'+id).length;
  if(key==='totem-tantu') add(senseList.find(p=>p.name===answers.sense)?.id);
  if(key==='elmo-do-destino') add(traditions.find(p=>p.name===answers.magic)?.id);
  if(key==='esferas-tecnologicas'||key==='garra-de-horus') add('voo',1);
  if(key==='mecha-gigante'){
    add('voo',count('sistema-de-voo'));
    add('forma-gigante',1+count('mecha-gigante-mesmo'));
  }
  if(key==='exoesqueleto'){
    if(count('propulsores-de-voo')) add('voo');
    if(count('gerador-de-campo-de-forca')) add('campo-de-forca');
    if(count('sistema-de-camuflagem')) add('invisibilidade',2);
  }
  if(key==='aliado-robotico' && count('projetor-de-campo-de-forca')) add('campo-de-forca');
  return rows;
}
export const selectionPower=row=>linkedPowers(row).find(p=>choicePowers.includes(p.key))||effectivePower(row);

const limitQuestions = {
  Elemento:'Qual elemento desencadeia o efeito?', Som:'Qual som ou frequência?', Cor:'Qual cor?',
  'Código de Conduta':'Que regra você não pode quebrar?', Conectividade:'De qual conexão seus Poderes dependem?',
  'Dia/Noite':'Qual exposição causa Cansado?', 'Palavra-Chave':'Qual palavra ativa ou desativa seus Poderes?',
  Símbolo:'Qual símbolo?', 'Fonte de Energia':'Com qual fonte precisa manter contato?',
  'Pessoa Importante':'Quem precisa estar em perigo?', 'Fisiologia Exótica':'Qual necessidade biológica?',
  Fobia:'Do que o herói tem medo?'
};
export function personalLimit(sheet) {
  const mythic=sheet.origin==='mitico';
  const example=sheet.limitChoice==='custom'?null:limitationExamples.find(e=>e.name===sheet.limitName && (!mythic||e.types.includes('Vulnerabilidade')));
  const types=mythic?['Vulnerabilidade']:example?.types;
  const question=example?limitQuestions[example.name]:'Quando acontece e como afeta o herói?';
  let effect=example?.detail;
  if(example?.name==='Elemento' && types.includes(sheet.limitType))
    effect=sheet.limitType==='Anulação'?'A exposição ao elemento anula seus Poderes.':'O elemento deixa o herói Vulnerável.';
  if(example?.name==='Som' && types.includes(sheet.limitType))
    effect=sheet.limitType==='Fraqueza'?'O som deixa o herói Enfraquecido.':'O som causa dano dobrado.';
  return {example,types,question,effect};
}
