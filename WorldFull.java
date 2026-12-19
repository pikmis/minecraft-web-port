import com.google.gson.Gson;
import com.mojang.authlib.GameProfile;
import com.mojang.authlib.services.ServicesKeySet;
import java.io.*;
import java.net.Proxy;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.*;

import net.minecraft.SharedConstants;
import net.minecraft.SystemReport;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.gizmos.GizmoCollector;
import net.minecraft.gizmos.Gizmos;
import net.minecraft.server.*;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.progress.LoggingLevelLoadListener;
import net.minecraft.server.notifications.EmptyNotificationService;
import net.minecraft.server.notifications.NotificationManager;
import net.minecraft.server.packs.repository.PackRepository;
import net.minecraft.server.packs.repository.ServerPacksSource;
import net.minecraft.server.permissions.LevelBasedPermissionSet;
import net.minecraft.server.permissions.PermissionSet;
import net.minecraft.server.players.*;
import net.minecraft.tags.StructureTags;
import net.minecraft.util.Util;
import net.minecraft.util.datafix.DataFixers;
import net.minecraft.util.debugchart.LocalSampleLogger;
import net.minecraft.util.debugchart.SampleLogger;
import net.minecraft.world.Difficulty;
import net.minecraft.world.RandomizableContainer;
import net.minecraft.world.level.block.ChestBlock;
import net.minecraft.world.level.block.state.properties.ChestType;
import net.minecraft.world.level.block.entity.ChestBlockEntity;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.Property;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import net.minecraft.world.level.levelgen.*;
import net.minecraft.world.level.levelgen.presets.WorldPresets;
import net.minecraft.world.level.storage.*;
import net.minecraft.world.phys.AABB;

/** Loads stages of the installed engine in an isolated temporary world, without opening a game socket. */
public final class WorldFull {
    private static final Gson JSON = new Gson();
    // Same sprites as the current browser port. Other plants are still present
    // in the exact block-state grid, even if its model atlas lacks them.
    private static final Set<String> OFFSET_MODELS = Set.of(
        "short_grass","fern","dandelion","poppy","blue_orchid","allium","azure_bluet",
        "red_tulip","orange_tulip","white_tulip","pink_tulip","oxeye_daisy","cornflower","lily_of_the_valley");
    private record Settings(long seed, boolean structures, boolean bonusChest) {}
    private record PaletteEntry(String id, String properties, boolean solidRender, int lightEmission,
                                boolean portalFloor, boolean portalReplaceable, boolean motionBlocking) {}

    private static final class NoNames implements UserNameToIdResolver {
        public void add(NameAndId ignored) {}
        public Optional<NameAndId> get(String name) { return Optional.empty(); }
        public Optional<NameAndId> get(UUID id) { return Optional.empty(); }
        public void resolveOfflineUsers(boolean ignored) {}
        public void save() {}
    }

    private static final class NoProfiles implements ProfileResolver {
        public Optional<GameProfile> fetchByName(String name) { return Optional.empty(); }
        public Optional<GameProfile> fetchById(UUID id) { return Optional.empty(); }
    }

    private static final class LocalWorld extends MinecraftServer implements AutoCloseable {
        private final LocalSampleLogger samples = new LocalSampleLogger(4);
        private LocalWorld(LevelStorageSource.LevelStorageAccess access, PackRepository packs, WorldStem world) {
            super(Thread.currentThread(), access, packs, world, Optional.empty(), Proxy.NO_PROXY,
                  DataFixers.getDataFixer(), new Services(null, ServicesKeySet.EMPTY, null, new NoNames(), new NoProfiles()),
                  LoggingLevelLoadListener.forDedicatedServer(), false, new NotificationManager(), DEFAULT_MIN_REKEY_TIME_MS);
        }

