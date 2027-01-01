'use strict';
/* Original, read-only viewer for the static, single-texture TRM v2 subset.
   Format reference: https://www.watto.org/specs.html?specs=Viewer_TRM_TRM
   User's installed assets remain in the game directory: never embedded. */
(function(root){
 function parseTRM(buffer){
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<72||buffer.byteLength>16*1024*1024)throw Error('Dimensione TRM non valida');
  const v=new DataView(buffer);
  if(v.getUint8(0)!==84||v.getUint8(1)!==82||v.getUint8(2)!==77||v.getUint8(3)!==2)throw Error('Formato TRM non supportato');
  let off=4;
  const requireBytes=n=>{if(!Number.isSafeInteger(n)||n<0||off+n>v.byteLength)throw Error('TRM troncato');};
  function u32(){requireBytes(4);const x=v.getUint32(off,true);off+=4;return x;}
  function u16(){requireBytes(2);const x=v.getUint16(off,true);off+=2;return x;}
  const align=()=>{off=(off+3)&~3;requireBytes(0);};
  const shaders=u32();
  if(shaders<1||shaders>128)throw Error('Shader TRM non supportati');
  requireBytes(44*shaders);off+=44*shaders;
  const textures=u32();
  if(textures!==1)throw Error('Per ora supportato un solo materiale');
  const textureId=u16();align();
  if(u32()!==0)throw Error('Animazioni TRM non supportate');
  const indexCount=u32(),vertexCount=u32();
  if(!indexCount||indexCount%3||indexCount>3*1024*1024||!vertexCount||vertexCount>65536)throw Error('Mesh TRM non valida');
  requireBytes(indexCount*2);
  const indices=new Uint16Array(indexCount);
  for(let i=0;i<indexCount;i++){const ix=u16();if(ix>=vertexCount)throw Error('Indice mesh fuori intervallo');indices[i]=ix;}
  align();requireBytes(vertexCount*24);
  if(off+vertexCount*24!==buffer.byteLength)throw Error('Formato mesh TRM non riconosciuto');
  const positions=new Float32Array(vertexCount*3),normals=new Float32Array(vertexCount*3),uvs=new Float32Array(vertexCount*2);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<vertexCount;i++,off+=24){
   for(let j=0;j<3;j++){
    const x=v.getFloat32(off+j*4,true);if(!Number.isFinite(x)||Math.abs(x)>1e8)throw Error('Coordinata mesh non valida');
    positions[i*3+j]=x;min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x);
    normals[i*3+j]=(v.getUint8(off+12+j)-128)/127;
   }
   if(v.getUint8(off+15)!==1)throw Error('Materiale mesh non supportato');
   uvs[i*2]=v.getUint8(off+19)/255;uvs[i*2+1]=v.getUint8(off+23)/255;
  }
  if(Math.max(...max.map((x,j)=>x-min[j]))<=0)throw Error('Mesh degenere');
  return {textureId,positions,normals,uvs,indices,min,max,vertexCount,indexCount};
 }
 const api={parseTRM};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.probNestTRM=api;
})(typeof window!=='undefined'?window:globalThis);
