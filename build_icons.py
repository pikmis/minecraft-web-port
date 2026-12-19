import zipfile,json,io,math,functools
from PIL import Image,ImageEnhance,ImageChops
import numpy as np
from pathlib import Path
z=zipfile.ZipFile("../minecraft-26.4-sources.zip")
def clean(n):return n.removeprefix('minecraft:')
def read(n):return z.read("assets/minecraft/"+clean(n))
def js(n):return json.loads(read(n+".json"))
@functools.cache
def model(n):
 d=js('models/'+clean(n))
 parent=model(d['parent']) if 'parent' in d and 'builtin/' not in d['parent'] else {}
 return {**parent,**d,'textures':{**parent.get('textures',{}),**d.get('textures',{})}}
@functools.cache
def tex(n):
 a=Image.open(io.BytesIO(read('textures/'+clean(n)+'.png'))).convert("RGBA")
 return a.crop((0,0,a.width,a.width)).resize((16,16),0)
N=48
def icon(name):
 out=Image.new("RGBA",(N,N))
 def render(node):
  if 'models' in node:
   for sub in node['models']:render(sub)
   return
  for k in ('fallback','on_false','base'):
   if k in node:return render(node[k] if isinstance(node[k],dict) else {'model':node[k]})
  if 'entries' in node:return render(node['entries'][0]['model'])
  n=node.get("model")
  if not isinstance(n,str):return
  m=model(n);t=m['textures']
  def get(v,i=-1):
   for j in range(10):
    if isinstance(v,dict):v=v['texture']
    if not v.startswith('#'):break
    v=t[v[1:]]
   a=tex(v)
   if i>=0 and i<len(node.get("tints",[])):
    tint=node["tints"][i];c=tint.get("value",tint.get("default",-1))
    if tint["type"].endswith("grass"):
     x=tint["temperature"];c=Image.open(io.BytesIO(read("textures/colormap/grass.png"))).convert("RGB").getpixel((int(255*(1-x)),int(255*(1-x*tint["downfall"]))))
    if isinstance(c,int):c=tuple((c>>b)&255 for b in (16,8,0))
    a=ImageChops.multiply(a,Image.new("RGBA",a.size,tuple(c)))
   return a
  if 'layer0' in t:
   for i in range(8):
    if 'layer'+str(i) in t:out.alpha_composite(get(t['layer'+str(i)],i).resize(out.size,0))
   return
  faces=[]
  for e in m.get('elements',[]):
   x,y,l=e['from'];X,Y,L=e['to']
   for side,points,uv,shade in [
    ('up',[(x,Y,l),(X,Y,l),(x,Y,L)],[x,l,X,L],1),
    ('south',[(x,Y,L),(X,Y,L),(x,y,L)],[x,16-Y,X,16-y],.8),
    ('east',[(X,Y,L),(X,Y,l),(X,y,L)],[16-L,16-Y,16-l,16-y],.6)]:
    f=e['faces'].get(side)
    if not f:continue
    a,b,c,d=f.get('uv',uv)
    if a==c or b==d:continue
    im=get(f['texture'],f.get('tintindex',-1))
    if f.get('rotation'):im=im.rotate(-f['rotation'])
    if shade!=1:im=ImageEnhance.Brightness(im).enhance(shade)
    def proj(p):
     u,v,w=[q-8 for q in p]
     return [24+1.325825*(u-w),24+.662913*(u+w)-1.623798*v,1]
    A=np.array(list(map(proj,points)))
    if abs(np.linalg.det(A))<.001:continue
    mat=np.linalg.solve(A,[[a,b],[c,b],[a,d]]).T
    mask=Image.new('L',(16,16));mask.paste(255,tuple(map(round,(min(a,c),min(b,d),max(a,c),max(b,d)))))
    im=im.copy();im.putalpha(ImageChops.multiply(mask,im.getchannel('A')))
    faces.append((sum(sum(p) for p in points),im.transform(out.size,0,mat.flatten(),0)))
  for _,im in sorted(faces,key=lambda v:v[0]):out.alpha_composite(im)
 try:render(js('items/'+name)['model'])
 except (KeyError,ValueError,TypeError):pass
 if not out.getbbox():
  for v in ['item/'+name,'block/'+name,'block/'+name+'_side','block/'+name+'_top']:
   try:return tex(v).resize(out.size,0)
   except KeyError:pass
 return out
names=sorted(n[23:-5] for n in z.namelist() if n.startswith('assets/minecraft/items/') and n.endswith('.json'))
sheet=Image.new('RGBA',(N*40,N*((len(names)+39)//40)))
index={}
for i,n in enumerate(names):
 a=icon(n)
 if a.getbbox():
  sheet.paste(a,(i%40*N,i//40*N));index['minecraft:'+n]=i
 else:print(n,end=' ')
sheet.save('icons.png')
Path('icons.json').write_text(json.dumps(index),'utf8')
print(len(index))

sheet=Image.open('icons.png')
index=json.loads(Path('icons.json').read_text())
names=sorted(n[23:-5] for n in z.namelist() if n.startswith('assets/minecraft/items/') and n.endswith('.json'))
for i,n in enumerate(names):
 if 'minecraft:'+n in index or n=='air':continue
 k=n.removeprefix('waxed_')
 def load(path):return Image.open(io.BytesIO(read('textures/entity/'+path+'.png'))).convert("RGBA")
 if k.endswith('_banner'):
  a=load('banner/banner_base').crop((1,1,21,41))
  a=ImageChops.multiply(a,tex("block/"+k[:-7]+"_wool").resize(a.size,0))
 elif k.endswith('chest'):
  stage=next(('_'+s for s in ('exposed','weathered','oxidized') if k.startswith(s)),'')
  base=load('chest/'+('copper'+stage if 'copper' in k else k.split('_')[0] if '_' in k else 'normal'))
  a=Image.new("RGBA",(14,14))
  a.paste(base.crop((14,33,28,38)))
  a.paste(base.crop((14,14,28,24)),(0,4))
  a=a.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
  a.paste(base.crop((1,1,3,5)),(6,3))
 elif 'statue' in k:
  a=load('copper_golem/copper_golem'+next(('_'+s for s in ('exposed','weathered','oxidized') if k.startswith(s)),'' )).crop((8,8,16,16))
 elif k=='shield':a=load('shield/shield_base').crop((1,1,13,23))
 elif k=='decorated_pot':a=load('decorated_pot/decorated_pot_side').crop((1,0,15,16))
 elif k=='dragon_head':a=load('enderdragon/dragon').crop((128,46,144,62))
 else:
  key=k.rsplit('_',1)[0]
  a=load({'player':'player/wide/steve','wither_skeleton':'skeleton/wither_skeleton'}.get(key,key+'/'+key)).crop((8,8,16,16))
 if not a.getbbox():print(n);continue
 a=a.resize((round(42*a.width/a.height),42),0)
 sheet.paste(a,(i%40*48+(48-a.width)//2,i//40*48+3))
 index['minecraft:'+n]=i
sheet.save('icons.png')
Path('icons.json').write_text(json.dumps(index),'utf8')
print(len(index))