        static LocalWorld load(Settings wanted) throws Exception {
            // Path is relative to the Python worker's exclusive TemporaryDirectory.
            var source = LevelStorageSource.createDefault(Path.of("isolated-generation"));
            var id = Long.toUnsignedString(wanted.seed) + "-" + wanted.structures + "-" + wanted.bonusChest;
            var access = source.validateAndCreateAccess(id);
            WorldStem stem = null;
            try {
                var packs = ServerPacksSource.createVanillaTrustedRepository();
                // This LevelStorageAccess always belongs to this worker's new
                // isolated-generation directory. Reopening its own level.dat
                // preserves initialized/spawn state across seed/option changes.
                var persisted = access.hasWorldData() ? access.getUnfixedDataTag(false) : null;
                var packConfig = persisted == null
                    ? new WorldLoader.PackConfig(packs, WorldDataConfiguration.DEFAULT, false, true)
                    : LevelStorageSource.getPackConfig(persisted,packs,false);
                var cfg = new WorldLoader.InitConfig(packConfig, Commands.CommandSelection.DEDICATED, LevelBasedPermissionSet.OWNER);
                stem = Util.<WorldStem>blockUntilDone(executor -> WorldLoader.load(
                    cfg,
                    context -> {
                        var sources = context.datapackDimensions().lookupOrThrow(Registries.LEVEL_STEM);
                        if (persisted != null) {
                            var saved = LevelStorageSource.getLevelDataAndDimensions(access,persisted,context.dataConfiguration(),
                                sources,context.datapackWorldRegistries());
                            var options = saved.worldDataAndGenSettings().genSettings().options();
                            if (options.seed()!=wanted.seed || options.generateStructures()!=wanted.structures ||
                                options.generateBonusChest()!=wanted.bonusChest)
                                throw new IllegalStateException("Mismatch in previously generated isolated world settings");
                            return new WorldLoader.DataLoadOutput<>(saved.worldDataAndGenSettings(),
                                saved.dimensions().dimensionsRegistryAccess());
                        }
                        var dimensions = WorldPresets.createNormalWorldDimensions(context.datapackWorldRegistries());
                        var baked = dimensions.bake(sources);
                        var settings = new LevelSettings("Browser preview", GameType.SURVIVAL,
                            new LevelSettings.DifficultySettings(Difficulty.NORMAL, false, false),
                            false, context.dataConfiguration());
                        var options = new WorldOptions(wanted.seed, wanted.structures, wanted.bonusChest);
                        var data = new PrimaryLevelData(settings, baked.specialWorldProperty(), baked.lifecycle());
                        return new WorldLoader.DataLoadOutput<>(
                            new LevelDataAndDimensions.WorldDataAndGenSettings(data, new WorldGenSettings(options, dimensions)),
                            baked.dimensionsRegistryAccess());
                    },
                    WorldStem::new, Util.backgroundExecutor(), executor
                )).get();
                var result = new LocalWorld(access, packs, stem);
                result.initServer();
                return result;
            } catch (Exception ex) {
                if (stem != null) stem.close();
                access.close();
                throw ex;
            }
        }

        @Override protected boolean initServer() {
            setPlayerList(new PlayerList(this, registries(), playerDataStorage, new EmptyNotificationService()) {});
            Gizmos.withCollector(GizmoCollector.NOOP);
            // createLevels uses the vanilla spawn search but does not open a game socket or start a tick loop.
            createLevels();
            return true;
        }

        @Override protected SampleLogger getTickTimeLogger() { return samples; }
        @Override public boolean isTickTimeLoggingEnabled() { return false; }
        @Override public SystemReport fillServerSystemReport(SystemReport report) { return report; }
        @Override public boolean isHardcore() { return false; }
        @Override public LevelBasedPermissionSet operatorUserPermissions() { return LevelBasedPermissionSet.ALL; }
        @Override public PermissionSet getFunctionCompilationPermissions() { return LevelBasedPermissionSet.OWNER; }
        @Override public boolean shouldRconBroadcast() { return false; }
        @Override public boolean isDedicatedServer() { return false; }
        @Override public int getRateLimitPacketsPerSecond() { return 0; }
        @Override public int getCommandSpamThresholdSeconds() { return 0; }
        @Override public int getChatSpamThresholdSeconds() { return 0; }
        @Override public boolean useNativeTransport() { return false; }
        @Override public boolean isPublished() { return false; }
        @Override public boolean shouldInformAdmins() { return false; }
        @Override public boolean isSingleplayerOwner(NameAndId ignored) { return false; }
        @Override public int getMaxPlayers() { return 1; }
        @Override public void close() { stopServer(); }
    }

