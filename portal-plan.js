export const OW = 'minecraft:overworld';
export const NE = 'minecraft:the_nether';
export const EN = 'minecraft:the_end';
export const PAD = Object.freeze({NE: 16, OW: 128});
export const PLAYER = Object.freeze({width: Math.fround(.6), height: Math.fround(1.8)});
export const PLAYER_COOLDOWN = 10;
const EPS = Math.fround(1e-5);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const blockPoint = p => point(p) && p.every(Number.isSafeInteger);
const otherAxis = a => a === 'x' ? 'z' : 'x';
const directionOf = a => a === 'x' ? 0 : 2;
const rightOf = a => a === 'x' ? -1 : 1;
const offset = (p, dir, d) => p.map((c, i) => c + (i === dir ? d : 0));
const portal = s => s === 'portal:x' || s === 'portal:z';
const shapeEmpty = s => s === 'air' || s === 'fire' || s === 'soul_fire' || portal(s);
const framed = s => s === 'obsidian'; // exact 26.4 NETHER_PORTAL_FRAME tag
export function portalDestination(dimension) { return dimension === OW ? NE : dimension === NE ? OW : null; }
export function withinBorder(p, b) { return p[0] >= b.minX && p[0] < b.maxX && p[2] >= b.minZ && p[2] < b.maxZ; }
export function approximateExit(from, destination, pos, border) {
  if (portalDestination(from) !== destination || !point(pos)) throw new TypeError('unsupported portal dimension or coordinate');
  const scale = destination === NE ? 1/8 : 8;
  return [Math.floor(clamp(pos[0] * scale, border.minX, border.maxX - EPS)),
    Math.floor(pos[1]), Math.floor(clamp(pos[2] * scale, border.minZ, border.maxZ - EPS))].map(x => x || 0);
}
export function geometryBounds(r) {
  const d = directionOf(r.axis);
  const a = r.min;
  return {x1:a[0], y1:a[1], z1:a[2], x2:a[0]+(d===0?r.w-1:0), y2:a[1]+r.h-1, z2:a[2]+(d===2?r.w-1:0)};
}
function read(g, p) { return g.read(...p); }
function aboveFrameEdge(g, p, a, sign) {
  const d = directionOf(a);
  for (let i=0; i<=21; i++) {
    const now = offset(p,d,sign*i);
    const st = read(g,now);
    if (!shapeEmpty(st)) return framed(st) ? i : 0;
    if (!framed(read(g,offset(now,1,-1)))) break;
  }
  return 0;
}
function anyFrame(g, p, axis) {
  const d=directionOf(axis), right=rightOf(axis);
  let lower = p;
  const minScanY = Math.max(g.minY, p[1]-21);
  while (lower[1] > minScanY && shapeEmpty(read(g,offset(lower,1,-1)))) lower=offset(lower,1,-1);
  const edge = aboveFrameEdge(g, lower, axis, -right)-1;
  if (edge < 0) return null;
  const side = offset(lower,d,-right*edge);
  const w = aboveFrameEdge(g,side,axis,right);
  if (w < 2 || w > 21) return null;
  let h=0, count=0, axisCount=0;
  outer: for (; h<21; h++) {
    const row=offset(side,1,h);
    if (!framed(read(g,offset(row,d,-right))) || !framed(read(g,offset(row,d,right*w)))) break;
    for (let i=0;i<w;i++) {
      const st=read(g,offset(row,d,right*i));
      if (!shapeEmpty(st)) break outer;
      if (portal(st)) {count++; if (st==='portal:'+axis) axisCount++;}
    }
  }
  if (h < 3 || h > 21 || p[1] >= side[1]+h) return null;
  const ceiling = offset(side,1,h);
  for (let i=0;i<w;i++) if (!framed(read(g,offset(ceiling,d,right*i)))) return null;
  const min = right < 0 ? offset(side,d,-w+1) : side;
  const bounds = geometryBounds({axis,min,w,h});
  if (p[0] < bounds.x1 || p[0] > bounds.x2 || p[1] < bounds.y1 || p[1] > bounds.y2 || p[2] < bounds.z1 || p[2] > bounds.z2) return null;
  return {axis,min,w,h,count,axisCount};
}
// Normalized to minimum coordinates for a complete rectangular frame.
// Native PortalShape counts all portal cells; proof additionally requires
// uniform axis so BlockUtil rectangle matches this entire frame.
export function findFrame(g, p, preferred, mode='active') {
  if (!blockPoint(p) || (preferred !== 'x' && preferred !== 'z') || !['active','empty'].includes(mode)) throw new TypeError('bad frame request');
  for (const axis of mode === 'empty' ? [preferred,otherAxis(preferred)] : [preferred]) {
    const frame=anyFrame(g,p,axis);
    if (frame && (mode==='empty' ? frame.count === 0 : frame.axisCount === frame.w*frame.h)) return frame;
  }
  return null;
}
export function frameBlocks(r, active = true) {
  const out=[], d=directionOf(r.axis);
  for (let y=-1;y<=r.h;y++) for (let u=-1;u<=r.w;u++) {
    const corner=(y===-1||y===r.h)&&(u===-1||u===r.w);
    if (corner) continue;
    const p=offset(offset(r.min,d,u),1,y);
    const st=y===-1||y===r.h||u===-1||u===r.w ? 'obsidian' : active ? 'portal:'+r.axis : 'air';
    out.push([p,st]);
  }
  return out;
}
export function choosePortal(g, approximate, orderedPOIs, to, border) {
  const range = to===NE ? PAD.NE : PAD.OW;
  let chosen=null;
  for (const p of orderedPOIs) {
    if (!blockPoint(p) || !withinBorder(p,border) || Math.abs(p[0]-approximate[0])>range || Math.abs(p[2]-approximate[2])>range) continue;
    const st=read(g,p);
    if (!portal(st)) continue; // stale POI
    const f=findFrame(g,p,st.at(-1));
    if (!f) continue; // reject stale/incomplete frames, even if a stale native POI were reported
    const dsq=p.reduce((n,x,i)=>n+(x-approximate[i])**2,0);
    if (!chosen || dsq<chosen.dsq || dsq===chosen.dsq && p[1]<chosen.p[1]) chosen={p:[...p],frame:f,dsq};
  }
  return chosen;
}
export function relativePortalPosition(rect, at, dims=PLAYER, living=true) {
  const d=directionOf(rect.axis), f=2-d;
  const width=rect.w-dims.width, height=rect.h-dims.height;
  return [
    width>0 ? clamp((at[d]-(rect.min[d]+dims.width/2))/width, 0, 1) : .5,
    height>0 ? clamp((at[1]-rect.min[1])/height, 0, 1) : 0,
    living ? 0 : at[f]-(rect.min[f]+.5)
  ];
}
export function exitBottomCenter(source, target, at, dims=PLAYER, living=true) {
  const [u,v,w]=relativePortalPosition(source,at,dims,living), d=directionOf(target.axis);
  const delta=[0, (target.h-dims.height)*v, 0];
  delta[d]=dims.width/2+(target.w-dims.width)*u;
  delta[2-d]=.5+w;
  return delta.map((n,i)=>target.min[i]+n);
}

