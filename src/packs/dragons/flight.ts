import {DataTexture,FloatType,Matrix4,NearestFilter,Quaternion,RGBAFormat,Vector3} from 'three'
import {strokeSum} from '../../core/formKit/birdWings.js'
import * as solo from './acting.js'
import {GAPE,bones,legs,lengths,rest,tailLengths,wing as wingRest} from './rig.js'
import {FLANK,placeOf,wingSkin} from './skin.js'
import {STORM,TARGET,eased,held,mix,strokes as beats,track} from './timing.js'

// The dragon in motion, worked out once: a path, and what its weight makes of
// it. The body banks because the air has to push it into the turn, the head
// looks where it is going, elbow, wrist and every finger of a wing are masses
// that the muscles pull after the body, the tail is a rope with muscles and
// the feet stay where they were put down. Every stroke lifts it and every rise
// of the wings lets it sink. The card reads the result from two maps: every
// bone as a turn and a shift with the joints of both wings, and the skin.
const LOW=.05
export const HZ=60,ROWS=bones.length*2
// Joints of a wing: shoulder, elbow, wrist, four middles and four tips.
export const JOINTS=11
export const FINGERS=[10,9.9,8.8,7.4]
const STEPS=4,DT=1/(HZ*STEPS)
// Radians a second: so fast turns a body of this size round itself, no faster.
const TURNS=9
const B=Object.fromEntries(bones.map((name,i)=>[name,i])),V=(...a)=>new Vector3(...a)
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),R=rest.map(p=>V(...p)),CHEST=V(0,.05,.45)
// An angle that comes softly to rest at `most`: free up to `from`.
const rests=(x,from,most)=>x<=from?x:from+(most-from)*(1-Math.exp((from-x)/(most-from)))
const basis=(q,x,y,z,m)=>q.setFromRotationMatrix(m.makeBasis(x,y,z))

