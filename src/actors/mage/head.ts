import * as T from 'three'
import {fused} from '../../core/solid.js'
import {headRadius} from '../dummyFace.js'
import {sheet} from './cloth.js'

const TAU=Math.PI*2,{smoothstep,lerp,clamp}=T.MathUtils
// A hood drawn over the ball of the head. Behind it runs out into a tail that
// hangs down and nods. tail: its length in metres.
function hood(material,ink,add,{tail=.2,rise=.05,loose=1}){
  const columns=44,rows=24,grid=sheet(columns,rows,{closed:true,flip:true}),shell=headRadius+.022
  const turn=2.32,bend=.55,wide=Math.sin(turn)*shell,deep=Math.cos(turn)*shell,thin=Math.max(1,tail/wide*.95)
  function update(time,air){
    const back=clamp(air.z*.022,-.06,.16)+.014*Math.sin(time*2.3),side=clamp(-air.x*.030,-.14,.14)+.010*Math.sin(time*1.7+1),fall=clamp(.55-.05*air.y,.1,.9)*tail
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const v=j/rows,a=i/columns*TAU,s=Math.sin(a),c=Math.cos(a),top=Math.max(0,c),low=Math.max(0,-c),w=clamp((v-bend)/(1-bend),0,1)
      // Round the head from the border at the face, then along the tail.
      const q=lerp(1.16-.20*top*top+.10*low,turn,Math.min(1,v/bend)),roll=Math.exp(-v*14),fold=Math.sin(a*7+v*5),lift=rise*top*smoothstep(v,0,bend)*(1-w)
      const r=shell+.016*roll+.011*fold*smoothstep(v,.05,.4)*loose*(1-w)+.028*low*smoothstep(v,0,.45)*(1-w),ring=w?(r-shell+wide)*(1-w)**thin+.004:Math.sin(q)*r
      grid.set(i,j,s*ring+side*w*w,c*ring+lift+rise*w-fall*w*w-.045*low*(1-v)*(1-w),(w?deep-(tail+back)*w:Math.cos(q)*r)-.02*low*(1-w),clamp(.75+.5*fold*(1-w),0,1),v*.52+.003,a*.22)
    }
    grid.finish()
  }
  update(0,new T.Vector3())
  add(new T.Mesh(grid.geo,material))
  add(new T.Mesh(grid.geo,ink))
  return {update}
}

// Brim and cone are one sheet each. The tip hangs back and nods.
function hat(material,metal,gem,ink,add){
  const brim=sheet(56,9,{closed:true}),cone=sheet(32,18,{closed:true,flip:true}),tip=new T.Vector3()
  for(let j=0;j<=9;j++)for(let i=0;i<=56;i++){
    const v=j/9,a=i/56*TAU,s=Math.sin(a),c=Math.cos(a),r=lerp(.186,.490+.026*Math.sin(a*3+1),v)
    const sag=-.062*v*v*(1-.9*c*c)-.030*v*v*c+.022*Math.sin(a*5+.6)*v*v
    brim.set(i,j,s*r,sag,c*r,clamp(.7+.4*Math.sin(a*5+.6),0,1),(1-v)*.304+.002,a*.46)
  }
  brim.finish()
  function update(time,air){
    const back=clamp(air.z*.026,-.07,.18)+.016*Math.sin(time*2.6),side=clamp(-air.x*.026,-.14,.14)
    for(let j=0;j<=18;j++)for(let i=0;i<=32;i++){
      const v=j/18,a=i/32*TAU,r=.200*(1-v)**.86*(1+.05*Math.sin(v*21+a*2)*(1-v))+.005,lean=v*v*(1.35-.35*v)
      tip.set(.09*lean+side*lean*2,.58*v-.22*v**3-.03*Math.sin(v*9)*v,-(.30+back)*lean)
      cone.set(i,j,tip.x+Math.sin(a)*r,tip.y+Math.cos(a)*r*.45*lean,tip.z+Math.cos(a)*r*(1-.35*lean),clamp(.65+.45*Math.sin(v*21+a*2),0,1),9,0)
    }
    cone.finish()
  }
  update(0,new T.Vector3())
  const band=new T.TorusGeometry(.200,.0135,10,56).rotateX(Math.PI/2).scale(1,1.7,1).translate(0,.032,0)
  const stone=new T.OctahedronGeometry(.040).scale(.8,1.3,.6).translate(0,.042,.196)
  for(const [geo,mat] of [[brim.geo,material],[cone.geo,material],[brim.geo,ink],[cone.geo,ink],[band,metal],[stone,gem]])add(new T.Mesh(geo,mat))
  return {update}
}

// A crescent of gold behind the head with splinters that circle it.
function halo(metal,gem,add){
  const root=add(new T.Group()),n=44,path=[],width=[],big=.335
  for(let i=0;i<=n;i++){
    const f=i/n,a=lerp(-.36,Math.PI+.36,f)
    path.push([Math.cos(a)*big,Math.sin(a)*big])
    width.push(.005+.034*Math.sin(Math.PI*f)**1.4)
  }
  const shape=new T.Shape()
  path.forEach(([x,y],i)=>{const k=1+width[i]/big;i?shape.lineTo(x*k,y*k):shape.moveTo(x*k,y*k)})
  for(let i=n;i>=0;i--){const k=1-width[i]*.55/big;shape.lineTo(path[i][0]*k,path[i][1]*k)}
  root.position.set(0,.050,-.255)
  root.rotation.x=-.16
  root.add(new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.006,bevelSegments:2}),metal))
  const shard=new T.OctahedronGeometry(.023),shards=Array.from({length:7},(_,i)=>{
    const m=new T.Mesh(shard,i%3===1?gem:metal)
    m.scale.set(.55,i===3?2.9:2,.45)
    root.add(m)
    return m
  })
  return {update(time,air,mana){
    shards.forEach((m,i)=>{
      const a=Math.PI/2+(i-3)*.40+.03*Math.sin(time*1.3+i),r=big*1.30+.014*Math.sin(time*1.9+i*1.7)+.045*mana
      m.position.set(Math.cos(a)*r,Math.sin(a)*r,0)
      m.rotation.z=a-Math.PI/2
    })
  }}
}

// A thin circlet with one stone over the forehead.
function circlet(metal,gem,add){
  const span=2.5,ring=new T.TorusGeometry(headRadius+.004,.0065,8,48,span).rotateZ((Math.PI-span)/2).rotateX(Math.PI/2-.30).translate(0,.062,-.010),setting=new T.TorusGeometry(.024,.006,8,20).rotateX(-.36).translate(0,.132,.186)
  add(new T.Mesh(fused([ring,setting]),metal))
  add(new T.Mesh(new T.OctahedronGeometry(.021,1).scale(1,1.25,.6).rotateX(-.36).translate(0,.132,.188),gem))
}

export function mageHead(look,{cloth,metal,gem,ink}){
  const pivot=new T.Group(),moving=[],add=object=>{pivot.add(object);return object}
  pivot.name='mage_head'
  if(look.hat){
    const seat=add(new T.Group())
    seat.position.set(0,.100,-.012)
    seat.rotation.x=-.13
    moving.push(hat(cloth,metal,gem,ink,object=>{seat.add(object);return object}))
  }
  else moving.push(hood(cloth,ink,add,look.hood))
  if(look.halo)moving.push(halo(metal,gem,add))
  if(look.circlet)circlet(metal,gem,add)
  return {pivot,update(time,air,mana){for(const part of moving)part.update(time,air,mana)}}
}
