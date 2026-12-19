// Ground movement for the port. Distances are in blocks; all path points are
// world-space foot centres. Plans never go into a save or cause a chunk load.
const EPS = 1e-7;
const cardinal = [[0,-1], [1,0], [0,1], [-1,0]];
const plans = new WeakMap();
// Blocks.WITHER_ROSE uses Properties.noCollision(), but remains
// DAMAGE_CAUTIOUS for WalkNodeEvaluator. Use the same collider test for
// support, movement and LivingEntity's COLLIDER sight ray.
const collides = (solid,id) => id!=="minecraft:wither_rose" && solid(id);
const fence = id => id.endsWith("_fence") || id.endsWith("_wall") || id.endsWith("_fence_gate");
const loaded = (world,x,z) => !world.noise || world.noise.hasBlockColumn(x,z);
const cells = width => Math.floor(width+1);
const centre = (n,width) => Math.floor(n-(cells(width)-1)/2)+cells(width)/2;
const length = (a,b) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
const emptyPath = () => ({ reached:false, nodes:[], visited:0 });

// Collider supplied by Terrain from the same authoritative gate pose as rendering.
// In legacy worlds with no state information the old full-block fallback remains.
const nativeGate=(world,id,x,y,z)=>id.endsWith("_fence_gate")?world.gateBoxes?.(x,y,z,id)??null:null;
const shapeAt=(world,id,x,y,z)=>world.data?.dimensionStates?.[id]?.shapeKind?world.boxes(x,y,z,id):nativeGate(world,id,x,y,z)??
  (id.endsWith("_trapdoor")?world.trapdoorBoxes?.(x,y,z,id)??null:null);
const isPartial=id=>id.endsWith("_slab")||id.endsWith("_stairs");
function overlaps(boxes,x,y,z,loX,loY,loZ,hiX,hiY,hiZ) {
  for(const [a,b,c,A,B,C] of boxes)
    if(x+A>loX+EPS&&x+a<hiX-EPS&&z+C>loZ+EPS&&z+c<hiZ-EPS&&
       y+B>loY+EPS&&y+b<hiY-EPS)return true;
  return false;
}

// Sweep a mob's whole footprint, not just its centre. Partial collision shapes
// come from the same slab/stair boxes used by the player. A missing column is
// an obstacle, never a support surface.
function intersects(world,solid,m,x,z,bottom,top) {
  const r=m.w/2;
  for(let i=Math.floor(x-r+EPS);i<x+r-EPS;i++)
    for(let k=Math.floor(z-r+EPS);k<z+r-EPS;k++) {
      if(!loaded(world,i,k))return true;
      const first=Math.floor(bottom+EPS);
      // A closed native gate extends 0.5 block into the voxel above.
      if(world.hasGateShapes?.()&&first+0.5>bottom+EPS&&first>world.source.minY){
        const below=world.block(i,first-1,k);
        const box=shapeAt(world,below,i,first-1,k);
        if(box&&overlaps(box,i,first-1,k,x-r,bottom,z-r,x+r,top,z+r))return true;
      }
      for(let j=first;j<top-EPS;j++){
        const id=world.block(i,j,k);
        const gate=shapeAt(world,id,i,j,k);
        if(gate===null&&!collides(solid,id))continue;
        const boxes=gate??(world.boxes&&isPartial(id)?world.boxes(i,j,k,id):null);
        if(!boxes||overlaps(boxes,i,j,k,x-r,bottom,z-r,x+r,top,z+r))return true;
      }
    }
  return false;
}

export function groundObstructed(world,solid,m,x,y,z) {
  return intersects(world,solid,m,x,z,y,y+m.h);
}

