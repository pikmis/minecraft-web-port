"""Local read-only bridge to the supplied archive and installed 26.4 assets."""
import json, os, webbrowser, sys, hashlib
from pathlib import Path
from zipfile import ZipFile
from http.server import BaseHTTPRequestHandler
from restart_local import ExclusiveLocalHTTPServer

base = Path(__file__).resolve().parent
assets = Path(os.environ["APPDATA"]) / "PrismLauncher/assets"
index = json.loads((assets/"indexes/36.json").read_bytes())["objects"]
archive = ZipFile(base.parent/"minecraft-26.4-sources.zip")
files = {"/": ("text/html", (base/"index.html").read_bytes()),
         "/all-blocks.js": ("text/javascript", (base/"all-blocks.js").read_bytes()),
         "/decor.js": ("text/javascript", (base/"decor.js").read_bytes()),
         "/functional-blocks.js": ("text/javascript", (base/"functional-blocks.js").read_bytes()),
         "/menus.js": ("text/javascript", (base/"menus.js").read_bytes()),
         "/title.js": ("text/javascript", (base/"title.js").read_bytes())}
icon=index.get("icons/icon_32x32.png",{}).get("hash")
if icon:
    iconfile=assets/"objects"/icon[:2]/icon
    if iconfile.is_file():
        payload=iconfile.read_bytes()
        if hashlib.sha1(payload).hexdigest()==icon:
            files["/favicon.ico"]=("image/png",payload)
def register(key,path):
    if path.startswith("gui/title/background/"):
        digest=index["minecraft/textures/"+path]["hash"]
        data=(assets/"objects"/digest[:2]/digest).read_bytes()
        assert hashlib.sha1(data).hexdigest()==digest
    else:
        data=archive.read("assets/minecraft/textures/"+path)
    files["/"+key]=("image/png",data)
for i in [*range(6),"overlay"]:
    register(str(i),f"gui/title/background/panorama_{i}.png")
for name in ["minecraft","minceraft","edition"]:
    register(name,"gui/title/"+name+".png")
for name in ["widget/button","widget/button_highlighted","icon/language","icon/accessibility","friends/friends"]:
    register(name.split("/")[-1],"gui/sprites/"+name+".png")
register("ascii","font/ascii.png")
def read(name):
    return archive.read("assets/minecraft/"+name).decode()
lang=json.loads(read("lang/en_us.json"))
for name in ["inworld_menu_background","menu_background","tab_header_background","header_separator","footer_separator"]:
    register(name,"gui/"+name+".png")
widgets=["tab","tab_highlighted","tab_selected","tab_selected_highlighted","text_field","text_field_highlighted","button_disabled"]
for name in widgets:
    register(name,"gui/sprites/widget/"+name+".png")
register("nonlatin_european","font/nonlatin_european.png")
register("accented","font/accented.png")
chars=[list(row) for f in json.loads(read("font/include/default.json"))["providers"][:3] for row in f["chars"]]
presets=json.loads(archive.read("data/minecraft/tags/worldgen/world_preset/normal.json"))["values"]
labels=lang
files["/data"]=("application/json", json.dumps([labels,read("texts/splashes.txt").splitlines(),read("shaders/core/panorama.fsh"),chars,presets,read("shaders/post/box_blur.fsh"),[v["uniforms"]["BlurConfig"][0]["value"] for v in json.loads(read("post_effect/blur.json"))["passes"]]]).encode())

import resources
resources.add(files,archive,register,base)
files["/icons.png"]=("image/png",(base/"icons.png").read_bytes())
files["/icons.json"]=("application/json",(base/"icons.json").read_bytes())
files["/audio.js"]=("text/javascript",(base/"audio.js").read_bytes())
renderer_payload=json.loads(files["/flat"][1])
renderer_states=renderer_payload["states"].keys()|renderer_payload["fenceGates"]["states"].keys()|renderer_payload["trapdoors"]["states"].keys()|{"minecraft:nether_portal"}
renderer_states.update(renderer_payload["shulkers"])
renderer_states.update(k for k,v in renderer_payload["dimensionStates"].items() if v.get("shapeKind"))
renderer_states.update(["minecraft:dirt_path","minecraft:farmland","minecraft:carved_pumpkin","minecraft:jack_o_lantern",
    "minecraft:anvil","minecraft:chipped_anvil","minecraft:damaged_anvil",
    "minecraft:amethyst_cluster","minecraft:small_amethyst_bud","minecraft:medium_amethyst_bud","minecraft:large_amethyst_bud"])
