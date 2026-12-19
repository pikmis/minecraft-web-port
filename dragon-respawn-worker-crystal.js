// EndCrystal.java/EndCrystalItem.java tick + EndCrystalModel / ModelPart.Cube,
// pinned Java 26.4. The PNG is 128x64; the model's UV units are 64x32.
// Port sprite upload is *unscaled* into one 256x256 array layer.
const DOWN=[5,4,0,1],UP=[2,3,7,6],WEST=[0,4,7,3],NORTH=[1,0,3,2],EAST=[5,1,2,6],SOUTH=[4,5,6,7];
function box(dim,uv,x,y,z,w,h,d){
  const [u,v]=uv,points=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];
  const faces=[
    [DOWN,u+d,v,u+d+w,v+d],[UP,u+d+w,v+d,u+d+w+w,v],
    [WEST,u,v+d,u+d,v+d+h],[NORTH,u+d,v+d,u+d+w,v+d+h],
    [EAST,u+d+w,v+d,u+d+w+d,v+d+h],[SOUTH,u+d+w+d,v+d,u+d+w+d+w,v+d+h]
  ];
  return faces.flatMap(([idx,u0,v0,u1,v1])=>[0,1,2,0,2,3].map(i=>{
    const p=points[idx[i]];
    return [p[0]*dim,p[1]*dim,p[2]*dim,(i===0||i===3?u1:u0)/128,(i<2?v0:v1)/128];
  }));
}
// Two-times entity scale means 1 model pixel = 2/16 world units.
const BASE=box(1/8,[0,16],-6,0,-6,12,4,12),GLASS=box(1/8,[0,0],-4,-4,-4,8,8,8),CORE=box(1/8,[32,0],-4,-4,-4,8,8,8);
const id=[1,0,0,0,1,0,0,0,1],q=Math.sqrt(3/8),tilt=[.75,-q,.25,q,.5,-q,.25,q,.75];
function mul(a,b){
  const c=Array(9);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)c[3*i+j]=a[3*i]*b[j]+a[3*i+1]*b[3+j]+a[3*i+2]*b[6+j];
  return c;
}
function submitBox(submit,mesh,m,cx,cy,cz,k,slot,light){
  for(const [x,y,z,u,v] of mesh)submit(cx+k*(m[0]*x+m[1]*y+m[2]*z),
    cy+k*(m[3]*x+m[4]*y+m[5]*z),cz+k*(m[6]*x+m[7]*y+m[8]*z),u,v,slot,light);
}
export function crystalBob(age){const f=Math.sin(age*.2)*.5+.5;return .6+(f*f+f)*.4;}
export function drawCrystalBody(t,submit,c,partial){
  const layer=10000+t.data.skins.indexOf("end_crystal/end_crystal");
  // Legacy saves mark generated pillar crystals with 'spike' and omit it on placed crystals.
  const base=c.showBottom??!!c.spike,age=t.time+c.offset+partial,a=age*3*Math.PI/180;
  const cx=c.x,cy=c.y+crystalBob(age),cz=c.z,light=t.entityLight(cx,c.y,cz);
  if(base)submitBox(submit,BASE,id,cx,c.y-1,cz,1,layer,light);
  const cs=Math.cos(a),sn=Math.sin(a),yaw=[cs,0,sn,0,1,0,-sn,0,cs],outer=mul(yaw,tilt),child=mul(tilt,yaw),inner=mul(outer,child);
  submitBox(submit,GLASS,outer,cx,cy,cz,1,layer,light);
  submitBox(submit,GLASS,inner,cx,cy,cz,.875,layer,light);
  submitBox(submit,CORE,mul(inner,child),cx,cy,cz,.875*.765625,layer,light);
}
// Source tests the entity's block (feet, not supporting block) once per tick,
// does nothing outside a dimension with a dragon fight, and never overwrites non-air.
export function tickCrystalFire(t){
  if(!t.end)return;
  for(const c of t.animals.crystals){
    const x=Math.floor(c.x),y=Math.floor(c.y),z=Math.floor(c.z);
    if(t.noise&&!t.noise.hasBlockColumn(x,z))continue;
    const id=t.block(x,y,z);
    if(id!=="minecraft:air"&&id!=="minecraft:cave_air"&&id!=="minecraft:void_air")continue;
    const below=t.block(x,y-1,z);
    t.setBlock(x,y,z,below==="minecraft:soul_sand"||below==="minecraft:soul_soil"?"minecraft:soul_fire":"minecraft:fire",true);
  }
}

