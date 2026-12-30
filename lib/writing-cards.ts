export type CardTheme='paper'|'ink'|'acid';
export type CardInput={title:string;body:string;category:string;domain:string;selected:boolean};
export type CardLayout={input:CardInput;titleRows:string[];titleSize:number;bodyTop:number;pages:string[][];lineHeight:number;fontSize:number;height:number};
export const CARD_WIDTH=1080,CARD_HEIGHT=1350;
/** Original dip-pen W signature. One vector master for the site and all export themes. */
export const WRITES_MONOGRAM_PATHS=[
 'M4 20C12 12 20 15 23 27L30 51L43 23L49 49L69 8L78 3L76 16L53 63C51 67 47 67 45 62L41 42L27 65C25 70 21 69 19 63L11 33C10 27 8 23 4 20Z',
 'M15 75C34 69 56 69 76 62L75 66C57 73 36 77 15 78Z',
] as const;
function drawWritesMonogram(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,ink:string){
 ctx.save();ctx.translate(x,y);ctx.scale(size/80,size/80);ctx.fillStyle=ink;
 for(const path of WRITES_MONOGRAM_PATHS)ctx.fill(new Path2D(path));
 ctx.restore();
}
const PALETTES:Record<CardTheme,{bg:string;ink:string;accent:string;accentInk:string;rule:string}> = {
 paper:{bg:'#fff4df',ink:'#1c1816',accent:'#d92543',accentInk:'#fff4df',rule:'#25201d'},
 ink:{bg:'#171a20',ink:'#f9f0dc',accent:'#fb5970',accentInk:'#15171b',rule:'#74717a'},
 acid:{bg:'#ccf641',ink:'#171a20',accent:'#171a20',accentInk:'#ccf641',rule:'#171a20'},
};
export const cardFonts={
 title:"'Space Grotesk','Noto Serif Devanagari','Nirmala UI','Arial',sans-serif",
 body:"'Fraunces','Noto Serif Devanagari','Nirmala UI','Georgia',serif",
 mono:"'DM Mono','Arial',monospace",
};
export function sourceLines(text:string):string[]{return text.replace(/\r\n?/g,'\n').split('\n');}
export function selectLineRange(text:string,first:number,last:number):string{
 const lines=sourceLines(text),a=Math.max(1,Math.min(lines.length,Math.floor(first)||1)),b=Math.max(a,Math.min(lines.length,Math.floor(last)||a));
 return lines.slice(a-1,b).join('\n').trim();
}
function graphemes(text:string):string[]{
 if(typeof Intl.Segmenter==='function')return Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment);
 return Array.from(text);
}
/** Preserve source newlines, wrap only when necessary, and never discard long words. */
export function wrapCardText(text:string,measure:(s:string)=>number,width:number):string[]{
 const rows:string[]=[];
 for(const line of sourceLines(text)){
  if(!line.trim()){rows.push('');continue;}
  let row='';
  const words=line.trim().split(/\s+/u);
  for(const word of words){
   const joined=row?row+' '+word:word;
   if(measure(joined)<=width){row=joined;continue;}
   if(row){rows.push(row);row='';}
   if(measure(word)<=width){row=word;continue;}
   for(const char of graphemes(word)){
    if(row&&measure(row+char)>width){rows.push(row);row='';}
    row+=char;
   }
  }
  if(row)rows.push(row);
 }
 return rows.length?rows:[''];
}
export function paginateRows(rows:string[],capacity:number):string[][]{
 const size=Math.max(1,Math.floor(capacity)),pages:string[][]=[];
 for(let i=0;i<rows.length;i+=size)pages.push(rows.slice(i,i+size));
 return pages.length?pages:[['']];
}
export function layoutCard(ctx:CanvasRenderingContext2D,input:CardInput,singleImage=false):CardLayout{
 let titleSize=65,titleRows:string[]=[];
 for(;;){
  ctx.font='700 '+titleSize+'px '+cardFonts.title;
  titleRows=wrapCardText(input.title,s=>ctx.measureText(s).width,910);
  if(titleRows.length<=3||titleSize<=30)break;
  titleSize-=5;
 }
 const bodyTop=205+titleRows.length*(titleSize+10)+53;
 const fontSize=43,lineHeight=62;
 ctx.font='500 '+fontSize+'px '+cardFonts.body;
 const rows=wrapCardText(input.body,s=>ctx.measureText(s).width,910);
 const needed=bodyTop+rows.length*lineHeight+160;
 const height=singleImage?Math.min(7200,Math.max(CARD_HEIGHT,needed)):CARD_HEIGHT;
 const capacity=Math.max(1,Math.floor((height-160-bodyTop)/lineHeight));
 return {input,titleRows,titleSize,bodyTop,fontSize,lineHeight,height,pages:paginateRows(rows,capacity)};
}
function drawText(ctx:CanvasRenderingContext2D,text:string,x:number,y:number){
 const rtl=/^[\s\p{P}]*[\u0600-\u06ff\u0750-\u077f]/u.test(text);
 ctx.direction=rtl?'rtl':'ltr';ctx.textAlign=rtl?'right':'left';ctx.fillText(text,rtl?CARD_WIDTH-x:x,y);
 ctx.direction='ltr';ctx.textAlign='left';
}
export function drawCard(canvas:HTMLCanvasElement,layout:CardLayout,theme:CardTheme,page:number){
 canvas.width=CARD_WIDTH;canvas.height=layout.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image creation is not supported in this browser.');
 const p=PALETTES[theme],{input,titleSize,titleRows,bodyTop,fontSize,lineHeight,pages,height}=layout;
 ctx.fillStyle=p.bg;ctx.fillRect(0,0,CARD_WIDTH,height);
 // Pen-stroke signature, editorial wordmark and website credit.
 ctx.fillStyle=p.accent;ctx.fillRect(0,0,23,height);
 drawWritesMonogram(ctx,78,61,87,p.accent);
 ctx.textBaseline='top';ctx.fillStyle=p.ink;
 ctx.font='500 17px '+cardFonts.mono;ctx.fillText('w h e n',182,63);
 ctx.font='700 44px '+cardFonts.title;ctx.fillText('vansh',182,84);
 const writesX=182+ctx.measureText('vansh').width-2;
 ctx.font='italic 600 44px '+cardFonts.body;ctx.fillText('writes',writesX,84);
 const dotX=writesX+ctx.measureText('writes').width;
 ctx.fillStyle=p.accent;ctx.fillText('.',dotX,84);
 ctx.fillStyle=p.ink;ctx.font='400 18px '+cardFonts.mono;ctx.fillText(input.domain,182,133);
 ctx.fillStyle=p.rule;ctx.fillRect(78,178,924,3);
 ctx.fillStyle=p.ink;ctx.font='700 '+titleSize+'px '+cardFonts.title;titleRows.forEach((row,i)=>drawText(ctx,row,82,208+i*(titleSize+10)));
 ctx.fillStyle=p.accent;ctx.fillRect(82,bodyTop-27,72,7);
 ctx.font='500 '+fontSize+'px '+cardFonts.body;ctx.fillStyle=p.ink;
 (pages[page]||[]).forEach((row,i)=>drawText(ctx,row,82,bodyTop+i*lineHeight));
 ctx.fillStyle=p.rule;ctx.fillRect(78,height-136,924,2);
 drawWritesMonogram(ctx,82,height-118,30,p.accent);
 ctx.fillStyle=p.ink;ctx.font='700 24px '+cardFonts.title;ctx.fillText('VANSH BHATI',121,height-115);
 ctx.font='400 20px '+cardFonts.mono;ctx.fillText(input.domain,82,height-75);
 ctx.textAlign='right';ctx.font='500 17px '+cardFonts.mono;
 ctx.fillText(input.selected?'SELECTED LINES':input.category.toUpperCase(),998,height-111);
 if(pages.length>1)ctx.fillText((page+1)+' / '+pages.length,998,height-75);
 ctx.textAlign='left';
}
export function canvasBlob(canvas:HTMLCanvasElement,format:'png'|'jpg'):Promise<Blob>{
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Unable to create the image. Please try again.')),format==='png'?'image/png':'image/jpeg',.94));
}
export function shareFilename(title:string,page:number,format:'png'|'jpg',multiple=false){
 const name=title.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,72)||'writing';
 return 'whenvanshwrites-'+name+(multiple?'-'+String(page+1).padStart(2,'0'):'')+'.'+format;
}
const CRC_TABLE=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(data:Uint8Array){let crc=0xffffffff;for(const b of data)crc=CRC_TABLE[(crc^b)&255]^(crc>>>8);return(crc^0xffffffff)>>>0;}
/** Minimal standard ZIP (store method), no dependency and no server upload. */
export async function zipImages(entries:{name:string;blob:Blob}[]):Promise<Blob>{
 const parts:BlobPart[]=[],central:BlobPart[]=[];let offset=0,centralSize=0;
 for(const e of entries){
  const bytes=new Uint8Array(await e.blob.arrayBuffer()),name=new TextEncoder().encode(e.name),crc=crc32(bytes);
  const local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint32(14,crc,true);lv.setUint32(18,bytes.length,true);lv.setUint32(22,bytes.length,true);lv.setUint16(26,name.length,true);local.set(name,30);
  const entry=new Uint8Array(46+name.length),ev=new DataView(entry.buffer);
  ev.setUint32(0,0x02014b50,true);ev.setUint16(4,20,true);ev.setUint16(6,20,true);ev.setUint16(8,0x0800,true);ev.setUint32(16,crc,true);ev.setUint32(20,bytes.length,true);ev.setUint32(24,bytes.length,true);ev.setUint16(28,name.length,true);ev.setUint32(42,offset,true);entry.set(name,46);
  parts.push(local.buffer,bytes.buffer as ArrayBuffer);central.push(entry.buffer);centralSize+=entry.length;offset+=local.length+bytes.length;
 }
 const end=new Uint8Array(22),view=new DataView(end.buffer);view.setUint32(0,0x06054b50,true);view.setUint16(8,entries.length,true);view.setUint16(10,entries.length,true);view.setUint32(12,centralSize,true);view.setUint32(16,offset,true);
 return new Blob([...parts,...central,end.buffer],{type:'application/zip'});
}