renderer_states.update(k for k in renderer_payload["copper"] if k.endswith("lightning_rod"))
renderer_states.update(k for k in renderer_payload["dimensionStates"] if k.endswith(("_coral","_coral_fan","_coral_wall_fan")))
renderer_states.update(renderer_payload["plants"])
renderer_states.update(renderer_payload["dimensionStates"])
renderer_states.update(k for k in renderer_payload["dimensionStates"] if k.endswith("_shelf"))
# Resolve only events referenced by supported 26.4 blocks and controls.
import re
def cached_resource(key):
    digest=index[key]["hash"]
    path=assets/"objects"/digest[:2]/digest
    data=path.read_bytes()
    if hashlib.sha1(data).hexdigest()!=digest:raise ValueError(key)
    return data
events={}
sets={}
record_files={}
try:
    sounds=json.loads(cached_resource("minecraft/sounds.json"))
    definitions=archive.read("net/minecraft/world/level/block/Blocks.java").decode()
    for block,definition in re.findall(r"public static final Block (\w+) = register\((.*?);",definitions,re.S):
        key="minecraft:"+block.lower()
        if key not in renderer_states:continue
        sound=re.search(r"\.sound\(BlockSoundSets\.(\w+)\)",definition)
        if not sound and "BlockBehaviour.Properties.of()" not in definition:continue
        name=sound[1].lower() if sound else "stone"
        try:sets[key]=json.loads(archive.read("data/minecraft/block_sound_set/"+name+".json"))
        except KeyError:continue
    needed={"entity.sheep.shear","item.dye.use","entity.cow.milk","entity.generic.drink","entity.creeper.primed","entity.generic.explode","entity.skeleton.shoot","entity.arrow.hit","weather.rain","weather.rain.above","weather.end_flash","item.lead.tied","item.lead.untied","item.lead.break","block.furnace.fire_crackle","block.crafter.craft","block.crafter.fail","block.lava.pop","block.lava.ambient","entity.player.splash","entity.player.splash.high_speed","entity.generic.eat","entity.player.burp","ui.button.click","entity.item.pickup"}
    needed.add("item.shield.break")
    needed.add("block.end_gateway.spawn")
    needed.add("entity.zombie.infect")
    needed.update(["entity.zombie_villager.cure","entity.zombie_villager.converted"])
    needed.update(["block.lever.click","block.copper_bulb.turn_on","block.copper_bulb.turn_off"])
    needed.update(f"block.{name}.click_{action}" for name in ("stone_button","wooden_button","wooden_pressure_plate","stone_pressure_plate","metal_pressure_plate") for action in ("on","off"))
    needed.update(f"block.{material}fence_gate.{action}" for material in ("","bamboo_wood_","cherry_wood_","nether_wood_") for action in ("open","close"))
    needed.update(["entity.lightning_bolt.thunder","entity.lightning_bolt.impact","block.anvil.land","block.anvil.destroy","block.anvil.use","item.axe.strip","item.shovel.flatten","item.hoe.till","block.pumpkin.carve","item.axe.scrape","item.axe.wax_off","item.honeycomb.wax_on","block.barrel.open","block.barrel.close","block.shulker_box.open","block.shulker_box.close","block.candle.ambient","block.candle.extinguish","item.flintandsteel.use","item.firecharge.use","block.portal.trigger","block.portal.travel","block.portal.ambient"])
    needed.update(t[action] for t in renderer_payload["dimensionStates"].values() if t.get("shapeKind")=="door" for action in ("openSound","closeSound"))
    needed.update(t[action] for t in renderer_payload["trapdoors"]["types"].values() for action in ("openSound","closeSound"))
    needed.update("item.brush.brushing."+kind for kind in ("generic","sand","gravel"))
    needed.update(f"entity.{animal}.{event}" for animal in json.loads((base/"mobs.json").read_text("utf8"))["types"] for event in ("ambient","step","hurt","death"))
    needed.update(k for k in sounds if k.startswith(("music_disc.","item.mace.","entity.fishing_bobber.","entity.ender_eye.","block.end_portal.","block.end_portal_frame.","entity.ender_dragon.","item.trident.","item.crossbow.","entity.firework_rocket.","entity.cushion.","block.vault.","item.bundle.","item.spear","item.goat_horn.sound.","item.bucket.empty_","item.bucket.fill_")))
    needed.add("entity.snowball.throw")
    needed.add("entity.ender_pearl.throw")
    needed.update("item.lodestone_compass.lock item.bottle.fill item.bottle.empty block.decorated_pot.insert block.decorated_pot.insert_fail item.ink_sac.use item.glow_ink_sac.use block.brewing_stand.brew item.bottle.fill_dragonbreath entity.ender_dragon.shoot entity.experience_orb.pickup entity.wind_charge.throw entity.wind_charge.wind_burst item.chorus_fruit.teleport item.honey_bottle.drink item.ominous_bottle.dispose entity.experience_bottle.throw entity.ice_ball.break entity.ice_ball.throw entity.egg.throw".split())
    needed.update(("entity.splash_potion.throw","entity.lingering_potion.throw"))
    needed.add("block.dispenser.launch")
    for soundset in sets.values():
        for k in ("place_sound","step_sound","break_sound"):
            if k in soundset and isinstance(soundset[k],str):needed.add(soundset[k].removeprefix("minecraft:"))
    pickup_sound_aliases = {
        "block.dispenser.powder_snow_collect_fill":"item.bucket.fill_powder_snow",
        "block.dispenser.powder_snow_collect_click":"block.dispenser.dispense",
    }
    needed.update(pickup_sound_aliases)
    for name in sorted(needed):
        choices=[]
        for entry in sounds.get(pickup_sound_aliases.get(name,name),{}).get("sounds",[]):
            spec={"name":entry} if isinstance(entry,str) else entry
            if spec.get("type","file")!="file":continue
            key=spec["name"].removeprefix("minecraft:")
            url="/audio/"+key
            try:
                if name.startswith("music_disc."):
                    resource="minecraft/sounds/"+key+".ogg"
                    digest=index[resource]["hash"]
                    if not (assets/"objects"/digest[:2]/digest).is_file():continue
                    record_files[url]=resource
                elif url not in files:files[url]=("audio/ogg",cached_resource("minecraft/sounds/"+key+".ogg"))
            except (KeyError,FileNotFoundError):continue
            choices.extend([dict(spec,url=url)]*spec.get("weight",1))
        if choices:events[name]=choices
