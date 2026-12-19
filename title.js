import {pickVehicle,vehicleAction,saveRidingMinecart,saveRidingBoat} from "./vehicles.js";
import {saveBubbleColumnsWithDown} from "./bubble-down-worker.js";
import {nameText} from "./entity-name.js";
import {matchCrafterRecipe} from "./functional-blocks.js";
import {saveBubbleColumns} from "./bubble-block-worker.js";
import {drawMap,saveMaps} from "./maps.js";
import {saveFlatInhabited} from "./mob-inhabited-worker.js";
import {rocketData} from "./fireworks.js";
import {throwStack,isBundle,contents as bundleItems,shownCount,bundleWeight,insertBundle,takeBundle,selectedBundleItem,clearSelectedBundleItem,bundleWheelHandler} from "./bundles.js";
import {isShulker,canOpenShulker} from "./shulkers.js";
import {isBoxChest,stationKindForBlock,stationSlotLayout,stationDimensions,updateStationResult,takeStationOutput,renderStationExtras,stationTitleKey,wheelStonecutter,dragStonecutter} from "./menus.js";
import { destination,realmSource,planEntityPortal } from "./portals.js";
import { BlockModels } from "./level.js";
import { play,levels,updateRecords } from "./audio.js";
import { hudEffectSlots, inventoryEffectSlots, inventoryCanShowEffects } from "./effect-ui.js";
import { Terrain, prepare, hasFoil, glintPhase, tintedSprite } from "./terrain.js";
import { setRadius, NoiseSource } from "./noise.js";
const [lang, splashes, fragment, chars, presets, blurSource, directions] =
  await (await fetch("/data")).json();
const img = {};
await Promise.all(
  "0 1 2 3 4 5 overlay minecraft minceraft edition button button_highlighted ascii friends language accessibility inworld_menu_background menu_background tab_header_background header_separator footer_separator tab tab_highlighted tab_selected tab_selected_highlighted text_field text_field_highlighted button_disabled nonlatin_european accented"
    .split(" ")
    .map(async (name) => {
      const i = (img[name] = new Image());
      i.src = "/" + name;
      await i.decode();
    }),
);
// CubeMap.render and CubemapTextureProvider.SUFFIXES
const bg = document.querySelector("#background"),
  gui = document.querySelector("#gui");
const gl = bg.getContext("webgl2"),
  ctx = gui.getContext("2d");
const program = gl.createProgram();
function shader(type, source, target = program) {
  let s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(target, s);
}
// Inverse projection, matching rotationX(pi), rotateX(10°), rotateY(-spin).
shader(
  gl.VERTEX_SHADER,
  `#version 300 es
uniform float aspect,spin;
out vec3 texCoord0;
void main(){
 vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 gl_Position=vec4(p,0.,1.);
 vec3 d=vec3(p*vec2(aspect,1.)*tan(radians(42.5)),-1.);
 float a=radians(-190.);
 d.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*d.yz;
 d.xz=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*d.xz;
 texCoord0=d;
}`,
);
shader(
  gl.FRAGMENT_SHADER,
  fragment
    .replace(
      /^[\s\S]*?uniform/,
      "#version 300 es\nprecision highp float;\nuniform",
    )
    .replace("layout(location = 0) in", "in"),
);
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS))
  throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); // NativeImage.copyRect(..., false, true)
gl.bindTexture(gl.TEXTURE_CUBE_MAP, gl.createTexture());
[1, 3, 5, 4, 0, 2].forEach((face, i) =>
  gl.texImage2D(
    gl.TEXTURE_CUBE_MAP_POSITIVE_X + i,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    img[face],
  ),
);
gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
const spin = gl.getUniformLocation(program, "spin"),
  aspect = gl.getUniformLocation(program, "aspect");
// Screen.extractBlurredBackground -> post_effect/blur.json
const blur = gl.createProgram();
shader(
  gl.VERTEX_SHADER,
  `#version 300 es
out vec2 texCoord;
void main(){
 texCoord=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(texCoord*2.-1.,0.,1.);
}`,
  blur,
);
shader(
  gl.FRAGMENT_SHADER,
  `#version 300 es
precision highp float;
uniform sampler2D InSampler;
uniform vec2 InSize,BlurDir;
const float Radius=0.,MenuBlurRadius=5.;
in vec2 texCoord;
out vec4 fragColor;
` + blurSource.slice(blurSource.indexOf("void main()")),
  blur,
);
gl.linkProgram(blur);
if (!gl.getProgramParameter(blur, gl.LINK_STATUS))
  throw Error(gl.getProgramInfoLog(blur));
const sizeUniform = gl.getUniformLocation(blur, "InSize"),
  dirUniform = gl.getUniformLocation(blur, "BlurDir");
const buffers = [0, 1].map(() => ({
  texture: gl.createTexture(),
  frame: gl.createFramebuffer(),
}));
const depth = gl.createRenderbuffer();
function resizeBuffers(w, h) {
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  for (let { texture, frame } of buffers) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (let axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    if (frame === buffers[0].frame)
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        depth,
      );
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
function blurBackground() {
  gl.useProgram(blur);
  gl.uniform2f(sizeUniform, bg.width, bg.height);
  directions.forEach((dir, i) => {
    gl.bindFramebuffer(
      gl.FRAMEBUFFER,
      i === directions.length - 1 ? null : buffers[1 - (i % 2)].frame,
    );
    gl.bindTexture(gl.TEXTURE_2D, buffers[i % 2].texture);
    gl.uniform2fv(dirUniform, dir);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
  gl.useProgram(program);
}

// BitmapProvider. Preserve glyph ascent across all three sheets.
function font(color) {
  const c = document.createElement("canvas");
  c.width = 176;
  c.height = chars.length * 14;
  const g = c.getContext("2d");
  let row = 0;
  for (const atlas of [img.ascii, img.nonlatin_european, img.accented]) {
    const w = atlas.width / 16,
      h = w === 9 ? 12 : 8;
    for (let y = 0; y < atlas.height; y += h, row++)
      for (let x = 0; x < 16; x++)
        g.drawImage(
          atlas,
          x * w,
          y,
          w,
          h,
          x * 11 + 1,
          row * 14 + 1 + (h === 8 ? 3 : 0),
          w,
          h,
        );
  }
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
const white = font("#fff"),
  dark = font("#3f3f3f"),
  yellow = font("#ff0"),
  ochre = font("#3f3f00");
const data = white.getContext("2d").getImageData(0, 0, white.width, white.height).data;
const advances = Array.from({ length: (white.height / 14) * 16 }, (_, i) => {
  if (i === 32) return 4;
  for (let x = 8; x >= 0; x--)
    for (let y = 0; y < 12; y++)
      if (data[4 * (((i >> 4)*14 + y + 1)*white.width + (i % 16)*11 + x + 1) + 3])
        return x + 2;
  return 1;
});
// Bitmap providers are ordered nonlatin, accented, ascii. The atlas starts with ascii.
const glyphs=new Map([[" ",32]]);
chars.flat().forEach((ch,i)=>{
  if(ch!=="\0"&&!glyphs.has(ch))glyphs.set(ch,(i+256)%(chars.length*16));
});
function glyph(c){return glyphs.get(c)??63}
const effectTime=font("#808080"),effectShadow=font("#202020");
const grey = font("#a0a0a0"),
  dim = font("#282828");
function width(s) {
  return [...s].reduce((v, c) => v + (c==="\u200c"?0:advances[glyph(c)]), 0);
}
function text(s, x, y, gold = false) {
  for (let off = gold === "label" ? 0 : 1; off >= 0; off--) {
    let a = Math.round(x) + off;
    for (let c of s) {
      if(c==="\u200c")continue;
      let i = glyph(c);
      ctx.drawImage(
        gold==="duration" ? (off?effectShadow:effectTime) : gold === "label"
          ? labelFont
          : gold === "grey"
            ? off
              ? dim
              : grey
            : gold
              ? off
                ? ochre
                : yellow
              : off
                ? dark
                : white,
        (i % 16) * 11 + 1,
        (i >> 4) * 14 + 1,
        9,
        12,
        a,
        Math.round(y) + off - 3,
        9,
        12,
      );
      a += advances[i];
    }
  }
}
function drawEntityName(label,W,H){
  if(!label)return;
  const name=nameText(label.name,lang).slice(0,256);
  if(!name)return;
  const size=label.scale*H,pixels=width(name);
  ctx.save();ctx.translate(label.x*W,label.y*H);ctx.scale(size,size);
  ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(-pixels/2-1,-1,pixels+2,9);
  text(name,-pixels/2,0);ctx.restore();
}
const logo = Math.random() < 1e-4 ? img.minceraft : img.minecraft;
const list = splashes.filter((s) => /^[ -~]+$/.test(s));
const splash = list[Math.floor(Math.random() * list.length)];
let W,
  H,
  mx = -1,
  my = -1;
let guiScale=1;
const mouseX=e=>e.clientX*gui.width/(innerWidth*guiScale),mouseY=e=>e.clientY*gui.height/(innerHeight*guiScale);
gui.onmousemove = (e) => {
  mx = mouseX(e);
  my = mouseY(e);
  if(inventory&&station?.kind==="stonecutter")dragStonecutter(station,my,H,!!(e.buttons&1));
};
gui.onmouseleave = () => {
  mx = my = -1;
};
function button(x, y, w, key, size) {
  const active = mx >= x && my >= y && mx < x + w && my < y + 20;
  const source = active ? img.button_highlighted : img.button;
  if (w === 200) ctx.drawImage(source, x, y, w, 20);
  else {
    ctx.drawImage(source, 0, 0, 3, 20, x, y, 3, 20);
    ctx.drawImage(source, 3, 0, w - 6, 20, x + 3, y, w - 6, 20);
    ctx.drawImage(source, 197, 0, 3, 20, x + w - 3, y, 3, 20);
  }
  if (size) {
    let d = Math.floor((20 - size) / 2);
    ctx.drawImage(img[key], x + d, y + d, size, size);
  } else text(lang[key], x + Math.round((w - width(lang[key])) / 2), y + 6);
}
// WorldSelectionList.handleNewLevels: empty singleplayer storage opens a fresh world.
let targets = [],
  state = null,
  returned = false,
  loading = null,
  generationError = false;
const supported = (type) =>
  ["minecraft:flat", "minecraft:normal"].includes(presets[type]);
const input = document.createElement("input");
input.style.cssText = "position:fixed;left:-10000px;top:0;opacity:0";
input.maxLength = 32;
input.autocomplete = "off";
document.body.append(input);
function area(x, y, w, h, run) {
  const contains = (a, b) => a >= x && a < x + w && b >= y && b < y + h;
  if (run) targets.push({ contains, run });
  return contains(mx, my);
}
gui.onmousedown = (e) => {
  if (e.button !== 0 && !(inventory && e.button === 2))
    return;
  e.preventDefault();
  const x = mouseX(e),
    y = mouseY(e);
  const t = targets.find((a) => a.contains(x, y));
  if (!inventory) input.blur();
  if (t) {
    if (!inventory) play("ui.button.click", 0.25);
    t.run(e.shiftKey ? -1 : e.button === 2 ? 2 : 1, x, e.button, y);
  }
};
function focus(key, index) {
  delete input.dataset.anvilRename;
  input.maxLength = key === "share" ? 1230 : 32;
  state.field = key;
  input.value = state[key];
  input.focus({ preventScroll: true });
  input.setSelectionRange(index, index);
}
input.oninput = () => {
  if(input.dataset.anvilRename){
    if(anvilOpen){anvilDraft=input.value.replace(/[\x00-\x1f\x7f\u00a7]/g,"").slice(0,50);anvilResult();}
    return;
  }
  if (state) {
    state[state.field] = input.value;
    if (state.field === "search") bagRow = 0;
    if (state.field === "seed") state.parsed = parseSeed(input.value);
  }
};
// WorldOptions.parseSeed. Long.parseLong falls back to String.hashCode.
function parseSeed(s) {
  s = s.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, "");
  if (!s) return null;
  if (/^[+-]?\d+$/.test(s)) {
    let n = BigInt(s);
    if (BigInt.asIntN(64, n) === n) return n;
  }
  let h = 0;
  for (let i = 0; i < s.length; i++)
    h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return BigInt(h);
}
// Browser-specific storage backend. No access to Java-edition saves.
const prefix = "mc26.4.flat/";
let worlds = [],
  selectedWorld = null,
  scrollWorld = 0,
  saveFailed = false,
  worldId = null;
function readWorlds() {
  worlds = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key.startsWith(prefix)) continue;
    try {
      const save = JSON.parse(localStorage.getItem(key));
      if (save.format === 1) worlds.push(save);
    } catch (e) {
      console.error(e);
    }
  }
  worlds.sort((a, b) => b.time - a.time);
}
function stationHasResult(open){return ["stonecutter","grindstone","smithing","cartography_table","loom","villager"].includes(open?.kind);}
function storeWorld() {
  if (!playing) return false;
  try {
    // Saved block/vehicle slots already belong to their container. Only the cursor
    // and unsaved input slots go back to the player. A result preview is never an input.
    const inputs=furnace||scene.openChest||station?.box?[]:
      anvilOpen||stationHasResult(station)?scene.grid.slice(0,-1):scene.grid;
    const saveBubbleColumns=saveBubbleColumnsWithDown;
    const record = {
      format: 1,
      id: worldId,
      time: Date.now(),
      state: { ...state, parsed: undefined },
      edits: [...scene.edits].map(([key, v]) => [key, [...v]]),
      hotbar: scene.hotbar,
      counts: scene.counts,
      vehicles:scene.vehicles,ridingMinecart:saveRidingMinecart(scene),ridingBoat:saveRidingBoat(scene),vaults:[...scene.vaults],maps:saveMaps(scene),lastDeath:scene.lastDeath,
      spawn: scene.spawn,bedSpawn:scene.bedSpawn,dayShift:scene.dayShift,
      weather: scene.weather,
      mobInhabitedHistory: saveFlatInhabited(scene),
      flow: [...scene.flow],
      fluidTicks: [...scene.fluidTicks],
      bubbleColumns: saveBubbleColumns(scene),
      animals: [...scene.animals.all],
      deadAnimals: [...scene.animals.dead],
      mobArrows: scene.animals.arrows,
      jukeboxes:[...scene.jukeboxes],frostTicks:[...scene.frostTicks],eyes:scene.eyes,endFight:scene.endFight,crystals:scene.animals.crystals,clouds:scene.animals.clouds,
      chests: [...scene.chests],
      waterlogged: [...scene.waterlogged],
      shelfItems: [...scene.shelfItems],
      signTexts: [...scene.signTexts],signStyles:[...scene.signStyles],pots:[...scene.pots],
      placedEntities: scene.placedEntities ?? [],
      enderSlots: scene.enderSlots,
      furnaces: [...scene.furnaces],
      campfireCooking:[...scene.campfireCooking],
      components:scene.components,
      damage: scene.damage,
      halves:[...scene.halves],stairs:[...scene.stairs],blockStateEdits:[...scene.blockStateEdits],
      equipment: scene.equipment,
      storage: scene.storage,
      inputs:[scene.cursor,...inputs].filter(Boolean),
      drops: scene.drops,
      xpOrbs: scene.xpOrbs,
      falling: scene.falling,
      gravityTicks: [...scene.gravityTicks],
      dispenseTicks: [...scene.dispenseTicks],
      player: {},
    };
    for (let k of [
      "x",
      "y",
      "z",
      "yaw",
      "pitch",
      "slot",
      "flying",
      "grounded",
      "dx",
      "dy",
      "dz",
    ])
      record.player[k] = scene[k];
    record.player.time = scene.time;
    for (const k of [
      "health",
      "food",
      "saturation",
      "exhaustion",
      "hungerTicks",
      "strongHungerTicks",
      "statusEffects",
      "foodTicks",
      "airTicks",
      "fallDistance",
      "hurtTicks",
      "xp",
      "level",
    ])
      record.player[k] = scene[k];
    if(scene.frames?.length)record.portalFrames=scene.frames;
    if(scene.portalCooldown)record.portalCooldown=scene.portalCooldown;
    if(scene.end)record.end=true;
    if(scene.overworldRealm)record.overworldRealm=scene.overworldRealm;
    if(scene.endRealm)record.endRealm=scene.endRealm;
    if(scene.nether)record.nether=true;
    if(scene.otherRealm)record.otherRealm=scene.otherRealm;
    localStorage.setItem(prefix + worldId, JSON.stringify(record));
    saveFailed = false;
    return true;
  } catch (e) {
    console.error(e);
    saveFailed = true;
    return false;
  }
}
setInterval(() => {
  if (playing && !paused) storeWorld();
}, 15000);
addEventListener("pagehide", storeWorld);
function leave() {
  if (!storeWorld()) return;
  scene.builder?.close();
  updateRecords(null,true);
  playing = false;
  paused = false;
  inventory = false;
  state = null;
  returned = true;
  targets = [];
  gl.useProgram(program);
}
function singleplayer() {
  generationError = false;
  readWorlds();
  if (!worlds.length) return openFresh();
  selectedWorld = null;
  scrollWorld = 0;
  state = { list: true, query: "" };
  input.blur();
}
function join(save) {
  state = { ...save.state, parsed: parseSeed(save.state.seed) };
  enter(save);
}
function worldList(now) {
  const mid = W >> 1,
    footer = H - 52;
  tile("menu_background", 0, 0, W, H);
  tile("menu_list_background", 0, 49, W, H - 109);
  tile("header_separator", 0, 47, W, 2);
  tile("footer_separator", 0, H - 60, W, 2);
  const title = lang["selectWorld.title"];
  text(title, mid - (width(title) >> 1), 8);
  field("query", null, mid - 100, 8, 200, now);
  const shown = worlds.filter((w) =>
    w.state.name.toLowerCase().includes(state.query.toLowerCase()),
  );
  if (!shown.includes(selectedWorld)) selectedWorld = null;
  scrollWorld = Math.max(
    0,
    Math.min(scrollWorld, Math.max(0, shown.length * 36 + 8 - H + 109)),
  );
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 49, W, H - 109);
  ctx.clip();
  shown.forEach((save, i) => {
    const x = mid - 135,
      y = 53 + i * 36 - scrollWorld;
    if (y + 34 < 49 || y > H - 60) return;
    const active = selectedWorld === save,
      top = Math.max(y, 49);
    const hover = area(x, top, 270, Math.min(y + 34, H - 60) - top, (_, a) => {
      const now = performance.now();
      if (a < x + 34 || (active && now - lastClick < 250)) join(save);
      else selectedWorld = save;
      lastClick = now;
    });
    if (active) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - 2, y - 2, 274, 36);
      ctx.fillStyle = "#000";
      ctx.fillRect(x - 1, y - 1, 272, 34);
    }
    ctx.drawImage(img.unknown, x, y, 32, 32);
    if (hover)
      ctx.drawImage(
        mx < x + 34 ? img.join_highlighted : img.join,
        x,
        y,
        32,
        32,
      );
    const label = save.state.name,
      mode = lang["selectWorld.gameMode." + modeNames[save.state.mode]];
    text(label, x + 35, y + 1);
    text(
      label +
        " (" +
        new Date(save.time).toLocaleString("en-US", {
          dateStyle: "short",
          timeStyle: "short",
        }) +
        ")",
      x + 35,
      y + 12,
      "grey",
    );
    text(
      mode + ", " + lang["selectWorld.version"] + " 26.4",
      x + 35,
      y + 21,
      "grey",
    );
  });
  ctx.restore();
  action(
    mid - 154,
    footer,
    150,
    lang["selectWorld.select"],
    () => join(selectedWorld),
    !!selectedWorld,
  );
  action(mid + 4, footer, 150, lang["selectWorld.create"], openFresh);
  for (const [i, key] of [
    "selectWorld.edit",
    "selectWorld.delete",
    "selectWorld.recreate",
    "gui.back",
  ].entries()) {
    action(
      mid - 154 + i * 79,
      footer + 24,
      71,
      lang[key],
      i === 3
        ? cancel
        : i === 2
          ? () => {
              state = {
                ...selectedWorld.state,
                tab: 0,
                resolvedSeed: undefined,
              };
              focus("name", state.name.length);
            }
          : null,
      i === 3 || (i === 2 && !!selectedWorld),
    );
  }
}
let lastClick = 0;

