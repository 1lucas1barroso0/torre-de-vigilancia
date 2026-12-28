// A mesma descrição no mesmo Poder é uma restrição, mesmo quando consta nas duas regras.
export function limitationIdentity(text) {
  return (text ?? '').normalize('NFC').toLocaleLowerCase('pt-BR').trim()
    .replace(/[\p{P}\s]+/gu,' ').trim();
}

export function powerLimitations(sheet,item,option) {
  const approved=new Map();
  if (sheet.homebrew) for (const line of (item.approvedLimitations ?? '').split(/\r?\n/)) {
    const description=line.trim();
    const id=limitationIdentity(description);
    if (id&&!approved.has(id)) approved.set(id,{description,source:'Homebrew aprovado'});
  }
  const optional=item.limited===true && option?.group!=='Artefato';
  const description=item.note?.trim() ?? '';
  const recorded=approved.get(limitationIdentity(description));
  const same=optional && recorded;
  const overlap=optional && approved.size>0 && !same;
  const entries=[...approved.values()];
  if (same) same.source='Limitação opcional e Homebrew';
  if (optional && !same && (!overlap || item.limitationDecision==='distinct'))
    entries.unshift({description,source:'Limitação opcional'});
  return {entries,mirrored:Boolean(recorded),overlap,conflict:overlap&&!item.limitationDecision};
}
