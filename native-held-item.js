// Static generated item silhouette, following the original 26.4 sprite edge spans.
const faces={down:[4,0,1,5],up:[2,6,7,3],north:[3,1,0,2],
  south:[6,4,5,7],west:[2,0,4,6],east:[7,5,1,3]};
const tri=[0,1,2,2,3,0];
export function generatedHandMesh(rgba,w,h,layer){
  if(w<=0||h<=0||rgba.length!==w*h*4)throw Error("Invalid generated hand sprite");
  const mesh=[],sx=16/w,sy=16/h;
  const visible=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&rgba[(x+y*w)*4+3]>0;
  function paint(from,to,dir,uv,shade=1){
    const [x,y,z]=from,[X,Y,Z]=to,[u,v,U,V]=uv;
    for(const i of tri){
      const k=faces[dir][i];
      mesh.push([(k&1?X:x)/16-.5,(k&2?Y:y)/16-.5,(k&4?Z:z)/16-.5,
        (i>=2?U:u)/16,(i===1||i===2?V:v)/16,layer,shade]);
    }
  }
  paint([0,0,7.51],[16,16,8.49],"south",[0,0,16,16]);
  paint([0,0,7.51],[16,16,8.49],"north",[16,0,0,16]);
  function scan(major,minor,attached,emit){
    for(let a=0;a<major;a++){
      let first=-1;
      for(let b=0;b<=minor;b++){
        if(b<minor&&attached(a,b)){if(first<0)first=b;}
        else if(first>=0){emit(a,first,b-1);first=-1;}
      }
    }
  }
  function row(side,delta,shade){
    scan(h,w,(y,x)=>visible(x,y)&&!visible(x,y+delta),(y,lo,hi)=>{
      const Y=16-(y+(delta>0?1:0))*sy;
      paint([lo*sx,Y,7.5],[(hi+1)*sx,Y,8.5],side,[(lo+.01)*sx,(y+.01)*sy,(hi+.99)*sx,(y+.99)*sy],shade);
    });
  }
  function column(side,delta){
    scan(w,h,(x,y)=>visible(x,y)&&!visible(x+delta,y),(x,lo,hi)=>{
      const X=(x+(delta>0?1:0))*sx;
      paint([X,16-lo*sy,7.5],[X,16-(hi+1)*sy,8.5],side,[(x+.01)*sx,(hi+.99)*sy,(x+.99)*sx,(lo+.01)*sy],.6);
    });
  }
  row("up",-1,1);row("down",1,.5);
  column("east",-1);column("west",1);
  return mesh;
}