function openFresh() {
  generationError = false;
  state = {
    tab: 0,
    name: lang["selectWorld.newWorld"],
    seed: "",
    parsed: null,
    mode: 0,
    difficulty: 2,
    commands: null,
    type: 0,
    structures: true,
    bonus: false,
  };
  focus("name", state.name.length);
}
function cancel() {
  input.blur();
  state = null;
  returned = true;
}
function tab(i) {
  input.blur();
  state.tab = i;
}
document.addEventListener("keydown", (e) => {
  if(crossing){
    if(e.key==="Escape"){
      crossing.source?.close();if(scene.noise)scene.noise.suspended=false;crossing=null;scene.last=0;pause();
    }
    return;
  }
  if(optionsOpen){if(e.key==="Escape")backOptions();return;}
  if (playing) return playKey(e);
  if (loading) {
    if (e.key === "Escape") cancelLoading();
    return;
  }
  if (!state) return;
  if (editor) {
    if (e.key === "Escape") flatPage(editor === "presets" ? "layers" : null);
    return;
  }
  if (e.key === "Escape") {
    e.preventDefault();
    if (!state.list && worlds.length) singleplayer();
    else cancel();
  } else if (state.list) {
    if (e.key === "Enter" && selectedWorld) join(selectedWorld);
  } else if (e.ctrlKey && /^[123]$/.test(e.key)) {
    e.preventDefault();
    tab(+e.key - 1);
  } else if (e.ctrlKey && e.key === "Tab") {
    e.preventDefault();
    tab((state.tab + (e.shiftKey ? 2 : 1)) % 3);
  }
});
function tile(name, x, y, w, h) {
  if (w <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ctx.createPattern(img[name], "repeat");
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
// Nine-slice sprites with a tiled center. All here retain native height.
function sprite(name, x, y, w, b) {
  const s = img[name],
    h = s.height;
  ctx.drawImage(s, 0, 0, b, h, x, y, b, h);
  for (let i = b; i < w - b; i += s.width - 2 * b) {
    let n = Math.min(w - b - i, s.width - 2 * b);
    ctx.drawImage(s, b, 0, n, h, x + i, y, n, h);
  }
  ctx.drawImage(s, s.width - b, 0, b, h, x + w - b, y, b, h);
}
function action(x, y, w, label, run, enabled = true) {
  const hover = area(x, y, w, 20, enabled && run);
  sprite(
    !enabled ? "button_disabled" : hover ? "button_highlighted" : "button",
    x,
    y,
    w,
    3,
  );
  text(
    label,
    x + Math.round((w - width(label)) / 2),
    y + 6,
    enabled ? false : "grey",
  );
}
function field(key, label, x, y, w, now) {
  if (label) text(lang[label], x, y);
  y += 13;
  const value = state[key],
    focused = document.activeElement === input && state.field === key;
  const end = focused
    ? input.selectionDirection === "backward"
      ? input.selectionStart
      : input.selectionEnd
    : value.length;
  const pos = (n) => width(value.slice(0, n));
  const scroll =
    key === "share" && !focused ? 0 : Math.max(0, pos(end) - w + 11);
  area(x, y, w, 20, (_, a) => {
    let i = 0;
    while (i < value.length && pos(i + 1) <= a - x - 4 + scroll) i++;
    focus(key, i);
  });
  sprite(focused ? "text_field_highlighted" : "text_field", x, y, w, 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, y + 1, w - 8, 18);
  ctx.clip();
  const left = x + 4 - scroll;
  if (!value && key === "query")
    text(lang["gui.selectWorld.search"], left, y + 6, "grey");
  if (!value && key === "seed")
    text(lang["selectWorld.seedInfo"], left, y + 6, "grey");
  text(value, left, y + 6);
  if (focused) {
    if (input.selectionStart !== input.selectionEnd) {
      ctx.globalCompositeOperation = "difference";
      ctx.fillStyle = "#fff";
      ctx.fillRect(
        left + pos(input.selectionStart),
        y + 5,
        pos(input.selectionEnd) - pos(input.selectionStart),
        11,
      );
    } else if (Math.floor(now / 300) % 2 === 0) {
      if (end === value.length && end < 32) text("_", left + pos(end), y + 6);
      else {
        ctx.fillStyle = "#d0d0d0";
        ctx.fillRect(left + pos(end) - 1, y + 5, 1, 11);
      }
    }
  }
  ctx.restore();
}
const modeNames = ["survival", "hardcore", "creative"],
  difficultyNames = ["peaceful", "easy", "normal", "hard"];
const onOff = (v) => lang[v ? "options.on" : "options.off"];
const pair = (label, value) =>
  lang["options.generic_value"].replace("%s", lang[label]).replace("%s", value);
function createScreen(now) {
  const s = state,
    hardcore = s.mode === 1,
    commands = !hardcore && (s.commands ?? s.mode === 2);
  const mid = Math.floor(W / 2),
    top = (h) => 24 + Math.floor((H - 33 - 24 - h) / 6);
  tile("tab_header_background", 0, 0, W, 24);
  tile("menu_background", 0, 24, W, H - 24);
  const span = Math.min(400, W) - 28,
    even = (n) => Math.ceil(Math.floor(n) / 2) * 2;
  const tw = even(span / 3),
    left = even((W - span) / 2);
  tile("header_separator", 0, 22, left, 2);
  tile("header_separator", left + 3 * tw, 22, W - left - 3 * tw, 2);
  ["game", "world", "more"].forEach((name, i) => {
    const x = left + i * tw,
      selected = i === s.tab,
      hover = area(x, 0, tw, 24, () => tab(i));
    sprite(
      "tab" + (selected ? "_selected" : "") + (hover ? "_highlighted" : ""),
      x,
      0,
      tw,
      2,
    );
    const label = lang["createWorld.tab." + name + ".title"],
      a = x + Math.floor((tw - width(label)) / 2);
    if (selected) {
      tile("menu_background", x + 2, 2, tw - 4, 22);
      ctx.fillStyle = "white";
      ctx.fillRect(a, 22, width(label), 1);
    }
    text(label, a, selected ? 8 : 9);
  });
  if (s.tab === 0) {
    let y = top(117),
      x = mid - 105;
    field("name", "selectWorld.enterName", x + 1, y, 208, now);
    action(
      x,
      y + 41,
      210,
      pair(
        "selectWorld.gameMode",
        lang["selectWorld.gameMode." + modeNames[s.mode]],
      ),
      (d) => (s.mode = (s.mode + 3 + d) % 3),
    );
    action(
      x,
      y + 69,
      210,
      pair(
        "options.difficulty",
        lang[
          "options.difficulty." + difficultyNames[hardcore ? 3 : s.difficulty]
        ],
      ),
      (d) => (s.difficulty = (s.difficulty + 4 + d) % 4),
      !hardcore,
    );
    action(
      x,
      y + 97,
      210,
      pair("selectWorld.allowCommands", onOff(commands)),
      () => (s.commands = !commands),
      !hardcore,
    );
  } else if (s.tab === 1) {
    let y = top(113),
      x = mid - 155;
    const type = presets[s.type].split(":")[1];
    action(
      x,
      y,
      150,
      pair("selectWorld.mapType", lang["generator.minecraft." + type]),
      (d) => (s.type = (s.type + presets.length + d) % presets.length),
    );
    action(
      x + 160,
      y,
      150,
      lang["selectWorld.customizeType"],
      flatEdit,
      type === "flat",
    );
    field("seed", "selectWorld.enterSeed", x, y + 28, 308, now);
    text(lang["selectWorld.mapFeatures"], x, y + 75);
    action(
      x + 266,
      y + 69,
      44,
      onOff(s.structures),
      () => (s.structures = !s.structures),
    );
    text(lang["selectWorld.bonusItems"], x, y + 99);
    action(
      x + 266,
      y + 93,
      44,
      onOff(!hardcore && s.bonus),
      () => (s.bonus = !s.bonus),
      !hardcore,
    );
  } else {
    ["gameRules", "experiments", "dataPacks"].forEach((key, i) =>
      action(mid - 105, top(76) + 28 * i, 210, lang["selectWorld." + key]),
    );
  }
  tile("footer_separator", 0, H - 35, W, 2);
  action(
    mid - 154,
    H - 27,
    150,
    lang["selectWorld.create"],
    enter,
    supported(state.type),
  );
  action(
    mid + 4,
    H - 27,
    150,
    lang["gui.cancel"],
    worlds.length ? singleplayer : cancel,
  );
  if (generationError) {
    const message =
      "Could not load terrain. Check the launcher window and retry.";
    text(message, Math.max(6, (W - width(message)) >> 1), H - 44);
  }
}

let scene = null,
  playing = false,
  paused = false,
  hideHud = false;
const assets = await prepare();
assets.data.signPixels=line=>{
  const pixels=[];
  let x=-Math.floor(width(line)/2);
  for(const char of line){
    const i=glyph(char);
    for(let v=0;v<12;v++)for(let u=0;u<9;u++)
      if(data[4*(((i>>4)*14+v+1)*white.width+(i%16)*11+u+1)+3]>127)pixels.push([x+u,v]);
    x+=advances[i];
  }
  return pixels;
};
let optionsOpen=false,lastFrame=0,videoScroll=0,dragSlider=null;
const skinParts=["cape","jacket","left_sleeve","right_sleeve","left_pants_leg","right_pants_leg","hat"];
const video=assets.data.video={leftHanded:false,glintSpeed:.5,glintStrength:.75,attackIndicator:1,vignette:true,blend:2,fade:15,cloudRange:128,weatherRadius:10,particles:0,cutoutLeaves:true,filtering:0,mipmaps:4,anisotropy:2,gamma:50,ao:true,entityShadows:true,distance:0,fov:70,clouds:2,fps:120,scale:0,bob:true,notice:1,damageTilt:1,fovEffect:1,panorama:100,hideSplash:false,hideLightningFlashes:false};
const stored=JSON.parse(localStorage.getItem("video26")||"{}");
for(const [k,min,max] of [["attackIndicator",0,2],["blend",0,7],["fade",0,40],["cloudRange",2,128],["clouds",0,2],["weatherRadius",3,10],["particles",0,2],["filtering",0,2],["anisotropy",1,3],["mipmaps",0,4],["gamma",0,100],["distance",2,12],["fov",30,110],["fps",0,250],["scale",0,6]])
 if(Number.isInteger(stored[k])&&stored[k]>=min&&stored[k]<=max)video[k]=stored[k];
for(const key of ["leftHanded",...skinParts,"vignette","bob","hideSplash","hideLightningFlashes","ao","entityShadows","cutoutLeaves"])if(typeof stored[key]==="boolean")video[key]=stored[key];
for(const [key,max] of [["glintSpeed",1],["glintStrength",1],["damageTilt",1],["fovEffect",1],["panorama",100]])if(Number.isFinite(stored[key])&&stored[key]>=0&&stored[key]<=max)video[key]=stored[key];
if(stored.notice>=.5&&stored.notice<=10)video.notice=Number(stored.notice);
if(typeof stored.clouds==="boolean")video.clouds=stored.clouds?2:0;
const afExt=gl.getExtension("EXT_texture_filter_anisotropic");
const maxAF=afExt?Math.min(3,Math.floor(Math.log2(gl.getParameter(afExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))):0;
if(!maxAF&&video.filtering===2)video.filtering=0;
if(maxAF)video.anisotropy=Math.min(maxAF,video.anisotropy);
setRadius(video.distance||8);
let directAccess=false;
function openOptions(){directAccess=false;optionsOpen="main";videoScroll=0;}
function backOptions(){dragSlider=null;optionsOpen=optionsOpen!=="main"&&!directAccess?"main":false;directAccess=false;}
function saveVideo(){
 setRadius(video.distance||8);
 localStorage.setItem("video26",JSON.stringify(video));
}
window.addEventListener("mousemove",e=>dragSlider?.(mouseX(e)));
window.addEventListener("mouseup",()=>{dragSlider=null;});
function slider(x,y,label,value,min,max,change,w=150){
 const hover=area(x,y,w,20,change&&((_,pos)=>{
   dragSlider=p=>change(Math.round(min+Math.min(1,Math.max(0,(p-x-4)/(w-8)))*(max-min)));
   dragSlider(pos);
 }));
 sprite("slider",x,y,w,2);
 const handle=hover&&change?"slider_handle_highlighted":"slider_handle";
 ctx.drawImage(img[handle],x+Math.floor((w-8)*(value-min)/(max-min)),y,8,20);
 text(label,x+Math.round((w-width(label))/2),y+6,change?false:"grey");
}
function optionsMenu(){
 targets=[];
 const mid=W>>1,sub=optionsOpen!=="main";
 tile(playing?"inworld_menu_background":"menu_background",0,0,W,H);
 const title=lang[optionsOpen==="skinCustomisation"?"options.skinCustomisation.title":optionsOpen==="accessibility"?"options.accessibility.title":optionsOpen==="sounds"?"options.sounds.title":sub?"options.videoTitle":"options.title"];
 text(title,mid-(width(title)>>1),12);
 if(!sub){
   // OptionsScreen: HeaderAndFooterLayout(61,33), 37px header group.
   slider(mid-154,29,genericOption("options.fov",video.fov===70?lang["options.fov.min"]:video.fov===110?lang["options.fov.max"]:video.fov),video.fov,30,110,v=>{video.fov=v;saveVideo()});
   action(mid+4,29,150,lang["options.online"],null,false);
   const top=Math.min(91,H-33-120);
   ["skinCustomisation","sounds","video","controls","language","chat","resourcepack","accessibility","telemetry","credits_and_attribution"].forEach((k,i)=>{
     const open=["skinCustomisation","video","sounds","accessibility"].includes(k)?()=>{optionsOpen=k;videoScroll=0;}:null;
     action(mid-154+(i%2)*158,top+24*Math.floor(i/2),150,lang["options."+k],open,!!open);
   });
 }else videoMenu(mid);
 if(optionsOpen==="accessibility"){
   action(mid-154,H-27,150,lang["options.accessibility.link"],null,false);
   action(mid+4,H-27,150,lang["gui.done"],backOptions);
 }else action(mid-100,H-27,200,lang["gui.done"],backOptions);
}
function genericOption(key,value){return lang["options.generic_value"].replace("%s",lang[key]).replace("%s",value);}
function videoMenu(mid){
 const sounds=optionsOpen==="sounds";
 const h=H-66,total=optionsOpen==="skinCustomisation"?108:optionsOpen==="accessibility"?8+13*25:sounds?8+9*25:8+18+36*2+25*18;
 const limit=Math.max(0,total-h);
 videoScroll=Math.min(limit,Math.max(0,videoScroll));
 let y=37-Math.round(videoScroll);
 tile("menu_list_background",0,33,W,h);
 tile("header_separator",0,31,W,2);
 tile("footer_separator",0,H-33,W,2);
 ctx.save();ctx.beginPath();ctx.rect(0,33,W,h);ctx.clip();
 function heading(key){
   if(key!=="display")y+=18;
   const str=lang["options.video."+key+".header"];
   let x=mid-Math.floor((width(str)+str.length)/2),start=x;
   for(const c of str){text(c,x,y);text(c,x+1,y);x+=width(c)+1;}
   ctx.fillStyle="white";ctx.fillRect(start,y+9,x-start,1);y+=18;
 }
 function row(keys){
   keys.forEach((key,i)=>{
     const x=mid-155+i*160,k="options."+key;
     if(y+20<=33||y>=H-33)return;
     const val=v=>genericOption(k,v);
     if(key==="mainHand"){
       action(x,y,150,val(lang[video.leftHanded?"options.mainHand.left":"options.mainHand.right"]),()=>{
         video.leftHanded=!video.leftHanded;saveVideo();
       });
     }else if(key.startsWith("modelPart.")){
       const part=key.slice(10);
       action(x,y,150,val(onOff(video[part]!==false)),()=>{video[part]=video[part]===false;saveVideo()});
     }else if(key==="notifications.display_time"){
       slider(x,y,val(lang["options.multiplier"].replace("%s",video.notice.toFixed(1))),
          video.notice*10,5,100,v=>{video.notice=v/10;saveVideo()});
     } else if(key==="glintSpeed"||key==="glintStrength"){
       const n=Math.round(video[key]*100);
       slider(x,y,val(n?n+"%":lang["options.off"]),n,0,100,v=>{video[key]=v/100;saveVideo()});
     } else if(key==="damageTiltStrength"){
       const n=Math.round(video.damageTilt*100);
       slider(x,y,val(n?n+"%":lang["options.off"]),n,0,100,v=>{video.damageTilt=v/100;saveVideo()});
     } else if(key==="viewBobbing"||key==="hideSplashTexts"){
       const field=key==="viewBobbing"?"bob":"hideSplash";
       action(x,y,150,val(onOff(video[field])),()=>{video[field]=!video[field];saveVideo()});
     } else if(key==="fovEffectScale"||key==="accessibility.panorama_speed"){
       const effect=key==="fovEffectScale",amount=effect?video.fovEffect*100:video.panorama;
       slider(x,y,val(effect&&!amount?lang["options.off"]:Math.floor(amount+.00001)+"%"),
         effect?Math.sqrt(amount/100)*100:amount,0,100,n=>{
           if(effect)video.fovEffect=(n/100)**2;else video.panorama=n;
           saveVideo();
         });
     } else if(key==="biomeBlendRadius"){
       slider(x,y,val(lang[k+"."+(2*video.blend+1)]),video.blend,0,7,v=>{
         if(video.blend===v)return;
         video.blend=v;saveVideo();if(playing&&scene?.noise)scene.rebuildLighting();
       });
     } else if(key==="attackIndicator"){
       const mode=["options.off","options.attack.crosshair","options.attack.hotbar"][video.attackIndicator];
       action(x,y,150,val(lang[mode]),()=>{video.attackIndicator=(video.attackIndicator+1)%3;saveVideo()});
     } else if(key==="vignette"){
       action(x,y,150,val(onOff(video.vignette)),()=>{video.vignette=!video.vignette;saveVideo()});
     } else if(key==="hideLightningFlashes"){
       action(x,y,150,val(onOff(video.hideLightningFlashes)),()=>{video.hideLightningFlashes=!video.hideLightningFlashes;saveVideo()});
     } else if(key==="chunkFade"){
       const label=video.fade?lang[k+".seconds"].replace("%s",(video.fade/20).toFixed(2)):lang[k+".none"];
       slider(x,y,label,video.fade,0,40,v=>{video.fade=v;saveVideo()});
     } else if(key==="renderCloudsDistance"){
       slider(x,y,val(lang["options.chunks"].replace("%s",video.cloudRange)),video.cloudRange,2,128,v=>{video.cloudRange=v;saveVideo()});
     } else if(key==="weatherRadius"){
       slider(x,y,val(lang["options.blocks"].replace("%s",video.weatherRadius)),video.weatherRadius,3,10,v=>{video.weatherRadius=v;saveVideo()});
     } else if(key==="particles"){
       action(x,y,150,val(lang[k+"."+["all","decreased","minimal"][video.particles]]),direction=>{
         video.particles=(video.particles+direction+3)%3;saveVideo();
       });
     } else if(key==="mipmapLevels"){
       slider(x,y,val(video.mipmaps||lang["options.off"]),video.mipmaps,0,4,v=>{video.mipmaps=v;saveVideo()});
     } else if(key==="textureFiltering"){
       const mode=["none","rgss","anisotropic"][video.filtering];
       action(x,y,150,lang[k+"."+mode],()=>{video.filtering=(video.filtering+1)%(maxAF?3:2);saveVideo()});
     } else if(key==="maxAnisotropy"){
       const label=val(lang["options.multiplier"].replace("%s",String(2**video.anisotropy)));
       if(video.filtering===2&&maxAF>1)slider(x,y,label,video.anisotropy,1,maxAF,v=>{video.anisotropy=v;saveVideo()});
       else action(x,y,150,label,null,false);
     } else if(key==="gamma"){
       const n=video.gamma,word=n===0?"min":n===50?"default":n===100?"max":null;
       slider(x,y,val(word?lang["options.gamma."+word]:String(n)),n,0,100,v=>{video.gamma=v;saveVideo()});
     } else if(key==="entityShadows"){
       action(x,y,150,val(onOff(video.entityShadows)),()=>{video.entityShadows=!video.entityShadows;saveVideo()});
     } else if(key==="ao"||key==="cutoutLeaves"){
       action(x,y,150,val(onOff(video[key])),()=>{video[key]=!video[key];saveVideo();if(playing)scene?.rebuildLighting()});
     } else if(key==="renderDistance"){
       const n=video.distance||(scene?.noise||!playing?8:6);
       slider(x,y,val(lang["options.chunks"].replace("%s",n)),n,2,12,v=>{
         if(video.distance===v)return;
         video.distance=v;saveVideo();scene?.noise?.trim(scene);
       });
     } else if(key==="framerateLimit"){
       slider(x,y,val(video.fps?lang["options.framerate"].replace("%s",video.fps):lang["options.framerateLimit.max"]),video.fps/10||26,1,26,v=>{video.fps=v===26?0:v*10;saveVideo()});
     } else if(key==="guiScale"){
       action(x,y,150,val(video.scale||lang["options.guiScale.auto"]),dir=>{
         const n=Math.max(1,Math.floor(Math.min(bg.width/320,bg.height/240)))+1;
         video.scale=(video.scale+dir+n)%n;saveVideo();W=0;
       });
     } else if(key==="renderClouds"){
       action(x,y,150,val(lang[["options.off","options.clouds.fast","options.clouds.fancy"][video.clouds]]),dir=>{
         video.clouds=(video.clouds+dir+3)%3;saveVideo();
       });
     } else if(key==="fullscreen"){
       action(x,y,150,val(onOff(!!document.fullscreenElement)),()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();},document.fullscreenEnabled);
     } else action(x,y,150,lang[k],null,false);
   });y+=25;
 }
 function pairs(keys){for(let i=0;i<keys.length;i+=2)row(keys.slice(i,i+2));}
 if(optionsOpen==="skinCustomisation"){
   pairs([...skinParts.map(part=>"modelPart."+part),"mainHand"]);
 }else if(optionsOpen==="accessibility"){
   pairs(["narrator","controls","showSubtitles","accessibility.high_contrast",
    "accessibility.menu_background_blurriness","accessibility.text_background_opacity",
    "accessibility.text_background","chat.opacity","chat.line_spacing","chat.delay_none",
    "notifications.display_time","viewBobbing","screenEffectScale","fovEffectScale",
    "darknessEffectScale","damageTiltStrength","glintSpeed","glintStrength","hideLightningFlashes",
    "darkMojangStudiosBackgroundColor","accessibility.panorama_speed","hideSplashTexts",
    "accessibility.narrator_hotkey","rotateWithMinecart","accessibility.high_contrast_block_outline"]);
 } else if(sounds){
   const sound=(key,x,w)=>{
     const n=levels[key]??100;
     slider(x,y,genericOption("soundCategory."+key,n?n+"%":lang["options.off"]),n,0,100,v=>{
       levels[key]=v;localStorage.setItem("audio26",JSON.stringify(levels));
     },w);
   };
   sound("master",mid-155,310);y+=25;
   ["music","record","weather","block","hostile","neutral","player","ambient","voice","ui"].forEach((key,i)=>{
     sound(key,mid-155+160*(i%2),150);if(i%2)y+=25;
   });
   action(mid-155,y,310,genericOption("options.audioDevice",lang["options.audioDevice.default"]),null,false);y+=25;
   pairs(["showSubtitles","directionalAudio","music_frequency","musicToast"]);
 }else{
 heading("display");
 slider(mid-155,y,lang["options.fullscreen.unavailable"],0,0,1,null,310);y+=25;
 pairs(["framerateLimit","vsync","inactivityFpsLimit","guiScale","fullscreen","exclusiveFullscreen","gamma","graphicsApi","preferDXGIPresent.experimental"]);
 heading("quality");
 action(mid-155,y,310,lang["options.graphics.preset"],null,false);y+=25;
 pairs(["biomeBlendRadius","renderDistance","prioritizeChunkUpdates","simulationDistance","ao","renderClouds","particles","mipmapLevels","entityShadows","entityDistanceScaling","accessibility.menu_background_blurriness","renderCloudsDistance","cutoutLeaves","weatherRadius","textureFiltering","maxAnisotropy","improvedFog","improvedTransparency"]);
 heading("preferences");
 pairs(["autosaveIndicator","vignette","attackIndicator","chunkFade"]);
 }
 ctx.restore();
 for(const target of targets){const hit=target.contains;target.contains=(x,y)=>y>=33&&y<H-33&&hit(x,y);}
 if(limit>0){
   const x=mid+158,thumb=Math.max(32,Math.floor(h*h/total));
   ctx.fillStyle="black";ctx.fillRect(x,33,6,h);
   ctx.drawImage(img.scroll_bar,x,33+Math.floor(videoScroll/limit*(h-thumb)),6,thumb);
 }
}

Object.assign(img, assets.images);
// CreateFlatWorldScreen and PresetFlatWorldScreen
let editor = null,
  draft,
  layerSelection = -1,
  presetSelection = -1,
  listOffset = 0;
const iconsModel = new BlockModels(assets.data);
function flatEdit() {
  draft = structuredClone(state.flatSettings ?? assets.data.settings);
  flatPage("layers");
}
function flatPage(page) {
  editor = page;
  layerSelection = presetSelection = -1;
  listOffset = 0;
  input.blur();
  if (page === "presets") state.share = flatString(draft);
}
function flatString(set) {
  return (
    set.layers
      .map((l) => (l.height === 1 ? "" : l.height + "*") + l.block)
      .join(",") +
    ";" +
    set.biome
  );
}
function parseLayers(s) {
  const name = (n) => (n.includes(":") ? n : "minecraft:" + n);
  let [parts, b = "plains"] = s.trim().split(";");
  const biome = name(b);
  if (!assets.data.biomes[biome]) return null;
  const layers = [];
  let remaining = assets.data.dimension.height;
  for (const part of parts.split(",")) {
    const match = /^(?:(\d+)\*)?([a-z0-9_:]+)$/.exec(part);
    if (!match) return null;
    const block = name(match[2]),
      height = Math.min(remaining, Number(match[1] ?? 1));
    if ((!assets.data.states[block] && block !== "minecraft:water") || !height)
      return null;
    layers.push({ block, height });
    remaining -= height;
  }
  if (
    layers.some(
      (v, i) =>
        (v.block === "minecraft:air" &&
          (biome !== "minecraft:the_void" || layers.length !== 1)) ||
        (v.block === "minecraft:snow" &&
          (v.height !== 1 || i !== layers.length - 1)) ||
        (v.block === "minecraft:water" && i !== layers.length - 1),
    )
  )
    return null;
  return { layers, biome };
}
function flatMenu(now) {
  const mid = W >> 1,
    picker = editor === "presets",
    top = picker ? 80 : 33,
    bottom = H - (picker ? 37 : 64);
  const rows = picker
    ? Object.entries(assets.data.flat)
    : draft.layers.slice().reverse();
  const heading =
    lang[
      picker
        ? "createWorld.customize.presets.title"
        : "createWorld.customize.flat.title"
    ];
  tile("menu_background", 0, 0, W, H);
  tile("menu_list_background", 0, top, W, bottom - top);
  tile("header_separator", 0, top - 2, W, 2);
  tile("footer_separator", 0, bottom, W, 2);
  text(heading, mid - (width(heading) >> 1), picker ? 8 : 12);
  if (picker) {
    text(lang["createWorld.customize.presets.share"], 51, 30, "grey");
    text(lang["createWorld.customize.presets.list"], 51, 68, "grey");
    field("share", null, 50, 27, W - 100, now);
    const parsed = parseLayers(state.share);
    action(
      mid - 155,
      H - 28,
      150,
      lang["createWorld.customize.presets.select"],
      () => {
        draft = parsed;
        flatPage("layers");
      },
      !!parsed,
    );
    action(mid + 5, H - 28, 150, lang["gui.cancel"], () => flatPage("layers"));
  } else {
    action(
      mid - 154,
      H - 54,
      150,
      lang["createWorld.customize.flat.removeLayer"],
      () => {
        draft.layers.splice(draft.layers.length - layerSelection - 1, 1);
        layerSelection = -1;
      },
      layerSelection >= 0,
    );
    action(mid + 4, H - 54, 150, lang["createWorld.customize.presets"], () =>
      flatPage("presets"),
    );
    action(
      mid - 154,
      H - 30,
      150,
      lang["gui.done"],
      () => {
        state.flatSettings = draft;
        flatPage(null);
      },
      rows.length > 0,
    );
    action(mid + 4, H - 30, 150, lang["gui.cancel"], () => flatPage(null));
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, W, bottom - top);
  ctx.clip();
  const left = mid - 110;
  listOffset = Math.max(
    0,
    Math.min(
      listOffset,
      Math.max(0, rows.length * 24 + (picker ? 8 : 21) - (bottom - top)),
    ),
  );
  const start = top + 4 - listOffset;
  if (!picker) {
    const h = lang["createWorld.customize.flat.height"],
      label = lang["createWorld.customize.flat.tile"];
    text(label, left, start);
    text(h, left + 220 - width(h), start);
    ctx.fillStyle = "white";
    ctx.fillRect(left, start + 8, width(label), 1);
    ctx.fillRect(left + 220 - width(h), start + 8, width(h), 1);
  }
  rows.forEach((row, i) => {
    const y = start + i * 24 + (picker ? 0 : 13);
    if (y >= bottom || y + 22 < top) return;
    const yy = Math.max(top, y);
    area(left, yy, 220, Math.min(y + 22, bottom) - yy, () => {
      if (!picker) {
        layerSelection = i;
        return;
      }
      presetSelection = i;
      state.share = flatString(row[1].settings);
    });
    if (i === (picker ? presetSelection : layerSelection)) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(left - 2, y - 2, 224, 24);
      ctx.fillStyle = "#000";
      ctx.fillRect(left - 1, y - 1, 222, 22);
    }
    const id = picker ? row[1].display : row.block;
    ctx.drawImage(img.slot, left, y, 18, 18);
    if (id === "minecraft:water")
      ctx.drawImage(img.water_bucket, left + 2, y + 2, 16, 16);
    else if (assets.data.states[id]) drawItem(id, left + 2, y + 2);
    else ctx.drawImage(img[id.slice(10)], left + 2, y + 2, 16, 16);
    text(
      picker
        ? lang["flat_world_preset.minecraft." + row[0]]
        : id === "minecraft:water"
          ? lang["item.minecraft.water_bucket"]
          : itemName(id),
      left + 23,
      y + 6,
    );
    if (!picker) {
      const key =
        "createWorld.customize.flat.layer" +
        (!i ? ".top" : i === rows.length - 1 ? ".bottom" : "");
      const h = lang[key].replace("%s", row.height + "");
      text(h, left + 220 - width(h), y + 6);
    }
  });
  ctx.restore();
}

let inventory = false,
  bagTab = 0,
  bagRow = 0,

  hoverStack = null,
  hoverSlot = null,
  hoverIndex = -1,
  dragScroll = false;
const groups = Object.keys(assets.data.tabs);
const searchItems = [
  ...new Set([
    ...assets.data.tabs["itemGroup.search"],
    ...Object.values(assets.data.tabs).flat(),
    ...assets.data.handheld,
    ...Object.keys(assets.data.icons),
  ]),
];
const itemName = (id) =>
  lang[id.replace("minecraft:", "block.minecraft.")] ??
  lang[id.replace("minecraft:", "item.minecraft.")] ??
  id;
const creativeStacks=assets.data.creativeStacks;
const searchStacks=creativeStacks["itemGroup.search"].slice();
const listed=new Set(searchStacks.map(s=>s.id));
for(const id of searchItems)if(!listed.has(id))searchStacks.push({id});
function stackName(id,c) {
  const custom=c?.custom_name??c?.["minecraft:custom_name"];
  if(custom!=null)return nameText(custom,lang);
  const name=lang[c?.item_name?.translate]??itemName(id);
  if(!c)return name;
  const potion=c.potion_contents?.potion??c.potion;
  if(typeof potion==="string"){
    const effect=potion.replace(/^minecraft:/,"").replace(/^(long|strong)_/,"");
    return lang["item.minecraft."+id.slice(10)+".effect."+effect]??name;
  }
  const ench=Object.entries(c.stored_enchantments??{})[0];
  const effect=c.suspicious_stew_effects?.[0]?.id;
  const detail=ench?(lang["enchantment.minecraft."+ench[0]]??ench[0])+" "+(lang["enchantment.level."+ench[1]]??ench[1]):
    c.instrument?lang["instrument.minecraft."+c.instrument.slice(10)]:
    c.painting_variant?lang["painting.minecraft."+c.painting_variant.slice(10)+".title"]:
    effect?lang["effect.minecraft."+effect.slice(10)]:
    id==="minecraft:ominous_bottle"?lang["enchantment.level."+((c.ominous_bottle_amplifier??0)+1)]:
    c.fireworks?.flight_duration;
  return detail?name+" ("+detail+")":name;
}
const labelFont = font("#404040");
function bagSelect(i) {
  input.blur();
  bagTab = i;
  bagRow = 0;
  if (i === 6) {
    state.search = "";
    focus("search", 0);
  }
}
function usingCreativeBag() {
  return scene.creative && !scene.openChest && !tableOpen && !furnace && !anvilOpen && !station;
}
const scrollBundleSelection=bundleWheelHandler();
let hoveredBundle=null;
function rememberBundleHover(stack){
  if(!isBundle(stack?.id)||!bundleItems(stack).length)stack=null;
  if(hoveredBundle?.components!==stack?.components)clearSelectedBundleItem(hoveredBundle);
  return hoveredBundle=stack;
}
function screenBundleHover(){
  const slot=usingCreativeBag()&&bagTab!==13?hoverIndex:hovered;
  return rememberBundleHover(!signOpen&&slot>=0?stackAt(slot):null);
}
function closeBag() {
  rememberBundleHover(null);
  if (!usingCreativeBag()) returnInputs();
  inventory = false;
  scene.cursor=null;
  input.blur();delete input.dataset.anvilRename;
  dragScroll = false;
  targets = [];
  resume();
}
const savedBars=JSON.parse(localStorage.getItem("creativeHotbars26")||"[]");
function barEmpty(index){return !savedBars[index]?.some(Boolean);}
function creativeBar(index,save){
  if(save){
    savedBars[index]=Array.from({length:9},(_,i)=>stackAt(i));
    localStorage.setItem("creativeHotbars26",JSON.stringify(savedBars));
    scene.bedMessage=null;scene.barNotice=lang["inventory.hotbarSaved"].replace("%1$s","X").replace("%2$s",index+1);
    scene.barUntil=scene.time+60;
  }else{
    for(let i=0;i<9;i++)putStack(i,savedBars[index]?.[i]??null);
  }
}
function items() {
  if(bagTab===13)return [];
  if(bagTab===5)return Array.from({length:81},(_,i)=>{
    const row=Math.floor(i/9);
    return barEmpty(row)?(i%9===row?{id:"minecraft:paper"}:null):savedBars[row][i%9];
  });
  if (bagTab !== 6) return creativeStacks[groups[bagTab]];
  const s = state.search.toLowerCase();
  if(items.last===s)return items.cached;
  items.last=s;
  return items.cached=searchStacks.filter(
    ({id,components}) => stackName(id,components).toLowerCase().includes(s) || id.includes(s) || components?.potion_contents?.potion?.includes(s),
  );
}
function tip(str,second=null) {
  const idx=hovered>=0?hovered:hoverIndex;
  const stack=inventory&&idx>=0?stackAt(idx):null;
  const bag=isBundle(stack?.id),items=bag?bundleItems(stack):[];
  const shown=shownCount(items.length),overflow=shown<items.length;
  const rows=Math.ceil((shown+Number(overflow))/4);
  const extra=(second?12:0)+(bag?rows*24+21:0);
  const w = Math.max(width(str),second?width(second):0,bag?96:0),
    x = Math.floor(mx + 12 + w + 4 > W ? mx - 12 - w : mx + 12),
    y = Math.floor(Math.min(H - 14-extra, Math.max(4, my - 12)));
  for (const [tex, b] of [
    [img.tooltip_bg, 9],
    [img.tooltip_frame, 10],
  ]) {
    const a = [0, b, 100 - b, 100],
      dx = [0, b, w + 24 - b, w + 24],
      dy = [0, b, 32+extra-b, 32+extra];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        ctx.drawImage(
          tex,
          a[i],
          a[j],
          a[i + 1] - a[i],
          a[j + 1] - a[j],
          x - 12 + dx[i],
          y - 12 + dy[j],
          dx[i + 1] - dx[i],
          dy[j + 1] - dy[j],
        );
  }
  text(str, x, y);
  if(second)text(second,x,y+12);
  if(bag){
    const sx=x+Math.floor((w-96)/2),sy=y+(second?24:12);
    const sprite=name=>img["container/bundle/"+name];
    for(let i=0;i<shown;i++){
      const v=items[i],j=shown-1-i,a=sx+j%4*24,b=sy+Math.floor(j/4)*24;
      const selected=i===selectedBundleItem(stack);
      ctx.drawImage(sprite(selected?"slot_highlight_back":"slot_background"),a,b,24,24);
      drawItem(v.id,a+4,b+4,v.damage,null,v.components);
      if(v.n>1)text(String(v.n),a+21-width(String(v.n)),b+13);
      if(selected)ctx.drawImage(sprite("slot_highlight_front"),a,b,24,24);
    }
    if(overflow)text("+"+items.slice(shown).reduce((s,v)=>s+v.n,0),sx+74,sy+56);
    const fill=Math.min(94,Math.floor(94*(bundleWeight(stack,maxStack)-4)/64));
    const by=sy+rows*24+4;
    if(fill>0)ctx.drawImage(sprite(fill===94?"bundle_progressbar_full":"bundle_progressbar_fill"),sx+1,by+1,fill,11);
    ctx.drawImage(sprite("bundle_progressbar_border"),sx,by,96,13);
  }
}
// InventoryMenu and CraftingMenu. Indices 0..8 mirror the hotbar.
let furnace = null,
  furnaceKind = "furnace",
  tableOpen = false,
  hovered = -1;
let anvilOpen = null,
  station = null,
  signOpen = null;
let anvilCost=0,anvilDraft="",anvilOnlyRename=false,anvilMaterials=0;
function resetAnvilDraft(stack){
  anvilDraft=stack?stackName(stack.id,stack.components):"";
  if(input.dataset.anvilRename)input.value=anvilDraft;
}
function focusAnvilName(){
  if(!anvilOpen||!scene.grid[0])return;
  input.maxLength=50;input.dataset.anvilRename="1";input.value=anvilDraft;
  input.focus({preventScroll:true});input.setSelectionRange(anvilDraft.length,anvilDraft.length);
}
function drawAnvilName(x,y){
  const enabled=!!scene.grid[0];
  ctx.drawImage(enabled?img.anvil_text_field:img.anvil_text_field_disabled,x+59,y+20,110,16);
  if(!enabled)return;
  area(x+59,y+20,110,16,focusAnvilName);
  const focused=document.activeElement===input&&!!input.dataset.anvilRename;
  const caret=focused?(input.selectionEnd??anvilDraft.length):anvilDraft.length;
  const scroll=Math.max(0,width(anvilDraft.slice(0,caret))-99);
  ctx.save();ctx.beginPath();ctx.rect(x+62,y+21,103,14);ctx.clip();
  text(anvilDraft,x+62-scroll,y+26);
  if(focused&&Math.floor(performance.now()/300)%2===0){
    ctx.fillStyle="#fff";ctx.fillRect(x+62+width(anvilDraft.slice(0,caret))-scroll,y+23,1,10);
  }
  ctx.restore();
}
function anvilResult() {
  if (!anvilOpen) return;
  const a = scene.grid[0], b = scene.grid[1];
  scene.grid[2]=null;
  anvilCost=0;anvilOnlyRename=false;anvilMaterials=0;
  if(!a)return;
  const wanted=anvilDraft.trim()?anvilDraft:null;
  const oldName=a.components?.custom_name??a.components?.["minecraft:custom_name"];
  const rename=wanted!=null?wanted!==stackName(a.id,a.components):oldName!=null;
  const components={...a.components};
  if(rename){
    delete components["minecraft:custom_name"];
    if(wanted==null)delete components.custom_name;
    else components.custom_name={text:wanted};
  }
  if(!b){
    if(rename){
      anvilOnlyRename=true;
      anvilCost=Math.min(39,1+(a.components?.repair_cost??a.components?.["minecraft:repair_cost"]??0));
      scene.grid[2]={...a,components};
    }
    return;
  }
  const book="minecraft:enchanted_book",usingBook=b.id===book;
  const max=assets.data.stats[a.id]?.[1];
  const material=max&&assets.data.anvilRepairItems?.[a.id]?.includes(b.id);
  if(material){
    const damage=a.damage??0,quarter=Math.floor(max/4);
    if(!damage||!quarter)return;
    anvilMaterials=Math.min(b.n,Math.ceil(damage/quarter));
    const prior=(a.components?.repair_cost??a.components?.["minecraft:repair_cost"]??0);
    const other=b.components?.repair_cost??b.components?.["minecraft:repair_cost"]??0;
    anvilCost=prior+other+anvilMaterials+(rename?1:0);
    if(anvilCost>=40&&!scene.creative)return;
    delete components["minecraft:repair_cost"];
    components.repair_cost=Math.max(prior,other)*2+1;
    scene.grid[2]={...a,damage:Math.max(0,damage-quarter*anvilMaterials),components};
    return;
  }
  if(!usingBook&&(!max||a.id!==b.id))return;
  const c=components,other=b.components??{};
  let damage=a.damage??0,price=0;
  if(!usingBook){
    const repaired=Math.max(0,damage+(b.damage??0)-max-Math.floor(max*.12));
    if(repaired<damage){price+=2;damage=repaired;}
  }
  const key=a.id===book?"stored_enchantments":"enchantments";
  const levels={...(c[key]??c.enchantments)};
  const incoming=other.stored_enchantments??other.enchantments??{};
  const defs=assets.data.vaultEnchants;
  let applied=false;
  for(const [name,n] of Object.entries(incoming)){
    const def=defs[name];
    if(!def)continue;
    let valid=scene.creative||a.id===book||def.supported.includes(a.id);
    for(const old of Object.keys(levels)){
      if(old!==name&&(def.exclusive.includes(old)||defs[old]?.exclusive.includes(name))){
        valid=false;price++;
      }
    }
    if(!valid)continue;
    const prev=levels[name]??0;
    levels[name]=Math.min(def.max_level,prev===n?n+1:Math.max(prev,n));
    price+=levels[name]*(usingBook?Math.max(1,Math.floor(def.anvil_cost/2)):def.anvil_cost);
    applied=true;
  }
  if(!applied&&(usingBook||Object.keys(incoming).length))return;
  if(!price&&!rename)return;
  if(applied){c[key]=levels;if(a.id===book)delete c.enchantments;}
  const first=c.repair_cost??c["minecraft:repair_cost"]??0,second=other.repair_cost??other["minecraft:repair_cost"]??0;
  anvilOnlyRename=!price&&rename;
  anvilCost=anvilOnlyRename?Math.min(39,first+second+1):first+second+(a.n>1?40:price)+(rename?1:0);
  if(anvilCost>=40&&!scene.creative)return;
  delete c["minecraft:repair_cost"];
  c.repair_cost=anvilOnlyRename?Math.max(first,second):Math.max(first,second)*2+1;
  scene.grid[2]={...a,n:anvilOnlyRename?a.n:1,damage,components:c};
}
function openAnvil(pos) {
  anvilOpen = pos;input.blur();delete input.dataset.anvilRename;resetAnvilDraft(null);
  station = null;
  furnace = null;
  pause();
  inventory = true;
  tableOpen = false;
  hovered = -1;
  scene.grid = [null, null, null];
}
function openStation(kind, pos) {
  const dims = stationDimensions({ kind });
  const box = dims.persistent ? scene.chests.get(pos.join(",")) : null;
  if (dims.persistent && !box) return;
  station = { kind, pos, box, selected: 0, options: [], effect: null };
  anvilOpen = null;
  furnace = null;
  pause();
  inventory = true;
  tableOpen = false;
  hovered = -1;
  targets = [];
  scene.grid = box ? box.slots : Array(stationSlotLayout(station).length).fill(null);
  scene.cursor = null;
}
function openVehicleStorage(v){
  openStorage(false);
  scene.grid=v.slots;
  if(v.slots.length===5)station={kind:"hopper",box:v,pos:[v.x,v.y,v.z].map(Math.floor),selected:0,options:[]};
  else scene.openChest=[v];
  scene.vehicleInventory=null;
}
function openEnder(pos) {
  openStorage(false);
  scene.openChest = [{ barrel: true, ender: true, cell: pos, slots: scene.enderSlots }];
  scene.grid = scene.enderSlots;
}
function openStorage(table, pos = null, kind = "furnace") {
  anvilOpen = null;
  station = null;
  furnace = pos ? scene.furnaceAt(pos) : null;
  furnaceKind = kind;
  pause();
  inventory = true;
  tableOpen = table;
  hovered = -1;
  targets = [];
  scene.grid = furnace ? furnace.slots : Array(table ? 9 : 4).fill(null);
  scene.cursor = null;
}
function maxStack(id) {
  if(assets.data.stats[id])return assets.data.stats[id][0];
  return id === "minecraft:bucket"
    ? 16
    : assets.data.tools[id] || id?.endsWith("_bucket")
      ? 1
      : 64;
}
function fitsEquipment(i,s){
  if(i>=100&&i<104&&!scene.creative&&stackAt(i)?.components?.enchantments?.binding_curse)return false;
  if(scene.openChest?.[0]?.shulker&&i>=36&&i<63&&isShulker(s?.id))return false;
  if(i<100||!s||i===104)return true;
  return s.n===1 && assets.data.gear[i-100]?.includes(s.id);
}
function stackAt(i) {
  if(i>=100)return scene.equipment[i-100];
  if (i < 9)
    return scene.hotbar[i]
      ? {
          id: scene.hotbar[i],
          n: scene.counts[i] || 1,
          components:scene.components[i]??undefined,
          damage: scene.damage[i],
        }
      : null;
  return i < 36 ? scene.storage[i - 9] : scene.grid[i - 36];
}
function putStack(i, s) {
  if(i>=100){scene.equipment[i-100]=s;return;}
  if (i < 9) {
    scene.hotbar[i] = s?.id ?? null;
    scene.counts[i] = s?.n ?? 0;
    scene.components[i]=s?.components;
    scene.damage[i] = s?.damage ?? 0;
  } else if (i < 36) scene.storage[i - 9] = s;
  else {
    scene.grid[i - 36] = s;
    if(anvilOpen&&i===36)resetAnvilDraft(s);
    if(station?.kind==="crafter")scene.notifyDispense(station.pos);
    if (scene.openChest)
      scene.openChest[Math.floor((i - 36) / 27)].slots[(i - 36) % 27] = s;
  }
}
function moveStack(s, first = 0, end = 36) {
  if (!s) return null;
  let left = s.n;
  for (const merge of [true, false])
    for (let i = first; i < end; i++) {
      if(i>=36&&station?.kind==="crafter"&&station.box.disabledSlots?.[i-36])continue;
      const dest = stackAt(i);
      if (merge ? !sameStack(dest,s) : !!dest) continue;
      const n = dest?.n ?? 0,
        take = Math.min(maxStack(s.id) - n, left);
      if (take) putStack(i, { ...s, n: n + take });
      if (!(left -= take)) return null;
    }
  return { ...s, n: left };
}
function returnInputs() {
  if (scene.openChest) {
    for (const box of scene.openChest) box.changed = scene.time;
    const shulker=scene.openChest[0];
    if(shulker?.barrel)scene.barrelOpen(shulker,false);
    if(shulker?.shulker)scene.localSound("block.shulker_box.close",shulker.cell,.5,1);
    scene.openChest = null;
    scene.grid = [];
  }
  if (furnace) {
    scene.grid = [];
    furnace = null;
  }
  if (anvilOpen) {
    for (let i = 0; i < 2; i++) if (scene.grid[i]) {
      const left=moveStack(scene.grid[i]);
      if(left)throwStack(scene,left);
      scene.grid[i]=null;
    }
    scene.grid = [];
    anvilOpen = null;
  }
  if (station) {
    const dims = stationDimensions(station);
    if (!dims.persistent) {
      const hasOut=stationHasResult(station);
      const count = hasOut ? scene.grid.length - 1 : scene.grid.length;
      for(let i=0;i<count;i++)if(scene.grid[i]){
        const rest=moveStack(scene.grid[i]);
        if(rest)throwStack(scene,rest);
        scene.grid[i]=null;
      }
    }
    scene.grid = [];
    station = null;
  }
  for (const stack of [scene.cursor, ...scene.grid]) {
    const rest = moveStack(stack);
    if (rest)
      for (let i = 0; i < rest.n; i++)
        scene.drops.push({
          id: rest.id,
          components: rest.components,
          damage: rest.damage,
          x: scene.x,
          y: scene.y + 1.32,
          z: scene.z,
          dx: 0,
          dy: 0.2,
          dz: 0,
          age: 0,
          bob: 0,
        });
  }
  scene.grid = [];
  scene.cursor = null;
  tableOpen = false;
}
function specialCraft(stacks,grid){
 const count=id=>stacks.filter(s=>s.id==="minecraft:"+id).length;
 const [a,b]=stacks, len=stacks.length;
 const result=(id,components,n=1)=>({id:"minecraft:"+id,n,components});
 const tags=assets.data.specialTags;
 const dyes=stacks.filter(t=>tags.dyes.includes(t.id)).map(t=>t.id.slice(10,-4));
 const base=stacks.filter(t=>!tags.dyes.includes(t.id));
 if(len===2 && a.id===b.id && a.n===1 && b.n===1){
   const max=assets.data.stats[a.id]?.[1];
   if(max)return {id:a.id,n:1,damage:Math.max(0,(a.damage||0)+(b.damage||0)-max-Math.floor(max*.05))};
 }
 if(dyes.length && base.length===1){
   const t=base[0];
   if(t.id==="minecraft:firework_star")return {...t,n:1,components:{...t.components,fade:dyes}};
   if(assets.data.dyeable.includes(t.id))return {...t,n:1,components:{...t.components,dyes}};
 }
 if(count("paper")===1 && count("gunpowder")>=1 && count("gunpowder")<=3 && len===1+count("gunpowder")+count("firework_star"))
   return result("firework_rocket",{fireworks:rocketData(assets.data,{flight:count("gunpowder"),stars:stacks.filter(t=>t.id==="minecraft:firework_star").map(t=>t.components)})},3);
 if(count("gunpowder")===1 && dyes.length){
   const shapes=base.filter(t=>tags.skulls.includes(t.id)||["feather","fire_charge","gold_nugget"].includes(t.id.slice(10)));
   if(shapes.length<=1 && count("diamond")<=1 && count("glowstone_dust")<=1 && base.length===1+shapes.length+count("diamond")+count("glowstone_dust"))
     return result("firework_star",{dyes,shape:shapes[0]?.id,trail:!!count("diamond"),twinkle:!!count("glowstone_dust")});
 }
 const banner=stacks.find(t=>tags.banners.includes(t.id));
 if(len===2 && banner && count("shield")===1 && !stacks.find(t=>t.id==="minecraft:shield").components?.banner)
   return {...stacks.find(t=>t.id==="minecraft:shield"),n:1,components:{banner:banner.id,patterns:banner.components?.patterns}};
 if(len===2 && banner && a.id===b.id && !!a.components?.patterns?.length !== !!b.components?.patterns?.length)
   return {...(a.components?.patterns?.length?a:b),n:1};
 if(len>=2 && count("map")===len-1 && count("filled_map")===1)
   return {...stacks.find(t=>t.id==="minecraft:filled_map"),n:len};
 if(len===9 && count("paper")===8 && grid[4].id==="minecraft:filled_map" && !grid[4].components?.locked && (grid[4].components?.scale??0)<4)
   return result("filled_map",{...grid[4].components,scale:(grid[4].components?.scale??0)+1});
 if(len>1 && count("written_book")===1 && count("writable_book")===len-1){
   const book=stacks.find(t=>t.id==="minecraft:written_book");
   if(book.components?.pages && (book.components.generation||0)<2)
     return result("written_book",{...book.components,generation:(book.components.generation||0)+1},len-1);
 }
 return null;
}
const recipeIndex=new Map();
for(const recipe of assets.data.recipes){
 const [w,slots]=recipe;
 const key=w? w*10+slots.length/w : slots.length;
 if(!recipeIndex.has(key))recipeIndex.set(key,[]);
 recipeIndex.get(key).push(recipe);
}
function sameStack(a,b){
 return a?.id===b?.id && JSON.stringify(a?.components)===JSON.stringify(b?.components);
}

function resultStack() {
  const grid = scene.grid,
    dim = Math.sqrt(grid.length);
  const cells = grid.flatMap((s, i) => (s ? [i] : []));
  if (!cells.length) return null;
  const xs = cells.map((i) => i % dim),
    ys = cells.map((i) => Math.floor(i / dim));
  const x = Math.min(...xs),
    y = Math.min(...ys),
    width = Math.max(...xs) - x + 1,
    height = Math.max(...ys) - y + 1;
  for(const key of [width*10+height,cells.length])
  for (const [w, slots, id, n, components,kind] of recipeIndex.get(key)??[]) {
    if (w) {
      if (width !== w || slots.length !== w * height) continue;
      const match = (mirror) =>
        slots.every((choices, i) => {
          const col = mirror ? w - 1 - (i % w) : i % w;
          const stack = grid[(y + Math.floor(i / w)) * dim + x + col];
          return choices ? choices.includes(stack?.id) : !stack;
        });
      if (!match(false) && !match(true)) continue;
    } else {
      if (slots.length !== cells.length) continue;
      const match = (i, used) =>
        i === slots.length ||
        cells.some(
          (k) =>
            !(used & (1 << k)) &&
            slots[i].includes(grid[k].id) &&
            match(i + 1, used | (1 << k)),
        );
      if (!match(0, 0)) continue;
    }
    if(kind==="crafting_transmute"){
      const source=grid.find(t=>t && slots[0].includes(t.id) && t.id!==id);
      if(!source)continue;
      return {...source,id,n};
    }
    if(kind==="crafting_decorated_pot")return {id,n,components:{sides:grid.filter(Boolean).map(t=>t.id)}};
    if(kind==="crafting_imbue")return {id,n,components:grid[4].components};
    return components?{id,n,components}:{ id, n };
  }
  return specialCraft(grid.filter(Boolean),grid);
}
function takeCraft(shift) {
  const s = resultStack();
  if (!s) return;
  do {
    if (shift) {
      let room = 0;
      for (let i = 0; i < 36; i++) {
        const t = stackAt(i);
        room += !t ? maxStack(s.id) : sameStack(t,s) ? maxStack(s.id) - t.n : 0;
      }
      if (room < s.n) break;
      moveStack(s);
    } else {
      const t = scene.cursor;
      if (t && (!sameStack(t,s) || t.n + s.n > maxStack(s.id))) return;
      scene.cursor = { ...s, n: s.n + (t?.n ?? 0) };
    }
    scene.grid = scene.grid.map(t=>{
      if(!t)return null;
      if(t.id==="minecraft:written_book" || (t.id===s.id && t.components?.patterns?.length))return t;
      const back=t.id.endsWith("_bucket")?"minecraft:bucket":t.id==="minecraft:honey_bottle"?"minecraft:glass_bottle":null;
      if(t.n===1)return back?{id:back,n:1}:null;
      if(back && moveStack({id:back,n:1}))scene.drops.push({id:back,x:scene.x,y:scene.y+1,z:scene.z,dx:0,dy:.2,dz:0,age:0,bob:0});
      return {...t,n:t.n-1};
    });
  } while (shift && sameStack(resultStack(),s));
}
function slotClick(i, button) {
  if(button===-1)clearSelectedBundleItem(stackAt(i));
  if(scene.openChest?.[0]?.shulker){
    if(i<36&&button===-1&&isShulker(stackAt(i)?.id))return;
    if(i>=36&&!fitsEquipment(i,scene.cursor))return;
  }
  if(i>=100&&!fitsEquipment(i,scene.cursor))return;
  if(button===-1&&i<36&&!scene.openChest&&!tableOpen&&!furnace&&!anvilOpen&&!station){
    const stack=stackAt(i);
    if(stack)for(let k=100;k<104;k++){
      if(!stackAt(k)&&fitsEquipment(k,stack)){putStack(k,stack);putStack(i,null);return;}
    }
  }
  if (scene.openChest && button === -1) {
    const s = stackAt(i);
    if (s)
      putStack(
        i,
        i < 36 ? moveStack(s, 36, 36 + scene.grid.length) : moveStack(s),
      );
    return;
  }
  if (anvilOpen) {
    if(i===38)anvilResult();
    const t = stackAt(i);
    if (i === 38) {
      if(!t||!anvilCost||(!scene.creative&&scene.level<anvilCost))return;
      if(button===-1){
        let capacity=0;
        for(let slot=0;slot<36;slot++){
          const there=stackAt(slot);
          if(!there||sameStack(there,t))capacity+=maxStack(t.id)-(there?.n??0);
        }
        if(capacity<t.n)return;
        if(moveStack(t))return;
        putStack(i,null);
      }else if(!scene.cursor){
        scene.cursor=t;putStack(i,null);
      }else return;
      if(!scene.creative){
        const fraction=scene.xp/scene.xpForLevel(scene.level);
        scene.level-=anvilCost;
        scene.xp=Math.floor(fraction*scene.xpForLevel(scene.level));
      }
      putStack(36,null);
      if(!anvilOnlyRename){
        const count=anvilMaterials||1,add=scene.grid[1];
        scene.grid[1]=add?.n>count?{...add,n:add.n-count}:null;
      }
      anvilResult();
      const [ax, ay, az] = anvilOpen, aid = scene.block(ax, ay, az);
      if (!scene.creative && Math.random() < 0.12) {
        const next = aid === "minecraft:anvil" ? "minecraft:chipped_anvil" : aid === "minecraft:chipped_anvil" ? "minecraft:damaged_anvil" : "minecraft:air";
        const st = scene.blockStateEdits.get(anvilOpen.join());
        scene.setBlock(ax, ay, az, next, true, undefined, undefined, next === "minecraft:air" ? null : st ? { ...st, id: next } : null);
        scene.patchBlock(ax, ay, az);
        scene.localSound(next === "minecraft:air" ? "block.anvil.destroy" : "block.anvil.use", [ax + 0.5, ay + 0.5, az + 0.5], 1, 1);
        if (next === "minecraft:air") closeBag();
      } else {
        scene.localSound("block.anvil.use", [ax + 0.5, ay + 0.5, az + 0.5], 1, 1);
      }
      return;
    }
    if (i < 36 && t && button === -1) {
      const moved = moveStack(t, 36, 38);
      putStack(i, moved);
      anvilResult();
      return;
    }
  }
  if (station) {
    const t = stackAt(i);
    if(station.kind==="crafter"&&i>=36&&i<45&&!t&&(button===0||button===2)){
      const disabled=station.box.disabledSlots??=[];
      if(disabled[i-36]||!scene.cursor){
        const was=!!disabled[i-36];disabled[i-36]=!was;
        scene.notifyDispense(station.pos);play("ui.button.click",.4,was?1:.75);
        if(!scene.cursor)return;
      }
    }
    const hasOut=stationHasResult(station);
    const outSlot = 36 + scene.grid.length - 1;
    if (hasOut && i === outSlot) {
      takeStationOutput(station, scene, assets, i, button === -1, moveStack, putStack);
      return;
    }
    if (i < 36 && t && button === -1) {
      const end = hasOut ? outSlot : 36 + scene.grid.length;
      putStack(i, moveStack(t, 36, end));
      updateStationResult(station, scene, assets);
      return;
    }
    if (i >= 36 && t && button === -1) {
      putStack(i, moveStack(t));
      updateStationResult(station, scene, assets);
      return;
    }
  }
  if (furnace) {
    const t = stackAt(i);
    if (i === 38) {
      if (!t) return;
      if (furnace.xp > 0) { scene.addXp?.(furnace.xp); furnace.xp = 0; }
      if (button === -1) putStack(i, moveStack(t));
      else if (
        !scene.cursor ||
        (scene.cursor.id === t.id && scene.cursor.n + t.n <= 64)
      ) {
        scene.cursor = { id: t.id, n: t.n + (scene.cursor?.n ?? 0) };
        putStack(i, null);
      }
      return;
    }
    if (i === 37 && scene.cursor && scene.cursor.id!=="minecraft:bucket" && !assets.data.fuel[scene.cursor.id]) return;
    if (i < 36 && t && button === -1) {
      const book = furnaceKind === "blast_furnace" ? assets.data.blasting : furnaceKind === "smoker" ? assets.data.smoking : assets.data.smelting;
      const dest = book?.[t.id]
        ? 36
        : assets.data.fuel[t.id]
          ? 37
          : 0;
      if (dest) {
        putStack(i, moveStack(t, dest, dest + 1));
        return;
      }
    }
  }
  const s = stackAt(i),
    c = scene.cursor;
  if(button===0&&!c&&isBundle(s?.id))clearSelectedBundleItem(s);
  if((button===0||button===2)&&(i<36||i===104||scene.openChest&&i<100)){
    const cursorBag=isBundle(c?.id);
    const bag=cursorBag?c:isBundle(s?.id)?s:null,other=cursorBag?s:c;
    if(bag&&((button===0&&other)||(button===2&&!other))){
      let next=null;
      if(other){
        const n=insertBundle(bag,other,maxStack);
        play(n?"item.bundle.insert":"item.bundle.insert_fail",1,1);
        if(other.n)next=other;
      }else{
        next=takeBundle(bag);
        if(next)play("item.bundle.remove_one",1,1);
      }
      putStack(i,cursorBag?next:bag);
      scene.cursor=cursorBag?bag:next;
      return;
    }
  }
  if (button === -1 && s) {
    putStack(
      i,
      i >= 36 ? moveStack(s) : i < 9 ? moveStack(s, 9, 36) : moveStack(s, 0, 9),
    );
    return;
  }
  // FurnaceFuelSlot accepts an empty bucket manually, with a slot cap of one.
  // Empty buckets still aren't fuel (including quick-move from inventory).
  if(furnace&&i===37&&c?.id==="minecraft:bucket"){
    if(button===-1||s&&(sameStack(s,c)||c.n!==1))return;
    putStack(i,{...c,n:1});
    scene.cursor=s??(c.n>1?{...c,n:c.n-1}:null);
    return;
  }
  if (!c) {
    if (!s) return;
    const take = button === 2 ? Math.ceil(s.n / 2) : s.n;
    scene.cursor = { ...s, n: take };
    putStack(i, s.n > take ? { ...s, n: s.n - take } : null);
  } else if (!s || (sameStack(s,c) && maxStack(c.id) > 1)) {
    const n = s?.n ?? 0,
      take = Math.min(maxStack(c.id) - n, button === 2 ? 1 : c.n);
    putStack(i, { ...c, n: n + take });
    scene.cursor = c.n > take ? { ...c, n: c.n - take } : null;
  } else {
    scene.cursor = s;
    putStack(i, c);
  }
  if (station) updateStationResult(station, scene, assets);
}
// InventoryScreen's entity portrait. Orthographic projection of the wide player skin.
// DyedItemColor.applyDyes preserves the average peak intensity of the dyes.
function dyedRGB(components){
  const explicit=components?.["minecraft:dyed_color"]??components?.dyed_color;
  if(Number.isInteger(explicit))return explicit;
  const colors=(components?.dyes??[]).map(id=>assets.data.dyeRGB[id]).filter(Number.isInteger);
  if(!colors.length)return null;
  let intensity=0;
  const total=[0,0,0];
  for(const color of colors){
    const rgb=[color>>16&255,color>>8&255,color&255];
    intensity+=Math.max(...rgb);
    rgb.forEach((v,i)=>total[i]+=v);
  }
  const channels=total.map(v=>Math.floor(v/colors.length));
  const peak=Math.max(...channels);
  return channels.reduce((rgb,v)=>(rgb<<8)|Math.floor(v*(intensity/colors.length)/peak),0);
}
const armorSheets=new Map(),trimSheets=new Map(),portraitBakedFoil=new WeakSet();
function trimLayer(id,components,portrait=false){
  const trim=components?.["minecraft:trim"]??components?.trim;
  if(!trim)return null;
  // Smithing stores short IDs; only the item icon resolves them to the atlas registry.
  const iconKey=value=>!portrait&&typeof value==="string"&&!value.includes(":")?"minecraft:"+value:value;
  const variant=assets.data.trims[id]?.[iconKey(trim.material)];
  const pattern=assets.data.trimPatterns[iconKey(trim.pattern)];
  if(!variant||!pattern)return null;
  const [icon,palette]=variant;
  const group=id.endsWith("_leggings")?"humanoid_leggings":"humanoid";
  const name=portrait?"trims/entity/"+group+"/"+pattern:icon;
  const key=name+":"+palette;
  if(trimSheets.has(key))return trimSheets.get(key);
  function pixels(source){
    const sheet=document.createElement("canvas");
    sheet.width=source.width;sheet.height=source.height;
    const g=sheet.getContext("2d");
    g.drawImage(source,0,0);
    return [sheet,g,g.getImageData(0,0,sheet.width,sheet.height)];
  }
  const base=pixels(img["palettes/trim_base"])[2].data;
  const colors=pixels(img[palette])[2].data;
  const [sheet,g,frame]=pixels(img[name]),data=frame.data;
  const rgb=(a,i)=>a[i]*65536+a[i+1]*256+a[i+2];
  const indices=new Map();
  for(let i=0;i<base.length;i+=4)if(base[i+3])indices.set(rgb(base,i),i);
  for(let i=0;i<data.length;i+=4){
    const j=indices.get(rgb(data,i));
    if(j===undefined||!data[i+3])continue;
    data.set(colors.subarray(j,j+3),i);
    data[i+3]*=colors[j+3]/255;
  }
  g.putImageData(frame,0,0);
  sheet.trimKey=key;
  if(trimSheets.size>=128)trimSheets.delete(trimSheets.keys().next().value);
  trimSheets.set(key,sheet);
  return sheet;
}
function armorSheet(stack){
  if(!stack)return;
  const layers=assets.data.armorLayers[stack.id];
  if(!layers)return;
  const trim=trimLayer(stack.id,stack.components,true);
  const dye=dyedRGB(stack.components),key=stack.id+":"+dye+":"+trim?.trimKey;
  if(!armorSheets.has(key)){
    const sheet=document.createElement("canvas");
    sheet.width=64;sheet.height=32;
    const g=sheet.getContext("2d");
    for(const [name,color] of layers)
      g.drawImage(color===null?img[name]:tintedSprite(img[name],dye??color),0,0);
    if(trim)g.drawImage(trim,0,0);
    if(armorSheets.size>=64)armorSheets.delete(armorSheets.keys().next().value);
    armorSheets.set(key,sheet);
  }
  const plain=armorSheets.get(key);
  if(!video.glintStrength||!hasFoil(assets.data,stack.id,stack.components))return plain;
  // Armor uses a different texture and UV scale than flat inventory items.
  if(!plain.shiny){
    plain.shiny=document.createElement("canvas");
    plain.shiny.width=64;plain.shiny.height=32;
    portraitBakedFoil.add(plain.shiny);
  }
  const g=plain.shiny.getContext("2d");
  g.globalCompositeOperation="copy";
  g.drawImage(plain,0,0);
  paintFoil(g,0,0,64,32,plain,[],true);
  return plain.shiny;
}
function portrait(x, y, creative=false) {
  const cx=x+(creative?89:50.5),cy=y+(creative?27.5:43),
    scale=(creative?20:30)/16;
  const turn = (Math.atan((mx - cx) / 40) * Math.PI) / 9;
  const pitch =
    (Math.atan((my - (cy + (0.9 + 0.0625 - 1.62) * scale * 16)) / 40) * Math.PI) / 9;
  ctx.save();
  ctx.beginPath();
  if(creative)ctx.rect(x+73,y+6,32,43);else ctx.rect(x + 26, y + 8, 49, 70);
  ctx.clip();
  const faces = [];
  function cube(X, Y, w, h, d, u, v, head = false, pad = 0, sheet=img.player_skin,mirror=false) {
    const yaw = head ? turn * 2 : turn,
      tilt = head ? pitch : 0;
    function point(a, b, c) {
      const dx = a * (w / 2 + pad),
        dy = b * (h / 2 + pad),
        dz = c * (d / 2 + pad);
      const z = dz * Math.cos(tilt) - dy * Math.sin(tilt);
      const px = X * Math.cos(turn) + dx * Math.cos(yaw) + z * Math.sin(yaw);
      const pz = -X * Math.sin(turn) - dx * Math.sin(yaw) + z * Math.cos(yaw);
      const py = Y + dy * Math.cos(tilt) + dz * Math.sin(tilt);
      return [
        cx + px * scale,
        cy + scale * (py * Math.cos(pitch) + pz * Math.sin(pitch)),
        pz * Math.cos(pitch) - py * Math.sin(pitch),
      ];
    }
    function face(A, B, C, s, t, W, H) {
      const a = point(...A),
        b = point(...B),
        c = point(...C);
      const ax = (b[0] - a[0]) / W,
        ay = (b[1] - a[1]) / W,
        bx = (c[0] - a[0]) / H,
        by = (c[1] - a[1]) / H;
      const nz=ax*by-ay*bx;
      if(nz<=0.001)return;
      let shade=1;
      if(!creative&&!portraitBakedFoil.has(sheet)){
        // GuiEntityRenderer uses Lighting.Entry.ENTITY_IN_UI. Recover the
        // GUI-space normal from the same projected face, scaling Z like XY.
        const az=(b[2]-a[2])*scale/W,bz=(c[2]-a[2])*scale/H;
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,n=Math.hypot(nx,ny,nz);
        const l0=(.2*nx-ny+nz)/(Math.sqrt(2.04)*n),l1=(-.2*nx-ny)/(Math.sqrt(1.04)*n);
        shade=Math.min(1,.4+.6*(Math.max(0,l0)+Math.max(0,l1)));
      }
      faces.push({
        depth: (b[2] + c[2]) / 2,
        paint() {
          ctx.save();
          if(shade<1)ctx.filter="brightness("+shade+")";
          ctx.transform(ax, ay, bx, by, a[0], a[1]);
          if(mirror){ctx.translate(W,0);ctx.scale(-1,1);}
          ctx.drawImage(sheet, s, t, W, H, 0, 0, W, H);
          ctx.restore();
        },
      });
    }
    face([-1, -1, 1], [1, -1, 1], [-1, 1, 1], u + d, v + d, w, h);
    face([-1, -1, -1], [-1, -1, 1], [-1, 1, -1], u, v + d, d, h);
    face([1, -1, 1], [1, -1, -1], [1, 1, 1], u + d + w, v + d, d, h);
    face([-1, -1, -1], [1, -1, -1], [-1, -1, 1], u + d, v, w, d);
    face([-1, 1, 1], [1, 1, 1], [-1, 1, -1], u + d + w, v, w, d);
  }
  for (const [a, b, w, h, d, u, v, U, V, head] of [
    [-2, 10, 4, 12, 4, 0, 16, 0, 32],
    [2, 10, 4, 12, 4, 16, 48, 0, 48],
    [0, -2, 8, 12, 4, 16, 16, 16, 32],
    [-6, -2, 4, 12, 4, 40, 16, 40, 32],
    [6, -2, 4, 12, 4, 32, 48, 48, 48],
    [0, -12, 8, 8, 8, 0, 0, 32, 0, true],
  ]) {
    cube(a, b, w, h, d, u, v, head);
    const part=head?"hat":a===0?"jacket":(a<0?"right_":"left_")+(b===10?"pants_leg":"sleeve");
    if(video[part]!==false)cube(a,b,w,h,d,U,V,head,head?.5:.25);
  }
  const [helmet,chest,legs,boots]=scene.equipment.map(armorSheet);
  if(helmet)cube(0,-12,8,8,8,0,0,true,1,helmet);
  if(chest){
    cube(0,-2,8,12,4,16,16,false,1,chest);
    for(const sign of [-1,1])cube(sign*6,-2,4,12,4,40,16,false,1,chest,sign>0);
  }
  if(legs)cube(0,-2,8,12,4,16,16,false,.5,legs);
  for(const sign of [-1,1]){
    if(legs)cube(sign*1.9,10,4,12,4,0,16,false,.4,legs,sign>0);
    if(boots)cube(sign*1.9,10,4,12,4,0,16,false,.9,boots,sign>0);
  }
  faces.sort((a, b) => a.depth - b.depth).forEach((f) => f.paint());
  ctx.restore();

}

async function openBox(cell) {
  const key=cell.join(",");
  let storage=scene.chests.get(key);
  if (!storage) {
    const [x,y,z]=cell, source=scene.noise, world=worldId;
    const native=scene.nativeChestAt(x,y,z);
    if(!native?.openable||scene.block(x,y+1,z)!=="minecraft:air")
      return;
    let slots;
    try{slots=await source.fetchChestLoot(native);}
    catch(e){if(!source.closed)console.warn("Could not load native chest",e);return;}
    // An edit, a world switch, opening another screen, or moving away while
    // Java worked invalidates this UI click. Do not initialize a stale box.
    if(!playing||world!==worldId||scene.noise!==source||paused||inventory||
       scene.pick()?.cell?.join(",")!==key||scene.nativeChestAt(x,y,z)!==native||
       scene.block(x,y+1,z)!=="minecraft:air")return;
    storage=scene.chests.get(key);
    if(!storage){
      storage={slots,turn:native.turn,native:true};
      scene.chests.set(key,storage);
      if(!storeWorld()){scene.chests.delete(key);return;}
    }
  }
  if(storage.barrel)scene.barrelOpen(storage,true);
  if(storage.shulker){
    if(!canOpenShulker(scene,storage))return;
    scene.localSound("block.shulker_box.open",cell,.5,1);
  }
  const other = scene.chests.get(storage.partner);
  for (const pos of other
    ? [cell, storage.partner.split(",").map(Number)]
    : [cell]) {
    const [x, y, z] = pos;
    if (!storage.barrel&&!storage.shulker&&scene.block(x, y + 1, z) !== "minecraft:air") return;
  }
  openStorage(false);
  scene.openChest = other
    ? storage.half < 0
      ? [storage, other]
      : [other, storage]
    : [storage];
  for (const box of scene.openChest) box.changed = scene.time;
  scene.grid = scene.openChest.flatMap((box) => box.slots);
}
function chestScreen() {
  const extra = scene.grid.length === 54 ? 54 : 0;
  const x = (W - 176) >> 1,
    y = (H - 168 - extra) >> 1;
  const shulker=scene.openChest[0]?.shulker;
  if(shulker)ctx.drawImage(img.menu_shulker,0,0,176,166,x,y,176,166);
  else{
  ctx.drawImage(img.menu_chest, 0, 0, 176, 71 + extra, x, y, 176, 71 + extra);
  ctx.drawImage(img.menu_chest, 0, 126, 176, 96, x, y + 71 + extra, 176, 96);
  }
  text(
    shulker?lang["container.shulkerBox"]:scene.openChest[0]?.barrel?lang["container.barrel"]:lang[extra ? "container.chestDouble" : "container.chest"],
    x + 8,
    y + 6,
    "label",
  );
  text(lang["container.inventory"], x + 8, y + 73 + extra, "label");
  hovered = -1;
  let tooltip;
  const render = (s, a, b) => {
    if (!s) return;
    drawItem(s.id, a, b, s.damage,null,s.components);
    if (s.n > 1) text(String(s.n), a + 17 - width(String(s.n)), b + 9);
  };
  for (let i = 0; i < 36 + scene.grid.length; i++) {
    const a = x + 8 + 18 * (i % 9),
      b =
        y +
        (i >= 36
          ? 18 + 18 * Math.floor((i - 36) / 9)
          : i < 9
            ? 143 + extra
            : 85 + extra + 18 * Math.floor((i - 9) / 9));
    const stack = stackAt(i);
    render(stack, a, b);
    if (area(a - 1, b - 1, 18, 18, (button) => slotClick(i, button))) {
      hovered = i;
      ctx.fillStyle = "#ffffff80";
      ctx.fillRect(a, b, 16, 16);
      if (stack) tooltip = stackName(stack.id,stack.components);
    }
  }
  if (scene.cursor)
    render(scene.cursor, Math.floor(mx) - 8, Math.floor(my) - 8);
  else if (tooltip) tip(tooltip);
}
// EffectsInInventory: the 32px background has a four-pixel border.
// Its center has identical horizontal columns, so scaling matches the tile.
let inventoryEffectTooltip;
function inventoryEffects(x,y){
  let hoveredEffect;
  for(const e of inventoryEffectSlots(scene,W,x,y,lang,width)){
    const src=[0,4,28,32],dest=[0,4,e.cardWidth-4,e.cardWidth];
    for(let i=0;i<3;i++)ctx.drawImage(img.inventoryEffect,src[i],0,src[i+1]-src[i],32,
      e.x+dest[i],e.y,dest[i+1]-dest[i],32);
    ctx.drawImage(img[e.image],e.x+7,e.y+7,18,18);
    if(e.shortName!==null){
      text(e.shortName,e.x+32,e.y+7);
      text(e.elapsed,e.x+32,e.y+16,"duration");
    }
    if(e.tooltip&&mx>=e.x&&mx<=e.x+e.cardWidth&&my>=e.y&&my<=e.y+e.step)hoveredEffect=e;
  }
  return hoveredEffect;
}
function storageScreen() {
  if (signOpen) {
    const bx = (W - 160) >> 1, by = (H - 110) >> 1;
    ctx.fillStyle = "#000000a0"; ctx.fillRect(bx, by, 160, 110);
    text("Edit Sign", bx + 54, by + 8);
    for (let r = 0; r < 4; r++) {
      ctx.fillStyle = r === signOpen.row ? "#ffffff30" : "#00000040";
      ctx.fillRect(bx + 12, by + 24 + r * 16, 136, 14);
      text(signOpen.lines[r] ?? "", bx + 16, by + 27 + r * 16);
      area(bx + 12, by + 24 + r * 16, 136, 14, b => { if (b === 0) signOpen.row = r; });
    }
    ctx.fillStyle = "#606060"; ctx.fillRect(bx + 50, by + 90, 60, 14);
    text("Done", bx + 68, by + 93);
    area(bx + 50, by + 90, 60, 14, b => { if (b === 0) { scene.patchBlock(...signOpen.key.split(",").map(Number));signOpen = null; closeBag(); } });
    return;
  }
  if (station) {
    updateStationResult(station, scene, assets);
    const dims = stationDimensions(station);
    const sx = (W - dims.w) >> 1, sy = (H - dims.h) >> 1;
    ctx.drawImage(img[dims.img], 0, 0, dims.w, dims.h, sx, sy, dims.w, dims.h);
    const title = lang[stationTitleKey(station)] ?? station.kind;
    if (station.kind !== "beacon" && station.kind !== "villager") {
      text(title,sx+(station.kind==="crafter"?(dims.w-width(title))>>1:8),sy+dims.titleY,"label");
      text(lang["container.inventory"], sx + dims.invX, sy + dims.invY - 12, "label");
    } else if (station.kind === "villager") {
      text(title, sx + 140, sy + dims.titleY, "label");
      text(lang["container.inventory"], sx + dims.invX, sy + dims.invY - 12, "label");
    }
    hovered = -1;
    let tooltip;
    const render = (s, a, b) => {
      if (!s) return;
      drawItem(s.id, a, b, s.damage, null, s.components);
      if (s.n > 1) text(String(s.n), a + 17 - width(String(s.n)), b + 9);
    };
    const slot = (i, a, b) => {
      a += sx; b += sy;
      const s = stackAt(i);
      if(i>=36&&station.kind==="crafter"&&station.box.disabledSlots?.[i-36])
        ctx.drawImage(img.crafter_disabled_slot,a-1,b-1,18,18);
      render(s, a, b);
      if (area(a - 1, b - 1, 18, 18, button => slotClick(i, button))) {
        hovered = i;
        ctx.fillStyle = "#ffffff80";
        ctx.fillRect(a, b, 16, 16);
        if (s) tooltip = stackName(s.id,s.components);
      }
    };
    for (let i = 0; i < 36; i++)
      slot(i, dims.invX + 18 * (i % 9), dims.invY + (i < 9 ? 58 : 18 * (Math.floor(i / 9) - 1)));
    const layout = stationSlotLayout(station);
    for (let k = 0; k < layout.length; k++) slot(36 + k, layout[k][0], layout[k][1]);
    if(station.kind==="crafter"){
      const raw=scene.blockStateEdits.get(station.pos.join());
      const powered=raw?.properties?.includes("triggered=true");
      ctx.drawImage(powered?img.crafter_powered_redstone:img.crafter_unpowered_redstone,sx+97,sy+35,16,16);
      const preview=matchCrafterRecipe(scene.grid,assets.data.recipes);
      render(preview,sx+134,sy+35);
      if(preview&&area(sx+133,sy+34,18,18,()=>{}))tooltip=stackName(preview.id,preview.components);
    }else renderStationExtras(station, scene, assets, sx, sy, ctx, area, drawItem, text, lang);
    if (scene.cursor) render(scene.cursor, Math.floor(mx) - 8, Math.floor(my) - 8);
    else if (tooltip) tip(tooltip);
    return;
  }
  if (scene.openChest) return chestScreen();
  const x = (W - 176) >> 1,
    y = (H - 166) >> 1,
    dim = tableOpen ? 3 : 2;
  if (anvilOpen) {
    anvilResult();
  }
  if(!tableOpen&&!furnace&&!anvilOpen)inventoryEffectTooltip=inventoryEffects(x+178,y);
  ctx.drawImage(
    img[
      anvilOpen
        ? "menu_anvil"
        : furnace
          ? (furnaceKind === "blast_furnace" ? "menu_blast_furnace" : furnaceKind === "smoker" ? "menu_smoker" : "menu_furnace")
          : tableOpen
            ? "menu_crafting_table"
            : "menu_inventory"
    ],
    0,
    0,
    176,
    166,
    x,
    y,
    176,
    166,
  );
  const fTitle = furnaceKind === "blast_furnace" ? lang["container.blast_furnace"] : furnaceKind === "smoker" ? lang["container.smoker"] : lang["container.furnace"];
  text(
    anvilOpen ? lang["container.repair"] : furnace ? fTitle : lang["container.crafting"],
    x +
      (anvilOpen
        ? 60
        : furnace
          ? Math.floor((176 - width(fTitle)) / 2)
          : tableOpen
            ? 29
            : 97),
    y + (tableOpen || anvilOpen ? 6 : 8),
    "label",
  );
  if (!tableOpen&&!furnace&&!anvilOpen) portrait(x, y);
  if (tableOpen || anvilOpen) text(lang["container.inventory"], x + 8, y + 72, "label");
  hovered = -1;
  let tooltip;
  function render(s, a, b) {
    if (!s) return;
    drawItem(s.id, a, b, s.damage,null,s.components);
    if (s.n > 1) text(String(s.n), a + 17 - width(String(s.n)), b + 9);
  }
  function slot(i, a, b) {
    a += x;
    b += y;
    const s = i === -1 ? resultStack() : stackAt(i);
    render(s, a, b);
    if (
      area(a - 1, b - 1, 18, 18, (button) =>
        i < 0 ? takeCraft(button === -1) : slotClick(i, button),
      )
    ) {
      hovered = i;
      ctx.fillStyle = "#ffffff80";
      ctx.fillRect(a, b, 16, 16);
      if (s) tooltip = stackName(s.id,s.components);
    }
  }
  if(!tableOpen&&!furnace&&!anvilOpen)equipmentSlots(x,y,false,slot);
  for (let i = 0; i < 36; i++)
    slot(i, 8 + 18 * (i % 9), i < 9 ? 142 : 84 + 18 * (Math.floor(i / 9) - 1));
  if (anvilOpen) {
    drawAnvilName(x,y);
    if(anvilCost){
      const label=anvilCost>=40&&!scene.creative?lang["container.repair.expensive"]:
        lang["container.repair.cost"].replace(/%(1\$)?s/,anvilCost);
      text(label,x+168-width(label),y+60);
    }
    for (const [k, [sx, sy]] of [[27, 47], [76, 47], [134, 47]].entries()) slot(36 + k, sx, sy);
  } else if (furnace) {
    slot(36, 56, 17);
    slot(37, 56, 53);
    slot(38, 116, 35);
    const fBook = furnaceKind === "blast_furnace" ? assets.data.blasting : furnaceKind === "smoker" ? assets.data.smoking : assets.data.smelting;
    const h = Math.ceil((13 * furnace.burn) / (furnace.total || 1)),
      w = Math.ceil(
        (24 * furnace.progress) /
          (fBook?.[furnace.input]?.[1] || (furnaceKind === "furnace" ? 200 : 100)),
      );
    if (h)
      ctx.drawImage(
        img.lit_progress,
        0,
        14 - h,
        14,
        h,
        x + 56,
        y + 50 - h,
        14,
        h,
      );
    if (w) ctx.drawImage(img.burn_progress, 0, 0, w, 16, x + 79, y + 34, w, 16);
  } else {
    for (let i = 0; i < dim * dim; i++)
      slot(
        36 + i,
        (tableOpen ? 30 : 98) + 18 * (i % dim),
        (tableOpen ? 17 : 18) + 18 * Math.floor(i / dim),
      );
    slot(-1, tableOpen ? 124 : 154, tableOpen ? 35 : 28);
  }
  if (scene.cursor)
    render(scene.cursor, Math.floor(mx) - 8, Math.floor(my) - 8);
  else if (tooltip) tip(tooltip);
}

function equipmentSlots(x,y,creative,slot){
  ["helmet","chestplate","leggings","boots","shield"].forEach((name,i)=>{
    const a=creative?(i===4?35:54+54*Math.floor(i/2)):(i===4?77:8);
    const b=creative?(i===4?20:6+27*(i%2)):(i===4?62:8+18*i);
    if(!stackAt(100+i))ctx.drawImage(img["empty_"+name],x+a,y+b,16,16);
    slot(100+i,a,b);
  });
}
function creativeInventory(x,y,tooltip){
  portrait(x,y,true);
  hovered=-1;
  function show(stack,a,b){
    if(!stack)return;
    drawItem(stack.id,a,b,stack.damage,null,stack.components);
    if(stack.n>1)text(String(stack.n),a+17-width(String(stack.n)),b+9);
  }
  function slot(i,a,b){
    a+=x;b+=y;
    const stack=stackAt(i);
    show(stack,a,b);
    if(area(a-1,b-1,18,18,button=>slotClick(i,button))){
      hovered=i;
      ctx.fillStyle="#ffffff80";ctx.fillRect(a,b,16,16);
      if(stack)tooltip=stackName(stack.id,stack.components);
    }
  }
  equipmentSlots(x,y,true,slot);
  for(let i=0;i<36;i++)slot(i,9+18*(i%9),i<9?112:54+18*(Math.floor(i/9)-1));
  if(area(x+172,y+111,18,18,button=>{
    if(button===-1){
      for(let i=0;i<36;i++)putStack(i,null);
      scene.equipment.fill(null);
    }else scene.cursor=null;
  })){
    ctx.fillStyle="#ffffff80";ctx.fillRect(x+173,y+112,16,16);
    tooltip=lang["inventory.binSlot"];
  }
  if(scene.cursor)show(scene.cursor,Math.floor(mx)-8,Math.floor(my)-8);
  else if(tooltip)tip(tooltip);
}
function bag() {
  const x = (W - 195) >> 1,
    y = (H - 136) >> 1;
  inventoryEffectTooltip=inventoryEffects(x+197,y);
  const list = items(),
    rows = Math.max(0, Math.ceil(list.length / 9) - 5);
  if (dragScroll) bagRow = Math.round(((my - y - 25.5) / 74) * rows);
  bagRow = Math.max(0, Math.min(rows, bagRow));
  const icons = [
    "minecraft:bricks",
    "minecraft:cyan_wool",
    "minecraft:grass_block",
    "oak_sign",
    "redstone",
    "minecraft:bookshelf",
    "compass_16",
    "diamond_pickaxe",
    "netherite_sword",
    "golden_apple",
    "iron_ingot",
    "creeper_spawn_egg",
    null,
    "minecraft:chest",
  ];
  let tooltip = null;
  function drawTab(i) {
    const top = i < 7,
      col = i % 7,
      tx = x + (col >= 5 ? 169 - (6 - col) * 27 : col * 27),
      ty = y + (top ? -28 : 132);
    const key =
      "tab_" +
      (top ? "top" : "bottom") +
      "_" +
      (bagTab === i ? "selected" : "unselected") +
      "_" +
      (col + 1);
    ctx.drawImage(img[key], tx, ty, 26, 32);
    const id = icons[i];
    if (id.startsWith("minecraft:")) drawItem(id, tx + 5, ty + (top ? 9 : 7));
    else ctx.drawImage(img[id], tx + 5, ty + (top ? 9 : 7), 16, 16);
    if (area(tx, ty, 26, 32, () => bagSelect(i)))
      tooltip = lang[i===13?"itemGroup.inventory":groups[i]];
  }
  icons.forEach((v, i) => {
    if (v && i !== bagTab) drawTab(i);
  });
  ctx.drawImage(
    bagTab===13?img.tab_inventory:bagTab === 6 ? img.tab_item_search : img.tab_items,
    0,
    0,
    195,
    136,
    x,
    y,
    195,
    136,
  );
  drawTab(bagTab);
  if(bagTab===13)return creativeInventory(x,y,tooltip);
  text(
    lang[bagTab === 6 ? "itemGroup.search" : groups[bagTab]],
    x + 8,
    y + 6,
    "label",
  );
  if (bagTab === 6) {
    const str = state.search;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 82, y + 5, 80, 11);
    ctx.clip();
    const left = x + 82 - Math.max(0, width(str) - 76);
    text(str, left, y + 6);
    if (Math.floor(performance.now() / 300) % 2 === 0)
      text("_", left + width(str.slice(0, input.selectionStart)), y + 6);
    ctx.restore();
    area(x + 82, y + 5, 80, 11, () => focus("search", str.length));
  }
  ctx.drawImage(
    rows ? img.scroller : img.scroller_disabled,
    x + 175,
    y + 18 + (rows ? Math.floor((73 * bagRow) / rows) : 0),
    12,
    15,
  );
  area(x + 175, y + 18, 12, 90, () => {
    dragScroll = true;
  });
  hoverStack = hoverSlot = null;
  hoverIndex = -1;
  for (let i = 0; i < 54; i++) {
    const hot = i >= 45,
      j = i - 45,
      entry = hot ? stackAt(j) : list[i + bagRow * 9],
      id=entry?.id,
      row=bagRow+Math.floor(i/9),locked=!hot&&bagTab===5&&barEmpty(row);
    const a = x + 9 + (i % 9) * 18,
      b = y + (hot ? 112 : 18 + Math.floor(i / 9) * 18);
    if (id) drawItem(id,a,b,entry.damage??0,null,entry.components);
    if (
      area(a - 1, b - 1, 18, 18, button => {
        if(locked)return;
        if(hot){
          if(button===-1)putStack(j,null);
          else slotClick(j,button);
          return;
        }
        const held=scene.cursor;
        if(held&&button===2){
          if(--held.n<=0)scene.cursor=null;
        }else if(id&&sameStack(held,entry)){
          held.n=button===-1?maxStack(id):Math.min(maxStack(id),held.n+1);
        }else if(id&&!held)scene.cursor={...structuredClone(entry),n:button===-1?maxStack(id):1};
        else scene.cursor=null;
      })
    ) {
      hoverStack=locked?null:entry;
      hoverSlot = locked?null:id;
      hoverIndex = hot ? j : -1;
      ctx.fillStyle = "#ffffff80";
      ctx.fillRect(a, b, 16, 16);
      if (id) tooltip = locked?lang["inventory.hotbarInfo"].replace("%1$s","C").replace("%2$s",row+1):stackName(id,entry.components);
    }
  }
  if(scene.cursor){
    drawItem(scene.cursor.id,Math.floor(mx)-8,Math.floor(my)-8,scene.cursor.damage,null,scene.cursor.components);
    if(scene.cursor.n>1)text(String(scene.cursor.n),Math.floor(mx)+9-width(String(scene.cursor.n)),Math.floor(my)+1);
  }
  else if (tooltip) tip(tooltip);
}
function dropSlot(i,all){
  const s=stackAt(i);
  if(!s)return;
  throwStack(scene,{...s,n:all?s.n:1});
  putStack(i,all||s.n<=1?null:{...s,n:s.n-1});
}
function inventoryKey(e) {
  if(anvilOpen&&e.target===input&&input.dataset.anvilRename){
    if(e.code==="Escape"){e.preventDefault();closeBag();}
    else if(e.code==="Enter"){e.preventDefault();input.blur();}
    return;
  }
  if (signOpen) {
    if (e.code === "Escape") { e.preventDefault(); scene.patchBlock(...signOpen.key.split(",").map(Number));signOpen = null; closeBag(); return; }
    if (e.code === "Enter") { e.preventDefault(); signOpen.row = (signOpen.row + 1) % 4; return; }
    if (e.code === "Backspace") { e.preventDefault(); signOpen.lines[signOpen.row] = signOpen.lines[signOpen.row].slice(0, -1); return; }
    if (e.key.length === 1 && signOpen.lines[signOpen.row].length < 15) signOpen.lines[signOpen.row] += e.key;
    return;
  }
  if (!usingCreativeBag()||bagTab===13) {
    if(e.code==="KeyQ"&&!scene.cursor&&hovered>=0&&hovered<36){
      e.preventDefault();dropSlot(hovered,e.ctrlKey);return;
    }
    if (e.code === "Escape" || e.code === "KeyE") {
      e.preventDefault();
      if (!e.repeat) closeBag();
    } else if (
      /^Digit[1-9]$/.test(e.code) &&
      hovered >= 0 &&
      !(anvilOpen && hovered === 38) &&
      !(station?.kind==='grindstone'&&hovered===38) &&
      !(furnace && hovered >= 37) &&
      !e.repeat
    ) {
      const j = Number(e.code.slice(-1)) - 1,
        a = stackAt(j),
        b = stackAt(hovered);
      if(!fitsEquipment(hovered,a))return;
      clearSelectedBundleItem(b);
      putStack(j, b);
      putStack(hovered, a);
    }
    return;
  }
  if (e.code === "Escape" || (e.code === "KeyE" && bagTab !== 6)) {
    e.preventDefault();
    if (!e.repeat) closeBag();
    return;
  }
  if (/^Digit[1-9]$/.test(e.code) && hoverSlot) {
    e.preventDefault();
    putStack(Number(e.code.slice(-1)) - 1, { ...structuredClone(hoverStack), n: 1 });
  }
  if (e.code === "KeyQ" && hoverIndex >= 0 && bagTab !== 6)
    dropSlot(hoverIndex,e.ctrlKey);
}