// First supporting surface in the allowed vertical interval. Legacy fences,
// walls, cacti and powder snow aren't valid destinations. For known states
// the gate's actual top can support a mob only if within step/fall range.
function floorAt(world,solid,m,x,z,low,high) {
  const r=m.w/2, bottom=Math.max(world.source.minY,Math.floor(low-EPS));
  let floor=-Infinity;
  for(let i=Math.floor(x-r+EPS);i<x+r-EPS;i++)
    for(let k=Math.floor(z-r+EPS);k<z+r-EPS;k++) {
      if(!loaded(world,i,k))return -Infinity;
      const extension=world.hasGateShapes?.()?0.5:0;
      const lowest=Math.max(world.source.minY,Math.floor(low-EPS-extension));
      for(let j=Math.floor(high-EPS);j>=lowest&&j+1+extension>floor+EPS;j--) {
        const id=world.block(i,j,k);
        const gate=shapeAt(world,id,i,j,k);
        if(gate===null){
          if(j<bottom||!collides(solid,id))continue;
          if(fence(id)||id==="minecraft:cactus"||id==="minecraft:powder_snow")return -Infinity;
        }
        const boxes=gate??(world.boxes&&isPartial(id)?world.boxes(i,j,k,id):null);
        if(boxes){
          for(const [a,,c,A,B,C] of boxes)
            if(i+A>x-r+EPS&&i+a<x+r-EPS&&k+C>z-r+EPS&&k+c<z+r-EPS&&j+B<=high+EPS)
              floor=Math.max(floor,j+B);
        } else if(j+1<=high+EPS)floor=Math.max(floor,j+1);
      }
    }
  return floor>=low-EPS?floor:-Infinity;
}

export function canStand(world,solid,m,x,y,z) {
  return Number.isFinite(x+y+z)&&y>=world.source.minY&&y<world.maxY&&
    floorAt(world,solid,m,x,z,y,y)!==-Infinity && !groundObstructed(world,solid,m,x,y,z);
}

// Vertical slice clipping also handles partial-block floors and jump ceilings.
export function clipGroundY(world,solid,m,delta) {
  if(!delta)return 0;
  const clear=d=>!intersects(world,solid,m,m.x,m.z,
    m.y+Math.min(0,d),m.y+m.h+Math.max(0,d));
  if(clear(delta))return delta;
  let a=0,b=delta;
  for(let i=0;i<24;i++){
    const t=(a+b)/2;
    if(clear(t))a=t;else b=t;
  }
  // Current partial collision shapes have exactly representable faces.
  return Math.round((m.y+a)*1e6)/1e6-m.y;
}

// A segment passing just through the corner of a wall must not grant an
// attack. Traverse only crossed voxels and clip partial shapes to the segment.
export function groundSight(world,solid,x,y,z,X,Y,Z) {
  const origin=[x,y,z], delta=[X-x,Y-y,Z-z], pos=origin.map(Math.floor);
  const step=delta.map(Math.sign);
  const interval=delta.map(d=>d===0?Infinity:Math.abs(1/d));
  const edge=delta.map((d,i)=>d===0?Infinity:(pos[i]+(d>0?1:0)-origin[i])/d);
  for(;;) {
    const [a,b,c]=pos;
    if(!loaded(world,a,c))return false;
    const id=world.block(a,b,c);
    // ClipContext.COLLIDER reads the voxel the ray crosses, unlike the
    // body sweep which also tests tall shapes belonging to the block below.
    const gate=shapeAt(world,id,a,b,c);
    if(gate!==null||collides(solid,id)){
      const boxes=gate??(world.boxes&&isPartial(id)?world.boxes(a,b,c,id):null);
      if(!boxes)return false;
      for(const box of boxes){
        let near=0,far=1;
        for(let i=0;i<3;i++){
          const low=pos[i]+box[i]-origin[i],high=pos[i]+box[i+3]-origin[i];
          if(!delta[i]){if(low>0||high<0){far=-1;break;}}
          else{
            const u=low/delta[i],v=high/delta[i];
            near=Math.max(near,Math.min(u,v));far=Math.min(far,Math.max(u,v));
          }
        }
        if(near<far)return false;
      }
    }
    const next=Math.min(...edge);
    if(!(next<1))return true;
    for(let i=0;i<3;i++)if(edge[i]<=next+1e-12){pos[i]+=step[i];edge[i]+=interval[i];}
  }
}

// WalkNodeEvaluator.checkNeighbourBlocks samples the 8 adjacent columns at
// feet Y-1..Y+1, in X/Y/Z order. For the current walkers WATER_BORDER,
// FIRE_IN_NEIGHBOR and DAMAGING_IN_NEIGHBOR all cost 8. DAMAGE_CAUTIOUS
// ends the scan at zero. Cache raw observations only during this search.
const nearbyHazards=new Set(["minecraft:water","minecraft:lava","minecraft:fire",
  "minecraft:soul_fire","minecraft:magma_block","minecraft:lava_cauldron",
  "minecraft:cactus","minecraft:sweet_berry_bush"]);
