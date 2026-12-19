// Java Edition 26.4: EnderDragonRenderer, entity_cutout_dissolve and independent
// emissive eyes. Only this End fight's dying dragon is tagged.
export const DRAGON_DISSOLVE_SKINS=["enderdragon/dragon","enderdragon/dragon_exploding","enderdragon/dragon_eyes"];
export const DRAGON_DISSOLVE_LAYER=-25,DRAGON_DISSOLVE_EYES_LAYER=-26;
const f=Math.fround;

export function dragonDissolveThreshold(t,m,partial){
  const d=m.dragonDefeat;
  if(!t.end||m.species!=="ender_dragon"||!t.endFight?.dragon||
     m.spawnId!==t.endFight.dragon||d?.phase!=="death"||!(d.ticks>0))return -1;
  partial=Number.isFinite(partial)?Math.min(1,Math.max(0,partial)):0;
  // ARGB.white: remaining (not elapsed) lifetime written as one unsigned byte.
  const deathTime=f(d.ticks+partial);
  return Math.min(255,Math.max(0,Math.floor(f(f(1-f(deathTime/200))*255))));
}

export function resetDragonDissolveEyes(t){t.dragonDissolveEyeUsed=0;}
export function queueDragonDissolveEyes(t,face,order){
  const a=t.dragonDissolveEyeUsed??0,n=a+order.length*10;
  let out=t.dragonDissolveEyeVertices;
  if(!out||out.length<n){
    const next=new Float32Array(Math.max(2048,2**Math.ceil(Math.log2(n))));
    if(out&&a)next.set(out.subarray(0,a));
    out=t.dragonDissolveEyeVertices=next;
  }
  let i=a;
  for(const k of order){
    const at=k*5;for(let j=0;j<5;j++)out[i++]=face[at+j];
    out[i++]=DRAGON_DISSOLVE_EYES_LAYER;
    out[i++]=1;out[i++]=1;out[i++]=1;out[i++]=1;
  }
  t.dragonDissolveEyeUsed=n;
}

export function drawDragonDissolveEyes(t,gl){
  const n=t.dragonDissolveEyeUsed??0;
  if(!n)return 0;
  // This is the existing translucent pass: depth-tested, no depth write.
  // Alpha test and back-face culling are performed by the shared shader's
  // eye-layer branch; the eyes have no lighting overlay or dissolve mask.
  t.dragonDissolveEyeBuffer??=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,t.dragonDissolveEyeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,t.dragonDissolveEyeVertices,gl.STREAM_DRAW,0,n);
  for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
  gl.drawArrays(gl.TRIANGLES,0,n/10);
  return n/10;
}
