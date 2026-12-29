// O gerador só é carregado quando o jogador pede uma cópia.
let loading;
function script(file) {
  return new Promise((resolve,reject)=>{
    const node=document.createElement('script');
    node.src='/assets/'+file+new URL(import.meta.url).search;
    node.onload=resolve;
    node.onerror=reject;
    document.head.append(node);
  });
}
async function imageData(img) {
  await img.decode();
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,600/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
}
const blue='#143961';
const children=node=>Array.from(node.children);
const has=(node,name)=>node.classList.contains(name);
const text=node=>node.textContent.replace(/☑/g,'[x]').replace(/□/g,'[ ]');
const table=(body,widths,extra={})=>({
  table:{body,widths,...extra},
  layout:{hLineWidth:()=>1,vLineWidth:()=>1,hLineColor:()=>'white',vLineColor:()=>'white',paddingTop:()=>4,paddingBottom:()=>4}
});
// Liga cada título à primeira unidade de conteúdo que o acompanha.
function pagination(){
  let nextId=0;
  const pairs=new Map();
  const id=node=>node.id??(node.id='flow-'+(++nextId));
  return {
    keepNext(heading,content){
      if(heading&&content) pairs.set(id(heading),id(content));
    },
    breakBefore(current,following){
      const target=pairs.get(current.id);
      return !!target&&current.startPosition.verticalRatio>0.01&&!following.some(node=>node.id===target);
    },
  };
}
const compact=(node,limit=450,lines=12)=>text(node).length<limit&&text(node).split('\n').length<lines;
const together=(...items)=>({stack:items,unbreakable:true});
function render(node,flow) {
  if(node.tagName==='H3') return {text:text(node).toUpperCase(),fontSize:13,bold:true,color:node.parentElement.dataset.topic==='Limitações'?'#ba1829':blue,margin:[0,9,0,4]};
  if(has(node,'print-fact') && (has(node.parentElement,'print-attributes')||has(node.parentElement,'pax-strip'))) {
    return {columns:[{text:text(node.firstElementChild),bold:true,color:blue,fontSize:9},{text:text(node.lastElementChild),width:'auto',bold:true,color:blue,alignment:'right',fontSize:10}],columnGap:3,fillColor:'#edf3fa'};
  }
  if(has(node,'print-fact')){
    const stack=[{text:text(node.firstElementChild),color:blue,bold:true,fontSize:8},{text:text(node.lastElementChild),fontSize:10}];
    if(has(node.parentElement,'print-block')) flow.keepNext(...stack);
    return {stack,fillColor:'#edf3fa'};
  }
  if(has(node,'printed-detail')){
    const title=node.firstElementChild;
    const heading=has(title,'entry-title')?text(title.firstElementChild)+'   ·   '+text(title.lastElementChild):text(title);
    const description=node.querySelector('p');
    const power=has(node.parentElement,'power-summary')&&node===node.parentElement.firstElementChild;
    const stack=[{text:heading,color:blue,bold:true,fontSize:power?11:9.5}];
    if(description) stack.push({text:text(description),margin:[0,1,0,0]});
    if(power) return {...table([[{stack,fillColor:'#e8eff9'}]],['*'],{dontBreakRows:text(node).length<600&&text(node).split('\n').length<16}),margin:[0,7,0,2]};
    if(has(node.parentElement,'attack-cards')) return {stack,fillColor:'#f1f5fb'};
    const short=compact(node);
    if(!short) flow.keepNext(...stack);
    return {stack,margin:[0,3,0,4],unbreakable:short};
  }
  if(has(node,'applied-list')){
    const body=children(node).map(row=>{
      const effect=row.querySelector('p');
      const source={text:text(row.firstElementChild),bold:true,color:blue};
      return effect ? [source,{text:text(effect)}] : [{...source,colSpan:2},{}];
    });
    return {
      table:{body,widths:['32%','68%'],dontBreakRows:true},
      layout:{
        fillColor:()=>'#f4f7fc',
        hLineWidth:i=>i && i<body.length ? 0.6 : 0,
        hLineColor:()=>'#d4dfed',
        vLineWidth:i=>i===0 ? 2.5 : 0,
        vLineColor:()=>'#daa248',
        paddingLeft:()=>5,paddingRight:()=>5,paddingTop:()=>3,paddingBottom:()=>3
      }
    };
  }
  const columns=has(node,'print-facts')||has(node,'print-attributes')?3:
    has(node,'attack-cards')||has(node,'pax-strip')?2:0;
  const source=children(node);
  const items=source.map(child=>render(child,flow));
  // Os blocos longos fluem normalmente. Somente uma unidade curta de abertura
  // é inseparável, pois o pdfmake não garante blocos indivisíveis de várias páginas.
  if(has(node,'power-summary')){
    const units=[];
    for(let i=0;i<items.length;i++){
      const first=source[i].firstElementChild;
      const granted=i>0&&first&&!has(first,'entry-title')&&/ · Grau \d+$/.test(text(first));
      if((i===0||granted)&&source[i+1]&&compact(source[i],600,16)&&compact(source[i+1])&&text(source[i]).length+text(source[i+1]).length<600&&text(source[i]).split('\n').length+text(source[i+1]).split('\n').length<18){
        units.push(together(items[i],items[++i]));
      }else units.push(items[i]);
    }
    return {stack:units};
  }
  if(has(node,'print-block')){
    const first=source[1];
    if(first&&has(first,'power-summary')&&first.firstElementChild&&compact(first.firstElementChild,600,16)){
      // O título PODERES acompanha somente a abertura, não o Poder inteiro.
      const [lead,...rest]=items[1].stack;
      return {stack:[together(items[0],lead),...rest,...items.slice(2)]};
    }
    if(first&&compact(first,600,16)){
      return {stack:[together(items[0],items[1]),...items.slice(2)]};
    }
    flow.keepNext(items[0],items[1]);
    return {stack:items};
  }
  if(!columns) return items;
  // Cada linha ocupa a largura disponível. Itens longos recebem uma linha
  // inteira; sobras de duas células se dividem igualmente, sem coluna vazia.
  const groups=[];
  let pending=[];
  const flush=()=>{
    if(!pending.length) return;
    const row=pending;pending=[];
    const count=row.length;
    const short=row.every(cell=>compact(cell.source));
    const last=groups.at(-1);
    if(last&&last.count===count&&last.short===short) last.rows.push(row.map(cell=>cell.item));
    else groups.push({count,short,rows:[row.map(cell=>cell.item)]});
  };
  for(let i=0;i<items.length;i++){
    const cell=source[i];
    const full=(has(node,'print-facts')&&text(cell).length>120)||(has(node,'attack-cards')&&text(cell).length>320);
    if(full) flush();
    pending.push({source:cell,item:items[i]});
    if(full||pending.length===columns) flush();
  }
  flush();
  const grids=groups.map(group=>table(group.rows,Array(group.count).fill('*'),{dontBreakRows:group.short}));
  return grids.length===1?grids[0]:{stack:grids};
}

