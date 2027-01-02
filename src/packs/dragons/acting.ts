import {SPIN,STORM,eased,held,rounded,track as keyed} from './timing.js'
import {spline} from '../../shared/showFlight.js'

// What the dragon wants to do, second by second. Everything else, the bank of
// a turn, the bend of a wing, the swing of the tail, follows from its weight in
// flight.js. Metres of the dragon, angles in radians, x is turned over by the
// seed.
const track=keys=>rounded(keyed(keys),.075)
const {opens,spits,widens,spent,lands,slams,looks,roars,quiet,crouches,leaps}=STORM
const course=keys=>{const times=keys.map(k=>k[0]),ways=[1,2,3].map(k=>spline(times,keys.map(v=>v[k]))),at=(t,out,side)=>{
  const s=Math.min(times.at(-1),Math.max(times[0],t))
  let i=0
  while(i<times.length-2&&times[i+1]<s)i++
  return out.set(ways[0](i,s)*side,ways[1](i,s),ways[2](i,s))
};return at}
// Slow at the top, fast at the bottom: every stretch takes as long as its fall
// or its climb allows. From `opens` on it brakes and hangs in the air.
const comes=course([[-.6,-16.4,49.6,-50.6],[0,-16,49.8,-50],[1.4,-14.6,50.4,-48],[2.3,-13.2,50.5,-46],[2.8,-10.2,49.2,-41.8],[3.4,-2.2,46,-33],[4.0,8,43.2,-26],[4.6,17.4,42.4,-16.4],[5.15,21,44.4,-4.4],[5.65,16.8,48.4,3.6],[6.15,8.8,51.6,3.4],[6.7,3.8,53,-4.4],[7.2,1.8,53.4,-11.6],[7.6,.9,50.6,-17.4],[8.0,.3,42.8,-21.6],[8.4,0,30.0,-23.4],[8.72,0,17.6,-22.8],[8.9,0,11.9,-20.6],[9.1,0,9.7,-17.9],[9.35,0,9.7,-16.2],[9.75,0,10.5,-15.0],[10.25,0,10.9,-14.2],[10.9,0,11.9,-13.4],[11.6,0,12.4,-13.2],[spits,0,12.4,-13.3],[widens+.02,0,12.5,-13.4],[widens+.4,0,13.9,-15.7],[13.9,0,14.4,-16.5],[spent,0,14.6,-16.8],[14.66,0,15.7,-18.7],[14.92,0,16.7,-18.9],[15.4,0,15.0,-12.6],[15.8,0,8.9,-5.2],[16.02,0,4.9,-1.7],[lands,0,2.35,0]])
const goes=course([[leaps,0,1.75,.15],[21.17,.05,2.9,.7],[21.5,.4,6.8,1.6],[21.95,2,13.4,.6],[22.45,5.6,22.6,-5],[23,10.5,34,-15],[23.6,15.5,46,-28],[24.8,26,66,-52]])
export {comes,goes}
// How much its pose is acted and not the outcome of its way through the air.
export const acted=t=>eased(8.48,8.84,t)*(1-eased(leaps+.15,leaps+.75,t))
// How much the ground carries it.
export const grounded=t=>eased(lands-.42,lands+.08,t)*(1-eased(leaps+.12,leaps+.55,t))
// How much its head is held on the place it burns.
export const aims=t=>eased(10.1,11.1,t)*(1-eased(spent+.25,spent+.75,t))

