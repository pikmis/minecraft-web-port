// Java 26.4 LivingEntity.baseTick: an eye block that is a bubble column
// uses the air-recovery branch even though the fluid is still water.
// This workstream covers ordinary Survival inside an upward source column.
const BUBBLE="minecraft:bubble_column",WATER="minecraft:water";

export function playerEyesInRisingBubble(t){
  if(t.creative||t.flying||t.riding||!(t.health>0))return false;
  const eyeY=t.y+t.eyeHeight;
  const state=t.bubbleColumnStateAt?.(Math.floor(t.x),Math.floor(eyeY),Math.floor(t.z));
  const fluid=state?.fluidState;
  return state?.id===BUBBLE&&state.properties==="drag=false"&&
    fluid?.id===WATER&&fluid.source===true&&fluid.amount===8&&t.inWater(eyeY);
}
