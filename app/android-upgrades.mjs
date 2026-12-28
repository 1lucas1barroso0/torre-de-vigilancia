export const androidUpgrades = [
  {name:'Protocolo de Combate Avançado',legacy:'Treinamento Marcial',effect:()=> 'O androide recebe Grau 1 em um Treinamento Marcial.'},
  {name:'Estrutura Robusta',legacy:'Caixa extra',repeatable:true,effect:()=> 'O androide ganha 1 Caixa de Condição.'},
  {name:'Sistemas Aprimorados',legacy:'Atributo físico',repeatable:true,effect:grade=>grade?
    'Escolha Potência, Precisão, Agilidade ou Resistência do androide para receber +'+(grade+1)+'.':
    'Escolha Potência, Precisão, Agilidade ou Resistência do androide. O bônus é igual ao Grau de Criação Tecnológica + 1.'},
  {name:'Escudo de Energia',legacy:'Campo de Força',effect:()=> 'O androide recebe Campo de Força no Grau 1.'},
  {name:'Canhão Integrado',legacy:'Disparo Energético',effect:()=> 'O androide recebe Disparo Energético no Grau 1 e usa Potência para calcular o Dano.'},
  {name:'Módulo de Voo',effect:()=> 'O androide recebe Voo no Grau 1.'},
  {name:'Blindagem Reforçada',effect:grade=>grade?
    'O androide recebe '+grade+' de Redução de Dano (RD).':
    'O androide recebe Redução de Dano (RD) igual ao Grau de Criação Tecnológica.'},
  {name:'Sincronicidade',effect:()=> 'Você pode usar sua Mente como Atributo para calcular o Dano do androide.'},
  {name:'Conexão Remota',legacy:'Comando no Local',effect:()=> 'O androide segue operacional enquanto estiver no mesmo Local que você.'},
];

export const androidUpgradeReference = 'O Androide é liberado no Grau 3. Escolha tantos aprimoramentos quanto o Grau de Criação Tecnológica. '+
  androidUpgrades.map(upgrade=>upgrade.name+' · '+upgrade.effect()+(upgrade.repeatable?' Pode ser escolhido mais de uma vez.':'')).join(' ');
