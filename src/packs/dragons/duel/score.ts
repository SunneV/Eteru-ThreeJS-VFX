import {dice} from '../../../core/formKit/index.js'

// The score of the duel of the summons at 150 beats a minute: a beat is .4 s, a
// bar 1.6 s. Every blow falls on a beat of the song it is told to, and nothing
// stands still between two of them. All moments are seconds of the story; the
// take opens with two pieces of its own middle, see `storyAt`.
export const BEAT=.4,BAR=1.6
export const DUEL={take:166.4,
  // The two mages fight alone: bolts on a ward, comets on a ward, a line of fire
  // against a line of lightning over the water, both spells meet.
  bolts:3.2,comets:6.4,lines:8,meetsA:12.8,
  // They write: a sign on every beat, the storm half a beat later. The signs tear
  // themselves out of the lake, three greater rings are built, the greatest two
  // touch and drive each other. All light runs in, dark.
  writes:12.8,tears:17.6,builds:20,meets:23.2,hushes:28.6,
  // Before the mages, under the clouds, two doors look down at the lake. On one
  // beat both fall out of them, throw their wings open a man's height over the
  // water and shoot up again, round each other, and strike twice on their way.
  bird:29.2,dragon:29.2,climbA:33.4,climbB:35,
  // Face to face. They part, come in low from both ends of the lake and cut it
  // open: both cuts run at each other and meet.
  faces:36,cries:36,parts:38.8,slices:40.8,first:42,
  // Balls of fire hunt the dragon over the water, its answer hunts the bird.
  showers:43.6,answers:45.4,rushes:47.6,
  // Three blows at full speed.
  hitA:48.4,hitB:51.6,hitC:54.8,
  // Burning feathers, through them, the needle after the bird, her flame, the storm out of the clouds.
  rains:55.6,pierces:61.2,sweeps:62.8,swept:66.8,flames:67.6,breaks:70.8,storms:71.2,
  // Five blows in a bar and a half, claw in claw, into the lake.
  five:74.4,locks:77.6,crash:84,
  // Beam after beam, then as far apart as the valley allows.
  duels:90.4,gathers2:96.8,
  // Both rivers open and wind themselves into a whirl, the second gear, all of it goes off. Silence.
  widens:103.2,gears:116,bursts:122.4,
  // Both come back greater.
  reborn:125.6,drinks:128.8,again:132,winds:138.4,
  // Through the clouds, apart, and the last rush.
  above:151.2,last:160.8,
  // One light.
  fades:162.2,one:164,ends:166.4}
// The take opens with both of them breast to breast, two of the five blows and a piece of the whirl:
// who is here has to be seen before anything flashes. [second of the take, second of the story]
export const HOOK=[[0,80.18],[.6,76.07],[1.6,116],[3.2,3.2]]
// On the last blow the world stands still for one beat, a hair before both touch:
// the picture turns to ink, and only then it goes off. What that costs is taken
// back little by little while it grows quiet, so the end stays where it was.
export const HOLD=BEAT,STOP=DUEL.last-.015
const heldBack=t=>t<STOP?t:t<STOP+HOLD?STOP:t-HOLD*(1-eased(DUEL.last+2.2,DUEL.ends-.4,t))
export const plainAt=t=>{const [from,at]=HOOK.findLast(h=>t>=h[0])??HOOK[0];return heldBack(t-from+at)}
// How far that beat has run at a second of the take, 0 to 1, or -1.
export const stillAt=t=>t>=STOP&&t<STOP+HOLD?(t-STOP)/HOLD:-1
// The second of the take, past its opening, at which the even clock shows T.
export function filmAt(T){if(T<=STOP)return T;let a=STOP+HOLD,b=DUEL.ends+1;for(let i=0;i<40;i++){const m=(a+b)/2;if(heldBack(m)<T)a=m;else b=m}return (a+b)/2}
// Around a great blow time runs softly slower, and what it lost there it takes
// back before and after: a bell without a corner, never a stop. On the blow
// itself it is always on the beat. [second, how much of the pace is lost, how wide].
const {bird:B0,climbA:K1,climbB:K2,first:F0,meetsA:M0,hitA:A1,hitB:A2,hitC:A3,pierces:A4,breaks:A5,locks:L0,crash:C0,widens:W0,gears:G0,bursts:U0,reborn:R0,again:N0,winds:I0,last:Z0}=DUEL
const SLOWS=[[M0,.34,.34],[B0,.26,.32],[B0+1.6,.44,.36],[K1,.26,.30],[K2,.28,.30],[F0,.40,.40],[A1,.46,.40],[A2,.42,.40],[A3,.44,.40],[A4,.36,.36],[A5,.34,.36],[L0,.30,.40],[C0,.46,.46],[W0,.34,.42],[G0,.34,.42],[U0,.46,.46],[R0,.36,.42],[N0+1.6,.40,.36],[N0+4.8,.42,.38],[I0,.30,.36],[Z0,.20,.34]]
export function softened(T){
  let late=0
  for(const [at,k,wide] of SLOWS){const x=(T-at)/wide;if(x>-3.4&&x<3.4)late+=k*wide*x*Math.exp(-x*x)}
  return T-late
}
// What sways on and on keeps the swing the marks round it were set for.
export const phased=T=>T-3.2
export const storyAt=t=>softened(plainAt(t))
// The second of the take at which the story, past its opening, has come to T.
export function takeAt(T){let a=T-.3,b=T+.3;for(let i=0;i<30;i++){const m=(a+b)/2;if(softened(m)<T)a=m;else b=m}return filmAt((a+b)/2)}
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
// Where they fight: the two mages stay behind, seen between them small and far off,
// with the storm that both raise between those and the lens. All ways of the fight
// are told from its own middle, this far before the mages. Over the clouds, where
// nobody sees the lake, it moves back over them: there it ends.
export const FIELD=96
export const fieldAt=T=>FIELD*(1-swayed(DUEL.above-.6,DUEL.above+2.6,T))
// The mages never stop: every bar one of them strikes at the other's ward.
export const FEUD=[]
for(let t=34.8,k=0;t<DUEL.above-1;t+=1.6,k++)if(t<DUEL.crash-1||t>DUEL.crash+3&&t<DUEL.bursts-1.7||t>DUEL.reborn+3)FEUD.push({t,s:k%2})
// The second pair of doors: what the wheels on the lake grind off each other shoots
// up at the clouds, stones are torn along with it and lock into rings there. When
// each opens; how long after their birth both brake over the lake, on the fourth
// beat; and when the rings break: on their wings.
export const SKY={spouts:DUEL.meets+BEAT*5,spent:DUEL.meets+BEAT*9.5,opens:[DUEL.bird-2.4,DUEL.bird-2.2],brakes:BEAT*4,breaks:DUEL.bird+BEAT*4+.12}
// How much of the pillar between both pairs stands.
export const spoutOf=T=>eased(SKY.spouts,SKY.spouts+.06,T)*(1-eased(SKY.spent-.8,SKY.spent,T))
// The way from the middle of the ward of side `s` to the place its blow number `i` meets.
export const metAt=(s,i,out)=>out.set(s?-.8:.8,.55*Math.sin(i*2.4+1),.55*Math.cos(i*2.4+1)).normalize()
export const held=x=>Math.min(1,Math.max(0,x))
export const eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
// The same for a mass: it also takes up speed softly.
export const swayed=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*u*(u*(u*6-15)+10)}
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
