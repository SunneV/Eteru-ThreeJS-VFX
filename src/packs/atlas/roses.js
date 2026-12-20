import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {brush} from './brush.js'
import {bouquet,themes} from './bouquet.js'
import {isPalette} from '../../core/color.js'

const {sin,cos,PI}=Math
const TAU=2*PI

const vertex=`
  attribute vec4 socket;
  attribute vec4 shape;
  attribute vec4 detail;
  uniform float phase, gravity, force, morph;
  uniform vec2 breeze;
  uniform vec3 focus;
  varying vec2 paper;
  varying vec3 pos;
  varying float ignition;
  varying vec4 paint;
  const float PI=3.14159265;
  mat2 spin(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
  }

  // Build a cupped blade around the flower axis. The side lobes wrap
  // inward, while the central lip rolls back as the open front reaches it.
  vec3 petal(float x,float v,float rank,float seed){
    float open=smoothstep(shape.z+.075*(1.-rank),shape.z+.265,phase);
    open*=clamp(morph,0.,1.4)*shape.w;
    float scallop=.031*sin(6.*x+seed)+.016*cos(14.*x+seed*3.)+.008*sin(25.*x+seed);
    float side=x*x;
    float cut=v*(1.-.26*side*side-.083*side);
    float lip=pow(cut,5.);
    float spread=.069+1.19*rank;
    float roll=rank*open;
    float bud=(.042+.39*rank)*(.31+sin(2.49*cut));
    float cup=spread*(.065+.75*sin(1.44*cut)+.33*lip+.076*sin(PI*cut));
    float r=mix(bud,cup,open)*(1.-.18*side+.044*x);
    float h=(1.03+.09*rank)*cut-roll*(.29*cut*cut+.29*lip+.134*sin(PI*cut));
    h+=.085*sin(seed+2.*x)*cut+scallop*cut*cut*(.31+rank);
    r+=scallop*lip*.66+roll*.06*lip*cos(x*8.);
    float a=detail.y+x*(1.46-.59*rank)*(.55+.51*sin(v*1.98))+.34*v;
    h+=.017*sin(phase*17.+seed+x)*v*v;
    vec3 local=vec3(cos(a)*r,h,sin(a)*r);
    local.yz=spin(shape.y)*local.yz;
    local.xz=spin(-shape.x)*local.xz;
    return socket.xyz+local*socket.w;
  }

  vec3 calyx(float x,float v){
    float r=.036+v*(.56+.21*shape.w);
    float a=detail.y+x*(1.-v)*.91;
    float h=-.071+.192*sin(PI*v)+.041*v-.033*x*x;
    vec3 local=vec3(cos(a)*r,h,sin(a)*r);
    local.yz=spin(shape.y)*local.yz;
    local.xz=spin(-shape.x)*local.xz;
    return socket.xyz+local*socket.w;
  }

  vec3 branch(float v){
    vec3 p=socket.xyz*vec3(v*v*(2.-v),v,v);
    p.x+=.1*sin(6.283*v);
    p.z+=.14*sin(PI*v);
    return p;
  }

  vec3 foliage(float x,float v,float seed){
    if(detail.x>1.5){
      float a=x*PI;
      float r=(.052-.029*v)*socket.w;
      return branch(v)+vec3(r*cos(a),0.,r*sin(a));
    }
    float emerge=smoothstep(shape.z,shape.z+.19,phase);
    float reach=shape.w*emerge;
    float width=pow(max(0.,sin(PI*v)),.72)*(.25+.011*sin(v*92.));
    float ridge=.22*sin(PI*v)-.13*v*v-.121*abs(x)*width*3.;
    float wave=.11*sin(13.*phase+seed)*v*v;
    vec3 leaf=vec3(v,ridge+wave+shape.y*v,width*x)*reach;
    leaf.xz=spin(shape.x)*leaf.xz;
    return branch(detail.z)+leaf;
  }

  vec3 drifting(float x,float v,float seed){
    float age=clamp((phase-shape.z)*2.65,0.,1.);
    float a=detail.y+age*1.93;
    float r=.73+1.57*age;
    float size=socket.w*sin(PI*age);
    vec3 p=size*vec3(x*sin(v*PI),v*2.-1.,.51*x*x+.67*v*v);
    p.xy=spin(11.*age+seed)*p.xy;
    p.yz=spin(5.*age+seed)*p.yz;
    p+=vec3(r*cos(a),2.48+.85*age-3.68*age*age,r*sin(a));
    p.xz+=breeze*.18*age;
    return p;
  }

  // Match the Atlas force response and floor cushioning, with a supple
  // anchored base. Shed petals inherit the full acceleration.
  vec3 bendStem(vec3 p){
    float bend=detail.x>2.5&&detail.x<3.5?1.:clamp(p.y*.38,0.,1.);
    float response=1.-exp(-4.*phase);
    vec2 tremor=vec2(sin(phase*11.+p.y),cos(phase*7.+p.x));
    p.xz+=bend*bend*(.074*breeze*response+.06*tremor);
    vec3 offset=p-focus;
    p+=force*.43*response*offset*bend/(1.+.5*dot(offset,offset));
    float freeFall=gravity*1.65*phase*phase*bend;
    float fall=freeFall>0.?p.y*freeFall/(freeFall+.22+max(0.,p.y)):freeFall;
    p.y=max(.008,p.y-fall);
    return p;
  }

  void main(){
    float x=uv.x*2.-1.,v=uv.y,seed=detail.w;
    vec3 p;
    if(detail.x>3.5)p=calyx(x,v);
    else if(detail.x>2.5)p=drifting(x,v,seed);
    else if(detail.x>.5)p=foliage(x,v,seed);
    else p=petal(x,v,detail.z,seed);
    ignition=.145*p.y+.085*length(p.xz);
    p=bendStem(p);
    paper=vec2(x,v);
    paint=detail;
    pos=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`

