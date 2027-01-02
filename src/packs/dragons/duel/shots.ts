import {Quaternion,Vector3} from 'three'
import {MOON} from './moon.js'
import {LATERS,MEETS,REBIRTH,birdAt,birdBack,birdFaces,clashAt,dragonAt,dragonFaces,dragonGrown,middle,sweptAt} from './flights.js'
import {CHARGE,PILLAR} from './course.js'
import {KICKS,SLAMS} from './fall.js'
import {HIGH} from './doors.js'
import {BAR,DUEL,FIELD,HOLD,PITCH,SKY,STOP,eased,filmAt,held,mix,plainAt,stillAt,storyAt,swayed} from './score.js'

// The cut of the duel. The lens stands low on the water, flies with one of the
// two, or keeps both in the picture however far apart they are. What a shot is
// about lies on the golden section. Most shots do not end in a cut: the lens
// flows round what it looks at into the next place, for as many seconds as a shot
// says, and a cut is kept for a blow and for a new place.
// The rules of the cut: the lens stays on the near side of the line between both, so
// the fire comes from the left and the storm from the right, and who crosses the
// line does it before our eyes. It is cut in the middle of a movement, and that
// movement goes on the same way in the next picture. A wide one shows the place, a
// near one the will, a wide one what came of it. The line is broken once: when
// both have fallen into the lake.
const {bolts,comets,lines,meetsA,writes,tears,builds,meets,bird,dragon,climbA,climbB,faces,cries,parts,slices,first,showers,answers,rushes,hitA,hitB,hitC,rains,pierces,sweeps,swept,flames,breaks,storms,five,locks,crash,duels,gathers2,widens,gears,bursts,reborn,drinks,again,winds,above,last,fades,ends}=DUEL
const A=new Vector3(),B=new Vector3(),C=new Vector3(),D=new Vector3(),R=PITCH
const line=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
// On its way from one end of a shot to the other the lens slows down and never
// stands. It is asked for a moment before and after its shot, too.
const drift=u=>u*(1.4-.4*u)
// A still place that drifts: eye and aim from one to the other.
const glide=(from,to,aim,aim2,lens,lens2=lens,bank=0)=>u=>{const k=drift(u);return {eye:line(from,to,k),aim:line(aim,aim2,k),lens:mix(lens,lens2,k),bank:bank*(1-2*u)}}
// The same, told from the middle of the fight.
const out=p=>[p[0],p[1],p[2]+FIELD],field=(from,to,aim,aim2,...more)=>glide(out(from),out(to),out(aim),out(aim2),...more as [number,number?,number?])
const soft=(at,T,out,late=.10)=>{out.set(0,0,0);for(const [back,w] of [[.03,.3],[.12,.4],[.24,.3]])out.addScaledVector(at(T-back-late+.10,D),w);return out}
// Beside something that flies: `off` seen from it, `late` seconds behind it.
const beside=(at,off,off2,over,lens,late=.10,bank=0)=>(u,T)=>{
  soft(at,T,A,late);at(T,B);const o=line(off,off2,u)
  return {eye:[A.x+o[0],Math.max(1.3,A.y+o[1]),A.z+o[2]],aim:[mix(A.x,B.x,.6)+over[0],mix(A.y,B.y,.6)+over[1],mix(A.z,B.z,.6)+over[2]],lens,bank:bank*(1-u)}
}
// Over the shoulder of one, the other before it and what it strikes behind that:
// `back` metres, `side` always to the near side of the line, `up`.
const over=(at,to,back,side,up,lens,bank=0,back2=back,ahead=.46)=>(u,T)=>{
  soft(at,T,A,.16);to(T,B);C.copy(B).sub(A).normalize();const d=mix(back,back2,u),flip=C.x>0?1:-1,x=-C.z*flip,z=C.x*flip,l=Math.hypot(x,z)||1
  return {eye:[A.x-C.x*d+x/l*side,Math.max(1.3,A.y-C.y*d*.6+up),A.z-C.z*d+z/l*side],aim:[mix(A.x,B.x,ahead),mix(A.y,B.y,ahead),mix(A.z,B.z,ahead)],lens,bank:bank*(1-2*u)}
}
// She flies breast up: her wings lie open to a lens before and under her, or
// behind and over her, and are two ropes from everywhere else. So `up` is never
// much less than `far` and has the other sign. The lens leans into the bend
// with whom it shows, by `leans` of the way.
// Flies ahead of one and looks back into its face: `far` metres before it, a
// little to its side and `up` metres over its own back, wherever that turns in a
// bend: so both wings lie open before the lens and are no two ropes.
const U=new Vector3(),side1=new Vector3()
const F=new Vector3(),W=new Vector3()
// `ROOM`: her span is forty metres, and all of it belongs into the picture.
const ROOM=1.36
const before=(at,far,far2,side,side2,up,lens,bank=0,leans=.65)=>(u,T)=>{
  soft(at,T,A,.02);A.lerp(at(T,B),.5);C.set(0,0,0);U.set(0,1,0)
  for(const d of [.12,.22,.32]){at(T+d,D);at(T-d,B);C.add(D).sub(B);U.add(side1.copy(D).add(B).addScaledVector(at(T,D),-2).multiplyScalar(.024/(d*d)))}
  C.normalize();if(at===birdAt)birdBack(T-.12,U).add(birdBack(T,side1)).add(birdBack(T+.12,side1))
  U.addScaledVector(C,-U.dot(C)).normalize();side1.crossVectors(U,C)
  const k=share(at)*ROOM,d=k*mix(far,far2,u),s=k*mix(side,side2,u),e=[0,1,2].map(i=>A.getComponent(i)+C.getComponent(i)*d+side1.getComponent(i)*s+U.getComponent(i)*up*k)
  e[1]=Math.max(1.3,e[1])
  const aim=[A.x+C.x*1.2,A.y+C.y*1.2,A.z+C.z*1.2]
  F.set(aim[0]-e[0],aim[1]-e[1],aim[2]-e[2]).normalize();W.set(-F.z,0,F.x).normalize();D.crossVectors(W,F)
  return {eye:e,aim,lens,bank:bank*(1-2*u)-leans*Math.atan2(U.dot(W),Math.max(.25,Math.abs(U.dot(D)))*(U.dot(D)<0?-1:1))}
}
// In front of one that hangs in the air.
const facing=(at,yaw,far,far2,side,up,over,lens)=>(u,T)=>{
  soft(at,T,A,.02);const k=share(at)*1.28,a=yaw(T)+side,d=k*mix(far,far2,drift(u))
  return {eye:[A.x+Math.sin(a)*d,Math.max(1.3,A.y+up*k),A.z+Math.cos(a)*d],aim:[A.x+over[0]*k,A.y+over[1]*k,A.z+over[2]*k],lens,bank:0}
}
// Far off with a long lens, the moon behind it: it flies through the disc.
const moonlit=(at,far,far2,through,lens,over=0)=>(u,T)=>{
  soft(at,T,A,.02);C.fromArray(MOON).sub(A).normalize();const d=mix(far,far2,u),x=mix(-through,through,u)
  return {eye:[A.x-C.x*d-x*.15,A.y-C.y*d+over,A.z-C.z*d],aim:[A.x-x,A.y+over*.4,A.z],lens,bank:0}
}
// Both in the picture, whatever they do: the lens turns round their middle and
// steps back until there is `room` metres beside each of them.
const two=({yaw=0,yaw2=yaw,up=0,room=10,lens=54,bank=0,lead=0,ahead=0,low=1.4,least=16}={})=>(u,T)=>{
  soft(birdAt,T+lead,A,.02);soft(dragonAt,T+lead,B,.02);C.copy(A).add(B).multiplyScalar(.5)
  const a=mix(yaw,yaw2,u),x=Math.cos(a),z=-Math.sin(a),nx=Math.sin(a),nz=Math.cos(a),dx=B.x-A.x,dz=B.z-A.z,wide=Math.abs(dx*x+dz*z)/2+room,high=Math.abs(B.y-A.y)/2+room*.62,deep=Math.abs(dx*nx+dz*nz)/2,t=Math.tan(lens*Math.PI/360)
  const d=Math.max(least*.84,(wide-room*.22)/(t*1.6),(high-room*.14)/(t*.86))+deep
  return {eye:[C.x+nx*d,Math.max(low,C.y+up*d),C.z+nz*d],aim:[C.x,C.y+ahead,C.z],lens,bank:bank*(1-2*u)}
}
// Round the middle of both, however fast they fall: `yaw` and height as angles.
const rounds=(yaw,yaw2,rise,rise2,far,far2,lens,bank=0)=>(u,T)=>{
  soft(middle,T,A,.02);const k=drift(u),a=mix(yaw,yaw2,k),e=mix(rise,rise2,k),d=mix(far,far2,k)
  return {eye:[A.x+d*Math.sin(a)*Math.cos(e),Math.max(1.6,A.y+d*Math.sin(e)),A.z+d*Math.cos(a)*Math.cos(e)],aim:[A.x,A.y,A.z],lens,bank:bank*Math.sin(u*3.1)}
}
// The dragon is greater than the bird: the lens keeps the same share of it.
const BIG=dragonGrown(0),share=at=>at===dragonAt?BIG:1
const still=(eye,eye2,at,lens,over=[0,0,0],bank=0)=>(u,T)=>{soft(at,T,A,.0);return {eye:line(eye,eye2,u),aim:[A.x+over[0],A.y+over[1],A.z+over[2]],lens,bank}}
type Shot = (u:number,time:number)=>{eye:number[],aim:number[],lens:number,bank:number}
const cut:[start:number, shot:Shot, transition?:number][]=[
  // The mages: strikes on the ward, comets over the water, both lines, hand against hand.
  [bolts,glide([-R-2.6,1.0,5.8],[-R-1.4,1.5,6.8],[-R+1.4,2.7,0],[-R+2.0,2.6,0],54,50,.05)],
  [bolts+1.6,glide([R+5.4,2.5,5.2],[R+4.2,2.2,3.6],[-R+6,3.4,-1],[-R+5,3.0,-.6],44,40)],
  [comets-.4,glide([-R-3.8,2.2,4.4],[-R-3.0,3.4,3.4],[-R+6,5.0,-1],[R-8,6.0,0],56,50)],
  [comets+.8,glide([R+2.2,1.0,6.4],[R+4.4,1.8,5.6],[R-2.6,3.0,0],[R-3.4,2.8,0],54,50,-.05)],
  [lines,glide([-1.5,1.1,13.5],[1.2,1.5,10.6],[0,2.6,0],[0,3.2,0],66,60)],
  [lines+BAR-.35,glide([-R+1,6.4,12],[-R+7,3.2,14.6],[-4,1.2,0],[1,2.2,0],58,54,.08),1.2],
  [lines+2*BAR-.02,glide([R-2,1.1,8.6],[4.6,1.6,10.6],[4,2.2,0],[0,3.0,0],60,56,-.06),1.2],
  [meetsA-.8,glide([-7.4,1.2,9.6],[-2.4,1.7,8.8],[.4,2.7,0],[0,2.9,0],62,56),1],
  // They write.
  [writes+.8,glide([R+6.6,1.0,7.6],[R+3.2,1.5,8.4],[R-2.2,2.3,-.4],[R-1.6,2.4,-.6],46,43)],
  [writes+2.4,glide([-R-8.4,3.4,5.6],[-R-6.6,2.7,4.4],[-R+3.4,2.5,-1],[-R+4.6,2.7,-1.4],46,44)],
  [writes+4,glide([R+3.6,3.9,-5.2],[R+2.2,3.2,-6.6],[R-4.5,1.9,2.6],[R-5.5,2.2,1.8],56,52,.06)],
  [tears,glide([-R+2.4,.8,11.2],[-R-2.6,2.0,9.0],[-R+1.0,3.0,-1],[-R+.6,3.4,-1],52)],
  [tears+1.2,glide([R-4.6,1.0,7.2],[R+1.6,3.0,9.6],[R-.8,3.2,-1],[R-.8,3.5,-1],50)],
  // Ring after ring, one machine.
  [builds,glide([-R+8.4,1.0,9.4],[-R+3.6,2.6,13.4],[-R+1.4,3.4,-1],[-R+1.0,6.0,-2],62)],
  [builds+1.6,glide([R-10.5,1.1,11.5],[R-8,3.2,16.6],[R-1,5.0,-2],[R-2.2,9.0,-4],62),1.2],
  [meets,glide([0,4.6,27],[0,5.4,31.5],[0,6.6,-4],[0,7.4,-4],60,60),1.2],
  // Tooth against tooth, close by: what is ground off flies at the lens.
  [meets+.95,glide([1.9,2.3,4.6],[.7,1.5,3.3],[-.5,2.6,-4.2],[0,2.2,-4.2],54,50,.06)],
  // It goes up at the clouds, stones and all. The lens is driven back over the lake
  // by it, a hundred metres in three seconds: the mages grow small, and before them
  // two doors open that look down at the water.
  [SKY.spouts-.12,(u,T)=>{
    const w=swayed(SKY.spouts+.1,bird-.5,T),up=eased(SKY.spouts-.1,SKY.spouts+1,T),falls=eased(bird-.05,bird+.7,T);middle(T,A)
    return {eye:[2.4*(1-w),mix(1.3,2.1,w)+5*Math.sin(3.1416*w),mix(26,FIELD+60,w)],aim:[0,mix(mix(8,30,up),mix(HIGH-9,A.y-2,falls),w),mix(-10,mix(FIELD-42,A.z,falls),w)],lens:mix(66,60,w),bank:-.05*Math.sin(3.1416*w)}}],
  // Both fall, wings laid back, each for a moment in a picture of its own: down, down.
  [bird+.52,before(birdAt,17,15,5,3,-7,58,.12,.2)],
  [bird+.86,before(dragonAt,17,15,-5,-3,-7,58,-.12,.2)],
  // A hand over the water: down once more, and all of it stops before the lens.
  [bird+1.18,(u,T)=>{middle(T,A);const back=eased(bird+1.62,bird+2.0,T)*(1-eased(bird+2.0,bird+2.9,T));return {eye:[0,1.7+1.5*back,FIELD+58-7*drift(u)+3*back],aim:[0,Math.max(9.4,A.y*.9+2),mix(A.z,FIELD,.5)],lens:66,bank:0}}],
  // One stroke, and up: the lens under them, once round while they go round each other.
  [climbA-1.05,two({yaw:.05,yaw2:.42,up:-.42,room:13,lens:62,least:33,bank:-.06}),.9],
  [climbA+.35,two({yaw:.42,yaw2:-.30,up:-.16,room:13,lens:62,least:33,bank:.08}),1.1],
  // Face to face, each cry, and off to both ends of the lake.
  [climbB+1.05,facing(birdAt,birdFaces,23,12.5,.42,-3.2,[1.4,1.6,0],52)],
  [cries+1.24,facing(dragonAt,dragonFaces,24,13,-.42,-3.2,[-1.6,2,0],52)],
  [parts-.32,field([0,4.2,66],[0,2.8,60],[0,27,0],[0,20,2],62,66)],
  // Low over the lake, she to the right, it to the left, and what they breathe cuts it open.
  [parts+1.12,beside(birdAt,[17,-5.5,19],[13,-4.5,17],[3,0,0],62,.10,.06)],
  [slices+.02,beside(dragonAt,[-23,-5.5,22],[-20,-5,20],[-7,-3,0],64,.10,-.06)],
  // Both cuts run at each other and meet before the lens.
  [slices+.56,(u,T)=>{const w=eased(first-.02,first+.5,T);return {eye:[1.5-1.5*u,mix(1.8,7.5,w)+1.2*w*Math.sin(u*5),MEETS.z+mix(42,55,w)-3*u],aim:[0,mix(8,15,w),MEETS.z],lens:mix(70,66,w),bank:.03*(1-2*u)}}],
  // Fire comes down on the dragon: she over it, it close over the water, away from what goes off behind it.
  [first+1.22,facing(birdAt,()=>.55,24,20,.25,-9,[2,-1,0],58)],
  [first+1.92,beside(dragonAt,[-24,2.5,21],[-21,-1,25],[2,0,-2],64,.06,-.08)],
  // It throws itself round and hunts her over the lake.
  [answers-.24,over(dragonAt,birdAt,26,9,8,62,.08,22,.62)],
  [answers+.74,beside(birdAt,[-19,-7,20],[-16,-6,19],[5,-2,0],64,.10,-.06)],
  // At each other, from both ends of the picture.
  [rushes-.42,two({yaw:-.12,yaw2:.06,up:-.10,room:13,lens:60,least:33,bank:.04})],
  [hitA+.62,before(birdAt,14,12,-5,3,-10,62,-.14),1],
  [hitB-1.2,before(birdAt,-14,-13,5,-3,11,62,.08),1.1],
  // Low over the water, and then after the dragon, on the side it was seen from.
  [hitB-.42,(u,T)=>{middle(hitB,A);dragonAt(T+.14,B);const k=eased(hitB-.02,hitB+.40,T);return {eye:[mix(6,-3,k),1.6,A.z+33+3*k],aim:[mix(0,B.x,k*.8),mix(7.4,B.y,k*.8),mix(A.z,B.z,k*.8)],lens:mix(64,66,k),bank:.06*(1-2*u)}}],
  [hitB+.62,beside(dragonAt,[-13,-8,28],[-9,-9,26],[1,.6,0],62,.06,.10),.8],
  [hitC-1.0,over(dragonAt,birdAt,25,8,-4,60,.10,20),1],
  [hitC-.06,two({yaw:.28,yaw2:-.10,up:-.14,room:13,lens:60,least:33}),1],
  // The rain of feathers.
  [rains+.12,facing(birdAt,birdFaces,19,16,.25,-10,[0,0,0],58)],
  [rains+2.0,over(birdAt,dragonAt,22,8,6,62),1.1],
  [rains+3.2,beside(dragonAt,[17,-3,20],[-15,-4.5,21],[0,1.5,0],62,.14,.14),1.2],
  [rains+4.4,still(out([-10,1.6,26]),out([-4,1.5,18]),dragonAt,62,[0,3,0])],
  [pierces-.6,two({yaw:-.45,yaw2:-.2,up:-.32,room:12,lens:62,least:32}),1],
  [pierces+.6,before(birdAt,14,12,6,-3,-10,62,.14),1],
  // The needle that hunts her over the water: who shoots, and always where it strikes.
  [sweeps-.3,facing(dragonAt,dragonFaces,18,15,.45,-4,[0,0,0],56)],
  [sweeps+.8,(u,T)=>{birdAt(T+.35,A);sweptAt(T,B);C.copy(A).sub(B).setY(0).normalize();const k=C.x<0?1:-1;return {eye:[A.x+C.x*15+k*C.z*21,3.4+1.8*u,A.z+C.z*15-k*C.x*21],aim:[mix(A.x,B.x,.45),8,mix(A.z,B.z,.45)],lens:66,bank:.05*Math.sin(u*6)}}],
  [sweeps+1.9,(u,T)=>{dragonAt(T,A);sweptAt(T,B);C.copy(B).sub(A).setY(0).normalize();return {eye:[A.x-C.x*25+C.z*9,A.y+11,A.z-C.z*25-C.x*9],aim:[mix(A.x,B.x,.52),mix(A.y,B.y,.6),mix(A.z,B.z,.52)],lens:62,bank:-.06}}],
  [sweeps+3.2,before(birdAt,-14,-12,-6,4,10,62,-.12),1.1],
  // Her flame.
  [flames-.1,facing(birdAt,birdFaces,18,14,.7,-2,[2,.5,0],56)],
  [flames+.8,two({yaw:.42,yaw2:.12,up:-.12,room:14,lens:60,least:32}),1.1],
  [flames+2.0,beside(dragonAt,[-18,-9,34],[-24,-10,31],[-9,3,0],60,.10,.10),1.2],
  [breaks-.3,two({yaw:.1,yaw2:.45,up:.05,room:13,lens:60,least:32}),1],
  // The storm hunts her: from behind over her back, both of them, and then all of it:
  // the tornado comes down between them and the mages.
  [storms,before(birdAt,-16,-14,3,-3,12,62,0),1.1],
  [storms+1.36,two({yaw:.34,yaw2:.20,up:-.22,room:13,lens:60,least:33}),1.1],
  [storms+2.2,(u,T)=>{soft(middle,T,A);return {eye:[-10+5*u,3.4,FIELD+66-5*u],aim:[A.x*.6,mix(33,A.y,.5),mix(A.z,FIELD-30,.4)],lens:66,bank:0}}],
  // All five blows in one breath: the lens goes once round them while they wind themselves up the sky.
  [five-.4,two({yaw:.50,yaw2:-.85,up:-.30,room:13,lens:62,least:34,bank:.05}),1.1],
  // Claw in claw, down into the lake: one flight of the lens, no cut. It goes round
  // them up to the clouds, looks over its back down on her, steps aside when she
  // kicks it off, falls before them and is at the water first.
  [locks,rounds(-.95,-.62,-.30,-.10,31,27,58,.05),1.2],
  [locks+1.45,rounds(-.62,-.95,.20,.52,27,29,60,-.05),1.2],
  [KICKS-.12,two({yaw:-.9,yaw2:-1.1,up:.06,room:15,lens:62,least:34,bank:.05}),.9],
  [SLAMS-.2,rounds(-1.06,-.62,-.34,-.60,32,28,62,.06),1],
  [SLAMS+.95,rounds(-.62,-.10,-.52,-.30,28,28,64,-.08),1],
  [SLAMS+1.65,(u,T)=>{soft(middle,Math.min(T,crash),A,.02);return {eye:[mix(-1,4,u),mix(6,2.7,drift(u)),FIELD+34],aim:[A.x*.7,Math.max(3,A.y*.88+1),A.z],lens:66,bank:.03}},1.1],
  [crash+.02,field([4,2.8,35],[2,8.5,48],[0,4,-3],[0,11,-3],64,68),.7],
  // Under the water two lights run apart, and each breaks out before a lens of its own,
  // now on the other side: here the line is broken, both come back as others.
  [crash+1.12,(u,T)=>{soft(birdAt,T,A,.02);return {eye:[-63-3*u,1.8+1.6*u,FIELD+11+5*u],aim:[mix(-22,A.x,eased(crash+1.05,crash+1.6,T)),Math.max(3.4,A.y),mix(FIELD-5,A.z,.7)],lens:66,bank:.05*(1-2*u)}}],
  [crash+2.02,(u,T)=>{soft(dragonAt,T,A,.02);return {eye:[74+2*u,1.8+1.8*u,FIELD+14+4*u],aim:[A.x,Math.max(3.8,A.y),A.z],lens:66,bank:-.05*(1-2*u)}}],
  [crash+3.0,before(dragonAt,-16,-14,5,-3,11,60,.08),1.1],
  // Beam after beam: over the shoulder of whoever shoots, and the lake goes off behind the other.
  [crash+4.0,over(birdAt,dragonAt,24,8,8,60,0,22)],
  [duels-.98,over(dragonAt,birdAt,30,11,8,62,.05,27,.5),1.2],
  [duels+.76,over(birdAt,dragonAt,25,10,7.5,62,-.05,22,.5)],
  [duels+1.56,field([8,2.2,44],[2,1.8,40],[0,23,-12],[0,22,-12],70)],
  [duels+3.16,two({yaw:.30,yaw2:.08,up:.30,room:14,lens:62,least:36,bank:.04})],
  [duels+4.76,over(dragonAt,birdAt,29,10,-5,62,-.05,25,.5)],
  [duels+5.56,over(birdAt,dragonAt,24,9,6,62,.05,21,.5)],
  [gathers2,facing(birdAt,birdFaces,18,14.5,.5,-2,[1,1,0],58),1.3],
  [gathers2+1.2,two({yaw:.42,yaw2:.20,up:-.24,room:9,lens:58,least:30,bank:-.05}),1.2],
  [gathers2+2.4,facing(birdAt,birdFaces,17,12,.45,-2,[1,1,0],52)],
  [gathers2+3.6,facing(dragonAt,dragonFaces,18,13,-.45,-2,[-1,1.4,0],52)],
  // Two needles, two rivers, the whirl.
  [widens-1.62,facing(birdAt,birdFaces,15,12,.5,-1.8,[1,.8,0],56)],
  [widens-.70,facing(dragonAt,dragonFaces,16,13,-.5,-1.6,[-1,1.2,0],58)],
  [widens-.02,(u,T)=>{clashAt(T,A);return {eye:[A.x*.7+4-8*u,A.y-9,A.z+50-6*u],aim:[A.x*.8,A.y,A.z],lens:62,bank:.05*(1-2*u)}}],
  [widens+2.4,(u,T)=>{birdAt(T,A);clashAt(T,C);const z=mix(46,37,u);return {eye:[mix(A.x,C.x,.30)-6+5*u,mix(A.y,C.y,.4)-9+5*u,A.z+z],aim:[mix(A.x,C.x,mix(.36,.48,u)),mix(A.y,C.y,.5)+1,mix(A.z,C.z,.5)],lens:62,bank:.07-.06*u}},1.3],
  [widens+4,field([-47,1.7,40],[-39,1.4,33],[-5,24,-12],[-3,26,-12],64)],
  [widens+5.6,(u,T)=>{clashAt(T,A);const a=.6-.5*u;return {eye:[A.x+Math.sin(a)*34,A.y-7+3*u,A.z+Math.cos(a)*34],aim:[A.x,A.y,A.z],lens:60,bank:.06}}],
  [widens+7.2,over(dragonAt,clashAt,14,19,4,62,-.04,10),1.3],
  [widens+8.8,field([2,4,66],[-3,7,58],[0,32,-20],[0,36,-20],66,62)],
  [widens+11.2,facing(birdAt,birdFaces,15,12,.5,-1.6,[1,.8,0],54)],
  [gears-.02,(u,T)=>{clashAt(T,A);return {eye:[A.x*.8-5+7*u,A.y-12,A.z+55-4*u],aim:[A.x*.85,A.y+1,A.z],lens:62,bank:-.05*(1-2*u)}}],
  [gears+1.6,(u,T)=>{clashAt(T,A);const a=-.7+.5*u;return {eye:[A.x+Math.sin(a)*50,A.y+9-6*u,A.z+Math.cos(a)*50],aim:[A.x,A.y,A.z],lens:58,bank:.08}},1.3],
  [gears+3.2,facing(dragonAt,dragonFaces,16,12,-.5,-1.8,[-1,1.2,0],54)],
  [gears+4.4,field([48,2.0,42],[41,1.7,36],[5,24,-12],[2,27,-12],64)],
  [gears+5.4,(u,T)=>{clashAt(T,A);return {eye:[A.x*.5,mix(20,14,u),FIELD+mix(50,60,u)],aim:[A.x*.6,A.y,A.z],lens:62,bank:0}},1.2],
  [bursts-.02,field([0,8,76],[0,11,95],[0,30,-14],[0,35,-14],62,64),.8],
  // She falls, burning, into the lake; the water closes and glows, and
  // out of the same place she rises. No cut: nothing here may be missed.
  [bursts+.92,(u,T)=>{
    soft(birdAt,T,A,.02);const under=eased(bursts+1.5,bursts+2.1,T)*(1-eased(reborn-.12,reborn+.32,T)),up=eased(reborn,reborn+1.3,T)
    return {eye:[REBIRTH[0]+27-2.5*u+5*up,1.7+.62*Math.max(0,A.y-22)*up,REBIRTH[1]+34-4*u+8*up],aim:[mix(A.x,REBIRTH[0]+4,under),mix(Math.max(1.5,A.y),4.2,under),mix(A.z,REBIRTH[1],under)],lens:mix(mix(62,44,under),64,up),bank:.03*Math.sin(u*3)}}],
  [reborn+1.75,facing(birdAt,birdFaces,22,18,.4,-3,[0,1,0],58),1.2],
  // Out of the cloud that took it the dragon comes back.
  [drinks-.62,beside(dragonAt,[-10,-22,25],[-6,-11,26],[0,2,0],62)],
  [drinks+1.4,facing(dragonAt,dragonFaces,18,14,-.60,-3,[-1,1.4,0],56),1.1],
  // Four blows, and before each of them the face of one who comes for it.
  [again-.7,before(birdAt,14,12,5,-3,-10,62,.08)],
  [again-.22,two({yaw:.60,yaw2:.35,up:-.36,room:12,lens:60,least:32}),1],
  [again+.66,before(dragonAt,15,13,-5,3,-10,62,-.08),1.1],
  [LATERS[1]-.24,two({yaw:-.60,yaw2:-.35,up:.30,room:12,lens:60,least:32}),1],
  [LATERS[1]+.66,before(birdAt,14,12,-5,3,-10,62,-.08),1.1],
  [LATERS[2]-.24,two({yaw:.60,yaw2:.32,up:-.40,room:12,lens:60,least:33}),1],
  [LATERS[2]+.66,before(dragonAt,15,12,5,-3,-10,62,.08),1.1],
  [LATERS[3]-.24,(u,T)=>{middle(T,A);return {eye:[A.x*.5-12,2.2,FIELD+mix(42,37,u)],aim:[A.x*.8-1,mix(A.y,10,.5),A.z],lens:66,bank:.04}},1],
  [LATERS[3]+.70,before(birdAt,-14,-12,-5,3,-10,62,.08),1.1],
  // Round the tornado, she one way, it the other, higher and higher. First all of it
  // from the lake, the mages small behind its foot; then with her behind it; both as
  // they strike before it; with the dragon; from above, down into the eye; from under it.
  [winds-.62,(u,T)=>{const k=drift(u);return {eye:[26-12*k,mix(2.2,9,k),PILLAR[1]+mix(104,90,k)],aim:[mix(3,0,k),mix(35,38,k),PILLAR[1]],lens:66,bank:.03*(1-2*u)}}],
  [winds+2.0,before(birdAt,15,13,-6,-3,-10,62,.12)],
  [winds+2.86,two({yaw:.22,yaw2:-.10,up:-.30,room:13,lens:62,least:34,bank:.05}),1.1],
  [winds+4.1,before(dragonAt,15,13,5,3,-10,62,-.12)],
  [winds+5.5,(u,T)=>{const k=drift(u);return {eye:[34-26*k,69-3*k,PILLAR[1]+52-8*k],aim:[2,mix(38,42,k),PILLAR[1]+4],lens:66,bank:.10*(1-2*u)}}],
  [winds+7.3,before(birdAt,14,12,6,-3,-10,62,.12)],
  [winds+8.7,two({yaw:-.35,yaw2:.05,up:-.62,room:12,lens:62,least:33,bank:-.08}),1.1],
  [winds+10.3,before(dragonAt,15,13,5,-3,-10,62,.10),1.1],
  [winds+11.5,(u,T)=>{soft(middle,T,A,.02);return {eye:[A.x*.4+9-6*u,A.y-22+8*u,PILLAR[1]+46],aim:[A.x*.6,A.y+3,A.z],lens:64,bank:.05}},1.0],
  // Over the clouds, and the last rush.
  [above-.2,(u,T)=>{middle(T,A);return {eye:[3,mix(100,122,u),A.z+34+8*u],aim:[A.x,A.y,A.z],lens:64,bank:0}}],
  [above+1.4,moonlit(dragonAt,66,58,5,30)],
  [above+2.7,still([-160,121,-8],[-163,119,-20],birdAt,54)],
  [above+4.0,facing(birdAt,birdFaces,15,11.5,-.50,-1.2,[1,.8,0],52),1.2],
  [above+4.75,still([172,121,-8],[176,119,-20],dragonAt,56)],
  [above+5.7,facing(dragonAt,dragonFaces,19,15.5,.80,-1.6,[-2,1.6,0],54),1.1],
  // The whole sky, and at each end of it one star.
  [CHARGE-.78,glide([-10,131,214],[10,129,190],[0,121,-60],[0,120,-60],72,68)],
  // Both rush, each shot shorter than the last: she lights herself before the lens,
  // it does, one shot of fire goes by, one of lightning, and then both come in from
  // the two ends of the sky. There the lens stays until light is all there is.
  [CHARGE,facing(birdAt,birdFaces,20,24,-.34,-2.2,[1.5,.6,0],60)],
  [CHARGE+.62,facing(dragonAt,dragonFaces,14,17,.30,-1.8,[-1.6,.8,0],56)],
  [CHARGE+1.24,beside(birdAt,[9,-2.5,15],[-10,1.5,12],[3,0,0],62,.02)],
  [CHARGE+1.62,beside(dragonAt,[-9,-2.5,17],[11,1.5,14],[-3,0,0],62,.02)],
  [last-.72,glide([0,107,58],[0,108.5,50],[0,112.5,-60],[0,113.5,-60],64,60)],
  // From the edge of the clouds: the wave comes at the lens, and over it.
  [last+.20,glide([9,140,134],[-7,168,158],[0,116,-60],[0,104,-60],64,62)],
  // From the lake: the whole sky is torn open, and then it is quiet.
  [last+1.45,glide([-5.6,1.5,24],[-5.0,1.45,22.6],[-1,36,-12],[-1.2,31,-10],72,70)],
  // What is left: two who still stand, and one light.
  [last+2.2,glide([-4.7,1.42,22],[-3.7,1.35,20.6],[-1.2,9.4,1],[-1.1,4.6,1.6],66,60),1.2],[fades+1.6,glide([-3.7,1.35,20.6],[-3.6,1.3,19.4],[-1.1,4.6,1.6],[-1.1,3.7,1.8],60,58),1.2]]
