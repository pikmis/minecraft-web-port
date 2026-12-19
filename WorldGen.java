import net.minecraft.SharedConstants;
import net.minecraft.server.Bootstrap;
import net.minecraft.data.registries.VanillaRegistries;
import net.minecraft.core.*;
import net.minecraft.core.registries.*;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.biome.*;
import net.minecraft.world.level.chunk.*;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import net.minecraft.world.level.levelgen.*;
import net.minecraft.world.level.levelgen.presets.WorldPresets;
import net.minecraft.world.level.levelgen.densityfunction.*;
import net.minecraft.world.level.levelgen.blending.Blender;
import net.minecraft.util.context.ContextMap;
import java.io.*;
import java.util.*;
public class WorldGen {
 static List<Object> bake(net.minecraft.client.model.geom.builders.LayerDefinition layer){
  var out=new ArrayList<Object>();
  layer.bakeRoot().visit(new com.mojang.blaze3d.vertex.PoseStack(),(pose,path,index,cube)->{
    var m=pose.pose();
    var points=new ArrayList<Float>();
    for(var poly:cube.polygons)for(var v:poly.vertices()){
      var p=m.transformPosition(v.worldX(),v.worldY(),v.worldZ(),new org.joml.Vector3f());
      points.add(p.x);points.add(1.5f-p.y);points.add(p.z);points.add(v.u());points.add(v.v());
    }
    out.add(List.of(path,m.m30(),1.5f-m.m31(),m.m32(),points));
  });
  return out;
 }
 static Map<String,Object> models(){
  var layers=new LinkedHashMap<String,Object>();
  var none=net.minecraft.client.model.geom.builders.CubeDeformation.NONE;
  layers.put("pig",bake(net.minecraft.client.model.animal.pig.PigModel.createBodyLayer(none)));
  layers.put("pig_cold",bake(net.minecraft.client.model.animal.pig.ColdPigModel.createBodyLayer(none)));
  layers.put("cow",bake(net.minecraft.client.model.animal.cow.CowModel.createBodyLayer()));
  layers.put("cow_cold",bake(net.minecraft.client.model.animal.cow.ColdCowModel.createBodyLayer()));
  layers.put("cow_warm",bake(net.minecraft.client.model.animal.cow.WarmCowModel.createBodyLayer()));
  layers.put("chicken",bake(net.minecraft.client.model.animal.chicken.AdultChickenModel.createBodyLayer()));
  layers.put("chicken_cold",bake(net.minecraft.client.model.animal.chicken.ColdChickenModel.createBodyLayer()));
  layers.put("sheep",bake(net.minecraft.client.model.animal.sheep.SheepModel.createBodyLayer()));
  layers.put("sheep_wool",bake(net.minecraft.client.model.animal.sheep.SheepFurModel.createFurLayer()));
  return layers;
 }

