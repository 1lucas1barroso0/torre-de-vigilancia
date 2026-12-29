import {test} from 'node:test';
import assert from 'node:assert/strict';
import pdfMake from 'pdfmake/build/pdfmake.js';
import fonts from 'pdfmake/build/vfs_fonts.js';
import {sheetPdfDefinition} from '../app/sheet-pdf.mjs';

pdfMake.addVirtualFileSystem(fonts);

// Mínimo de DOM usado pelo conversor: os testes rodam no mesmo pdfmake da produção.
function element(tagName,classes='',value='',children=[],topic=''){
  const el={tagName,children,dataset:{topic},textContent:value||children.map(x=>x.textContent).join(''),classList:{contains:name=>classes.split(' ').includes(name)}};
  for(const child of children) child.parentElement=el;
  el.firstElementChild=children[0];el.lastElementChild=children.at(-1);
  el.querySelectorAll=selector=>{
    const match=n=>selector.split(',').some(s=>{
      if(s==='p:last-child') return n.tagName==='P'&&n.parentElement.lastElementChild===n;
      return s.startsWith('.')?n.classList.contains(s.slice(1)):n.tagName===s.toUpperCase();
    });
    return children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(selector)]);
  };
  el.querySelector=selector=>el.querySelectorAll(selector)[0];
  return el;
}
const detail=(title,description)=>element('DIV','printed-detail','',[element('B','',title),element('P','',description)]);
const fact=(label,value)=>element('DIV','print-fact','',[element('B','',label),element('SPAN','',value)]);
const section=(title,...body)=>element('SECTION','print-block','',[element('H3','',title),...body],title);
const sheet=(title,...body)=>element('ARTICLE','print-sheet','',[
  element('HEADER','printed-head','',[element('DIV','','',[element('P','','Ficha de herói'),element('H2','',title),element('P','','Tier C')])]),...body,
]);
const pagesFor=async doc=>new Promise(resolve=>pdfMake.createPdf(doc)._getPages({},resolve));
const pageText=page=>page.items.filter(x=>x.type==='line').map(x=>x.item.inlines.map(y=>y.text).join('')).join('\n');
const pageOf=(pages,label)=>pages.findIndex(p=>pageText(p).includes(label));

test('PDF mantém títulos com conteúdo e permite que poderes e história avancem sem perder linhas',async()=>{
  const body=Array.from({length:61},(_,i)=>'Linha de história '+i+' — registro completo.').join('\n');
  const powers=element('DIV','power-summary','',[detail('Poder de teste · Grau 3','Base e PAX'),
    ...Array.from({length:42},(_,i)=>detail('Habilidade '+i,'Efeito de teste '+i+'.'))]);
  const doc=await sheetPdfDefinition(sheet('Herói de teste',section('História',fact('Narrativa',body)),
    section('Poderes',powers),section('Conhecimentos',detail('Investigação','Último conteúdo.'))));
  const pages=await pagesFor(doc);
  assert.ok(pages.length>2);
  assert.equal(pageOf(pages,'PODERES'),pageOf(pages,'Poder de teste · Grau 3'));
  assert.equal(pageOf(pages,'CONHECIMENTOS'),pageOf(pages,'Último conteúdo.'));
  assert.ok(pageOf(pages,'Linha de história 0')>=0);
  assert.ok(pageOf(pages,'Linha de história 60')>=0);
  for(let i=0;i<42;i++){
    const titlePage=pageOf(pages,'Habilidade '+i+'\n');
    assert.ok(titlePage>=0);
    assert.equal(titlePage,pageOf(pages,'Efeito de teste '+i+'.'));
  }
  assert.ok(pages.every(p=>pageText(p).split('\n').length>2));
});

test('PDF ajusta título longo e divide células restantes sem coluna vazia',async()=>{
  const facts=element('DIV','print-facts','',[fact('A','Curto'),fact('B','Curto'),fact('C','Curto'),fact('D','Curto'),fact('E','Curto'),fact('F','Informação extensa '.repeat(20))]);
  const short=await sheetPdfDefinition(sheet('Herói curto'));
  const doc=await sheetPdfDefinition(sheet('Nome muito longo de um personagem '.repeat(9),facts));
  assert.ok(doc.content[0].table.body[0][0].columns[0].stack[1].fontSize<short.content[0].table.body[0][0].columns[0].stack[1].fontSize);
  assert.deepEqual(doc.content[1].stack.map(grid=>grid.table.widths.length),[3,2,1]);
  assert.equal(doc.defaultStyle.fontSize,short.defaultStyle.fontSize);
  const pages=await pagesFor(doc);
  assert.ok(pageOf(pages,'Informação extensa')>=0);
});
