// Shield durability only: BlocksAttacks.ItemDamageFunction -> ItemStack.hurtAndBreak
// -> EnchantmentHelper.processDurabilityChange -> vanilla Unbreaking RemoveBinomial.
const cf=(c,k)=>c?.["minecraft:"+k]??c?.[k];
const F=Math.fround,spares=new WeakMap();
const finite=(n,otherwise)=>typeof n==="number"&&Number.isFinite(n)?n:otherwise;
function gaussian(rng){
  if(spares.has(rng)){const v=spares.get(rng);spares.delete(rng);return v;}
  let x,y,s;
  do{x=2*rng()-1;y=2*rng()-1;s=x*x+y*y;}while(s===0||s>=1);
  const a=Math.sqrt(-2*Math.log(s)/s);spares.set(rng,y*a);return x*a;
}
export function rawShieldWear(c,blockedDamage){
  const blocks=cf(c,"blocks_attacks"),rule=blocks?.item_damage;
  // The actual stock shield supplies (3,1,1); the BlocksAttacks codec's default
  // if a replacement component omits item_damage is (1,0,1).
  const threshold=F(finite(rule?.threshold,blocks?1:3)),base=F(finite(rule?.base,blocks?0:1)),factor=F(finite(rule?.factor,1));
  const dmg=F(blockedDamage);
  return dmg<threshold?0:Math.max(0,Math.floor(F(base+F(factor*dmg))));
}
export function shieldItemWear(c,blockedDamage,rng=Math.random,nextGaussian=gaussian){
  if(cf(c,"unbreakable")!=null&&cf(c,"unbreakable")!==false)return 0;
  let amount=rawShieldWear(c,blockedDamage);
  if(!amount)return 0;
  const ench=cf(c,"enchantments"),levels=ench?.levels??ench;
  const lv=Math.min(255,Math.max(0,Math.trunc(finite(levels?.["minecraft:unbreaking"]??levels?.unbreaking,0))));
  if(!lv)return amount;
  // A shield is enchantable/durability but is not enchantable/armor.
  const p=F(lv/(lv+1)),keep=F(1-p),mean=F(amount*p);
  if(amount>128&&mean>=20&&F(amount*keep)>=20){
    const removed=Math.round(Math.floor(mean)+nextGaussian(rng)*Math.sqrt(F(mean*keep)));
    return amount-Math.min(amount,Math.max(0,removed));
  }
  let remaining=amount;
  for(let i=0;i<amount;i++)if(rng()<p)remaining--;
  return remaining;
}
