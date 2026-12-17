import {ejecta} from '../bastion/ejecta.js'
import {collarVertex,collarFragment,guardVertex,guardFragment} from './coils.js'
import * as T from 'three'
import {score,names} from './score.js'
export {siegeCatalog} from './catalog.js'

// The instance batches share the same immutable score. Only phase and
// wind are updated per frame, even when replaying a large chain reaction.
export function siege(group,r){
  const {nodes,paths,hits,cine}=score(r.variant)
  const detail=[1,.77,.53,.29][r.lod]??1
  const wallScars=Array.from({length:8},()=>new T.Vector4(0,0,0,0))
  const uniforms={wallScars:{value:wallScars},blastReach:{value:r.shockRadius??1},phase:{value:0},wind:{value:new T.Vector2()},elapsed:{value:0},duration:{value:r.duration},
    variety:{value:r.variant},seed:{value:(r.seed??r.id)%379},styleID:{value:['cinematic','natural','stylized','toon'].indexOf(r.style)},
    tint:{value:new T.Color(r.colors[1])},bright:{value:new T.Color(r.colors[2])},dark:{value:new T.Color(r.colors[0])}}
  function batch(name,geometry,rows,vs,fs,order,additive=true){
    if(!rows.length)return
    const geo=new T.InstancedBufferGeometry().copy(geometry)
    geometry.dispose()
    geo.instanceCount=rows.length
    for(let i=0;i<rows[0].length/4;i++){
      const data=new Float32Array(rows.length*4)
      rows.forEach((v,j)=>data.set(v.slice(i*4,i*4+4),j*4))
      geo.setAttribute('a'+i,new T.InstancedBufferAttribute(data,4))
    }
    const mat=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      vertexShader:shared+vertex+vs,fragmentShader:shared+fragment+fs})
    const mesh=new T.Mesh(geo,mat)
    mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
  }
  const plane=n=>new T.PlaneGeometry(2,2,n||1,1)
  const glyphs=[],spray=[],ribbons=[],facets=[],walls=[],collars=[]
  const kinds=['wall','cannon','lens','mine','well','gate']
  const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])
  const amount=Math.max(.16,Math.min(1.6,r.density??1))
  const particles=(o,size,id,at,dt,count,j)=>{
    for(let k=0;k<count;k++)spray.push([...o,size,id,at,dt,k,count,j,0,0,0,0,0,0])
  }
  nodes.forEach(({kind,o,r:size,tilt,mode},i)=>{
    const start=i*.009+.014
    const type=kinds.indexOf(kind)
    if(type===1&&o[0]>0&&Math.cos(tilt)>0)tilt=Math.PI-tilt
    const impacts=hits.filter(h=>dist(h.o,o)<(type===0?2.36:.73))
    const last=impacts.at(-1),first=impacts[0]
    const open=first?.at??cine.hit
    const end=mode&&last?last.at:cine.hit+.122
    const seal=[...o,size,type,tilt,start,end,i,mode,open,last?.at??.953,0,0,0,0]
    const launch=paths.find(path=>dist(path.a,o)<size*.98)?.from??open
    collars.push([...o,size,type,tilt,start,end,launch,mode,i,0,0,0,0,0])
    if(type===0){
      walls.push(seal)
      if(detail>.53)walls.push([...seal.slice(0,12),1,0,0,0])
      impacts.slice(0,8).forEach(({at,power,o:point},j)=>{
        const x=(point[0]-o[0])*Math.cos(tilt)-(point[2]-o[2])*Math.sin(tilt)
        wallScars[j].set(x/size,(point[1]-o[1])/size,at,power)
      })
    }else glyphs.push(seal)
    // Separate engraved hoops and spaced brass teeth give each aperture
    // parallax instead of treating a firing mechanism as a single decal.
    if(type!==3){
      const count=[20,12,8,0,7,12][type]
      for(let j=0;j<count;j++)facets.push([...o,size,type,tilt,start,end,j,count,mode,open,0,0,0,0])
      if(type===1||type===5)glyphs.push([...o,size*.79,type,tilt,start+.043,end,i,mode,open,last?.at??.953,-.41,1,0,0])
    }
    particles(o,size,0,start,end,Math.ceil(amount*(type===0?86:39)),i)
  })
  paths.forEach(({a,b,from,to,kind,arc,bank,curl,width},i)=>{
    const id=names.indexOf(kind)
    const n=(kind==='arc'?5:kind==='vortex'?4:kind==='lance'?3:4)+(detail>.72?2:0)
    for(let j=0;j<n;j++)ribbons.push([...a,from,...b,to,arc,bank,curl,width,id,i,j,n])
    // Embers shed from earlier points of the exact trajectory.
    const count=Math.ceil(54*amount*width*(.42+.58*detail))
    for(let j=0;j<count;j++)spray.push([...a,from,...b,to,arc,bank,curl,width,j,i,1,count])
    if(kind==='lance'||kind==='shard'||kind==='bolt'||kind==='shell'){
      const multi=kind==='lance'?6:kind==='shard'?4:1
      for(let j=0;j<multi;j++)facets.push([...a,from,...b,to,arc,bank,curl,width,id,i,j,multi])
    }
  })
  hits.forEach(({at,o,power},i)=>{
    const big=power>1
    glyphs.push([...o,power,6,0,at,at+.213,i,0,0,0,0,0,0,0])
    if(big||o[1]<.35)glyphs.push([o[0],.053,o[2],power,7,0,at,at+.32,i,0,0,0,0,0,0,0])
    if(big)glyphs.push([...o,power,8,0,cine.wave,cine.wave+.2,i,0,0,0,0,0,0,0])
    particles(o,power,1,at,1,Math.ceil(amount*(big?428:101)*(.48+.52*detail)),i)
    if(big)particles(o,power,2,at,1,Math.ceil(34*amount*(.4+.6*detail)),i)
  })
  const bursts=hits.map(({at,o,power})=>{
    const ground=o[1]<.37
    const through=nodes.find(node=>node.kind==='wall'&&dist(node.o,o)<2.36)
    const n=through?[Math.sin(through.tilt),0,Math.cos(through.tilt)]:ground?[0,1,0]:[0,0,1]
    return {at,point:o,n,power}
  })
  const shock=ejecta(group,r,bursts,uniforms)
  if(walls.length)batch('Layered siege glass',new T.PlaneGeometry(2,2,Math.ceil(detail*44),3),walls,guardVertex,guardFragment,3,false)
  batch('Aperture induction coils',new T.PlaneGeometry(1,1,Math.ceil(24+detail*62),Math.ceil(4+detail*8)),collars,collarVertex,collarFragment,2,false)
  batch('Etched firing apertures',plane(),glyphs,sealVertex,sealFragment,3,false)
  batch('Inlaid metal and crystalline warheads',new T.OctahedronGeometry(1,0),facets,metalVertex,metalFragment,4,false)
  batch('Guided plasma and braided wakes',plane(Math.ceil(24+59*detail)),ribbons,trailVertex,trailFragment,5)
  batch('Plasma droplets and impact fragments',plane(),spray,sparkVertex,sparkFragment,6)
  return (t,wx=0,wz=0)=>{
    uniforms.phase.value=Math.min(1,Math.max(0,t/r.duration))
    uniforms.elapsed.value=t
    uniforms.wind.value.set(wx*.023,wz*.027)
    shock(t,wx,wz)
  }
}
const shared=`
uniform float phase,elapsed,duration,variety,seed,styleID,blastReach;
uniform vec2 wind;
uniform vec3 tint,dark,bright;
varying vec2 tile;
varying vec4 data,extra;
const float TAU=6.28318530718;
float sat(float v){return clamp(v,0.,1.);}
float hash(float n){
  vec3 v=fract((n+.003*seed)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.zxy+31.7);
  return fract((v.x+v.y)*v.z);
}
mat2 rot(float v){return mat2(cos(v),sin(v),-sin(v),cos(v));}
float peak(float d,float s){return exp(-abs(d)*s);}
`
const vertex=`
attribute vec4 a0,a1,a2,a3;
vec3 flight(float u){
  vec3 p=mix(a0.xyz,a1.xyz,u);
  float e=4.*u*(1.-u),z=a2.z;
  float a=TAU*(u*z+.195*a3.y);
  p.yz+=(a2.xy+vec2(sin(a),cos(a))*abs(z)*.63+vec2(0.,wind.y*.48))*e;
  p.x+=wind.x*e*.49;
  return p;
}
vec3 rightOf(vec3 dir){
  return normalize(cross(dir,abs(dir.y)<.94?vec3(0.,1.,0.):vec3(1.,0.,0.)));
}
void place(vec3 pos){gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}
`
const fragment=`
float band(float x,float w){return 1.-smoothstep(w,w+max(.0001,fwidth(x)),abs(x));}
void outputLight(vec3 color,float strength){
  strength*=1.-smoothstep(.943,1.,phase);
  if(strength<.001)discard;
  if(styleID>2.5)color=floor(color*4.+.39)*.26;
  else if(styleID>1.5)color=pow(max(color,vec3(0.)),vec3(.86));
  else if(styleID>.5)color*=.84;
  gl_FragColor=vec4(color,sat(strength));
  #include <colorspace_fragment>
}
`
const sealVertex=`
void main(){
  float type=a1.x,tilt=a1.y,age=(phase-a1.z)*duration;
  float radius=a0.w;
  float fade=smoothstep(.0,.54,age)*(1.-smoothstep(a1.w-.021,a1.w+.163,phase));
  vec3 origin=a0.xyz;
  tile=position.xy*1.13;
  data=vec4(type,age,fade,a2.x);
  extra=vec4((phase-a2.z)*duration,(phase-a2.w)*duration,a2.y,a3.y);
  vec3 X=vec3(cos(tilt),0.,-sin(tilt)),Y=vec3(0.,1.,0.);
  if(type==1.){
    vec3 n=vec3(cos(tilt),sin(tilt),.31);
    n=normalize(n);
    X=rightOf(n);Y=normalize(cross(n,X));
    origin+=n*a3.x;
  }
  if(type==5.)origin+=cross(X,Y)*a3.x;
  if(type==3.||type==7.){X=vec3(1.,0.,0.);Y=vec3(0.,0.,1.);}
  if(type>=6.){
    float u=sat((phase-a1.z)/(a1.w-a1.z));
    data.z=step(0.,age)*(1.-smoothstep(.42,1.,u));
    data.w=u;
    if(type==6.||type==8.){
      float a=type==8.?1.21:.12;
      X=vec3(cos(a*.17),sin(a*.17),.01);Y=vec3(-sin(a*.17)*cos(a),cos(a),sin(a));
    }
    radius*=blastReach*(type==7.?6.13:type==8.?4.6:2.13)*(.15+.85*sqrt(u));
  }
  place(origin+(X*tile.x+Y*tile.y)*radius);
}
`
const sealFragment=`
float radialTicks(vec2 p,float count,float center,float span){
  float angle=atan(p.y,p.x+.00001)*count/TAU;
  return band(fract(angle+.5)-.5,.053)*band(length(p)-center,span);
}
void main(){
  if(data.z<.002)discard;
  float type=data.x,age=data.y,fade=data.z;
  vec2 p=tile;
  float r=length(p);
  float a=atan(p.y,p.x+.00001);
  float edge=smoothstep(0.,.042,1.09-r);
  if(edge<=0.)discard;
  if(type>=6.){
    float u=data.w;
    float ripple=.018*sin(19.*a-4.*age)+.012*sin(a*37.+9.*age)+.006*sin(a*86.);
    float d=r-.911+ripple;
    float fronts=peak(d,103.)+peak(d+.091+.014*sin(31.*a),67.)*.31;
    float wake=peak(d+.077,12.)*(.54+.33*sin(49.*r+6.*a+sin(a*41.)*3.-21.*age));
    float rays=pow(.5+.5*cos(a*71.+sin(a*24.)*2.7),15.)*(1.-r);
    float blast=type==6.?peak(r,6.)*2.8*(1.-u):0.;
    float k=fronts+wake*.72+blast+rays*.63;
    if(type==7.){
      float cracks=abs(fract(a*3.018+.12*sin(14.*r+a*3.)+.064*sin(31.*r+a*9.))-.5);
      k+=peak(cracks*r,177.)*step(r,.93)*.94;
    }
    outputLight(tint*(.29+1.37*k)+bright*(blast+fronts)*.81,fade*edge*sat(k));
    return;
  }
  float burn=max(0.,extra.x);
  float pulse=step(0.,extra.x)*exp(-burn*2.16);
  float sweep=age*1.064+data.w*.12;
  float aperture=1.-smoothstep(.81,1.,r);
  float rim=peak(r-.973,79.)+peak(r-.923,103.)*.6+peak(r-.806,63.)*.38;
  float bands=radialTicks(rot(sweep*.13)*p,72.,.884,.044)+radialTicks(rot(-sweep*.12)*p,12.,.848,.111);
  float ink=0.,body=.1,mask=0.,flare=0.;
  float cooler=step(type,.2);
  vec3 base=mix(tint,vec3(.018,.54,.91),cooler*.69);
  float run=pow(.5+.5*sin(a*3.-sweep*4.),4.);
  vec2 z=rot(sweep*.22)*p;
  if(type==4.){
    float lens=a+1.29*log(r+.051)+sweep*1.07;
    float grain=pow(.5+.5*sin(lens*32.+sin(lens*7.)*3.+r*34.),4.);
    ink=grain*peak(r-.59,6.)*.73+peak(r-.475,61.)*1.89+peak(r-.479,12.)*.68;
    body=.36*step(.47,r);
    mask=.88;
    flare=pulse*(peak(r,.91)+peak(r-burn*2.2,36.));
  }else{
    // Rotary apertures, interlocking hand-cut teeth and engraved lettering.
    float fold=6.+mod(variety,5.);
    float w=(a+sweep*.19)*fold/TAU;
    vec2 cell=vec2(fract(w)-.5,r-.637);
    float glyph=abs(abs(cell.x)*.46+abs(cell.y)-.122);
    float x=cos(a*fold-sweep*.54);
    float rose=abs(r-(.469+.17*x));
    ink=band(glyph,.007)+.86*band(rose,.005)+.73*band(r-.32,.009)+.43*band(rose-.064,.006);
    ink+=radialTicks(z,30.,.42,.045);
    body=.16+.18*sin(12.*a+7.*r+sweep);
    mask=.34;
    if(type==5.){
      float spiral=r*.87-.2*sweep+a/TAU;
      ink+=pow(.5+.5*sin(spiral*31.416+sin(a*14.)),5.)*.46;
      mask=.92;body*=r;
    }
    if(type==1.)ink+=peak(r,9.)*(1.6+pow(.5+.5*cos(elapsed*3.),5.)*3.);
    if(type==2.)ink=ink*.81+peak(abs(z.x)+abs(z.y)-.53,52.)+.44*peak(r,4.);
    flare=pulse*(peak(r-burn*2.,29.)+peak(r,3.)*1.65);
  }
  float high=rim*(1.12+.63*run)+bands*.78+ink+flare;
  float light=(.41+body+high)*(.89+.11*run);
  vec3 albedo=mix(dark*.29,base,sat(light*.81))*(body+.27+high);
  if(type==4.&&r<.452)albedo*=.042;
  outputLight(albedo+bright*(max(0.,high-.63)*.81+flare),fade*edge*sat(aperture*mask+high));
}
`
const metalVertex=`
varying vec3 loc;
void main(){
  vec3 p;
  float opacity=1.,gem=0.;
  if(a3.w<.5){
    float size=a0.w,type=a1.x,tilt=a1.y;
    float angle=TAU*a2.x/a2.y;
    float speed=(type==0.?0.:type==4.?1.5:.33);
    angle+=elapsed*speed;
    vec3 X=vec3(cos(tilt),0.,-sin(tilt)),Y=vec3(0.,1.,0.);
    if(type==1.){
      vec3 n=normalize(vec3(cos(tilt),sin(tilt),.31));
      X=rightOf(n);Y=normalize(cross(n,X));
    }
    vec3 Z=cross(X,Y),R=cos(angle)*X+sin(angle)*Y,T=cross(Z,R);
    float h=mod(a2.x,2.);
    vec3 shape=position*vec3(.069,.14+h*.12,.058);
    float distance=1.;
    if(type==1.){
      shape=position*vec3(.154,.102,.94-h*.34);
      distance=.71+.065*sin(elapsed*3.);
      shape.z-=.12;
    }else if(type==4.){
      shape=position*vec3(.091,.39,.146);distance=1.07;
      shape.x+=shape.y*.21;shape.z+=.34*sin(angle*2.);
      gem=1.;
    }else if(type==5.){
      shape=position*vec3(.115,.17,.42);shape.z-=.19;
    }
    opacity=smoothstep(a1.z,a1.z+.09,phase)*(1.-smoothstep(a1.w+.014,a1.w+.15,phase));
    shape*=opacity;
    p=a0.xyz+(T*shape.x+R*(distance+shape.y)+Z*shape.z)*size;
  }else{
    float f=(phase-a0.w)/(a1.w-a0.w),u=sat(f),id=a3.x;
    vec3 head=flight(u);
    vec3 D=normalize(flight(u+.005)-flight(u-.005)+vec3(.000001));
    vec3 X=rightOf(D),Y=cross(D,X);
    float a=TAU*a3.z/a3.w+elapsed*2.7;
    vec3 R=cos(a)*X+sin(a)*Y,T=cross(D,R);
    float wing=step(.5,a3.z),tip=step(2.,id);
    opacity=smoothstep(-.13,.015,f)*(1.-smoothstep(1.,1.053,f));
    vec3 shape=position*mix(vec3(.092,.123,.93),vec3(.031,.083,.32),wing);
    if(id==2.)shape=position*.24;
    if(id==5.){shape.z*=.66;gem=1.;}
    float s=a2.w*opacity;
    float tail=mix(-.51,-.89,wing);
    p=head+s*(T*shape.x+R*(shape.y+wing*(.14-shape.z*.29))+D*(shape.z+tail));
    if(id==2.)p=head+s*(T*shape.x+R*shape.y+D*shape.z);
  }
  loc=(modelViewMatrix*vec4(p,1.)).xyz;
  tile=position.xy;data=vec4(opacity,gem,position.z,0.);
  place(p);
}
`
const metalFragment=`
varying vec3 loc;
void main(){
  vec3 n=normalize(cross(dFdx(loc),dFdy(loc))+vec3(.000001));
  vec3 v=normalize(-loc),h=normalize(v+vec3(-.2,.7,.51));
  float spec=pow(abs(dot(n,h)),17.);
  float fres=pow(max(0.,1.-abs(dot(n,v))),3.);
  float facet=.7+.3*n.y;
  float seam=peak(tile.y,34.)+.6*peak(abs(tile.y)-.23,47.);
  vec3 metal=mix(vec3(.106,.066,.049),tint*.45,data.y);
  vec3 c=metal*facet+vec3(1.,.72,.39)*(.18*facet+spec*1.3)+bright*(fres+.39*seam);
  c*=.77+.22*sin(data.z*24.);
  outputLight(c,data.x);
}
`
const trailVertex=`
void main(){
  float type=a3.x,index=a3.z;
  float f=(phase-a0.w)/(a1.w-a0.w);
  float thick=step(index,.5),filament=1.-thick;
  float wide=type==1.||type==6.?1.63:type==7.?1.08:.53;
  bool chain=(variety>=15.&&variety<20.)||(variety>=25.&&variety<30.);
  float q=chain?uv.x*sat(f):sat(f-(1.-uv.x)*wide);
  vec3 p=flight(q);
  vec3 D=normalize(flight(q+.004)-flight(q-.004)+vec3(.000001));
  vec3 X=rightOf(D),Y=cross(D,X);
  float offset=a3.y*3.+index*1.61;
  float turn=offset+q*(type==7.?15.:8.)-elapsed*4.4;
  float curve=4.*q*(1.-q);
  float radius=filament*(.045+.15*hash(index))*(type==7.?1.77:1.);
  p+=curve*radius*(cos(turn)*X+sin(turn)*Y);
  if(type==6.){
    float k=floor(elapsed*21.)*17.+floor(q*36.);
    p+=curve*(X*(hash(k+offset)-.5)+Y*(hash(k+offset+43.)-.5))*(.21+filament*.32);
  }
  float width=mix(.018,.138,thick)*a2.w*(type==6.?.84:type==7.?1.25:1.);
  vec3 dv=mat3(modelViewMatrix)*D;
  vec2 normal=normalize(vec2(-dv.y,dv.x)+vec2(.0001));
  vec4 mv=modelViewMatrix*vec4(p,1.);
  mv.xy+=normal*position.y*width*length(modelViewMatrix[0].xyz)*(.23+.77*uv.x);
  float alive=smoothstep(0.,.038,f)*(1.-smoothstep(1.,type==1.?1.54:1.42,f));
  if(chain)alive=max(alive,.73*smoothstep(0.,.13,f)*(1.-smoothstep(.71,.81,phase)));
  data=vec4(type,thick,alive,q);
  tile=vec2(uv.x,position.y);
  extra=vec4(offset,f,0.,0.);
  gl_Position=projectionMatrix*mv;
}
`
const trailFragment=`
void main(){
  float d=abs(tile.y),k=data.y;
  float pulse=.68+.32*cos(data.w*42.-elapsed*28.+extra.x);
  float edge=(1.-smoothstep(.19,1.,d))*(.58+.42*pulse);
  float core=(1.-smoothstep(.013,.23,d))*k;
  float power=data.z*(.14+.86*smoothstep(.04,.77,tile.x));
  outputLight(mix(tint,bright,.38+pulse*.29)*(edge*(1.+k)+core*2.)+vec3(core),power*(edge+core));
}
`
const sparkVertex=`
void main(){
  float i=a3.z>.5?a3.x+a3.y*81.:a1.w+a2.y*127.;
  float x=hash(i),y=hash(i+83.),z=hash(i+209.);
  float angle=TAU*y;
  float strength=0.,size=.031,stretch=1.,twist=angle;
  vec3 p;
  if(a3.z>.5){
    float f=(phase-a0.w)/(a1.w-a0.w);
    float birth=a3.x/max(a3.w,1.);
    float age=(f-birth)*(a1.w-a0.w)*duration;
    vec3 scatter=vec3(sin(angle),cos(angle),z-.5);
    float flare=step(a3.x,.1);
    p=flight(mix(birth,sat(f),flare));
    p+=scatter*(.012+age*(.37+1.6*x))*(1.-flare);
    p.xz+=wind*age*age*(1.-flare);
    strength=step(0.,age)*(1.-smoothstep(.08,.51,age))*(1.-flare)
      +flare*step(0.,f)*(1.-smoothstep(.98,1.08,f));
    size=mix(.043+.054*z,(.36+.24*a2.w),flare);
  }else if(a1.x<.5){
    float age=elapsed*(.28+z*.31)+y;
    float f=fract(age);
    float a=TAU*x+f*1.82;
    vec3 scatter=vec3(cos(a),sin(a),z-.5);
    p=a0.xyz+scatter*a0.w*(1.71-1.42*f);
    strength=smoothstep(a1.y,a1.y+.06,phase)*(1.-smoothstep(a1.z,a1.z+.09,phase))*sin(f*3.14159);
    size=.023+.064*z;
  }else if(a1.x>1.5){
    float age=(phase-a1.y)*duration;
    float f=sat(age/(1.59+.69*x));
    float reach=(.86+z*2.88)*(1.-exp(-4.3*max(age,0.)));
    p=a0.xyz+vec3(cos(angle),.64*x,sin(angle))*reach;
    p.xz+=wind*f*f*3.2;
    p.y+=f*.96;
    size=(.32+.77*z)*(.48+f);
    strength=step(0.,age)*smoothstep(0.,.17,age)*(1.-smoothstep(.21,.98,f))*.16;
  }else{
    float hero=step(1.,a0.w),flare=step(a1.w,1.);
    float age=(phase-a1.y)*duration;
    float life=.31+z*.82+hero*.45;
    float f=sat(age/life);
    float az=TAU*z;
    vec3 dir=vec3(cos(angle)*cos(az),sin(angle),cos(angle)*sin(az));
    vec3 velocity=dir*(1.46+x*3.67)*(.46+a0.w*.79);
    if(a0.y<.37)velocity.y=abs(velocity.y)+1.;
    float drag=(1.-exp(-2.41*max(0.,age)))*.41;
    p=a0.xyz+velocity*drag*1.88*(1.-flare);
    p.y-=f*f*3.71*(1.-flare);
    p.xz+=wind*f*f*(1.-flare);
    size=(.034+.078*z)*(.94-.48*f)*(1.+hero*.24);
    stretch=1.+(1.-f)*5.7*x;
    twist=atan(velocity.y-5.73*f,velocity.x+.0001);
    strength=step(.0,age)*(1.-smoothstep(.27,1.,f))*smoothstep(-.04,.14,p.y);
    if(flare>.5){
      strength=step(0.,age)*exp(-age*6.4);
      size=1.32*(.24+a0.w);stretch=a1.w==0.?1.:4.56;
      twist=.141;
    }
  }
  if(strength<.00001){gl_Position=vec4(-2.,-2.,0.,1.);return;}
  vec4 mv=modelViewMatrix*vec4(p,1.);
  mv.xy+=rot(-twist)*(position.xy*vec2(stretch,1./sqrt(stretch)))*size*length(modelViewMatrix[0].xyz);
  tile=position.xy;data=vec4(strength,size,x,z);extra.x=a3.z>.5?0.:a1.x;
  gl_Position=projectionMatrix*mv;
}
`
const sparkFragment=`
void main(){
  if(extra.x>1.5){
    float w=atan(tile.y,tile.x+.001);
    float d=length(tile)+.072*sin(5.*w+elapsed*2.+4.*data.z)+.073*sin(11.*w+data.w*7.-elapsed)+.033*sin(27.*w);
    float a=peak(d-.59,9.)+.36*peak(d-.4,7.);
    outputLight(tint*.76+bright*.21,data.x*a*(1.-smoothstep(.77,1.,d)));
    return;
  }
  float d=length(tile),core=exp(-23.*d*d);
  float fog=peak(d,3.)*(1.-smoothstep(.58,1.,d));
  float point=peak(min(abs(tile.x),abs(tile.y)),42.)*(1.-smoothstep(.12,.83,d));
  float bloom=step(.71,data.y);
  vec3 col=mix(tint,bright,.19+.69*data.z);
  vec3 light=col*(1.22+core*2.7)+bright*(point+core)*1.47;
  outputLight(light,data.x*(core*.83+fog*.58+point*.31)*(1.-.39*bloom));
}
`
