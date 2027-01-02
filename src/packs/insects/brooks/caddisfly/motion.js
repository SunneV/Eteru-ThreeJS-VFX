import {Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {bell,hz,joint,smooth,track} from '../../../../shared/meadow/motion.js'
import {puppet} from '../stage.js'
import {solve} from '../../armature.js'
import {cues} from '../scores.js'
import {grains,height,path} from './path.js'
import {atLip} from './whorl.js'

const {end,pick}=cues.caddisfly
const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,nod:0,look:0,
  shellX:0,shellY:0,shellZ:0,pivot:0,rock:0,tilt:0,flow:0,press:0}

export function motion(p,power=1){
  const cycle=path(p,power),anchor=new Vector3()
  const mass=.633+.367*p.load*power,heave=joint(),head=joint(),pitch=joint()
  const roll=joint(),pivot=joint(),tilt=joint(),lag=joint(-1.177),sway=joint(.017*p.path)
  const scale=p.size*p.length
  const states=track(end,rest,(t,f)=>{
    cycle.pace(t,f)
    cycle.point(anchor,f)
    const breath=Math.sin(t*5.12*p.rhythm+p.pattern)*(1-.69*f.take)
    const clear=smooth(pick-.12,pick+.146,t)*(1-smooth(pick+.33,pick+.681,t))
    const stride=Math.sin(4*Math.PI*f.gait)
    const push=bell((t-3.746)*9.14)
    const stone=grains[f.stone]
    const force=stone.size/grains[0].size
    const age=t-stone.pick,contact=t-stone.hit
    const dip=bell((age+.043)*9.6)*force
    const tug=bell((age-.329)*8.34)*force
    const seal=bell((contact-.063)*10.61)*force
    f.press=dip+.34*tug+seal
    if(Math.round(t*hz)===Math.ceil(stone.hit*hz)){
      // The claw seats the stone. The shell reacts, then loads the body.
      roll.kick(.88*force/mass)
      pivot.kick(-.61*force/mass)
      head.kick(-1.26*force)
    }
    f.x=anchor.x+p.size*(.036*stride-.124*f.pull-.097*f.current+.024*breath-.029*tug)
    f.z=anchor.z+p.size*(.047*f.step+.091*f.pull+.015*breath)
    f.y=anchor.y+p.size*(.321+heave.step(.022*stride+.017*breath-.069*f.current+.076*f.pull-.034*dip+.028*tug-.021*seal,318,15,mass))
    f.yaw=.132*f.step+.248*f.current+.157*f.pull+.05*breath-.156*clear
    f.bank=.107*f.step+.212*f.current+.197*f.pull-.104*tug
    f.pitch=pitch.step(-.069+.087*stride-.096*f.take+.231*f.pull-.141*seal-.071*dip+.103*tug,238,17,mass)
    f.look=.193*f.step+.15*breath+.25*f.pull+.113*f.take-.151*clear
    f.nod=head.step(-.086*breath-.14*f.take+.233*f.pull-.141*seal-.116*dip+.16*tug,213,15)
    f.shellX=lag.step(anchor.x+.137*f.pull-.032*seal,141,16,mass)-.58*scale
    f.shellZ=sway.step(anchor.z+.081*f.pull,137,16,mass)-.012
    f.pivot=pivot.step(-.057*stride+.141*f.current-.213*push+.114*f.pull-.043*tug,129,12,mass)
    f.rock=roll.step(-.26*f.current+.416*push+.062*f.step-.143*f.pull+.057*tug,143,12,mass)
    f.tilt=tilt.step(-.176*f.current+.081*f.step-.092*f.pull,183,12,mass)
    f.shellY=height(f.shellX+.084,f.shellZ)+scale*(.89+.023*stride+.048*push+.022*f.pull)
    f.flow+=f.current/hz
  })
  const sample=(t,f)=>{
    states(t,f)
    cycle.pace(t,f)
  }
  return {sample,cycle,scale}
}

// The two grains stay in the streambed until picked up. Their paths have
// zero end velocity relative to the moving lip at the instant silk sets.
function transfer(p,rotation,centre,scale){
  const sockets=grains.map(g=>atLip(g.rim,new Vector3()))
  const end=new Vector3()
  return (i,t,out)=>{
    const g=grains[i],a=smooth(g.pick,g.hit,t),turn=Math.sin(Math.PI*a)
    end.copy(sockets[i]).applyMatrix3(rotation).multiplyScalar(scale).add(centre)
    out.set(g.x,height(g.x,g.z)+g.size*.671,g.z).lerp(end,a)
    out.x+=turn*(.029+.103*(1-i)*(1-smooth(.043,.326,a)))
    out.y+=turn*.211+.048*turn*Math.sin(2*Math.PI*a)
    out.z+=turn*(.273-.097*i)
    return a
  }
}

