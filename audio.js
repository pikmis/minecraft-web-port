const [events, sets] = typeof document==="undefined"?[{},{}]:await (await fetch("/audio")).json();
const cache = new Map();
let audio;
export const levels=typeof document==="undefined"?{}:JSON.parse(localStorage.getItem("audio26")||"{}");
function unlock() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}
addEventListener("mousedown", unlock, true);
addEventListener("keydown", unlock, true);
export async function play(name, volume, pitch = 1, pan = null, sampleEntropy) {
  const list = events[name];
  if (!list || !audio) return;
  const draw = typeof sampleEntropy === "number" && sampleEntropy >= 0 && sampleEntropy < 1
    ? sampleEntropy
    : Math.random();
  const spec = list[Math.floor(draw * list.length)];
  if (!cache.has(spec.url))
    cache.set(
      spec.url,
      fetch(spec.url)
        .then((r) => r.arrayBuffer())
        .then((buf) => audio.decodeAudioData(buf)),
    );
  try {
    const source = audio.createBufferSource(),
      gain = audio.createGain();
    source.buffer = await cache.get(spec.url);
    source.playbackRate.value = Math.min(
      2,
      Math.max(0.5, pitch * (spec.pitch ?? 1)),
    );
    const category=name==="item.shield.break"?"player":name==="entity.splash_potion.throw"?"player":name==="entity.ender_dragon.growl"?"hostile":name.startsWith("ui.")?"ui":name.startsWith("weather.")?"weather":name.startsWith("block.lava.")?"ambient":(name.startsWith("block.")||name.startsWith("item.brush."))?"block":
      /^(entity\.(item|player|generic)\.)/.test(name)?"player":"neutral";
    gain.gain.value = volume * (spec.volume ?? 1) * (levels.master??100) * (levels[category]??100)/10000;
    source.connect(gain);
    if(pan!==null&&audio.createStereoPanner){
      const panner=audio.createStereoPanner();
      panner.pan.value=Math.max(-1,Math.min(1,pan));
      gain.connect(panner);panner.connect(audio.destination);
    }else gain.connect(audio.destination);
    source.start();
  } catch (err) {
    console.warn(name, err);
  }
}
export function blockSound(id, action) {
  const set = sets[id],
    key = set?.[action + "_sound"];
  if (!key) return;
  const step = action === "step",
    volume = set.volume ?? 1;
  play(
    key.replace("minecraft:", ""),
    step ? volume * 0.15 : (volume + 1) / 2,
    (set.pitch ?? 1) * (step ? 1 : 0.8),
  );
}

// Music is streamed from the local resource cache, separately from short SFX.
const records=new Map();
export function updateRecords(t,paused){
  for(const [key,entry] of records){
    const current=t?.jukeboxes?.get(key);
    if(!current?.playing||current!==entry.state||entry.item!==current.item||current.ticks<entry.last){
      entry.media.pause();entry.media.removeAttribute("src");entry.media.load();
      records.delete(key);
    }
  }
  if(!t||!audio)return;
  for(const [key,state] of t.jukeboxes){
    if(!state.playing)continue;
    const [x,y,z]=key.split(",").map(Number);
    const distance=Math.hypot(x+.5-t.x,y+.5-t.y-t.eyeHeight,z+.5-t.z);
    const song=t.data.songs[state.item.id];
    const spec=events[song.sound_event.slice(10)]?.[0];
    if(!spec)continue;
    let entry=records.get(key);
    const silent=paused||distance>=64||state.ticks>=song.length_in_seconds*20;
    if(!entry){
      if(silent)continue;
      entry={state,item:state.item,media:new Audio(spec.url),last:state.ticks};
      records.set(key,entry);
    }
    const media=entry.media;
    entry.last=state.ticks;
    if(silent){if(!media.paused)media.pause();continue;}
    media.volume=Math.min(1,(1-distance/64)*(levels.master??100)*(levels.record??100)/10000);
    if(media.paused&&!media.ended&&!entry.pending&&!entry.failed){
      media.currentTime=state.ticks/20;
      entry.pending=true;
      media.play().catch(e=>{if(e.name!=="AbortError")entry.failed=true;}).finally(()=>entry.pending=false);
    }
  }
}