    private static <T extends Comparable<T>> String stateValue(Property.Value<T> prop) {
        return prop.property().getName(prop.value());
    }

    private static PaletteEntry description(BlockState state) {
        var properties = new TreeMap<String,String>();
        state.getValues().forEach(prop -> properties.put(prop.property().getName(), stateValue(prop)));
        return new PaletteEntry(BuiltInRegistries.BLOCK.getKey(state.getBlock()).toString(),
            String.join(",", properties.entrySet().stream().map(p -> p.getKey() + "=" + p.getValue()).toList()),
            state.isSolidRender(),state.getLightEmission(),
            state.isSolid(), state.canBeReplaced() && state.getFluidState().isEmpty(),
            state.is(net.minecraft.tags.BlockTags.BLOCKS_MOTION_IN_HEIGHTMAP) || !state.getFluidState().isEmpty());
    }

    private record ChestDescriptor(String id,List<Integer> position,String lootTable,String lootTableSeed) {}
    private static final java.util.regex.Pattern VANILLA_CHEST_LOOT =
        java.util.regex.Pattern.compile("minecraft:chests/[a-z0-9_]+(?:/[a-z0-9_]+)*");
    private static final Set<String> PREVIEW_CHEST_LOOT = Set.of(
        "minecraft:chests/village/village_taiga_house","minecraft:chests/village/village_cartographer");

    private static ChestDescriptor chestDescriptor(ServerLevel world, ChunkAccess chunk, BlockPos point) {
        var state=chunk.getBlockState(point);
        if (!state.is(Blocks.CHEST) && !state.is(Blocks.TRAPPED_CHEST)) return null;
        var column=chunk.getPos();
        if ((point.getX()>>4)!=column.x() || (point.getZ()>>4)!=column.z() ||
            point.getY()<world.getMinY() || point.getY()>=world.getMinY()+world.getHeight())
            throw new IllegalStateException("Out-of-column block entity");
        // Same read-for-save as SerializableChunkData; not getContents/open.
        var tag=chunk.getBlockEntityNbtForSaving(point,world.registryAccess());
        if (tag==null) return null;
        var id=tag.getStringOr("id","");
        if (!id.equals(state.is(Blocks.CHEST)?"minecraft:chest":"minecraft:trapped_chest")) return null;
        int x=tag.getInt("x").orElseThrow(),y=tag.getInt("y").orElseThrow(),z=tag.getInt("z").orElseThrow();
        if (x!=point.getX() || y!=point.getY() || z!=point.getZ())
            throw new IllegalStateException("Native chest mismatch between position and NBT");
        var loot=tag.getString(RandomizableContainer.LOOT_TABLE_TAG)
            .filter(name->VANILLA_CHEST_LOOT.matcher(name).matches()).orElse(null);
        var seed=loot==null ? null : tag.getLong(RandomizableContainer.LOOT_TABLE_SEED_TAG)
            .map(n->Long.toString(n)).orElse(null);
        return new ChestDescriptor(id,List.of(x,y,z),loot,seed);
    }

    private static List<ChestDescriptor> rawChests(ServerLevel world,ChunkAccess chunk) {
        var records=new ArrayList<ChestDescriptor>();
        for (var point:chunk.getBlockEntitiesPos()) {
            var record=chestDescriptor(world,chunk,point);
            if (record!=null) records.add(record);
        }
        if (records.size()>128) throw new IllegalStateException("Too many native chest descriptors");
        records.sort(Comparator.comparingInt((ChestDescriptor v)->v.position.get(0))
            .thenComparingInt(v->v.position.get(1)).thenComparingInt(v->v.position.get(2)));
        return records;
    }

