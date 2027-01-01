'use strict';
/* Original local model viewer. Never download or store the game's assets.
   Each slot is reset immediately when the requested item changes. */
(function(){
 const mapping={
  1:{1:'GUN',2:'MAGNUM',3:'UZI',4:'SHOTGUN'},
  2:{1:'GUN',2:'MAGNUM',3:'UZI',4:'SHOTGUN',5:'M16',6:'ROCKET',7:'HARPOON',8:'FLARE'},
  3:{1:'GUN',2:'MAGNUM',3:'UZI',4:'SHOTGUN',5:'M16',6:'ROCKET',7:'GRENADE',8:'HARPOON',9:'FLARE'}
 };
 const slots={weapon:{},small:{},large:{}},cache=new Map();
 const el=id=>document.getElementById(id);
 const locale=window.probNestI18n,t=locale.t;
 function updateStatus(){
  el('asset-status').textContent=t('Modelli locali: {0}',Object.entries(slots).map(([id,s])=>t(id)+' '+(s.error?t('non disponibile ({0})',t(s.error)):(s.status||'—'))).join(' · '));
 }
 async function readFirst(paths){
  let reason;
  for(const path of paths){try{return await window.droiddeck.readGameFile(path)}catch(e){reason=e}}
  throw reason||Error('File non disponibile');
 }
 function load(chapter,name,kind){
  const key=chapter+'/'+name;
  if(cache.has(key))return cache.get(key);
  const promise=(async()=>{
   const variants=name==='FLARE'?['ITEM','BOX_OPTION']:name==='MEDI'?['ITEM','OPTION']:['OPTION'];
   let failure;
   for(const variant of variants){
    try{
     const base=chapter+'/ITEM/'+(variant==='BOX_OPTION'?'FLAREBOX_OPTION':name+'_'+variant);
     const model=window.probNestTRM.parseTRM(await readFirst([base+'.TRM',base.toLowerCase()+'.trm']));
     const id=String(model.textureId);
     const tex=await readFirst([chapter+'/TEX/'+id+'.DDS',chapter+'/TEX/HD/'+id+'.DDS',chapter+'/TEX/'+id+'.dds',chapter+'/tex/'+id+'.dds',chapter+'/TEX/HD/'+id+'.dds']);
     const decoded=await window.probNestDDS.decodeDDS(tex);
     return {canvas:window.probNestModelRenderer.render(model,decoded,variant==='BOX_OPTION'?'weapon':kind),variant};
    }catch(e){failure=e;}
   }
   throw failure||Error('Modello non disponibile');
  })();
  // Cache both success and failure for this page session; no retry storm.
  cache.set(key,promise);
  return promise;
 }
 async function show(id,chapter,name,kind){
  const slot=slots[id],key=chapter&&name?chapter+'/'+name:'';
  if(slot.key===key)return;
  slot.key=key;
  const generation=slot.generation=(slot.generation||0)+1;
  const canvas=el(id+'-icon'),visual=id==='weapon'?canvas.parentElement:el(id+'-visual');
  canvas.hidden=true;visual.dataset.model='none';if(id==='weapon')el('gear').dataset.model='none';
  slot.status=key?'…':'—';slot.error=null;updateStatus();
  if(!key)return;
  try{
   const result=await load(chapter,name,kind),rendered=result.canvas;
   if(slot.generation!==generation)return;
   canvas.width=rendered.width;canvas.height=rendered.height;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas non disponibile');
   ctx.drawImage(rendered,0,0);canvas.hidden=false;visual.dataset.model='ready';if(id==='weapon')el('gear').dataset.model='ready';
   slot.status='OK · '+result.variant+(id==='small'&&result.variant==='OPTION'?' (fallback)':'');
  }catch(e){
   if(slot.generation!==generation)return;
   slot.error=String(e.message||e);
  }
  updateStatus();
 }
 function set(chapter,weapon){
  const known=Object.prototype.hasOwnProperty.call(mapping,chapter);
  const name=known?mapping[chapter][weapon]:null;
  show('weapon',known?chapter:0,name,chapter===3&&weapon===5?'mp5':['SHOTGUN','M16','ROCKET','GRENADE','FLARE'].includes(name)?'long':weapon===1||weapon===2&&chapter!==3||weapon===3?'pistols':'weapon');
  show('small',known?chapter:0,'MEDI','med');
  show('large',known?chapter:0,'BIGMEDI','med-front');
 }
 locale.onChange(updateStatus);
 window.probNestItems={set};
})();
