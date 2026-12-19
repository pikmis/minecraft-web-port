import {emitChorusTrace,stepChorusTrace,chorusTraceSize,chorusTraceLight} from "./chorus-trace26.js";
import {resetCampfireSmoke,indexCampfireSmoke,tickCampfireSmoke,drawCampfireSmoke} from "./campfire-smoke-worker.js";
import {restoreCampfireCooking,useCampfireFood,spillCampfireFood,tickCampfireCooking} from "./campfire-cook-worker.js";
import {drawSpectralGlow} from "./overworld-render-worker-glow.js";
import {PROJECTILE_SHIELD_BLOCK} from "./player-shield-pierce-worker.js";
import {shieldSourceInFront} from "./player-shield-angle-worker.js";
import {shieldItemWear} from "./player-shield-wear-worker.js";
import {shieldReady,shieldRaiseTicks,tickShieldCooldowns,afterBlockedShieldHit} from "./player-shield-worker.js";
import {drawDragonDissolveEyes,DRAGON_DISSOLVE_SKINS} from "./dragon-respawn-worker-dissolve.js";
import {drawDragonDeathRays} from "./dragon-respawn-worker-rays.js";
import {tickDragonExplosionFX,drawDragonExplosionFX} from "./dragon-respawn-worker-particles.js";
import {endFightSound} from "./dragon-respawn-worker-sound.js";
import {restoreBubbleColumns,bubbleColumnStateAt,noteBubbleColumnBlock,tickBubbleColumns} from "./bubble-block-worker.js";
import {playerEyesInRisingBubble} from "./boat-bubble-air-worker.js";
import {emitBubbleColumnVisuals,stepBubbleColumnDebris} from "./bubble-particle-worker.js";
import {emitSurfaceBubbleContact,stepSurfaceContactParticle} from "./bubble-surface-splash-worker.js";
import {clipMountedWaterBoatHoriz} from "./boat-water-collision-worker.js";
import {tryDismountBoatToShore} from "./boat-dismount-worker.js";
import {launchRocket,tickFireworks,tickSpark} from "./fireworks.js";
import {drawFenceSelection} from "./overworld-render-worker-selection.js";
import {blockItemUse,stackPayloadEquals} from "./item-results.js";
import {stackLimit,tickHopper} from "./container-transfer.js";
import {spawnZombieEggOffspring} from "./mob-age-direct-worker.js";
import {entityNameProjection,nameTag} from "./entity-name.js";
import {tickImmersedDownBubblePlayer} from "./boat-bubble-player-down-worker.js";
import {tickImmersedUpBubblePlayer} from "./boat-bubble-player-worker.js";
import {useMobLead,useFenceLead,releaseLead,loseLeadAnchor} from "./lead.js";
import {placeVehicle,tickVehicles,mountedControlledMinecart,restoreRidingMinecart,restoreRidingBoat} from "./vehicles.js";
import {ejectPlainMinecart} from "./minecart-activator.js";
import {DecorationTextures,readPlacedEntities,pickPlaced,pickPlacedStack,placePlacedEntity,usePlaced,attackPlaced,tickPlaced} from "./placed-entities.js";
import {mountedStillBoatPaddle} from "./boat-paddle-worker.js";
import {openVault,tickVaults} from "./vaults.js";
import {mountedSurfaceBoatVelocity} from "./boat-surface-worker.js";
import {restoreDownBubbleColumns,readBubbleColumnWithDown,noteDownBubbleColumnBlock,tickDownBubbleColumns} from "./bubble-down-worker.js";
import {applyDrink,brewTick} from "./brewing.js";
import {mountedStillBoatSteer} from "./boat-steer-worker.js";
import {tickDiscs,ejectDisc} from "./jukebox.js";
import {combinedCalmBoatDrive} from "./boat-paddle-turn-worker.js";
import {bootStep,tickFrost,smash as maceSmash} from "./gear-effects.js";
import {mountedPassiveCurrentBoat} from "./boat-current-worker.js";
import {useRod,tickHook} from "./fishing.js";
import {useEye,tickEyes,teleportEgg} from "./ender-eye.js";
import {tickFight} from "./end-fight.js";
import {beginDragonDefeat} from "./dragon-respawn-worker-death.js";
import {EndFlashState} from "./end-sky.js";
import {placeCrystal,crystalHit,breakCrystal,bottleCloud} from "./crystals.js";
import {createMap,readMaps,updateMap} from "./maps.js";
import {isBundle,dropBundle} from "./bundles.js";
import {isBed,bedAt,bedBoxes,placeBed,useBed,tickBed,bedExit} from "./beds.js";
import {isGrowable,indexGrowable,restoreGrowables,growPlant,tickGrowables} from "./growth.js";
import {tickWeather,strikeLightning} from "./weather.js";
import {isCoralPlant,coralBoxes,placeCoral,scheduleCoralDie,restoreCorals,tickCorals} from "./corals.js";
import {applyToolAction,damageTool,indexFarmland,restoreFarmland,tickFarmland,farmlandTrample,indentedCanSurvive,updateIndentedBelow} from "./tool-actions.js";
import {notify as notifySignal,isLamp,control,placeControl,controlBoxes,switchControl,updateControls,tickControls,restoreDetectorRails,tickDetectorRails,isRedstoneWire,isRepeater,useRepeater} from "./signals.js";
import {isFunctional,isPiston,isDispenser,placeFunctional,functionalBoxes,useFunctional,functionalLight,tickDispensers,tickCrafter} from "./functional-blocks.js";
import {isRail,updateRailNetwork,extraBlockLight,extraBlockBoxes,defaultStateProps,placeExtraState,useExtraBlock,canWaterlog,isTransparentBlock} from "./all-blocks.js";
const ITEM_TO_BLOCK={"minecraft:wheat_seeds":"minecraft:wheat","minecraft:carrot":"minecraft:carrots","minecraft:potato":"minecraft:potatoes","minecraft:beetroot_seeds":"minecraft:beetroots","minecraft:melon_seeds":"minecraft:melon_stem","minecraft:pumpkin_seeds":"minecraft:pumpkin_stem","minecraft:torchflower_seeds":"minecraft:torchflower_crop","minecraft:pitcher_pod":"minecraft:pitcher_crop","minecraft:sweet_berries":"minecraft:sweet_berry_bush","minecraft:cocoa_beans":"minecraft:cocoa","minecraft:glow_berries":"minecraft:cave_vines"};
import {isShulker,makeShulker,shulkerBox,drawShulker,shulkerDrop} from "./shulkers.js";
import {indexCopper,restoreCopper,treatCopper,tickCopper} from "./copper.js";
import {barrelState,ladderState,ladderFacing,checkLadders,isLantern,isIndented,isCarvedPumpkin,isAnvil,isLightningRod,isCrystal,isCampfire,rodBoxes,anvilBoxes,crystalBoxes,hangingShape,supportsLantern,candleAt,candleState,candleParticles,shapeKind,thinBlock,tallBarrier,fullFace,parseDoor,doorAt,serializeDoor,placedDoor,doorBox,connectedShape} from "./shaped-blocks.js";
import { PORTAL, ignite, spendIgniter, restorePortals, tickPortal, queueDropPortal, updateFrame, animatePortals } from "./portals.js";
import { dimensionQuads } from "./dimension-models.js";
import { Animals } from "./animals.js";
import { MILK, MILK_TICKS, beginMilk, tickMilk } from "./milk-drink.js";
import { COW_MILK_HANDLED, collectCowMilk, findMilkTarget, hasEmptyBucket } from "./milk-cow.js";
import { DYE_HANDLED, isTaggedSheepDye, findDyeTarget, dyeSheep } from "./sheep-dye.js";
import { SHEEP_HANDLED, SHEARS, findShearTarget, shearSheep, sheepDeathDrops } from "./sheep.js";
import { play, blockSound } from "./audio.js";
import {isOrdinaryZombieVillagerContact} from "./mob-infection-worker.js";
import {tryZombieVillagerInfection} from "./mob-infection-complete-worker.js";
import {blocksZombieVillagerAppleFood,interactZombieVillagerCure,ZOMBIE_CURE_HANDLED} from "./mob-conversion-worker.js";
import {
  gateAt,gateSupported,gateFacing,gateAllowsUse,gateOutline,gateCollision,placeGate,
  toggleGate,updateGateWall,writeGateState,savedGateStates,gateQuads,gateSounds,
} from "./fence-gates.js";
import {createTrapdoor,placedTrapdoor,readSavedTrapdoors,trapdoorAt,trapdoorBox,
  trapdoorLightDampening,trapdoorManualUse,trapdoorQuads,trapdoorSound,trapdoorSupported,writeTrapdoorState} from "./trapdoors.js";
import { addPlayerStatusEffect, tickPlayerStatusEffects, slownessGroundScale, weakMeleeBase, readPlayerStatusEffects } from "./arrow-effects.js";
import {
  armorEnchantDefense, applyThorns, respirationAirRoll, hasAquaAffinity, depthStriderFactor,
  targetBonus, mendingRepair, meleeEnchantApply, lootingBonus, cookDropIfBurning, dropModifiers,
  bowEnchantParams, findArrowAmmo, consumeArrowAmmo, potionSpecFromComp,
  useSpear, equipMob, dropMobGear, armoredMobDamage, captureBucket, releaseBucket, boostMount, steeringFactor, useThrowable, interactMobItem, editBookItem,
} from "./enchant-combat.js";
import {resetFlatInhabited,tickFlatInhabited} from "./mob-inhabited-worker.js";
import {dropPickedUpZombieSword} from "./mob-pickup-drop-worker.js";
import {mountedDryBoatFriction,driveBoatOnLand} from "./boat-ice-worker.js";
import { BlockModels, FlatLevelSource } from "./level.js";
import {inscribedSign, pottery, useInscription, isDecor, isShelf, placeDecor, decorBoxes, decorSupports, decorQuads, useDecor } from "./decor.js";
import { isNativeCrystal, nativeCrystalQuads, nativeIcicleQuads, nativeMossCarpetQuads, isNativeDoublePlant, nativeDoublePlantQuads, isNativeAzalea, nativeAzaleaQuads, isNativeCaveVine, nativeCaveVineQuads, nativeLichenQuads, isNativeDripleaf, nativeDripleafQuads, nativePlantOffset, nativePlantTint } from "./native-icicle.js";
import { NoiseSource, noiseRadius } from "./noise.js";
import { generatedHandMesh } from "./native-held-item.js";
const air = "minecraft:air",
  range = 6,
  rad = Math.PI / 180;
const water = "minecraft:water",
  lava = "minecraft:lava",
  snow = "minecraft:snow";
const leafLitter="minecraft:leaf_litter";
// SegmentableBlock unions successive counterclockwise quadrants, then takes their bounds.
function leafLitterShape(facing,segments){
  const quadrants=[[0,0],[0,.5],[.5,.5],[.5,0]],start=["north","west","south","east"].indexOf(facing);
  let x0=1,z0=1,x1=0,z1=0;
  for(let i=0;i<segments;i++){
    const [x,z]=quadrants[(Math.max(0,start)+i)&3];
    x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x+.5);z1=Math.max(z1,z+.5);
  }
  return [x0,0,z0,x1,1/16,z1];
}
const glassBlock=id=>id==="minecraft:glass"||id==="minecraft:tinted_glass"||id.endsWith("_stained_glass");
const liquidBlock = (id) => id === water || id === lava;
const plants = new Set();
const torches=new Map([["minecraft:torch",14],["minecraft:copper_torch",14],["minecraft:soul_torch",10]]);
const nonSolidNether=new Set([PORTAL,"minecraft:end_portal",...("barrier light structure_void cave_air void_air bubble_column moving_piston fire soul_fire brown_mushroom red_mushroom crimson_roots warped_roots nether_sprouts crimson_fungus warped_fungus weeping_vines weeping_vines_plant twisting_vines twisting_vines_plant nether_wart").split(" ").map(n=>"minecraft:"+n)]);
// Mesh jobs always use the padded 384-cell stride. Build limits and
// native-state queries use the dimension's actual bounds instead.
const meshMin=t=>t.nether?-64:t.source.minY;
const solid = (id) => !nonSolidNether.has(id)&&!control(id)&&
  !torches.has(id)&&
  !plants.has(id) && !isNativeDoublePlant(id) && id !== air && !liquidBlock(id) && id !== snow;
const axes = {
  up: [0, 1, 0],
  down: [0, -1, 0],
  south: [0, 0, 1],
  north: [0, 0, -1],
  east: [1, 0, 0],
  west: [-1, 0, 0],
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function rotate([x, y, z], r) {
  while (r-- > 0) [x, z] = [-z, x];
  return [x, y, z];
}
// Dry foliage uses its own original colormap and biome overrides.
const dryFoliagePixels=new WeakMap();
function dryFoliageColor(map,biome){
  const override=biome.effects?.dry_foliage_color;
  if(override)return rgb(override);
  if(!map)return rgb("#5c3c32");
  let pixels=dryFoliagePixels.get(map);
  if(!pixels){
    const c=document.createElement("canvas");
    c.width=c.height=256;
    const g=c.getContext("2d");
    g.drawImage(map,0,0);
    dryFoliagePixels.set(map,pixels=g.getImageData(0,0,256,256).data);
  }
  const temp=Math.min(1,Math.max(0,Math.fround(biome.temperature)));
  const rain=Math.min(1,Math.max(0,Math.fround(biome.downfall)))*temp;
  const offset=(Math.trunc((1-rain)*255)*256+Math.trunc((1-temp)*255))*4;
  return [pixels[offset]/255,pixels[offset+1]/255,pixels[offset+2]/255];
}
function loadColor(map, biome) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.drawImage(map, 0, 0);
  const temp = Math.min(1, Math.max(0, Math.fround(biome.temperature))),
    rain = Math.min(1, Math.max(0, Math.fround(biome.downfall))) * temp;
  return [
    ...g.getImageData(
      Math.trunc((1 - temp) * 255),
      Math.trunc((1 - rain) * 255),
      1,
      1,
    ).data,
  ]
    .slice(0, 3)
    .map((v) => v / 255);
}
function solidifyRGBA(buf, w, h) {
  const total = w * h, dist = new Int32Array(total).fill(0x7fffffff), nearest = new Int32Array(total);
  const queue = new Int32Array(total);
  let head = 0, tail = 0;
  for (let i = 0; i < total; i++) {
    if (buf[i * 4 + 3] !== 0) {
      dist[i] = 0;
      nearest[i] = (buf[i * 4] | (buf[i * 4 + 1] << 8) | (buf[i * 4 + 2] << 16));
      queue[tail++] = i;
    }
  }
  if (!tail || tail === total) return false;
  while (head < tail) {
    const p = queue[head++], x = p % w, y = (p / w) | 0, d1 = dist[p] + 1, col = nearest[p];
    if (x > 0 && dist[p - 1] > d1) { dist[p - 1] = d1; nearest[p - 1] = col; queue[tail++] = p - 1; }
    if (x + 1 < w && dist[p + 1] > d1) { dist[p + 1] = d1; nearest[p + 1] = col; queue[tail++] = p + 1; }
    if (y > 0 && dist[p - w] > d1) { dist[p - w] = d1; nearest[p - w] = col; queue[tail++] = p - w; }
    if (y + 1 < h && dist[p + w] > d1) { dist[p + w] = d1; nearest[p + w] = col; queue[tail++] = p + w; }
  }
  for (let i = 0; i < total; i++) {
    if (buf[i * 4 + 3] === 0) {
      const col = nearest[i];
      buf[i * 4] = col & 255;
      buf[i * 4 + 1] = (col >> 8) & 255;
      buf[i * 4 + 2] = (col >> 16) & 255;
    }
  }
  return true;
}
function alphaCoverage(buf, size, scale) {
  let cov = 0;
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
    const i00 = (y * size + x) * 4 + 3, i10 = i00 + 4, i01 = i00 + size * 4, i11 = i01 + 4;
    const a00 = Math.min(1, buf[i00] / 255 * scale), a10 = Math.min(1, buf[i10] / 255 * scale);
    const a01 = Math.min(1, buf[i01] / 255 * scale), a11 = Math.min(1, buf[i11] / 255 * scale);
    let tc = 0;
    for (let sy = 0; sy < 4; sy++) {
      const fy = (sy + 0.5) / 4;
      for (let sx = 0; sx < 4; sx++) {
        const fx = (sx + 0.5) / 4;
        if (a00 * (1 - fx) * (1 - fy) + a10 * fx * (1 - fy) + a01 * (1 - fx) * fy + a11 * fx * fy > 0.5) tc++;
      }
    }
    cov += tc / 16;
  }
  return cov / ((size - 1) * (size - 1));
}
function buildCutoutMips(mip0) {
  const targetCov = alphaCoverage(mip0, 16, 1), levels = [];
  let prev = mip0;
  for (let lod = 1; lod <= 4; lod++) {
    const size = 16 >> lod, cur = new Uint8Array(size * size * 4), pSize = size << 1;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const idx = [((y * 2) * pSize + x * 2) * 4, ((y * 2) * pSize + x * 2 + 1) * 4, ((y * 2 + 1) * pSize + x * 2) * 4, ((y * 2 + 1) * pSize + x * 2 + 1) * 4];
      const o = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) {
        let lin = 0;
        for (const k of idx) lin += (prev[k + c] / 255) ** 2.2;
        cur[o + c] = Math.round(255 * Math.pow(lin * 0.25, 1 / 2.2));
      }
      let aSum = 0;
      for (const k of idx) aSum += prev[k + 3];
      cur[o + 3] = Math.round(aSum * 0.25);
    }
    if (size >= 2) {
      let lo = 0, hi = 4, best = 1, bestErr = 1e9;
      for (let it = 0; it < 5; it++) {
        const mid = (lo + hi) * 0.5, err = Math.abs(alphaCoverage(cur, size, mid) - targetCov);
        if (err < bestErr) { bestErr = err; best = mid; }
        if (alphaCoverage(cur, size, mid) < targetCov) lo = mid; else hi = mid;
      }
      for (let i = 3; i < cur.length; i += 4) cur[i] = Math.min(255, Math.round(cur[i] * best + 6));
    }
    levels.push(cur);
    prev = cur;
  }
  return levels;
}
export async function prepare() {
  const data = await (await fetch("/flat")).json(),
    images = {};
  await Promise.all(
    Object.keys(data.atlas).map(async (name) => {
      const i = (images[name] = new Image());
      i.src = "data:image/png;base64," + data.atlas[name];
      await i.decode();
    }),
  );
  // Retain packed sprite frames for terrain and first-person models.
  images.animated=[];
  for(const name of data.textures){
    const src=images[name];
    if(src.width!==16||src.height<=16)continue;
    const frame=document.createElement("canvas");
    frame.width=frame.height=16;
    frame.getContext("2d").drawImage(src,0,0);
    images[name]=frame;
    const meta=data.animations?.[name];
    if(meta&&src.height%16===0){
      const frames=Array.from({length:src.height/16},(_,i)=>{
        const levels=[];
        for(let size=16;size;size>>=1){
          const tile=document.createElement("canvas");
          tile.width=tile.height=size;
          const g=tile.getContext("2d");
          g.imageSmoothingQuality="high";
          g.drawImage(src,0,16*i,16,16,0,0,size,size);
          levels.push(new Uint8Array(g.getImageData(0,0,size,size).data.buffer));
        }
        return levels;
      });
      const order=meta.frames?.length?meta.frames:frames.map((_,i)=>i);
      let period=0;
      const sequence=order.map(entry=>{
        const index=entry.index??entry,duration=entry.time??meta.frametime??1;
        period+=duration;
        return {index,end:period,duration};
      });
      if(sequence.every(f=>frames[f.index]&&f.duration>0))
        images.animated.push({name,frames,period,sequence,interpolate:meta.interpolate});
    }
  }
  const sheet = new Image();
  sheet.src="/icons.png";
  data.icons=await (await fetch("/icons.json")).json();
  await sheet.decode();
  images.sheet=sheet;
  for(const id of data.extras){
    const i=data.icons[id];
    if(i===undefined)continue;
    if(data.heldModels[id]){
      data.handheld.push(id);
      continue;
    }
    const tile=document.createElement("canvas");
    tile.width=tile.height=16;
    const g=tile.getContext("2d");
    g.imageSmoothingEnabled=false;
    g.drawImage(sheet,i%40*48,Math.floor(i/40)*48,48,48,0,0,16,16);
    const key="item/"+id.slice(10);
    images[key]=images[id]=tile;
    data.textures.push(key);
    data.handheld.push(id);
  }
  data.portable=new Set(data.handheld);
  return { data, images };
}
export function tintedSprite(image,color){
  const canvas=document.createElement("canvas");
  canvas.width=image.width;canvas.height=image.height;
  const g=canvas.getContext("2d");
  g.drawImage(image,0,0);
  const pixels=g.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<pixels.data.length;i+=4)
    for(let j=0;j<3;j++)pixels.data[i+j]*=((color>>>(16-8*j))&255)/255;
  g.putImageData(pixels,0,0);
  return canvas;
}
// ItemStack.hasFoil: an explicit component overrides even an intrinsic glint.
export function hasFoil(data,id,components){
  const override=components?.["minecraft:enchantment_glint_override"]??components?.enchantment_glint_override;
  if(typeof override==="boolean")return override;
  if(data.foilItems.includes(id))return true;
  if(id==="minecraft:compass"&&(components?.["minecraft:lodestone_tracker"]??components?.lodestone_tracker))return true;
  const ench=components?.["minecraft:enchantments"]??components?.enchantments;
  return !!ench&&Object.keys(ench.levels??ench).length>0;
}
// TextureTransform.GLINT_TEXTURING. The client stores each sprite in its own
// layer, so convert local UVs to the footprint of a 16px item on a 512px atlas.
export function glintPhase(video,now){
  const ms=Math.trunc(now*video.glintSpeed*8);
  return [-(ms%110000)/110000,(ms%30000)/30000,video.glintStrength,8*16/512];
}
// Sample the cyclic visual tracks from the Overworld timelines.
function track(day, name, time) {
  const { keyframes: f, ease } = day.tracks[(name==="sky_light_level"?"minecraft:gameplay/":"minecraft:visual/") + name];
  const period = day.period_ticks,
    t = time % period;
  let j = f.findIndex((k) => k.ticks > t);
  if (j < 0) j = 0;
  const a = f[(j + f.length - 1) % f.length],
    b = f[j];
  let u =
    ((t - a.ticks + period) % period) /
    ((b.ticks - a.ticks + period) % period || period);
  if (ease?.cubic_bezier) {
    const [x, y, X, Y] = ease.cubic_bezier;
    const curve = (s, p, q) =>
      3 * s * (1 - s) * ((1 - s) * p + s * q) + s * s * s;
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 20; i++) {
      const m = (lo + hi) / 2;
      if (curve(m, x, X) < u) lo = m;
      else hi = m;
    }
    u = curve((lo + hi) / 2, y, Y);
  }
  if (typeof a.value === "number") return a.value + (b.value - a.value) * u;
  const rgba = (h) => [
    ...rgb("#" + h.slice(-6)),
    h.length === 9 ? parseInt(h.slice(1, 3), 16) / 255 : 1,
  ];
  const end = rgba(b.value);
  return rgba(a.value).map((v, i) => v + (end[i] - v) * u);
}
// SkyRenderer.createStars, projected once to a spherical texture.
function stars() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const g = canvas.getContext("2d");
  let seed = 10842n ^ 25214903917n;
  function bits(n) {
    seed = (seed * 25214903917n + 11n) & ((1n << 48n) - 1n);
    return Number(seed >> BigInt(48 - n));
  }
  const rand = () => bits(24) / 16777216;
  for (let i = 0; i < 1500; i++) {
    const x = 2 * rand() - 1,
      y = 2 * rand() - 1,
      z = 2 * rand() - 1,
      r = ((0.15 + rand() * 0.1) * 1024) / (100 * Math.PI);
    const len = Math.hypot(x, y, z);
    if (len <= 0.1 || len >= 1) continue;
    const angle =
      ((bits(26) * 134217728 + bits(27)) / 9007199254740992) * 2 * Math.PI;
    const lat = Math.asin(y / len);
    g.save();
    g.translate(
      1024 + (Math.atan2(z, x) * 1024) / Math.PI,
      512 + (lat * 1024) / Math.PI,
    );
    g.scale(1 / Math.cos(lat), 1);
    g.rotate(-angle);
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
  return canvas;
}

// One chunk with a 15-cell border for light entering from neighbours.
// Material 0 = air, 1 = water, 2 = opaque, 3..15 = opaque emitter.
const emission = new Map(
  [
    "glowstone",
    "shroomlight",
    "sea_lantern",
    "ochre_froglight",
    "verdant_froglight",
    "pearlescent_froglight",
    "jack_o_lantern",
    "lava",
  ].map((n) => ["minecraft:" + n, 15]),
);
emission.set("minecraft:magma_block", 3);
emission.set("minecraft:crying_obsidian", 10);
emission.set(PORTAL,11);
emission.set("minecraft:fire",15);
emission.set("minecraft:soul_fire",10);
emission.set("minecraft:shroomlight",15);
emission.set("minecraft:amethyst_cluster",5);
emission.set("minecraft:large_amethyst_bud",4);
emission.set("minecraft:medium_amethyst_bud",2);
emission.set("minecraft:small_amethyst_bud",1);
emission.set("minecraft:brown_mushroom",1);
function plantSupports(t,id,x,y,z,below){
  if(id==="minecraft:brown_mushroom"||id==="minecraft:red_mushroom")return fullFace(t,x,y,z,below,true);
  if(id==="minecraft:short_dry_grass"||id==="minecraft:tall_dry_grass")return t.data.dryVegetation?.includes(below);
  if(id==="minecraft:wither_rose")return t.data.witherVegetation?.includes(below);
  if(id==="minecraft:crimson_fungus"||id==="minecraft:warped_fungus"||id==="minecraft:crimson_roots"||id==="minecraft:warped_roots")
    return t.data.netherVegetation?.includes(below);
  return t.data.vegetation?.includes(below);
}
// Native multipart models with open space between posts and rails.
const openMasonry=thinBlock;
function pillar(data,id){
  return !id?.endsWith("_chain")&&!!data.dimensionStates?.[id]?.variants?.["axis=y"];
}
function orientedCube(data,id){
  return id?.endsWith("_glazed_terracotta")||isCarvedPumpkin(id)||pillar(data,id);
}
function validOrientation(state){
  return state.id.endsWith("_glazed_terracotta")||isCarvedPumpkin(state.id)?/^facing=(north|south|west|east)$/.test(state.properties):/^axis=[xyz]$/.test(state.properties);
}
function orientedState(t,id,x,y,z){
  const saved=t.blockStateEdits?.get([x,y,z].join());
  const state=saved??t.noise?.nativeState(x,y,z);
  return state?.id===id&&validOrientation(state)?state:{id,properties:id.endsWith("_glazed_terracotta")||isCarvedPumpkin(id)?"facing=north":"axis=y"};
}
const pickaxeCubes=new Set(["redstone_block","chiseled_packed_ice","mud_bricks","prismarine","basalt","polished_basalt","calcite_pillar","bone_block","quartz_pillar","purpur_pillar"].map(n=>"minecraft:"+n));
function material(id) {
  if(isLantern(id))return 16+(id==="minecraft:soul_lantern"?10:15);
  if(isCrystal(id))return 16+(emission.get(id)??0);
  if(control(id)||openMasonry(id)||id?.endsWith("copper_grate"))return 0;
  if(isNativeDoublePlant(id)||isNativeAzalea(id)||isNativeCaveVine(id)||isNativeDripleaf(id)||isDecor(id)||isCoralPlant(id)||isCampfire(id)||isLightningRod(id)||isAnvil(id)||isTransparentBlock(id)||id==="minecraft:icicle"||id==="minecraft:moss_carpet"||id?.endsWith("_stairs")){
    const el=extraBlockLight(id);
    return el?16+el:0;
  }
  if(nonSolidNether.has(id))return 16+(emission.get(id)??0);
  // Preserve a transparent source until the sky and block channels separate.
  if(torches.has(id))return 16+torches.get(id);
  if (id?.endsWith("_leaves")) return 1;
  if (
    !id ||
    plants.has(id) ||
    id === air ||
    id === snow ||
    id === "minecraft:chest" ||
    id === "minecraft:glass" || id.endsWith("_stained_glass")
  )
    return 0;
  const el=extraBlockLight(id);
  if(el)return 16+el;
  return id === water || id==="minecraft:ice" ? 1 : (emission.get(id) ?? 2);
}
function uniformLight(value) {
  return 4 * ((value & 15) + 64 * (value >> 4));
}
// Occupancy of the eight half-block cells, shared by picking and light occlusion.
function shapeMask(boxes){
  let mask=0;
  for(const [x,y,z,X,Y,Z] of boxes)
    for(let i=2*x;i<2*X;i++)for(let j=2*y;j<2*Y;j++)for(let k=2*z;k<2*Z;k++)
      mask|=1<<(i+2*j+4*k);
  return mask;
}
// Project both touching faces onto the low side of the same axis.
// Light cannot cross if their union covers all four quadrants.
function closedFace(lower,upper,shift,face){
  return ((((lower>>shift)|upper)&face)===face);
}
function lightField(world, cx, cz) {
  const ox = cx * 16 - 15,
    oz = cz * 16 - 15,
    min = meshMin(world);
  const width = 46,
    h = 386,
    row = width * h,
    n = width * row;
  const edits = [];
  for (let a = cx - 1; a <= cx + 1; a++)
    for (let b = cz - 1; b <= cz + 1; b++) {
      const changes = world.edits.get(a + "," + b);
      if (changes) edits.push(changes);
    }
  // In an untouched flat world every column is identical. Water and leaves
  // attenuate skylight even before the first block edit.
  if (!world.noise && !edits.length && !world.void) {
    const layers=world.source.layers;
    const profile=new Uint8Array(layers.length);
    let sun=15;
    for(let i=layers.length-1;i>=0;i--){
      const m=material(layers[i]);
      if(m>=2&&m<16)sun=0;
      else if(sun&&(m===1||sun<15))sun--;
      profile[i]=sun;
    }
    if(!layers.some(id=>emission.has(id)||torches.has(id)||extraBlockLight(id)||isLantern(id)||isLamp(id)||shapeKind(world,id)==="candle"||isCampfire(id))){
      const sample=(x,y)=>y<min?0:profile[y-min]??15;
      sample.values=new Uint8Array(256*profile.length);
      for(let i=0;i<256;i++)sample.values.set(profile,i*profile.length);
      return sample;
    }
  }
  const field = (world.lightScratch ??= {
    mat: new Uint8Array(n),
    sky: new Uint8Array(n),
    block: new Uint8Array(n),
    queue: new Int32Array(n),
  });
  const { mat, sky, block, queue } = field;
  let shapes=null;
  mat.fill(0);
  sky.fill(0);
  block.fill(0);
  const flat = world.noise
    ? null
    : Uint8Array.from(world.source.layers, material);
  let top = flat?.length ?? 0;
  for (let x = 0; x < width; x++)
    for (let z = 0; z < width; z++) {
      const X = ox + x,
        Z = oz + z,
        start = x * row + z * h + 1;
      if (flat) {
        mat.set(flat, start);
        if (world.void && world.platform(X, min + 3, Z)) {
          mat[start + 3] = 2;
          top = Math.max(top, 4);
        }
      } else {
        const chunk = world.noise.chunks.get((X >> 4) + "," + (Z >> 4));
        if (!chunk) continue;
        if (!chunk.materials) {
          const table = chunk.palette.map(material);
          const values=chunk.materials=new Uint8Array(chunk.ids.length);
          // V2 vines and glow lichen use the original state's emission.
          // 32..47: transparent to block light, unchanged opacity in the sky pass.
          const native=chunk.native;
          const cutoutMat=native?.palette.map(s=>
            isNativeCaveVine(s.id)||s.id==="minecraft:glow_lichen"?32+s.lightEmission:-1);
          if(cutoutMat?.some(m=>m!==-1)){
            const indices=native.indices;
            for(let i=0;i<values.length;i++){
              const cutout=cutoutMat[indices[i]];
              values[i]=cutout>=0?cutout:table[chunk.ids[i]];
            }
          }else for(let i=0;i<values.length;i++)values[i]=table[chunk.ids[i]];
          chunk.top = 0;
          for (let i = 0; i < chunk.materials.length; i += 384) {
            let y = 383;
            while (y >= chunk.top && !chunk.materials[i + y]) y--;
            chunk.top = Math.max(chunk.top, y + 1);
          }
        }
        top = Math.max(top, chunk.top);
        const offset = ((X & 15) * 16 + (Z & 15)) * 384;
        mat.set(chunk.materials.subarray(offset, offset + chunk.top), start);
      }
    }
  for (const changes of edits)
    for (const [key, id] of changes) {
      const [X, Y, Z] = key.split(",").map(Number),
        x = X - ox,
        z = Z - oz,
        y = Y - min + 1;
      if (x < 0 || x >= width || z < 0 || z >= width || y < 1 || y > 384)
        continue;
      const half=world.halves.get(key);
      const at=x*row+z*h+y;
      if((half&&half!=="double")||world.stairs.has(key)){
        if(!shapes){
          shapes=field.shapes??=new Uint8Array(n);
          shapes.fill(0);
        }
        shapes[at]=shapeMask(world.boxes(X,Y,Z,id));
        mat[at]=0;
      }else{
        const trap=id.endsWith("_trapdoor")?trapdoorAt(world,X,Y,Z,id):null;
        if(isLamp(id)){
          mat[at]=world.blockStateEdits.get(key)?.properties.includes("lit=true")?world.data.dimensionStates[id].litLevel:2;
        }else if(shapeKind(world,id)==="candle"){
          const candle=candleAt(world,id,X,Y,Z);
          mat[at]=candle.lit?16+3*candle.count:0;
        }else if(isCampfire(id)){
          const lit=world.blockStateEdits.get(key)?.properties.includes("lit=true");
          mat[at]=lit?16+(id==="minecraft:soul_campfire"?10:15):0;
        }else{
          const el=extraBlockLight(id,world.blockStateEdits.get(key)?.properties);
          mat[at]=el?16+el:trap?trapdoorLightDampening(trap):material(id);
        }
      }
      top = Math.max(top, y);
    }
  for (const [key, f] of world.furnaces)
    if (f.burn) {
      const [X, Y, Z] = key.split(",").map(Number),
        x = X - ox,
        z = Z - oz;
      if (x >= 0 && x < width && z >= 0 && z < width)
        mat[x * row + z * h + Y - min + 1] = 13;
    }
  top = Math.min(384, top + 15);
  let vineSkyStops=null;
  let tail = 0;
  for (let start = 0; start < n; start += h) {
    mat[start] = mat[start + h - 1] = 2;
    let sun = world.nether?0:15;
    for (let i = start + top; i > start; i--) {
      let m = mat[i];
      if(m>=32){
        const emitted=m-32;
        if(emitted){
          block[i]=emitted;
          queue[tail++ % n]=i;
        }
        (vineSkyStops??=[]).push(i);
        mat[i]=0;
        m=2;
      }else if(m>=16){
        block[i]=m-16;
        queue[tail++ % n]=i;
        mat[i]=m=0;
      }
      if (m >= 2 || (shapes&&sun&&closedFace(shapes[i],shapes[i+1],2,0x33))) sun = 0;
      // Only unobstructed level 15 travels straight down without loss.
      else if (sun && (m === 1 || sun < 15)) sun--;
      sky[i] = sun;
      if (m >= 3) {
        block[i] = m;
        queue[tail++ % n] = i;
      }
    }
  }
  function flood(light) {
    let head = 0;
    function reach(i,j,v,shift,face) {
      if (mat[j] < 2 && light[j] < v) {
        if(shapes&&(shapes[i]|shapes[j])&&
          (i<j?closedFace(shapes[i],shapes[j],shift,face):closedFace(shapes[j],shapes[i],shift,face)))return;
        light[j] = v;
        queue[tail++ % n] = j;
      }
    }
    while (head < tail) {
      const i = queue[head++ % n],
        v = light[i] - 1;
      if (v <= 0) continue;
      reach(i,i - 1,v,2,0x33);
      reach(i,i + 1,v,2,0x33);
      if (i >= row) reach(i,i - row,v,1,0x55);
      if (i < n - row) reach(i,i + row,v,1,0x55);
      const col = i % row;
      if (col >= h) reach(i,i - h,v,4,0x0f);
      if (col < row - h) reach(i,i + h,v,4,0x0f);
    }
    tail = 0;
  }
  flood(block);
  // Widen only the propagation of local berry light, not the existing sky flood.
  if(vineSkyStops)for(const i of vineSkyStops)mat[i]=2;
  function seed(i, j) {
    if (sky[i] > sky[j] + 1 && mat[j] < 2) queue[tail++ % n] = i;
    else if (sky[j] > sky[i] + 1 && mat[i] < 2) queue[tail++ % n] = j;
  }
  for (let start = 0; start < n; start += h) {
    for (let i = start + 1; i <= start + top; i++) {
      if (start >= row) seed(i, i - row);
      if (start % row >= h) seed(i, i - h);
    }
  }
  flood(sky);
  // Retain packed light only up to the highest occupied layer. This lets
  // a click reuse the last complete light field until the worker replies.
  const height=Math.min(384,top);
  const values=new Uint8Array(256*height);
  for(let x=0;x<16;x++)for(let z=0;z<16;z++){
    const src=(x+15)*row+(z+15)*h+1,dst=(16*x+z)*height;
    for(let i=0;i<height;i++)values[dst+i]=sky[src+i]|(block[src+i]<<4);
  }
  const sample=(x, y, z, id) => {
    const Y = y - min + 1,
      i = (x - ox) * row + (z - oz) * h + Y;
    return (
      (Y > top ? (world.nether?0:15) : Y < 1 ? 0 : sky[i]) +
      16 * Math.max(emission.get(id) ?? 0, Y < 1 || Y > 384 ? 0 : block[i])
    );
  };
  sample.values=values;return sample;
}

// VisGraph: six exit masks per section, ordered -X,+X,-Z,+Z,-Y,+Y.
// Only known opaque cubes seal a cell. Ambiguous shapes remain traversable.
function sectionLinks(chunk,changes,minY){
  const links=new Uint8Array(24*6).fill(63);
  if(!chunk)return links;
  const open=new Set();
  for(const key of changes?.keys()??[])open.add((Number(key.split(",")[1])-minY)>>4);
  const opaque=chunk.palette.map(id=>material(id)===2&&!glassBlock(id)&&!isIndented(id)&&
    !id.endsWith("_slab")&&!id.endsWith("_stairs")&&id!=="minecraft:powder_snow");
  const cells=new Uint8Array(4096),fifo=new Uint16Array(4096);
  let tail;
  function visit(i){
    if(!cells[i]){cells[i]=1;fifo[tail++]=i;}
  }
  for(let layer=0;layer<24;layer++){
    if(open.has(layer))continue;
    let count=0;
    for(let col=0;col<256;col++){
      const index=col*384+16*layer;
      for(let y=0;y<16;y++){
        const filled=opaque[chunk.ids[index+y]]?1:0;
        cells[16*col+y]=filled;count+=filled;
      }
    }
    if(count<256)continue;
    links.fill(0,6*layer,6*layer+6);
    if(count===4096)continue;
    for(let seed=0;seed<4096;seed++){
      if(cells[seed])continue;
      tail=0;visit(seed);
      let mask=0;
      for(let head=0;head<tail;head++){
        const i=fifo[head],x=i>>8,z=(i>>4)&15,y=i&15;
        if(x)visit(i-256);else mask|=1;
        if(x<15)visit(i+256);else mask|=2;
        if(z)visit(i-16);else mask|=4;
        if(z<15)visit(i+16);else mask|=8;
        if(y)visit(i-1);else mask|=16;
        if(y<15)visit(i+1);else mask|=32;
      }
      for(let d=0;d<6;d++)if(mask&(1<<d))links[6*layer+d]|=mask;
    }
  }
  return links;
}

export class Terrain {
  constructor(gl, shader, { data, images }, save, settings, source) {
    this.gl = gl;
    this.source = new FlatLevelSource(data);
    this.models = new BlockModels(data);
    this.maxY = data.dimension.min_y + data.dimension.height;
    this.edits = new Map();
    this.hotbar = Array(9).fill(null);
    this.data = data;
    for (const plant of data.plants) plants.add(plant);
    this.chunks = new Map();
    this.images = images;
    const program = (this.program = gl.createProgram());
    shader(
      gl.VERTEX_SHADER,
      `#version 300 es
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 uvLayer;
 layout(location=2) in vec4 tint;
 layout(location=3) in float firstUpload;
 uniform vec2 blendClock;
 uniform float chunkVisibility;
 flat out float visibility;
 uniform vec3 eye,right,up,forward;
 uniform float aspect;
 uniform bool sky,hand;
 uniform float viewSlope;
 uniform mat4 viewMotion;
 out vec3 tex,d;
 out vec2 fogDistances;
 out vec4 color;
 out vec2 dragonCutoutParams;
 uniform highp sampler2D lightMap;
 void main(){
 visibility=blendClock.y>0.?clamp((blendClock.x-firstUpload)/blendClock.y,0.,1.):chunkVisibility;
 color=tint;tex=uvLayer;
 dragonCutoutParams=vec2(0.);
 if(tex.z== -25.){dragonCutoutParams=tint.rg;color.rgb=vec3(1.0);}
 // Negative values encode the two four-sample light sums plus fractional face shade.
 vec2 levels=vec2(1.,0.);
 if(tint.a<0.){
 float packedLight=floor(-tint.a);
 levels=vec2(mod(packedLight,64.),floor(packedLight/64.))/60.;
 color.a=2.*fract(-tint.a);
 }
 // sample_lightmap.glsl uses the normalized byte coordinates at each vertex.
 vec2 coords=clamp(levels.yx*(240./255.)+.5/16.,vec2(.5/16.),vec2(15.5/16.));
 if(tex.z!= -22.&&tex.z!= -24.)color.rgb*=textureLod(lightMap,coords,0.).rgb;
 float f=hand?tan(radians(35.)):viewSlope;
 if(hand){d=point;gl_Position=vec4(point.x/(aspect*f),point.y/f,-point.z-.1,-point.z);return;}
 if(sky){
 vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 vec3 ray=transpose(mat3(viewMotion))*vec3(f*p.x*aspect,f*p.y,-1.);d=right*ray.x+up*ray.y-forward*ray.z;gl_Position=vec4(p,1.,1.);
 }else{
 d=point-eye;fogDistances=vec2(length(d),max(length(d.xz),abs(d.y)));float z=dot(d,forward);
 vec3 camera=(viewMotion*vec4(dot(d,right),dot(d,up),-z,1.)).xyz;gl_Position=vec4(camera.x/(aspect*f),camera.y/f,-camera.z-.1,-camera.z);
 }
 }`,
      program,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `#version 300 es
 precision highp float;
 uniform highp sampler2DArray blocks,blocks2,flowAtlas,mobAtlas,particleSprites,chestAtlas,decorationAtlas;
 uniform vec2 flowFrame;
 uniform int firstExplosionParticle,filtering;
 vec4 blkGrad(vec2 uv,float layer,vec2 du,vec2 dv){
   return layer<2048.?textureGrad(blocks,vec3(uv,layer),du,dv):textureGrad(blocks2,vec3(uv,layer-2048.),du,dv);
 }
 vec4 blkLod(vec3 coord,float lod){
   return coord.z<2048.?textureLod(blocks,coord,lod):textureLod(blocks2,vec3(coord.xy,coord.z-2048.),lod);
 }
 // Native TerrainParticle inherits the atlas nearest sampler with max LOD 0.
 vec4 terrainParticleTex(vec3 coord){
   ivec2 dims=textureSize(blocks,0).xy;
   ivec2 pixel=clamp(ivec2(floor(coord.xy*vec2(dims))),ivec2(0),dims-1);
   int layer=int(coord.z+.5);
   return layer<2048?texelFetch(blocks,ivec3(pixel,layer),0):texelFetch(blocks2,ivec3(pixel,layer-2048),0);
 }
 // texture_sampling.glsl, with the original 16px world and 32px held-only arrays.
 vec4 terrainTex(vec3 coord){
   float texels=float(textureSize(blocks,0).x);
   vec2 uv=coord.xy;
   vec2 du=dFdx(uv),dv=dFdy(uv);
   vec2 footprint=max(sqrt(du*du+dv*dv),vec2(.0000001));
   vec2 center=round(uv*texels)-.5;
   vec2 offset=clamp((uv*texels-center-.5)/(texels*footprint)+.5,0.,1.);
   vec4 nearest=blkGrad((center+offset)/texels,coord.z,du,dv);
   if(filtering!=1)return nearest;
   float blend=smoothstep(1.,2.,texels*max(footprint.x,footprint.y));
   if(blend<=0.)return nearest;
   float lod=max(0.,log2(max(.000001,texels*sqrt(length(du)*length(dv)))));
   // Trilinear filtering performs the interpolation between the two mip levels.
   vec3 a=vec3(.125,.375,0.)/texels,b=vec3(.375,-.125,0.)/texels;
   vec4 sum=blkLod(coord+a,lod)+blkLod(coord-a,lod)
           +blkLod(coord+b,lod)+blkLod(coord-b,lod);
   return mix(nearest,sum*.25,blend);
 }
 uniform vec3 fogColor,skyColor,target,eye;
 in vec2 fogDistances;
 uniform vec2 airFog;
 uniform vec2 targetSpan;
 uniform int stairMask;
 int occupied(ivec3 cell){
   if(any(lessThan(cell,ivec3(0)))||any(greaterThan(cell,ivec3(1))))return 0;
   return (stairMask>>(cell.x+2*cell.y+4*cell.z))&1;
 }
 // Only draw actual edges of the union, hiding seams between adjoining boxes.
 bool stairEdge(vec3 p,float width,ivec3 a,ivec3 b){
   vec3 grid=round(p);
   if(dot(abs(p-grid),vec3(a+b))>width)return false;
   ivec3 cell=ivec3(grid)*(a+b)+ivec3(clamp(floor(p),0.,1.))*(ivec3(1)-a-b);
   return (occupied(cell)^occupied(cell-a)^occupied(cell-b)^occupied(cell-a-b))!=0;
 }
 uniform bool blendHand;
 uniform bool sky,hand;
 uniform float viewSlope;
 uniform float overlayLayer,iceLayer,farPlane,crack,waterFrame,lavaFrame,waterEnd,waterStart;
 in vec3 tex,d;
 in vec4 color;
 in vec2 dragonCutoutParams;
 uniform vec3 dragonDissolveSkins;
 out vec4 result;
// CloudRenderer: 12x4x12 cells, original face brightness and opacity.
uniform vec4 foil;
uniform sampler2D shadowMap,skin,rainMap,snowMap;uniform float rainLevel,netherView;
uniform sampler2D sunMap,moonMap,starsMap;
 uniform bool endSkyView;
 uniform vec3 endFlashDir,endFlashRight,endFlashUp;
 uniform float endFlashStrength;

uniform vec4 sunset;
uniform float angle,starLight;
vec3 heavens(vec3 ray,vec3 bg){
 if(netherView>0.)return fogColor;
 if(waterEnd>0.)return bg;
 float s=sin(angle),c=cos(angle);
 vec3 local=vec3(ray.z,c*ray.y-s*ray.x,-s*ray.y-c*ray.x);
 float glow=max(0.,-sign(s)*ray.x);
 bg=mix(bg,sunset.rgb,sunset.a*glow*glow);
 if(ray.y<=0.)return bg;
 if(starLight>0.){
 vec2 uv=vec2(atan(local.z,local.x)/6.2831853,asin(clamp(local.y,-1.,1.))/3.14159265)+.5;
 bg+=starLight*textureLod(starsMap,uv,0.).a;
 }
 bool sun=local.y>0.;
 vec2 uv=vec2(local.x,sun?local.z:-local.z)/max(.00001,abs(local.y))/(sun?.6:.4)+.5;
 if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))){
 vec4 body=sun?textureLod(sunMap,uv,0.):textureLod(moonMap,uv,0.);
 bg+=body.rgb*body.a*(1.-rainLevel);
 }
 return bg;
}

uniform sampler2D cloudMap;
uniform vec4 cloudTint;
uniform float cloudHeight, cloudTime;
uniform int showClouds;
uniform float cloudRange;
flat in float visibility;
vec3 clouds(vec3 ray,vec3 background){
 if(waterEnd>0.||abs(ray.y)<.00001)return background;
 float t0=(cloudHeight-eye.y)/ray.y,t1=(cloudHeight+4.-eye.y)/ray.y;
 float t=max(0.,min(t0,t1)),end=min(cloudRange,max(t0,t1));
 if(t>=end)return background;
 vec2 p=(eye.xz+vec2(cloudTime*.03,3.96)+ray.xz*(t+.001))/12.;
 if(showClouds==1){
   float opacity=textureLod(cloudMap,(floor(p)+.5)/vec2(textureSize(cloudMap,0)),0.).a;
   return opacity<10./255.?background:mix(background,cloudTint.rgb,cloudTint.a*(1.-t/cloudRange));
 }
 vec2 cell=floor(p),stepDir=sign(ray.xz);
 vec2 stride=12./max(abs(ray.xz),vec2(.000001));
 vec2 nextT=vec2(t)+(step(vec2(0.),ray.xz)-fract(p))*stepDir*stride;
 if(ray.x==0.)nextT.x=1e20;if(ray.z==0.)nextT.y=1e20;
 float brightness=ray.y>0.?.7:1.;
 for(int i=0;i<64;i++){
 if(textureLod(cloudMap,(cell+.5)/vec2(textureSize(cloudMap,0)),0.).a>=10./255.)
 return mix(background,cloudTint.rgb*brightness,cloudTint.a*(1.-t/cloudRange));
 if(nextT.x<nextT.y){cell.x+=stepDir.x;t=nextT.x;nextT.x+=stride.x;brightness=.9;}
 else{cell.y+=stepDir.y;t=nextT.y;nextT.y+=stride.y;brightness=.8;}
 if(t>=end)break;
 }
 return background;
}

 vec3 endSkyAt(vec3 ray){
  vec3 axis=abs(ray);
  float major=max(max(axis.x,axis.y),axis.z);
  vec2 face;
  if(axis.y>=axis.x&&axis.y>=axis.z)face=vec2(ray.x,ray.y<0.?ray.z:-ray.z);
  else if(axis.z>=axis.x)face=vec2(ray.x,ray.z<0.?-ray.y:ray.y);
  else face=vec2(ray.x<0.?-ray.y:ray.y,ray.z);
  // SkyRenderer.buildEndSky: the original 0..16 UVs and vertex tint 0xff282828.
  vec3 color=textureLod(sunMap,8.*(face/major+1.),0.).rgb*(40./255.);
  float front=dot(ray,endFlashDir);
  if(endFlashStrength>.00001&&front>0.){
    vec2 uv=vec2(dot(ray,endFlashRight),dot(ray,endFlashUp))*(100./120./front)+.5;
    if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))){
      vec4 sprite=textureLod(moonMap,uv,0.);
      // Java uses OVERLAY (SRC_ALPHA, ONE); the flash intensity scales source RGB and alpha.
      color+=sprite.rgb*sprite.a*endFlashStrength*endFlashStrength;
    }
  }
  return color;
 }
 vec3 skyAt(vec3 ray){
  if(endSkyView&&waterEnd<=0.)return endSkyAt(ray);
  float t=clamp(16./max(.001,ray.y)/min(512.,farPlane),0.,1.);
 vec3 base=heavens(ray,mix(skyColor,fogColor,t));return showClouds>0?clouds(ray,base):base;
 }
 // fog.glsl and terrain.fsh: spherical environment, cylindrical view limit.
 vec2 fogWeights(){
   vec2 bounds=waterEnd>0.?vec2(waterStart,waterEnd):airFog;
   float environment=clamp((fogDistances.x-bounds.x)/(bounds.y-bounds.x),0.,1.);
   float limit=clamp(1.+(fogDistances.y-farPlane)/clamp(farPlane*.1,4.,64.),0.,1.);
   return vec2(max(environment,limit),max(smoothstep(.9,1.,environment),limit));
 }
 vec3 terrainFog(vec3 lit){
   vec2 weights=fogWeights();
   if(waterEnd>0.|| (weights.y==0.&&visibility>=1.))
     return mix(lit,fogColor,1.-(1.-weights.x)*visibility);
   vec3 background=skyAt(normalize(d));
   vec3 targetColor=mix(fogColor,background,weights.y);
   return mix(background,mix(lit,targetColor,weights.x),visibility);
 }
 vec3 itemGlint(vec2 uv){
   float a=radians(10.);
   vec2 pos=foil.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*uv*foil.w;
   vec3 tint=textureLod(shadowMap,pos,0.).rgb*foil.z;
   return tint*tint;
 }
 void main(){
 if(sky){
 result=vec4(skyAt(normalize(d)),1.);return;
 }
 if(hand){
 vec4 held=tex.z< -11.5&&tex.z> -12.5?texture(chestAtlas,vec3(tex.xy,0.)):tex.z<0.?texture(skin,tex.xy):terrainTex(tex);
 if(held.a<(blendHand?.001:.1))discard;
 vec3 lit=held.rgb*color.rgb*color.a;
 if(foil.z>0.){
   lit+=itemGlint(tex.xy);
 }
 result=vec4(lit,blendHand?held.a:1.);return;
 }
 if(tex.z< -29.){
   bool campfireSmoke=tex.z< -1029.5;
   float layer=(campfireSmoke?-1030.:-30.)-tex.z;
   // Existing 8px particles and 16px campfire textures are packed unscaled in 32px layers.
   vec2 uv=campfireSmoke?clamp(.5*tex.xy,vec2(.5/32.),vec2(15.5/32.)):
     layer<float(firstExplosionParticle)-.5?clamp(.25*tex.xy,vec2(.5/32.),vec2(7.5/32.)):tex.xy;
   vec4 sprite=texture(particleSprites,vec3(uv,layer));
   float alpha=sprite.a*(campfireSmoke?color.a:1.);
   if(alpha<.1)discard;
   float haze=fogWeights().x;
   result=vec4(mix(sprite.rgb*color.rgb,fogColor,haze),alpha);return;
 }
 if(abs(tex.z+25.)<.1){
   vec4 body=texture(mobAtlas,vec3(tex.xy,dragonDissolveSkins.x));
   float mask=texture(mobAtlas,vec3(tex.xy,dragonDissolveSkins.y)).a;
   if(body.a<.1||floor(dragonCutoutParams.y+.5)<floor(mask*255.+.5))discard;
   result=vec4(terrainFog(body.rgb*color.rgb*(gl_FrontFacing?color.a:dragonCutoutParams.x)),1.);return;
 }
 if(abs(tex.z+26.)<.1){
   vec4 emissiveEyes=texture(mobAtlas,vec3(tex.xy,dragonDissolveSkins.z));
   if(!gl_FrontFacing||emissiveEyes.a<.1)discard;
   result=vec4(mix(emissiveEyes.rgb,fogColor,fogWeights().x),emissiveEyes.a);return;
 }
 if(tex.z== -23.){result=vec4(terrainFog(color.rgb*color.a),1.);return;}
 if(abs(tex.z+24.)<.1){result=color*(1.-fogWeights().x);return;}
 if(tex.z== -22.){
   vec4 piece=texture(shadowMap,clamp(tex.xy,0.,1.));
   // rendertype_entity_shadow.fsh fogs RGB while retaining coverage.
   result=vec4(mix(piece.rgb,fogColor,fogWeights().x),piece.a*color.a);return;
 }
 if(tex.z< -19.){
 vec4 p=tex.z< -20.5?texture(snowMap,tex.xy):texture(rainMap,tex.xy);
 result=vec4(p.rgb*color.rgb,p.a*color.a);return;
 }
 if(tex.z<0.&&tex.z> -10.){
 // Overlay sides face outward with the terrain pass CW winding.
 if(tex.z== -5.&&!gl_FrontFacing)discard;
 bool lava=tex.z== -2.||tex.z== -4.;
 vec4 surface=tex.z== -5.?terrainTex(vec3(tex.xy,overlayLayer)):tex.z< -2.5?texture(flowAtlas,vec3(tex.xy,lava?flowFrame.y:flowFrame.x)):terrainTex(vec3(tex.xy,lava?lavaFrame:waterFrame));
 result=vec4(terrainFog(surface.rgb*color.rgb*color.a),surface.a);return;
 }
 // Tagged block layers share the existing vertex layout.
 bool glass=tex.z>=3000.&&tex.z<5500.;
 bool opaqueLeaf=tex.z>=5500.&&tex.z<9000.;
 bool blockDust=tex.z>=30000.&&tex.z<33000.;
 vec3 blockUV=vec3(tex.xy,tex.z-(blockDust?30000.:glass?3000.:opaqueLeaf?5500.:0.));
 vec4 pixel=blockDust?terrainParticleTex(blockUV):tex.z>=20000.?texture(decorationAtlas,vec3(tex.xy,tex.z-20000.)):tex.z>=9999.?texture(mobAtlas,vec3(tex.xy,tex.z-10000.)):tex.z< -11.5&&tex.z> -14.5?texture(chestAtlas,vec3(tex.xy,floor(-11.5-tex.z))):terrainTex(blockUV);
 bool ice=glass||abs((blockDust?blockUV.z:tex.z)-iceLayer)<.25;
 if(ice?!gl_FrontFacing:(!opaqueLeaf&&pixel.a<.5))discard;
 vec3 distToEdge=abs(d+eye-target-vec3(.5,targetSpan.x,.5));
 distToEdge.y+=.5-targetSpan.y;
 if(crack>=0.&&max(max(distToEdge.x,distToEdge.y),distToEdge.z)<.5001){
 vec4 stage=texture(blocks,vec3(tex.xy,crack));pixel.rgb*=mix(vec3(1.),stage.rgb*2.,stage.a);
 }
 float edge=min(max(distToEdge.x,distToEdge.y),min(max(distToEdge.y,distToEdge.z),max(distToEdge.x,distToEdge.z)));
 if(stairMask>=0&&max(max(distToEdge.x,distToEdge.y),distToEdge.z)<.5001){
   float width=length(d)*.002;
   bool outline=edge>.5-width;
   if(stairMask!=0){
     vec3 q=(d+eye-target)*2.;
     ivec3 X=ivec3(1,0,0),Y=X.zxy,Z=X.yzx;
     outline=stairEdge(q,width*2.,X,Y)||stairEdge(q,width*2.,Y,Z)||stairEdge(q,width*2.,Z,X);
   }
   if(outline)pixel.rgb*=.6;
 }
 vec3 lit=pixel.rgb*color.rgb*color.a;
 if(foil.z>0.)lit+=itemGlint(tex.xy);
 result=vec4(terrainFog(lit),ice?pixel.a:1.);
 }`,
      program,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    this.uniform = Object.fromEntries(
      [
        "filtering","foil","shadowMap","chestAtlas",
        "rainMap",
        "snowMap",
        "rainLevel","netherView",
        "hand","blendHand",
        "skin",
        "sunMap","endSkyView","endFlashDir","endFlashRight","endFlashUp","endFlashStrength",
        "moonMap",
        "starsMap",
        "starLight",
        "sunset",
        "lightMap",
        "angle",
        "cloudMap",
        "cloudHeight",
        "cloudTime","cloudRange","blendClock","chunkVisibility","showClouds","viewSlope","viewMotion",
        "cloudTint",
        "eye",
        "right",
        "up",
        "forward",
        "waterFrame",
        "waterStart",
        "mobAtlas","decorationAtlas","dragonDissolveSkins",
        "blocks2",
        "flowAtlas","particleSprites","firstExplosionParticle",
        "flowFrame",
        "lavaFrame",
        "waterEnd","airFog",
        "crack",
        "target","targetSpan","stairMask",
        "skyColor",
        "fogColor",
        "aspect",
        "overlayLayer","iceLayer","farPlane",
        "sky",
      ].map((n) => [n, gl.getUniformLocation(program, n)]),
    );
    const target = gl.TEXTURE_2D_ARRAY;
    this.sprites=images.animated.map(sprite=>({...sprite,layer:data.textures.indexOf(sprite.name)}));
    this.spriteBuffer=new Uint8Array(1024);
    this.blockTextures=gl.createTexture();
    gl.bindTexture(target,this.blockTextures);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const sheet = images.water_still;
    this.waterFrames = sheet.height / 16;
    this.lavaFrames = images.lava_still.height / 16;
    const rawTotal = data.textures.length + this.waterFrames + this.lavaFrames;
    this.fluidBase = rawTotal <= 2048 ? data.textures.length : Math.max(2048, data.textures.length);
    const neededTotal = this.fluidBase + this.waterFrames + this.lavaFrames;
    const split1 = Math.min(neededTotal, 2048);
    const split2 = Math.max(1, neededTotal - 2048);
    gl.texStorage3D(target, 5, gl.RGBA8, 16, 16, split1);
    this.blockTextures2 = gl.createTexture();
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(target, this.blockTextures2);
    gl.texStorage3D(target, 5, gl.RGBA8, 16, 16, split2);
    gl.uniform1i(this.uniform.blocks2, 10);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(target, this.blockTextures);
    const subTex = (layer, img, depth = 1, lod = 0, size = 16, offset = 0) => {
      const unit = layer < 2048 ? 0 : 10;
      const texObj = layer < 2048 ? this.blockTextures : this.blockTextures2;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texObj);
      if (offset) gl.texSubImage3D(target, lod, 0, 0, layer < 2048 ? layer : layer - 2048, size, size, depth, gl.RGBA, gl.UNSIGNED_BYTE, img, offset);
      else gl.texSubImage3D(target, lod, 0, 0, layer < 2048 ? layer : layer - 2048, size, size, depth, gl.RGBA, gl.UNSIGNED_BYTE, img);
    };
    const cutCanvas = document.createElement("canvas");
    cutCanvas.width = cutCanvas.height = 16;
    const cutCtx = cutCanvas.getContext("2d", { willReadFrequently: true });
    const cutoutTextures = [];
    data.textures.forEach((name, i) => {
      const tex = images[name];
      if (!tex || tex.width !== 16 || tex.height !== 16) return;
      if (!Object.hasOwn(data.leafMips, name)) {
        cutCtx.clearRect(0, 0, 16, 16);
        cutCtx.drawImage(tex, 0, 0);
        const px = cutCtx.getImageData(0, 0, 16, 16).data;
        let hasZero = false, hasOpaque = false, hasPartial = false;
        for (let k = 3; k < px.length; k += 4) {
          const a = px[k];
          if (a === 0) hasZero = true;
          else if (a === 255) hasOpaque = true;
          else hasPartial = true;
        }
        if (hasZero && (hasOpaque || hasPartial)) {
          const buf = new Uint8Array(px);
          solidifyRGBA(buf, 16, 16);
          subTex(i, buf);
          if (!hasPartial) cutoutTextures.push([i, buf]);
          return;
        }
      }
      subTex(i, tex);
    });
    subTex(this.fluidBase, sheet, this.waterFrames);
    subTex(this.fluidBase + this.waterFrames, images.lava_still, this.lavaFrames);
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(target, this.blockTextures2);
    gl.generateMipmap(target);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(target, this.blockTextures);
    gl.generateMipmap(target);
    for (const [layer, mip0] of cutoutTextures) {
      const mips = buildCutoutMips(mip0);
      for (let lod = 1; lod <= 4; lod++) subTex(layer, mips[lod - 1], 1, lod, 16 >> lod);
    }
    // MipmapGenerator.DARK_CUTOUT, baked by the supplied client, including
    // the dark RGB of zero-alpha texels needed for opaque leaves.
    for(const [name,encoded] of Object.entries(data.leafMips)){
      const layer=data.textures.indexOf(name);
      if(layer<0)continue;
      const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
      for(let lod=0,start=0;lod<=4;lod++){
        const size=16>>lod;
        subTex(layer, bytes, 1, lod, size, start);
        start+=size*size*4;
      }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(target, this.blockTextures);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.anisotropic=gl.getExtension("EXT_texture_filter_anisotropic");
    this.maxAnisotropy=this.anisotropic?gl.getParameter(this.anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT):1;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      images.clouds,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(this.uniform.cloudMap, 1);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(target, gl.createTexture());
    const sheets = [images.water_flow, images.lava_flow];
    this.flowFrames = sheets.map((img) => img.height / 32);
    gl.texStorage3D(
      target,
      1,
      gl.RGBA8,
      32,
      32,
      this.flowFrames[0] + this.flowFrames[1],
    );
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    for (let i = 0; i < 2; i++)
      gl.texSubImage3D(
        target,
        0,
        0,
        0,
        i ? this.flowFrames[0] : 0,
        32,
        32,
        this.flowFrames[i],
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        sheets[i],
      );
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.uniform1i(this.uniform.flowAtlas, 5);
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(target,gl.createTexture());
    gl.texStorage3D(target,1,gl.RGBA8,32,32,data.particleSprites.length);
    data.particleSprites.forEach((name,i)=>{
      const img=images[name];
      gl.texSubImage3D(target,0,0,0,i,img.width,img.height,1,gl.RGBA,gl.UNSIGNED_BYTE,img);
    });
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.uniform.firstExplosionParticle,data.particleSprites.indexOf("particle/explosion_0"));
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.uniform1i(this.uniform.particleSprites,15);
    gl.activeTexture(gl.TEXTURE0);

    const upload = (unit, img, filter = gl.NEAREST) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      return texture;
    };
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    // Unit 14 is idle during the hand pass. Restore its shadow map afterwards.
    this.glintTexture=upload(14,images.glint_item,gl.LINEAR);
    this.shadowTexture=upload(14, images.entity_shadow);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.uniform.shadowMap,14);
    gl.activeTexture(gl.TEXTURE9);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 64, 64, 3);
    [images.chest_texture, images.chest_left, images.chest_right].forEach((img, i) =>
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 64, 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, img));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.uniform1i(this.uniform.chestAtlas, 9);
    upload(7, images.weather_rain);
    upload(8, images.weather_snow);
    gl.uniform1i(this.uniform.rainMap, 7);
    gl.uniform1i(this.uniform.snowMap, 8);
    this.tridentTexture=upload(6,images.hand_trident);
    this.shieldTexture=upload(6,images.shield_plain);
    this.decoratedShields=[upload(6,images.shield_plain),upload(6,images.shield_plain)];
    this.skinTexture=upload(6, images.player_skin);
    gl.uniform1i(this.uniform.skin, 6);
    this.sunTexture=upload(2,images.sun);
    // End reuses the sun and moon units, keeping the 16-unit WebGL 2 minimum.
    this.endSkyTexture=upload(2,images.end_sky);
    this.endFlashTexture=upload(3,images.end_flash);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.phases = data.moon.tracks["minecraft:visual/moon_phase"].keyframes.map(
      (k) => ({ ticks: k.ticks, map: upload(3, images[k.value]) }),
    );
    upload(4, stars(), gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.uniform.sunMap, 2);
    gl.uniform1i(this.uniform.moonMap, 3);
    gl.uniform1i(this.uniform.starsMap, 4);

    const attrs = data.dimension.attributes;
    this.ambient=rgb(attrs["minecraft:visual/ambient_light_color"]);
    this.blockTint=rgb(attrs["minecraft:visual/block_light_tint"]??"#ffd88c");
    this.lightPixels=new Uint8Array(16*16*4);
    this.flicker=0;
    this.lightTexture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE13);
    gl.bindTexture(gl.TEXTURE_2D,this.lightTexture);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,16,16);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(this.uniform.lightMap,13);
    gl.activeTexture(gl.TEXTURE0);
    const tint = attrs["minecraft:visual/cloud_color"];
    this.cloudBase = [
      ...rgb("#" + tint.slice(3)),
      parseInt(tint.slice(1, 3), 16) / 255,
    ];
    gl.uniform1f(
      this.uniform.cloudHeight,
      attrs["minecraft:visual/cloud_height"],
    );
    this.animals = new Animals(gl, data, images, this.uniform.mobAtlas);
    gl.uniform3f(this.uniform.dragonDissolveSkins,...DRAGON_DISSOLVE_SKINS.map(n=>data.skins.indexOf(n)));
    this.decorationTextures = new DecorationTextures(gl,this.uniform.decorationAtlas);
    this.vao = gl.createVertexArray();
    this.keys = new Set();
    this.reset(save, settings, source);
  }
  reset(save, settings = this.data.settings, source = null) {
    const { gl, data, images } = this;
    const biome = data.biomes[source?.biome ?? settings.biome] ?? data.biome;
    const view = source ? noiseRadius : range;
    gl.useProgram(this.program);
    this.builder?.close();
    this.builder=source??new NoiseSource("flat");
    this.flatSettings=source?null:settings;
    this.noise = source;
    this.lightTick=null;
    this.lightKey=null;
    this.blendBatch=this.blendPool=this.blendWork=null;
    this.animals.reset(save);
    this.animals.pickupSpawnWorld=this;
    this.endFight=save?.endFight??null;this.eyes=save?.eyes??[];this.eyeRequest=null;
    this.jukeboxes=new Map(save?.jukeboxes??[]);
    this.discUntil=0;
    this.frostTicks=new Map(save?.frostTicks??[]);this.lastBootPos=null;
    this.bobber=null;this.rockets=[];this.rocketEnds=[];this.spinTicks=0;
    this.source =
      source ?? new FlatLevelSource({ dimension: data.dimension, settings });
    this.void =
      !source &&
      settings.biome === "minecraft:the_void" &&
      this.source.layers.every((id) => id === air);
    this.surface = new Set();
    if (!source) {
      this.surface.add(this.source.minY);
      this.surface.add(this.source.getSpawnHeight() - 1);
      if (this.void) this.surface.add(this.source.minY + 3);
      this.source.layers.forEach((v, i) => {
        if (!solid(v) && solid(this.source.layers[i - 1] ?? air))
          this.surface.add(this.source.minY + i - 1);
      });
    }
    this.waterColor = rgb(biome.effects?.water_color ?? "#3f76e4");
    this.submergedTicks = 0;
    this.needles = new Map();
    this.time = 0;
    const sky = rgb(
        biome.attributes["minecraft:visual/sky_color"] ??
          data.dimension.attributes["minecraft:visual/sky_color"],
      ),
      fog = rgb(biome.attributes["minecraft:visual/fog_color"]??data.dimension.attributes["minecraft:visual/fog_color"]);
    this.rainFogMultiplier=0;
    gl.uniform1f(this.uniform.overlayLayer,data.textures.indexOf("block/water_overlay"));
    gl.uniform1f(this.uniform.iceLayer,data.textures.indexOf("block/ice"));
    const waterDistance=b=>{
      const end=b.attributes?.["minecraft:visual/water_fog_end_distance"];
      return typeof end==="number"?end:96*(end?.modifier==="multiply"?end.argument:1);
    };
    this.waterDistance=waterDistance(biome);
    this.atmospheres=new Map();
    for(const [id,b] of Object.entries(data.biomes)){
      const read=(name,base)=>rgb(b.attributes?.["minecraft:visual/"+name]??data.dimension.attributes["minecraft:visual/"+name]??base);
      this.atmospheres.set(id,[...read("sky_color"),...read("fog_color"),...read("water_fog_color","#050533"),waterDistance(b)]);
    }
    this.sky = sky;
    this.fog = fog;
    this.waterFog = rgb(
      biome.attributes["minecraft:visual/water_fog_color"] ?? "#050533",
    );
    gl.uniform3fv(this.uniform.skyColor, sky);
    gl.uniform3fv(
      this.uniform.fogColor,
      fog,
    );
    gl.uniform1f(this.uniform.farPlane, view * 16);
    this.defaultColors = {
      foliage: loadColor(images["colormap/foliage"], biome),
      dryFoliage: dryFoliageColor(images["colormap/dry_foliage"],biome),
      grass: loadColor(images["colormap/grass"], biome),
      water: this.waterColor,
    };
    this.biomeColors = new Map();

    for (const m of this.chunks.values()) this.gl.deleteBuffer(m.buffer);
    this.chunks.clear();
    this.cx = this.cz = null;
    this.flatWanted=null;this.visibilityKey=null;
    this.stairs=new Map(save?.stairs??[]);
    this.halves=new Map(save?.halves??[]);
    this.blockStateEdits=readSavedTrapdoors(save?.blockStateEdits,this.data,savedGateStates(save?.blockStateEdits,this.data));
    this.edits = new Map((save?.edits ?? []).map(([k, v]) => [k, new Map(v)]));
    for(const [key,state] of save?.blockStateEdits??[]){
      const kind=shapeKind(this,state?.id);
      if(!state||typeof state.properties!=="string")continue;
      if(state.id==="minecraft:barrel")state.properties=state.properties.replace("open=true","open=false");
      if(state.debug&&this.data.debugProperties?.[state.id]||isBed(state.id)||state.id==="minecraft:barrel"||state.id==="minecraft:ladder"||control(state.id)||isLamp(state.id)||
         state.id==="minecraft:farmland"&&/^moisture=[0-7]$/.test(state.properties)||
         state.id===snow&&/^layers=[1-8]$/.test(state.properties)||
         isAnvil(state.id)&&/^facing=(north|south|west|east)$/.test(state.properties)||
         isLightningRod(state.id)&&/^facing=(up|down|north|south|west|east),powered=(true|false)$/.test(state.properties)||
         isCrystal(state.id)&&/^facing=(up|down|north|south|west|east),waterlogged=(true|false)$/.test(state.properties)||
         isCoralPlant(state.id)&&/^(?:facing=(north|south|west|east),)?waterlogged=(true|false)$/.test(state.properties)||
         isCampfire(state.id)&&/^facing=(north|south|west|east),lit=(true|false)$/.test(state.properties)||
         isNativeDoublePlant(state.id)&&/^half=(lower|upper)$/.test(state.properties)||
         isRedstoneWire(state.id)||isRepeater(state.id)||isFunctional(state.id)||!!this.data.dimensionStates?.[state.id]||
         kind==="chain"&&/^axis=[xyz]$/.test(state.properties)||
         kind==="lantern"&&/^hanging=(true|false)$/.test(state.properties)||
         kind==="candle"&&/^candles=[1-4],lit=(true|false),waterlogged=false$/.test(state.properties)||
         orientedCube(this.data,state.id)&&validOrientation(state)||kind==="door"&&parseDoor(state)){
        const [x,,z]=key.split(",");
        if(this.edits.get((x>>4)+","+(z>>4))?.get(key)===state.id)this.blockStateEdits.set(key,state);
      }
    }
    this.controls=new Set([...this.blockStateEdits].filter(([,v])=>control(v.id)||isLamp(v.id)&&v.delay).map(([k])=>k));
    restoreDetectorRails(this);
    restoreCopper(this);
    restoreFarmland(this);
    restoreCorals(this);
    restoreGrowables(this);
    restorePortals(this,save);
    resetFlatInhabited(this,save?.mobInhabitedHistory,save==null);
    const ambient=(this.nether?data.nether:this.end&&data.end?data.end:data.dimension).attributes;
    this.ambient=rgb(ambient["minecraft:visual/ambient_light_color"]);
    this.blockTint=rgb(ambient["minecraft:visual/block_light_tint"]??"#ffd88c");
    this.endFlash=this.end&&data.end?.skybox==="end"?new EndFlashState():null;
    this.endSkyLightColor=this.endFlash?rgb(ambient["minecraft:visual/sky_light_color"]):null;
    this.hotbar = save?.hotbar?.slice() ?? Array(9).fill(null);
    this.counts = save?.counts ?? Array(9).fill(0);
    this.mining = null;
    this.weather = save?.weather ?? {
      raining: false,
      remaining: 12000 + Math.floor(Math.random() * 168001),
      level: 0,
      thundering: false,
      thunderRemaining: 12000 + Math.floor(Math.random() * 168001),
      thunderLevel: 0,
    };
    this.rodTimers = new Map();
    this.activeBiome = source?.biome ?? settings.biome;
    this.columns = null;
    this.flow = new Map(save?.flow ?? []);
    this.fluidTicks = new Map(save?.fluidTicks ?? []);
    restoreBubbleColumns(this,save?.bubbleColumns);
    restoreDownBubbleColumns(this,save?.bubbleColumns);
    this.bubbleColumnStateAt=(x,y,z)=>readBubbleColumnWithDown(this,x,y,z);
    this.coralDieTicks = new Map();
    this.fluidDirty = null;
    this.openChest = null;
    this.chests = new Map(save?.chests ?? []);
    this.waterlogged = new Set(save?.waterlogged ?? []);
    this.shelfItems = new Map(save?.shelfItems ?? []);
    this.signStyles=new Map(save?.signStyles??[]);
    this.pots=new Map(save?.pots??[]);
    this.signTexts = new Map(save?.signTexts ?? []);
    this.placedEntities = readPlacedEntities(save?.placedEntities);
    this.enderSlots = save?.enderSlots ?? Array(27).fill(null);
    this.furnaces = new Map(save?.furnaces ?? []);
    this.components=save?.components??Array(9).fill(null);
    this.damage = save?.damage ?? Array(9).fill(0);
    this.equipment=save?.equipment??Array(5).fill(null);
    this.storage = save?.storage ?? Array(27).fill(null);
    this.grid = [];
    this.cursor = null;
    this.debris=[];this.rainSoundTime=0;
    resetCampfireSmoke(this);
    this.dragonExplosionFX=null;
    this.drops = save?.drops ?? [];
    this.campfireCooking=restoreCampfireCooking(save?.campfireCooking);
    this.xpOrbs=save?.xpOrbs??[];
    this.falling = save?.falling ?? [];
    this.gravityTicks = new Map(save?.gravityTicks ?? []);
    this.dispenseTicks = new Map(save?.dispenseTicks ?? []);
    this.flying = false;
    this.jumpTime = 0;
    this.held = undefined;

    this.moveDist = 0;
    this.nextStep = 1;
    this.keys.clear();
    this.x = this.z = 0.5;
    this.y = this.void ? this.source.minY + 4 : this.source.getSpawnHeight();
    if (source) [this.x, this.y, this.z] = source.start;
    this.dx = this.dy = this.dz = this.pitch = this.yaw = this.slot = 0;
    this.grounded = true;
    this.last = 0;
    this.elapsed = 0;
    this.dayShift=save?.dayShift??0;this.bedSpawn=save?.bedSpawn??null;this.sleeping=null;this.bedMessage=null;
    this.vehicles=save?.vehicles??[];this.riding=null;
    this.creativeChorusUse=null;
    this.vaults=new Map(save?.vaults??[]);
    this.maps=readMaps(save?.maps);
    this.lastDeath=save?.lastDeath??null;
    this.spawn = save?.spawn ?? [this.x, this.y, this.z];
    this.swingStart = -10;
    this.crouched=false;
    this.cameraHeight=this.lastCameraHeight=1.62;
    this.viewState={bob:0,lastBob:0,walk:0,step:0,fov:1,lastFov:1,
      pitch:0,yaw:0,lastPitch:0,lastYaw:0,item:null,height:0,lastHeight:0,offItem:null,offHeight:0,lastOffHeight:0};
    this.resetHealth();
    if (save){
      Object.assign(this,save.player);
      if(!restoreRidingMinecart(this,save.ridingMinecart))restoreRidingBoat(this,save.ridingBoat);
    }
    this.endFlash?.prime(this.time);
    this.statusEffects=readPlayerStatusEffects(save?.player?.statusEffects);
    this.xp=save?.player?.xp??0;
    this.level=save?.player?.level??0;
    this.old = [this.x, this.y, this.z];
    this.refresh();
    if (source) for (const k of source.chunks.keys()) this.remesh(k);
    this.builder.enqueue(this,[]);
  }
  // The flat source is immutable. Keep changed blocks by chunk even after mesh eviction.
  // VoidStartPlatformFeature uses checkerboard distance.
  platform(x, y, z) {
    if (
      this.void &&
      y === this.source.minY + 3 &&
      Math.max(Math.abs(x - 8), Math.abs(z - 8)) <= 16
    )
      return x === 8 && z === 8 ? "minecraft:cobblestone" : "minecraft:stone";
  }
  isWaterlogged(x, y, z) {
    const k = x + "," + y + "," + z;
    return this.waterlogged?.has(k) || !!this.blockStateEdits?.get(k)?.properties?.includes("waterlogged=true");
  }
  xpForLevel(l=this.level){
    return l>=30?112+(l-30)*9:l>=15?37+(l-15)*5:7+l*2;
  }
  addXp(amount){
    if(!(amount>0))return;
    amount = mendingRepair(this, amount);
    if(!(amount>0))return;
    this.xp=(this.xp??0)+amount;
    while(this.xp>=this.xpForLevel(this.level)){
      this.xp-=this.xpForLevel(this.level);
      this.level=(this.level??0)+1;
    }
  }
  editBook(slot, pages, title=null, sign=false){
    return editBookItem(this, slot, pages, title, sign);
  }
  explodeAt(x,y,z,radius=4){
    this.setBlock(x,y,z,air,true);
    this.animals.explode({x:x+.5,y,z:z+.5},this,solid,radius);
  }
  inWater(y,px=this.x,pz=this.z) {
    const x = Math.floor(px),
      z = Math.floor(pz),
      h = Math.floor(y);
    const wl = this.isWaterlogged(x, h, z);
    return (
      (this.block(x, h, z) === water || wl) &&
      (this.block(x, h + 1, z) === water || this.isWaterlogged(x, h + 1, z) || y - h < (wl ? 8 : this.amount(x, h, z)) / 9)
    );
  }
  block(x, y, z) {
    const changes = this.edits.get((x >> 4) + "," + (z >> 4));
    return (
      changes?.get(x + "," + y + "," + z) ??
      this.platform(x, y, z) ??
      (this.noise
        ? this.noise.block(x, y, z)
        : this.source.layers[y - this.source.minY]) ??
      air
    );
  }
  // FallingBlock.getDelayAfterPlace and FallingBlockEntity.tick for full cubes.
  bubbleColumnStateAt(x,y,z){return bubbleColumnStateAt(this,x,y,z);}
  // FlowingFluid. Only non-source levels need a separate saved state.
  amount(x, y, z) {
    return this.flow.get([x, y, z].join(",")) ?? 8;
  }
  // SpongeBlock.onPlace: each native traversal counts the sponge among 65 accepted positions.
  absorbPlacedSponge(x,y,z,notifyWhilePlacing=true){
    const steps=[axes.down,axes.up,axes.north,axes.south,axes.west,axes.east],drained=[];
    const absorb=notifySelf=>{
      const pending=[[x,y,z,0]],seen=new Set([[x,y,z].join(",")]);
      let count=0;
      for(let i=0;i<pending.length&&count<64;i++){
        const [a,b,c,depth]=pending[i];
        if(depth){
          const id=this.block(a,b,c),key=[a,b,c].join(",");
          if(id===water||id==="minecraft:bubble_column")this.setBlock(a,b,c,air,true);
          else if(id==="minecraft:kelp"){
            // Stock kelp loot for an empty tool/no explosion is one kelp, before removal.
            this.looseItem([a,b,c],id);
            this.setBlock(a,b,c,air,true);
          }
          else if(id==="minecraft:seagrass"){
            // The stock short-seagrass pool requires shears; the sponge passes ItemStack.EMPTY.
            this.setBlock(a,b,c,air,true);
          }
          else if(this.isWaterlogged(a,b,c)){
            this.waterlogged.delete(key);
            const state=this.blockStateEdits.get(key);
            if(state?.id===id&&state.properties?.includes("waterlogged=true"))
              this.blockStateEdits.set(key,{...state,properties:state.properties.replace("waterlogged=true","waterlogged=false")});
            scheduleCoralDie(this,a,b,c);
            this.scheduleFluid(a,b,c);
            for(const [dx,dy,dz] of steps)this.scheduleFluid(a+dx,b+dy,c+dz);
            this.refreshLight(a,c);
          }else continue;
          count++;
          drained.push([a,b,c]);
          // The first adjacent removal notifies this still-dry sponge synchronously.
          // Further neighbor notifications from that inner pass are queued in Java.
          if(depth===1&&notifySelf&&this.block(x,y,z)==="minecraft:sponge")absorb(false);
        }
        if(depth===6)continue;
        for(const [dx,dy,dz] of steps){
          const A=a+dx,B=b+dy,C=c+dz,key=[A,B,C].join(",");
          if(seen.has(key))continue;
          seen.add(key);
          pending.push([A,B,C,depth+1]);
        }
      }
      if(count&&this.block(x,y,z)==="minecraft:sponge")this.setBlock(x,y,z,"minecraft:wet_sponge",true);
    };
    absorb(notifyWhilePlacing);
    if(!drained.length)return false;
    const affected=new Set();
    for(const [a,b,c] of [[x,y,z],...drained])this.patchBlock(a,b,c,affected);
    this.flushBlockPatches(affected);
    return true;
  }
  scheduleFluid(x, y, z) {
    const type = this.block(x, y, z),
      k = [x, y, z].join(",");
    if (!liquidBlock(type)) {
      this.fluidTicks.delete(k);
      return;
    }
    const due = this.time + (type === water ? 5 : 30);
    if ((this.fluidTicks.get(k) ?? Infinity) > due) this.fluidTicks.set(k, due);
  }
  tickFluids() {
    tickBubbleColumns(this); // scheduled block ticks precede scheduled fluid ticks
    tickDownBubbleColumns(this);
    if (!this.fluidTicks.size) return;
    this.fluidDirty = new Set();
    const sides = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    const available = (x, z) => !this.noise || this.noise.hasBlockColumn(x, z);
    for (const [k, due] of this.fluidTicks) {
      if (this.time < due) continue;
      const [x, y, z] = k.split(",").map(Number);
      if (!this.chunks.has((x >> 4) + "," + (z >> 4))) continue;
      this.fluidTicks.delete(k);
      const type = this.block(x, y, z);
      if (!liquidBlock(type)) continue;
      const drop = type === water ? 1 : 2;
      const pass = (X, Y, Z) =>
        Y >= this.source.minY && available(X, Z) && !solid(this.block(X, Y, Z));
      const source = (X, Y, Z) =>
        this.block(X, Y, Z) === type && !this.flow.has([X, Y, Z].join(","));
      const change = (X, Y, Z, id, level) => {
        this.setBlock(X, Y, Z, id, true);
        // setBlock may synchronously absorb this just-arrived water; no level on the resulting Air.
        if (level && this.block(X,Y,Z)===id) this.flow.set([X, Y, Z].join(","), level);
      };
      if (
        type === lava &&
        (this.block(x, y + 1, z) === water ||
          sides.some(([a, c]) => this.block(x + a, y, z + c) === water))
      ) {
        change(
          x,
          y,
          z,
          this.flow.has(k) ? "minecraft:cobblestone" : "minecraft:obsidian",
        );
        continue;
      }
      let max = 0,
        sources = 0;
      for (const [a, c] of sides)
        if (this.block(x + a, y, z + c) === type) {
          if (source(x + a, y, z + c)) sources++;
          max = Math.max(max, this.amount(x + a, y, z + c));
        }
      const below = this.block(x, y - 1, z);
      if (this.flow.has(k)) {
        if (
          type === water &&
          sources >= 2 &&
          (solid(below) || source(x, y - 1, z))
        )
          change(x, y, z, type);
        else {
          const level = this.block(x, y + 1, z) === type ? 8 : max - drop;
          if (level <= 0) {
            change(x, y, z, air);
            continue;
          }
          if (level !== this.flow.get(k)) change(x, y, z, type, level);
        }
      }
      if (type === lava && below === water) {
        change(x, y - 1, z, "minecraft:stone");
        continue;
      }
      const hole = pass(x, y - 1, z);
      if (hole && below !== type && !liquidBlock(below)) {
        change(x, y - 1, z, type, 8);
        if (sources < 3) continue;
      }
      if (hole && this.flow.has(k)) continue;
      const next = this.amount(x, y, z) - drop;
      if (next <= 0) continue;
      const canPass = (X, Z) =>
        pass(X, y, Z) &&
        !source(X, y, Z) &&
        (!liquidBlock(this.block(X, y, Z)) || this.block(X, y, Z) === type);
      const slope = (X, Z, d, px, pz) => {
        if (pass(X, y - 1, Z)) return d;
        if (d >= (type === water ? 4 : 2)) return 1000;
        let min = 1000;
        for (const [a, c] of sides) {
          if ((X + a === px && Z + c === pz) || !canPass(X + a, Z + c))
            continue;
          min = Math.min(min, slope(X + a, Z + c, d + 1, X, Z));
        }
        return min;
      };
      const paths = [];
      for (const [a, c] of sides) {
        const X = x + a,
          Z = z + c;
        if (canPass(X, Z)) paths.push([X, Z, slope(X, Z, 0, x, z)]);
      }
      const best = Math.min(...paths.map((p) => p[2]));
      for (const [X, Z, d] of paths)
        if (
          d === best &&
          (this.block(X, y, Z) !== type || this.amount(X, y, Z) < next)
        )
          change(X, y, Z, type, next);
    }
    const dirty = this.fluidDirty;
    this.fluidDirty = null;
    for (const key of dirty) this.rebuildChanged(key);
  }

  furnaceAt(pos) {
    const key = pos.join(",");
    if (!this.furnaces.has(key))
      this.furnaces.set(key, {
        slots: [null, null, null],
        burn: 0,
        total: 0,
        progress: 0,
      });
    return this.furnaces.get(key);
  }
  furnaceState(x,y,z){
    const f=this.furnaces.get([x,y,z].join(","));
    return "facing="+["south","west","north","east"][f?.facing??2]+",lit="+!!f?.burn;
  }
  // ClientLevel.doAnimateTick samples differences of two uniform integers.
  // Skip unsuccessful draws for this furnace using geometric waiting times.
  animateFurnace(x,y,z,f){
    const rand=Math.random;
    for(const r of [16,32]){
      const weight=d=>Math.max(0,r-Math.abs(d))/(r*r);
      const chance=weight(x-Math.floor(this.x))*weight(y-Math.floor(this.y))*weight(z-Math.floor(this.z));
      if(!chance)continue;
      const logMiss=Math.log1p(-chance);
      for(let i=0;(i+=1+Math.floor(Math.log1p(-rand())/logMiss))<=667;){
        const face=f.facing??2,side=rand()*.6-.3;
        const origin=[x+.5+[side,-.52,side,.52][face],y+rand()*6/16,z+.5+[.52,side,-.52,side][face]];
        this.fireParticle(origin,false);
        this.fireParticle(origin,true);
        if(rand()<.1)this.localSound("block.furnace.fire_crackle",origin,1,1);
      }
    }
  }
  playEndFightCue(type,pos){
    const cue=endFightSound(this,type,pos);
    if(cue)play(...cue);
  }
  localSound(name,[x,y,z],volume,pitch,sampleEntropy){
    const distance=Math.hypot(x-this.x,y-this.y-this.eyeHeight,z-this.z);
    if(distance<16){
      const gain=volume*(1-distance/16);
      if(sampleEntropy===undefined)play(name,gain,pitch);
      else play(name,gain,pitch,null,sampleEntropy);
    }
  }
  potionDrinkSound(heldCue=false){
    const entropy=globalThis.crypto?.getRandomValues?.(new Uint32Array(heldCue?2:1));
    const unit=i=>entropy?entropy[i]/0x100000000:.5;
    // Leave the original final mixer draw in place; only added sips use separate sample entropy.
    this.localSound("entity.generic.drink",[this.x,this.y,this.z],.5,.9+.1*unit(0),heldCue?unit(1):undefined);
  }
  allowParticle(){
    const mode=this.data.video.particles;
    return mode===0||mode===1&&Math.random()>=1/3;
  }
  fireParticle(origin,flame,motion,output=this.debris,scale=1){
    if(!this.allowParticle())return;
    const rand=Math.random;
    const pos=origin.map(v=>flame?v+(rand()-rand())*.05:v);
    const vel=pos.map(()=>rand()*.8-.4);
    const speed=(rand()+rand()+1)*.06/(Math.hypot(...vel)||1);
    const gray=flame?1:rand()*.3;
    output.push({fire:true,flame,pos,old:pos.slice(),gray,age:0,radius:.1*scale,
      vel:vel.map((v,k)=>(v*speed+(k===1?.1:0))*(flame?.01:.1)+(motion?.[k]??0)),
      life:Math.floor(8/(rand()*.8+.2))+(flame?4:0),
      size:(.1+.1*rand())*(flame?1:.75)});
  }
  lavaPop(pos){
    if(!this.allowParticle())return;
    const rand=Math.random,vel=pos.map(()=>rand()*.8-.4);
    const speed=(rand()+rand()+1)*.048/(Math.hypot(...vel)||1);
    this.debris.push({fire:true,molten:true,pos,old:pos.slice(),gray:1,age:0,radius:.1,
      vel:[vel[0]*speed,rand()*.4+.05,vel[2]*speed],
      size:(.1+.1*rand())*(.2+rand()*2),life:Math.floor(16/(rand()*.8+.2))});
  }
  animateLava(){
    // Sample only the trials that could produce a pop or ambient sound.
    const rand=Math.random;
    for(const r of [16,32]){
      const delta=()=>Math.floor(rand()*r)-Math.floor(rand()*r);
      const logMiss=Math.log1p(-.01495);
      for(let i=0;(i+=1+Math.floor(Math.log1p(-rand())/logMiss))<=667;){
        const x=Math.floor(this.x)+delta(),y=Math.floor(this.y)+delta(),z=Math.floor(this.z)+delta();
        if(this.block(x,y,z)!==lava||this.block(x,y+1,z)!==air)continue;
        const event=rand()*.01495;
        if(event<.01){
          const pos=[x+rand(),y+1,z+rand()];
          this.lavaPop(pos);
          this.localSound("block.lava.pop",pos,.2+rand()*.2,.9+rand()*.15);
        }
        if(event>=.00995)this.localSound("block.lava.ambient",[x,y,z],.2+rand()*.2,.9+rand()*.15);
      }
    }
  }
  tickFurnaces() {
    for (const [key, f] of this.furnaces) {
      const [x, y, z] = key.split(",").map(Number),
        chunk = (x >> 4) + "," + (z >> 4);
      if (!this.chunks.has(chunk)) continue;
      const lit = f.burn > 0;
      if (lit) f.burn--;
      const [input, fuel, output] = f.slots;
      if (f.input !== input?.id) {
        f.input = input?.id;
        f.progress = 0;
      }
      const bid = this.block(x, y, z);
      const recipe = bid === "minecraft:blast_furnace" ? this.data.blasting?.[input?.id] : bid === "minecraft:smoker" ? this.data.smoking?.[input?.id] : this.data.smelting[input?.id];
      const ready =
        recipe &&
        (!output || (output.id === recipe[0] && output.n + recipe[2] <= (this.data.stats[output.id]?.[0]??64)));
      if (ready && !f.burn && this.data.fuel[fuel?.id]) {
        f.total = f.burn = bid === "minecraft:furnace" ? this.data.fuel[fuel.id] : Math.max(1, Math.floor(this.data.fuel[fuel.id] / 2));
        // AbstractFurnaceBlockEntity.consumeFuel uses the original item craft remainder.
        const remainder=this.data.crafterRemainders?.[fuel.id];
        if (--fuel.n === 0) f.slots[1] = remainder?{id:remainder,n:1}:null;
        else if(remainder)this.looseItem([x,y,z],remainder);
      }
      if ((f.burn > 0) !== lit && (bid === "minecraft:blast_furnace" || bid === "minecraft:smoker")) {
        const st = this.blockStateEdits.get(key);
        if (st) {
          this.blockStateEdits.set(key, { id: bid, properties: st.properties.replace(/lit=(true|false)/, "lit=" + (f.burn > 0)) });
          this.patchBlock(x, y, z);
        }
      }
      if (f.burn && ready) {
        if (++f.progress >= recipe[1]) {
          f.progress = 0;
          // Check the live slot, including a bucket left by fuel on this tick.
          if(input.id==="minecraft:wet_sponge"&&f.slots[1]?.id==="minecraft:bucket"&&f.slots[1].n>0)
            f.slots[1]={id:"minecraft:water_bucket",n:1};
          if (--input.n === 0) f.slots[0] = null;
          f.slots[2] = { id: recipe[0], n: (output?.n ?? 0) + recipe[2] };
          f.xp=(f.xp??0)+1;
        }
      } else f.progress = f.burn ? 0 : Math.max(0, f.progress - 2);
      if(f.burn)this.animateFurnace(x,y,z,f);
      if (lit !== f.burn > 0) this.refreshLight(x, z);
    }
  }
  tickContainers() {
    for (const [key, box] of this.chests) {
      const [x, y, z] = key.split(",").map(Number);
      if (!this.chunks.has((x >> 4) + "," + (z >> 4))) continue;
      if (box.container === "minecraft:hopper") {
        tickHopper(this,box,[x,y,z]);
      }else if(box.container==="minecraft:crafter"){
        tickCrafter(this,box,[x,y,z]);
      } else if (box.container === "minecraft:brewing_stand") {
        brewTick(this,box,[x,y,z]);
      }
    }
  }
  scheduleGravity(x, y, z) {
    const id = this.block(x, y, z);
    const dragonEgg=id==="minecraft:dragon_egg";
    if (
      id !== "minecraft:sand" &&
      id !== "minecraft:gravel" &&
      !id.endsWith("_concrete_powder") && id !== "minecraft:red_sand" &&
      !dragonEgg&&!isAnvil(id)
    )
      return;
    const key = [x, y, z].join(",");
    if (!this.gravityTicks.has(key))
      this.gravityTicks.set(key, { x, y, z, id, due: this.time + (dragonEgg?5:2) });
  }
  tickGravity() {
    for (const [key, event] of this.gravityTicks) {
      const { x, y, z, id, due } = event;
      if (due > this.time || !this.chunks.has((x >> 4) + "," + (z >> 4)))
        continue;
      this.gravityTicks.delete(key);
      if (this.block(x, y, z) !== id || solid(this.block(x, y - 1, z)))
        continue;
      const state=isAnvil(id)?this.blockStateEdits.get(key):null;
      this.setBlock(x, y, z, air, true);
      this.falling.push({ id, x, z, y, oldY: y, startY: y, dy: 0, age: 0, state });
    }
    this.falling = this.falling.filter((entity) => {
      const { x, y, z, id } = entity;
      if (!this.chunks.has((x >> 4) + "," + (z >> 4))) return true;
      entity.age++;
      entity.oldY = y;
      entity.dy -= 0.04;
      const next = y + entity.dy;
      for (let j = Math.floor(y) - 1; j >= Math.floor(next); j--) {
        const crossed=this.block(x,j,z);
        if(crossed===water&&id.endsWith("_concrete_powder")){
          this.setBlock(x,j,z,id.slice(0,-7),true);
          return false;
        }
        if (!solid(crossed)) continue;
        let landedId=id;
        if(isAnvil(id)){
          const fallDist=Math.ceil((entity.startY??y)-(j+1)-1);
          if(fallDist>=0){
            const damage=Math.min(40,Math.floor(fallDist*2));
            if(!this.creative&&damage>0&&this.x+.3>x&&this.x-.3<x+1&&this.z+.3>z&&this.z-.3<z+1&&this.y<j+2&&this.y+this.bodyHeight>j+1)
              this.hurt(damage);
            if(damage>0&&Math.random()<.05+fallDist*.05)
              landedId=id==="minecraft:anvil"?"minecraft:chipped_anvil":id==="minecraft:chipped_anvil"?"minecraft:damaged_anvil":null;
          }
          if(!landedId){this.localSound("block.anvil.destroy",[x+.5,j+1.5,z+.5],1,1);return false;}
          this.localSound("block.anvil.land",[x+.5,j+1.5,z+.5],1,1);
        }
        if (!solid(this.block(x, j + 1, z)))
          this.setBlock(x, j + 1, z, landedId, true, undefined, undefined, entity.state?{...entity.state,id:landedId}:null);
        return false;
      }
      entity.y = next;
      entity.dy *= Math.fround(0.98);
      return (
        entity.age <= 600 && (entity.age <= 100 || next > this.source.minY)
      );
    });
  }
  notifyJukebox(pos){notifySignal(this,pos);}
  notifyFrame(pos){notifySignal(this,pos);}
  notifyDispense(pos){notifySignal(this,pos);}
  setBlock(x, y, z, id, quiet = false, half="bottom", facing=Math.floor(this.yaw/90+.5)&3, nativePose=null) {
    const previous=this.block(x,y,z);
    // WetSpongeBlock.onPlace uses the native dimension environment, not a bucket or timer.
    const driesOnPlacement=previous!==id&&id==="minecraft:wet_sponge"&&
      (this.nether?this.data.nether:this.end?this.data.end:this.data.dimension)?.attributes?.["minecraft:gameplay/water_evaporates"]===true;
    if(isCampfire(previous)&&previous!==id)spillCampfireFood(this,x,y,z);
    if(previous!==id)this.dispenseTicks?.delete([x,y,z].join());
    if(this.data.leashFences?.includes(previous)&&!this.data.leashFences.includes(id))loseLeadAnchor(this,[x,y,z]);
    if(previous!==id&&previous==="minecraft:jukebox")ejectDisc(this,[x,y,z],true);
    if(previous!==id&&id==="minecraft:jukebox")this.jukeboxes.set([x,y,z].join(),{index:-1,playing:false,ticks:0,playlist:false});
    const oldBed=previous!==id&&isBed(previous)?bedAt(this,[x,y,z],previous):null;
    const oldDoor=previous!==id&&!id.endsWith("_door")&&previous.endsWith("_door")?doorAt(this,x,y,z,previous):null;
    // ConcretePowderBlock.touchesLiquid excludes water underneath a dry placement.
    if(id.endsWith("_concrete_powder")&&(previous===water||
      Object.values(axes).some(([a,b,c])=>b>=0&&this.block(x+a,y+b,z+c)===water)))id=id.slice(0,-7);
    if(isIndented(id)&&!indentedCanSurvive(this,x,y,z,id))id="minecraft:dirt";
    const location=[x,y,z].join(",");
    if(previous!==id&&(id==="minecraft:campfire"||previous==="minecraft:campfire"))indexCampfireSmoke(this,x,y,z,id);
    if(previous!==id&&isDispenser(previous))this.dispenseTicks?.delete(location);
    const prevDoubleHalf=previous!==id&&isNativeDoublePlant(previous)?(this.blockStateEdits?.get(location)??this.noise?.nativeState(x,y,z))?.properties:null;
    const prevPistonProps=previous!==id&&(isPiston(previous)||previous==="minecraft:piston_head")?this.blockStateEdits?.get(location)?.properties:null;
    if(this.data.stairs[id])this.stairs.set(location,[facing,half]);
    else this.stairs.delete(location);
    if(this.data.slabs[id])this.halves.set(location,half);
    else this.halves.delete(location);
    const gateMap=this.blockStateEdits??(this.blockStateEdits=new Map());
    if(gateSupported(this.data,id))
      writeGateState(gateMap,x,y,z,placeGate(this,id,x,y,z,["south","west","north","east"][facing]));
    else if(trapdoorSupported(this.data,id))
      writeTrapdoorState(gateMap,x,y,z,nativePose?.id===id?nativePose:createTrapdoor(id,"north","bottom"));
    else if(isBed(id)&&nativePose?.id===id)gateMap.set(location,nativePose);
    else if(id==="minecraft:barrel"||id==="minecraft:ladder")gateMap.set(location,nativePose??{id,properties:"facing=north"+(id.endsWith(":barrel")?",open=false":"")});
    else if(isLamp(id))gateMap.set(location,{id,properties:nativePose?.properties??(id.endsWith("copper_bulb")?"lit=false,powered=false":"lit=false")});
    else if(control(id)&&nativePose?.id===id)gateMap.set(location,nativePose);
    else if(["chain","lantern"].includes(shapeKind(this,id))){
      const {properties}=hangingShape(this,id,x,y,z,nativePose);
      gateMap.set(location,{id,properties});
    }
    else if(shapeKind(this,id)==="candle")
      gateMap.set(location,nativePose?.id===id?nativePose:candleState(id));
    else if(shapeKind(this,id)==="door"&&nativePose?.id===id)
      gateMap.set(location,serializeDoor(nativePose));
    else if(id===snow)
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"layers=1"});
    else if(id==="minecraft:farmland")
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"moisture=0"});
    else if(isAnvil(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"facing="+["west","north","east","south"][facing]});
    else if(isLightningRod(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"facing=up,powered=false"});
    else if(isCrystal(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"facing=up,waterlogged=false"});
    else if(isCoralPlant(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:(id.endsWith("_wall_fan")?"facing=north,":"")+"waterlogged=false"});
    else if(isCampfire(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"facing="+["north","east","south","west"][facing]+",lit=true"});
    else if(isNativeDoublePlant(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"half=lower"});
    else if(isDecor(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:isShelf(id)?"facing=north":"rotation=0"});
    else if(isRedstoneWire(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"east=none,north=none,power=0,south=none,west=none"});
    else if(isRepeater(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"delay=1,facing="+["north","east","south","west"][facing]+",locked=false,powered=false"});
    else if(isFunctional(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:""});
    else if(!this.data.states?.[id]&&this.data.dimensionStates?.[id])
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:defaultStateProps(this.data,id)});
    else if(id.endsWith("_mushroom_block")||id==="minecraft:mushroom_stem")
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"down=true,east=true,north=true,south=true,up=true,west=true"});
    else if(id.endsWith("_glazed_terracotta")||isCarvedPumpkin(id))
      gateMap.set(location,nativePose?.id===id?nativePose:{id,properties:"facing="+["north","east","south","west"][facing]});
    else if(pillar(this.data,id))
      gateMap.set(location,{id,properties:nativePose?.id===id?nativePose.properties:"axis=y"});
    else gateMap.delete(location);
    if (!quiet&&!driesOnPlacement) {
      if (id === air) blockSound(this.block(x, y, z), "break");
      else blockSound(id, "place");
    }
    const cx = x >> 4,
      cz = z >> 4,
      key = cx + "," + cz;
    if (!this.edits.has(key)) this.edits.set(key, new Map());
    this.edits.get(key).set([x, y, z].join(","), id);
    if(this.data.copper?.[previous]||this.data.copper?.[id])indexCopper(this,x,y,z,id);
    if(previous==="minecraft:farmland"||id==="minecraft:farmland")indexFarmland(this,x,y,z,id);
    if(isGrowable(previous)||isGrowable(id))indexGrowable(this,x,y,z,id);
    if(oldBed&&this.block(...oldBed.other)===previous&&bedAt(this,oldBed.other,previous)?.other.join()===location)
      this.setBlock(...oldBed.other,air,true);
    if(oldDoor){
      const otherY=y+(oldDoor.half==="lower"?1:-1);
      if(this.block(x,otherY,z)===previous&&doorAt(this,x,otherY,z,previous)?.half!==oldDoor.half)
        this.setBlock(x,otherY,z,air,true);
    }
    if(previous!==id){
      this.waterlogged?.delete(location);
      if(isShelf(previous)&&this.shelfItems?.has(location)){
        for(const st of this.shelfItems.get(location))if(st)this.looseItem([x,y,z],st.id);
        this.shelfItems.delete(location);
      }
      this.signTexts?.delete(location);
      this.signStyles?.delete(location);
      const contents=this.pots?.get(location)?.item;
      if(contents)for(let i=0;i<contents.n;i++)this.drops.push({id:contents.id,components:contents.components,damage:contents.damage,
        x:x+.5,y:y+.25,z:z+.5,age:0,dx:0,dy:.2,dz:0,bob:0});
      this.pots?.delete(location);
      this.vaults?.delete(location);
    }
    if(previous!==id&&isNativeDoublePlant(previous)){
      const otherY=y+(prevDoubleHalf==="half=upper"?-1:1);
      if(this.block(x,otherY,z)===previous)this.setBlock(x,otherY,z,air,true);
    }
    if(prevPistonProps){
      const pOffsets={north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0],up:[0,1,0],down:[0,-1,0]};
      const f=prevPistonProps.match(/facing=(\w+)/)?.[1];
      const d=pOffsets[f];
      if(d&&isPiston(previous)&&prevPistonProps.includes("extended=true")&&this.block(x+d[0],y+d[1],z+d[2])==="minecraft:piston_head")
        this.setBlock(x+d[0],y+d[1],z+d[2],air,true);
      if(d&&previous==="minecraft:piston_head"&&isPiston(this.block(x-d[0],y-d[1],z-d[2]))&&this.blockStateEdits.get([x-d[0],y-d[1],z-d[2]].join(","))?.properties?.includes("extended=true"))
        this.setBlock(x-d[0],y-d[1],z-d[2],air,true);
    }
    if(isRail(id)||isRail(previous))updateRailNetwork(this,x,y,z);
    const incomingWater=id===water&&previous!==water;
    let floodedSponges=null;
    for(const [dx,dy,dz] of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
      const nx=x+dx,ny=y+dy,nz=z+dz,nid=this.block(nx,ny,nz);
      if(incomingWater&&nid==="minecraft:sponge"){
        // Reuse the existing neighbor walk; native notification order is W,E,D,U,N,S.
        floodedSponges??=[];
        floodedSponges[dx<0?0:dx>0?1:dy<0?2:dy>0?3:dz<0?4:5]=[nx,ny,nz];
      }
      if(isDecor(nid)&&!decorSupports(this,nx,ny,nz,nid,this.blockStateEdits.get(nx+","+ny+","+nz)?.properties)){
        const drop=this.data.loots[nid]??nid;
        this.setBlock(nx,ny,nz,air,true);
        this.looseItem([nx,ny,nz],drop);
      }
    }
    const aboveId=this.block(x,y+1,z);
    const aboveKind=shapeKind(this,aboveId);
    for(const dy of [-1,1]){
      const lantern=dy===1?aboveId:this.block(x,y-1,z);
      if(!isLantern(lantern))continue;
      const hanging=dy===-1;
      if(hangingShape(this,lantern,x,y+dy,z).properties==="hanging="+hanging&&!supportsLantern(this,x,y,z,hanging)){
        this.setBlock(x,y+dy,z,air,true);
        this.drops.push({id:lantern,x:x+.5,y:y+dy+.25,z:z+.5,age:0,dx:0,dz:0,dy:.2,bob:0});
      }
    }
    if(aboveKind==="candle"&&!this.candleSupport(x,y,z,id)||id===air&&aboveKind==="carpet"||aboveId.endsWith("_door")&&doorAt(this,x,y+1,z,aboveId)?.half==="lower"&&!fullFace(this,x,y,z,id,true)){
      const count=aboveKind==="candle"?candleAt(this,aboveId,x,y+1,z).count:1;
      this.setBlock(x,y+1,z,air,true);
      for(let i=0;i<count;i++)this.drops.push({id:aboveId,x:x+.5,y:y+1.25,z:z+.5,age:0,dx:0,dz:0,dy:.2,bob:0});
    }
    // FenceGateBlock.updateShape ignores longitudinal neighbors. Reuse the
    // authoritative current pose, including untouched native gate states.
    if(this.data.fenceGates?.walls.some(w=>w===previous||w===id))
      for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
        const gate=gateAt(this,a,y,b);
        if(!gate||((gate.facing==="east"||gate.facing==="west")===(a!==x)))continue;
        const next=updateGateWall(this,a,y,b,gate);
        if(next!==gate)writeGateState(gateMap,a,y,b,next);
      }
    const uprooted=(plants.has(aboveId)&&!plantSupports(this,aboveId,x,y,z,id))||(isNativeDoublePlant(aboveId)&&this.blockStateEdits.get([x,y+1,z].join())?.properties==="half=lower"&&!(aboveId==="minecraft:pitcher_plant"?id==="minecraft:farmland":this.data.vegetation?.includes(id)));
    if(uprooted&&this.data.potted?.[aboveId])this.looseItem([x,y+1,z],aboveId);
    const removedSupport=uprooted||id===air&&torches.has(aboveId);
    if (removedSupport)
      this.edits.get(key).set([x, y + 1, z].join(","), air);
    updateIndentedBelow(this,x,y,z);
    const pos = [x, y, z].join(",");
    const isFurnaceType=id==="minecraft:furnace"||id==="minecraft:blast_furnace"||id==="minecraft:smoker";
    // Release the previous block's inventory before allocating the replacement.
    const furnace=this.furnaces.get(pos),prevBox=this.chests.get(pos);
    const prevBoxId=prevBox&&(prevBox.shulker??prevBox.container??(prevBox.barrel?"minecraft:barrel":"minecraft:chest"));
    const release=f=>{
      if(f.shulker)shulkerDrop(this,f);
      else for (const stack of f.slots)
        if (stack)
          for (let i = 0; i < stack.n; i++)
            this.drops.push({
              id: stack.id,
              components: stack.components,
              damage: stack.damage,
              x: x + 0.5,
              y: y + 0.5,
              z: z + 0.5,
              age: 0,
              dy: 0.2,
              dx: Math.random() * 0.2 - 0.1,
              dz: Math.random() * 0.2 - 0.1,
              bob: 0,
            });
    };
    if(furnace&&(!isFurnaceType||previous!==id)){
      this.furnaces.delete(pos);
      release(furnace);
    }
    if(prevBox&&id!==prevBoxId){
      const other=this.chests.get(prevBox.partner);
      if(other?.partner===pos){delete other.partner;delete other.half;}
      this.chests.delete(pos);
      release(prevBox);
    }
    if(isFurnaceType)this.furnaceAt([x,y,z]).facing=(facing+2)%4;
    const boxSize=(id==="minecraft:dispenser"||id==="minecraft:dropper"||id==="minecraft:crafter")?9:(id==="minecraft:hopper"||id==="minecraft:brewing_stand")?5:(id==="minecraft:trapped_chest"||id==="minecraft:copper_chest"||id.endsWith("_copper_chest"))?27:0;
    if(id==="minecraft:barrel"&&!this.chests.has(pos))this.chests.set(pos,{barrel:true,cell:[x,y,z],slots:Array(27).fill(null)});
    else if(boxSize&&!this.chests.has(pos))this.chests.set(pos,{barrel:true,container:id,cell:[x,y,z],slots:Array(boxSize).fill(null),fuel:0,progress:0,cooldown:0});
    if(isShulker(id)&&!this.chests.has(pos))
      this.chests.set(pos,nativePose?.shulker===id?nativePose:makeShulker(id,[x,y,z],{before:[x,y+1,z],cell:[x,y,z]}));
    if (id === "minecraft:chest" && !this.chests.has(pos)) {
      const turn = (((Math.round(this.yaw / 90) + 2) % 4) + 4) % 4;
      const box = { slots: Array(27).fill(null), turn };
      this.chests.set(pos, box);
      if (!this.keys.has("ShiftLeft") && !this.keys.has("ShiftRight")) {
        for (const sign of [-1, 1]) {
          const key = [
            x + sign * Math.round(Math.cos((turn * Math.PI) / 2)),
            y,
            z + sign * Math.round(Math.sin((turn * Math.PI) / 2)),
          ].join(",");
          const other = this.chests.get(key);
          if (other && !other.partner && other.turn === turn) {
            box.partner = key;
            other.partner = pos;
            box.half = sign;
            other.half = -sign;
            break;
          }
        }
      }
    }
    if(previous!==id)checkLadders(this,x,y,z);
    updateControls(this,[x,y,z],previous,id);
    updateFrame(this,x,y,z,id);
    this.flow.delete([x, y, z].join(","));
    noteBubbleColumnBlock(this,x,y,z,previous,id);
    noteDownBubbleColumnBlock(this,x,y,z,previous,id);
    this.scheduleFluid(x, y, z);
    for (const [a, b, c] of Object.values(axes))
      this.scheduleFluid(x + a, y + b, z + c);
    if(id===water)for(const [a,b,c] of Object.values(axes)){
      if(b>0)continue;
      const powder=this.block(x+a,y+b,z+c);
      if(powder.endsWith("_concrete_powder"))this.setBlock(x+a,y+b,z+c,powder.slice(0,-7),true);
    }
    this.scheduleGravity(x, y, z);
    for (const [a, b, c] of Object.values(axes))
      this.scheduleGravity(x + a, y + b, z + c);
    if(driesOnPlacement){
      this.setBlock(x,y,z,"minecraft:sponge",true);
      // BlockItem observes the resulting dry block before its ordinary place sound/consumption.
      if(!quiet){blockSound(this.block(x,y,z),"place");this.patchBlock(x,y,z);}
      return;
    }
    // The later neighbor notification is already inside the native update queue, so no nested pass.
    if(floodedSponges)for(const pos of floodedSponges)
      if(pos&&this.block(...pos)==="minecraft:sponge")this.absorbPlacedSponge(...pos,false);
    scheduleCoralDie(this,x,y,z);
    if(id==="minecraft:sponge"&&previous!==id&&this.absorbPlacedSponge(x,y,z))return;
    if(!quiet)this.patchBlock(x,y,z);
    // Air and ordinary glass have identical light propagation. Only local
    // faces and the water corners next to the edit can change in this case.
    const clear=v=>v===air||v==="minecraft:glass"||v.endsWith("_stained_glass");
    this.refreshLight(x,z,!removedSupport&&clear(previous)&&clear(id)?1:15);
  }
  // Update just the edited voxel and its neighbours before the next frame.
  // The full relight/mesh job atomically replaces the temporary geometry.
  patchBlock(x,y,z,batch=null){
    const affected=batch??new Set(),cells=[[0,0,0],...Object.values(axes)];
    // Fluid corner heights read diagonally and upward; a top flowing texture
    // also reads below each cardinal neighbor. Patch the dependent liquid
    // cells in the same frame, including diagonals in other chunks.
    for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){
      if(!a&&!c)continue;
      if(a&&c&&liquidBlock(this.block(x+a,y,z+c)))cells.push([a,0,c]);
      if(liquidBlock(this.block(x+a,y-1,z+c)))cells.push([a,-1,c]);
      if((!a||!c)&&liquidBlock(this.block(x+a,y+1,z+c)))cells.push([a,1,c]);
    }
    for(const [a,b,c] of cells){
      const X=x+a,Y=y+b,Z=z+c,k=(X>>4)+","+(Z>>4);
      const m=this.chunks.get(k);
      if(!m)continue;
      affected.add(m);
      this.visibilityKey=null;
      m.patch??=new Map();
      const col=(X&15)*16+(Z&15);
      if(!m.patch.has(col))m.patch.set(col,new Set());
      m.patch.get(col).add(Y);
    }
    if(!batch)this.flushBlockPatches(affected);
  }
  flushBlockPatches(affected){
    for(const m of affected){
      const cx=(m.x-8)/16,cz=(m.z-8)/16;
      const result=this.mesh(cx,cz,m.patch);
      // Omit old draw ranges without writing into buffers still used by the GPU.
      const skip=[];
      for(let i=0;i<m.owners.length;i+=3){
        const id=m.owners[i];
        if(m.patch.get(id>>9)?.has((id&511)+meshMin(this)))
          skip.push([m.owners[i+1],m.owners[i+2]]);
      }
      m.baseRanges??=m.ranges;
      const ranges=[];
      let j=0;
      for(const r of m.baseRanges){
        let first=r.start,end=first+r.count;
        while(j<skip.length&&skip[j][0]<end){
          const [pos,n]=skip[j++];
          if(pos>first)ranges.push({...r,start:first,count:pos-first});
          first=pos+n;
        }
        if(first<end)ranges.push({...r,start:first,count:end-first});
      }
      m.ranges=ranges;
      m.preview=result.vertices.subarray(0,result.count/6*40);
      // Replace the entire blended pass atomically, including newly exposed water.
      if(m.liquid||result.liquid||m.glassPreview){
        const src=m.translucent, local=result.translucent;
        const faces=new Float32Array((src?.length??0)+(local?.length??0));
        const layers=[];
        let n=0;
        for(let i=0;i<m.liquidOwners.length;i++){
          const key=m.liquidOwners[i];
          if(m.patch.get(key>>9)?.has((key&511)+meshMin(this)))continue;
          layers.push(m.liquidSections[i]);
          faces.set(src.subarray(i*40,i*40+40),n);
          n+=40;
        }
        if(local)faces.set(local,n);
        for(const y of result.liquidSections)layers.push(y);
        m.glassPreview=faces.subarray(0,n+(local?.length??0));
        m.previewLayers=Int16Array.from(layers);
      }
    }
  }
  refreshLight(x,z,radius=15) {
    const dirty = new Set([(x>>4)+","+(z>>4)]);
    for (const a of [-radius, 0, radius])
      for (const c of [-radius, 0, radius])
        dirty.add(((x + a) >> 4) + "," + ((z + c) >> 4));
    for (const k of dirty)
      if (this.fluidDirty) this.fluidDirty.add(k);
      else this.rebuildChanged(k,k===((x>>4)+","+(z>>4)));
  }
  rebuildChanged(k,direct=false){
    if(!(this.noise??this).chunks.has(k)&&!this.flatWanted?.has(k))return;
    this.builder.invalidate(this,k,direct);
  }
  upload(k,{vertices,...mesh}){
    const gl=this.gl,old=this.chunks.get(k);
    const buffer=old?.buffer??gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    this.markUploaded(mesh,old);
    this.chunks.set(k,{...mesh,buffer,chunk:null});
    this.columns=null;
  }
  // SectionRenderDispatcher tracks the first upload, including off-screen sections.
  markUploaded(mesh,old){
    this.visibilityKey=null;
    const time=performance.now(),times=mesh.uploaded=old?.uploaded??new Map();
    for(const range of mesh.ranges){
      const section=range.y>>4;
      if(!times.has(section))times.set(section,time);
      range.mask=1<<(section-(meshMin(this)>>4));
      range.uploaded=times.get(section);
    }
    for(const section of mesh.chestLayers??[])if(!times.has(section))times.set(section,time);
    const layers=mesh.liquidLayers=[...new Set(mesh.liquidSections)];
    for(const section of layers)if(!times.has(section))times.set(section,time);
  }
  remesh(k) {
    this.columns = null;
    const old = this.chunks.get(k);
    const mesh = this.mesh(...k.split(",").map(Number));
    if (old) this.gl.deleteBuffer(old.buffer);
    this.markUploaded(mesh,old);
    this.chunks.set(k, mesh);
  }
  // StairBlock.getStairsShape. Keep only the placed direction and half in saves.
  stairProperty(x,y,z,state=this.stairs.get(x+","+y+","+z)??[3,"bottom"]){
    const [f,h]=state;
    const at=i=>this.stairs.get([x+[0,-1,0,1][i],y,z+[1,0,-1,0][i]].join(","));
    let shape="straight";
    for(const outer of [true,false]){
      const other=at(outer?f:(f+2)%4);
      if(!other||other[1]!==h||!((other[0]^f)&1))continue;
      const side=at(outer?(other[0]+2)%4:other[0]);
      if(side&&side[0]===f&&side[1]===h)continue;
      shape=(outer?"outer_":"inner_")+((f+3)%4===other[0]?"left":"right");
      break;
    }
    return "facing="+["south","west","north","east"][f]+",half="+h+",shape="+shape;
  }
  hasGateShapes(){return !!this.data.fenceGates&&(!!this.edits?.size||!!this.blockStateEdits?.size||this.noise?.generationVersion===2);}
  gateBoxes(x,y,z,id){const gate=gateAt(this,x,y,z,id);return gate?gateCollision(gate):null;}
  useFenceGate(hit){
    const shift=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight");
    if(!hit?.id?.endsWith("_fence_gate")||!gateAllowsUse(shift,this.hotbar[this.slot],this.equipment[4]?.id))return false;
    const previous=gateAt(this,...hit.cell,hit.id);
    if(!previous||this.woolActionTarget(hit))return false;
    const next=toggleGate(previous,gateFacing(this.yaw));
    if(!next)return false;
    const [x,y,z]=hit.cell;
    writeGateState(this.blockStateEdits,x,y,z,next);
    this.patchBlock(x,y,z);
    this.refreshLight(x,z,1);
    this.swingStart=this.time;
    this.localSound(gateSounds(next.id)+(next.open?".open":".close"),[x+.5,y+.5,z+.5],1,.9+Math.random()*.1);
    return true;
  }
  trapdoorBoxes(x,y,z,id){
    const state=trapdoorAt(this,x,y,z,id);
    return state?trapdoorBox(state):null;
  }
  useTrapdoor(hit){
    const shift=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight");
    if(!hit?.id?.endsWith("_trapdoor")||!gateAllowsUse(shift,this.hotbar[this.slot],this.equipment[4]?.id))return false;
    const previous=trapdoorAt(this,...hit.cell,hit.id);
    if(!previous||this.woolActionTarget(hit))return false;
    const next=trapdoorManualUse(this.data,previous);
    if(!next)return false;
    const [x,y,z]=hit.cell;
    writeTrapdoorState(this.blockStateEdits,x,y,z,next);
    this.patchBlock(x,y,z);
    this.refreshLight(x,z,1);
    this.swingStart=this.time;
    const sound=trapdoorSound(this.data,next);
    if(sound)this.localSound(sound,[x+.5,y+.5,z+.5],1,.9+Math.random()*.1);
    return true;
  }
  looseItem(cell,id){
    const [x,y,z]=cell;
    this.drops.push({id,x:x+.5,y:y+.25,z:z+.5,age:0,dx:0,dz:0,dy:.2,bob:0});
  }
  usePot(hit){
    if(!hit||shapeKind(this,hit.id)!=="pot")return false;
    const main=this.hotbar[this.slot],off=this.equipment[4];
    if(!gateAllowsUse(this.keys.has("ShiftLeft")||this.keys.has("ShiftRight"),main,off?.id))return false;
    const empty=hit.id==="minecraft:flower_pot";
    const left=!main&&off&&this.data.potted[off.id];
    const filled=this.data.potted[left?off.id:main];
    if(filled&&empty){
      this.setBlock(...hit.cell,filled,true);
      if(!this.creative){
        if(left){if(--off.n===0)this.equipment[4]=null;}
        else if(--this.counts[this.slot]===0){this.hotbar[this.slot]=null;this.components[this.slot]=null;}
      }
    }else if(!filled&&!empty){
      const id=Object.keys(this.data.potted).find(k=>this.data.potted[k]===hit.id);
      if(!id)return true;
      const limit=this.data.stats[id]?.[0]??64;
      const hot=this.hotbar.findIndex((v,i)=>v===id&&this.counts[i]<limit&&!this.components[i]);
      const bag=this.storage.find(v=>v?.id===id&&v.n<limit&&!v.components);
      const slot=this.hotbar.indexOf(null),storage=this.storage.indexOf(null);
      if(hot>=0)this.counts[hot]++;
      else if(bag)bag.n++;
      else if(slot>=0){this.hotbar[slot]=id;this.counts[slot]=1;this.components[slot]=null;this.damage[slot]=0;}
      else if(storage>=0)this.storage[storage]={id,n:1};
      else this.looseItem(hit.cell,id);
      this.setBlock(...hit.cell,"minecraft:flower_pot",true);
    }else return true;
    this.patchBlock(...hit.cell);
    this.swingStart=this.time;
    return true;
  }
  candleSupport(x,y,z,id){
    return fullFace(this,x,y,z,id,true)||tallBarrier(id);
  }
  useCandle(hit){
    if(!hit||shapeKind(this,hit.id)!=="candle")return false;
    const c=candleAt(this,hit.id,...hit.cell),main=this.hotbar[this.slot];
    const off=!this.placeableItem(main)&&this.equipment[4]?.id===hit.id?this.equipment[4]:null;
    const held=off?.id??main;
    const add=held===hit.id&&c.count<4&&!this.keys.has("ShiftLeft")&&!this.keys.has("ShiftRight");
    if(!add&&(held||!c.lit))return false;
    if(add){
      if(!this.creative){
        if(off){if(--off.n===0)this.equipment[4]=null;}
        else if(--this.counts[this.slot]===0)this.hotbar[this.slot]=null;
      }
    }else{
      candleParticles(this,hit.cell,c.count,true);
      this.localSound("block.candle.extinguish",hit.cell,1,1);
    }
    this.setBlock(...hit.cell,c.id,!add,undefined,undefined,candleState(c.id,c.count+Number(add),add&&c.lit));
    if(!add)this.patchBlock(...hit.cell);
    this.swingStart=this.time;
    return true;
  }
  supportCube(id){return solid(id)&&!isNativeDoublePlant(id);}
  useDoor(hit){
    if(!hit?.id.endsWith("_door")||!this.data.dimensionStates?.[hit.id]?.canOpenByHand)return false;
    if(!gateAllowsUse(this.keys.has("ShiftLeft")||this.keys.has("ShiftRight"),this.hotbar[this.slot],this.equipment[4]?.id)||this.woolActionTarget(hit))return false;
    const [x,y,z]=hit.cell,d=doorAt(this,x,y,z,hit.id);
    if(!d)return false;
    const bottom=y-Number(d.half==="upper");
    if(this.block(x,bottom,z)!==d.id||this.block(x,bottom+1,z)!==d.id)return false;
    for(const half of ["lower","upper"]){
      const Y=bottom+Number(half==="upper");
      this.setBlock(x,Y,z,d.id,true,undefined,undefined,{...d,half,open:!d.open});
    }
    this.patchBlock(x,bottom,z);
    this.swingStart=this.time;
    const def=this.data.dimensionStates[d.id];
    this.localSound(d.open?def.closeSound:def.openSound,[x+.5,y+.5,z+.5],1,.9+Math.random()*.1);
    return true;
  }
  barrelOpen(box,open){
    const state=this.blockStateEdits.get(box.cell.join());
    if(!state)return;
    state.properties=state.properties.replace(/open=(true|false)/,"open="+open);
    const [x,y,z]=box.cell;
    this.patchBlock(x,y,z);this.refreshLight(x,z,1);
    this.localSound(open?"block.barrel.open":"block.barrel.close",box.cell,.5,1);
  }
  canPlaceBoat(pos,exclude=null){
    const size=.6875,height=.5625;
    const min=[pos[0]-size,pos[1],pos[2]-size],max=[pos[0]+size,pos[1]+height,pos[2]+size];
    const overlaps=(a,b)=>a.every((v,i)=>v<max[i]-1e-8&&b[i]>min[i]+1e-8);
    if(pos[1]<this.source.minY||max[1]>this.maxY)return false;
    for(let x=Math.floor(min[0]);x<max[0];x++)for(let y=Math.floor(min[1]);y<max[1];y++)for(let z=Math.floor(min[2]);z<max[2];z++){
      const id=this.block(x,y,z);
      if(!solid(id)||isRail(id))continue;
      for(const b of this.boxes(x,y,z,id)??[]){
        if(overlaps([x+b[0],y+b[1],z+b[2]],[x+b[3],y+b[4],z+b[5]]))return false;
      }
    }
    for(const v of this.vehicles){
      if(v===exclude)continue;
      const r=v.type==="boat"?.6875:v.type==="minecart"?.49:.25;
      const h=v.type==="boat"?.5625:v.type==="minecart"?.7:.25;
      if(overlaps([v.x-r,v.y,v.z-r],[v.x+r,v.y+h,v.z+r]))return false;
    }
    for(const m of this.animals.active){
      const r=m.w/2;
      if(!(m.health<=0)&&overlaps([m.x-r,m.y,m.z-r],[m.x+r,m.y+m.h,m.z+r]))return false;
    }
    return true;
  }
  leafLitterState(x,y,z){
    const key=x+","+y+","+z, edited=this.edits.get((x>>4)+","+(z>>4));
    const state=this.blockStateEdits.get(key)??(edited?.has(key)?null:this.noise?.nativeState(x,y,z));
    const p=state?.id===leafLitter?state.properties:"";
    return {facing:p?.match(/(?:^|,)facing=(north|west|south|east)(?=,|$)/)?.[1]??"north",
      segments:Number(p?.match(/(?:^|,)segment_amount=([1-4])(?=,|$)/)?.[1]??1)};
  }
  snowLayers(x,y,z){
    const key=x+","+y+","+z, edited=this.edits.get((x>>4)+","+(z>>4));
    const state=this.blockStateEdits.get(key)??(edited?.has(key)?null:this.noise?.nativeState(x,y,z));
    return state?.id===snow?Number(state.properties?.match(/^layers=([1-8])$/)?.[1]??1):1;
  }
  boxes(x,y,z,id,outline=false){
    if(id===leafLitter){
      if(!outline)return [];
      const {facing,segments}=this.leafLitterState(x,y,z);
      return [leafLitterShape(facing,segments)];
    }
    if(id===snow){
      const h=(this.snowLayers(x,y,z)-Number(!outline))/8;
      return h?[[0,0,0,1,h,1]]:[];
    }
    if(isIndented(id))return [[0,0,0,1,15/16,1]];
    if(isLightningRod(id))return rodBoxes(this,x,y,z,id);
    if(isAnvil(id))return anvilBoxes(this,x,y,z,id);
    if(isCrystal(id))return crystalBoxes(this,x,y,z,id);
    if(isCoralPlant(id))return outline?coralBoxes(this,x,y,z,id):[];
    if(isNativeDoublePlant(id))return outline?[[2/16,0,2/16,14/16,1,14/16]]:[];
    if(isCampfire(id))return [[0,0,0,1,7/16,1]];
    if(isRedstoneWire(id))return outline?[[0,0,0,1,1/16,1]]:[];
    if(isRepeater(id))return [[0,0,0,1,2/16,1]];
    if(isFunctional(id))return functionalBoxes(id);
    const eb=extraBlockBoxes(id,(this.blockStateEdits.get([x,y,z].join())??(id==="minecraft:end_portal_frame"?this.noise?.nativeState(x,y,z):null))?.properties,outline);
    if(eb)return eb;
    if(isDecor(id))return decorBoxes(id,this.blockStateEdits.get([x,y,z].join())?.properties);
    if(id==="minecraft:ladder")return doorBox({facing:ladderFacing(this,x,y,z)});
    if(isBed(id))return bedBoxes(this,id,[x,y,z]);
    if(control(id))return outline?controlBoxes(this,id,[x,y,z]):[];
    if(plants.has(id)&&this.data.potted?.[id]){
      const [a,c]=nativePlantOffset(x,z);
      return [[5/16+a,0,5/16+c,11/16+a,10/16,11/16+c]];
    }
    if(isShulker(id))return shulkerBox(this,this.chests?.get([x,y,z].join()));
    const kind=shapeKind(this,id);
    if(kind==="chain"||kind==="lantern")return hangingShape(this,id,x,y,z).boxes;
    if(kind==="candle")return candleAt(this,id,x,y,z).boxes;
    if(kind==="door"){
      const door=doorAt(this,x,y,z,id);
      if(door)return doorBox(door);
    }else if(kind)return connectedShape(this,id,x,y,z,outline).boxes;
    if(id===PORTAL)return this.blockStateEdits.get([x,y,z].join())?.properties==="axis=z"
      ?[[.375,0,0,.625,1,1]]:[[0,0,.375,1,1,.625]];
    if(id.endsWith("_trapdoor")){
      const shape=this.trapdoorBoxes(x,y,z,id);
      if(shape)return shape;
    }
    if(torches.has(id))return [[.375,0,.375,.625,.625,.625]];
    if(id.endsWith("_stairs"))return this.models.stairShapes.get(this.stairProperty(x,y,z));
    const [low,high]=this.span(x,y,z);
    return [[0,low,0,1,high,1]];
  }
  span(x,y,z){
    const kind=this.halves.get(x+","+y+","+z);
    return kind==="top"?[.5,1]:kind==="bottom"?[0,.5]:[0,1];
  }
  // Clip each traversed cell to the occupied portion of its shape.
  // Hud.extractCrosshair: only living targets closer than the picked block.
  animalInSight(blockDistance){return !!this.pickAnimal(blockDistance);}
  pickAnimal(blockDistance){
    let target=null;
    const yaw=this.yaw*rad,pitch=this.pitch*rad;
    const direction=[-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
    let range=Math.min(this.creative?5:3,blockDistance??Infinity);
    for(const m of this.animals.active){
      const x=m.x-this.x,y=m.y-this.y-this.eyeHeight,z=m.z-this.z,r=m.w/2;
      if(Math.abs(x)>range+r||Math.abs(z)>range+r||y>range||y+m.h< -range)continue;
      const low=[x-r,y,z-r],high=[x+r,y+m.h,z+r];
      let near=0,far=range;
      for(let i=0;i<3;i++){
        const d=direction[i];
        if(!d){
          if(low[i]>0||high[i]<0){far=-1;break}
          continue;
        }
        const a=low[i]/d,b=high[i]/d;
        near=Math.max(near,Math.min(a,b));
        far=Math.min(far,Math.max(a,b));
      }
      if(near<=far&&near!==blockDistance&&(!target||near<range)){
        target=m;
        range=near;
      }
    }
    return target;
  }
  pickPlaced(distance){return pickPlaced(this,distance);}
  attackPlacedEntity(){
    if(!this.placedEntities.length)return false;
    const target=this.pickPlaced(this.pick()?.distance);
    if(!target||this.pickAnimal(target.distance)||crystalHit(this,target.distance))return false;
    attackPlaced(this,target.entity);return true;
  }
  attackCrystal(){
    if(!this.animals.crystals.length)return false;
    const c=crystalHit(this,Math.min(this.creative?5:3,this.pick()?.distance??Infinity));
    if(!c)return false;
    breakCrystal(this,c,solid);return true;
  }
  stab(){return useSpear(this);}
  pick(sources = false,reach=this.creative?5:4.5) {
    const y = this.yaw * rad,
      p = this.pitch * rad;
    const o = [this.x, this.y + this.eyeHeight, this.z],
      dir = [
        -Math.sin(y) * Math.cos(p),
        -Math.sin(p),
        Math.cos(y) * Math.cos(p),
      ];
    const cell = o.map(Math.floor),
      step = dir.map(Math.sign);
    const t = dir.map((v, i) =>
      v ? (cell[i] + (v > 0) - o[i]) / v : Infinity,
    );
    for (;;) {
      const i = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2;
      if (t[i] > reach) return null;
      const before = cell.slice();
      cell[i] += step[i];
      t[i] += Math.abs(1 / dir[i]);
      const id = this.block(...cell);
      if(id===air || (liquidBlock(id)&&(!sources||this.flow.has(cell.join(",")))))continue;
      let distance=t[i]-Math.abs(1/dir[i]);
      const gate=id.endsWith("_fence_gate")?gateAt(this,...cell,id):null;
      const trap=id.endsWith("_trapdoor")?this.trapdoorBoxes(...cell,id):null;
      // BaseRailBlock.getShape: 2/16 flat and 8/16 ascending outlines.
      const rail=isRail(id),rs=rail?(this.blockStateEdits.get(cell.join())??this.noise?.nativeState?.(...cell)):null;
      const railOutline=rail?[[0,0,0,1,rs?.id===id&&rs.properties?.includes("shape=ascending_") ? .5 : .125,1]]:null;
      if(id===leafLitter||railOutline||gate||trap||control(id)||plants.has(id)&&this.data.potted?.[id]||thinBlock(id)||id===PORTAL||id.endsWith("_stairs")||torches.has(id)){
        let best=Infinity,normal;
        for(const box of gate?gateOutline(gate):railOutline??trap??this.boxes(...cell,id,true)){
          let near=-Infinity,far=reach,axis;
          for(let k=0;k<3;k++){
            const l=cell[k]+box[k]-o[k],h=cell[k]+box[k+3]-o[k];
            if(!dir[k]){
              if(l>0||h<0){far=-Infinity;break;}
              continue;
            }
            const a=l/dir[k],b=h/dir[k];
            if(Math.min(a,b)>near){near=Math.min(a,b);axis=k;}
            far=Math.min(far,Math.max(a,b));
          }
          if(near>=0&&near<=far&&near<best){best=near;normal=axis;}
        }
        if(!Number.isFinite(best))continue;
        const adjacent=cell.slice();
        adjacent[normal]-=step[normal];
        return {id,cell,before:adjacent,point:o.map((v,k)=>v+best*dir[k]),distance:best,localY:o[1]+best*dir[1]-cell[1]};
      }
      const [lo,hi]=id===snow?[0,this.snowLayers(...cell)/8]:this.span(...cell);
      let localY=o[1]+distance*dir[1]-cell[1];
      if(localY<lo-1e-7||localY>hi+1e-7){
        if(!dir[1]||(localY<lo)!==(dir[1]>0))continue;
        localY=dir[1]>0?lo:hi;
        distance=(cell[1]+localY-o[1])/dir[1];
        if(distance>Math.min(...t,reach))continue;
        before.splice(0,3,cell[0],cell[1]-step[1],cell[2]);
      }
      return {id,cell,before,localY,distance,point:o.map((v,k)=>v+distance*dir[k])};
    }
  }
  // BlockBehaviour.getDestroyProgress and MultiPlayerGameMode.continueDestroyBlock.
  attackAnimal(m){
    if(m.dragonDefeat)return;
    if(this.pull||this.eating||this.health<=0||!this.animals.all.has(m.spawnId))return;
    const stats=this.data.animalStats[m.species];
    if(!stats)return;
    const id=this.hotbar[this.slot],weapon=this.data.melee[id];
    const power=this.attackScale(this.attackTicks+.5);
    const sharp=this.components[this.slot]?.enchantments?.sharpness??0;
    let smash=0;
    const enchant=this.components[this.slot]?.enchantments;
    if(id==="minecraft:mace"&&this.fallDistance>1.5&&!this.gliding){
      const f=this.fallDistance;
      smash=f<=3?4*f:f<=8?12+2*(f-3):22+(f-8);
      smash+=.5*(enchant?.density??0)*f;
    }
    const base=weakMeleeBase(this,(weapon?.[0]??(id==="minecraft:trident"?9:id==="minecraft:mace"?6:1))+smash);
    const damage=base*(.2+.8*power*power)+power*((sharp?0.5*sharp+0.5:0)+targetBonus(this.data,m.species,this.components[this.slot]?.enchantments));
    this.mining=null;
    this.held=undefined;
    this.swingStart=this.time;
    this.attackTicks=0;
    // LivingEntity only accepts the excess of a stronger hit during recovery.
    const recovering=m.hurtTicks>0;
    const raw=damage-(recovering?m.lastHurt:0);
    const armor=stats.armor??0;
    const taken=armoredMobDamage(m,raw,armor,enchant?.breach??0);
    if(taken<=0)return;
    if(smash)maceSmash(this,m,this.fallDistance,enchant?.wind_burst);
    if(!recovering){
      m.hurtTicks=10;
      const push=.4*(1-(this.data.mobs.types[m.species].knockback_resistance??0));
      if(push>0){
        const d=Math.hypot(m.x-this.x,m.z-this.z);
        const angle=d<.003163?Math.random()*Math.PI*2:Math.atan2(m.z-this.z,m.x-this.x);
        m.pushX=(m.pushX??0)/2+push*Math.cos(angle);
        m.pushZ=(m.pushZ??0)/2+push*Math.sin(angle);
        m.lift=push;
      }
    }
    m.lastHurt=damage;
    m.health=Math.max(0,(m.health??stats.max_health??stats.health)-taken);
    meleeEnchantApply(this,m,stats,damage,power>=0.9);
    if(m.health>0&&!this.creative)this.animals.alertToPlayer?.(m);
    if(!this.creative){
      this.exhaustion+=.1;
      const wear=weapon?.[2]??(id==="minecraft:trident"||id==="minecraft:mace"?1:0);
      if(wear&&!this.components[this.slot]?.["minecraft:unbreakable"]){
        this.damage[this.slot]=(this.damage[this.slot]??0)+wear;
        if(this.damage[this.slot]>=this.data.stats[id]?.[1]){
          this.hotbar[this.slot]=null;
          this.damage[this.slot]=this.counts[this.slot]=0;
          this.components[this.slot]=null;
        }
      }
    }
    this.finishMobHit(m,stats);
  }
  finishMobHit(m,stats,origin=null){
    if(tryZombieVillagerInfection(this,m,origin))return;
    if(beginDragonDefeat(this,m))return;
    this.localSound("entity."+m.species+(m.health?".hurt":".death"),[m.x,m.y,m.z],1,1);
    if(m.health>0)return;
    releaseLead(this,m);
    if(/^-?\d+,-?\d+:/.test(m.spawnId))this.animals.dead.add(m.spawnId);
    this.animals.all.delete(m.spawnId);
    this.animals.active=this.animals.active.filter(a=>a!==m);
    dropMobGear(this,m);
    if(!isOrdinaryZombieVillagerContact(m,origin))this.addXp(stats.peaceful?2:5);
    const lootBonus=lootingBonus(this);
    for(const [item,min,max] of sheepDeathDrops(m,stats.drops??this.data.animalStats?.[m.species]?.drops??[])){
      const count=min+Math.floor(Math.random()*(max-min+1))+(lootBonus>0?Math.floor(Math.random()*(lootBonus+1)):0);
      const dropId=cookDropIfBurning(m,item);
      for(let i=0;i<count;i++)this.drops.push({
        id:dropId,x:m.x,y:m.y,z:m.z,dx:Math.random()*.2-.1,dy:.2,dz:Math.random()*.2-.1,
        age:0,bob:Math.random()*2*Math.PI
      });
    }
    dropPickedUpZombieSword(this,m);
  }
  mine() {
    if (this.time - this.swingStart >= 6) this.swingStart = this.time;
    const hit = this.pick();
    if(this.animalInSight(hit?.distance)||this.pickPlaced(hit?.distance)){this.mining=null;return;}
    if(hit?.id==="minecraft:dragon_egg"){this.mining=null;teleportEgg(this,hit);return;}
    if (plants.has(hit?.id)||shapeKind(this,hit?.id)==="pot"||isCoralPlant(hit?.id)||isNativeDoublePlant(hit?.id)) {
      if(this.data.loots[hit.id])this.looseItem(hit.cell,this.data.loots[hit.id]);
      if(shapeKind(this,hit.id)==="pot"){
        this.looseItem(hit.cell,"minecraft:flower_pot");
        const flower=Object.keys(this.data.potted).find(k=>this.data.potted[k]===hit.id);
        if(flower)this.looseItem(hit.cell,flower);
      }else if(this.data.potted[hit.id])this.looseItem(hit.cell,hit.id);
      else if(this.hotbar[this.slot]===SHEARS&&["minecraft:short_dry_grass","minecraft:tall_dry_grass","minecraft:bush","minecraft:red_shrub","minecraft:short_grass","minecraft:fern"].includes(hit.id)){
        this.looseItem(hit.cell,hit.id);
        damageTool(this,false,SHEARS);
      }
      this.destroyTarget(hit);
      this.mining = null;
      return;
    }
    const hardness = hit && this.data.hardness[hit.id];
    if (!hit || !(hardness > 0)) {
      this.mining = null;
      return;
    }
    const held = this.hotbar[this.slot];
    const tool = this.data.tools[held];
    const mineral = this.data.minerals[hit.id];
    const stone =
      (this.data.copper?.[hit.id]&&!shapeKind(this,hit.id)&&!hit.id.endsWith("_trapdoor")||this.data.dimensionStates?.[hit.id]?.requiresTool||pickaxeCubes.has(hit.id)||hit.id.endsWith("_concrete")||hit.id.endsWith("_glazed_terracotta")||hit.id.endsWith("_coral_block")||this.data.trapdoors?.types?.[hit.id]?.requiresTool?hit.id:null) ??
      ((this.data.slabs[hit.id]??this.data.stairs[hit.id])?.[1]?hit.id:null) ?? mineral?.[0] ??
      {
        "minecraft:stone": "minecraft:cobblestone",
        "minecraft:deepslate": "minecraft:cobbled_deepslate",
        "minecraft:cobblestone": "minecraft:cobblestone",
        "minecraft:sandstone": "minecraft:sandstone",
        "minecraft:furnace": "minecraft:furnace",
        "minecraft:cobbled_deepslate": "minecraft:cobbled_deepslate",
      }[hit.id];
    const kind=tool&&held.split("_").at(-1);
    const effective=tool&&this.data.mineable[kind].includes(hit.id);
    const valid = !stone || (effective&&kind==="pickaxe"&&!tool[2].includes(hit.id));
    const loot = stone ? (valid ? (this.data.loots[hit.id]??stone) : null) : this.data.loots[hit.id];
    const key = hit.cell.join(",") + ":" + held;
    if (this.mining?.key !== key) this.mining = { key, progress: 0 };
    const eff=this.components[this.slot]?.enchantments?.efficiency??0;
    const haste=this.statusEffects?.["minecraft:haste"];
    const hasteMul=haste?.duration>0?1+0.2*((haste.amplifier??0)+1):1;
    const underwater=this.inWater(this.y+this.eyeHeight)&&!hasAquaAffinity(this.equipment);
    const speed =
      (this.grounded ? 1 : 0.2) *
      (underwater ? 0.2 : 1) *
      (effective ? tool[1] + (eff ? eff * eff + 1 : 0) : 1) * hasteMul;
    this.mining.progress = Math.fround(
      this.mining.progress +
        Math.fround(Math.fround(speed / Math.fround(hardness)) / (valid?30:100)),
    );
    if (this.mining.progress < 1){this.blockParticles(hit,true);return;}
    this.mining = null;
    this.exhaustion += 0.005;
    const doubled=this.halves.get(hit.cell.join(","))==="double";
    const candles=shapeKind(this,hit.id)==="candle"?candleAt(this,hit.id,...hit.cell).count:0;
    const rawAmounts=this.data.lootCounts[hit.id];
    const rawCount = candles?candles:rawAmounts?rawAmounts[0]+Math.floor(Math.random()*(rawAmounts[1]-rawAmounts[0]+1))
      :hit.id==="minecraft:amethyst_cluster"?(held?.endsWith("_pickaxe")?4:2):hit.id==="minecraft:clay"?4:doubled?2:mineral
      ? mineral[1] + Math.floor(Math.random() * (mineral[2] - mineral[1] + 1))
      : 1;
    const modLoot=dropModifiers(this,hit.id,loot,rawCount,valid);
    if(valid&&hit.id.endsWith("_ore")&&!modLoot.silk){
      const xpVal=hit.id.includes("diamond")||hit.id.includes("emerald")||hit.id.includes("lapis")||hit.id.includes("quartz")?4:hit.id.includes("redstone")||hit.id.includes("nether_gold")?2:1;
      this.addXp(xpVal);
    }
    const pot=hit.id==="minecraft:decorated_pot"?this.pots.get(hit.cell.join())??{sides:[]}:null;
    const shatter=pot&&this.data.specialTags.breaksPot.includes(held)&&!this.components[this.slot]?.enchantments?.silk_touch;
    this.delay = 6;
    this.destroyTarget(hit);
    const [x, y, z] = hit.cell;
    if(hit.id==="minecraft:ice"){
      const below=this.block(x,y-1,z);
      if(solid(below)||liquidBlock(below))this.setBlock(x,y,z,water,true);
    }
    const unb=this.components[this.slot]?.enchantments?.unbreaking??0;
    if (tool && !this.components[this.slot]?.["minecraft:unbreakable"] && Math.random()<1/(unb+1) && ++this.damage[this.slot] >= tool[0]) {
      this.components[this.slot]=null;
      this.hotbar[this.slot] = null;
      this.damage[this.slot] = 0;
      this.counts[this.slot] = 0;
    }
    if(pot){
      if(shatter)for(let side=0;side<4;side++)this.looseItem(hit.cell,pot.sides[side]??"minecraft:brick");
      else this.drops.push({id:hit.id,components:{sides:pot.sides},x:x+.5,y:y+.25,z:z+.5,dx:0,dy:.2,dz:0,age:0,bob:0});
      return;
    }
    const drop =
      modLoot.drop ??
      ((hit.id === "minecraft:oak_leaves" ||
        hit.id === "minecraft:dark_oak_leaves") &&
      Math.random() < 0.005
        ? "minecraft:apple"
        : null);
    if (!drop) return;
    const count = modLoot.count;
    for (let i = 0; i < count; i++)
      this.drops.push({
        id: drop,
        x: x + 0.25 + Math.random() * 0.5,
        z: z + 0.25 + Math.random() * 0.5,
        y: y + 0.125 + Math.random() * 0.5,
        dx: Math.random() * 0.2 - 0.1,
        dy: 0.2,
        dz: Math.random() * 0.2 - 0.1,
        age: 0,
        bob: Math.random() * 2 * Math.PI,
      });
  }
  destroyTarget(hit){
    this.blockParticles(hit,false);
    this.setBlock(...hit.cell,air);
  }
  // ClientLevel.addDestroyBlockEffect and addBreakingParticles.
  brushStroke(hit,offhand){
    // BrushItem.DustParticlesDelta uses the physical arm, including for the offhand.
    const {id,cell,before,distance}=hit;
    const nx=before[0]-cell[0],nz=before[2]-cell[2];
    const pitch=this.pitch*rad,yaw=this.yaw*rad;
    const vx=-Math.sin(yaw)*Math.cos(pitch),vz=Math.cos(yaw)*Math.cos(pitch);
    const origin=[this.x+vx*distance-(nx<0?1e-6:0),
      this.y+this.eyeHeight-Math.sin(pitch)*distance,this.z+vz*distance-(nz<0?1e-6:0)];
    const flip=offhand!==!!this.data.video.leftHanded?-1:1;
    const [dx,dz]=nx?[nx*.1,nx]:nz?[-nz,nz*.1]:[vz,-vx];
    const brush=[dx*flip*3,dz*flip*3];
    this.blockParticles(hit,false,{origin,brush,count:7+Math.floor(Math.random()*5)});
    const sound=id==="minecraft:suspicious_sand"?"sand":id==="minecraft:suspicious_gravel"?"gravel":"generic";
    this.localSound("item.brush.brushing."+sound,cell.map(v=>v+.5),1,1);
  }
  blockParticles({id,cell,before},chip,motion){
    const [x,y,z]=cell;
    let layer=this.models.particles.get(id);
    if(chip&&!motion&&id==="minecraft:redstone_lamp"){
      const state=this.blockStateEdits.get(cell.join())??this.noise?.nativeState(...cell);
      if(state?.id===id&&state.properties==="lit=true"){
        const litLayer=this.data.textures.indexOf("block/redstone_lamp_on");
        if(litLayer>=0)layer=litLayer;
      }
    }
    if(!(layer>=0))layer=this.data.textures.indexOf("block/"+id.slice(10));
    if(layer<0)return;
    const boxes=id===snow?[[0,0,0,1,.125,1]]:id==="minecraft:chest"?[[.0625,0,.0625,.9375,.875,.9375]]:
      plants.has(id)?[[.125,0,.125,.875,.8125,.875]]:this.boxes(x,y,z,id);
    const tint=id==="minecraft:spruce_leaves"?rgb("#619961"):id==="minecraft:birch_leaves"?rgb("#80a755"):
      id.endsWith("_leaves")&&this.models.select(id,x,y,z)[0]?.tintindex===0?this.columnColors(x,z).foliage:
      id==="minecraft:short_grass"||id==="minecraft:fern"?this.columnColors(x,z).grass:[1,1,1];
    const rand=Math.random;
    const add=(pos,vel)=>{
      for(let i=0;i<3;i++)vel[i]+=(rand()*2-1)*.4;
      const speed=(rand()+rand()+1)*.15*.4*(chip?.2:1)/(Math.hypot(...vel)||1);
      for(let i=0;i<3;i++)vel[i]*=speed;
      vel[1]+=.1;
      this.debris.push({pos,old:pos.slice(),vel,layer,tint,blockDust:!chip&&!motion,age:0,life:Math.floor(4/(rand()*.9+.1)),
        size:(.05+.05*rand())*(chip?.6:1),radius:chip?.06:.1,u:rand()*.75,v:rand()*.75});
    };
    if(motion){
      const {origin,count,brush}=motion;
      if(brush){
        for(let i=0;i<count;i++){
          const velocity=[brush[0]*rand(),0,brush[1]*rand()];
          if(this.allowParticle())add(origin.slice(),velocity);
        }
        return;
      }
      if(!count&&!this.allowParticle())return;
      if(!count){
        add(origin,[-4*this.dx,1.5,-4*this.dz]);
      }else{
        // ClientPacketListener scatters the velocity of a server particle burst.
        const gaussian=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())*.15;
        for(let i=0;i<count;i++)if(this.allowParticle())add(origin.slice(),[gaussian(),gaussian(),gaussian()]);
      }
      return;
    }
    if(chip){
      if(!before)return;
      add(cell.map((v,i)=>{
        const lo=Math.min(...boxes.map(b=>b[i])),hi=Math.max(...boxes.map(b=>b[i+3]));
        return v+(before[i]<v?lo-.1:before[i]>v?hi+.1:lo+.1+rand()*(hi-lo-.2));
      }),[0,0,0]);
      return;
    }
    for(const box of boxes){
      const size=cell.map((_,i)=>Math.min(1,box[i+3]-box[i]));
      const [nx,ny,nz]=size.map(v=>Math.max(2,Math.ceil(v*4)));
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++){
        const f=[(i+.5)/nx,(j+.5)/ny,(k+.5)/nz];
        add(cell.map((v,n)=>v+box[n]+size[n]*f[n]),f.map(t=>t-.5));
      }
    }
  }
  // Entity.spawnSprintParticle and LivingEntity.checkFallDamage.
  groundParticles(power=0){
    if(this.health<=0||this.flying)return;
    const {x,y,z}=this;
    const Y=Math.floor(y-.2),X=Math.floor(x),Z=Math.floor(z);
    let cell=[X,Y,Z],id=this.block(...cell);
    // Find the supporting box when the centre has moved beyond a ledge.
    if(!solid(id)){
      if(!this.grounded)return;
      let best=Infinity;
      for(let i=Math.floor(x-.3);i<x+.3;i++)for(let j=Math.floor(z-.3);j<z+.3;j++){
        const key=this.block(i,Y,j),dist=(x-i-.5)**2+(z-j-.5)**2;
        if(!solid(key)||dist>=best)continue;
        if(this.boxes(i,Y,j,key).some(([a,b,c,A,B,C])=>Math.abs(Y+B-y)<1e-5&&
            x+.3>i+a&&x-.3<i+A&&z+.3>j+c&&z-.3<j+C)){
          cell=[i,Y,j];id=key;best=dist;
        }
      }
      if(!solid(id))return;
    }
    const [i,,j]=cell;
    if(power>0){
      const count=Math.floor(150*Math.min(.2+power/15,2.5));
      const dx=x-i-.5,dz=z-j-.5,scale=Math.max(1,2*Math.max(Math.abs(dx),Math.abs(dz)));
      this.blockParticles({id,cell},false,{count,origin:[i+.5+dx/scale,y,j+.5+dz/scale]});
    }else{
      const offset=(v,k)=>Math.max(k,Math.min(k+1,v+(Math.random()-.5)*.6));
      this.blockParticles({id,cell},false,{origin:[offset(x,i),y+.1,offset(z,j)]});
    }
  }
  mudSplash([x,y,z]){
    const random=Math.random, count=this.data.particleSprites.indexOf("particle/generic_7")-1;
    for(let i=0;i<5;i++){
      if(!this.allowParticle())continue;
      const pos=[x+random(),y+1,z+random()];
      this.debris.push({waterFX:true,bubble:false,pos,old:pos.slice(),vel:[0,.1+random()*.2,0],age:0,
        life:Math.floor(8/(random()*.8+.2)),radius:.005,size:.1+.1*random(),layer:-31-Math.floor(random()*count)});
    }
  }
  // Entity.doWaterSplashEffect, BubbleParticle and SplashParticle.
  splash(surface,vertical){
    const rand=Math.random,width=.6;
    const speed=Math.min(1,.2*Math.sqrt(.2*(this.dx**2+this.dz**2)+vertical**2));
    play(speed<.25?"entity.player.splash":"entity.player.splash.high_speed",speed,1+(rand()-rand())*.4);
    const spread=()=>width*(2*rand()-1);
    const jitter=()=>rand()*.04-.02;
    const splashCount=this.data.particleSprites.indexOf("particle/generic_7")-1;
    for(const bubble of [true,false])for(let i=0;i<1+width*20;i++){
      if(!this.allowParticle())continue;
      const pos=[this.x+spread(),surface,this.z+spread()];
      let vel;
      if(bubble){
        vel=[this.dx*.2+jitter(),(vertical-rand()*.2)*.2+jitter(),this.dz*.2+jitter()];
      }else if(!vertical&&(this.dx||this.dz)){
        vel=[this.dx,.1,this.dz];
      }else{
        const x=rand()-.5,y=rand()-.5,z=rand()-.5;
        const f=(rand()+rand()+1)*.15*.4*.3/(Math.hypot(x,y,z)||1);
        vel=[x*f,.1+rand()*.2,z*f];
      }
      this.debris.push({waterFX:true,bubble,pos,old:pos.slice(),vel,age:0,
        life:Math.floor(8/(rand()*.8+.2)),radius:bubble?.01:.005,
        size:(.1+.1*rand())*(bubble?.2+.6*rand():1),
        layer:bubble?-30:-31-Math.floor(rand()*splashCount)});
    }
  }
  oakBoneMealParticles(cell,random){
    const sprite=this.data.particleSprites?.indexOf("particle/glint")??-1;
    const mode=this.data.video.particles;
    if(sprite<0||(mode!==0&&mode!==1))return;
    // Bound this burst family without evicting other effects.
    let room=60;
    for(const p of this.debris)if(p.oakBoneMealFX&&!--room)return;
    // Keep visual draws off the port's shared gameplay RNG.
    let seed=(Math.imul(cell[0],0x9e3779b1)^Math.imul(cell[1],0x85ebca77)^Math.imul(cell[2],0xc2b2ae3d)^(this.time|0))||1;
    const rand=random??(()=>{
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      return (seed>>>0)/4294967296;
    });
    const gaussian=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand());
    for(let i=0;i<15&&room>0;i++){
      if(mode===1&&rand()<1/3)continue;
      const aux=[gaussian()*.02,gaussian()*.02,gaussian()*.02];
      const pos=[cell[0]+rand(),cell[1]+.75*rand(),cell[2]+rand()];
      const raw=aux.map(v=>v+(2*rand()-1)*.4);
      const power=(rand()+rand()+1)*.06/(Math.hypot(...raw)||1);
      const vel=raw.map((v,j)=>(v*power+(j===1 ? .1 : 0))*.02);
      const size=(.1+.1*rand())*(.5+.6*rand());
      const life=Math.floor(20/(rand()*.8+.2));
      this.debris.push({oakBoneMealFX:true,pos,old:pos.slice(),vel,layer:-30-sprite,age:0,life,size});
      room--;
    }
  }
  tickDebris(){
    tickDragonExplosionFX(this);
    if(!this.debris.length)return;
    const trails=[];
    this.debris=this.debris.filter(p=>{
      if(p.age++>=p.life)return false;
      const {pos,vel,radius:r}=p;
      for(let i=0;i<3;i++)p.old[i]=pos[i];
      if(p.bubbleSurfaceFX)return stepSurfaceContactParticle(this,p,solid);
      if(p.bubbleColumnFX)return stepBubbleColumnDebris(this,p,trails,solid);
      if(p.oakBoneMealFX){
        for(let i=0;i<3;i++){pos[i]+=vel[i];vel[i]*=.99;}
        return true;
      }
      if(p.spark)return tickSpark(p,trails);
      if(p.blockPortalTrace)return stepChorusTrace(p);
      if(p.copperGlow){
        for(let i=0;i<3;i++)pos[i]+=vel[i];
        if(pos[1]===p.old[1]){vel[0]*=1.1;vel[2]*=1.1;}
        for(let i=0;i<3;i++)vel[i]*=.96;
        return true;
      }
      if(p.portal){
        const age=p.age/p.life,scale=1+age-2*age*age;
        for(let i=0;i<3;i++)pos[i]=p.origin[i]+vel[i]*scale;
        pos[1]+=1-age;
        return true;
      }
      if(p.dragon){
        p.pos[1]+=p.vel[1];p.vel[1]*=.96;
        return true;
      }
      if(p.rest&&!p.waterFX){
        if(p.molten&&Math.random()>p.age/p.life)this.fireParticle(pos,false,vel,trails);
        return true;
      }
      if(p.flame){
        for(let i=0;i<3;i++){pos[i]+=vel[i];vel[i]*=.96;}
        return true;
      }
      vel[1]+=p.rain?-.06:p.molten?-.03:p.fire?.004:p.bubble?.002:-.04;
      const lo=[pos[0]-r,pos[1],pos[2]-r],hi=[pos[0]+r,pos[1]+2*r,pos[2]+r];
      const min=lo.map((v,i)=>Math.floor(v+Math.min(0,vel[i]))),max=hi.map((v,i)=>v+Math.max(0,vel[i]));
      const shapes=[];
      for(let x=min[0];x<max[0];x++)for(let y=min[1];y<max[1];y++)for(let z=min[2];z<max[2];z++){
        const id=this.block(x,y,z);
        if(solid(id))for(const b of this.boxes(x,y,z,id))shapes.push([x+b[0],y+b[1],z+b[2],x+b[3],y+b[4],z+b[5]]);
      }
      let ground=false;
      for(const i of Math.abs(vel[0])<Math.abs(vel[2])?[1,2,0]:[1,0,2]){
        let d=vel[i];
        const j=(i+1)%3,k=(i+2)%3;
        for(const b of shapes){
          if(hi[j]<=b[j]||lo[j]>=b[j+3]||hi[k]<=b[k]||lo[k]>=b[k+3])continue;
          if(d>0&&hi[i]<=b[i])d=Math.min(d,b[i]-hi[i]);
          if(d<0&&lo[i]>=b[i+3])d=Math.max(d,b[i+3]-lo[i]);
        }
        if(i===1&&d!==vel[i]){ground=vel[i]<0;p.rest=Math.abs(d)<1e-5;}
        if(i!==1&&d!==vel[i])vel[i]=0;
        lo[i]+=d;hi[i]+=d;pos[i]+=d;vel[i]*=(p.molten?.999:p.fire?.96:p.bubble?.85:.98)*(i!==1&&ground?.7:1);
      }
      if(p.molten&&Math.random()>p.age/p.life)this.fireParticle(pos,false,vel,trails);
      if(p.waterFX){
        const [x,y,z]=pos.map(Math.floor),id=this.block(x,y,z);
        if(p.bubble)return id===water;
        if(ground&&Math.random()<.5)return false;
        if(liquidBlock(id)&&(this.block(x,y+1,z)===id||pos[1]-y<this.amount(x,y,z)/9))return false;
      }
      return true;
    });
    this.debris.push(...trails);
  }
  drawDebris(gl,right,up,part){
    if(!this.debris.length)return;
    const n=this.debris.length*60;
    if(!this.debrisData||this.debrisData.length<n)this.debrisData=new Float32Array(Math.max(n,3840));
    const data=this.debrisData;
    let a=0;
    for(const p of this.debris){
      if(p.spark&&p.twinkle&&p.age>=p.life/3&&Math.floor((p.age+p.life)/3)%2)continue;
      const progress=Math.min(1,(p.age+part)/p.life);
      const size=p.blockPortalTrace?chorusTraceSize(p,part):p.size*(p.portal?1-(1-progress)**2:p.molten?1-progress*progress:p.flame?1-progress*progress*.5:p.fire?Math.min(1,progress*32):1);
      const packed=this.packedAt(...p.pos);
      const light=p.copperGlow?
        -(4*(packed&15)+64*Math.min(60,4*(packed>>4)+Math.floor(60*progress)))-.5:
        p.blockPortalTrace?-chorusTraceLight(p,packed)-.5:-uniformLight(p.portal?(packed&15)+16*Math.min(15,(packed>>4)+Math.floor(15*(p.age/p.life)**4)):p.molten?(packed|240):p.flame?(packed&15)+16*Math.min(15,(packed>>4)+Math.floor(15*progress)):packed)-.5;
      for(const i of [0,1,2,2,1,3]){
        const u=i&1,v=i>>1;
        for(let j=0;j<3;j++)data[a++]=p.old[j]+(p.pos[j]-p.old[j])*part+size*((2*u-1)*right[j]+(1-2*v)*up[j]);
        if(p.portal){
          data[a++]=u;data[a++]=v;data[a++]=p.layer;
          data[a++]=p.portalRGB?.[0]??p.gray*.9;data[a++]=p.portalRGB?.[1]??p.gray*.3;data[a++]=p.portalRGB?.[2]??p.gray;
        }else if(p.spark){
          data[a++]=u;data[a++]=v;data[a++]=-30-this.data.particleSprites.indexOf("particle/spark_7")-Math.min(7,Math.floor(progress*8));
          for(const c of p.color)data[a++]=c;
        }else if(p.oakBoneMealFX){
          // This appended 8px sprite uses raw UVs in the 32px layer.
          data[a++]=u*.249999;data[a++]=v*.249999;data[a++]=p.layer;
          data[a++]=1;data[a++]=1;data[a++]=1;
        }else if(p.dragon){
          data[a++]=u;data[a++]=v;data[a++]=-30-this.data.particleSprites.indexOf("particle/generic_"+(5+Math.floor(p.age*3/p.life)));
          data[a++]=p.red;data[a++]=0;data[a++]=p.blue;
        }else if(p.fire){
          data[a++]=u;data[a++]=v;data[a++]=p.molten?-44:p.flame?-43:-35-Math.floor(p.age*7/p.life);
          data[a++]=p.gray;data[a++]=p.gray;data[a++]=p.gray;
        }else if(p.copperGlow){
          // This 8px sprite is appended after the explosion layers, so the shader expects UVs already scaled to the 32px layer.
          data[a++]=u*.249999;data[a++]=v*.249999;data[a++]=p.layer;
          for(const c of p.color)data[a++]=c;
        }else if(p.waterFX){
          data[a++]=u;data[a++]=v;data[a++]=p.layer;
          data[a++]=1;data[a++]=1;data[a++]=1;
        }else{
          data[a++]=p.u+(1-u)*.25;data[a++]=p.v+v*.25;data[a++]=p.layer+(p.blockDust?30000:0);
          if(p.food){data[a++]=1;data[a++]=1;data[a++]=1;}
          else for(const c of p.tint)data[a++]=.6*c;
        }
        data[a++]=light;
      }
    }
    this.debrisBuffer??=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,this.debrisBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW,0,n);
    for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
    gl.drawArrays(gl.TRIANGLES,0,a/10);
  }
  tickDrops() {
    if(this.xpPickupDelay>0)this.xpPickupDelay--;
    const updateDrop=drop=>{
      const d = drop;
      if(!d.xp&&this.entityPortals.pending.has(d))return true;
      d.age++;
      if (d.age >= 6000) return false;
      if(d.xp){
        const x=this.x-d.x,y=this.y+this.eyeHeight*.5-d.y,z=this.z-d.z;
        const distance=Math.hypot(x,y,z);
        if(distance<8&&distance>1e-6){
          const power=(1-distance/8)**2*.1/distance;
          d.dx+=x*power;d.dy+=y*power;d.dz+=z*power;
        }
        d.dy-=.03;
      }else d.dy-=.04;
      let ground = false;
      for (const axis of ["y", "x", "z"]) {
        const v = "d" + axis,
          old = d[axis];
        d[axis] += d[v];
        let blocked = false;
        for (let x = Math.floor(d.x - 0.125); x < d.x + 0.125; x++)
          for (let z = Math.floor(d.z - 0.125); z < d.z + 0.125; z++)
            for (let y = Math.floor(d.y); y < d.y + 0.25; y++)
              if (solid(this.block(x, y, z))) blocked = true;
        if (blocked) {
          if (axis === "y" && d.dy < 0) {
            d.y = Math.floor(old);
            d.dy *= -0.5;
            ground = true;
          } else {
            d[axis] = old;
            d[v] = 0;
          }
        }
      }
      d.dy *= 0.98;
      d.dx *= ground ? 0.588 : 0.98;
      d.dz *= ground ? 0.588 : 0.98;
      if(queueDropPortal(this,d))return true;
      if (
        d.age < (d.pickupDelay??10) ||
        Math.abs(this.x - d.x) >= 1.425 ||
        Math.abs(this.z - d.z) >= 1.425 ||
        this.y - 0.5 >= d.y + 0.25 ||
        this.y + 2.3 <= d.y
      )
        return true;
      if(d.xp){
        if(this.xpPickupDelay>0)return true;
        this.addXp(d.xp);this.xpPickupDelay=2;
        play("entity.experience_orb.pickup",.1,.9+(Math.random()-Math.random())*.35);
        return false;
      }
      const limit=stackLimit(this,d),n=d.n??1;
      const same=s=>stackPayloadEquals(s,d);
      let i = this.hotbar.findIndex(
        (id, i) => id===d.id&&this.counts[i]<limit&&same({id,damage:this.damage[i],components:this.components[i]}),
      );
      const merge = this.storage.findIndex(
        (s) => s?.id===d.id&&s.n<limit&&same(s),
      );
      let moved;
      if(i<0&&merge>=0){
        const stack=this.storage[merge];
        moved=Math.min(n,limit-stack.n);stack.n+=moved;
      }else{
        if (i < 0) i = this.hotbar.indexOf(null);
        if (i < 0) {
          const index = this.storage.indexOf(null);
          if (index < 0) return true;
          moved=Math.min(n,limit);
          this.storage[index] = {id:d.id,n:moved,damage:d.damage,components:d.components};
        } else {
          this.hotbar[i] = d.id;
          this.components[i]=d.components;
          this.damage[i] = d.damage ?? 0;
          moved=Math.min(n,limit-this.counts[i]);this.counts[i]+=moved;
        }
      }
      play(
        "entity.item.pickup",
        0.2,
        (Math.random() - Math.random()) * 1.4 + 2,
      );
      if(moved<n){d.n=n-moved;return true;}
      return false;
    };
    this.drops=this.drops.filter(updateDrop);
    this.xpOrbs=this.xpOrbs.filter(updateDrop);
  }
  // ChestModel.createSingleBodyLayer. Dimensions and UV origins in model pixels.
  chestVertices(open = 0, half = 0) {
    const verts = [];
    const angle = ((1 - (1 - open) ** 3) * Math.PI) / 2;
    for (const [x, y, z, w, h, d, v0, hinged] of [
      [half < 0 ? 0 : 1, 0, 1, half ? 15 : 14, 10, 14, 19, false],
      [half < 0 ? 0 : 1, 9, 1, half ? 15 : 14, 5, 14, 0, true],
      [half < 0 ? 0 : half > 0 ? 15 : 7, 7, 15, half ? 1 : 2, 4, 1, 0, true],
    ]) {
      const tex = {
        north: [d, v0 + d, w, h],
        south: [2 * d + w, v0 + d, w, h],
        west: [0, v0 + d, d, h],
        east: [d + w, v0 + d, d, h],
        up: [d + w, v0, w, d],
        down: [d, v0, w, d],
      };
      for (const [dir, [a, b, c]] of Object.entries(axes)) {
        if (half && a === half) continue;
        const [u0, t0, du, dv] = tex[dir];
        for (const i of [0, 1, 2, 2, 1, 3]) {
          const u = i & 1,
            v = i >> 1;
          const X = x + w * (b ? u : 0.5 + a * 0.5 + c * (u - 0.5));
          let Y = y + h * (b ? Number(b > 0) : 1 - v),
            Z =
              z + d * (b ? 0.5 + (v - 0.5) * b : 0.5 + c * 0.5 - a * (u - 0.5));
          if (hinged) {
            const dy = Y - 9,
              dz = Z - 1;
            Y = 9 + dy * Math.cos(angle) + dz * Math.sin(angle);
            Z = 1 + dz * Math.cos(angle) - dy * Math.sin(angle);
          }
          verts.push([
            (X - 8) / 16,
            (Y - 8) / 16,
            (Z - 8) / 16,
            (u0 + du * (b ? u : 1 - u)) / 64,
            (t0 + dv * (1 - v)) / 64,
            half < 0 ? -13 : half > 0 ? -14 : -12,
            b > 0 ? 1 : b < 0 ? 0.5 : a ? 0.6 : 0.8,
          ]);
        }
      }
    }
    return verts;
  }
  skyBlockedByEdit(x,y,z){
    // Mesh lighting is asynchronous. A roof placed this tick already protects mobs.
    const edits=this.edits.get((x>>4)+","+(z>>4));
    if(!edits)return false;
    for(let i=y;i<this.maxY;i++){
      const id=edits.get(x+","+i+","+z);
      if(id){
        const opacity=material(id);
        if(opacity>0&&opacity<16)return true;
      }
    }
    return false;
  }
  packedAt(x,y,z){
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
    const values=this.chunks.get((x>>4)+","+(z>>4))?.values;
    const h=values?values.length/256:0,v=y-meshMin(this);
    return v<0?0:v>=h?(this.nether||this.end?0:15):values[((x&15)*16+(z&15))*h+v];
  }
  entityLight(x,y,z){return -uniformLight(this.packedAt(x,y,z));}
  nativeChestAt(x,y,z) {
    if(this.noise?.generationVersion!==2||this.edits.get((x>>4)+","+(z>>4))?.has([x,y,z].join(",")))return;
    return this.noise.nativeChest(x,y,z);
  }
  *chestRenderCases() {
    for(const [k,value] of this.chests) {
      if(value.barrel)continue;
      if(!value.native||this.block(...k.split(",").map(Number))==="minecraft:chest")yield [k,value];
    }
    if(this.noise?.generationVersion!==2)return;
    for(const c of this.noise.chunks.values()) for(const [k,d] of c.native?.chests??[]) {
      if(d.openable&&!this.chests.has(k)&&this.nativeChestAt(...d.position))
        yield [k,{turn:d.turn}];
    }
  }
  drawChests(gl, ticks, now, duration) {
    const points = [];
    for (const [k, value] of this.chestRenderCases()) {
      const [x, y, z] = k.split(",").map(Number);
      const mesh=this.chunks.get((x >> 4) + "," + (z >> 4));
      if(!mesh)continue;
      // LevelExtractor skips block entities below 30% section visibility.
      const uploaded=mesh.uploaded.get(y>>4);
      if(duration&&uploaded!==undefined&&now-uploaded<.3*duration)continue;
      const t = Math.min(1, Math.max(0, (ticks - (value.changed ?? -20)) / 10));
      const openness = this.openChest?.includes(value) ? t : 1 - t;
      if(value.shulker){
        const cells=Object.values(axes).map(([a,b,c])=>this.packedAt(x+a,y+b,z+c));
        const packed=Math.max(...cells.map(v=>v&15))+16*Math.max(...cells.map(v=>v>>4));
        drawShulker(this,points,value,openness,-uniformLight(packed),axes);
        continue;
      }
      const angle = (value.turn * Math.PI) / 2;
      const light=this.entityLight(x,y,z);
      for (const [X, Y, Z, u, v, l, shade] of this.chestVertices(
        openness,
        value.half,
      ))
        points.push(
          x + 0.5 + X * Math.cos(angle) - Z * Math.sin(angle),
          y + 0.5 + Y,
          z + 0.5 + X * Math.sin(angle) + Z * Math.cos(angle),
          u,
          v,
          l,
          1,
          1,
          1,
          light-.5*shade,
        );
    }
    if (!points.length) return;
    this.chestBuffer ??= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.chestBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STREAM_DRAW);
    for (let i = 0; i < 3; i++)
      gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, i * 12);
    gl.drawArrays(gl.TRIANGLES, 0, points.length / 10);
  }

  // FaceInfo vertex order, indexed by the x/y/z extent bits (1, 2, 4).
  bakedItem(id,firstPerson=false){
    const dedicated=firstPerson?this.data.heldCuboids?.[id]:null;
    const definition=dedicated??this.data.heldModels[id];
    if(!definition)return null;
    const cacheKey=dedicated?"held/"+id:id;
    this.bakedItems??=new Map();
    if(this.bakedItems.has(cacheKey))return this.bakedItems.get(cacheKey);
    const [root,bindings,tints]=definition;
    const textureNames=dedicated&&this.data.heldWide?.[id]?this.data.heldWideTextures:this.data.textures;
    const quad={down:[4,0,1,5],up:[2,6,7,3],north:[3,1,0,2],
      south:[6,4,5,7],west:[2,0,4,6],east:[7,5,1,3]};
    const mesh=[],white=[1,1,1];
    const colors=tints.map(t=>{
      if(t.type==="minecraft:grass")return loadColor(this.images["colormap/grass"],t);
      if(t.type==="minecraft:constant")return [16,8,0].map(n=>((t.value>>>n)&255)/255);
      return white;
    });
    for(const element of this.data.geometry[root]){
      const [x,y,z]=element.from,[X,Y,Z]=element.to;
      const defaults={down:[x,16-Z,X,16-z],up:[x,z,X,Z],
        north:[16-X,16-Y,16-x,16-y],south:[x,16-Y,X,16-y],
        west:[z,16-Y,Z,16-y],east:[16-Z,16-Y,16-z,16-y]};
      const matrix=new DOMMatrix();
      const rot=element.rotation;
      if(rot){
        const [a,b,c]=rot.origin;
        matrix.translateSelf(a,b,c);
        if(rot.axis){
          const axis=["x","y","z"].map(k=>Number(rot.axis===k));
          matrix.rotateAxisAngleSelf(...axis,rot.angle);
          if(rot.rescale)matrix.scaleSelf(...axis.map(v=>v?1:1/Math.cos(rot.angle*rad)));
        }else matrix.rotateSelf(rot.x??0,rot.y??0,rot.z??0);
        matrix.translateSelf(-a,-b,-c);
      }
      const corners=Array.from({length:8},(_,i)=>{
        const p=matrix.transformPoint({x:i&1?X:x,y:i&2?Y:y,z:i&4?Z:z});
        return [p.x/16-.5,p.y/16-.5,p.z/16-.5];
      });
      for(const [dir,face] of Object.entries(element.faces)){
        const layer=textureNames.indexOf(bindings[face.texture]);
        const [u,v,U,V]=face.uv??defaults[dir];
        const shade=element.shade===false?1:({up:1,down:.5,north:.8,south:.8,east:.6,west:.6})[dir];
        for(const i of [0,1,2,2,3,0]){
          const j=(i+(face.rotation??0)/90)&3;
          mesh.push([...corners[quad[dir][i]],(j>=2?U:u)/16,(j===1||j===2?V:v)/16,
            layer,shade,colors[face.tintindex]??white]);
        }
      }
    }
    this.bakedItems.set(cacheKey,mesh);
    return mesh;
  }
  groundItem(id,model){
    this.groundCache??=new Map();
    if(this.groundCache.has(id))return this.groundCache.get(id);
    const transform=this.data.displayModels[id]?.ground??this.data.models["block/block"].display.ground;
    const [rx,ry,rz]=transform.rotation??[0,0,0];
    const m=new DOMMatrix().translateSelf(...(transform.translation??[0,0,0]).map(n=>n/16))
      .rotateSelf(rx,0,0).rotateSelf(0,ry,0).rotateSelf(0,0,rz).scaleSelf(...(transform.scale??[1,1,1]));
    let bottom=Infinity;
    const points=model.map(([x,y,z,...attrs])=>{
      const p=m.transformPoint({x,y,z});bottom=Math.min(bottom,p.y);
      return [p.x,p.y,p.z,...attrs];
    });
    for(const p of points)p[1]-=bottom;
    this.groundCache.set(id,points);
    return points;
  }

  // Positive IEEE doubles have the same ordering as their unsigned bits.
  // Stable byte passes preserve the original face order at equal distances.
  orderFaces(batch){
    const {order,distances}=batch;
    if(order.length<1024){order.sort((a,b)=>distances[b]-distances[a]);return;}
    const bytes=new Uint8Array(distances.buffer,distances.byteOffset,distances.byteLength);
    const little=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
    const hist=this.faceHistogram??=new Uint32Array(256);
    if(!this.faceScratch||this.faceScratch.length<order.length)this.faceScratch=new Uint32Array(order.length);
    let src=order,dst=this.faceScratch;
    for(let pass=0;pass<8;pass++){
      const offset=little?pass:7-pass;
      hist.fill(0);
      for(let j=offset;j<bytes.length;j+=8)hist[bytes[j]]++;
      let start=0;
      for(let j=255;j>=0;j--){
        const n=hist[j];hist[j]=start;start+=n;
      }
      for(let i=0;i<order.length;i++){
        const f=src[i];
        dst[hist[bytes[f*8+offset]]++]=f;
      }
      const tmp=src;src=dst;dst=tmp;
    }
  }

  // One vertex stream for all visible columns. Camera movement only changes indices.
  drawTranslucent(gl,visible,eye,now,duration){
    const meshes=visible.filter(m=>m.drawLiquid&&(m.glassPreview??m.translucent)?.length);
    if(!meshes.length){this.blendBatch=null;return;}
    meshes.sort((a,b)=>a.x-b.x||a.z-b.z);
    const sources=meshes.map(m=>m.glassPreview??m.translucent);
    // Retain the full vertex pool. Only rebuild the visible index list when
    // the set of visible liquid sections changes, or a mesh is replaced.
    let batch=this.blendBatch;
    this.blendVertices??=gl.createBuffer();
    this.blendIndices??=[gl.createBuffer(),gl.createBuffer(),gl.createBuffer()];
    gl.bindBuffer(gl.ARRAY_BUFFER,this.blendVertices);
    if(!batch||batch.sources.length!==sources.length||sources.some((v,i)=>v!==batch.sources[i]||meshes[i].liquidMask!==batch.masks[i])){
      const count=sources.reduce((sum,v)=>sum+v.length/40,0);
      // Edits can change the number of faces every frame. Reuse typed
      // storage, exposing only the active prefix to the sorter and WebGL.
      let work=this.blendWork;
      if(!work||work.order.length<count){
        const size=Math.max(512,Math.ceil(count*1.25));
        work=this.blendWork={centers:new Float32Array(size*3),
          bases:new Uint32Array(size),order:new Uint32Array(size),
          distances:new Float64Array(size),indices:new Uint32Array(size*6)};
      }
      batch=this.blendBatch={sources,masks:meshes.map(m=>m.liquidMask),centers:work.centers.subarray(0,3*count),
        bases:work.bases.subarray(0,count),order:work.order.subarray(0,count),
        distances:work.distances.subarray(0,count),indices:work.indices.subarray(0,6*count)};
      // Store immutable vertex arrays once. Append new columns and previews,
      // compacting when the unused tail can no longer hold a changed batch.
      let pool=this.blendPool;
      const extra=pool?sources.reduce((n,src)=>n+(pool.slots.has(src)?0:src.length/40),0):count;
      this.blendTimes??=gl.createBuffer();
      if(!pool||pool.used+extra>pool.capacity){
        pool=this.blendPool={slots:new WeakMap(),used:0,capacity:Math.max(512,Math.ceil(count*1.5))};
        gl.bufferData(gl.ARRAY_BUFFER,pool.capacity*160,gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER,this.blendTimes);
        gl.bufferData(gl.ARRAY_BUFFER,pool.capacity*16,gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER,this.blendVertices);
      }
      // Disjoint horizontal water tiles cannot occlude one another. Keep them
      // in column order so fading sections also stay contiguous.
      const plane=sources[0][1];
      batch.planar=true;
      batch.lastUpload=-Infinity;
      let face=0;
      for(let k=0;k<meshes.length;k++){
        const m=meshes[k],src=sources[k];
        let slot=pool.slots.get(src);
        if(!slot){
          const times=new Float32Array(src.length/10);
          const layers=m.previewLayers??m.liquidSections;
          let last=-Infinity;
          for(let f=0;f<layers.length;f++){
            const time=m.uploaded.get(layers[f])??-1e9;
            times.fill(time,4*f,4*f+4);
            last=Math.max(last,time);
          }
          const centers=new Float32Array(3*layers.length);
          let height=src[1];
          for(let f=0;f<layers.length;f++){
            const i=f*40;
            if(src[i+5]!==-1||src[i+1]!==height||src[i+11]!==height||
               src[i+21]!==height||src[i+31]!==height)height=NaN;
            for(let j=0;j<3;j++)centers[3*f+j]=(src[i+j]+src[i+30+j])*.5;
          }
          slot={base:pool.used,last,centers,height};
          pool.slots.set(src,slot);
          gl.bufferSubData(gl.ARRAY_BUFFER,pool.used*160,src);
          gl.bindBuffer(gl.ARRAY_BUFFER,this.blendTimes);
          gl.bufferSubData(gl.ARRAY_BUFFER,pool.used*16,times);
          gl.bindBuffer(gl.ARRAY_BUFFER,this.blendVertices);
          pool.used+=src.length/40;
        }
        batch.lastUpload=Math.max(batch.lastUpload,slot.last);
        if(slot.height!==plane||(m.liquidMask!==undefined&&m.liquidLayers.length>1))batch.planar=false;
      }
      // A horizontal surface has no overlapping faces. Copy the immutable
      // index runs for its visible columns, including after pool compaction.
      for(let k=0;k<sources.length;k++){
        const src=sources[k],m=meshes[k];
        const slot=pool.slots.get(src),n=src.length/40;
        if(m.liquidMask!==undefined&&m.liquidLayers.length>1){
          // Preserve source order for equal distances, even when layers interleave.
          for(let f=0;f<n;f++){
            if(!(m.liquidMask&(1<<(m.liquidSections[f]-(meshMin(this)>>4)))))continue;
            const i=3*f,j=3*face;
            batch.centers[j]=slot.centers[i];
            batch.centers[j+1]=slot.centers[i+1];
            batch.centers[j+2]=slot.centers[i+2];
            batch.bases[face++]=4*(slot.base+f);
          }
          continue;
        }
        if(batch.planar){
          if(!slot.run){
            const run=slot.run=new Uint32Array(6*n);
            for(let f=0;f<n;f++){
              const v=4*(slot.base+f),j=6*f;
              run[j]=v;run[j+1]=run[j+4]=v+1;
              run[j+2]=run[j+3]=v+2;run[j+5]=v+3;
            }
          }
          batch.indices.set(slot.run,face*6);
          face+=n;
          continue;
        }
        batch.centers.set(slot.centers,face*3);
        for(let f=0;f<src.length/40;f++)batch.bases[face++]=4*(slot.base+f);
      }
      if(face<count){
        batch.centers=batch.centers.subarray(0,face*3);
        batch.bases=batch.bases.subarray(0,face);
        batch.order=batch.order.subarray(0,face);
        batch.distances=batch.distances.subarray(0,face);
        batch.indices=batch.indices.subarray(0,face*6);
      }
    }
    const {centers,bases,order,distances,indices}=batch;
    const reorder=!batch.eye||(!batch.planar&&eye.some((v,i)=>v!==batch.eye[i]));
    batch.eye=eye.slice();
    if(reorder&&!batch.planar){
      for(let i=0;i<order.length;i++){
        order[i]=i;
        distances[i]=(centers[3*i]-eye[0])**2+(centers[3*i+1]-eye[1])**2+(centers[3*i+2]-eye[2])**2;
      }
      this.orderFaces(batch);
      for(let i=0;i<order.length;i++){
        const v=bases[order[i]],j=i*6;
        indices[j]=v;indices[j+1]=indices[j+4]=v+1;
        indices[j+2]=indices[j+3]=v+2;indices[j+5]=v+3;
      }
    }
    // Keep the previous two frames available while the GPU consumes them.
    if(reorder)this.blendIndexSlot=((this.blendIndexSlot??-1)+1)%this.blendIndices.length;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.blendIndices[this.blendIndexSlot]);
    if(reorder)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STREAM_DRAW);
    for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
    // Per-vertex upload times allow interleaved fading sections in one draw.
    const fading=duration>0&&now-batch.lastUpload<duration;
    if(fading){
      gl.bindBuffer(gl.ARRAY_BUFFER,this.blendTimes);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3,1,gl.FLOAT,false,4,0);
      gl.uniform2f(this.uniform.blendClock,now,duration);
    }
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
    if(fading){
      gl.disableVertexAttribArray(3);
      gl.uniform2f(this.uniform.blendClock,0,0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.quads);
  }
  // EntityRenderer.extractShadowPiece and ShadowFeatureRenderer.
  drawShadows(gl,eye,partial){
    if(!this.data.video.entityShadows)return;
    const points=[];
    const project=(x,y,z,radius,strength)=>{
      const power=(1-((x-eye[0])**2+(y-eye[1])**2+(z-eye[2])**2)/256)*strength;
      if(power<=0)return;
      const start=Math.floor(y-Math.min(power*2-1,radius));
      for(let X=Math.floor(x-radius);X<=x+radius;X++)
        for(let Z=Math.floor(z-radius);Z<=z+radius;Z++)
          for(let Y=start;Y<=y;Y++){
            const id=this.block(X,Y-1,Z);
            // EntityRenderer requires a full collision cube, even for an upper slab.
            if(!solid(id)||id.endsWith("_stairs")||id==="minecraft:chest"||id==="minecraft:powder_snow"||
              (id.endsWith("_slab")&&this.halves.get([X,Y-1,Z].join(","))!=="double"))continue;
            const light=this.packedAt(X,Y,Z);
            const level=Math.max(light>>4,(light&15)-this.skyDarken);
            if(level<=3)continue;
            // ShadowFeatureRenderer passes ARGB.white(alpha) to the vertex buffer.
            const opacity=(power-(y-Y)*.5)*.5*level/(60-3*level);
            const alpha=Math.floor(255*Math.min(1,opacity))/255;
            if(alpha<=0)continue;
            for(const i of [0,1,2,2,1,3]){
              const px=X+(i&1),pz=Z+(i>>1);
              points.push(px,Y,pz,.5-(px-x)/(2*radius),.5-(pz-z)/(2*radius),-22,1,1,1,alpha);
            }
          }
    };
    for(const m of this.animals.active){
      project(m.ox+(m.x-m.ox)*partial,m.oy+(m.y-m.oy)*partial,m.oz+(m.z-m.oz)*partial,
        m.species==="chicken"?.3:.7,1);
    }
    for(const d of this.drops)project(d.x,d.y,d.z,.15,.75);
    for(const f of this.falling)project(f.x+.5,f.oldY+(f.y-f.oldY)*partial,f.z+.5,.5,1);
    if(!points.length)return;
    this.shadowBuffer??=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,this.shadowBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STREAM_DRAW);
    for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-1,-1);
    gl.drawArrays(gl.TRIANGLES,0,points.length/10);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  drawDrops(gl) {
    const ordinary=[],shiny=[];
    const billboards=[...this.xpOrbs,...this.eyes,...(this.rockets??[]).filter(r=>!r.attached&&!r.burst),...this.animals.arrows.filter(a=>a.itemSprite)];
    if(!this.drops.length&&!this.falling.length&&!billboards.length)return;
    const yaw=this.yaw*rad,pitch=this.pitch*rad;
    for(const a of billboards){
      const orb=!!a.xp,part=this.elapsed/50;
      const x=orb?a.x:a.ox+(a.x-a.ox)*part,y=orb?a.y+.075:a.oy+(a.y-a.oy)*part,z=orb?a.z:a.oz+(a.z-a.oz)*part;
      const layer=orb?10000+this.data.skins.indexOf("experience/experience_orb"):this.data.textures.indexOf("item/"+a.itemSprite.slice(10));
      if(layer<0)continue;
      const phase=(a.age+part)/2,index=a.xp>=7?2:a.xp>=3?1:0;
      const color=orb?[(Math.sin(phase)+1)*.5,1,(Math.sin(phase+Math.PI*4/3)+1)*.1]:[1,1,1];
      const size=orb ? .3 : .5,light=this.entityLight(x,y,z);
      for(const i of [0,1,2,2,1,3,0,2,1,2,3,1]){
        const u=i&1,v=i>>1,dx=(u-.5)*size,dy=(.5-v)*size;
        ordinary.push(x+dx*Math.cos(yaw)-dy*Math.sin(yaw)*Math.sin(pitch),
          y+dy*Math.cos(pitch),z+dx*Math.sin(yaw)+dy*Math.cos(yaw)*Math.sin(pitch),
          orb?(index+u)/16:u,orb?v/16:v,layer,...color,light-.5);
      }
    }
    const itemScale = this.data.models["block/block"].display.ground.scale[0];
    for (const drop of [...this.drops, ...this.falling]) {
      const vertices=this.data.video.glintStrength>0&&hasFoil(this.data,drop.id,drop.components)?shiny:ordinary;
      const falling = drop.oldY !== undefined,
        scale = falling ? 1 : itemScale,
        centerX = drop.x + (falling ? 0.5 : 0),
        centerZ = drop.z + (falling ? 0.5 : 0);

      const age = drop.age + this.elapsed / 50,
        angle = falling ? 0 : age / 20 + drop.bob;
      const y = falling
        ? drop.oldY + ((drop.y - drop.oldY) * this.elapsed) / 50 + 0.5
        : drop.y +
          Math.sin(age / 10 + drop.bob) * 0.1 +
          0.1 +
          0.0625 +
          scale * 0.5;
      const light=this.entityLight(centerX,y,centerZ);
      const model=falling?null:this.bakedItem(drop.id);
      if(model){
        const cos=Math.cos(angle),sin=Math.sin(angle);
        for(const [X,Y,Z,u,v,l,shade,tint] of this.groundItem(drop.id,model))
          vertices.push(centerX+X*cos+Z*sin,y-scale*.5+Y,centerZ+Z*cos-X*sin,u,v,l,...tint,light-.5*shade);
        continue;
      }
      if (drop.id === "minecraft:chest") {
        for (const [X, Y, Z, u, v, l, shade] of this.chestVertices())
          vertices.push(
            centerX + scale * (X * Math.cos(angle) + Z * Math.sin(angle)),
            y + scale * Y,
            centerZ + scale * (Z * Math.cos(angle) - X * Math.sin(angle)),
            u,
            v,
            l,
            1,
            1,
            1,
            light-.5*shade,
          );
        continue;
      }
      if(falling&&(isAnvil(drop.id)||drop.id==="minecraft:dragon_egg")){
        const blockState=drop.state??{id:drop.id,properties:isAnvil(drop.id)?"facing=north":""};
        for(const q of dimensionQuads(this.data,blockState,0,0,0)??[]){
          const m=axes[q.dir]??[0,1,0],shade=m[1]>0?1:m[1]<0?.5:m[0]?.6:.8;
          for(const k of [0,1,2,2,1,3]){
            const [px,py,pz,u,v]=q.verts[k];
            vertices.push(centerX-.5+px,y-.5+py,centerZ-.5+pz,u,v,q.layer,1,1,1,light-.5*shade);
          }
        }
        continue;
      }
      if (this.data.portable.has(drop.id)) {
        const layer = this.data.textures.indexOf(this.needleLayer(drop.id,drop.components,drop) ?? this.data.ranged[drop.id]?.layers[0] ?? "item/" + drop.id.slice(10));
        for (const sign of [-1, 1])
          for (const i of [0, 1, 2, 2, 1, 3]) {
            const u = i & 1,
              v = i >> 1,
              dx = (u - 0.5) * 0.5 * sign;
            vertices.push(
              centerX + dx * Math.cos(angle),
              y + (0.5 - v) * 0.5,
              centerZ - dx * Math.sin(angle),
              u,
              v,
              layer,
              1,
              1,
              1,
              light-.5,
            );
          }
        continue;
      }
      for (const face of this.models.select(drop.id, 0, 0, 0)) {
        const [a, b, c] = axes[face.dir];
        for (const i of [0, 1, 2, 2, 1, 3]) {
          const u = i & 1,
            v = i >> 1;
          const x = b ? u - 0.5 : a * 0.5 + c * (u - 0.5),
            z = b ? (v - 0.5) * b : c * 0.5 - a * (u - 0.5);
          vertices.push(
            centerX + scale * (x * Math.cos(angle) + z * Math.sin(angle)),
            y + scale * (b ? b * 0.5 : 0.5 - v),
            centerZ + scale * (z * Math.cos(angle) - x * Math.sin(angle)),
            u,
            v,
            face.layer,
            1,
            1,
            1,
            light-.5*(b > 0 ? 1 : b < 0 ? 0.5 : a ? 0.6 : 0.8),
          );
        }
      }
    }
    this.lootBuffer ??= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lootBuffer);
    for(const vertices of [ordinary,shiny]){
      if(!vertices.length)continue;
      if(vertices===shiny)this.bindFoil(gl,true);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STREAM_DRAW);
      for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/10);
      if(vertices===shiny)this.bindFoil(gl,false);
    }
  }
  bindFoil(gl,enabled){
    gl.activeTexture(gl.TEXTURE14);
    gl.bindTexture(gl.TEXTURE_2D,enabled?this.glintTexture:this.shadowTexture);
    if(enabled)gl.uniform4fv(this.uniform.foil,glintPhase(this.data.video,this.last));
    else gl.uniform4f(this.uniform.foil,0,0,0,0);
    gl.activeTexture(gl.TEXTURE0);
  }
  currentDimension(){
    return this.nether?"minecraft:the_nether":this.end?"minecraft:the_end":"minecraft:overworld";
  }
  debugProperty(hit,cycle,reverse,lang){
    if(!this.creative||this.hotbar[this.slot]!=="minecraft:debug_stick")return false;
    const {id,cell}=hit;
    const def=this.data.debugProperties[id]??{};
    const names=Object.keys(def);
    const say=(key,...args)=>{
      this.barNotice=(lang["item.minecraft.debug_stick."+key]??"%s").replace(/%s/g,()=>args.shift());
      this.barUntil=this.time+60;this.bedMessage=null;
    };
    if(!names.length){say("empty",id);return false;}
    const comp=this.components[this.slot]??={},selected=comp.debug_stick_state??={};
    const current=this.blockStateEdits.get(cell.join())??this.noise?.nativeState(...cell);
    const props=current?.properties??"";
    const fields=Object.fromEntries(props.split(",").filter(Boolean).map(s=>s.split("=")));
    const next=(list,old)=>{
      const index=list.indexOf(old);
      return index<0?list[reverse?list.length-1:0]:list[(index+(reverse?-1:1)+list.length)%list.length];
    };
    const name=cycle?(names.includes(selected[id])?selected[id]:names[0]):next(names,selected[id]);
    const [initial,options]=def[name];
    const old=fields[name]??initial;
    if(cycle){
      fields[name]=next(options,old);
      const properties=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join(",");
      const key=(cell[0]>>4)+","+(cell[2]>>4);
      if(!this.edits.has(key))this.edits.set(key,new Map());
      this.edits.get(key).set(cell.join(),id);
      this.blockStateEdits.set(cell.join(),{id,properties,debug:true});
      if(name==="waterlogged"){
        if(fields[name]==="true")this.waterlogged.add(cell.join());
        else this.waterlogged.delete(cell.join());
      }
      this.patchBlock(...cell);
      say("update",name,fields[name]);
    }else{
      selected[id]=name;
      say("select",name,old);
    }
    this.swingStart=this.time;return true;
  }
  needleLayer(id,components,drop=null){
    const spec=this.data.needles?.[id];
    if(!spec)return null;
    const wrap=v=>v-Math.floor(v);
    const wobble=(key,target,factor)=>{
      let state=this.needles.get(key);
      if(!state){
        state={tick:-1,rotation:0,speed:0};
        this.needles.set(key,state);
      }
      if(state.tick!==this.time){
        state.tick=this.time;
        const delta=wrap((target??Math.random())-state.rotation+.5)-.5;
        state.speed=(state.speed+.1*delta)*factor;
        state.rotation=wrap(state.rotation+state.speed);
      }
      return state.rotation;
    };
    let angle;
    if(id==="minecraft:clock"){
      angle=wobble("sun",track(this.data.day,"sun_angle",this.time+this.dayShift)/360,.9);
    }else{
      const tracker=components?.["minecraft:lodestone_tracker"]??components?.lodestone_tracker;
      const recovery=id==="minecraft:recovery_compass";
      const target=recovery?this.lastDeath:tracker?.target;
      const pos=recovery||tracker?(target?.dimension===this.currentDimension()?target.pos:null):
        this.nether||this.end?null:this.spawn;
      if(!recovery&&tracker?.tracked&&pos&&(!this.noise||this.noise.hasBlockColumn(pos[0],pos[2]))&&this.block(...pos)!=="minecraft:lodestone"){
        delete tracker.target;
        return spec.frames[Math.floor(Math.random()*spec.frames.length)][1];
      }
      const owner=drop??this;
      const [x,y,z]=[0,1,2].map(i=>Math.floor(pos?.[i])+.5-owner["xyz"[i]]);
      const key=recovery?"recovery":tracker?"lodestone":"spawn";
      if(x*x+y*y+z*z>=1e-5){
        const heading=drop?180-((drop.age+.5)/20+drop.bob)/rad:this.yaw;
        angle=Math.atan2(z,x)/(2*Math.PI)+(drop ? .75-heading/360 : wobble(key,.75-heading/360,.8));
      }else angle=wobble(key+"Random",null,.8);
    }
    const value=wrap(angle)*spec.scale;
    return spec.frames.findLast(([threshold])=>threshold<=value)[1];
  }
  rangedLayer(id,left,part=0){
    const spec=this.data.ranged[id],p=this.pull;
    if(!spec)return;
    const ammo=(left?this.equipment[4]?.components:this.components[this.slot])?.charged_projectiles?.[0];
    if(spec.charged&&ammo)return spec.charged[ammo.id==="minecraft:firework_rocket"?"rocket":"arrow"];
    if(p?.id!==id||p.left!==left)return spec.layers[0];
    const fraction=(p.ticks+part)/(p.chargeTime??spec.duration);
    return spec.layers[1+spec.thresholds.filter(t=>fraction>=t).length];
  }
  tickRockets(){
    tickFireworks(this,solid);
    if(!this.rocketEnds?.length)return;
    const yaw=this.yaw*rad,pitch=this.pitch*rad;
    for(const end of this.rocketEnds){
      if(!this.gliding||end<this.time)continue;
      this.dx=.5*this.dx-.85*Math.sin(yaw)*Math.cos(pitch);
      this.dy=.5*this.dy-.85*Math.sin(pitch);
      this.dz=.5*this.dz+.85*Math.cos(yaw)*Math.cos(pitch);
    }
    this.rocketEnds=this.rocketEnds.filter(end=>end>this.time);
  }
  channelTrident(x,y,z,mob){
    if(this.nether||this.end||!this.weather.raining||!this.weather.thundering)return;
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
    if(!mob&&!isLightningRod(this.block(i,j,k)))return;
    if((this.packedAt(i,j+1,k)&15)!==15||this.skyBlockedByEdit(i,j+1,k))return;
    if(!mob)strikeLightning(this,i,k);
    else{
      this.skyFlashTime=2;
      mob.fireTicks=Math.max(mob.fireTicks??0,160);
      this.localSound("entity.lightning_bolt.thunder",[x,y,z],5,1);
    }
    this.localSound("item.trident.thunder",[x,y,z],5,1);
  }
  riptideReady(){
    if(this.riding)return false;
    if(this.inWater(this.y+.01))return true;
    if(this.nether||this.end||this.weather.level<=.2)return false;
    return this.rainCells?.some(c=>c.speed&&c.x===Math.floor(this.x)&&c.z===Math.floor(this.z)&&c.y<=this.y+this.bodyHeight);
  }
  beginPull(left=!this.hotbar[this.slot]){
    const main=this.hotbar[this.slot],off=this.equipment[4]?.id;
    const id=left?off:main;
    if(!this.data.ranged[id])return false;
    const crossbow=id==="minecraft:crossbow";
    const comp=left?this.equipment[4]?.components:this.components[this.slot];
    if(crossbow&&comp?.charged_projectiles?.length){
      this.fireCrossbow(left,comp);
      return true;
    }
    if(!findArrowAmmo(this,crossbow))return false;
    this.pull={id,left,slot:this.slot,ticks:0};
    if(crossbow)this.pull.chargeTime=Math.max(1,25-5*(comp?.enchantments?.quick_charge??0));
    return true;
  }
  loadCrossbow(p){
    const off=this.equipment[4],current=p.left?off?.components:this.components[p.slot];
    // Held updates may reach here again, and release can run the same transition.
    if(p.slot!==this.slot||(p.left?off?.id:this.hotbar[p.slot])!=="minecraft:crossbow"||current?.charged_projectiles?.length)return;
    const ammo=findArrowAmmo(this,true);
    if(!ammo)return;
    const c=p.left?(this.equipment[4].components??={}):(this.components[p.slot]??={});
    const count=c.enchantments?.multishot?3:1;
    c.charged_projectiles=Array.from({length:count},()=>({id:ammo.kind,components:structuredClone(ammo.comp)}));
    consumeArrowAmmo(this,ammo);
    this.localSound("item.crossbow.loading_end",[this.x,this.y,this.z],1,1);
  }
  fireCrossbow(left,c){
    const ammo=c.charged_projectiles;
    delete c.charged_projectiles;
    const pitch=this.pitch*rad;
    let wear=0;
    for(const [i,shot] of ammo.entries()){
      const yaw=(this.yaw+(i===0?0:i%2?-10:10))*rad;
      const rocket=shot.id==="minecraft:firework_rocket",speed=rocket?1.6:3.15;
      const vx=-Math.sin(yaw)*Math.cos(pitch)*speed,vy=-Math.sin(pitch)*speed,vz=Math.cos(yaw)*Math.cos(pitch)*speed;
      const x=this.x,y=this.y+this.eyeHeight-(rocket?.15:.1),z=this.z;
      if(rocket)launchRocket(this,shot.components,null,{x,y,z,vx,vy,vz});
      else this.animals.arrows.push({x,y,z,ox:x,oy:y,oz:z,vx,vy,vz,damage:2,age:0,shooter:"player",
        pickup:!this.creative&&i===0?shot:null,piercing:c.enchantments?.piercing??0,spectral:shot.id==="minecraft:spectral_arrow",
        arrowEffect:shot.id==="minecraft:tipped_arrow"?potionSpecFromComp(shot.components,this.data):null});
      this.localSound("item.crossbow.shoot",[x,y,z],1,1);
      wear+=rocket?3:1;
    }
    this.wearRanged(left,wear,c);
  }
  wearRanged(left,wear,c){
    if(this.creative)return;
    const stack=left?this.equipment[4]:null,id=left?stack.id:this.hotbar[this.slot];
    let damage=(left?stack.damage:this.damage[this.slot])??0;
    for(let i=0;i<wear;i++)if(Math.random()<1/(1+(c?.enchantments?.unbreaking??0)))damage++;
    if(damage>=this.data.stats[id][1]){
      if(left)this.equipment[4]=null;
      else{this.hotbar[this.slot]=null;this.components[this.slot]=null;this.counts[this.slot]=0;this.damage[this.slot]=0;}
    }else if(left)stack.damage=damage;
    else this.damage[this.slot]=damage;
  }
  attackScale(ticks=this.attackTicks){
    const id=this.hotbar[this.slot]?.slice(10)??"";
    const [material,type]=id.split("_");
    const weapon=this.data.melee?.[this.hotbar[this.slot]];
    if(weapon)return Math.min(1,ticks*weapon[1]/20);
    let speed=4;
    if(type==="sword")speed=1.6;
    if(type==="pickaxe")speed=1.2;
    if(type==="shovel")speed=1;
    if(type==="axe")speed=({wooden:.8,stone:.8,copper:.8,iron:.9})[material]??1;
    if(type==="hoe")speed=({wooden:1,golden:1,copper:2,stone:2,iron:3})[material]??4;
    if(id==="mace")speed=.6;
    if(id==="trident")speed=1.1;
    return Math.min(1,ticks*speed/20);
  }
  shearingTarget(hit){return findShearTarget(this,hit);}
  woolActionTarget(hit){return this.shearingTarget(hit)??findDyeTarget(this,hit);}
  milkingTarget(hit){return findMilkTarget(this,hit);}
  placeableItem(id){
    if(!id)return false;
    const mapped=ITEM_TO_BLOCK[id]??id;
    return !!(plants.has(mapped)||this.data.states?.[mapped]||this.data.dimensionStates?.[mapped]||shapeKind(this,mapped)||isShulker(mapped)||isIndented(mapped)||
      isLightningRod(mapped)||isAnvil(mapped)||isCrystal(mapped)||isCoralPlant(mapped)||isCampfire(mapped)||isNativeDoublePlant(mapped)||isDecor(mapped)||mapped==="minecraft:redstone"||isRedstoneWire(mapped)||isRepeater(mapped)||isFunctional(mapped)||
      gateSupported(this.data,mapped)||trapdoorSupported(this.data,mapped));
  }
  startUse(hit,cow=this.milkingTarget(hit),mobHit=null){
    const main=this.hotbar[this.slot],off=this.equipment[4]?.id;
    const sheep=this.shearingTarget(hit),dyeTarget=findDyeTarget(this,hit);
    const milkOff=off==="minecraft:bucket"&&!!cow;
    // The existing successful main-hand BucketItem use precedes the offhand cow interaction.
    const fluidCell=milkOff&&hit&&(main==="minecraft:water_bucket"||main==="minecraft:lava_bucket")?
      (plants.has(hit.id)?hit.cell:hit.before):null;
    const mainPours=fluidCell&&fluidCell[1]>=this.source.minY&&fluidCell[1]<this.maxY&&!solid(this.block(...fluidCell));
    const pass=!main||!hit||(!this.placeableItem(main)&&!main.endsWith("bucket"))||(off===SHEARS&&!!sheep)||(isTaggedSheepDye(off)&&!!dyeTarget)||(milkOff&&!mainPours)||(off==="minecraft:golden_apple"&&mobHit?.species==="zombie_villager");
    const armor=this.data.armorStats[main];
    if(armor){
      if(this.held===2)return true;
      const i=armor[0],old=this.equipment[i];
      if(!this.creative&&old?.components?.enchantments?.binding_curse)return false;
      this.equipment[i]={id:main,n:1,damage:this.damage[this.slot],components:this.components[this.slot]};
      this.hotbar[this.slot]=old?.id??null;
      this.counts[this.slot]=old?.n??0;
      this.damage[this.slot]=old?.damage??0;
      this.components[this.slot]=old?.components;
      this.swingStart=this.time;
      return true;
    }
    const canEat=id=>(!this.creative||id==="minecraft:chorus_fruit")&&!(id==="minecraft:chorus_fruit"&&this.chorusUntil>this.time)&&this.data.nutrition[id]&&(this.food<20||this.data.nutrition[id][4]);
    for(const left of [false,true]){
      if(left&&!pass)return false;
      const id=left?off:main;
      if(!id)continue;
      if(useCampfireFood(this,hit,left,id))return true;
      if(left&&interactZombieVillagerCure(this,mobHit,true))return ZOMBIE_CURE_HANDLED;
      if(hit&&releaseBucket(this,id,left,plants.has(hit.id)?hit.cell:hit.before,solid))return true;
      if(id.endsWith("_on_a_stick")&&boostMount(this,id,left))return true;
      if(id===SHEARS&&sheep&&shearSheep(this,sheep,left))return SHEEP_HANDLED;
      if(isTaggedSheepDye(id)&&dyeTarget&&dyeSheep(this,dyeTarget,left))return DYE_HANDLED;
      if(id==="minecraft:bucket"&&cow&&collectCowMilk(this,cow,left))return COW_MILK_HANDLED;
      if(id.endsWith("_spawn_egg")&&hit&&!sheep&&!dyeTarget&&!cow){
        const species=id.slice(10,-10);
        if(!this.data.mobs.types[species]?.egg)continue;
        const [x,y,z]=liquidBlock(hit.id)||plants.has(hit.id)?hit.cell:hit.before;
        if(y<this.source.minY||y>=this.maxY)return false;
        this.animals.spawn(species,x+.5,y,z+.5,Math.random()*2*Math.PI);
        if(!this.creative){
          if(left){
            if(--this.equipment[4].n===0)this.equipment[4]=null;
          }else if(--this.counts[this.slot]===0){
            this.hotbar[this.slot]=null;this.components[this.slot]=null;
          }
        }
        this.swingStart=this.time;
        return true;
      }
      if(id==="minecraft:brush"&&hit){
        if(this.animalInSight(hit.distance))return false;
        this.pull={id,left,slot:this.slot,ticks:0};
        return true;
      }
      if(id==="minecraft:honeycomb"&&hit&&treatCopper(this,hit,id)){
        if(!this.creative){
          if(left){if(--this.equipment[4].n===0)this.equipment[4]=null;}
          else if(--this.counts[this.slot]===0){this.hotbar[this.slot]=null;this.components[this.slot]=null;}
        }
        this.swingStart=this.time;
        return true;
      }
      if(id==="minecraft:bone_meal"&&hit&&isGrowable(hit.id)&&growPlant(this,...hit.cell)){
        if(!this.creative){
          if(left){if(--this.equipment[4].n===0)this.equipment[4]=null;}
          else if(--this.counts[this.slot]===0){this.hotbar[this.slot]=null;this.components[this.slot]=null;}
        }
        this.swingStart=this.time;
        // Event 1505 reaches the Java client before the block update; hit is the old target.
        if(hit.id==="minecraft:oak_sapling")this.oakBoneMealParticles(hit.cell);
        return true;
      }
      if(applyToolAction(this,hit,left,id,sheep,cow,dyeTarget,orientedState))return true;
      if((id==="minecraft:flint_and_steel"||id==="minecraft:fire_charge")&&hit&&isCampfire(hit.id)){
        const st=this.blockStateEdits.get(hit.cell.join());
        if(st?.properties?.includes("lit=false")){
          this.setBlock(...hit.cell,hit.id,true,undefined,undefined,{id:hit.id,properties:st.properties.replace("lit=false","lit=true")});
          this.patchBlock(...hit.cell);
          return spendIgniter(this,left,id,hit.cell);
        }
      }
      if((id==="minecraft:flint_and_steel"||id==="minecraft:fire_charge")&&hit&&shapeKind(this,hit.id)==="candle"){
        const c=candleAt(this,hit.id,...hit.cell);
        if(!c.lit){
          this.setBlock(...hit.cell,c.id,true,undefined,undefined,candleState(c.id,c.count,true));
          this.patchBlock(...hit.cell);
          return spendIgniter(this,left,id,hit.cell);
        }
      }
      if(ignite(this,hit,left,id))return true;
      if(id===MILK&&beginMilk(this,left))return true;
      if(id==="minecraft:ender_eye"&&useEye(this,left,hit))return true;
      if(id==="minecraft:fishing_rod")return useRod(this,left);
      if(placeVehicle(this,id,left,hit,isRail))return true;
      if(id==="minecraft:firework_rocket"&&(hit||this.gliding)){
        launchRocket(this,left?this.equipment[4]?.components:this.components[this.slot],hit);
        if(!this.creative){
          if(left){if(--this.equipment[4].n<=0)this.equipment[4]=null;}
          else if(--this.counts[this.slot]<=0){this.hotbar[this.slot]=null;this.components[this.slot]=null;}
        }
        this.swingStart=this.time;return true;
      }
      if(id==="minecraft:ender_pearl"&&!this.pull){
        this.localSound("entity.ender_pearl.throw",[this.x,this.y,this.z],.5,.4/(Math.random()*.4+.8));
        const rYaw=this.yaw*rad,rPitch=this.pitch*rad;
        const vx=-Math.sin(rYaw)*Math.cos(rPitch)*1.5,vy=-Math.sin(rPitch)*1.5+.1,vz=Math.cos(rYaw)*Math.cos(rPitch)*1.5;
        this.animals.arrows.push({x:this.x,y:this.y+this.eyeHeight-.1,z:this.z,ox:this.x,oy:this.y+this.eyeHeight-.1,oz:this.z,vx,vy,vz,age:0,pearl:true,damage:0});
        if(!this.creative){
          if(left){if(--this.equipment[4].n<=0)this.equipment[4]=null;}
          else if(--this.counts[this.slot]<=0){this.hotbar[this.slot]=null;this.components[this.slot]=null;}
        }
        this.swingStart=this.time;
        return true;
      }
      if(useInscription(this,hit,id,left))return true;
      if(openVault(this,hit,id,left))return true;
      if(id==="minecraft:end_crystal"&&placeCrystal(this,hit,left))return true;
      if(id==="minecraft:glass_bottle"){
        if(bottleCloud(this,left)||blockItemUse(this,hit,id,left))return true;
        // The shared block hit uses the main hand's ray mode, not the offhand bottle's.
        if(left&&main){
          const source=this.pick(true);
          if(source&&(source.id===water||this.isWaterlogged(...source.cell))&&blockItemUse(this,source,id,left))return true;
        }
      }else if((id==="minecraft:compass"||id==="minecraft:potion")&&blockItemUse(this,hit,id,left))return true;
      if(id==="minecraft:map"){createMap(this,left);return true;}
      if(isBundle(id)&&!this.pull){
        this.pull={id,left,slot:this.slot,ticks:0};return true;
      }
      if(this.data.spears?.[id]&&!this.pull){
        this.pull={id,left,slot:this.slot,ticks:0};
        play(id==="minecraft:wooden_spear"?"item.spear_wood.use":"item.spear.use",1,1);
        return true;
      }
      if(id==="minecraft:goat_horn"&&!this.pull){
        if(this.hornUntil>this.time)return false;
        const comp=left?this.equipment[4].components:this.components[this.slot];
        const instrument=this.data.instruments[comp?.instrument??"minecraft:ponder_goat_horn"];
        if(!instrument)return false;
        const duration=Math.floor(instrument.use_duration*20);
        this.hornUntil=this.time+duration;
        this.pull={id,left,slot:this.slot,ticks:0,duration};
        play(instrument.sound_event.slice(10),instrument.range/16,1);
        return true;
      }
      if(id==="minecraft:ominous_bottle"&&!this.pull&&this.health>0){
        this.pull={id,left,slot:this.slot,ticks:0};return true;
      }
      if(useThrowable(this,id,left))return true;
      if(placePlacedEntity(this,id,left,hit,solid))return true;
      if(id==="minecraft:potion"&&!this.pull&&!this.eating&&this.health>0){this.pull={id,left,slot:this.slot,ticks:0};return true;}
      if(canEat(id)){
        this.eatingLeft=left;
        if(this.creative)this.creativeChorusUse={left,slot:this.slot};
        return true;
      }
      if(this.data.ranged[id]&&this.beginPull(left))return true;
      if(id==="minecraft:shield"||id==="minecraft:trident"||id==="minecraft:spyglass"){
        if(id==="minecraft:shield"&&!shieldReady(this,left))continue;
        if(id==="minecraft:trident"&&(left?this.equipment[4]?.components:this.components[this.slot])?.enchantments?.riptide&&!this.riptideReady())continue;
        if(id==="minecraft:trident"&&(left?this.equipment[4]?.damage:this.damage[this.slot])>=this.data.stats[id][1]-1)continue;
        this.pull={id,left,slot:this.slot,ticks:0};
        return true;
      }
    }
    // The sheep owns the ray even when a shorn animal rejects dye.
    return dyeTarget?DYE_HANDLED:false;
  }
  stopUse(){
    if(this.pull?.id==="minecraft:crossbow"&&this.pull.ticks>=this.pull.chargeTime&&this.held!==2){
      this.loadCrossbow(this.pull);
    }else if(this.pull?.id==="minecraft:bow"&&this.pull.ticks>=3&&this.held!==2){
      const p=this.pull,bow=p.id==="minecraft:bow",f=Math.min(1,p.ticks/20);
      const power=bow?(f*f+2*f)/3:1;
      const stackComp=p.left?this.equipment[4]?.components:this.components[p.slot];
      const {power:pwr,punch,flame,infinity}=bowEnchantParams(stackComp);
      const ammo=findArrowAmmo(this);
      if(ammo){
        if(!infinity||ammo.kind!=="minecraft:arrow")consumeArrowAmmo(this,ammo);
        this.wearRanged(p.left,1,stackComp);
        const rYaw=this.yaw*rad,rPitch=this.pitch*rad,spd=3*power;
        const vx=-Math.sin(rYaw)*Math.cos(rPitch)*spd,vy=-Math.sin(rPitch)*spd,vz=Math.cos(rYaw)*Math.cos(rPitch)*spd;
        this.animals.arrows.push({
          x:this.x,y:this.y+this.eyeHeight-.1,z:this.z,ox:this.x,oy:this.y+this.eyeHeight-.1,oz:this.z,
          vx,vy,vz,age:0,shooter:"player",
          pickup:!this.creative&&(!infinity||ammo.kind!=="minecraft:arrow")?{id:ammo.kind,components:ammo.comp}:null,
          damage:2+(pwr?0.5*(pwr+1):0),punch,flame:flame>0,
          spectral:ammo.kind==="minecraft:spectral_arrow",
          arrowEffect:ammo.kind==="minecraft:tipped_arrow"?potionSpecFromComp(ammo.comp,this.data):null,
        });
        this.localSound("entity.arrow.shoot",[this.x,this.y,this.z],1,1);
      }
    }else if(this.pull?.id==="minecraft:trident"&&this.pull.ticks>=10&&this.held!==2){
      const p=this.pull,stackComp=p.left?this.equipment[4]?.components:this.components[p.slot];
      const riptide=stackComp?.enchantments?.riptide??0;
      const rYaw=this.yaw*rad,rPitch=this.pitch*rad;
      if(riptide>0&&this.riptideReady()){
        this.wearRanged(p.left,1,stackComp);
        const boost=.75*(1+riptide);
        this.dx+=-Math.sin(rYaw)*Math.cos(rPitch)*boost;
        this.dy+=-Math.sin(rPitch)*boost;
        this.dz+=Math.cos(rYaw)*Math.cos(rPitch)*boost;
        if(this.grounded)this.moveAxis(1,1.1999999);
        this.spinTicks=20;
        this.localSound("item.trident.riptide_"+riptide,[this.x,this.y,this.z],1,1);
      }else if(!riptide){
        const spd=2.5;
        this.wearRanged(p.left,1,stackComp);
        const pickup=this.creative?null:{id:p.id,components:stackComp,damage:p.left?this.equipment[4].damage:this.damage[p.slot]};
        if(!this.creative){
          if(p.left)this.equipment[4]=null;
          else{this.hotbar[p.slot]=null;this.components[p.slot]=null;this.counts[p.slot]=0;this.damage[p.slot]=0;}
        }
        this.localSound("item.trident.throw",[this.x,this.y,this.z],1,1);
        this.animals.arrows.push({
          x:this.x,y:this.y+this.eyeHeight-.1,z:this.z,ox:this.x,oy:this.y+this.eyeHeight-.1,oz:this.z,
          vx:-Math.sin(rYaw)*Math.cos(rPitch)*spd,vy:-Math.sin(rPitch)*spd,vz:Math.cos(rYaw)*Math.cos(rPitch)*spd,
          age:0,shooter:"player",damage:8,trident:true,pickup,tridentEnchants:stackComp?.enchantments,loyalty:stackComp?.enchantments?.loyalty??0,
        });
      }
    }
    this.pull=null;
    this.eating=0;
    this.eatingLeft=false;
    this.creativeChorusUse=null;
    this.held=undefined;
    this.mining=null;
  }
  interact(button) {
    if(this.sleeping||this.pull||this.eating)return;
    if(button===0&&this.attackPlacedEntity())return;
    if (button === 0) this.swingStart = this.time;
    if (!this.creative && button === 0) return;
    const selected = this.hotbar[this.slot];
    const egg=selected?.endsWith("_spawn_egg")||(!selected&&this.equipment[4]?.id?.endsWith("_spawn_egg"));
    const vessel=selected??this.equipment[4]?.id;
    const hit = this.pick(button === 2 && (selected === "minecraft:bucket"||vessel==="minecraft:glass_bottle"||egg||vessel?.endsWith("_boat")||vessel?.endsWith("_raft")));
    const placed=button===2||button===1?this.pickPlaced(hit?.distance):null;
    if(button===1&&placed&&!this.pickAnimal(placed.distance)){
      pickPlacedStack(this,placed.entity);return;
    }
    const cow=button===2&&hasEmptyBucket(this)?this.milkingTarget(selected==="minecraft:bucket"||egg?this.pick():hit):null;
    const mobHit=button===2&&(!cow||placed)?this.pickAnimal(Math.min(hit?.distance??Infinity,placed?.distance??Infinity)):null;
    if(placed&&!mobHit&&usePlaced(this,placed))return;
    if(mobHit&&interactZombieVillagerCure(this,mobHit))return;
    if(mobHit&&(useMobLead(this,mobHit)||!selected&&useMobLead(this,mobHit,true)))return;
    if(mobHit&&!this.woolActionTarget(hit)){
      if(nameTag(this,mobHit)||!selected&&nameTag(this,mobHit,true))return;
      if(captureBucket(this,mobHit,false)||equipMob(this,mobHit,false)||
         captureBucket(this,mobHit,true)||equipMob(this,mobHit,true))return;
      if(spawnZombieEggOffspring(this,mobHit)||!selected&&spawnZombieEggOffspring(this,mobHit,true))return;
      const res=this.animals.interactAnimal(this,mobHit);
      if(res?.openVillager){this.openVillagerRequest=res.openVillager;return;}
      if(res)return;
      if(interactMobItem(this,mobHit,selected||this.equipment[4]?.id,!selected)||selected&&(nameTag(this,mobHit,true)||useMobLead(this,mobHit,true)||spawnZombieEggOffspring(this,mobHit,true)))return;
    }
    if(button===2&&!cow&&!mobHit&&useFenceLead(this,hit))return;
    if(button===2&&!cow&&(useBed(this,hit,solid)||switchControl(this,hit)||this.usePot(hit)||this.useCandle(hit)||this.useDoor(hit)||this.useFenceGate(hit)||this.useTrapdoor(hit)))return;
    const used=button===2&&this.startUse(hit,cow,mobHit);
    if(used===SHEEP_HANDLED||used===DYE_HANDLED||used===COW_MILK_HANDLED||used===ZOMBIE_CURE_HANDLED)return;
    if(used){
      const off=this.pull?.left??this.eatingLeft;
      this.viewState[off?"offHeight":"height"]=0;
      return;
    }
    if (!hit) return;
    if (
      button === 2 &&
      selected === "minecraft:bucket" &&
      liquidBlock(hit.id)
    ) {
      const filled =
        hit.id === water ? "minecraft:water_bucket" : "minecraft:lava_bucket";
      if (!this.creative) {
        if (this.counts[this.slot] === 1) this.hotbar[this.slot] = filled;
        else {
          const slot = this.hotbar.indexOf(null),
            storage = this.storage.indexOf(null);
          if (slot < 0 && storage < 0) return;
          if (slot >= 0) {
            this.hotbar[slot] = filled;
            this.counts[slot] = 1;
          } else this.storage[storage] = { id: filled, n: 1 };
          this.counts[this.slot]--;
        }
      }
      this.setBlock(...hit.cell, air, true);
      this.swingStart = this.time;
      return;
    }
    if (button === 2 && selected === "minecraft:bucket" && hit && !liquidBlock(hit.id) && this.isWaterlogged(...hit.cell)) {
      const k = hit.cell.join(",");
      this.waterlogged.delete(k);
      const st = this.blockStateEdits.get(k);
      if (st?.properties?.includes("waterlogged=true"))
        this.blockStateEdits.set(k, { id: st.id, properties: st.properties.replace("waterlogged=true", "waterlogged=false") });
      scheduleCoralDie(this, ...hit.cell);
      this.patchBlock(...hit.cell);
      if (!this.creative) {
        if (this.counts[this.slot] === 1) this.hotbar[this.slot] = "minecraft:water_bucket";
        else { const s = this.hotbar.indexOf(null); if (s >= 0) { this.hotbar[s] = "minecraft:water_bucket"; this.counts[s] = 1; this.counts[this.slot]--; } }
      }
      this.swingStart = this.time;
      return;
    }
    if (button === 2 && hit?.id === "minecraft:cauldron" && !this.crouching && useExtraBlock(this, hit)) return;
    if (button === 2 && selected === "minecraft:water_bucket" && hit && !this.crouching && canWaterlog(this, ...hit.cell, hit.id) && !this.isWaterlogged(...hit.cell)) {
      if (this.nether) {
        if (!this.creative) this.hotbar[this.slot] = "minecraft:bucket";
        this.swingStart = this.time; return;
      }
      const k = hit.cell.join(",");
      this.waterlogged.add(k);
      const st = this.blockStateEdits.get(k);
      if (st?.properties?.includes("waterlogged=false"))
        this.blockStateEdits.set(k, { id: st.id, properties: st.properties.replace("waterlogged=false", "waterlogged=true") });
      this.coralDieTicks?.delete(k);
      this.patchBlock(...hit.cell);
      if (!this.creative) this.hotbar[this.slot] = "minecraft:bucket";
      this.swingStart = this.time;
      return;
    }
    if (
      button === 2 &&
      (selected === "minecraft:water_bucket" ||
        selected === "minecraft:lava_bucket")
    ) {
      const cell = plants.has(hit.id) ? hit.cell : hit.before;
      if (
        cell[1] < this.source.minY ||
        cell[1] >= this.maxY ||
        solid(this.block(...cell))
      )
        return;
      if(this.nether&&selected==="minecraft:water_bucket"){
        if(!this.creative)this.hotbar[this.slot]="minecraft:bucket";
        this.swingStart=this.time;return;
      }
      this.setBlock(
        ...cell,
        selected === "minecraft:water_bucket" ? water : lava,
        true,
      );
      if (!this.creative) this.hotbar[this.slot] = "minecraft:bucket";
      this.swingStart = this.time;
      return;
    }
    if (button===2&&cow)return;
    if (button === 0&&!this.animalInSight(hit.distance)) this.destroyTarget(hit);
    if (button === 1) {
      if(hit.id===PORTAL)return;
      let slot = this.hotbar.indexOf(hit.id);
      if (slot < 0 && !this.creative) return;
      if (slot < 0) {
        slot = this.slot;
        for (let j = 0; j < 9; j++) {
          const i = (this.slot + j) % 9;
          if (!this.hotbar[i]) {
            slot = i;
            break;
          }
        }
        this.hotbar[slot] = hit.id;
        this.counts[slot] = 1;
        this.damage[slot] = 0;
      }
      this.slot = slot;
    }
    if (button === 2) {
      const left=!this.placeableItem(selected);
      const off=left?this.equipment[4]:null;
      const id=left?off?.id:selected;
      if(isRepeater(hit?.id)&&!this.crouching&&useRepeater(this,hit))return;
      if(isFunctional(hit?.id)&&!this.crouching&&useFunctional(this,hit))return;
      if(isDecor(hit?.id)&&!this.crouching&&useDecor(this,hit))return;
      if(hit&&!this.crouching&&useExtraBlock(this,hit))return;
      if(!this.placeableItem(id))return;
      const kind=shapeKind(this,id);
      const isSlab=!!this.data.slabs[id],face=hit.before[1]-hit.cell[1];
      const half=this.halves.get(hit.cell.join(","));
      const combine=isSlab&&hit.id===id&&(
        half==="bottom"&&(face===1||(!face&&hit.localY>.5))||
        half==="top"&&(face===-1||(!face&&hit.localY<=.5)));
      // SnowLayerBlock replaces the clicked layer for a top snow click, or a single
      // layer under a different block. Side snow clicks keep the adjacent target.
      const hitSnow=hit.id===snow?this.snowLayers(...hit.cell):0;
      const useSnowCell=id===snow?hitSnow>0&&hitSnow<8&&face===1:hitSnow===1;
      const secondaryLitter=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight");
      const useLitterCell=hit.id===leafLitter&&(id!==leafLitter||!secondaryLitter&&this.leafLitterState(...hit.cell).segments<4);
      const [x,y,z]=combine||plants.has(hit.id)&&!this.data.potted?.[hit.id]&&hit.id!==id||useSnowCell||useLitterCell?hit.cell:hit.before;
      if(y<this.source.minY||y>=this.maxY)return;
      const current=this.block(x,y,z),prior=this.halves.get([x,y,z].join(","));
      const targetSnow=current===snow?this.snowLayers(x,y,z):0;
      if(targetSnow&&(id===snow?targetSnow>=8:targetSnow!==1))return;
      const placedSnow=id===snow?targetSnow+1:0;
      if(placedSnow&&this.block(x,y-1,z)===snow&&this.snowLayers(x,y-1,z)<8)return;
      const merge=isSlab&&current===id&&prior&&prior!=="double";
      const atLitter=current===leafLitter;
      let placedLitter=null;
      if(id===leafLitter){
        const below=this.block(x,y-1,z);
        if(below===leafLitter||!fullFace(this,x,y-1,z,below,true))return;
        const old=atLitter?this.leafLitterState(x,y,z):null;
        if(old&&(secondaryLitter||old.segments>=4))return;
        const facing=old?.facing??["north","east","south","west"][Math.floor(this.yaw/90+.5)&3];
        placedLitter={id,properties:"facing="+facing+",segment_amount="+((old?.segments??0)+1)};
      }
      if((solid(current)||control(current)||torches.has(current))&&!merge&&!atLitter)return;
      if(torches.has(id)&&(!solid(this.block(x,y-1,z))||this.span(x,y-1,z)[1]<1))return;
      const type=merge?"double":face<0||(!face&&hit.localY>.5)?"top":"bottom";
      const low=isSlab&&type==="top"?.5:0,high=isSlab&&type==="bottom"?.5:1;
      const gate=gateSupported(this.data,id)?placeGate(this,id,x,y,z,gateFacing(this.yaw)):null;
      let trap=null;
      if(trapdoorSupported(this.data,id)){
        const [dx,dy,dz]=hit.before.map((v,i)=>v-hit.cell[i]);
        const clicked=dy>0?"up":dy<0?"down":dx>0?"east":dx<0?"west":dz>0?"south":"north";
        // Actual co-occupied fluids and redstone need runtime support first.
        if(liquidBlock(current))return;
        trap=placedTrapdoor(id,{playerFacing:gateFacing(this.yaw),face:clicked,localY:hit.localY,replacing:
          x===hit.cell[0]&&y===hit.cell[1]&&z===hit.cell[2]});
      }
      if(plants.has(id)&&!plantSupports(this,id,x,y-1,z,this.block(x,y-1,z)))return;
      if(kind==="candle"&&!this.candleSupport(x,y-1,z,this.block(x,y-1,z)))return;
      if(kind==="carpet"&&this.block(x,y-1,z)===air)return;
      let fixture=placedLitter??(placedSnow?{id,properties:"layers="+placedSnow}:id==="minecraft:barrel"?barrelState(this):null);
      if(id==="minecraft:ladder"){
        fixture=ladderState(this,[x,y,z],hit);
        if(!fixture)return;
      }
      if(control(id)){
        fixture=placeControl(this,id,[x,y,z],hit);
        if(!fixture)return;
      }
      if(kind==="chain")fixture={id,properties:"axis="+(face?"y":hit.before[0]!==hit.cell[0]?"x":"z")};
      if(kind==="lantern"){
        let hanging=face?face<0:this.pitch<0;
        if(!supportsLantern(this,x,y+(hanging?1:-1),z,hanging))hanging=!hanging;
        if(!supportsLantern(this,x,y+(hanging?1:-1),z,hanging))return;
        fixture={id,properties:"hanging="+hanging};
      }
      if(isLightningRod(id)||isCrystal(id)){
        const [dx,dy,dz]=hit.before.map((v,i)=>v-hit.cell[i]);
        const clicked=dy>0?"up":dy<0?"down":dx>0?"east":dx<0?"west":dz>0?"south":"north";
        if(isCrystal(id)&&!fullFace(this,x-dx,y-dy,z-dz,this.block(x-dx,y-dy,z-dz),dy===1))return;
        fixture={id,properties:"facing="+clicked+(isCrystal(id)?",waterlogged=false":",powered=false")};
      }
      if(isAnvil(id))fixture={id,properties:"facing="+["west","north","east","south"][Math.floor(this.yaw/90+.5)&3]};
      const coral=isCoralPlant(id)?placeCoral(this,id,[x,y,z],hit,current===water):null;
      if(isCoralPlant(id)){if(!coral)return;fixture=coral.state;}
      const bed=kind==="bed"?placeBed(this,id,[x,y,z],hit):null;
      if(kind==="bed"&&!bed)return;
      let door=null;
      if(kind==="door"){
        const above=this.block(x,y+1,z);
        if(y+1>=this.maxY||above!==air&&!plants.has(above)||!fullFace(this,x,y-1,z,this.block(x,y-1,z),true))return;
        door=placedDoor(this,id,x,y,z,hit);
      }
      let doublePlant=false;
      if(isNativeDoublePlant(id)){
        const below=this.block(x,y-1,z);
        if(y+1>=this.maxY||this.block(x,y+1,z)!==air||!(id==="minecraft:pitcher_plant"?below==="minecraft:farmland":this.data.vegetation?.includes(below)))return;
        doublePlant=true;
        fixture={id,properties:"half=lower"};
      }
      if(isDecor(id)){
        fixture=placeDecor(this,id,[x,y,z],hit,this.yaw);
        if(!fixture)return;
      }
      if(isFunctional(id))fixture=placeFunctional(this,id,hit);
      if(!fixture&&!bed&&!door&&!coral&&!gate&&!trap&&!kind&&!control(id)&&!isShulker(id)&&!isIndented(id)&&!isLightningRod(id)&&!isAnvil(id)&&!isCrystal(id)&&!isCampfire(id)&&!isRedstoneWire(id)&&!isRepeater(id)&&(ITEM_TO_BLOCK[id]||(!this.data.states?.[id]&&this.data.dimensionStates?.[id]))){
        fixture=placeExtraState(this,ITEM_TO_BLOCK[id]??id,hit);
      }
      if(isRedstoneWire(id)||id==="minecraft:redstone"||isRepeater(id)){
        if(!fullFace(this,x,y-1,z,this.block(x,y-1,z),true))return;
        if(id==="minecraft:redstone")fixture={id:"minecraft:redstone_wire",properties:"east=none,north=none,power=0,south=none,west=none"};
        if(isRepeater(id))fixture={id,properties:"delay=1,facing="+["south","west","north","east"][Math.floor(this.yaw/90+.5)&3]+",locked=false,powered=false"};
      }
      const snowCollisionHeight=(placedSnow-1)/8;
      const shape=placedLitter?[]:placedSnow?(snowCollisionHeight>0?[[0,0,0,1,snowCollisionHeight,1]]:[]):bed?[[0,0,0,1,id==="minecraft:straw_bed"?.25:9/16,1]]:control(id)||isCoralPlant(id)||doublePlant?[]:isCampfire(id)?[[0,0,0,1,7/16,1]]:id==="minecraft:ladder"?doorBox({facing:fixture.properties.slice(7)}):isIndented(id)?[[0,0,0,1,15/16,1]]:isLightningRod(id)?rodBoxes(this,x,y,z,id,fixture):isAnvil(id)?anvilBoxes(this,x,y,z,id,fixture):isCrystal(id)?crystalBoxes(this,x,y,z,id,fixture):fixture&&kind?hangingShape(this,id,x,y,z,fixture).boxes:kind==="candle"?candleAt(this,id,x,y,z).boxes:door?doorBox(door).map(([a,b,c,A,B,C])=>[a,b,c,A,2,C]):kind?connectedShape(this,id,x,y,z).boxes:gate?gateCollision(gate):trap?trapdoorBox(trap):this.data.stairs[id]?this.models.stairShapes.get(
        this.stairProperty(x,y,z,[Math.floor(this.yaw/90+.5)&3,type])):(extraBlockBoxes(fixture?.id??id,fixture?.properties)??[[0,low,0,1,high,1]]);
      if(!torches.has(id)&&!plants.has(id)&&shape.some(([a,b,c,A,B,C])=>this.x+.3>x+a&&this.x-.3<x+A&&this.y+this.bodyHeight>y+b&&
        this.y<y+B&&this.z+.3>z+c&&this.z-.3<z+C))return;
      this.swingStart=this.time;
      const pose=isShulker(id)?makeShulker(id,[x,y,z],hit,left?off.components:this.components[this.slot]):pillar(this.data,id)?{id,properties:"axis="+(face?"y":hit.before[0]!==hit.cell[0]?"x":"z")}:trap;
      this.setBlock(x,y,z,coral?.id??(fixture?.id?fixture.id:id),false,type,Math.floor(this.yaw/90+.5)&3,bed?.lower??door??fixture??pose);
      if(id==="minecraft:decorated_pot"){
        const c=left?off.components:this.components[this.slot];
        this.pots.set([x,y,z].join(),{sides:c?.sides??c?.pot_decorations??[],turn:(Math.floor(this.yaw/90+.5)+2)&3});
        this.patchBlock(x,y,z);
      }
      if(doublePlant)this.setBlock(x,y+1,z,id,true,undefined,undefined,{id,properties:"half=upper"});
      if(bed)this.setBlock(...bed.head,id,true,undefined,undefined,bed.upper);
      if(door)this.setBlock(x,y+1,z,id,true,undefined,undefined,{...door,half:"upper"});
      if(left){
        this.viewState.offHeight=0;
        if(!this.creative&&--off.n===0)this.equipment[4]=null;
        return;
      }
      if(this.creative||this.counts[this.slot]>1)this.viewState.height=0;
      if (!this.creative && --this.counts[this.slot] <= 0){
        this.hotbar[this.slot] = null;
        this.components[this.slot]=null;
      }
    }
  }
  // Clip movement against each occupied box.
  get eyeHeight(){return this.crouched?1.27:1.62;}
  get bodyHeight(){return this.crouched?1.5:1.8;}
  intersectsBlocks(dx,dz,minY,maxY){
    const x=this.x+dx,z=this.z+dz;
    const first=Math.floor(minY),lowest=this.hasGateShapes()&&first>this.source.minY?first-1:first;
    for(let i=Math.floor(x-.3+1e-7);i<x+.3-1e-7;i++)
      for(let j=Math.floor(z-.3+1e-7);j<z+.3-1e-7;j++)
        for(let y=lowest;y<maxY;y++)
          {
            const id=this.block(i,y,j);
            const gate=id.endsWith("_fence_gate")?this.gateBoxes(i,y,j,id):null;
            if(gate===null&&(y<first&&!tallBarrier(id)||!solid(id)&&id!==snow))continue;
            for(const [a,b,c,A,B,C] of gate??this.boxes(i,y,j,id))
              if(y+B>minY&&y+b<maxY&&x+.3>i+a+1e-7&&x-.3<i+A-1e-7&&
                z+.3>j+c+1e-7&&z-.3<j+C-1e-7)return true;
          }
    return false;
  }
  // Player.maybeBackOffFromEdge with the default 0.6-block step height.
  sneakMove(){
    const supported=(x,z,step=.6)=>this.intersectsBlocks(x,z,this.y-step-1e-7,this.y);
    const fall=this.fallDistance??0;
    if(!this.grounded && (fall>=.6||!supported(0,0,.6-fall)))return;
    const reduce=v=>Math.abs(v)<=.05?0:v-Math.sign(v)*.05;
    let x=this.dx,z=this.dz;
    while(x&&!supported(x,0))x=reduce(x);
    while(z&&!supported(0,z))z=reduce(z);
    while(x&&z&&!supported(x,z)){x=reduce(x);z=reduce(z);}
    this.dx=x;this.dz=z;
  }
  moveAxis(axis, delta) {
    if (!delta) return;
    if(axis!==1&&this.riding?.type==="boat"&&clipMountedWaterBoatHoriz(this,axis,delta,solid,tallBarrier))return;
    const pos = [this.x, this.y, this.z],
      lo = [this.x - 0.3, this.y, this.z - 0.3],
      hi = [this.x + 0.3, this.y + this.bodyHeight, this.z + 0.3];
    const min = lo.slice(),
      max = hi.slice();
    if (delta > 0) max[axis] += delta;
    else min[axis] += delta;
    let move = delta;
    const first=Math.floor(min[1]),lowest=this.hasGateShapes()&&first>this.source.minY?first-1:first;
    for (let x = Math.floor(min[0]); x < max[0]; x++)
      for (let y = lowest; y < max[1]; y++)
        for (let z = Math.floor(min[2]); z < max[2]; z++) {
          const id=this.block(x,y,z);
          const gate=id.endsWith("_fence_gate")?this.gateBoxes(x,y,z,id):null;
          if(gate===null&&(y<first&&!tallBarrier(id)||!solid(id)&&id!==snow))continue;
          for(const box of gate??this.boxes(x,y,z,id)){
            if(axis!==0&&(x+box[3]<=lo[0]+1e-7||x+box[0]>=hi[0]-1e-7)||
               axis!==1&&(y+box[4]<=lo[1]+1e-7||y+box[1]>=hi[1]-1e-7)||
               axis!==2&&(z+box[5]<=lo[2]+1e-7||z+box[2]>=hi[2]-1e-7))continue;
            const origin=axis===0?x:axis===1?y:z;
            const n=origin+box[axis],end=origin+box[axis+3];
            if(delta>0&&n>=hi[axis]-1e-7)move=Math.min(move,n-hi[axis]);
            if(delta<0&&end<=lo[axis]+1e-7)move=Math.max(move,end-lo[axis]);
          }
        }
    if (this.noise && axis !== 1) {
      const px = this.x + (axis === 0 ? move : 0);
      const pz = this.z + (axis === 2 ? move : 0);
      if (
        [-0.3, 0.3].some((x) =>
          [-0.3, 0.3].some((z) => !this.noise.hasBlockColumn(px + x, pz + z)),
        )
      )
        move = 0;
    }
    if(axis!==1&&move!==delta&&this.grounded&&!this.flying){
      const dx=axis===0?delta:0,dz=axis===2?delta:0;
      const top=this.y+this.bodyHeight;
      if(!this.intersectsBlocks(0,0,top,top+.5)&&
         !this.intersectsBlocks(dx,dz,this.y+.5,top+.5)&&
         this.intersectsBlocks(dx,dz,this.y,this.y+.5)){
        this.y+=.5;move=delta;
      }
    }
    const name = "xyz"[axis];
    this[name] = pos[axis] + move;
    if (move !== delta) this["d" + name] = 0;
    if (axis === 1) this.grounded = delta < 0 && move !== delta;
  }
  shadeBlock(x,y,z){
    const id=this.block(x,y,z);
    if(!solid(id)||openMasonry(id)||id.endsWith("copper_grate")||id==="minecraft:chest"||id.endsWith("_stairs"))return false;
    if(id.endsWith("_slab"))return this.halves.get(x+","+y+","+z)==="double";
    return !glassBlock(id)&&id!=="minecraft:ice";
  }
  // BlockModelLighter.prepareQuadAmbientOcclusion, full cubes only.
  // BlockModelLighter samples the face plane, then weights the four
  // corners by the actual vertex position for non-cubic quads.
  partialLighting(x,y,z,a,b,c,light,center,shade,inset){
    const samples=[];
    for(const v of [-1,1])for(const u of [-1,1]){
      const ox=a?0:u,oy=b?0:v,oz=c?0:(a?u:v);
      const packed=-this.cornerLight(x,y,z,a,b,c,ox,oy,oz,light,center,shade,inset);
      samples.push([Math.floor(packed)%64,Math.floor(packed/64),packed%1]);
    }
    return (X,Y,Z)=>{
      const u=Math.max(0,Math.min(1,a?Z:X)),v=Math.max(0,Math.min(1,b?Z:Y));
      let sky=0,block=0,ao=0;
      for(let i=0;i<4;i++){
        const w=(i&1?u:1-u)*(i&2?v:1-v);
        sky+=samples[i][0]*w;
        block+=samples[i][1]*w;
        ao+=samples[i][2]*w;
      }
      return -Math.round(sky)-64*Math.round(block)-ao;
    };
  }
  cornerLight(x, y, z, a, b, c, ox, oy, oz, light, center, shade,inset=false) {
    if(!inset){x+=a;y+=b;z+=c;}
    const sx=a?0:Math.sign(ox),sz=a?Math.sign(oz):0;
    const ty=b?0:Math.sign(oy),tz=b?Math.sign(oz):0;
    const side=this.shadeBlock(x+sx,y,z+sz);
    const other=this.shadeBlock(x,y+ty,z+tz);
    const blocked=side&&other;
    const corner=blocked?true:this.shadeBlock(x+sx,y+ty,z+sz+tz);
    const cSky=center&15,cBlk=center>>4,bright=cSky>2||cBlk>2;
    const blendCoord=(px,py,pz)=>{
      const v=light(px,py,pz);
      if(!bright)return v;
      if(!v)return center;
      return (v&15)===0?(v|cSky):v;
    };
    const l = blendCoord(x + sx, y, z + sz);
    const r = blendCoord(x, y + ty, z + tz);
    const d = blocked ? l : blendCoord(x + sx, y + ty, z + sz + tz);
    const sum = cSky + (l & 15) + (r & 15) + (d & 15) + 64 * (cBlk + (l >> 4) + (r >> 4) + (d >> 4));
    return (
      -sum -
      0.5 * shade * (1 - 0.2 * (Number(side) + Number(other) + Number(corner)))
    );
  }
  updateSprites(gl){
    if(this.spriteTick===this.time||!this.sprites.length)return;
    this.spriteTick=this.time;
    const target=gl.TEXTURE_2D_ARRAY;
    let bound=false;
    for(const sprite of this.sprites){
      const {frames,period,sequence,interpolate,layer}=sprite;
      const tick=this.time%period;
      const pos=sequence.findIndex(f=>tick<f.end);
      const {index,end,duration}=sequence[pos];
      const next=sequence[(pos+1)%sequence.length].index;
      const mix=interpolate&&index!==next?1-(end-tick)/duration:0;
      if(sprite.last===index&&!mix&&!sprite.blended)continue;
      sprite.last=index;sprite.blended=!!mix;
      if(!bound){
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
        bound=true;
      }
      const use2=layer>=2048;
      gl.activeTexture(use2?gl.TEXTURE10:gl.TEXTURE0);
      gl.bindTexture(target,use2?this.blockTextures2:this.blockTextures);
      for(let lod=0;lod<5;lod++){
        const size=16>>lod,a=frames[index][lod],b=frames[next][lod];
        const buf=mix?this.spriteBuffer:a;
        if(mix)for(let i=0;i<a.length;i++)
          buf[i]=(i&3)===3?a[i]:a[i]+(b[i]-a[i])*mix;
        if(lod===0){
          // Lower mip levels reuse spriteBuffer. Preserve the exact GUI frame.
          sprite.current??=new Uint8Array(1024);
          sprite.current.set(buf);
          sprite.revision=(sprite.revision??0)+1;
        }
        gl.texSubImage3D(target,lod,0,0,use2?layer-2048:layer,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      }
    }
    if(bound){
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(target,this.blockTextures);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    }
  }
  // LightmapRenderStateExtractor and core/lightmap.fsh. Bake the 256
  // sky/block combinations once per game tick, not once per fragment.
  updateLightmap(gl,sample,rain,thunder=0,endIntensity=0){
    const {filtering,mipmaps,anisotropy}=this.data.video;
    const sampler=filtering+4*mipmaps+32*anisotropy;
    if(this.lastSampler!==sampler){
      this.lastSampler=sampler;
      for(const [u,tex] of [[gl.TEXTURE0,this.blockTextures],[gl.TEXTURE10,this.blockTextures2]]){
        if(!tex)continue;
        gl.activeTexture(u);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,mipmaps);
        if(this.anisotropic)gl.texParameterf(gl.TEXTURE_2D_ARRAY,this.anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
          filtering===2?Math.min(this.maxAnisotropy,2**anisotropy):1);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.uniform.filtering,filtering);
    }
    const gamma=this.data.video.gamma/100;
    const nvEff=this.statusEffects?.["minecraft:night_vision"];
    const conduitEff=this.statusEffects?.["minecraft:conduit_power"];
    const nv=nvEff?.duration>0?(nvEff.duration>200?1:0.7+Math.sin(nvEff.duration*Math.PI*0.2)*0.3):
      (conduitEff?.duration>0&&this.inWater(this.y+this.eyeHeight)?this.waterVision():0);
    const darkEff=this.statusEffects?.["minecraft:darkness"];
    const darknessScale=darkEff?.duration>0?Math.max(0,Math.cos(this.time*Math.PI*0.025)*0.45):0;
    const bossDarken=this.boss?.name==="wither"?1:0;
    const hideFlashes=this.data.video.hideLightningFlashes;
    const flash=!hideFlashes&&(this.skyFlashTime??0)>0?1:0;
    const endBoost=hideFlashes?0:endIntensity/(this.endFight?.dragon?3:1);
    const lightKey=this.time+":"+gamma+":"+nv.toFixed(2)+":"+darknessScale.toFixed(2)+":"+bossDarken+":"+flash+":"+thunder.toFixed(2)+":"+endBoost.toFixed(4);
    if(this.lightKey===lightKey)return;
    this.lightKey=lightKey;
    // Level.updateSkyBrightness uses float arithmetic. The night multiplier
    // 0.26666668 must resolve to level 4 before truncating the darkness.
    const skyLevel=Math.fround(15*Math.fround(sample("sky_light_level")));
    const wetLevel=skyLevel+(4-skyLevel)*.3125*rain;
    const thunderLevel=wetLevel+(2-wetLevel)*.3125*thunder;
    this.skyDarken=Math.trunc(Math.fround(15-Math.fround(thunderLevel)));
    const factor=this.nether||this.end?0:Math.max(flash,sample("sky_light_factor")*(1-.3125*rain)*(1-.3125*thunder)+.24*.3125*rain);
    const day=this.endSkyLightColor?this.endSkyLightColor.map(v=>v*endBoost):
      sample("sky_light_color").slice(0,3).map((v,i)=>
        (v+((i===2?1:122/255)-v)*rain*.3125)*factor);
    const nvColor=[0.6,0.6,0.6];
    const pixels=this.lightPixels,light=[0,0,0];
    for(let sky=0;sky<16;sky++)for(let block=0;block<16;block++){
      const sunlight=sky/(60-3*sky);
      const brightness=block/(60-3*block)*(1.4+this.flicker);
      const mix=.9*(2*block/15-1)**2;
      for(let i=0;i<3;i++){
        const tint=this.blockTint[i]+(1-this.blockTint[i])*mix;
        let c=Math.max(this.ambient[i],nvColor[i]*nv)+day[i]*sunlight+tint*brightness;
        if(bossDarken)c*=i===0?0.7:0.6;
        c-=darknessScale;
        light[i]=Math.max(0,Math.min(1,c));
      }
      const peak=Math.max(...light);
      const scale=peak?1+gamma*((1-(1-peak)**4)/peak-1):1;
      const offset=(sky*16+block)*4;
      for(let i=0;i<3;i++)pixels[offset+i]=Math.round(255*light[i]*scale);
      pixels[offset+3]=255;
    }
    gl.activeTexture(gl.TEXTURE13);
    gl.bindTexture(gl.TEXTURE_2D,this.lightTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.activeTexture(gl.TEXTURE0);
  }
  // Java 26.4 LocalPlayer.getWaterVision: shared by fog and Conduit Power.
  // Call with submerged eyes; surfacing is gated at each rendering call site.
  waterVision(){
    const t=this.submergedTicks, f=Math.fround;
    if(t>=600)return 1;
    const a=f(Math.max(0,Math.min(1,t/100)));
    const b=f(Math.max(0,Math.min(1,(t-100)/500)));
    return f(f(a*f(.6))+f(b*f(.39999998)));
  }
  // WaterFogEnvironment and FogRenderer.
  waterView(brightness=1){
    const vision=this.waterVision();
    const peak=Math.max(...this.waterFog);
    const scale=brightness>0&&this.waterFog.every(v=>v!==0)
      ?brightness*(1-vision)+vision/peak:brightness;
    return {color:this.waterFog.map(v=>v*scale),end:this.waterDistance*Math.max(.25,vision)};
  }
  // SpatialAttributeInterpolator and GaussianSampler from the 26.4 client.
  updateAtmosphere(eye){
    if(!this.noise)return;
    const kernel=[0,1,4,6,4,1,0];
    const axis=p=>{
      const q=p*.25-.5,base=Math.floor(q),t=q-base;
      return Array.from({length:6},(_,i)=>[base+i-2,kernel[i+1]*(1-t)+kernel[i]*t]);
    };
    const xs=axis(eye[0]),ys=axis(eye[1]),zs=axis(eye[2]);
    const weights=new Map(),stride=this.data.dimension.height/4;
    let total=0,unloadedColumns=0;
    for(const [z,wz] of zs)for(const [x,wx] of xs){
      const c=this.noise.chunks.get((x>>2)+","+(z>>2));
      if(!c){unloadedColumns+=wx*wz;continue;}
      const offset=((x&3)*4+(z&3))*stride;
      for(const [y,wy] of ys){
        const index=offset+Math.max(0,Math.min(stride-1,y-meshMin(this)/4));
        const colors=this.atmospheres.get(c.biomeNames[c.climate[index]]);
        if(!colors)continue;
        const w=wx*wy*wz;
        weights.set(colors,(weights.get(colors)??0)+w);
        total+=w;
      }
    }
    // ClientLevel.getUncachedBiome supplies Plains for an unloaded sample.
    // Keep that full Gaussian weight in the underwater fog color.
    const uncached=this.nether||this.end?null:this.atmospheres.get("minecraft:plains");
    const missing=uncached&&unloadedColumns?unloadedColumns*ys.reduce((sum,p)=>sum+p[1],0):0;
    if(!total&&!missing)return;
    const result=Array(10).fill(0);
    if(total){
      for(const [colors,weight] of weights)
        for(let i=0;i<10;i++)result[i]+=colors[i]*weight/total;
      this.waterDistance=result[9];
      for(let i=0;i<3;i++){
        this.sky[i]=result[i];
        this.fog[i]=result[i+3];
      }
    }
    for(let i=0;i<3;i++)this.waterFog[i]=missing
      ?(result[i+6]*total+uncached[i+6]*missing)/(total+missing):result[i+6];
  }
  // AtmosphericFogEnvironment.getBaseColor, after timeline and weather modifiers.
  horizonColor(fog,sky,sunset,angle,forwardX,rain,brightness,thunder=0){
    const chunks=this.fogLimit()/16;
    const sunX=Math.sin(angle)>0?-1:1;
    const glow=chunks>=4?Math.max(0,forwardX*sunX)*sunset[3]:0;
    const blend=1-Math.pow(.25+.75*Math.min(chunks,32)/32,.25);
    return fog.map((v,i)=>{
      const horizon=v+(sunset[i]-v)*glow;
      const darkSky=sky[i]*(1-rain*(i===2?.4:.5))*(1-thunder*.5);
      return brightness*(horizon+(darkSky-horizon)*blend);
    });
  }
  airFogRange(eye,rain,delta){
    if(rain||this.rainFogMultiplier){
      const [x,y,z]=eye.map(Math.floor);
      const chunk=this.noise?.chunks.get((x>>4)+","+(z>>4));
      const stride=this.data.dimension.height/4;
      const iy=Math.max(0,Math.min(stride-1,(y-meshMin(this))>>2));
      const index=(((x>>2)&3)*4+((z>>2)&3))*stride+iy;
      const id=chunk?.biomeNames[chunk.climate[index]]??this.activeBiome;
      const biome=this.data.biomes[id]??this.data.biome;
      const sky=this.packedAt(x,y,z)&15;
      const target=rain*Math.max(0,(sky-8)/7)*(biome.has_precipitation?1:.5);
      this.rainFogMultiplier+=(target-this.rainFogMultiplier)*Math.min(1,delta*.2);
      if(!rain&&this.rainFogMultiplier<1e-6)this.rainFogMultiplier=0;
    }
    return [-160*this.rainFogMultiplier,1024-256*this.rainFogMultiplier];
  }
  fogLimit() {
    return (this.noise ? noiseRadius : this.data.video.distance || range)*16;
  }
  biomeAt(dx,dz){
    const chunk = this.noise.chunks.get((dx >> 4) + "," + (dz >> 4));
    if (!chunk) return null;
    const id =
      chunk.surfaceBiomes?.[(dx & 15) * 16 + (dz & 15)] ?? chunk.biome;
    let colors = this.biomeColors.get(id);
    if (!colors) {
      const biome = this.data.biomes[id];
      if (!biome) return null;
      const fx = biome.effects;
      colors = {
        foliage: fx?.foliage_color
          ? rgb(fx.foliage_color)
          : loadColor(this.images["colormap/foliage"], biome),
        grass: fx?.grass_color
          ? rgb(fx.grass_color)
          : loadColor(this.images["colormap/grass"], biome),
        dryFoliage: dryFoliageColor(this.images["colormap/dry_foliage"],biome),
        water: rgb(fx?.water_color ?? "#3f76e4"),
      };
      this.biomeColors.set(id, colors);
    }
    return colors;
  }
  // One summed-area table per worker. The ten channels are sample count,
  // foliage, grass and water. Missing neighbours contribute no samples.
  biomeWindow(cx,cz,r){
    const size=17+2*r,stride=size*10,width=(2*r+1)*10,height=(2*r+1)*stride;
    const table=this.colorScratch??=new Float64Array(31*31*10);
    table.fill(0,0,stride);
    for(let x=1;x<size;x++){
      const row=x*stride;
      table.fill(0,row,row+10);
      for(let z=1;z<size;z++){
        const c=this.biomeAt(cx*16+x-1-r,cz*16+z-1-r);
        const p=row+z*10;
        for(let k=p;k<p+10;k++)table[k]=table[k-10]+table[k-stride]-table[k-stride-10];
        if(!c)continue;
        table[p]++;
        for(let i=0;i<3;i++){
          table[p+1+i]+=c.foliage[i];
          table[p+4+i]+=c.grass[i];
          table[p+7+i]+=c.water[i];
        }
      }
    }
    const sum=k=>table[k+height+width]-table[k+height]-table[k+width]+table[k];
    return (x,z)=>{
      const p=x*stride+z*10,n=sum(p);
      if(!n)return this.defaultColors;
      const triple=k=>[sum(k)/n,sum(k+1)/n,sum(k+2)/n];
      return {foliage:triple(p+1),grass:triple(p+4),water:triple(p+7)};
    };
  }
  // Java ClientLevel.calculateBlockTint samples the actual Y in a horizontal window.
  // Cache overlapping resolved-biome reads lazily per meshed Y, not for unused slices.
  greenFoliageWindow(cx,cz,radius){
    const width=radius*2+1,size=16+2*radius,count=width*width;
    const originX=cx*16-radius,originZ=cz*16-radius;
    const levels=new Map(),colors=new Map();
    const pack=c=>0x1000000|(Math.round(c[0]*255)<<16)|(Math.round(c[1]*255)<<8)|Math.round(c[2]*255);
    const plains=pack(this.biomeColors.get("minecraft:plains")?.foliage??this.defaultColors.foliage);
    return (x,y,z)=>{
      let plane=levels.get(y);
      if(!plane)levels.set(y,plane=new Uint32Array(size*size));
      let red=0,green=0,blue=0;
      for(let dx=x;dx<x+width;dx++)for(let dz=z;dz<z+width;dz++){
        const i=dx*size+dz;
        let rgb=plane[i];
        if(!rgb){
          const id=this.noise.nativeBiome(originX+dx,y,originZ+dz);
          rgb=colors.get(id);
          if(!rgb){
            const tint=this.biomeColors.get(id)?.foliage;
            colors.set(id,rgb=tint?pack(tint):plains);
          }
          plane[i]=rgb;
        }
        red+=rgb>>16&255;
        green+=rgb>>8&255;
        blue+=rgb&255;
      }
      return [Math.floor(red/count)/255,Math.floor(green/count)/255,Math.floor(blue/count)/255];
    };
  }
  columnColors(x, z) {
    if (!this.noise) return this.defaultColors;
    const foliage = [0, 0, 0],
      grass = [0, 0, 0],
      water = [0, 0, 0];
    let count = 0;
    const radius=this.data.video?.blend??this.blend??2;
    for (let dx = x - radius; dx <= x + radius; dx++)
      for (let dz = z - radius; dz <= z + radius; dz++) {
        const colors=this.biomeAt(dx,dz);
        if(!colors)continue;
        for (let i = 0; i < 3; i++) {
          foliage[i] += colors.foliage[i];
          grass[i] += colors.grass[i];
          water[i] += colors.water[i];
        }
        count++;
      }
    if (!count) return this.defaultColors;
    for (let i = 0; i < 3; i++) {
      foliage[i] /= count;
      grass[i] /= count;
      water[i] /= count;
    }
    return { grass, water, foliage };
  }
  leafLitterColor(x,y,z){
    if(!this.noise)return this.defaultColors.dryFoliage;
    const radius=this.data.video?.blend??this.blend??2,total=[0,0,0];
    const count=(radius*2+1)**2;
    for(let dx=x-radius;dx<=x+radius;dx++)for(let dz=z-radius;dz<=z+radius;dz++){
      const biome=this.noise.nativeBiome(dx,y,dz);
      const color=(biome?this.biomeColors.get(biome):this.biomeAt(dx,dz))?.dryFoliage??this.defaultColors.dryFoliage;
      for(let i=0;i<3;i++)total[i]+=Math.round(color[i]*255);
    }
    // ClientLevel.calculateBlockTint truncates the average of each integer channel.
    return total.map(v=>Math.floor(v/count)/255);
  }
  fluidMesh(out, X, y, Z, id, shades, light, nativeWaterLight=false) {
    const block = (dx, dy, dz) => this.block(X + dx, y + dy, Z + dz);
    const transparent = v=>id===water&&(glassBlock(v)||v==="minecraft:ice");
    const open = v=>v!==id&&(!solid(v)||v.endsWith("_leaves")||transparent(v));
    const above = block(0, 1, 0),
      bottom = open(block(0, -1, 0));
    const color = id === water ? shades.water : [1, 1, 1],
      kind = id === water ? -1 : -2;
    const height = (dx, dz) => {
      const v = block(dx, 0, dz), x = X + dx, z = Z + dz;
      // SlabBlock.getFluidState exposes a full water source, not a solid-only neighbor.
      const slabSource=id===water&&v.endsWith("_slab")&&
        this.halves?.get(x+","+y+","+z)==="bottom"&&this.isWaterlogged(x,y,z);
      return v === id || slabSource
        ? block(dx, 1, dz) === id
          ? 1
          : (slabSource ? 8 : this.amount(x, y, z)) / 9
        : solid(v)
          ? -1
          : 0;
    };
    const corner = (dx, dz) => {
      if (above === id) return 1;
      const a = height(dx, 0),
        b = height(0, dz);
      const diag = a > 0 || b > 0 ? height(dx, dz) : -1;
      if (a === 1 || b === 1 || diag === 1) return 1;
      const self = height(0, 0);
      let n = self >= 0.8 ? 10 : 1,
        sum = n * self;
      for (const h of [a, b, diag])
        if (h >= 0) {
          const weight = h >= 0.8 ? 10 : 1;
          sum += h * weight;
          n += weight;
        }
      return sum / n;
    };
    const top = open(above);
    let angle=null;
    if(top){
      // FlowingFluid.getFlow: use the own fluid levels, not the averaged
      // corner heights. Falling only scales the horizontal direction.
      const sourceHeight=Math.fround(this.amount(X,y,Z)/9),fullHeight=Math.fround(8/9);
      let fx=0,fz=0;
      for(const [a,,c] of [axes.north,axes.east,axes.south,axes.west]){
        const v=block(a,0,c);
        let strain=0;
        if(v===id)strain=Math.fround(sourceHeight-Math.fround(this.amount(X+a,y,Z+c)/9));
        // The current port uses its block-solid classification for the
        // vanilla BLOCKS_FLUID_FLOW test; waterlogged states are not modeled.
        else if(!liquidBlock(v)&&!solid(v)&&block(a,-1,c)===id){
          const belowHeight=Math.fround(this.amount(X+a,y-1,Z+c)/9);
          strain=Math.fround(sourceHeight-Math.fround(belowHeight-fullHeight));
        }
        fx+=a*strain;fz+=c*strain;
      }
      if(Math.hypot(fx,fz)>=1e-5)angle=Math.atan2(fz,fx)-Math.PI/2;
    }
    // FluidRenderer places the top flowing sprite around the center of the
    // UV tile, rotated into the flow direction. Still tops keep the full tile.
    const C=angle===null?0:Math.cos(angle)*.25,S=angle===null?0:Math.sin(angle)*.25;
    const heights = [
      corner(-1, -1),
      corner(1, -1),
      corner(-1, 1),
      corner(1, 1),
    ].map((h) => h - (top ? 0.001 : 0));
    const base = bottom ? 0.001 : 0;
    const indices = [0, 1, 2, 3];
    for (const dir of Object.values(axes)) {
      const [a, b, c] = dir;
      const neighbor=block(a,b,c);
      if (b > 0 ? !top : b < 0 ? !bottom : !open(neighbor)) continue;
      // FluidRenderer uses the overlay sprite against HalfTransparentBlock and leaves.
      const overlay=!b&&id===water&&(transparent(neighbor)||neighbor.endsWith("_leaves"));
      const flowingTop=b>0&&angle!==null;
      const inset=id===water?0.001:0;
      const shade = b > 0 ? 1 : b < 0 ? 0.5 : a ? 0.6 : 0.8;
      let fPacked=255;
      if(id!==lava){
        // Native FluidRenderer samples the owning fluid cell for the top and sides.
        const cellLight=nativeWaterLight&&id===water&&b>=0;
        const lx=cellLight?X:X+a,ly=cellLight?y:y+b,lz=cellLight?Z:Z+c;
        const lp=light(lx,ly,lz,id),up=light(lx,ly+1,lz,id);
        fPacked=Math.max(lp&15,up&15)+16*Math.max(lp>>4,up>>4);
      }
      const level = -uniformLight(fPacked) - 0.5 * shade;
      for (const i of indices) {
        const u = i & 1,
          v = i >> 1;
        const dx = b ? u : 0.5 + a * 0.5 + c * (u - 0.5),
          dz = b ? v : 0.5 + c * 0.5 - a * (u - 0.5);
        const h = b > 0 || (!b && !v) ? heights[dx + 2 * dz] : base;
        out.push(
          X + dx - a*inset,
          y + h,
          Z + dz - c*inset,
          flowingTop ? .5+(2*u-1)*C+(2*v-1)*S : b ? u : u * 0.5,
          flowingTop ? .5+(2*v-1)*C-(2*u-1)*S : b ? v : (1 - h) * 0.5,
          b&&!flowingTop ? kind : overlay ? -5 : kind - 2,
          ...color,
          level,
        );
      }
    }
  }

  mesh(cx, cz, patch=null) {
    const radius=this.data.video?.blend??this.blend??2;
    const colorsAt=this.noise&&!patch&&radius>0?this.biomeWindow(cx,cz,radius):null;
    const nativeColumn=!!this.noise?.chunks.get(cx+","+cz)?.native;
    const greenFoliageAt=nativeColumn?this.greenFoliageWindow(cx,cz,radius):null;
    const gl = patch?null:this.gl,
      chunk = this.noise || patch ? null : this.source.fillFromNoise(),
      sections = new Map();
    const bottom = meshMin(this);
    const changes = this.edits.get(cx + "," + cz);
    const light = patch ? (x,y,z,id)=>{
      const packed=this.packedAt(x,y,z);
      return (packed&15)+16*Math.max(packed>>4,emission.get(id)??0);
    }:lightField(this, cx, cz);
    const values=light.values??new Uint8Array(0);
    const extra = Array.from({ length: 256 }, () => []);
    for (const [key, value] of chunk ? (changes ?? []) : []) {
      const [x, y, z] = key.split(",").map(Number);
      chunk.setBlockState(x, y, z, value);
    }
    const detail = !!this.noise || this.edits.size > 0 || this.void;
    const liquid = [], liquidY=[], chestLayers=new Set();
    // In a pristine flat world each top water cell has identical neighbours.
    // Reuse the actual FluidRenderer quad, translating only its X/Z coordinates.
    const flatWater=!detail&&!patch&&!this.flow.size&&this.source.layers.at(-1)===water&&
      this.source.layers.at(-2)===water;
    let waterQuad;
    const faceOwners=[];
    const opaqueLeaves=!(this.data.video?.cutoutLeaves??this.cutoutLeaves??true);
    if (!patch && this.void)
      for (let x = 0; x < 16; x++)
        for (let z = 0; z < 16; z++) {
          const y = bottom + 3,
            v = this.platform(cx * 16 + x, y, cz * 16 + z);
          if (v && !changes?.has([cx * 16 + x, y, cz * 16 + z].join(",")))
            chunk.setBlockState(x, y, z, v);
        }
    if (!patch && detail)
      for (const [a, , c] of [
        [0, 0, 0],
        axes.north,
        axes.south,
        axes.east,
        axes.west,
      ]) {
        const edits = this.edits.get(cx + a + "," + (cz + c));
        if (!edits) continue;
        for (const k of edits.keys()) {
          const [X, Y, Z] = k.split(",").map(Number);
          for (const [dx, dy, dz] of [[0, 0, 0], ...Object.values(axes)]) {
            const x = X + dx - 16 * cx,
              z = Z + dz - 16 * cz;
            if (x >= 0 && x < 16 && z >= 0 && z < 16)
              extra[x * 16 + z].push(Y + dy);
          }
        }
      }
    for (let x = 0; x < 16; x++)
      for (let z = 0; z < 16; z++) {
        const X = cx * 16 + x,
          Z = cz * 16 + z;
        if(patch&&!patch.has(x*16+z))continue;
        const shades = colorsAt?colorsAt(x,z):this.columnColors(X, Z);
        const surface = patch?[]:this.noise
          ? this.noise.visible(cx, cz, x, z)
          : this.surface;
        const ys = patch?patch.get(x*16+z):new Set([...surface, ...extra[x * 16 + z]]);
        for (const y of ys) {
          const id = chunk ? chunk.getBlockState(x, y, z) : this.block(X, y, Z);
          if (id === air) continue;
          const section = y >> 4;
          let out = sections.get(section);
          if (!out) sections.set(section, (out = []));
          if (id === "minecraft:chest"||isShulker(id)){chestLayers.add(section);continue;}
          if(!patch){
            out.starts??=[];
            out.starts.push(((x*16+z)<<9)+(y-bottom),out.length/40*6);
          }
          if (plants.has(id)) {
            const model = this.data.models["block/" + id.slice(10)];
            const elements =
              this.data.models[model.parent.replace("minecraft:", "")].elements;
            const plant = this.noise?.chunks
              .get(cx + "," + cz)
              ?.plants.get(x * 16 + z);
            const offset=plant?.[1]===y&&plant?.[3]===id?null:nativePlantOffset(X,Z);
            const px = X + 0.5 + (offset?.[0]??plant?.[4] ?? 0),
              py = y + (offset?0:plant?.[5] ?? 0),
              pz = Z + 0.5 + (offset?.[1]??plant?.[6] ?? 0);
            const plantColor = model.parent.endsWith("tinted_cross")
              ? shades.grass
              : [1, 1, 1];
            const lit = -uniformLight(light(X, y, Z)) - 0.5;
            for (const part of elements) {
              const angle = part.rotation.angle * rad,
                scale = part.rotation.rescale ? 1 / Math.cos(angle) : 1;
              const dx = ((part.to[0] - part.from[0]) / 32) * scale,
                dz = ((part.to[2] - part.from[2]) / 32) * scale;
              const ax = dx * Math.cos(angle) + dz * Math.sin(angle),
                az = dz * Math.cos(angle) - dx * Math.sin(angle);
              const partLit = part.light_emission ? -uniformLight(part.light_emission * 16) - 0.5 : lit;
              for (const dir of Object.keys(part.faces)) {
                const texRef = part.faces[dir].texture;
                const texName = texRef?.startsWith("#") ? model.textures[texRef.slice(1)] : model.textures.cross;
                const layer = this.data.textures.indexOf(texName.replace("minecraft:", ""));
                const flip = dir === "south" || dir === "west" ? -1 : 1;
                for (const i of [0, 1, 2, 3]) {
                  const u = i & 1,
                    v = i >> 1,
                    side = (2 * u - 1) * flip;
                  out.push(
                    px + side * ax,
                    py + 1 - v,
                    pz + side * az,
                    u,
                    v,
                    layer,
                    ...plantColor,
                    partLit,
                  );
                }
              }
            }
            continue;
          }
          if (liquidBlock(id)) {
            if(flatWater&&id===water&&y===this.source.getSpawnHeight()-1){
              if(!waterQuad){
                waterQuad=[];
                this.fluidMesh(waterQuad,X,y,Z,id,shades,light);
              }
              const start=liquid.length;
              liquid.push(...waterQuad);
              for(let j=start;j<liquid.length;j+=10){
                liquid[j]+=x;
                liquid[j+2]+=z;
              }
            }else this.fluidMesh(liquid, X, y, Z, id, shades, light, nativeColumn&&id===water);
            while(liquidY.length*40<liquid.length){
              liquidY.push(section);
              faceOwners.push(((x*16+z)<<9)+(y-bottom));
            }
            continue;
          }
          if (!liquidBlock(id) && this.isWaterlogged(X, y, Z)) {
            this.fluidMesh(liquid, X, y, Z, water, shades, light);
            while (liquidY.length * 40 < liquid.length) {
              liquidY.push(section);
              faceOwners.push(((x * 16 + z) << 9) + (y - bottom));
            }
          }
          // Select native-only models from the actual state, without replacing edited cells.
          const icicle=id==="minecraft:icicle",moss=id==="minecraft:moss_carpet",doublePlant=isNativeDoublePlant(id),decor=isDecor(id),azalea=isNativeAzalea(id),caveVine=isNativeCaveVine(id),lichen=id==="minecraft:glow_lichen"||id==="minecraft:vine",crystal=isNativeCrystal(id),dripleaf=isNativeDripleaf(id);
          const gate=id.endsWith("_fence_gate")?gateAt(this,X,y,Z,id):null;
          const trap=id.endsWith("_trapdoor")?trapdoorAt(this,X,y,Z,id):null;
          const axial=orientedCube(this.data,id);
          const kind=shapeKind(this,id);
          const custom=id==="minecraft:ladder"||id==="minecraft:barrel"||isIndented(id)||isLightningRod(id)||isAnvil(id)||isCoralPlant(id)||isCampfire(id)||isRedstoneWire(id)||isRepeater(id)||isFunctional(id)||id.endsWith("_mushroom_block")||id==="minecraft:mushroom_stem"||(!this.data.states?.[id]&&this.data.dimensionStates?.[id]&&!icicle&&!moss&&!azalea&&!caveVine&&!lichen&&!dripleaf&&!crystal&&!doublePlant&&!decor&&!kind&&!gate&&!trap&&!axial&&!isLamp(id)&&id!==PORTAL);
          const dimensionModel=custom||kind||isLamp(id)||axial||id===PORTAL||this.data.dimensionStates?.[id]&&(this.nether||id.endsWith("_mushroom"));
          const board=id.endsWith("_sign"),vessel=id==="minecraft:decorated_pot";
          if(board||vessel||dimensionModel||gate||trap||crystal||doublePlant||((icicle||moss||azalea||caveVine||lichen||dripleaf)&&!changes?.has(X+","+y+","+Z))){
            const state=id==="minecraft:dirt_path"?{id,properties:""}:id==="minecraft:farmland"?this.blockStateEdits.get([X,y,Z].join())??this.noise?.nativeState(X,y,Z)??{id,properties:"moisture=0"}:custom||crystal||doublePlant||decor||isBed(id)||control(id)||isLamp(id)?(this.blockStateEdits.get([X,y,Z].join())??this.noise?.nativeState(X,y,Z)??{id,properties:defaultStateProps(this.data,id)}):kind==="chain"||kind==="lantern"?hangingShape(this,id,X,y,Z):kind==="candle"?candleAt(this,id,X,y,Z):kind==="door"?this.blockStateEdits.get([X,y,Z].join())??this.noise?.nativeState(X,y,Z):
              kind?connectedShape(this,id,X,y,Z):axial?orientedState(this,id,X,y,Z):id===PORTAL?this.blockStateEdits.get([X,y,Z].join()):this.noise?.nativeState(X,y,Z);
            const quads=board?inscribedSign(this,id,state?.properties,[X,y,Z].join()):
              vessel?pottery(this,[X,y,Z].join()):decor?decorQuads(this.data,id,state?.properties):dimensionModel&&state?.id===id?dimensionQuads(this.data,state,X,y,Z):gate?gateQuads(this.data,gate):trap?trapdoorQuads(this.data,trap):state?.id===id?(icicle?nativeIcicleQuads(this.data,state.properties):
              moss?nativeMossCarpetQuads(this.data):azalea?nativeAzaleaQuads(this.data,id):
              caveVine?nativeCaveVineQuads(this.data,id,state.properties):lichen?nativeLichenQuads(this.data,state.properties,id):
              crystal?nativeCrystalQuads(this.data,id,state.properties):
              dripleaf?nativeDripleafQuads(this.data,id,state.properties):nativeDoublePlantQuads(this.data,id,state.properties)):null;
            if(quads){
              const small=id==="minecraft:small_dripleaf";
              const [ox,oz,oy=0]=doublePlant||small?nativePlantOffset(X,Z,small):[0,0];
              const tint=id==="minecraft:leaf_litter"?this.leafLitterColor(X,y,Z):id==="minecraft:vine"?shades.foliage:doublePlant?nativePlantTint(this,X,y-Number(state.properties.split(",").includes("half=upper")),Z,shades.grass):null;
              for(const q of quads){
                const translucentFace=id===PORTAL||id.endsWith("_stained_glass_pane");
                if(translucentFace){
                  out=liquid;liquidY.push(section);faceOwners.push(((x*16+z)<<9)+(y-bottom));
                }
                const [a,b,c]=axes[q.cull]??[0,0,0];
                if(q.cull){
                  const nx=X+a,ny=y+b,nz=Z+c;
                  const edited=this.edits.get((nx>>4)+","+(nz>>4))?.get(nx+","+ny+","+nz);
                  const adjacentState=this.noise?.nativeState(nx,ny,nz);
                  const actual=edited??adjacentState?.id??this.block(nx,ny,nz);
                  const neighborGate=actual.endsWith("_fence_gate")&&gateAt(this,nx,ny,nz,actual);
                  const neighborTrap=actual.endsWith("_trapdoor")&&trapdoorAt(this,nx,ny,nz,actual);
                  const blocksFace=!neighborGate&&!neighborTrap&&(edited===undefined&&adjacentState?adjacentState.solidRender:
                    solid(actual)&&!openMasonry(actual)&&(!isIndented(actual)||isIndented(id)&&!b)&&!actual.endsWith("copper_grate")&&!glassBlock(actual)&&actual!=="minecraft:ice"&&actual!=="minecraft:icicle"&&
                    actual!=="minecraft:moss_carpet"&&
                    actual!=="minecraft:chest"&&!actual.endsWith("_leaves")&&!actual.endsWith("_stairs")&&
                    (!actual.endsWith("_slab")||this.halves.get(nx+","+ny+","+nz)==="double"));
                  // CarpetBlock has a full bottom face and 1/16-high horizontal faces.
                  // SnowLayerBlock's smallest occluding layer is already 2/16 high.
                  const neighborId=actual;
                  const carpet=neighborId==="minecraft:moss_carpet";
                  if(blocksFace||carpet&&(b>0||moss&&b===0)||moss&&b===0&&neighborId===snow)continue;
                }
                const m=axes[q.dir]??[0,1,0];
                const shade=q.shadeUp||!q.shading||m[1]>0 ? 1 : m[1]<0 ? .5 : m[0] ? .6 : .8;
                const partialModel=openMasonry(id)||axial&&!emission.has(id);
                const axis=m[0]?0:m[1]?1:2;
                const inset=partialModel&&!q.verts.every(v=>v[axis]===Number(m[axis]>0));
                const lamp=isLamp(id)&&state.properties.includes("lit=true")?this.data.dimensionStates[id].litLevel:0;
                const sample=(partialModel&&!inset)||isIndented(id)?light(X+m[0],y+m[1],Z+m[2],id):light(X+a,y+b,Z+c,id);
                const packed=id==="minecraft:magma_block"?255:lamp?(sample&15)+16*Math.max(sample>>4,lamp):sample;
                const lit=-uniformLight(packed)-.5*shade;
                const smooth=partialModel&&detail&&(this.data.video?.ao??this.ao??true)
                  ?this.partialLighting(X,y,Z,...m,light,packed,shade,inset):null;
                const [r,g,bColor]=q.color??(q.tinted&&tint?tint:[1,1,1]);
                for(const [px,py,pz,u,v] of q.verts)
                  out.push(X+px+ox,y+py+oy,Z+pz+oz,u,v,q.layer+(translucentFace?3000:0),r,g,bColor,q.glow?-uniformLight(255)-.5:smooth?smooth(px,py,pz):lit);
              }
              continue;
            }
          }
          const half=this.halves.get(X+","+y+","+Z);
          const glass=glassBlock(id);

          if(glass||id==="minecraft:ice")out=liquid;
          const layerTag=glass?3000:opaqueLeaves&&id.endsWith("_leaves")?5500:0;
          let greenFoliage;
          const prop =id===snow?"layers="+this.snowLayers(X,y,Z):id.endsWith("_stairs")?this.stairProperty(X,y,Z):half?"type="+half:
            [
              "minecraft:grass_block",
              "minecraft:podzol",
              "minecraft:mycelium",
            ].includes(id) && this.block(X, y + 1, Z) === snow
              ? "snowy=true"
              : undefined;
          for (const face of this.models.select(
            id,
            X,
            y,
            Z,
            id==="minecraft:furnace"?this.furnaceState(X,y,Z):prop,
          )) {
            const [a, b, c] = rotate(axes[face.dir], face.rotation);
            if (!detail && !b) continue;
            const neighbour = this.block(X + a, y + b, Z + c);
            const adjacent=neighbour.endsWith("_slab")?this.halves.get([X+a,y+b,Z+c].join(",")):null;
            const covers=!adjacent||adjacent==="double"||(
              b?adjacent===(b>0?"bottom":"top"):adjacent===half);
            if (
              face.cullface && covers && !openMasonry(neighbour) && !isIndented(neighbour) && (!neighbour.endsWith("copper_grate")||neighbour===id) && !(neighbour.endsWith("_trapdoor")&&trapdoorAt(this,X+a,y+b,Z+c,neighbour)) && !(neighbour.endsWith("_fence_gate")&&gateAt(this,X+a,y+b,Z+c,neighbour)) && neighbour!=="minecraft:icicle" && !isNativeDoublePlant(neighbour) && !((isNativeAzalea(neighbour)||isNativeCaveVine(neighbour)||neighbour==="minecraft:glow_lichen"||neighbour==="minecraft:vine"||isNativeCrystal(neighbour)||isNativeDripleaf(neighbour))&&this.noise?.nativeState(X+a,y+b,Z+c).id===neighbour) && (neighbour!=="minecraft:moss_carpet"||b>0) && !neighbour.endsWith("_stairs") &&
              ((solid(neighbour) &&
                ((neighbour!=="minecraft:ice"&&!glassBlock(neighbour))||id===neighbour) && neighbour !== "minecraft:chest" &&
                (opaqueLeaves||!neighbour.endsWith("_leaves"))) ||
                (neighbour === snow && id === snow))
            )
              continue;
            if(out===liquid)liquidY.push(section);
            if(out===liquid)faceOwners.push(((x*16+z)<<9)+(y-bottom));
            // An inset face samples the light at its own position.
            const bounds=face.bounds;
            const inset=bounds ? (a?bounds[a>0?3:0]!==Number(a>0):
              b?bounds[b>0?4:1]!==Number(b>0):bounds[c>0?5:2]!==Number(c>0)):
              (b>0&&face.height<1)||(b<0&&face.base>0);
            const packed = id==="minecraft:magma_block"?255:inset||torches.has(id)?light(X,y,Z,id):light(X + a, y + b, Z + c, id);
            const shade = face.shadeUp||b > 0 ? 1 : b < 0 ? 0.5 : a ? 0.6 : 0.8;
            const smooth = !torches.has(id)&& (this.data.video?.ao??this.ao??true) && detail && (bounds||half||face.height===1) && !emission.has(id);
            const partial=smooth&&(bounds||half)?this.partialLighting(X,y,Z,a,b,c,light,packed,shade,inset):null;
            const tint =
              face.tintindex !== 0
                ? [1, 1, 1]
                : id === "minecraft:spruce_leaves"
                  ? rgb("#619961")
                  : id === "minecraft:birch_leaves"
                    ? rgb("#80a755")
                    : id.endsWith("_leaves")
                      ? (greenFoliage ??= greenFoliageAt?greenFoliageAt(x,y,z):shades.foliage)
                      : shades.grass;
            const [u, v, U, V] = face.uv ?? [0, 0, 16, 16];
            for (const i of [0, 1, 2, 3]) {
              const s = i & 1,
                t = i >> 1;
              const [ox, , oz] = b
                ? rotate([s - 0.5, 0, (t - 0.5) * b], face.rotation)
                : [a * 0.5 + c * (s - 0.5), 0, c * 0.5 - a * (s - 0.5)];
              const px=bounds?bounds[0]+(.5+ox)*(bounds[3]-bounds[0]):.5+ox,
                py=face.base+(face.height-face.base)*(b?Number(b>0):1-t),
                pz=bounds?bounds[2]+(.5+oz)*(bounds[5]-bounds[2]):.5+oz;
              out.push(
                X+px,y+py,Z+pz,
                (s ? U : u) / 16,
                (t ? V : v) / 16,
                face.layer+layerTag,
                ...tint,
                partial?partial(px,py,pz):smooth
                  ? this.cornerLight(X,y,Z,a,b,c,ox,.5-t,oz,light,packed,shade)
                  : -uniformLight(packed) - 0.5 * shade,
              );
            }
          }
        }
      }

    const buffer = gl?.createBuffer();
    if(gl)gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const ranges = [], spans=[];
    let count = 0;
    for (const [section, out] of sections) {
      if (!out.length) continue;
      if(out.starts)for(let i=0;i<out.starts.length;i+=2){
        const start=out.starts[i+1],end=out.starts[i+3]??out.length/40*6;
        if(end>start)spans.push(out.starts[i],count+start,end-start);
      }
      ranges.push({
        y: section * 16 + 8,
        start: count,
        count: out.length / 40 * 6,
      });
      count += out.length / 40 * 6;
    }
    const vertices = new Float32Array(count / 6 * 40);
    let offset = 0;
    for (const out of sections.values()) {
      vertices.set(out, offset);
      offset += out.length;
    }
    const owners=new Uint32Array(spans);
    const liquidOwners=Uint32Array.from(faceOwners);
    const translucent=liquid.length?new Float32Array(liquid):null;
    const liquidSections=Int16Array.from(liquidY);
    const links=this.noise&&!patch?sectionLinks(this.noise.chunks.get(cx+","+cz),changes,bottom):null;
    if(!gl)return {vertices,owners,values,count,chestLayers,links,liquidSections,liquidOwners,translucent,liquid:liquid.length/40*6,ranges,x:cx*16+8,z:cz*16+8};
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    return {
      chunk,
      owners,
      values,
      buffer,
      count,
      chestLayers,links,liquidSections,liquidOwners,translucent,liquid: liquid.length / 40 * 6,
      ranges,
      x: cx * 16 + 8,
      z: cz * 16 + 8,
    };
  }
  // Every ray from the eye moves monotonically along each grid axis.
  // Visit sections in increasing Manhattan distance, combining all entries
  // before testing exits. Missing columns and pending edits cannot occlude.
  updateVisibility(eye){
    if(!this.noise)return;
    const cx=Math.floor(eye[0]/16),cz=Math.floor(eye[2]/16);
    const cy=Math.floor((eye[1]-meshMin(this))/16);
    const radius=noiseRadius+2,key=[cx,cy,cz,radius].join();
    if(key===this.visibilityKey)return;
    this.visibilityKey=key;
    if(cy<0||cy>=24){
      for(const m of this.chunks.values())m.seen=0xffffff;
      return;
    }
    const width=radius*2+1,area=width*width,size=area*24;
    let work=this.visibilityWork;
    if(!work||work.enter.length!==size)
      work=this.visibilityWork={enter:new Uint8Array(size),queue:new Int32Array(size),grid:new Array(area)};
    const {enter,queue,grid}=work;
    enter.fill(0);grid.fill(null);
    for(const m of this.chunks.values()){
      const x=(m.x>>4)-cx+radius,z=(m.z>>4)-cz+radius;
      m.seen=0xffffff;
      if(x<0||z<0||x>=width||z>=width)continue;
      grid[x+z*width]=m;m.seen=0;
    }
    let tail=1;
    const start=radius*(width+1)+cy*area;
    queue[0]=start;enter[start]=63;
    function reach(i,mask){
      if(!enter[i])queue[tail++]=i;
      enter[i]|=mask;
    }
    for(let head=0;head<tail;head++){
      const i=queue[head],col=i%area,y=(i/area)|0,x=col%width,z=(col/width)|0;
      const m=grid[col];
      if(m)m.seen|=1<<y;
      let exits=63;
      if(i!==start&&m?.links&&!m.patch){
        exits=0;
        for(let d=0;d<6;d++)if(enter[i]&(1<<d))exits|=m.links[y*6+d];
      }
      if(x<=radius&&x>0&&(exits&1))reach(i-1,2);
      if(x>=radius&&x+1<width&&(exits&2))reach(i+1,1);
      if(z<=radius&&z>0&&(exits&4))reach(i-width,8);
      if(z>=radius&&z+1<width&&(exits&8))reach(i+width,4);
      if(y<=cy&&y>0&&(exits&16))reach(i-area,32);
      if(y>=cy&&y<23&&(exits&32))reach(i+area,16);
    }
  }
  rebuildLighting(){
    for(const key of this.chunks.keys())this.builder.jobs.set(key,key.split(",").map(Number));
    this.builder.pump(this);
  }
  refresh() {
    const cx = Math.floor(this.x / 16),
      cz = Math.floor(this.z / 16);
    if (this.noise) {
      if (this.cx !== cx || this.cz !== cz) {
        this.cx = cx;
        this.cz = cz;
        this.noise.trim(this);
      }
      if(!this.noise.colorsReady){
        for(const [id,biome] of Object.entries(this.data.biomes)){
          const fx=biome.effects;
          this.biomeColors.set(id,{
            foliage:fx?.foliage_color?rgb(fx.foliage_color):loadColor(this.images["colormap/foliage"],biome),
            grass:fx?.grass_color?rgb(fx.grass_color):loadColor(this.images["colormap/grass"],biome),
            dryFoliage: dryFoliageColor(this.images["colormap/dry_foliage"],biome),
            water:rgb(fx?.water_color??"#3f76e4")
          });
        }
        this.noise.colorsReady=true;
      }
      this.noise.stream(this);
      return;
    }
    const range=this.data.video.distance || 6;
    if (this.cx === cx && this.cz === cz && range===this.lastRange) return;
    this.lastRange=range;
    this.cx = cx;
    this.cz = cz;
    // Keep an extra ring around flat worlds. Far columns are built in
    // workers before they enter the render distance, never on a boundary tick.
    const wanted=this.flatWanted=new Set();
    const extent=range+1;
    for (let x = cx - extent; x <= cx + extent; x++)
      for (let z = cz - extent; z <= cz + extent; z++) {
        if (
          Math.hypot(
            Math.max(0, Math.abs(x - cx) - 1),
            Math.max(0, Math.abs(z - cz) - 1),
          ) > extent
        )
          continue;
        const key = x + "," + z;
        wanted.add(key);
        if (!this.chunks.has(key)){
          const distance=Math.hypot(Math.max(0,Math.abs(x-cx)-1),Math.max(0,Math.abs(z-cz)-1));
          if(distance>(this.builder.pool.length?2:range)){
            if(!this.builder.pool.some(w=>w.task?.k===key&&w.task.old===undefined))this.builder.jobs.set(key,[x,z]);
            continue;
          }
          this.builder.jobs.delete(key);
          const mesh=this.mesh(x,z);
          this.markUploaded(mesh);
          this.chunks.set(key,mesh);
        }
      }
    if(this.builder.pool.length)this.builder.pump(this);
    for (const [key, m] of this.chunks)
      if (!wanted.has(key)) {
        this.gl.deleteBuffer(m.buffer);
        this.chunks.delete(key);
      }
  }
  // MouseHandler.turnPlayer and Entity.turn at default sensitivity.
  turn(x, y) {
    const scale = (0.5 * 0.6 + 0.2) ** 3 * 8 * 0.15;
    this.yaw += x * scale;
    this.pitch = Math.max(-90, Math.min(90, this.pitch + y * scale));
  }
  resetHealth() {
    Object.assign(this, {
      health: 20,
      food: 20,
      saturation: 5,
      exhaustion: 0,
      hungerTicks: 0,strongHungerTicks:0,
      statusEffects: {},
      foodTicks: 0,
      airTicks: 300,
      fallDistance: 0,
      hurtTicks: 0,
      pull:null, attackTicks:0, swapTicks:0, attackItem:null,
      eating: 0,
    });
  }
  addStatusEffect(effect){return addPlayerStatusEffect(this,effect);}
  armorValues(){
    let defense=0,toughness=0;
    for(let i=0;i<4;i++){
      const stats=this.data.armorStats[this.equipment[i]?.id];
      if(stats?.[0]===i){defense+=stats[1];toughness+=stats[2]}
    }
    return {defense,toughness};
  }
  // Existing environmental damage has no attacker. Only positioned attacks
  // can be blocked. Fall, drowning, void and starvation bypass armor too.
  hurt(points,source=null) {
    if (this.creative || this.health <= 0 || points <= 0) return false;
    if(this.hurtTicks<=0)this.sleeping=null;
    const use=this.pull;
    if(source?.attacker&&!source.bypassShield&&use?.id==="minecraft:shield"&&use.ticks>=shieldRaiseTicks(this,use)){
      if(shieldSourceInFront(this,source.attacker)){
        if(source.projectile)this[PROJECTILE_SHIELD_BLOCK]=((this[PROJECTILE_SHIELD_BLOCK]??0)+1)>>>0;
        const wearDelta=shieldItemWear(use.left?this.equipment[4]?.components:this.components[use.slot],points);
        if(wearDelta>0){
          const slot=use.slot,off=this.equipment[4];
          const wear=wearDelta+(use.left?off.damage??0:this.damage[slot]??0);
          if(wear>=this.data.stats[use.id][1]){
            if(use.left)this.equipment[4]=null;
            else{this.hotbar[slot]=null;this.counts[slot]=0;this.damage[slot]=0;this.components[slot]=null}
            this.stopUse();
          }else if(use.left)off.damage=wear;
          else this.damage[slot]=wear;
        }
        afterBlockedShieldHit(this,use,source);
        return false;
      }
    }
    if(this.hurtTicks>0)return false;
    if(source?.fire&&this.statusEffects?.["minecraft:fire_resistance"]?.duration>0)return false;
    if(source&&!source.bypassArmor){
      const wear=Math.max(1,Math.floor(points/4));
      const {defense,toughness}=this.armorValues();
      for(let i=0;i<4;i++){
        const stack=this.equipment[i],limit=this.data.stats[stack?.id]?.[1];
        if(!limit||!this.data.armorStats[stack.id])continue;

        if(stack.components?.["minecraft:unbreakable"])continue;
        if(source.fire&&stack.id.startsWith("minecraft:netherite_"))continue;
        const aUnb=stack.components?.enchantments?.unbreaking??0;
        if(Math.random()<1/(aUnb+1)){
          stack.damage=(stack.damage??0)+wear;
          if(stack.damage>=limit)this.equipment[i]=null;
        }
      }
      const absorbed=Math.min(20,Math.max(defense*.2,defense-points/(2+toughness/4)));
      points*=1-absorbed/25;
    }
    points=armorEnchantDefense(this,source,points);
    if(source?.attacker?.species)applyThorns(this,source.attacker);
    const res=this.statusEffects?.["minecraft:resistance"];
    if(res?.duration>0&&!source?.void)points*=Math.max(0,1-0.2*((res.amplifier??0)+1));
    const shield=this.statusEffects?.["minecraft:absorption"];
    if(shield?.points>0&&points>0){
      const absorbed=Math.min(points,shield.points);
      shield.points-=absorbed;
      points-=absorbed;
    }
    const nextHp = this.health - points;
    if (nextHp <= 0 && !source?.void) {
      const mainTotem = this.hotbar[this.slot] === "minecraft:totem_of_undying";
      const offTotem = this.equipment[4]?.id === "minecraft:totem_of_undying";
      if (mainTotem || offTotem) {
        if (mainTotem && --this.counts[this.slot] <= 0) { this.hotbar[this.slot] = null; this.components[this.slot] = null; this.counts[this.slot] = 0; }
        else if (!mainTotem && offTotem && --this.equipment[4].n <= 0) this.equipment[4] = null;
        this.health = 1;
        this.statusEffects = {
          "minecraft:regeneration": { id: "minecraft:regeneration", duration: 900, amplifier: 1 },
          "minecraft:fire_resistance": { id: "minecraft:fire_resistance", duration: 800, amplifier: 0 }
        };
        this.hurtTicks = 10;
        this.localSound("item.totem.use", [this.x, this.y, this.z], 1, 1);
        return true;
      }
    }
    this.health = Math.max(0, nextHp);
    this.hurtTicks = 10;
    return true;
  }
  // LivingEntity.spawnItemParticles and BreakingItemParticle.
  foodParticles(id,count){
    const layer=this.data.textures.indexOf("item/"+id.slice(10));
    if(layer<0)return;
    const pitch=this.pitch*rad,yaw=this.yaw*rad,rand=Math.random;
    const rotate=(x,y,z)=>{
      const forward=z*Math.cos(pitch)+y*Math.sin(pitch);
      return [x*Math.cos(yaw)-forward*Math.sin(yaw),y*Math.cos(pitch)-z*Math.sin(pitch),
        forward*Math.cos(yaw)+x*Math.sin(yaw)];
    };
    for(let i=0;i<count;i++){
      if(!this.allowParticle())continue;
      const vel=rotate((rand()-.5)*.1,rand()*.1+.1,0);
      const pos=rotate((rand()-.5)*.3,-rand()*.6-.3,.6);
      pos[0]+=this.x;pos[1]+=this.y+this.eyeHeight;pos[2]+=this.z;
      const jitter=vel.map(()=>rand()*.8-.4);
      const speed=(rand()+rand()+1)*.006/(Math.hypot(...jitter)||1);
      for(let j=0;j<3;j++)vel[j]+=jitter[j]*speed;
      vel[1]+=.06;
      this.debris.push({food:true,pos,old:pos.slice(),vel,layer,age:0,life:Math.floor(4/(rand()*.9+.1)),
        size:.05+.05*rand(),radius:.1,u:rand()*.75,v:rand()*.75});
    }
  }
  eatChorus(random=Math.random){
    this.chorusUntil=this.time+20;
    this.riding=null;
    const min=this.source.minY,max=this.nether?Math.min(min+127,this.maxY-1):this.maxY-1;
    this.teleportGround??=new Set(this.data.specialTags.teleportGround);
    attempt:for(let i=0;i<16;i++){
      const x=this.x+(random()-.5)*16;
      let y=Math.max(min,Math.min(max,this.y+(random()-.5)*16));
      const z=this.z+(random()-.5)*16;
      while(Math.floor(y)>min&&!this.teleportGround.has(this.block(Math.floor(x),Math.floor(y)-1,Math.floor(z))))y--;
      if(Math.floor(y)<=min||this.intersectsBlocks(x-this.x,z-this.z,y,y+this.bodyHeight))continue;
      for(let u=Math.floor(x-.3);u<x+.3;u++)
        for(let v=Math.floor(z-.3);v<z+.3;v++)
          for(let h=Math.floor(y);h<y+this.bodyHeight;h++)
            if(liquidBlock(this.block(u,h,v))||this.isWaterlogged(u,h,v))continue attempt;
      const from=[this.x,this.y,this.z];
      this.x=x;this.y=y;this.z=z;this.old=[x,y,z];this.fallDistance=0;
      this.localSound("item.chorus_fruit.teleport",[x,y,z],1,1);
      emitChorusTrace(this,from,[x,y,z]);
      return true;
    }
    return false;
  }
  applyFoodEffect(id,roll=Math.random()){
    const effects=this.statusEffects??={};
    const grant=(name,duration,amplifier=0)=>{
      const key="minecraft:"+name,old=effects[key];
      if(old&&(old.amplifier>amplifier||old.amplifier===amplifier&&old.duration>=duration))return;
      const effect=effects[key]={id:key,duration,amplifier};
      if(name==="absorption")effect.points=4*(amplifier+1);
    };
    switch(id.slice(10)){
      case "suspicious_stew":{
        const c=this.eatingLeft?this.equipment[4]?.components:this.components[this.slot];
        for(const e of c?.["minecraft:suspicious_stew_effects"]??c?.suspicious_stew_effects??[])
          grant(e.id.slice(10),e.duration??160);
        break;
      }
      case "chorus_fruit": this.eatChorus();break;
      case "honey_bottle": delete effects["minecraft:poison"];break;
      case "golden_apple": grant("regeneration",100,1);grant("absorption",2400);break;
      case "enchanted_golden_apple":
        grant("regeneration",400,1);grant("resistance",6000);
        grant("fire_resistance",6000);grant("absorption",2400,3);break;
      case "spider_eye": grant("poison",100);break;
      case "poisonous_potato": if(roll<.6)grant("poison",100);break;
      case "pufferfish":
        grant("poison",1200,1);grant("nausea",300);
        this.hungerTicks=Math.max(this.hungerTicks,300);this.strongHungerTicks=300;break;
    }
    const hunger=this.data.hungerFoods[id];
    if(hunger&&roll<hunger[1])this.hungerTicks=Math.max(this.hungerTicks,hunger[0]);
  }
  consumeFood(){
    const main=this.hotbar[this.slot],off=this.equipment[4];
    const left=this.eatingLeft||!main;
    const id=left?off?.id:main,food=this.data.nutrition[id];
    if(this.pull||this.held!==2||!food||(id==="minecraft:chorus_fruit"&&this.chorusUntil>this.time)||(this.food>=20&&!food[4])||!(left?off?.n:this.counts[this.slot])){
      this.eating=0;
      return;
    }
    // A cookable item keeps block-use priority even if the fire is full.
    // Do not start a parallel meal from a held use key; established eating continues.
    if(!this.eating&&this.data.campfireCooking?.[id]&&
       gateAllowsUse(this.keys.has("ShiftLeft")||this.keys.has("ShiftRight"),main,off?.id)&&
       isCampfire(this.pick()?.id))return;
    if(id==="minecraft:golden_apple"&&blocksZombieVillagerAppleFood(this.pickAnimal(this.pick()?.distance),id)){
      this.eating=0;
      return;
    }
    const [amount,saturation,ticks,bowl]=food;
    const honey=id==="minecraft:honey_bottle";
    const remainder=honey?"minecraft:glass_bottle":bowl?"minecraft:bowl":null;
    if(this.eatingItem!==id||this.eatingSlot!==this.slot||this.eatingLeft!==left)this.eating=0;
    this.eatingLeft=left;
    this.eatingItem=id;
    this.eatingSlot=this.slot;
    const remaining=ticks-this.eating;
    if(this.eating>Math.floor(ticks*.21875)&&remaining%4===0)
    {
      if(!honey)this.foodParticles(id,5);
      play(honey?"item.honey_bottle.drink":"entity.generic.eat",Math.random()<.5?.5:1,1+(Math.random()-Math.random())*.2);
    }
    if(++this.eating<ticks)return;
    if(!honey)this.foodParticles(id,16);
    this.applyFoodEffect(id);
    this.food=Math.min(20,this.food+amount);
    this.saturation=Math.min(this.food,this.saturation+saturation);
    if(!this.creative){
      const empty=left?--off.n===0:--this.counts[this.slot]===0;
      if(empty&&left)this.equipment[4]=remainder?{id:remainder,n:1}:null;
      else if(empty){
        this.hotbar[this.slot]=remainder;
        this.counts[this.slot]=remainder?1:0;
        this.components[this.slot]=null;
        this.damage[this.slot]=0;
      }else if(remainder){
        const i=this.hotbar.findIndex((v,j)=>v===remainder&&this.counts[j]<64&&!this.components[j]);
        const stack=this.storage.find(v=>v?.id===remainder&&v.n<64&&!v.components);
        const slot=this.hotbar.indexOf(null),space=this.storage.indexOf(null);
        if(i>=0)this.counts[i]++;
        else if(stack)stack.n++;
        else if(slot>=0){this.hotbar[slot]=remainder;this.counts[slot]=1;this.components[slot]=null;this.damage[slot]=0;}
        else if(space>=0)this.storage[space]={id:remainder,n:1};
        else this.drops.push({id:remainder,x:this.x,y:this.y+1,z:this.z,dx:0,dy:.1,dz:0,age:0,pickupDelay:40,bob:0});
      }
    }
    this.creativeChorusUse=null;
    this.eating=0;
    play("entity.player.burp",.5,.9+.1*Math.random());
  }
  // CampfireBlock.entityInside uses a full unit inside-voxel, not the
  // 7/16 physical surface or a center/ground check. Frost Walker ignores it.
  campfireContactDamage() {
    if(this.equipment[3]?.components?.enchantments?.frost_walker)return 0;
    const eps=1e-5,r=.3-eps,minY=Math.floor(this.y+eps),maxY=this.y+this.bodyHeight-eps;
    let damage=0;
    for(let x=Math.floor(this.x-r);x<this.x+r;x++)
      for(let z=Math.floor(this.z-r);z<this.z+r;z++)
        for(let y=minY;y<maxY;y++){
          const id=this.block(x,y,z);
          if(!isCampfire(id))continue;
          const state=this.blockStateEdits.get(x+","+y+","+z)??this.noise?.nativeState(x,y,z);
          if(/(?:^|,)(?:lit=false|waterlogged=true)(?:,|$)/.test(state?.properties??"")||this.isWaterlogged(x,y,z))continue;
          if(id==="minecraft:soul_campfire")return 2;
          damage=1;
        }
    return damage;
  }
  updateHealth(wet, sprinting, risingBubbleAtEyes = false) {
    if(this.hungerTicks>0){
      this.hungerTicks--;
      if(!this.creative)this.exhaustion+=(this.strongHungerTicks>0 ? .015 : .005);
      if(this.strongHungerTicks>0)this.strongHungerTicks--;
    }
    if (!this.creative && this.hurtTicks) this.hurtTicks--;
    const breath=this.statusEffects?.["minecraft:water_breathing"];
    const turtleAir=breath?.turtleHelmet===true&&breath.duration>0;
    tickPlayerStatusEffects(this);
    if(this.creative){
      const p=this.creativeChorusUse;
      if(p){
        const id=p.left?this.equipment[4]?.id:this.hotbar[this.slot];
        if(this.held===2&&this.eatingLeft===p.left&&(p.left||p.slot===this.slot)&&id==="minecraft:chorus_fruit")this.consumeFood();
        else{this.creativeChorusUse=null;this.eating=0;}
      }
      return;
    }
    const under = this.inWater(this.y + this.eyeHeight);
    const feet = this.block(
      Math.floor(this.x),
      Math.floor(this.y),
      Math.floor(this.z),
    );
    if (under&&!risingBubbleAtEyes&&!turtleAir&&!(this.statusEffects?.["minecraft:water_breathing"]?.duration>0)) {
      if (!respirationAirRoll(this.equipment) && --this.airTicks <= -20) {
        this.airTicks = 0;
        this.hurt(2);
      }
    } else this.airTicks = Math.min(300, this.airTicks + 4);
    if (this.y < this.source.minY - 64) this.hurt(4,{void:true,bypassArmor:true});
    if (feet === lava) this.hurt(4,{bypassShield:true,fire:true});
    const campfire=this.hurtTicks>0?0:this.campfireContactDamage();
    if(campfire){
      const before=this.health;
      // This damage type doesn't light the player on fire or bypass armor.
      if(this.hurt(campfire,{fire:true,bypassShield:true})&&this.health<before)this.exhaustion+=.1;
    }
    const slowFall=this.statusEffects?.["minecraft:slow_falling"]?.duration>0;
    const landingBlock=this.grounded?this.block(Math.floor(this.x),Math.floor(this.y-.2),Math.floor(this.z)):air;
    if(this.windLaunchY!=null){
      this.fallDistance=Math.max(0,this.windLaunchY-this.y);
      if(this.grounded||wet||this.y<this.windLaunchY)delete this.windLaunchY;
    }
    if (wet || feet === water || feet === lava || slowFall || this.gliding || landingBlock === "minecraft:slime_block") this.fallDistance = 0;
    else if (this.grounded) {
      const power=Math.floor(this.fallDistance+1e-6-3);
      if(power>0)this.groundParticles(power);
      const landing=landingBlock;
      const bed=isBed(landing)&&landing!=="minecraft:straw_bed";
      this.hurt(Math.ceil((this.fallDistance-3)*(landing==="minecraft:hay_block"||landing==="minecraft:honey_block"?.2:bed?.5:1)),{bypassArmor:true,fall:true});
      farmlandTrample(this,landing,Math.floor(this.x),Math.floor(this.y-.2),Math.floor(this.z));
      this.fallDistance = 0;
    } else this.fallDistance += Math.max(0, this.old[1] - this.y);
    if (!this.health) return;
    this.consumeFood();
    const dist = Math.hypot(this.x - this.old[0], this.z - this.old[2]);
    this.exhaustion +=
      dist * (wet ? 0.01 : sprinting && this.grounded ? 0.1 : 0);
    if (this.exhaustion > 4) {
      this.exhaustion -= 4;
      if (this.saturation > 0)
        this.saturation = Math.max(0, this.saturation - 1);
      else if (this.difficulty !== 0) this.food = Math.max(0, this.food - 1);
    }
    if (this.difficulty === 0) {
      if (this.time % 20 === 0) this.health = Math.min(20, this.health + 1);
      if (this.time % 10 === 0) this.food = Math.min(20, this.food + 1);
    }
    if (this.food >= 18 && this.health < 20) {
      const fast = this.food === 20 && this.saturation > 0;
      if (++this.foodTicks >= (fast ? 10 : 80)) {
        const spent = fast ? Math.min(this.saturation, 6) : 6;
        this.health = Math.min(20, this.health + spent / 6);
        this.exhaustion += spent;
        this.foodTicks = 0;
      }
    } else if (!this.food) {
      if (++this.foodTicks >= 80) {
        if (this.health > [20, 10, 1, 0][this.difficulty]) this.hurt(1);
        this.foodTicks = 0;
      }
    } else this.foodTicks = 0;
  }
  respawn() {
    this.playerShieldCooldowns=null;
    this.swingStart = -10;
    this.crouched=false;
    this.cameraHeight=this.lastCameraHeight=1.62;
    this.viewState={bob:0,lastBob:0,walk:0,step:0,fov:1,lastFov:1,
      pitch:0,yaw:0,lastPitch:0,lastYaw:0,item:null,height:0,lastHeight:0,offItem:null,offHeight:0,lastOffHeight:0};
    this.resetHealth();
    let anchorPos=null;
    if(this.nether&&this.anchorSpawn){
      const ak=this.anchorSpawn.join(","),ast=this.blockStateEdits.get(ak);
      const ch=Number(ast?.properties?.match(/charges=(\d+)/)?.[1]??0);
      if(this.block(...this.anchorSpawn)==="minecraft:respawn_anchor"&&ch>0){
        this.blockStateEdits.set(ak,{id:"minecraft:respawn_anchor",properties:"charges="+(ch-1)});
        this.patchBlock(...this.anchorSpawn);
        anchorPos=[this.anchorSpawn[0]+.5,this.anchorSpawn[1]+1,this.anchorSpawn[2]+.5];
      }
    }
    [this.x, this.y, this.z] = anchorPos??bedExit(this,this.bedSpawn)??this.spawn;
    this.dx = this.dy = this.dz = this.pitch = this.yaw = 0;
    this.xp=0;
    this.level=0;
    this.old = [this.x, this.y, this.z];
    this.grounded = false;
    this.last = 0;
    this.elapsed = 0;
    this.refresh();
  }

  // LivingEntity.travelInAir for full cubes with standard friction.
  tick() {
    this.flicker=.9*(this.flicker+(Math.random()-Math.random())*Math.random()*Math.random()*.1);
    this.old = [this.x, this.y, this.z];
    if (this.noise && !this.noise.hasBlockColumn(this.x, this.z)) {
      this.refresh();
      return;
    }
    const k = this.keys,
      forward = k.has("KeyW") - k.has("KeyS"),
      left = k.has("KeyA") - k.has("KeyD");
    this.time++;
    tickShieldCooldowns(this);
    tickFlatInhabited(this);
    tickCampfireSmoke(this,solid);
    this.endFlash?.tick(this.time,direction=>{
      const angle=this.yaw*rad;
      const pan=-direction[0]*Math.cos(angle)-direction[2]*Math.sin(angle);
      play("weather.end_flash",1,1,pan);
    });
    if(this.dispenseTicks.size)tickDispensers(this);
    if(this.jukeboxes.size)tickDiscs(this);
    if(this.placedEntities.length)tickPlaced(this,solid);
    if(tickBed(this)){
      this.tickFluids();this.tickGravity();this.tickFurnaces();tickCampfireCooking(this);this.tickContainers();tickControls(this);tickCopper(this);tickFarmland(this);tickCorals(this);tickGrowables(this);
      this.animals.tick(this,solid);
      tickDetectorRails(this);
      return;
    }
    // Native baseTick samples the eye block before travel.
    const risingBubbleAtEyes=playerEyesInRisingBubble(this);
    const refreshTurtleHelmet=this.equipment[0]?.id==="minecraft:turtle_helmet"&&!this.inWater(this.y+this.eyeHeight);
    const active=this.hotbar[this.slot];
    if(active==="minecraft:filled_map")updateMap(this,this.components[this.slot]);
    if(this.equipment[4]?.id==="minecraft:filled_map")updateMap(this,this.equipment[4].components);
    this.attackTicks=active===this.attackItem?this.attackTicks+1:0;
    this.swapTicks=active===this.attackItem?this.swapTicks+1:0;
    this.attackItem=active;
    if(this.pull){
      const p=this.pull;
      if(this.held!==2||p.slot!==this.slot||(p.left?this.equipment[4]?.id:active)!==p.id)this.stopUse();
      else if(p.id==="minecraft:brush"){
        const hit=this.pick();
        if(!hit||this.animalInSight(hit.distance)||++p.ticks>=this.data.brush.duration)this.stopUse();
        else if(p.ticks%this.data.brush.period===5)this.brushStroke(hit,p.left);
      }else if(isBundle(p.id)){
        if(p.ticks===0||p.ticks>10&&p.ticks%2===0)dropBundle(this,p);
        if(++p.ticks>=200)this.stopUse();
      }else if(p.id==="minecraft:goat_horn"){
        if(++p.ticks>=p.duration)this.stopUse();
      }else if(p.id==="minecraft:ominous_bottle"){
        if(++p.ticks%4===0)play("entity.generic.drink",.5,1);
        if(p.ticks>=32){
          const off=this.equipment[4],c=p.left?off.components:this.components[p.slot];
          const id="minecraft:bad_omen",amplifier=Math.min(4,Math.max(0,c?.ominous_bottle_amplifier|0));
          if(!(this.statusEffects[id]?.amplifier>amplifier))this.statusEffects[id]={id,duration:120000,amplifier};
          if(!this.creative){
            if(p.left){if(--off.n<=0)this.equipment[4]=null;}
            else if(--this.counts[p.slot]<=0){this.hotbar[p.slot]=null;this.components[p.slot]=null;}
          }
          play("item.ominous_bottle.dispose",1,1);
          this.stopUse();
        }
      }else if(p.id==="minecraft:crossbow"){
        p.ticks++;
        const quick=(25-p.chargeTime)/5;
        if(p.ticks===Math.ceil(.2*p.chargeTime))this.localSound("item.crossbow."+(quick?"quick_charge_"+quick:"loading_start"),[this.x,this.y,this.z],.5,1);
        if(!quick&&p.ticks===13)this.localSound("item.crossbow.loading_middle",[this.x,this.y,this.z],.5,1);
        // Java onUseTick observes elapsed time before increment. The first held
        // tick above p.chargeTime latches; release at the boundary also latches.
        if(p.ticks>p.chargeTime)this.loadCrossbow(p);
      }else if(p.id!==MILK&&p.id!=="minecraft:potion")p.ticks++;
    }
    const weather = this.weather;
    tickWeather(this);
    const controlledCart=mountedControlledMinecart(this);
    const sneaking=k.has("ShiftLeft")||k.has("ShiftRight");
    this.crouched=(!this.flying&&sneaking&&!this.inWater(this.y+.001))||
      this.intersectsBlocks(0,0,this.y+1.5,this.y+1.8);
    this.lastCameraHeight=this.cameraHeight;
    this.cameraHeight+=(this.eyeHeight-this.cameraHeight)*.5;
    // Hud.updateVignetteBrightness, once per player tick.
    const eyeLight=this.packedAt(Math.floor(this.x),Math.floor(this.y+this.eyeHeight),Math.floor(this.z));
    const raw=Math.max(eyeLight>>4,(eyeLight&15)-(this.skyDarken??0))/15;
    this.vignetteBrightness??=1;
    this.vignetteBrightness+=(1-raw/(4-3*raw)-this.vignetteBrightness)*.01;
    if (k.has("ControlLeft") && forward > 0) this.sprintActive = true;
    if (controlledCart || forward <= 0 || this.crouched || this.eating || this.pull || (!this.creative && this.food <= 6)) this.sprintActive = false;
    const sprinting =
      !controlledCart && !this.crouched && !this.eating && !this.pull && forward > 0 && (k.has("ControlLeft") || !!this.sprintActive) && (this.creative || this.food > 6);
    this.sprinting = sprinting;
    const bubblePlayerWasRiding=!!this.riding;
    const wet = !this.flying && this.inWater(this.y + 0.001);
    const landBoatGrip=mountedDryBoatFriction(this,solid,sneaking);
    this.tickDebris();
    if(sprinting&&!wet&&!liquidBlock(this.block(Math.floor(this.x),Math.floor(this.y),Math.floor(this.z))))
      this.groundParticles();
    this.submergedTicks = this.inWater(this.y + this.eyeHeight)
      ? Math.min(600, this.submergedTicks + 1)
      : Math.max(0, this.submergedTicks - 10);
    const ground=this.grounded?this.block(Math.floor(this.x),Math.floor(this.y-.5),Math.floor(this.z)):air;
    const soulBonus=bootStep(this,ground);
    // Compose the straight and turning calls for a simultaneous stroke.
    const {mountedStillBoatPaddle,mountedStillBoatSteer}=combinedCalmBoatDrive;
    const sneakScale=Math.min(1,.3+.15*(this.equipment[2]?.components?.enchantments?.swift_sneak??0));
    const friction=ground==="minecraft:blue_ice"?.989:
      ground==="minecraft:ice"||ground==="minecraft:frosted_ice"||ground==="minecraft:packed_ice"?.98:.6;
    const ds=wet?Math.min(3,this.equipment?.[3]?.components?.enchantments?.depth_strider??0)/3:0;
    const f =
      (wet
        ? 0.02 + ds * (0.1 - 0.02)
        : this.flying
          ? k.has("ControlLeft")
            ? 0.1
            : 0.05
          : this.grounded
            ? (.1+soulBonus)*(sprinting?1.3:1)
            : sprinting
              ? 0.026
              : 0.02) * Math.min(0.98, 1 / Math.hypot(left, forward))*(this.crouched ? sneakScale : 1)*(this.eating||this.pull ? .2 : 1);
    const surfaceBoatDy=mountedSurfaceBoatVelocity(this,sneaking);
    const drag = wet ? 0.8 : 0.91 * (this.grounded ? friction : 1),
      angle = this.yaw * rad;
    const stillBoatPaddle=mountedStillBoatPaddle(this,k,surfaceBoatDy!==null&&!landBoatGrip);
    const stillBoatSteer=mountedStillBoatSteer(this,k,surfaceBoatDy!==null&&!landBoatGrip,stillBoatPaddle);
    const passiveBoatCurrent=mountedPassiveCurrentBoat(this,k,surfaceBoatDy!==null&&!landBoatGrip,stillBoatPaddle||stillBoatSteer);
    const accel=this.grounded&&!wet&&!this.flying?f*(.216/(friction**3))*slownessGroundScale(this):f;
    if(!landBoatGrip&&!controlledCart){
      this.dx += accel * (left * Math.cos(angle) - forward * Math.sin(angle));
      this.dz += accel * (forward * Math.cos(angle) + left * Math.sin(angle));
    }
    if (this.jumpTime > 0) this.jumpTime--;
    if(controlledCart)this.dx=this.dy=this.dz=0;
    else if (this.flying)
      this.dy +=
        (Number(k.has("Space")) -
          Number(k.has("ShiftLeft") || k.has("ShiftRight"))) *
        0.05 *
        3;
    else if (wet)
      this.dy += (Number(k.has("Space")) - Number(k.has("ShiftLeft"))) * 0.04;
    else if (!landBoatGrip && k.has("Space") && this.grounded) {
      const jb=this.statusEffects?.["minecraft:jump_boost"];
      this.dy = 0.42 + (jb?.duration>0 ? 0.1*((jb.amplifier??0)+1) : 0);
      if (sprinting) {
        this.dx -= Math.sin(angle) * 0.2;
        this.dz += Math.cos(angle) * 0.2;
      }
      if (!this.creative) this.exhaustion += sprinting ? 0.2 : 0.05;
    } else if (k.has("Space") && !this.grounded && !wet && this.equipment[1]?.id==="minecraft:elytra") {
      this.gliding = true;
    }
    if (this.grounded || wet || this.flying || this.equipment[1]?.id!=="minecraft:elytra") this.gliding = false;
    if (this.gliding) {
      const rYaw = this.yaw * rad;
      this.dx -= Math.sin(rYaw) * 0.03;
      this.dz += Math.cos(rYaw) * 0.03;
      this.dy = Math.max(this.dy, -0.15);
    } else if (this.statusEffects?.["minecraft:slow_falling"]?.duration > 0 && this.dy < 0) {
      this.dy = Math.max(this.dy, -0.08);
    }
    if(this.spinTicks>0){
      this.spinTicks--;
      const m=this.animals.active.find(m=>Math.abs(m.x-this.x)<.3+m.w/2&&Math.abs(m.z-this.z)<.3+m.w/2&&m.y<this.y+this.bodyHeight&&m.y+m.h>this.y);
      if(m){
        const stats=this.data.mobs.types[m.species];
        m.health=Math.max(0,(m.health??stats.max_health)-8);m.hurtTicks=10;
        this.finishMobHit(m,stats);this.spinTicks=0;
        this.dx*=-.2;this.dy*=-.2;this.dz*=-.2;
      }
    }
    tickEyes(this);
    this.tickRockets();
    if(sneaking&&!this.flying&&!wet&&this.dy<=0)this.sneakMove();
    const climbing=()=>!this.flying&&this.block(Math.floor(this.x),Math.floor(this.y),Math.floor(this.z))==="minecraft:ladder";
    if(climbing()){
      this.fallDistance=0;
      this.dx=Math.max(-.15,Math.min(.15,this.dx));this.dz=Math.max(-.15,Math.min(.15,this.dz));
      this.dy=Math.max(sneaking?0:-.15,this.dy);
    }
    if(passiveBoatCurrent){this.dx=passiveBoatCurrent.dx;this.dz=passiveBoatCurrent.dz;}
    if(stillBoatSteer){
      this.yaw=stillBoatSteer.yaw;
      if(!stillBoatPaddle){this.dx=stillBoatSteer.dx;this.dz=stillBoatSteer.dz;}
    }
    if(stillBoatPaddle){this.dx=stillBoatPaddle.dx;this.dz=stillBoatPaddle.dz;}
    if(surfaceBoatDy!==null)this.dy=surfaceBoatDy;
    const beforeX=this.dx,beforeZ=this.dz;
    const vertical = this.dy,wasInWater=this.inWater(this.y+.001);
    if(controlledCart){this.grounded=false;this.fallDistance=0;}
    else if(landBoatGrip)driveBoatOnLand(this,landBoatGrip,k);
    else{
      this.moveAxis(1, this.dy);
      for (const i of Math.abs(this.dx) < Math.abs(this.dz) ? [2, 0] : [0, 2])
        this.moveAxis(i, i === 0 ? this.dx : this.dz);
    }
    const clippedSurfaceBoatDy=surfaceBoatDy===null?null:this.dy;
    if(climbing()&&(k.has("Space")||beforeX!==this.dx||beforeZ!==this.dz))this.dy=.2;
    if(!wasInWater&&this.inWater(this.y+.001)){
      const x=Math.floor(this.x),z=Math.floor(this.z);
      let h=Math.floor(this.y+.001);
      while(h<this.maxY-1&&this.block(x,h+1,z)===water)h++;
      this.splash(h+this.amount(x,h,z)/9,vertical);
    }
    const step=Math.hypot(this.x-this.old[0],this.z-this.old[2])*0.6;
    this.moveDist+=step;
    this.viewState.step=step;
    this.viewState.walk+=step;
    if (this.grounded && this.moveDist > this.nextStep) {
      this.nextStep = Math.floor(this.moveDist) + 1;
      blockSound(
        this.block(
          Math.floor(this.x),
          Math.floor(this.y - 0.2),
          Math.floor(this.z),
        ),
        "step",
      );
    }
    if(this.bobber)tickHook(this,solid);
    if (this.riding) {
      if (sneaking) {
        const boatShoreExit=this.riding.type==="boat"?this.riding:null;
        if(this.riding.type==="cushion")this.localSound("entity.cushion.get_up",[this.x,this.y,this.z],1,1);
        if(!controlledCart||this.inWater(controlledCart.y+.2,controlledCart.x,controlledCart.z)||
           !ejectPlainMinecart(this,controlledCart,solid))this.riding=null;
        if(boatShoreExit)tryDismountBoatToShore(this,boatShoreExit,solid,tallBarrier);
      }else if(this.riding.type==="cushion"){
        this.x=this.riding.x;this.y=this.riding.y+.25;this.z=this.riding.z;
        this.dx=this.dy=this.dz=0;this.fallDistance=0;
      }
      else if (this.riding.type === "boat" && !stillBoatPaddle) {
        if(!landBoatGrip){
          const boost = this.inWater(this.y + .05) ? 0.25 : 0.05;
          this.dx += (forward * -Math.sin(angle)) * boost;
          this.dz += (forward * Math.cos(angle)) * boost;
          this.dy = this.inWater(this.y + .1) ? Math.max(0, this.dy) : this.dy;
        }
      } else if (!controlledCart&&this.riding.type === "minecart") {
        const rx = Math.floor(this.x), ry = Math.floor(this.y), rz = Math.floor(this.z), rid = this.block(rx, ry, rz);
        if (isRail(rid)) {
          const boost = rid === "minecraft:powered_rail" && this.blockStateEdits.get(rx+","+ry+","+rz)?.properties?.includes("powered=true") ? 0.35 : 0.12;
          this.dx += (forward * -Math.sin(angle)) * boost;
          this.dz += (forward * Math.cos(angle)) * boost;
        }
      } else if (this.riding.type === "mob") {
        const mob = this.animals.all.get(this.riding.spawnId);
        if (!mob) { this.riding = null; }
        else {
          const boost = 0.18*steeringFactor(this,mob);
          const guided=mob.species==="pig"||mob.species==="strider";
          const rideForward=guided?1:forward,rideLeft=guided?0:left;
          mob.x += (rideForward * -Math.sin(angle) + rideLeft * Math.cos(angle)) * boost;
          mob.z += (rideForward * Math.cos(angle) + rideLeft * Math.sin(angle)) * boost;
          this.x = mob.x; this.y = mob.y + 0.6; this.z = mob.z;
          this.dx = 0; this.dy = 0; this.dz = 0;
        }
      }
    }
    if(this.grounded&&vertical<0&&!sneaking){
      const on=this.block(Math.floor(this.x),Math.floor(this.y-.2),Math.floor(this.z));
      if(on==="minecraft:slime_block")this.dy=-vertical;
      else if(isBed(on)&&on!=="minecraft:straw_bed")this.dy=-vertical*.75;
    }
    this.flicker=(this.flicker+(Math.random()-Math.random())*Math.random()*Math.random()*.1)*.9;
    if(!landBoatGrip&&this.grounded&&ground==="minecraft:soul_sand"&&!soulBonus){this.dx*=.4;this.dz*=.4;}
    if(this.grounded&&ground==="minecraft:magma_block"&&!sneaking&&!this.equipment[3]?.components?.enchantments?.frost_walker)
      this.hurt(1,{fire:true,bypassShield:true});
    tickFrost(this);
    this.updateHealth(wet, sprinting, risingBubbleAtEyes);
    if(refreshTurtleHelmet&&this.health>0&&this.equipment[0]?.id==="minecraft:turtle_helmet"){
      // Player grants Water Breathing after effects count down, using pre-travel eye fluid.
      const id="minecraft:water_breathing", effect=this.statusEffects[id];
      if(!effect||effect.duration<200&&!(effect.amplifier>0))
        this.statusEffects[id]={id,duration:200,amplifier:0,turtleHelmet:true};
    }
    this.tickFluids();
    emitBubbleColumnVisuals(this);
    this.animals.tick(this, solid);
    if(this.end)tickFight(this,solid);
    tickControls(this);
    if(this.pull&&this.data.spears?.[this.pull.id])useSpear(this,this.pull);
    tickCopper(this);
    tickFarmland(this);
    tickCorals(this);
    tickGrowables(this);
    this.tickFurnaces();
    tickCampfireCooking(this);
    this.tickContainers();
    this.animateLava();
    for(const [key,state] of this.blockStateEdits){
      if(shapeKind(this,state.id)!=="candle"||!state.properties.includes("lit=true"))continue;
      const pos=key.split(",").map(Number);
      if(Math.abs(pos[0]-this.x)>16||Math.abs(pos[1]-this.y)>16||Math.abs(pos[2]-this.z)>16)continue;
      candleParticles(this,pos,candleAt(this,state.id,...pos).count);
    }
    if(this.frames?.length)animatePortals(this);
    if(weather.level>0)this.rainImpacts(weather.level);
    this.tickGravity();

    tickVehicles(this,isRail,solid);
    tickDetectorRails(this);
    tickVaults(this);
    this.tickDrops();
    if (this.held === 0 && !this.creative) {
      if (--this.delay <= 0) this.mine();
    } else if (this.held !== undefined && --this.delay <= 0) {
      this.interact(this.held);
      this.delay = this.held === 0 ? 6 : 4;
    }
    if(this.pull?.id===MILK)tickMilk(this,this.pull);
    else if(this.pull?.id==="minecraft:potion"){
      const p=this.pull,cur=p.left?this.equipment[4]?.id:this.hotbar[p.slot];
      if(this.health<=0||this.held!==2||this.slot!==p.slot||cur!=="minecraft:potion")this.stopUse();
      else{
        const duration=32,remaining=duration-p.ticks;
        if(remaining>0&&p.ticks>Math.floor(duration*.21875)&&remaining%4===0)this.potionDrinkSound(true);
        if(++p.ticks>=duration){
          const comp=p.left?this.equipment[4]?.components:this.components[p.slot];
          applyDrink(this,comp);
          if(!this.creative){
            if(p.left)this.equipment[4]={id:"minecraft:glass_bottle",n:1,damage:0,components:null};
            else{this.hotbar[p.slot]="minecraft:glass_bottle";this.counts[p.slot]=1;this.components[p.slot]=null;this.damage[p.slot]=0;}
          }
          this.potionDrinkSound();
          this.stopUse();
        }
      }
    }
    if (this.grounded) this.flying = false;
    const bubblePlayerPostMoveDy=bubblePlayerWasRiding?null:this.dy;
    const currentCarry=passiveBoatCurrent&&[this.dx,this.dz];
    const steerCarry=stillBoatSteer&&!stillBoatPaddle&&[this.dx,this.dz];
    const paddleCarry=stillBoatPaddle&&[this.dx,this.dz];
    if(!landBoatGrip){
      this.dy = this.flying
        ? vertical * 0.6
        : wet
          ? this.dy * 0.8 - 0.08 / 16
          : (this.dy - 0.08) * 0.98;
      if (Math.abs(this.dy) < 0.003) this.dy = 0;
      this.dx *= drag;
      this.dz *= drag;
      if (Math.hypot(this.dx, this.dz) < 0.003) this.dx = this.dz = 0;
    }
    if(currentCarry)[this.dx,this.dz]=currentCarry;
    if(steerCarry)[this.dx,this.dz]=steerCarry;
    // Do not apply a second (pedestrian) drag/cutoff to the hull.
    if(paddleCarry)[this.dx,this.dz]=paddleCarry;
    tickImmersedDownBubblePlayer(this,wet,sprinting,bubblePlayerPostMoveDy,vertical);
    tickImmersedUpBubblePlayer(this,wet,sprinting,bubblePlayerPostMoveDy,vertical);
    // A surface hull already applied its gravity and buoyancy before moving.
    if(clippedSurfaceBoatDy!==null)this.dy=clippedSurfaceBoatDy;
    this.tickView(wet,sprinting);
    emitSurfaceBubbleContact(this,bubblePlayerWasRiding,beforeX,beforeZ);
    tickPortal(this);
    this.refresh();
  }
  // ClientAvatarState, LocalPlayer and FirstPersonHandsAndItems update at 20 Hz.
  tickView(wet,sprinting){
    const v=this.viewState;
    v.lastBob=v.bob;
    const target=this.grounded&&!wet?Math.min(.1,Math.hypot(this.dx,this.dz)):0;
    v.bob+=(target-v.bob)*.4;
    v.lastFov=v.fov;
    const zoom=this.pull?.id==="minecraft:bow"?1-.15*Math.min(1,this.pull.ticks/20)**2:1;
    // AbstractClientPlayer: use the movement speed attribute / walk speed ratio.
    const movementRatio=(sprinting?1.3:1)*slownessGroundScale(this);
    const modifier=zoom*(this.flying?1.1:1)*((movementRatio+1)*.5);
    const targetFov=this.pull?.id==="minecraft:spyglass"?.1:1+(modifier-1)*this.data.video.fovEffect;
    v.fov=Math.max(.1,Math.min(1.5,v.fov+(targetFov-v.fov)*.5));
    v.lastPitch=v.pitch; v.lastYaw=v.yaw;
    v.pitch+=(this.pitch-v.pitch)*.5;
    v.yaw+=(this.yaw-v.yaw)*.5;
    const selected=this.hotbar[this.slot]??null;
    v.lastHeight=v.height;
    // FirstPersonHandsAndItems uses getItemSwapScale(1), independently of onAttack.
    // Retain the outgoing stack's appearance until the hand is lowered.
    const mainData=this.components[this.slot]??null,offData=this.equipment[4]?.components??null;
    // Damage is stored separately in this client. Ignore its component form too.
    const same=(a,b)=>{
      if(a===b)return true;
      if(!a||!b||typeof a!=="object"||typeof b!=="object")return false;
      const keys=Object.keys(a);
      return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
    };
    const matches=(a,b)=>{
      if(a===b)return true;
      const keys=new Set([...Object.keys(a??{}),...Object.keys(b??{})]);
      keys.delete("damage");keys.delete("minecraft:damage");
      for(const key of keys)if(!same(a?.[key],b?.[key]))return false;
      return true;
    };
    // A changed count in the same live slot is still the same stack.
    const count=selected?this.counts[this.slot]:0;
    const mainMatches=selected===v.item&&(this.slot===v.slot||count===v.count)&&matches(mainData,v.mainData);
    const handTarget=mainMatches?this.attackScale(this.swapTicks+1)**3:0;
    v.height+=Math.max(-.4,Math.min(.4,handTarget-v.height));
    if(mainMatches||v.height<.1){
      v.item=selected;v.mainData=mainData;v.slot=this.slot;v.count=count;
    }
    const other=this.equipment[4]?.id??null;
    v.lastOffHeight=v.offHeight;
    const offMatches=other===v.offItem&&matches(offData,v.offData);
    v.offHeight+=Math.max(-.4,Math.min(.4,(offMatches?1:0)-v.offHeight));
    if(offMatches||v.offHeight<.1){v.offItem=other;v.offData=offData;}
  }
  // GameRenderer.bobView uses backwards interpolation of walking distance.
  cameraMotion(part){
    const v=this.viewState;
    const phase=-(v.walk+v.step*part)*Math.PI;
    const bob=this.data.video.bob?v.lastBob+(v.bob-v.lastBob)*part:0;
    const swing=Math.sin(phase)*bob;
    const hurt=Math.max(0,((this.hurtTicks||0)-part)/10);
    const tilt=-14*Math.sin(hurt**4*Math.PI)*this.data.video.damageTilt;
    return new DOMMatrix().rotateSelf(0,0,tilt).translateSelf(swing*.5,-Math.abs(Math.cos(phase)*bob),0)
      .rotateSelf(0,0,swing*3).rotateSelf(Math.abs(Math.cos(phase-.2)*bob)*5,0,0);
  }
  // ItemModelGenerator: join the two sprite faces along exposed texel edges.
  itemGeometry(layer) {
    this.itemGeometryCache ??= new Map();
    if (this.itemGeometryCache.has(layer))
      return this.itemGeometryCache.get(layer);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(this.images[this.data.textures[layer]], 0, 0);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    const opaque = (x, y) =>
      x >= 0 && x < 16 && y >= 0 && y < 16 && data[4 * (y * 16 + x) + 3] >= 128;
    const points = [];
    for (const i of [0, 1, 2, 2, 1, 3]) {
      const u = i & 1,
        v = i >> 1;
      for (const sign of [-1, 1])
        points.push([u - 0.5, 0.5 - v, sign / 32, u, v, layer, 1]);
    }
    const mesh = [];
    for (const start of [0, 1])
      for (let i = start; i < points.length; i += 2) mesh.push(points[i]);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (!opaque(x, y)) continue;
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (opaque(x + a, y + b)) continue;
          for (const i of [0, 1, 2, 2, 1, 3]) {
            const u = (i & 1) - 0.5,
              z = ((i >> 1) - 0.5) / 16;
            mesh.push([
              (x + 0.5 + a * 0.5 + b * u) / 16 - 0.5,
              0.5 - (y + 0.5 + b * 0.5 + a * u) / 16,
              z,
              (x + 0.5) / 16,
              (y + 0.5) / 16,
              layer,
              a ? 0.6 : b > 0 ? 0.5 : 1,
            ]);
          }
        }
      }
    this.itemGeometryCache.set(layer, mesh);
    return mesh;
  }

  shieldCanvas(components){
    const base=components?.banner?.slice(10,-7)??components?.["minecraft:base_color"];
    const patterns=components?.patterns??components?.["minecraft:banner_patterns"]??[];
    if(!base&&!patterns.length)return this.images.shield_plain;
    const key=JSON.stringify([base,patterns]);
    this.shieldDesigns??=new Map();
    if(this.shieldDesigns.has(key))return this.shieldDesigns.get(key);
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=64;
    const g=canvas.getContext("2d");
    g.drawImage(this.images.shield_shield_base,0,0);
    for(const {pattern,color} of [{pattern:"base",color:base??"white"},...patterns.slice(0,16)]){
      const name=this.data.shieldPatterns[pattern?.replace("minecraft:","")];
      if(!name||this.data.dyeRGB[color]===undefined)continue;
      g.drawImage(tintedSprite(this.images[name],this.data.dyeRGB[color]),0,0);
    }
    if(this.shieldDesigns.size>=32)this.shieldDesigns.delete(this.shieldDesigns.keys().next().value);
    this.shieldDesigns.set(key,canvas);
    return canvas;
  }
  shieldSkin(gl,left,components){
    const canvas=this.shieldCanvas(components);
    if(canvas===this.images.shield_plain)return this.shieldTexture;
    const texture=this.decoratedShields[+left];
    this.shieldKeys??=[];
    if(this.shieldKeys[+left]===canvas)return texture;
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    this.shieldKeys[+left]=canvas;
    return texture;
  }
  // ShieldModel and TridentModel use the same ModelPart.Cube UV layout.
  shieldVertices(trident=false){
    const key=trident?"tridentMesh":"shieldMesh";
    if(this[key])return this[key];
    const size=trident?32:64;
    const boxes=trident?[
      [-.5,2,-.5,1,25,1,0,6],[-1.5,0,-.5,3,2,1,4,0],
      [-2.5,-3,-.5,1,4,1,4,3],[-.5,-4,-.5,1,4,1,0,0],[1.5,-3,-.5,1,4,1,4,3,true]
    ]:[[-6,-11,-2,12,22,1,0],[-1,-3,-1,2,6,6,26]];
    const points=[];
    for(const [x,y,z,w,h,d,u,v0=0,mirror=false] of boxes){
      const corners=Array.from({length:8},(_,i)=>[
        x+(((i&3)===1||(i&3)===2)!==mirror?w:0),y+(i&2?h:0),z+(i&4?d:0)]);
      const a=u+d,b=a+w,c=b+d;
      for(const [ids,U,V,R,B,shade] of [
        [[5,4,0,1],a,0,b,d,1],[[2,3,7,6],b,d,b+w,0,.5],
        [[0,4,7,3],u,d,a,d+h,.6],[[1,0,3,2],a,d,b,d+h,.8],
        [[5,1,2,6],b,d,c,d+h,.6],[[4,5,6,7],c,d,c+w,d+h,.8]
      ]){
        for(const i of [0,1,2,2,3,0]){
          const xyz=corners[ids[i]].map((v,j)=>v*this.data.shieldScale[j]/16-.5);
          points.push([...xyz,(i===0||i===3?R:U)/size,(v0+(i<2?V:B))/size,-10,shade]);
        }
      }
    }
    return this[key]=points;
  }
  // Original larger static hand sprites stay outside the world texture array.
  bindWideHand(gl){
    const target=gl.TEXTURE_2D_ARRAY,names=this.data.heldWideTextures;
    gl.activeTexture(gl.TEXTURE0);
    if(!this.wideHandTextures){
      this.wideHandTextures=gl.createTexture();
      gl.bindTexture(target,this.wideHandTextures);
      const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      try{
        gl.texStorage3D(target,6,gl.RGBA8,32,32,names.length);
        for(let i=0;i<names.length;i++){
          const image=this.images[names[i]];
          if(image.width!==32||image.height!==32)throw Error("Invalid 32px shelf texture");
          gl.texSubImage3D(target,0,0,0,i,32,32,1,gl.RGBA,gl.UNSIGNED_BYTE,image);
        }
        gl.generateMipmap(target);
        gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip)}
    }else gl.bindTexture(target,this.wideHandTextures);
    const {filtering,mipmaps,anisotropy}=this.data.video;
    const sampler=filtering+4*mipmaps+32*anisotropy;
    if(this.lastWideSampler!==sampler){
      this.lastWideSampler=sampler;
      gl.texParameteri(target,gl.TEXTURE_MAX_LEVEL,mipmaps);
      if(this.anisotropic)gl.texParameterf(target,this.anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
        filtering===2?Math.min(this.maxAnisotropy,2**anisotropy):1);
    }
  }
  // Both hands share one depth pass, but have independent equip animations.
  drawHand(gl,ticks,left=false) {
    const v=this.viewState,part=this.elapsed/50,stack=left?v.offItem:v.item;
    if(left&&!stack)return;
    const pull=this.pull;
    if(pull&&this.data.ranged[pull.id]&&pull.left!==left&&(pull.left?v.offItem:v.item)===pull.id)return;
    // "left" tracks the offhand slot. Only the visual side changes with Main Hand.
    const physicalLeft=left!==!!this.data.video.leftHanded;
    const sign=physicalLeft?-1:1;
    const prev=left?v.lastOffHeight:v.lastHeight,height=left?v.offHeight:v.height;
    const lower=.6*(1-prev-(height-prev)*part);
    const m=this.cameraMotion(part)
      .rotateSelf((this.pitch-v.lastPitch-(v.pitch-v.lastPitch)*part)*.1,0,0)
      .rotateSelf(0,(this.yaw-v.lastYaw-(v.yaw-v.lastYaw)*part)*.1,0);
    const progress = left?0:Math.min(1, Math.max(0, (ticks - this.swingStart) / 6));
    const swing = Math.sin(Math.sqrt(progress) * Math.PI),
      swing2 = Math.sin(progress * progress * Math.PI);
    const lift = Math.sin(Math.sqrt(progress) * Math.PI * 2),
      depth = Math.sin(progress * Math.PI);
    const vertices = [],
      white = [1, 1, 1];
    const handLight=this.entityLight(this.x,this.y+this.eyeHeight,this.z);
    function vertex(x, y, z, u, v, layer, shade = 1, tint = white) {
      const p = m.transformPoint({ x, y, z });
      vertices.push(p.x, p.y, p.z, u, v, layer, ...tint, handLight-.5*shade);
    }
    const indices = [0, 1, 2, 2, 1, 3];
    if (!stack) {
      m.scaleSelf(sign,1,1).translateSelf(
        0.64 - 0.3 * swing,
        -0.6 + 0.4 * lift - lower,
        -0.72 - 0.4 * depth,
      )
        .rotateSelf(0, 45 + 70 * swing, 0)
        .rotateSelf(0, 0, -20 * swing2)
        .translateSelf(-1, 3.6, 3.5)
        .rotateSelf(0, 0, 120)
        .rotateSelf(200, 0, 0)
        .rotateSelf(0, -135, 0)
        .translateSelf(5.6, 0, 0)
        .scaleSelf(1 / 16, 1 / 16, 1 / 16)
        .translateSelf(-5, 2, 0)
        .rotateSelf(0, 0, 0.1 / rad);
      const uv = {
        north: [44, 20],
        south: [52, 20],
        west: [40, 20],
        east: [48, 20],
        up: [44, 16],
        down: [48, 16],
      };
      const showSleeve=this.data.video[physicalLeft?"left_sleeve":"right_sleeve"]!==false;
      for (let sleeve=0;sleeve<=(showSleeve?1:0);sleeve++)
        for (const [dir, [a, b, c]] of Object.entries(axes)) {
          const [u0, v0] = uv[dir],
            pad = sleeve * 0.25;
          for (const i of indices) {
            const u = i & 1,
              v = i >> 1;
            const x = b ? u - 0.5 : a * 0.5 - c * (u - 0.5),
              z = b ? (v - 0.5) * b : c * 0.5 + a * (u - 0.5);
            vertex(
              -1 + x * (4 + 2 * pad),
              4 + (b ? b * 0.5 : v - 0.5) * (12 + 2 * pad),
              z * (4 + 2 * pad),
              (u0 + u * 4 + (physicalLeft?sleeve?8:-8:0)) / 64,
              (v0 + (physicalLeft?32:16*sleeve) + v * (b ? 4 : 12)) / 64,
              -10,
              b ? 0.9 : a ? 0.85 : 1,
            );
          }
        }
    } else {
      const using=pull?.id===stack&&pull.left===left;
      const eating=this.eating&&left===this.eatingLeft&&stack===this.eatingItem;
      const drinking=using&&(stack===MILK||stack==="minecraft:potion"||stack==="minecraft:ominous_bottle");
      if(eating||drinking){
        const duration=drinking?MILK_TICKS:this.data.nutrition[stack][2];
        const left=duration-(drinking?pull.ticks:this.eating)-part+1,
          jiggle=1-(left/duration)**27;
        m.translateSelf(
          sign*jiggle * 0.6,
          -0.5 * jiggle +
            (left < duration*.8 ? Math.abs(Math.cos((left * Math.PI) / 4) * 0.1) : 0),
          0,
        )
          .rotateSelf(0, sign*90 * jiggle, 0)
          .rotateSelf(10 * jiggle, 0, 0)
          .rotateSelf(0, 0, sign*30 * jiggle);
      }
      let brushDisplay;
      if(using&&stack==="minecraft:brush"){
        m.translateSelf(sign*.56,-.52-lower,-.72);
        // UseCycle dispatch counts down in whole ticks. The swipe interpolates within a tick.
        const {duration,period,scale,poses}=this.data.brush;
        const remaining=(duration-pull.ticks)%period;
        brushDisplay=poses.findLast(([threshold])=>remaining*scale>=threshold)?.[1];
        const swipe=-15+75*Math.cos((1-(remaining-part+1)/period)*2*Math.PI);
        if(physicalLeft){
          m.translateSelf(.1,.83,.35).rotateSelf(-80,0,0).rotateSelf(0,-90,0)
            .rotateSelf(swipe,0,0).translateSelf(-.3,.22,.35);
        }else{
          m.translateSelf(-.25,.22,.35).rotateSelf(-80,0,0).rotateSelf(0,90,0)
            .rotateSelf(swipe,0,0);
        }
      }else if(eating||drinking||using&&stack==="minecraft:shield"){
        m.translateSelf(sign*.56,-.52-lower,-.72);
      }else if(using&&stack==="minecraft:trident"){
        const held=Math.max(0,pull.ticks+part-1),power=Math.min(1,held/10);
        m.translateSelf(sign*.56,-.52-lower,-.72).translateSelf(-sign*.5,.7,.1)
          .rotateSelf(-55,0,0).rotateSelf(0,sign*35.3,0).rotateSelf(0,0,-sign*9.785);
        if(power>.1)m.translateSelf(0,Math.sin((held-.1)*1.3)*(power-.1)*.004,0);
        m.translateSelf(0,0,power*.2).scaleSelf(1,1,1+power*.2).rotateSelf(0,-45*sign,0);
      }else if(using&&this.data.spears?.[stack]){
        const raise=Math.min(1,(pull.ticks+part)/this.data.spears[stack][1]);
        m.translateSelf(sign*(.56+.1*raise),-.52,-.72).rotateSelf(-65*raise,0,0);
      }else if(using&&this.data.ranged[stack]){
        const bow=stack==="minecraft:bow",held=Math.max(0,pull.ticks+part-1);
        const f=held/this.data.ranged[stack].duration;
        const power=Math.min(1,bow?(f*f+2*f)/3:f);
        m.translateSelf(sign*.56,-.52-lower,-.72)
          .translateSelf(sign*(bow?-.2785682:-.4785682),bow?.18344387:-.094387,bow?.15731531:.05731531)
          .rotateSelf(bow?-13.935:-11.935,0,0).rotateSelf(0,sign*(bow?35.3:65.3),0)
          .rotateSelf(0,0,-9.785*sign);
        if(power>.1)m.translateSelf(0,Math.sin((held-.1)*1.3)*(power-.1)*.004,0);
        m.translateSelf(0,0,power*.04).scaleSelf(1,1,1+power*.2).rotateSelf(0,-45*sign,0);
      }else m.translateSelf(
        sign*(0.56 - 0.4 * swing),
        -0.52 + 0.2 * lift - lower,
        -0.72 - 0.2 * depth,
      )
        .rotateSelf(0, sign*(45 - 20 * swing2), 0)
        .rotateSelf(0, 0, -20 * sign * swing)
        .rotateSelf(-80 * swing, 0, 0)
        .rotateSelf(0, -45*sign, 0);
      const item = this.data.portable.has(stack) || plants.has(stack);
      const model=this.bakedItem(stack,true);
      const display=brushDisplay??(using?this.data.activeModels[stack]:null)??this.data.displayModels[stack]??(!item?this.data.models["block/block"].display:null);
      const transform=(physicalLeft&&display?.firstperson_lefthand)||display?.firstperson_righthand||
        this.data.handTransforms[this.data.tools[stack]||stack==="minecraft:stick"?1:0];
      // ItemTransform.apply negates only translation X and rotations Y/Z.
      const [tx,ty,tz]=transform.translation??[0,0,0];
      const [rx,ry,rz]=transform.rotation??[0,0,0];
      m.translateSelf(sign*tx/16,ty/16,tz/16)
        .rotateSelf(rx,0,0).rotateSelf(0,sign*ry,0).rotateSelf(0,0,sign*rz)
        .scaleSelf(...(transform.scale??[1,1,1]));
      if(stack==="minecraft:shield"||stack==="minecraft:trident"){
        for(const p of this.shieldVertices(stack==="minecraft:trident"))vertex(...p);
      }else if (stack === "minecraft:chest") {
        for (const p of this.chestVertices()) vertex(...p);
      } else if(model){
        for(const point of model)vertex(...point);
      } else if (this.data.heldGenerated?.[stack]) {
        this.nativeHandSprites??=new Map();
        const name=this.data.heldGenerated[stack];
        if(!this.nativeHandSprites.has(name)){
          const image=this.images[name],canvas=document.createElement("canvas");
          canvas.width=image.width;canvas.height=image.height;
          const g=canvas.getContext("2d");g.drawImage(image,0,0);
          const pixels=g.getImageData(0,0,canvas.width,canvas.height);
          this.nativeHandSprites.set(name,generatedHandMesh(pixels.data,pixels.width,pixels.height,this.data.textures.indexOf(name)));
        }
        for(const point of this.nativeHandSprites.get(name))vertex(...point);
      } else if (item) {
        const layer = this.data.textures.indexOf(
          this.needleLayer(stack,left?v.offData:v.mainData) ??
          this.rangedLayer(stack,left,part) ?? (plants.has(stack) ? "block/" : "item/") + stack.slice(10),
        );
        for (const point of this.itemGeometry(layer)) vertex(...point);
      } else
        for (const face of this.models.select(stack, 0, 0, 0)) {
          const [a, b, c] = axes[face.dir];
          for (const i of indices) {
            const u = i & 1,
              v = i >> 1;
            const x = b ? u - 0.5 : a * 0.5 + c * (u - 0.5),
              z = b ? (v - 0.5) * b : c * 0.5 - a * (u - 0.5);
            vertex(
              x,
              face.height * (b ? Number(b > 0) : 1 - v) - 0.5,
              z,
              u,
              v,
              face.layer,
              b > 0 ? 1 : b < 0 ? 0.5 : a ? 0.6 : 0.8,
              face.tintindex === 0 ? this.defaultColors.grass : white,
            );
          }
        }
    }
    const components=left?v.offData:v.mainData;
    const shield=stack==="minecraft:shield"||stack==="minecraft:trident";
    const blend=stack&&(glassBlock(stack)||stack==="minecraft:ice");
    if(blend)gl.enable(gl.BLEND);
    if(shield){
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D,stack==="minecraft:trident"?this.tridentTexture:this.shieldSkin(gl,left,components));
    }

    const foil=stack&&this.data.video.glintStrength>0&&hasFoil(this.data,stack,components);
    if(foil)this.bindFoil(gl,true);
    gl.uniform1i(this.uniform.blendHand,blend?1:0);
    gl.uniform1i(this.uniform.hand, 1);
    this.handBuffer ??= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.handBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STREAM_DRAW);
    for (let i = 0; i < 3; i++)
      gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, i * 12);
    const wide=!!this.data.heldWide?.[stack];
    try{
      if(wide)this.bindWideHand(gl);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 10);
    }finally{
      if(wide){
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.blockTextures);
      }
    }
    gl.uniform1i(this.uniform.hand, 0);
    if(foil)this.bindFoil(gl,false);
    if(shield){
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D,this.skinTexture);
      gl.activeTexture(gl.TEXTURE0);
    }
    if(blend)gl.disable(gl.BLEND);
  }

  // Column seeds and particle coordinates from WeatherEffectRenderer.
  precipitationColumn(x, z) {
    const chunk = this.noise?.chunks.get((x >> 4) + "," + (z >> 4));
    const col = (x & 15) * 16 + (z & 15);
    const biome =
      this.data.biomes[
        chunk?.surfaceBiomes[col] ??
          this.source.settings?.biome ??
          this.activeBiome
      ] ?? this.data.biome;
    if (!biome.has_precipitation) return null;
    let y = this.maxY;
    if (!this.noise && !this.void && !this.edits.has((x >> 4) + "," + (z >> 4)))
      y = this.source.getSpawnHeight();
    else
      while (y > this.source.minY) {
        const id = this.block(x, y - 1, z);
        if (solid(id) || liquidBlock(id)) break;
        y--;
      }
    const a = Math.imul(Math.imul(x, x), 3121) + Math.imul(x, 45238971);
    const b = Math.imul(Math.imul(z, z), 418711) + Math.imul(z, 13761);
    let seed = (BigInt(a ^ b) ^ 25214903917n) & 281474976710655n;
    const bits = (n) => {
      seed = (seed * 25214903917n + 11n) & 281474976710655n;
      return Number(seed >> BigInt(48 - n));
    };
    const random = () => (bits(26) * 134217728 + bits(27)) / 9007199254740992;
    if (biome.temperature >= 0.15)
      return { x, z, y, speed: 3 + bits(24) / 16777216, offset: (a + b) & 255 };
    const u = random();
    let p, q, r;
    do {
      p = random() * 2 - 1;
      q = random() * 2 - 1;
      r = p * p + q * q;
    } while (r >= 1 || !r);
    const scale = Math.sqrt((-2 * Math.log(r)) / r);
    return {
      x,
      z,
      y,
      u,
      v: random(),
      du: p * scale * 0.01,
      dv: q * scale * 0.001,
    };
  }
  // Reuse the precipitation heightmap for both streaks and surface impacts.
  weatherColumns(X,Z,r){
    if(this.columns&&this.rainX===X&&this.rainZ===Z&&this.rainRadius===r)return;
    this.rainX=X;this.rainZ=Z;this.rainRadius=r;
    this.columns=[];this.rainCells=[];
    for(let x=X-r;x<=X+r;x++)for(let z=Z-r;z<=Z+r;z++){
      const c=this.precipitationColumn(x,z);
      this.rainCells.push(c);
      if(c&&(x!==X||z!==Z))this.columns.push(c);
    }
  }
  rainImpacts(level){
    const {weatherRadius:r,particles}=this.data.video;
    const Y=Math.floor(this.y+this.eyeHeight),rand=Math.random;
    this.weatherColumns(Math.floor(this.x),Math.floor(this.z),r);
    const count=Math.floor(.225*this.rainCells.length*level*level/(particles===1?2:1));
    let last;
    for(let i=0;i<count;i++){
      const c=this.rainCells[Math.floor(rand()*this.rainCells.length)];
      if(!c?.speed||Math.abs(c.y-Y)>10||c.y<=this.source.minY)continue;
      last=c;
      if(particles===2)break;
      const x=c.x,y=c.y-1,z=c.z,id=this.block(x,y,z),u=rand(),v=rand();
      let top=0;
      if(liquidBlock(id))top=this.amount(x,y,z)/9;
      else if(solid(id))for(const [a,b,d,A,B,D] of this.boxes(x,y,z,id))
        if(u>=a&&u<=A&&v>=d&&v<=D)top=Math.max(top,B);
      if(!top)continue;
      const pos=[x+u,y+top,z+v];
      if(id===lava||id==="minecraft:magma_block"){this.fireParticle(pos,false);continue;}
      if(!this.allowParticle())continue;
      const vx=rand()-.5,vy=rand()-.5,vz=rand()-.5;
      const scale=(rand()+rand()+1)*.018/(Math.hypot(vx,vy,vz)||1);
      this.debris.push({rain:true,waterFX:true,pos,old:pos.slice(),vel:[vx*scale,.1+rand()*.2,vz*scale],
        radius:.005,size:.1+.1*rand(),age:0,life:Math.floor(8/(rand()*.8+.2)),layer:-31-Math.floor(rand()*4)});
    }
    if(last&&Math.floor(rand()*3)<this.rainSoundTime++){
      this.rainSoundTime=0;
      const covered=last.y-1>Y+1&&this.rainCells[this.rainCells.length>>1]?.y>Y;
      this.localSound(covered?"weather.rain.above":"weather.rain",[last.x,last.y-1,last.z],covered?.1:.2,covered?.5:1);
    }
  }
  drawWeather(gl, eye, ticks) {
    const [X,Y,Z]=eye.map(Math.floor),radius=this.data.video.weatherRadius;
    this.weatherColumns(X,Z,radius);
    const out = [];
    for (const c of this.columns) {
      const lo = Math.max(c.y, Y - radius),
        hi = Y + radius;
      if (lo >= hi) continue;
      const x = c.x + 0.5,
        z = c.z + 0.5,
        r = Math.hypot(c.x - X, c.z - Z);
      const dx = (Z - c.z) / r,
        dz = (c.x - X) / r,
        t = ticks % 131072;
      const u = c.speed ? 0 : c.u + t * c.du;
      const v = c.speed
        ? ((-(t + c.offset) * c.speed) / 32) % 32
        : c.v + t * c.dv - (ticks % 512) / 512;
      const raw=this.packedAt(c.x,Math.max(Y,c.y),c.z);
      const packed=c.speed?raw:(((raw&15)*3+15)>>2)+16*(((raw>>4)*3+15)>>2);
      const opacity =
        (0.5 +
          (c.speed ? 0.5 : 0.3) *
            Math.max(0, 1 - ((x - eye[0]) ** 2 + (z - eye[2]) ** 2) / (radius*radius))) *
        this.weather.level;
      for (const i of [0, 1, 2, 2, 1, 3]) {
        const a = i & 1,
          b = i >> 1;
        out.push(
          x + dx * (a - 0.5),
          b ? lo : hi,
          z + dz * (a - 0.5),
          u + a,
          v + (b ? hi : lo) * 0.25,
          c.speed ? -20 : -21,
          1,
          1,
          1,
          -uniformLight(packed)-.5*opacity,
        );
      }
    }
    if (!out.length) return;
    this.rainBuffer ??= gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.rainBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STREAM_DRAW);
    for (let i = 0; i < 3; i++)
      gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, i * 12);
    gl.drawArrays(gl.TRIANGLES, 0, out.length / 10);
  }

  draw(now, paused, hideHand = false) {
    const delta=this.last&&!paused?Math.max(0,Math.min(now-this.last,500)):0;
    this.scopeScale=this.pull?.id==="minecraft:spyglass"
      ?(this.scopeScale??.5)+(1.125-(this.scopeScale??.5))*Math.min(1,delta/100):.5;
    this.elapsed+=delta;
    this.last = now;
    while (this.elapsed >= 50) {
      this.elapsed -= 50;
      if (this.health > 0&&!this.portalRequest) this.tick();
    }
    const gl = this.gl,
      u = this.uniform,
      y = this.yaw * rad,
      p = this.pitch * rad;
    const a = Math.sin(y),
      b = Math.cos(y),
      c = Math.sin(p),
      d = Math.cos(p);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    const eye = [this.x, this.y, this.z].map(
      (v, i) =>
        this.old[i] +
        ((v - this.old[i]) * this.elapsed) / 50 +
        (i === 1 ? this.lastCameraHeight+(this.cameraHeight-this.lastCameraHeight)*this.elapsed/50 : 0),
    );
    const under=this.inWater(eye[1],eye[0],eye[2]);
    const [ex,ey,ez]=eye.map(Math.floor);
    const eyeBlock=this.block(ex,ey,ez);
    const inLava=eyeBlock===lava&&(this.block(ex,ey+1,ez)===lava||eye[1]-ey<this.amount(ex,ey,ez)/9);
    const inSnow=eyeBlock==="minecraft:powder_snow";
    const blindTicks=this.statusEffects?.["minecraft:blindness"]?.duration??0;
    const blind=blindTicks>0;
    const dark=this.statusEffects?.["minecraft:darkness"]?.duration>0;
    const ticks = this.time + this.elapsed / 50;
    this.updateAtmosphere(eye);
    // ClientLevelData.voidDarknessOnsetRange and FogRenderer.computeFogColor.
    const brightness=Math.max(0,Math.min(1,(eye[1]-this.source.minY)/(this.noise?32:1)))**2;
    // Blindness owns distance/darkness while water still provides the fog color.
    const waterBlindness=under&&blind?Math.min(1,blindTicks/20):0;
    const waterView=under?this.waterView(Math.min(brightness,(1-waterBlindness)**2)):null;
    const waterBlindEnd=waterBlindness?5+(this.fogLimit()-5)*(1-waterBlindness):0;
    const sample = (k) => track(this.data.day, k, ticks+this.dayShift);
    const rain = this.nether||this.end?0:this.weather.level;
    const thunder = this.nether||this.end?0:(this.weather.thunderLevel??0);
    gl.uniform1f(u.netherView,this.nether||this.end?1:0);
    gl.uniform1f(u.rainLevel, rain);
    const gray = (a, scale, blend, coverage=rain) => {
      const value = (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) * scale;
      return a.map((v, i) => (i === 3 ? v : v + (value - v) * blend * coverage));
    };
    const multiply = (a, b) => a.map((v, i) => v * b[i]);
    const angle=sample("sun_angle")*rad;
    const weatherTint=(v,i)=>i===3?v:v*(1-rain*(i===2?.4:.5))*(1-thunder*.5);
    const sunset=sample("sunrise_sunset_color").map(weatherTint);
    // WeatherAttributes: apply the rain-only share, then the darker storm layer.
    // Level.getThunderLevel() weights the stored thunder progress by rain.
    const skyThunder=rain*thunder;
    const skyRain=gray(multiply(this.sky,sample("sky_color")),0.6,0.75,Math.max(0,rain-skyThunder));
    const sky=skyThunder>0?gray(skyRain,0.24,0.94,skyThunder):skyRain;
    // FOG_COLOR has separate rain and thunder layers in WeatherAttributes.
    // Their RGB multipliers come from ARGB.colorFromFloat (quantized bytes).
    const fogThunder=rain*thunder,fogRain=Math.max(0,rain-fogThunder);
    const fog=multiply(this.fog,sample("fog_color")).map((v,i)=>{
      const wet=(i===2?153:127)/255,storm=(i===2?76:63)/255;
      return v*(1-fogRain*(1-wet))*(1-fogThunder*(1-storm));
    });
    const dimAttrs = this.nether ? this.data.nether.attributes : this.end && this.data.end ? this.data.end.attributes : null;
    const envFog = inLava ? {start:this.statusEffects?.["minecraft:fire_resistance"]?.duration>0?0:.25,end:this.statusEffects?.["minecraft:fire_resistance"]?.duration>0?5:1,color:[0.6,0.098,0]}
      : inSnow ? {start:0,end:2,color:[0.89,0.945,0.957]}
      : under ? {start:waterBlindness?waterBlindEnd*.25:-8,
        end:waterBlindness?waterBlindEnd:waterView.end,color:waterView.color}
      : blind ? {start:1.25,end:5,color:[0,0,0]}
      : dark ? {start:0,end:15,color:[0,0,0]}
      : null;
    const endFogCol=dimAttrs?.["minecraft:visual/fog_color"]?rgb(dimAttrs["minecraft:visual/fog_color"]):[0.05,0.03,0.08];
    const endSkyCol=dimAttrs?.["minecraft:visual/sky_color"]?rgb(dimAttrs["minecraft:visual/sky_color"]):[0,0,0];
    const lineFogBounds=envFog?[envFog.start,envFog.end]:dimAttrs?[dimAttrs["minecraft:visual/fog_start_distance"]??0,Math.min(this.fogLimit(),dimAttrs["minecraft:visual/fog_end_distance"]??256)]:this.airFogRange(eye,rain,delta/50);
    if(!envFog)gl.uniform2fv(u.airFog,lineFogBounds);
    let airCol=this.nether?this.fog:this.end?endFogCol:this.horizonColor(fog,sky,sunset,angle,-a*d,rain,brightness,thunder);
    // FogRenderer boosts dry atmospheric fog after the void-depth darkening.
    const fogNvTicks=this.statusEffects?.["minecraft:night_vision"]?.duration??0;
    if(!envFog&&!this.nether&&!this.end&&fogNvTicks>0&&airCol.every(v=>v!==0)){
      let vision=1;
      if(fogNvTicks<=200){
        // GameRenderer.nightVisionScale, including the 26.4 Mth sine table index.
        const f=Math.fround,sineScale=10430.378350470453;
        const phase=f(f(f(fogNvTicks-f(this.elapsed/50))*f(Math.PI))*f(.2));
        const sine=f(Math.sin((Math.trunc(phase*sineScale+.5)&65535)/sineScale));
        vision=f(f(.7)+f(sine*f(.3)));
      }
      const peak=Math.max(...airCol);
      airCol=airCol.map(v=>v+(v/peak-v)*vision);
    }
    gl.uniform3fv(u.fogColor,envFog?envFog.color:airCol);
    gl.uniform3fv(u.skyColor,envFog?envFog.color:this.end?endSkyCol:sky);
    this.updateSprites(gl);
    const endIntensity=this.endFlash?.strength(this.elapsed/50)??0;
    this.updateLightmap(gl,sample,rain,thunder,endIntensity);
    gl.uniform1i(u.endSkyView,this.endFlash?1:0);
    if(this.endFlash){
      const {dir,right,up}=this.endFlash.frame;
      gl.uniform3fv(u.endFlashDir,dir);
      gl.uniform3fv(u.endFlashRight,right);
      gl.uniform3fv(u.endFlashUp,up);
      gl.uniform1f(u.endFlashStrength,endIntensity);
    }
    gl.uniform1f(u.angle,angle);
    gl.uniform1f(u.starLight, sample("star_brightness") * (1 - rain) * (1 - thunder));
    gl.uniform4fv(u.sunset,sunset);
    // WeatherAttributes assigns separate cloud gray modifiers to rain and thunder.
    const cloudThunder=rain*thunder,cloudRain=Math.max(0,rain-cloudThunder);
    let cloudColor=multiply(this.cloudBase,sample("cloud_color"));
    const cloudGray=(brightness,blend)=>{
      if(blend<=0)return;
      const gray=(cloudColor[0]*.3+cloudColor[1]*.59+cloudColor[2]*.11)*brightness;
      cloudColor=cloudColor.map((v,i)=>i===3?v:v+(gray-v)*blend);
    };
    cloudGray(.24,.5*cloudRain);
    cloudGray(.095,.94*cloudThunder);
    // LevelExtractor packs this attribute through ARGB.colorFromVector4f.
    gl.uniform4fv(u.cloudTint,cloudColor.map(v=>Math.floor(Math.fround(Math.fround(v)*255))/255));
    const phase = this.phases.findLast(
      (k) => k.ticks <= (ticks+this.dayShift) % this.data.moon.period_ticks,
    );
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,this.endFlash?this.endSkyTexture:this.sunTexture);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,this.endFlash?this.endFlashTexture:phase.map);
    gl.activeTexture(gl.TEXTURE0);

    gl.uniform1f(u.waterStart,envFog?.start??-8);
    gl.uniform1f(u.waterEnd,envFog?.end??0);
    gl.uniform2f(
      u.flowFrame,
      Math.floor(ticks / this.data.flowTime[0]) % this.flowFrames[0],
      this.flowFrames[0] +
        (Math.floor(ticks / this.data.flowTime[1]) % this.flowFrames[1]),
    );
    gl.uniform1f(
      u.waterFrame,
      this.fluidBase +
        (Math.floor(this.time / this.data.waterTime) % this.waterFrames),
    );

    gl.uniform1f(
      u.lavaFrame,
      this.fluidBase +
        this.waterFrames +
        (Math.floor(this.time / this.data.lavaTime) % this.lavaFrames),
    );
    gl.uniform3fv(u.eye, eye);
    const hit=this.pick(),target=hit?.id===PORTAL?null:hit?.cell;
    this.fullAttackIndicator=this.data.video.attackIndicator===1&&this.attackScale()>=1&&
      this.attackScale(5)<1&&this.animalInSight(hit?.distance);
    const selectedFence=target&&shapeKind(this,hit.id)==="fence";
    let mask=selectedFence?-1:0; // Fence outlines render as depth-tested VoxelShape ribbons below.
    if(hit?.id.endsWith("_stairs")){
      mask=shapeMask(this.boxes(...target,hit.id));
    }
    // Only the native low corner with a raised center and two perpendicular low arms.
    const wallOutline=target&&shapeKind(this,hit.id)==="wall"?this.boxes(...target,hit.id,true):null;
    const post=wallOutline?.[0];
    const lowCorner=wallOutline?.length===3&&
      post[0]===.25&&post[1]===0&&post[2]===.25&&post[3]===.75&&post[4]===1&&post[5]===.75&&
      wallOutline[1][4]===14/16&&wallOutline[2][4]===14/16&&
      ((wallOutline[1][0]===0||wallOutline[1][3]===1)!==(wallOutline[2][0]===0||wallOutline[2][3]===1));
    if(lowCorner)mask=-1;
    gl.uniform1i(u.stairMask,mask);
    // Three genuine full-height arms and the raised center, not low T or other wall topologies.
    const tallT=wallOutline?.length===4&&
      post[0]===.25&&post[2]===.25&&post[3]===.75&&post[5]===.75&&
      wallOutline.every(box=>box[1]===0&&box[4]===1);
    if(tallT)gl.uniform1i(u.stairMask,-1);
    gl.uniform3fv(u.target, target ?? [0, -1000, 0]);
    const [low,high]=target?this.span(...target):[0,1];
    // An open gate has zero collision, but FenceGateBlock.getShape still spans the opening.
    const selectedGate=target&&hit.id.endsWith("_fence_gate")?gateAt(this,...target,hit.id):null;
    if(selectedGate?.open)gl.uniform1i(u.stairMask,-1);
    gl.uniform2f(u.targetSpan,(low+high)/2,(high-low)/2);
    // The north-facing open bottom hatch occupies its vertical getShape, not the block's outer bounds.
    const hatch=target&&hit.id.endsWith("_trapdoor")?trapdoorAt(this,...target,hit.id):null;
    const northOpenHatch=hatch?.open&&hatch.half==="bottom"&&hatch.facing==="north";
    if(northOpenHatch)gl.uniform1i(u.stairMask,-1);
    gl.uniform1f(
      u.crack,
      this.mining &&
        this.mining.key === target?.join(",") + ":" + this.hotbar[this.slot]
        ? this.data.textures.indexOf(
            "block/destroy_stage_" + Math.floor(Math.fround(this.mining.progress * 10)),
          )
        : -1,
    );
    // The seven other open hatch poses use the same native panel shape rule.
    const hatchSibling=target&&hit.id.endsWith("_trapdoor")?trapdoorAt(this,...target,hit.id):null;
    const otherOpenHatch=hatchSibling?.open&&(hatchSibling.facing!=="north"||hatchSibling.half!=="bottom");
    if(otherOpenHatch)gl.uniform1i(u.stairMask,-1);
    gl.uniform3f(u.forward, -a * d, -c, b * d);
    // DoorBlock.getShape selects this half of an open leaf, not the doorway or both halves.
    const outlinedOpenDoor=target&&shapeKind(this,hit.id)==="door"&&this.data.dimensionStates[hit.id].canOpenByHand?doorAt(this,...target,hit.id):null;
    if(outlinedOpenDoor?.open)gl.uniform1i(u.stairMask,-1);
    gl.uniform3f(u.up, -a * c, d, b * c);
    gl.uniform3f(u.right, -b, 0, -a);
    gl.uniform1f(u.aspect, gl.canvas.width / gl.canvas.height);
    gl.uniform1f(u.cloudTime, this.time + this.elapsed / 50);
    const far = this.fogLimit();
    gl.uniform1f(u.farPlane, far);
    // Conservative frustum test for 16x16x16 sections, including plant offsets.
    const forward = [-a * d, -c, b * d],
      right = [-b, 0, -a],
      up = [-a * c, d, b * c];
    const v=this.viewState,part=this.elapsed/50;
    const motion=this.cameraMotion(part);
    gl.uniformMatrix4fv(u.viewMotion,false,motion.toFloat32Array());
    // Camera.modifyFovBasedOnDeathOrFluid runs after item/FOV-effect scaling.
    const liquidFov=under||inLava?1+(Math.fround(.85714287)-1)*this.data.video.fovEffect:1;
    const slope = Math.tan((this.data.video.fov/2) * rad*(v.lastFov+(v.fov-v.lastFov)*part)*liquidFov),
      aspect = gl.canvas.width / gl.canvas.height;
    this.entityNameLabel=hideHand?null:entityNameProjection(this,hit,{eye,part,forward,up,right,motion,slope,aspect});
    gl.uniform1f(u.viewSlope,slope);
    gl.uniform1i(u.showClouds,this.nether||this.end?0:this.data.video.clouds);
    gl.uniform1f(u.cloudRange,16*this.data.video.cloudRange);
    gl.uniform1f(u.chunkVisibility,1);
    const planes = [];
    for (const sign of [-1, 1])
      for (const axis of [right, up]) {
        const normal = forward.map(
          (v, i) => v * (slope+(this.hurtTicks>0?.5:.025)) * (axis === right ? aspect : 1) + axis[i] * sign,
        );
        planes.push([
          ...normal,
          8.5 * normal.reduce((sum, v) => sum + Math.abs(v), 0),
        ]);
      }
    this.updateVisibility(eye);
    const visible = [];
    for (const m of this.chunks.values()) {
      if(m.seen===0&&!m.preview)continue;
      const x = m.x - eye[0],
        z = m.z - eye[2];
      const dist = Math.hypot(
        Math.max(0, Math.abs(x) - 8.5),
        Math.max(0, Math.abs(z) - 8.5),
      );
      if (!under && dist >= far) continue;
      // Intersect the four frustum half-spaces once per column. For a fixed
      // x,z each plane gives a lower or upper bound on section centre Y.
      let low=under?-Infinity:-far-8.5,high=under?Infinity:far+8.5;
      for(const [nx,ny,nz,pad] of planes){
        const limit=-pad-nx*x-nz*z;
        if(ny>0)low=Math.max(low,limit/ny);
        else if(ny<0)high=Math.min(high,limit/ny);
        else if(limit>0){low=Infinity;high=-Infinity;break;}
      }
      m.minY=low+eye[1];
      m.maxY=high+eye[1];
      m.drawSolid=!!m.preview?.length;
      m.drawLiquid=!!m.glassPreview?.length;
      m.liquidMask=undefined;
      if(low<=high){
        for(const r of m.ranges)if(r.y>=m.minY&&r.y<=m.maxY&&(m.seen===undefined||(m.seen&r.mask))){m.drawSolid=true;break;}
        // A preview may add layers absent from the previous mesh.
        if(!m.glassPreview){
          let mask=0;
          for(const layer of m.liquidLayers){
            const y=layer*16+8;
            if(y>=m.minY&&y<=m.maxY)mask|=1<<(layer-(meshMin(this)>>4));
          }
          // Connectivity is conservative at column granularity only. Once
          // admitted, keep all in-frustum layers, including cave boundaries.
          m.drawLiquid=!!(mask&(m.seen??-1));
          m.liquidMask=mask;
        }
      }
      if(!m.drawSolid&&!m.drawLiquid)continue;
      m.depth = dist;
      visible.push(m);
    }
    visible.sort((a, b) => a.depth - b.depth);

    gl.uniform1i(u.sky, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.uniform1i(u.sky, 0);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    // One shared quad index buffer. Ranges count triangle indices, not unique vertices.
    const needed=visible.reduce((n,m)=>Math.max(n,m.count,(m.preview?.length??0)/40*6),0);
    this.quads??=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.quads);
    if(needed>(this.indexCapacity??0)){
      const indices=new Uint32Array(6*2**Math.ceil(Math.log2(needed/6)));
      for(let j=0,v=0;j<indices.length;j+=6,v+=4){
        indices[j]=v;indices[j+1]=indices[j+4]=v+1;
        indices[j+2]=indices[j+3]=v+2;indices[j+5]=v+3;
      }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      this.indexCapacity=indices.length;
    }
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CW);
    const nowDraw=performance.now(),duration=50*this.data.video.fade;
    for (let m of visible) {
      if(!m.drawSolid)continue;
      let alpha=-1;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
      for (let i = 0; i < 3; i++)
        gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, i * 12);
      let first=0,count=0;
      for (const range of m.ranges) {
        if(range.y<m.minY||range.y>m.maxY)continue;
        if(m.seen!==undefined&&!(m.seen&range.mask))continue;
        const visibility=duration&&!m.preview?Math.min(1,(nowDraw-range.uploaded)/duration):1;
        if (count && (first + count !== range.start || visibility!==alpha)) {
          gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,4*first);
          count = 0;
        }
        if(alpha!==visibility)gl.uniform1f(u.chunkVisibility,alpha=visibility);
        if (!count) first = range.start;
        count += range.count;
      }
      if (count) gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,4*first);
      if(m.preview?.length){
        if(alpha!==1)gl.uniform1f(u.chunkVisibility,1);
        this.previewBuffer??=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,this.previewBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,m.preview,gl.STREAM_DRAW);
        for(let i=0;i<3;i++)gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
        gl.drawElements(gl.TRIANGLES,m.preview.length/40*6,gl.UNSIGNED_INT,0);
      }
    }
    gl.disable(gl.CULL_FACE);
    gl.uniform1f(u.chunkVisibility,1);
    this.animals.draw(this, eye, this.elapsed / 50, far,planes);
    this.drawChests(gl, ticks, nowDraw, duration);
    this.drawDrops(gl);
    this.drawDebris(gl,right,up,part);
    drawDragonExplosionFX(this,gl,right,up,-uniformLight(255)-.5);
    gl.enable(gl.BLEND);
    // Keep the opaque canvas alpha intact when compositing translucent surfaces.
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if(outlinedOpenDoor?.open)drawFenceSelection(this,doorBox(outlinedOpenDoor),{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    this.drawShadows(gl,eye,this.elapsed/50);
    if(otherOpenHatch)drawFenceSelection(this,trapdoorBox(hatchSibling),{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    if(selectedGate?.open)drawFenceSelection(this,gateOutline(selectedGate),{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    drawDragonDissolveEyes(this,gl);
    if(northOpenHatch)drawFenceSelection(this,trapdoorBox(hatch),{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    drawDragonDeathRays(this,gl,part);
    if(tallT)drawFenceSelection(this,wallOutline,{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    if(lowCorner)drawFenceSelection(this,wallOutline,{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    if(selectedFence)drawFenceSelection(this,this.boxes(...target,hit.id,true),{
      target,eye,right,up,forward,motion,slope,aspect,bounds:lineFogBounds,fog:envFog?envFog.color:airCol,far,
    });
    this.drawTranslucent(gl,visible,eye,nowDraw,duration);
    gl.uniform1f(u.chunkVisibility,1);
    drawCampfireSmoke(this,gl,eye,right,up,part);
    if (rain > 0 && !under) this.drawWeather(gl, eye, ticks);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.frontFace(gl.CCW);
    gl.disable(gl.CULL_FACE);
    if (!hideHand && this.health > 0&&this.pull?.id!=="minecraft:spyglass"){
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.drawHand(gl,ticks);
      this.drawHand(gl,ticks,true);
    }
    gl.disable(gl.DEPTH_TEST);
    if(this.animals.spectralGlowSpans?.length)drawSpectralGlow(this,{eye,right,up,forward,motion,slope,aspect});
    gl.bindVertexArray(null);
  }
}

if(typeof document==="undefined"){
  let t;
  const cache=new Map();
  self.onmessage=({data:d})=>{
    if(d.init){
      const data=d.init;
      for(const plant of data.plants)plants.add(plant);
      const noise=d.flat?null:new NoiseSource("0",d.nether?{generationVersion:2,dimension:"minecraft:the_nether"}:{});
      t=Object.assign(Object.create(Terrain.prototype),{data,models:new BlockModels(data),source:noise??new FlatLevelSource(data),noise,void:d.void,surface:d.surface,
        defaultColors:d.defaultColors,biomeColors:d.colors,nether:d.nether,maxY:d.nether?256:data.dimension.min_y+data.dimension.height});
      return;
    }
    try{
      t.blend=d.blend;t.cutoutLeaves=d.cutoutLeaves;t.ao=d.ao;
      if(t.noise){
        for(const key of d.evict)cache.delete(key);
        for(const [key,column] of d.chunks){
          if(column)cache.set(key,column);
          else d.chunks.set(key,cache.get(key));
        }
        t.noise.chunks=d.chunks;
        // A worker only sees this job's 3x3 neighbourhood. Resolve its keys
        // once instead of formatting coordinates for every lighting sample.
        const ox=d.coords[0]-1,oz=d.coords[1]-1;
        const columns=[],changes=[];
        for(let i=0;i<3;i++)for(let j=0;j<3;j++){
          const key=(ox+i)+","+(oz+j);
          columns.push(d.chunks.get(key));
          changes.push(d.edits.get(key));
        }
        t.block=(x,y,z)=>{
          const dx=(x>>4)-ox,dz=(z>>4)-oz;
          if(dx<0||dz<0||dx>2||dz>2)return air;
          const i=3*dx+dz;
          return changes[i]?.get(x+","+y+","+z)??t.noise.readBlock(columns[i],x,y,z);
        };
      }
      t.edits=d.edits;t.halves=d.halves;t.stairs=d.stairs;t.blockStateEdits=d.blockStateEdits??new Map();t.flow=d.flow;t.furnaces=d.furnaces;
      t.waterlogged=d.bottomSlabWater??new Set();
      const mesh=t.mesh(...d.coords);
      self.postMessage(mesh,[mesh.vertices.buffer,mesh.owners.buffer,mesh.values.buffer,mesh.liquidSections.buffer,mesh.liquidOwners.buffer,mesh.translucent?.buffer].filter(Boolean));
    }catch(e){self.postMessage({error:e.stack});}
  };
}
