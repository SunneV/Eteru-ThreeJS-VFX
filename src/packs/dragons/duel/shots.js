import {Vector3} from 'three'
import {beamTarget,birdAt,birdFaces,clashAt,dragonAt,dragonFaces} from './flights.js'
import {DUEL,PITCH,eased,held,mix,storyAt} from './score.js'

// The cut of the duel, thirty-four shots, none longer than a bar. The lens stands
// low on the water or flies with one of the two. What a shot is about lies on
// the golden section of the picture, not in its middle, and each cut falls on
// the beat on which something strikes.
const {writes,tears,builds,meets,bird,dragon,stops,cries,charges,passes,misses,above,falls,locks,parts,draws,spits,widens,cracks,bursts,climbs,folds,blacks,hits,fades,ends,hook}=DUEL
const A=new Vector3(),B=new Vector3(),C=new Vector3(),R=PITCH
const line=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
// A still place that drifts: eye and aim from one to the other, out of the cut fast.
const glide=(from,to,aim,aim2,lens,lens2=lens,bank=0)=>u=>{const k=1-(1-u)**1.7;return {eye:line(from,to,k),aim:line(aim,aim2,k),lens:mix(lens,lens2,k),bank:bank*(1-2*u)}}
// Beside something that flies: `off` seen from it, `late` seconds behind it.
const beside=(at,off,off2,over,lens,late=.10,bank=0)=>(u,T)=>{
  A.set(0,0,0);for(const [back,w] of [[.03,.3],[.12,.4],[.24,.3]])A.addScaledVector(at(T-back-late+.10,C),w)
  at(T,B);const o=line(off,off2,u)
  return {eye:[A.x+o[0],Math.max(1.3,A.y+o[1]),A.z+o[2]],aim:[mix(A.x,B.x,.6)+over[0],mix(A.y,B.y,.6)+over[1],mix(A.z,B.z,.6)+over[2]],lens,bank:bank*(1-u)}
}
// In front of one that hangs in the air; `s` -1 the bird, 1 the dragon.
const facing=(at,yaw,far,far2,side,up,over,lens)=>(u,T)=>{
  at(T,A);const a=yaw(T)+side,d=mix(far,far2,1-(1-u)**2)
  return {eye:[A.x+Math.sin(a)*d,A.y+up,A.z+Math.cos(a)*d],aim:[A.x+over[0],A.y+over[1],A.z+over[2]],lens,bank:0}
}
const both=(T,out)=>out.copy(birdAt(T,B)).add(dragonAt(T,C)).multiplyScalar(.5)
const cut=[
  // The hook: both rivers and the ball, low over the water.
  [hook,glide([-3,4.6,30],[2,5.0,25],[-1,11.5,0],[0,12.6,0],58,54)],
  // Over the shoulder of one at the other, far over the water.
  [writes,glide([-R-8.4,3.4,5.6],[-R-6.6,2.7,4.4],[-R+3.4,2.5,-1],[-R+4.6,2.7,-1.4],46,44)],
  [writes+1.6,glide([R+6.6,1.0,7.6],[R+3.2,1.5,8.4],[R-2.2,2.3,-.4],[R-1.6,2.4,-.6],46,43)],
  // Both spirals of signs from above.
  [writes+3.2,glide([R+3.6,3.9,-5.2],[R+2.2,3.2,-6.6],[R-4.5,1.9,2.6],[R-5.5,2.2,1.8],56,52,.06)],
  [tears,glide([-R+2.4,.8,11.2],[-R-2.6,2.0,9.0],[-R+1.0,3.0,-1],[-R+.6,3.4,-1],52)],
  [tears+1.6,glide([R-4.6,1.0,7.2],[R+1.6,3.0,9.6],[R-.8,3.2,-1],[R-.8,3.5,-1],50)],
  // Ring after ring.
  [builds,glide([-R+8.4,1.0,9.4],[-R+3.6,2.6,13.4],[-R+1.4,3.4,-1],[-R+1.0,6.0,-2],62)],
  [builds+1.6,glide([R-10.5,1.1,11.5],[R-8,3.2,16.6],[R-1,5.0,-2],[R-2.2,9.0,-4],62)],
  // One machine.
  [meets,glide([0,5.0,24],[0,6.2,31],[0,7,-4],[0,10.0,-4],58,60)],
  [meets+1.6,glide([2.6,1.2,7.4],[.5,2.0,2.4],[-.6,2.4,-4.2],[-.1,1.5,-4.2],48,44,.05)],
  // They are born.
  [bird-.02,u=>{const T=bird+u*1.6;birdAt(T-.08,A);const w=eased(.04,.34,u);return {eye:[-7.6+1.2*u,2.2,17.4],aim:[mix(-R+.6,A.x,w),mix(6,A.y,w),mix(-4,A.z,w)],lens:62,bank:-.06*w}}],
  [dragon-.02,u=>{const T=dragon+u*1.6;dragonAt(T-.08,A);const w=eased(.10,.36,u);return {eye:[7.0-1.4*u,2.0,17.6],aim:[mix(R-.8,A.x,w),mix(7,A.y,w),mix(-4,A.z,w)],lens:62,bank:.06*w}}],
  // Dead stop, then each cry in its face.
  [stops-.02,glide([-.6,7.2,27.5],[.4,6.6,23.6],[0,19.4,0],[0,19.8,0],62,62,.05)],
  [cries+.6,facing(birdAt,birdFaces,11.5,9.2,-.62,-2.6,[1.5,1.7,0],50)],
  [cries+1.4,facing(dragonAt,dragonFaces,12.5,9.6,.55,-2.2,[-1.6,2.2,0],52)],
  // Past each other, a hand over the water.
  [charges,(u,T)=>{both(T,A);return {eye:[mix(-3.4,4.2,u),1.25,mix(15.4,12.6,u)],aim:[0,mix(13,5.0,eased(0,.55,u)),mix(0,-1,u)],lens:62,bank:.10*eased(.4,1,u)}}],
  [passes+.4,beside(birdAt,[-9,1.2,10],[-6.5,-2.4,11],[1.2,.6,0],58,.18,-.16)],
  [passes+1.6,beside(dragonAt,[7,-3.0,12],[3.4,-4.2,10],[-1,1.0,0],58,.02,.16)],
  // The needle that misses.
  [misses-.02,(u,T)=>{dragonAt(T,A);C.fromArray(beamTarget(T)).sub(A).setY(0).normalize();return {eye:[A.x-C.x*13+C.z*5.5,A.y+3.4-1.6*u,A.z-C.z*13-C.x*5.5],aim:[A.x+C.x*9,A.y+3.4+3*u,A.z+C.z*9],lens:58,bank:-.08}}],
  [above,(u,T)=>{birdAt(T,A);dragonAt(T,B);return {eye:[-7+1.4*u,B.y-7,B.z+15],aim:[mix(B.x,A.x,.55)+.8,mix(B.y,A.y,.52),mix(B.z,A.z,.5)],lens:62,bank:.05}}],
  [falls,(u,T)=>{birdAt(T,A);dragonAt(T,B);const y=(A.y+B.y)/2,far=13+.62*Math.abs(A.y-B.y);return {eye:[9-3*u,y-1.5,-4.4+far],aim:[mix(A.x,B.x,.5),y+.6,-4.4],lens:62,bank:-.12*u}}],
  // They turn round each other while the water comes nearer.
  [locks+.1,(u,T)=>{both(T,A);const a=.5-1.1*u;return {eye:[A.x+Math.sin(a)*15.5,Math.max(1.6,A.y-1+5.5*(1-u)),A.z+Math.cos(a)*15.5],aim:[A.x,A.y+.6,A.z],lens:60,bank:.22*Math.sin(u*3.1)}}],
  [parts,glide([.8,1.3,16.4],[-.6,2.4,17.6],[0,5.0,-1],[0,12.6,0],62)],
  // Light climbs in both of them.
  [draws+.8,facing(dragonAt,dragonFaces,11.5,8.4,.35,-1.5,[-1.6,2.2,0],48)],
  [spits,glide([-1.6,11.5,24],[1.2,12.4,19.5],[0,15.6,1],[0,15.6,1.6],60)],
  [widens-.02,glide([2.5,4.8,31],[-1.5,5.0,26.4],[0,12.6,0],[0,13.0,0],60,56)],
  // Below them the mages push with all they have.
  [widens+1.6,glide([-R-6.4,1.5,5.4],[-R-5.2,1.2,4.4],[-4,7.4,-1],[-4,8.4,-1],58)],
  [cracks,(u,T)=>{clashAt(T,A);return {eye:[A.x*.6+3-2*u,A.y-3.4,A.z+14-2*u],aim:[A.x*.9,A.y,A.z],lens:58,bank:.06}}],
  [cracks+.8,(u,T)=>{birdAt(T,A);clashAt(T,B);return {eye:[A.x-6.0,A.y+3.4-.8*u,A.z+7.6-u],aim:[B.x-1.5,B.y+.2,B.z-1],lens:56,bank:-.05}}],
  [bursts-.02,glide([0,5.2,28.5],[0,6.4,32],[0,11.5,0],[0,13.5,0],60)],
  // Out of the smoke, up, side by side.
  [climbs,(u,T)=>{both(T-.06,A);const a=-.35+.8*u;return {eye:[Math.sin(a)*18,Math.max(5,A.y-9.5-3*u),A.z+Math.cos(a)*18.5],aim:[A.x,A.y+1.4,A.z],lens:60,bank:.18*(1-2*u)}}],
  [folds,(u,T)=>{both(T,A);return {eye:[1.2,A.y-3.4+2.2*u,21-3*u],aim:[0,A.y+.8,0],lens:56,bank:0}}],
  [blacks,(u,T)=>{both(T,A);return {eye:[0,6.0,30],aim:[0,mix(28,15,eased(.2,1,u)),0],lens:60,bank:0}}],
  [hits-.02,glide([0,5.6,30],[0,6.2,32],[0,14,0],[0,12.6,0],60)],
  // What is left: two who still stand, and one light.
  [fades+.4,glide([-2.2,1.5,19.5],[0,1.35,15.2],[0,6.4,1],[0,4.2,1.6],64,62)]]
