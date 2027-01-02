import {Vector3,Vector4} from 'three'
import {skeleton,solve} from '../armature.js'
import {bell,smooth,stepPhase} from '../../../shared/meadow/motion.js'
import {centre,high,walkLength,perchStart} from './motion.js'
import {water,end,waterPass,land,lift} from './score.js'

// Fore tarsi carry the first impulse. At release the middle pair unloads
// before the hind feet, which continue accelerating the body off the reed.
export function grip(t,row,study){
  const touch=(study?.land??land)-.006-.034*(2-row)
  const release=(study?.lift??lift)+.006+.026*row
  return smooth(touch-.227,touch,t)*(1-smooth(release,release+.139+.014*row,t))
}

function feet(p,study){
  const at=new Vector3(),length=p.extension??0,passAt=study?.pass??waterPass
  // A long-legged wasp trails its inside claw behind the outer one.
  // Separation along the arc keeps the shins from crossing on descent.
  const skate=study?.skate??.061
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,start=5*i
    const hip=bones[start],knee=bones[start+1],heel=bones[start+2],pad=bones[start+3],toe=bones[start+4]
    const hind=row===2,fore=row===0
    hip.set(.254-.253*row,-.178,side*(.14+.025*row))
    const offset=fore?.476:hind?-1.226:-.357
    const weight=hind?1:fore?.36:.7
    toe.set(offset-weight*f.leg,-.453-.146*row-.179*weight*f.leg+.035*f.buzz*side,
      side*(.246+.121*row)+f.sway*weight)
    const scale=Math.max(.56,f.scale)
    if(study){
      // Long tarsi bend with the lagging end of the abdomen as they
      // trail through a bank. The water constraint still owns the tip.
      toe.x+=weight*length*(.736-.517*f.leg-.141*f.tip)
      toe.y-=weight*length*(1.076-.061*f.buzz)
      toe.z+=weight*length*(.101*side+.776*f.sway-.292*f.lash)
    }
    let gap=.059
    if(hind){
      const pass=passAt(side)
      const before=Math.max(0,pass.start-f.time),after=Math.max(0,f.time-pass.end)
      gap=.059*smooth(0,.117,before+after)
      const weight=smooth(.0,.164,f.time-pass.start)
      const reach=(1-smooth(.0,.347,before))*(1-smooth(.0,.213,after))
      const trail=f.drag*(.55+.45*weight)
      const level=water+.83*before+1.42*after
      const drift=side*(.351+.071*trail+.034*weight*Math.sin(f.time*9.17+.54*side)+length*.386*weight)
      at.set(-.678-.278*trail+skate*side,(level-f.y)/scale,drift).applyMatrix3(back)
      toe.lerp(at,reach)
    }
    const contact=grip(f.time,row,study)
    if(contact>0){
      const swing=stepPhase(f.walk,row,side)
      const x=perchStart+.5*walkLength*(Math.floor(f.walk)+swing)+(.614-.668*row)*p.size
      const z=centre(x)+side*p.size*(row===1?.593:.441)
      const y=high(x,z,f)+(.132+length*.163)*Math.sin(swing*Math.PI)
      at.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
      toe.lerp(at,contact)
      if(fore)study?.comb?.(toe,f,side)
    }
    // In the inverse rotation its columns map the toe back onto each world axis.
    const e=back.elements
    if(f.tuck===0&&f.scale>.67){
      const x=f.x+scale*(e[0]*toe.x+e[1]*toe.y+e[2]*toe.z)
      const z=f.z+scale*(e[6]*toe.x+e[7]*toe.y+e[8]*toe.z)
      const floor=high(x,z,f)+.049*(1-contact),h=f.y+scale*(e[3]*toe.x+e[4]*toe.y+e[5]*toe.z)
      if(x> -3.4&&x<.92&&Math.abs(z-centre(x))<.988&&h<floor)
        toe.add(bend.set(0,(floor-h)/scale,0).applyMatrix3(back))
    }
    const altitude=f.y+scale*(e[3]*toe.x+e[4]*toe.y+e[5]*toe.z)
    const floor=study?water+gap:water
    if(altitude<floor)toe.add(bend.set(0,(floor-altitude)/scale,0).applyMatrix3(back))
    heel.copy(toe)
    heel.y+=.151+.062*row
    heel.x+=(fore?-.137:hind?.218:.098)+.071*f.drag
    heel.z-=.067*side
    if(study&&hind){
      // A folded long femur swings sideways under the closed wing.
      bend.set(-.628+1.163*f.plant,.479-.572*f.plant,(.744+.264*length)*side)
    }else bend.set(.842-.735*row,.479,.744*side)
    solve(hip,knee,heel,bend,axis,.372+.063*row+.241*length*weight,.412+.068*row+.433*length*weight)
    pad.copy(heel).lerp(toe,.673)
    pad.x+=.051-.043*row
    pad.z+=side*.034
  }
}

export function rig(p,sample,study?){
  const skin=skeleton(p.direction),locate=feet(p,study),pond=new Vector4(),perch=new Vector4(),f:Partial<Record<'pattern'|'scan'|'groomNear'|'groomFar'|'hover'|'time'|'curl'|'head'|'feel'|'tilt'|'tip'|'phase'|'flex'|'bank'|'power'|'drive'|'sweep'|'under'|'brake'|'twist'|'rudder'|'lash'|'drag'|'reach'|'stem'|'tuck'|'plant'|'fold'|'reed'|'buzz'|'scale'|'x'|'z',number>>={}
  const {uChest,uAttitude,uBones}=skin.uniforms
  const contact=new Vector4(),toe=new Vector3()
  const pair=new Vector4()
  const uniforms:Record<string,import('three').IUniform>={...skin.uniforms,uPair:{value:pair},uPond:{value:pond},uPerch:{value:perch},uPerchTip:{value:0},uSkates:{value:contact}}
  const pass=study?.pass??waterPass,skim=pass(1).start,release=pass(-1).end
  if(study)uniforms.uWatch={value:new Vector4()}
  function pose(t){
    sample(t,f)
    if(study){
      f.pattern=p.pattern
      uniforms.uWatch.value.set(f.scan,f.groomNear,f.groomFar,f.hover)
    }
    f.time=t
    skin.pose(f,locate)
    uniforms.uPerchTip.value=f.curl
    skin.joints.set(f.head,f.feel,f.tilt,f.tip)
    skin.effort.set(f.phase,f.flex,f.bank,f.power*f.drive)
    pair.set(f.sweep,f.under,f.brake,f.twist)
    skin.tools.set(f.rudder,f.lash,f.drag,f.reach)
    perch.set(f.stem,f.tuck,f.plant,f.fold)
    pond.set(smooth(.04,1.22,t)*(1-smooth(end-1.42,end-.035,t)),f.reed,
      bell((t-skim-.08)*8.71)+.771*bell((t-release-.079)*8),f.buzz)
    if(f.reach>0){
      foot(-1,toe)
      contact.set(toe.x,toe.z,0,0)
      foot(1,toe)
      contact.z=toe.x;contact.w=toe.z
    }else contact.set(0,0,0,0)
    return f
  }
  function foot(side,out){
    return out.copy(uBones.value[side>0?29:24]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
  }
  return {uniforms,pose,foot}
}