const fragment=`
  uniform float phase;
  uniform vec3 dye,shadow,highlight,leafBase,leafBody,leafRim,ember;
  varying vec2 paper;
  varying vec3 pos;
  varying float ignition;
  varying vec4 paint;
  void main(){
    float x=paper.x,t=paper.y;
    vec2 grain=paper*vec2(4.,6.)+paint.w;
    float pool=fbm(grain)-.5;
    float fleck=noise(15.*grain);
    float salt=hash(floor(grain*77.));
    vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
    float light=dot(N,normalize(vec3(-.57,.82,.39)));
    float pigment=pool*.58+.083*(fleck-.5)+.043*(salt-.5);
    float border=min(1.-t,.63*(1.-abs(x)));
    float aa=clamp(fwidth(border),.002,.034);
    float trim=1.-smoothstep(.001,.01+aa,border+.018*(fleck-.5));
    float rise=abs(paint.x-2.)<.5 ? .064 : .37;
    float open=phase*5.8-ignition-rise*t+.41*pigment;
    float end=(1.-phase)*7.-.7*ignition-.14*(1.-t)+.67*pigment;
    if(min(open,end)<0.)discard;

    vec3 color;
    if(paint.x<.5||abs(paint.x-3.)<.5){
      float form=.082+.65*t*t*t+.19*light-.1*x*x+.13*sin(5.*x+paint.w);
      float wash=form+pigment+.085*smoothstep(-.06,.08,pool);
      color=mix(shadow*.25,dye,smoothstep(.07,.96,wash));
      color+=highlight*.19*smoothstep(.8,1.18,wash);
      float bloom=smoothstep(.1,.18,pool)*(1.-smoothstep(.18,.22,pool));
      color*=1.-.23*bloom;
      float stroke=abs(t-.91+.067*sin(4.*x+paint.w)+.06*pigment);
      float chalk=(1.-smoothstep(.003,.019,stroke))*smoothstep(.54,.85,fleck);
      float gleam=trim*clamp(.44+.44*light+pigment*1.9,.075,1.);
      color=mix(color,highlight,min(1.,gleam+.34*chalk));
    }else{
      float center=1.-smoothstep(.004,.033,abs(x));
      float rib=abs(fract(7.*t-1.6*abs(x)+.19*pool)-.5);
      float veins=.28*center+.15*(1.-smoothstep(.012,.062,rib));
      float depth=.19+.13*t+.19*light+pigment*1.87-.13*x;
      color=mix(leafBase,leafBody,clamp(depth,.0,1.));
      if(paint.x<1.5)color+=leafRim*(veins*(1.-t)+.19*trim);
    }
    float burn=1.-smoothstep(0.,.095,min(open,end));
    gl_FragColor=vec4(mix(color,ember,burn),1.);
  }
`