const cautiousHazards=new Set(["minecraft:wither_rose","minecraft:pointed_dripstone",
  "minecraft:icicle","minecraft:sulfur_spike"]);
function nearbyCost(world,start,maxRange) {
  // Like PathTypeCache, a bounded direct-mapped table. The stride includes
  // the one-step frontier and the outside ring of each 3x3 neighbourhood.
  const span=2*Math.ceil(maxRange)+5, X=Math.floor(start.x), Z=Math.floor(start.z);
  const keys=new Int32Array(4096),values=new Int8Array(4096);
  function sample(x,y,z) {
    if(y<world.source.minY||y>=world.maxY)return -1;
    const key=(y*span+x-X)*span+z-Z,slot=key&4095;
    if(values[slot]&&keys[slot]===key)return values[slot]-2;
    if(!loaded(world,x,z))return -1;
    const id=world.block(x,y,z);
    let cost=nearbyHazards.has(id)?8:cautiousHazards.has(id)?0:-1;
    if(id==="minecraft:campfire"||id==="minecraft:soul_campfire"){
      // Edits and legacy columns carry no lit property. Never reuse a
      // stale generated state underneath a placed block.
      const state=world.noise?.nativeState?.(x,y,z);
      if(state?.id===id&&!world.edits?.get((x>>4)+","+(z>>4))?.has(x+","+y+","+z)&&
         /(?:^|,)lit=true(?:,|$)/.test(state.properties))cost=8;
    }
    // Zero means "not cached"; -1 is an ordinary block, 0 cautious.
    keys[slot]=key;values[slot]=cost+2;
    return cost;
  }
  return (x,y,z)=>{
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
      if(i===x&&k===z)continue;
      const cost=sample(i,j,k);
      if(cost>=0)return cost;
    }
    return 0;
  };
}

function pathCost(world,m,x,y,z) {
  const r=m.w/2;
  let cost=0;
  for(let i=Math.floor(x-r+EPS);i<x+r-EPS;i++)
    for(let k=Math.floor(z-r+EPS);k<z+r-EPS;k++){
      const id=world.block(i,Math.floor(y+EPS),k);
      if(id==="minecraft:lava"||id==="minecraft:sweet_berry_bush"||id==="minecraft:powder_snow")return -1;
      const below=world.block(i,Math.floor(y-EPS),k);
      if(id==="minecraft:water"||below==="minecraft:honey_block")cost=Math.max(cost,8);
      if(below==="minecraft:magma_block"||id==="minecraft:fire")cost=16;
    }
  return cost;
}

// Weighted A* with PathFinder's 1.5 distance bias and PathNavigation's range
// and node budget. Keep the closest reachable point for partial routes.
class Frontier {
  constructor(){this.heap=[];}
  offer(node) {
    const heap=this.heap;
    let i=node.index??heap.length;
    while(i>0){
      const parent=(i-1)>>1;
      if(heap[parent].score<=node.score)break;
      heap[i]=heap[parent];heap[i].index=i;i=parent;
    }
    heap[i]=node;node.index=i;
  }
  take() {
    const h=this.heap, result=h[0],last=h.pop();
    if(h.length){
      let i=0;
      while(i*2+1<h.length){
        let j=i*2+1;
        // BinaryHeap.downHeap prefers the right child on an equal score.
        if(j+1<h.length&&h[j+1].score<=h[j].score)j++;
        if(h[j].score>=last.score)break;
        h[i]=h[j];h[i].index=i;i=j;
      }
      h[i]=last;last.index=i;
    }
    result.closed=true;
    return result;
  }
}

