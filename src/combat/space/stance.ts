// The staged battles fly like one of the plain formations. How many guns a
// ship brings, and how much each side can take, decides who is left.
const staged={
  line:{pose:'line',focus:2,left:1.3,right:.47},
  titans:{pose:'broadside',guns:3,left:1.9,right:.92},
  armada:{pose:'line',focus:3,left:1.25,right:.6},
  laststand:{pose:'line',left:1.45,right:.52}
}
export const poseOf=c=>staged[c.tactic]?.pose??c.tactic
export const gunsOf=c=>staged[c.tactic]?.guns??1
// A fleet that concentrates its fire breaks the enemy line in one place.
// The first round still answers every opponent.
export const focusOf=(c,count,round)=>round?Math.min(count,staged[c.tactic]?.focus??count):count
export const enduranceOf=(c,left)=>staged[c.tactic]?.[left?'left':'right']??1
