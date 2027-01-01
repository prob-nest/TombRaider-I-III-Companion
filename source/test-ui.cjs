const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(require('path').join(__dirname,'../page/probe.js'),'utf8');
const hashes=[...code.matchAll(/'([0-9a-f]{64})'/g)].map(m=>m[1]);assert.equal(hashes.length,4);
function setup(bad=false,language="it-IT",storage={}){
 let clock=100, message, status, tick, count=0;
 const nodes={};const node=()=>({textContent:'',style:{},attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},addEventListener(k,v){this.events[k]=v}});
 const el=id=>nodes[id]??(nodes[id]=node());const body={dataset:{}};
 const labels=['Salute','Ossigeno','Diagnostica','Piccolo','Grande','Statistiche','Nemici eliminati'].map(label=>({...node(),getAttribute:()=>label}));
 const documentElement={lang:''};
 const dd={info:{appId:2478970},onMessage(fn){message=fn},onStatus(fn){status=fn;fn('waiting')},async readGameFile(){return new ArrayBuffer(16)}};
 const ctx={document:{getElementById:el,body,documentElement,querySelectorAll:s=>s==='[data-i18n]'?labels:[]},window:{navigator:{language},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},droiddeck:dd,crypto:{subtle:{async digest(){return Buffer.from(bad?'00'.repeat(32):hashes[count++],'hex')}}}},Date:{now:()=>clock},setInterval(fn){tick=fn},console};
 vm.runInNewContext(fs.readFileSync(require("path").join(__dirname,"../page/i18n.js"),"utf8"),ctx);
 vm.runInNewContext(code,ctx);
 return {el,body,labels,documentElement,locale:ctx.window.probNestI18n,message:m=>message(JSON.stringify(m)),status,advance(n){clock+=n;tick()},settle:()=>new Promise(r=>setImmediate(r))};
}
(async()=>{
 const s=setup();await s.settle();
 assert.match(s.el('build').textContent,/4\/4/);
 const msg=(chapter,health,air)=>({type:'hud',seq:1,pid:5,chapter,health,air,id:chapter,ptr:Array(4).fill(chapter),scene:chapter?2:0,sceneFlag:chapter?0:-1,sceneMode:chapter?1:-1,sceneLevel:chapter?1:-1});
 s.status('connected');
 assert.equal(s.body.dataset.scene,'waiting');assert.equal(s.el('vitals').hidden,true);
 for(let i=1;i<=3;i++){s.message(msg(i,817,900));assert.equal(s.body.dataset.chapter,String(i));assert.equal(s.el('health-percent').textContent,'81,7%');assert.equal(s.el('air-percent').textContent,'50%');}
 const inv={small:2,large:3,automatic:209,shotgun:8,uzi:-1,magnum:-1,m16:-1,grenade:-1,desertEagle:-1,mp5:-1,rocket:-1,harpoon:-1,harpoonReserve:-1,harpoonLoaded:-1,weapon:2,state:4,request:2,last:2};
 const sendInv=(data)=>s.message({...msg(2,1000,1800),inv:{...inv,...data}});
 sendInv({});assert.equal(s.el('inventory').hidden,false);assert.equal(s.el('small').textContent,'2');assert.equal(s.el('large').textContent,'3');assert.equal(s.el('weapon').textContent,'Pistole automatiche');assert.equal(s.el('ammo').textContent,'209');
 sendInv({weapon:4,state:3,shotgun:5});assert.equal(s.el('weapon').textContent,'Fucile a pompa');assert.equal(s.el('ammo').textContent,'5');
 sendInv({weapon:4,shotgun:0,small:0,large:0});assert.equal(s.el('ammo').textContent,'0');assert.equal(s.el('small').textContent,'0');assert.equal(s.el('large').textContent,'0');
 sendInv({weapon:4,shotgun:-1});assert.equal(s.el('ammo').textContent,'—');
 sendInv({weapon:1,state:0});assert.equal(s.el('ammo').textContent,'∞');assert.equal(s.el('gun-state').textContent,'Riposta');
 for(const [weapon,field,count,label] of [[3,'uzi',3896,'Uzi'],[5,'m16',4631,'M16'],[6,'grenade',4970,'Lanciagranate'],[7,'harpoon',4940,'Fucile subacqueo']]){
 sendInv({weapon,[field]:count});assert.equal(s.el('weapon').textContent,label);assert.equal(s.el('ammo').textContent,String(count));
 sendInv({weapon,[field]:0});assert.equal(s.el('ammo').textContent,'0');
 sendInv({weapon,[field]:-1});assert.equal(s.el('ammo').textContent,'—');
 }
 assert.equal(s.el('ammo-label').textContent,'Munizioni totali');
 for(const [loaded,reserve] of [[4,4932],[3,4932],[2,4932],[1,4932],[4,4928],[3,4928],[0,0]]){
  sendInv({weapon:7,harpoon:loaded+reserve,harpoonReserve:reserve,harpoonLoaded:loaded});
  assert.equal(s.el('ammo-label').textContent,'Munizioni di riserva');assert.equal(s.el('ammo').textContent,String(reserve));assert.equal(s.el('clip-count').textContent,loaded+' / 4');
  assert.equal(s.el('harpoon-clip').hidden,false);
  for(let i=1;i<=4;i++)assert.equal(s.el('clip-'+i).attrs['data-loaded'],i<=loaded?'yes':'no');
 }
 sendInv({weapon:7,harpoon:4936,harpoonReserve:4932,harpoonLoaded:3});assert.equal(s.el('ammo-label').textContent,'Munizioni totali');assert.equal(s.el('ammo').textContent,'4936');assert.equal(s.el('clip-count').textContent,'—');
 sendInv({weapon:1});assert.equal(s.el('harpoon-clip').hidden,true);
 s.message(msg(2,1000,1800));assert.equal(s.el('ammo').textContent,'—');
 s.message({...msg(1,1000,1800),inv:{...inv,small:23,large:24,weapon:3,uzi:2440}});assert.equal(s.el('inventory').hidden,false);assert.equal(s.el('gear').hidden,false);assert.equal(s.el('small').textContent,'23');assert.equal(s.el('large').textContent,'24');assert.equal(s.el('weapon').textContent,'Uzi');assert.equal(s.el('ammo').textContent,'2440');
 s.message({...msg(1,1000,1800),inv:{...inv,weapon:4,uzi:2440,shotgun:70}});assert.equal(s.el('weapon').textContent,'Fucile a pompa');assert.equal(s.el('ammo').textContent,'70');
 s.message({...msg(1,1000,1800),inv:{...inv,weapon:2,magnum:446}});assert.equal(s.el('weapon').textContent,'Magnum');assert.equal(s.el('ammo').textContent,'446');
 s.message({...msg(1,1000,1800),inv:{...inv,weapon:2,magnum:0}});assert.equal(s.el('ammo').textContent,'0');
 s.message({...msg(1,1000,1800),inv:{...inv,weapon:4,shotgun:0}});assert.equal(s.el('ammo').textContent,'0');
 s.message({...msg(1,1000,1800),inv:{...inv,weapon:4,shotgun:-1}});assert.equal(s.el('ammo').textContent,'—');
 s.message({...msg(3,1000,1800),inv:{...inv,small:0,large:1,weapon:1,state:4,automatic:-1,shotgun:-1}});assert.equal(s.el('inventory').hidden,false);assert.equal(s.el('gear').hidden,false);assert.equal(s.el('small').textContent,'0');assert.equal(s.el('large').textContent,'1');assert.equal(s.el('weapon').textContent,'Pistole');assert.equal(s.el('ammo').textContent,'∞');
 s.message({...msg(3,1000,1800),inv:{...inv,weapon:10,state:1}});assert.equal(s.el('weapon').textContent,'Non identificata');assert.equal(s.el('gun-state').textContent,'Stato non identificato');assert.equal(s.el('ammo').textContent,'—');
 const sendTR3=data=>s.message({...msg(3,1000,1800),inv:{...inv,...data}});
 for(const [weapon,field,count,label] of [[2,'desertEagle',925,'Desert Eagle'],[3,'uzi',686,'Uzi'],[4,'shotgun',139,'Fucile a pompa'],[5,'mp5',767,'MP5'],[6,'rocket',984,'Lanciarazzi'],[7,'grenade',979,'Lanciagranate'],[8,'harpoon',992,'Fucile subacqueo']]){
  sendTR3({weapon,[field]:count});assert.equal(s.el('weapon').textContent,label);assert.equal(s.el('ammo').textContent,String(count));
  assert.equal(s.el('harpoon-clip').hidden,weapon!==8);
  sendTR3({weapon,[field]:0});assert.equal(s.el('ammo').textContent,'0');
  sendTR3({weapon,[field]:-1});assert.equal(s.el('ammo').textContent,'—');
 }
 for(const [loaded,reserve] of [[4,996],[2,996],[1,996],[4,992],[3,992],[4,988],[0,0]]){
  sendTR3({weapon:8,harpoon:loaded+reserve,harpoonLoaded:loaded,harpoonReserve:reserve});
  assert.equal(s.el('ammo-label').textContent,'Munizioni di riserva');assert.equal(s.el('ammo').textContent,String(reserve));assert.equal(s.el('clip-count').textContent,loaded+' / 4');
  for(let i=1;i<=4;i++)assert.equal(s.el('clip-'+i).attrs['data-loaded'],i<=loaded?'yes':'no');
 }
 sendTR3({weapon:8,harpoon:1000,harpoonLoaded:2,harpoonReserve:996});assert.equal(s.el('clip-count').textContent,'—');assert.equal(s.el('ammo').textContent,'1000');
 sendTR3({weapon:7,grenade:979,harpoon:1000,harpoonLoaded:4,harpoonReserve:996});assert.equal(s.el('harpoon-clip').hidden,true);assert.equal(s.el('ammo').textContent,'979');
 sendInv({weapon:7,harpoon:4936,harpoonLoaded:4,harpoonReserve:4932});assert.equal(s.el('harpoon-clip').hidden,false);assert.equal(s.el('ammo').textContent,'4932');
 for(const [chapter,id,initial,after] of [[2,8,20,19],[3,9,50,49]]){
  const show=(extra)=>s.message({...msg(chapter,1000,1800),inv:{...inv,...extra}});
  show({weapon:id,state:2,flares:initial,harpoon:4,harpoonLoaded:4,harpoonReserve:0});
  assert.equal(s.el('weapon').textContent,'Razzo segnalatore');
  assert.equal(s.el('ammo-label').textContent,'Disponibili');assert.equal(s.el('ammo').textContent,String(initial));
  assert.equal(s.el('gun-state').textContent,'Accensione');assert.equal(s.el('harpoon-clip').hidden,true);
  show({weapon:id,state:0,flares:after});assert.equal(s.el('ammo').textContent,String(after));assert.equal(s.el('gun-state').textContent,'In uso');
  show({weapon:id,state:0,flares:0});assert.equal(s.el('ammo').textContent,'0');
  show({weapon:id,state:0,flares:10000});assert.equal(s.el('ammo').textContent,'—');assert.equal(s.el('small').textContent,'2');
  show({weapon:1,state:4,flares:after});assert.equal(s.el('ammo-label').textContent,'Munizioni');assert.equal(s.el('ammo').textContent,'∞');
 }
 s.message({...msg(1,1000,1800),inv:{...inv,weapon:8,flares:10}});
 assert.equal(s.el('weapon').textContent,'Non identificata');assert.equal(s.el('ammo').textContent,'—');

 s.message({...msg(1,1000,1800),stats:{kills:6,pickups:16,pickupsTotal:-1,secrets:1,secretsTotal:-1,seconds:1753}});
 s.el('tab-stats').events.click();assert.equal(s.el('stats-panel').hidden,false);assert.equal(s.el('vitals').hidden,true);assert.equal(s.el('inventory').hidden,true);assert.equal(s.el('stat-pickups').textContent,'16');assert.equal(s.el('stat-pickups-track').hidden,true);assert.equal(s.el('stat-secrets').textContent,'1');assert.equal(s.el('stat-kills').textContent,'6');assert.equal(s.el('stat-time').textContent,'00:29:13');
 s.message({...msg(1,1000,1800),stats:{kills:5,pickups:9,pickupsTotal:31,secrets:0,secretsTotal:3,seconds:61}});assert.equal(s.el('stat-pickups').textContent,'9 / 31');assert.equal(s.el('stat-secrets').textContent,'0 / 3');assert.equal(s.el('stat-pickups-track').hidden,false);assert.equal(s.el('stat-time').textContent,'00:01:01');
 s.message({...msg(3,1000,1800),stats:{kills:5,pickups:9,pickupsTotal:31,secrets:0,secretsTotal:3,seconds:61}});assert.equal(s.el('stats-panel').hidden,true);assert.equal(s.el('stat-kills').textContent,'—');assert.equal(s.el('vitals').hidden,false);
 // The source may have retained old values: UI must discard them when in menu.
 for(let chapter=1;chapter<=3;chapter++){
  s.message({...msg(chapter,731,900),scene:1,sceneFlag:1,sceneMode:0,sceneLevel:chapter===1?24:63,inv:{...inv},stats:{kills:3}});
  assert.equal(s.body.dataset.chapter,String(chapter));assert.equal(s.body.dataset.scene,'menu');
  assert.equal(s.el('welcome').hidden,false);assert.match(s.el('welcome-message').textContent,/Entra in gioco/);
  for(const id of ['vitals','inventory','view-tabs','stats-panel'])assert.equal(s.el(id).hidden,true);
  assert.equal(s.el('health-percent').textContent,'—');assert.equal(s.el('ammo').textContent,'—');
  s.message({...msg(chapter,1000,1800),scene:0,sceneFlag:0,sceneMode:0});
  assert.equal(s.body.dataset.scene,'waiting');assert.equal(s.el('vitals').hidden,true);
  s.message({...msg(chapter,900,1800),inv:{...inv}});
  assert.equal(s.body.dataset.scene,'playing');assert.equal(s.el('welcome').hidden,true);
  assert.equal(s.el('vitals').hidden,false);assert.equal(s.el('health-percent').textContent,'90%');
 }
 s.message(msg(0,-1,-1));assert.equal(s.el('health-percent').textContent,'—');assert.equal(s.el('air-percent').textContent,'—');
 assert.equal(s.body.dataset.scene,'waiting');assert.equal(s.el('vitals').hidden,true);
 s.message(msg(2,0,1800));assert.equal(s.el('health-percent').textContent,'0%');assert.equal(s.el('air-percent').textContent,'100%');
 s.message(msg(1,1000,-1));assert.equal(s.el('air-percent').textContent,'—');
 s.message({...msg(3,700,400),ptr:[3,3,2,3]});assert.equal(s.body.dataset.chapter,'1');
 s.advance(2200);assert.equal(s.el('health-percent').textContent,'—');assert.equal(s.body.dataset.scene,'waiting');
 s.message(msg(3,700,400));s.status('waiting');assert.equal(s.el('air-percent').textContent,'—');assert.equal(s.el('inventory').hidden,true);
 const t=setup(true);await t.settle();t.message(msg(1,1000,1800));assert.equal(t.el('health-percent').textContent,'—');assert.match(t.el('build').textContent,/Build diversa/);
 // Localized static and dynamic elements, instant switch, persistence.
 const store={}, english=setup(false,'en-GB',store);await english.settle();
 assert.equal(english.locale.mode,'auto');assert.equal(english.documentElement.lang,'en');
 assert.equal(english.labels[0].textContent,'Health');assert.equal(english.labels[1].textContent,'Oxygen');assert.equal(english.labels[2].textContent,'Diagnostics');
 assert.equal(english.el('language').textContent,'AUTO · EN');
 english.message({...msg(3,817,900),inv:{...inv,weapon:5,mp5:993}});
 assert.equal(english.el('health-percent').textContent,'81.7%');assert.equal(english.el('weapon').textContent,'MP5');assert.equal(english.el('ammo-label').textContent,'Ammo');assert.equal(english.el('gun-state').textContent,'Drawn');
 english.el('language').events.click();assert.equal(english.locale.mode,'it');assert.equal(english.el('health-percent').textContent,'81,7%');assert.equal(english.el('ammo').textContent,'993');assert.equal(english.el('gun-state').textContent,'Estratta');
 assert.equal(english.labels[0].textContent,'Salute');assert.match(english.el('build').textContent,/verificata/);
 const restored=setup(false,'en-US',store);await restored.settle();assert.equal(restored.locale.mode,'it');
 restored.el('language').events.click();assert.equal(restored.locale.mode,'en');
 restored.message({...msg(3,900,1800),scene:1,sceneFlag:1,sceneMode:0});
 assert.match(restored.el('welcome-message').textContent,/Start playing/);assert(restored.el('vitals').hidden);
 restored.el('language').events.click();assert.equal(restored.locale.mode,'auto');assert.equal(Object.keys(store).length,0);
 const unsupported=setup(false,'fr-FR');await unsupported.settle();assert.equal(unsupported.locale.locale,'en-US');
 const italian=setup(false,'it-IT');await italian.settle();italian.el('language').events.click();assert.equal(italian.locale.mode,'en');
 console.log('PASS: auto Italian/English, unsupported language fallback, instant language change, menu text, persistence and reset');
 console.log('PASS: flares TR II/III, ignition and count, menu/partita for all three chapters, stale values hidden, transitions, stats tab, clock, unknown totals, all medkits, all TR I/II/III weapons and both harpoon clips, ammo switching, zero/unknown counts, auto chapter, both meters, unknown chapter, invalid readings, stale and disconnected data, build mismatch');
})().catch(e=>{console.error(e);process.exit(1)});
