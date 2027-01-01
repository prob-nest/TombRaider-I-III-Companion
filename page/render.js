'use strict';
/* Draw a model directly from the user's local game files; no model data
   is stored in this source or in the distributable companion. */
(function(root){
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const n=Math.hypot(...a);if(n<1e-8)throw Error('Orientamento non valido');return a.map(v=>v/n);};
 // MP5's intrinsic axes differ from the other long weapons. Use its
 // full 3D geometry, not a fixed world-up axis, to find the broad side.
 function sideFrame(model){
  const pos=model.positions, n=pos.length/3, center=[0,0,0];
  for(let i=0;i<pos.length;i+=3)for(let j=0;j<3;j++)center[j]+=pos[i+j]/n;
  const cov=Array.from({length:3},()=>[0,0,0]);
  for(let i=0;i<pos.length;i+=3){
   const q=center.map((v,j)=>pos[i+j]-v);
   for(let j=0;j<3;j++)for(let k=0;k<3;k++)cov[j][k]+=q[j]*q[k]/n;
  }
  const mul=v=>cov.map(row=>dot(row,v));
  function eigen(exclude){
   const reject=v=>exclude?v.map((x,j)=>x-dot(v,exclude)*exclude[j]):v;
   let best=null,energy=-1;
   for(const axis of [[1,0,0],[0,1,0],[0,0,1]]){
    let v=reject(axis);if(Math.hypot(...v)<1e-8)continue;v=unit(v);
    for(let i=0;i<24;i++){const w=reject(mul(v));if(Math.hypot(...w)<1e-8)break;v=unit(w);}
    const e=dot(v,mul(v));if(e>energy){energy=e;best=v;}
   }
   if(!best)throw Error('Orientamento non valido');
   return best;
  }
  let right=eigen(), up=eigen(right);
  const dominant=right.map(Math.abs).indexOf(Math.max(...right.map(Math.abs)));
  if(right[dominant]<0)right=right.map(v=>-v);
  // The magazine and grip project farther away from the receiver than
  // the top of the receiver. Keep this asymmetric extension down.
  const heights=[];
  for(let i=0;i<pos.length;i+=3)heights.push(dot(pos.subarray(i,i+3),up));
  heights.sort((a,b)=>a-b);
  const median=heights[Math.floor(heights.length/2)];
  if(heights[heights.length-1]-median>median-heights[0])up=up.map(v=>-v);
  return {right,up,eye:unit(cross(right,up))};
 }
 function project(model,width,height,kind){
  const med=kind==='med'||kind==='med-front';
  const lateral=kind==='long';
  // Most rifle models use a different local forward axis from the harpoon.
  // Choose the widest horizontal axis by the mesh bounds; slightly elevated
  // viewing angle preserves the profile without looking down the barrel.
  let longEye=[1,-.16,.11];
  if(lateral){
   // Find the widest horizontal projection. This also handles models whose
   // local longitudinal axis is diagonal rather than X- or Z-aligned.
   let best=-1,yaw=0;
   for(let j=0;j<20;j++){
    const t=j*Math.PI/20,rx=Math.cos(t),rz=Math.sin(t);
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<model.positions.length;i+=3){const q=model.positions[i]*rx+model.positions[i+2]*rz;lo=Math.min(lo,q);hi=Math.max(hi,q);}
    if(hi-lo>best){best=hi-lo;yaw=t;}
   }
   yaw+=.10;
   longEye=[Math.sin(yaw),-.15,-Math.cos(yaw)];
  }
  let eye,right,up;
  if(kind==='mp5')({eye,right,up}=sideFrame(model));
  else{
   eye=unit(lateral?longEye:kind==='med-front'?[0,0,1]:med?[0,-1,.42]:kind==='pistols'?[.85,-.35,.55]:[1,-.28,.18]);
   right=unit(cross(kind==='med-front'?[0,-1,0]:med?[0,0,1]:[0,-1,0],eye));up=unit(cross(eye,right));
  }
  const points=new Float32Array(model.positions.length),lighting=new Float32Array(model.normals.length);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<points.length;i+=3){
   const p=model.positions.subarray(i,i+3),n=model.normals.subarray(i,i+3);
   const coords=[dot(p,right),dot(p,up),-dot(p,eye)];
   points.set(coords,i);
   lighting.set([dot(n,right),dot(n,up),dot(n,eye)],i);
   for(let j=0;j<3;j++){min[j]=Math.min(min[j],coords[j]);max[j]=Math.max(max[j],coords[j]);}
  }
  const span=max.map((x,j)=>Math.max(1e-7,x-min[j])),mid=max.map((x,j)=>(x+min[j])*.5);
  const scale=Math.min(width/span[0],height/span[1])*.86;
  for(let i=0;i<points.length;i+=3){
   points[i]=(points[i]-mid[0])*scale*2/width;
   points[i+1]=(points[i+1]-mid[1])*scale*2/height;
   points[i+2]=(points[i+2]-mid[2])*1.8/span[2];
  }
  return {points,lighting};
 }
 // Small icons are rendered once and cached in memory. A software z-buffer
 // avoids WebGL context pressure and works in plain Android Canvas/WebViews.
 function rasterize(model,image,kind='weapon'){
  const med=kind==='med'||kind==='med-front';
  const width=med?240:480,height=med?200:240;
  if(!image||!image.width||!image.height||image.data.length!==image.width*image.height*4)throw Error('Texture non valida');
  if(model.indexCount>300000)throw Error('Modello inventario troppo grande');
  const {points,lighting}=project(model,width,height,kind);
  for(let i=0;i<points.length;i+=3){
   points[i]=(points[i]+1)*width*.5;points[i+1]=(1-points[i+1])*height*.5;
  }
  const shade=new Float32Array(model.vertexCount);
  const light=unit([-.4,.65,.75]);
  for(let i=0;i<shade.length;i++){
   const n=lighting.subarray(i*3,i*3+3),l=Math.hypot(...n);
   shade[i]=.69+.38*Math.max(0,l>0?dot(n,light)/l:0);
  }
  const rgba=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height);depth.fill(Infinity);
  const tex=image.data,tw=image.width,th=image.height,uv=model.uvs,indices=model.indices;
  const edge=(ax,ay,bx,by,x,y)=>(bx-ax)*(y-ay)-(by-ay)*(x-ax);
  for(let j=0;j<indices.length;j+=3){
   const ia=indices[j],ib=indices[j+1],ic=indices[j+2],a=ia*3,b=ib*3,c=ic*3;
   const ax=points[a],ay=points[a+1],az=points[a+2],bx=points[b],by=points[b+1],bz=points[b+2],cx=points[c],cy=points[c+1],cz=points[c+2];
   const area=edge(ax,ay,bx,by,cx,cy);
   if(Math.abs(area)<1e-5)continue;
   const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)));
   const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const px=x+.5,py=y+.5,w0=edge(bx,by,cx,cy,px,py)/area,w1=edge(cx,cy,ax,ay,px,py)/area,w2=1-w0-w1;
    if(w0<0||w1<0||w2<0)continue;
    const z=az*w0+bz*w1+cz*w2,at=y*width+x;
    if(z>=depth[at])continue;
    const u=Math.max(0,Math.min(tw-1,(uv[ia*2]*w0+uv[ib*2]*w1+uv[ic*2]*w2)*(tw-1)));
    const v=Math.max(0,Math.min(th-1,(uv[ia*2+1]*w0+uv[ib*2+1]*w1+uv[ic*2+1]*w2)*(th-1)));
    const tx=Math.floor(u),ty=Math.floor(v),fx=u-tx,fy=v-ty;
    const t00=(ty*tw+tx)*4,t10=t00+(tx<tw-1?4:0),t01=t00+(ty<th-1?tw*4:0),t11=t01+(tx<tw-1?4:0);
    const sample=k=>(tex[t00+k]*(1-fx)+tex[t10+k]*fx)*(1-fy)+(tex[t01+k]*(1-fx)+tex[t11+k]*fx)*fy;
    const alpha=sample(3);
    if(alpha<16)continue;
    depth[at]=z;
    const i=at*4,l=shade[ia]*w0+shade[ib]*w1+shade[ic]*w2;
    rgba[i]=sample(0)*l;rgba[i+1]=sample(1)*l;rgba[i+2]=sample(2)*l;rgba[i+3]=alpha;
   }
  }
  let opaque=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>15)opaque++;
  if(opaque<width*height*.005)throw Error('Modello non visibile');
  return {data:rgba,width,height,opaque};
 }
 function render(model,image,kind){
  const r=rasterize(model,image,kind),result=document.createElement('canvas');
  result.width=r.width;result.height=r.height;
  const ctx=result.getContext('2d');if(!ctx)throw Error('Canvas non disponibile');
  ctx.putImageData(new ImageData(r.data,r.width,r.height),0,0);
  return result;
 }
 const api={render,project,rasterize};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.probNestModelRenderer=api;
})(typeof window!=='undefined'?window:globalThis);