export function findGroundPath(world,solid,m,type,target,options={}) {
  if(!Number.isFinite(target.x+target.y+target.z+m.x+m.y+m.z)||
     m.y<world.source.minY||!loaded(world,target.x,target.z))return emptyPath();
  const maxRange=Math.max(16,type.follow_range);
  const maxNodes=Math.floor(maxRange*16);
  const health=type.max_health??20;
  const sacrifice=options.chasing?Math.trunc((m.health??health)-health*.33)-(3-world.difficulty)*4:0;
  const maxFall=3+Math.max(0,sacrifice);
  const goal={x:centre(target.x,m.w),y:target.y,z:centre(target.z,m.w)};
  if(!options.exactY){
    // GroundPathNavigation settles a jumping/falling player's target on the
    // surface below; never read absent columns as an open shaft.
    const floor=floorAt(world,solid,m,goal.x,goal.z,world.source.minY,target.y+EPS);
    goal.y=Number.isFinite(floor)?floor:Math.floor(target.y);
  }
  const start={x:centre(m.x,m.w),y:m.y,z:centre(m.z,m.w)};
  // WalkNodeEvaluator.getStart rounds a grounded mob's feet to the nearest
  // block. On a stair the lower tread may support the real feet, but only
  // the upper tread can support the centred path node after a replan.
  const rounded=Math.floor(m.y+.5);
  if(rounded>m.y+EPS&&canStand(world,solid,m,m.x,m.y,m.z)&&
     canStand(world,solid,m,start.x,rounded,start.z))start.y=rounded;
  if(!canStand(world,solid,m,start.x,start.y,start.z)){
    const extent=m.w/2;
    let found=false;
    for(const sx of [-extent,extent])for(const sz of [-extent,extent]){
      if(found)continue;
      const x=centre(m.x+sx,m.w),z=centre(m.z+sz,m.w);
      if(canStand(world,solid,m,x,m.y,z)){start.x=x;start.z=z;found=true;}
    }
    if(!found)return emptyPath();
  }
  const open=new Frontier(),nodes=new Map(),edges=new Map();
  const near=nearbyCost(world,start,maxRange);
  const hash=(x,y,z)=>x+","+y+","+z;
  const initial={...start,g:0,walked:0,score:length(start,goal),cost:0};
  nodes.set(hash(start.x,start.y,start.z),initial);
  open.offer(initial);
  let nearest=initial,best=initial.score,visited=0;
  function neighbor(pos,dx,dz) {
    const x=pos.x+dx,z=pos.z+dz,key=hash(x,pos.y,z);
    if(!edges.has(key)){
      let node=null;
      const y=floorAt(world,solid,m,x,z,pos.y-maxFall,pos.y+1.125);
      if(Number.isFinite(y)&&y<world.maxY&&
         !intersects(world,solid,m,x,z,y,Math.max(pos.y,y)+m.h)){
        const key3=hash(x,y,z);
        node=nodes.get(key3);
        if(!node){
          const cost=pathCost(world,m,x,y,z)||near(Math.floor(x),Math.floor(y+.5),Math.floor(z));
          if(cost>=0){
            node={x,y,z,cost,g:Infinity};
            nodes.set(key3,node);
          }
        }
      }
      edges.set(key,node??null);
    }
    const node=edges.get(key);
    if(node&&node.y>pos.y&&
       intersects(world,solid,m,pos.x,pos.z,pos.y,node.y+m.h))return null;
    return node;
  }
  function visit(from,n) {
    if(!n||n.closed)return;
    const d=length(from,n),walked=from.walked+d,g=from.g+d+n.cost;
    // PathFinder rewrites the neighbor's walkedDistance during examination,
    // even if the existing path does not get replaced by this edge.
    n.walked=walked;
    if(walked>=maxRange||g>=n.g)return;
    const dist=length(n,goal);
    if(dist<best){nearest=n;best=dist;}
    n.g=g;n.parent=from;n.score=g+dist*1.5;
    open.offer(n);
  }
  let reached=false;
  while(open.heap.length&&visited<maxNodes-1){
    const from=open.take();visited++;
    if(length(from,goal)<EPS){nearest=from;reached=true;break;}
    const sides=cardinal.map(([dx,dz])=>neighbor(from,dx,dz));
    for(const n of sides)visit(from,n);
    for(let i=0;i<4;i++){
      const j=(i+1)&3,a=sides[i],b=sides[j];
      if(!a||!b||a.y>from.y||b.y>from.y||(m.w>1&&(a.cost||b.cost)))continue;
      const n=neighbor(from,cardinal[i][0]+cardinal[j][0],cardinal[i][1]+cardinal[j][1]);
      // Climb squarely onto a ledge; a diagonal jump could clip either jamb.
      if(n&&n.y<=from.y)visit(from,n);
    }
  }
  const path=[];
  for(let n=nearest;n;n=n.parent)path.push({x:n.x,y:n.y,z:n.z});
  return {reached,nodes:path.reverse(),visited};
}