// Placement follows PortalForcer.createPortal (26.4).
const add=(p,v,n=1)=>p.map((c,i)=>c+v[i]*n);
const squared=(p,q)=>p.reduce((s,c,i)=>s+(c-q[i])**2,0);
const X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
const directions=[X,Z,[-1,0,0],[0,0,-1]];
const borderEpsilon=Math.fround(1e-5);
export function* spiral(origin,radius){
  if(!Number.isInteger(radius)||radius<0||radius>16)throw new TypeError('invalid radius');
  // Same East/South legs as original BlockPos.spiralAround.
  let p=add(origin,Z), leg=-1, size=0, step=0;
  while(true){
    p=add(p,directions[(leg+4)%4]);
    if(step>=size){
      if(leg>=4*radius)return;
      leg++;step=0;size=Math.floor(leg/2)+1;
    }
    step++; yield p;
  }
}
function planBlocks(min,along,clockwise,fallback,axis){
  const blocks=new Map();
  const write=(p,s)=>blocks.set(p.join(','),[p,s]);
  if(fallback)for(let box=-1;box<2;box++)for(let u=0;u<2;u++)for(let y=-1;y<3;y++){
    write(add(add(add(min,along,u),clockwise,box),Y,y), y<0?'obsidian':'air');
  }
  for(let u=-1;u<3;u++)for(let y=-1;y<4;y++)if(u===-1||u===2||y===-1||y===3){
    write(add(add(min,along,u),Y,y),'obsidian');
  }
  for(let u=0;u<2;u++)for(let y=0;y<3;y++)write(add(add(min,along,u),Y,y),'portal:'+axis);
  return [...blocks.values()];
}
export function planPortalPlacement(level, origin, axis) {
  if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||!['x','z'].includes(axis))throw new TypeError('invalid origin');
  if(!Number.isInteger(level.logicalHeight)||level.logicalHeight<1||!Number.isInteger(level.height)||level.logicalHeight>level.height||
    !Number.isInteger(level.minY)||!['canReplaceDry','isSolid','motionBlockingHeight'].every(k=>typeof level[k]==='function'))
    throw new TypeError('invalid level accessors required');
  const along=axis==='x'?X:Z, clock=axis==='x'?Z:directions[2], border=level.border;
  const maxY=Math.min(level.minY+level.height-1,level.minY+level.logicalHeight-1);
  const canHost=(origin,n)=>{
    for(let u=-1;u<3;u++)for(let y=-1;y<4;y++){
      const p=add(add(add(origin,along,u),clock,n),Y,y);
      if(y<0?!level.isSolid(p):!level.canReplaceDry(p))return false;
    }
    return true;
  };
  let best=null,partial=null;
  for(const column of spiral(origin,16)){
    const height=Math.min(maxY,level.motionBlockingHeight(column[0],column[2]));
    if(!withinBorder(column,border)||!withinBorder(add(column,along),border))continue;
    for(let y=height;y>=level.minY;y--){
      const c=[column[0],y,column[2]];
      if(!level.canReplaceDry(c))continue;
      const firstEmpty=y;
      while(y>level.minY&&level.canReplaceDry([c[0],y-1,c[2]]))y--;
      if(y+4>maxY||(firstEmpty-y>0&&firstEmpty-y<3))continue;
      const q=[c[0],y,c[2]];
      if(!canHost(q,0))continue;
      const dist=squared(origin,q);
      if(canHost(q,-1)&&canHost(q,1)&&(!best||dist<best.dist))best={min:q,dist,kind:'full'};
      if(!best&&(!partial||dist<partial.dist))partial={min:q,dist,kind:'partial'};
    }
  }
  const found=best??partial;
  const get=(min,kind)=>({axis,min,w:2,h:3,kind,maxY,blocks:planBlocks(min,along,clock,kind==='forced',axis)});
  if(found) return get(found.min,found.kind);
  const start=Math.max(level.minY+1,70), end=maxY-9;
  if(end<start)return null;
  const [x,y,z]=add(origin,along,-1);
  return get([Math.floor(clamp(x,border.minX,border.maxX-borderEpsilon)),
    clamp(y,start,end),Math.floor(clamp(z,border.minZ,border.maxZ-borderEpsilon))],'forced');
}

