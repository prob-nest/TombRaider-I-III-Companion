'use strict';
const el=id=>document.getElementById(id);
const dd=window.droiddeck;
const locale=window.probNestI18n,t=locale.t;
let buildStatus=['Verifica versione in corso…'];
function showBuild(){el('build').textContent=t(...buildStatus);}
function setBuild(...args){buildStatus=args;showBuild();}
const files=[
 ['tomb123.exe','614f9578215a213a0950b0cb1533d7d416fb5eb1daac6e6375da0e08c8e2b729'],
 ['1/tomb1.dll','979990f9a2db7474e2b18f204d748cecb5aae2b72cec5ed05e0a2353683a1687'],
 ['2/tomb2.dll','c91e8fe752d765f0ee6b52bf0cc5016c33ee9d850fe001272f17a302c6253d1a'],
 ['3/tomb3.dll','067a18610ea06f28ae63e615d8b0986cf2a87383e2acb61f1faf37a175102e30']
];
const names=['','I','II','III'];
let latest=null,last=0,checked=false,checking=false,link='waiting',view='status';
function valid(v,max){return Number.isInteger(v)&&v>=-1&&v<=max;}
function status(text,cls=''){el('connection').textContent=text;el('connection').className=cls;}
function meter(id,value,max){
 const available=value>=0, ratio=available?value/max:0;
 el(id+'-percent').textContent=available?(ratio*100).toLocaleString(locale.locale,{maximumFractionDigits:1})+'%':'—';
 el(id+'-fill').style.width=(ratio*100)+'%';
 el(id+'-fill').style.backgroundSize=(ratio>0?100/ratio:100)+'% 100%';
 el(id+'-track').setAttribute('data-low',available&&ratio<.25?'yes':'no');
 if(available)el(id+'-track').setAttribute('aria-valuenow',String(value));else el(id+'-track').removeAttribute('aria-valuenow');
}
const weapons={1:{1:'Pistole',2:'Magnum',3:'Uzi',4:'Fucile a pompa'},2:{1:'Pistole',2:'Pistole automatiche',3:'Uzi',4:'Fucile a pompa',5:'M16',6:'Lanciagranate',7:'Fucile subacqueo',8:'Razzo segnalatore'},3:{1:'Pistole',2:'Desert Eagle',3:'Uzi',4:'Fucile a pompa',5:'MP5',6:'Lanciarazzi',7:'Lanciagranate',8:'Fucile subacqueo',9:'Razzo segnalatore'}};
const ammoFields={1:{2:'magnum',3:'uzi',4:'shotgun'},2:{2:'automatic',3:'uzi',4:'shotgun',5:'m16',6:'grenade',7:'harpoon',8:'flares'},3:{2:'desertEagle',3:'uzi',4:'shotgun',5:'mp5',6:'rocket',7:'grenade',8:'harpoon',9:'flares'}};
const gunStates={0:'Riposta',2:'Estrazione',3:'Riponendo',4:'Estratta'};
const blankInv={small:-1,large:-1,flares:-1,automatic:-1,shotgun:-1,uzi:-1,magnum:-1,m16:-1,grenade:-1,desertEagle:-1,mp5:-1,rocket:-1,harpoon:-1,harpoonReserve:-1,harpoonLoaded:-1,weapon:-1,state:-1,request:-1,last:-1};
function inventoryData(m){
 const v=m&&m.inv;if(!v||!valid(v.small,9999)||!valid(v.large,9999)||!valid(v.automatic,1000000)||!valid(v.shotgun,1000000)||!valid(v.uzi,1000000)||!valid(v.magnum,1000000)||!valid(v.m16,1000000)||!valid(v.grenade,1000000)||!valid(v.desertEagle,1000000)||!valid(v.mp5,1000000)||!valid(v.rocket,1000000)||!valid(v.harpoon,1000000)||!valid(v.harpoonReserve,1000000)||!valid(v.harpoonLoaded,4)||!valid(v.weapon,64)||!valid(v.state,64)||!valid(v.request,64)||!valid(v.last,64))return blankInv;
 return {...v,flares:valid(v.flares,9999)?v.flares:-1};
}
function renderInventory(chapter,m){
 const visible=chapter>=1&&chapter<=3;const hasGear=visible;el('inventory').hidden=!visible;el('gear').hidden=!hasGear;
 const inv=visible?inventoryData(m):blankInv;
 const gear=hasGear?inv:blankInv;
 // Each chapter has its own verified weapon IDs.
 const labels=weapons[chapter]||{};
 el('small').textContent=inv.small<0?'—':String(inv.small);
 el('large').textContent=inv.large<0?'—':String(inv.large);
 el('weapon').textContent=t(labels[gear.weapon]||(gear.weapon<0?'—':'Non identificata'));
 if(window.probNestItems)window.probNestItems.set(chapter,gear.weapon);
 // Never reuse another weapon's count.
 const ammoField=(ammoFields[chapter]||{})[gear.weapon];
 const ammo=ammoField?gear[ammoField]:-1;
 const isHarpoon=ammoField==='harpoon',isFlare=ammoField==='flares';
 // A flare uses state 0 after ignition; it is not a holstered gun.
 el('gun-state').textContent=t(isFlare?({0:'In uso',2:'Accensione'}[gear.state]||'—'):(gunStates[gear.state]||(gear.state<0?'—':'Stato non identificato')));
 const clipValid=isHarpoon&&gear.harpoonLoaded>=0&&gear.harpoonReserve>=0&&gear.harpoonLoaded+gear.harpoonReserve===gear.harpoon;
 el('ammo-label').textContent=t(isFlare?'Disponibili':isHarpoon?(clipValid?'Munizioni di riserva':'Munizioni totali'):'Munizioni');
 el('ammo').textContent=gear.weapon===1?'∞':clipValid?String(gear.harpoonReserve):ammo>=0?String(ammo):'—';
 el('harpoon-clip').hidden=!isHarpoon;
 el('clip-count').textContent=clipValid?String(gear.harpoonLoaded)+' / 4':'—';
 for(let i=1;i<=4;i++)el('clip-'+i).setAttribute('data-loaded',clipValid?(i<=gear.harpoonLoaded?'yes':'no'):'unknown');
}
const blankStats={kills:-1,pickups:-1,pickupsTotal:-1,secrets:-1,secretsTotal:-1,seconds:-1};
function statsData(m){
 const v=m&&m.stats;if(!v)return blankStats;
 const out={...blankStats};
 for(const k of Object.keys(out)){if(valid(v[k],k==='seconds'?71582788:1000000))out[k]=v[k];}
 if(out.pickupsTotal>=0&&out.pickups>out.pickupsTotal)out.pickupsTotal=-1;
 if(out.secretsTotal>=0&&out.secrets>out.secretsTotal)out.secretsTotal=-1;
 return out;
}
function statCount(id,value,total){
 const known=value>=0,hasTotal=known&&total>=0&&value<=total;
 el(id).textContent=known?String(value)+(hasTotal?' / '+total:''):'—';
 el(id+'-track').hidden=!hasTotal||total===0;
 el(id+'-fill').style.width=hasTotal&&total>0?(100*value/total)+'%':'0%';
}
function timeText(seconds){
 if(seconds<0)return '—';
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
}
function renderStats(chapter,m){
 const supported=chapter===1;
 if(!supported)view='status';
 const data=supported?statsData(m):blankStats;
 const open=supported&&view==='stats';
 el('view-tabs').hidden=!supported;
 el('tab-status').setAttribute('aria-pressed',String(!open));
 el('tab-stats').setAttribute('aria-pressed',String(open));
 el('vitals').hidden=open;
 el('stats-panel').hidden=!open;
 if(open)el('inventory').hidden=true;
 statCount('stat-pickups',data.pickups,data.pickupsTotal);
 statCount('stat-secrets',data.secrets,data.secretsTotal);
 el('stat-kills').textContent=data.kills<0?'—':String(data.kills);
 el('stat-time').textContent=timeText(data.seconds);
}
function render(){
 const fresh=last>0&&Date.now()-last<2000&&latest!==null;
 const chapter=checked&&fresh?latest.chapter:0;
 const scene=chapter?latest.scene:0;
 const playing=scene===2;
 const playChapter=playing?chapter:0;
 document.body.dataset.chapter=String(chapter);
 document.body.dataset.scene=playing?'playing':scene===1?'menu':'waiting';
 if(window.probNestArt)window.probNestArt.setChapter(chapter);
 el('title').textContent=chapter?'Tomb Raider '+names[chapter]:'Tomb Raider I–III';
 el('chapter').textContent=t(chapter?'AUTOMATICO':'—');
 meter('health',playing?latest.health:-1,1000);meter('air',playing?latest.air:-1,1800);
 renderInventory(playChapter,playing?latest:null);
 renderStats(playChapter,playing?latest:null);
 if(!playing){el('vitals').hidden=true;el('inventory').hidden=true;el('stats-panel').hidden=true;el('view-tabs').hidden=true;}
 el('welcome').hidden=playing;
 el('welcome-message').textContent=t(!checked?(checking?'Controllo dei file di gioco…':'Versione non verificata: apri Diagnostica.') :
  !fresh?'Attendo il gioco…':scene===1?'Entra in gioco per visualizzare il companion':'Rilevamento della partita in corso…');
 el('hint').textContent=playing&&(latest.health<0||latest.air<0)?t('Alcuni valori non sono disponibili.'):'';
 if(fresh&&checked)status('● Live','ok');else if(link==='port_busy')status(t('Porta occupata'),'err');else status(t(link==='connected'?'Collegato · attendo dati':'Attendo il gioco…'));
 el('values').textContent=fresh?t('PID {0} · pacchetto {1} · ID {2} · puntatori {3} · scena {4} / flag {5} / modo {6} / livello {7} · salute {8} · ossigeno {9} · inventario {10} · statistiche {11}',latest.pid,latest.seq,latest.id,latest.ptr.join('/'),latest.scene,latest.sceneFlag,latest.sceneMode,latest.sceneLevel,latest.health,latest.air,JSON.stringify(inventoryData(latest)),JSON.stringify(statsData(latest))):t('In attesa di dati.');
}
function receive(text){let m;try{m=JSON.parse(text);}catch(e){return;}
 if(m.type!=='hud'||!Number.isInteger(m.pid)||!Number.isInteger(m.seq)||!Number.isInteger(m.chapter)||m.chapter<0||m.chapter>3||!valid(m.health,1000)||!valid(m.air,1800)||!Number.isInteger(m.id)||m.id<0||m.id>3||!Array.isArray(m.ptr)||m.ptr.length!==4||!m.ptr.every(v=>Number.isInteger(v)&&v>=0&&v<=3))return;
 if(m.chapter!==0&&(m.id!==m.chapter||!m.ptr.every(v=>v===m.chapter)))return;
 if(!Number.isInteger(m.scene)||m.scene<0||m.scene>2||!valid(m.sceneFlag,65535)||!valid(m.sceneMode,65535)||!valid(m.sceneLevel,65535))return;
 if((m.chapter===0&&m.scene!==0)||(m.scene===1&&(m.sceneFlag!==1||m.sceneMode!==0))||(m.scene===2&&(m.sceneFlag!==0||![1,2].includes(m.sceneMode))))return;
 latest=m;last=Date.now();render();
}
async function verify(){
 if(checking)return;checking=true;checked=false;el('retry').disabled=true;render();
 let mismatch=null;
 try{
  for(const [path,expected] of files){
   setBuild('Verifica SHA-256: {0}',path);
   const data=await dd.readGameFile(path);
   const hash=Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
   if(hash!==expected){mismatch=path;throw new Error('Build diversa');}
  }
  checked=true;setBuild('Build Steam verificata (4/4 file).');
 }catch(e){if(mismatch)setBuild('Build diversa: {0}',mismatch);else setBuild('Verifica fallita: {0}',String(e.message||e));}
 finally{checking=false;el('retry').disabled=false;render();}
}
locale.apply();
locale.onChange(()=>{showBuild();render();});
el('language').addEventListener('click',()=>locale.cycle());
el('tab-status').addEventListener('click',()=>{view='status';render()});
el('tab-stats').addEventListener('click',()=>{view='stats';render()});
if(dd&&dd.info&&dd.info.appId!=null){
 dd.onStatus(s=>{link=s;if(s!=='connected'){last=0;latest=null;}render();});
 dd.onMessage(receive);el('retry').addEventListener('click',verify);setInterval(render,500);verify();
}else{setBuild('Bridge DroidDeck non disponibile.');el('retry').disabled=true;render();}