// One parametric patch, instanced for petals, stems, leaves and shed petals.
// The geometry buffers stay immutable when the clock or wind changes.
function garden(f,low,{flowers,shed}){
  const grid=new T.PlaneGeometry(1,1,low?15:32,low?10:21)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(grid.index)
  geometry.setAttribute('position',grid.attributes.position)
  geometry.setAttribute('uv',grid.attributes.uv)
  const sockets=[],shapes=[],details=[]
  function sprout(flower,part,angle,rank,yaw,tilt,time,gain){
    sockets.push(flower[0],flower[1],flower[2],flower[3])
    shapes.push(yaw,tilt,time,gain)
    details.push(part,angle,rank,TAU*f.rand(details.length))
  }
  for(const [index,flower] of flowers.entries()){
    const [,,,,yaw,tilt,onset,n,leaves,openness,spin]=flower
    sprout(flower,2,0,0,0,0,0,0)
    for(let i=0;i<7;i++)sprout(flower,4,TAU*i/7,0,yaw,tilt,onset,openness)
    for(let i=0;i<n;i++){
      const rank=(i+.52)/n
      const angle=spin+i*2.4+.22*f.rand(i+101)
      sprout(flower,0,angle,rank,yaw,tilt,onset,openness)
    }
    for(let i=0;i<leaves;i++){
      const age=i/leaves,angle=spin+2.4*i+index*2
      const reach=(index===0?1.44:.78)*(.76+.41*f.rand(i+50))
      sprout(flower,1,0,.15+.55*age,angle,.082+.23*f.rand(i),.04*age,reach)
    }
  }
  for(let i=0;i<shed;i++){
    const scale=.037+.099*f.rand(i+91)
    sprout([0,0,0,scale],3,i*2.4,0,0,0,.19+.61*f.rand(i+157),0)
  }
  geometry.instanceCount=sockets.length/4
  for(const [key,data] of Object.entries({socket:sockets,shape:shapes,detail:details})){
    geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4))
  }
  return geometry
}

function atmospherics(f,t,ice){
  const fire=Math.exp(-((t-.155)**2)*73)+.77*Math.exp(-((t-.936)**2)*224)
  for(let i=0;i<17;i++){
    const angle=i*2.4+t*2,d=.51+f.rand(i+23)*.81
    const y=.32+.91*f.rand(i+76),h=.39+.66*f.rand(i)+fire*.54
    const x=d*cos(angle),z=d*sin(angle)
    if(ice){
      const curl=angle+sin(11*t+angle)*.46,reach=.45+.55*fire
      f.fog(x,.17,z,.77,.24,.68,0,.24+.4*fire,1)
      f.fog(x,y,z,.32,h*1.24,.32,i%3?1:0,.14+.71*fire,2,.32*sin(curl),0,-.28*cos(curl))
      const shard=reach*(.32+.54*f.rand(i+14)),dx=cos(angle),dz=sin(angle)
      const spread=1.36+.45*f.rand(i+33)
      f.gem(dx*spread,.43*shard,dz*spread,.066,shard,.086,i%2?1:2,.8*reach,.52*dz,0,-.52*dx)
      const tip=spread+.45*shard
      f.fog(dx*tip,shard*1.28,dz*tip,.125,.38,.125,2,.63*reach,2,.35*dz,0,-.35*dx)
    }else f.fog(x,y,z,.48,h,.42,1,.08+.56*fire,2,.19*sin(angle),0,-.17*cos(angle))
  }
  const n=f.count(154)
  for(let i=0;i<n;i++){
    const age=(f.rand(i)+t*.91)%1,alpha=sin(PI*age)**2
    const angle=TAU*f.rand(i+211)+age*1.83
    const d=1.28+1.23*f.rand(i+421)
    const x=cos(angle)*d,y=.04+age*3.93,z=sin(angle)*d
    const w=.007+.015*f.rand(i+521),color=i%3?2:0
    if(ice)f.gem(x,y,z,w*1.15,w*(2.4+3*f.rand(i+48)),w,color,alpha,age*4,i,angle)
    else f.gem(x,y,z,w,w,w,color,alpha,0,0,0,'orb')
    if(i<65)f.fog(x,y,z,w*5,w*5,w*5,color,.63*alpha)
    if(ice&&i%13===0){
      const size=w*(3.5+2*sin(17*t+i))
      for(let j=0;j<3;j++){
        const a=j*PI/3+age*2,dx=cos(a)*size,dy=sin(a)*size
        f.line(x-dx,y-dy,z,x+dx,y+dy,z,.006,2,alpha)
      }
    }else if(i%11===0){
      const size=w*(3+1.2*sin(23*t+i))
      f.line(x-size,y,z,x+size,y,z,.009,2,alpha)
      f.line(x,y-size,z,x,y+size,z,.009,3,alpha)
    }
  }
}

