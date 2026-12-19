"""Build the renderer model dependencies from the supplied 26.4 assets."""
import json

def add(files, archive, register, base):
    def read(path):
        return json.loads(archive.read(path+".json"))
    def resource(path):
        return read("assets/minecraft/"+path)
    def path(name):
        return name.removeprefix("minecraft:")
    data = "data/minecraft/"
    settings = read(data+"worldgen/flat_level_generator_preset/classic_flat")["settings"]
    dimension = read(data+"dimension_type/overworld")
    biome = read(data+"worldgen/biome/"+path(settings["biome"]))
    states, models, textures = {}, {}, set()
    def model(name):
        name=path(name)
        if name in models: return
        obj=models[name]=resource("models/"+name)
        if "parent" in obj: model(obj["parent"])
        for key,value in obj.get("textures",{}).items():
            if isinstance(value,dict):value=obj["textures"][key]=value["sprite"]
            if not value.startswith("#") and path(value)!="missingno": textures.add(path(value))
    # Keep this cutout model separate from the legacy full-cube model builder.
    icicles=resource("blockstates/icicle")
    mossCarpet=resource("blockstates/moss_carpet")
    nativePlants={"minecraft:"+n:resource("blockstates/"+n) for n in ("tall_grass","large_fern","lilac","peony","rose_bush","sunflower","pitcher_plant","azalea","flowering_azalea","cave_vines","cave_vines_plant","glow_lichen","big_dripleaf","big_dripleaf_stem",
        "small_dripleaf","vine","ice_crystal","amethyst_cluster","small_amethyst_bud","medium_amethyst_bud","large_amethyst_bud")}
    for native_definition in (icicles,mossCarpet,*nativePlants.values()):
        choices=native_definition["variants"].values() if "variants" in native_definition else (
            part["apply"] for part in native_definition["multipart"])
        for choice in choices: model(choice["model"])
    def original_block_tag(tag):
        out=set()
        for v in read(data+"tags/block/"+tag)["values"]:
            if v.startswith("#"):out.update(original_block_tag(path(v[1:])))
            else:out.add(v)
        return out
    fenceStates={key:resource("blockstates/"+path(key)) for key in sorted(original_block_tag("fence_gates"))}
    for definition in fenceStates.values():
        for variant in definition["variants"].values():model(variant["model"])
    fenceGates=dict(states=fenceStates,walls=sorted(original_block_tag("walls")))
    trapStates={key:resource("blockstates/"+path(key)) for key in sorted(original_block_tag("trapdoors"))}
    for definition in trapStates.values():
        for variant in definition["variants"].values():model(variant["model"])
    trapdoors=dict(states=trapStates,types={})
    flat={}
    biomes={}
    for name in read(data+"tags/worldgen/flat_level_generator_preset/visible")["values"]:

        obj=flat[path(name)]=read(data+"worldgen/flat_level_generator_preset/"+path(name))
        biomeName=obj["settings"]["biome"]
        biomes[biomeName]=read(data+"worldgen/biome/"+path(biomeName))
    for entry in archive.namelist():
        if entry.startswith("data/minecraft/worldgen/biome/") and entry.endswith(".json"):
            obj=json.loads(archive.read(entry))
            biomes["minecraft:"+entry.split("/")[-1][:-5]]={k:obj.get(k,{}) for k in ("effects","temperature","downfall","attributes","has_precipitation")}
    # Surface material rules emit simple blocks; add the raw noise vein palette too.
    def surface_blocks(value):
        if isinstance(value, dict):
            if value.get("type") == "minecraft:block" and isinstance(value.get("result_state"), str):
                yield value["result_state"].split("[")[0]
            for child in value.values():
                yield from surface_blocks(child)
        elif isinstance(value, list):
            for child in value:
                yield from surface_blocks(child)
    noise_blocks = set()
    for entry in archive.namelist():
        if entry.startswith("data/minecraft/worldgen/material_rule/") and entry.endswith(".json"):
            rel = entry.removeprefix("data/minecraft/worldgen/material_rule/")
            if rel.startswith(("overworld/", "overworld.", "bedrock_floor.")):
                noise_blocks.update(surface_blocks(json.loads(archive.read(entry))))
    noise_blocks.update("minecraft:"+n for n in (
        "stone", "deepslate", "tuff", "granite", "copper_ore", "deepslate_iron_ore",
        "raw_copper_block", "raw_iron_block", "packed_ice", "blue_ice", "snow",
        "ice", "clay", "cobblestone", "gravel", "sand",
    ))
    noise_blocks.difference_update({"minecraft:water","minecraft:lava"})
    for block in sorted(noise_blocks | {layer["block"] for layer in settings["layers"]}):
        state=states[block]=resource("blockstates/"+path(block))
        for variants in state["variants"].values():
            for variant in variants if isinstance(variants,list) else [variants]:
                model(variant["model"])
    nether=read(data+"dimension_type/the_nether")
    end=read(data+"dimension_type/the_end")
    portalFlags=json.loads((base/"portal-flags.json").read_text("utf8"))
    dimensionStates={}
    for n in ("nether_portal fire soul_fire brown_mushroom red_mushroom crimson_roots warped_roots nether_sprouts "
              "crimson_fungus warped_fungus weeping_vines weeping_vines_plant twisting_vines twisting_vines_plant "
              "bone_block crimson_stem warped_stem basalt polished_basalt nether_brick_fence nether_brick_stairs "
              "nether_wart chain blackstone_slab blackstone_stairs gilded_blackstone polished_blackstone_brick_stairs "
              "polished_blackstone_brick_slab polished_blackstone_brick_wall").split():
        if n=="chain":n="iron_chain"
        obj=resource("blockstates/"+n)
        for group in list(obj.get("variants",{}).values())+[v["apply"] for v in obj.get("multipart",[])]:
            for choice in group if isinstance(group,list) else [group]:model(choice["model"])
        dimensionStates["minecraft:"+n]=obj
    # Read the registered tab order, admitting only opaque cube models supported by the renderer.
    import re,struct
    source=archive.read("net/minecraft/world/item/CreativeModeTabs.java").decode()
    colors=re.findall(r"DyeColor\.([A-Z_]+)",source.split("gameplayColorOrder = List.of(")[1].split(");")[0])
    tabs={}
    def admit(name):
        key="minecraft:"+name
        if key in states or name in ("chest","crafting_table","furnace"):return key
        try:
            state=resource("blockstates/"+name)
            entries=state["variants"][""]
            if len(state["variants"])!=1:return
            item=resource("items/"+name)["model"]
            if item["type"]!="minecraft:model" or "tints" in item:return
            if re.search(r"glass|leaves|ice$|sand$|gravel|powder|slime_block|honey_block|coral|magma|soul_sand|hay_block|scaffolding|tnt|mud$|sponge|slab|stairs",name):return
            for v in entries if isinstance(entries,list) else [entries]:
                obj=resource("models/"+path(v["model"]))
                if path(obj["parent"]) not in ("block/cube_all","block/cube_mirrored_all","block/cube_column") or v.get("x"):return
                for value in obj["textures"].values():
                    tex=path(value)
                    png=archive.read("assets/minecraft/textures/"+tex+".png")
                    if struct.unpack(">II",png[16:24])!=(16,16):return
        except (KeyError,TypeError):return
        for v in entries if isinstance(entries,list) else [entries]:model(v["model"])
        states[key]=state
        return key
    for part in source.split("CreativeModeTab.builder(")[1:]:
        title=re.search(r'title\(Component.translatable\("([^"]+)',part)
        if not title:continue
        label=title[1]
        if label not in ("itemGroup.buildingBlocks","itemGroup.coloredBlocks","itemGroup.natural","itemGroup.functional","itemGroup.redstone"):continue
        ids=[]
        for m in re.finditer(r'(?:\.accept\(Items\.|registerColoredItems\(coloredBlocks, gameplayColorOrder, Items\.)([A-Z_0-9]+)\)',part):
            n=m[1].lower()
            names=[c.lower()+"_"+n.removeprefix('dyed_') for c in colors] if m[0].startswith('register') else [n]
            for name in names:
                result=admit(name)
                if result and result not in ids:ids.append(result)
        tabs[label]=ids
    for n in ("bricks","cyan_wool","bookshelf"):admit(n)
    # The above pass registers placeable blocks only. The creative index is
    # exported separately from CreativeModeTabs for the same client version.
    tabs=json.loads((base/"creative.json").read_text("utf8"))
    # Preserve the item components produced by CreativeModeTabs. The headless
    # lookup lacks the dynamic tags for instruments and painting variants.
    registry_tabs=json.loads((base/"creative-stacks.json").read_text("utf8"))
    creativeStacks={}
    mudConvertible=sorted(original_block_tag("convertible_to_mud"))
    hopperPullThrough=sorted(original_block_tag("does_not_block_hoppers"))
    leashFences=sorted(original_block_tag("fences"))
    furnaceFuelBottom=read(data+"tags/item/furnace_fuel_bottom_takeable")["values"]
    furnaceMinecartFuel=read(data+"tags/item/furnace_minecart_fuel")["values"]
    dispenseProjectile={key:read(data+"dispense_behavior/"+key)[0] for key in ("default_projectile","thrown_potion")}
    hornIds=[i for tag in read(data+"tags/instrument/goat_horns")["values"]
             for i in read(data+"tags/instrument/"+path(tag[1:]))["values"]]
    paintings=read(data+"tags/painting_variant/placeable")["values"]
    def painting_order(id):
        v=read(data+"painting_variant/"+path(id))
        return v["width"]*v["height"],v["width"]
    paintings.sort(key=painting_order)
    for group,key in zip(tabs,("building_blocks","colored_blocks","natural_blocks","functional_blocks","redstone_blocks","hotbar","search","tools_and_utilities","combat","food_and_drinks","ingredients","spawn_eggs"),strict=True):
        entries=creativeStacks[group]=[]
        for stack in registry_tabs[key]:
            c={path(k):v for k,v in stack.get("components",{}).items()}
            if "stored_enchantments" in c:
                c["stored_enchantments"]={path(k):v for k,v in c["stored_enchantments"].items()}
            entries.append(dict(id=stack["id"],components=c) if c else dict(id=stack["id"]))
            if stack["id"]=="minecraft:painting":
                entries.extend(dict(id=stack["id"],components=dict(painting_variant=v)) for v in paintings)
        if key in ("tools_and_utilities","search"):
            entries.extend(dict(id="minecraft:goat_horn",components=dict(instrument=i)) for i in hornIds)
    ui={}
    def asset(key,path):
        register(key,path+".png")
        ui[key]=1
    for n in ("slider","slider_highlighted","slider_handle","slider_handle_highlighted"):
        asset(n,"gui/sprites/widget/"+n)
    asset("scroll_bar","gui/sprites/widget/scroller")
    for n in ("tab_items","tab_item_search","tab_inventory"):
        asset(n,"gui/container/creative_inventory/"+n)
    for n in ["scroller","scroller_disabled"]+["tab_"+side+"_"+kind+"_"+str(i) for i in range(1,8) for side in ["top","bottom"] for kind in ["selected","unselected"]]:
        asset(n,"gui/sprites/container/creative_inventory/"+n)
    for n in ("oak_sign","redstone","compass_16","diamond_pickaxe","netherite_sword","golden_apple","iron_ingot","creeper_spawn_egg"):
        asset(n,"item/"+n)
    for n in ("water_bucket","barrier"):
        asset(n,"item/"+n)
    textures.add("block/water_overlay")
    asset("water_flow","block/water_flow")
    asset("lava_flow","block/lava_flow")
    asset("water_still","block/water_still")
    day=read(data+"timeline/day")
    moon=read(data+"timeline/moon")
    asset("sun","environment/celestial/sun")
    asset("end_sky","environment/end_sky")
    asset("end_flash","environment/celestial/end_flash")
    for frame in moon["tracks"]["minecraft:visual/moon_phase"]["keyframes"]:
        asset(frame["value"],"environment/celestial/moon/"+frame["value"])
    for n in ("rain","snow"):asset("weather_"+n,"environment/"+n)
    asset("clouds","environment/clouds")
    asset("glint_item","misc/enchanted_glint_item")
    asset("entity_shadow","misc/shadow")
    particleSprites=[]
    for effect in ("bubble","splash","smoke","flame","lava","firework","bubble_pop","explosion"):
        for name in resource("particles/"+effect)["textures"]:
            sprite="particle/"+path(name)
            asset(sprite,sprite)
            particleSprites.append(sprite)
    for name in resource("particles/campfire_cosy_smoke")["textures"]:
        sprite="particle/"+path(name)
        asset(sprite,sprite)
        particleSprites.append(sprite)
    # Keep the existing 8px layer ordinals stable by appending.
    asset("particle/glint","particle/glint")
    particleSprites.append("particle/glint")
    # Append after Oak glint: do not move any installed layer.
    asset("particle/glow","particle/glow")
    particleSprites.append("particle/glow")
    asset("lava_still","block/lava_still")
    asset("slot","gui/sprites/container/slot")
    asset("feather","item/feather")
    asset("short_grass","block/short_grass")
    asset("unknown","misc/unknown_server")
    for n in ("join","join_highlighted"):asset(n,"gui/sprites/world_list/"+n)
    asset("menu_list_background","gui/menu_list_background")


    cracks=["block/destroy_stage_"+str(i) for i in range(10)]
    textures.update(cracks)
    loots={}
    for n in ("grass_block","dirt"):
        entry=read("data/minecraft/loot_table/blocks/"+n)["pools"][0]["entries"][0]
        loots["minecraft:"+n]=entry.get("children",[entry])[-1]["name"]
    # Blocks.GRASS_BLOCK, DIRT and BEDROCK, default tool
    hardness={"minecraft:grass_block":0.6,"minecraft:dirt":0.5,"minecraft:bedrock":-1}
    hardness.update({"minecraft:sand":0.5,"minecraft:sandstone":0.8,"minecraft:stone":1.5,"minecraft:cobblestone":2})
    hardness.update({"minecraft:snow":0.1,"minecraft:gravel":0.6,"minecraft:deepslate":3})
    hardness.update({"minecraft:clay":0.6,"minecraft:ice":0.5,"minecraft:packed_ice":0.5,"minecraft:blue_ice":2.8})
    loots["minecraft:clay"]="minecraft:clay_ball"
    loots["minecraft:sand"]="minecraft:sand"
    # Sea lanterns have an animated 16-wide strip, skipped by the static cube scan.
    crystals=read("data/minecraft/loot_table/blocks/sea_lantern")["pools"][0]["entries"][0]["children"][-1]
    loots["minecraft:sea_lantern"]=crystals["name"]
    counts=next(m["count"] for m in crystals["modifier"] if m["type"]=="minecraft:set_count")
    lootCounts={"minecraft:sea_lantern":[counts["min"],counts["max"]]}
    leafMips=json.loads((base/"leaf_mips.json").read_text("utf8"))
    for n in ["glass","tinted_glass","sea_lantern"]+[c.lower()+"_stained_glass" for c in colors]+[path(k).split("/")[-1] for k in leafMips]:
        key="minecraft:"+n
        state=resource("blockstates/"+n)
        for v in state["variants"].values():model(v["model"])
        states[key]=state
        hardness[key]=0.2 if n.endswith("_leaves") else 0.3
    for wood in ("oak","spruce","birch","acacia","cherry","dark_oak","jungle","pale_oak"):
        for suffix in ("_log","_leaves"):
            n=wood+suffix
            block="minecraft:"+n
            state=resource("blockstates/"+n)
            variant=state["variants"]["axis=y" if suffix=="_log" else ""]
            model(variant["model"])
            states[block]={"variants":{"":variant}}
            hardness[block]=2 if suffix=="_log" else 0.2
            if suffix=="_log":loots[block]=block
    plants_list=["minecraft:torchflower","minecraft:golden_dandelion",'minecraft:short_grass', 'minecraft:fern', 'minecraft:dandelion', 'minecraft:poppy', 'minecraft:blue_orchid', 'minecraft:allium', 'minecraft:azure_bluet', 'minecraft:red_tulip', 'minecraft:orange_tulip', 'minecraft:white_tulip', 'minecraft:pink_tulip', 'minecraft:oxeye_daisy', 'minecraft:cornflower', 'minecraft:lily_of_the_valley']+[
        "minecraft:"+n for n in ("acacia_sapling","birch_sapling","cherry_sapling","dark_oak_sapling","jungle_sapling","oak_sapling","pale_oak_sapling","poplar_sapling","spruce_sapling",
            "closed_eyeblossom","open_eyeblossom","wither_rose","bush","red_shrub","short_dry_grass","tall_dry_grass","brown_mushroom","red_mushroom","crimson_fungus","warped_fungus","crimson_roots","warped_roots")
    ]
    for key in plants_list:
        if key not in ("minecraft:torchflower","minecraft:golden_dandelion"):model("block/"+path(key))
    # Resolve item tags and shaped / shapeless recipes for supported full block items.
    for n in ("torch","soul_torch","copper_torch"):
        key="minecraft:"+n
        states[key]=resource("blockstates/"+n)
        model("block/"+n)
        hardness[key]=0
        loots[key]=key
    model("block/crafting_table")
    states["minecraft:crafting_table"]=resource("blockstates/crafting_table")
    hardness["minecraft:crafting_table"]=2.5
    loots["minecraft:crafting_table"]="minecraft:crafting_table"
    for wood in ("oak","spruce","birch","acacia","cherry","dark_oak","jungle","pale_oak"):
        n=wood+"_planks"
        if "minecraft:"+n not in states:
            model("block/"+n)
            states["minecraft:"+n]=resource("blockstates/"+n)
        hardness["minecraft:"+n]=2
        loots["minecraft:"+n]="minecraft:"+n
    for n in ("inventory","crafting_table","anvil"):
        asset("menu_"+n,"gui/container/"+n)
    for n in ("text_field","text_field_disabled"):
        asset("anvil_"+n,"gui/sprites/container/anvil/"+n)
    for n in ("helmet","chestplate","leggings","boots","shield"):
        asset("empty_"+n,"gui/sprites/container/slot/"+n)
    asset("player_skin","entity/player/wide/steve")
    mobs=json.loads((base/"mobs.json").read_text("utf8"))
    mobs["seaLevel"]=read(data+"worldgen/noise_settings/overworld")["sea_level"]
    mobs["textures"]["rabbit/rabbit_toast"]=[64,64]
    skins=list(mobs["textures"])
    shulkers={}
    for key in sorted(original_block_tag("shulker_boxes")):
        name=resource("items/"+path(key))["model"]["model"]["texture"]
        skin="shulker/"+path(name)
        if skin not in skins:skins.append(skin)
        shulkers[key]=skins.index(skin)
        hardness[key]=2
    asset("menu_shulker","gui/container/shulker_box")
    skins.extend(sorted(n.split("/entity/")[1][:-4] for n in archive.namelist() if n.startswith("assets/minecraft/textures/entity/decorated_pot/") and n.endswith(".png")))
    skins.extend(sorted(n.split("/entity/")[1][:-4] for n in archive.namelist() if n.startswith(("assets/minecraft/textures/entity/cushion/","assets/minecraft/textures/entity/boat/","assets/minecraft/textures/entity/chest_boat/")) and n.endswith(".png")))
    skins.extend(["minecart/minecart","experience/experience_orb","end_crystal/end_crystal","enderdragon/dragon_fireball","trident/trident","end_crystal/end_crystal_beam","fishing/fishing_hook"])
    skins.extend(["armorstand/armorstand","lead_knot/lead_knot"])
    for n in skins:asset("mob/"+n,"entity/"+n)
    paintingDefs={}
    for entry in archive.namelist():
        if not (entry.startswith(data+"painting_variant/") and entry.endswith(".json")):continue
        variant=json.loads(archive.read(entry))
        skin="painting/"+path(variant["asset_id"])
        raw=archive.read("assets/minecraft/textures/"+skin+".png")
        w,h=struct.unpack(">II",raw[16:24])
        paintingDefs["minecraft:"+entry.split("/")[-1][:-5]]=dict(skin=skin,size=[variant["width"],variant["height"]],pixels=[w,h])
        if skin not in skins:
            asset("mob/"+skin,skin)
            skins.append(skin)
    skins.append("painting/back")
    asset("mob/painting/back","painting/back")
    variants={}
    for variant in ("cold","warm"):
        for b in read(data+"tags/worldgen/biome/spawns_"+variant+"_variant_farm_animals")["values"]:
            variants[b]=variant
    asset("menu_chest","gui/container/generic_54")
    for side in ("left","right"):asset("chest_"+side,"entity/chest/normal_"+side)
    asset("chest_texture","entity/chest/normal")
    asset("scope","misc/spyglass_scope")
    asset("hand_trident","entity/trident/trident")
    asset("armor_glint","misc/enchanted_glint_armor")
    shieldPatterns={}
    for filename in archive.namelist():
        if filename.startswith("assets/minecraft/textures/entity/shield/") and filename.endswith(".png"):
            n=filename.split("/")[-1][:-4]
            if n=="shield_base_nopattern":continue
            shieldPatterns[n]="shield_"+n
            asset(shieldPatterns[n],"entity/shield/"+n)
    common=archive.read("net/minecraft/util/CommonColors.java").decode()
    tint=[int(v) for v in re.findall(r"-?\d+",common.split("TEXTURE_TINT_COLORS = new ColorCollection<>(")[1].split(");")[0])]
    names=re.findall(r'\(\d+, "(\w+)"\)',archive.read("net/minecraft/world/item/DyeColor.java").decode())
    dyeRGB=dict(zip(names,tint,strict=True))
    explosion=archive.read(next(n for n in archive.namelist() if n.endswith("/FireworkExplosion.java"))).decode()
    colors_java=explosion.split("DEFAULT_COLOR_TINTS = new ColorCollection<>(")[1].split(");")[0]
    fireworkColors=dict(zip(names,map(int,re.findall(r"-?\d+",colors_java)),strict=True))
    particle_java=archive.read("net/minecraft/client/particle/FireworkParticles.java").decode()
    fireworkShapes={}
    for shape in ("star","creeper"):
        coords=particle_java.split(shape.upper()+"_PARTICLE_COORDS = new double[][]")[1].split(";")[0]
        fireworkShapes[shape]=json.loads(coords.replace("{","[").replace("}","]"))
    for piece in ("helmet","chestplate","leggings","boots"):
        for suffix in ("","_overlay"):
            key="leather_"+piece+suffix
            asset(key,"item/"+key)
    asset("shield_plain","entity/shield/shield_base_nopattern")
    states["minecraft:chest"]={"variants":{}}
    hardness["minecraft:chest"]=2.5
    loots["minecraft:chest"]="minecraft:chest"
    for menu_name in ("blast_furnace","smoker","stonecutter","grindstone","smithing","dispenser","hopper","brewing_stand","enchanting_table","beacon","cartography_table","loom","crafter","villager"):
        asset("menu_"+menu_name,"gui/container/"+menu_name)
    for n in ("scroller","scroller_disabled"):
        asset("stonecutter_"+n,"gui/sprites/container/stonecutter/"+n)
    for n in ("disabled_slot","powered_redstone","unpowered_redstone"):
        asset("crafter_"+n,"gui/sprites/container/crafter/"+n)
    asset("menu_furnace","gui/container/furnace")
    for n in ("burn_progress","lit_progress"):
        asset(n,"gui/sprites/container/furnace/"+n)
    model("block/furnace_on")
    model("block/furnace")
    states["minecraft:furnace"]={"variants":{"":{"model":"minecraft:block/furnace"},"lit=true":{"model":"minecraft:block/furnace_on"}}}
    states["minecraft:furnace"]["variants"].update(resource("blockstates/furnace")["variants"])
    hardness["minecraft:furnace"]=3.5
    tool_source=archive.read("net/minecraft/world/item/ToolMaterial.java").decode()
    tools={}
    mineable={}
    for kind in ("axe","shovel","hoe","pickaxe"):
        for material,durability,speed in re.findall(
            r"new ToolMaterial\(\s*BlockTags.INCORRECT_FOR_([A-Z]+)_TOOL, (\d+), ([\d.]+)F",tool_source):
            prefix="golden" if material=="GOLD" else material.lower()
            tools["minecraft:"+prefix+"_"+kind]=[int(durability),float(speed)]
    if len(tools)!=28:raise ValueError("Unexpected ToolMaterial table")
    handheld=["minecraft:bucket","minecraft:water_bucket","minecraft:lava_bucket","minecraft:apple","minecraft:stick","minecraft:charcoal",*tools]
    minerals={}
    for ore in ("coal","copper","iron","gold","lapis","diamond","redstone","emerald"):
        for prefix in ("","deepslate_"):
            n=prefix+ore+"_ore"
            key="minecraft:"+n
            states[key]=resource("blockstates/"+n)
            model("block/"+n)
            hardness[key]=4.5 if prefix else 3
            entry=read(data+"loot_table/blocks/"+n)["pools"][0]["entries"][0]["children"][-1]
            amount=next((m["count"] for m in entry.get("modifier",[]) if m["type"]=="minecraft:set_count"),None)
            minerals[key]=[entry["name"],amount["min"] if amount else 1,amount["max"] if amount else 1]
            if entry["name"] not in handheld:handheld.append(entry["name"])
    for n in ("iron_ingot","copper_ingot","gold_ingot","iron_nugget","gold_nugget","copper_nugget"):
        handheld.append("minecraft:"+n)
    for n in ("warped_nylium","crimson_nylium","magma_block","netherrack","soul_sand","obsidian","cobbled_deepslate","granite","andesite","diorite","tuff","calcite","coal_block","iron_block","diamond_block","gold_block","emerald_block","lapis_block","redstone_block","raw_iron_block","raw_gold_block","raw_copper_block"):
        key="minecraft:"+n
        states[key]=resource("blockstates/"+n)
        for variants in states[key]["variants"].values():
            for variant in variants if isinstance(variants,list) else [variants]:model(variant["model"])
        hardness[key]=5 if n.endswith("_block") else 3.5 if n=="cobbled_deepslate" else .75 if n=="calcite" else 1.5
        minerals[key]=[key,1,1]
    for n in ("warped_nylium","crimson_nylium"):
        hardness["minecraft:"+n]=.4
        minerals["minecraft:"+n]=["minecraft:netherrack",1,1]
    hardness["minecraft:magma_block"]=.5
    hardness["minecraft:netherrack"]=.4
    hardness["minecraft:soul_sand"]=.5
    minerals.pop("minecraft:soul_sand",None)
    hardness["minecraft:obsidian"]=50
    def incorrect(tag):
        result=set()
        for v in read(data+"tags/block/"+tag)["values"]:
            if v.startswith("#"):result.update(incorrect(path(v[1:])))
            else:result.add(v)
        return result
    slabs=json.loads((base/"slabs.json").read_text("utf8"))
    stairs=json.loads((base/"stairs.json").read_text("utf8"))
    for key,(strength,requiresTool) in {**slabs,**stairs}.items():
        state=resource("blockstates/"+path(key))
        for variant in state["variants"].values():model(variant["model"])
        states[key]=state
        hardness[key]=strength
        loots[key]=key
    original_blocks=archive.read("net/minecraft/world/level/block/Blocks.java").decode()
    colorSource=archive.read("net/minecraft/world/level/material/MapColor.java").decode()
    palette={name:(int(i),int(rgb)) for name,i,rgb in re.findall(r"MapColor (\w+) = new MapColor\((\d+), (\d+)\)",colorSource)}
    mapPalette={i:rgb for i,rgb in palette.values()}
    itemBlockData=json.loads((base/"item-block-data.json").read_text("utf8"))
    mapColors=itemBlockData["colors"]
    transformations=archive.read("net/minecraft/world/item/component/BlockTransformers.java").decode()
    stripping={"minecraft:"+src.lower():"minecraft:"+dst.lower() for src,dst in re.findall(
        r"matchesBlocks\(Blocks\.([A-Z_]+)\), new CopyPropertiesProvider\(Blocks\.(STRIPPED_[A-Z_]+)\)", transformations)}
    for name in re.findall(r"BlockItemIds\.([A-Z_]+),\s*RotatedPillarBlock::new",original_blocks):
        n=name.lower()
        key="minecraft:"+n
        obj=resource("blockstates/"+n)
        for group in obj["variants"].values():
            for choice in group if isinstance(group,list) else [group]:model(choice["model"])
        dimensionStates[key]=obj
        states[key]={"variants":{"":obj["variants"]["axis=y"]}}
        hardness[key]=dict(basalt=1.25,polished_basalt=1.25,calcite_pillar=.75,deepslate=3,
            muddy_mangrove_roots=.7,purpur_pillar=1.5,quartz_pillar=.8).get(n,.3 if n.endswith("_froglight") else 2)
        if n!="deepslate":loots[key]=key
    cubes=dict(chiseled_packed_ice=.5,chiseled_soulshale=2,dried_kelp_block=.5,
        fletching_table=2.5,mud_bricks=1.5,packed_mud=1,prismarine=1.5,reinforced_deepslate=55)
    for coral in ("brain","bubble","fire","horn","tube"):
        cubes["dead_"+coral+"_coral_block"]=1.5
        cubes[coral+"_coral_block"]=1.5
    for n,strength in cubes.items():
        key="minecraft:"+n
        states[key]=resource("blockstates/"+n)
        group=states[key]["variants"][""]
        for choice in group if isinstance(group,list) else [group]:model(choice["model"])
        hardness[key]=strength
        if n.endswith("_coral_block") and not n.startswith("dead_"):loots[key]="minecraft:dead_"+n
        elif n!="reinforced_deepslate":loots[key]=key
    for coral in ("brain","bubble","fire","horn","tube"):
        for prefix in ("","dead_"):
            for suffix in ("_coral","_coral_fan","_coral_wall_fan"):
                n=prefix+coral+suffix
                key="minecraft:"+n
                obj=dimensionStates[key]=resource("blockstates/"+n)
                for choice in obj["variants"].values():model(choice["model"])
                hardness[key]=0
    for n in ("brown_mushroom_block","red_mushroom_block","mushroom_stem"):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for part in obj["multipart"]:
            for choice in part["apply"] if isinstance(part["apply"],list) else [part["apply"]]:model(choice["model"])
        hardness[key]=.2
    for n in ("carved_pumpkin","jack_o_lantern"):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for choice in obj["variants"].values():model(choice["model"])
        states[key]={"variants":{"":obj["variants"]["facing=north"]}}
        hardness[key]=1
        loots[key]=key
    for n,strength in (("dirt_path",.65),("farmland",.6)):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for group in obj["variants"].values():
            for choice in group if isinstance(group,list) else [group]:model(choice["model"])
        hardness[key]=strength
        loots[key]="minecraft:dirt"
    for n in ("anvil","chipped_anvil","damaged_anvil"):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for choice in obj["variants"].values():model(choice["model"])
        obj["requiresTool"]=True
        hardness[key]=5
        loots[key]=key
    for n in ("amethyst_cluster","small_amethyst_bud","medium_amethyst_bud","large_amethyst_bud"):
        key="minecraft:"+n
        dimensionStates[key]=nativePlants[key]
        hardness[key]=1.5
        if n=="amethyst_cluster":loots[key]="minecraft:amethyst_shard"
    for n in ("tall_grass","large_fern","lilac","peony","rose_bush","sunflower","pitcher_plant"):
        key="minecraft:"+n
        dimensionStates[key]=nativePlants[key]
        hardness[key]=0
        if n not in ("tall_grass","large_fern"):loots[key]=key
    for n in ("campfire","soul_campfire"):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for choice in obj["variants"].values():model(choice["model"])
        hardness[key]=2
        loots[key]="minecraft:charcoal" if n=="campfire" else "minecraft:soul_soil"
    for w in ("oak","spruce","birch","jungle","acacia","dark_oak","mangrove","cherry","pale_oak","bamboo","crimson","warped","poplar"):
        for kind in ("shelf","sign","wall_sign","hanging_sign","wall_hanging_sign"):
            key="minecraft:"+w+"_"+kind
            if kind=="shelf":
                hardness[key]=2
                loots[key]=key
            else:
                hardness[key]=1
                loots[key]="minecraft:"+w+"_"+kind.replace("wall_","")
    for c in colors:
        cl=c.lower()
        for kind in ("banner","wall_banner"):
            key="minecraft:"+cl+"_"+kind
            hardness[key]=1
            loots[key]="minecraft:"+cl+"_banner"
    for sk in ("skeleton_skull","wither_skeleton_skull","zombie_head","player_head","creeper_head","piglin_head","dragon_head"):
        hardness["minecraft:"+sk]=1
        loots["minecraft:"+sk]="minecraft:"+sk
        wsk="minecraft:"+sk.replace("_skull","_wall_skull").replace("_head","_wall_head")
        hardness[wsk]=1
        loots[wsk]="minecraft:"+sk
    handheld.append("minecraft:amethyst_shard")
    handheld.append("minecraft:bone_meal")
    toolTransforms={"flatten":sorted(original_block_tag("turns_into_dirt_path")),"till":sorted(original_block_tag("turns_into_farmland"))}
    for n,h,drop in (("note_block",0.8,"note_block"),("jukebox",2,"jukebox"),("enchanting_table",5,"enchanting_table"),("brewing_stand",0.5,"brewing_stand"),("hopper",3,"hopper"),("dispenser",3.5,"dispenser"),("dropper",3.5,"dropper"),("piston",1.5,"piston"),("sticky_piston",1.5,"sticky_piston")):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for part in obj.get("multipart",[]):
            ap=part["apply"]
            for ch in (ap if isinstance(ap,list) else [ap]):model(ch["model"])
        for choice in obj.get("variants",{}).values():
            for ch in (choice if isinstance(choice,list) else [choice]):model(ch["model"])
        hardness[key]=h
        loots[key]="minecraft:"+drop
    hardness["minecraft:ender_chest"]=22.5
    loots["minecraft:ender_chest"]="minecraft:obsidian"
    for n,drop in (("redstone_wire","redstone"),("repeater","repeater")):
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for part in obj.get("multipart",[]):
            ap=part["apply"]
            for ch in (ap if isinstance(ap,list) else [ap]):model(ch["model"])
        for choice in obj.get("variants",{}).values():
            for ch in (choice if isinstance(choice,list) else [choice]):model(ch["model"])
        hardness[key]=0
        loots[key]="minecraft:"+drop
    for color in colors:
        n=color.lower()+"_glazed_terracotta"
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for choice in obj["variants"].values():model(choice["model"])
        states[key]={"variants":{"":obj["variants"]["facing=south"]}}
        hardness[key]=1.4
        loots[key]=key
        for suffix,strength in (("_concrete",1.8),("_concrete_powder",.5)):
            n=color.lower()+suffix
            key="minecraft:"+n
            states[key]=resource("blockstates/"+n)
            group=states[key]["variants"][""]
            for choice in group if isinstance(group,list) else [group]:model(choice["model"])
            hardness[key]=strength
            loots[key]=key
    # Keep inventory sprites independent of multipart world models.
    copper={}
    for stem in ("copper_bulb","copper","cut_copper","chiseled_copper","copper_grate","copper_chain",
                 "copper_lantern","copper_bars","copper_door","copper_trapdoor","cut_copper_stairs","cut_copper_slab","lightning_rod"):
        stages=[prefix+stem for prefix in ("","exposed_","weathered_","oxidized_")]
        if stem=="copper":stages[0]="copper_block"
        for age,n in enumerate(stages):
            for wax in ("","waxed_"):
                key="minecraft:"+wax+n
                copper[key]=dict(age=age,waxed=bool(wax),pair="minecraft:"+("" if wax else "waxed_")+n,
                    previous="minecraft:"+stages[age-1] if age and not wax else None,
                    next="minecraft:"+stages[age+1] if age<3 and not wax else None)
                if stem=="lightning_rod":
                    definition=dimensionStates[key]=resource("blockstates/"+wax+n)
                    for choice in definition["variants"].values():model(choice["model"])
                    definition["requiresTool"]=True
                    hardness[key]=3
                    loots[key]=key
                if stem not in ("copper","cut_copper","chiseled_copper","copper_grate"):continue
                states[key]=resource("blockstates/"+wax+n)
                model(states[key]["variants"][""]["model"])
                hardness[key]=3
                loots[key]=key
    potted={"minecraft:"+plant.lower():"minecraft:"+pot.lower() for pot,plant in re.findall(
        r"BlockIds\.(POTTED_[A-Z_]+),\s*p -> new FlowerPotBlock\(([A-Z_]+),",original_blocks)}
    vegetation=sorted(original_block_tag("supports_vegetation"))
    dryVegetation=sorted(original_block_tag("supports_dry_vegetation"))
    witherVegetation=sorted(original_block_tag("supports_wither_rose"))
    netherVegetation=sorted(original_block_tag("supports_warped_fungus"))
    for n in ("torchflower","golden_dandelion"):model("block/"+n)
    for key in ["minecraft:redstone_lamp"]+[k for k in copper if k.endswith("copper_bulb")]:
        obj=dimensionStates[key]=resource("blockstates/"+path(key))
        obj["litLevel"]=[15,12,8,4][copper[key]["age"]] if key in copper else 15
        for choice in obj["variants"].values():model(choice["model"])
        states[key]={"variants":{"":obj["variants"]["lit=false,powered=false" if key in copper else "lit=false"]}}
        hardness[key]=3 if key in copper else .3
        loots[key]=key
    for n,strength,default in [("hay_block",.5,"axis=y"),("barrel",2.5,"facing=north,open=false"),("ladder",.4,"facing=north")]:
        key="minecraft:"+n
        obj=dimensionStates[key]=resource("blockstates/"+n)
        for choice in obj["variants"].values():model(choice["model"])
        if n=="ladder":obj["shapeKind"]="ladder"
        else:states[key]={"variants":{"":obj["variants"][default]}}
        hardness[key]=strength
        loots[key]=key
    groups={"bed":original_block_tag("beds")|{"minecraft:straw_bed"},"button":original_block_tag("buttons"),"plate":original_block_tag("pressure_plates"),"lever":{"minecraft:lever"},"pot":original_block_tag("flower_pots"),"chain":original_block_tag("chains"),"lantern":original_block_tag("lanterns"),"candle":original_block_tag("candles"),"carpet":{"minecraft:"+c.lower()+"_carpet" for c in colors},"door":original_block_tag("doors"),"wall":original_block_tag("walls"),
            "fence":original_block_tag("fences"),"bars":original_block_tag("bars"),
            "pane":{"minecraft:glass_pane"}|{"minecraft:"+c.lower()+"_stained_glass_pane" for c in colors}}
    for kind,keys in groups.items():
        for key in sorted(keys):
            n=path(key)
            definition=dimensionStates[key]=resource("blockstates/"+n)
            definition["shapeKind"]=kind
            for group in list(definition.get("variants",{}).values())+[part["apply"] for part in definition.get("multipart",[])]:
                for choice in group if isinstance(group,list) else [group]:model(choice["model"])
            requires=kind in ("bars","chain") or n in ("iron_door","nether_brick_fence")
            if kind=="wall":strength,requires=stairs[key[:-5]+"_stairs"]
            elif kind in ("button","lever","plate"):
                strength=.5
                if kind=="button":definition["duration"]=20 if key in original_block_tag("stone_buttons") else 30
                if kind=="plate":
                    definition["wood"]=key in original_block_tag("wooden_pressure_plates")
                    definition["weight"]={"light_weighted_pressure_plate":15,"heavy_weighted_pressure_plate":150}.get(n,0)
            elif kind=="bed":strength=.2
            elif kind=="door":strength=5 if n=="iron_door" else 3
            elif kind in ("bars","chain"):strength=5
            elif kind=="lantern":strength=3.5
            elif kind=="pane":strength=.3
            elif kind=="pot":strength=0
            elif kind in ("carpet","candle"):strength=.1
            else:strength=2
            definition["requiresTool"]=requires
            hardness[key]=strength
            if kind!="pane":loots[key]=key
    textures.discard("block/straw_bed")
    skins.append("block/straw_bed")
    asset("mob/block/straw_bed","block/straw_bed")
    for kind in ("axe","shovel","hoe","pickaxe"):
        mineable[kind]=sorted(incorrect("mineable/"+kind))
    for tool,info in tools.items():
        info.append(sorted(incorrect("incorrect_for_"+path(tool).split("_")[0].replace("golden","gold")+"_tool")&(states.keys()|trapStates.keys()|dimensionStates.keys())))

    foods={k:read(data+"tags/item/"+k+"_food")["values"] for k in ("cow","sheep","pig","chicken")}
    foods["pig"].append("minecraft:carrot_on_a_stick")
    handheld.extend(sorted(set(sum(foods.values(),[]))-set(handheld)))
    for key in handheld:
        asset(key,"item/"+path(key))
        textures.add("item/"+path(key))
    textures.update(("item/firework_rocket","item/ender_eye"))
    needles={}
    for n in ("clock","compass","recovery_compass"):
        key="minecraft:"+n
        root=resource("items/"+n)["model"]
        node=root["cases"][0]["model"] if n=="clock" else root if n=="recovery_compass" else root["on_false"]
        frames=[]
        for entry in node["entries"]:
            model_id=path(entry["model"]["model"])
            layer=path(resource("models/"+model_id)["textures"]["layer0"])
            textures.add(layer)
            frames.append((entry["threshold"],layer))
        needles[key]=dict(scale=node["scale"],frames=frames)
        handheld.append(key)
    ranged={}
    for n in ("bow","crossbow"):
        key="minecraft:"+n
        node=resource("items/"+n)["model"]
        if n=="crossbow":
            charged={v["when"]:path(resource("models/"+path(v["model"]["model"]))["textures"]["layer0"]) for v in node["cases"]}
            textures.update(charged.values())
            node=node["fallback"]
        pull=node["on_true"]
        refs=[node["on_false"],pull["fallback"],*[e["model"] for e in pull["entries"]]]
        layers=[path(resource("models/"+path(r["model"]))["textures"]["layer0"]) for r in refs]
        ranged[key]=dict(layers=layers,thresholds=[e["threshold"] for e in pull["entries"]],duration=20 if n=="bow" else 25)
        if n=="crossbow":ranged[key]["charged"]=charged
        textures.update(layers)
        handheld.append(key)
    catalog={n[23:-5] for n in archive.namelist() if n.startswith("assets/minecraft/items/") and n.endswith(".json")}
    allowed=set(states)|set(fenceStates)|set(trapStates)|set(handheld)|{"minecraft:"+n for n in catalog}
    extras=sorted(allowed-set(states)-set(fenceStates)-set(trapStates)-set(handheld)-{"minecraft:air"})
    tags={}
    def ingredient(value):
        if isinstance(value,list):
            return sorted({v for part in value for v in ingredient(part)})
        if isinstance(value,dict):
            return ingredient(value.get("id",""))
        if not value.startswith("#"):
            return [value] if value in allowed else []
        if value not in tags:
            tags[value]=[]
            try:
                tags[value]=ingredient(read(data+"tags/item/"+path(value[1:]))["values"])
            except KeyError:
                pass
        return tags[value]
    # Ordinary food components, including the shorter duration of dried kelp.
    import re
    sourceItems=archive.read("net/minecraft/world/item/Items.java").decode()
    crafterRemainders={}
    for name,args in re.findall(r"public static final Item (\w+) = ([^;]+);",sourceItems):
        rem=re.search(r"\.craftRemainder\((\w+)\)",args)
        if rem:crafterRemainders["minecraft:"+name.lower()]="minecraft:"+rem[1].lower()
    # Basic survival combat: unenchanted melee attributes and raw adult drops.
    materialSource=archive.read("net/minecraft/world/item/ToolMaterial.java").decode()
    bonuses={k:float(v) for k,v in re.findall(
        r"static final ToolMaterial (\w+) = new ToolMaterial\(\s*[^,]+, \d+, [\d.]+F, ([\d.]+)F",materialSource)}
    armorMaterialSource=archive.read("net/minecraft/world/item/equipment/ArmorMaterials.java").decode()
    toolRepairTags=dict(re.findall(r"ToolMaterial (\w+) = new ToolMaterial\([^)]*ItemTags\.(\w+)\s*\)",materialSource))
    armorRepairTags=dict(re.findall(r"ArmorMaterial (\w+) = new ArmorMaterial\([^;]*?ItemTags\.(\w+)",armorMaterialSource))
    anvilRepairItems={}
    for name,args in re.findall(r"public static final Item (\w+) = ([^;]+);",sourceItems):
        direct=re.search(r"\.repairable\(ItemTags\.(\w+)\)",args)
        tool=re.search(r"\.(?:sword|axe|pickaxe|hoe|shovel|spear|shears)\(ToolMaterial\.(\w+)",args)
        armor=re.search(r"ArmorMaterials\.(\w+)",args)
        tag=direct[1] if direct else toolRepairTags.get(tool[1]) if tool else armorRepairTags.get(armor[1]) if armor else None
        if tag:anvilRepairItems["minecraft:"+name.lower()]=ingredient("#minecraft:"+tag.lower())
    melee={}
    for name,kind,mat,damage,speed in re.findall(
        r"public static final Item (\w+) = [^;]*?\.(sword|axe|pickaxe|hoe|shovel)\(ToolMaterial\.(\w+), (-?[\d.]+)F, (-?[\d.]+)F",sourceItems):
        melee["minecraft:"+name.lower()]=[1+bonuses[mat]+float(damage),round(4+float(speed),3),1 if kind=="sword" else 2]
    spears={}
    for name,mat,args in re.findall(r"ItemIds\.(\w+_SPEAR),\s*new Item.Properties\(\)[^;]*?\.spear\(ToolMaterial\.(\w+), ([^)]+)\)",sourceItems):
        duration,mult,delay,eject,ev,push,pv,hurt,hv=[float(v.strip().rstrip("F")) for v in args.split(",")]
        key="minecraft:"+name.lower()
        melee[key]=[1+bonuses[mat],1/duration,1]
        spears[key]=[mult,int(delay*20),int(eject*20),ev,int(push*20),pv,int(hurt*20),hv]
    animalStats={}
    for species in ("cow","chicken","pig","sheep"):
        cls="AbstractCow" if species=="cow" else species.title()
        src=archive.read("net/minecraft/world/entity/animal/"+species+"/"+cls+".java").decode()
        health=float(re.search(r"Attributes.MAX_HEALTH, ([\d.]+)",src)[1])
        drops=[]
        for table in ([species,"sheep/white"] if species=="sheep" else [species]):
            for pool in read(data+"loot_table/entities/"+table)["pools"]:
                for entry in pool["entries"]:
                    if entry["type"]!="minecraft:item":continue
                    count=next((m["count"] for m in entry.get("modifier",[]) if m["type"]=="minecraft:set_count"),{})
                    drops.append([entry["name"],count.get("min",1),count.get("max",1)])
        animalStats[species]=dict(health=health,drops=drops)
    foilItems=["minecraft:"+name.lower() for name,definition in
               re.findall(r"public static final Item (\w+) = ([^;]+);",sourceItems)
               if "DataComponents.ENCHANTMENT_GLINT_OVERRIDE, true" in definition]
    brewing={}
    for filename in archive.namelist():
        if not filename.startswith(data+"recipe/brewing/") or not filename.endswith(".json"):continue
        brew=json.loads(archive.read(filename))
        src,out=brew["input"],brew["output"]
        brewing["|".join((src["item"],src["potion_contents"]["potions"],brew["reagent"]["item"]))]=[out["id"],out["components"]["minecraft:potion_contents"]["potion"]]
    potions={}
    potionSource=archive.read("net/minecraft/world/item/alchemy/Potions.java").decode()
    for name,definition in re.findall(r"PotionIds\.(\w+),([^;]+);",potionSource):
        potions["minecraft:"+name.lower()]=[dict(id="minecraft:"+effect.lower(),duration=int(ticks),amplifier=int(amp or 0)) for effect,ticks,amp in re.findall(r"MobEffects\.(\w+), (\d+)(?:, (\d+))?\)",definition)]
    vaultLoot={n.split("/")[-1][:-5]:json.loads(archive.read(n))["pools"] for n in archive.namelist() if n.startswith(data+"loot_table/chests/trial_chambers/reward") and n.endswith(".json")}
    def enchantList(value):
        if isinstance(value,list):return [k for part in value for k in enchantList(part)]
        if value.startswith("#"):return enchantList(read(data+"tags/enchantment/"+path(value[1:]))["values"])
        return [path(value)]
    vaultEnchants={}
    songs={"minecraft:music_disc_"+n.split("/")[-1][:-5]:json.loads(archive.read(n))
           for n in archive.namelist() if n.startswith(data+"jukebox_song/") and n.endswith(".json")}
    jukeboxContainers=read(data+"tags/block/jukebox_containers")["values"]
    fishing=read(data+"loot_table/gameplay/fishing")["pools"][0]["entries"]
    for entry in fishing:
        key=path(entry["value"])
        vaultLoot[key]=read(data+"loot_table/"+key)["pools"]
    lootEnchants=enchantList("#minecraft:on_random_loot")
    for filename in archive.namelist():
        if not filename.startswith(data+"enchantment/") or not filename.endswith(".json"):continue
        definition=json.loads(archive.read(filename))
        eid=filename.split("/")[-1][:-5]
        vaultEnchants[eid]={k:definition[k] for k in ("min_cost","max_cost","max_level","weight")}
        vaultEnchants[eid]["supported"]=ingredient(definition["supported_items"])
        vaultEnchants[eid]["anvil_cost"]=definition["anvil_cost"]
        vaultEnchants[eid]["items"]=list(ingredient(definition.get("primary_items",definition["supported_items"]))) if eid in lootEnchants else []
        if eid in lootEnchants:vaultEnchants[eid]["items"].append("minecraft:book")
        vaultEnchants[eid]["exclusive"]=enchantList(definition.get("exclusive_set",[]))
    sourceFoods=archive.read("net/minecraft/world/food/Foods.java").decode()
    ordinary=set(re.findall(r"food\(Foods\.(\w+)\)",sourceItems))
    ordinary.update("DRIED_KELP CHORUS_FRUIT GOLDEN_APPLE ENCHANTED_GOLDEN_APPLE HONEY_BOTTLE SPIDER_EYE POISONOUS_POTATO PUFFERFISH SUSPICIOUS_STEW".split())
    consumables=archive.read("net/minecraft/world/item/component/Consumables.java").decode()
    hungerFoods={}
    for food in ("CHICKEN","ROTTEN_FLESH"):
        definition=re.search(r"Consumable "+food+r" = ([^;]+);",consumables)[1]
        effect=re.search(r"MobEffects.HUNGER, (\d+), 0\), ([\d.]+)F",definition)
        hungerFoods["minecraft:"+food.lower()]=[int(effect[1]),float(effect[2])]
        ordinary.add(food)
    nutrition={}
    for name,value in re.findall(r"FoodProperties (\w+) = ([^;]+);",sourceFoods):
        if name not in ordinary:continue
        stew=re.search(r"stew\((\d+)\)",value)
        amount=int((stew or re.search(r"nutrition\((\d+)\)",value))[1])
        factor=.6 if stew else float(re.search(r"saturationModifier\(([0-9.]+)",value)[1])
        nutrition["minecraft:"+name.lower()]=[amount,amount*factor*2,16 if name=="DRIED_KELP" else 40 if name=="HONEY_BOTTLE" else 32,bool(stew),"alwaysEdible" in value]
    # Unconditional single-item pools only. Skip special predicates and composite rewards.
    for species,info in mobs["types"].items():
        if species in animalStats:continue
        drops=[]
        try:table=read(data+"loot_table/entities/"+species)
        except KeyError:table={}
        for pool in table.get("pools",[]):
            if pool.get("condition") or pool.get("conditions") or pool.get("rolls")!=1 or len(pool["entries"])!=1:continue
            entry=pool["entries"][0]
            if entry["type"]!="minecraft:item" or entry.get("condition") or entry.get("conditions"):continue
            modifiers=entry.get("modifier",[])
            if isinstance(modifiers,dict):modifiers=[modifiers]
            if any(m["type"] not in ("minecraft:set_count","minecraft:enchanted_count_increase","minecraft:furnace_smelt") for m in modifiers):continue
            count=next((m["count"] for m in modifiers if m["type"]=="minecraft:set_count"),1)
            if isinstance(count,int):lo=hi=count
            elif count.get("type")=="minecraft:uniform":lo,hi=count["min"],count["max"]
            else:continue
            if isinstance(lo,int) and isinstance(hi,int):drops.append([entry["name"],lo,hi])
        animalStats[species]=dict(health=info["max_health"],drops=drops,armor=info.get("armor",0))
    stats=json.loads((base/"stats.json").read_text("utf8"))
    def mob_tag(name):
        for value in read(data+"tags/entity_type/"+name)["values"]:
            if value.startswith("#"):yield from mob_tag(path(value[1:]))
            else:yield path(value)
    effectTags={key:list(mob_tag(key)) for key in ('immune_to_poison','immune_to_regeneration','immune_to_wither','inverted_healing_and_harm')}
    damageTags={}
    for enchant in ("impaling","smite","bane_of_arthropods"):
        effect=read(data+"enchantment/"+enchant)["effects"]["minecraft:damage"][0]
        tag=effect["requirements"]["predicate"]["minecraft:entity_type"]
        damageTags[enchant]=dict(targets=list(mob_tag(path(tag[1:]))),amount=effect["effect"]["value"]["base"])
    specialTags={tag:ingredient("#minecraft:"+tag) for tag in ("banners","dyes","skulls")}
    gear=[ingredient("#minecraft:"+k+"_armor") for k in ("head","chest","leg","foot")]
    instruments={"minecraft:"+n.split("/")[-1][:-5]:json.loads(archive.read(n)) for n in archive.namelist() if n.startswith(data+"instrument/") and n.endswith(".json")}
    specialTags["breaksPot"]=ingredient("#minecraft:breaks_decorated_pots")
    specialTags["teleportGround"]=sorted(original_block_tag("entities_can_teleport_to"))
    specialTags["zombieVillagerCureBlocks"]=sorted(original_block_tag("speeds_up_zombie_villager_curing"))
    gear[0]=gear[0]+specialTags["skulls"]+["minecraft:carved_pumpkin"]
    gear[1]=gear[1]+["minecraft:elytra"]
    armorMaterials=archive.read("net/minecraft/world/item/equipment/ArmorMaterials.java").decode()
    defenses={}
    for name,points,toughness in re.findall(r"ArmorMaterial (\w+) = new ArmorMaterial\(\s*\d+, makeDefense\(([^)]+)\), \d+, [^,]+, ([\d.]+)F",armorMaterials):
        defenses[name.lower()]=(list(map(int,points.split(",")))[:4][::-1],float(toughness))
    armorStats={}
    armorLayers={}
    armorOverrides={}
    armorUV={}
    atlas_x=atlas_y=row_h=0
    armor_sheet=len(skins)
    skins.append("@armor/0")
    def equipment_texture(name):
        nonlocal armor_sheet,atlas_x,atlas_y,row_h
        if name not in ui:asset(name,name)
        if name in armorUV:return
        width,height=struct.unpack(">II",files["/"+name][1][16:24])
        if width>256 or height>256:raise ValueError("Oversized equipment texture "+name)
        if atlas_x+width>256:atlas_x,atlas_y,row_h=0,atlas_y+row_h,0
        if atlas_y+height>256:
            armor_sheet=len(skins)
            skins.append("@armor/"+str(armor_sheet))
            atlas_x=atlas_y=row_h=0
        armorUV[name]=[armor_sheet,atlas_x,atlas_y,width,height]
        atlas_x+=width
        row_h=max(row_h,height)
    wingLayers=["entity/equipment/wings/"+path(layer["texture"]) for layer in resource("equipment/elytra")["layers"]["wings"]]
    for name in wingLayers:equipment_texture(name)
    for slot,items in enumerate(gear):
        group="humanoid_leggings" if slot==2 else "humanoid"
        for key in items:
            material=path(key).split("_")[0]
            material={"golden":"gold","turtle":"turtle_scute"}.get(material,material)
            try:
                equipment=resource("equipment/"+material)
                layers=equipment["layers"][group]
            except KeyError:continue
            armorOverrides[key]=equipment.get("trim_overrides",[])
            for override in armorOverrides[key]:
                if palette:=override.get("palette"):
                    name="palettes/"+path(palette)
                    if name not in ui:asset(name,name)
            if material in defenses:
                points,toughness=defenses[material]
                armorStats[key]=[slot,points[slot],toughness]
            armorLayers[key]=[]
            for layer in layers:
                name="entity/equipment/"+group+"/"+path(layer["texture"])
                equipment_texture(name)
                armorLayers[key].append([name,layer.get("dyeable",{}).get("color_when_undyed")])
    mobs["youngHumanoid"]=json.loads((base/"mob-equipment-young-worker-data.json").read_text("utf8"))
    for texture in mobs["youngHumanoid"]["textures"]:equipment_texture(texture)
    trims={}
    patterns={}
    trimPalettes={}
    for filename in archive.namelist():
        if filename.startswith(data+"trim_material/") and filename.endswith(".json"):
            texture="palettes/"+path(read(filename[:-5])["palette_id"])
            trimPalettes["minecraft:"+filename.split("/")[-1][:-5]]=texture
            if texture not in ui:asset(texture,texture)
        if filename.startswith(data+"trim_pattern/") and filename.endswith(".json"):
            pattern=path(read(filename[:-5])["asset_id"])
            patterns["minecraft:"+filename.split("/")[-1][:-5]]=pattern
            for group in ("humanoid","humanoid_leggings"):
                name=f"trims/entity/{group}/{pattern}"
                asset(name,name)
    asset("palettes/trim_base","palettes/trim_base")
    for key in armorLayers:
        variants={}
        for case in resource("items/"+path(key))["model"].get("cases",[]):
            layers=resource("models/"+path(case["model"]["model"]))["textures"]
            for layer in layers.values():
                if not path(layer).startswith("trims/items/"):continue
                base_name,palette=path(layer).split("_trim_",1)
                name=base_name+"_trim"
                color="palettes/trim/"+palette
                for texture in (name,color):
                    if texture not in ui:asset(texture,texture)
                variants[case["when"]]=[name,color]
        if variants:trims[key]=variants
    dyeable=[]
    recipes=[]
    smelting,blasting,smoking,campfireCooking,stonecutting,smithing={},{},{},{},{},[]
    def duration(n):return read(data+"context_int_provider/cooking/time_"+n)["left"]
    fuel={key:duration("wood_blocks") for key in allowed if key.endswith(("_log","_planks")) and not key.startswith(("minecraft:crimson_","minecraft:warped_"))}
    fuel.update({"minecraft:coal":duration("coal"),"minecraft:stick":duration("wood_items_extra_small"),"minecraft:charcoal":duration("coal"),"minecraft:crafting_table":duration("wood_blocks"),"minecraft:wooden_pickaxe":duration("wood_items_large")})
    fuel["minecraft:lava_bucket"]=duration("lava_bucket")
    for filename in archive.namelist():
        if not filename.startswith(data+"recipe/") or not filename.endswith(".json"):continue
        recipe=read(filename[:-5])
        if recipe["type"]=="minecraft:smithing_transform":
            result=recipe.get("result")
            if isinstance(result,dict) and result.get("id") in allowed:
                smithing.append([ingredient(recipe["template"]),ingredient(recipe["base"]),ingredient(recipe["addition"]),result["id"]])
            continue
        result=recipe.get("result")
        if not isinstance(result,dict) or result.get("id") not in allowed:continue
        if recipe["type"]=="minecraft:crafting_dye":dyeable.append(result["id"])
        if recipe["type"]=="minecraft:smelting":
            for key in ingredient(recipe["ingredient"]):
                smelting[key]=[result["id"],recipe.get("cookingtime",200),result.get("count",1)]
            continue
        if recipe["type"]=="minecraft:blasting":
            for key in ingredient(recipe["ingredient"]):
                blasting[key]=[result["id"],max(1,recipe.get("cookingtime",200)//2),result.get("count",1)]
            continue
        if recipe["type"]=="minecraft:smoking":
            for key in ingredient(recipe["ingredient"]):
                smoking[key]=[result["id"],max(1,recipe.get("cookingtime",200)//2),result.get("count",1)]
            continue
        if recipe["type"]=="minecraft:campfire_cooking":
            for key in ingredient(recipe["ingredient"]):
                campfireCooking[key]=[result["id"],recipe["cookingtime"],result.get("count",1)]
            continue
        if recipe["type"]=="minecraft:stonecutting":
            for key in ingredient(recipe["ingredient"]):
                stonecutting.setdefault(key,[]).append([result["id"],result.get("count",1)])
            continue
        if recipe["type"]=="minecraft:crafting_transmute":
            slots=[ingredient(recipe[a]) for a in ("input","material")]
            w=0
        elif recipe["type"]=="minecraft:crafting_decorated_pot":
            slots=[ingredient(recipe[a]) if a else None for a in (None,"back",None,"left",None,"right",None,"front",None)]
            w=3
        elif recipe["type"]=="minecraft:crafting_imbue":
            slots=[ingredient(recipe["source" if i==4 else "material"]) for i in range(9)]
            w=3
        elif recipe["type"]=="minecraft:crafting_shaped":
            pattern=recipe["pattern"]
            used=[(i,j) for i,row in enumerate(pattern) for j,ch in enumerate(row) if ch!=" "]
            rows,cols=zip(*used)
            pattern=[row[min(cols):max(cols)+1] for row in pattern[min(rows):max(rows)+1]]
            slots=[ingredient(recipe["key"][a]) if a!=" " else None for row in pattern for a in row]
            w=len(pattern[0])
        elif recipe["type"]=="minecraft:crafting_shapeless":
            slots=[ingredient(a) for a in recipe["ingredients"]]
            w=0
        else:continue
        if not slots or [] in slots:raise ValueError(filename,slots)
        recipes.append([w,slots,result["id"],result.get("count",1),result.get("components"),recipe["type"][10:]])

    # Resolve inherited item display transforms and cuboid geometry independently
    # of world blockstates. A fence's inventory shape differs from a placed fence.
    heldModels={}
    heldGenerated={}
    heldCuboids={}
    heldAliases={}
    heldWide={}
    heldWideAssets={}
    exactWideShelf={"minecraft:oak_shelf","minecraft:poplar_shelf"}
    exactHand3D={"minecraft:magma_block","minecraft:sculk_sensor","minecraft:calibrated_sculk_sensor","minecraft:sculk_shrieker","minecraft:stonecutter"}
    exactHandSprite={"minecraft:copper_axe"}
    shield=resource("items/shield")["model"]
    trident=resource("items/trident")["model"]["fallback"]
    special={"minecraft:shield":shield,"minecraft:trident":trident}
    displayModels={key:resource("models/"+path(node["on_false"]["base"]))["display"] for key,node in special.items()}
    activeModels={key:resource("models/"+path(node["on_true"]["base"]))["display"] for key,node in special.items()}
    geometry={}
    library={}
    def inherited(name):
        name=path(name)
        if name in library:return library[name]
        obj=resource("models/"+name)
        parent=obj.get("parent","")
        baseModel=inherited(parent) if parent and not path(parent).startswith("builtin/") else {}
        entry={**baseModel,**obj}
        if path(parent).startswith("builtin/"):entry["rootBuiltin"]=path(parent)
        for field in ("display","textures"):
            entry[field]={**baseModel.get(field,{}),**obj.get(field,{})}
        library[name]=entry
        return entry
    def resolveTexture(t,bindings):
        for _ in range(20):
            if isinstance(t,dict):t=t.get("sprite") or t["texture"]
            if not t.startswith("#"):return path(t)
            t=bindings[t[1:]]
        raise ValueError("recursive texture")
    cycle=resource("items/brush")["model"]
    brush=dict(period=cycle["period"],scale=cycle["scale"],duration=200,
               poses=[(entry["threshold"],inherited(entry["model"]["model"])["display"])
                      for entry in cycle["entries"]])
    for item in sorted(catalog):
        key="minecraft:"+item
        try:
            node=resource("items/"+item)["model"]
            while "fallback" in node:node=node["fallback"]
            if node.get("type")!="minecraft:model":continue
            ref=path(node["model"])
            obj=inherited(ref)
            display=obj["display"]
            if key in exactWideShelf:
                # The 26.4 parser supplies the left pose from a model's own right
                # pose before resolving a parent's transforms.
                display=dict(display)
                for side in ("firstperson_righthand","firstperson_lefthand"):
                    model_path=ref
                    while model_path and not model_path.startswith("builtin/"):
                        entry=resource("models/"+model_path)
                        local=entry.get("display",{})
                        specific=local.get(side,local.get("firstperson_righthand"))
                        if specific is not None:
                            display[side]=specific
                            break
                        model_path=path(entry.get("parent",""))
            if "firstperson_righthand" in display:
                displayModels[key]={k:display[k] for k in ("firstperson_righthand","firstperson_lefthand","ground") if k in display}
            if not obj.get("elements"):
                if key in exactHandSprite and obj.get("rootBuiltin")=="builtin/generated":
                    assert "layer1" not in obj["textures"] and not node.get("tints")
                    sprite=resolveTexture("#layer0",obj["textures"])
                    header=archive.read("assets/minecraft/textures/"+sprite+".png")[:24]
                    assert int.from_bytes(header[16:20],"big")==int.from_bytes(header[20:24],"big")==16
                    alias="held/"+item
                    heldGenerated[key]=alias
                    heldAliases[alias]=sprite
                    textures.add(alias)
                continue
            bindings={}
            for part in obj["elements"]:
                for face in part["faces"].values():
                    token=face["texture"]
                    bindings[token]=resolveTexture(token,obj["textures"])
            names=set(bindings.values())
            for texture in names:
                header=archive.read("assets/minecraft/textures/"+texture+".png")[:24]
                w,h=int.from_bytes(header[16:20],"big"),int.from_bytes(header[20:24],"big")
                if key in exactWideShelf:
                    if w==h==32:continue
                    raise ValueError("unexpected resolution of wide held shelf")
                if w==16 and h==16:continue
                if key in exactHand3D and w==16 and h>16 and h%16==0:
                    metadata=json.loads(archive.read("assets/minecraft/textures/"+texture+".png.mcmeta"))
                    anim=metadata.get("animation")
                    if anim is not None and anim.get("width",16)==anim.get("height",16)==16:continue
                raise ValueError("unsupported held-model texture dimensions")
            if key in exactWideShelf:
                heldWide[key]=True
                for token,texture in bindings.items():
                    alias="wide/"+texture
                    heldWideAssets[alias]=texture
                    bindings[token]=alias
            else:
                textures.update(names)
            root=ref
            while "elements" not in resource("models/"+root):
                root=path(resource("models/"+root)["parent"])
            geometry[root]=obj["elements"]
            (heldCuboids if key in exactHand3D or key in exactWideShelf else heldModels)[key]=[root,bindings,node.get("tints",[])]
        except (KeyError,ValueError,TypeError):
            continue


    fixedDisplay={}
    for key in heldModels:
        try:
            ref=resource("items/"+path(key))["model"]
            while "fallback" in ref:ref=ref["fallback"]
            fixed=inherited(ref["model"]).get("display",{}).get("fixed")
            if fixed:fixedDisplay[key]=fixed
        except KeyError:
            continue
    for name in ("item_frame","glow_item_frame","item_frame_map","glow_item_frame_map"):
        ref="block/"+name
        obj=inherited(ref)
        geometry[ref]=obj["elements"]
        tokens={face["texture"] for part in obj["elements"] for face in part["faces"].values()}
        bindings={token:resolveTexture(token,obj["textures"]) for token in tokens}
        textures.update(bindings.values())
        heldModels["frame/"+name]=[ref,bindings,[]]

    tech_no_loot={"barrier","light","structure_void","cave_air","void_air","bubble_column","moving_piston","piston_head","water","lava"}
    zero_hard=("rail","torch","wheat","carrots","potatoes","beetroots","stem","crop","bush","sapling","kelp","seagrass","pickle","lichen","vine","vein","clump","petal","wildflower","litter","blossom","moss","cake","comparator","roots","frogspawn","cobweb","wire","hook","lily_pad","sugar_cane","bamboo")
    special_loots={"carrots":"carrot","potatoes":"potato","beetroots":"beetroot","wheat":"wheat","water_cauldron":"cauldron","lava_cauldron":"cauldron","powder_snow_cauldron":"cauldron","redstone_wall_torch":"redstone_torch","wall_torch":"torch","soul_wall_torch":"soul_torch","copper_wall_torch":"copper_torch","kelp_plant":"kelp","tall_seagrass":"seagrass","bamboo_sapling":"bamboo","cave_vines":"glow_berries","cave_vines_plant":"glow_berries"}
    for entry in archive.namelist():
        if not(entry.startswith("assets/minecraft/blockstates/") and entry.endswith(".json")):continue
        n=entry.split("/")[-1][:-5]
        key="minecraft:"+n
        if key in dimensionStates or key in states or key in hardness or key in fenceStates or key in trapStates or key in shulkers or key in copper or key in plants_list or key in nativePlants:continue
        if n!="piston_head" and n.endswith(("_banner","_wall_banner","_sign","_wall_sign","_hanging_sign","_wall_hanging_sign","_shelf","_skull","_wall_skull","_head","_wall_head")):continue
        obj=resource("blockstates/"+n)
        if n not in ("water","lava"):
            for part in obj.get("multipart",[]):
                ap=part["apply"]
                for ch in (ap if isinstance(ap,list) else [ap]):model(ch["model"])
            for choice in obj.get("variants",{}).values():
                for ch in (choice if isinstance(choice,list) else [choice]):model(ch["model"])
        dimensionStates[key]=obj
        if n in tech_no_loot:
            hardness.setdefault(key,-1 if n in ("barrier","light","moving_piston") else (100 if n in ("water","lava") else (1.5 if n=="piston_head" else 0)))
        elif n.endswith("_candle_cake"):
            hardness.setdefault(key,0.5)
            loots.setdefault(key,"minecraft:"+n.removesuffix("_cake"))
        else:
            hardness.setdefault(key,0 if any(t in n for t in zero_hard) else 1.5)
            loots.setdefault(key,"minecraft:"+special_loots.get(n,n))

    for texture in textures | {"colormap/grass","colormap/foliage","colormap/dry_foliage"}:
        register(texture,heldAliases.get(texture,texture)+".png")
    for alias,texture in heldWideAssets.items():
        register(alias,texture+".png")
    for key in ranged:
        displayModels[key]=resource("models/item/"+path(key))["display"]
    sprites="hud/armor_empty hud/armor_half hud/armor_full hud/crosshair_attack_indicator_full hud/crosshair_attack_indicator_background hud/crosshair_attack_indicator_progress hud/hotbar_attack_indicator_background hud/hotbar_attack_indicator_progress hud/hotbar_offhand_left hud/hotbar_offhand_right hud/heart/half hud/heart/hardcore_half hud/food_half hud/air hud/air_bursting hud/air_empty hud/hotbar hud/hotbar_selection hud/crosshair hud/experience_bar_background hud/food_empty hud/food_full hud/heart/container hud/heart/full hud/heart/container_hardcore hud/heart/hardcore_full pause_menu/other_players pause_menu/feedback pause_menu/bug".split()
    asset("inventoryEffect","gui/sprites/container/inventory/effect_background")
    asset("hungerEffect","mob_effect/hunger")
    for effect in ("slowness","poison","weakness"):
        asset(effect+"Effect","mob_effect/"+effect)
    sprites.extend(["hud/effect_background","hud/food_empty_hunger","hud/food_half_hunger","hud/food_full_hunger"])
    sprites.extend("container/bundle/"+name for name in "slot_background slot_highlight_front slot_highlight_back bundle_progressbar_border bundle_progressbar_full bundle_progressbar_fill".split())
    for sprite in sprites:
        register(sprite,"gui/sprites/"+sprite+".png")
    asset("map_background","map/map_background")
    for marker in ("player","player_off_limits","player_off_map"):
        asset("map_player" if marker=="player" else marker,"map/decorations/"+marker)
    asset("vignette","misc/vignette")
    asset("water_screen_overlay","misc/underwater")
    asset("tooltip_bg","gui/sprites/tooltip/background")
    asset("tooltip_frame","gui/sprites/tooltip/frame")
    import base64
    animations={}
    for name in textures:
        try:
            meta=json.loads(archive.read("assets/minecraft/textures/"+name+".png.mcmeta"))
        except KeyError:
            continue
        if "animation" in meta:
            animations[name]=meta["animation"]
    def animation_time(name,kind="_still"):
        return json.loads(archive.read("assets/minecraft/textures/block/"+name+kind+".png.mcmeta"))["animation"].get("frametime",1)

    for key in fenceStates:
        code=re.search(r"Block "+path(key).upper()+r" = register\((.*?);",original_blocks,re.S)
        speed=re.search(r"\.strength\(([0-9.]+)F,",code[1] if code else "")
        if not speed:raise ValueError("Missing source hardness for "+key)
        hardness[key]=float(speed[1])
        loots[key]=key
    block_types=archive.read("net/minecraft/world/level/block/state/properties/BlockSetType.java").decode()
    events=archive.read("net/minecraft/sounds/SoundEvents.java").decode()
    type_data={
        type_name:dict(canOpenByHand=manual=="true",closeSound=re.search(close+r' = register\("([^"]+)"\)',events)[1],
            openSound=re.search(open+r' = register\("([^"]+)"\)',events)[1])
        for type_name,manual,close,open in re.findall(r"BlockSetType (\w+) = new BlockSetType\(\s*(true|false),[^;]*?SoundEvents\.(\w+TRAPDOOR_CLOSE),\s*SoundEvents\.(\w+TRAPDOOR_OPEN)",block_types,re.S)
    }
    for key in trapStates:
        code=re.search(r"(?:Block|WeatheringCopperCollection<Block>) "+("COPPER_TRAPDOOR" if key.endswith("copper_trapdoor") else path(key).upper())+r" = (.*?);",original_blocks,re.S)
        if not code:raise ValueError("Missing source trapdoor: "+key)
        speed=re.search(r"\.strength\(([0-9.]+)F\b",code[1])
        material=re.search(r"BlockSetType\.(\w+)",code[1])
        loot=read(data+"loot_table/blocks/"+path(key))["pools"][0]["entries"][0]["name"]
        assert loot==key
        hardness[key]=float(speed[1])
        loots[key]=loot
        trapdoors["types"][key]=dict(type_data[material[1]],requiresTool=bool(re.search(r"\.requiresCorrectToolForDrops\(\)",code[1])))
    for key in groups["door"]:
        matching=trapdoors["types"][key[:-4]+"trapdoor"]
        dimensionStates[key].update(canOpenByHand=matching["canOpenByHand"],
            openSound=matching["openSound"].replace("trapdoor","door"),
            closeSound=matching["closeSound"].replace("trapdoor","door"))
    item_models = {}
    for key in states.keys()|fenceStates.keys()|trapStates.keys():
        if key == "minecraft:air": continue
        try: item_models[key] = resource("items/"+path(key))
        except KeyError: pass  # Some natural blocks do not have a corresponding item.
    for n in ("enderdragon/dragon_exploding","enderdragon/dragon_eyes"):
        assert n not in skins
        skins.append(n)
        asset("mob/"+n,"entity/"+n)
    atlas={key:base64.b64encode(files["/"+key][1]).decode() for key in list(ui)+list(textures)+list(heldWideAssets)+sprites+["colormap/grass","colormap/foliage","colormap/dry_foliage"]}
    files["/flat"]=("application/json",json.dumps(dict(mudConvertible=mudConvertible,anvilRepairItems=anvilRepairItems,crafterRemainders=crafterRemainders,leashFences=leashFences,hopperPullThrough=hopperPullThrough,furnaceFuelBottom=furnaceFuelBottom,furnaceMinecartFuel=furnaceMinecartFuel,dispenseProjectile=dispenseProjectile,armorUV=armorUV,wingLayers=wingLayers,armorOverrides=armorOverrides,trimPalettes=trimPalettes,hangingSupports=itemBlockData["hangingSupports"],conductorBlocks=itemBlockData["conductorBlocks"],paintingDefs=paintingDefs,placeablePaintings=paintings,fixedDisplay=fixedDisplay,blockFixedDisplay=inherited("block/block")["display"]["fixed"],songs=songs,jukeboxContainers=jukeboxContainers,fishing=fishing,effectTags=effectTags,damageTags=damageTags,fireworkColors=fireworkColors,fireworkShapes=fireworkShapes,creativeStacks=creativeStacks,vehicleModels=itemBlockData["vehicles"],vaultEnchants=vaultEnchants,brewing=brewing,potions=potions,vaultLoot=vaultLoot,debugProperties=itemBlockData["properties"],mapColors=mapColors,mapPalette=mapPalette,spears=spears,instruments=instruments,nether=nether,end=end,portalFlags=portalFlags,dimensionStates=dimensionStates,stripping=stripping,toolTransforms=toolTransforms,copper=copper,mobs=mobs,melee=melee,animalStats=animalStats,hungerFoods=hungerFoods,brush=brush,trims=trims,trimPatterns=patterns,needles=needles,activeModels=activeModels,armorStats=armorStats,dyeRGB=dyeRGB,shieldPatterns=shieldPatterns,foilItems=foilItems,ranged=ranged,shieldScale=shield["transformation"]["scale"],particleSprites=particleSprites,leafMips=leafMips,stairs=stairs,slabs=slabs,armorLayers=armorLayers,gear=gear,heldModels=heldModels,heldCuboids=heldCuboids,heldWide=heldWide,heldWideTextures=sorted(heldWideAssets),heldGenerated=heldGenerated,displayModels=displayModels,geometry=geometry,foods=foods,skins=skins,shulkers=shulkers,variants=variants,handTransforms=[resource("models/item/"+n)["display"]["firstperson_righthand"] for n in ("generated","handheld")],minerals=minerals,smelting=smelting,blasting=blasting,smoking=smoking,campfireCooking=campfireCooking,stonecutting=stonecutting,smithing=smithing,fuel=fuel,tools=tools,mineable=mineable,handheld=handheld,nutrition=nutrition,stats=stats,specialTags=specialTags,dyeable=dyeable,extras=extras,recipes=recipes,vegetation=vegetation,dryVegetation=dryVegetation,witherVegetation=witherVegetation,netherVegetation=netherVegetation,potted=potted,plants=plants_list,day=day,moon=moon,flowTime=[animation_time("water","_flow"),animation_time("lava","_flow")],animations=animations,waterTime=animation_time("water"),lavaTime=animation_time("lava"),flat=flat,biomes=biomes,loots=loots,lootCounts=lootCounts,hardness=hardness,atlas=atlas,tabs=tabs,ui=list(ui),items=item_models,settings=settings,dimension=dimension,biome=biome,states=states,models=models,icicles=icicles,mossCarpet=mossCarpet,nativePlants=nativePlants,fenceGates=fenceGates,trapdoors=trapdoors,textures=sorted(textures),sprites=sprites)).encode())
    files["/mob-equipment-young-worker.js"]=("text/javascript",(base/"mob-equipment-young-worker.js").read_bytes())
    files["/mob-age-worker.js"]=("text/javascript",(base/"mob-age-worker.js").read_bytes())
    files["/mob-age-direct-worker.js"]=("text/javascript",(base/"mob-age-direct-worker.js").read_bytes())
    files["/mob-age-group-worker.js"]=("text/javascript",(base/"mob-age-group-worker.js").read_bytes())
    files["/mob-age-natural-pack-worker.js"]=("text/javascript",(base/"mob-age-natural-pack-worker.js").read_bytes())
    files["/mob-light-worker.js"]=("text/javascript",(base/"mob-light-worker.js").read_bytes())
    files["/player-shield-wear-worker.js"]=("text/javascript",(base/"player-shield-wear-worker.js").read_bytes())
    files["/player-shield-angle-worker.js"]=("text/javascript",(base/"player-shield-angle-worker.js").read_bytes())
    files["/player-shield-blast-worker.js"]=("text/javascript",(base/"player-shield-blast-worker.js").read_bytes())
    files["/player-shield-pierce-worker.js"]=("text/javascript",(base/"player-shield-pierce-worker.js").read_bytes())
    files["/campfire-cook-worker.js"]=("text/javascript",(base/"campfire-cook-worker.js").read_bytes())
    files["/campfire-display-worker.js"]=("text/javascript",(base/"campfire-display-worker.js").read_bytes())
    files["/campfire-smoke-worker.js"]=("text/javascript",(base/"campfire-smoke-worker.js").read_bytes())
    files["/mob-despawn-worker.js"]=("text/javascript",(base/"mob-despawn-worker.js").read_bytes())
    files["/mob-pickup-worker.js"]=("text/javascript",(base/"mob-pickup-worker.js").read_bytes())
    files["/mob-inhabited-worker.js"]=("text/javascript",(base/"mob-inhabited-worker.js").read_bytes())
    files["/mob-pickup-spawn-worker.js"]=("text/javascript",(base/"mob-pickup-spawn-worker.js").read_bytes())
    files["/mob-pickup-drop-worker.js"]=("text/javascript",(base/"mob-pickup-drop-worker.js").read_bytes())
    files["/mob-pickup-swap-worker.js"]=("text/javascript",(base/"mob-pickup-swap-worker.js").read_bytes())
    files["/mob-pickup-tie-worker.js"]=("text/javascript",(base/"mob-pickup-tie-worker.js").read_bytes())
    files["/mob-pickup-wear-worker.js"]=("text/javascript",(base/"mob-pickup-wear-worker.js").read_bytes())
    files["/mob-pickup-name-worker.js"]=("text/javascript",(base/"mob-pickup-name-worker.js").read_bytes())
    files["/mob-conversion-worker.js"]=("text/javascript",(base/"mob-conversion-worker.js").read_bytes())
    files["/mob-infection-worker.js"]=("text/javascript",(base/"mob-infection-worker.js").read_bytes())
    files["/mob-infection-complete-worker.js"]=("text/javascript",(base/"mob-infection-complete-worker.js").read_bytes())
    files["/overworld-render-worker-selection.js"]=("text/javascript",(base/"overworld-render-worker-selection.js").read_bytes())
    files["/minecart-activator.js"]=("text/javascript",(base/"minecart-activator.js").read_bytes())
    for module in ("player-shield-worker.js","mob-equipment-worker.js","mob-equipment-worker-data.js","lead.js","entity-name.js","container-transfer.js","bubble-block-worker.js","bubble-particle-worker.js","bubble-surface-splash-worker.js","bubble-down-particle-worker.js","boat-bubble-air-worker.js","end-sky.js","dragon-respawn-worker-livepose.js","dragon-respawn-worker-headpose.js","dragon-respawn-worker-tailpose.js","dragon-respawn-worker-neckpose.js","dragon-respawn-worker-rootpose.js","dragon-respawn-worker-bodybob.js","dragon-respawn-worker-bodyyaw.js","placed-entities.js","bubble-down-worker.js","jukebox.js","boat-steer-worker.js","gear-effects.js","boat-paddle-turn-worker.js","fishing.js","boat-current-worker.js","ender-eye.js","boat-empty-current-worker.js","end-fight.js","dragon-respawn-worker-rays.js","dragon-respawn-worker-death.js","dragon-respawn-worker-particles.js","fireworks.js","boat-fall-worker.js","dragon-respawn-worker-ritualfx.js","item-results.js","dragon-respawn-worker-dissolve.js","dragon-respawn-worker-sound.js","dragon-respawn-worker-finalcrystals.js","vehicles.js","boat-placement-worker.js","boat-physics-worker.js","vaults.js","boat-ice-worker.js","brewing.js","boat-surface-worker.js","boat-dismount-worker.js","boat-water-collision-worker.js","crystals.js","boat-paddle-worker.js","dragon-respawn-worker-crystal.js","dragon-respawn-worker-ritualbeam.js","maps.js","boat-bubble-up-worker.js","dragon-respawn-worker-beamtarget.js","bundles.js","growth.js","weather.js","corals.js","tool-actions.js","beds.js","boat-bubble-player-worker.js","boat-bubble-player-down-worker.js","signals.js","shulkers.js","copper.js","shaped-blocks.js","native-held-item.js","trapdoors.js","portal-plan.js","portals.js","dimension-models.js","fence-gates.js","native-icicle.js","animals.js","overworld-render-worker-glow.js","sheep.js","sheep-dye.js","milk-cow.js","milk-drink.js","husk.js","ground-nav.js","skeleton-sun.js","skeleton-bow.js","arrow-effects.js","effect-ui.js","enchant-combat.js","level.js","terrain.js","noise.js"):
        files["/"+module]=("text/javascript",(base/module).read_bytes())
    files["/chorus-trace26.js"]=("text/javascript",(base/"chorus-trace26.js").read_bytes())


