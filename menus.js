import {stackPayloadEquals} from "./item-results.js";

const STATION_TITLES={
  blast_furnace:"container.blast_furnace",
  smoker:"container.smoker",
  stonecutter:"container.stonecutter",
  grindstone:"container.grindstone_title",
  smithing:"container.upgrade",
  dispenser:"container.dispenser",
  dropper:"container.dropper",
  hopper:"container.hopper",
  brewing_stand:"container.brewing",
  enchanting_table:"container.enchant",
  beacon:"container.beacon",
  cartography_table:"container.cartography_table",
  loom:"container.loom",
  crafter:"container.crafter_title",
  villager:"entity.minecraft.villager"
};
const VILLAGER_TRADES=[
  {a:{id:"minecraft:emerald",n:1},b:null,out:{id:"minecraft:bread",n:6}},
  {a:{id:"minecraft:coal",n:15},b:null,out:{id:"minecraft:emerald",n:1}},
  {a:{id:"minecraft:iron_ingot",n:4},b:null,out:{id:"minecraft:emerald",n:1}},
  {a:{id:"minecraft:emerald",n:3},b:null,out:{id:"minecraft:iron_pickaxe",n:1}},
  {a:{id:"minecraft:emerald",n:18},b:null,out:{id:"minecraft:diamond_pickaxe",n:1}},
  {a:{id:"minecraft:emerald",n:1},b:null,out:{id:"minecraft:arrow",n:16}}
];

const TRIM_MINERALS={
  "minecraft:amethyst_shard":"amethyst","minecraft:copper_ingot":"copper","minecraft:diamond":"diamond",
  "minecraft:emerald":"emerald","minecraft:gold_ingot":"gold","minecraft:iron_ingot":"iron",
  "minecraft:lapis_lazuli":"lapis","minecraft:netherite_ingot":"netherite","minecraft:quartz":"quartz",
  "minecraft:redstone":"redstone","minecraft:resin_brick":"resin"
};
const PYRAMID_BLOCKS=new Set(["minecraft:iron_block","minecraft:gold_block","minecraft:emerald_block","minecraft:diamond_block","minecraft:netherite_block"]);
const BEACON_EFFECTS=["speed","haste","resistance","jump_boost","strength"];

export function isBoxChest(id){
  return id==="minecraft:trapped_chest"||id==="minecraft:ender_chest"||id==="minecraft:copper_chest"||id?.endsWith("_copper_chest");
}

export function stationKindForBlock(id){
  if(id==="minecraft:stonecutter")return "stonecutter";
  if(id==="minecraft:grindstone")return "grindstone";
  if(id==="minecraft:smithing_table")return "smithing";
  if(id==="minecraft:dispenser")return "dispenser";
  if(id==="minecraft:dropper")return "dropper";
  if(id==="minecraft:hopper")return "hopper";
  if(id==="minecraft:brewing_stand")return "brewing_stand";
  if(id==="minecraft:enchanting_table")return "enchanting_table";
  if(id==="minecraft:beacon")return "beacon";
  if(id==="minecraft:cartography_table")return "cartography_table";
  if(id==="minecraft:loom")return "loom";
  if(id==="minecraft:crafter")return "crafter";
  return null;
}

export function beaconLevels(scene,[bx,by,bz]){
  let levels=0;
  for(let r=1;r<=4;r++){
    let ok=true;
    for(let dx=-r;dx<=r&&ok;dx++)for(let dz=-r;dz<=r&&ok;dz++){
      if(!PYRAMID_BLOCKS.has(scene.block(bx+dx,by-r,bz+dz)))ok=false;
    }
    if(ok)levels=r;else break;
  }
  return levels;
}

export function countBookshelves(scene,[ex,ey,ez]){
  let count=0;
  for(let dx=-2;dx<=2;dx++)for(let dy=0;dy<=1;dy++)for(let dz=-2;dz<=2;dz++){
    if(Math.abs(dx)!==2&&Math.abs(dz)!==2)continue;
    if(scene.block(ex+dx,ey+dy,ez+dz)==="minecraft:bookshelf"&&scene.block(ex+Math.trunc(dx/2),ey+dy,ez+Math.trunc(dz/2))==="minecraft:air")count++;
  }
  return Math.min(15,count);
}

export function enchantingCosts(bookcases){
  const b=Math.min(15,bookcases);
  const selected=4+1+(b>>1)+Math.floor(b/2);
  return [Math.max(Math.floor(selected/3),1),Math.floor(selected*2/3)+1,Math.max(selected,b*2)];
}