function ribbons(f,t){
  for(let j=0;j<3;j++){
    const age=(j/3+t*1.13)%1
    let x,y,z
    for(let i=0;i<=78;i++){
      const u=i/78,a=age*6.6+u*3.84+j*3
      const radius=1.72+.35*sin(PI*age)
      const X=radius*cos(a),Y=.13+age*2.83+.43*(u-.5)+.28*sin(a+.5),Z=radius*sin(a)
      const fade=sin(u*PI)*sin(age*PI)
      if(i)f.line(x,y,z,X,Y,Z,.003+.011*fade,2,.88*fade)
      x=X;y=Y;z=Z
    }
    f.fog(x,y,z,.14,.14,.14,2,sin(age*PI))
  }
}

export function createRoses(group,r){
  const fallback=themes.carmine
  const leaves=isPalette(r.leafPalette)?r.leafPalette:fallback.leafPalette
  const aura=isPalette(r.auraPalette)?r.auraPalette:fallback.auraPalette
  const ice=r.roseIce===true
  const f=brush(group,{...r,colors:aura,flameCore:aura[2]},ice?'line crystal':'line orb')
  const dye=new T.Color(r.colors[1])
  if(r.colors[1]===fallback.colors[1])dye.multiply(new T.Color(.91,.42,.55))
  const highlight=new T.Color(r.colors[2]).lerp(new T.Color(1,1,1),.31)
  const uniforms={
    phase:{value:0},breeze:{value:new T.Vector2()},
    dye:{value:dye},shadow:{value:new T.Color(r.colors[0])},highlight:{value:highlight},
    leafBase:{value:new T.Color(leaves[0])},leafBody:{value:new T.Color(leaves[1])},
    leafRim:{value:new T.Color(leaves[2])},ember:{value:new T.Color(aura[2]).multiplyScalar(1.45)},
    gravity:{value:r.atlasGravity??0},force:{value:r.atlasForce??0},morph:{value:r.atlasMorph??1},
    focus:{value:new T.Vector3(r.atlasX??0,r.atlasY??1.5,r.atlasZ??0)}
  }
  const material=fxMaterial({vertex,fragment,uniforms,side:T.DoubleSide,
    fragmentChunks:['hash21_a','noise2d','fbm3']})
  const bloom=new T.Mesh(garden(f,r.quality==='eco'||r.lod>=2,bouquet(r.seed)),material)
  bloom.name='Watercolour whorls'
  bloom.frustumCulled=false
  group.add(bloom)
  return (t,wx=0,wz=0)=>{
    bloom.visible=t>0&&t<1
    uniforms.phase.value=t
    uniforms.breeze.value.set(wx,wz).clampLength(0,4)
    f.begin(t,wx,wz)
    if(bloom.visible){
      atmospherics(f,t,ice)
      ribbons(f,t)
    }
    f.end()
  }
}