    private static Map<String,Object> chestLoot(ServerLevel world,BlockPos pos) {
        if(Math.abs((long)pos.getX())>29999984 || Math.abs((long)pos.getZ())>29999984 ||
            pos.getY()<world.getMinY() || pos.getY()>=world.getMinY()+world.getHeight())
            return Map.of("error","bounds");
        var c=world.getChunkSource().getChunk(pos.getX()>>4,pos.getZ()>>4,ChunkStatus.FULL,true);
        var state=c.getBlockState(pos);
        if (!state.is(Blocks.CHEST) || state.getValue(ChestBlock.TYPE)!=ChestType.SINGLE ||
            !state.getFluidState().isEmpty() || ChestBlock.isChestBlockedAt(world,pos))
            return Map.of("error","unsupported");
        var witness=chestDescriptor(world,c,pos);
        if (witness==null || witness.lootTable==null || !PREVIEW_CHEST_LOOT.contains(witness.lootTable) ||
            witness.lootTableSeed==null || !(c.getBlockEntity(pos) instanceof ChestBlockEntity original))
            return Map.of("error","unsupported");
        var table=original.getLootTable();
        long seed=original.getLootTableSeed();
        if (table==null || seed==0 || !table.identifier().toString().equals(witness.lootTable) ||
            !Long.toString(seed).equals(witness.lootTableSeed))
            return Map.of("error","changed");
        // The real vanilla method, with no Player/luck=0, on a detached box.
        // Never install the copy into the scratch world's chunk and never touch player data.
        var copy=new ChestBlockEntity(pos,state);
        copy.setLevel(world);
        copy.setLootTable(table,seed);
        copy.unpackLootTable(null);
        var slots=new ArrayList<Object>(27);
        for (int i=0;i<copy.getContainerSize();i++) {
            var stack=copy.getItem(i);
            if (stack.isEmpty()) { slots.add(null); continue; }
            if (!stack.getComponentsPatch().isEmpty()) return Map.of("error","unsupported_components");
            slots.add(Map.of("id",BuiltInRegistries.ITEM.getKey(stack.getItem()).toString(),"n",stack.getCount()));
        }
        return Map.of("format",2,"descriptor",witness,"slots",slots);
    }

