'use strict';
/* DDS BC7 texturing from DroidDeck's read-only game file bridge.
   No asset content is shipped with this package. */
(function(){
 let decoderPromise, generation=0, selected=-1;
 const cached=new Map(), inflight=new Map();
 const locale=window.probNestI18n,t=locale.t;
 let artStatus=['Sfondo: in attesa del capitolo.'];
 function showStatus(){const [label,...args]=artStatus;document.getElementById('art-status').textContent=t(label,...(label==='Sfondo non disponibile: {0}'?args.map(v=>t(v)):args));}
 function status(...args){artStatus=args;showStatus();}
 locale.onChange(showStatus);
 function decodeDDS(buffer){
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<148)throw Error('DDS non valido');
  const v=new DataView(buffer);
  if(v.getUint32(0,true)!==0x20534444||v.getUint32(4,true)!==124||v.getUint32(84,true)!==0x30315844)throw Error('Header DDS non supportato');
  const w=v.getUint32(16,true),h=v.getUint32(12,true),format=v.getUint32(128,true);
  if(format!==98&&format!==99)throw Error('Formato DDS non BC7');
  if(!w||!h||w>2048||h>2048||w%4||h%4||buffer.byteLength<148+w*h)throw Error('Dimensione DDS non supportata');
  if(!decoderPromise)decoderPromise=fetch('bc7.wasm').then(r=>{if(!r.ok)throw Error('Decoder non trovato');return r.arrayBuffer()}).then(b=>WebAssembly.instantiate(b));
  return decoderPromise.then(({instance:{exports:e}})=>{
   new Uint8Array(e.memory.buffer,e.input_ptr(),w*h).set(new Uint8Array(buffer,148,w*h));
   if(e.decode(w,h)!==1)throw Error('Decodifica DDS fallita');
   const rgba=new Uint8ClampedArray(w*h*4);rgba.set(new Uint8Array(e.memory.buffer,e.output_ptr(),rgba.length));
   return new ImageData(rgba,w,h);
  });
 }
 async function load(chapter){
  if(cached.has(chapter))return cached.get(chapter);
  if(inflight.has(chapter))return inflight.get(chapter);
  const promise=(async()=>{
   let reason;
   for(const name of ['TITLE_EU.DDS','TITLE_US.DDS','title_eu.dds','title_us.dds']){
    const path=chapter+'/PIX/HD/'+name;
    try{
     const buffer=await window.droiddeck.readGameFile(path);
     const image=await decodeDDS(buffer);
     const result={image,path};cached.set(chapter,result);return result;
    }catch(e){reason=e;}
   }
   throw reason||Error('Sfondo non trovato');
  })();
  inflight.set(chapter,promise);
  try{return await promise;}finally{inflight.delete(chapter);}
 }
 async function setChapter(chapter){
  if(chapter===selected)return;
  selected=chapter;const current=++generation;
  const canvas=document.getElementById('art'),info=document.getElementById('art-status'),hero=document.getElementById('hero');
  hero.dataset.art='none';canvas.hidden=true;
  if(!chapter){status('Sfondo: in attesa del capitolo.');return;}
  status('Caricamento sfondo originale…');
  try{
   const {image,path}=await load(chapter);
   if(current!==generation)return;
   canvas.width=image.width;canvas.height=image.height;
   const ctx=canvas.getContext('2d',{alpha:false});
   if(!ctx)throw Error('Canvas non disponibile');
   ctx.putImageData(image,0,0);canvas.hidden=false;hero.dataset.art='ready';
   status('Sfondo locale: {0}',path);
  }catch(e){if(current===generation){status('Sfondo non disponibile: {0}',String(e.message||e));hero.dataset.art='none';}}
 }
 window.probNestDDS={decodeDDS};window.probNestArt={setChapter};
})();
