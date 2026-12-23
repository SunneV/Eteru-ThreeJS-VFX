import * as T from 'three'
import {attachFace,eyeMaterials,headRadius} from '../dummyFace.js'
import {sheet} from './cloth.js'
import {strands} from './robe.js'

const TAU=Math.PI*2,{smoothstep,lerp,clamp}=T.MathUtils
// The face of the practice head keeps its eyes, its brows and its tears. It
// gets cheeks, a nose and a chin and shrinks to the size of a person's.
export const FACE=.64
function faceGeometry(look){
  const geo=new T.SphereGeometry(headRadius,46,34),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const down=smoothstep(-y,.035,headRadius),front=smoothstep(z,-.05,.2)
    x*=1-.40*down*down-.05*down
    z*=1-.16*down*(1-front)
    y-=.040*down*down
    z+=front*(.034*Math.exp(-((x/.020)**2)-((y+.070)/.030)**2)+.012*Math.exp(-((x/.013)**2)-((y+.03)/.045)**2))
    z+=front*(.009*Math.exp(-((x/.040)**2)-((y+.128)/.016)**2)+.014*Math.exp(-((x/.040)**2)-((y+.195)/.028)**2)-.006*Math.exp(-((x/.05)**2)-((y+.112)/.007)**2))
    // The eyes lie on the old sphere, the skin steps back around them.
    const eye=Math.exp(-(((Math.abs(x)-.078)/.052)**2)-((y+.022)/.034)**2)
    const s=1-.018*eye*front
    p.setXYZ(i,x*s,y*s,z*s)
  }
  geo.computeVertexNormals()
  // Paint: shade round the eyes, brows, a warm cheek and lips.
  const paint=new Float32Array(p.count*3),skin=new T.Color(1,1,1),tone=new T.Color(look.shade),lip=new T.Color(look.lip),blush=new T.Color(look.blush),c=new T.Color()
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i),front=smoothstep(z,.02,.14)
    const shade=Math.exp(-(((x-.080)/.056)**2)-((y+.008)/.036)**2),brow=Math.exp(-(((x-.082)/.044)**2)-((y-.050-.10*(x-.08))/.0085)**2)
    const mouth=Math.exp(-((x/.036)**2)-((y+.128)/.0105)**2),cheek=Math.exp(-(((x-.098)/.036)**2)-((y+.085)/.030)**2),side=smoothstep(x,.09,.2)
    c.copy(skin).lerp(tone,Math.min(.92,.80*shade+.9*brow+.35*side*side)*front+.25*(1-front)).lerp(blush,.40*cheek*front).lerp(lip,.95*Math.min(1,mouth*1.2)*front)
    c.toArray(paint,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(paint,3))
  return geo
}

// The hair that lies on the head, with a parting and combed grooves.
function capGeometry(){
  const geo=new T.SphereGeometry(headRadius*1.055,48,26,0,TAU,0,2.05),p=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),comb=1+.012*Math.sin(a*31+Math.sin(y*18)*1.5)
    // It ends above the brow and falls beside the face.
    const front=Math.max(0,Math.cos(a))**.8,line=.085-.02*Math.cos(a*2)-.055*Math.exp(-(((Math.abs(a)-.62)/.25)**2)),lift=smoothstep(line-y,0,.05)*front
    p.setXYZ(i,x*comb*(1-.16*lift),Math.max(y,line*front+y*(1-front)),z*comb*(1-.22*lift))
    uv.setXY(i,a/TAU+.5,.10+.16*(1-y/headRadius))
  }
  geo.computeVertexNormals()
  return geo
}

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

export function mageHead(frame,look,{cloth,metal,gem,face,hair},expressions){
  const pivot=new T.Group(),add=object=>{pivot.add(object);return object}
  pivot.name='mage_head'
  const mask=add(new T.Group())
  mask.scale.setScalar(FACE)
  mask.position.set(0,-.012,.012)
  const skin=new T.Mesh(faceGeometry(look),face)
  skin.name='mage_face'
  mask.add(skin)
  const lids=eyeMaterials({eye:look.eye,eyeHot:look.eyeHot},false,1)
  const expression=attachFace({headPivot:mask,eye:frame.eye},expressions,lids)
  if(hair)mask.add(new T.Mesh(capGeometry(),hair))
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
      return {at:new T.Vector3(Math.sin(b)*r,(front?.050-.012*Math.floor(i/2):.055-.10*roll(i+3)),Math.cos(b)*r*(front?.90:1)-.004),
        out:new T.Vector3(Math.sin(b)*(front?.35:.7),front?-.9:-.25,Math.cos(b)*(front?.35:.7)).normalize(),
        length:look.hair.length*(front?.62:1)*(.78+.4*roll(i)),wide:look.hair.wide*(.7+.6*roll(i+9)),stiff:front?.35:.18,clear:front?0:.17}
    })
    locks=strands(roots)
  }
  return {pivot,locks,update(ctx){
    expression(ctx.expression)
    for(const m of moving)m.update(ctx.time,m.crown?ctx.air[1]:ctx.mana)
  },hairMesh:locks?new T.Mesh(locks.geo,hair):null}
}
