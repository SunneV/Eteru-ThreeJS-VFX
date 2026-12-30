import {dice} from '../../../core/formKit/index.js'

// The score of the duel of the summons at 150 beats a minute: a beat is .4 s, a
// bar 1.6 s. Every blow falls on a beat of the song it is told to, and nothing
// stands still between two of them. All moments are seconds of the story; the
// take opens with two pieces of its own middle, see `storyAt`.
export const BEAT=.4,BAR=1.6
export const DUEL={take:163.2,
  // The two mages fight alone: bolts on a ward, comets on a ward, a line of fire
  // against a line of lightning over the water, both spells meet.
  bolts:3.2,comets:6.4,lines:8,meetsA:12.8,
  // They write: a sign on every beat, the storm half a beat later. The signs tear
  // themselves out of the lake, three greater rings are built, the greatest two
  // touch and drive each other. All light runs in, dark.
  writes:12.8,tears:17.6,builds:20,meets:23.2,hushes:25.5,
  // Out of the wheels: the bird, two bars and a round over the valley later the dragon.
  bird:26,dragon:32.4,
  // Face to face, a hundred metres apart.
  faces:38.8,cries:39.4,rushes:44.4,
  // Three blows at full speed.
  hitA:45.2,hitB:48.4,hitC:51.6,
  // Burning feathers, through them, the needle after the bird, her flame, the storm out of the clouds.
  rains:52.4,pierces:58,sweeps:59.6,swept:63.6,flames:64.4,breaks:67.6,storms:68,
  // Five blows in a bar and a half, claw in claw, into the lake.
  five:71.2,locks:74.4,crash:80.8,
  // Beam after beam, then as far apart as the valley allows.
  duels:87.2,gathers2:93.6,
  // Both rivers open and wind themselves into a whirl, the second gear, all of it goes off. Silence.
  widens:100,gears:112.8,bursts:119.2,
  // Both come back greater.
  reborn:122.4,drinks:125.6,again:128.8,winds:135.2,
  // Through the clouds, apart, and the last rush.
  above:148,rushes2:154.4,last:157.6,
  // One light.
  fades:159,one:160.8,ends:163.2}
// The take opens with both of them breast to breast, two of the five blows and a piece of the whirl:
// who is here has to be seen before anything flashes. [second of the take, second of the story]
export const HOOK=[[0,76.98],[.6,72.87],[1.6,112.8],[3.2,3.2]]
export const plainAt=t=>{const [from,at]=HOOK.findLast(h=>t>=h[0])??HOOK[0];return t-from+at}
// Around a great blow time runs softly slower, and what it lost there it takes
// back before and after: a bell without a corner, never a stop. On the blow
// itself it is always on the beat. [second, how much of the pace is lost, how wide].
const {bird:B0,dragon:D0,meetsA:M0,hitA:A1,hitB:A2,hitC:A3,pierces:A4,breaks:A5,locks:L0,crash:C0,widens:W0,gears:G0,bursts:U0,reborn:R0,again:N0,winds:I0,last:Z0}=DUEL
const SLOWS=[[M0,.34,.34],[B0,.28,.34],[D0,.28,.34],[A1,.46,.40],[A2,.42,.40],[A3,.44,.40],[A4,.36,.36],[A5,.34,.36],[L0,.30,.40],[C0,.46,.46],[W0,.34,.42],[G0,.34,.42],[U0,.46,.46],[R0,.36,.42],[N0+1.6,.40,.36],[N0+4.8,.42,.38],[I0,.30,.36],[Z0,.50,.46]]
export function softened(T){
  let late=0
  for(const [at,k,wide] of SLOWS){const x=(T-at)/wide;if(x>-3.4&&x<3.4)late+=k*wide*x*Math.exp(-x*x)}
  return T-late
}
export const storyAt=t=>softened(plainAt(t))
// The second of the take at which the story, past its opening, has come to T.
export function takeAt(T){let a=T-.3,b=T+.3;for(let i=0;i<30;i++){const m=(a+b)/2;if(softened(m)<T)a=m;else b=m}return (a+b)/2}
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
