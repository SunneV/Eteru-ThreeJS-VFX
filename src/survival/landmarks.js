import * as T from 'three'
import {lcg} from '../core/rng.js'
import {createModel} from './enemies/batch.js'

const stone=0x465269,dark=0x26263b,edge=0x8892a4,bronze=0xad733c
const gold=new T.Color(2.6,.89,.16),water=new T.Color(.11,2.1,2.68),rose=new T.Color(1.22,.06,.37)

function block(m,x,y,z,width,height,depth){
  m.box(dark,x,y+height*.48,z,width,height*.96,depth)
  m.box(stone,x,y+height*.57,z,width*1.03,height*.72,depth*1.03)
  m.box(edge,x,y+height,z,width*1.08,height*.1,depth*1.08)
}
function votive(m,x,z,h,col=gold){
  m.part(new T.CylinderGeometry(.047,.06,h,6),0xf2daac,x,h/2,z)
  m.part(new T.OctahedronGeometry(.045),col,x,h+.078,z,1,1.96,1)
}
function gem(m,c,x,y,z,w,h=w){
  m.part(new T.OctahedronGeometry(1),c,x,y,z,w,h,w)
}

export function graves(){
  const m=createModel()
  for(let i=-1;i<=1;i++){
    const x=i*.99,z=i*i*.15,h=i===0?1.27:i===1?.79:.95
    block(m,x,.014,z,.76,.14,.53)
    m.box(stone,x,h*.53,z,.57,h*.75,.25)
    m.part(new T.CylinderGeometry(.284,.284,.25,12),stone,x,h*.887,z,1,1,1,Math.PI/2)
    for(const s of [-1,1]){
      m.box(dark,x,h*.65,z+s*.126,.45,h*.63,.017)
      if(s<0)gem(m,bronze,x,h*.76,z-.151,.045,.099)
      for(let j=0;j<3;j++)m.box(edge,x,h*(.42+j*.052),z+s*.139,.12+.03*j,.018,.02)
    }
    votive(m,x-.21,.47,.12+.047*(i+1))
  }
  return m.build()
}

export function crypt(){
  const m=createModel()
  block(m,0,.03,0,3.04,.23,1.26)
  block(m,0,.29,0,2.6,.82,1.06)
  for(const s of [-1,1]){
    for(const x of [-1.22,-.92,.92,1.22])m.box(bronze,x,.76,.56*s,.084,.78,.11)
    m.box(dark,0,.76,.56*s,1.62,.54,.07)
    for(let i=-2;i<=2;i++)gem(m,i===0?rose:bronze,i*.31,.76,.62*s,.082,i===0?.254:.132)
    votive(m,s*1.44,.63,.24,rose)
  }
  m.part(new T.CylinderGeometry(.84,1,.27,4),edge,0,1.24,0,2.13,1,1.02,0,Math.PI*.25)
  m.box(bronze,0,1.396,0,.92,.036,.92,Math.PI*.25)
  m.box(dark,0,1.414,0,.838,.029,.838,Math.PI*.25)
  for(const s of [-1,1])gem(m,rose,.91*s,1.385,0,.109,.035)
  return m.build()
}

export function shrine(){
  const m=createModel()
  for(let i=0;i<3;i++){
    const radius=1-.14*i
    m.part(new T.CylinderGeometry(radius*.95,radius,.16,8),[dark,stone,bronze][i],0,.09+i*.155,0)
  }
  m.part(new T.CylinderGeometry(.64,.62,.06,8),water,0,.49,0)
  for(let i=0;i<4;i++){
    const angle=Math.PI*.5*i+.785
    const x=.74*Math.sin(angle),z=.74*Math.cos(angle)
    m.part(new T.CylinderGeometry(.065,.19,1.13,4),dark,x,.98,z,1,1,1,0,angle)
    m.part(new T.CylinderGeometry(.15,.14,.086,4),bronze,x,1.52,z,1,1,1,0,angle)
    gem(m,gold,x,1.71,z,.07,.17)
    votive(m,x*1.28,z*1.28,.21)
  }
  gem(m,new T.Color(.018,.39,.68),0,1.65,0,.52,1.04)
  for(let i=-1;i<=1;i++){
    const ring=new T.TorusGeometry(.61,.022,5,28)
    m.part(ring,i?bronze:water,0,1.68,0,1,1.58,1,.43*i,.58+i*.87,.14)
  }
  gem(m,water,0,2.79,0,.095,.16)
  return m.build()
}

function bough(m,from,to,base,tip,c){
  const vector=new T.Vector3().subVectors(to,from)
  const center=from.clone().lerp(to,.5)
  const geometry=new T.CylinderGeometry(tip,base,vector.length(),6)
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize()))
  m.part(geometry,c,center.x,center.y,center.z)
}

export function ash(){
  const m=createModel(),rng=lcg(366)
  const bark=0x35293a,twig=0x4a3644
  const p=(x,y,z)=>new T.Vector3(x,y,z)
  const fork=p(-.14,1.28,.1),top=p(.05,2.19,-.12)
  bough(m,p(.05,0,0),fork,.43,.27,bark)
  bough(m,fork,top,.29,.145,bark)
  for(let i=0;i<8;i++){
    const a=2.4*i,x=Math.sin(a),z=Math.cos(a)
    bough(m,p(x*.93,-.02,z*.91),p(x*.18,.41,z*.17),.022,.16,bark)
    const start=i%2?fork:top,y=start.y+.36+rng()*.39
    const elbow=p(x*.72,y,z*.81),end=p(x*(1.55+rng()*.54),y+.24+rng()*.61,z*1.71)
    bough(m,start,elbow,.14,.087,bark)
    bough(m,elbow,end,.092,.02,twig)
    bough(m,elbow,p(elbow.x+.28*z,y+.79,elbow.z-.31*x),.063,.01,twig)
    if(i%3===0){
      const X=end.x*.83,Z=end.z*.83
      const Y=end.y*.83+y*.17
      m.box(bronze,X,Y-.26,Z,.016,.54,.016)
      gem(m,bronze,X,Y-.56,Z,.145,.16)
      gem(m,gold,X,Y-.74,Z,.108,.174)
    }
    for(let j=0;j<4;j++){
      const c=[0x752841,0xb03d39,0x522341,0x913b46][j]
      const scale=.19+.18*rng()
      m.part(new T.IcosahedronGeometry(scale,0),c,end.x+(rng()-.5)*.8,end.y+rng()*.24,end.z+(rng()-.5)*.76,1.32,.42,1,rng()*.5,a,.3)
    }
  }
  return m.build()
}

// Low detail clusters sit at the edge of obstacles, outside the central lanes.
export function verge(){
  const m=createModel(),rng=lcg(711)
  const colors=[0x1e3540,0x2d4d48,0x586d52,0x694148]
  for(let i=0;i<38;i++){
    const a=i*2.39,x=Math.sin(a),z=Math.cos(a),r=.62+rng()*.58
    const h=.12+rng()*.34
    m.part(new T.ConeGeometry(.053,h,3),colors[i%4],x*r,h*.31,z*r,1.1,1,.53,z*.75,0,-x*.75)
    if(i%4===0){
      m.part(new T.DodecahedronGeometry(.05+rng()*.16),dark,x*r*.88,.04,z*r*.88,1.42,.56,1,0,a,.25)
    }
    if(i%3===0)m.box(i%2?0xa64a33:0xd19239,x*(r+.24),.036,z*(r+.24),.14,.017,.065,a,.07)
  }
  return m.build()
}
