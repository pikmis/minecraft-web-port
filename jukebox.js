const boxId="minecraft:jukebox";
function playlist(t,[x,y,z]){
  if(!t.data.jukeboxContainers.includes(t.block(x,y+1,z)))return null;
  const box=t.chests.get([x,y+1,z].join());
  return box&&!box.partner?box.slots:null;
}
function update(t,pos,state){
  const key=pos.join(),mode=!!playlist(t,pos);
  state.playlist=mode;
  t.blockStateEdits.set(key,{id:boxId,properties:"has_record="+!!state.item+",playlist_mode="+mode});
  t.patchBlock(...pos);
  t.notifyJukebox?.(pos);
}
function start(t,pos,state,item){
  state.item=item;
  state.ticks=0;
  state.playing=true;
  const song=t.data.songs[item.id];
  if(Math.hypot(pos[0]-t.x,pos[1]-t.y,pos[2]-t.z)<64){
    t.discNotice=song.description.translate;
    t.discUntil=t.time+60;
  }
  update(t,pos,state);
}
export function ejectDisc(t,pos,remove=false){
  const state=t.jukeboxes.get(pos.join());
  if(!state)return;
  if(state.item){
    const [x,y,z]=pos;
    t.drops.push({...state.item,x:x+.5,y:y+(state.playlist?.5:1.01),z:z+.5,age:0,bob:0,
      dx:Math.random()*.2-.1,dy:.2,dz:Math.random()*.2-.1});
  }
  state.item=null;state.playing=false;state.ticks=0;
  if(remove)t.jukeboxes.delete(pos.join());
  else update(t,pos,state);
}
export function useDisc(t,pos){
  const key=pos.join(),state=t.jukeboxes.get(key)??{index:-1};
  t.jukeboxes.set(key,state);
  if(state.item)ejectDisc(t,pos);
  else{
    const left=!t.data.songs[t.hotbar[t.slot]],off=t.equipment[4];
    const id=left?off?.id:t.hotbar[t.slot];
    if(!t.data.songs[id])return false;
    const item={id,n:1,components:structuredClone(left?off.components:t.components[t.slot])};
    if(!t.creative){
      if(left)t.equipment[4]=null;
      else{t.hotbar[t.slot]=null;t.counts[t.slot]=0;t.components[t.slot]=null;t.damage[t.slot]=0;}
    }
    start(t,pos,state,item);
  }
  t.swingStart=t.time;
  return true;
}
export function tickDiscs(t){
  for(const [key,state] of t.jukeboxes){
    const pos=key.split(",").map(Number);
    if(t.noise&&!t.noise.hasBlockColumn(pos[0],pos[2]))continue;
    if(t.block(...pos)!==boxId){t.jukeboxes.delete(key);continue;}
    const slots=playlist(t,pos);
    if(state.playlist!==!!slots)update(t,pos,state);
    if(state.playing){
      const song=t.data.songs[state.item.id];
      if(++state.ticks>=Math.ceil(song.length_in_seconds*20)+20){
        state.playing=false;update(t,pos,state);
      }
    }else if(slots){
      let next=-1;
      for(let offset=1;offset<=slots.length;offset++){
        const i=(state.index+offset)%slots.length;
        if(t.data.songs[slots[i]?.id]){next=i;break;}
      }
      state.index=next;
      if(next>=0){
        const record=slots[next];slots[next]=state.item??null;
        start(t,pos,state,record);
      }else if(state.item)start(t,pos,state,state.item);
    }
  }
}
export function canLoadDisc(t,pos,s){
  return !!t.data.songs[s.id]&&!t.jukeboxes.get(pos.join())?.item;
}
export function loadDisc(t,pos,record){
  const key=pos.join(),state=t.jukeboxes.get(key)??{index:-1};
  t.jukeboxes.set(key,state);
  start(t,pos,state,record);
}
export function readDisc(t,pos){return t.jukeboxes.get(pos.join())?.item;}
export function removeDisc(t,pos){
  const state=t.jukeboxes.get(pos.join());
  if(!state)return;
  state.item=null;state.ticks=0;state.playing=false;
  update(t,pos,state);
}
