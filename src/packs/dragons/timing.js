// The storm dragon, in seconds of its take. A cloud turns round a spark, draws
// together and is a dragon. It tears itself out and drags the cloud along,
// turns and rolls, climbs until it stands still and falls. It throws its wings
// open against the fall, hangs over the valley, fills with light from its tail
// to its head and burns the ground: first a needle, then the whole width. It
// drops into the crater with its whole weight, roars, leaps and is gone.
export const STORM={take:23.6,seen:[.7,1.4,2.05],forms:.5,leaves:2.62,rolls:4.0,tops:6.7,falls:7.1,opens:8.8,brakes:9.9,hovers:10.2,charges:10.5,spits:12.6,widens:13.0,spent:14.5,lands:16.2,slams:16.34,looks:17.0,roars:18.2,quiet:19.75,crouches:20.35,leaps:21.0,gone:22.8}
// The turn round itself in the fall: from, to.
export const SPIN=[7.06,8.42]
// Where its breath meets the ground, in metres of the dragon.
export const TARGET=[0,0,1.5]
// Strokes of the wings (start, seconds, strength). A stroke is slow up and
// hard down: there is a lot of wing to move.
export const strokes=[[1.90,1.35,1.35],[3.05,1.10,.75],[4.72,1.20,1.25],[9.74,1.12,1.05],[10.62,1.22,.95],[11.62,1.2,.62],[14.32,1.15,1.15],[20.52,1.10,1.5],[21.58,1.02,1.3],[22.55,1.05,1.15]]
export const held=x=>Math.min(1,Math.max(0,x))
export const eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
export const mix=(a,b,u)=>a+(b-a)*u

// What muscles do begins and ends softly, however short it is told: an order runs
// through a bell of `wide` seconds. It is written down once, when it is first asked for.
const PER=90
export function rounded(f,wide,from=-1,to=STORM.take+1){
  const n=Math.ceil((to-from)*PER)+1,half=Math.ceil(wide*3*PER),bell=Array.from({length:half*2+1},(_,i)=>Math.exp(-.5*((i-half)/PER/wide)**2)),whole=bell.reduce((a,b)=>a+b)
  let way
  return T=>{
    if(!way){const raw=Float64Array.from({length:n},(_,i)=>f(from+i/PER));way=raw.map((_,i)=>{let sum=0;for(let j=-half;j<=half;j++)sum+=bell[j+half]*raw[Math.max(0,Math.min(n-1,i+j))];return sum/whole})}
    const x=Math.max(0,Math.min(n-1.001,(T-from)*PER)),i=Math.floor(x);return way[i]+(way[i+1]-way[i])*(x-i)
  }
}
// One value over the take, given by keys [second, value]. It runs through
// them without a stop and never swings past one.
export function track(keys){
  const n=keys.length,rise=keys.slice(1).map(([t,v],i)=>(v-keys[i][1])/(t-keys[i][0]))
  const way=keys.map((_,i)=>{
    if(!i||i===n-1)return 0
    const a=rise[i-1],b=rise[i]
    if(a*b<=0)return 0
    const p=keys[i][0]-keys[i-1][0],q=keys[i+1][0]-keys[i][0]
    return 3*(p+q)/((2*q+p)/a+(q+2*p)/b)
  })
  let i=0
  return t=>{
    if(t<=keys[0][0])return keys[0][1]
    if(t>=keys[n-1][0])return keys[n-1][1]
    if(t<keys[i][0])i=0
    while(keys[i+1][0]<t)i++
    const long=keys[i+1][0]-keys[i][0],u=(t-keys[i][0])/long,v=u*u,w=v*u
    return keys[i][1]*(2*w-3*v+1)+keys[i+1][1]*(3*v-2*w)+long*(way[i]*(w-2*v+u)+way[i+1]*(w-v))
  }
}
