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
function render(node) {
  if(node.tagName==='H3') return {text:text(node).toUpperCase(),fontSize:13,bold:true,color:node.parentElement.dataset.topic==='Limitações'?'#ba1829':blue,margin:[0,9,0,4],headlineLevel:1};
  if(has(node,'print-fact') && (has(node.parentElement,'print-attributes')||has(node.parentElement,'pax-strip'))) {
    return {columns:[{text:text(node.firstElementChild),bold:true,color:blue,fontSize:9},{text:text(node.lastElementChild),width:'auto',bold:true,color:blue,alignment:'right',fontSize:10}],columnGap:3,fillColor:'#edf3fa'};
  }
  if(has(node,'print-fact')) return {stack:[{text:text(node.firstElementChild),color:blue,bold:true,fontSize:8},{text:text(node.lastElementChild),fontSize:10}],fillColor:'#edf3fa'};
  if(has(node,'printed-detail')){
    const title=node.firstElementChild;
    const heading=has(title,'entry-title')?text(title.firstElementChild)+'   ·   '+text(title.lastElementChild):text(title);
    const description=node.querySelector('p');
    const power=has(node.parentElement,'power-summary')&&node===node.parentElement.firstElementChild;
    const stack=[{text:heading,color:blue,bold:true,fontSize:power?11:9.5}];
    if(description) stack.push({text:text(description),margin:[0,1,0,0]});
    if(power) return {...table([[{stack,fillColor:'#e8eff9'}]],['*']),headlineLevel:1,margin:[0,7,0,2]};
    if(has(node.parentElement,'attack-cards')) return {stack,fillColor:'#f1f5fb'};
    return {stack,margin:[0,3,0,4],unbreakable:text(node).length<600 && text(node).split('\n').length<20};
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
  const items=children(node).map(render);
  // Mantém seções curtas juntas. Seções extensas podem continuar na folha seguinte.
  if(has(node,'power-summary') || has(node,'print-block')) {
    if(node.dataset.topic==='Consulta rápida') return {stack:items,headlineLevel:4};
    const compact = !['Poderes','História e anotações','Consulta rápida','Ataques e defesas'].includes(node.dataset.topic);
    if(compact && items.length<=7 && text(node).length<1200 && text(node).split("\n").length<18 && !node.querySelector(".print-facts,.applied-list")) return {stack:items,unbreakable:true};
    return {stack:items,headlineLevel:compact ? 2 : 3};
  }
  if(!columns) return items;
  const rows=[];
  while(items.length){
    const row=items.splice(0,columns);
    if(row.length===1) row[0].colSpan=columns;
    while(row.length<columns) row.push({});
    rows.push(row);
  }
  const compact=children(node).every(cell=>text(cell).length<450 && text(cell).split('\n').length<12);
  return table(rows,Array(columns).fill('*'),{dontBreakRows:compact});
}

export async function sheetPdf(sheet) {
  loading ??= script('pdfmake.min.js').then(()=>script('vfs_fonts.js')).catch(error=>{loading=null;throw error});
  await loading;
  const header=sheet.querySelector('.printed-head');
  const title=header.querySelector('h2').textContent;
  const columns=[{width:'*',stack:[{text:'FICHA DE HERÓI',color:'#ffda87',bold:true,fontSize:8},{text:title,fontSize:22,bold:true},{text:header.querySelector('p:last-child').textContent}],color:'white'}];
  for(const img of header.querySelectorAll('img')){
    const width=has(img,'sheet-brand')?86:44;
    columns.push({image:await imageData(img),width,fit:[width,47],alignment:'center'});
  }
  const doc={
    info:{title},pageSize:'A4',pageMargins:[35,32,35,36],
    defaultStyle:{fontSize:9.3,lineHeight:1.12,color:'#182c46'},
    footer:(page,total)=>({text:page+' / '+total,alignment:'right',margin:[0,7,35,0],color:blue,bold:true}),
    content:[table([[{columns,columnGap:8,fillColor:'#102340',margin:6}]],['*']),...children(sheet).filter(n=>n!==header).map(render)],
    pageBreakBefore:(current,following)=>{
      const {headlineLevel,pageNumbers,startPosition}=current;
      if(!headlineLevel || startPosition.verticalRatio<0.01) return false;
      if(headlineLevel===1) return !following.length;
      if(pageNumbers.length===1) return false;
      if(headlineLevel===4) return startPosition.verticalRatio>0.30;
      return startPosition.verticalRatio>(headlineLevel===2 ? 0.58 : 0.88);
    }
  };
  const bytes=await new Promise(resolve=>window.pdfMake.createPdf(doc).getBuffer(resolve));
  const blob=new Blob([bytes],{type:'application/pdf'});
  const end=await blob.slice(-128).text();
  const offset=Number(end.match(/startxref\s+(\d+)\s+%%EOF\s*$/)?.[1]);
  if(blob.size<1024 || await blob.slice(0,5).text()!=='%PDF-' || !offset || await blob.slice(offset,offset+4).text()!=='xref') throw new Error('PDF incompleto');
  return blob;
}