function enchantmentsFor(id,tier,assets){
  if(assets.data.tools?.[id]||id.endsWith("_pickaxe")||id.endsWith("_axe")||id.endsWith("_shovel")||id.endsWith("_hoe"))
    return tier>=3?{efficiency:tier,unbreaking:2}:{efficiency:tier};
  if(id.endsWith("_sword"))return tier>=3?{sharpness:tier,unbreaking:2}:{sharpness:tier};
  if(id.endsWith("_bow"))return {power:tier};
  if(assets.data.armorStats?.[id])return tier>=3?{protection:tier,unbreaking:2}:{protection:tier};
  return {unbreaking:tier};
}

export function stationSlotLayout(station){
  const k=station.kind;
  if(k==="crafter")return Array.from({length:9},(_,i)=>[26+18*(i%3),17+18*Math.floor(i/3)]);
  if(k==="dispenser"||k==="dropper")
    return Array.from({length:9},(_,i)=>[62+18*(i%3),17+18*Math.floor(i/3)]);
  if(k==="hopper")return Array.from({length:5},(_,i)=>[44+18*i,20]);
  if(k==="stonecutter")return [[20,33],[143,33]];
  if(k==="grindstone")return [[49,19],[49,40],[129,34]];
  if(k==="smithing")return [[8,48],[26,48],[44,48],[98,48]];
  if(k==="brewing_stand")return [[56,51],[79,58],[102,51],[79,17],[17,17]];
  if(k==="enchanting_table")return [[15,47],[35,47]];
  if(k==="beacon")return [[136,110]];
  if(k==="cartography_table")return [[15,15],[15,52],[145,39]];
  if(k==="loom")return [[13,26],[33,26],[23,45],[143,57]];
  if(k==="villager")return [[136,37],[162,37],[220,37]];
  return [];
}

export function stationDimensions(station){
  if(station.kind==="hopper")return {w:176,h:133,invX:8,invY:51,titleY:6,img:"menu_hopper",persistent:true};
  if(station.kind==="beacon")return {w:230,h:219,invX:36,invY:137,titleY:6,img:"menu_beacon",persistent:false};
  if(station.kind==="villager")return {w:276,h:166,invX:108,invY:84,titleY:6,img:"menu_villager",persistent:false};
  const imgKey=station.kind==="dropper"?"menu_dispenser":("menu_"+station.kind);
  const persistent=station.kind==="dispenser"||station.kind==="dropper"||station.kind==="crafter"||station.kind==="brewing_stand";
  return {w:176,h:166,invX:8,invY:84,titleY:6,img:imgKey,persistent};
}

// StonecutterScreen: a 4 x 3 viewport of 16 x 18 recipe buttons.
const STONE_VIEW={x:52,y:15,w:64,h:54,columns:4,cellW:16,rowH:18,gap:3,barW:12,thumbH:15};
const stoneMax=s=>Math.max(0,Math.ceil((s.options?.length??0)/STONE_VIEW.columns)*STONE_VIEW.rowH-STONE_VIEW.h);
const stoneTop=(s,height)=>((height-stationDimensions(s).h)>>1)+STONE_VIEW.y;
const stoneScroll=(s,next)=>s.stoneScroll=Math.min(stoneMax(s),Math.max(0,next));
export function wheelStonecutter(s,mx,my,width,height,notches){
  const {x,w,h,gap,barW,rowH}=STONE_VIEW,left=((width-stationDimensions(s).w)>>1)+x,top=stoneTop(s,height);
  if(!stoneMax(s)||mx<left||mx>=left+w+gap+barW||my<top||my>=top+h)return false;
  stoneScroll(s,(s.stoneScroll??0)+notches*rowH);return true;
}
export function dragStonecutter(s,my,height,leftHeld){
  const last=s.stoneDragY;
  if(last==null)return;
  if(!leftHeld){s.stoneDragY=null;return;}
  const top=stoneTop(s,height),{h,thumbH}=STONE_VIEW,max=stoneMax(s);
  stoneScroll(s,my<top?0:my>top+h?max:(s.stoneScroll??0)+(my-last)*max/(h-thumbH));
  s.stoneDragY=my;
}

