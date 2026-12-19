// The 26.4 entity outline path: textured geometry mask, Sobel, X/Y radius-2, then RGB-only alpha blit.
// FBOs are allocated only when a living mob has the existing spectral Glowing status.
const glowState=new WeakMap(),zero=new Float32Array(4);
const maskVS=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 uvLayer;
uniform vec3 eye,right,up,forward;
uniform mat4 viewMotion;
uniform float slope,aspect;
out vec2 uv;
flat out float layer;
void main(){
  vec3 d=point-eye;
  vec3 p=(viewMotion*vec4(dot(d,right),dot(d,up),-dot(d,forward),1.)).xyz;
  gl_Position=vec4(p.x/(aspect*slope),p.y/slope,-p.z-.1,-p.z);
  uv=uvLayer.xy;layer=uvLayer.z;
}`;
const maskFS=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2DArray mobs,decoration,blocks,blocks2;
in vec2 uv;
flat in float layer;
out vec4 outColor;
float blockAlpha(){
  ivec2 size=textureSize(blocks,0).xy;
  ivec2 p=clamp(ivec2(floor(uv*vec2(size))),ivec2(0),size-1);
  int i=int(layer+.5);
  return i<2048?texelFetch(blocks,ivec3(p,i),0).a:texelFetch(blocks2,ivec3(p,i-2048),0).a;
}
void main(){
  if(layer<0.)discard;
  float alpha=layer>=20000.?texture(decoration,vec3(uv,layer-20000.)).a:
    layer>=10000.?texture(mobs,vec3(uv,layer-10000.)).a:blockAlpha();
  if(alpha==0.)discard;
  outColor=vec4(1.);
}`;
const screenVS=`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}
`;
const screenHead=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D src;
out vec4 outColor;
vec4 readAt(ivec2 p){return texelFetch(src,clamp(p,ivec2(0),textureSize(src,0)-1),0);}
`;
const sobelFS=screenHead+`
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  vec4 c=readAt(p),l=readAt(p+ivec2(-1,0)),r=readAt(p+ivec2(1,0)),
    u=readAt(p+ivec2(0,1)),d=readAt(p+ivec2(0,-1));
  float edge=min(1.,abs(c.a-l.a)+abs(c.a-r.a)+abs(c.a-u.a)+abs(c.a-d.a));
  outColor=vec4((c.rgb*c.a+l.rgb*l.a+r.rgb*r.a+u.rgb*u.a+d.rgb*d.a)*.2,edge);
}`;
const blurFS=screenHead+`
uniform ivec2 dir;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);vec4 sum=vec4(0.);
  // Java bilinear taps at -1.5, +.5, and half of +2 give five .5 weights.
  for(int i=-2;i<=2;++i)sum+=readAt(p+i*dir);
  outColor=vec4(sum.rgb*.2,sum.a*.5);
}`;
const blitFS=screenHead+`
uniform ivec2 origin;
void main(){outColor=readAt(ivec2(gl_FragCoord.xy)-origin);}
`;
function program(gl,vert,frag,names){
  const p=gl.createProgram();
  for(const [kind,text] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return {p,u:Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]))};
}
function create(gl){
  return {mask:program(gl,maskVS,maskFS,["eye","right","up","forward","viewMotion","slope","aspect","mobs","decoration","blocks","blocks2"]),
    edge:program(gl,screenVS,sobelFS,["src"]),blur:program(gl,screenVS,blurFS,["src","dir"]),blit:program(gl,screenVS,blitFS,["src","origin"]),
    vao:gl.createVertexArray(),textures:[gl.createTexture(),gl.createTexture()],fbo:[gl.createFramebuffer(),gl.createFramebuffer()],w:0,h:0};
}
function ensureSize(gl,s,w,h){
  if(s.w===w&&s.h===h)return;
  for(let i=0;i<2;i++){
    gl.bindTexture(gl.TEXTURE_2D,s.textures[i]);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,s.fbo[i]);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,s.textures[i],0);
    if(gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Entity outline framebuffer incomplete");
  }
  s.w=w;s.h=h;
}
export function drawSpectralGlow(world,{eye,right,up,forward,motion,slope,aspect}){
  const {gl,animals}=world,spans=animals.spectralGlowSpans;
  if(!spans?.length||gl.isContextLost())return;
  // Terrain.draw has just disabled depth, culling and blending and restored
  // the depth mask. A paused frame can already have a different target bound.
  const target=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),vp=gl.getParameter(gl.VIEWPORT),
    active=gl.getParameter(gl.ACTIVE_TEXTURE),prevBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),
    prevVao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),prevProgram=gl.getParameter(gl.CURRENT_PROGRAM),
    blend=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(p=>gl.getParameter(p));
  const [ox,oy,w,h]=vp;if(!w||!h)return;
  gl.activeTexture(gl.TEXTURE0);const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
  try{
    let s=glowState.get(gl);if(!s||!gl.isProgram(s.mask.p)){s=create(gl);glowState.set(gl,s);}
    ensureSize(gl,s,w,h);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,s.fbo[0]);gl.viewport(0,0,w,h);
    gl.clearBufferfv(gl.COLOR,0,zero);
    gl.useProgram(s.mask.p);gl.bindVertexArray(s.vao);gl.bindBuffer(gl.ARRAY_BUFFER,animals.buffer);
    gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);
    for(const [k,v] of Object.entries({eye,right,up,forward}))gl.uniform3fv(s.mask.u[k],v);
    gl.uniformMatrix4fv(s.mask.u.viewMotion,false,motion.toFloat32Array());
    gl.uniform1f(s.mask.u.slope,slope);gl.uniform1f(s.mask.u.aspect,aspect);
    for(const [k,unit] of Object.entries({mobs:12,decoration:11,blocks:0,blocks2:10}))gl.uniform1i(s.mask.u[k],unit);
    for(const [start,count] of spans)gl.drawArrays(gl.TRIANGLES,start,count);
    gl.disableVertexAttribArray(0);gl.disableVertexAttribArray(1);
    // The mask deliberately has no depth attachment and never reads world
    // depth. The post passes ping-pong through RGBA8 like the Java chain.
    const pass=(shader,input,output)=>{
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,output);gl.bindTexture(gl.TEXTURE_2D,input);
      gl.useProgram(shader.p);gl.uniform1i(shader.u.src,0);
    };
    pass(s.edge,s.textures[0],s.fbo[1]);gl.drawArrays(gl.TRIANGLES,0,3);
    pass(s.blur,s.textures[1],s.fbo[0]);gl.uniform2i(s.blur.u.dir,1,0);gl.drawArrays(gl.TRIANGLES,0,3);
    pass(s.blur,s.textures[0],s.fbo[1]);gl.uniform2i(s.blur.u.dir,0,1);gl.drawArrays(gl.TRIANGLES,0,3);
    // Java copies swap to the outline target unchanged, then blends it.
    // Blending swap directly is equivalent, and alpha stays the scene alpha.
    pass(s.blit,s.textures[1],target);gl.uniform2i(s.blit.u.origin,ox,oy);gl.viewport(...vp);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }finally{
    gl.disable(gl.BLEND);gl.blendFuncSeparate(...blend);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);gl.viewport(...vp);
    gl.bindTexture(gl.TEXTURE_2D,oldTexture);gl.activeTexture(active);
    gl.bindBuffer(gl.ARRAY_BUFFER,prevBuffer);gl.bindVertexArray(prevVao);gl.useProgram(prevProgram);
  }
}