// Read-only lookup on a dedicated destination NoiseSource. The caller owns
// the overlay and can discard a cancelled plan without editing either world.
// Overlay entries are full block states with Java placement flags.
export async function planExit(source, origin, axis, border, overlay=new Map()) {
  if(source.generationVersion!==2||![OW,NE].includes(source.dimension)||
     !blockPoint(origin)||!['x','z'].includes(axis)||!withinBorder(origin,border))
    throw Error('Invalid portal destination');
  const nether=source.dimension===NE, range=nether?PAD.NE:PAD.OW;
  const [x,,z]=origin;
  const load=async (a,b,r)=>{
    const coords=[];
    for(let i=(a-r)>>4;i<=(a+r)>>4;i++)for(let j=(b-r)>>4;j<=(b+r)>>4;j++)
      if(!source.chunks.has(i+','+j))coords.push([i,j]);
    for(let i=0;i<coords.length;i+=9)await source.load(coords.slice(i,i+9),true);
    source.abort.signal.throwIfAborted();
  };
  const lookup=(i,y,j)=>{
    if(y<source.minY||y>=source.maxY)return null;
    const edited=overlay.size&&overlay.get(i+','+y+','+j);
    if(edited)return edited;
    if(!source.hasBlockColumn(i,j))throw Error('Missing exit chunk');
    return source.nativeState(i,y,j);
  };
  const level={
    border,minY:source.minY,height:source.maxY-source.minY,logicalHeight:nether?128:384,
    read(i,y,j){
      const s=lookup(i,y,j);
      if(!s)return 'unloaded';
      if(s.id==='minecraft:nether_portal')return 'portal:'+s.properties.slice(5);
      if(s.id==='minecraft:cave_air'||s.id==='minecraft:void_air')return 'air';
      return s.id.slice(10);
    },
    motionBlockingHeight(i,j){
      for(let y=source.maxY-1;y>=source.minY;y--){
        const s=lookup(i,y,j);
        if(typeof s.motionBlocking!=='boolean')throw Error('Missing heightmap flags');
        if(s.motionBlocking)return y+1;
      }
      return source.minY;
    },
    canReplaceDry:p=>lookup(...p)?.portalReplaceable===true,
    isSolid:p=>lookup(...p)?.portalFloor===true,
  };
  // Generated ruined portals are inactive. Active portal POIs originate
  // from player changes, including changes in currently unloaded chunks.
  const candidates=[];
  for(const [key,s] of overlay){
    if(s.id!=='minecraft:nether_portal')continue;
    const p=key.split(',').map(Number);
    if(!blockPoint(p)||Math.abs(p[0]-x)>range||Math.abs(p[2]-z)>range||!withinBorder(p,border))continue;
    candidates.push(p);
  }
  candidates.sort((a,b)=>squared(a,origin)-squared(b,origin)||a[1]-b[1]);
  const editedGrid={read(x,y,z){
    const s=overlay.get(x+","+y+","+z);
    if(!s)return "unloaded";
    return s.id==="minecraft:nether_portal"?"portal:"+s.properties.slice(5):s.id.slice(10);
  }};
  for(const p of candidates){
    source.abort.signal.throwIfAborted();
    // For a portal built entirely from known edits, validate it without generating a cold realm.
    const stored=choosePortal(editedGrid,origin,[p],source.dimension,border);
    if(stored)return {...stored.frame,kind:"existing",blocks:[]};
    await load(p[0],p[2],21);
    const match=choosePortal(level,origin,[p],source.dimension,border);
    if(match)return {...match.frame,kind:'existing',blocks:[]};
  }
  // 16-block spiral plus the two-block outer edge of the frame.
  await load(x,z,18);
  return planPortalPlacement(level,origin,axis);
}

