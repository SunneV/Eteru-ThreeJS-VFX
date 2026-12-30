import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {clamp,samplePath,up,vec} from './geometry.js'
import {pinnae} from './pinnae.js'

// On a costapalmate leaf each pleat shares both seams with its neighbours
// until it tears free. The raised midrib and rolled edges curl as a unit.
function pleatedFan({out,rgb,random,lod,s}){
  const {path,side,shade,flex,aperture,drape}=s
  const {at,axis,cross,face}=samplePath(path,2,side)[0]
  if(face.y<0)face.negate()
  const length=vec(path.at(-1)).distanceTo(at)
  const fountain=s.palm==='livistona',rigid=s.palm==='chamaerops'
  const straw=s.palm==='washingtonia'&&s.color
  const n=Math.max(6,Math.round(s.count*[1,.83,.57,.39][lod]))
  const nodes=lod>1?[0,.37,.61,.83,1]:[0,.19,.35,.47,.59,.7,.79,.87,.94,1]
  const phase=random()*6.28,roll=.21+.23*random(),curl=random()*.33-.165
  let left=-1
  for(let i=0;i<n;i++){
    const right=i===n-1?1:(2*i+2+.86*random()-.43)/n-1
    const mid=(left+right)*.5,split=(rigid?.31:.4)+random()*(fountain?.22:.32)
    const tear=random()<.14 ? .18 : 0,tip=.04+random()*.22+tear
    const twist=(random()-.5)*(fountain?.36:.24),light=shade+.144*random()-.045
    for(const t of nodes){
      const cut=clamp((t-split)/(1-split)),free=cut*cut
      const rig=rigAt(s,t),flexion=weightAt(s,t)
      for(let j=-1;j<=1;j++){
        const opening=free*(fountain?.71:.91)
        const u=(j<0?left:j?right:mid)*(1-opening)+mid*opening
        const a=u*aperture+twist*free,arc=Math.cos(a),flank=Math.sin(a)
        const ray=axis.clone().multiplyScalar(arc).addScaledVector(cross,flank)
        const radius=length*(1-.19*u*u+.058*Math.sin(6*u+phase)+.046*Math.cos(11*u-phase))
        const fold=(right-left)*aperture*.28*(1-Math.abs(j))*Math.sin(Math.PI*t)
        const camber=(.11-roll*u*u+curl*u)*t*t
        // A fountain palm bends through the last third of the blade.
        // Its hanging ribbons retain their full widths until the final split.
        const ribbon=fountain?clamp((t-.58)/.42)**2*(.47+.54*drape+.16*Math.sin(phase+u*5)):0
        const hang=drape*((.36+.35*u*u)*t*t+ribbon*.28)+tip*(rigid?.21:.43)*free
        const p=at.clone().addScaledVector(ray,radius*(t-tip*free*(straw?.84:.34)-ribbon*.214))
          .addScaledVector(face,length*(fold+camber+.058*Math.sin(Math.PI*t)))
          .addScaledVector(up,-length*hang)
        const norm=face.clone().addScaledVector(cross,(2*roll*u-curl)*t)
          .addScaledVector(ray,1.52*hang-.15*Math.cos(t*Math.PI))
        // Neighbouring pleats share their snow displacement until they split.
        // A trough holds a drift while a free, hanging ribbon sheds it.
        const support=clamp(norm.y/norm.length()*1.23+.082)
        const cover=t?support*(1-.39*cut-.37*ribbon)*(j?1:.86):0
        norm.addScaledVector(cross,.49*j*arc).addScaledVector(axis,-.49*j*flank).normalize()
        const ink=light+.18*t-j*.092-.06+.097*Math.sin(phase+u*4.7+2*t)+fold*1.41
        const id=out.point(p,norm,(1+j)*.5,t,3,ink,flexion+flex*(.06*free+.13*ribbon),cover,rgb,rig)
        if(t&&j>-1)out.stitch(id,3)
      }
    }
    left=right
  }
}