export function updateStationResult(station,scene,assets){
  const k=station.kind,g=scene.grid;
  if(k==="stonecutter"){
    const input=g[0]??null,previous=station.stoneViewSource??null;
    if(input!==previous){
      // Screen refreshes for a changed item or payload, but not a count-only change.
      if(!stackPayloadEquals(previous,input)){station.stoneScroll=0;station.stoneDragY=null;}
      station.stoneViewSource=input;
    }
    const id=input?.id,list=id?(assets.data.stonecutting?.[id]??[]):[];
    // StonecutterMenu.setupRecipeList: a new ingredient type needs a fresh choice.
    if(station.stoneInput!==id||station.selected>=list.length)station.selected=-1;
    station.stoneInput=id;
    station.options=list;
    const pick=list[station.selected];
    g[1]=pick?{id:pick[0],n:pick[1]}:null;
  }else if(k==="grindstone"){
    const [a,b]=g,src=a??b;
    station.grindXp=0;
    g[2]=null;
    if(!src||a?.n>1||b?.n>1)return;
    const c={...src.components},book=src.id==="minecraft:enchanted_book";
    const curses={};
    let cost=0,enchanted=!!c.enchanted;
    for(const input of [a,b]){
      const comp=input?.components;
      for(const [name,n] of Object.entries(comp?.stored_enchantments??comp?.enchantments??{})){
        enchanted=true;
        if(name==="binding_curse"||name==="vanishing_curse")curses[name]=n;
        else{
          const min=assets.data.vaultEnchants?.[name]?.min_cost;
          if(min)cost+=min.base+(n-1)*min.per_level_above_first;
        }
      }
    }
    const result={...src,n:1};
    if(a&&b){
      if(a.id!==b.id)return;
      const [limit,max]=assets.data.stats[a.id]??[];
      if(max)result.damage=Math.max(0,(a.damage??0)+(b.damage??0)-max-Math.floor(max*.05));
      else if(limit>=2&&JSON.stringify(a.components)===JSON.stringify(b.components))result.n=2;
      else return;
    }else if(!enchanted)return;
    delete c.enchanted;delete c.enchantments;delete c.stored_enchantments;delete c.repair_cost;
    const count=Object.keys(curses).length;
    if(count){
      c[book?"stored_enchantments":"enchantments"]=curses;
      c.repair_cost=2**count-1;
    }else if(book)result.id="minecraft:book";
    result.components=Object.keys(c).length?c:undefined;
    g[2]=result;
    station.grindXp=Math.ceil(cost/2);
  }else if(k==="smithing"){
    const [tpl,base,add]=g;
    g[3]=null;
    if(!tpl||!base||!add)return;
    const tr=assets.data.smithing?.find(([t,b,a])=>t.includes(tpl.id)&&b.includes(base.id)&&a.includes(add.id));
    if(tr){
      g[3]={...base,id:tr[3],n:1};
      return;
    }
    if(tpl.id.endsWith("_armor_trim_smithing_template")&&TRIM_MINERALS[add.id]&&assets.data.armorStats?.[base.id]){
      const pattern=tpl.id.replace("minecraft:","").replace(/_armor_trim_smithing_template$/,""),material=TRIM_MINERALS[add.id];
      const c=base.components??{},key=c["minecraft:trim"]!=null?"minecraft:trim":"trim",old=c[key];
      const bare=id=>typeof id==="string"?id.replace(/^minecraft:/,""):id;
      // The exact same registry pair is not a smithing result (no inputs are spent).
      if(bare(old?.pattern)===pattern&&bare(old?.material)===material)return;
      const format=(id,previous)=>key==="minecraft:trim"||(typeof previous==="string"&&previous.includes(":"))?"minecraft:"+id:id;
      const components={...c,[key]:{pattern:format(pattern,old?.pattern),material:format(material,old?.material)}};
      if(key==="minecraft:trim")delete components.trim;
      g[3]={...base,n:1,components};
    }
  }else if(k==="cartography_table"){
    const [a,b]=g;
    g[2]=null;
    if(a?.id==="minecraft:filled_map"){
      const c=a.components??{};
      if(b?.id==="minecraft:map")g[2]={...a,n:2};
      else if(!c.locked&&b?.id==="minecraft:paper"&&(c.scale??0)<4)
        g[2]={...a,n:1,components:{...c,scale:(c.scale??0)+1}};
      else if(!c.locked&&b?.id==="minecraft:glass_pane")
        g[2]={...a,n:1,components:{...c,locked:true}};
    }
  }else if(k==="loom"){
    const [banner,dye]=g;
    if(banner?.id?.endsWith("_banner")&&dye?.id?.endsWith("_dye")){
      const col=dye.id.replace("minecraft:","").replace(/_dye$/,"");
      g[3]={id:"minecraft:"+col+"_banner",n:1,components:{...banner.components,pattern:g[2]?.id??col}};
    }else g[3]=null;
  }else if(k==="villager"){
    const trade=VILLAGER_TRADES[station.selected??0];
    const [a,b]=g;
    const okA=trade&&a?.id===trade.a.id&&a.n>=trade.a.n;
    const okB=!trade?.b||(b?.id===trade.b.id&&b.n>=trade.b.n);
    g[2]=okA&&okB?{...trade.out}:null;
  }
}

