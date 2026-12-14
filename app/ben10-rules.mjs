// Quickstart v1, pp. 15, 19, 46–47. Purchases only; species adjustments are manual.
export const attributeKeys = ['AGI','FOR','MND','PRE','RES','SPI'];
const int = (value, cap = 100) => Math.min(cap, Math.max(0, Math.trunc(Number(value) || 0)));
export function summarizeSheet(s) {
  const attributes = Object.fromEntries(attributeKeys.map(k => [k, int(s[k],3)]));
  const extraEnergy = int(s.extraEnergy,15);
  const spent = Object.values(attributes).reduce((a,b)=>a+b,0)*3 + extraEnergy*2 + int(s.skills,7)*4 + int(s.basicTraits,15)*2 + int(s.intermediateTraits,7)*4 + int(s.other,30);
  return {spent, remaining:30-spent, energy:10+extraEnergy, initiative:10+attributes.AGI, defense:12, tierDie:6};
}
export function resolveTest(die, modifier, tension) {
  if (![die,modifier,tension].every(Number.isInteger) || die<1 || die>20 || tension<1) throw new RangeError('Valores inválidos.');
  const total=die+modifier, margin=total-tension;
  const outcome=die===20?'Sucesso crítico':die===1?'Falha crítica':margin>=5?'Sucesso crítico':margin>=0?'Sucesso':margin<=-5?'Falha crítica':'Falha';
  return {total,margin,outcome};
}
