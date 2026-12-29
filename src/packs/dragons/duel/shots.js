import {Vector3} from 'three'
import {FIVES,LATERS,birdAt,birdFaces,clashAt,dragonAt,dragonFaces,middle,sweptAt} from './flights.js'
import {PILLAR} from './course.js'
import {BAR,DUEL,PITCH,eased,held,mix,plainAt,storyAt} from './score.js'

// The cut of the duel, more than eighty shots, none longer than two bars. The
// lens stands low on the water, flies with one of the two, or keeps both in the
// picture however far apart they are. What a shot is about lies on the golden
// section, and each cut falls on the beat on which something strikes.
const {bolts,comets,lines,meetsA,writes,tears,builds,meets,bird,dragon,faces,cries,rushes,hitA,hitB,hitC,rains,pierces,sweeps,swept,flames,breaks,storms,five,locks,crash,duels,gathers2,widens,gears,bursts,reborn,drinks,again,winds,above,last,fades,ends}=DUEL
const A=new Vector3(),B=new Vector3(),C=new Vector3(),D=new Vector3(),R=PITCH
const line=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
// A still place that drifts: eye and aim from one to the other, out of the cut fast.
const glide=(from,to,aim,aim2,lens,lens2=lens,bank=0)=>u=>{const k=1-(1-u)**1.7;return {eye:line(from,to,k),aim:line(aim,aim2,k),lens:mix(lens,lens2,k),bank:bank*(1-2*u)}}
const soft=(at,T,out,late=.10)=>{out.set(0,0,0);for(const [back,w] of [[.03,.3],[.12,.4],[.24,.3]])out.addScaledVector(at(T-back-late+.10,D),w);return out}
// Beside something that flies: `off` seen from it, `late` seconds behind it.
const beside=(at,off,off2,over,lens,late=.10,bank=0)=>(u,T)=>{
  soft(at,T,A,late);at(T,B);const o=line(off,off2,u)
  return {eye:[A.x+o[0],Math.max(1.3,A.y+o[1]),A.z+o[2]],aim:[mix(A.x,B.x,.6)+over[0],mix(A.y,B.y,.6)+over[1],mix(A.z,B.z,.6)+over[2]],lens,bank:bank*(1-u)}
}
// Behind one, along its way, the other before it. `back` metres, `side`, `up`.
const chase=(at,to,back,side,up,lens,bank=0,back2=back)=>(u,T)=>{
  soft(at,T,A,.16);to(T,B);C.copy(B).sub(A).normalize();const d=mix(back,back2,u),x=C.z,z=-C.x
  return {eye:[A.x-C.x*d+x*side,Math.max(1.3,A.y-C.y*d*.6+up),A.z-C.z*d+z*side],aim:[mix(A.x,B.x,.42),mix(A.y,B.y,.42),mix(A.z,B.z,.42)],lens,bank:bank*(1-2*u)}
}
// Flies ahead of one and looks back into its face: `far` metres before it, a
// little to its side and `up` metres over its own back, wherever that turns in a
// bend: so both wings lie open before the lens and are no two ropes.
const U=new Vector3(),side1=new Vector3()
const before=(at,far,far2,side,side2,up,lens,bank=0)=>(u,T)=>{
  soft(at,T,A,.02);A.lerp(at(T,B),.5);C.set(0,0,0);U.set(0,1,0)
  for(const d of [.12,.22,.32]){at(T+d,D);at(T-d,B);C.add(D).sub(B);U.add(side1.copy(D).add(B).addScaledVector(at(T,D),-2).multiplyScalar(.024/(d*d)))}
  C.normalize();U.addScaledVector(C,-U.dot(C)).normalize();side1.crossVectors(U,C)
  const d=mix(far,far2,u),s=mix(side,side2,u),e=[0,1,2].map(i=>A.getComponent(i)+C.getComponent(i)*d+side1.getComponent(i)*s+U.getComponent(i)*up)
  e[1]=Math.max(1.3,e[1])
  return {eye:e,aim:[A.x+C.x*1.2,A.y+C.y*1.2,A.z+C.z*1.2],lens,bank:bank*(1-2*u)}
}
// In front of one that hangs in the air.
const facing=(at,yaw,far,far2,side,up,over,lens)=>(u,T)=>{
  soft(at,T,A,.02);const a=yaw(T)+side,d=mix(far,far2,1-(1-u)**2)
  return {eye:[A.x+Math.sin(a)*d,Math.max(1.3,A.y+up),A.z+Math.cos(a)*d],aim:[A.x+over[0],A.y+over[1],A.z+over[2]],lens,bank:0}
}
// Both in the picture, whatever they do: the lens turns round their middle and
// steps back until there is `room` metres beside each of them.
const two=({yaw=0,yaw2=yaw,up=0,room=10,lens=54,bank=0,lead=0,ahead=0,low=1.4,least=16}={})=>(u,T)=>{
  soft(birdAt,T+lead,A,.02);soft(dragonAt,T+lead,B,.02);C.copy(A).add(B).multiplyScalar(.5)
  const a=mix(yaw,yaw2,u),x=Math.cos(a),z=-Math.sin(a),nx=Math.sin(a),nz=Math.cos(a),dx=B.x-A.x,dz=B.z-A.z,wide=Math.abs(dx*x+dz*z)/2+room,high=Math.abs(B.y-A.y)/2+room*.62,deep=Math.abs(dx*nx+dz*nz)/2,t=Math.tan(lens*Math.PI/360)
  const d=Math.max(least,wide/(t*1.6),high/(t*.86))+deep
  return {eye:[C.x+nx*d,Math.max(low,C.y+up*d),C.z+nz*d],aim:[C.x,C.y+ahead,C.z],lens,bank:bank*(1-2*u)}
}
const still=(eye,eye2,at,lens,over=[0,0,0],bank=0)=>(u,T)=>{soft(at,T,A,.0);return {eye:line(eye,eye2,u),aim:[A.x+over[0],A.y+over[1],A.z+over[2]],lens,bank}}
const cut=[
  // The mages: strikes on the ward, comets over the water, both lines, hand against hand.
  [bolts,glide([R+5.4,2.5,5.2],[R+4.2,2.2,3.6],[-R+6,3.4,-1],[-R+5,3.0,-.6],44,40)],
  [bolts+1.6,glide([-R-2.6,1.0,5.8],[-R-1.4,1.5,6.8],[-R+1.4,2.7,0],[-R+2.0,2.6,0],54,50,.05)],
  [comets-.4,glide([-R-3.8,2.2,4.4],[-R-3.0,3.4,3.4],[-R+6,5.0,-1],[R-8,6.0,0],56,50)],
  [comets+.8,glide([R+2.2,1.0,6.4],[R+4.4,1.8,5.6],[R-2.6,3.0,0],[R-3.4,2.8,0],54,50,-.05)],
  [lines,glide([-1.5,1.1,13.5],[1.2,1.5,10.6],[0,2.6,0],[0,3.2,0],66,60)],
  [lines+BAR-.35,glide([-R+1,6.4,12],[-R+7,3.2,14.6],[-4,1.2,0],[1,2.2,0],58,54,.08)],
  [lines+2*BAR-.02,glide([R-2,1.1,8.6],[4.6,1.6,10.6],[4,2.2,0],[0,3.0,0],60,56,-.06)],
  [meetsA-.8,glide([5.5,1.5,11.4],[1.6,1.9,8.6],[0,2.7,0],[0,2.9,0],62,56)],
  // They write.
  [writes+.8,glide([R+6.6,1.0,7.6],[R+3.2,1.5,8.4],[R-2.2,2.3,-.4],[R-1.6,2.4,-.6],46,43)],
  [writes+2.4,glide([-R-8.4,3.4,5.6],[-R-6.6,2.7,4.4],[-R+3.4,2.5,-1],[-R+4.6,2.7,-1.4],46,44)],
  [writes+4,glide([R+3.6,3.9,-5.2],[R+2.2,3.2,-6.6],[R-4.5,1.9,2.6],[R-5.5,2.2,1.8],56,52,.06)],
  [tears,glide([-R+2.4,.8,11.2],[-R-2.6,2.0,9.0],[-R+1.0,3.0,-1],[-R+.6,3.4,-1],52)],
  [tears+1.2,glide([R-4.6,1.0,7.2],[R+1.6,3.0,9.6],[R-.8,3.2,-1],[R-.8,3.5,-1],50)],
  // Ring after ring, one machine.
  [builds,glide([-R+8.4,1.0,9.4],[-R+3.6,2.6,13.4],[-R+1.4,3.4,-1],[-R+1.0,6.0,-2],62)],
  [builds+1.6,glide([R-10.5,1.1,11.5],[R-8,3.2,16.6],[R-1,5.0,-2],[R-2.2,9.0,-4],62)],
  [meets,glide([0,5.0,24],[0,6.2,31],[0,7,-4],[0,10.0,-4],58,60)],
  [meets+1.6,glide([2.6,1.2,7.4],[.5,2.0,2.4],[-.6,2.4,-4.2],[-.1,1.5,-4.2],48,44,.05)],
  // The bird is born and flies a round over the whole valley.
  [bird-.02,u=>{const T=bird+u*1.6;birdAt(T-.08,A);const w=eased(.04,.34,u);return {eye:[-7.6+1.2*u,2.2,17.4],aim:[mix(-R+.6,A.x,w),mix(6,A.y,w),mix(-4,A.z,w)],lens:62,bank:-.06*w}}],
  [bird+1.6,before(birdAt,15,12,7,-4,11,60,.14)],
  [bird+3.2,still([-34,7,24],[-37,10,19],birdAt,31)],
  [bird+4.8,beside(birdAt,[-13,3,10],[-15,-2.5,12],[1,0,0],56,.10,-.10)],
  // The dragon.
  [dragon-.02,u=>{const T=dragon+u*1.6;dragonAt(T-.08,A);const w=eased(.10,.36,u);return {eye:[7.0-1.4*u,2.0,17.6],aim:[mix(R-.8,A.x,w),mix(7,A.y,w),mix(-4,A.z,w)],lens:62,bank:.06*w}}],
  [dragon+1.6,before(dragonAt,16,12,-7,4,11,60,-.14)],
  [dragon+3.2,still([26,8,14],[30,11,10],dragonAt,34)],
  [dragon+4.8,chase(dragonAt,birdAt,21,-7,4,56,.08,17)],
  // Face to face, each cry, and off.
  [cries-.02,facing(birdAt,birdFaces,13,9.6,-.50,-2.4,[1.2,1.4,0],52)],
  [cries+BAR-.02,facing(dragonAt,dragonFaces,15,10.6,.50,-2.4,[-1.4,1.9,0],54)],
  [cries+2*BAR,chase(birdAt,dragonAt,23,10,-5,48,-.06,18)],
  [rushes,chase(birdAt,dragonAt,17,4,3.4,60,.10,12)],
  [rushes+.4,two({yaw:.08,yaw2:0,up:-.05,room:13,lens:60,least:27})],
  [hitA+.5,before(birdAt,14,12,-6,4,10,62,-.14)],
  [hitB-1.2,beside(birdAt,[-15,3,9],[-9,1.5,14],[4,0,0],60,.16,-.18)],
  [hitB-.4,(u,T)=>{middle(hitB,A);return {eye:[mix(-5,2,u),1.4,A.z-23],aim:[0,mix(6,7.5,u),A.z],lens:64,bank:.10*(1-2*u)}}],
  [hitB+.6,beside(dragonAt,[-15,-3,11],[-10,-6,15],[2,1,0],60,.14,.18)],
  [hitC-1.0,chase(dragonAt,birdAt,18,6,-3,60,.12,14)],
  [hitC-.02,two({yaw:-.2,yaw2:.35,up:-.10,room:13,lens:60,least:27})],
  // The rain of feathers.
  [rains+.12,facing(birdAt,birdFaces,18,14,.5,-7,[0,0,0],58)],
  [rains+2.0,chase(birdAt,dragonAt,16,-6,5,62)],
  [rains+3.2,beside(dragonAt,[13,-2,13],[-13,-3.5,14],[0,1.5,0],62,.14,.20)],
  [rains+4.4,still([-6,1.5,14],[-2,1.4,8],dragonAt,60,[0,3,0])],
  [pierces-.6,two({yaw:-.6,yaw2:-.3,up:-.32,room:11,lens:62,least:26})],
  [pierces+.6,before(birdAt,14,11,6,-3,10,62,.20)],
  // The needle that hunts her over the water.
  [sweeps-.3,facing(dragonAt,dragonFaces,17,14,.55,-4,[0,0,0],56)],
  [sweeps+.8,(u,T)=>{birdAt(T+.35,A);sweptAt(T,B);C.copy(A).sub(B).setY(0).normalize();return {eye:[A.x+C.x*14+C.z*6,2.2+1.4*u,A.z+C.z*14-C.x*6],aim:[mix(A.x,B.x,.35),4.5,mix(A.z,B.z,.35)],lens:64,bank:.08*Math.sin(u*6)}}],
  [sweeps+2.2,(u,T)=>{dragonAt(T,A);sweptAt(T,B);C.copy(B).sub(A).setY(0).normalize();return {eye:[A.x-C.x*17+C.z*7,A.y+9,A.z-C.z*17-C.x*7],aim:[mix(A.x,B.x,.5),mix(A.y,B.y,.55),mix(A.z,B.z,.5)],lens:60,bank:-.08}}],
  [sweeps+3.4,beside(birdAt,[-13,3,13],[-9,-1,15],[2,3,0],62,.12,-.18)],
  // Her flame.
  [flames-.1,facing(birdAt,birdFaces,15,11,-.8,-1.5,[2,.5,0],56)],
  [flames+.8,two({yaw:.5,yaw2:.15,up:-.12,room:14,lens:60})],
  [flames+2.0,beside(dragonAt,[-16,-8,31],[-22,-9,28],[-9,3,0],60,.10,.12)],
  [breaks-.3,two({yaw:.1,yaw2:.5,up:.05,room:12,lens:60,least:26})],
  // The storm out of the clouds.
  [storms,still([-22,1.4,30],[-26,1.6,26],birdAt,68,[0,14,-10])],
  [storms+1.2,beside(birdAt,[11,-4,16],[14,-6,15],[-2,3,0],64,.10,.12)],
  [storms+2.2,(u,T)=>({eye:[-8+4*u,4,62-4*u],aim:[-6,36,-20],lens:66,bank:0})],
  // Blow after blow over the whole sky.
  [five-.3,two({yaw:.1,yaw2:-.05,up:-.2,room:14,lens:62,least:32})],
  [five+.42,two({yaw:-.35,yaw2:-.2,up:-.12,room:13,lens:62,least:30})],
  [five+1.02,two({yaw:.3,yaw2:.5,up:.12,room:13,lens:62,least:30})],
  [five+1.62,two({yaw:.05,yaw2:-.15,up:-.25,room:13,lens:62,least:30})],
  [five+2.22,two({yaw:-.3,yaw2:0,up:-.1,room:12,lens:62,least:28})],
  // Claw in claw, down into the lake.
  [locks,two({yaw:.5,yaw2:-.3,up:-.18,room:9.5,lens:58,least:21,bank:.10})],
  [locks+1.6,(u,T)=>{middle(T,A);const a=-.4-1.1*u;return {eye:[A.x+Math.sin(a)*19,A.y+7-9*u,A.z+Math.cos(a)*19],aim:[A.x,A.y,A.z],lens:58,bank:.24*Math.sin(u*3.1)}}],
  [locks+3.2,(u,T)=>{middle(T,A);return {eye:[A.x+3,A.y+17-3*u,A.z+13],aim:[A.x,A.y-5,A.z],lens:62,bank:-.28+.5*u}}],
  [locks+4.8,still([4,1.5,30],[1,1.7,25],middle,64,[0,1,0])],
  [crash-.06,glide([1,3.4,33],[-1,5.4,42],[0,8,-3],[0,17,-3],62,64)],
  [crash+1.6,two({yaw:1.15,yaw2:.85,up:.03,room:11,lens:60})],
  // Beam after beam.
  [crash+3.4,chase(birdAt,dragonAt,20,7,5,58)],
  [duels-.3,two({yaw:.35,yaw2:.15,up:.02,room:13,lens:60})],
  [duels+.8,chase(dragonAt,birdAt,15,5,3.6,62,.12)],
  [duels+1.6,chase(birdAt,dragonAt,15,-5,3.2,62,-.12)],
  [duels+2.4,still([-9,1.6,34],[-4,1.6,32],middle,68,[0,-9,0])],
  [duels+4,two({yaw:-.7,yaw2:-.35,up:.16,room:13,lens:60})],
  [duels+4.8,chase(dragonAt,birdAt,14,-6,-2,62,.12)],
  [duels+5.6,beside(birdAt,[-6,7,23],[-9,5,20],[5,-2,0],60,.12,-.12)],
  [gathers2,two({yaw:-1.12,yaw2:-.85,up:.03,room:11,lens:60})],
  [gathers2+2.4,facing(birdAt,birdFaces,16,11,-.55,-2,[1,1,0],52)],
  [gathers2+3.6,facing(dragonAt,dragonFaces,17,12,.55,-2,[-1,1.4,0],52)],
  // Two needles, two rivers, the whirl.
  [widens-1.62,two({yaw:.95,yaw2:.80,up:-.05,room:10,lens:58})],
  [widens-.02,(u,T)=>{clashAt(T,A);return {eye:[A.x*.7+4-8*u,A.y-9,A.z+44-7*u],aim:[A.x*.8,A.y,A.z],lens:60,bank:.05*(1-2*u)}}],
  [widens+2.4,chase(birdAt,clashAt,15,5,4,58,.04,12)],
  [widens+4,glide([-R-6.4,1.5,5.4],[-R-5.2,1.2,4.4],[-4,13,-6],[-3,15,-7],62)],
  [widens+5.6,(u,T)=>{clashAt(T,A);const a=.7-.5*u;return {eye:[A.x+Math.sin(a)*27,A.y-6+3*u,A.z+Math.cos(a)*27],aim:[A.x,A.y,A.z],lens:58,bank:.08}}],
  [widens+7.2,chase(dragonAt,clashAt,16,-5,3,58,-.04,12)],
  [widens+8.8,glide([2,4,64],[-3,7,56],[0,32,-20],[0,36,-20],66,62)],
  [widens+11.2,facing(birdAt,birdFaces,14,11,-.5,-1.6,[1,.8,0],54)],
  [gears-.02,(u,T)=>{clashAt(T,A);return {eye:[A.x*.8-5+7*u,A.y-12,A.z+52-4*u],aim:[A.x*.85,A.y+1,A.z],lens:62,bank:-.05*(1-2*u)}}],
  [gears+1.6,(u,T)=>{clashAt(T,A);const a=-.8+.6*u;return {eye:[A.x+Math.sin(a)*47,A.y+9-6*u,A.z+Math.cos(a)*47],aim:[A.x,A.y,A.z],lens:58,bank:.10}}],
  [gears+3.2,facing(dragonAt,dragonFaces,15,11,.5,-1.8,[-1,1.2,0],54)],
  [gears+4.4,glide([R+6,1.6,6],[R+4.6,1.3,4.6],[5,16,-7],[3,19,-8],64)],
  [gears+5.4,(u,T)=>{clashAt(T,A);return {eye:[A.x*.5,mix(20,14,u),mix(48,58,u)],aim:[A.x*.6,A.y,A.z],lens:62,bank:0}}],
  [bursts-.02,glide([0,9,62],[0,11,78],[0,31,-14],[0,36,-14],64,66)],
  // Silence, and out of it both come back greater.
  [bursts+1.8,glide([-9,1.3,16],[-9,1.3,11],[-9,1.8,-14],[-9,2.4,-14],56,50)],
  [reborn-.04,glide([-9,2.0,21],[-8,5.0,27],[-9,11,-14],[-7,36,-13],66,66)],
  [reborn+2.05,facing(birdAt,birdFaces,20,17,-.4,-3,[0,1,0],58)],
  [drinks-.2,beside(dragonAt,[-9,-7,20],[-4,-8,22],[0,2,0],62)],
  [drinks+1.4,facing(dragonAt,dragonFaces,17,12,.45,-3,[-1,1.4,0],56)],
  [again-.7,two({yaw:.1,yaw2:-.05,up:-.2,room:15,lens:62,least:36})],
  [again+.8,two({yaw:.5,yaw2:.25,up:-.1,room:14,lens:60})],
  [LATERS[1]-.5,two({yaw:-.35,yaw2:-.1,up:-.24,room:14,lens:62,least:36})],
  [LATERS[2]-.6,two({yaw:.3,yaw2:.6,up:.08,room:14,lens:62,least:36})],
  [LATERS[3]-.6,(u,T)=>{middle(T,A);return {eye:[A.x*.5+4,2.0,mix(44,38,u)],aim:[A.x*.8-1,mix(A.y,10,.5),A.z],lens:66,bank:.06}}],
  [again+5.2,two({yaw:-.2,yaw2:.1,up:-.16,room:14,lens:60})],
  // Up round the pillar.
  [winds-.4,(u,T)=>({eye:[10-6*u,6+6*u,-4-6*u],aim:[0,mix(28,38,u),PILLAR[1]],lens:68,bank:.06})],
  [winds+2.4,before(birdAt,15,12,-7,-3,12,62,.16)],
  [winds+4,(u,T)=>{middle(T,A);const a=.5-.9*u;return {eye:[PILLAR[0]+Math.sin(a)*47,A.y-12,PILLAR[1]+Math.cos(a)*47],aim:[PILLAR[0],A.y+3,PILLAR[1]],lens:64,bank:.12*(1-2*u)}}],
  [winds+6.4,before(dragonAt,16,13,7,3,-11,62,-.16)],
  [winds+8,(u,T)=>{middle(T,A);const a=-.6+.8*u;return {eye:[PILLAR[0]+Math.sin(a)*44,A.y+11,PILLAR[1]+Math.cos(a)*44],aim:[PILLAR[0],A.y-4,PILLAR[1]],lens:64,bank:-.10*(1-2*u)}}],
  [winds+10.4,(u,T)=>{middle(T,A);return {eye:[PILLAR[0]+4,A.y-26,PILLAR[1]+44],aim:[PILLAR[0],A.y+5,PILLAR[1]],lens:66,bank:.10}}],
  // Over the clouds, and the last rush.
  [above-.2,(u,T)=>{middle(T,A);return {eye:[3,mix(100,122,u),-2+8*u],aim:[A.x,A.y,A.z],lens:64,bank:0}}],
  [above+1.4,two({yaw:1.0,yaw2:.65,up:.04,room:12,lens:60})],
  [above+3.4,before(birdAt,16,12,-6,-3,10,56)],
  [above+4,facing(birdAt,birdFaces,16,12.5,-.55,1.5,[1,.8,0],54)],
  [above+5.2,facing(dragonAt,dragonFaces,17,14,.42,.5,[-1,1.2,0],54)],
  [above+6,chase(dragonAt,birdAt,22,-7,4.5,50,.06,17)],
  [last-1.3,chase(birdAt,dragonAt,17,5,3.4,60,.10,13)],
  [last-.8,two({yaw:-.05,yaw2:0,up:-.04,room:13,lens:60,least:38})],
  // What is left: two who still stand, and one light.
  [last+1.3,glide([-2.2,1.5,24],[0,1.35,20.6],[0,8.4,1],[0,4.6,1.6],64,60)],[fades+1,glide([0,1.35,20.6],[0,1.3,19.4],[0,4.6,1.6],[0,3.7,1.8],60,58)]]