    private static Map<String,Object> fullChunk(ServerLevel world, int x, int z) {
        var c = world.getChunkSource().getChunk(x,z,ChunkStatus.FULL,true);
        if (c == null) throw new IllegalStateException("Full chunk not ready: " + x + " " + z);
        var pos = c.getPos();
        int bottom = world.getMinY(), height = world.getHeight();
        var palette = new ArrayList<PaletteEntry>();
        palette.add(description(Blocks.AIR.defaultBlockState()));
        var indexes = new IdentityHashMap<BlockState,Integer>();
        var payload = ByteBuffer.allocate(16 * 16 * height * 2).order(ByteOrder.LITTLE_ENDIAN);
        var cursor = new BlockPos.MutableBlockPos();
        var surfaceY = new int[256];
        Arrays.fill(surfaceY, bottom);
        var plants = new ArrayList<Object>();
        for (int xx=0;xx<16;xx++) for (int zz=0;zz<16;zz++) for (int yy=bottom;yy<bottom+height;yy++) {
            var block = c.getBlockState(cursor.set(pos.getMinBlockX()+xx,yy,pos.getMinBlockZ()+zz));
            if (block == Blocks.AIR.defaultBlockState()) { payload.putShort((short)0); continue; }
            int value = indexes.computeIfAbsent(block, state -> {
                palette.add(description(state));
                return palette.size()-1;
            });
            if (value > 65535) throw new IllegalStateException("Too many block states");
            payload.putShort((short)value);
            if (!block.isAir()) surfaceY[xx*16+zz] = yy;
            var id = palette.get(value).id();
            if (OFFSET_MODELS.contains(id.substring(id.indexOf(':')+1))) {
                var off = block.getOffset(cursor);
                plants.add(List.of(cursor.getX(),yy,cursor.getZ(),id,off.x,off.y,off.z));
            }
        }
        var structureRegistry = world.registryAccess().lookupOrThrow(Registries.STRUCTURE);
        var starts = new ArrayList<Object>();
        for (var entry : c.getAllStarts().entrySet()) {
            var start = entry.getValue();
            if (start.getPieces().isEmpty()) continue;
            var box = start.getBoundingBox();
            starts.add(List.of(structureRegistry.getKey(entry.getKey()).toString(),
                box.minX(), box.minY(), box.minZ(), box.maxX(), box.maxY(), box.maxZ(), start.getPieces().size()));
        }
        starts.sort(Comparator.comparing(a -> ((List<?>)a).getFirst().toString()));
        // Generated entities from the native level, not handset-side respawn heuristics.
        var herds = new ArrayList<List<?>>();
        var entities = world.getEntities((net.minecraft.world.entity.Entity)null, new AABB(pos.getMinBlockX(), bottom, pos.getMinBlockZ(),
            pos.getMaxBlockX()+1, bottom+height, pos.getMaxBlockZ()+1), e -> e.chunkPosition().equals(pos));
        entities.forEach(e -> herds.add(List.of(e.typeHolder().getRegisteredName().substring("minecraft:".length()),
            e.getX(), e.getY(), e.getZ(), e.getYRot(), e.getBbWidth(), e.getBbHeight())));
        // UUIDs are random; adopt deterministic order on the stable positional fields
        // since this browser port uses the index in a source chunk as the save key.
        herds.sort(Comparator.<List<?>,String>comparing(v -> (String)v.get(0)).thenComparingDouble(v -> (double)v.get(1))
            .thenComparingDouble(v -> (double)v.get(2)).thenComparingDouble(v -> (double)v.get(3)));
        // 26.4 stores resolved biomes for every block, separately from quart-scale noise biomes.
        var biomeList = new ArrayList<String>();
        var biomeIndexes = new IdentityHashMap<Holder<Biome>,Integer>();
        var climate = new byte[16*16*height];
        var lightData = new byte[16*16*height];
        var lightEngine = world.getChunkSource().getLightEngine();
        var sky = lightEngine.getLayerListener(LightLayer.SKY);
        var blockLight = lightEngine.getLayerListener(LightLayer.BLOCK);
        int bi=0;
        for (int xx=0;xx<16;xx++) for (int zz=0;zz<16;zz++) for (int y=bottom;y<bottom+height;y++) {
            var section = c.getSection((y - bottom) >> 4);
            var holder = section.getBiome(xx,y & 15,zz);
            var index = biomeIndexes.computeIfAbsent(holder,b -> {
                biomeList.add(b.unwrapKey().orElseThrow().identifier().toString());
                return biomeList.size()-1;
            });
            if (index>255)throw new IllegalStateException("Chunk biome palette overflow");
            climate[bi]=(byte)(int)index;
            cursor.set(pos.getMinBlockX()+xx,y,pos.getMinBlockZ()+zz);
            lightData[bi++]=(byte)((sky.getLightValue(cursor)<<4)|blockLight.getLightValue(cursor));
        }
        int surface = surfaceY[136];
        var surfaceBiomes = new ArrayList<String>(256);
        for (int i=0;i<256;i++) surfaceBiomes.add(biomeList.get(Byte.toUnsignedInt(climate[i*height+surfaceY[i]-bottom])));
        var centerBiome = surfaceBiomes.get(136);
        return Map.ofEntries(Map.entry("version",2), Map.entry("minY",bottom), Map.entry("height",height),
            Map.entry("position",List.of(x,z)), Map.entry("palette",palette), Map.entry("indices",Base64.getEncoder().encodeToString(payload.array())),
            Map.entry("surface",surface), Map.entry("biome",centerBiome), Map.entry("surfaceBiomes",surfaceBiomes),
            Map.entry("plants",plants), Map.entry("herds",herds), Map.entry("biomePalette",biomeList), Map.entry("biomeStep",1),
            Map.entry("blockEntities",rawChests(world,c)),
            Map.entry("biomes",Base64.getEncoder().encodeToString(climate)), Map.entry("structures",starts),
            Map.entry("light",Base64.getEncoder().encodeToString(lightData)),Map.entry("lightCorrect",c.isLightCorrect()));
    }