// A palmate leaf opens around a short hinge. The ridges meet near the
// petiole, split at unequal lengths and bend independently at the tips.
export function fan({out,rgb,random,lod,s}){
  if(s.aperture)return pleatedFan({out,rgb,random,lod,s})
  const {path,side,shade=0,flex=.88,width,drape=.26}=s
  const {at,axis,cross,face}=samplePath(path,2,side)[0]
  const length=vec(path.at(-1)).distanceTo(at)
  const span=Math.min(1.63,Math.asin(Math.min(.998,width*.5/length)))
  const n=Math.max(7,Math.round((s.count??20)*[1,.86,.54,.39][lod]))
  const step=span*2/n,nodes=lod>1?[0,.56,.82,1]:[0,.30,.56,.72,.87,1]
  if(face.y<0)face.negate()
  for(let i=0;i<n;i++){
    const a=step*(i+.5)-span,drop=drape*(.42+.91*random()),split=.39+random()*.41
    const radius=length*(1-.19*(a/span)**4)*(.77+random()*.31)
    const exposure=shade+random()*.104-.035,spin=random()-.5
    for(const t of nodes){
      const cut=clamp((t-split)/(1-split))
      const hinge=clamp((t-.53)/.47)**2
      for(let j=-1;j<=1;j++){
        const angle=a+j*step*.53*(1-.9*cut*cut)
        const ray=axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(cross,Math.sin(angle))
        const p=at.clone().addScaledVector(ray,radius*(t-hinge*drop*.22))
        p.y-=radius*(drop*hinge*.27+t*t*.065)
        const rib=(1-Math.abs(j))*.053*Math.sin(Math.PI*t)+t*t*.05*spin
        p.addScaledVector(face,length*rib)
        const norm=face.clone().addScaledVector(cross,.51*j+.28*spin*t).addScaledVector(axis,drop*hinge+t*.12).normalize()
        const cover=clamp(norm.y*.61+.18-cut*.31)
        const id=out.point(p,norm,(j+1)*.5,t,3,exposure-j*.043+.18*t-.10,weightAt(s,t)+Math.abs(j)*.04*flex*t,cover,rgb,rigAt(s,t))
        if(t&&j>-1)out.stitch(id,3)
      }
    }
  }
}

// A banana blade tears from the margin towards the midrib. Duplicating the
// row on each side of a tear keeps the rib continuous as the edges curl apart.
function plantain({out,rgb,random,lod,s}){
  const {path,side,width,shade,flex}=s
  const n=[42,29,13,9][lod],ribs=lod>1?[0,.39,1]:[0,.045,.36,.71,1]
  const guide=samplePath(path,n,side)
  const phase=random()*6.28,turn=random()*.48-.24
  const age=s.musa
  for(const sign of [-1,1]){
    let split=0
    for(let i=0;i<=n;i++){
      const {at,axis,t,cross,face}=guide[i]
      const outline=Math.sin(Math.PI*(.028+.972*t))**.61
      const span=width*(.491+.046*Math.cos(8*t+phase+sign))*outline
      const tear=i>2&&i<n-1&&i>split+2&&random()<(1.58+age*7)/n
      if(tear)split=i
      const roll=.137*Math.sin(11*t+phase+sign)+turn*t*sign
      const weight=weightAt(s,t),rig=rigAt(s,t)
      for(const lip of tear?[-1,1]:[0]){
        for(let j=0;j<ribs.length;j++){
          const d=ribs[j],side=sign*d
          const gap=lip*clamp((d-.27)/.73)**2
          const curl=.042*(1-d)**7+roll*d-.18*d*d+.11*gap
          const p=at.clone().addScaledVector(cross,span*side).addScaledVector(face,span*curl)
            .addScaledVector(axis,span*(.21*d+.062*gap)).addScaledVector(up,-span*age*.24*d*d)
          const norm=face.clone().addScaledVector(cross,sign*(.39*d-roll-.25*gap))
            .addScaledVector(axis,.13*d*Math.cos(11*t+phase)).normalize()
          const rib=j===0?.19:j===1&&lod<2?-.113:0
          const ink=shade+rib+.093*Math.sin(7*t+phase+.71*side)+.23*t-.19-.072*d
          const flat=clamp((d?norm.y:face.y)*1.11-.028)
          const cover=flat*(1-.34*d*d-.16*Math.abs(gap))*(1-t**12)
          const id=out.point(p,norm,(1+side)*.5,t,4,ink,weight+.14*d*flex*t*(1-t**12),cover,rgb,rig)
          if(i&&j&&lip!==1)out.stitch(id,ribs.length)
        }
      }
    }
  }
}