export function relocateActor(src,dest,axisChanged) {
  const yaw=Math.fround(src.yaw+(axisChanged?90:0));
  const pitch=clamp(Math.fround(src.pitch),-90,90);
  const dy=Math.fround((src.yaw-yaw)*Math.PI/180);
  const dp=Math.fround((src.pitch-pitch)*Math.PI/180);
  // Native Vec3 rotation uses Minecraft's f32 sine LUT, including integer truncation.
  const sample=i=>Math.fround(Math.sin((Math.trunc(i)&65535)*(Math.PI*2/65536)));
  const sin=f=>f>=0?sample(f*10430.378350470453+.5):-sample(-f*10430.378350470453+.5);
  const cos=f=>sample(Math.abs(f)*10430.378350470453+16384+.5);
  const [x,y,z]=src.velocity;
  const yr=y*cos(dp)+z*sin(dp);
  const zr=z*cos(dp)-y*sin(dp);
  const moved=[x*cos(dy)+zr*sin(dy),yr,zr*cos(dy)-x*sin(dy)].map(v=>Math.abs(v)<1e-15?0:v);
  return {...src, feet:[...dest], yaw, pitch, velocity:moved};
}
export function bodyCells(feet,dims=PLAYER) {
  const t=dims.width/2;
  const lows=[feet[0]-t,feet[1],feet[2]-t];
  const highs=[feet[0]+t,feet[1]+dims.height,feet[2]+t];
  const out=[];
  for(let x=Math.floor(lows[0]);x<Math.ceil(highs[0]-1e-8);x++)
    for(let y=Math.floor(lows[1]);y<Math.ceil(highs[1]-1e-8);y++)
      for(let z=Math.floor(lows[2]);z<Math.ceil(highs[2]-1e-8);z++) out.push([x,y,z]);
  return out;
}
