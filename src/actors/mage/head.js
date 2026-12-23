import * as T from 'three'
import {capGeometry,faceGeometry,faceMaterial,fringeGeometry} from './face.js'
import {sheet} from './cloth.js'
import {strands} from './robe.js'

const TAU=Math.PI*2,{smoothstep,lerp,clamp}=T.MathUtils
// The mask shrinks from the head of the practice figure to a person's.
export const FACE=.64
function hoodSheet({peak=.10,deep=.27,loose=1}){
  const columns=36,rows=16,grid=sheet(columns,rows,{closed:true,flip:true})
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const v=j/rows,a=i/columns*TAU,s=Math.sin(a),c=Math.cos(a),top=Math.max(0,c),low=Math.max(0,-c)
    const round=Math.sqrt(Math.max(0,1-v**2.3)),ripple=1+.028*Math.sin(a*7+v*5)*smoothstep(v,.05,.5)*loose
    const wx=.158*round*ripple*(1-.10*low),wy=(.176+.030*top**6)*round*ripple
    let x=s*wx,y=.004+c*wy+peak*v*v*(.4+.6*top)-low*(.055+.10*v*(1-v)*4),z=.112-deep*v+.018*top-.055*low*(1-v)
    // Its border rolls outwards.
    const roll=Math.exp(-v*16)
    x*=1+.05*roll
    y+=.007*roll*c
    grid.set(i,j,x,y,z,clamp(.75+.5*Math.sin(a*7+v*5),0,1),v*.40+.003,a*.16)
  }
  grid.finish()
  return grid.geo
}

// Hair and ears under a hood lie flat: what would stick through the cloth is pressed in.
function covered(geo,{peak=.10,deep=.27}={}){
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*FACE,y=p.getY(i)*FACE-.012,z=p.getZ(i)*FACE+.012,v=clamp((.112-z)/deep,0,.93)
    if(v<.12)continue
    const round=Math.sqrt(1-v**2.3),middle=.004+peak*v*v*.6,wide=.158*round*.86,high=.176*round*.84,over=Math.hypot(x/wide,(y-middle)/high)
    if(over>1)p.setXYZ(i,x/over/FACE,(middle+(y-middle)/over+.012)/FACE,(Math.max(z,.112-deep*.93)-.012)/FACE)
  }
  geo.computeVertexNormals()
  return geo
}

// Brim and cone are one sheet each. The tip hangs back and nods.
function hat(material,metal,gem,add){
  const brim=sheet(48,9,{closed:true}),cone=sheet(28,15,{closed:true,flip:true}),tip=new T.Vector3()
  for(let j=0;j<=9;j++)for(let i=0;i<=48;i++){
    const v=j/9,a=i/48*TAU,s=Math.sin(a),c=Math.cos(a),r=lerp(.128,.392+.025*Math.sin(a*3+1),v)
    const sag=-.050*v*v*(1-.9*c*c)-.030*v*v*c+.018*Math.sin(a*5+.6)*v*v
    brim.set(i,j,s*r,.082+sag,c*r-.012,clamp(.7+.4*Math.sin(a*5+.6),0,1),(1-v)*.262+.002,a*.38)
  }
  brim.finish()
  const crown=add(new T.Mesh(brim.geo,material))
  const top=add(new T.Mesh(cone.geo,material))
  function bend(time,air){
    const back=clamp(air.z*.02,-.05,.13)+.012*Math.sin(time*2.6),side=clamp(-air.x*.02,-.1,.1)
    for(let j=0;j<=15;j++)for(let i=0;i<=28;i++){
      const v=j/15,a=i/28*TAU,r=.132*(1-v)**.92*(1+.05*Math.sin(v*21+a*2)*(1-v))+.004,lean=v*v*(1.35-.35*v)
      tip.set(.055*lean+side*lean*2,.085+.40*v-.135*v**3-.02*Math.sin(v*9)*v,-.012-(.20+back)*lean)
      cone.set(i,j,tip.x+Math.sin(a)*r,tip.y+Math.cos(a)*r*.45*lean,tip.z+Math.cos(a)*r*(1-.35*lean),clamp(.65+.45*Math.sin(v*21+a*2),0,1),9,0)
    }
    cone.finish()
  }
  bend(0,tip.set(0,0,0).clone())
  const band=add(new T.Mesh(new T.TorusGeometry(.128,.011,8,40),metal))
  band.rotation.x=Math.PI/2
  band.position.set(0,.104,-.013)
  band.scale.z=1.7
  const stone=add(new T.Mesh(new T.OctahedronGeometry(.027),gem))
  stone.position.set(0,.112,.124)
  stone.scale.set(.8,1.3,.6)
  return {crown,top,update:bend}
}

