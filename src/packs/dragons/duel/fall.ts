import {Matrix4,Quaternion,Vector3} from 'three'
import {DUEL,eased,phased,swayed} from './score.js'

// The fall into the lake. Both hold each other, breast to breast, and are one
// body that tumbles: up into the clouds, there it bites and presses her down on
// her back, she kicks it off and both fall side by side, she comes back from
// above and drives it down, and wound into each other they go head first into the
// water. Told by a few numbers of the pair: where its middle is, how far apart
// both are, how far it has tumbled and turned. Who is where and how he lies in
// the air follows from them, so nobody hangs on the other like glued.
const {locks:L,crash:C}=DUEL
export const BITES=L+1.6,KICKS=L+2.8,SLAMS=L+4
// A soft curve through [second, value].
const through=keys=>{
  const n=keys.length,lean=keys.map((_,i)=>{const a=keys[Math.max(0,i-1)],b=keys[Math.min(n-1,i+1)];return (b[1]-a[1])/(b[0]-a[0])})
  return T=>{
    if(T<=keys[0][0])return keys[0][1]
    if(T>=keys[n-1][0])return keys[n-1][1]
    const i=keys.findLastIndex(k=>k[0]<=T),h=keys[i+1][0]-keys[i][0],u=(T-keys[i][0])/h,v=1-u
    return keys[i][1]*v*v*(1+2*u)+keys[i+1][1]*u*u*(3-2*u)+h*u*v*(v*lean[i]-u*lean[i+1])
  }
}
const at=list=>through(list.map(([t,v])=>[L+t,v]))
// Half a turn: heads down. A quarter: it lies on her. Three quarters: she on it.
const tumbled=at([[-.4,-.2],[0,0],[.7,.32],[1.3,.62],[1.9,1.36],[2.5,1.66],[2.8,1.84],[3.3,2.80],[3.7,3.74],[4,4.40],[4.5,4.96],[5,6.2],[5.5,7.95],[6,9.1],[6.4,9.46],[7,9.6]])
const turned=at([[-.4,-.42],[0,-.5],[1.6,-.74],[2.8,-1],[4,-1.3],[4.6,-1.75],[5.1,-2.7],[5.6,-4.6],[6,-6.8],[6.4,-9.3],[6.9,-12.2]])
const between=at([[-.3,12],[0,9.8],[.5,8.7],[1.1,9.7],[1.6,8.3],[2.2,9],[2.6,8],[2.8,9],[3.1,17.5],[3.42,23],[3.72,18],[4,9.2],[4.3,8.4],[4.7,9.4],[5.1,8.4],[5.6,8.8],[6.4,7.8]])
const aside=at([[0,-2],[1.6,1.5],[2.8,3.5],[4,4],[5.2,2],[6.4,0]]),behind=at([[0,-6],[2.8,-9.5],[4,-8.5],[6.4,-3]])
const E=new Vector3(),U=new Vector3(),S=new Vector3(),M=new Matrix4(),K=new Quaternion(),RIGHT=new Vector3(1,0,0),ALONG=new Vector3(0,1,0),AHEAD=new Vector3(0,0,1)
// From her to it, and where both hold their heads.
function pair(T){
  const a=tumbled(T),b=turned(T)
  E.set(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b));U.set(-Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b))
}
export const windsAt=T=>turned(T)
// It is the heavier one: she is thrown about more. s: -1 the bird, 1 the dragon.
export const claws=s=>T=>{
  pair(T);const t=T-L,d=(between(T)+.4*Math.sin(phased(T)*6.9)+.25*Math.sin(phased(T)*10.7))*(s<0?-.56:.44)
  return [aside(T)+.7*Math.sin(phased(T)*4.7)+E.x*d,52+15*t-3.563*t*t+.5*Math.sin(phased(T)*5.9)+E.y*d,behind(T)+E.z*d]
}
// How much the pair and not its own flight decides how each lies in the air.
export const gripped=T=>swayed(L-.32,L+.10,T)*(1-swayed(C+.05,C+.55,T))
// They tear at each other: neither lies still in the grip.
const pulls=(t,f)=>.62*Math.sin(t*5.3+f)+.38*Math.sin(t*8.9+f*2.3)
export function heldBird(T,out){
  pair(T);S.crossVectors(U,E)
  const loose=eased(KICKS,KICKS+.3,T)*(1-eased(SLAMS-.3,SLAMS,T))
  // Bent back by the bite, thrown forward by the kick.
  const bent=-.34*eased(BITES-.1,BITES+.2,T)*(1-eased(KICKS-.35,KICKS-.05,T))+.42*eased(KICKS-.1,KICKS+.12,T)*(1-eased(KICKS+.2,KICKS+.8,T))
  return out.setFromRotationMatrix(M.makeBasis(S,U,E)).multiply(K.setFromAxisAngle(RIGHT,.17*pulls(phased(T),0)+bent)).multiply(K.setFromAxisAngle(AHEAD,.22*pulls(phased(T)*.8,1.7))).multiply(K.setFromAxisAngle(ALONG,.9*loose*Math.sin((T-KICKS)*2.6)))
}
export function heldDragon(T,out){
  pair(T);S.crossVectors(E,U)
  // Off its feet it rolls once round itself before it has its wings again.
  const roll=2*Math.PI*swayed(KICKS+.02,SLAMS+.1,T)
  return out.setFromRotationMatrix(M.makeBasis(S,E,U)).multiply(K.setFromAxisAngle(RIGHT,.20+.15*pulls(phased(T),2.1)+.30*eased(BITES-.2,BITES,T)*(1-eased(BITES+.2,BITES+.6,T)))).multiply(K.setFromAxisAngle(AHEAD,roll+.2*pulls(phased(T)*.7,.4)))
}
