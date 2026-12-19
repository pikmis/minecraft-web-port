// Strategy.createForBlockStates, SimpleBitStorage, PalettedContainer.
// Section-local indices only. Global registry ids are not yet available.
export class LevelChunkSection {
  palette = ["minecraft:air"];
  bits = 0;
  nonEmptyBlockCount = 0;
  get(i) {
    if (!this.bits) return this.palette[0];
    const word = this.words[Math.floor(i / this.perWord)];
    return this.palette[
      Number((word >> BigInt((i % this.perWord) * this.bits)) & this.mask)
    ];
  }
  write(i, n) {
    const slot = Math.floor(i / this.perWord),
      shift = BigInt((i % this.perWord) * this.bits);
    this.words[slot] =
      (this.words[slot] & ~(this.mask << shift)) | (BigInt(n) << shift);
  }
  set(i, state) {
    const old = this.get(i);
    if (old === state) return;
    let n = this.palette.indexOf(state);
    if (n < 0) {
      n = this.palette.length;
      if (n >= 2 ** this.bits) {
        if (n >= 256) throw Error("GlobalPalette");
        const previous = Array.from({ length: 4096 }, (_, j) => this.get(j));
        this.bits = Math.max(4, this.bits + 1);
        this.perWord = Math.floor(64 / this.bits);
        this.mask = (1n << BigInt(this.bits)) - 1n;
        this.words = new BigUint64Array(Math.ceil(4096 / this.perWord));
        if (n > 1)
          previous.forEach((v, j) => this.write(j, this.palette.indexOf(v)));
      }
      this.palette.push(state);
    }
    this.nonEmptyBlockCount +=
      Number(old === "minecraft:air") - Number(state === "minecraft:air");
    this.write(i, n);
  }
}
const index = (x, y, z) => ((y & 15) << 8) | ((z & 15) << 4) | (x & 15);
export class LevelChunk {
  sections = new Map();
  getBlockState(x, y, z) {
    return this.sections.get(y >> 4)?.get(index(x, y, z)) ?? "minecraft:air";
  }
  setBlockState(x, y, z, value) {
    let section = this.sections.get(y >> 4);
    if (!section) {
      section = new LevelChunkSection();
      this.sections.set(y >> 4, section);
    }
    section.set(index(x, y, z), value);
  }
}
export class FlatLevelSource {
  constructor({ settings, dimension }) {
    this.minY = dimension.min_y;
    this.layers = settings.layers
      .flatMap(({ block, height }) => Array(height).fill(block))
      .slice(0, dimension.height);
  }
  getSpawnHeight() {
    return this.minY + this.layers.length;
  }
  fillFromNoise() {
    // All columns in FlatLevelSource are identical before features. Clone packed storage, never share mutable sections.
    if (this.template) {
      const copy = new LevelChunk();
      for (const [index, section] of this.template.sections) {
        const clone = Object.assign(new LevelChunkSection(), section);
        clone.palette = section.palette.slice();
        clone.words = section.words?.slice();
        copy.sections.set(index, clone);
      }
      return copy;
    }
    const chunk = new LevelChunk();
    this.layers.forEach((state, i) => {
      for (let x = 0; x < 16; x++)
        for (let z = 0; z < 16; z++)
          chunk.setBlockState(x, this.minY + i, z, state);
    });
    this.template = chunk;
    return this.fillFromNoise();
  }
}
// Mth.getSeed -> SingleThreadedRandomSource.next -> WeightedList.getRandomOrThrow
function sample(x, y, z, bound) {
  let seed =
    BigInt(Math.imul(x, 3129871)) ^ (BigInt(z) * 116129781n) ^ BigInt(y);
  seed = BigInt.asIntN(64, seed * seed * 42317861n + seed * 11n) >> 16n;
  let s = seed ^ 25214903917n,
    r;
  do {
    s = (s * 25214903917n + 11n) & 281474976710655n;
    r = Number(s >> 17n);
    if (!(bound & (bound - 1))) return Math.floor((bound * r) / 2147483648);
  } while (((r - (r % bound) + bound - 1) | 0) < 0);
  return r % bound;
}
const path = (s) => s.replace(/^minecraft:/, "");
export class BlockModels {
  constructor({ models, states, textures }) {
    this.variants = new Map();
    this.stairShapes=new Map();
    this.particles=new Map();
    for (const [id, state] of Object.entries(states)) {
      for (const [properties, values] of Object.entries(state.variants)) {
        const variants = [].concat(values).map((v) => {
          const bindings = {};
          let elements;
          for (let name = v.model; name;) {
            const obj = models[path(name)];
            elements ??= obj.elements;
            for (let [k, value] of Object.entries(obj.textures || {}))
              bindings[k] ??= value;
            name = obj.parent;
          }
          if(!this.particles.has(id)){
            let sprite=bindings.particle;
            while(sprite?.startsWith("#"))sprite=bindings[sprite.slice(1)];
            if(sprite)this.particles.set(id,textures.indexOf(path(sprite)));
          }
          const faces = [];
          for (const part of elements ?? []) {
            const stair=id.endsWith("_stairs");
            let bounds;
            const torch=["minecraft:torch","minecraft:soul_torch","minecraft:copper_torch"].includes(id);
            if(torch)bounds=[...part.from,...part.to].map(n=>n/16);
            if(stair){
              // Blockstate rotations act about the centre, X before Y.
              const transform=([x,y,z])=>{
                if(v.x===180){y=16-y;z=16-z;}
                for(let n=0;n<v.y;n+=90)[x,z]=[16-z,x];
                return [x,y,z];
              };
              const a=transform(part.from),b=transform(part.to);
              bounds=[...a.map((n,i)=>Math.min(n,b[i])/16),...a.map((n,i)=>Math.max(n,b[i])/16)];
            }
            const powderSnow = id === "minecraft:powder_snow";
            if (!torch && !stair && !powderSnow && !id.endsWith("_slab") && (
              part.from.some((a) => a !== 0) ||
              part.to.some(
                (a, i) => a !== 16 && !(id === "minecraft:snow" && i === 1),
              )
            ))
              throw Error(v.model);
            for (const [dir, face] of Object.entries(part.faces)) {
              // Render the outer side of each 0.002-unit shell plate.
              if (powderSnow && dir !== face.cullface) continue;
              let texture = face.texture;
              while (texture.startsWith("#"))
                texture = bindings[texture.slice(1)];
              let layer = textures.indexOf(path(texture));
              if (layer < 0) throw Error(texture);
              if(stair){
                const compass=["north","east","south","west"];
                let side=v.x===180?({up:"down",down:"up",north:"south",south:"north"}[dir]??dir):dir;
                if(compass.includes(side))side=compass[(compass.indexOf(side)+(v.y??0)/90)%4];
                const [x,y,z,X,Y,Z]=bounds.map(n=>16*n);
                const uv={down:[x,16-Z,X,16-z],up:[x,z,X,Z],north:[16-X,16-Y,16-x,16-y],
                  south:[x,16-Y,X,16-y],west:[z,16-Y,Z,16-y],east:[16-Z,16-Y,16-z,16-y]}[side];
                faces.push({dir:side,layer,uv,cullface:face.cullface?side:null,rotation:0,bounds,base:y/16,height:Y/16});
                continue;
              }
              faces.push({
                ...face,bounds,shadeUp:part.shade_direction_override==="up",
                base:part.from[1]/16,
                height: part.to[1] / 16,
                dir,
                layer,
                rotation: (v.y ?? 0) / 90,
              });
            }
          }
          if(id.endsWith("_stairs")&&!this.stairShapes.has(properties))
            this.stairShapes.set(properties,[...new Set(faces.map(f=>f.bounds))]);
          return { faces, weight: v.weight ?? 1 };
        });
        this.variants.set(id + "[" + properties + "]", {
          variants,
          total: variants.reduce((a, v) => a + v.weight, 0),
        });
      }
    }
  }
  select(
    id,
    x,
    y,
    z,
    properties = id.endsWith("_stairs")?"facing=east,half=bottom,shape=straight":id.endsWith("_slab")?"type=bottom":id === "minecraft:snow"
      ? "layers=1"
      : id === "minecraft:deepslate"
        ? "axis=y"
        : ["minecraft:grass_block", "minecraft:mycelium", "minecraft:podzol"].includes(id)
          ? "snowy=false"
          : "",
  ) {
    let entry = this.variants.get(id + "[" + properties + "]");
    if (!entry) {
      this.missing ??= new Set();
      this.missing.add(id + "[" + properties + "]");
      entry = this.variants.get("minecraft:stone[]");
    }
    const { variants, total } = entry;
    if (variants.length === 1) return variants[0].faces;
    let n = sample(x, y, z, total);
    return variants.find((v) => (n -= v.weight) < 0).faces;
  }
}