except (KeyError,FileNotFoundError):
    pass
files["/audio"]=("application/json",json.dumps([events,sets]).encode())

# The experimental native engine is lazy. Installing this code alone never
# starts Java, and version 1 worlds continue on the previous chunk API.
import atexit
from full_http import FullGeneration
full_generation = FullGeneration(project=base.parent.parent)
atexit.register(full_generation.stop)

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/chunks-v2":
            return full_generation.handle(self)
        if self.path == "/eye-v2":
            return full_generation.handle(self,eye=True)
        if self.path == "/chest-loot-v2":
            return full_generation.handle(self,chest=True)
        if self.path not in ("/chunks","/models") or self.headers.get("Origin")!="http://127.0.0.1:"+str(self.server.server_port) or self.headers.get("Content-Type")!="application/json":
            return self.send_error(403)
        try:
            length=int(self.headers.get("Content-Length",0))
            if not 0<length<4096:raise ValueError()
            seed,positions=json.loads(self.rfile.read(length))
            if not re.fullmatch(r"-?[0-9]{1,19}",seed) or not -(2**63)<=int(seed)<2**63:raise ValueError()
            if not isinstance(positions,list) or len(positions)>9 or any(
                not isinstance(pair,list) or len(pair)!=2 or
                any(type(v)!=int or abs(v)>1875000 for v in pair) for pair in positions
            ):raise ValueError()
        except (ValueError,TypeError):
            return self.send_error(400)
        try:
            import generator,gzip
            data=generator.generate("models") if self.path=="/models" else [generator.generate(f"{seed} {x} {z}") for x,z in positions] if positions else generator.generate(seed)
            body=gzip.compress(json.dumps(data).encode(),compresslevel=1)
        except Exception:
            import traceback
            traceback.print_exc()
            return self.send_error(500)
        self.send_response(200)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Encoding","gzip")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        key = "/" if self.path == "/?generation=2" else self.path
        if key in record_files:
            kind,body="audio/ogg",cached_resource(record_files[key])
        elif key in files:
            kind,body=files[key]
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type",kind)
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__=="__main__":
    port=0 if "--test" in sys.argv else 26426
    try:
        local=ExclusiveLocalHTTPServer(("127.0.0.1",port),Handler)
    except OSError:
        if "--replace" in sys.argv and port != 0:
            from restart_local import RestartError, stop_our_listener
            import time
            try:
                old_pid = stop_our_listener(port, Path(__file__))
                for attempt in range(20):
                    try:
                        local = ExclusiveLocalHTTPServer(("127.0.0.1",port),Handler)
                        break
                    except OSError:
                        if attempt == 19:
                            raise
                        time.sleep(0.1)
            except (RestartError, OSError) as exc:
                print(f"Minecraft port was not restarted: {exc}",file=sys.stderr,flush=True)
                sys.exit(1)
            print(f"Replaced old Minecraft port (PID {old_pid}).",flush=True)
        else:
            import http.client
            existing=http.client.HTTPConnection("127.0.0.1",port,timeout=2)
            existing.request("GET","/title.js")
            if existing.getresponse().read()!=files["/title.js"][1]:
                raise
            webbrowser.open(f"http://127.0.0.1:{port}/")
            sys.exit(0)
    with local as server:
        url=f"http://127.0.0.1:{server.server_port}/"
        print(url,flush=True)
        if len(sys.argv)==1 or (sys.argv[1:] == ["--replace"]):
            webbrowser.open(url)
        server.serve_forever()


