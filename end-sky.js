// ClientLevel + EndFlashState + SkyRenderer in the bundled 26.4 Java sources.
const rad=Math.PI/180,f=Math.fround;
const DAY=600, soundDelay=30, sinScale=10430.378350470453;

// SingleThreadedRandomSource with the same signed-int rejection as BitRandomSource.
function flashRandom(seed){
  let state=(BigInt(seed)^25214903917n)&281474976710655n;
  const next=bits=>{
    state=(state*25214903917n+11n)&281474976710655n;
    return Number(state>>BigInt(48-bits));
  };
  return {
    float:()=>next(24)/16777216,
    int(bound){
      if((bound&(bound-1))===0)return Math.floor(bound*next(31)/2147483648);
      let sample,mod;
      do{sample=next(31);mod=sample%bound;}while(sample-mod+bound-1>2147483647);
      return mod;
    }
  };
}
function nativeSine(angle){
  const i=Math.trunc(angle*sinScale+.5)&65535;
  return i===0||i===32768?0:i===16384?1:f(Math.sin(i/sinScale));
}
export function flashFrame(pitch,yaw){
  const x=pitch*rad,y=yaw*rad;
  const a=Math.sin(y),b=Math.cos(y),c=Math.sin(x),d=Math.cos(x);
  // R_y(180-yaw) * R_x(-90-pitch): texcoord X, direction to its plane, texcoord Z.
  return {right:[-b,0,-a],dir:[-a*d,-c,b*d],up:[-a*c,d,b*c]};
}
export class EndFlashState{
  constructor(){
    this.seed=0;this.offset=this.duration=0;
    this.xAngle=this.yAngle=0;
    this.oldIntensity=this.intensity=0;
    this.frame=flashFrame(0,0);
    this.sound=null;
  }
  calculate(clock){
    const seed=Math.trunc(clock/DAY);
    if(seed!==this.seed){
      const rng=flashRandom(seed);
      rng.float();
      this.offset=rng.int(201);
      this.duration=100+rng.int(Math.min(380,DAY-this.offset)-99);
      this.xAngle=f(f(rng.float()*70)-60);
      this.yAngle=f(f(rng.float()*360)-180);
      this.frame=flashFrame(this.xAngle,this.yAngle);
      this.seed=seed;
    }
    const age=clock%DAY-this.offset;
    return this.duration>0&&age>=0&&age<=this.duration
      ?nativeSine(f(f(age*f(Math.PI))/this.duration)):0;
  }
  prime(clock){
    // Reconstruct renderer-only state from the saved simulation clock, no duplicate sound on reload.
    this.oldIntensity=this.calculate(Math.max(0,clock-1));
    this.intensity=this.calculate(clock);
  }
  tick(clock,onSound){
    this.oldIntensity=this.intensity;
    this.intensity=this.calculate(clock);
    if(this.intensity>0&&this.oldIntensity<=0)
      this.sound={at:clock+soundDelay,dir:this.frame.dir};
    if(this.sound&&clock>=this.sound.at){
      const {dir}=this.sound;
      this.sound=null;
      onSound?.(dir);
    }
  }
  strength(partial){
    return f(this.oldIntensity+f(f(partial)*f(this.intensity-this.oldIntensity)));
  }
}
