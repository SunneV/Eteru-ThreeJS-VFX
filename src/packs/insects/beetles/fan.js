import {Vector3,Vector4} from 'three'
import {bell,clamp,mix,smooth} from '../../../shared/meadow/motion.js'

// A chain down the radial spar. Creases fall exactly on two stations at
// every LOD. A changing chord direction supplies torsion independently
// of bending, which keeps the axillary plate still during stroke reversal.
export const steps=18,wrist=13
export const elbowFor=form=>form==='rosechafer'?8:7
const pairs=(steps+1)*2
const {sin,cos}=Math
const style={
  rosechafer:{heading:1.317,breadth:.791,reach:.837,feather:.613,park:-.023,initial:.007,slack:.192},
  stagbeetle:{heading:1.092,breadth:.944,reach:.739,feather:.523,park:-.136,initial:-.125,slack:.138},
  rhinoceros:{heading:1.189,breadth:1.083,reach:.803,feather:.489,park:-.146,initial:-.084,slack:.161},
  firefly:{heading:1.147,breadth:.661,reach:.843,feather:.717,park:-.091,initial:-.059,slack:.097}
}

export function axilla(form,{rise,half},width){
  const slip=form==='rosechafer'
  return new Vector3(slip?-.066:-.074,slip?.145:.042+.526*rise,(slip?.876:.556)*half*width)
}

// Cross section in the undeformed web. The anal fan is broad and the
// rear margin narrows into a separate apical lobe beyond the radial cell.
function sections(breadth){
  return Array.from({length:steps+1},(_,i)=>{
    const s=i/steps
    const lobe=1+.161*bell((s-.343)*8.57)-.139*bell((s-.504)*15.9)
    const edge=(.134+.881*sin(2.748*s)**.799)*Math.sqrt(1-s**8)
    return breadth*lobe*edge*smooth(0,.207,s)*(.31+.69*smooth(.0,.469,s))+.024
  })
}

function stroke(f,phase,side,reach,work,sweep,clearance){
  const wave=work*sin(phase)
  const drive=reach*wave+.061*work*cos(2*phase)
  const low=1-smooth(2.164,3.519,f.y)
  // Compress only the lower half of the stroke near a perch. The lift
  // bias stays monotone with the stroke, avoiding an extra reversal.
  const bend=.5-.5*wave
  const roll=Math.max(0,side*f.bank)*.84*work
  return drive*sweep+bend*((clearance*low+.306*f.clearance)*sweep+roll)
}

// A chafer slides a concertina through the narrow cleft. The packet
// behind the moving fold follows the side of the abdomen until it clears
// the shoulder. Only then may the distal panels open above the cover.
function slide(point,base,sweep,dist){
  const across=smooth(.0,.534,sweep)
  const reach=clamp(across-dist*.27*across*(1-across))
  const x=base.x-.83*dist,y=base.y+(.064-.173*across)*dist,z=base.z-.246*dist
  point.z=mix(z,point.z,across)
  const offset=point.z-base.z
  const lip=smooth(-.097,.043,offset)*(1-smooth(.147,.334,offset))*(1-smooth(.526,.724,sweep))
  const joint=smooth(0,.232,dist)
  point.x=mix(mix(x,point.x,reach),base.x-.143*joint-dist*.019,lip*.965)
  point.y=mix(mix(y,point.y,smooth(.16,.88,across)),base.y-.049*joint-dist*.056,lip*.985)
}