// Its own story, told in acting.js. Another one brings the same: `marks` like
// STORM, those it does not know lie behind its end, `target(t)`: where it burns.
// `calm`: over how many frames, on each side, what turns it and what swings on it
// is evened out. `banks`: how hard a bend may lay it on its side, against how much
// holds it upright, in metres a second squared: without it a tight one stands it on its edge.
const soloStory={...solo,marks:STORM,strokes:beats,target:(_t:number)=>TARGET,calm:[4.4,3.4]}
type FlightStory = Omit<typeof soloStory,'marks'|'baseStand'> & {
  banks?:number[]
  marks:Pick<typeof STORM,'take'|'falls'|'opens'|'brakes'|'lands'|'slams'|'leaps'|'looks'|'roars'|'quiet'|'crouches'|'widens'|'spent'>
}
const story:FlightStory=soloStory
export function fly({side=1,wide=1,scale=1}={},{marks:when,strokes,target,acted,aims,comes,goes,grounded,neck,roll,stand,wag,wings,banks,calm=story.calm}=story){
  const {take,falls,opens,brakes,lands,slams,leaps,looks,roars,quiet,crouches,widens,spent}=when
  const count=Math.ceil(take*HZ)+1,rows=ROWS+JOINTS*2,data=new Float32Array(count*rows*4),G=9.8/scale
  const m=new Matrix4(),a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),up=V(0,1,0),p=V(),v=V(),lift=V(),q=new Quaternion(),qf=new Quaternion(),qg=new Quaternion(),k=new Quaternion()
  const ordered=(t,out)=>t<lands?comes(t,out,side*wide):t<leaps?out.set(0,stand.y(t),stand.z(t)):goes(t,out,side*wide),part=V()
  // Where the ground takes it and where it leaves the ground its mass needs a
  // moment: nothing this heavy stops between two pictures.
  const place=(t,out)=>{
    const near=1-eased(.16,.40,Math.min(Math.abs(t-lands),Math.abs(t-leaps)))
    ordered(t,out)
    if(near<=0)return out
    const {x,y,z}=out,sum=[0,0,0]
    for(const [away,w] of [[-.16,.05],[-.107,.12],[-.053,.20],[0,.26],[.053,.20],[.107,.12],[.16,.05]]){ordered(t+away,part);sum[0]+=part.x*w;sum[1]+=part.y*w;sum[2]+=part.z*w}
    return out.set(mix(x,sum[0],near),mix(y,sum[1],near),mix(z,sum[2],near))
  }
  // A stroke throws the whole body up and on, between two of them it sinks.
  const heave=new Float32Array(count*STEPS+STEPS)
  for(let i=1,x=0,vx=0;i<heave.length;i++){
    const t=i*DT,[,shut,drive]=strokeSum(strokes,t),air=1-grounded(t)
    vx+=DT*(air*(22*drive-9*shut)-6.5*x-2.6*vx);x+=DT*vx;heave[i]=x*air
  }
  const lifted=t=>{const x=Math.min(heave.length-2,Math.max(0,t/DT)),i=Math.floor(x);return heave[i]+(heave[i+1]-heave[i])*(x-i)}
  const turn=(q,axis,angle)=>q.multiply(k.setFromAxisAngle(axis,angle))
  const local=(q,[pitch,yaw,bank])=>{turn(q,Y,yaw);turn(q,X,-pitch);return turn(q,Z,bank)}

  // Head and neck run after their orders like something on a spring.
  const aim=new Float64Array(5),speed=new Float64Array(5),past=[],sees=new Quaternion()
  const tail=Array.from({length:tailLengths.length+1},()=>({x:V(),was:V(),want:V(),way:V(0,0,-1),spin:V()})),RIGHT=V(),OVER=V()
  const arms=[-1,1].map(s=>({s,mass:Array.from({length:JOINTS-1},()=>({x:V(),was:V(),want:V(),wanted:V()})),shoulder:V(),load:1}))
  const pose=bones.map(()=>({q:new Quaternion(),p:V()})),carry=(bone,point,out)=>out.copy(point).applyQuaternion(pose[bone].q).add(pose[bone].p)
  // A bone turned to `q` whose resting point `from` lies at `at`.
  const hang=(bone,turned,from,at)=>{const o=pose[bone];o.q.copy(turned);o.p.copy(from).applyQuaternion(turned).negate().add(at)}

  // How the body lies in the air: first as its way and its orders want it, then
  // smoothed forwards and backwards, so that it comes neither late nor in a
  // jerk. Where it would whip round it gets the time that much weight needs.
  let load=1,bank=0
  function lies(t,free){
    place(t,p);place(t-.03,a);place(t+.03,b)
    v.copy(b).sub(a).divideScalar(.06)
    lift.copy(a).add(b).addScaledVector(p,-2).divideScalar(.0009)
    lift.y+=G
    // It falls with its back to where it will face, so it can pull out of the
    // dive with its chest first.
    const back=eased(falls-.1,falls+.4,t)*(1-eased(opens+.3,opens+.8,t))
    if(back>0)lift.lerp(c.set(0,.15,1).multiplyScalar(G*2.2),back)
    // Close to the ground it is the legs that carry.
    const land=grounded(t),poses=acted(t),hangs=poses*(1-eased(lands-.6,lands-.2,t)),f1=f.copy(v).normalize()
    const across=c.copy(lift).addScaledVector(f1,-lift.dot(f1)),pull=across.length()/G
    load+=(Math.min(4.5,pull)-load)*Math.min(1,DT*9)
    if(banks){across.copy(lift);across.y-=G;across.clampLength(0,banks[0]);across.y+=banks[1];across.addScaledVector(f1,-across.dot(f1));if(across.length()>.05)across.setLength(pull*G)}
    up.addScaledVector(f1,-up.dot(f1)).normalize()
    if(pull>.05)up.addScaledVector(across.divideScalar(pull*G),free?DT*8*Math.min(1.6,pull):1).addScaledVector(f1,-up.dot(f1)).normalize()
    basis(qf,a.crossVectors(up,f1),up,f1,m)
    turn(qf,Z,roll(t)*side)
    const drive=strokeSum(strokes,t)
    turn(qf,X,-.17*Math.min(1.4,drive[2])+.09*drive[1])
    qg.identity();local(qg,[stand.pitch(t),stand.yaw(t)*side,stand.roll(t)*side])
    turn(qg,X,hangs*(-.13*drive[2]+.10*drive[1]))
    q.slerpQuaternions(qf,qg,poses)
    // Somebody holds it: then the pair decides how it lies.
    const grip=stand.held?.(t,qg)??0;if(grip>0)q.slerp(qg,grip)
  }
  const laid=[],pulls=new Float32Array(count)
  for(let i=0;i<count;i++){for(let j=i?STEPS-1:0;j>=0;j--)lies(i/HZ-j*DT,i>0);laid.push(q.clone());pulls[i]=load}
  // A pass is a bell of .7 of a frame, and bells add up by their squares.
  const PASSES=Math.round(2*calm[0]**2),even=Math.round(calm[1]**2*2)
  for(let pass=0;pass<160+PASSES;pass++){
    let busy=false
    for(let i=1,before=k.copy(laid[0]).clone();i<count-1;i++){
      const now=laid[i],fast=Math.max(now.angleTo(before),now.angleTo(laid[i+1]))*HZ,soft=pass<PASSES?.5:.5*eased(TURNS,TURNS*1.5,fast)
      if(soft>0){busy=busy||pass>=PASSES;qf.copy(before).slerp(laid[i+1],.5);before.copy(now);now.slerp(qf,soft)}else before.copy(now)
    }
    if(!busy&&pass>=PASSES)break
  }
  const laidAt=(t,out)=>{const x=Math.min(count-1.001,Math.max(0,t*HZ)),i=Math.floor(x);load=pulls[i]+(pulls[i+1]-pulls[i])*(x-i);return out.copy(laid[i]).slerp(laid[i+1],x-i)}

  function body(t,free){
    place(t,p);place(t-.03,a);place(t+.03,b)
    v.copy(b).sub(a).divideScalar(.06)
    const land=grounded(t),poses=acted(t),hangs=poses*(1-eased(lands-.6,lands-.2,t))
    p.y+=lifted(t)
    const old=back=>laidAt(t-back,qg).clone()
    const loinWants=old(.12),hipsWant=old(.26)
    laidAt(t,q)
    hang(B.chest,q,CHEST,p)
    // The hind part follows a little later, so the back bends in a turn.
    const late=1-land*.75
    const loin=new Quaternion().slerpQuaternions(q,loinWants,.95*late),hips=new Quaternion().slerpQuaternions(q,hipsWant,.9*late)
    // Its spine is no rope: however fast it turns, the hind part stays with it.
    for(const [bone,most] of [[loin,.24],[hips,.44]] as const){const off=q.angleTo(bone);if(off>most*.5)bone.slerpQuaternions(q,bone.clone(),rests(off,most*.5,most)/off)}
    // It stands on its hind legs lower than on its arms and sinks when it cowers.
    // In the air it hangs from its wings, its hind part lowest.
    const sit=land*(.12*eased(slams+.2,slams+.8,t)+.10*eased(looks+.5,roars-.3,t)-.16*eased(roars-.1,roars+.15,t)-.10*eased(crouches,crouches+.5,t))-hangs*.34
    turn(loin,X,sit*.5);turn(hips,X,sit)
    carry(B.chest,R[B.chest],a);hang(B.loin,loin,R[B.chest],a)
    carry(B.loin,R[B.loin],a);hang(B.hips,hips,R[B.loin],a)
    // Where the head wants to be: ahead on its path, or where the acting says.
    place(t+.34,b).sub(p).applyQuaternion(k.copy(q).invert()).normalize()
    const air=1-poses,ahead=Math.min(1,v.length()/6)*air*air,seen=Math.atan2(b.x,Math.max(.15,b.z))
    a.copy(Y).applyQuaternion(k.copy(q).invert());bank=Math.atan2(-a.x,Math.max(.25,a.y))*Math.min(1,Math.hypot(a.x,a.y)*1.4)
    const goal=[neck.lift(t),neck.curl(t),neck.yaw(t)*side*poses+ahead*Math.max(-1,Math.min(1,seen*1.5)),ahead*Math.max(-.5,Math.min(.6,Math.asin(b.y)*1.2)),Math.max(-.8,Math.min(.8,bank))*air*.8]
    const quick=[15,15,11,11,9],roar=Math.max(eased(roars-.05,roars+.15,t)*(1-eased(quiet-.2,quiet+.3,t)),.8*eased(widens-.05,widens+.1,t)*(1-eased(spent-.2,spent+.2,t)))
    for(let i=0;i<5;i++){
      if(!free){aim[i]=goal[i];continue}
      const w=quick[i]*(1+.6*roar)
      speed[i]+=DT*(w*w*(goal[i]-aim[i])-2*.52*w*speed[i]);aim[i]+=DT*speed[i]
    }
    const shiver=roar*(.0125*Math.sin(t*37)+.0085*Math.sin(t*23+1)),breath=.02*Math.sin(t*2.3)*land
    // A throw of the head runs up the neck: each bone is a little later than
    // the one below it.
    past.push(aim.slice())
    const parts=[[.46,.04],[.40,-.02],[.14,-.16],[0,-.30],[0,-.32],[0,-.24]]
    const turned=q.clone();let held1=aims(t)
    if(held1<=0)sees.copy(q)
    let from=B.chest
    // Held on its target the neck bends towards it bone by bone.
    if(held1>0){
      carry(B.chest,R[B.head],c);c.lerp(p,.25)
      const [tx,ty,tz]=target(t);e.set(tx-c.x,ty-c.y,tz-c.z).normalize();a.copy(Y);
      // Held by another it strikes down at its breast: its brow stays towards its own nose.
      const grip=stand.held?.(t,k)??0;if(grip>0)a.lerp(c.set(0,.15,1).applyQuaternion(q),grip)
      a.addScaledVector(e,-a.dot(e)).normalize()
      basis(qf,b.crossVectors(a,e),a,e,m)
      // It looks no further round than its neck reaches, and needs time for it.
      // What it spits out runs between its jaws: so its brow is held over the target.
      turn(qf,X,-.40*Math.min(1,neck.jaw(t)));
      // What lies behind it it does not follow: there its neck would snap from one
      // side to the other.
      const off=q.angleTo(qf);held1*=1-eased(2.0,2.8,off);if(off>1.7)qf.slerpQuaternions(q,qf.clone(),1.7/off)
      if(free)sees.slerp(qf,1-Math.exp(-DT*18));else sees.copy(qf)
    }
    ;['neck0','neck1','neck2','neck3','neck4','head'].forEach((name,i)=>{
      carry(from,R[B[name]],a)
      const [high,curl,yaw,rise,tilt]=past[Math.max(0,past.length-1-Math.round(i*.016/DT))]
      local(turned,[parts[i][0]*high+parts[i][1]*curl+rise/6+breath*(i<3?1:-1)+shiver,yaw/6*(i<2?.8:1.1),tilt/6])
      if(held1>0)hang(B[name],new Quaternion().slerpQuaternions(turned,sees,held1*[.06,.16,.34,.58,.82,1][i]),R[B[name]],a)
      else hang(B[name],turned,R[B[name]],a)
      from=B[name]
    })
    carry(B.head,R[B.jaw],a);turned.copy(pose[B.head].q)
    turn(turned,X,neck.jaw(t)*(GAPE+.24)-GAPE+shiver*5)
    hang(B.jaw,turned,R[B.jaw],a)
  }

  // The tail: every piece has a direction of its own and turns after the piece
  // before it, a little later and a little further, like a rope with muscles.
  // The air lays it along the way it flies, a wave runs down it with each
  // stroke, and nothing in it turns faster than its weight allows.
  function rope(t,free){
    const base=carry(B.hips,R[B.tail0],d),land=grounded(t),sway=wag(t)*side
    tail[0].was.copy(free?tail[0].x:base);tail[0].x.copy(base)
    e.set(0,0,-1).applyQuaternion(pose[B.hips].q)
    const right=RIGHT.copy(X).applyQuaternion(pose[B.hips].q),over=OVER.copy(Y).applyQuaternion(pose[B.hips].q),floor=t>lands-.5&&t<leaps+.5
    for(let i=1;i<tail.length;i++){
      const n=tail[i],most=.30+.028*i,long=tailLengths[i-1],u=i/(tail.length-1),before=i>1?tail[i-1].way:e,want=n.want.copy(before).lerp(e,.40*(1-u))
      const wind=a.copy(tail[i-1].x).sub(tail[i-1].was).divideScalar(DT),fast=wind.length(),flow=1-Math.exp(-((fast/13)**2))
      if(free&&fast>.5)want.lerp(wind.divideScalar(-fast),flow*(.10+.16*u))
      // It sinks to the ground behind the hips and rises again at its end.
      if(land>0)want.y+=land*(-.34*Math.exp(-(((i-1.5)/1.6)**2))+.16*Math.exp(-(((i-6)/1.6)**2)))
      want.y-=.07*(1-land)*(1-.7*flow)
      const beat=strokeSum(strokes,t-.06-.055*i)
      want.addScaledVector(right,sway*.19*Math.sin(t*(2.1+1.1*land)-i*.62)*(.3+u))
      want.addScaledVector(over,(1-land)*(.075*sway*Math.sin(t*1.7-i*.7+1)+.15*beat[2]-.10*beat[1])*(.35+.65*u)).normalize()
      if(!free){n.way.copy(want);n.spin.set(0,0,0)}
      else{
        const w=mix(15,8,u),turn1=b.crossVectors(n.way,want),size=turn1.length(),angle=Math.atan2(size,n.way.dot(want)),lead=i>1?tail[i-1].spin:c.set(0,0,0)
        if(size>1e-6)n.spin.addScaledVector(turn1,angle/size*w*w*DT)
        n.spin.addScaledVector(c.copy(n.spin).addScaledVector(lead,-.55),-2*.74*w*DT)
        const quick=n.spin.length(),top=8+6*u;if(quick>top*.6)n.spin.multiplyScalar(rests(quick,top*.6,top)/quick)
        n.way.addScaledVector(c.crossVectors(n.spin,n.way),DT).normalize()
        // No joint of a tail bends further than its bones allow.
        const bent=Math.acos(Math.max(-1,Math.min(1,before.dot(n.way))))
        if(bent>most*.5){const k1=rests(bent,most*.5,most);n.way.addScaledVector(before,-before.dot(n.way)).normalize().multiplyScalar(Math.sin(k1)).addScaledVector(before,Math.cos(k1))}
      }
      n.was.copy(free?n.x:c.copy(tail[i-1].x).addScaledVector(n.way,long));n.x.copy(tail[i-1].x).addScaledVector(n.way,long)
      const bed=.40*(1-u)+.09
      if(floor&&n.x.y<bed){n.x.y=bed;n.way.copy(n.x).sub(tail[i-1].x).normalize();n.x.copy(tail[i-1].x).addScaledVector(n.way,long)}
    }
  }
  function tailBones(){
    tail[0].x.copy(carry(B.hips,R[B.tail0],d))
    c.copy(Y).applyQuaternion(pose[B.hips].q)
    for(let i=0;i<tailLengths.length;i++){
      a.copy(tail[i].x).sub(tail[i+1].x).normalize()
      c.addScaledVector(a,-c.dot(a)).normalize()
      hang(B['tail'+i],basis(k,b.crossVectors(c,a),c,a,m).clone(),R[B['tail'+i]],tail[i].x)
    }
  }

  // The hand of a wing: way of a bone in the space of the chest. az: forward
  // from straight out, high: its lift, twist: how the trailing part hangs,
  // face: how far the wing is turned upright, so that it shows its face.
  const way=(out,az,high,twist,face)=>{
    const a=Math.cos(az),b=Math.sin(az),f=b<0?face:0,d=b*Math.sin(f)
    return out.set(a*Math.cos(high)-d*Math.sin(high),a*Math.sin(high)+d*Math.cos(high)-twist*b,b*Math.cos(f)).normalize()
  }
  const spread=[-.05,-.50,-.98,-1.48],shut=[-1.40,-1.47,-1.54,-1.61]
  function limbs(t,free){
    for(const w of arms){
      const {s,mass}=w,bones1=pose[B.chest],inner=Math.max(-1,Math.min(1,bank*s*side))*(1-grounded(t))
      const beat=[0,.05,.11,.18].map(late=>strokeSum(strokes,t-late))
      const fold=held(wings.fold(t)+.36*beat[1][1]+.16*Math.max(0,-inner))+Math.min(0,wings.fold(t)),high=wings.lift(t),hang1=wings.droop(t),reach=wings.reach(t),face=wings.face(t)
      const lively=.02*Math.sin(t*3.1+s)+.014*Math.sin(t*6.7-s*2),bent=Math.max(-.6,Math.min(2.6,load-1))*(1-grounded(t))
      // The arms cannot meet under its chest.
      const low=h=>h<-.45?-.45-.42*(1-Math.exp((h+.45)*1.6)):h
      const h1=low(high+.72*beat[0][0]+lively),h2=low(high-.45*hang1+.80*beat[1][0]-.30*beat[1][1]-.14*fold+.05*bent),h3=low(high-hang1*1.15+.86*beat[2][0]-.62*beat[2][1]-.10+.10*bent+.3)-.3
      const twist=.34*beat[2][2]-.30*beat[1][1]+.10*bent-.42*hang1*fold
      carry(B.chest,a.set(wingRest[0][0]*s,wingRest[0][1]+.10*Math.sin(h1),wingRest[0][2]+.10*reach),w.shoulder)
      const wants=(n,from,az,h,tw,long)=>{way(c,az,h,tw,face);c.x*=s;c.applyQuaternion(bones1.q);n.wanted.copy(n.want);n.want.copy(from).addScaledVector(c,long);return n.want}
      const elbow=wants(mass[0],w.shoulder,mix(-.17+reach,-1.12,fold),h1,twist*.3,lengths.upper)
      const wrist=wants(mass[1],elbow,mix(.19+reach,1.02,fold),h2,twist*.2,lengths.lower)
      FINGERS.forEach((long,i)=>{
        const az=mix(spread[i]+reach*(1-.2*i),shut[i],Math.min(1.02,fold)),h=h3-.05*i
        wants(mass[2+i],wrist,az+.05,h+.07,twist*.7,long*.48)
        wants(mass[6+i],mass[2+i].want,az-.10,h-.13+.10*beat[3][0],twist*1.1,long*.53)
      })
      const air=mix(.11,.012,Math.min(1,fold)),n1=d.set(0,1,0).applyQuaternion(bones1.q)
      const hurt=t>slams-.12&&t<slams+.3?.8:1
      mass.forEach((n,i)=>{
        if(!free){n.x.copy(n.want);n.was.copy(n.want);return}
        const tip=i>5,w0=(i===0?20:i===1?14.5:tip?7.6-(i-6)*.3:10.8-(i-2)*.3)*hurt*(1+.03*s),damp=2*(tip?.42:.50)*w0
        const vx=a.copy(n.x).sub(n.was).divideScalar(DT)
        b.copy(n.want).sub(n.wanted).divideScalar(DT)
        vx.addScaledVector(c.copy(n.want).sub(n.x),w0*w0*DT).addScaledVector(b.sub(vx),damp*DT)
        vx.y-=G*DT*.4
        // Broad side on, the skin catches the air.
        const through=vx.dot(n1)
        vx.addScaledVector(n1,-Math.min(.5,air*(tip?1.5:i>1?1:.25)*Math.abs(through)*DT)*through)
        n.was.copy(n.x);n.x.addScaledVector(vx,DT)
        if(t>lands-.6&&t<leaps+.8)n.x.y=Math.max(.12,n.x.y)
      })
      // Bones keep their length and bend no further than `most` from where the
      // muscles hold them.
      const keep=(n,on,wantOn,most)=>{
        b.copy(n.want).sub(wantOn);const size=b.length()
        b.divideScalar(size);c.copy(n.x).sub(on).normalize()
        const off=Math.acos(Math.max(-1,Math.min(1,b.dot(c))))
        if(off>most*.5){const k=rests(off,most*.5,most*1.5);c.addScaledVector(b,-b.dot(c)).normalize().multiplyScalar(Math.sin(k)).addScaledVector(b,Math.cos(k))}
        n.x.copy(on).addScaledVector(c,size)
      }
      keep(mass[0],w.shoulder,w.shoulder,.34);keep(mass[1],mass[0].x,mass[0].want,.42)
      for(let i=0;i<4;i++){keep(mass[2+i],mass[1].x,mass[1].want,.52);keep(mass[6+i],mass[2+i].x,mass[2+i].want,.8)}
      // The skin stands full with air: more in a stroke and in a hard turn.
      const full=(.35+.5*Math.min(3,Math.max(0,load-.4))*(1-grounded(t))+1.5*beat[1][2]+.25*high*grounded(t))*(1-.85*held(fold))-1.1*beat[1][1]
      w.load+=(full-w.load)*Math.min(1,DT*13)
    }
  }
  function armBones(t){
    for(const {s,mass,shoulder} of arms){
      const fold=held(wings.fold(t)),name=s<0?'L':'R',top=e.set(0,1,0).applyQuaternion(pose[B.chest].q),z=V(),x=V(),y=V()
      const bone=(id,from,to,rest0,rest1)=>{
        // Along the bone, and the side of the wing that looks up.
        const along=(p1,p2,u,out)=>{x.copy(p2).sub(p1).normalize();y.copy(u).addScaledVector(x,-u.dot(x)).normalize();z.crossVectors(x,y);return out.setFromRotationMatrix(m.makeBasis(x,y,z))}
        const r0=V(rest0[0]*s,rest0[1],rest0[2]),r1=V(rest1[0]*s,rest1[1],rest1[2]),old=along(r0,r1,Y,new Quaternion()),now=along(from,to,top,new Quaternion())
        hang(id,now.multiply(old.invert()),r0,from)
      }
      bone(B['wingupper'+name],shoulder,mass[0].x,wingRest[0],wingRest[1])
      // The hand turns with the fan of the fingers.
      a.copy(mass[2].x).sub(mass[1].x);b.copy(mass[4].x).sub(mass[1].x);c.crossVectors(b,a).multiplyScalar(s)
      const fan=c.length(),same=c.dot(top)/(fan||1)
      top.addScaledVector(c.divideScalar(fan||1),.9*eased(.1,.8,same)*eased(.2,3,fan)*(1-eased(.15,.8,fold))).normalize()
      bone(B['winglower'+name],mass[0].x,mass[1].x,wingRest[1],wingRest[2])
    }
  }

  // Legs: thrown out before it lands, folded away in flight, planted between.
  const planted=[],yaw=stand.yaw(roars-1)*side
  const heading=new Quaternion().setFromAxisAngle(Y,yaw)
  for(const s of [-1,1])for(const kind of ['fore','hind'])planted.push({s,kind,name:kind+(s<0?'L':'R'),at:kind==='fore'?V(.74*s,.21,1.12+.10*s*side):V(.84*s,.145,-1.18-.16*s*side)})
  // In the air a leg is a mass on a muscle: `off` is how far it swings from where
