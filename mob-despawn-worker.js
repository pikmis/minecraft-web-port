// Java 26.4 Mob.checkDespawn makes no distinction for a regular spawn egg.
// Extend only the already implemented hard-distance rule, for a plain zombie
// created by the run-of-the-mill block use of a zombie egg.
export function zombieEggUsesFarDespawn(id,m){
  return m.species==="zombie"&&id.startsWith("egg:")&&!m.riding;
}
