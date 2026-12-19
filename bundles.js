export const isBundle=id=>id==="minecraft:bundle"||!!id?.endsWith("_bundle");
export const contents=stack=>stack?.components?.bundle_contents??[];
export function shownCount(n){
  return Math.min(n,(n>12?11:12)-(4-n%4)%4);
}
// Vanilla tooltip selection is runtime state of the hovered stack, not a component.
const bundleSelections=new WeakMap();
export function selectedBundleItem(stack){
  return bundleSelections.get(stack?.components)??-1;
}
export function clearSelectedBundleItem(stack){
  bundleSelections.delete(stack?.components);
}
export function bundleWheelHandler(){
  let x=0,y=0;
  const accumulate=(a,b)=>(a!==0&&Math.sign(a)!==Math.sign(b)?0:a)+b;
  return (stack,scrollX,scrollY)=>{
    const shown=shownCount(contents(stack).length);
    if(!shown)return false;
    if(!Number.isFinite(scrollX)||!Number.isFinite(scrollY))return true;
    x=accumulate(x,scrollX);y=accumulate(y,scrollY);
    const stepX=Math.trunc(x),stepY=Math.trunc(y);
    if(!stepX&&!stepY)return true;
    x-=stepX;y-=stepY;
    const prev=selectedBundleItem(stack),wheel=stepY||-stepX;
    const current=(Math.max(-1,prev-Math.sign(wheel))+shown)%shown;
    if(current!==prev)bundleSelections.set(stack.components,current);
    return true;
  };
}
export function bundleWeight(stack,limit){
  if(isBundle(stack.id))return 4+contents(stack).reduce((n,s)=>n+s.n*bundleWeight(s,limit),0);
  return stack.components?.bees?.length?64:64/limit(stack.id);
}
export function takeBundle(stack){
  const items=contents(stack);
  if(!items.length)return null;
  const i=selectedBundleItem(stack);
  clearSelectedBundleItem(stack);
  delete stack.components.bundle_selected;
  return items.splice(i>=0&&i<items.length?i:0,1)[0];
}
export function insertBundle(stack,other,limit){
  if(other.id.endsWith("shulker_box"))return 0;
  const free=68-bundleWeight(stack,limit);
  const n=Math.min(other.n,Math.floor(free/bundleWeight(other,limit)));
  if(n<=0)return 0;
  const c=stack.components??={},items=c.bundle_contents??=[];
  const i=items.findIndex(v=>v.id===other.id&&(v.damage||0)===(other.damage||0)&&
    JSON.stringify(v.components??null)===JSON.stringify(other.components??null)&&limit(v.id)>1);
  const item=i<0?{...other,n:0}:items.splice(i,1)[0];
  item.n+=n;other.n-=n;
  items.unshift(item);
  delete c.bundle_selected;
  return n;
}
export function dropBundle(t,p){
  const stack=p.left?t.equipment[4]:{components:t.components[p.slot]};
  const item=takeBundle(stack);
  if(!item)return false;
  // Native BundleItem passes the whole removed stack to one LivingEntity.drop call.
  throwStack(t,item,true);
  t.localSound("item.bundle.drop_contents",[t.x,t.y,t.z],1,1);
  return true;
}
export function throwStack(t,item,wholeStack=false){
  const yaw=t.yaw*Math.PI/180,pitch=t.pitch*Math.PI/180;
  const size=wholeStack&&item.n>0?1:item.n;
  for(let i=0;i<size;i++)t.drops.push({id:item.id,damage:item.damage,components:item.components,
    ...(wholeStack&&item.n>1?{n:item.n}:{}),
    x:t.x,y:t.y+t.eyeHeight-.3,z:t.z,dx:-Math.sin(yaw)*Math.cos(pitch)*.3,
    dy:.1-Math.sin(pitch)*.3,dz:Math.cos(yaw)*Math.cos(pitch)*.3,
    age:0,pickupDelay:40,bob:Math.random()*Math.PI*2});
}
