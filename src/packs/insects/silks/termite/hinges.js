import {Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {bell,clamp,smooth} from '../../../../shared/meadow/motion.js'
import {ground} from './motion.js'
import {mound,shed,soil} from './score.js'

export const release=[shed,shed+.134,shed-.234,shed-.109]
export const fallTime=(i,mass)=>(1.371-.061*i)*(.871+.128*mass)

function plate(){
  return {base:new Vector3(),span:new Vector3(),chord:new Vector3(),normal:new Vector3(),
    mid:new Vector3(),length:0,depth:0,bend:0,freedom:0}
}

// Use a right and a left frame. The radial veins and film keep their
// orientation through pronation, banking and the final tumble.
function orient(w,a,b,c,side){
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
  const cc=Math.cos(c),sc=Math.sin(c)
  w.span.set(-ca*cb,sb,side*sa*cb)
  w.normal.set(ca*sb*cc-sa*sc,cb*cc,-side*(sa*sb*cc+ca*sc))
  w.chord.set(sa*cc+ca*sb*sc,cb*sc,side*(ca*cc-sa*sb*sc))
}

// Near the ground the lower half of a beat is progressively shortened.
// The same rotation carries both spars, preserving chord and span. A wing
// passing over the swarm tube has to clear its higher rim as well.
function clearance(w,side,spread){
  if(spread<.0001)return
  const {base,span,chord,normal,length}=w
  const a=Math.atan2(side*span.z,-span.x)
  const c=Math.atan2(chord.y,normal.y)
  const x=mound[0]-base.x,z=mound[2]-base.z
  const projection=clamp(-x*Math.cos(a)+z*side*Math.sin(a),0,length)
  const distance=Math.hypot(x+projection*Math.cos(a),z-projection*side*Math.sin(a))
  const roof=1-smooth(1.136,1.896,distance)
  const floor=soil+.44+(mound[1]-soil)*roof
  const bound=clamp((floor-base.y)/length,-1,.37)
  const offset=.5*(1+bound)*(1-span.y)*spread
  const b=Math.asin(clamp(span.y+offset,-1,1))
  orient(w,a,b,c,side)
}

function attached(p){
  const rotation=new Matrix3(),euler=new Euler(),matrix=new Matrix4()
  return (f,t,i,w)=>{
    const side=i%2?1:-1,rear=i>>1
    const age=t-release[i],kick=bell((age-.012)*10.13),fold=f.furl
    const beat=f.phase-.419*rear+.157*side*f.bank
    const spread=1.328-.681*rear+.111*Math.cos(beat)
    const a=spread*(1-fold)+(.087-.048*rear)*fold+.317*kick+.122*f.strain
    const b=.068-.051*fold+f.power*(.274+.798*Math.sin(beat))+.423*kick+.091*f.strain
    const c=-.083*side*f.bank+.493*f.power*Math.cos(beat)-.14*fold+.17*kick
    w.length=(2.913-.051*rear)*p.span*p.size
    w.depth=p.size*p.chord*(1.-.048*rear)
    w.bend=f.flex+.09*kick
    euler.set(f.bank,-f.yaw,f.pitch,'YZX')
    rotation.setFromMatrix4(matrix.makeRotationFromEuler(euler))
    orient(w,a,b,c,side)
    w.span.applyMatrix3(rotation)
    w.chord.applyMatrix3(rotation)
    w.normal.applyMatrix3(rotation)
    w.base.set(.048-.157*rear,.199-.042*rear,.104*side).multiplyScalar(p.size).applyMatrix3(rotation)
    w.base.x+=f.x;w.base.y+=f.y;w.base.z+=f.z
    clearance(w,side,1-fold)
    w.mid.copy(w.base).addScaledVector(w.span,.5*w.length)
    w.freedom=0
  }
}

// Let the point halfway along each wing retain the velocity it had at
// separation. The ground constrains the lower corner until the film rests.
function trajectory(sample,p,carry,i){
  const releaseAt=release[i],side=i%2?1:-1,rear=i>>1
  const root=plate(),before=plate(),state=sample(releaseAt,{})
  carry(state,releaseAt,i,root)
  carry(sample(releaseAt-.004,{}),releaseAt-.004,i,before)
  const speed=root.mid.clone().sub(before.mid).multiplyScalar(250).clampLength(0,4)
  const a=Math.atan2(side*root.span.z,-root.span.x)
  const b=Math.asin(clamp(root.span.y,-1,1))
  const c=Math.atan2(root.chord.y,root.normal.y)
  const duration=fallTime(i,state.load)
  const end=new Vector3(rear?-1.099:-.368,0,side*(rear?.933:1.817)*p.path)
  end.x+=.144*(p.layout-1)+.047*side
  end.y=ground(end.x,end.z)+.037+.007*rear
  const yaw=rear?.096+.023*side:.846-.114*side
  return (t,w)=>{
    const age=t-releaseAt,u=clamp(age/duration)
    const down=smooth(0,1,u),gust=Math.sin(Math.PI*u)*(1-u)
    const drift=age*Math.exp(-4.312*age)*(1-down)
    w.length=root.length;w.depth=root.depth
    w.bend=root.bend*(1-down)+gust*.077*Math.sin(13.45*u)
    const heading=a+(yaw-a)*down+.37*gust
    const pitch=b*(1-down)+.423*gust*Math.sin(u*11.419+side)
    const roll=c*(1-down)+Math.PI*2*down+.893*gust*Math.sin(8.13*u)
    orient(w,heading,pitch,roll,side)
    w.mid.copy(root.mid).lerp(end,down).addScaledVector(speed,drift)
    w.mid.y+=gust*(.391+.184*state.load)
    const floor=end.y+.5*w.length*Math.abs(w.span.y)+.301*w.depth*Math.abs(w.chord.y)
    w.mid.y=Math.max(w.mid.y,floor)
    w.base.copy(w.mid).addScaledVector(w.span,-.5*w.length)
    w.freedom=down
  }
}

export function hinges(p,sample,uniforms){
  const carry=attached(p),wings=Array.from({length:4},plate)
  const drops=wings.map((w,i)=>trajectory(sample,p,carry,i))
  const bases=wings.map(()=>new Vector4()),spars=wings.map(()=>new Vector4())
  const chords=wings.map(()=>new Vector4()),normals=wings.map(w=>w.normal)
  uniforms.uBase={value:bases};uniforms.uSpar={value:spars}
  uniforms.uChordAxis={value:chords};uniforms.uFilmNormal={value:normals}
  return (f,t)=>{
    for(let i=0;i<4;i++){
      const w=wings[i]
      if(t<=release[i])carry(f,t,i,w)
      else drops[i](t,w)
      bases[i].set(w.base.x,w.base.y,w.base.z,w.freedom)
      spars[i].set(w.span.x,w.span.y,w.span.z,w.length)
      chords[i].set(w.chord.x*w.depth,w.chord.y*w.depth,w.chord.z*w.depth,w.bend)
    }
    return wings
  }
}
