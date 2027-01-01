const assert=require('assert'),{project}=require('../page/render.js');
// Artificial geometry only: verify a long axis on X, Z and diagonal XZ.
for(const a of [0,Math.PI/2,Math.PI/4]){
 const p=[];for(const sign of [-1,1])for(const y of [-.15,.15])for(const t of [-.1,.1])p.push(sign*4*Math.cos(a)-t*Math.sin(a),y,sign*4*Math.sin(a)+t*Math.cos(a));
 const model={positions:new Float32Array(p),normals:new Float32Array(p.length)};
 const {points}=project(model,480,240,'long');
 const x=[],y=[];for(let i=0;i<points.length;i+=3){x.push(points[i]);y.push(points[i+1])}
 const px=(Math.max(...x)-Math.min(...x))*240,py=(Math.max(...y)-Math.min(...y))*120;
 assert(px>py*4);assert(px>380);
}
console.log('PASS: side-on framing for three synthetic longitudinal axes');
// Abstract asymmetric elongated mesh, with a thin orthogonal side and a
// long downward extension. Apply arbitrary 3D rotations incl. top-facing.
function rot(p,a,b,c){
 let [x,y,z]=p;
 [x,y]=[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 [y,z]=[y*Math.cos(b)-z*Math.sin(b),y*Math.sin(b)+z*Math.cos(b)];
 [x,z]=[x*Math.cos(c)+z*Math.sin(c),-x*Math.sin(c)+z*Math.cos(c)];
 return [x,y,z];
}
for(const angles of [[0,0,0],[0,Math.PI/2,0],[.4,1.3,1.6],[Math.PI/2,Math.PI/2,Math.PI/2]]){
 const p=[];
 for(let x=-5;x<=5;x+=.5)for(const y of [-.25,.25])for(const z of [-.15,.15])p.push(...rot([x,y,z],...angles));
 const grip=p.length/3;
 for(const x of [-.5,.5])for(const y of [-2,-1])for(const z of [-.15,.15])p.push(...rot([x,y,z],...angles));
 const {points}=project({positions:new Float32Array(p),normals:new Float32Array(p.length)},480,240,'mp5');
 const xs=[],ys=[];for(let i=0;i<points.length;i+=3){xs.push(points[i]);ys.push(points[i+1]);}
 const px=(Math.max(...xs)-Math.min(...xs))*240,py=(Math.max(...ys)-Math.min(...ys))*120;
 assert(px>380);assert(py>65&&py<130,py);assert(Math.max(...ys.slice(grip))<Math.min(...ys.slice(0,grip)));
}
console.log('PASS: dedicated MP5 profile on four 3D-rotated synthetic meshes, visible vertical extension and upright orientation');
