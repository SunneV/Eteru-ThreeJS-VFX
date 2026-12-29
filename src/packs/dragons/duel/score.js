import {dice} from '../../../core/formKit/index.js'

// The score of the duel of the summons at 150 beats a minute: a beat is .4 s, a
// bar 1.6 s. Every blow falls on a beat and nothing lasts longer than two bars.
// All moments are seconds of the story; the take opens with a piece of its own
// middle, see `storyAt`.
export const BEAT=.4,BAR=1.6
export const DUEL={take:44.8,
  // The two mages write: a sign on every beat, the storm half a beat later.
  writes:1.6,
  // The signs tear themselves out of the lake and lock into a ring.
  tears:6.4,
  // Three greater rings are built, each 1.618 times as wide as the last.
  builds:9.6,
  // The greatest two touch and drive each other. All light runs in, dark.
  meets:12.8,hushes:15.5,
  // Out of the wheels: the bird, a bar later the dragon.
  bird:16,dragon:17.6,stops:19.2,cries:19.8,
  // At each other, past each other, the needle that misses, the claws.
  charges:22.4,passes:23.2,misses:25.6,above:26.4,falls:27.2,locks:27.9,parts:28.8,
  // The needles meet, open to rivers, the ball goes to and fro and goes off.
  draws:29.2,spits:30.8,widens:32,cracks:34.4,bursts:36,
  // Both climb, fold their wings and fall into each other.
  climbs:37.6,folds:39.2,blacks:40,hits:40.8,fades:42,ends:44.8,
  hook:32.3}
export const storyAt=T=>T<BAR?DUEL.hook+T:T
// Pitch radius of the greatest rings: the mages stand this far from the middle,
// so the teeth of both rings meet in it. The others follow by the golden ratio.
export const GOLD=1.618034,PITCH=14.56,SIGNS=12
export const RINGS=[
  {radius:PITCH/GOLD**3,wide:1.5,thick:.40,sectors:SIGNS},
  {radius:PITCH/GOLD**2,wide:.93,thick:.42,sectors:16},
  {radius:PITCH/GOLD,wide:1.24,thick:.58,sectors:24},
  // Its teeth reach .45 past the pitch circle.
  {radius:PITCH-1.30,wide:1.70,thick:.92,sectors:32,teeth:.9}
]
export const held=x=>Math.min(1,Math.max(0,x))
export const eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
export const mix=(a,b,u)=>a+(b-a)*u
// A blow that dies out: 1 at `at`, gone after a few `lasts`.
export const struck=(at,lasts,T)=>T<at?0:Math.exp(-(T-at)/lasts)
// All light has run out of the wheels and nothing is born yet.
export const dark=T=>eased(DUEL.hushes-.1,DUEL.hushes+.1,T)*(1-eased(DUEL.bird-.05,DUEL.bird,T))
// The smoke of the two greatest blows is torn away after a second: both have to
// come out of it, and the night has to be open when only one light is left.
export const clears=age=>age+4*Math.max(0,age-1.1)**1.5
// What the seed decides: which signs are written and in which order, which way
// the wheels turn, how the light runs.
export const planOf=seed=>{
  const roll=dice(seed,7)
  const order=()=>{const list=Array.from({length:SIGNS},(_,i)=>i);for(let i=SIGNS-1;i>0;i--){const k=roll.int(0,i);[list[i],list[k]]=[list[k],list[i]]}return list}
  return {roll,seed,turn:roll.sign(),orders:[order(),order()],pattern:roll.range(0,40),spiral:roll.range(0,6.2832),size:1,path:1,direction:1}
}
// When sign number `i` of a side is written, torn out and locked.
export const signAt=(i,storm)=>({lit:DUEL.writes+BEAT*i+(storm?BEAT/2:0),torn:DUEL.tears+BEAT/2*i,locks:DUEL.tears+BEAT*2+BEAT/2*i})