function resume() {
  paused = false;
  const lock = gui.requestPointerLock();
  lock?.catch(() => {
    paused = true;
  });
  if (document.fullscreenElement) {
    navigator.keyboard?.lock?.(["ControlLeft", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9"])?.catch(() => {});
  }
}
function cancelLoading() {
  loading?.close();
  loading = null;
  targets = [];
  if (document.pointerLockElement) document.exitPointerLock();
}
function resolveSeed(save) {
  const prior =
    save?.state.resolvedSeed ?? parseSeed(state.seed ?? "")?.toString();
  if (prior != null) return prior;
  const [hi, lo] = crypto.getRandomValues(new Uint32Array(2));
  return BigInt.asIntN(64, (BigInt(hi) << 32n) | BigInt(lo)).toString();
}
async function enter(save) {
  if (loading || !supported(state.type)) return;
  if (!save?.id) save = null;
  generationError = false;
  const isDefault = presets[state.type] === "minecraft:normal";
  // Existing versions are not inferred from the current URL. Never swap
  // terrain under a saved player's edits, inventory, spawn, or buildings.
  const version = !isDefault ? 1 : save
    ? save.state.generationVersion ?? 1
    : new URLSearchParams(location.search).get("generation") === "2" ? 2 : 1;
  if (version !== 1 && version !== 2) {
    generationError = true;
    console.error("Unsupported saved world generation version:", version);
    return;
  }
  const source = save?.end ? realmSource(save,resolveSeed(save),isDefault,"minecraft:the_end") : save?.nether ? realmSource(save,resolveSeed(save),isDefault,true) : isDefault ? new NoiseSource(resolveSeed(save), {
    generationVersion: version,
    structures: !!state.structures,
    bonusChest: !!state.bonus,
  }) : null;
  if (!isDefault && !save) delete state.generationVersion;
  worldId = save?.id ?? crypto.randomUUID();
  state.name = state.name.trim() || lang["selectWorld.newWorld"];
  saveFailed = false;
  rememberBundleHover(null);
  inventory = false;
  bagTab = 0;
  input.blur();
  resume();
  if (source) {
    loading = source;
    targets = [];
    try {
      await source.init(save);
      if (loading !== source) return;
      state.resolvedSeed = source.seed;
      if (version === 2) state.generationVersion = 2;
      else delete state.generationVersion;
    } catch (e) {
      if (loading === source) {
        console.error("Could not start Default terrain:", e);
        cancelLoading();
        generationError = true;
      }
      return;
    }
  }
  try {
    if (!scene)
      scene = new Terrain(gl, shader, assets, save, state.flatSettings, source);
    else scene.reset(save, state.flatSettings, source);
    scene.playerShieldCooldowns=null;
  } catch (e) {
    console.error("Could not load world:", e);
    cancelLoading();
    generationError = true;
    gl.useProgram(program);
    return;
  }
  loading = null;
  if (source && document.pointerLockElement !== gui) paused = true;
  scene.creative = state.mode === 2;
  scene.difficulty = state.mode === 1 ? 3 : state.difficulty;
  deathTime = null;
  if (save?.inputs?.length) {
    scene.grid = save.inputs;
    returnInputs();
  }
  playing = true;
  hideHud = false;
  storeWorld();
  targets = [];
}
function selectGameplayHotbar(slot) {
  const p=scene.pull;
  // Changing only the main-hand selection preserves a held offhand crossbow or milk drink.
  if((p?.id==="minecraft:crossbow"||p?.id==="minecraft:milk_bucket")&&p.left&&scene.held===2&&scene.equipment[4]?.id===p.id)p.slot=slot;
  // Ordinary potions retain the same used offhand when only the main slot changes.
  else if(p?.id==="minecraft:potion"&&p.left&&p.slot===scene.slot&&scene.held===2&&
    scene.equipment[4]?.id===p.id&&scene.equipment[4]?.n>0)p.slot=slot;
  // Food tracks the hotbar slot separately from held items. Retarget only an unchanged offhand meal.
  else if(!p&&scene.eating>0&&scene.eatingLeft&&scene.held===2&&scene.eatingSlot===scene.slot&&
    scene.equipment[4]?.id===scene.eatingItem&&scene.equipment[4]?.n>0)scene.eatingSlot=slot;
  else if(p||scene.eating)scene.stopUse();
  scene.slot=slot;
}
function pause() {
  if (!playing) return;
  scene.keys.clear();
  scene.stopUse();
  scene.mining = null;
  paused = true;
  if (document.pointerLockElement) document.exitPointerLock();
}
document.addEventListener("pointerlockchange", () => {
  if (playing && !document.pointerLockElement) pause();
});
window.addEventListener("blur", pause);
document.addEventListener("mousemove", (e) => {
  if (playing && !crossing && !paused && document.pointerLockElement === gui)
    scene.turn(e.movementX, e.movementY);
});
document.addEventListener("keyup", (e) => scene?.keys.delete(e.code));
gui.addEventListener("wheel", (e) => {
  if(crossing)return;
  if(optionsOpen){if(optionsOpen!=="main")videoScroll+=Math.sign(e.deltaY)*25;return;}
  if (editor) {
    listOffset += Math.sign(e.deltaY) * 24;
    return;
  }
  if (inventory) {
    if(station?.kind==="stonecutter"){
      // A discrete CSS pixel-wheel step is 120; keep fractional and coalesced input.
      const notches=e.deltaMode===1?e.deltaY/3:e.deltaMode===2?e.deltaY*3:e.deltaY/120;
      if(wheelStonecutter(station,mouseX(e),mouseY(e),W,H,notches))return;
    }
    const bundle=screenBundleHover();
    const scale=e.deltaMode===1?1/3:e.deltaMode===2?1:1/120;
    if(bundle&&scrollBundleSelection(bundle,e.deltaX*scale,-e.deltaY*scale))return;
    bagRow += Math.sign(e.deltaY);
    return;
  }
  if (!playing && state?.list) {
    scrollWorld += 36 * Math.sign(e.deltaY);
    return;
  }

  if (playing && !paused){
    selectGameplayHotbar((scene.slot + Math.sign(e.deltaY) + 9) % 9);
  }
});
gui.oncontextmenu = (e) => e.preventDefault();
gui.addEventListener("mousedown", (e) => {
  if(crossing)return;
  if (!playing || paused || !document.pointerLockElement) return;
  e.preventDefault();
  if(scene.pull||scene.eating)return;
  if(scene.creative&&scene.hotbar[scene.slot]==="minecraft:debug_stick"&&(e.button===0||e.button===2)){
    const target=scene.pick();
    if(target)scene.debugProperty(target,e.button===2,e.shiftKey,lang);
    return;
  }
  if(scene.vehicles.length&&(e.button===0||e.button===2)){
    const vehicle=pickVehicle(scene,Math.min(scene.creative?5:3,scene.pick()?.distance??Infinity));
    if(vehicle&&vehicleAction(scene,vehicle,e.button===0)){
      if(scene.vehicleInventory)openVehicleStorage(scene.vehicleInventory);
      return;
    }
  }
  const blockUse=e.button===2&&!e.shiftKey?scene.pick():null;
  const stKind=blockUse?stationKindForBlock(blockUse.id):null;
  if(blockUse&&!scene.pickPlaced(blockUse.distance)&&!scene.woolActionTarget(blockUse)&&!scene.milkingTarget(blockUse)&&(blockUse.id==="minecraft:barrel"||isShulker(blockUse.id)||isBoxChest(blockUse.id)||stKind||[
    "minecraft:chest","minecraft:crafting_table","minecraft:furnace","minecraft:blast_furnace","minecraft:smoker","minecraft:anvil","minecraft:chipped_anvil","minecraft:damaged_anvil"
  ].includes(blockUse.id))){
    if(blockUse.id==="minecraft:ender_chest")openEnder(blockUse.cell);
    else if(blockUse.id==="minecraft:barrel"||isShulker(blockUse.id)||isBoxChest(blockUse.id)||blockUse.id==="minecraft:chest")openBox(blockUse.cell);
    else if(blockUse.id.endsWith("anvil"))openAnvil(blockUse.cell);
    else if(stKind)openStation(stKind,blockUse.cell);
    else openStorage(true,(blockUse.id==="minecraft:furnace"||blockUse.id==="minecraft:blast_furnace"||blockUse.id==="minecraft:smoker")?blockUse.cell:null,blockUse.id.replace("minecraft:",""));
    return;
  }
  if(e.button===0){
    if(scene.attackPlacedEntity()||scene.attackCrystal())return;
    if(scene.data.spears?.[scene.hotbar[scene.slot]]){scene.stab();return;}
    const block=scene.pick();
    const target=scene.pickAnimal(block?.distance);
    if(target){scene.attackAnimal(target);return;}
    if(!block)scene.attackTicks=scene.swapTicks=0;
  }
  scene.interact(e.button);
  if(scene.openVillagerRequest){scene.openVillagerRequest=null;openStation("villager",[Math.floor(scene.x),Math.floor(scene.y),Math.floor(scene.z)]);return;}
  if(scene.openSignRequest){
    const key=scene.openSignRequest.join(",");
    scene.openSignRequest=null;
    const lines=scene.signTexts.get(key)??["","","",""];
    scene.signTexts.set(key,lines);
    signOpen={key,lines,row:0};
    pause();inventory=true;
    return;
  }
  if (e.button !== 1) {
    scene.held = e.button;
    scene.delay = e.button === 0 ? (scene.creative ? 6 : 1) : 4;
  }
});
window.addEventListener("mouseup", (e) => {
  dragScroll = false;
  if(e.button===0&&station?.kind==="stonecutter")station.stoneDragY=null;
  if(scene&&e.button===scene.held){scene.held=undefined;scene.stopUse();}
});
gui.onauxclick = (e) => e.preventDefault();
const itemFaces = new Map();
// Match the 48px cuboid atlas projection. Cache the inverse UV lookup,
// then shade the very same interpolated texels uploaded to WebGL.
function animatedCubeIcon(sprite){
  if(!sprite.icon){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=48;
    const g=canvas.getContext("2d"),pixels=g.createImageData(48,48);
    const {rotation,scale}=assets.data.models["block/block"].display.gui;
    const theta=rotation[0]*Math.PI/180,phi=(rotation[1]-180)*Math.PI/180;
    const a=3*scale[0]*Math.cos(phi),b=3*scale[2]*Math.sin(phi);
    const c=Math.sin(theta),d=3*scale[1]*Math.cos(theta);
    const lookup=[];
    for(const [xx,xy,yx,yy,ox,oy,shade] of [
      [a,a*c,-b,b*c,24,24-8*d,1],
      [a,a*c,0,d,24-8*b,24+8*b*c,.8],
      [b,-b*c,0,d,24+8*a,24+8*a*c,.6]
    ]){
      const det=xx*yy-xy*yx;
      for(let y=0;y<48;y++)for(let x=0;x<48;x++){
        const X=x+.5-ox,Y=y+.5-oy;
        const u=Math.floor(8+(X*yy-Y*yx)/det),v=Math.floor(8+(Y*xx-X*xy)/det);
        if(u>=0&&u<16&&v>=0&&v<16)lookup.push(4*(y*48+x),4*(v*16+u),shade);
      }
    }
    sprite.icon={canvas,g,pixels,lookup};
  }
  const icon=sprite.icon;
  if(icon.revision!==sprite.revision){
    const {lookup,pixels,g}=icon,src=sprite.current;
    for(let i=0;i<lookup.length;i+=3){
      const dst=lookup[i],at=lookup[i+1],shade=lookup[i+2];
      for(let j=0;j<3;j++)pixels.data[dst+j]=Math.floor(src[at+j]*shade);
      pixels.data[dst+3]=src[at+3];
    }
    g.putImageData(pixels,0,0);
    icon.revision=sprite.revision;
  }
  return icon.canvas;
}
let glintTime=0;
const glintTiles=new Map();
// Default Java 26.4 items atlas (the real Stitcher, no mip/padding override).
const BOOK_INVENTORY_FOIL_UV_26_4=[437/1024,163/512,16/1024,16/512];
function drawFoil(x,y,source,...rect){
  paintFoil(ctx,x,y,16,16,source,rect,false);
}
function paintFoil(ctx,x,y,width,height,source,rect,armor,uv=null){
  const w=armor?64:48,h=armor?32:48;
  if(!glintTiles.has(armor)){
    // SRC_COLOR + ONE adds the square of each texture channel.
    const texture=armor?img.armor_glint:img.glint_item,raw=document.createElement("canvas");
    raw.width=texture.width;raw.height=texture.height;
    const g=raw.getContext("2d");g.drawImage(texture,0,0);
    const pixels=g.getImageData(0,0,raw.width,raw.height);
    for(let i=0;i<pixels.data.length;i+=4)
      for(let j=0;j<3;j++)pixels.data[i+j]=pixels.data[i+j]**2/255;
    g.putImageData(pixels,0,0);
    const tile=document.createElement("canvas");tile.width=w;tile.height=h;
    const mask=tile.getContext("2d");
    glintTiles.set(armor,{mask,pattern:mask.createPattern(raw,"repeat"),size:raw.width});
  }
  const {mask,pattern,size}=glintTiles.get(armor);
  const [u,v,strength,scale]=glintPhase(video,glintTime);
  const span=size*(armor?.16:scale);
  const transform=new DOMMatrix().translateSelf(u*size,v*size).rotateSelf(10);
  if(uv){
    const [u0,v0,du,dv]=uv,texelScale=8*size;
    transform.translateSelf(u0*texelScale,v0*texelScale).scaleSelf(du*texelScale/w,dv*texelScale/h);
  }else transform.scaleSelf(span/w,span/h);
  pattern.setTransform(transform.inverse());
  mask.globalCompositeOperation="copy";
  mask.fillStyle=pattern;mask.fillRect(0,0,w,h);
  mask.globalCompositeOperation="destination-in";
  mask.imageSmoothingEnabled=false;
  mask.drawImage(source,...rect,0,0,w,h);
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  ctx.globalAlpha*=strength*strength;
  ctx.drawImage(mask.canvas,x,y,width,height);
  ctx.restore();
}
function drawWear(id,x,y,damage){
  const max=assets.data.stats[id]?.[1];
  if(!max)return;
  const left=Math.max(0,1-damage/max);
  ctx.fillStyle="#000";
  ctx.fillRect(x+2,y+13,13,2);
  ctx.fillStyle="hsl("+120*left+" 100% 50%)";
  ctx.fillRect(x+2,y+13,Math.round(13*left),1);
}
const shieldIcons=new WeakMap();
function shieldIcon(source){
  if(shieldIcons.has(source))return shieldIcons.get(source);
  const icon=document.createElement("canvas");
  icon.width=icon.height=48;
  const g=icon.getContext("2d");
  g.imageSmoothingEnabled=false;
  const {rotation:r,translation:t,scale}=assets.data.displayModels["minecraft:shield"].gui;
  const m=new DOMMatrix().translateSelf(...t.map(v=>v/16))
    .rotateSelf(r[0],0,0).rotateSelf(0,r[1],0).rotateSelf(0,0,r[2]).scaleSelf(...scale);
  const mesh=scene.shieldVertices(),faces=[];
  for(let i=0;i<mesh.length;i+=6){
    const [a,b,c]=[0,1,4].map(j=>{
      const [x,y,z,u,v]=mesh[i+j],p=m.transformPoint({x,y,z});
      return [24+48*p.x,24-48*p.y,p.z,u*64,v*64];
    });
    faces.push({a,b,c,depth:(b[2]+c[2])/2});
  }
  for(const {a,b,c} of faces.sort((l,r)=>l.depth-r.depth)){
    const du=b[3]-a[3],dv=c[4]-a[4];
    g.setTransform((b[0]-a[0])/du,(b[1]-a[1])/du,(c[0]-a[0])/dv,(c[1]-a[1])/dv,a[0],a[1]);
    g.drawImage(source,Math.min(a[3],b[3]),Math.min(a[4],c[4]),Math.abs(du),Math.abs(dv),
      Math.min(0,du),Math.min(0,dv),Math.abs(du),Math.abs(dv));
  }
  shieldIcons.set(source,icon);
  return icon;
}
function drawItem(id,x,y,damage=0,hand=null,components=null){
  drawItemIcon(id,x,y,damage,hand,components);
  if(isBundle(id)&&components?.bundle_contents?.length){
    const weight=bundleWeight({id,components},maxStack)-4;
    ctx.fillStyle="#000";ctx.fillRect(x+2,y+13,13,2);
    ctx.fillStyle=weight>=64?"#ff5454":"#7087ff";
    ctx.fillRect(x+2,y+13,Math.min(13,1+Math.floor(weight*12/64)),1);
  }
}
function drawItemIcon(id, x, y, damage = 0, hand=null, components=null) {
  const foil=video.glintStrength>0&&hasFoil(assets.data,id,components);
  if(id==="minecraft:shield"&&scene&&(components?.banner||components?.["minecraft:base_color"]||components?.["minecraft:banner_patterns"])){
    const icon=shieldIcon(scene.shieldCanvas(components));
    ctx.drawImage(icon,x,y,16,16);
    if(foil)drawFoil(x,y,icon);
    if(damage)drawWear(id,x,y,damage);
    return;
  }
  function sheetIcon(idx){
    const trim=trimLayer(id,components);
    const dye=id.startsWith("minecraft:leather_")?dyedRGB(components):null;
    if(dye!==null&&img[id.slice(10)+"_overlay"]){
      const icon=tintedSprite(img[id.slice(10)],dye);
      icon.getContext("2d").drawImage(img[id.slice(10)+"_overlay"],0,0);
      ctx.drawImage(icon,x,y,16,16);
      if(trim)ctx.drawImage(trim,x,y,16,16);
      if(foil)drawFoil(x,y,icon);
      return;
    }
    const sx=idx%40*48,sy=Math.floor(idx/40)*48;
    ctx.drawImage(img.sheet,sx,sy,48,48,x,y,16,16);
    if(trim)ctx.drawImage(trim,x,y,16,16);
    if(foil){
      if(inventory&&id==="minecraft:enchanted_book")
        paintFoil(ctx,x,y,16,16,img.sheet,[sx,sy,48,48],false,BOOK_INVENTORY_FOIL_UV_26_4);
      else drawFoil(x,y,img.sheet,sx,sy,48,48);
    }
  }
  const needle=scene?.needleLayer(id,components);
  const spec=assets.data.ranged[id];
  if(needle||spec){
    const ammo=components?.charged_projectiles?.[0];
    const charged=ammo&&spec?.charged?.[ammo.id==="minecraft:firework_rocket"?"rocket":"arrow"];
    const layer=needle??charged??(hand===null?spec.layers[0]:scene.rangedLayer(id,hand,scene.elapsed/50));
    ctx.drawImage(img[layer],x,y,16,16);
    if(foil)drawFoil(x,y,img[layer]);
    if(damage)drawWear(id,x,y,damage);
    return;
  }
  if(id==="minecraft:prismarine"||id==="minecraft:sea_lantern"){
    const sprite=scene?.sprites.find(s=>s.name==="block/"+id.slice(10));
    if(sprite?.current){
      ctx.drawImage(animatedCubeIcon(sprite),x,y,16,16);
      return;
    }
  }
  const idx=assets.data.icons[id];
  if(idx!==undefined && !damage){
    sheetIcon(idx);
    return;
  }
  if (id === "minecraft:chest") {
    const m = new DOMMatrix().rotateSelf(30, 0, 0).rotateSelf(0, 45, 0);
    const vertices = scene.chestVertices(),
      faces = [];
    for (let i = 0; i < vertices.length; i += 6) {
      const [a, b, c] = vertices.slice(i, i + 3).map(([X, Y, Z, u, v]) => {
        const p = m.transformPoint({ x: X, y: Y, z: Z });
        return [p.x * 10, -p.y * 10, p.z, u * 64, v * 64];
      });
      const ax = b[0] - a[0],
        ay = b[1] - a[1],
        bx = c[0] - a[0],
        by = c[1] - a[1];
      if (ax * by - ay * bx <= 0) continue;
      faces.push({
        z: b[2] + c[2],
        draw() {
          ctx.save();
          ctx.translate(x + 8, y + 8);
          const w = b[3] - a[3],
            h = c[4] - a[4];
          ctx.transform(ax / w, ay / w, bx / h, by / h, a[0], a[1]);
          ctx.drawImage(img.chest_texture, b[3], c[4], -w, -h, w, h, -w, -h);
          ctx.restore();
        },
      });
    }
    faces.sort((a, b) => a.z - b.z).forEach((f) => f.draw());
    return;
  }
  if (assets.data.handheld.includes(id)) {
    if(idx!==undefined)sheetIcon(idx);
    else ctx.drawImage(img[id], x, y, 16, 16);
    if(damage)drawWear(id,x,y,damage);
    return;
  }
  if (assets.data.plants.includes(id)) {
    ctx.drawImage(assets.images["block/" + id.slice(10)], x, y, 16, 16);
    return;
  }
  // Orthographic GUI transform from block/block.json.
  const { rotation, scale } = assets.data.models["block/block"].display.gui;
  const theta = (rotation[0] * Math.PI) / 180,
    phi = ((rotation[1] - 180) * Math.PI) / 180;
  const a = scale[0] * Math.cos(phi),
    b = scale[0] * Math.sin(phi),
    c = Math.sin(theta),
    d = Math.cos(theta) * scale[1];
  const transforms = {
    up: [a, a * c, -b, b * c, 8, 8 - 8 * d],
    south: [a, a * c, 0, d, 8 - b * 8, 8 + b * c * 8],
    east: [b, -b * c, 0, d, 8 + a * 8, 8 + a * c * 8],
  };
  for (const face of iconsModel.select(id, 0, 0, 0)) {
    const matrix = transforms[face.dir];
    if (!matrix) continue;
    const key = id + face.layer + face.dir;
    if (!itemFaces.has(key)) {
      const tex = assets.images[assets.data.textures[face.layer]],
        tile = document.createElement("canvas");
      tile.width = tile.height = 16;
      const g = tile.getContext("2d");
      g.drawImage(tex, 0, 0);
      const p = g.getImageData(0, 0, 16, 16);
      const tint = assets.data.items[id]?.model?.tints?.[0];
      if (face.tintindex === 0 && tint) {
        g.drawImage(
          assets.images["colormap/grass"],
          Math.floor(255 * (1 - tint.temperature)),
          Math.floor(255 * (1 - tint.temperature * tint.downfall)),
          1,
          1,
          0,
          0,
          1,
          1,
        );
        const rgb = g.getImageData(0, 0, 1, 1).data;
        for (let i = 0; i < p.data.length; i += 4)
          for (let j = 0; j < 3; j++) p.data[i + j] *= rgb[j] / 255;
      }
      g.putImageData(p, 0, 0);
      itemFaces.set(key, tile);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(...matrix);
    ctx.drawImage(itemFaces.get(key), -8, -8);
    ctx.restore();
  }
}

function playKey(e) {
  if (scene.health <= 0) return;
  if (inventory) return inventoryKey(e);
  if (!paused && e.code !== "Escape" && e.code !== "F11" && e.code !== "F12") {
    e.preventDefault();
  }
  if (!paused && !e.repeat && e.code === "KeyW") {
    const now = performance.now();
    if (now - (scene.lastWTap ?? 0) < 300) scene.sprintActive = true;
    scene.lastWTap = now;
  }
  if(!paused&&e.code==="KeyQ"){
    scene.stopUse();dropSlot(scene.slot,e.ctrlKey);return;
  }
  if(!paused&&!e.repeat&&e.code==="KeyF"){
    const primary=stackAt(scene.slot),other=stackAt(104);
    putStack(scene.slot,other);putStack(104,primary);
    scene.stopUse();
    return;
  }
  if(!paused&&!e.repeat&&e.code==="KeyE"&&scene.riding?.slots){
    e.preventDefault();openVehicleStorage(scene.riding);return;
  }
  if (!paused && !scene.creative && !e.repeat && e.code === "KeyE") {
    e.preventDefault();
    openStorage(false);
    return;
  }
  if (!paused && scene.creative && !e.repeat) {
    if(/^Digit[1-9]$/.test(e.code)&&(scene.keys.has("KeyC")||scene.keys.has("KeyX"))){
      creativeBar(Number(e.code.slice(-1))-1,scene.keys.has("KeyC"));
      e.preventDefault();return;
    }
    if (e.code === "KeyE") {
      e.preventDefault();
      pause();
      inventory = true;
      bagSelect(bagTab);
      targets = [];
      return;
    }
    if (e.code === "Space") {
      if (scene.jumpTime > 0) {
        scene.flying = !scene.flying;
        if (scene.flying && scene.grounded) scene.dy = 0.42;
        scene.jumpTime = 0;
      } else scene.jumpTime = 7;
    }
  }

  if (e.code === "Escape") {
    if (!e.repeat) paused ? resume() : pause();
    return;
  }
  if (paused) return;
  if (e.code === "F1" && !e.repeat) {
    e.preventDefault();
    hideHud = !hideHud;
  }
  if (/^Digit[1-9]$/.test(e.code)){
    const slotIdx = Number(e.code.slice(-1)) - 1;
    if(scene.slot!==slotIdx)selectGameplayHotbar(slotIdx);
  }
  scene.keys.add(e.code);
}
let deathTime = null;
// Hud.extractFood: one frame of jitter per cadence while the player has no saturation.
function hungerHudMotion(t){
  const tick=t.time|0;
  if(!(t.saturation<=0)||tick%(t.food*3+1)!==0)return null;
  const multiplier=0x5deece66dn;
  let seed=BigInt.asUintN(48,BigInt(Math.imul(tick,312871))^multiplier);
  function next31(){
    seed=BigInt.asUintN(48,seed*multiplier+11n);
    return Number(seed>>17n);
  }
  // Match the preceding vanilla heart draws' consumption of this HUD-only random stream.
  const absorption=Math.ceil(Math.max(0,t.statusEffects?.["minecraft:absorption"]?.points??0));
  if(Math.ceil(t.health)+absorption<=4)
    for(let i=0;i<10+Math.ceil(absorption/2);i++)next31();
  return Array.from({length:10},()=>{
    let bits;
    do bits=next31();while(bits>=2147483646); // LegacyRandomSource.nextInt(3) rejection.
    return bits%3-1;
  });
}
function deathScreen(now, mid) {
  if (deathTime === null) {
    deathTime = now;
    scene.lastDeath={dimension:scene.currentDimension(),pos:[scene.x,scene.y,scene.z].map(Math.floor)};
    pause();
    if (inventory && !scene.creative) returnInputs();
    inventory = false;
    for (const i of [...Array(36).keys(),100,101,102,103,104]) {
      const stack = stackAt(i);
      if (!stack) continue;
      if (scene.y >= scene.source.minY&&!stack.components?.enchantments?.vanishing_curse)
        for (let j = 0; j < stack.n; j++) {
          const angle = Math.random() * 2 * Math.PI,
            r = Math.random() * 0.5;
          scene.drops.push({
            id: stack.id,
            components: stack.components,
            damage: stack.damage,
            x: scene.x,
            y: scene.y + 1.32,
            z: scene.z,
            dx: Math.sin(angle) * r,
            dy: 0.2,
            dz: Math.cos(angle) * r,
            age: 0,
            bob: angle,
          });
        }
      putStack(i, null);
    }
    storeWorld();
  }
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#50000060");
  gradient.addColorStop(1, "#803030a0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  const title =
    lang[state.mode === 1 ? "deathScreen.title.hardcore" : "deathScreen.title"];
  ctx.save();
  ctx.translate(mid, 30);
  ctx.scale(2, 2);
  text(title, -Math.floor(width(title) / 2), 0);
  ctx.restore();
  const ready = now - deathTime >= 1000;
  if (state.mode !== 1)
    action(
      mid - 100,
      (H >> 2) + 72,
      200,
      lang["deathScreen.respawn"],
      () => {
        if(scene.nether){travel(null);return;}
        scene.respawn();
        deathTime = null;
        storeWorld();
        resume();
      },
      ready,
    );
  action(
    mid - 100,
    (H >> 2) + 96,
    200,
    lang["deathScreen.titleScreen"],
    leave,
    ready,
  );
}
const waterScreenPatterns=new Map();
function drawWaterScreenOverlay(t){
  const src=img.water_screen_overlay,y=t.y+t.eyeHeight;
  if(!src||t.nether||t.end||!t.inWater(y))return;
  const packed=t.packedAt(Math.floor(t.x),Math.floor(y),Math.floor(t.z));
  const level=Math.max(packed>>4,(packed&15)-(t.skyDarken??0));
  let pattern=waterScreenPatterns.get(level);
  if(!pattern){
    // LevelExtractor / Lightmap.getBrightness; the tint is packed as ARGB.
    const f=Math.fround,v=f(level/15),shade=f(v/f(4-f(3*v)));
    const texture=document.createElement("canvas");
    texture.width=src.width;texture.height=src.height;
    const g=texture.getContext("2d");
    g.filter="brightness("+(Math.floor(f(shade*255))/255)+")";
    g.drawImage(src,0,0);
    pattern=ctx.createPattern(texture,"repeat");
    waterScreenPatterns.set(level,pattern);
  }
  // ScreenEffectRenderer.submitWater: the HUD quad is +/-1 at z=-.5,
  // spans 4 UV repeats, and scrolls with the held camera direction.
  const w=gui.width/guiScale,h=gui.height/guiScale,aspect=w/h;
  const hudFov=70*(1+(Math.fround(.85714287)-1)*video.fovEffect);
  const slope=Math.tan(hudFov*Math.PI/360),du=2*slope*aspect/w,dv=2*slope/h;
  const u=-t.yaw/64+2+slope*aspect,v=t.pitch/64+2-slope;
  pattern.setTransform(new DOMMatrix([-1/(du*src.width),0,0,1/(dv*src.height),u/du,-v/dv]));
  const margin=Math.max(0,w*.5*(1-2/(slope*aspect)));
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha=25/255;ctx.fillStyle=pattern;
  ctx.fillRect(margin,0,w-2*margin,h);
  ctx.restore();
}
// ONE_MINUS_SRC_COLOR with a grayscale texture equals black with that alpha.
let vignetteMask;
// WorldBorder.Settings.DEFAULT and the absolute coordinate cap of the Overworld.
function borderWarning(x,z){
  const distance=29999984-Math.max(Math.abs(x),Math.abs(z));
  return Math.max(0,Math.min(1,1-distance/5));
}
let borderMask;
function drawVignette(strength,warning){
  if(!vignetteMask){
    const src=img.vignette;
    vignetteMask=document.createElement("canvas");
    vignetteMask.width=src.width;
    vignetteMask.height=src.height;
    const g=vignetteMask.getContext("2d");
    g.drawImage(src,0,0);
    const pixels=g.getImageData(0,0,src.width,src.height),d=pixels.data;
    for(let i=0;i<d.length;i+=4){
      d[i+3]=d[i];
      d[i]=d[i+1]=d[i+2]=0;
    }
    g.putImageData(pixels,0,0);
  }
  strength=Math.max(0,Math.min(1,strength));
  if(warning>0){
    // Multiply the world alone, leaving the hotbar and other overlays unchanged.
    if(!borderMask){
      borderMask=document.createElement("canvas");
      borderMask.width=vignetteMask.width;
      borderMask.height=vignetteMask.height;
      borderMask.style.cssText="mix-blend-mode:multiply;pointer-events:none";
      gui.before(borderMask);
    }
    const red=Math.floor(255*strength*(1-warning));
    const gb=Math.floor(255*(strength+(1-strength)*warning));
    const g=borderMask.getContext("2d");
    g.globalCompositeOperation="copy";
    g.drawImage(vignetteMask,0,0);
    g.globalCompositeOperation="source-in";
    g.fillStyle="rgb("+(255-red)+","+(255-gb)+","+(255-gb)+")";
    g.fillRect(0,0,borderMask.width,borderMask.height);
    return;
  }
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.globalAlpha=strength;
  ctx.drawImage(vignetteMask,0,0,W,H);
  ctx.restore();
}
// Hud.extractAirBubbles, ordinary Survival HUD with the existing 300-tick air supply.
function drawAirSupply(t,draw,xRight,y){
  const max=300,air=Math.max(0,Math.min(max,t.airTicks)),under=t.inWater(t.y+t.eyeHeight);
  if(!under&&air===max)return;
  const full=Math.ceil((air-2)*10/max),popping=Math.ceil(air*10/max);
  const emptyAfter=Math.ceil((air+(air>0&&under?1:0))*10/max);
  const tick=t.time|0;
  let wobble=null;
  if(emptyAfter===0&&!(tick&1)){
    // Hud shares LegacyRandomSource with the preceding health and food extraction.
    const multiplier=25214903917n,mask=(1n<<48n)-1n;
    let seed=(BigInt(Math.imul(tick,312871))^multiplier)&mask;
    function next31(){seed=(seed*multiplier+11n)&mask;return Number(seed>>17n);}
    wobble=()=>next31()>>>30;
    const absorb=Math.ceil(Math.max(0,t.statusEffects?.["minecraft:absorption"]?.points??0));
    if(Math.ceil(t.health)+absorb<=4)
      for(let i=0;i<10+Math.ceil(absorb/2);i++)wobble();
    if(t.saturation<=0&&tick%(t.food*3+1)===0)
      for(let i=0;i<10;i++){let b;do b=next31();while(((b-b%3+2)|0)<0);}
  }
  for(let i=1;i<=10;i++){
    const x=xRight-(i-1)*8-9;
    if(i<=full)draw("air",x,y,9,9);
    else if(under&&i===popping&&full!==popping)draw("air_bursting",x,y,9,9);
    else if(i>emptyAfter)draw("air_empty",x,y+(wobble?.()??0),9,9);
  }
}
// GuiPipeline.CROSSHAIR inverts the destination under the white sprite.
// Composite only this 15x15 overlay to avoid a WebGL framebuffer readback.
const reticle=document.createElement("canvas");
reticle.width=16;reticle.height=33;
reticle.hidden=true;
reticle.style.cssText="inset:auto;pointer-events:none;image-rendering:pixelated;mix-blend-mode:difference";
document.body.appendChild(reticle);
let reticleSize="";
function updateReticle(px,py){
  const show=!!(playing&&!paused&&!hideHud&&!optionsOpen&&scene?.health>0);
  if(reticle.hidden===show)reticle.hidden=!show;
  if(!show)return;
  const scale=video.attackIndicator===1?scene.attackScale():1;
  const progress=scale<1?Math.floor(scale*17):scene.fullAttackIndicator?-2:-1;
  const size=[px,py,guiScale,progress].join();
  if(size===reticleSize)return;
  reticleSize=size;
  const g=reticle.getContext("2d");
  g.imageSmoothingEnabled=false;
  g.clearRect(0,0,16,33);
  const x=(W>>1)-8,y=(H>>1)-8;
  g.drawImage(img["hud/crosshair"],((W-15)>>1)-x,((H-15)>>1)-y,15,15);
  if(progress===-2)g.drawImage(img["hud/crosshair_attack_indicator_full"],0,17,16,16);
  else if(progress>=0){
    g.drawImage(img["hud/crosshair_attack_indicator_background"],0,17,16,4);
    if(progress)g.drawImage(img["hud/crosshair_attack_indicator_progress"],0,0,progress,4,0,17,progress,4);
  }
  const sx=100*guiScale/px,sy=100*guiScale/py;
  reticle.style.left=x*sx+"%";
  reticle.style.top=y*sy+"%";
  reticle.style.width=16*sx+"%";
  reticle.style.height=33*sy+"%";
}
let crossing=null,portalFailureUntil=0,entityPortalWork=null;
function cancelEntityPortalWork(){
  const job=entityPortalWork;
  if(!job)return;
  entityPortalWork=null;
  job.source?.close();
}
function hasPortalActor(t,task){
  const {kind,actor}=task;
  if(kind==="mob")return t.animals.all.get(actor.spawnId)===actor&&!(actor.health<=0)&&
    t.riding?.spawnId!==actor.spawnId&&!actor.leashed&&!actor.leash;
  if(kind==="cart")return t.vehicles.includes(actor)&&t.riding!==actor&&t.vehicleInventory!==actor&&
    station?.box!==actor&&!t.openChest?.includes(actor);
  return t.drops.includes(actor);
}
function removePortalActor(t,task){
  const {kind,actor}=task;
  if(kind==="mob"){
    const id=actor.spawnId,enabled=t.animals.active,wasDead=t.animals.dead.has(id);
    t.animals.all.delete(id);
    t.animals.active=enabled.filter(m=>m!==actor);
    if(/^-?\d+,-?\d+:/.test(id))t.animals.dead.add(id);
    return ()=>{
      t.animals.all.set(id,actor);t.animals.active=enabled;
      if(!wasDead)t.animals.dead.delete(id);
    };
  }
  const key=kind==="cart"?"vehicles":"drops",old=t[key];
  t[key]=old.filter(e=>e!==actor);
  return ()=>{t[key]=old;};
}
async function advanceEntityPortal(t){
  if(entityPortalWork||crossing||!playing||t.portalRequest||!t.entityPortals.queue.length)return false;
  const job={worldId,source:null},work=t.entityPortals,task=work.queue.shift();
  const {actor,frame}=task;
  if(!hasPortalActor(t,task)){work.pending.delete(actor);return false;}
  entityPortalWork=job;
  const key=frame.end?(t.end?"overworldRealm":"endRealm"):"otherRealm",remote=t[key];
  try{
    const from={state:{...state},nether:t.nether,end:t.end,spawn:t.spawn,
      otherRealm:t.otherRealm,overworldRealm:t.overworldRealm,endRealm:t.endRealm};
    const seed=resolveSeed(from),dimension=frame.end?(t.end?"minecraft:overworld":"minecraft:the_end"):!t.nether;
    job.source=realmSource(from,seed,presets[state.type]==="minecraft:normal",dimension);
    const target=await planEntityPortal(t.data,from,job.source,task,seed);
    if(entityPortalWork!==job||scene!==t||t.entityPortals!==work||!playing||job.worldId!==worldId||remote!==t[key]||!hasPortalActor(t,task))return false;
    const priorSeed=state.resolvedSeed,undo=removePortalActor(t,task);
    t[key]=target;state.resolvedSeed=seed;
    if(!storeWorld()){
      undo();state.resolvedSeed=priorSeed;t[key]=remote;
      actor.portalCooldown=300;
      return false;
    }
    return true;
  }catch(error){
    if(entityPortalWork===job){
      actor.portalCooldown=300;
      console.warn("Entity portal routing failed; retained the source actor",error);
    }
    return false;
  }finally{
    work.pending.delete(actor);
    job.source?.close();
    if(entityPortalWork===job)entityPortalWork=null;
  }
}
async function travel(entry){
  if(crossing||!playing)return;
  scene.portalRequest=null;
  scene.keys.clear();scene.stopUse();
  scene.portalCooldown=10;
  if(!storeWorld()){portalFailureUntil=performance.now()+4000;return;}
  cancelEntityPortalWork();
  const token=crossing={};
  let source;
  try{
    const before=JSON.parse(localStorage.getItem(prefix+worldId));
    const seed=resolveSeed(before);
    const targetDim=entry?.end?(before.end?"minecraft:overworld":"minecraft:the_end"):!before.nether;
    source=realmSource(before,seed,presets[state.type]==="minecraft:normal",targetDim);
    token.source=source;
    await scene.noise?.suspendStream();
    if(crossing!==token){source?.close();return;}
    const next=await destination(assets.data,before,source,entry,seed);
    if(crossing!==token){source?.close();return;}
    // Keep the old source alive until reset and the single-key save succeed.
    const old=scene.noise,builder=scene.builder,priorSeed=state.resolvedSeed;
    scene.builder=null;
    try{
      scene.reset(next,state.flatSettings,source);
      state.resolvedSeed=seed;
      if(!entry)scene.respawn();
      if(!storeWorld())throw Error("Could not save dimension change");
    }catch(error){
      state.resolvedSeed=priorSeed;
      if(old){old.colorsReady=false;old.suspended=false;}
      scene.reset(before,state.flatSettings,old);
      if(!old)builder.close();
      throw error;
    }
    builder.close();
    deathTime=null;
    if(!entry)resume();
    else scene.localSound("block.portal.travel",[scene.x,scene.y,scene.z],.25,1);
  }catch(e){
    if(source!==scene.noise)source?.close();
    if(crossing===token){
      console.error("Portal transfer failed",e);
      portalFailureUntil=performance.now()+4000;
    }
  }finally{
    if(crossing===token){if(scene.noise)scene.noise.suspended=false;crossing=null;scene.last=0;scene.elapsed=0;}
  }
}
const fallingViewBlocks=new Set(["minecraft:sand","minecraft:red_sand","minecraft:gravel"]);
const fallingViewTextures=new Map();
function drawFallingBlockScreenOverlay(t){
  if(t.nether||t.end||t.sleeping||t.spectator||t.health<=0)return;
  const part=t.elapsed/50,eye=[t.x,t.y,t.z].map((v,i)=>t.old[i]+(v-t.old[i])*part);
  eye[1]+=t.lastCameraHeight+(t.cameraHeight-t.lastCameraHeight)*part;
  if(t.inWater(eye[1],eye[0],eye[2])||t.block(...eye.map(Math.floor))==="minecraft:lava")return;
  // LevelExtractor.getViewBlockingState queries the culling near plane's box.
  const a=t.yaw*Math.PI/180,p=t.pitch*Math.PI/180,sy=Math.sin(a),cy=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p);
  const forward=[-sy*cp,-sp,cy*cp],up=[-sy*sp,cp,cy*sp],right=[-cy,0,-sy];
  const w=gui.width/guiScale,h=gui.height/guiScale,aspect=w/h,near=.05;
  const current=t.viewState.lastFov+(t.viewState.fov-t.viewState.lastFov)*part;
  const halfY=near*Math.tan(video.fov*Math.max(1,current)*Math.PI/360);
  const center=eye.map((v,i)=>v+near*forward[i]);
  const spread=up.map((v,i)=>halfY*(Math.abs(v)+aspect*Math.abs(right[i])));
  const min=center.map((v,i)=>Math.floor(v-spread[i])),max=center.map((v,i)=>Math.floor(v+spread[i]));
  let found;
  outer:for(let z=min[2];z<=max[2];z++)for(let y=min[1];y<=max[1];y++)for(let x=min[0];x<=max[0];x++){
    const id=t.block(x,y,z);if(fallingViewBlocks.has(id)){found=id;break outer;}
  }
  if(!found)return;
  let texture=fallingViewTextures.get(found);
  if(!texture){
    const src=img["block/"+found.slice(10)];if(!src)return;
    texture=document.createElement("canvas");texture.width=src.width;texture.height=src.height;
    const g=texture.getContext("2d");g.filter="brightness("+(25/255)+")";g.drawImage(src,0,0);
    fallingViewTextures.set(found,texture);
  }
  // ScreenEffectRenderer.submitBlockSprite: reversed U, +/-1 quad at z=-.5, dry HUD FOV 70.
  const slope=Math.tan(35*Math.PI/180),halfW=w/(aspect*slope),halfH=h/slope;
  ctx.save();ctx.globalCompositeOperation="destination-over";ctx.globalAlpha=1;ctx.imageSmoothingEnabled=false;
  ctx.translate(w,0);ctx.scale(-1,1);
  ctx.drawImage(texture,w/2-halfW,h/2-halfH,2*halfW,2*halfH);
  ctx.restore();
}
function worldFrame(now) {
  targets = [];
  if(crossing){
    ctx.globalAlpha=1;
    tile("menu_background",0,0,W,H);
    const label=lang["multiplayer.downloadingTerrain"];
    text(label,(W-width(label))>>1,H>>1);
    return;
  }
  if (paused) gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[0].frame);
  scene.draw(now, paused && !inventory, hideHud);
  updateRecords(scene,paused&&!inventory);
  if(scene.portalRequest&&!inventory&&!paused&&scene.health>0)travel(scene.portalRequest);
  else if(!paused&&!entityPortalWork&&scene.entityPortals.queue.length)void advanceEntityPortal(scene);
  if (paused) blurBackground();
  gl.useProgram(program);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, W, H);
  drawWaterScreenOverlay(scene);
  if(scene.portalTime&&!paused){
    const t=Math.min(1,scene.portalTime/80);
    ctx.globalAlpha=.2+.8*t**4;
    ctx.drawImage(scene.images["block/nether_portal"],0,0,W,H);
    ctx.globalAlpha=1;
  }
  drawFallingBlockScreenOverlay(scene);
  if(now<portalFailureUntil){
    const message=lang["connect.failed"];
    text(message,(W-width(message))>>1,36);
  }
  if(video.vignette)drawVignette(scene.vignetteBrightness??1,borderWarning(scene.x,scene.z));
  if(!paused&&!inventory&&!hideHud&&scene.pull?.id!=="minecraft:spyglass")drawEntityName(scene.entityNameLabel,W,H);
  if(scene.pull?.id==="minecraft:spyglass"){
    const size=Math.floor(Math.min(W,H)*scene.scopeScale),x=Math.trunc((W-size)/2),y=Math.trunc((H-size)/2);
    ctx.drawImage(img.scope,x,y,size,size);
    ctx.fillStyle="#000";
    if(x>0){ctx.fillRect(0,0,x,H);ctx.fillRect(x+size,0,W-x-size,H)}
    if(y>0){ctx.fillRect(0,0,W,y);ctx.fillRect(0,y+size,W,H-y-size)}
  }
  if(scene.hotbar[scene.slot]==="minecraft:filled_map")drawMap(ctx,img,scene,scene.components[scene.slot],W,H);
  else if(scene.equipment[4]?.id==="minecraft:filled_map")drawMap(ctx,img,scene,scene.equipment[4].components,W,H);
  if(optionsOpen)return optionsMenu();
  const mid = W >> 1;
  const draw = (name, x, y, w, h) =>
    ctx.drawImage(img["hud/" + name], x, y, w, h);
  if (scene.health <= 0) {
    deathScreen(now, mid);
    return;
  }
  // Hud.extractSelectedItemName and the selected-stack timer.
  const selected=scene.hotbar[scene.slot],view=scene.viewState;
  if(selected!==view.highlight){
    view.highlight=selected;
    view.highlightUntil=scene.time+Math.floor(40*video.notice);
  }
  if (!hideHud) {
    const showInventoryEffects=inventory&&!tableOpen&&!furnace&&!scene.openChest&&
      inventoryCanShowEffects(W,usingCreativeBag()?195:176);
    if(!showInventoryEffects)for(const e of hudEffectSlots(scene,W)){
      draw("effect_background",e.x,e.y,24,24);
      ctx.save();
      ctx.globalAlpha=e.alpha;
      ctx.drawImage(img[e.image],e.x+3,e.y+3,18,18);
      ctx.restore();
    }
    if(scene.discUntil>scene.time){
      const notice=lang["record.nowPlaying"].replace(/%(1\$)?s/,lang[scene.discNotice]??scene.discNotice);
      text(notice,mid-(width(notice)>>1),H-72);
    }else if(scene.barUntil>scene.time){
      ctx.save();
      ctx.globalAlpha=Math.min(1,(scene.barUntil-scene.time)/20);
      const notice=scene.bedMessage?lang[scene.bedMessage]:scene.barNotice;
      if(notice)text(notice,mid-(width(notice)>>1),H-72);
      ctx.restore();
    }
    if(selected&&view.highlightUntil>scene.time){
      const label=stackName(selected,scene.components[scene.slot]);
      ctx.save();
      ctx.globalAlpha=Math.min(255,Math.floor((view.highlightUntil-scene.time)*25.6))/255;
      text(label,Math.floor((W-width(label))/2),H-59+(scene.creative?14:0));
      ctx.restore();
    }
    if(video.attackIndicator===2&&scene.attackScale()<1){
      const h=Math.floor(scene.attackScale()*19),attackX=mid+(video.leftHanded?-113:97);
      draw("hotbar_attack_indicator_background",attackX,H-20,18,18);
      if(h)ctx.drawImage(img["hud/hotbar_attack_indicator_progress"],0,18-h,18,h,attackX,H-2-h,18,h);
    }
    const off=stackAt(104);
    if(off){
      const offX=mid+(video.leftHanded?101:-117);
      draw(video.leftHanded?"hotbar_offhand_right":"hotbar_offhand_left",mid+(video.leftHanded?91:-120),H-23,29,24);
      drawItem(off.id,offX,H-19,off.damage,true,off.components);
      if(off.n>1)text(String(off.n),offX+17-width(String(off.n)),H-10);
    }
    draw("hotbar", mid - 91, H - 22, 182, 22);
    if(scene.boss){
      const bw=182,bx=mid-bw/2,by=12,ratio=Math.max(0,Math.min(1,scene.boss.health/scene.boss.maxHealth));
      const bTitle=lang["entity.minecraft."+scene.boss.name]??scene.boss.name;
      text(bTitle,mid-Math.floor(width(bTitle)/2),2);
      ctx.fillStyle="#3a0844";ctx.fillRect(bx,by,bw,5);
      ctx.fillStyle="#d820e0";ctx.fillRect(bx,by,Math.floor(bw*ratio),5);
    }
    draw("hotbar_selection", mid - 92 + scene.slot * 20, H - 23, 24, 23);
    if (!scene.creative) {
      const need = scene.xpForLevel?.() || 7;
      const ratio = Math.max(0, Math.min(1, (scene.xp ?? 0) / need));
      ctx.drawImage(img["hud/experience_bar_background"], mid - 91, H - 29, 182, 5);
      if (ratio > 0) {
        ctx.fillStyle = "#80ff20";
        ctx.fillRect(mid - 91, H - 28, Math.floor(182 * ratio), 3);
      }
      if (scene.level > 0) {
        const lvl = String(scene.level);
        text(lvl, mid - Math.floor(width(lvl) / 2), H - 38);
      }
    }
    scene.hotbar.forEach((id, i) => {
      if (id) drawItem(id, mid - 88 + i * 20, H - 19, scene.damage[i],i===scene.slot?false:null,scene.components[i]);
      if (id && !scene.creative && scene.counts[i] > 1) {
        const n = String(scene.counts[i]);
        text(n, mid - 71 + i * 20 - width(n), H - 10);
      }
    });
    const foodMotion=state.mode!==2?hungerHudMotion(scene):null;
    if (state.mode !== 2) {
      const armor=scene.armorValues().defense;
      // Hud.extractPlayerHealth: cycle of maxHealth + 5 (20 + 5 for this HUD).
      const raisedHeart=scene.statusEffects?.["minecraft:regeneration"]?.duration>0 ? scene.time%25 : -1;
      draw("experience_bar_background", mid - 91, H - 29, 182, 5);
      for (let i = 0; i < 10; i++) {
        const x = mid - 91 + i * 8,
          r = mid + 82 - i * 8,
          heartY = H - 39 - (i === raisedHeart ? 2 : 0);
        draw(
          state.mode === 1 ? "heart/container_hardcore" : "heart/container",
          x,
          heartY,
          9,
          9,
        );
        if (Math.ceil(scene.health) > i * 2)
          draw(
            "heart/" +
              (state.mode === 1 ? "hardcore_" : "") +
              (Math.ceil(scene.health) === i * 2 + 1 ? "half" : "full"),
            x,
            heartY,
            9,
            9,
          );
        if(armor)draw(armor>2*i+1?"armor_full":armor===2*i+1?"armor_half":"armor_empty",x,H-49,9,9);
        const foodY=H-39+(foodMotion?.[i]??0);
        draw(scene.hungerTicks>0?"food_empty_hunger":"food_empty", r, foodY, 9, 9);
        if (scene.food > i * 2)
          draw(
            (scene.food === i * 2 + 1 ? "food_half" : "food_full")+(scene.hungerTicks>0?"_hunger":""),
            r,
            foodY,
            9,
            9,
          );
      }
      drawAirSupply(scene,draw,mid+91,H-49);
    }

  }
  if (scene.noise?.error && !hideHud)
    text("Local terrain unavailable. Retrying...", 5, 6);
  if (!paused) return;
  if (inventory) {
    inventoryEffectTooltip=null;
    if (usingCreativeBag()) bag();
    else storageScreen();
    screenBundleHover();
    // EffectsInInventory.setTooltipForNextFrame: paint on top of the panel.
    if(inventoryEffectTooltip)tip(inventoryEffectTooltip.name,inventoryEffectTooltip.elapsed);
    return;
  }
  tile("inworld_menu_background", 0, 0, W, H);
  text(lang["menu.game"], mid - (width(lang["menu.game"]) >> 1), 40);
  const y = Math.floor((H - 166) / 4) + 50;
  action(mid - 102, y, 204, lang["menu.returnToGame"], resume);
  action(mid - 102, y + 24, 98, lang["gui.advancements"]);
  action(mid + 4, y + 24, 98, lang["gui.stats"]);
  [
    "friends",
    "pause_menu/other_players",
    "pause_menu/bug",
    "pause_menu/feedback",
  ].forEach((name, i) => {
    const x = mid - 46 + i * 24,
      w = [16, 16, 13, 20][i],
      d = (20 - w) >> 1;
    action(x, y + 48, 20, "", null, i !== 1);
    ctx.drawImage(img[name], x + d, y + 48 + d, w, w);
  });
  action(mid - 102, y + 72, 98, lang["menu.options"],openOptions);
  action(mid + 4, y + 72, 98, lang["options.worldOptions.button"]);
  action(mid - 102, y + 96, 204, lang["menu.returnToMenu"], leave);
  if (saveFailed) text(lang["commands.save.failed"], 5, H - 12);
}

const start = performance.now();
let panoramaTime=0,panoramaLast=start;
function render(now) {
  glintTime=now;
  if(video.fps){
    const step=1000/video.fps;
    if(now-lastFrame<step-.4){requestAnimationFrame(render);return;}
    lastFrame=now-((now-lastFrame+.4)%step-.4);
  }
  const px = Math.round(innerWidth * devicePixelRatio),
    py = Math.round(innerHeight * devicePixelRatio);
  if (bg.width !== px || bg.height !== py || !W) {
    bg.width = gui.width = px;
    bg.height = gui.height = py;
    gl.viewport(0, 0, px, py);
    resizeBuffers(px, py);
    let scale = Math.max(1, Math.floor(Math.min(px / 320, py / 240)));
    if(video.scale)scale=Math.min(scale,video.scale);
    W = Math.ceil(px / scale);
    H = Math.ceil(py / scale);
    guiScale=scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  if(borderMask)borderMask.hidden=!playing||!video.vignette||!borderWarning(scene.x,scene.z);
  updateReticle(px,py);
  if (playing) {
    worldFrame(now);
    requestAnimationFrame(render);
    return;
  }
  gl.uniform1f(aspect, px / py);
  panoramaTime+=(now-panoramaLast)*video.panorama/100;panoramaLast=now;
  gl.uniform1f(spin, (panoramaTime * 0.002 * Math.PI) / 180);
  if (state || optionsOpen) gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[0].frame);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (state || optionsOpen) blurBackground();
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.drawImage(img.overlay, 0, 0, W, H);
  targets = [];
  if(optionsOpen){optionsMenu();requestAnimationFrame(render);return;}
  if (state) {
    if (loading) {
      tile("menu_background", 0, 0, W, H);
      const message = "Generating terrain on this PC...";
      text(message, (W - width(message)) >> 1, (H >> 1) - 16);
      action(
        (W >> 1) - 75,
        (H >> 1) + 10,
        150,
        lang["gui.cancel"],
        cancelLoading,
      );
    } else if (editor) flatMenu(now);
    else if (state.list) worldList(now);
    else createScreen(now);
    requestAnimationFrame(render);
    return;
  }
  ctx.globalAlpha = returned
    ? 1
    : Math.max(0, Math.min(1, (now - start) / 1000 - 1));
  // TitleScreen.init, createNormalMenuOptions and getHorizontalPosition
  const mid = W >> 1,
    y = (H >> 2) + 48;
  if (ctx.globalAlpha > 0) area(mid - 100, y, 200, 20, singleplayer);
  ["menu.singleplayer", "menu.multiplayer", "menu.online"].forEach((key, i) =>
    button(mid - 100, y + i * 24, 200, key),
  );
  button(mid - 34, y + 72, 20, "friends", 16);
  button(mid - 10, y + 72, 20, "language", 15);
  area(mid+14,y+72,20,20,()=>{directAccess=true;optionsOpen="accessibility";videoScroll=0;});
  button(mid + 14, y + 72, 20, "accessibility", 15);
  area(mid-100,y+96,98,20,openOptions);
  button(mid - 100, y + 96, 98, "menu.options");
  button(mid + 2, y + 96, 98, "menu.quit");
  // LogoRenderer and SplashRenderer
  ctx.drawImage(
    logo,
    0,
    0,
    logo.width,
    (logo.height * 44) / 64,
    mid - 128,
    30,
    256,
    44,
  );
  ctx.drawImage(
    img.edition,
    0,
    0,
    img.edition.width,
    (img.edition.height * 14) / 16,
    mid - 64,
    67,
    128,
    14,
  );
  ctx.save();
  ctx.translate(W / 2 + 123, 69);
  ctx.rotate(-Math.PI / 9);
  const k =
    ((1.8 - Math.abs(Math.sin(now * 0.002 * Math.PI) * 0.1)) * 100) /
    (width(splash) + 32);
  ctx.scale(k, k);
  if(!video.hideSplash)text(splash, -Math.floor(width(splash) / 2), -8, true);
  ctx.restore();
  text("Minecraft 26.4", 2, H - 10);
  text(lang["title.credits"], W - width(lang["title.credits"]) - 2, H - 10);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