// Preserve health, position and world state on disk but re-evaluate the route
// on entry. The current waypoint alone (m.goal) is never treated as authority.
export function stopGroundPath(m){plans.delete(m);velocity.delete(m);}

function makePlan(world,solid,m,type,target,options) {
  const {key="chase",initialPath,filter}=options;
  let path=initialPath??findGroundPath(world,solid,m,type,target,
    {...options,chasing:options.chasing??(key==="chase")});
  if(filter)path=filter(path);
  const dist=length(m,target);
  // MeleeAttackGoal.tick: throttle target changes and failed attempts.
  const cooldown=4+Math.floor(Math.random()*7)+(dist>32?10:dist>16?5:0);
  const plan={key,path,index:0,cooldown,stalled:0,mark:{x:m.x,y:m.y,z:m.z},
    target:{x:target.x,y:target.y,z:target.z},retry:cooldown+15};
  plans.set(m,plan);
  return plan;
}

function advance(m,plan,ground) {
  const {nodes}=plan.path;
  const radius=m.w>.75?m.w/2:.75-m.w/2;
  while(plan.index<nodes.length){
    const i=plan.index,p=nodes[i],n=nodes[i+1],a=nodes[i-1];
    const turn=n&&(!a||(p.x-a.x)!==(n.x-p.x)||(p.z-a.z)!==(n.z-p.z));
    // Stay centred at a turn when the next passage is only one footprint wide;
    // unlike vanilla's entity solver we cannot slide along arbitrary voxel shapes.
    const limit=turn?Math.min(radius,(cells(m.w)-m.w)/2):radius;
    const dx=Math.abs(p.x-m.x),dz=Math.abs(p.z-m.z),dy=m.y-p.y;
    if(!ground){
      if(dy<=0||Math.floor(p.x)!==Math.floor(m.x)||Math.floor(p.z)!==Math.floor(m.z))break;
    }else if(dx>=limit||dz>=limit||Math.abs(dy)>=1)break;
    plan.index++;plan.stalled=0;plan.mark={x:m.x,y:m.y,z:m.z};
  }
}

function validNext(world,solid,m,plan) {
  const {nodes}=plan.path;
  const i=plan.index;
  for(let j=i;j<Math.min(nodes.length,i+2);j++){
    const p=nodes[j];
    if(!canStand(world,solid,m,p.x,p.y,p.z)||pathCost(world,m,p.x,p.y,p.z)<0)return false;
    const last=nodes[j-1];
    if(!last)continue;
    if(p.y>last.y&&intersects(world,solid,m,last.x,last.z,last.y,p.y+m.h))return false;
    if(p.y<last.y&&intersects(world,solid,m,p.x,p.z,p.y,last.y+m.h))return false;
    if(p.x!==last.x&&p.z!==last.z&&
      (groundObstructed(world,solid,m,p.x,last.y,last.z)||groundObstructed(world,solid,m,last.x,last.y,p.z)))return false;
  }
  return true;
}

