import {dice} from '../../../core/formKit/index.js'

// The score of the duel of the summons at 150 beats a minute: a beat is .4 s, a
// bar 1.6 s. Every blow falls on a beat of the song it is told to, and nothing
// stands still between two of them. All moments are seconds of the story; the
// take opens with two pieces of its own middle, see `storyAt`.
export const BEAT=.4,BAR=1.6
export const DUEL={take:169.6,
  // The two mages fight alone: bolts on a ward, comets on a ward, a line of fire
  // against a line of lightning over the water, both spells meet.
  bolts:3.2,comets:6.4,lines:8,meetsA:12.8,
  // They write: a sign on every beat, the storm half a beat later. The signs tear
  // themselves out of the lake, three greater rings are built, the greatest two
  // touch and drive each other. All light runs in, dark.
  writes:12.8,tears:17.6,builds:20,meets:23.2,hushes:28.6,
  // Out of the depth of the wheels: the bird, which shows itself before its door
  // and flies a round over the valley, and six bars later the dragon.
  bird:29.2,dragon:38.8,
  // Face to face, a hundred metres apart.
  faces:45.2,cries:45.8,rushes:50.8,
  // Three blows at full speed.
  hitA:51.6,hitB:54.8,hitC:58,
  // Burning feathers, through them, the needle after the bird, her flame, the storm out of the clouds.
  rains:58.8,pierces:64.4,sweeps:66,swept:70,flames:70.8,breaks:74,storms:74.4,
  // Five blows in a bar and a half, claw in claw, into the lake.
  five:77.6,locks:80.8,crash:87.2,
  // Beam after beam, then as far apart as the valley allows.
  duels:93.6,gathers2:100,
  // Both rivers open and wind themselves into a whirl, the second gear, all of it goes off. Silence.
  widens:106.4,gears:119.2,bursts:125.6,
  // Both come back greater.
  reborn:128.8,drinks:132,again:135.2,winds:141.6,
  // Through the clouds, apart, and the last rush.
  above:154.4,rushes2:160.8,last:164,
  // One light.
  fades:165.4,one:167.2,ends:169.6}
// The take opens with both of them breast to breast, two of the five blows and a piece of the whirl:
// who is here has to be seen before anything flashes. [second of the take, second of the story]
export const HOOK=[[0,83.38],[.6,79.27],[1.6,119.2],[3.2,3.2]]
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
const {bird:B0,dragon:D0,meetsA:M0,hitA:A1,hitB:A2,hitC:A3,pierces:A4,breaks:A5,locks:L0,crash:C0,widens:W0,gears:G0,bursts:U0,reborn:R0,again:N0,winds:I0,last:Z0}=DUEL
const SLOWS=[[M0,.34,.34],[B0,.28,.34],[D0,.28,.34],[A1,.46,.40],[A2,.42,.40],[A3,.44,.40],[A4,.36,.36],[A5,.34,.36],[L0,.30,.40],[C0,.46,.46],[W0,.34,.42],[G0,.34,.42],[U0,.46,.46],[R0,.36,.42],[N0+1.6,.40,.36],[N0+4.8,.42,.38],[I0,.30,.36],[Z0,.20,.34]]
export function softened(T){
  let late=0
  for(const [at,k,wide] of SLOWS){const x=(T-at)/wide;if(x>-3.4&&x<3.4)late+=k*wide*x*Math.exp(-x*x)}
  return T-late
}
// What sways on and on keeps the swing the marks round it were set for.
export const phased=T=>T-6.4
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
// The second pair of wheels: what the first two grind off each other shoots up at
// the clouds, stones are torn along with it and lock into wheels there. When each
// of its doors opens; how long after its birth one brakes over the lake, on the
// third beat; and when the wheels break: on the wings of the dragon.
export const SKY={spouts:DUEL.meets+BEAT*5,spent:DUEL.meets+BEAT*9.5,opens:[DUEL.bird-2.3,DUEL.dragon-2.8],brakes:BEAT*3,breaks:DUEL.dragon+BEAT*3}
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