export function takeStationOutput(station,scene,assets,slotIdx,shift,moveStack,putStack){
  const g=scene.grid,t=g[slotIdx-36];
  if(!t)return false;
  if(station.kind==="grindstone"){
    if(shift){
      if(moveStack(t))return false;
    }else{
      if(scene.cursor&&(scene.cursor.id!==t.id||scene.cursor.n+t.n>(assets.data.stats[t.id]?.[0]??64)||
        JSON.stringify(scene.cursor.components)!==JSON.stringify(t.components)))return false;
      scene.cursor={...t,n:t.n+(scene.cursor?.n??0)};
    }
    g[slotIdx-36]=null;
  }else if(station.kind==="smithing"){
    // Each smithing preview is one item; a failed move must leave all three inputs intact.
    if(shift){
      if(moveStack(t))return false;
    }else{
      const carried=scene.cursor,max=assets.data.stats?.[t.id]?.[0]??64;
      if(carried&&(!stackPayloadEquals(carried,t)||carried.n+t.n>max))return false;
      scene.cursor={...t,n:t.n+(carried?.n??0)};
    }
    g[slotIdx-36]=null;
  }else if(shift)putStack(slotIdx,moveStack(t));
  else if(!scene.cursor||(scene.cursor.id===t.id&&scene.cursor.n+t.n<=64)){
    scene.cursor={...t,n:t.n+(scene.cursor?.n??0)};
    g[slotIdx-36]=null;
  }else return true;
  const k=station.kind;
  const dec=idx=>{if(g[idx])g[idx]=g[idx].n>1?{...g[idx],n:g[idx].n-1}:null;};
  if(k==="stonecutter")dec(0);
  else if(k==="grindstone"){
    dec(0);dec(1);
    const half=station.grindXp;
    if(half>0){
      const [x,y,z]=station.pos;
      let amount=half+Math.floor(Math.random()*half);
      while(amount>0){
        const xp=[2477,1237,617,307,149,73,37,17,7,3,1].find(v=>v<=amount);
        scene.xpOrbs.push({xp,x:x+.5,y:y+.5,z:z+.5,age:0,pickupDelay:0,dx:Math.random()*.4-.2,dy:Math.random()*.4,dz:Math.random()*.4-.2});
        amount-=xp;
      }
    }
  }
  else if(k==="smithing"){dec(0);dec(1);dec(2);}
  else if(k==="cartography_table"){dec(0);dec(1);}
  else if(k==="loom"){dec(0);dec(1);}
  else if(k==="villager"){
    const tr=VILLAGER_TRADES[station.selected??0];
    const sub=(idx,n)=>{if(g[idx])g[idx]=g[idx].n>n?{...g[idx],n:g[idx].n-n}:null;};
    if(tr){sub(0,tr.a.n);if(tr.b)sub(1,tr.b.n);}
  }
  updateStationResult(station,scene,assets);
  return true;
}