const stance=[
  {x:.149,y:-.069,z:.094,thigh:.317,shin:.326,foot:.122,claw:.074},
  {x:-.003,y:-.073,z:.123,thigh:.286,shin:.338,foot:.127,claw:.073},
  {x:-.132,y:-.046,z:.147,thigh:.301,shin:.356,foot:.151,claw:.084}
]
function feet(p,cycle,place){
  const anchor=new Vector3(),tip=new Vector3()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,s=i%2?1:-1,k=i*5
    const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    const {x,y,z,thigh,shin,foot,claw}=stance[row]
    hip.set(x,y,s*z)
    cycle.point(anchor,f,row,s)
    let grasp=0
    if(i<2){
      const g=grains[f.stone]
      const a=place(f.stone,f.time,tip)
      // The opposite claw steadies the first grain until it clears the bed.
      grasp=s>0?f.take:f.take*(1-smooth(.011,.231,a))*(1-f.stone)
      tip.z+=s*g.size*.763
      tip.x+=.274*g.size
      tip.y+=.031*g.size
      anchor.lerp(tip,grasp)
      if(s<0)anchor.x+=.044*Math.sin(Math.PI*grasp)
      anchor.y+=(s>0?.069:.037)*Math.sin(Math.PI*grasp)
      anchor.z+=.122*s*Math.sin(Math.PI*grasp)
    }
    toe.set(anchor.x-f.x,anchor.y-f.y,anchor.z-f.z).applyMatrix3(back).multiplyScalar(1/p.size)
    axis.subVectors(hip,toe).normalize()
    const extend=smooth(thigh+shin-.024,thigh+shin+.119,hip.distanceTo(toe))
    bend.set(.392*(row-1)+.539*grasp,.919-.884*grasp,s*(-.384+1.116*grasp)).applyMatrix3(back)
    heel.copy(bend).lerp(axis,extend).setLength((foot+claw)*(.824+.161*extend)).add(toe)
    axis.subVectors(heel,hip).normalize()
    if(row===0){
      // Rotate the foreleg's bend plane with the wrist direction. The
      // raised grain passes the face without reversing the elbow.
      const rise=.647-1.164*grasp
      const dot=rise*axis.y+s*axis.z
      const turn=dot/(1+axis.x)
      bend.set(-dot,rise-axis.y*turn,s-axis.z*turn)
    }else{
      const forward=.817-.772*row
      const tilt=(axis.x*forward+axis.z*s)/Math.max(.613,1-axis.y)
      bend.set(forward-axis.x*tilt,(1-axis.y)*tilt,s-axis.z*tilt)
    }
    solve(hip,knee,heel,bend,axis,thigh,shin)
    bend.set(.367*(1-row),-.526,-s*.287).applyMatrix3(back)
    solve(heel,pad,toe,bend,axis,foot,claw)
  }
}

export function rig(p,{sample,cycle,scale}){
  const shell=new Vector4(),rotation=new Matrix3(),angles=new Euler(),matrix=new Matrix4()
  const locations=grains.map(()=>new Vector4()),jaw=new Vector3()
  const place=transfer(p,rotation,shell,scale)
  function prepare(t,f){
    sample(t,f)
    shell.set(f.shellX,f.shellY,f.shellZ,scale)
    angles.set(f.rock,-f.tilt,f.pivot,'YZX')
    rotation.setFromMatrix4(matrix.makeRotationFromEuler(angles))
  }
  const actor=puppet(p,prepare,feet(p,cycle,place),(skin,f,contact)=>{
    skin.joints.set(f.look,f.nod,f.take,f.pull)
    skin.tools.set(f.current,f.bank,f.flow,f.press)
    for(let i=0;i<locations.length;i++){
      const point=locations[i]
      const stage=place(i,f.time,jaw)
      point.set(jaw.x*p.direction,jaw.y,jaw.z,stage)
    }
    const a=locations[f.stone]
    jaw.set(a.x,a.y,a.z)
    contact.lerp(jaw,f.take)
  })
  actor.uniforms.uCase={value:shell}
  actor.uniforms.uWhorl={value:rotation}
  actor.uniforms.uGrain={value:locations}
  actor.rock=cycle.rock(new Vector3())
  return actor
}
