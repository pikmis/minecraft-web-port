// Java 26.4 passive current for a ridden, partially immersed boat/raft.
// Deliberately limited to ordinary, single-layer horizontal water: no
// waterfall/drop, bubble column, waterlogged geometry, or paddle behavior.
const WATER="minecraft:water",LAVA="minecraft:lava",BUBBLES="minecraft:bubble_column";
const R=.6875,H=.5625,EPS=.001,F=Math.fround;
const DRAG=F(.9),WATER_IMPULSE=.014;
const sides=[[0,-1],[1,0],[0,1],[-1,0]];

function amount(t,x,y,z){
  if(t.noise&&!t.noise.hasBlockColumn(x,z))return -1;
  const block=t.block(x,y,z);
  if(block===LAVA||block===BUBBLES||t.isWaterlogged?.(x,y,z))return -1;
  if(block!==WATER)return 0;
  const key=x+","+y+","+z;
  if(t.flow?.has(key)){
    const level=t.flow.get(key);
    // Flow level 8 with an entry may be falling; plain sources have no entry.
    return Number.isInteger(level)&&level>=1&&level<=7&&t.amount(x,y,z)===level?level:-1;
  }
  const state=t.blockStateEdits?.get(key)??t.noise?.nativeState?.(x,y,z);
  if(state?.id===WATER&&typeof state.properties==="string"&&/(?:^|,)level=[1-9]/.test(state.properties))return -1;
  return t.amount(x,y,z)===8?8:-1;
}

export function passiveHullCurrent(t){
  let xsum=0,zsum=0,depth=0,flowSeen=false;
  // Entity.getFluidInteractionBox: full hull, deflated by .001 on each face.
  const loY=t.y+EPS;
  for(let x=Math.floor(t.x-R+EPS);x<Math.ceil(t.x+R-EPS);x++)
    for(let y=Math.floor(loY);y<Math.ceil(t.y+H-EPS);y++)
      for(let z=Math.floor(t.z-R+EPS);z<Math.ceil(t.z+R-EPS);z++){
        const level=amount(t,x,y,z);
        if(level<0)return null;
        if(!level)continue;
        if(amount(t,x,y+1,z)!==0||amount(t,x,y-1,z)!==0)return null;
        // The fluid interaction code adds a float height to a DOUBLE Y.
        const h=F(level/9),top=y+h;
        if(top<loY)continue;
        depth=Math.max(depth,top-t.y);
        flowSeen ||= level<8;
        let dx=0,dz=0;
        for(const [a,b] of sides){
          const n=amount(t,x+a,y,z+b);
          if(n<0)return null;
          if(!n){
            // A dry neighbour over fluid needs the separate drop/edge rules.
            if(amount(t,x+a,y-1,z+b)!==0)return null;
            continue;
          }
          flowSeen ||= n<8;
          const difference=F(h-F(n/9));
          dx+=a*difference;dz+=b*difference;
        }
        const len=Math.sqrt(dx*dx+dz*dz);
        if(len>=1e-5){
          const weight=depth<.4?depth:1;
          xsum+=(dx/len)*weight;zsum+=(dz/len)*weight;
        }
      }
  const lengthSquared=xsum*xsum+zsum*zsum;
  if(!flowSeen||lengthSquared<F(1e-5))return null;
  const len=Math.sqrt(lengthSquared);
  // CurrentAccumulator normalizes the accumulated flow for a non-Player
  // entity. .014 is larger than the generic .0045 minimum impulse floor.
  return {x:(xsum/len)*WATER_IMPULSE,z:(zsum/len)*WATER_IMPULSE};
}

export function mountedPassiveCurrentBoat(t,keys,hasSurface,otherDrive){
  if(!hasSurface||otherDrive||t.riding?.type!=="boat"||["KeyW","KeyS","KeyA","KeyD"].some(key=>keys.has(key)))
    return null;
  const flow=passiveHullCurrent(t);
  return flow?{dx:(t.dx+flow.x)*DRAG,dz:(t.dz+flow.z)*DRAG}:null;
}
