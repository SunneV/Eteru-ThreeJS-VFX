// The storm dragon, in seconds of its take. Lightning shows it in the clouds,
// it falls out of them with its wings laid back, throws them open, turns on
// one wing through the valley, rolls, climbs with two strokes and tips over.
// It lands with its whole weight, looks round, its spine fills with light from
// the tail to the head, it roars, breathes lightning into the clouds, crouches,
// leaps and is gone in the storm.
export const STORM={take:20,seen:[.55,1.35,2.0],leaves:2.5,opens:4.05,rolls:5.7,tops:7.75,falls:8.0,flares:9.0,lands:9.66,slams:9.80,looks:10.6,charges:11.4,roars:13.2,spits:14.45,spent:15.65,quiet:15.75,crouches:16.3,leaps:16.95,gone:19}
// Strokes of the wings (start, seconds, strength).
export const strokes=[[.3,1.5,.6],[1.6,1.2,.55],[4.75,1.0,.55],[6.36,.86,1.15],[7.04,.82,1.1],[9.02,.8,.75],[16.62,.76,1.45],[17.3,.72,1.25],[17.95,.74,1.15],[18.6,.8,1.1]]
export const held=x=>Math.min(1,Math.max(0,x))
export const eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
export const mix=(a,b,u)=>a+(b-a)*u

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