// A crescent of gold behind the head with splinters that circle it.
function halo(metal,gem,add){
  const root=add(new T.Group()),n=44,path=[],width=[]
  for(let i=0;i<=n;i++){
    const f=i/n,a=lerp(-.36,Math.PI+.36,f)
    path.push([Math.cos(a)*.225,Math.sin(a)*.225])
    width.push(.0035+.022*Math.sin(Math.PI*f)**1.4)
  }
  const shape=new T.Shape()
  path.forEach(([x,y],i)=>{const k=1+width[i]/.225;i?shape.lineTo(x*k,y*k):shape.moveTo(x*k,y*k)})
  for(let i=n;i>=0;i--){const k=1-width[i]*.55/.225;shape.lineTo(path[i][0]*k,path[i][1]*k)}
  const moon=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:true,bevelSize:.003,bevelThickness:.004,bevelSegments:2}),metal)
  root.position.set(0,.055,-.205)
  root.rotation.x=-.16
  root.add(moon)
  const shard=new T.OctahedronGeometry(.016),shards=Array.from({length:7},(_,i)=>{
    const m=new T.Mesh(shard,i%3===1?gem:metal)
    m.scale.set(.55,i===3?2.9:2,.45)
    root.add(m)
    return m
  })
  return {update(time,mana){
    shards.forEach((m,i)=>{
      const a=Math.PI/2+(i-3)*.40+.03*Math.sin(time*1.3+i),r=.292+.010*Math.sin(time*1.9+i*1.7)+.03*mana
      m.position.set(Math.cos(a)*r,Math.sin(a)*r,0)
      m.rotation.z=a-Math.PI/2
    })
  }}
}

function neckGeometry(look){
  const geo=new T.CylinderGeometry(.043,.052,.15,16),tone=new T.Color(1,1,1).lerp(new T.Color(look.shade),.35),paint=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<paint.length;i+=3)tone.toArray(paint,i)
  geo.setAttribute('color',new T.BufferAttribute(paint,3))
  return geo
}

export function mageHead(look,{cloth,metal,gem,face,hair,cap}){
  const pivot=new T.Group(),add=object=>{pivot.add(object);return object}
  pivot.name='mage_head'
  const mask=add(new T.Group())
  mask.scale.setScalar(FACE)
  mask.position.set(0,-.012,.012)
  const mien=faceMaterial(look),skin=new T.Mesh(look.hat?faceGeometry():covered(faceGeometry(),look.hood),mien.material)
  skin.name='mage_face'
  mask.add(skin,new T.Mesh(look.hat?capGeometry():covered(capGeometry(),look.hood),cap),new T.Mesh(fringeGeometry(look.seed,look.part),hair))
  const neck=add(new T.Mesh(neckGeometry(look),face))
  neck.position.set(0,-.165,-.012)
  const moving=[]
  if(look.hat){
    const seat=new T.Group()
    seat.position.y=-.030
    seat.rotation.x=-.10
    add(seat)
    moving.push(hat(cloth,metal,gem,object=>{seat.add(object);return object}))
  }
  else add(new T.Mesh(hoodSheet(look.hood??{}),cloth))
  if(look.halo)moving.push(halo(metal,gem,add))
  let locks
  if(look.hair){
    const roll=n=>{const x=Math.sin(n*127.1+look.seed)*43758.5453;return x-Math.floor(x)}
    const roots=Array.from({length:look.hair.count},(_,i)=>{
      const f=i/(look.hair.count-1),a=lerp(-1,1,f)*look.hair.spread+Math.PI,front=look.hair.front&&i<look.hair.front
      // Locks in front start at the temples and frame the face.
      const b=front?(i%2?1:-1)*(.80+.17*Math.floor(i/2)):a,r=front?.134:.128
      // Under a hood the long hair comes out at the nape.
      if(!look.hat&&!front)return {at:new T.Vector3(Math.sin(b)*.088,-.100-.028*roll(i+3),-.028+Math.cos(b)*.050),out:new T.Vector3(Math.sin(b)*.8,-.55,Math.cos(b)*.8).normalize(),
        length:look.hair.length*(.78+.4*roll(i)),wide:look.hair.wide*(.7+.6*roll(i+9)),stiff:.30,clear:.17}
      return {at:new T.Vector3(Math.sin(b)*r,(front?.050-.012*Math.floor(i/2):.055-.10*roll(i+3)),Math.cos(b)*r*(front?.90:1)-.004),
        out:new T.Vector3(Math.sin(b)*(front?.35:.7),front?-.9:-.25,Math.cos(b)*(front?.35:.7)).normalize(),
        length:look.hair.length*(front?.62:1)*(.78+.4*roll(i)),wide:look.hair.wide*(.7+.6*roll(i+9)),stiff:front?.35:.18,clear:front?0:.17}
    })
    locks=strands(roots)
  }
  return {pivot,locks,update(ctx){
    mien.update(ctx.expression,ctx.time)
    for(const m of moving)m.update(ctx.time,m.crown?ctx.air[1]:ctx.mana)
  },hairMesh:locks?new T.Mesh(locks.geo,hair):null}
}