export function fans(form,profile,own,uniforms){
  const base=axilla(form,profile,own.width)
  const {heading,breadth,reach,feather,park,initial,slack}=style[form]
  const strip=sections(breadth),slip=form==='rosechafer',elbow=elbowFor(form)
  const radii=Array.from({length:pairs},()=>new Vector4())
  const chords=Array.from({length:pairs},()=>new Vector4())
  uniforms.uRadii={value:radii}
  uniforms.uChords={value:chords}
  const spacing=own.span/steps,point=new Vector3()
  const recoil=form==='firefly'?.139:.239,compass=heading*own.sweep
  function place(f,index){
    const side=index?1:-1,start=index*(steps+1)
    const work=clamp(f.drive+f.prime),clearance=profile.wood?.294:.534
    const offset=side*own.stagger*(1-f.drive)
    const sweep=clamp(f.sweep+offset*2.83*f.sweep*(1-f.sweep),0,1.018)
    const inner=clamp(f.inner+offset*3.71*f.inner*(1-f.inner))
    const tip=clamp(f.outer+offset*3.67*f.outer*(1-f.outer))
    const deploy=smooth(.076,.711,sweep)
    const flare=smooth(.0,.439,sweep)*(1-smooth(.417,.977,sweep))
    const rest=1-smooth(.002,slip?.166:.516,sweep)
    const packed=slack*rest,cant=(slip?.201:.055)*rest
    const area=.082+.083*deploy+.319*inner+.516*tip
    // The wrist opens a little as the inner fold swings out. Otherwise
    // the returning tip sweeps back through the middle panel.
    const room=smooth(0,.27,inner)*(1-smooth(.61,.97,inner))
    const fold=(3.102-.046*deploy-(form==='firefly'?.014*rest:0))*(1-inner)
    const returnFold=fold-(3.097-.181*deploy-.18*room)*(1-tip)
    const fanAngle=(slip?.183:form==='firefly'?.174:.311)*deploy
    const back=sin(fanAngle),above=cos(fanAngle)
    const raise=slip?.073+.193*inner*(1-tip):.192
    // While inside the slot the chord follows the abdomen, not the
    // flight angle. The three layers stack at different heights.
    const rolled=slip?1-smooth(.247,.468,sweep):0
    const guide=rolled?mix(-.29,1.22,smooth(.146,.307,sweep)):0
    const stack=slip?.0058*(1-smooth(.32,.517,sweep)):0
    point.copy(base)
    let dist=0
    for(let i=0;i<=steps;i++){
      const radius=i/steps
      const phase=f.phase+side*(.033+.103*f.bank)+(1.497*f.lag-.161*work)*radius*radius
      const power=stroke(f,phase,side,reach,work,sweep,clearance)
      const flex=.102*radius*radius*work*sin(phase-.91)
      const pinch=slip?(1-smooth(.067,.321,radius)):0
      const angleOfAttack=mix(initial,raise,sweep)+power+flex+flare*(slip?.118:.284)
      const pitch=mix(angleOfAttack,.039,pinch)
      const arc=work*(.117*cos(phase)+.052*side*f.bank-recoil*smooth(.32,.844,pitch))
      const baseYaw=mix(park,compass,smooth(.0,.917,sweep))+arc
      const clear=deploy*smooth(.0,.87,inner)*(1-smooth(.073,.491,radius))*.617
      const yaw=mix(baseYaw,1.535,Math.max(pinch,clear))
      const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch)
      const angle=i<=elbow?0:i<=wrist?fold:returnFold
      const outward=cos(angle),curl=sin(angle)
      const run=-cp*outward+sp*curl*above
      if(i){
        point.x+=spacing*(cy*run-sy*curl*back)
        point.y+=spacing*(sp*outward+cp*curl*above)
        point.z+=spacing*(-sy*run-cy*curl*back)
        dist+=spacing*outward
      }
      const twist=work*(feather*cos(phase-.281)+.126*sin(2*phase))*(.44+.79*radius)
      const ct=cos(twist-cant),st=sin(twist-cant)
      // The folded ribbon can relax once it passes the lip. Its trailing
      // edge must stay on this side of the abdominal midline.
      const extra=packed?Math.min(strip[i]*packed,Math.max(0,point.z-.086)):0
      const chord=strip[i]*area*(1-.737*pinch)*(1-.604*rolled)+extra
      const arch=chord*(.087+.049*work*cos(phase+.67))*(1-.78*rest)
      const p=radii[start+i]
      p.set(point.x,point.y,point.z,arch)
      if(slip&&sweep<.724){
        slide(p,base,sweep,dist)
        if(i>elbow)p.y+=stack*(i-elbow)
      }
      if(i&&form==='stagbeetle'&&sweep<.28){
        const lift=.025*bell((dist-.735)*4.97)
        p.y+=lift*(1-smooth(.0,.28,sweep))
      }
      let fx=sy,fz=cy
      if(rolled){
        const face=mix(yaw,guide*(1-smooth(.078,.267,radius)),rolled)
        fx=sin(face)
        fz=cos(face)
      }
      chords[start+i].set(chord*(fx*ct+sp*fz*st),chord*cp*st,chord*(fz*ct-sp*fx*st),phase)
    }
  }
  return f=>{place(f,0);place(f,1)}
}
