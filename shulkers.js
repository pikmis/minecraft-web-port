export const isShulker=id=>id==="minecraft:shulker_box"||!!id?.endsWith("_shulker_box");
export function makeShulker(id,cell,hit,components){
  const direction=hit.before.map((v,k)=>v-hit.cell[k]);
  const slots=Array(27).fill(null);
  for(const [i,s] of (components?.["minecraft:container"]??[]).slice(0,27).entries())
    if(s&&!isShulker(s.id))slots[i]=structuredClone(s);
  return {shulker:id,cell,direction,slots};
}
export function canOpenShulker(t,box){
  const pos=box.cell.map((v,k)=>v+box.direction[k]);
  const id=t.block(...pos);
  if(!t.supportCube(id))return true;
  const axis=box.direction.findIndex(v=>v!==0);
  return !t.boxes(...pos,id).some(b=>box.direction[axis]>0?b[axis]<.5:b[axis+3]>.5);
}
export function shulkerDrop(t,box){
  const filled=box.slots.some(Boolean);
  if(t.creative&&!filled)return;
  const [x,y,z]=box.cell;
  t.drops.push({id:box.shulker,x:x+.5,y:y+.25,z:z+.5,age:0,dx:0,dz:0,dy:.2,bob:0,
    components:filled?{"minecraft:container":box.slots}:undefined});
}
export function shulkerBox(t,box){
  const bounds=[0,0,0,1,1,1];
  if(box&&t.openChest?.includes(box)){
    const i=box.direction.findIndex(v=>v!==0);
    bounds[i+(box.direction[i]>0?3:0)]+=box.direction[i]*.5;
  }
  return [bounds];
}
// ShulkerModel lid and base. The entity texture occupies 64x64 in a 256x256 layer.
export function drawShulker(t,points,box,open,light,axes){
  const layer=10000+t.data.shulkers[box.shulker];
  const [x,y,z]=box.cell,[dx,dy,dz]=box.direction;
  const orient=(a,b,c)=>dy?[a,b*dy,c*dy]:dx?[b*dx,-a*dx,c]:[a,-c*dz,b*dz];
  for(const [bottom,height,start,angle] of [[0,8,28,0],[4+8*open,12,0,open*Math.PI*1.5]]){
    const cos=Math.cos(angle),sin=Math.sin(angle);
    for(const [side,[a,b,c]] of Object.entries(axes)){
      const u0={west:0,north:16,east:32,south:48,up:16,down:32}[side];
      const [nx,ny]=orient(a,b,c);
      const shade=ny>0?1:ny<0?.5:nx?.6:.8;
      for(const i of [0,1,2,2,1,3]){
        const u=i&1,v=i>>1;
        const X=b?u-.5:a*.5+c*(u-.5);
        const Y=(bottom+height*(b?Number(b>0):1-v))/16-.5;
        const Z=b?(v-.5)*b:c*.5-a*(u-.5);
        const [A,B,C]=orient(X*cos-Z*sin,Y,Z*cos+X*sin);
        points.push(x+.5+A*.9995,y+.5+B*.9995,z+.5+C*.9995,
          (u0+16*(b?u:1-u))/256,(start+(b?16*v:16+height*v))/256,layer,1,1,1,light-.5*shade);
      }
    }
  }
}
