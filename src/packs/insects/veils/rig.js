import {Vector3,Vector4} from 'three'
import {skeleton,solve} from '../armature.js'
import {smooth,stepPhase,mix} from '../../../shared/meadow/motion.js'
import {builds,height} from './motion.js'
import {cues} from './scores.js'

export function grip(form,t,row){
  const {land,lift}=cues[form]
  const lead=form==='emperor'?.073:form==='demoiselle'?.056:.031
  return smooth(land-.31,land-lead*(2-row),t)*(1-smooth(lift+.034*row,lift+.28,t))
}

function step(form,walk,row,side){
  if(form==='lacewing')return stepPhase(walk,row,side)
  // The emperor replaces a pair of opposed grips in sequence. The
  // demoiselle shifts the near side first, then draws up the rear feet.
  const second=Number((side>0)!==(row===1))
  const at=form==='emperor'?.037+.308*row+.115*second:.04+.425*second+.086*row
  return smooth(at,at+(form==='emperor'?.184:.284),walk-Math.floor(walk))
}

function feet(form,p){
  const planted=new Vector3()
  const {start,finish}=builds[form],lace=form==='lacewing',rush=form==='emperor'
  const width=rush?.307:lace?.523:.395
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=i*5
    const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    const swing=step(form,f.walk,row,side)
    const stride=mix(start,finish,(Math.floor(f.walk)+swing)/p.steps)
    const up=Math.sin(swing*Math.PI),hold=grip(form,f.time,row)
    const x=stride+(lace?.593-.632*row:.517-.462*row)*p.size
    const spread=(row===1?1.13:.934)*width
    const z=side*p.size*spread
    const y=height(form,x,z,f)+up*(rush?.127:lace?.147:.118)
    const scale=Math.max(.56,f.scale)
    planted.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
    hip.set(.228-.206*row,rush?-.165:-.113,side*(rush?.137:.116))
    if(lace)toe.set(.358-.54*row-.09*f.feel,-.34-.098*row+.06*f.feel,side*(.21+.148*row)+.23*f.sway)
    else{
      const gathering=f.basket,scoop=Math.sin(gathering*Math.PI)
      toe.set(mix(.444-.246*row,.65-.104*row,gathering)+.174*scoop,
        -.386-.059*row-.124*gathering-.297*scoop,
        side*(.215+.038*row-.166*gathering+.194*scoop)+.22*f.sway*(1-gathering))
    }
    toe.lerp(planted,hold)
    // Project in world Y, including the instant the unloaded blade kicks up.
    if(f.scale>.56){
      axis.copy(toe).applyMatrix3(back.transpose()).multiplyScalar(f.scale)
      back.transpose()
      const a=axis.x+f.x,b=axis.z+f.z
      const gap=axis.y+f.y-height(form,a,b,f)
      if(gap<0&&a>-2.4&&a<1.88&&Math.abs(b)<width*1.67)
        toe.add(bend.set(0,-gap/scale,0).applyMatrix3(back))
    }
    const roll=up*(1-2*swing)
    heel.copy(toe)
    heel.x+=.103*(row-1)+.08*roll-.179*f.basket
    heel.y+=.127+.034*row+.037*up
    heel.z+=side*((rush?.059:-.055)*hold+.121*f.basket)
    if(lace)bend.set(.79-.427*row,.079,1.32*side)
    else bend.set(.71-.816*row,.318-.278*f.basket,.89*side)
    solve(hip,knee,heel,bend,axis,.32+.06*row,.351+.071*row)
    pad.copy(heel).lerp(toe,.681)
    pad.x+=.039*(1-row)
    pad.z+=side*(.053+.038*up)
    pad.y+=.024*roll
  }
}

// The newest egg and the ovipositor share this point until the silk sets.
export function cradle(p,f,out){
  const x=.61-(.23+1.409*p.length)*p.size,z=.119
  const y=height('lacewing',x,z,f)+.036
  return out.set(x,y+.422*f.draw,z)
}

export function rig(form,p,sample){
  const skin=skeleton(p.direction),locate=feet(form,p),f={}
  const {lift}=cues[form]
  const leaf=new Vector4(),wing=new Vector4(),tail=new Vector3(),tip=new Vector3()
  const uniforms={...skin.uniforms,uLeaf:{value:leaf},uWing:{value:wing},uPin:{value:tail},uBrace:{value:0}}
  function pose(t){
    sample(t,f)
    f.time=t
    skin.pose(f,locate)
    skin.joints.set(f.look,f.nod,f.feel,f.probe)
    skin.tools.set(f.tail,f.tip,f.rudder,f.sway)
    skin.effort.set(f.phase,f.flex,f.bank,f.drive)
    wing.set(f.fold,mix(f.fold,f.offset,.47),f.beat,f.fan)
    // The leaf springs toward the trailing edge after the last toe lifts.
    uniforms.uBrace.value=Math.max(f.plant,smooth(lift-.15,lift,t)*(1-smooth(lift+.323,lift+.593,t)))
    leaf.set(f.stem,f.curl,1,f.x)
    if(form==='lacewing'){
      cradle(p,f,tip)
      tail.set((tip.x-f.x)*p.direction,tip.y-f.y,tip.z-f.z)
      const rotation=uniforms.uAttitude.value
      tail.applyMatrix3(rotation.transpose()).multiplyScalar(1/Math.max(.56,f.scale))
      rotation.transpose()
    }
    return f
  }
  return {uniforms,pose}
}
