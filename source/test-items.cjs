const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const fixture=process.argv[2];if(!fixture)throw Error('Pass directory with the four user-supplied TRM and DDS pairs.');
const root=path.join(__dirname,'../page'),array=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const wasm=array(fs.readFileSync(path.join(root,'bc7.wasm'))),nodes={},requests=[];
function canvas(){return {hidden:true,dataset:{},parentElement:{dataset:{}},getContext(){return {putImageData:r=>{this.pixels=r},drawImage:r=>{this.pixels=r.pixels}}}}}
const document={createElement:()=>canvas(),getElementById(id){if(id==='language')return null;return nodes[id]??(nodes[id]=canvas())}};
const window={navigator:{language:'it-IT'},droiddeck:{async readGameFile(p){
 requests.push(p);await new Promise(r=>setTimeout(r,3));
 if(!/^2\/(ITEM|TEX\/HD)\//.test(p))throw Error('404');
 const file=path.join(fixture,p.split('/').pop());if(!fs.existsSync(file))throw Error('404');
 return array(fs.readFileSync(file));
}}};
const ctx={window,document,ArrayBuffer,DataView,Uint8Array,Uint8ClampedArray,Uint16Array,Float32Array,WebAssembly,ImageData:class{constructor(data,width,height){Object.assign(this,{data,width,height})}},fetch:async()=>({ok:true,arrayBuffer:async()=>wasm}),console};
for(const name of ['i18n.js','dds.js','trm.js','render.js','items.js'])vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
const kinds=[],renderer=window.probNestModelRenderer.render;
window.probNestModelRenderer.render=(m,img,kind)=>{kinds.push(kind);return renderer(m,img,kind);};
const el=document.getElementById,settle=()=>new Promise(r=>setTimeout(r,350));
(async()=>{
 window.probNestItems.set(2,1); await settle();
 for(const id of ['weapon','small','large']){const c=el(id+'-icon');assert(!c.hidden,id);assert(c.pixels.data.some((v,i)=>i%4===3&&v>15));}
 assert.equal(el('gear').dataset.model,'ready');
 assert(kinds.includes('med-front'));assert(kinds.includes('med'));
 const med=el('large-icon').pixels;
 const green=(r)=>{let n=0;for(let i=0;i<r.data.length;i+=4)if(r.data[i+3]>16&&r.data[i+1]>r.data[i]*1.3&&r.data[i+1]>r.data[i+2]*1.25)n++;return n;};
 assert(green(med)>200,'front-facing medikit should expose the green emblem');
 const countBeforeLanguage=requests.length;
 window.probNestI18n.setMode('en');assert.match(el('asset-status').textContent,/Local models: weapon OK/);
 assert.equal(requests.length,countBeforeLanguage);assert.equal(el('large-icon').pixels,med);
 window.probNestI18n.setMode('it');
 assert(requests.includes('2/ITEM/MEDI_ITEM.TRM'));assert.match(el('asset-status').textContent,/piccolo OK · OPTION \(fallback\)/);
 const before=requests.length;for(let i=0;i<20;i++)window.probNestItems.set(2,1);
 await settle();assert.equal(requests.length,before);
 const pistols=el('weapon-icon').pixels;
 window.probNestItems.set(2,7);assert(el('weapon-icon').hidden);
 await settle();assert(!el('weapon-icon').hidden);assert.notEqual(el('weapon-icon').pixels,pistols);
 const harpoon=el('weapon-icon').pixels;
 window.probNestItems.set(2,1);window.probNestItems.set(2,7);await settle();
 assert.equal(el('weapon-icon').pixels,harpoon);
 window.probNestItems.set(2,5);window.probNestItems.set(0,-1);
 await settle();for(const id of ['weapon','small','large'])assert(el(id+'-icon').hidden);
 window.probNestItems.set(3,3);await settle();
 assert(el('weapon-icon').hidden);assert.match(el('asset-status').textContent,/non disponibile/);
 window.probNestItems.set(2,1);await settle();assert.equal(el('weapon-icon').pixels,pistols);
 window.probNestItems.set(2,8);await settle();
 assert(requests.includes('2/ITEM/FLARE_ITEM.TRM'));
 assert(requests.includes('2/ITEM/FLAREBOX_OPTION.TRM'));
 assert(el('weapon-icon').hidden);
 window.probNestItems.set(3,9);await settle();
 assert(requests.includes('3/ITEM/FLARE_ITEM.TRM'));
 assert(requests.includes('3/ITEM/FLAREBOX_OPTION.TRM'));
 assert(el('weapon-icon').hidden);
 window.probNestItems.set(2,1);await settle();assert.equal(el('weapon-icon').pixels,pistols);

 console.log('PASS: actual four models through local bridge, HD texture fallback, cache, weapon/chapter switch, missing file fallback, stale load ignored');
})().catch(e=>{console.error(e);process.exit(1)});