export async function sheetPdfDefinition(sheet,resolveImage=imageData) {
  const header=sheet.querySelector('.printed-head');
  const title=header.querySelector('h2').textContent;
  const images=[...header.querySelectorAll('img')];
  const titleWidth=525-30-images.reduce((sum,img)=>sum+(has(img,'sheet-brand')?86:44)+8,0);
  const titleSize=Math.max(16,Math.min(22,Math.floor(titleWidth*2/Math.max(1,title.length*.55))));
  const columns=[{width:'*',stack:[{text:'FICHA DE HERÓI',color:'#ffda87',bold:true,fontSize:8},{text:title,fontSize:titleSize,bold:true},{text:header.querySelector('p:last-child').textContent}],color:'white'}];
  for(const img of images){
    const width=has(img,'sheet-brand')?86:44;
    columns.push({image:await resolveImage(img),width,fit:[width,47],alignment:'center'});
  }
  const flow=pagination();
  const doc={
    info:{title},pageSize:'A4',pageMargins:[35,32,35,36],
    defaultStyle:{fontSize:9.3,lineHeight:1.12,color:'#182c46'},
    footer:(page,total)=>({text:page+' / '+total,alignment:'right',margin:[0,7,35,0],color:blue,bold:true}),
    content:[table([[{columns,columnGap:8,fillColor:'#102340',margin:6}]],['*']),...children(sheet).filter(n=>n!==header).map(node=>render(node,flow))],
    pageBreakBefore:flow.breakBefore
  };
  return doc;
}

export async function sheetPdf(sheet) {
  loading ??= script('pdfmake.min.js').then(()=>script('vfs_fonts.js')).catch(error=>{loading=null;throw error});
  await loading;
  const doc=await sheetPdfDefinition(sheet);
  const bytes=await new Promise(resolve=>window.pdfMake.createPdf(doc).getBuffer(resolve));
  const blob=new Blob([bytes],{type:'application/pdf'});
  const end=await blob.slice(-128).text();
  const offset=Number(end.match(/startxref\s+(\d+)\s+%%EOF\s*$/)?.[1]);
  if(blob.size<1024 || await blob.slice(0,5).text()!=='%PDF-' || !offset || await blob.slice(offset,offset+4).text()!=='xref') throw new Error('PDF incompleto');
  return blob;
}