export function stepGroundPath(world,solid,m,type,target,ground,options={}) {
  const key=options.key??"chase";
  let plan=plans.get(m);
  if(plan?.key!==key)plan=null;
  if(plan){
    plan.cooldown--;plan.retry--;plan.stalled++;
    advance(m,plan,ground);
    const done=plan.index>=plan.path.nodes.length;
    const changed=length(plan.target,target)>=1;
    const refresh=ground&&options.canRetarget!==false&&plan.cooldown<=0&&
      (changed||(!done&&Math.random()<.05&&
        (Math.floor(plan.target.x)!==Math.floor(target.x)||Math.floor(plan.target.z)!==Math.floor(target.z))));
    const speed=type.movement_speed;
    const stuck=plan.stalled>100&&length(m,plan.mark)<(speed>=1?speed:speed*speed)*25;
    if(refresh||stuck||(done&&plan.retry<=0)||(!done&&!validNext(world,solid,m,plan))){
      if(options.initialPath){plans.delete(m);return null;}
      // A geometry update may rebuild a zombie's path, but it does not
      // reveal a newer target position. PathNavigation.recomputePath reuses
      // its cached targetPos; MeleeAttackGoal retargets only with sight.
      if(key==="chase"&&options.canRetarget===false){
        if(!ground)return null;
        target=plan.target;
      }
      plans.delete(m);
      plan=null;
    }
  }
  if(!plan){
    if(!ground)return null;
    plan=makePlan(world,solid,m,type,target,options);
    advance(m,plan,true);
  }
  const node=plan.path.nodes[plan.index];
  return node?[node.x,node.z,node.y]:null;
}

// Horizontal input is the movement attribute applied by Mob.setSpeed and
// Entity.moveRelative; gravity and knockback stay in Animals.tick.
const velocity=new WeakMap();
export function moveGround(world,solid,m,type,ground,active,modifier=1){
  const dx=m.goal[0]-m.x,dz=m.goal[1]-m.z,dy=m.goal[2]-m.y;
  const dist=Math.hypot(dx,dz);
  if(dist<.0005){velocity.delete(m);return;}
  const desired=Math.atan2(-dx,dz),angle=desired-m.dir;
  m.dir+=Math.max(-Math.PI/2,Math.min(Math.PI/2,Math.atan2(Math.sin(angle),Math.cos(angle))));
  const speed=type.movement_speed*modifier;
  const acceleration=speed*(ground?speed:.02);
  const last=velocity.get(m)??{x:0,z:0};
  const toward=Math.max(0,Math.cos(desired-m.dir));
  const amount=Math.min(dist,Math.hypot(last.x,last.z)+acceleration);
  // A turn is clipped against the same boxes as the route, not a teleport.
  const vx=dx/dist*amount*toward,vz=dz/dist*amount*toward;
  const x=m.x+vx,z=m.z+vz;
  if(active.some(n=>n!==m&&m.y<n.y+n.h&&m.y+m.h>n.y&&
       Math.hypot(n.x-x,n.z-z)<(n.w+m.w)/2)){
    velocity.delete(m);
    return;
  }
  // MoveControl also jumps when the mob's *centre* is inside a trapdoor
  // voxel and its feet are below that shape's maximum Y. DROP_DOWN paths
  // remain straight. At the opposite approach collision keeps the centre
  // outside the cell, so no jump is requested (native 26.4 movement oracle).
  let jumpInsideTrap=false;
  if(ground&&world.trapdoorBoxes){
    const i=Math.floor(m.x),j=Math.floor(m.y),k=Math.floor(m.z),id=world.block(i,j,k);
    if(id.endsWith("_trapdoor"))jumpInsideTrap=world.trapdoorBoxes(i,j,k,id)?.some(b=>m.y<j+b[4]-EPS)??false;
  }
  if(ground&&(jumpInsideTrap||(dy>.6&&dist*dist<Math.max(1,m.w)&&
     !intersects(world,solid,m,m.x,m.z,m.y,m.y+dy+m.h))))m.dy=.42;
  let y=m.y;
  if(groundObstructed(world,solid,m,x,y,z)){
    // Entity.collide steps to an actual collider face, not the height of
    // the next waypoint. The path can already target the block *beyond*
    // this stair. Of the port's half-block shapes at most one reachable
    // face is above a grounded foot within the ordinary 0.6 step height.
    const step=ground?floorAt(world,solid,m,x,z,y,y+.6):-Infinity;
    if(step>y+EPS&&
       !intersects(world,solid,m,m.x,m.z,y,step+m.h)&&
       !groundObstructed(world,solid,m,x,step,z))y=step;
    else {
      velocity.delete(m);
      // A grounded non-jump obstruction invalidates the plan (e.g. after an edit).
      if(ground&&!(m.dy>0))stopGroundPath(m);
      return;
    }
  }
  m.x=x;m.y=y;m.z=z;
  const drag=.91*(ground ? .6 : 1);
  velocity.set(m,{x:vx*drag,z:vz*drag});
}
