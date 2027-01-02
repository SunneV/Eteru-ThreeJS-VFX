import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

const {sin,cos,PI}=Math

// A cut crystal with a wide, shallow crown and two beveled girdles.
// Keep the batch's dynamic pigment attribute intact.
function cutPrism(mesh){
  const vertices=[]
  function rim(side,r,z){
    const a=PI*(side/3+.5)
    return [r*cos(a),r*sin(a),z]
  }
  const bevels=[[.59,-.84],[.93,-.33],[1,-.18],[1,.18],[.91,.37],[.76,.86],[.71,.9]]
  for(let i=0;i<6;i++){
    for(let j=1;j<bevels.length;j++){
      const lo=bevels[j-1],hi=bevels[j]
      const a=rim(i,...lo as [number,number]),b=rim(i+1,...lo as [number,number]),c=rim(i+1,...hi as [number,number]),d=rim(i,...hi as [number,number])
      vertices.push(...a,...b,...c,...c,...d,...a)
    }
    vertices.push(...rim(i,.71,.9),...rim(i+1,.71,.9),0,0,1.08)
    vertices.push(...rim(i+1,.59,-.84),...rim(i,.59,-.84),0,0,-1.04)
  }
  surface(mesh,vertices)
}

function surface(mesh,vertices){
  const geo=mesh.geometry
  geo.setIndex(null)
  geo.deleteAttribute('normal')
  geo.deleteAttribute('uv')
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
}

// Curved, ridged blades. Vary their initial direction within each tuft
// so the instanced sway reads as wind rather than a rigid rotation.
function grasses(mesh){
  const vertices=[]
  function edge(a,k,side){
    const height=1.3+.67*sin(a*8)
    const lateral=side*.51*(1-k)
    const bend=.26+1.33*k*k
    return [bend*cos(a)-lateral*sin(a),k*height-1-.11*lateral*lateral,
      bend*sin(a)+lateral*cos(a)]
  }
  for(let i=0;i<8;i++){
    const a=2.4*i
    for(let j=0;j<4;j++){
      const lo=j/4,hi=(j+1)/4
      const u=edge(a,lo,-1),v=edge(a,lo,1),x=edge(a,hi,-1),y=edge(a,hi,1)
      vertices.push(...u,...v,...x,...v,...y,...x)
    }
  }
  surface(mesh,vertices)
  mesh.material.side=T.DoubleSide
  mesh.material.forceSinglePass=true
}

function iceShard(mesh){
  const vertices=[]
  for(let i=0;i<6;i++){
    const a=i*PI/3,b=(i+1)*PI/3
    const U=[cos(a),-.66,sin(a)],V=[cos(b),-.66,sin(b)]
    const X=[.77*cos(a),.52+.16*cos(a),.77*sin(a)]
    const Y=[.77*cos(b),.52+.16*cos(b),.77*sin(b)]
    vertices.push(...U,...X,...V,...X,...Y,...V,
      ...X,.13,1,-.28,...Y,...U,...V,0,-1,0)
  }
  surface(mesh,vertices)
}

const vertex=`
  varying vec2 floorUV;
  uniform float t;
  uniform vec3 field;
  uniform float power,morph,gravity,eddy;
  uniform vec2 breeze;
  void main(){
    vec3 p=position;
    floorUV=p.xz;
    p.y=.07+.018*p.y;
    float angle=morph*(.51+.27*t)*p.y/(1.+.17*p.y);
    float c=cos(angle),s=sin(angle);
    p.xz=(1.-.23*morph)*mat2(c,-s,s,c)*p.xz;
    p.y*=1.+.38*morph;
    vec3 d=p-field;
    float response=1.-exp(-4.*t);
    p+=d*power*.43*response/(1.+.5*dot(d,d));
    float fall=gravity*1.65*t*t;
    p.y-=fall>0.?p.y*fall/(fall+.22+max(0.,p.y)):fall;
    float wind=.62+.16*p.y+eddy*sin(p.y*1.35-t*7.);
    p.xz+=breeze*.044*.24*response*wind;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragment=`
  varying vec2 floorUV;
  uniform float t;
  uniform vec3 hot,edgeColor;
  void main(){
    vec2 p=floorUV;
    float progress=min(1.,t/.94);
    #ifdef LANE
      float border=min(2.32-abs(p.x),1.-abs(p.y));
      float dist=p.x+2.32;
      float radius=4.64;
    #else
      #ifdef FAN
        p.y-=1.52;
        float radius=3.54;
        float border=min(radius-length(p),-p.y*sin(.76)-abs(p.x)*cos(.76));
      #else
        float radius=2.1;
        float border=radius-length(p);
      #endif
      float dist=length(p);
    #endif
    float front=dist-radius*progress;
    float wave=1.-smoothstep(-.018,.02,front);
    float line=exp(-19.*abs(front));
    float glow=exp(-13.*abs(border));
    float grain=fbm(3.9*p+vec2(.23,-.52)*t);
    float flicker=sin(10.*dist-13.*t+2.*grain);
    float pulse=smoothstep(.86,.95,t);
    float density=.17+.37*wave+.08*grain+.06*wave*flicker+.35*glow+.23*line;
    vec3 dye=hot*(.68+.46*grain+.12*flicker+.36*wave);
    dye=mix(dye,edgeColor,.62*line+glow*(.21+.53*pulse));
    float alpha=smoothstep(-.009,.006,border)*density;
    gl_FragColor=vec4(dye,alpha*smoothstep(0.,.06,t)*(1.-smoothstep(.94,1.,t)));
  }
`

export function installFields(group,r,study){
  if(study.paint==='meadow')grasses(group.getObjectByName('cone'))
  if(study.paint==='glacier'||study.paint==='march')iceShard(group.getObjectByName('crystal'))
  if(study.paint==='rampart'||study.paint==='parry'){
    cutPrism(group.getObjectByName('crystal'))
  }
  if(study.type!=='ground-mark')return null
  const uniforms={
    t:{value:0},hot:{value:new T.Color(r.colors[1])},edgeColor:{value:new T.Color(r.colors[2])},
    field:{value:new T.Vector3(r.atlasX??0,r.atlasY??1.5,r.atlasZ??0)},power:{value:r.atlasForce??0},
    morph:{value:(r.atlasMorph??1)-1},gravity:{value:r.atlasGravity??0},
    breeze:{value:new T.Vector2()},eddy:{value:(r.turbulence??1)*.11}
  }
  const defines=study.paint==='lane'?{LANE:1}:study.paint==='sector'?{FAN:1}:{}
  const material=fxMaterial({vertex,fragment,uniforms,defines,transparent:true,depthWrite:false,
    fragmentChunks:['hash21_a','noise2d','fbm3']})
  const base=new T.Mesh(new T.BoxGeometry(4.96,2,4.32,32,1,32),material)
  base.name='Warning footprint'
  base.renderOrder=1
  group.add(base)
  return (t,wx=0,wz=0)=>{
    base.visible=t>0&&t<1
    uniforms.t.value=t
    uniforms.breeze.value.set(wx,wz)
  }
}