    public static void main(String[] args) throws Exception {
        SharedConstants.tryDetectVersion();
        if (!SharedConstants.getCurrentVersion().name().equals("26.4"))
            throw new IllegalStateException("Full world generation requires vanilla 26.4");
        Bootstrap.bootStrap();
        var out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, StandardCharsets.UTF_8);
        var reader = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        LocalWorld current = null;
        Settings active = null;
        try {
            for (String line; (line=reader.readLine())!=null;) {
                try {
                    if (line.equals("qa-defaults")) {
                        // Test pipe only: native Anvil compact form omits properties equal to the registry default.
                        out.println("@" + JSON.toJson(BuiltInRegistries.BLOCK.stream()
                            .map(block -> description(block.defaultBlockState()))
                            .toList()));
                        continue;
                    }
                    var p = line.split(" ");
                    boolean chest = p.length == 7 && p[3].equals("chest");
                    boolean eye = p.length == 7 && p[3].equals("eye");
                    boolean otherLevel = p.length == 6;
                    if (!chest && !eye && p.length != 3 && p.length != 5 && !otherLevel && !(p.length == 4 && (p[3].equals("qa-village") || p[3].equals("qa-ice"))))
                        throw new IllegalArgumentException("Invalid generation request");
                    var wanted = new Settings(Long.parseLong(p[0]), p[1].equals("1"), p[2].equals("1"));
                    if (!wanted.equals(active)) {
                        if (current != null) current.close();
                        current = null;
                        active = null;
                        current = LocalWorld.load(wanted);
                        active = wanted;
                    }
                    Object result;
                    if (eye) {
                        var origin = new BlockPos(Integer.parseInt(p[4]),Integer.parseInt(p[5]),Integer.parseInt(p[6]));
                        var found = current.overworld().findNearestMapStructure(StructureTags.EYE_OF_ENDER_LOCATED,origin,100,false);
                        result = found == null ? List.of() : List.of(found.getX(), found.getY(), found.getZ());
                    } else if (chest) {
                        result = chestLoot(current.overworld(),new BlockPos(Integer.parseInt(p[4]),Integer.parseInt(p[5]),Integer.parseInt(p[6])));
                    } else if (p.length == 3) {
                        var spawn = current.overworld().getLevelData().getRespawnData().pos();
                        result = List.of(spawn.getX(),spawn.getY(),spawn.getZ());
                    } else if (p.length == 4) {
                        // Test pipe only; never forwarded from browser requests.
                        var world = current.overworld();
                        var spawn = world.getLevelData().getRespawnData().pos();
                        BlockPos found;
                        if (p[3].equals("qa-village")) {
                            found = world.findNearestMapStructure(StructureTags.VILLAGE,spawn,64,false);
                        } else {
                            var hit = world.findClosestBiome3d(holder -> holder.unwrapKey().map(biome ->
                                biome.identifier().getPath().equals("ice_caves")).orElse(false),
                                spawn.atY(-32),2048,32,8);
                            found = hit == null ? null : hit.getFirst();
                        }
                        if (found == null) throw new IllegalStateException("No fixture for " + p[3] + " in search radius");
                        result = List.of(found.getX(),found.getY(),found.getZ());
                    } else {
                        var level = !otherLevel ? current.overworld() : Objects.requireNonNull(current.getLevel(switch (p[5]) {
                            case "minecraft:the_nether" -> net.minecraft.world.level.Level.NETHER;
                            case "minecraft:the_end" -> net.minecraft.world.level.Level.END;
                            default -> throw new IllegalArgumentException("Invalid dimension");
                        }));
                        var column = fullChunk(level, Integer.parseInt(p[3]), Integer.parseInt(p[4]));
                        result = otherLevel ? Map.of("dimension", level.dimension().identifier().toString(), "chunk", column) : column;
                        // Let the real chunk source expire previous ticket batches;
                        // there is deliberately no game or world-tick loop.
                        level.getChunkSource().tick(() -> true,false);
                        level.getEntityManager().tick();
                    }
                    out.println("@" + JSON.toJson(result));
                } catch (Exception failure) {
                    failure.printStackTrace();
                    out.println("@null");
                }
            }
        } finally {
            if (current != null) current.close();
        }
        // Vanilla saves and closes before leaving. JDK/native engine pools may own late non-daemon threads.
        System.exit(0);
    }
}