export function renderStationExtras(station,scene,assets,x,y,ctx,area,drawItem,text,lang){
  const k=station.kind;
  if(k==="stonecutter"){
    const v=STONE_VIEW,left=x+v.x,top=y+v.y,bar=left+v.w+v.gap;
    const list=station.options??[],offset=Math.trunc(station.stoneScroll??0),max=stoneMax(station);
    ctx.save();ctx.beginPath();ctx.rect(left,top,v.w,v.h);ctx.clip();
    for(let idx=0;idx<list.length;idx++){
      const bx=left+(idx%v.columns)*v.cellW,by=top+Math.floor(idx/v.columns)*v.rowH-offset;
      if(by+v.rowH<=top||by>=top+v.h)continue;
      ctx.fillStyle=idx===station.selected?"#60a0ff80":"#00000028";
      ctx.fillRect(bx,by,v.cellW,v.rowH);
      drawItem(list[idx][0],bx,by+1);
    }
    ctx.restore();
    area(left,top,v.w,v.h,(_action,px,button,py)=>{
      if(button!==0)return;
      const row=Math.floor((py-top+Math.trunc(station.stoneScroll??0))/v.rowH);
      const idx=row*v.columns+Math.floor((px-left)/v.cellW);
      if(station.options?.[idx]){station.selected=idx;updateStationResult(station,scene,assets);}
    });
    const thumb=assets.images[max?"stonecutter_scroller":"stonecutter_scroller_disabled"];
    if(thumb)ctx.drawImage(thumb,bar,top+(max?Math.trunc(offset*(v.h-v.thumbH)/max):0));
    if(max)area(bar,top,v.barW,v.h,(_action,_px,button,py)=>{
      if(button===0)station.stoneDragY=py; // Pressing elsewhere on the track does not jump.
    });
  }else if(k==="enchanting_table"){
    const target=scene.grid[0],lapis=scene.grid[1];
    const canEnchant=target&&(assets.data.stats?.[target.id]||assets.data.tools?.[target.id]||assets.data.armorStats?.[target.id])&&!target.components?.enchanted;
    const shelves=countBookshelves(scene,station.pos);
    const costs=enchantingCosts(shelves);
    station.bookcases=shelves;
    station.costs=costs;
    for(let tier=1;tier<=3;tier++){
      const bx=x+60,by=y+14+(tier-1)*19,cost=costs[tier-1];
      const enoughLapis=lapis?.id==="minecraft:lapis_lazuli"&&lapis.n>=tier;
      const enoughXp=scene.creative||(scene.level??0)>=cost;
      const active=canEnchant&&enoughLapis&&enoughXp;
      ctx.fillStyle=active?"#68548a":"#3b3048";
      ctx.fillRect(bx,by,108,19);
      text(String(cost),bx+94,by+6,active?"label":"duration");
      text(Object.keys(enchantmentsFor(target?.id??"",tier,assets))[0]+" "+tier,bx+6,by+6);
      area(bx,by,108,19,b=>{
        if(b===0&&active){
          const ench=enchantmentsFor(target.id,tier,assets);
          scene.grid[0]={...target,components:{...target.components,enchanted:tier,enchantments:ench}};
          if(lapis.n>tier)scene.grid[1]={...lapis,n:lapis.n-tier};else scene.grid[1]=null;
          if(!scene.creative)scene.level=Math.max(0,(scene.level??0)-tier);
          scene.localSound("block.enchantment_table.use",station.pos,1,1);
        }
      });
    }
  }else if(k==="beacon"){
    const lvl=beaconLevels(scene,station.pos);
    station.levels=lvl;
    const pay=scene.grid[0];
    const validPay=pay&&["minecraft:iron_ingot","minecraft:gold_ingot","minecraft:emerald","minecraft:diamond","minecraft:netherite_ingot"].includes(pay.id);
    for(const [idx,eff] of BEACON_EFFECTS.entries()){
      const bx=x+36+idx*24,by=y+26;
      const unlocked=lvl>=Math.ceil((idx+1)/2)||(idx===4&&lvl>=4);
      const selected=station.effect===eff;
      ctx.fillStyle=selected?"#55cc99":unlocked?"#787878":"#383838";
      ctx.fillRect(bx,by,20,20);
      text(eff.slice(0,3).toUpperCase(),bx+2,by+6);
      area(bx,by,20,20,b=>{if(b===0&&unlocked)station.effect=eff;});
    }
    const okx=x+164,oky=y+107;
    const canApply=lvl>0&&station.effect&&(validPay||scene.creative);
    ctx.fillStyle=canApply?"#40aa50":"#444444";
    ctx.fillRect(okx,oky,22,22);
    text("OK",okx+4,oky+7);
    area(okx,oky,22,22,b=>{
      if(b===0&&canApply){
        if(!scene.creative&&pay){if(pay.n>1)scene.grid[0]={...pay,n:pay.n-1};else scene.grid[0]=null;}
        scene.beaconEffect={effect:station.effect,levels:lvl,pos:station.pos};
        scene.effects?.set?.("minecraft:"+station.effect,{duration:180,amplifier:lvl>=4?1:0});
      }
    });
  }else if(k==="villager"){
    for(const [idx,tr] of VILLAGER_TRADES.entries()){
      const bx=x+5,by=y+18+idx*20;
      ctx.fillStyle=idx===(station.selected??0)?"#6090c080":"#00000028";
      ctx.fillRect(bx,by,88,20);
      drawItem(tr.a.id,bx+2,by+2);
      text(String(tr.a.n),bx+18,by+8);
      drawItem(tr.out.id,bx+68,by+2);
      text(String(tr.out.n),bx+56,by+8);
      area(bx,by,88,20,b=>{if(b===0){station.selected=idx;updateStationResult(station,scene,assets);}});
    }
  }
}

export function stationTitleKey(station){
  return STATION_TITLES[station.kind]??"container.inventory";
}