export function blade({out,rgb,random,lod,s,fullness,refined}){
  if(s.musa)return plantain({out,rgb,random,lod,s})
  if(s.pinnae)return pinnae({out,rgb,random,lod,s,fullness})
  ribbon({out,rgb,random,lod,s,refined})
  if(!s.twin)return
  // Two ranks of swords share a rosette and a joint. Shorter inner leaves
  // open at a steeper angle in the gaps left by the older outer rank.
  const base=vec(s.path[0])
  const path=s.path.map(knot=>{
    const d=vec(knot).sub(base).applyAxisAngle(up,s.twin)
    d.y+=.31*Math.hypot(d.x,d.z)
    return d.multiplyScalar(.81).add(base).toArray()
  })
  const side=vec(s.side).applyAxisAngle(up,s.twin).toArray()
  ribbon({out,rgb,random,lod,refined,s:{...s,path,side,width:s.width*.91,shade:s.shade+.04}})
}

function ribbon({out,rgb,random,lod,s,refined}){
  const {form,path,side,width,shade=0,flex=.86}=s
  const large=form==='blade',n=large?[36,26,11,7][lod]:s.sword?[14,9,5,3][lod]:[9,7,4,3][lod]
  const guide=samplePath(path,n,side)
  const count=(large||s.sword)&&lod<2?5:3
  const sign=guide[0].face.dot(up)<0?-1:1
  const twist=random()-.5
  for(const {at,axis,t,cross,face} of guide){
    const norm=face.clone().multiplyScalar(sign)
    const broad=large?Math.sin(Math.PI*(.04+t*.96))**.45:(.59+.47*Math.sin(t*4.4))*(1-t**4)
    // The two edges meet at the blade tip and share the same bend there.
    const give=refined?flex*(1-t**12):flex
    const profile=s.sword?(.79+.38*Math.sin(t*3.54))*(1-t**2.5):broad
    for(let i=0;i<count;i++){
      const d=i/(count-1)*2-1,edge=Math.abs(d)
      const tear=large&&edge>.9&&random()<.16&&t>.08?random()*.55:0
      const curl=edge*edge*(.13+.054*Math.sin(t*14+d*twist))+twist*t*d*.26+(s.sword?.11*edge*(1-t):0)
      const p=at.clone().addScaledVector(cross,d*width*profile*.5*(1-tear))
        .addScaledVector(norm,curl*width*profile).addScaledVector(axis,(large?.2:.052)*edge*width*profile)
      const normal=norm.clone().addScaledVector(cross,-d*.54-t*twist).normalize()
      const ink=s.sword?shade+.13*t-.084+.052*edge+.043*Math.sin(t*5+twist):shade
      const cover=s.sword?clamp(normal.y*1.14)*(1-.16*edge-.54*t**4):clamp(.17+normal.y*.74)
      const id=out.point(p,normal,(d+1)*.5,t,large?4:3,ink,weightAt(s,t)+.12*edge*give*t,cover,rgb,rigAt(s,t))
      if(i&&t)out.stitch(id,count)
    }
  }
}