const starts=cut.map(c=>c[0]),order=starts.map((_,i)=>i).sort((a,b)=>starts[a]-starts[b])
// Seconds of the take at which the picture changes.
export const cuts=[...cut.slice(1).map(c=>c[0]),ends]
// Blows that shake the lens: how hard, for how long.
const blows=[[bird,.55,.5],[dragon,.7,.5],[stops,.8,.5],[cries,.35,.9],[passes,1.0,.5],[misses,.25,.6],[locks,.6,.4],[parts,1.0,.6],[widens,1.0,1.4],[cracks,.4,1.4],[bursts,1.7,1.0],[hits,1.9,1.2]]
const jolt=(T,s)=>{let sum=0;for(const [at,power,lasts] of blows){const t=T-at;if(t>=0&&t<lasts*3)sum+=power*Math.exp(-t/lasts*2.2)*Math.sin(t*(47+s*9)+s*2.1+Math.sin(t*(29-s*3)))}return sum}
export function shotAt(t,{viewMode}={}){
  const T=storyAt(t)
  if(viewMode==='normal')return {eye:[0,5.8,31],aim:[0,11.2,0],lens:60,fitLens:1.05,bank:0,rush:0,half:18}
  let i=0
  if(t>=1.6)for(const k of order)if(k&&starts[k]<=T)i=Math.max(i,k)
  const from=starts[i],to=i?(starts[i+1]??ends):hook+1.6,v=cut[i][1](held((T-from)/(to-from)),T)
  // The hand that holds it, and every blow that goes through it.
  const far=Math.hypot(...v.eye.map((x,j)=>x-v.aim[j])),k=far*.0042,hand=s=>Math.sin(T*2.3+s*2)*.55+Math.sin(T*3.9+s*4.4)*.3
  const eye=v.eye.map((x,j)=>x+(hand(j)*.05+jolt(T,j)*.11)),aim=v.aim.map((x,j)=>x+k*(hand(j+3)+jolt(T,j+3)*2.2))
  eye[1]=Math.max(.75,eye[1])
  return {eye,aim,lens:v.lens,fitLens:1.05,bank:v.bank+.004*hand(7)+.012*jolt(T,7),rush:0,half:far*Math.tan(v.lens*Math.PI/360)}
}