// Height and lean of the chest in the acted parts.
export const baseStand={
  y:track([[lands,2.35],[slams,1.32],[slams+.13,1.02],[slams+.5,1.42],[slams+.8,2.0],[looks+.35,2.10],[roars-.52,1.66],[roars-.14,2.26],[roars+.16,1.86],[roars+.7,2.10],[quiet,2.0],[crouches,1.42],[crouches+.42,1.12],[leaps,1.75],[leaps+.17,2.9]]),
  z:track([[lands,0],[slams+.1,.40],[slams+.7,.05],[roars-.52,-.30],[roars-.12,-.52],[roars+.15,.52],[roars+.8,.24],[quiet,.05],[crouches+.3,-.24],[leaps,.15],[leaps+.17,.7]]),
  pitch:track([[8.30,.12],[8.76,1.0],[9.06,1.30],[9.7,1.36],[10.3,.95],[10.9,.72],[11.9,.80],[spits-.15,.92],[widens+.1,.66],[widens+.5,.80],[spent,.76],[14.68,1.20],[14.90,.98],[15.14,.45],[15.5,-.72],[15.76,-.62],[16.0,.40],[lands,.52],[slams,.02],[slams+.16,-.17],[slams+.7,.20],[looks+.5,.18],[roars-.52,-.03],[roars-.13,.50],[roars+.15,.04],[roars+.75,.30],[quiet,.18],[crouches+.1,-.04],[crouches+.45,.1],[leaps,.62],[leaps+.35,1.12]]),
  yaw:track([[9,0],[10,.06],[11.2,-.08],[spits,.0],[15,0],[lands,-.18],[looks+.4,-.24],[roars-.36,-.30],[roars,.06],[19.2,.14],[quiet,.02],[leaps,-.1]]),
  roll:track([[9.8,0],[10.6,.05],[11.6,-.05],[spits,0],[13.8,.03],[lands,.10],[slams+.12,-.08],[slams+.7,.03],[roars-.42,.03],[roars,-.02],[quiet,.02]])
},stand:typeof baseStand & {held?:(t:number,rotation:import('three').Quaternion)=>number}=baseStand
// The neck: how high it is carried, how far its upper half bends down again,
// where it looks, and the mouth.
export const neck={
  lift:track([[0,-.5],[1.6,-.55],[2.5,.35],[3.0,.05],[6.2,.10],[7.0,.0],[8.0,.02],[8.95,.5],[9.8,.62],[11,.75],[12.2,1.02],[spits-.1,1.10],[spits+.06,.36],[widens+.08,.22],[widens+.5,.42],[spent,.46],[14.9,.7],[15.4,.1],[lands,.56],[slams+.13,.38],[slams+.8,.86],[looks+.45,.92],[roars-.58,.66],[roars-.13,1.50],[roars+.13,.34],[roars+.42,.46],[roars+1.0,.76],[quiet,.70],[crouches+.3,.2],[leaps,.35],[leaps+.45,.1]]),
  curl:track([[0,1.5],[1.6,1.6],[2.5,.4],[3.0,0],[8.0,0],[8.95,.4],[9.9,.5],[11,.6],[12.2,1.1],[spits-.1,1.2],[spits+.06,.2],[widens+.1,.05],[widens+.5,.3],[14.9,.5],[15.4,0],[lands,.8],[slams+.13,.25],[slams+.8,.95],[looks+.45,1.02],[roars-.58,.84],[roars-.12,1.86],[roars+.14,.34],[roars+.5,.56],[roars+1.0,.74],[quiet,.75],[crouches+.3,.2],[leaps+.5,0]]),
  yaw:track([[lands,0],[slams+.6,.1],[looks+.25,.55],[looks+.45,.48],[roars-.5,.06],[roars-.1,-.12],[roars+.14,-.24],[roars+1.0,.36],[quiet,.14],[quiet+.4,0]]),
  jaw:track([[0,.0],[1.9,.05],[2.5,.75],[3.1,.12],[6.6,.05],[8.0,.12],[9.1,.55],[9.8,.2],[10.5,.12],[11.4,.42],[12.2,.60],[spits-.06,.22],[spits+.05,.8],[widens+.06,1.15],[spent-.1,1.1],[spent+.2,.5],[14.9,.3],[lands-.1,.6],[slams,.42],[slams+.4,.72],[looks,.14],[looks+.45,.06],[roars-.40,.14],[roars-.10,.05],[roars+.13,1.18],[roars+.45,1.0],[roars+.8,1.12],[quiet-.25,.86],[quiet+.2,.16],[crouches+.3,.1],[leaps,.45],[leaps+.7,.1]])
}
// The wings: how far they are laid back, height of the arm, how much lower
// the hand hangs, how far forward the arm reaches.
export const wings={
  // Unborn it lies wrapped in them.
  fold:track([[0,1.0],[1.5,.98],[2.2,.30],[2.5,0],[3.75,.05],[4.05,.72],[4.45,.70],[4.75,0],[5.9,.05],[6.4,.12],[7.05,.97],[8.24,1.0],[8.70,-.03],[14,-.02],[15,.05],[15.35,.90],[15.72,.88],[15.96,-.04],[lands,0],[slams+.5,.10],[looks,.36],[looks+.45,.44],[roars-.42,.40],[roars-.12,.52],[roars+.24,-.06],[quiet,-.02],[quiet+.5,.18],[crouches+.3,.1],[leaps,0]]),
  lift:track([[0,-.35],[1.5,-.3],[2.2,.45],[2.9,.12],[4.0,.1],[5.0,.14],[6.3,.15],[7.0,0],[8.4,0],[8.70,.02],[8.98,.30],[9.25,.40],[9.75,.34],[10.2,.22],[12.2,.42],[spits,.50],[widens+.2,.72],[14.2,.62],[15.3,.05],[15.7,.02],[15.96,.60],[lands,.72],[slams+.15,.60],[slams+.8,.74],[looks+.5,.80],[roars-.42,.94],[roars-.12,.62],[roars+.26,.70],[18.9,.62],[quiet,.72],[crouches+.3,1.05],[leaps,.4],[leaps+.45,.12]]),
  droop:track([[0,1.0],[1.6,.9],[2.3,.1],[2.8,.05],[lands,.05],[slams+.13,.50],[slams+.7,.72],[looks+.35,.95],[roars-.42,.80],[roars-.1,.95],[roars+.26,.16],[quiet-.1,.22],[quiet+.6,.55],[crouches+.3,.45],[leaps,0]]),
  face:track([[8.0,0],[8.4,.05],[8.78,.42],[9.6,.44],[10.2,.42],[12,.55],[widens+.2,.72],[14.4,.6],[15.2,0],[15.7,0],[16,.45],[lands,.55],[slams+.13,.82],[looks,.6],[roars-.42,.62],[roars-.1,.4],[roars+.28,1.12],[quiet-.1,1.05],[quiet+.6,.5],[crouches+.3,.2],[leaps,0]]),
  reach:track([[0,0],[2.4,.12],[4,0],[8.0,0],[8.4,.05],[8.80,.34],[9.5,.28],[10,.15],[12.1,.05],[widens+.15,.30],[14.2,.24],[15.2,0],[15.96,.34],[lands,.36],[looks,.1],[roars-.1,-.12],[roars+.26,.20],[quiet,.16],[leaps,.1],[leaps+.45,0]])
}
// Extra turns about its own way: a snap out of the cloud and the roll. Over
// the top its weight turns it on its back by itself. In the fall it turns once
// round itself with its wings laid back, evenly, and only then opens them.
const turnOf=(from,to,t)=>{const u=held((t-from)/(to-from));return 6.2832*u*u*u*(u*(u*6-15)+10)}
const snap=track([[2.5,0],[2.95,-.75],[3.5,.1],[3.92,0]])
export const roll=t=>snap(t)+turnOf(3.76,4.92,t)+turnOf(...SPIN as [number,number],t)
export const wag=track([[0,.2],[2.6,.4],[4.2,.45],[6.3,.2],[8.6,.1],[9.8,1.0],[11.6,1.1],[spits,.5],[14.6,.8],[15.9,.4],[slams,.2],[looks,1.1],[roars-.42,.8],[roars+.1,.5],[19.2,.75],[crouches,.5],[leaps,.25],[21.6,.4]])
