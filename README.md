# Minecraft 26.4 · Local web port

## License

[pikmis](https://github.com/pikmis) wrote the original code for this port. The [MIT License](LICENSE) allows you to modify and redistribute it, including in commercial projects. Keep the notice `Copyright (c) 2026 pikmis` and the license text in all copies or substantial portions of the software.

This license does not cover Minecraft code, game assets, or other third-party materials.

## After cloning

This is an unofficial project. The repository excludes the game archive and the generated icon atlas. Place your copy of `minecraft-26.4-sources.zip` in the parent directory of the repository. Open PowerShell in the repository root and run

```powershell
python -m pip install Pillow numpy
python -B build_icons.py
```

These commands generate `icons.png` and `icons.json`. To contribute, fork the repository, create a branch, and open a pull request describing your changes and how you tested them. References to `work/` below point to the developer’s local workspace.

## Running on Windows

You need Python 3.10 or later on your PATH, a WebGL 2 browser, and the PrismLauncher assets directory with index 36 under `%APPDATA%`. Leave the game archive in the parent directory without extracting it. Default worlds also require the installed Minecraft 26.4 artifacts and JDK 25 (`java-runtime-epsilon`). The generator and browser communicate over `127.0.0.1` only.

Run `start.cmd` and keep the Python window open while playing. After an update, stop the old local server, run `start.cmd` again, and refresh the browser tab.

## Your first world

1. Open **Singleplayer**. If you already have saved worlds, click **Create New World**.
2. On the **Game** tab, choose **Creative** for building. If **Survival** is selected, click **Game Mode** twice.
3. On the **World** tab, leave the world type set to **Default** and enter `123` in the **Seed** field for a test world. Click **Create New World**. The generator usually takes 10–20 seconds to start the first time. Choose **Superflat** for a flat world.

## Controls

Use WASD to move, the mouse to look around, and Space to jump. In Creative, double-tap Space to toggle flight. Hold Space to ascend or Shift to descend.

In Creative, press E, hover over a block, and press 1–9 to put it in a hotbar slot. You can also click a block and move it to the bottom row. Choose the compass tab to search. Press Esc to close the inventory.

Left-click to break a block, right-click to place the selected block, and middle-click to pick the block under the crosshair. In Survival, hold the left mouse button to mine, then walk up to the dropped item to collect it.

## Survival inventory and crafting table

Press E in Survival. Left-click to pick up or place a stack. Right-click to take half a stack or place a single item. Shift-click to move a stack quickly. Press 1–9 to swap the hovered item with the corresponding hotbar slot. Right-click a crafting table or furnace to open it. Hold Shift while right-clicking to place a block against it.

1. Gather logs and turn them into planks in the 2×2 crafting grid. Arrange four planks in a square to make a crafting table or two vertically to make sticks.
2. Place the crafting table and open it. Put three planks across the top row and two sticks vertically below the middle plank. Take the wooden pickaxe and mine stone to get cobblestone.
3. Replace the planks with cobblestone to craft a stone pickaxe. To make a furnace, fill every slot in the 3×3 grid except the center with cobblestone.
4. Put cobblestone in the top furnace slot and planks in the bottom slot. Collect the stone on the right. The game saves smelting progress, remaining fuel, and furnace contents.

The port loads all 848 shaped and 375 shapeless crafting recipes from the archive. It supports selected fuels. Smelting XP and the recipe book are still unavailable. Wooden, stone, copper, iron, and diamond pickaxes have durability. Mine iron ore with a stone pickaxe or better, then smelt the raw iron. The inventory uses the wide Steve skin from the archive.

## Chests

Fill the outer eight slots of a crafting table with planks. A chest holds 27 stacks. Place two adjacent chests facing the same way to form a large chest with 54 slots. Right-click to open it, Shift-click to move stacks, and press E or Esc to close it.

## Survival

Hold Left Ctrl while moving forward to sprint. When your hunger bar is below full, hold right-click with food in hand to eat. Oak leaves sometimes drop apples. The air meter appears underwater. In Survival, you drop your inventory where you die. Click Respawn to return to the world spawn point. Hardcore disables respawning.

## Saving

Esc → Save and Quit to Title. Autosave runs every 15 seconds of active play. To re-enter, open Singleplayer and double-click the world name. The world is stored in localStorage of the current browser profile at http://127.0.0.1:26426/. Clearing site data deletes worlds. In incognito mode, data may be lost when the window is closed. If the storage is full, exiting and saving may fail. Do not open one world in several tabs at the same time.

Saves are not compatible with the Java Edition format. The port does not change PrismLauncher world files.

## Boundaries of the current implementation

In Default, the local Java generator 26.4 calculates the base terrain, surface materials and biomes based on the seed. Edge displays chunks via WebGL, and when moving, loads neighboring ones. Superflat and saving edits in the browser are supported.

This is not a complete transfer. Some vegetation, structures, most mobs, full simulation of liquids, full lighting, red stone, some recipes, network mode, full survival and Hardcore have not yet been implemented. Some block shapes have been simplified. Only a part of the models without their logic is available for function blocks. Some buttons, tabs and world parameters do not work. Survival supports fall, lava, drowning, and starvation damage. In Hardcore, there is no respawn after death and there is no spectator mode yet. Not all sounds and interface resources are available.

## Vegetation and liquids

In Default, the generator runs part of the FeaturePlacer stages from version 26.4 for trees, grass and flowers. Crowns from neighboring chunks are combined during loading. The generator checks the adjacent terrain, but does not create trees and ores at all stages of the original generation. There may be differences from the Java Edition, especially at the junctions of chunks. Not all biomes and plant species are supported. Previously saved edits take precedence over new vegetation.

Water and lava display open surfaces and animated side faces. Water and lava spread after updating adjacent blocks. Water can be collected in a bucket and poured with the right button. The formation of sources from two adjacent blocks of water is supported in the presence of support. Interactions with incomplete blocks and flows in natural reservoirs are partially implemented.

## Setting up Superflat layers

World tab → Superflat → Customize → Presets. Select the line and click Use Preset → Done → Create New World. In the editor, you can select a layer and click Remove Layer. The setting will be saved along with the world.

The presets available are Classic Flat, Tunneler's Dream, Overworld, Snowy Kingdom, Bottomless Pit, Desert, Redstone Ready, Water World and The Void. Overworld in this menu is a flat preset. For the customization line, only loaded full blocks, biomes of these presets, and up to 384 layers in height are supported. For non-standard materials, mining support is limited. When the support changes, sand and gravel fall. Saving includes flying blocks and delayed updates. Structures and decorations are missing.

## Sky and time

Time is kept in keeping the world in ticks. The day cycle, sky colors and moon phases are taken from timeline/day.json and timeline/moon.json in the game archive. In old saves without time, the countdown starts from zero. Close-up rendering of stars and sunset glow. The brightness of the surface depends on the time of day; light from blocks and the sky spreads between neighboring cells. For partial blocks and foliage, shading is simplified.


## Weather

The world alternates between clear weather and precipitation. The type of precipitation depends on the temperature and parameters of the biome. The height of the roof and crown is taken into account. The weather condition and time until the next shift are saved. There are no thunderstorms, water freezing or snow growth yet. At high altitudes, the type of precipitation may differ from Java Edition.


## Animals

The current list of species, modes of occurrence and restrictions are given in [MOBS.md](MOBS.md). In Creative, open E → Spawn Eggs and right-click on a block with an egg in your hand. On peaceful difficulty, some species disappear. In Survival, creepers can destroy buildings.

Sheep, cows, pigs and chickens can spawn in Default. Aim at the animal and press LMB for one hit. Wait until the attack power is restored before the next hit. Approach the prey to pick it up. The meat can be cooked in the oven. In Creative, search for wheat for sheep and cows, carrots for pigs, or wheat seeds for chickens and select the item from the hotbar. Within 10 blocks, animals react to food and try to come within 2.5 blocks. When changing an item, a pause of up to five seconds is possible.

The geometry of the models comes from the Java client. Movement, obstacle avoidance and group placement are simplified. Animals are preserved along with the world. Breeding, shearing, milking and interaction with animals are not yet available in Superflat.


## Settings and inventory

Options is available from the main screen and from pause. FOV is adjusted with a slider. In Video Settings, scroll down to Quality & Performance. Range is limited to 2–12 chunks, with a default of 8 for Default and 6 for Superflat. Changes are stored in the browser. In Music & Sound Options, volume is applied to new sounds in available categories. Gray buttons are not yet available.

In creative mode, additional items are available through the search. Icons were prepared using resources 26.4. Some special models are displayed in a simplified manner. The presence of an icon or recipe does not mean that the item can be used or installed in the world. 2107 layouts were tested, taking into account shifts and reflections, one set of ingredients for each. Special recipes and item components are partially supported. All workstations, potions and the full logic of cards, books and patterns are not implemented.


## Rendering in flight

In Default, the distance of the fog is determined by the Render Distance setting. With 8 chunks, the boundary is 128 blocks. Water has its own appearance. First, the nearest chunks and the terrain in the direction of flight are loaded. Geometry and light for loaded chunks are calculated in Web Workers. Each face has four vertices with a common index buffer. On the first launch, during a quick turn or at high flight speed, the edge of a not yet loaded world may be visible.

If the range is selected manually, the browser saves it. To update, close the previous local server window and open start.cmd again.


## Changing blocks and font

When manually installing or destroying a block, its faces and the faces of its nearest neighbors are immediately rebuilt. Full calculation of the lighting and geometry of the affected chunks occurs in background threads. Previous lighting is used until calculation is complete, so brightness may vary briefly. Fonts use integer interface scale and transparent margins around characters.


## Camera, controls and food

On land, Shift allows you to crouch and walk to the edge of a full block. A crouched player moves slower. The height of the eyes smoothly changes from 1.62 to 1.27 blocks. In flight, Shift is still responsible for descending.

In Options → Accessibility Settings, you can sway the camera, the intensity of changes in the field of view and tilt during damage, the duration of notifications, panorama speed, and disabling yellow labels. The name of the selected item is shown above the panel. Rarity and custom name formatting are not yet displayed.

There are 30 types of regular food available in Survival. Bread is eaten in 32 ticks, dried kelp in 16. After the soup, a bowl remains. The effect of special foods on the player's condition has not yet been carried over. The item changing animation works for the main hand. Some items have simplified models. Camera tilt during damage does not yet take into account the direction of impact.


## Creative Items and Equipment

The port uses 3D models from the archive for 790 items held in the main hand or dropped on the ground. Other items use sprites or custom models. Only some catalog entries support placement and block behavior in the world. Animated textures and some special models may look different.

Items are distributed across Creative tabs in Java client order. Options with the same ID, including potions and enchanted books, are combined. Shift-click on an item in the catalog to take a full stack. The chest tab opens your personal inventory. Clicking on the basket removes the item from the cursor. Shift-click on the trash can clears inventory and equipment.

In Creative, outside the menu, hold C and press a number from 1 to 9 to save the panel. An X with the same number restores the panel, replacing all nine slots. Saved panels are accessible through the bookshelf tab in this browser.

F swaps the selected item and the contents of the second hand. The second hand item is visible from first person and to the left of the panel. Equipment slots are saved along with the world. The portrait shows regular armor sets without patterns or skin coloring. There is an animation for changing objects in both hands. Calculation of defense and full use of the second hand are not yet available.


## Slabs

During construction, 106 types of slabs from register 26.4 are available. In Creative, open search and type slab. Clicking on the top edge of the support places the slab at the bottom of the cell, and clicking on the bottom edge at the top. On the side edge, the position depends on the height of the sight. Press the free half with the same slab to get a double.

The position of the plate is saved along with the world. The character can climb to the bottom slab without jumping. When mining a double slab with the right tool, two pieces will drop. For regular slabs, three geometric states are supported. Combination with water and collisions of animals with slabs have not yet been transferred. The world's prismarine uses frames and spacing from the texture metadata.
In Creative, 102 types of steps from registry 26.4 are available for the request stairs. The direction of the rise depends on the player's rotation. For inverted steps, press on the bottom edge of the support or on the top of the side edge. Steps in one half of the block form internal and external corners. When a neighbor is removed, the angle is recalculated.

The geometry of the steps is used by rendering, aiming, and player collisions. The direction and half are saved along with the world. The combination of steps with water and the movement of animals along the steps have not yet been transferred.

## Generation and rendering of the Default world

On side 123 near X = −760, Y = 67, Z = 8 you can see the coast of the snowy taiga. Turn west with a slight deflection to the north. Snow and ice appear on the surface, and deposits of clay, sand and gravel are found in reservoirs. These steps are the responsibility of SnowAndFreezeFeature and DiskFeature from on-premise version 26.4. At chunk boundaries, the location of snow on adjacent crowns and the shape of deposits may differ from the Java Edition. When old worlds are opened, the generated landscape is updated, and the player's saved edits are overlaid on top of it.

The sky and fog smoothly change color depending on the biomes around the camera. Each chunk conveys 1,536 biome values in four-block increments. The GaussianSampler kernel is used for color mixing. Regular ice is drawn in a passage of transparent surfaces. On ice, the character glides longer. In Survival, broken normal ice over solid support or liquid turns into water.

When loading the world, the intersection of chunk boundaries with the viewing radius is taken into account. In the direction of movement, the client requests in advance the terrain at a distance of up to three chunks with a movement forecast for two seconds. Each worker thread stores up to the last 32 columns of chunks and reuses data from unchanged neighbors. Download speed still depends on your computer's performance.

## Lighting and texture settings

In Options → Video Settings, the Brightness slider sets the brightness from 0 to 100. The Default value corresponds to 50. The render updates the 16 × 16 light map using the lightmap.fsh algorithm. Light from the sky and blocks affects the hand, dropped items, animals, chests and fallout.

In the Quality & Performance section you can disable Smooth Lighting and Entity Shadows. When the smooth lighting changes, the chunks are gradually rearranged in background threads. Shadows of animals and objects are displayed on full blocks. Shadows are not yet projected on steps and single slabs.

Mipmap Levels controls texture detail levels from 0 to 4. For Texture Filtering, None and RGSS are available. On devices with the WebGL EXT_texture_filter_anisotropic extension, you can also select Anisotropic and adjust the filtering level up to 8x based on the device's capabilities. The default is four levels of detail and the None mode. The settings are saved in the browser.

## Glass and foliage

At Creative, upon request glass you can choose from regular, tinted and 16 colors of painted glass. Full blocks supported. The edges between identical glasses are hidden, while those between different colors are preserved. Regular and colored glass allows light to pass through, while tinted glass blocks it. Transparent edges in a glass container are sorted as you move the camera. At the junctions of chunks, near water and before the light conversion is completed, the mixing order may differ from the original.

In Options → Video Settings → Quality & Performance, the See-Through Leaves switch changes the transparency of the crowns. Enabled by default. When changing the mode, the geometry is rearranged in the background. For 14 foliage textures, leaf_mips.json contains detail levels of 16x16, 8x8, 4x4, 2x2 and 1x1, calculated by MipmapGenerator version 26.4 in DARK_CUTOUT mode.

## Block particles

When mining in Survival, small particles appear on the edge under the gun. When destroyed in Creative and Survival, fragments fly out of the block volume. For slabs and steps, the shape is taken into account; for plants, a general approximation is still used. The texture is taken from the block model. Particles receive illumination from the world, move taking into account gravity and collisions, and disappear after a few ticks. They are not included in the preservation of peace.

When sprinting along a support, the particles get the texture of the block under their feet. There is no trace during normal walking and squatting. In Survival, after a strong fall on a solid block, the number of particles depends on the distance traveled by the fall. In flight and in liquid, these effects are disabled. When the player enters the water, 13 splashes and 13 bubbles appear at the surface. Splashes fall and disappear when diving, bubbles rise and disappear when leaving the water. The entry point uses a column of water below the player's center.

## Furnace, lava and precipitation

When installing the stove, its front side faces the player. While the fuel burns, particles of smoke and fire appear from the firebox. Open lava ejects glowing droplets with a trail of smoke. Rain creates splashes on the surface and smoke over lava and magma. Sounds depend on the presence of files in the local installation of the game.

Particles and Weather Effect Radius are available in Options → Video Settings → Quality & Performance. The precipitation radius is adjustable from 3 to 10 blocks. Minimal mode turns off rain splashes, preserving the precipitation itself. The settings state is stored in the browser.

## Graphics and continuation point

In Video Settings, you can mix biome colors from 1x1 to 15x15, smooth appearance of chunks from 0 to 2 seconds, cloud modes and cloud range from 2 to 128 chunks. The initial values for mixing and chunking are 5x5 and 0.75s. When rebuilding after changing a block, an already visible chunk retains the time of its first display.

Vignette uses textures from the game's archive and lighting at eye level. The brightness changes by 1% of the remaining difference per game tick. There is no red warning at the world border yet.

The 16x16x16 sections remember the time the geometry was first loaded into video memory. Reassembly saves this time, including for water, ice and glass. Simultaneously loaded sections appear together. The renderer calculates the visible height interval for each column and skips invisible buffers before they are bound in WebGL.

Chests appear when the section visibility is from 0.3, according to LevelExtractor.java. There is no delay when fade in is disabled.

The next step is to compare with the original during flight and when opening underground sections. Full visual match has not been verified.

## Lighting, textures and rendering

For slabs and steps, light propagation takes into account the alignment of the edges of two adjacent blocks. The inner faces receive light from their cell. When smooth lighting is enabled, the hue and brightness depend on the position of the vertex on the face. Under water and foliage, weakened heavenly light loses level per block, even in the air.

When mixing biomes, the worker thread collects the color sums for the area once. For a 15x15 window, there are 900 color readings per chunk instead of 57,600. This is the number of data accesses; the FPS increase was not measured.

The crosshair inverts the background color. For 16 pixel wide animated block textures, the renderer reads the sequence, frame times, and interpolation flag from mcmeta. Only the affected texture layers are updated. Individual inventory icons remain static.

To continue, we need to compare lighting with Java on the same scenes, check transparency at the intersections of water and glass, as well as check special models and hand animations.
## December 17, 2026 · Water and transparency

When editing, the client replaces the faces of water, ice and glass in one temporary buffer, sorted by distance within the chunk. For water next to glass, ice and foliage, a block/water_overlay texture from the 26.4 archive was added and the side faces were shifted by 0.001 blocks using FluidRenderer. Loading prismarine animations disables UNPACK_FLIP_Y_WEBGL, which was causing Edge to reject texSubImage3D.

The scene is played from the root with the command node work/blend.cjs final. Isolated Edge, Default, Creative, seed 123, 950x590. Two sites at Y=110, X=6...9 and 14...17, Z=7...9. Camera coordinates, rotations and sequence of edits are specified in the test. Time and weather are not fixed, FOV and range are left at default. Pictures in work/blend-before*.png and work/blend-final*.png. Before connecting overlay, we went through a runstairs and a spritecheck, checking the world and inventory snapshots.

## December 17, 2026 · Sorting, underwater fog and lighting

The visible transparent edges of all chunks share a common vertex buffer. As the camera moves, the order of the indices is recalculated based on the distance to the center of each face. The order at equal distances is stable according to the coordinates of the chunks. Temporary geometry is included in the same pass, the appearance time is stored separately for each section. Old copies of transparent vertices from opaque buffers have been removed.

The immersion and blending of biome colors is determined by the interpolated camera position. According to LocalPlayer, WaterFogEnvironment and FogRenderer, the fog range changes from 24 to 96 blocks per 600 ticks, in swamps and mangrove swamps there is a multiplier of 0.85. At the same time, the color of the fog brightens. The draw distance limitation is taken into account.

On pristine flat worlds, the light of heaven fades into water and foliage. Added models of standing torches from the archive. Regular and copper give light 14, soul torch gives 10. The source transmits heavenly light. Wall options, fire particles and precise support rules still require work.

Checks from the project root
- node work/route.cjs final - Edge 159, Default Creative, seed 123, 950×590, FOV 70, 8 chunks, no rain. Camera from X=15.5 to 16.5 with steps of 1/16, Y=111, Z=14, rotation 180°/22°. At all 17 points, the alternation of faces and the decrease in distance were checked. When descending into the water at X=15.5 Z=7.5, the range switching from 0 to 24 was checked. Time in this section is free.
- The same test checks the torch at X=15 and the light at X=16. In a closed stone room with steps and slabs, the time is set to 18000 before construction, camera (16,116,11.5), rotation 180°/13°. After recalculation, the lights are 14 and 13, after removing 0 and 0. Pictures room-lit.png and room-dark.png.
- node work/foglight.cjs - numerical testing of attenuation in a flat world, three types of torches, source removal and vision adaptation. The swamp range was checked by calculation; the swamp scene was not checked in the game. Extended runstairs went through to remove duplicate vertices, then rechecked the route in Edge.

## December 17, 2026 Shadows and fast flight

In EntityRenderer.extractShadowPiece from the 26.4 source, the full collision shape is needed to accept the shadow. In Edge, the node work/shadow-route.cjs final test substitutes six identical projections of objects without the models themselves. From left to right in the shadow-shapes.png image there is a stone, lower and upper slabs, a step, a double slab and loose snow. A shadow appeared on the stone and double slab. For loose snow, the extra projection has been corrected. Camera center at X=16, legs at Y=123, Z=14, rotation 180°/25°, time 6000 at the beginning of the scene. We did not use running Java for visual comparison.

If all visible transparent faces are horizontal water tiles at the same height, they do not overlap each other. In this case, the order by chunks is maintained without re-sorting when the camera moves. Glass, ice, elevation changes and side edges return the overall sorting. After the sections finish appearing, the client skips the time traversal of all edges. In a pristine flat world with two top layers of water, the build uses the first face of each chunk as a reference. The test compared 768 faces of three chunks with a regular fluidMesh across all 40 components of each face.

### Time between frames in Edge 159

The node work/warm.cjs before and node work/warm.cjs after commands are executed from the project root. For the first run, the test substitutes the saved work/terrain-preplane.js from the previous ZIP. Raw intervals are stored in work/warm-before.json and work/warm-after.json. The hardware used is ANGLE D3D11, AMD Radeon RX 580 2048SP, window 950x590, FOV 70, range 8 chunks. Initial conditions - Creative, Default, seed 123, time 6000, initial area around (8,92,8) loaded, build queue empty. Each line spans 120 requestAnimationFrame intervals. Each cell shows the results before → after. Queue—the maximum number of pending geometry construction tasks, without any work in progress or network requests.

| Scene | p50, ms | p95, ms | p99, ms | Max., ms | Queue |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flight forward | 13.6 → 11.2 | 19.5 → 17.8 | 24.1 → 28.6 | 34.8 → 41.8 | 17 → 17 |
| 180° turn and return | 18.3 → 15.6 | 26.5 → 22.2 | 34.7 → 24.4 | 35.8 → 26.5 | 40 → 58 |
| Descent underground | 16.4 → 22.2 | 23.1 → 31 | 33.2 → 34.2 | 39.7 → 69.9 | 71 → 80 |
| Edits to X=15/16 | 28.3 → 29.1 | 38.7 → 45.2 | 44.6 → 65.3 | 49.6 → 65.5 | 39 → 52 |
| Flat Ocean | 12.1 → 10 | 27 → 14.8 | 114.9 → 52.9 | 118.8 → 88.9 | 0 → 0 |

The camera moves with the test code one block per frame along X from 8 to 127 and back, Y=92, Z=8, tilt 22°. The descent at point X=Z=8 goes from Y=56 to −3.5, including the passage through the rock. Then the test places and removes the glass at Y=110, Z=9. The last scene uses Superflat Water World, Y=112, Z=8 and a step size of 0.5 blocks per frame. Software moves bypass input and acceleration physics. One paired run does not establish a sustainable increase. In Default, the time depends, among other things, on the readiness of background generation.

## December 17, 2026 Rebuild and load geometry

The renderer stores unchanged transparent faces in a shared WebGL buffer and compacts it when full. When changing the composition of visible chunks, arrays and edge centers are reused. For 1024 faces or more, stable bitwise sorting of squared distances with double precision is used. The appearance of sections is calculated by the vertex shader based on the time of the first load. For regular and colored glass, when replacing air, it is enough to rebuild the nearest neighbors, including the water corners. Tinted glass and removal of the torch support maintains the full radius of the upgrade.

Background threads find 3x3 chunks once for the current job. Palette cues are used to check open edges. The work/visiblecheck.cjs test compares the result with the original algorithm on 4096 columns, including missing neighbors. The work/poolcheck.cjs test checks order, repeat distances, compaction, and occurrence times. The work/refreshcheck.cjs test checks refresh boundaries.

### Check run after warming up

The node work/profile.cjs before and node work/profile.cjs final tests follow the route above and measure JS calls. The before option substitutes previous modules only in the test tab. The source modules are stored in work/terrain-preprofile.js and work/noise-preprofile.js. The intervals in work/profile-before.json and work/profile-final.json are obtained in separate sessions on the same machine. All values in the table are given in order before → after. The queue column shows the maximum number of pending build jobs. The drawTranslucent call time includes preparing WebGL commands and possibly waiting for the driver; GPU running time was not measured separately.

| Scene | p50, ms | p95, ms | p99, ms | Max., ms | Queue | drawTranslucent, average, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Flight forward | 14.2 → 11.9 | 19.7 → 19.5 | 20.7 → 20.7 | 23.1 → 21.8 | 17 → 17 | 2.09 → 0.66 |
| U-turn and return | 18.4 → 11.9 | 29.5 → 20.7 | 36.2 → 23.9 | 51.4 → 25.1 | 53 → 55 | 3.02 → 0.95 |
| Descent underground | 17.7 → 17.7 | 25.1 → 29.8 | 31.1 → 51.1 | 69.1 → 60.5 | 77 → 74 | 1.18 → 0.54 |
| Edits to X=15/16 | 28.7 → 22.8 | 41.3 → 34.2 | 58.3 → 42 | 79.6 → 49.3 | 44 → 21 | 9.07 → 2.35 |
| Flat Ocean | 10.1 → 9.9 | 17.1 → 13 | 59.3 → 61.2 | 70.4 → 91.7 | 0 → 0 | 0.9 → 0.25 |

Over 120 frames of edits, the volume of calls to bufferSubData for ARRAY_BUFFER was 261.7 → 0.2 MiB. This does not include indexes or calls to bufferData. After the last edit, the wait for the removal of urgent tasks and the completion of the active assembly of the two changed chunks was 218.8 → 132 ms. This is a separate value from the frame time. The camera in the test travels a fixed distance per frame, so with a shorter frame time it requests new chunks faster. The results are affected by background generation.


The node work/keys-route.cjs final test in Edge 159 passed the test of transition through X=16, immersion, ice and glass edits, torch light and shadows. 768 water faces tested. In flight mode, Ctrl+W from X=8 to X≥80 and back to X≤20 at altitude 132, the direction is expanded by the test code. In the last run, 25 new chunks went from transferring ready data to the build queue to loading geometry, another 3 remained in processing. Median 194.8 ms, p95 392.7 ms, maximum 434.9 ms. Generation on the server and waiting for the first visible frame are not included here. Runstairs were running in parallel, so this measurement cannot be directly compared with separate profiling.

## December 17, 2026 Underground sections and ocean

For Default, the background thread calculates the connectivity of the sides of each 16x16x16 section using VisGraph. The camera traversal combines the inputs and checks the outputs against the SectionOcclusionGraph. Sections without data and with manual changes miss the review. The check hides opaque geometry that cannot be reached through the open sides. This is a browser adaptation. The solid rock chamber remains a test case during diagnostic descent. The geometry of animals outside the view and in closed sections is not collected. The visible model buffer is reused.

In Superflat, a distant row of one chunk outside the normal radius is prepared by worker threads. The camera still has a synchronous assembly. Checking node work/ocean.cjs after warming up and rotating with a movement of 32 blocks/s for 802 frames did not detect any missing chunks within 96 blocks. The result of editing at X=128 with going beyond the loading limits and returning coincided with the control assembly in terms of the number of indices and transparent vertex data. The first version of the test mistakenly waited for chunk X=160 outside the area.

### Metering at constant speed

One paired run of node work/depth.cjs before and node work/depth.cjs final. Snapshots of previous modules are in work/*-predepth.js, results in work/depth-before.json and work/depth-final.json. Edge 159, Radeon RX 580 2048SP, ANGLE D3D11, 950×590, FOV 70, Creative, seed 123. The initial area is warmed up, time 6000 at the beginning of Default, without forced weather fixation. The camera moves in time, input and physics are bypassed. Flight at Y=92 Z=8 from X=8 to 128 and back at 40 blocks/s, turn −90°/22° and 90°/22°. Descent and ascent between Y=56 and −4 at X=Z=8 at 12 blocks/s with a direction of 90°/12° and −90°/−12°. Range Default 8 chunks. In Water World, with a range of 6 chunks, the flight is 6 seconds at Y=112 Z=8 from X=8 in the direction of −90°/35° at 32 blocks/s.

| Scene | p50, ms | p95, ms | p99, ms | Max., ms | Build Queue Peak |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flight | 15.5 → 10.3 | 25.1 → 17.1 | 37.7 → 21.4 | 48 → 28.8 | 17 → 17 |
| U-turn | 15.5 → 12.6 | 31.1 → 21.3 | 44.3 → 23.7 | 74.3 → 36.6 | 96 → 111 |
| Descent | 24.7 → 10 | 34.3 → 14 | 55.9 → 18.1 | 71.6 → 23.8 | 111 → 110 |
| rise | 13.3 → 10 | 18.8 → 12 | 22.8 → 14.7 | 29.3 → 16.9 | 0 → 0 |
| Ocean | 10.2 → 10 | 14.9 → 11.3 | 59.1 → 12.6 | 99.4 → 14.5 | 0 → 29 |

Showing the intervals before and after requestAnimationFrame. The queue peak does not include jobs already running and server generation. This is a short sample on one machine. There are rare delays and dependence on download speed.

## Both hands, shield and prismarine

The F key swaps objects. Each hand has its own change animation according to FirstPersonHandsAndItems. The position of the left hand is taken from firstperson_lefthand with ItemTransform amendments. Both hands use a common depth. A regular shield uses the plate and handle from the ShieldModel, the shield_base_nopattern texture and the items/shield.json transform. Active blocking, drawings and enchanted glow are not implemented.

The prismarine icon in the inventory and on the panel uses a level 0 frame from the same mcmeta sequence as the world. In work/icons-route.cjs, tween, jump to next, repeat and full period are checked. The initial 48x48 frame coincided with the previous icon in all pixels. Edge also tested shield and pickaxe swaps via F, planks in second hand, empty second hand, water crossing, torch and shadows. Additional tests work/graphcheck.cjs and work/animalcheck.cjs check the connectivity of sections and the coincidence of the vertices of visible animals.

### Weapons and Interface, December 17

Bow and crossbow, when holding RMB, use stages from items/*.json, model transformations and first-person animation. For the second hand, the main one should be empty. Survival checks for ammo availability. Only the display of tension has been implemented without the flight of arrows, charge conservation and enchantments. The recovery indicator when changing an item and hitting the air switches between the crosshair, panel and off state. Speeds are set for basic tools. Full readiness when aiming at a live target requires combat support.

Edge 159 has runstairs, spritecheck, and work/ranged-route.cjs. In the last test, were the Aa°£² indices checked via hooks? and zero width U+200C at scales 1, 2 and 3, pictures of the bow on the right and the crossbow on the left were viewed. Checked reset by release and slot change. Creative scene 1000×750, (8.92.8), yaw −90, pitch 26, time and weather were not recorded. Verification with Java is limited by resources and code.

The point of continuation is to check the change of hands when eating and mining, the priority of interaction with blocks and the second hand, the enchanted glow, compare the font and indicator pixels with Java. Swamp fog, long flights over the ocean and passages near cave walls remain. There are no new frame time measurements in this pass.


## Repeated measurements underground and over the ocean

December 17. For sections, the visibility bit is written in advance. Closed sections are discarded before columns are sorted and buffers are bound. When a block is temporarily edited, the remaining ranges retain their visibility and loading time. For a horizontal ocean, each column's set of indexes is reused before geometry is replaced or the pool is compacted. For glass and uneven water, sorting by distance is maintained.

Edge 159, Radeon RX 580 2048SP, ANGLE D3D11. The work/depth.cjs route is the same as in the previous check, starting with 241 chunks. Before current changes, after plane, repeat after hand edits repeat. The final version of ring alternates three buffers of transparency indexes. In it, p95 of descent and ocean are lower than the original ones, but the worst frame of descent increased to 41.5 ms and p99 of ascent is still higher than the original. The cause of the emissions has not been established. In cells p50/p95/p99/frame interval maximum in ms and peak of pending build tasks. When the retest was launched, the hand test was completed in another tab. Each pass is short, loading times and the number of triangles shown vary.

| Stage | Before | After | Repeat | Summary |
|---|---|---|---|---|
| Flight | 10.8/16.8/21.1/26.4 17 | 10.1/16.7/22.8/28.6 17 | 10.1/13.8/17.4/19.3 · 17 | 10.1/15.4/19.2/24.7 17 |
| U-turn | 14.3/21.6/27.8/36.1 118 | 9.9/13.9/21.7/30.8 · 133 | 10.9/18.2/21.4/39.8 120 | 10.4/17.3/23.2/29.4 125 |
| Descent | 10.2/16.5/19.7/27 115 | 10/12.9/16/27.7 · 129 | 10/13/16.8/38 · 115 | 10/13.3/20.9/41.5 · 120 |
| rise | 11/10/11.5/15.1 · 0 | 10/12.1/24.1/30.9 · 0 | 10/19.8/25.6/29 · 0 | 10/11.4/17.3/24.9 · 0 |
| Ocean | 10/11.4/14.5/22.6 · 29 | 10/10.9/13.4/17.3 · 29 | 10/10.8/13.7/16.4 · 29 | 10/10.8/13.4/21.9 · 29 |

The work/planarcheck.cjs check checks indexes during transitions and compaction. Edge work/hand-route.cjs tests hand swaps, including F-pull undoing, transparent block edits, immersion, lights, shadows, and 768 water edges. The height of the main hand follows the cube of getItemSwapScale(1) from FirstPersonHandsAndItems. F also resets the outdated mining animation. Reconciliation with Java is limited to code.

work/swapcheck.cjs checks the arm lift curve for four items. work/swampcheck.cjs checks the color and range of underwater fog of two swamp biomes on synthetic columns using /flat data.

The point of continuation is to investigate rare delays on the rise, separately measure unloading and assembly when turning around on a long route. Check out the natural Default ocean and swamp fog in the game, changing hands when eating and loot, enchanted glow.

## Selection of transparent edges by sections and night light

In chunks with multiple transparent layers, only the edges of the sections that cross the field of view are sorted. The original geometry remains in video memory. When changing the mask, the indexes are rebuilt. Temporary geometry after block editing is shown in its entirety before replacement. Single-layer water maintains the same path. The checks in work/layercheck.cjs, poolcheck.cjs, planarcheck.cjs and checksec.cjs cover layer alternation, negative height, order and clipping.

In Level.java, the darkness level is cast to an integer after subtracting the float. With a value of 0.26666668 from timeline/day.json, the old JS gave 10 instead of 11. The calculation now uses float32 and the 0.3125 factor from WeatherAttributes.java to go to level 4 when it rains. This affects the intensity of the shadows and the vignette. work/skyshadow.cjs checks threshold, noon, midnight, rain and torch.

Successive runs of node work/trace-depth.cjs isolated0 and isolated2 in Edge on the same route as work/depth.cjs. The original version of the render in work/pre-watercuts.js. In each cell p50/p95/p99/max in ms, then peak of assembly queue. The last column shows the average number of transparent edges per frame. The trace0 run with process overlap and the experimental isolated1 with excessive clipping are excluded. The results depend on the computer load and generation queues.

| Route | Before | After | Edges before → after |
|---|---|---|---|
| Flight | 10/14.6/16.8/22.2 · 17 | 10/12.3/17/21.5 · 17 | 5713 → 5666 |
| U-turn | 10/14.8/18.5/25.6 · 115 | 9.9/15/20.1/29.5 · 109 | 5727 → 5710 |
| Descent | 10.1/15.1/17.7/30.5 113 | 10.1/14.6/17.5/24.7 106 | 460 → 272 |
| rise | 10/12.5/14.4/20.6 · 0 | 10/11.4/14.3/15.3 · 0 | 8758 → 8709 |
| Water World | 10/11,4/13,5/17,4 · 29 | 10/11,3/13,4/29,7 · 44 | 13170 → 13160 |

An intermediate option discarded individual layers according to the connectivity of the caves. At Y=4 this changed 25 RGBA channel values. In the final version, connectivity defines the tolerance of the entire column, then the layers are limited to just the camera planes and range. In work/compare-water.cjs in Edge 159 with sections appearing disabled, eight pairs of frames with and without filtering matched pixel by pixel. Camera X=Z=8, Y=92, 52, 32, 16, 4, 24, 48, 64. At Y=4, 9397 out of 9416 faces were sorted. In the same test, the skyDarken values for midnight and noon without rain, noon and midnight with rain are 11, 0, 3, 11. We tested both hands, glass and ice edits, torch light, room light, shadows, and 768 water faces. Pixel comparison refers to two WebGL paths. With Java 26.4 running, frames were not compared.

The point of continuation is to explore the ascent delays with no pending build tasks, the loading times when turning around, and the long route over the natural ocean of Default. Check cave boundaries and shadows in Java, then move on to enchanted glow and item states.
Repeated runstairs ran on Edge 159 after synchronizing swapTicks in an isolated motion test. In spritecheck on the intermediate version, the menu, world and inventory opened without page errors. The maximum frame interval on Water World in the last run increased to 29.7 ms. This is a separate unresolved delay.

## Lighting, shadows and distant rendering

At the owner's request, FPS measurements have been postponed. terrain.js separates the spherical environment distance and cylindrical range limit by fog.glsl and terrain.fsh. Both distances come from the vertex shader. The smooth appearance of sections and the loading range are preserved. For air, the Overworld values from EnvironmentAttributes are used (0 and 1024 blocks); for water, its own profile remains. The height above the lower boundary according to FogRenderer and ClientLevel, the direction of view at sunset, separate daytime tracks of the sky and horizon, and sky illumination for rain fog are taken into account. The geometry of precipitation did not change. The shadow shader takes into account fog, the transparency of the shadow is quantized by ARGB.white. Source codes 26.4 served as the standard for calculations. There is no comparison with running Java.

In Edge 159 via work/atmo.cjs on seed 123, 950×590, FOV 70, 8 chunks, clear, X=Z=8, Y=92 checked noon and night (6000 and 18000, −90°/18°), sunset (12000, ±90°/7°). Before editing at sunset, the color of the fog in both directions was (0.655, 0.752, 0.933). Now towards the sun (0.737, 0.689, 0.668), in the opposite direction (0.655, 0.752, 0.931). At Y=−48 and −63, when forcing the camera to move, the color values in the shader were checked; this is not a route through a natural cave. work/atmocheck.cjs separately checks calculations for range, rain, roof and lower boundary. work/compare-water.cjs with the new shader passed eight pairs of frames and shadow tests. The WebGL procedural background remains an approximation of the Java background buffer.

The sea lantern is available as a block with the original model, mcmeta animation in the world, hand and interface. In work/sea-route.cjs in a closed room at time 18000 next to the steps and slabs, the source (15,116,7), neighbor (16,116,7), levels 15 and 14, return to zero, period 25 ticks and the usual loss of 2-3 crystals were checked. The setBlock test call was used for installation. Enchantment bonuses are not yet supported. Repeated runstairs took place in Edge. Spritecheck opened the world and inventory without page errors.

The point of continuation is checking the lighting of incomplete blocks and the mine under foliage and water in the game, natural caves, rain fog under the roof in Edge. After the world graphics, there is an enchanted glow and the states of objects.

## Glow of objects

According to Items.java from the 26.4 archive, the server receives seven items with ENCHANTMENT_GLINT_OVERRIDE - an enchanted golden apple, a vial of experience, a signed book, a Nether star, an enchanted book, an End crystal and a debugging wand. By ItemStack.hasFoil, the explicit value of the component takes precedence. Enchantments data and compass binding are taken into account. The enchantment system and its game effect were not added.

Used by misc/enchanted_glint_item.png. The displacement, rotation and addition of the channel squares follow TextureTransform and entity.fsh. Speed and strength are available in special options, default 50% and 75% from Options.java. The settings are saved in video26. Glowing is implemented for models in hands and on the ground, for regular icons and bow stages in the GUI. The texture coordinates are approximate - instead of the general Java atlas, a 16x16 area in a conditional 512x512 atlas is taken, the GUI is drawn using the icon mask. The special projection of the compass and the glow of worn armor are not implemented. When containers drop out, items are returned, or die, components are transferred. Matching checks that the components match.

In Edge 159, via work/glint-route.cjs, both hands, F, panel, inventory, motionless texture at speed 0 and no effect at strength 0 are tested. On the pickaxe and sword, the components are installed by test. The work/foilcheck.cjs check covers component priority and timing. work/foil-pixels.py compares icons. Passed runstairs and spritecheck. The binding of the sliders to the settings was checked using the code; a visual comparison was not carried out with running Java.

Continuation Point - Items and interface, special models and projections, shield use states, armor display, and changing hands while eating and mining. Natural caves, rain fog under the roof and comparison with Java were left for lighting.

## Shield, trident, spyglass and armor

Holding RMB raises the shield in your main or off hand. RMB on a crafting table, furnace or chest retains the priority of interaction. If there is a main hand action, it is checked first. F, changing slot, releasing the button and pausing will interrupt use. Items with UseEffects.DEFAULT slow down movement. The trident uses five TridentModel parts, original texture, waiting and swinging poses. Throwing and flying have not yet been implemented. The spyglass uses a model in hand and an overlay from misc/spyglass_scope.png, the FOV scale tends to 0.1. Eating in the second hand mirrors the movement of the main hand. Crafted flag shields use a base color and up to 16 available pattern layers in the model and icon. The loom has not been implemented.

For a directed strike with source coordinates, the shield blocks a frontal attack after five ticks. Damage from hits of 3 damage or more is applied. In the current simulation there are no full-fledged attacks from hostile mobs; the test was performed by calling hurt with a test source. Lava, falling, hunger and drowning are not blocked by the shield. There is no disabling the shield with an ax and no full accounting of the effects of enchantments.

The armor is put on and replaced with RMB. The defense and hardness values of the 29 pieces of equipment are retrieved from ArmorMaterials.java. For eligible sources, the CombatRules, wear and tear formula applies. The HUD shows full, half and empty icons. The inventory portrait shows skin tones and the glow of the armor being worn. The projection of the glow in Canvas is approximate. The finishing of the armor, elytra and full third-person view are not completed.

Edge 159 tests via work/gear-route.cjs on a test world with seed 123, 950×590, FOV 70, X=8 Y=92 Z=8, yaw −90°, pitch 26°, initial time 6000, weather not recorded. Tested both hands, RMB release, pattern, aiming, food in the second hand, armor and HUD. Damage 4 before the fifth tick left 16 health, blocking left 16, a hit from behind reduced it to 12. The full diamond set gave 20 defense and 8 hardness, health after hit 4 was 19.04. work/gearcheck.cjs checks gear breakage, bowl and component transfer. work/ranged-route.cjs checks bow, crossbow and interface scale. Checks with test data do not replace comparisons with running Java 26.4.

The point of continuation is special models of the compass and clock, armor finishing, comparison of hand transitions with Java and testing the work with the shield when attacking mobs appear.

## December 17, 2026 · Compass, clock, armor trims and hand swapping

In resources.py, the threshold and texture tables are read from the items and models archive 26.4. In terrain.js needleLayer uses the spawn of the current world, the center of the block, the angle of the sun from day and one inertia step per tick for each branch. For a dropped item, its rotation is taken into account. For magnetite, the minecraft:lodestone_tracker test component is supported with target.dimension minecraft:overworld and target.pos as an XYZ array. In the absence of a target, random rotation works without individual Java correction for the seed. The game's binding, other dimensions, and final death goal are not implemented. Compliance of spawn with a Java server point has not been separately verified.

Models and finish palettes are loaded for 29 armor items and 18 templates. For tests, use components["minecraft:trim"] or components.trim with the pattern and material fields with the minecraft: prefix. All combinations are currently specified by test data; there is no forging interface for application. Icons and portrait are supported, the finish of the model in hand and on the ground is not verified. Canvas glow effect is approximate.

Checks from the root of the project in Edge 159.0.4402.55 on an isolated Default with seed 123, 950x590. work/needle-route.cjs checks frames for a copy of the state at yaw 0 and 90, Z 0.5 and 20 relative to block Z 10, time 6000, 18000 and 30000. Received pairs 16/00, 08/32, 24/00. The pictures of both hands and Creative were taken in the world itself. Pause, F, helmet replacement via interact(2), reboot while saving components and spawn have been tested [8.5,64,8.5]. work/needle-cycle.cjs requires a running server 26426 and checks all 98 thresholds. work/trim-route.cjs completed with Spire on a diamond helmet and Sentry on red leather in the gear-route scene. Gearcheck, spritecheck and hand-route completed. There is no mapping to running Java. After finalizing the hand transition, the hand-route and gearcheck were repeated separately.

For the top node items in the archive there are 71 select, 51 special, 17 composite, 7 condition, 2 range_dispatch. The queue to test the remaining branches includes hives, bags, spears, copper golem statues, light and test block, chest variants, banners, shulker boxes, heads, sea guide, decorated pot, beds, elytra, fishing rod, goat horn, wolf armor, brush and recovery compass. Having a base model does not confirm support for all states.

The continuation point of point 3 is FirstPersonHandsAndItems.java and FirstPersonHandsAndItemsRenderer.java. Lowering your hand now retains the components of the previous item. Check ignoreSwapAnimation and shouldPlaySwapAnimation exceptions, number changes and pose transitions for both leading hands. Next is the HUD, screens and scales. Before moving to step 4, repeat runstairs and the remaining regressions.

## December 17, 2026 · Lead hand and attack indicator

The Skin Customization screen has been added for SkinCustomizationScreen and PlayerModelPart. The settings are saved in video26. Main hand side affects item poses, empty hand, off hand slot, and hotbar indicator position. Skin layers are included in the portrait, the sleeve is also in the first person. The cloak retains the switch, but the cloak model does not.

For FirstPersonHandsAndItems, different quantities are taken into account when changing slots and damage is excluded. The identity of a stack within a single slot is approximately determined by slot and components. Starting use and successfully installing the block gives up. A full icon has been added to the Hud when an attack is ready with a delay of more than five ticks and is aimed at an available animal. The check uses the size of the animals, the range of 3 or 5 blocks and the distance to the block. This is not the implementation of damage to mobs.

Tested in Edge 159.0.4402.55, work/side-route.cjs, Default 123, 950×590, FOV 70, X=8 Y=92 Z=8, yaw −90°, pitch 26°, initial time 6000. Settings switched via menu with reboot. Shots of the shield with both leading hands. For side-ready.png, the test area of the animal was used at X=8 Y=110 Z=8, yaw 0°, pitch 0°, without drawing the animal itself. The weather was not recorded. work/sidecheck.cjs checks distance, overlap, delay, quantity and component changes. We completed ranged-route (scales 1–3), gearcheck and needle-cycle. runstairs passed with saving and opening the world before adding the full icon. The server was restarted via start.cmd, and the match of both JS with the disk was checked.

Continuation point of point 3 is to test the left lead hand with food, bow, crossbow, trident, spyglass, switch F and cancel actions. Compare movements with FirstPersonHandsAndItemsRenderer, check the sight on a light and dark background and the menu at different scales. Comparison with running Java 26.4 remains open.

## December 17, 2026 · Item 4. Special models and particles

The GRAPHICS.md list is reproduced via python work/catalog26.py. The archive contains 148 items with a root type other than minecraft:model, and 116 JSON particle descriptions. Working branches included. For Default, the generator takes the usual Overworld, for herds it is limited to four types. There are no data on full other measurements yet.

The next cycle of checking point 3 has been completed. In Edge 159.0.4402.55 on Default 123 at 950×590, FOV 70, work/pose-route.cjs (X=8 Y=130 Z=8, yaw −90°, pitch 26°, bow, crossbow, trident, pipe, bread, both hands, cancel via F and change slot) and work/brush-route.cjs (X=8.5 Y=110 Z=8.5, yaw 0°, pitch 0°, stone at 8,111,11). The initial time was 6000, the weather was not recorded. The brush works as a block, the stroke is repeated once every 10 ticks, duration is up to 200 ticks, if the target is lost, the action stops. Excavations and extraction of finds have not been carried out. Crosshair on test backgrounds RGB 24 and 230 tested at 1001x751 via node work/hud-route.cjs and python work/hudcheck.py. The comparison of pixels with the original texture mask was carried out at scales 1, 2, 3. There was no comparison with running Java.

In point 4, food particles were added by LivingEntity, ItemStack, Consumable and BreakingItemParticle. work/gearcheck.cjs checks 46 particles in 32 ticks and no new ones with minimal settings. work/crumb-route.cjs checks the appearance and disappearance of bread particles in the second hand. Before this edit, runstairs were completed with a reboot and spritecheck. On settled.png, a light area is visible on the left at the edge of the loading world; the reason has not been determined. User settings and worlds were not used in the tests.

The point of continuation of point 4 is to check BrushItem.onUseTick, the direction and moment of ejection of block particles when working with a brush. Then check the data sources for state effects and world boundary warnings. Do not replace missing measurements with a visual filter. Open checks for point 3 include matching poses with running Java, the subtleties of changing stacks, and models from GRAPHICS.md.

## December 17, 2026 · Point 4. Brush, warning at the border and hunger

BrushItem.onUseTick gives 7-11 block particles on the 5th tick and then every 10 ticks. Impact point, edge, physical hand, and coordinate correction for west and north are used. Added brush sounds to the block category. The local server produces 12 Ogg files, but have not been compared by ear. There are no excavations, rewards or wear and tear from successful excavations.

work/brushcheck.cjs tested six edges and four lead hand/slot combinations. In Edge 159, via work/brush-route.cjs, on the previous scene with the stone, emissions were detected on ticks 5 and 15 at the point [8.5,111.62,10.999999], canceled by rotation and F. The quantities 9/11 and 11/10 in this run are random.

According to WorldBorder.Settings.DEFAULT and Hud.extractVignette, the warning increases in the last five blocks to coordinate ±29999984. In work/border-route.cjs only the distance calculation argument is replaced. On a gray background, 6, 2.5, 0, 10 blocks and a disabled vignette were checked. They did not fly to the actual border in the game. There is no moving border, no wall, no collisions and no damage outside.

resources.py includes Foods and Consumables for raw chicken and rotten flesh. Hunger I lasts 600 ticks with probabilities of 0.3 and 0.8 respectively. In Survival, the exhaustion cost increases by 0.005 per tick. Added hungerTicks to the save, default for old worlds is 0. The HUD displays an icon, blinking and a modified food bar. Inventory uses EffectsInInventory, including a compact tooltip. In Edge work/hunger-route.cjs, with a fixed random sample, I tested the consumption of rotten flesh in the second hand, the threshold for chicken, exhaustion, reboot and the end of the effect. Default 123, X=8 Y=130 Z=8, yaw −90°, pitch 26°, initial time 6000, FOV 70, 950×590 and 720×540. The weather was not recorded. Completed gearcheck, sidecheck, needle-cycle and spritecheck, the last one before adding the effect panel to inventory. Full runstairs were not repeated after this stage. Comparison with running Java is open.

The point of continuation of point 4 is to check the particles of active hunger against the LivingEntity and the client renderer, including the visibility rules in the first person. Then move on to poisoning, sources of the effect and drawing hearts. For multiple effects, generalize timer storage and HUD and inventory layout while maintaining hungerTicks compatibility. Other directions in GRAPHICS.md.

## December 17, 2026 · Point 4. Basic survival mechanics

The owner postponed the effects for later. The priority is the ability to play Survival. Single LMB hits on four types of animals have been added to Default. Selecting the closest target takes into account the distance to the block and the range of 3 or 5 blocks. Data for 35 tools and swords comes from Items and ToolMaterial, health from animal classes, regular loot from loot_table/entities. The strength depends on the time since the previous blow. There is wear, protection from repeated damage, stamina consumption through exhaustion, sounds, selection and saving. Animals stores health, deadAnimals contains the keys of retired animals, so that reloading the original group does not return the loot. Old saves allow both new fields to be missing.

Edge 159 checks via work/hunt-route.cjs, Default 123, 950×590, FOV 70, X=8.5 Y=110 Z=8.5, yaw 0°, initial pitch 21°. Time and weather were not recorded. The test takes the existing animal to the site and uses real LMB presses, re-aiming before the second hit. Sheep 0,-2:0 after the first hit with a diamond sword had 1 out of 8 health. The stone behind it is not broken. After the second strike in this run, two muttons and a white wool fell out. Checked selection of meat, wear 2 and absence of animal after reboot. Completed work/huntcheck.cjs, sidecheck, gearcheck and runstairs with saving. According to /flat, all four types of meat have a recipe for cooking for 200 ticks. The full path from hunting to finished food has not been verified by one browser test.

Limitations of combat - no experience, knockback, critical and sweeping hits, full animal reactions, enchanted prey, fire tracking and coat color options. Separately check spears and special attacks. Visual reconciliation with running Java 26.4 remains open.

The continuation point of point 4 is survival at night. Start with a regular zombie using the 26.4 source code, check the real model data, spawn conditions, movement and attack, integration with shield, armor and saves. Then check out the full food path and basic progression of tools and crafting. Effects, particles and decorative modifications are postponed at the request of the owner.

## December 17, 2026 · Point 4. Mob transfer

The owner's priority is mobs, then game mechanics. The effects are still delayed. The list of implemented features for each type is in MOBS.md. Of the 94 types with DefaultAttributes, the player, armor stand and mannequin are excluded. For the remaining 91, basic models, textures, sizes, characteristics, saving, simplified movement and taking damage are included. Creative has 87 eggs in the Spawn Eggs tab. Two more boss eggs are included in the handheld search. The giant and the illusionist do not have eggs, they were tested in the test by calling Animals.spawn.

The mobs.json file contains 103 geometry sets, including an arrow and additional layers, links to 105 textures, view parameters and block resistances. Textures are taken on the server from the attached archive. To re-extract, use python -B work/mobexport.py, then python work/mobpack.py and python work/moblist.py. Requires existing game libraries 26.4 and JDK 25. MobExport.java uses LayerDefinitions.createRoots, WorldGen.bake, BuiltInRegistries and DefaultAttributes. There is no need to re-export to play.

WorldGen.java passes CREATURE category groups without the previous four-type filter. Restrictions on simplified placement on grass have been retained. A selection of night mobs on the surface and aquatic species in Default based on biome tables has been added to animals.js. Frequency, limits, movement, attack ranges, flight, water, processing of indirect visibility and navigation are approximate. Melee combat is enabled for 14 types, archery for four types, and demolition for the creeper. Blast uses beams and block resistance, but does not replicate all the loot rules, knockback, and damage to other mobs. Skeleton arrows work against the player and blocks. There are the usual drops from simple table pools without full interpretation of conditions and enchantments. Sounds and complex models including the dragon, transparent layers, sizes and poses need separate testing. Unique mechanics of many types are still missing.

In Edge 159 via work/mobs-route.cjs on Default 123 at 950×590, FOV 70, X=8.5 Y=110 Z=8.5, yaw 0°, pitch 6°, initial time 6000, creation of 89 views through the egg handler and two through the test call was tested, general rendering without WebGL errors and re-opening of 91 views. Photos of the groups were taken with a test arrangement, including water mobs on the site. The water test used an ocean table and rock and water test columns. The weather was not recorded. In work/mob-combat.cjs on Classic Flat at time 18000, RMB was checked with a zombie egg, approach, shield (20 health, wear 4), hit without blocking (17 health), skeleton shot, stopping an arrow with a stone, a series of night spawn attempts and removing night mobs on Peaceful. Canceling the creeper's cocking after 7 ticks and destroying the soil while maintaining the bedrock on a separate site have been tested. Challenges with test data are not the same as playing in the normal world. Completed mob-combat, mobs-route, hunt-route, huntcheck, gearcheck, sidecheck, spritecheck and runstairs with reboot. The comparison with the running Java client remains open.

The point of continuation is the special mechanics of mobs. Start with behavior in the sun, reactions to damage and obstacles, types of skeletons and zombies. Then neutral mobs, breeding and taming, trading, group AI, bosses and related dimensions. Do not declare the entire migration complete under one common test.

## Sun and mob knockback

In 26.4 Mob.burnUndead uses burn_in_daylight.json. Of the 11 species, the fire-resistant wither skeleton has been excluded. The interval from day.json starts at tick 23460 and ends before 12542. With a successful brightness and open sky check, the fire lasts for 160 ticks, damage 1 every 20 ticks. The new roof is taken into account before the light update. A player's basic hit has a momentum of 0.4 adjusted for knockback_resistance from MobExport.java. Movement around obstacles is simplified; flight and swimming use their own vertical speed. Helmet protection, enchantments and additional sprint boost have not yet been implemented.

Edge 159, node work/mob-sun.cjs, Classic Flat, test coordinates 0.5, -60, 2.5. Direct calls with fixed randomness check day boundaries, water, rain, exceptions, death, roof before and after recount, cow, wall and iron golem. Completed the hunt-route with the re-opening of the world, huntcheck and gearcheck. mob-combat passed after adding the sun before editing the knockback. Comparison with sources, without running Java for visual comparison.

Next, continue the AI of mobs by avoiding obstacles during pursuit and searching for shadows with skeletons. Then the features of varieties and neutral mobs. Effects delayed.

## December 17, 2026 · Native generation of the Overworld (preview v2)

1. If the old server for this project is open, close its window. One tab update does not change the code already loaded by the server.
2. Launch `outputs/port/start.cmd` as usual. For a **new** world with native generation, open `http://127.0.0.1:26426/?generation=2` in the browser and create a world of type **Default**.
3. The regular address `http://127.0.0.1:26426/` still creates the same Default worlds. For a previously saved world, the browser selects the generator by its record, and not by address: world v2 is opened from a regular address, a world without a marker remains on v1 even when opened from a preview. Superflat does not change. If v2 is unavailable, the world is not replaced by v1.

Generator v2 uses the full chunk status of the original Minecraft Java Edition 26.4 (PrismLauncher and JDK 25 artifacts installed). The native process checks the version, uses a separate temporary world, and does not open the Minecraft network port. The Generate Structures and Bonus Chest parameters are passed to native generation. The full states of the blocks, biomes at each position, information about structures and native lighting are transmitted to the browser. Not all of this data is already used by rendering and game mechanics.

On Windows, the Anvil files of Java 26.4 itself were read independently: all 98,304 block states and 98,304 biome values coincided in each of the 11 chunks of the two seeds. On side 123 a natural icicle was found in (-14, 14, -2), a taiga village (134 parts) and a mine (123) in a chunk (-18, 17); when the structures are turned off, it does not have these starts. This is a comparison of transport data with the native world, not a frame-by-frame comparison of two clients.

In Edge 159 via `node work/integration-agent-full/smoke.cjs --live` on the working folder: Default v1 and v2 were created, each with 9 starting grids; an additional chunk has been loaded (3, 0), the icicle property and vertical biomes have been checked. After the reboot, world v2 opened from the regular address, v1 from the preview address, test edits were saved in both. There are no WebGL or page errors in this run. The test used a separate local port and temporary profile, not user saves.

When returning to an already created utility world v2, the process restores its own `level.dat` without having to select the spawn and issue the bonus chest again. In a Java/Anvil regression on Windows with two seeds and four combinations of temporary directories for the old code, seed 123 got two bonus chests, with the fix there was only one and the spawn did not change when returning. When the option is turned off, there is no chest. Tested against a working source without a browser, user saves did not open.

When quickly logging out and re-entering Default v2, the client now repeats only the initial request if the previous background generation is still holding the local server (HTTP 429); Edge in isolation confirmed opening the same save with 9 chunks and no WebGL error.

Preview **does not** mean full port. When connecting for the first time, a list of missing models in nine chunks (states and frequency) is saved in `work/integration-agent-full/edge-native-coverage.json`. The following checks: the exact geometry of these blocks, native properties during rendering/collision, block entities and chest contents, storage of the native basis between separate Java restarts. While the browser saves the generation version, seed, settings and its changes; There is no full synchronization with the Java world and the game simulation.

### Structure Chests in Preview v2

Regular dry single chests with tables `village_taiga_house` and `village_cartographer` are supported. When opened for the first time, Java 26.4 drops vanilla loot with the original `LootTableSeed` and no player luck modifier. Content is written to the browser world before the interface is opened. After taking, a normal reboot and replacement of the block, the loot is not created anew; unsupported chests do not receive dummy contents.

On seed 123, all 27 slots of each of the three chests in Anvil of the real generator were verified, including 64-bit keys. A separate headless test checked opening by block (-329, 72, 292), moving an item, saving, replacing, double-clicking, writing failure and late response after changing the world. The regular Default v1 is tested separately: it saves its chest without accessing native loot. Only allowed fields are transmitted, not arbitrary NBT. Bonus and double chests, non-standard components and the distribution of loot when an unopened chest is destroyed have not been carried over. Joint saving of one world in several tabs and emergency atomicity are not declared.

## December 17, 2026 · Trapdoors, milk and preparation of transitions

22 trapdoors appeared in the working assembly. For setting, the edge and height of the hit are taken into account; for movement and block selection, the shape of the trapdoor is taken into account. The iron trapdoor cannot be opened by hand. Conditions are preserved, including in the vicinity of gates. Redstone and water filling are not connected yet. Drinking milk takes 32 ticks, removes channeled effects, and in Survival returns the bucket to the used hand. Interruption preserves milk and effects.

**Tested in Edge 159** on selected ports with temporary profiles and mouse capture and full screen stubs. In Classic Flat, both hands were checked, drinking was canceled after 31 ticks, staging and RMB for oak, iron and copper trapdoors, their states after a reboot. Shield, damage, archer and creeper were tested in battle. In Default v1 and v2, creation through the menu, loading of chunks and re-entry with different changes to one block were tested. On seed 123 in nine v2 starting chunks, after fixing six missing models, the skip list is empty. This is the result for a specific sample. Checks in work/ - live-drink.cjs, live-combat.cjs, integration-agent-full/live-smoke.cjs --live, live-icons.cjs, live-shelves.cjs.

**Tested in Node** after python -B work/live-door.py - live-movement.cjs (352 options, 22 materials and 16 motion scripts based on Java records), live-door.cjs --seam-replan --report (including chunk boundary crossing), live-plants.mjs and live-uv.mjs. Tested in python -B work/live-milk.py include Creative, Shield, Draw Bow, Apple and Return Empty Bucket.

**Measurements.** Added measurement selection when requesting chunks in the v2 and NoiseSource working generator. By default, the Overworld remains. For Nether and End, Java data is taken in Y from 0 to 255, in the geometry arrays the previous step of 384 is retained. The display of the contents of chests outside the Overworld is disabled. There are no migrations of old worlds.

**Tested separately from the game transition.** In work/live-dim.cjs, Edge checked two columns of each dimension against the Java response, including states, biomes, and lights, and reloaded the Overworld. The portal-plan.js module only calculates changes via planExit. On seed 123 for (51,64,-39) in the Nether and (-73,64,92) in the Overworld, the bottom corners matched PortalForcer.createPortal from work/live-portal-native.py - (49,69,-35) and (-73,64,92). Checked re-search when transmitting a test change map and frame failure after removing the base. Only the old test copy had a passage between finished rooms.

## December 17, 2026 · Portals Overworld ↔ Nether

**As a working assembly.** Build a vertical obsidian frame with a 2x3 to 21x21 opening. Angles are optional. Right-click with a flint or fire charge on the inner edge. In Survival, stand in the portal for about four seconds. There is no charging delay in the Creative. To go back, exit the portal, wait half a second, and enter again. The first generation may take time. Nether in all modes, including Superflat, requires Java 26.4 and JDK 25 resources installed, like Default v2.

The search takes into account the X/Z scale of 1:8, the nearest valid frame and the dimensions of the opening. If there is no frame, a new one is calculated. The player's coordinates are checked by the dimensions in the free opening. Inventory is shared, block changes, chests, mobs and dropped items are stored separately in one world record. Format 1 saved. The generation version of the Overworld remains the same. Escape while loading cancels the transition.

**Tested on Edge 159** on selected ports with temporary profiles and input capture disabled. In work/portal-walk.cjs on seed 123, routes were completed there, back and again to Nether in Default v1 and v2, Classic Flat Creative and Survival. Two reboots were tested, the same coordinates with different blocks and a change in the number of emeralds. The test uses game tics and program movement. In work/portal-seam.cjs flat there are 14 blocks via interact, ignition with the second hand, border Z=15/16, destruction in Creative. work/portal-fault.cjs checks for artificial generator and write errors, reverting to the original world, retrying and respawning via the transition handler. The owner's normal server was not restarted.

**Tested in Node.** work/portal-mechanics.mjs and work/portal-multiple.mjs check for dimensions, latency, charge cancel, wear, both axes, negative coordinates, rotation, select nearest frame, skip destroyed and create return on flat map. The default 1311 state flags are obtained via work/portal-flags.py after binding the Java tags. Before testing multiple frames, update the data via python -B work/live-door.py.

**Restrictions and continuation point.** Player transitions through Nether and End are implemented. Dropped items, supported mobs, and unoccupied minecarts pass through the same portals separately; tested options are listed below. Riding and related groups during transition, boats, ignition from spreading fire and the full cycle of random portal ticks have not been transferred. Separately test complex frame overlays, world boundaries, liquid motion collapse, transition and collision effect accuracy on non-standard outputs. For local edits and Default v1, the support selection takes into account the default block properties. Simulation and measurement models are partial, native loot from Nether chests is disabled.

## Graphics of Nether and items in hand · December 17, 2026

In the working assembly, terrain.js saves the edges of neighboring blocks in nether_brick_fence and polished_blackstone_brick_wall. Both models allow light to pass through and do not block the visibility of the cube-like section. Smooth shading of vertices has been added for them, taking into account the position of the faces. For opaque objects in the hand, after alpha is cut off below 0.1, the shader writes an opaque color. The glass and ice in your hand keep it mixed.

Tested in sandboxed Edge via node work/tool-cutout.cjs. Netherite sword in Superflat, 840x540, 822 pixels with alpha below 1 before editing and 0 after. Snapshots work/tool-before.png and work/tool-after.png. Testing Terrain.mesh on a synthetic X=15/16 boundary with fixed light yielded six adjacent brick faces for both models. Verification with Java 26.4 sources, without running Java.

Next, check the view in the generated fortress with and without a torch, compare with Java at the same coordinates. The actual passage of light in the fortress, other tools and transparent objects in the hand have not been separately tested.

## Block placement and tools · December 17, 2026

In the production build, resources.py reads 61 RotatedPillarBlocks from Blocks.java, 25 bark transforms from BlockTransformers.java, 28 tools from ToolMaterial.java, and four mineable tags. In terrain.js, the axis is set by a face; clearing with an ax saves the axis. The direction of glazed pottery is opposite to the view. Added 16 colors of cement with falling and turning into concrete from water, concrete strength data and 13 more cubic blocks. Survival mode takes into account tool efficiency, acceptable pickaxe material, and mining wear. The list of tools does not confirm all RMB actions.

In an isolated Edge node work/pillars-live.cjs calls the game interact with the given block selection result. Tested 183 axial placements and 64 horizontal placements, 75 bark removals, reloading of 247 directional states, placement of 13 more cubes, 16 flowers falling and solidifying, 28 tools being mined and broken on one suitable block for each category. node work/tool-cutout.cjs flat regression passed. Visual inspection of each model, manual targeting, all loot, enchantments and full simulation are untested.

Continuation at the request of the owner - all blocks and objects with behavior. For the list, run python -B work/live-door.py and python -B work/placement-routes.py. In work/placement-routes.csv, among the 1153 matching block and item IDs, 552 extras remain. They bypass the usual staging path; separate handlers are possible. Registering states does not in itself prove functionality. Next are 18 doors with half synchronization, then 37 walls, 14 fences, glass panels, containers, beds, RMB tool actions. Do not replace missing mechanics with cubes. The standard at this stage is the attached 26.4 sources without running Java.

## Beds and right-click tool actions · December 17, 2026

**In working assembly.** 16 color beds and a straw bed (`minecraft:straw_bed`) are connected. The 64x64 `block/straw_bed` texture is configured to load into `mobAtlas` (`resources.py`, `dimension-models.js`) and transfer `skins` to a background thread (`noise.js`). `BedRule` rules for the Overworld and Nether are taken into account: colored beds set the spawn point, soften the fall and explode in the Nether; the straw bed does not change the spawn point, does not bounce, disappears after sleeping or when exiting early with Shift, and is destroyed in the Nether without an explosion.

Added module `tool-actions.js` to `BlockTransformers.java`, `PathBlock.java`, `FarmlandBlock.java` and `PumpkinBlock.java`:
- a shovel along `#turns_into_dirt_path` places a path (`minecraft:dirt_path`, height 15/16);
- the hoe on `#turns_into_farmland` puts up arable land (`minecraft:farmland`, `moisture=0..7`, moistening from water within a radius of 4x1x4 and rain, trampling when falling), turns `coarse_dirt` into `dirt`, and on `rooted_dirt` it works from any edge and without requiring air from above, dropping `minecraft:hanging_roots`;
- the path and arable land turn back into `dirt` when a solid block appears from above (the path remains under the gate);
- scissors on `minecraft:pumpkin` cut `minecraft:carved_pumpkin` with a turn along the edge/player and drop 4 `minecraft:pumpkin_seeds`; added `minecraft:jack_o_lantern` with light level 15;
- the ax when removing the bark reproduces `item.axe.strip`; all actions take into account the strength of the tool, `minecraft:unbreakable`, second hand and shield priority without crouching.

**Tested in isolated Edge 159** (`launch.py --test`, temporary profile, pointer lock and fullscreen):
- `node work/beds-live.cjs` - `PASS 17 beds and respawn`, snapshot of `work/beds-view.png`, check of sleep, dawn, early exit to Shift, Nether, revival and reboot;
- `node work/tool-actions-live.cjs` - `PASS tool actions, farmland hydration, carved pumpkin`, snapshot of `work/tool-actions-view.png`, check all 6 trail sources, 5 options for hoe, axe, scissors, arable land (`moisture=0/7`), light 15 for `jack_o_lantern` and reload;
- `node work/all-place.cjs` — `881 0 []`; `node work/shapes-live.cjs`, `node work/signals-live.cjs`, `node work/pillars-live.cjs`, `node work/mechanics-live.cjs`.
- After updating via `python -B work/live-door.py` and `python -B work/placement-routes.py`, there are 611 `states` and 271 `extras` in `work/placement-routes.csv`.

**Limitations and continuation point.** For `hanging_roots`, item drop is supported, but not separate placement to the ceiling; the carved pumpkin does not have the ability to summon golems; arable land does not tolerate planting crops. The following groups in `work/placement-routes.csv` are banners (`BannerBlock`), signs (`StandingSignBlock`, `CeilingHangingSignBlock`), shelves (`ShelfBlock`), saplings, corals, heads and other blocks from `extras`.

## Lightning rods, anvils, crystals, corals and plants December 17, 2026

**In working assembly.**
- **8 lightning rods** (`lightning_rod`, oxidation stages and waxed variants): 6-edge staging, axis hitboxes, oxidation, honeycomb waxing and directional ax scraping (`copper.js`, `shaped-blocks.js`).
- **3 anvils** (`anvil`, `chipped_anvil`, `damaged_anvil`): `clockWise` horizontal rotation, 4-part collision shape, fall with 3D model rendering in flight, player damage and fall damage/destruction (`FallingBlockEntity`).
- **4 amethyst crystals** (`amethyst_cluster` and 3 buds): setting on 6 full faces, demolition when losing support, light levels `5, 4, 2, 1`, mining `amethyst_shard` (4 with a pickaxe, 2 with your hand; buds without drop).
- **25 corals and 10 wall fans** (`corals.js`): 5 living coral blocks (drop a dead block with a pickaxe), 10 coral plants and 10 fans on the floor and walls (`*_coral_wall_fan`), `waterlogged`, drying in 60–100 ticks in the absence of water and `waterlogged=true` nearby, demolition when losing support and instant mining plants.
- **22 single-block plants**: 9 seedlings, open and closed eyeflowers (including `cross_emissive`), wither rose, bush, red bush, short and tall dry grass, both mushrooms (`1` light on brown), nether fungi and roots with support checks from `supports_*` tags 26.4.
- **7 tall plants** (`tall_grass`, `large_fern`, `lilac`, `peony`, `rose_bush`, `sunflower`, `pitcher_plant`) and **2 fires** (`campfire`, `soul_campfire`): installation in two halves (`half=lower`/`half=upper`, `pitcher_plant` on `farmland`), demolition of both halves in case of breakage or loss of support, fires with shovel extinguishing, flint/fireball ignition, `15`/`10` light and `7/16` hitbox.

**Tested in isolated Edge 159** (`launch.py --test`, temporary profile, pointer lock and fullscreen):
- `node work/rods-anvils-crystals-live.cjs` - `PASS 8 lightning rods, 3 anvils, 4 amethyst crystals`, photo `work/rods-anvils-crystals-view.png`.
- `node work/corals-live.cjs` - `PASS 25 corals + 10 wall fans`, photo `work/corals-view.png`.
- `node work/plants-live.cjs` - `PASS 22 plants and support rules`, photo `work/plants-view.png`.
- `node work/double-campfire-live.cjs` — `PASS 7 double plants and 2 campfires`.
- `node work/decor-live.cjs` - `PASS shelves, banners, signs, hanging signs, and skulls` (13 shelves, 16 banners, 13 plaques, 13 hanging plaques, 7 heads, `decor.js`).
- `node work/redstone-live.cjs` - `PASS redstone_wire and repeater` (redstone dust with attenuation 15→0 and delay repeater `delay=1..4`).
- `node work/functional-live.cjs` — `PASS 9 functional blocks and mechanics` (`note_block`, `jukebox`, `enchanting_table`, `brewing_stand`, `hopper`, `dispenser`, `dropper`, `piston`, `sticky_piston`, `functional-blocks.js`).
- `node work/all-remaining-live.cjs` - `PASS all 587 dimensionStates + remaining block mechanics` (`blocks` + `blocks2` up to 4096 layers in `terrain.js`, `all-blocks.js`; **all 1313 of 1313 `blockstates` 26.4** are covered, including 10 technical ones: `barrier`, `bubble_column`, `cave_air`, `lava`, `light`, `moving_piston`, `piston_head`, `structure_void`, `void_air`, `water`).
- `node work/menus-live.cjs` - `PASS all container menus and station mechanics` (`menus.js`: menu and mechanics 1:1 - `blast_furnace`/`smoker` 100 ticks each, `ender_chest`, `copper_chest`, `trapped_chest`, `dispenser`, `dropper`, `hopper`, `stonecutter`, `grindstone`, `smithing_table`, `enchanting_table` with bookshelves and formula `EnchantmentHelper`, `brewing_stand` to `VanillaBrewingProvider` + drinking potions, `beacon`, `cartography_table`, `loom`, `crafter`, pistons with chain up to 12 blocks and `piston_head`, bends/raising of rails).
- `node work/nav-all-ground.cjs` - `PASS ground navigation for all mobs and skeleton sun shelter` (ground navigation `ground-nav.js` in `animals.js` for all hostile ground mobs, including `creeper`, `spider`, `vindicator`, `ravager`, and peaceful ones when following food, restructuring the route at the border of chunks, protection from attack/explosion through a wall, choosing a shadow by a skeleton during the day and exiting at night). `node work/mob-sun.cjs` and `node work/nav-aggro.cjs` are also passed.
- `node work/dimensions-live.cjs` - `PASS Overworld <-> Nether and Overworld <-> End cycles with F5 reloads` (full cycle **Overworld ↔ Nether** with frame ignition, 80-tick charge, appearance/search of exit frame and independent edits + **Overworld ↔ End** with activation `end_portal_frame` + `ender_eye` → `end_portal`, obsidian platform on `(100,48,0)` and return from Enda, with F5 reboots and shared inventory).
- `node work/mobs-social-live.cjs` - `PASS breeding, taming, and villager trading` (reproduction of animals and growth of cubs 0.5×, taming `wolf`/`cat`/`parrot`, sit/stand, teleport and protection of the owner by a wolf, trade menu with the villager `menu_villager`).
- `node work/parity-finish-live.cjs` - `PASS waterlogged, dispenser+comparator, bosses/enderman/golem, shelf+sign` (`waterlogged` spilling/taking water with a bucket, arrows and buckets in `dispenser`, reading containers in `comparator`, teleport and aggro of the enderman from sight, boss stripe and projectiles `wither`/`ender_dragon`/`ghast`/`blaze`, protection `iron_golem`, group aggro `zombified_piglin`, storage on shelves `shelfItems` and plate text `signTexts`).
- `node work/java-audit-gaps-live.cjs` - `PASS XP, totem, ender_pearl, torch/observer/TNT, slime/honey piston, sign UI` (XP/levels for ores/mobs/furnace and experience bar in HUD, `totem_of_undying`, throw and teleport `ender_pearl`, inversion of `redstone_torch`, 2-tick impulse `observer`, explosion of `tnt` from redstone, piston coupling with `slime_block`/`honey_block` and demolition of fragile blocks, editing dialog signs). `node work/all-place.cjs`, `node work/functional-live.cjs`, `node work/menus-live.cjs` also passed after editing.
- `node work/effects-enchants-live.cjs` - `PASS effects, protection, elytra, respawn_anchor, Nether/End spawn` (full effect of all potion/beacon/totem effects, `protection`/`unbreaking`/`haste`, planning for `elytra` + `firework_rocket`, `respawn_anchor` in Nether and explosion in the Overworld, natural mob spawn in Nether and End). `node work/sun-agent-arrow-tests.cjs --live` (257 checks) also passed.
- `node work/combat-transport-live.cjs` - `PASS slime/honey, mace smash, bow power, boat, minecart, fishing rod` (bounce from `slime_block` without damage, 80% reduction in fall damage on `honey_block`, Smash Attack from `mace`, player shot from `bow` with `power` enchantment and hitting a mob, riding `*_boat` on water and `minecart` on rails, fishing `fishing_rod`). `node work/java-audit-gaps-live.cjs` also passed.
- `node work/combat-items-full-live.cjs` - `PASS combat-items-full-live (all enchantments, throwables, potions, saddle/name_tag/lead, entities, book, reload)` (`enchant-combat.js`: `feather_falling`, `thorns`, `respiration`, `aqua_affinity`, `depth_strider`, `mending`, `knockback` + sprint-knockback, `fire_aspect` + fried drop, `sweeping_edge`, `looting`, `fortune`, `silk_touch`, `infinity`/`flame`/`punch` and `tipped_arrow`/`spectral_arrow`, `trident` throw/`riptide`, `snowball`, `egg` with chicken hatching, `splash_potion`/`lingering_potion`, `saddle` + riding a mob, `name_tag`, `lead`, `armor_stand`/`item_frame`/`glow_item_frame`/`painting`, `writable_book`/`written_book` and saving after reboot). `node work/combat-transport-live.cjs` and `node work/sun-agent-arrow-tests.cjs` are also passed.
- `node work/mob-render-check.cjs` - `PASS mob-render-fix-view` (the `TEXTURE12` texture unit conflict between `mobAtlas` in `animals.js` and `blockTextures2` in `terrain.js` has been resolved: chest textures have been combined into `chestAtlas` on `TEXTURE9`, `blocks2` has been moved to `TEXTURE10`, the `tex.z` range for `chestAtlas` has been expanded to `(-14.5 .. -11.5)`, rendering has been checked 8 mobs, double chest and blocks from `blocks2`, snapshot `work/mob-render-fix-view.png`). After editing, `node work/menus-live.cjs`, `node work/shulkers-live.cjs`, `node work/all-remaining-live.cjs` and `node work/combat-items-full-live.cjs` were also passed.
- `node work/sprint-ctrl-live.cjs` - `PASS sprint-ctrl-live` (`title.js`/`terrain.js`: intercepting `e.preventDefault()` in `playKey` for `Ctrl` combinations in the game, correct `Digit1–9` for `e.code`, `keyboard.lock` in fullscreen, sprinting for double `W` and saving the run after releasing `Ctrl`).
- `node work/lighting-graphics-live.cjs` - `PASS lighting-graphics-live` (shot `work/lighting-graphics-view.png`; `terrain.js`, `animals.js`, `weather.js`, `all-blocks.js`: fixed corner shading of `cornerLight` / `partialLighting` on `BlockModelLighter` / `LightCoordsUtil.smoothBlend`, liquid light `FluidRenderer`, light blocking `tinted_glass`, `emissiveRendering` for `magma_block`, extended `extraBlockLight`, `flicker` Live Flicker, `night_vision`/`conduit_power`/`darkness`/`boss` in `updateLightmap`, Thunderstorm Fade and Lightning Flash, Lava Mists/`powder_snow`/`blindness`/`darkness`/End Attributes, and `Lighting.java` + Red Flash `hurtTicks` + Flash creeper + glowing eyes `*_eyes` on mobs). `mob-render-check.cjs`, `combat-items-full-live.cjs` and `sun-agent-arrow-tests.cjs` (257 tests) also passed.
- `node work/grass-edges-check.cjs` - `PASS grass-edges-check` (snapshot of `work/grass-edges-view.png`; `terrain.js`, `all-blocks.js`: implemented `solidifyRGBA` (`TextureUtil.solidify`) and `buildCutoutMips` (`MipmapGenerator.generateMipLevels` with preservation of the `alphaCoverage` alpha coverage) for all cutout textures, which removed the black contour stripes along the edges of grass/flowers/seedlings; also `isNativeDoublePlant` and transparent/partial blocks through `isTransparentBlock` are excluded from the opaque material of `2` in `lightField`, so that `tall_grass` and double/ornamental plants transmit and receive light correctly). After editing, `plants-live.cjs`, `double-campfire-live.cjs`, `decor-live.cjs` and `lighting-graphics-live.cjs` were also passed.
- `node work/all-place.cjs` — `908 0 []`; `shapes-live.cjs`, `signals-live.cjs`, `beds-live.cjs`, `tool-actions-live.cjs`, `mechanics-live.cjs`, `pillars-live.cjs`.
- After `python -B work/live-door.py` and `python -B work/placement-routes.py` to `work/placement-routes.csv`: `616 states`, `38 plant`, `244 extras`.

**Limitations and continuation point.** Lightning rods do not attract lightning; anvils do not open the repair interface; seedlings and mushrooms do not grow into trees/giant mushrooms; dry bushes/grass do not fall out from scissors. In `work/placement-routes.csv`, of the 244 remaining `extras`, the following large groups are banners (`BannerBlock`, 16), tablets (`StandingSignBlock`, `CeilingHangingSignBlock`, 13 each), shelves (`ShelfBlock`, 13), heads (`SkullBlock`, 5), double plants (`TallFlowerBlock` + `DoublePlantBlock`, 7) and fires (`CampfireBlock`, 2).

### 12/18/2026 - items, food
Reconciliation with archive 26.4 (Items, Foods, Consumables). The resources.py directory reads 1686 JSON items, which does not confirm the implementation of their behavior. The nutrition table now has 39 entries. Added both Golden Apples, Damage Absorption, Honey, Spider Eye, Poison Potato, Pufferfish and Suspicious Stew base food.
Node work/food26.mjs was completed using isolated Terrain methods with a table from the archive. Checked 32 ticks of enchanted apple, restoring the remainder of absorption and poison II, 40 ticks of honey, removing poison and returning the bottle. node --check for terrain.js and title.js passed. Edge and Java client did not start. HUD, sound and input integration have not been tested. What remains are the stew effects, chorus fruit, precise effects stacking, and other groups of items.

### 12/18/2026 - Java 26.4 items, continued

Verification with sources and resources 26.4. For the table of map colors, block properties and transport models, local export of registries and Java models was used (work/export-item-block.py). The Java client for game comparison did not start. There are 1686 air IDs in the archive. 1685 without air are available in the search. The number of identifiers does not measure the completeness of the mechanics.

- Node, work/food26.mjs and work/item26.mjs passed. Tested food (table of 40 entries), buckets with mobs, equipment, throwing items, fishing rod controls, nested bags and spear attack.
- Isolated Edge passed through --test, work/item26-live.cjs. Caused to render all 1685 IDs without pixel-by-pixel comparison. Tested: chorus fruit, horn, ominous bottle, cod in a bucket, wolf armor, spears, pouches, experience, wind charge, debugging wand, compasses, crystal installation, breath collection, brewing throwing and settling potions (48 potion definitions, 292 recipes), keys, glowing inscriptions, vase, boat with chest, special minecarts, pillow, set water and map. Tested recovery of a number of states after a reboot. Also passed work/combat-transport-live.cjs and work/decor-live.cjs.
- Partial correspondence remains in the physics of vehicles and thrown items, maps, dragon rebirth, potion effects, display of mob equipment and the behavior of properties modified by the wand. The command minecart saves the command line. Command execution has not been verified. There is no complete comparison of graphics, sound, all recipes and use cases.

### 12/18/2026 - creative equipment, books and fireworks

work/export-creative.py and work/CreativeStacks.java export components from CreativeModeTabs to creative-stacks.json. Variants of horns and pictures are added from archive tags when assembling resources. When you migrate variants, the components are preserved. Q drops one item, Ctrl+Q drops the entire stack in the world and from the main inventory slots. The anvil considers compatibility, cut-off level, previous works and the cost of the book. For elytra, the acceleration duration and direction are taken from FireworkRocketEntity.

Repeatedly went through Node work/food26.mjs, work/item26.mjs and isolated Edge work/menus-live.cjs, work/item26-live.cjs. The latter checked the presence of 48 regular potions, 8 horns and 128 books in the search, the name of the speed potion, throwing one unit and a stack through dropSlot, the result of combining Sharpness II with Sharpness II for 3 levels and the prohibition of combination with Heavenly Punishment, rocket consumption III, duration range and acceleration of the first tick. No physical keystrokes were used. The menu check preceded the latest changes to output slot protection and acceleration. There is no complete test of level decommissioning, all enchantment effects, star explosions and the appearance of options. This is a comparison with the sources without launching the Java game client.

### 12/18/2026 - ranged combat, fireworks, enchantments and potions

Reconciliation with sources and resources 26.4 in the provided archive. No comparison was made with the running Java client.

- Rockets read the old flight and stars fields and fireworks components. Crafting shapes flight duration and explosions. Launch from a block, with elytra and from a crossbow, damage and checking cover, shapes, colors, trail and flickering of sparks are included. The colors and outlines come from FireworkExplosion and FireworkParticles.
- Fixed releasing RMB. For a bow and crossbow, the supply of arrows in the backpack, consumption, selection and wear are taken into account. A loaded crossbow stores ammunition. Quick Charge, Multishot and Piercing included. A thrown trident retains wear and tear and components, base damage is 8. Added return with Loyalty, check conditions of Tyagun, partial support of Thunderer. Mob vulnerabilities for the three enchantments are read from the entity_type tags.
- Repair distributes the remaining experience between damaged items. The sharpener preserves finishing and curses, removes normal enchantments, recalculates the cost of previous jobs, and issues experience orbs. The non-removability of armor and the disappearance of objects upon death are taken into account. Death drops include gear and off-hand.
- The extent of the throwing potion's effects depends on the distance. For the cloud, a delay of 10 ticks, a re-exposure after 20 ticks, a reduction in radius and a quarter of the duration are applied. Added immunity tags, inversion of healing and damage, counting effects on mobs, changing movement, periodic healing, poison and desiccation.

Node checks took place in work/food26.mjs, work/item26.mjs, work/fireworks26.mjs and work/potion26.mjs. The last two tests test calculations on test objects in isolation. In isolated Edge, work/menus-live.cjs, work/effects-enchants-live.cjs and work/item26-live.cjs were passed through --test. The legacy elytr test initially crashed due to a speed check before the first tick. Effects-enchants-live checks for missile attachment and the same speed threshold after a tick. The last run of item26-live after the potion changes tested including crafting and launching a rocket, particles, a sharpener, Repairing, charging a crossbow, consuming arrows and rockets, releasing a button with a synthetic event, returning a trident and banning a dry Tyagun.

Verification restrictions. There is no pixel-by-pixel comparison of particles and weapons, a full check of sounds, collision shapes, penetration of multiple targets, thunderous transformations of mobs, death with curses, all effects and their combinations. Visualization of potion clouds and flight physics are still incomplete. Data on the number of search items does not support full compliance with Java.

### 12/18/2026 - crystals, eye of Ender, fishing and equipment

Comparison with the provided 26.4 sources and the local WorldFull generator. The full-fledged Java game client did not launch. Changes to the existing WebGL 2 client, tests in individual worlds with temporary profiles.

- end-fight.js and crystals.js. In the native world with seed 123, the top of the central island is at Y=58, on the first tower the bedrock is Y=88 and the fire is Y=89. The generator did not send the essence of the crystals. Added the initial arena when loading the center, crystals, healing, first and second rewards, egg, gate blocks, ritual stages with rays, reset when destroying a crystal and saving state across dimensions. Node work/end26.mjs passed, including interruption, restart, completion in 604 handler calls, 10 towers, 12000 and 500 experience. Edge work/end26-live.cjs was completed with real chunks. The test forcibly ended the first battle and called the ritual handler directly, checked the geometry of the rays and rebooted after 110 ticks. This is not going through the battle manually. The flight and death animation of the dragon, the distribution of experience over time, the destruction of towers and teleportation through the side gates are not fully reproduced.
- ender-eye.js. In Default v2, the eye accesses via /eye-v2 to findNearestMapStructure in WorldFull.java. In the absence of a goal or a change of world, there is no expense. Edge work/eye26-live.cjs passed for seed 123, search from [0,65,0] gave [1984,0,784], flight and dropout were checked. The survival branch of the eye was recorded in the test. Node work/eye26.mjs tested the second hand, eye destruction and failure with an incorrectly oriented frame. Fixed frame orientation in work/dimensions-live.cjs. After increasing the wait for page loading from 35 to 120 seconds, the test of transitions through Nether and End with reboots passed. In the old v1 generator, searching for a fortress is not provided. Dragon egg teleportation uses up to 1000 attempts in loaded columns.
- fishing.js. Casting and movement of the float, fishing line, capturing mobs and objects, open water, bite window, Bait, Sea luck, three categories of prey according to JSON 26.4, spheres of experience and wear. Edge ran work/combat-transport-live.cjs with a pond and a forced reduction in the wait for fish to approach. The consumption of strength and the selection of experience were checked. The bow test now clearly returns an arrow. Current, open water signs, visualization, enchantment probabilities and entity capture require further comparison.
- gear-effects.js. Freezing and aging of ice, speed on sand and soil of souls, acceleration when sneaking, mace enchantment, and a general scale for reducing damage with armor enchantments have been introduced. Went through Node work/gear26.mjs and Edge work/item26-live.cjs with boots on over the water source. Node work/food26.mjs and work/item26.mjs passed. The tests did not reproduce all collisions and adjacent ice updates, knockback, and air burst interactions with blocks.

### 12/18/2026 - armor stands, frames, paintings and item catalog

- Added `placed-entities.js`: beam entity selection, placement and removal, stance durability (two hits per five ticks in Survival), stance drop when losing support; old saves with string IDs are read. The condition of the item being worn or inserted includes wear and components. The middle button selects a matching item from the inventory in Survival, and in Creative, if necessary, takes a copy.
- Regular and luminous frames use 26.4 models for walls, floors and ceilings. The frame outputs 0 without an object and 1–8 by rotation through the conductive block to the comparator; the blow first removes the contents. The map displays the saved pixels and is rotated by 90°, other objects - by 45°. The paintings use sizes and textures from 26.4: 51 variants in the register, 47 in the usual random sample; The largest suitable area is selected on the wall; if support is lost, the picture falls. The geometry of regular armor and elytra has been unloaded from 26.4 models. The pumpkin head and armor designs are visible, including a dark palette for the matching material; the stand presses the stone slab. Support and conductors - according to the states of 26.4, collision search - according to the shapes of the port blocks.
- Isolated Edge via `launch.py --test`: `node work/placed-entities-live.cjs` (1164 vertices; staging, falling, slab, rotation, signal, map, armor and ornament, elytra and pumpkin, reload and return full stacks; no WebGL errors); `node work/combat-items-full-live.cjs` and `node work/redstone-live.cjs` passed. The work did not open custom worlds and the main local port.
- `node work/registry26-live.cjs` compared actual registry and creative search in the browser with `BuiltInRegistries.ITEM` from Java 26.4 without running the Java game client. Both have exactly 1685 non-empty IDs, 0 gaps, 0 extra and 0 identical duplicates; 11 ID has several different options. This is catalog coverage, not confirmation of mechanics or full port.

Boundaries: no frame-by-frame comparison with live Java client; rare center/frame states on commands, skulls and custom head items, enchantment visual shine, map markings, and horizontal stance physics have not yet been fully tested.

Repeated check of the previous stage: `node work/records26-live.cjs` passed, Edge found 23 entries in resources and decoded `Cat` via OfflineAudioContext (185.34 sec) without audio output.

### 12/18/2026 - potions, dispenser and saving dimensions

- The distributor reads the `thrown_potion` and `default_projectile` configurations from Java 26.4. It launches explosive and mist potions, arrows, snowballs, eggs, experience bottles and ice balls instead of replacing a discarded item. In tested flights, a potion thrown by hand is launched at a speed of 0.5, from a dispenser - at 1.375; the explosive version works when hit without a cloud, the foggy version creates a cloud with a pause of 10 ticks and a quarter of the default duration. A normal ejection separates the stack, preserving components and wear; an empty dispenser does not create a "free" arrow.
- A simple bottle of water turns ordinary, rocky and rooty soil into dirt by tag `convertible_to_mud`. The option with the added effect does not transform the ground. The hand cannot process the bottom edge and consumes the bottle in Survival; the distributor leaves a glass bottle.
- The distributor and ejector are triggered on the fourth tick after the increasing signal, including after a short pulse. The remainder of the wait remains. Between the Overworld, the Nether and the End, stands, frames, pictures, the contents of shelves and the state of water inside blocks are no longer copied: they are returned from saving their dimension, the player's inventory is transferred as before.
- Tested `node work/potion26.mjs`, `node work/dispenser-pot26-live.cjs`, `node work/menus-live.cjs`, `node work/combat-items-full-live.cjs`, `node work/functional-live.cjs`, `node work/parity-finish-live.cjs`. `node work/dimensions-live.cjs` went through both real cycles with a reboot: Overworld ↔ Nether, Overworld ↔ End. Browser tests ran on a separate port and in separate worlds.

Boundaries: no frame-by-frame comparison with live Java client; individual subject reactions to the dispenser, the behavior of liquids in potions and the quasi-connectivity of redstone are not covered by these checks.

- The ejector places exactly one item into an available slot of an adjacent container and does not eject it into the world when there are no suitable slots. Identical IDs with different components are not combined; The fuel supply side of the stove is taken into account. When replacing a block, the new container does not inherit the slots of the old one, the old items drop out. The dispenser places a name post in the direction of the block. Checks in the hidden Edge: `work/dispenser-pot26-live.cjs`, `work/placed-entities-live.cjs`, `work/menus-live.cjs`, `work/redstone-live.cjs`. Entity containers, unopened natural chest loot, and all special reactions of individual items have not been tested.

### 12/18/2026 - sky and flashes of End

- The original `end_sky.png` and `end_flash.png` from the Java 26.4 archive were used. Six faces, tiling and sky color are preserved; the flash is added only in its direction, increases the illumination of the End and turns on `weather.end_flash` after 30 ticks. The phase is calculated from the saved time, the flash settings disable the change in overall brightness, as in Java. For sound, a stereo panorama is used in the direction at the time of launch.
- `node work/end-flash26.cjs` checked 3601 ticks for angles, brightness and interpolation with a class from the Java 26.4 client without opening the game. `node work/dimensions-live.cjs` confirmed the sky rendering, flash directionality, light effect and original audio decoding in Edge, as well as both portal loops with F5. `node work/lighting-graphics-live.cjs` passed without any WebGL errors. Frame-by-frame reconciliation of the entire scene with running Java was not performed.

### 12/18/2026 - hoppers, minecarts and item data

- The hopper first gives out one item, then takes one from the container on top. After a successful transfer, 8 ticks wait. The redstone signal blocks it; the furnace takes into account the sides and tags for removing the bucket, the potion maker takes into account ingredient, bottle and fuel slots. The ejector and hopper car use the same capacity check. Data and wear do not mix; the remainder on the ground is retained by partial selection.
- In the isolated Edge, `node work/hopper26-live.cjs`, `node work/menus-live.cjs`, `node work/records26-live.cjs`, `node work/dispenser-pot26-live.cjs` passed. Checked blocking, 8 ticks, extraction from the furnace, name stacks, turning the minecart on and off with the activator rail, the transition of the record from the empty player to the lower hopper after the track. All geometric selection cases and complex chains of hoppers have not yet been tested; Unopened loot from natural chests is protected from being overwritten, but is not automatically unloaded.

### 12/18/2026 - tags and names of mobs

- An empty tag does not rename the mob and is not consumed. The tag with `custom_name` works in both hands, does not let the named mob through the normal distance disappear and saves the name at F5. The inscription is visible above the mob at gunpoint and hidden behind the wall. The stand can also be renamed; as in Java, a separate visibility flag is needed to permanently label a rack.
- `Dinnerbone`/`Grumm` turn the models over, `jeb_` only changes the color of the fur, the adult `Toast` gets the original texture. The Edge passed the `node work/name-tags26-live.cjs` and `node work/placed-entities-live.cjs`. The Toast baby model, Johnny's behavior, and the full styling of text components are not carried over here.

### 12/18/2026 – leashes

- The animal clings to the player, the rope is pulled tight and breaks after 12 blocks, leaving the object behind. Already attached leashes are transferred to the fence assembly and back without re-use. The rope and knot are drawn separately; The node's position is saved with the mob. Broken fence removes tied leashes.
- In the isolated Edge, `node work/leads26-live.cjs`, `node work/name-tags26-live.cjs`, `node work/mobs-social-live.cjs` passed. In `leads26-live`, two leads on one node were tested, the result was a break, a response after F5 and no WebGL errors. Not all view limitations, boats, four-point anchors, and the behavior of a linked group when transitioning between dimensions are covered.

### 12/18/2026 — autocrafter and furnace minecart

- The autocrafter starts 4 ticks after the signal, takes into account the disabled slots and reports their status to the comparator. The result and remaining ingredients go into a suitable container at the front; the excess falls out. In `node work/crafter26-live.cjs`, short impulse, F5 in the open menu, cake and bucket return are tested. When saving, the contents of the permanent menu are not written a second time to the player's inventory; Result previews are also not saved as items.
- The stove car reads the fuel tag from Java 26.4 and continues to consume the actual added fuel off the rails. Remembers the direction of thrust regardless of speed; shows the original burning model and smoke. `node work/furnace-minecart26-live.cjs` checks 3600 ticks, fuel limit, heat and F5; `node work/combat-transport-live.cjs` passed. The full physics of the new minecarts on all types of rails and in water has not yet been transferred.

### 12/18/2026 - anvil: name and repair with material

- The original name line appears in the menu. The name can be set or cleared; renaming an entire stack costs one level plus the existing penalty, without increasing that penalty. The usual path from an empty tag through an anvil to a named mob has been tested. There is no transfer of the preview result to the inventory when saving; inventory is checked before the entire stack is transferred.
- Tools and armor accept tagged materials from Java 26.4. One resource restores up to a quarter of maximum strength. Only necessary resources are spent; the spell remains. In isolated Edge, `node work/anvil-rename26-live.cjs` checked two tags in one operation, clearing the name, cost and repairing an iron pickaxe with enchantments with two ingots while saving the third. `node work/effects-enchants-live.cjs` and `node work/name-tags26-live.cjs` also passed. This does not include all special enchantment combining rules and custom repair components.

### 12/18/2026 - transitions of objects, mobs and unoccupied minecarts

- Individual entities can open an exit in the Nether and pass into another dimension without the player. If the exit selection or saving fails, the original entity remains in place. The transition preserves the re-entry delay and writes the entity only in the target dimension.
- In `node work/dimensions-live.cjs`, a dropped named book with contents, a named wolf with armor, a saddled pig, and minecarts with a chest and a stove passed through Nether and End and back. Checked F5 after the transition, item count, health and equipment condition, fuel and lack of a second copy. Boats, occupied minecarts, passengers, and linked group transfers are not yet supported.

### 12/18/2026 — vehicle placement

- The boat is placed at the point of impact of the beam if the entire hull is placed between the blocks and entities. The empty boat settles to the surface of the water; Currents and landing on all block shapes do not yet coincide completely. The minecart is placed on a rail with a separate height for the inclined rail. The player does not get into the vehicle during installation.
- The dispenser places boats and rafts on the water in front of him or under an empty adjacent square, and places minecarts on the rails in front of him or on a block below. In the wrong place and in a regular ejector, an item with its data falls out. `node work/dispenser-vehicles26-live.cjs`, `node work/combat-transport-live.cjs` and `node work/furnace-minecart26-live.cjs` passed in an isolated Edge; game worlds were not used.

### 12/18/2026 - completion of the battle with the dragon

- Deathblow no longer immediately opens the exit. In flight, the dragon first heads towards the pedestal, followed by a 200-tick death sequence. After it, the exit and the next gate open; the egg appears only after the first victory. Experience is given in portions: 12,000 for the first victory, 500 for the second one. The state of death and the experience already gained are preserved.
- Passed `node work/dragon-respawn-worker-death.test.mjs`, `node work/end26.mjs`, `node work/end26-live.cjs` and `node work/dragon-respawn-worker-live.cjs --on-disk`: save during countdown, return to battle after ritual with crystals, failed and repeated rituals. Full models of combat phases, encounters and visual effects are not verified.

### 12/18/2026 - visible equipment of mobs

- Added rendering of equipped armor and items in hands for 14 adult humanoids, including zombies, cadavers, skeletons and piglins. The armor layer takes into account the leather armor's coloring and finish, and the weapon moves with the brush. The skeleton retains the same animation for drawing the bow. Some species receive a starting weapon upon creation.
- `node work/mob-equipment-worker-live.cjs --live-integrated` confirmed wither skeleton, piglin and brutal piglin visible weapons, helmet model and trim before and after F5 in the same code running the dragon. This is a rendering and part of the starting equipment, it does not carry over all the rules of combat, drops, enchantments and item selection.

### 12/18/2026 — detector rails

- The rail reacts to the intersection of the minecart dimensions with the internal area of the block. The player and the boat do not include it. Switching on gives 15 normal signals, including through the block support; recheck occurs after 20 ticks. The comparator separately reads the filling of the minecart with a chest or hopper.
- `node work/detector-rail26-live.cjs` in an isolated Edge checked the area boundary, switching off at the 20th tick, wire and support, outputs 0/1/9/15 and saving the remainder of the timer after F5. Command carts do not follow commands; their comparator output remains 0.

### 12/18/2026 - baby humanoid models

- Added separate models of seven types of cubs with original proportions, textures, armor and object displacements in both hands. The armor trim on the cubs is not drawn as in the original Java 26.4 layer. The layer of adult equipment remains the same.
- `node work/mob-equipment-young-worker-live.cjs --live-integrated` confirmed 7 models, helmet, boots, main and second hand before and after F5. In the same assembly I passed `node work/mob-equipment-worker-live.cjs --live-integrated` again. The full animation of the cubs' attacks is not tested by these tests.

### 12/18/2026 — power supply of powered rails and activators

- Power is transmitted along connected rails of the same type up to eight blocks from the direct signal rail. Ascents and descents are taken into account. When the last source disappears or a section is broken, the power is recalculated without focusing on previous states. Adjacent electric and activator rails do not transfer power to each other.
- `node work/linked-rails26-live.cjs` in Isolated Edge confirmed the limit, power on both sides, break and restore, slopes, water conservation when changing shape and shutdown after F5. `node work/detector-rail26-live.cjs` passed again. This is the condition of the rails, not a complete transfer of minecart traffic.

### 12/18/2026 - End crystals

- The crystals on the pillars show a standard base, while those placed by hand do not have a stand. The original dimensions of the three nested parts, rotation and UV are used. Old saves differ in the type of pillar. The crystal in the End restores fire only in the empty cell at its feet; Soul fire appears on the sand or soil of souls.
- `node work/dragon-respawn-worker-crystal.test.mjs` and `node work/dragon-respawn-worker-crystal-live.cjs --on-disk` confirmed geometry, texture, hand placement, fire, saving and rendering in Edge. After connecting, `node work/end26.mjs` and `node work/dragon-respawn-worker-live.cjs --on-disk` also went through again: death, experience, canceling and repeating the ritual, the second dragon.

### 12/18/2026 - age of an regular zombie

- When a regular zombie spawns once at night and uses its egg on a block, the initial chance of a small zombie is about 5%. Its dimensions are 0.49 × 0.98, eye height 0.775; speed is 50% higher than an adult. Unlike baby animals, such a zombie does not grow up on a timer.
- `node work/mob-age-worker-live.cjs --live-integrated` confirmed the random selection boundary, using the egg on the block with both hands, dimensions, speed multiplier and F5. In the same build, Edge tests of child and adult rendering were again carried out. Groups, riders, other types and clicking an egg directly on a mob do not apply to this check.

### 12/18/2026 - sounds of the ritual and the gates of End

- The roar sounds at the moments provided for in the original ritual, and not additionally at the very appearance of the dragon. When creating a gate, the original sound plays. The 64-block event delivery limit, camera attenuation, stereo position, source pitch spread, and volume settings are taken into account.
- Tested `node work/dragon-respawn-worker-sound.test.mjs`, `node work/dragon-respawn-worker-sound-assets.cjs --on-disk` and `node work/dragon-respawn-worker-sound-live.cjs --on-disk`. Edge decoded two original OGGs with audio output disabled. The previous tests of death, preservation and repeat ritual also passed. This edit does not transfer event particles.

### 12/18/2026 - egg directly on zombies

- If you press a regular zombie spawn egg on a living zombie, adult or small, a small zombie will appear next to it, without a 5% roll. Both hands are supported, one egg is consumed in survival, and the name and custom data of the stack are transferred to the new mob. An incompatible egg does not trigger this rule.
- `node work/mob-age-direct-worker-live.cjs --live-integrated` confirmed four offspring of size 0.49x0.98, preservation of their data and sizes after F5. The separate rule for using an egg on a block passed `node work/mob-age-worker-live.cjs --live-integrated` again. Other types and all possible components of entities are not yet covered.

### 12/18/2026 - braking and acceleration of minecarts

- For a free car on an energy rail without a signal, the speed below 0.03 is reset, and the higher speed is halved before moving. The applied signal adds 0.06 speed after movement and friction. A stationary minecart starts moving with an impulse of 0.02 only if it can push off from a conductive block at the end of a flat rail. The movement limit on a dry rail is 0.4 per tick along each horizontal axis.
- `node work/minecart-brakes26-live.cjs` confirmed braking, both directions of launch, acceleration and travel limit in isolated Edge. `node work/furnace-minecart26-live.cjs` and `node work/dimensions-live.cjs` replayed: furnace operation, player circles, dropped items, mobs and unoccupied carts through Nether and End with F5, sky and End flash. Full physics of bends, slopes, collisions and driving are not included in this edit.

### 12/18/2026 - particles of the dragon's death

- At the end of death, from the 180th to the 200th tick, 21 sources of explosive sprites appear. Each uses the original texture frames, scale, lifetime, and fog of the scene when rendering; the effect is visible even with a minimum number of particles. Particles do not change blocks, damage, experience or rewards.
- `node work/dragon-respawn-worker-particles.test.mjs` and `node work/dragon-respawn-worker-particles-live.cjs --on-disk` have confirmed 1008 sprites and actual texture rendering in Edge. After changing the atlas, `node work/lighting-graphics-live.cjs` passed again without WebGL errors and `node work/dragon-respawn-worker-live.cjs --on-disk` with the ritual. Ritual particles and rays are not included in the new implementation.

### 12/18/2026 - slopes and turns of minecarts

- An unoccupied minecart follows the line between the rail shape exits. At a turn, the direction changes in both directions, on a slope the height changes and downward movement due to gravity is added. Joints with adjacent level rails have been checked in both directions. Once loaded, the position and movement are saved.
- Edge passed `node work/minecart-geometry26-live.cjs`, `node work/minecart-brakes26-live.cjs`, `node work/furnace-minecart26-live.cjs` and `node work/dimensions-live.cjs`. Circles between dimensions and F5 still work. Derailments, collisions, passenger physics, and experimental minecart mode are not covered.

### 12/18/2026 - groups of regular zombies

- When choosing a regular zombie as a ground night spawner, the number of attempts is taken from the current biome. The first zombie accepted determines the age of the entire group; rejected items do not waste an age determination attempt. Free space, distance, lighting and existing browser limit of 70 are checked; A group can include no more than four mobs.
- `node work/mob-age-natural-pack-worker-live.cjs --live-integrated` confirmed 4 attempts on the plain and 2 in the scene with the recording of `sulfur_caves`, failures due to light and busyness, limit and F5 of two small and two adults. Both egg scenarios passed again. `python -B work/mob-age-group-worker-oracle.py` checked the age threshold against the original Java 26.4 JAR without opening the game. This is not a complete spawner of caves, raids, sieges and other types.

### 12/18/2026 - rays of the dragon's death

- During death, growing rays with transparent edges appear. Their direction follows the original Java calculation; the body and opaque blocks still block the rays. Once death is complete, the rays disappear.
- `node work/dragon-respawn-worker-rays.test.mjs` compared 13,500 coordinates in 16 scenes with the original math. `node work/dragon-respawn-worker-rays-live.cjs --on-disk` confirmed real pixels, block overlap and fading. Re-passed `node work/dragon-respawn-worker-particles-live.cjs --on-disk` and `node work/dragon-respawn-worker-live.cjs --on-disk`. Uses WebGL incremental blending, not all internal Java transparency passes.

### 12/18/2026 - daytime spawn below the surface

- During the day, the limited list of hostile mobs in the Overworld now checks for one locked point below the surface in an already loaded column. The light from the sky, the light from the blocks, the darkness during a thunderstorm, the permissible floor and the free space are taken into account. Night selection and group spawning of regular zombies work separately.
- `node work/mob-light-worker-live.cjs --live-integrated` confirmed the absence of mobs in the light, appearance in a dark closed chamber, blocking by real light from the rod (13) and open sky (14) and F5. `node work/mob-age-natural-pack-worker-live.cjs --live-integrated` re-confirmed night groups and the lack of group throw in a separate day thread. This is not a complete cave spawner or a carryover of all species.

### 12/18/2026 - dissolution of the dragon's body

- During death, the original mask gradually reveals transparent areas of the body, through which the real geometry of the scene is visible. The eyes are drawn separately, do not disappear with the mask and are still hidden behind obstacles. The mask is not used during flight.
- `node work/dragon-respawn-worker-dissolve.test.mjs` checked the thresholds from the original calculation, and `node work/dragon-respawn-worker-dissolve-live.cjs --on-disk` confirmed the openings, depth and eyes in the Edge. `node work/dragon-respawn-worker-rays-live.cjs --on-disk` compared the same pose with and without rays, without changing the mask. Particle and full ritual tests were done again with F5.

### 12/18/2026 - distant disappearance of zombies from an egg

- A normal zombie spawned by an egg on a block is now subject to the already existing long vanish rule: beyond 128 blocks it is removed unless named and marked permanently. Simply having armor does not preserve it in itself. Other species, descendants from clicking an egg on a mob, and previous natural groups are not changed.
- `node work/mob-despawn-worker-live.cjs --live-integrated` confirmed the 128/128.25 cutoff, exceptions for named and apparently persistent zombies, and the immutability of normal natural extinction. Constancy in this test was specified directly; Equipment selection and soft disappear timer are not included in the stage.

### 12/18/2026 - flashes during the restoration of the End towers

- When each of the ten towers of the ritual is restored, a separate large flash appears at its top. At close range, each source fires six sprites over eight ticks; at a distance of 64 blocks and further the effect is not delivered. Setting the minimum flare particles does not hide. Tower construction, damage and sound are unchanged.
- `node work/dragon-respawn-worker-ritualfx.test.mjs --on-disk` confirmed 10 sources and 480 sprites, `node work/dragon-respawn-worker-ritualfx-live.cjs --on-disk` checked the real installation of crystals, the center of the flash, its rendering and the restoration of the tower beyond the visibility of the effect. `node work/end26.mjs` went through the undo, redo and ritual duration again. The final four crystals do not apply to this check.

### 12/18/2026 - four final crystals of the ritual

- At the end of the ritual, each of the four crystals has one initial short flash, without adding a tower multiparticle source. The distance check is performed for each crystal separately. The effect does not change blocks, damage or sound.
- `node work/dragon-respawn-worker-finalcrystals.test.mjs --on-disk` and `node work/dragon-respawn-worker-finalcrystals-live.cjs --on-disk` confirmed four sprites at tick 604, real locations and pixels, and a transition to three visible sprites when only one crystal reaches the 64 block boundary. The old `node work/end26.mjs` has passed again.

### 12/18/2026 - picking up a sword for an regular zombie

- A normal zombie with pickup permission already set can pick up a lying standard sword in an empty main hand after a pickup delay. The item data is saved, and such a zombie becomes permanent. The rules for issuing this permit upon appearance, replacing an already equipped item, and other slots do not change.
- In `node work/mob-pickup-worker-live.cjs --live-integrated`, the sword was thrown with the Q button: it disappeared from the ground, was drawn in the hand, and was saved after F5. The zombie did not disappear beyond 128 blocks. The resolution itself was explicitly set in the test; regular natural spawns have not yet received a new pickup chance.

### 12/18/2026 - color and purpose of ritual rays

- The color of the ritual beam gradually changes from a black narrow end at the target to a white wide end at the crystal. The color is continuous across the repetitions of texture. The target ring is two blocks above the center of the target block, as in the original renderer. The saved target coordinates and treatment beam do not change.
- `node work/dragon-respawn-worker-beamtarget.test.mjs --on-disk` checked the pose and sway with Java; `node work/dragon-respawn-worker-beamtarget-live.cjs --on-disk` checked the first, redirected and restored rings and their pixels. After the displacement, `node work/dragon-respawn-worker-ritualbeam.test.mjs --on-disk` and `node work/dragon-respawn-worker-ritualbeam-live.cjs --on-disk` were passed again: the gradient at the old and new seams remains continuous.

### 12/18/2026 - wings of a living dragon

- In a living dragon, the main parts of the wings and tips are bent. The cycle takes into account speed, vertical movement and landing phase. The frequency is taken from the actual browser dragon offsets; its AI and other bones are not replaced.
- `node work/dragon-respawn-worker-livepose.test.mjs` checked 4,608 coordinates in eight cases against the original Java model. `node work/dragon-respawn-worker-livepose-live.cjs --on-disk` confirmed the movements in the Edge and the UVs and the rest of the mesh unchanged. Repeated `node work/dragon-respawn-worker-dissolve-live.cjs --on-disk` and `node work/dragon-respawn-worker-live.cjs --on-disk` with ritual and F5.

### 12/18/2026 — history of Flat chunks and permission to pick up loot

- New or already tracked flat Overworld worlds maintain simulation time for chunks closer than 128 horizontal blocks from the center of the chunk. Game ticks are counted, not frames or pause time. Old saves without history and other dimensions do not receive the fictional zero time. The draw radius is not used as a simulation radius; the full Java chunk loading mechanism and normal relief are not carried over here.
- An regular zombie, upon suitable appearance, receives permission to select a sword according to the original Java calculation only with a known history. Loading and moving between dimensions does not transfer it. With its own source of randomness, the browser does not promise to replicate Java's stream of random numbers by seed.
- `node work/mob-inhabited-worker-unit.cjs` checked the recording format and limit; `python -B work/mob-pickup-spawn-worker-oracle.py` verified 1,400 calculations against the original JAR. `node work/mob-inhabited-worker-live.cjs --live-paired` confirmed the live account, the real egg on Hard, the constant obscurity of the old world and the stop of the story in Nether with F5 and subsequent continuation in the Overworld. Old age tests were re-taken without a provider. The old cadaver hunger test also passed; it uses the available chunk time without changing the formula.

### 12/18/2026 - jaw of a living dragon

- The jaw moves around its hinge on the same cycle as the wings. Its rotation is applied after taking into account the existing position of the head; a separate timer and other head animation have not been added. If you die, the live animation turns off.
- `node work/dragon-respawn-worker-headpose.test.mjs` verified 576 coordinates against the original Java model, and `node work/dragon-respawn-worker-headpose-live.cjs --on-disk` verified apparent motion and interpolation in Edge. `node work/dragon-respawn-worker-livepose-live.cjs --on-disk` again checked both wings, the rest of the rest of the parts and stable texture coordinates.

### 12/18/2026 – drop of a raised zombie sword

- If an regular zombie actually picked up a sword from the ground, upon death it returns this particular item with the same data and wear. The selection sign is saved at F5 and processed once. Curse of Loss and Loot Drop Ban will cancel returns. Normal equipment does not count as lifted.
- `node work/mob-pickup-drop-worker-live.cjs --live-integrated` confirmed a real Q throw and rebound, drop after player, golem and death in the sun, F5 and no doubles. `node work/mob-pickup-worker-live.cjs --live-integrated` re-checked the selection itself and consistency. This is not a carryover of all gear drop rules.

### 12/18/2026 - tail of a living dragon

- The twelve tail segments lag behind the turn and climb of the brief flight history; visible motion is interpolated between ticks. This story is temporary and does not change the dragon AI or world save order.
- `node work/dragon-respawn-worker-tailpose.test.mjs` mapped 10368 coordinates to the Java original. `node work/dragon-respawn-worker-tailpose-live.cjs --on-disk` confirmed 864 moving tail vertices in Edge during real turn. Browser checks of the wings and jaw also passed.

### 12/18/2026 - neck and head of a living dragon

- The five neck segments and head use a history of height and rotation; the jaw moves with the head, maintaining its cycle. Landing, take-off and final flight remain the same; This stage does not change the movement of the entire body.
- `node work/dragon-respawn-worker-neckpose.test.mjs` checked 8568 coordinates against the original Java model. `node work/dragon-respawn-worker-neckpose-live.cjs --on-disk` validated 612 neck, head and jaw vertices in Edge during rotation, affine pose and interpolation.

### 12/18/2026 - zombie replaces the raised sword with a stronger one

- An regular zombie with a sword already picked up can pick up a sword with high standard damage. The old item is returned once with the same wear and components, and the new one receives a pick-up mark. This is a replacement, so the death drop rule and curse of loss here do not prevent the old sword from being returned. Custom modifiers and equal standard damage are not compared at this stage.
- `node work/mob-pickup-swap-worker-live.cjs --live-integrated` confirmed a real Q throw, changing from an iron sword to a diamond one, saving after F5 and no duplicates. `node work/mob-pickup-drop-worker-live.cjs --live-integrated` checked the previous drop again after death.

### 12/18/2026 - empty minecart delayed at the portal

- An unoccupied minecart receives a standard Java delay of 10 ticks when passing through a Nether or End portal. As long as it touches the portal plane, the delay resumes; outside the portal decreases once per tick. Items, mobs and the player have the same rules. A minecart with a passenger or an open chest cannot be transported separately.
- `node work/dimensions-live.cjs` tested both full routes in a separate Edge, exactly 10 real ticks outside the frame, saving timer, cargo and fuel at F5, no duplicates and the same movement of items and mobs.

### 12/18/2026 — tilt of the dragon’s body in flight altitude

- The body of a living dragon tilts forward or backward according to the difference in altitude in the flight history between the 5 and 10 tick marks. The general tilt also applies to the eyes after the bones pose; during level flight and in the death phase there is no new turn. The direction of the body and swaying along the strokes do not change at this stage.
- `node work/dragon-respawn-worker-rootpose.test.mjs` mapped 180 coordinates to the original Java renderer. `node work/dragon-respawn-worker-rootpose-live.cjs --on-disk` confirmed root rotation in Edge; the neck and tail were re-tested with a general slope, the death calculation passed the previous test.

### 12/18/2026 - enchantment of swords with equal standard damage

- With equal standard damage, a zombie prefers a sword with a large number of different vanilla enchantments, rather than with a larger amount of levels. This applies to replacing an already picked up sword; with an equal number of enchantments, the wear and name rules have not yet been carried over to this stage.
- `node work/mob-pickup-tie-worker-live.cjs --live-integrated` confirmed through Q and two F5 saves the change of the sword, even with great wear, when there are more different enchantments, and the only return of the old item. Levels of the same spell and duplicate entries do not create an advantage. The old scenario with high standard damage was replayed.

### 12/18/2026 - empty minecart derailed

- An empty minecart retains its motion after the last rail and falls instead of hanging on the edge. In movement, the shape of the blocks and the dimensions of the minecart are taken into account: the floor stops the fall, the wall dampens the speed along the collision axis. Control with the passenger and interactions between the minecarts did not change.
- `node work/minecart-offrail26-live.cjs` tested derailment, dry fall and air resistance, wall impact and recovery after F5 through real installation and customer ticks. Separate checks of geometry, rail brakes, fuel and portal transitions were repeated.

### 12/18/2026 - swaying of the body of a living dragon

- The body is slightly lowered and tilted in time with the strokes, and then the already transferred tilt from the height history is applied. The camera, physics and death pose do not change; this is the visible movement of the model and the eyes.
- `node work/dragon-respawn-worker-bodybob.test.mjs` mapped 300 coordinates to original Java. The `node work/dragon-respawn-worker-bodybob-live.cjs --on-disk` confirmed the smooth rocking motion of the Edge. Angle from height, wings, jaw, neck and tail are re-checked with general body movement.

### 12/18/2026 - three clarifications of underwater light and fog

- When exposed to a marine source underwater, light and fog share the same Java vision adaptation curve: 60% for the first 100 ticks and the remainder by the 600th. On land, the enhancement is not turned on, night vision retains priority.
- Underwater blindness limits the range to 5 blocks and gradually releases over the last 19 ticks. Dry fog, lava and loose snow work along the same branches.
- At the border of a reloaded chunk, underwater fog considers samples of the unloaded biome as flat. The fully loaded path and fog distance do not change.
- `node work/overworld-render-worker-conduit-live.cjs --disk`, `node work/overworld-render-worker-waterfog-live.cjs --disk` and `node work/overworld-render-worker-biomefog-live.cjs --disk` tested all three effects on the same Edge build. `node work/overworld-rain-regression.cjs` tested regular rain, radii 3 and 10, particles and WebGL.

### 12/18/2026 - stormy sky color and three boat modes

- A thunderstorm in the normal world darkens the sky separately from the rain; clear weather and clear rain retain the same color. `node work/overworld-render-worker-weatherfog-live.cjs --disk` compared the color of a full thunderstorm with Java and tested mixed states in Edge.
- An empty, fully submerged boat or raft moves vertically as in Java, limited to the bottom. The boat with the player on the surface receives normal buoyancy. On ice and land, landing, roll-up, reverse and impact take into account surface properties and hull width. Horizontal flow is not included in these corrections.
- `node work/boat-physics-worker-live.cjs --live-integrated`, `node work/boat-surface-worker-live.cjs --live-integrated` and `node work/boat-ice-worker-live.cjs --live-integrated` tested three areas of the overall assembly, including load, storage, landing and derailment. Native calculations and previous checks of the battle and the distributor also passed.

### 12/18/2026 - boat roll and color of fog during a thunderstorm

- In calm water, the boat with the player accelerates from the stroke and slows down after releasing W according to Java formulas. Vertical Buoyancy, Space and Shift continue to work. Turning and moving in the current does not change this stage.
- Atmospheric fog color mixes rain and thunderstorm differently according to Java 26.4 rules; the color of the sky itself, the distance and particles do not change.
- `node work/boat-paddle-worker-unit.cjs` matched 246 steps with Java, `node work/boat-paddle-worker-live.cjs --live-integrated` confirmed 82 ticks from rest through W to roll. `node work/overworld-render-worker-atmosphere-live.cjs --disk` checked the color of the horizon; buoyancy and the color of the sky during a thunderstorm were also re-tested.

### 12/18/2026 - direction of the dragon model and color of clouds in a thunderstorm

- The visible living dragon is rotated along the interpolated direction from history seven ticks ago, just like in Java. Control direction, trajectory, hitbox and death do not change. The tilt from the height, the swaying of the strokes and the poses of the parts are preserved.
- `node work/dragon-respawn-worker-bodyyaw.test.mjs` mapped 240 coordinates to the original Java renderer. `node work/dragon-respawn-worker-bodyyaw-live.cjs --on-disk` confirmed a reversal in Edge; the previous poses were also checked on the general assembly.
- Thunderstorm clouds were given Java 26.4 color without changing transparency, sun or moon. The `node work/overworld-render-worker-celestial-live.cjs --disk` confirmed these differences in the Edge.

### 12/18/2026 - wear of the sword when picking up and turning the boat

- With equal standard damage and an equal number of different enchantments, a zombie prefers a sword with less absolute wear and tear, rather than one with a higher percentage or remaining durability. In Edge, through Q and F5, a sword with 35/131 wear replaced a sword with 40/190; old item returned once. `node work/mob-pickup-wear-worker-live.cjs --live-integrated` confirmed this thread separately from the damage and enchantment comparison.
- The boat with the player in calm water turns A/D and slows down the turn after releasing. Saving holds course, but resets angular inertia. `node work/boat-steer-worker-live.cjs --live-integrated` checked the real input, 50 ticks, F5 and the previous W. This stage does not change the flow and combined input.

### 12/18/2026 - name of the sword, treatment of a zombie villager and a difficult boat turn

- With complete equality of damage, number of enchantments and wear, the zombie prefers a sword with a real custom name if the old sword has no name. A separate label for the display name of an item does not count as an advantage. `node work/mob-pickup-name-worker-live.cjs --live-integrated` confirmed the change via Q/F5; wear check repeated.
- An adult zombie villager without equipment can be cured with the Weakness effect and a regular golden apple. The timer continues after saving, and the healed villager is saved at a distance. `node work/mob-conversion-worker-live.cjs --live-integrated` confirmed actions in Edge and two F5s. Infection and trade were not included in this stage.
- In calm water, W/S together with A/D first change the boat's course, then push it along the new course. Once the A/D is released, the turn fades even if the stroke continues. `node work/boat-paddle-turn-worker-live.cjs --live-integrated` checked real input, saving and previous single keys; Node mapped 117 ticks to Java.

### 12/18/2026 - infection of villagers and boat currents

- When an regular zombie inflicts a fatal blow on an adult villager, on easy difficulty the villager dies; on normal difficulty, infection depends on the roll; on difficult difficulty it is guaranteed. Killing by a player does not cause infection. Transformation, name and lack of duplicates checked through two F5s; The player's already received treatment is also re-checked.
- A boat or raft with a player, partially submerged in a calm single-layer trench, is carried along the level of the current without entering W/A/S/D. Empty boats, waterfalls, bubble columns and other unsupported cases were not changed.
- `node work/mob-infection-complete-worker-live.cjs --live-integrated` and `node work/mob-conversion-worker-live.cjs --live-integrated` tested two sides of the transformation, and `node work/boat-current-worker-live.cjs --live-integrated` confirmed 26 ticks of trajectory and speed with F5. The mixed input of the boat passed the previous test.

### 12/18/2026 - blocking with a shield

- A blocked blow with a regular ax disables the shield for 100 ticks. The previous rise delay remains. Shields with Durability and with the indestructibility feature use the original wear rules: Durability affects the number of units written off, and an indestructible shield does not lose them.
- The direction of the block takes into account the exact boundary of the corner and the point of impact of the arrow. In the event of a frontal explosion, the shield blocks damage without removing the impulse of the explosion. A regular arrow bounces off the shield and does not reapply the effect. An incoming arrow with Pierce does not enter this stage.
- `node work/player-shield-worker-live.cjs --live-integrated` and individual `player-shield-wear-worker-live`, `player-shield-angle-worker-live`, `player-shield-blast-worker-live` and `player-shield-pierce-worker-live` confirmed these scenarios in Edge; old combat, transport and cadaver checks have been repeated.

### 12/18/2026 - crossbow charge and empty boat current

- The crossbow retains its charge immediately upon reaching the threshold, even if the button is still held down. Holding does not fire or consume a second projectile. Switching the main slot with a key or the wheel does not reset the charge of the crossbow in the second hand; changing hands and menus retain their limitations.
- The empty, partially submerged boat or raft is now carried along in a maintained open single-layer flow. Fully submerged, occupied and blocked boats use their original routes.
- `node work/player-crossbow-state-worker-live.cjs --live-integrated` and `node work/player-crossbow-cancel-worker-live.cjs --live-integrated` confirmed loading on tick 11 with Quick Reload III, F5 and retaining hand control. `node work/boat-empty-current-worker-live.cjs --live-integrated` confirmed 26 ticks of empty raft and F5 in Java; occupied and fully loaded boats are checked again.

### 12/19/2026 - cooking over a fire, dry boat fall and visual effects

- A regular campfire cooks food for 600 ticks. After stewing, progress cools; delivered pieces are visible until ready, are stored at F5 and do not mix between the Overworld, Nether and End. A finished item drops once without XP; when removed, unfinished raw materials are returned. Nine recipes are included, the game test uses raw beef. The bonfire of souls did not change.
- An empty boat in a dry place falls according to the Java formula and remains intact during a normal landing. `node work/boat-fall-worker-live.cjs --live-integrated` confirmed 36 ticks and F5; The empty boat's previous flow is re-tested.
- Night vision raises the brightness of dry fog in the normal world in Java 26.4. Speed Potion I/II changes the viewing angle from 70° to 77°/84° when the FOV effect is enabled, without changing the physics. Removing the effect returned the original value.
- `node work/campfire-cook-worker-live.cjs --live-integrated`, `node work/campfire-display-worker-live.cjs --live-integrated`, `node work/dimensions-live.cjs`, and two `overworld-render-worker-darkness*-live --disk` tests tested these scripts on the Edge build.

### 12/19/2026 - four servings over the fire and review in liquid

- Four independent portions of a regular fire have been tested: they are prepared and dropped according to their own timers and stored at F5. Normally holding RMB on a full fire no longer eats the fifth portion; deliberate Shift+RMB still allows you to eat. `node work/campfire-slots-worker-live.cjs --live-integrated` confirmed real input, food and selection; normal cooking retested.
- Water and lava narrow the camera's angular view as in Java 26.4, taking into account the FOV slider. A test with a real telescope confirmed 7° / 6.75° / 6° in water and 6° in lava with full effect. The dry bow, hand model and controls do not change. `node work/overworld-render-worker-usefov-live.cjs --disk` and the previous Speed FOV went through a general assembly.

### 12/19/2026 - underwater overlay and fire smoke

- When the eyes are underwater, the game shows the original 26.4 underwater texture and shifts it when the view is rotated. After surfacing, she disappears; The red vignette of the world border did not change. `node work/overworld-render-worker-border-live.cjs --disk` tested real water entry and ascent in Edge.
- A burning regular campfire uses 12 original frames of smoke; the hay underneath increases the duration of individual particles. When a fire is extinguished, no new smoke appears. `node work/campfire-smoke-worker-live.cjs --live-integrated` confirmed visible smoke and real change in block under fire. The previous full fire and water FOV have been retested.

### 12/19/2026 - activator rail and safe exit

- A powered activator rail drops the player from a regular minecart onto an accessible adjacent platform. In a dry passage with a low ceiling, the player crouches if a standing exit is not available. An uncharged rail does not disembark; The rocking of the minecart and the exit under water did not change.
- `node work/minecart-activator26-live.cjs`, `node work/minecart-geometry26-live.cjs` and `node work/linked-rails26-live.cjs` checked the three safe exit locations, F5 and the previous tracks of rails, slopes and turns.

### 12/19/2026 - ascending column and covered view

- The source water above the soul sand becomes a rising column after 20 ticks, and after removing the support, the column falls after five. An empty boat or raft on the open top of such a column receives a vertical impulse of 0.6 at the 60th continuous tick. The boat count is not saved at F5, the applied speed is saved. The magma, particles, and passenger movement did not change here.
- `node work/bubble-block-worker-live.cjs --live-integrated`, `node work/boat-bubble-up-worker-live.cjs --live-integrated` and `node work/dimensions-live.cjs` tested wait, eject, F5 and separate column save on Nether and End transitions.
- When buried in sand, red sand, or gravel in a dry Overworld, the original darkened texture obscures your view and disappears upon exit. `node work/overworld-render-worker-fireoverlay-live.cjs --disk` tested the real sand drop on the 19th tick; The underwater pad has been retested.

### 12/19/2026 - running of an ordinary minecart with a passenger

- Flat rails no longer block the cart when hovering: the hover outline is 2/16 high for a flat rail and 8/16 high for a lift. The real RMB selects the cart.
- In a dry section, a regular minecart with a passenger is driven by rails, and not by player movement. Automatic acceleration, braking on a disabled rail, small push W/A, roll-up, ride height and safe Shift exit have been tested. The wet course has not changed here.
- `node work/minecart-rider26-live.cjs` compared 38 ticks with 26.4 formulas via Edge and confirmed F5 upon release. Previous checks of slopes, turns, braking and activator rail were repeated.
- F5 inside a dry regular minecart now returns exactly to it: two minecarts with the same name are not confused or duplicated. The continuation of movement at the same speed, the landing site, the intended exit and the second F5 were checked. Snapping does not apply to carts in another dimension. `node work/minecart-rider26-live.cjs --mounted-save`.

### 12/19/2026 - soul fire and frame of block damage

- The Soul Bonfire uses the same four slots, cooking, and food display as a regular one. Real raw beef, progress fading, F5 and ignition checked: the model is on the 599th tick, on the 600th there is exactly one result without XP. The smoke from the soul fire here did not change.
- A burning normal bonfire deals 1 damage, and a soul bonfire deals 2 damage upon contact with a player, without setting him on fire. Extinguished block, Fire resistance or Ice drift protect; squatting itself is not. `node work/soul-campfire-worker-live.cjs --live-integrated` and `node work/soul-campfire-contact-worker-live.cjs --live-integrated` tested this in Edge.
- When mining a block, the crack texture is selected with float32 rounding, like in Java. `node work/overworld-render-worker-cracks-live.cjs --disk` confirmed the real frame 7 for planks and 9 for cobblestones without changing the destruction time.

### 12/19/2026 - block fragments and ignition with a flame arrow

- Full destruction shards use the nearest pixel of the original texture without blurring, as in Java 26.4. `node work/overworld-render-worker-blockdust-live.cjs --disk` confirmed 64 particles and zero mismatched pixels for oak planks and cobblestones; movement, loot, wear and tear, and mining times have not changed.
- The player's burning arrow ignites a normal fire when it hits their true form. A top miss, a regular arrow, a flooded fire, and an arrow extinguished by water or rain do not light. `node work/campfire-projectile-worker-live.cjs --live-integrated` tested real shot and F5; the soul fire did not change.

### 12/19/2026 - descending magma column

- Sources above magma form a downward column after 20 ticks and lose it after five ticks after the support is removed. An empty raft or boat with an open top receives a -0.7 increase in vertical speed at the 60th continuous tick and goes below the surface on the next step. The impulse is maintained at F5, the continuous countdown of the boat begins anew. Player controls, sound and particles remained unchanged.
- `node work/bubble-down-worker-live.cjs --live-integrated` tested a real raft; the previous ascending column and its push also passed. `node work/dimensions-live.cjs` tested separate storage of active magma and pending tick through Nether/End and F5.

### 12/19/2026 - passenger on a flooded rail

- On a straight, flooded rail in standing water, an ordinary minecart with a passenger is driven by a track. The 0.2 block per tick limit, Java water resistance, and previous landing location apply. Current, exit from a wet rail and landing in water are not covered by this edit.
- `node work/minecart-rider-wet26-live.cjs` tested real flooding with buckets, RMB, 24 ticks of movement on powered rails and continuation in the same cart after F5.

### 12/19/2026 - mob outline, lava fuel and player rise

- The spectral arrow shows the outline of the available model, including behind a wall, but does not draw the body itself through the blocks. `node work/overworld-render-worker-glow-live.cjs --disk` confirmed a real cow hit, matching Sobel/blur/mix steps with Java, timed fade, and no outline from a regular arrow.
- A lava bucket burns in a smelter for 10,000 ticks and leaves exactly one empty bucket. The real smelter menu tested one ingot at the 100th tick with F5, and the smokehouse and normal furnace did not change their timing. `node work/station-cooking-worker-live.cjs --live-integrated`.
- Hitting a burning redstone lamp reveals a fragment of its texture being turned on and during a four-tick decay. `node work/overworld-render-worker-hitdust-live.cjs --disk` confirmed this with real leverage and booty. The complete breakdown did not change.
- In a calm ascending column, the submerged Survival player gains +0.06 speed from each square crossed, with a cap of 0.7. `node work/boat-bubble-player-worker-live.cjs --live-integrated` confirmed 19 ticks in Java, W, F5 and unchanged regular water and open top. The player's magma movement did not change.

### 12/19/2026 - regular station ticks, minecart contact and breathing

- Funnels, crafters and brewing stands are updated again in the regular game tick, and not just in sleep. Checked empty bucket and ingot from smelter at intervals of 8, carrying named books, one crafter exit, potion ready, sleep, awakening and F5 without second tick. `node work/station-residue-worker-live.cjs --live-integrated`.
- Two empty ordinary minecarts on the same dry straight east-west track transfer momentum to each other according to Java rules, and parallel tracks do not interact. `node work/minecart-contact26-live.cjs` checked 75 ticks: catch-up, meeting, parallel move and F5. Passengers, turns and stove cars are not included in this stage.
- In an ascending column, the player receives back 4 units of air per tick if the eyes are in it before the movement. Background water, bubbles near the body, collapsed column and magma do not change. `node work/boat-bubble-air-worker-live.cjs --live-integrated` confirmed the real input and stored air after F5.

### 12/19/2026 - northern track, descent in magma and sponge

- The collision of two empty ordinary minecarts now covers the straight dry north-south track. The direction of the cart to which the push is transmitted is checked, including after saving. `node work/minecart-contact-ns26-live.cjs` confirmed 75 ticks and F5; east-west passed again.
- In a submerged magma column, the Survival player receives -0.03 speed per square crossed, down to -0.3. `node work/boat-bubble-player-down-worker-live.cjs --live-integrated` tested 27 ticks, W/F5 and unchanged normal water, rise and surface. This edit does not change the air in the magma.
- For the enchanted book in the inventory menu, the position in the original atlas 26.4 is used. `node work/overworld-render-worker-glint-live.cjs --disk` confirmed ten frames without brightness coordinate errors; the world, hands and hotbar did not change.
- At the 200th tick of drying a wet sponge, a normal furnace pours water into one empty bucket in the fuel slot, including after lava fuel. You can put one empty bucket there manually, but not as fuel via Shift. `node work/station-sponge-worker-live.cjs --live-integrated` checked the real interface, F5 and the absence of duplicates.

### 12/19/2026 - furnace minecart pull, portrait and stonecutter

- On a dry straight line, the kiln car first moves, then applies thrust and resistance, as in Java. The 0.2 limit limits movement per tick, not stored speed. `node work/minecart-engine26-live.cjs` confirmed real coal click, 34 ticks and F5; the previous fuel, smoke and burning model were retested.
- In the Survival inventory, portrait skin and regular armor use Java directional light. `node work/overworld-render-worker-invpose-live.cjs --disk` tested three angles with real putting on iron armor. Pose, world, Creative and finished armor shine did not change.
- The stonecutter does not choose the recipe himself. The player selects the LMB option, including Shift; RMB does not switch the recipe. The choice does not waste raw materials, changing the ingredient resets the choice, Esc/F5 saves the original items without a duplicate preview. `node work/station-stonecutter-worker-live.cjs --live-integrated` tested real 8 slabs of copper and 2 of stone. Scrolling long lists is currently outside of this change.

### 12/19/2026 - traction between carts, particles and air meter

- A furnace minecart on a dry east-west straight line transfers power to a conventional minecart instead of passing through it. `node work/minecart-train26-live.cjs` confirmed real coal, 56 Java ticks in both traversal orders and F5 without duplicates. The turns, water, passengers and a couple of stove minecarts did not change.
- The rising column now releases bubbles that burst near the surface. After the collapse of the columns, new ones do not appear, the old ones survive. Visual randomness is separated from the mechanics of the world. `node work/bubble-particle-worker-live.cjs --live-integrated` tested the real column and rendering in Edge.
- The air meter uses the original full, burst and empty icons of Java 26.4. `node work/overworld-render-worker-airhud-live.cjs --disk` confirmed 22 frames without discrepancies, including diving, surfacing and real potion. Air consumption and damage were not changed by this change.

### 12/19/2026 - magma bubbles and stonecutter list

- The descending column above the magma draws the original spiral particles in the same visual flow as the ascending column. `node work/bubble-down-particle-worker-live.cjs --live-integrated` confirmed birth, movement, real WebGL pixels, stopping 5 ticks after removing the support and natural disappearance of the remaining particles. The bottom-up effect was retested separately; the sound and physics did not change.
- The stonecutter works by using the wheel and dragging the original slider. `node work/station-stonecutter-scroll-worker-live.cjs --live-integrated` tested all 17 variants of deep slate, manual selection and selection of an initially hidden recipe, reset when changing material and no unnecessary results after F5. The previously tested explicit choice and regular menus are gone again.

### 12/19/2026 - landing after F5 and delivery from the forge

- An already occupied boat or raft again accepts the same player when loading the same dimension. `node work/boat-seat-save26-live.cjs` checked a real landing, two ships of the same name, maintaining speed and contents of the chest, further progress without re-landing, an obvious exit and a second F5. The other dimension does not use the old index. The seat position, communication with mobs, and boat travel through the portal did not change here.
- If the inventory is full or there is another item on the cursor, the forge does not spend inputs. `node work/station-smithing-worker-live.cjs --live-integrated` confirmed the transfer of a single item with finishing, complete preservation of its name, wear and properties, and no repeat after F5.

### 12/19/2026 - hull on the water, latest recipes and HUD

- A busy boat on calm water uses a hull width of 1.375 blocks: one block does not pass, two pass, in an oblique collision there is a path along the wall. Safe Shift lands on dry block or slab, including low pass; It does not tolerate crossing closed banks. Both scenarios have been tested in Edge.
- The open top of the ascending column shows the initial splashes and bubbles as the player passes; 7 real input ticks yielded 28 particles with a visible WebGL effect. The movement and normal water have not changed.
- Repeating the exact pair of design and forge material does not produce results; changing one of them still gives one item and saves data. Blank and confirmed results are checked after F5.
- Hearts under Regeneration and food scale shake without saturation are tested with native frames, falling, potion, running and food. The display changed, not the healing effects and not the food consumption.

### 12/19/2026 - bundle, boat placement and finishing icon

- The inventory wheel cycles through the visible bundle item, takes into account the incomplete step, and does not maintain the selection in the world. Cursor escape, Shift, numeric carry, named item retrieval, and F5 were tested.
- When manually placing a boat on the water, the eye inside the mob's box cancels the installation and saves the item. Only the beam and the edge of the box do not interfere; The usual free space check works as before.
- Finishing icons in the forge and inventory use the original palette regardless of short or full names. The quartz icon in Edge coincided with the standard even after F5; the portrait and the armor itself did not change.

### 12/19/2026 - stacks from the bundle, contours and wind charge

- Holding RMB throws out a separate record of the contents of the bag in a whole stack, not individually. Edge tested two named stacks, initial spacing, F5, and lossless rematch.
- The outline of fences and low corner walls is drawn along the edges of their shape, and the slab normally covers the lower part. Edge tested regular rays, depth clipping, and pause mode; collision and block selection did not change.
- A normal wind charge pushes an open target, but does not push through a solid stone wall. Checked one item consumed, one impulse, no damage and no duplicates after F5.

### 12/19/2026 - chorus trail, experience orbs and high wall

- After truly using chorus, a successful teleport draws 128 targeted source particles. In Edge, trajectory, visible trail, shutdown in minimum mode and on failure, clearing trail after F5 are confirmed. The teleport itself is the same.
- An experience bottle on a full floor or wall releases spheres from the edge outward. Flow, sphere values and retention after F5 are checked; overall experience and encounters with mobs are unchanged.
- The tall T-wall with three high shoulders has been restored to its original shape; the low T-wall after removing the cover and the previous low angle did not change.

### 12/19/2026 - bottle source and open gate

- The bottle in the second hand sees the source behind the flow when the main object misses the action. The current itself and the stone still prevent the bottle from being filled; normal hand and F5 save checked.
- The border of the open gate is drawn according to the original shape, including the lowered top edge between the walls. It is still passable; real opening, pass, beam selection and bottom edge screening are tested in Edge.

### 12/19/2026 - dragon egg fall

- After removing the support, the egg waits 5 ticks, falls and becomes one block again. Tested actual prop installation/removal, F5 during standby and after landing. WebGL received 198 vertices from the original model. Sand still has a delay of 2 ticks; the rules for teleporting eggs and appearing after a victory did not change.

### 12/19/2026 - milk and northern trapdoor

- The milk in the second hand can be finished by switching with the first hand through a key or wheel. Tested 32 ticks, removing effect, one empty bucket with full inventory, correct cancels and F5.
- For the northern open lower trapdoor, an outline of its vertical shape is drawn. Real click, closing, edge blocking with a plate and pause frame were tested; block selection, cross-country ability and other options did not change.

### 12/19/2026 - bread and all positions of the open trapdoor

- Changing the item in the first hand does not reset the already started food from the second. Real bread is consumed once at the 32nd tick; satiety, previous withdrawals and F5 checked. Milk rechecked with new change.
- The circuit in its original form is connected to all eight open positions of the trapdoor. The Edge tested regular clicks, no false lines, bottom edge screening, closed positions, and equal selection beams.

### 12/19/2026 - trace of an egg and drinking a regular potion

- Teleporting an egg in Survival with both buttons gives 128 targeted source particles (2015 event), not the approximate smoke. The choice of point, fall and number of eggs did not change; the trail disappears with F5 and is not drawn in minimal mode. The chorus trace is double-checked separately.
- A regular drinking potion in the second hand continues to have an effect on the key or wheel of the first hand. Tested on Speed I: 32 ticks, one glass with full inventory, Creative without consumption, normal cancels and F5. Milk and bread work simultaneously with this change.

### 12/19/2026 — chorus in Creative and breath from a turtle helmet

- Chorus in Creative teleports on the 32nd tick from either hand without consuming the fruit. Changing the main slot does not reset the second hand; changing slots while eating from your main hand still cancels it. Tested F5, chorus and bread in Survival.
- The turtle helmet gives 200 ticks of water breathing in the air, stores the remainder underwater at F5 and refreshes it after surfacing. At the last tick, breathing still protects the player. A true regular potion with a longer effect does not reset to 200.

- Snow is placed in the same cell from 1 to 8 layers; the ninth portion gives one layer on top. Real clicks in Survival, the initial height of the mesh and beam, the player's landing on 4 and 7 layers, the consumption of one item and two F5s were tested. Precipitation and melting remained unchanged.

- When placed, a dry sponge immediately absorbs bound water and becomes wet. In isolated Edge, the native maps for the chain matched, 65 and 64 removed cells in two different tanks, 3 with a water-filled plate and 0 without water. The slab remains; flow and status are saved at F5. Late neighbor updates and soaking sound have not been added yet.

- In an open door, the outline outlines only half of the canvas under the gun. Edge tested real clicks on an oak door in four directions with both hinges, blocking with a slab and a pause frame. The closed position, selection beam and collision did not change.

- When placed, a wet sponge immediately becomes dry in the Nether and remains wet in the Overworld. Tested a real portal with Nether generation, consumption of one initial item and F5 without duplicates. The special drying sound and steam were not included in this stage.

- The leaf litter gets its initial color from a separate map of dry foliage. Seed 123 matched six frames of taiga, icy and lush caves, and a mixture of biomes, including a regular mesh-worker. Geometry, lighting, collision and state were not affected by this change.

- A dry sponge also absorbs the neighboring water that appears later. One-click bucket and natural downward flow on the fifth tick are tested; After soaking and F5 there is no residual water level, extra tick or item. The terms and rules for distributing water are the same.

- Repeated placement of litter fills the same cell from 1 to 4 segments and does not change the first direction. We tested real clicks, a beam based on the native shape, no consumption with Shift and the fifth click, replacement with a regular block and two F5s. The original Java 26.4 classes confirmed 16 shapes, 64 rays and no collision.

- The sponge passes through the tops of kelp and short sea grass connected to the water. Real clicks tested the removal of connected cells, preservation of separated ones, one kelp in the extraction and zero grass, even with scissors in the second hand. This remains true at F5. Kelp stalks and tall grass are not included yet.

## GitHub source archive check
Running build_icons.py in a clean extraction of git archive produced 1,685 entries. The SHA-256 hash of icons.json matched the working copy. The hash of icons.png differed. This check did not include a visual comparison or a game launch.