// it is held, in the space of the body.
  for(const f of planted){f.at.applyQuaternion(heading);f.off=V();f.go=V();f.hip=null;f.was=V()}
  const down={fore:track([[slams-.10,0],[slams,1],[leaps-.14,1],[leaps+.16,0]]),hind:track([[lands-.12,0],[lands,1],[leaps+.16,1],[leaps+.42,0]])}
  const thrown=track([[opens,0],[brakes,.62],[spent+.3,.55],[lands-.75,.1],[lands-.3,1],[leaps,1],[leaps+.1,.6],[leaps+.8,0]])
  const paws={fore:{tuck:V(.40,-.62,.62),out:V(.60,-1.42,1.62)},hind:{tuck:V(.40,-.36,-3.05),out:V(.62,-1.72,-.55)}}
  const bend=(id,from,to,normal,r0,r1,rn)=>{
    const make=(p1,p2,n,out)=>{const x=V().copy(p2).sub(p1).normalize(),y=n.clone().addScaledVector(x,-n.dot(x)).normalize();return out.setFromRotationMatrix(m.makeBasis(x,y,V().crossVectors(x,y)))}
    hang(id,make(from,to,normal,new Quaternion()).multiply(make(r0,r1,rn,new Quaternion()).invert()),r0,from)
  }
  function stepsOn(t){
    const beat=strokeSum(strokes,t),behind=strokeSum(strokes,t-.10),SUB=1/HZ
    for(const f of planted){
      const {s,kind,name,at,off,go}=f
      const fore=kind==='fore',on=B[fore?'chest':'hips'],R0=legs[kind].map(([x,y,z])=>V(x*s,y,z)),hold=down[kind](t),out=thrown(t),names=fore?['upper','lower','paw']:['thigh','shin','foot','paw']
      const own=pose[on].q,hip=carry(on,R0[0],V())
      const tuck=paws[kind].tuck.clone().lerp(paws[kind].out,out),phase=s*.8+(fore?0:2.1)
      // It swims through the air with them: the hind legs kick with the stroke
      // and are drawn up while the wings rise, the claws in front reach and grip.
      const free=1-hold,kick=behind[2],drawn1=behind[1]
      if(fore)tuck.add(a.set(.05*Math.sin(t*2.1+phase),.10*Math.sin(t*2.7+phase)-.12*kick,.16*Math.sin(t*1.9+phase*2)-.26*kick+.22*drawn1))
      else tuck.add(a.set(.06*Math.sin(t*1.7+phase),.17*Math.sin(t*2.3+phase*2)-.34*kick+.14*drawn1,.26+.20*Math.sin(t*1.8+phase*2+1)-.24*kick+.42*drawn1))
      // What throws the body leaves the leg behind.
      const turnBack=own.clone().invert()
      if(f.hip){
        a.copy(hip).sub(f.hip).multiplyScalar(HZ);b.copy(a).sub(f.was).multiplyScalar(HZ);f.was.copy(a)
        if(b.length()>90)b.setLength(90)
        b.applyQuaternion(turnBack).multiplyScalar(fore?-.30:-.42)
        const w=fore?9.5:7.4
        for(let n=0;n<2;n++){go.addScaledVector(off,-w*w*SUB/2).addScaledVector(go,-2*.34*w*SUB/2).addScaledVector(b,SUB/2);off.addScaledVector(go,SUB/2)}
        const far=off.length(),most=fore?.42:.62;if(far>most*.5)off.multiplyScalar(rests(far,most*.5,most)/far)
      }
      f.hip=(f.hip??V()).copy(hip)
      tuck.addScaledVector(off,free);tuck.x*=s;tuck.x+=off.x*free*(1-s);carry(on,tuck,tuck)
      // While it leaps the leg stretches as far as it can reach.
      const foot=tuck.clone().lerp(at,hold)
      const flat=new Quaternion().copy(heading),bentBack=new Quaternion().copy(own)
      turn(bentBack,X,(fore?mix(1.25,-.45,out):mix(1.35,-.5,out))+free*((fore?.55:.70)*(kick-.6*drawn1)+.20*Math.sin(t*2.9+phase*2)-(fore?.5:.7)*go.y*.12))
      const qp=bentBack.slerp(flat,hold)
      let end=foot
      const l1=R0[0].distanceTo(R0[1]),l2=R0[1].distanceTo(R0[2])
      if(!fore){
        // It walks on its toes: the heel stands above and behind the paw. It
        // comes down when the leg is pressed together.
        const low=held((1.72-hip.distanceTo(foot))/.9),heel=R0[2].clone().sub(R0[3]).applyAxisAngle(X,-.62*low*hold+.35*(1-low)*hold)
        end=foot.clone().add(heel.applyQuaternion(qp))
      }
      const far=Math.min((l1+l2)*.995,Math.max(.35,hip.distanceTo(end))),to=end.clone().sub(hip).normalize()
      end=hip.clone().addScaledVector(to,far)
      const x=(l1*l1-l2*l2+far*far)/(2*far),h=Math.sqrt(Math.max(0,l1*l1-x*x))
      const pole=V(s*.35,fore?-.05:.25,fore?-1:1).applyQuaternion(own)
      pole.addScaledVector(to,-pole.dot(to)).normalize()
      const knee=hip.clone().addScaledVector(to,x).addScaledVector(pole,h)
      const normal=V().crossVectors(end.clone().sub(hip),knee.clone().sub(hip)).normalize(),rn=V().crossVectors(R0[2].clone().sub(R0[0]),R0[1].clone().sub(R0[0])).normalize()
      bend(B[kind+names[0]+name.at(-1)],hip,knee,normal,R0[0],R0[1],rn)
      bend(B[kind+names[1]+name.at(-1)],knee,end,normal,R0[1],R0[2],rn)
      if(fore)hang(B['forepaw'+name.at(-1)],qp,R0[2],end)
      else{
        const paw=end.clone().add(R0[3].clone().sub(R0[2]).applyAxisAngle(X,-.62*held((1.72-hip.distanceTo(foot))/.9)*hold+.35*(1-held((1.72-hip.distanceTo(foot))/.9))*hold).applyQuaternion(qp))
        bend(B['hindfoot'+name.at(-1)],end,paw,V(s,0,0).applyQuaternion(qp),R0[2],R0[3],V(s,0,0))
        hang(B['hindpaw'+name.at(-1)],qp,R0[3],paw)
      }
    }
  }

  // A finger that would go into the ground lies down on it at its full length.
  const layDown=(x,on)=>{
    const y=LOW+.22*Math.log1p(Math.exp((x.y-LOW)/.22))
    if(y-x.y<.002)return
    const long=x.distanceTo(on),rise=Math.max(-long,Math.min(long,y-on.y)),flat=Math.hypot(x.x-on.x,x.z-on.z)||1,k=Math.sqrt(long*long-rise*rise)/flat
    x.set(on.x+(x.x-on.x)*k,on.y+rise,on.z+(x.z-on.z)*k)
  }
  // First everything swings, frame by frame. Then the marks of the masses are
  // smoothed over a few frames, both ways, so nothing comes late, and only
  // then the bones are laid along them.
  const loose=[...tail.slice(1).map(n=>({n,times:6+even})),...arms.flatMap(({mass})=>mass.map((n,i)=>({n,times:(i>5?4:3)+even})))],marks=loose.map(()=>new Float32Array(count*3)),kept=[],loads=[],tails=[]
  for(let i=0;i<count;i++){
    for(let j=i?STEPS-1:0;j>=0;j--){
      const t=i/HZ-j*DT
      body(t,i>0);rope(t,i>0);limbs(t,i>0)
    }
    loose.forEach(({n},k)=>n.x.toArray(marks[k],i*3))
    kept.push(pose.map(({q,p})=>[q.clone(),p.clone()]));loads.push(arms.map(w=>[w.shoulder.clone(),w.load]));tails.push(tail[0].x.clone())
  }
  // What is evened out are the ways of the bones, each seen from the joint it hangs
  // on, so a chain grows no shorter where it swings round: its length is put back.
  const onto=n=>{
    const i=tail.indexOf(n);if(i>0)return tail[i-1]
    for(const w of arms){const k=w.mass.indexOf(n);if(k>=0)return k?w.mass[k===1?0:k<6?1:k-4]:{x:w.shoulder}}
  },chain=loose.map(({n},k)=>{
    const from=onto(n),j=loose.findIndex(o=>o.n===from),s=arms.findIndex(w=>w.shoulder===from.x)
    return {from,long:new Float32Array(count),own:Float32Array.from({length:count*3},(_,o)=>marks[k][o]-(j>=0?marks[j][o]:(s>=0?loads[(o-o%3)/3][s][0]:tails[(o-o%3)/3]).getComponent(o%3)))}
  })
  chain.forEach(({own,long},k)=>{for(let i=0;i<count;i++)long[i]=Math.hypot(own[i*3],own[i*3+1],own[i*3+2]);marks[k]=own})
  loose.forEach(({times},k)=>{
    const m1=marks[k]
    for(let n=0;n<times;n++)for(let axis=0;axis<3;axis++)for(let i=1,before=m1[axis];i<count-1;i++){const o=i*3+axis,now=m1[o];m1[o]=(before+2*now+m1[o+3])/4;before=now}
  })
  const FLANK2=placeOf(FLANK),sides=new Float64Array(count*12)
  const put=(row,i,x,y,z,w)=>data.set([x,y,z,w],(row*count+i)*4)
  for(let i=0;i<count;i++){
    const t=i/HZ
    kept[i].forEach(([q,p],n)=>{pose[n].q.copy(q);pose[n].p.copy(p)})
    loose.forEach(({n},k)=>n.x.fromArray(marks[k],i*3))
    arms.forEach((w,k)=>{w.shoulder.copy(loads[i][k][0]);w.load=loads[i][k][1]})
    tail[0].x.copy(tails[i])
    loose.forEach(({n},k)=>{const {from,long}=chain[k];n.x.setLength(long[i]).add(from.x)})
    for(const {mass} of arms)for(let k=0;k<4;k++){layDown(mass[2+k].x,mass[1].x);layDown(mass[6+k].x,mass[2+k].x)}
    tailBones();armBones(t);stepsOn(t)
    FLANK2.forEach(([bone,at],n)=>arms.forEach(({s},w)=>carry(B[bone],a.set(at.x*s,at.y,at.z),b).toArray(sides,(i*2+w)*6+n*3)))
    pose.forEach(({q,p},n)=>{
      const before=i?(n*2*count+i-1)*4:-1
      // Two turns that are the same may differ in sign: keep them on one side.
      const flip=before>=0&&q.x*data[before]+q.y*data[before+1]+q.z*data[before+2]+q.w*data[before+3]<0?-1:1
      put(n*2,i,q.x*flip,q.y*flip,q.z*flip,q.w*flip);put(n*2+1,i,p.x,p.y,p.z,0)
    })
    arms.forEach(({shoulder,mass,load},w)=>[shoulder,...mass.map(n=>n.x)].forEach((x,j)=>put(ROWS+w*JOINTS+j,i,x.x,x.y,x.z,load)))
  }
  const map=new DataTexture(data,count,rows,RGBAFormat,FloatType)
  map.minFilter=map.magFilter=NearestFilter
  map.needsUpdate=true
  const skin=wingSkin({count,hz:HZ,
    joints:(i,w,out)=>{for(let j=0;j<JOINTS;j++){const o=((ROWS+w*JOINTS+j)*count+i)*4;out[j*3]=data[o];out[j*3+1]=data[o+1];out[j*3+2]=data[o+2]}for(let k=0;k<6;k++)out[33+k]=sides[(i*2+w)*6+k]},
    rest:w=>{
      const s=w*2-1,out=wingRest.flatMap(([x,y,z])=>[x*s,y,z]),[wx,wy,wz]=wingRest[2],at=(k,far)=>[(wx+Math.cos(spread[k])*far)*s,wy,wz+Math.sin(spread[k])*far]
      return [...out,...FINGERS.flatMap((long,k)=>at(k,long*.5)),...FINGERS.flatMap((long,k)=>at(k,long)),...FLANK2.flatMap(([,p])=>[p.x*s,p.y,p.z])]
    }})
  // For the script: a joint of a wing or a point of a bone at a moment.
  const read=(row,t,out)=>{const x=Math.min(count-1.001,Math.max(0,t*HZ)),i=Math.floor(x),u=x-i,o=(row*count+i)*4;return out.set(...[0,1,2,3].map(k=>data[o+k]+(data[o+4+k]-data[o+k])*u))}
  const four=new Quaternion(),shift={set(x,y,z){this.v.set(x,y,z);return this},v:V()}
  return {map,skin,count,
    joint:(w,j,t,out)=>{read(ROWS+w*JOINTS+j,t,shift);return out.copy(shift.v)},
    point:(bone,at,t,out)=>{read(B[bone]*2,t,four);four.normalize();read(B[bone]*2+1,t,shift);return out.copy(at).applyQuaternion(four).add(shift.v)},
    place:(t,out)=>place(t,out)}
}
