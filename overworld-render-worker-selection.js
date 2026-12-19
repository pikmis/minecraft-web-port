// Java 26.4 VoxelShape edge rule and line ribbon, limited here to the selected FenceBlock.
// Uses the port's existing outline boxes, not fence render meshes or collision geometry.
export function fenceOutlineEdges(boxes){
  const grid=[0,1,2].map(a=>[...new Set(boxes.flatMap(b=>[b[a],b[a+3]]))].sort((a,b)=>a-b));
  const size=grid.map(g=>g.length-1);
  if(size.some(n=>n<1))return [];
  const address=([x,y,z])=>(z*size[1]+y)*size[0]+x;
  const full=new Uint8Array(size[0]*size[1]*size[2]);
  for(let z=0;z<size[2];z++)for(let y=0;y<size[1];y++)for(let x=0;x<size[0];x++){
    const c=[x,y,z],p=grid.map((g,a)=>(g[c[a]]+g[c[a]+1])*.5);
    full[address(c)]=Number(boxes.some(b=>p.every((v,a)=>v>b[a]&&v<b[a+3])));
  }
  const lines=[];
  // AxisCycle.NONE, FORWARD, BACKWARD in DiscreteVoxelShape.forAllAxisEdges.
  for(const [a,b,c] of [[0,1,2],[2,0,1],[1,2,0]]){
    const point=(i,j,k)=>{const p=[];p[a]=i;p[b]=j;p[c]=k;return p;};
    const endpoint=(i,j,k)=>point(i,j,k).map((v,a)=>grid[a][v]);
    for(let i=0;i<=size[a];i++)for(let j=0;j<=size[b];j++){
      let start=-1;
      for(let k=0;k<=size[c];k++){
        let n=0,parity=0;
        if(k<size[c])for(let u=0;u<2;u++)for(let v=0;v<2;v++){
          const p=point(i+u-1,j+v-1,k);
          if(p.every((q,a)=>q>=0&&q<size[a])&&full[address(p)]){n++;parity^=u^v;}
        }
        if(n===1||n===3||(n===2&&parity===0)){if(start<0)start=k;}
        else if(start>=0){lines.push(endpoint(i,j,start).concat(endpoint(i,j,k)));start=-1;}
      }
    }
  }
  return lines;
}
const selectionContexts=new WeakMap();
const vertex="#version 300 es\nprecision highp float;\nlayout(location=0) in vec3 point;\nlayout(location=1) in vec3 direction;\nlayout(location=2) in float side;\nuniform vec3 blockFromEye,right,up,forward;\nuniform mat4 motion;\nuniform float aspect,slope,lineWidth;\nuniform vec2 screen;\nout vec2 fogDistance;\nvec4 project(vec3 p){\n  vec3 camera=(motion*vec4(dot(p,right),dot(p,up),-dot(p,forward),1.)).xyz;\n  // ProjectionType.PERSPECTIVE's layering offset and rendertype_lines.vsh VIEW_SHRINK.\n  camera*=(1.-1./4096.)*(1.-1./256.);\n  return vec4(camera.x/(aspect*slope),camera.y/slope,-camera.z-.1,-camera.z);\n}\nfloat safeW(float v){return abs(v)<.00001?(v<0.?-.00001:.00001):v;}\nvoid main(){\n  vec3 p=blockFromEye+point;\n  vec4 a=project(p),b=project(p+direction);\n  vec2 step=(b.xy/safeW(b.w)-a.xy/safeW(a.w))*screen;\n  vec2 offset=vec2(-step.y,step.x)/max(.00001,length(step))*lineWidth/screen;\n  if(offset.x<0.)offset=-offset;\n  gl_Position=a;gl_Position.xy+=side*offset*a.w;\n  fogDistance=vec2(length(p),max(length(p.xz),abs(p.y)));\n}\n";
const fragment="#version 300 es\nprecision highp float;\nin vec2 fogDistance;\nuniform vec4 fogBounds;\nuniform vec3 fogColor;\nout vec4 color;\nvoid main(){\n  vec2 weight=clamp((fogDistance-fogBounds.xz)/max(vec2(.0001),fogBounds.yw-fogBounds.xz),0.,1.);\n  color=vec4(fogColor*max(weight.x,weight.y),102./255.);\n}\n";
function makeSelection(gl){
  const program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){
      const message=gl.getShaderInfoLog(sh);gl.deleteShader(sh);gl.deleteProgram(program);throw Error(message);
    }
    gl.attachShader(program,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    const message=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(message);
  }
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,1,24]]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,offset);
  }
  const names=["blockFromEye","right","up","forward","motion","aspect","slope","screen","lineWidth","fogBounds","fogColor"];
  const u=Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(program,n)]));
  return {program,vao,buffer,u,key:null,count:0};
}
export function drawFenceSelection(scene,boxes,{target,eye,right,up,forward,motion,slope,aspect,bounds,fog,far}){
  if(!boxes?.length)return;
  const gl=scene.gl,oldBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  try{
    let s=selectionContexts.get(gl);
    if(!s){s=makeSelection(gl);selectionContexts.set(gl,s);}
    const {program,vao,u}=s,key=boxes.map(b=>b.join(",")).join(";");
    gl.bindVertexArray(vao);
    if(key!==s.key){
      const verts=[];
      for(const e of fenceOutlineEdges(boxes)){
        const a=e.slice(0,3),b=e.slice(3),dir=b.map((v,i)=>Math.sign(v-a[i]));
        // RenderSystem.sharedSequentialLines: a+,a-,b+,b-,b+,a-.
        for(const i of [0,1,2,3,2,1])verts.push(...(i<2?a:b),...dir,i%2?-1:1);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,s.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STREAM_DRAW);
      s.count=verts.length/7;s.key=key;
    }
    gl.useProgram(program);
    gl.uniform3fv(u.blockFromEye,target.map((v,i)=>v-eye[i]));
    gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);gl.uniform3fv(u.forward,forward);
    gl.uniformMatrix4fv(u.motion,false,motion.toFloat32Array());
    gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.slope,slope);
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    gl.uniform2f(u.screen,w,h);gl.uniform1f(u.lineWidth,Math.max(2.5,w/1920*2.5));
    gl.uniform4f(u.fogBounds,bounds[0],bounds[1],far-Math.min(64,Math.max(4,far*.1)),far);
    gl.uniform3fv(u.fogColor,fog);
    // Called in terrain's depth-tested translucent pass; leave depth/blend/FBO untouched.
    gl.drawArrays(gl.TRIANGLES,0,s.count);
  }finally{
    gl.bindBuffer(gl.ARRAY_BUFFER,oldBuffer);gl.bindVertexArray(scene.vao);gl.useProgram(scene.program);
  }
}
