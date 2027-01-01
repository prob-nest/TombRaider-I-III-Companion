const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.join(__dirname,'../page');
const fixture=process.argv[2];if(!fixture)throw Error('Pass directory containing the three user-supplied DDS fixtures.');
const names=['TITLE_EU.DDS','TITLE_US(1).DDS','TITLE_US(2).DDS'];
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const wasm=bytes(fs.readFileSync(path.join(root,'bc7.wasm')));
const assets=names.map(n=>bytes(fs.readFileSync(path.join(fixture,n))));
const art={hidden:true,ctx:{putImageData(image){art.rendered=image;}},getContext(){return this.ctx;}};
const hero={dataset:{}},info={textContent:''},requests=[];
const document={getElementById(id){return {'art':art,'hero':hero,'art-status':info}[id]}};
const window={navigator:{language:'it-IT'},droiddeck:{async readGameFile(p){requests.push(p);const m=p.match(/^(\d)\/PIX\/HD\/TITLE_(EU|US)\.DDS$/);if(!m||m[1]==='2'&&m[2]==='EU')throw Error('404');await new Promise(r=>setTimeout(r,5));return assets[Number(m[1])-1];}}};
class ImageData{constructor(data,width,height){this.data=data;this.width=width;this.height=height}}
const ctx={window,document,ImageData,ArrayBuffer,DataView,Uint8Array,Uint8ClampedArray,WebAssembly,fetch:async()=>({ok:true,arrayBuffer:async()=>wasm}),console};
for(const name of ['i18n.js','dds.js'])vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
(async()=>{for(const ch of [1,2,3]){await window.probNestArt.setChapter(ch);assert.equal(hero.dataset.art,'ready');assert.equal(art.rendered.width,1920);assert.equal(art.rendered.height,1080);assert.match(info.textContent,new RegExp(ch+'/PIX/HD/TITLE_'));assert.equal(art.hidden,false);}
assert(requests.includes('2/PIX/HD/TITLE_US.DDS'));
const artBefore=art.rendered,reqBefore=requests.length;window.probNestI18n.setMode('en');assert.match(info.textContent,/Local background:/);assert.equal(art.rendered,artBefore);assert.equal(requests.length,reqBefore);
window.probNestI18n.setMode('it');
await window.probNestArt.setChapter(0);assert.equal(art.hidden,true);
const before=requests.length;await window.probNestArt.setChapter(1);assert.equal(requests.length,before);await window.probNestArt.setChapter(0);assert.equal(hero.dataset.art,'none');console.log('PASS: all DDS fixtures, EU/US fallback, cache, unknown state');})().catch(e=>{console.error(e);process.exit(1)});