const starts=cut.map(c=>c[0]),ways=cut.map(c=>c[2]??0)
starts.forEach((t,i)=>{if(i&&t<=starts[i-1])throw Error(`shots of the duel out of order at ${t}`)})
// Seconds of the take at which the picture changes.
export const cuts=[...starts.filter((_,i)=>i&&!ways[i]).map(filmAt),STOP,STOP+HOLD*.25,STOP+HOLD*.55,STOP+HOLD,ends].sort((a,b)=>a-b)
// While the world stands still only the lens moves: from both ends of the sky to
// the hand's breadth between them, and once round it from below.
const inks=[u=>{const v=shotOf(STOP);return {...v,lens:v.lens*(1-.10*u)}},u=>({eye:[4.6-.8*u,110.2,-45.5-1.2*u],aim:[0,112.3,-60],lens:46-3*u,bank:.13}),u=>({eye:[-15+2.4*u,103.5,-37-2.6*u],aim:[0,113.4,-60],lens:56-7*u,bank:-.11})]
const inkAt=u=>u<.25?inks[0](u*4):u<.55?inks[1]((u-.25)/.30):inks[2]((u-.55)/.45)
// Blows that go through the lens: how hard, for how long. It is pushed and swings
// back like something heavy that somebody holds, twice or three times.
const blows=[[meetsA,.4,.3],[bird,.6,.34],[bird+SKY.brakes+.10,1.1,.42],[climbA,.5,.3],[climbB,.6,.3],[cries+1.35,.3,.4],[first,1.35,.5],[answers,.4,.3],[hitA,.9,.32],[hitB,.8,.32],[hitC,.8,.32],[pierces,.7,.3],[breaks,.7,.3],[locks,.6,.3],[crash,1.5,.5],[widens,.8,.5],[gears,1,.5],[bursts,1.5,.55],[reborn,.9,.45],...LATERS.map((t,i)=>[t,i%2?1:.5,.32]),[winds,.6,.32],[last,1.7,.6]]
const jolt=(T,s)=>{let sum=0;for(const [at,power,lasts] of blows){const t=T-at;if(t>0&&t<lasts*6)sum+=power*(1-Math.exp(-((t/.07)**2)))*Math.exp(-t/lasts)*Math.sin(t*(12.5+s*1.3)+s*2.1)}return sum}
// A lens has weight: where it stands and where it looks run through a bell, the
// way it goes more than the way it turns. All moments between two cuts are written
// down once, when the first of them is asked for: 60 a second, eight numbers each.
const PER=60,WIDE=[.26,.26,.26,.15,.15,.15,.30,.24],takes=[]
starts.forEach((from,i)=>{if(!i||!ways[i])takes.push({from,first:i});const one=takes.at(-1);one.last=i;one.to=starts[i+1]??ends})
const o1=new Vector3(),o2=new Vector3(),turn=new Quaternion(),none=new Quaternion()
const asked=(i,T)=>{const {eye,aim,lens,bank}=cut[i][1]((T-starts[i])/((starts[i+1]??ends)-starts[i]),T);return [...eye,...aim,lens,bank]}
// From one shot into the next it goes round what it looks at, never through it.
function flows(a,b,w){
  o1.set(a[0]-a[3],a[1]-a[4],a[2]-a[5]);o2.set(b[0]-b[3],b[1]-b[4],b[2]-b[5])
  const r=o1.length(),s=o2.length(),out=a.map((v,i)=>mix(v,b[i],w));o1.divideScalar(r);o2.divideScalar(s)
  turn.setFromUnitVectors(o1,o2);none.identity().slerp(turn,w);o1.applyQuaternion(none).multiplyScalar(mix(r,s,w))
  out[0]=out[3]+o1.x;out[1]=Math.max(1.3,out[4]+o1.y);out[2]=out[5]+o1.z
  return out
}
// Where one it follows bends sharply the lens would be thrown round it. There it
// takes its time: it still looks at the same place, but goes round it in a wider
// bow and on a longer way, the more the faster it had to turn.
const HASTE=115,bellOver=(list,s,i)=>{
  if(s<.012)return list[i]
  const half=Math.ceil(s*3*PER);let sum=0,whole=0
  for(let j=-half;j<=half;j++){const w=Math.exp(-.5*(j/PER/s)**2);sum+=w*list[Math.max(0,Math.min(list.length-1,i+j))];whole+=w}
  return sum/whole
}
function calmed(out,n){
  const at=[0,1,2].map(()=>new Float32Array(n)),far=new Float32Array(n),haste=new Float32Array(n),leans=Float32Array.from(far,(_,i)=>out[i*8+7])
  for(let i=0;i<n;i++){
    o1.set(out[i*8]-out[i*8+3],out[i*8+1]-out[i*8+4],out[i*8+2]-out[i*8+5]);far[i]=o1.length();o1.divideScalar(far[i])
    at.forEach((a,k)=>a[i]=o1.getComponent(k))
    if(i){o2.set(at[0][i-1],at[1][i-1],at[2][i-1]);haste[i]=Math.max(0,Math.min(1,(o1.angleTo(o2)*57.3*PER-HASTE)/210))}
  }
  if(!haste.some(h=>h>0))return out
  const reach=Math.ceil(.42*PER),most=haste.map((_,i)=>{let m=0;for(let j=Math.max(0,i-reach);j<=Math.min(n-1,i+reach);j++)m=Math.max(m,haste[j]);return m}),wide=most.map((_,i)=>.62*bellOver(most,.16,i))
  for(let i=0;i<n;i++){
    const s=wide[i];if(s<.012)continue
    o1.set(...at.map(a=>bellOver(a,s,i)) as [number,number,number]).normalize()
    const w=Math.min(1,s/.2),d=bellOver(far,s,i),r=mix(d,Math.max(d,(d+13)/2),w)
    for(let k=0;k<3;k++)out[i*8+k]=out[i*8+3+k]+o1.getComponent(k)*r
    out[i*8+1]=Math.max(1.3,out[i*8+1]);out[i*8+7]=bellOver(leans,Math.min(.3,s),i)
  }
  return out
}
function written(take){
  const {from,to,first,last:end}=take,raw=T=>{
    let i=first;while(i<end&&T>starts[i+1]-ways[i+1]/2)i++
    const w=i>first?swayed(starts[i]-ways[i]/2,starts[i]+ways[i]/2,T):1
    return w<1?flows(asked(i-1,T),asked(i,T),w):asked(i,T)
  }
  const n=Math.ceil((to-from)*PER)+2,edge=Math.ceil(.95*PER),list=Array.from({length:n+edge*2},(_,i)=>raw(from+(i-edge)/PER)),out=new Float32Array(n*8)
  WIDE.forEach((wide,k)=>{
    const half=Math.ceil(wide*3*PER),bell=Array.from({length:half*2+1},(_,i)=>Math.exp(-.5*((i-half)/PER/wide)**2)),whole=bell.reduce((a,b)=>a+b)
    for(let i=0;i<n;i++){let sum=0;for(let j=-half;j<=half;j++)sum+=bell[j+half]*list[i+edge+j][k];out[i*8+k]=sum/whole}
  })
  return calmed(out,n)
}
const numbers=new Float64Array(8)
function shotOf(T){
  const one=takes[Math.max(0,takes.findLastIndex(s=>s.from<=T))],way=one.way??=written(one),x=Math.max(0,Math.min(way.length/8-1.001,(T-one.from)*PER)),i=Math.floor(x)
  for(let k=0;k<8;k++)numbers[k]=mix(way[i*8+k],way[i*8+8+k],x-i)
  return {eye:[...numbers.slice(0,3)],aim:[...numbers.slice(3,6)],lens:numbers[6],bank:numbers[7]}
}
// Where the lens stands at a second of the story, before a hand moves it.
export const eyeAt=T=>shotOf(T).eye
// In side view a single lens follows the midpoint without cuts, bank or
// impact shake. Leave room for both wingtips on narrow displays.
const followBoth=two({yaw:.065,up:.105,room:25,lens:58,least:46})
function sideAt(T){
  const framed={eye:[0,6.6,34],aim:[0,8.2,0],lens:59,fitLens:1.55,bank:0,rush:0,half:19}
  const up=eased(SKY.spouts-1.6,bird-.65,T)
  if(!up)return framed
  const travel=eased(bird,bird+2.25,T)
  const pair=followBoth(0,Math.max(bird,T))
  const eye=[0,39,137],aim=[0,33,45]
  for(let i=0;i<3;i++){
    framed.eye[i]=mix(framed.eye[i],mix(eye[i],pair.eye[i],travel),up)
    framed.aim[i]=mix(framed.aim[i],mix(aim[i],pair.aim[i],travel),up)
  }
  framed.fitLens=mix(1.55,1.88,up)
  framed.half=mix(19,26,up)
  return framed
}
export function shotAt(t,{viewMode}:{viewMode?:string}={}){
  // The lens keeps to the even clock: only those it looks at slow down in a blow.
  const T=plainAt(t)
  if(viewMode==='normal')return sideAt(storyAt(t))
  const still1=stillAt(t);if(still1>=0){const v=inkAt(still1);return {...v,fitLens:1.05,rush:0,half:20}}
  const v=shotOf(T)
  // The hand that holds it, and every blow that goes through it.
  const far=Math.hypot(...v.eye.map((x,j)=>x-v.aim[j])),k=far*.0042,hand=s=>Math.sin(T*2.3+s*2)*.55+Math.sin(T*3.9+s*4.4)*.3
  const eye=v.eye.map((x,j)=>x+(hand(j)*.05+jolt(T,j)*.14)*Math.min(2.5,1+far*.012)),aim=v.aim.map((x,j)=>x+k*(hand(j+3)+jolt(T,j+3)*2.2))
  eye[1]=Math.max(.75,eye[1])
  return {eye,aim,lens:v.lens,fitLens:1.05,bank:v.bank+.004*hand(7)+.011*jolt(T,7),rush:0,half:far*Math.tan(v.lens*Math.PI/360)}
}