const starts=cut.map(c=>c[0])
starts.forEach((t,i)=>{if(i&&t<=starts[i-1])throw Error(`shots of the duel out of order at ${t}`)})
// Seconds of the take at which the picture changes.
export const cuts=[...starts.slice(1),ends]
// Blows that shake the lens: how hard, for how long.
const blows=[[meetsA,.5,.5],[bird,.55,.5],[dragon,.7,.5],[cries,.3,.9],[cries+BAR,.45,.9],[hitA,1.1,.55],[hitB,1,.55],[hitC,1,.55],[pierces,.9,.5],[sweeps+1.6,.4,1.4],[flames+.3,.4,1.6],[breaks,.9,.5],...FIVES.map(t=>[t,.8,.4]),[locks,.9,.5],[crash,2.0,1.1],...Array.from({length:8},(_,k)=>[duels+.8*k+.13,.5,.35]),[widens,1.1,1.6],[gears,1.4,1.8],[bursts,2.0,1.2],[reborn,1.1,.9],...LATERS.map(t=>[t,1.1,.55]),[winds,.9,.5],[last,2.1,1.2]]
const jolt=(T,s)=>{let sum=0;for(const [at,power,lasts] of blows){const t=T-at;if(t>=0&&t<lasts*3)sum+=power*Math.exp(-t/lasts*2.2)*Math.sin(t*(47+s*9)+s*2.1+Math.sin(t*(29-s*3)))}return sum}
export function shotAt(t,{viewMode}={}){
  // A blow goes on shaking the lens while the picture all but stands.
  const T=storyAt(t),J=plainAt(t)
  if(viewMode==='normal'){const v=two({yaw:.1,up:0,room:15,lens:58,least:34})(0,Math.max(T,bird+1));return T<bird+1?{eye:[0,5.8,31],aim:[0,8.2,0],lens:60,fitLens:1.05,bank:0,rush:0,half:18}:{...v,fitLens:1.05,rush:0,half:26}}
  const i=Math.max(0,starts.findLastIndex(s=>s<=T)),v=cut[i][1](held((T-starts[i])/((starts[i+1]??ends)-starts[i])),T)
  // The hand that holds it, and every blow that goes through it.
  const far=Math.hypot(...v.eye.map((x,j)=>x-v.aim[j])),k=far*.0042,hand=s=>Math.sin(T*2.3+s*2)*.55+Math.sin(T*3.9+s*4.4)*.3
  const eye=v.eye.map((x,j)=>x+(hand(j)*.05+jolt(J,j)*.16)*Math.min(2.5,1+far*.012)),aim=v.aim.map((x,j)=>x+k*(hand(j+3)+jolt(J,j+3)*2.9))
  eye[1]=Math.max(.75,eye[1])
  return {eye,aim,lens:v.lens,fitLens:1.05,bank:v.bank+.004*hand(7)+.018*jolt(J,7),rush:0,half:far*Math.tan(v.lens*Math.PI/360)}
}