 public static void main(String[] args)throws Exception{
 SharedConstants.tryDetectVersion();
 Bootstrap.bootStrap();
 try(var resources=new net.minecraft.server.packs.resources.MultiPackResourceManager(net.minecraft.server.packs.PackType.SERVER_DATA,List.of(net.minecraft.server.packs.repository.ServerPacksSource.createVanillaPackSource().fullResources()))){
 for(var pending:net.minecraft.tags.TagLoader.loadTagsForExistingRegistries(resources,RegistryAccess.fromRegistryOfRegistries(BuiltInRegistries.REGISTRY)))pending.apply();
 }
 var lookup=VanillaRegistries.createWorldLookup();
 var biomes=lookup.lookupOrThrow(Registries.BIOME);
 IdMapper<Holder<Biome>> ids=new IdMapper<>();
 biomes.listElements().forEach(ids::add);
 var factory=new PalettedContainerFactory(Strategy.createForBlockStates(Block.BLOCK_STATE_REGISTRY),Blocks.AIR.defaultBlockState(),null,biomes.getOrThrow(Biomes.PLAINS),Strategy.createForNoiseBiomes(ids),null,Strategy.createForBiomes(ids),null);
 var gen=(NoiseBasedChunkGenerator)WorldPresets.getNormalOverworld(lookup).generator();
 var steps=FeatureSorter.buildFeaturesPerStep(List.copyOf(gen.getBiomeSource().possibleBiomes()),b->gen.getBiomeGenerationSettings(b).features(),true);
 var plantNames=Set.of("short_grass","fern","dandelion","poppy","blue_orchid","allium","azure_bluet","red_tulip","orange_tulip","white_tulip","pink_tulip","oxeye_daisy","cornflower","lily_of_the_valley");
 var oreFeatures=new HashSet<Object>();
 lookup.lookupOrThrow(Registries.PLACED_FEATURE).listElements().filter(h->h.key().identifier().getPath().matches("ore_(coal|iron|copper|diamond|redstone|gold|lapis|emerald|granite|diorite|andesite|gravel|dirt|tuff).*")).forEach(h->oreFeatures.add(h.value()));
 var disks=new HashSet<Object>();
 lookup.lookupOrThrow(Registries.PLACED_FEATURE).listElements().filter(h->Set.of("disk_sand","disk_gravel","disk_clay").contains(h.key().identifier().getPath())).forEach(h->disks.add(h.value()));
 var vegetationFeatures=new HashSet<Object>();
 lookup.lookupOrThrow(Registries.PLACED_FEATURE).listElements().filter(h->Set.of("trees_taiga","trees_plains","trees_birch","trees_birch_and_oak_leaf_litter","trees_snowy","trees_grove","trees_windswept_forest","trees_windswept_hills","trees_savanna","trees_cherry","trees_jungle","trees_sparse_jungle","trees_swamp","trees_windswept_savanna","trees_badlands","trees_flower_forest","trees_meadow","trees_old_growth_pine_taiga","trees_old_growth_spruce_taiga","birch_tall","dark_forest_vegetation","pale_garden_vegetation","bamboo_vegetation","flower_default","flower_warm","flower_swamp","flower_plains","flower_meadow","flower_flower_forest").contains(h.key().identifier().getPath())||h.key().identifier().getPath().startsWith("patch_grass_")).forEach(h->vegetationFeatures.add(h.value()));
 var settings=gen.generatorSettings().value();
 var height=LevelHeightAccessor.create(gen.getMinY(),gen.getGenDepth());
 var protoOut=new PrintStream(new FileOutputStream(FileDescriptor.out),true);
 var input=new BufferedReader(new InputStreamReader(System.in));
 var names=new IdentityHashMap<Block,String>();
 var gson=new com.google.gson.Gson();
 var terrainCache=new LinkedHashMap<ChunkPos,ProtoChunk>(64,.75f,true){
 protected boolean removeEldestEntry(Map.Entry<ChunkPos,ProtoChunk> e){return size()>96;}
 };
 RandomState random=null;
 String request;
 while((request=input.readLine())!=null){
 try{
 if(request.equals("models")){protoOut.println("@"+new com.google.gson.Gson().toJson(models()));continue;}
 var parts=request.split(" ");
 long seed=Long.parseLong(parts[0]);
 if(random==null||random.seed()!=seed)terrainCache.clear();
 if(random==null||random.seed()!=seed)random=RandomState.createForGenerator(lookup.lookupOrThrow(Registries.NOISE),seed,gen,height);
 if(parts.length==1){
 var origin=gen.getOrigin(random);
 protoOut.println("@["+origin.x()+","+origin.z()+"]");
 continue;
 }
 var pos=new ChunkPos(Integer.parseInt(parts[1]),Integer.parseInt(parts[2]));
 final RandomState stateRandom=random;
 java.util.function.Function<ChunkPos,ProtoChunk> build=key->{
 var neighbor=key;
 var chunk=new ProtoChunk(neighbor,UpgradeData.EMPTY,height,factory,null);
 gen.createNoiseBiomes(stateRandom,Blender.empty(),chunk,factory).join();
 var resolver=gen.getBiomeSource().createResolver(stateRandom.createClimateSampler(SamplerContext.builder().enableCaches().build()));
 gen.createBiomes(resolver,stateRandom,chunk).join();
 chunk.setPersistedStatus(ChunkStatus.BIOMES);
 var lava=new Aquifer.FluidStatus(-54,Blocks.LAVA.defaultBlockState());
 var sea=new Aquifer.FluidStatus(settings.seaLevel(),settings.defaultFluid());
 var volume=new DensityVolume(16,gen.getGenDepth(),16,neighbor.getMinBlockX(),gen.getMinY(),neighbor.getMinBlockZ());
 try(var noise=new NoiseChunk(stateRandom,volume,ContextMap.EMPTY,settings.noiseRouter().finalDensity(),settings.aquifers().orElse(null),(x,y,z)->y< -54?lava:sea)){
 new ChunkTerrainBuilder(stateRandom,noise.cachingSamplers(),noise.volumeWithBlocks(),settings.materialRule().value(),chunk,null).fillChunk(chunk,noise,null);
 }


 return chunk;
 };
 var chunk=terrainCache.computeIfAbsent(pos,build);
 final var current=chunk==null?build.apply(pos):chunk;
 java.util.function.Function<ChunkPos,ProtoChunk> nearby=key->key.equals(pos)?current:terrainCache.computeIfAbsent(key,build);
 var table=new LinkedHashMap<String,Integer>();
 table.put("minecraft:air",0);
 var buffer=new byte[16*16*gen.getGenDepth()];
 var cursor=new BlockPos.MutableBlockPos();
 int[] heights=new int[256];
 java.util.Arrays.fill(heights,gen.getMinY());
 for(int x=0;x<16;x++)for(int z=0;z<16;z++)for(int y=gen.getMinY()+gen.getGenDepth()-1;y>=gen.getMinY();y--){
 if(!current.getBlockState(cursor.set(pos.getMinBlockX()+x,y,pos.getMinBlockZ()+z)).isAir()){
 heights[x*16+z]=y;
 break;
 }
 }
 var tops=heights.clone();
 var ground=new LinkedHashMap<BlockPos,net.minecraft.world.level.block.state.BlockState>();
  String[] surface=new String[256];
 for(int i=0;i<256;i++)
 surface[i]=current.getBiome(pos.getMinBlockX()+i/16,heights[i],pos.getMinBlockZ()+i%16).unwrapKey().orElseThrow().identifier().toString();
 // SpatialAttributeInterpolator samples at the centres of four-block cells.
 var biomeNames=new LinkedHashMap<String,Integer>();
 byte[] volumeBiomes=new byte[16*(gen.getGenDepth()/4)];
 int n=0;
 for(int x=2;x<16;x+=4)for(int z=2;z<16;z+=4)for(int y=gen.getMinY()+2;y<gen.getMinY()+gen.getGenDepth();y+=4){
 String key=current.getBiome(pos.getMinBlockX()+x,y,pos.getMinBlockZ()+z).unwrapKey().orElseThrow().identifier().toString();
 volumeBiomes[n++]=biomeNames.computeIfAbsent(key,k->biomeNames.size()).byteValue();
 }
 int high=heights[136];
 String biome=surface[136];
 var levelRandom=new XoroshiroRandomSource(seed); var trees=new LinkedHashMap<BlockPos,net.minecraft.world.level.block.state.BlockState>();
 var plants=new LinkedHashMap<BlockPos,net.minecraft.world.level.block.state.BlockState>();
 WorldGenLevel level=(WorldGenLevel)java.lang.reflect.Proxy.newProxyInstance(WorldGen.class.getClassLoader(),new Class[]{WorldGenLevel.class},(proxy,m,a)->{
 switch(m.getName()){ case "isStateAtPosition":return ((java.util.function.Predicate)a[1]).test(((WorldGenLevel)proxy).getBlockState((BlockPos)a[0]));
 case "isFluidAtPosition":return ((java.util.function.Predicate)a[1]).test(((WorldGenLevel)proxy).getFluidState((BlockPos)a[0]));
 case "getHeightmapPos":{var p=(BlockPos)a[1];return new BlockPos(p.getX(),((WorldGenLevel)proxy).getHeight((Heightmap.Types)a[0],p.getX(),p.getZ()),p.getZ());}
 case "scheduleTick":return null;


 case "ensureCanWrite":{var p=(BlockPos)a[0];return (p.getX()>>4)==pos.x()&&(p.getZ()>>4)==pos.z();}
 case "getChunk":{
 if(a[0] instanceof BlockPos p)return nearby.apply(new ChunkPos(p.getX()>>4,p.getZ()>>4));
 return nearby.apply(new ChunkPos((int)a[0],(int)a[1]));
 }
 case "anyHeightMatches":{
 for(int x=(int)a[1];x<=(int)a[3];x++)for(int z=(int)a[2];z<=(int)a[4];z++){
 if((x>>4)!=pos.x()||(z>>4)!=pos.z())continue;
 int h=heights[(x&15)*16+(z&15)]+1;
 if(h>=(int)a[5]&&h<=(int)a[6])return true;
 }
 return false;
 }
 case "getSeaLevel":return settings.seaLevel();
 case "getBrightness":return 0; // world generation precedes the lighting pass
 case "getMaxY":return gen.getMinY()+gen.getGenDepth()-1;
 case "getFluidState":return ((WorldGenLevel)proxy).getBlockState((BlockPos)a[0]).getFluidState();
 case "getBlockEntity":return null;
 case "isClientSide":return false;
 case "getRandom":return levelRandom; case "getSeed":return seed;
 case "getMinY":return gen.getMinY();
 case "getHeight":
 if(a==null)return gen.getGenDepth();
 int col=((int)a[1]&15)*16+((int)a[2]&15);
 int top=a[0]==Heightmap.Types.MOTION_BLOCKING?tops[col]:heights[col];
 if(a[0].toString().startsWith("OCEAN_FLOOR"))
 while(top>gen.getMinY()&&!current.getBlockState(cursor.set((int)a[1],top,(int)a[2])).getFluidState().isEmpty())top--;
 return top+1;
 case "getBiome":{
 var p=(BlockPos)a[0];return current.getBiome(p.getX(),p.getY(),p.getZ());}
 case "getBlockState":{
 var p=(BlockPos)a[0];
 if(trees.containsKey(p))return trees.get(p);
 if(ground.containsKey(p))return ground.get(p);
 if((p.getX()>>4)!=pos.x()||(p.getZ()>>4)!=pos.z())return nearby.apply(new ChunkPos(p.getX()>>4,p.getZ()>>4)).getBlockState(p);
 if(plants.containsKey(p))return plants.get(p);
 return current.getBlockState(p);}
 case "setBlock":{
 var p=(BlockPos)a[0];
 var state=(net.minecraft.world.level.block.state.BlockState)a[1];
 
 String name=BuiltInRegistries.BLOCK.getKey(state.getBlock()).getPath();
 if(name.equals("snow")||name.equals("ice")||name.equals("clay")||name.equals("sand")||name.equals("gravel")||name.equals("grass_block")||name.equals("podzol")||name.equals("mycelium")){
 if((p.getX()>>4)!=pos.x()||(p.getZ()>>4)!=pos.z())return false;
 ground.put(p.immutable(),state);return true;
 }
 if(!plantNames.contains(name)){
 if(name.endsWith("_log")||name.endsWith("_leaves")||name.equals("dirt")){trees.put(p.immutable(),state);plants.remove(p);return true;}
 return false;
 }
 if((p.getX()>>4)!=pos.x()||(p.getZ()>>4)!=pos.z())return false;
 plants.put(p.immutable(),state);return true;}
 default:if(m.isDefault())return java.lang.reflect.InvocationHandler.invokeDefault(proxy,m,a);
 throw new UnsupportedOperationException(m.toString());
 }
 });
 var placer=new net.minecraft.world.level.levelgen.placement.FeaturePlacer(level,gen);
 var rng=new WorldgenRandom(new XoroshiroRandomSource(0L));
 var origin=new BlockPos(pos.getMinBlockX(),gen.getMinY(),pos.getMinBlockZ());
 long decoration=rng.setDecorationSeed(seed,origin.getX(),origin.getZ());
 for(int step=0;step<steps.size();step++){
 var features=steps.get(step).features();
 for(int index=0;index<features.size();index++){
 var feature=features.get(index);
 if(!disks.contains(feature)&&!oreFeatures.contains(feature)&&!vegetationFeatures.contains(feature))continue;
 rng.setFeatureSeed(decoration,index,step);
 placer.placeWithBiomeCheck(feature,rng,origin);
 }
 }
 // The final surface pass uses the top of the canopy, including logs and leaves.
 for(var p:trees.keySet())if((p.getX()>>4)==pos.x()&&(p.getZ()>>4)==pos.z()){
 int col=(p.getX()&15)*16+(p.getZ()&15);
 tops[col]=Math.max(tops[col],p.getY());
 }
 new net.minecraft.world.level.levelgen.feature.SnowAndFreezeFeature().place(level,gen,rng,origin);
 var values=new IdentityHashMap<Block,Integer>();
 for(int x=0;x<16;x++)for(int z=0;z<16;z++)for(int y=gen.getMinY();y<=heights[x*16+z];y++){
 var state=current.getBlockState(cursor.set(pos.getMinBlockX()+x,y,pos.getMinBlockZ()+z));
 if(state.isAir())continue;
 Integer value=values.get(state.getBlock());
 if(value==null){
 String id=names.computeIfAbsent(state.getBlock(),b->BuiltInRegistries.BLOCK.getKey(b).toString());
 value=table.computeIfAbsent(id,k->table.size());
 values.put(state.getBlock(),value);
 }
 if(value>255)throw new IllegalStateException("Chunk palette overflow");
 buffer[(x*16+z)*gen.getGenDepth()+y-gen.getMinY()]=value.byteValue();
 }
 for(var entry:ground.entrySet()){
 var p=entry.getKey();
 int value=table.computeIfAbsent(BuiltInRegistries.BLOCK.getKey(entry.getValue().getBlock()).toString(),k->table.size());
 if(value>255)throw new IllegalStateException("Chunk palette overflow");
 buffer[((p.getX()&15)*16+(p.getZ()&15))*gen.getGenDepth()+p.getY()-gen.getMinY()]=(byte)value;
 }
 // NaturalSpawner.spawnMobsForChunkGeneration: resolve the original biome group and positions.
 var animals=new ArrayList<Object>();
 var attrs=current.getBiome(pos.getMinBlockX(),gen.getMinY()+gen.getGenDepth()-1,pos.getMinBlockZ()).value().getAttributes();
 var spawnAttr=net.minecraft.world.attribute.EnvironmentAttributes.NATURAL_MOB_SPAWNS;
 var probability=net.minecraft.world.attribute.EnvironmentAttributes.CREATURE_WORLD_GEN_SPAWN_PROBABILITY;
 var choices=attrs.applyModifier(spawnAttr,spawnAttr.defaultValue()).getMobsToSpawn(net.minecraft.world.entity.MobCategory.CREATURE);
 var mobs=new WorldgenRandom(new LegacyRandomSource(0));
 int xo=pos.getMinBlockX(),zo=pos.getMinBlockZ();
 mobs.setDecorationSeed(seed,xo,zo);
 float chance=attrs.applyModifier(probability,probability.defaultValue());
 while(!choices.isEmpty()&&mobs.nextFloat()<chance){
  var group=choices.getRandom(mobs).orElseThrow();
  String animal=BuiltInRegistries.ENTITY_TYPE.getKey(group.type()).getPath();
  int size=group.count().sample(mobs);
  int x=xo+mobs.nextInt(16),z=zo+mobs.nextInt(16),sx=x,sz=z;
  if(group.type().getCategory()!=net.minecraft.world.entity.MobCategory.CREATURE)break;
  for(int i=0;i<size;i++){
    boolean spawned=false;
    for(int attempt=0;attempt<4&&!spawned;attempt++){
      int y=heights[(x&15)*16+(z&15)]+1;
      double w=group.type().getWidth();
      double fx=Math.clamp((double)x,xo+w,xo+16.0-w),fz=Math.clamp((double)z,zo+w,zo+16.0-w);
      boolean free=current.getBlockState(cursor.set(x,y-1,z)).is(Blocks.GRASS_BLOCK);
      for(int a=(int)Math.floor(fx-w/2);free&&a<=Math.floor(fx+w/2);a++)for(int b=(int)Math.floor(fz-w/2);b<=Math.floor(fz+w/2);b++){
        if(heights[(a&15)*16+(b&15)]>=y)free=false;
        for(int h=0;h<group.type().getHeight();h++)if(trees.containsKey(cursor.set(a,y+h,b)))free=false;
      }
      if(free){
        animals.add(List.of(animal,fx,y,fz,mobs.nextFloat()*360,w,group.type().getHeight()));
        spawned=true;
      }
      x+=mobs.nextInt(5)-mobs.nextInt(5);
      z+=mobs.nextInt(5)-mobs.nextInt(5);
      while(x<xo||x>=xo+16||z<zo||z>=zo+16){
        x=sx+mobs.nextInt(5)-mobs.nextInt(5);z=sz+mobs.nextInt(5)-mobs.nextInt(5);
      }
    }
  }
 }

 var canopy=new ArrayList<List<?>>();
 trees.forEach((p,state)->canopy.add(List.of(p.getX(),p.getY(),p.getZ(),BuiltInRegistries.BLOCK.getKey(state.getBlock()).toString())));
 var foliage=new ArrayList<List<?>>();
 plants.forEach((p,state)->{
 var offset=state.getOffset(p);
 foliage.add(List.of(p.getX(),p.getY(),p.getZ(),BuiltInRegistries.BLOCK.getKey(state.getBlock()).toString(),offset.x,offset.y,offset.z));
 });


 protoOut.println("@"+gson.toJson(List.of(table.keySet(),Base64.getEncoder().encodeToString(buffer),high,biome,surface,foliage,canopy,animals,biomeNames.keySet(),Base64.getEncoder().encodeToString(volumeBiomes))));
 }catch(Exception e){e.printStackTrace(new PrintStream(new FileOutputStream(FileDescriptor.err)));protoOut.println("@null");}
 }
 }
}
