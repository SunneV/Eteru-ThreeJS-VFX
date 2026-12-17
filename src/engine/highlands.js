import * as T from 'three'

// A seeded 360° alpine basin. All detail is generated locally, in metre units.
// The sky, valley fog and materials share the same light and weather gradients.
export function makeHighlands(scene) {
  const group = new T.Group()
  group.name = 'Highland Pass'
  scene.add(group)
  const {sin,cos,hypot,floor,max,min,abs,sqrt,pow,imul,PI}=Math, tau=2*PI
  let seed=80751
  const rnd=()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rand=(a,b)=>a+(b-a)*rnd()
  const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a+(b-a)*k
  const smooth=x=>x*x*(3-2*x)
  const ease=(a,b,t)=>smooth(sat((t-a)/(b-a)))
  const lattice = Float32Array.from({length:256*256},rnd)
  function n(x,y,w=256){
    const i=floor(x),j=floor(y),a=smooth(x-i),b=smooth(y-j), mask=w-1
    const l=i&mask,r=(i+1)&mask,t=(j&mask)<<8,d=((j+1)&mask)<<8
    return mix(mix(lattice[t+l],lattice[t+r],a),mix(lattice[d+l],lattice[d+r],a),b)
  }
  function fb(x,y){
    return .515*n(x,y)+.26*n(x*1.94-y*.68,x*.68+y*1.94)+.135*n(4.1*x,4.1*y)+.06*n(x*8.6,y*8.6)+.03*n(x*18,y*18)
  }
  const tex=(pixels,w,h=w)=>{
    const map=new T.DataTexture(pixels,w,h,T.RGBAFormat)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
    map.anisotropy=4;map.needsUpdate=true
    return map
  }

  // Pack separate weather, crag, fine grit and stone-height channels. Broken
  // Voronoi fault lines are domain-warped, then layered with sharp grains.
  const S=512,tile=new Uint8ClampedArray(S*S*4)
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const u=x/S,v=y/S
    const f0=n(u*4,v*4,4),f1=n(u*8,v*8,8),f2=n(u*16,v*16,16)
    const f3=n(u*32,v*32,32),f4=n(u*64,v*64,64),f5=n(u*128,v*128,128)
    const f6=n(u*256,v*256),f7=rnd()
    const base=.41*f0+.24*f1+.16*f2+.094*f3+.054*f4+.027*f5+.015*f6
    const px=u*12+base*2.7+.3*f4+.07*f6
    const py=v*12+1.6*f1+.6*f2+.18*f5+.08*f6
    const a=floor(px),b=floor(py)
    let d1=9,d2=9,pig=0
    for(let i=b-1;i<=b+1;i++)for(let j=a-1;j<=a+1;j++){
      const index=((j+12)%12)+((i+12)%12)*256
      const dx=j+.1+.8*lattice[index]-px,dy=i+.1+.8*lattice[index+27]-py
      const dist=dx*dx+dy*dy
      if(dist<d1){d2=d1;d1=dist;pig=lattice[index+59]}
      else if(dist<d2)d2=dist
    }
    const fault=sqrt(d2)-sqrt(d1)
    const g=.22*f4+.3*f5+.3*f6+.18*f7
    const k=4*(x+y*S)
    tile[k]=255*base
    tile[k+1]=255*(.62*f2+.26*f3+.12*f4)
    tile[k+2]=255*g
    tile[k+3]=255*(.27*pig+.3*g+.14*f3+.13*ease(.02,.17,fault)+.16*ease(.016,.052,fault))
  }
  const params={
    mineral:{value:tex(new Uint8Array(tile.buffer),S)},
    clock:{value:0},gust:{value:new T.Vector2()},haze:{value:new T.Color()},
    zenith:{value:new T.Color()},sunTint:{value:new T.Color()},cloudTint:{value:new T.Color()},
    sunRay:{value:new T.Vector3(-5,10,5).normalize()},
    skylight:{value:new T.Color()},sunlight:{value:new T.Color()},
    pointPos:{value:new T.Vector3()},pointFlux:{value:new T.Color()},pointSize:{value:6}
  }
  const sun=scene.children.find(o=>o.isDirectionalLight),ambient=scene.children.find(o=>o.isHemisphereLight)
  const glow=scene.children.find(o=>o.isPointLight)
  // Make room for the original optional stone platform.
  const platform={value:0}
  function setPlatform(visible){platform.value=visible?1:0}
  function setMood(name) {
    const m=name==='night'?[0x243650,0x0b1626,0x263954,0x151f2c]:
      name==='dusk'?[0xb57866,0x493e58,0xffac69,0x6a5060]:
      [0x829baa,0x44576b,0xffdfae,0x495867]
    ;[params.haze,params.zenith,params.sunTint,params.cloudTint].forEach((el,k)=>el.value.setHex(m[k]))
  }
  function update(t,wx=0,wz=0){
    params.clock.value=t
    params.gust.value.set(wx,wz)
    if(sun){
      params.sunRay.value.copy(sun.position).normalize()
      params.sunlight.value.copy(sun.color).multiplyScalar(sun.intensity)
    }else params.sunlight.value.setHex(0xffecd4).multiplyScalar(1.65)
    if(ambient)params.skylight.value.copy(ambient.color).multiplyScalar(ambient.intensity)
    else params.skylight.value.setHex(0xb7d2ef).multiplyScalar(1.05)
    if(glow){
      params.pointPos.value.copy(glow.position)
      params.pointFlux.value.copy(glow.color).multiplyScalar(glow.visible?glow.intensity:0)
      params.pointSize.value=glow.distance||48
    }
  }
  setMood('day');update(0)
  const common=`
    uniform sampler2D mineral;
    uniform vec3 haze,zenith,sunTint,cloudTint,sunRay,skylight,sunlight,pointPos,pointFlux;
    uniform float clock,pointSize;
    uniform vec2 gust;
    varying vec3 pos,nrm;
    varying vec2 data;
    float sat(float a){return clamp(a,0.,1.);}
    float sq(float a){return a*a;}
    vec3 aerial(vec3 col,vec3 p,float d){
      float layer=texture2D(mineral,p.xz*.011+vec2(-.0014*clock,.024)).r;
      float air=max(0.,d-14.);
      float fog=1.-exp(-air*(.007+(.015+.034*layer)*exp(-max(.0,p.y-.5)*.24)));
      vec3 src=haze*(.66+.44*layer+.18*max(.0,-p.x/55.));
      return mix(col,src,fog);
    }
    float shadowCloud(vec3 p){
      float c=texture2D(mineral,p.xz*.008+vec2(clock*.00091,.65)).r;
      return .06+.72*smoothstep(.22,.57,c);
    }
    vec3 localLight(vec3 p){
      float r=length(pointPos-p);
      return pointFlux * sq(sat(1.-sq(sq(r/pointSize)))) / (.25+pow(r,1.56));
    }
  `
  // Sink only the nearby landscape that could occlude the emitter on a
  // low and distant orbit. Distant crests and forests remain untouched.
  const unmask=`
    float cR=length(cameraPosition.xz);
    float ahead=dot(cameraPosition.xz,pos.xz)/max(.01,cR);
    float facing=ahead/max(.1,length(pos.xz));
    float lower=smoothstep(.72,.93,facing)*smoothstep(5.,11.,ahead);
    lower*=1.-smoothstep(5.,15.,cameraPosition.y);
    float limit=max(.09,(cameraPosition.y-.18)*ahead/max(cR,1.)-.63);
    pos.y-=lower*.986*max(0.,pos.y-limit);
  `
  const vertex=head=>common+`
    void main(){
      pos=position;nrm=normal;data=uv;
      ${head}
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`
  function material(body,head='',opts={}){
    return new T.ShaderMaterial({
      uniforms:params,side:T.DoubleSide,vertexShader:vertex(head),
      fragmentShader:common+body.replace(/END/g,'\n#include <colorspace_fragment>\n'),
      ...opts
    })
  }
  function addMesh(name,g,m){
    const obj=new T.Mesh(g,m)
    obj.name=name;group.add(obj)
    return obj
  }
  class Batch {
    p=[];uv=[];i=[]
    v(x,y,z,a=0,b=0){
      this.p.push(x,y,z);this.uv.push(a,b)
      return this.uv.length/2-1
    }
    q(a,b,c,d){this.i.push(a,b,d,b,c,d)}
    bake(name,mat,norm=true){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
      g.setIndex(this.i)
      if(norm)g.computeVertexNormals()
      this.p=this.i=this.uv=null
      return addMesh(name,g,mat)
    }
  }
  // An overcast sky seen through moving layers of high cloud. Camera-centred
  // geometry keeps the horizon fixed as the user zooms the orbit camera.
  const sky=addMesh('Front burzowy',new T.SphereGeometry(74,38,18),material(`
    void main(){
      vec3 ray=normalize(pos-cameraPosition);
      vec2 p=ray.xz/(ray.y+.56+max(.0,-ray.y));
      vec2 drift=clock*vec2(.00067,.00028)+.00038*gust*sin(.17*clock);
      vec4 a=texture2D(mineral,p*.27+vec2(.074,.21)-drift);
      vec4 b=texture2D(mineral,p*.68+a.r*.17+vec2(0.,.77)-1.5*drift);
      vec4 c=texture2D(mineral,p*1.32+b.r*.068-2.1*drift);
      float body=.64*a.r+.17*b.r+.13*b.g+.06*c.g;
      float lit=sat(dot(normalize(vec3(-.43,.26,-1.)),ray));
      float shafts=texture2D(mineral,vec2(p.x*.62+ray.y*.41,.14)-drift*2.).g;
      vec3 sky=mix(haze*1.38,zenith,smoothstep(.01,.47,ray.y));
      sky+=sunTint*(.57*pow(lit,22.)+1.31*pow(lit,130.));
      vec3 cloud=cloudTint*(.53+.98*a.g+.49*c.r);
      cloud+=sunTint*(.12+pow(lit,8.))*max(0.,.67-body)*1.46;
      float cover=smoothstep(.32,.54,body+.57*ray.y);
      sky=mix(sky,cloud,cover);
      sky+=sunTint*pow(lit,14.)*pow(1.-cover,.85)*.26*shafts;
      // Project a fixed star field onto the zenith. Noise from the same
      // weather map attenuates points behind thicker cirrus.
      if(zenith.r<.025 && ray.y>.06){
        vec2 st=ray.xz/(ray.y+.94)*89.7;
        vec2 cell=floor(st);
        vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
        h+=dot(h,h.yzx+33.33);
        h=fract((h.xxy+h.yzz)*h.zyx);
        float dist=length(fract(st)-.16-.68*h.xy);
        float shell=smoothstep(.06,.68,ray.y);
        float star=pow(h.z,12.)*exp(-370.*dist*dist)*(.7+.24*sin(clock*1.6+3.*cell.x+cell.y));
        float cirrusCover=smoothstep(.23,.71,body);
        vec3 cirrus=cloudTint*(.21+1.6*a.g+.69*c.r)*cirrusCover;
        sky=mix(sky,zenith+cirrus+mix(vec3(.26,.47,.86),vec3(.89,.68,.39),h.x)*star*(1.-.86*cirrusCover),shell);
      }
      sky=mix(haze,sky,smoothstep(-.068,.064,ray.y));
      gl_FragColor=vec4(sky,1.);END
    }
  `,'pos+=cameraPosition;',{side:T.BackSide,depthWrite:false}))
  sky.renderOrder=-10;sky.frustumCulled=false

  // Broken ridgelines with long erosional gullies, each silhouette sampled
  // independently. The procedural rock grain stays locked to world space.
  const massifs=new Batch()
  function ridge(a,t,j){
    const off=12.4*j+53
    const x=cos(a),z=sin(a)
    const A=fb(x*3.1+off,z*3.1-9.2*j)
    let valley=1-.6*ease(.7,1.,-z)*ease(.55,.14,abs(x))
    const b=a+j*.51
    const crags=abs(n(x*21+off+t*2,z*21+t*3)-.5)
    const boulders=n(x*72+off+t*4,z*72+t*7)
    const seams=n(x*135+off+t*2,z*135+t*9)
    const canals=abs(n(x*49+off+t*2,z*49+t*5)-.5)
    const h=(max(.0,A-.37)*1.7+.23)*(.78+.36*sin(b*6.+1.9*j))+.29*crags+.11*boulders+.06*seams+.17*canals
    return h*valley
  }
  for(let j=0;j<3;j++){
    const W=832,H=15
    let prev=0
    for(let r=0;r<=H;r++){
      const t=r/H
      const start=massifs.p.length/3
      for(let i=0;i<W;i++){
        const a=tau*(i+.33*sin(r*2.82+i))/W,x=cos(a),z=sin(a)
        const off=j*12.7
        const rise=ridge(a,t,j)
        const slope=pow(t,1.19)
        const top=[9.4,14.7,21.8][j]
        const y=-2.2+(top*rise+2.7)*slope+(.57*fb(x*20+off+t*3,z*20-2*t)-.24)
        const radius=[12,21,34][j]+[11,14,16][j]*t+3.1*n(7*x+off,7*z)+5.4*(rise-.57)+.27*n(x*93,z*93)
        massifs.v(radius*x,y,radius*z,j,t)
        if(r!==0){let k=(i+1)%W;massifs.q(prev+i,prev+k,start+k,start+i)}
      }
      prev=start
    }
  }
  massifs.bake('Ridge',material(`
    void main(){
      vec3 N=normalize(nrm);
      vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
      N=normalize(mix(N,face,.18));
      float d=distance(pos,cameraPosition);
      vec2 uv=vec2(atan(pos.x,-pos.z)*5.5*(2.5+data.x),pos.y*.64+pos.z*.072);
      vec4 strata=texture2D(mineral,uv*.08+vec2(.11,.6));
      vec4 grit=texture2D(mineral,uv*.29+strata.r*.048);
      vec4 micro=texture2D(mineral,uv*.95+grit.rg*.064);
      vec4 ice=texture2D(mineral,(uv+vec2(pos.y*.2,-pos.x*.09))*vec2(.165,.042)+strata.a*.02);
      N=normalize(N+.59*(grit.agr-.5)+.31*(micro.rgb-.5));
      float pitch=N.y+.52*(strata.g-.5)+.37*(grit.a-.5)+.45*(ice.r-.5);
      float snow=smoothstep(4.5,9.3,pos.y+strata.r*2.2)*smoothstep(.65,.94,pitch);
      snow=max(snow,smoothstep(8.,11.,pos.y)*smoothstep(.31,.53,pitch)*micro.r*.63);
      vec3 rock=mix(vec3(.026,.034,.039),vec3(.16,.15,.13),strata.r*grit.b*1.65);
      vec3 albedo=mix(rock,vec3(.54,.61,.66),snow);
      vec3 key=normalize(vec3(-.84,.5,-.33));
      float light=sat(dot(N,key))*(.35+.95*shadowCloud(pos))*(.23+1.04*grit.g);
      vec3 col=albedo*(sunlight*light+skylight*(.18+.19*pitch));
      col*=.33+1.07*micro.a;
      col=aerial(col,pos,d);
      gl_FragColor=vec4(col,1.);END
    }`,unmask))
  function height(x,z){
    const r=hypot(x,z)
    if(r<2.66)return -.015
    const detail=fb(105+x*.28,z*.28-14)
    const lumps=fb(x*1.35,z*1.35)
    const knoll=1.5*ease(3.,11.,r)*ease(21,11,r)
    const rear=sat(-z/7)
    return -.015+ease(2.66,6,r)*(knoll*(1.15*detail-.3+.35*rear)+.48*(detail-.45)+.17*(lumps-.5)-ease(11.,17.,r))
  }
  const aoSize=512,contact=new Uint8Array(aoSize*aoSize).fill(255)
  function shade(x,z,rx,rz,k){
    const cx=(x/26+.5)*aoSize,cz=(z/26+.5)*aoSize
    const w=max(1.3,rx/26*aoSize),h=max(1.3,rz/26*aoSize)
    for(let i=max(0,floor(cz-h));i<=min(aoSize-1,cz+h);i++)
      for(let j=max(0,floor(cx-w));j<=min(aoSize-1,cx+w);j++){
        const d=((i+.5-cz)/h)**2+((j+.5-cx)/w)**2
        if(d<1)contact[j+i*aoSize]*=1-k*(1-d)**2
      }
  }
  const stones=new Batch(),meadow=new Batch(),soil=new Batch()
  function stone(x,z,size,h,detail){
    const y=height(x,z)-size*.23
    const seg=detail?11:5,rows=detail?5:2,a0=rand(-1,1)
    const width=size*rand(.56,1.12), tilt=rand(-.24,.24),tint=rand(.24,.91)
    const base=stones.p.length/3,lean=size*rand(-.24,.24)
    const block=rand(.48,1.08)
    for(let j=0;j<rows;j++){
      const v=j/(rows-1)
      const r=1-.28*abs(v-.31)-.27*ease(.7,1,v)
      for(let k=0;k<seg;k++){
        const a=tau*(k+.3*rnd())/seg
        const angular=w=>Math.sign(w)*pow(abs(w),block)
        const offset=r*rand(.74,1.15)
        const dx=angular(cos(a))*size*offset,dz=angular(sin(a))*width*offset
        const px=x+dx*cos(a0)+dz*sin(a0)+v*lean,pz=z-dx*sin(a0)+dz*cos(a0)
        const py=y+h*(v+tilt*dx/size+rand(-.09,.04))-.2*size*(1-v)
        stones.v(px,py,pz,tint,v)
        if(j){const u=base+(j-1)*seg+k,b=base+(j-1)*seg+(k+1)%seg;stones.q(u,u+seg,b+seg,b)}
      }
    }
    const peak=stones.v(x+lean,y+h*rand(1.02,1.18),z,tint,1)
    for(let k=0;k<seg;k++)stones.i.push(peak,peak-seg+(k+1)%seg,peak-seg+k)
    shade(x,z,size*1.96,size*1.85,.94)
    shade(x+.24*h,z-.34*h,size*2.7,size*2.07,.48)
  }
  for(const [x,z,r,h] of [[-5.8,-1.7,1.48,1.74],[6.21,-.57,1.33,1.24],[5.3,-4.8,1.25,1.18],[-7.6,-3.3,1.35,1.94],[-3.92,1.9,.56,.47],[3.86,2.1,.38,.32],[-3.24,-3.88,.41,.53],[3.67,-4.53,.61,.72]]){
    stone(x,z,r,h,true)
    for(let i=0;i<5;i++){
      const w=r*rand(.22,.62),a=rand(0,tau)
      stone(x+cos(a)*r,z+sin(a)*r,w,w*rand(.51,1.34),true)
    }
  }
  for(let i=0;i<74;i++){
    const a=rand(0,tau),r=rand(6.7,12.4),x=cos(a)*r,z=sin(a)*r,w=rand(.21,1.47)
    stone(x,z,w,w*rand(.43,1.36),true)
  }
  for(let i=0;i<1090;i++){
    const a=rand(0,tau),d=2.67+pow(rnd(),1.42)*6.47
    const x=d*cos(a),z=d*sin(a), w=(.022+.18*pow(rnd(),3))*(.43+.58*ease(2.7,4.2,d))
    stone(x,z,w,w*rand(.27,.96),false)
  }
  // Slim bent blades in patches, with the bend weight stored per vertex.
  for(let i=0;i<1160;i++){
    const a=rnd()*tau,r=3.14+sqrt(rnd())*7.8
    const x=r*cos(a),z=r*sin(a)
    const patch=fb(x*.87,z*.87)
    if(patch<.38)continue
    const v=rand(.21,.62)*(.61+1.03*patch)
    shade(x,z,.51,.5,.32)
    const tufts=6+floor(rnd()*12)
    for(let j=0;j<tufts;j++){
      const b=rnd()*tau,w=rand(.008,.025)
      const dx=rand(-.2,.2),dz=rand(-.21,.21)
      const px=x+dx,pz=z+dz,y=height(px,pz)-.029
      const bx=w*cos(b),bz=w*sin(b),q=v*rand(.33,1.08)
      const leanX=dx*.53+q*cos(b)*.36,leanZ=dz*.69+q*sin(b)*.42
      const u=rand(.23,.93)
      const l=meadow.v(px-bx,y,pz-bz,u,0)
      meadow.v(px+bx,y,pz+bz,u,0)
      meadow.v(px+.28*leanX+bx*.64,y+.62*q,pz+.28*leanZ+bz*.64,u,.39)
      meadow.v(px+.28*leanX-bx*.64,y+.62*q,pz+.28*leanZ-bz*.64,u,.39)
      meadow.v(px+leanX,y+q,pz+leanZ,u,1.)
      meadow.q(l,l+1,l+2,l+3)
      meadow.i.push(l+3,l+2,l+4)
    }
  }
  const ao=new T.DataTexture(contact,aoSize,aoSize,T.RedFormat)
  ao.generateMipmaps=true
  ao.magFilter=T.LinearFilter;ao.minFilter=T.LinearMipmapLinearFilter;ao.needsUpdate=true
  const seg=156,rings=82
  const centre=soil.v(0,-.015,0)
  for(let j=0;j<rings;j++){
    const d=17.6*pow((j+1)/rings,1.31)
    for(let i=0;i<seg;i++){
      const a=tau*(i+.22*sin(j*9.2))/seg
      const x=d*cos(a),z=d*sin(a),k=soil.v(x,height(x,z),z)
      const next=k+(i===seg-1?1-seg:1)
      if(j===0)soil.i.push(centre,next,k)
      else soil.q(k-seg,next-seg,next,k)
    }
  }
  const wet=`
    float distribution(float rough,float nh){
      float a2=sq(rough);
      float den=sq(nh)*(a2-1.)+1.;
      return a2/max(3.141593*sq(den),1e-5);
    }
    vec3 surface(vec3 pigment,vec3 N,vec3 V,float wetness,float refl){
      float facing=sat(dot(V,N));
      float fresnel=.035+.69*pow(1.-facing,5.);
      vec3 L=normalize(pointPos-pos),H=normalize(V+L);
      float nl=sat(dot(N,L)),nh=sat(dot(N,H));
      float sun=sat(dot(N,sunRay));
      vec3 sh=skylight*max(.12,.25+.22*N.y);
      vec3 daylight=sunlight*sun*shadowCloud(pos)*.39;
      vec3 rad=localLight(pos);
      float rough=mix(.56,.128,wetness);
      float spec=distribution(rough,nh)*(.055+.23*sq(1.-sat(dot(V,H))));
      spec*=nl/max(.15,4.*(.82*nl+.18)*(.84*facing+.16));
      vec3 reflected=mix(haze,zenith,sat(reflect(-V,N).y));
      vec3 col=pigment*(sh+daylight+rad*(.11+.42*nl));
      col+=reflected*fresnel*refl+rad*spec*.72;
      return col;
    }
  `
  const soilMat=material(wet+`
    uniform sampler2D occlusion;
    void main(){
      vec2 p=pos.xz;
      vec3 V=normalize(cameraPosition-pos);
      vec4 broad=texture2D(mineral,.047*p+vec2(.1,.6));
      vec4 dust=texture2D(mineral,.68*p);
      vec2 uv=mat2(.83,-.55,.55,.83)*p*.177+broad.rg*.021;
      vec4 slab=texture2D(mineral,uv);
      vec4 grit=texture2D(mineral,p*1.72);
      vec4 sand=texture2D(mineral,p*3.1);
      float soil=smoothstep(.35,.68,broad.r+.28*(dust.r-.5));
      float contact=texture2D(occlusion,p/26.+.5).r;
      contact=mix(contact,1.,smoothstep(11.,12.,length(p)));
      float wetness=1.-smoothstep(.43,.7,broad.g*.63+dust.r*.29+slab.a*.21);
      float grain=(slab.a-.5)*.52+(dust.g-.5)*.19+(grit.a-.5)*.13;
      float puddle=smoothstep(.28,.35,wetness*.44-grain)*(1.-smoothstep(3.,5.,length(p)));
      float relief=(1.-.93*puddle)*(slab.a*.041+.0021*grit.b+.0038*grit.a+.00196*sand.a+.012*dust.a);
      vec3 N=normalize(nrm);
      vec3 dX=dFdx(pos),dY=dFdy(pos);
      vec3 rx=cross(dY,N),ry=cross(N,dX);
      float det=dot(dX,rx);
      vec3 heightGrad=rx*dFdx(relief)+ry*dFdy(relief);
      N=normalize(max(abs(det),1e-7)*N-sign(det)*heightGrad);
      vec3 rock=mix(vec3(.048,.051,.056),vec3(.107,.086,.061),soil);
      float surfaceAO=mix(.15,1.4,smoothstep(.28,.68,slab.a));
      vec3 pigment=rock*(.44+.91*grit.b)*(.64+.55*sand.a)*(.56+.8*dust.a);
      pigment*=surfaceAO*(1.-.42*wetness)*(.29+1.22*grit.a);
      pigment=mix(pigment,vec3(.019,.024,.027),puddle*.85);
      float sheen=mix(.055,.38,wetness)+.54*puddle;
      vec3 col=surface(pigment,N,V,.18+.44*wetness+.36*puddle,sheen);
      vec3 ref=reflect(-V,N);
      vec3 reflDir=normalize(pointPos-pos);
      vec2 caustics=ref.xz-reflDir.xz;
      float streak=exp(-6.*abs(caustics.y)-9.*abs(caustics.x));
      col+=localLight(pos)*streak*(.03+.19*puddle+.21*wetness)*(.32+grit.b);
      col*=contact;
      gl_FragColor=vec4(aerial(col,pos,length(pos-cameraPosition)),1.);END
    }`)
  soilMat.uniforms={...params,occlusion:{value:ao},platform}
  soilMat.vertexShader='uniform float platform;\n'+soilMat.vertexShader.replace(
    'pos=position;', 'pos=position;pos.y-=.14*platform*(1.-smoothstep(2.42,2.77,length(pos.xz)));')
  soil.bake('Wet Slate',soilMat)
  stones.bake('Scree',material(wet+`
    void main(){
      vec3 v=cameraPosition-pos;
      vec3 norm=normalize(nrm),face=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 N=normalize(mix(dot(v,norm)<0.?-norm:norm,face,.63));

      vec3 w=pow(abs(N),vec3(3.));
      w/=max(.001,w.x+w.y+w.z);
      vec4 slate=texture2D(mineral,pos.yz*.7)*w.x+texture2D(mineral,pos.xz*.7)*w.y+texture2D(mineral,pos.xy*.7)*w.z;
      vec4 moss=texture2D(mineral,vec2(pos.x+pos.z,pos.y*2.66+pos.x*.4)*.26);
      vec4 fleck=texture2D(mineral,pos.yz*2.8)*w.x+texture2D(mineral,pos.xz*2.8)*w.y+texture2D(mineral,pos.xy*2.8)*w.z;
      N=normalize(N+.84*(slate.gba-.5)+.34*(fleck.bga-.5));
      float lichen=smoothstep(.44,.8,moss.r+.15*slate.g)*sat(N.y);
      vec3 stone=mix(vec3(.037,.045,.056),vec3(.12,.12,.11),data.x*slate.r*1.68);
      stone=mix(stone,vec3(.086,.098,.054),lichen)*(.21+fleck.g*.81+slate.a*.78)*smoothstep(.15,.55,slate.a);
      float layer=smoothstep(.13,.74,data.y);
      vec3 col=surface(stone,N,normalize(v),.32+.19*slate.r,.12);
      col*=.21+.79*layer;
      gl_FragColor=vec4(aerial(col,pos,length(v)),1.);END
    }`,unmask))
  meadow.bake('Trawy',material(`
    void main(){
      vec3 gold=mix(vec3(.073,.074,.032),vec3(.32,.23,.087),data.x);
      float k=.13+.87*pow(data.y,.84);
      vec3 col=gold*k*(skylight*.61+sunlight*shadowCloud(pos)*.47+localLight(pos)*.65);
      gl_FragColor=vec4(aerial(col,pos,distance(pos,cameraPosition)),1.);END
    }
  `,`
    float ripple=sin(pos.x*3.+pos.z*2.3+clock*3.52)*.36+.18*sin(5.2*clock+pos.z*3.);
    vec2 shift=(.74+ripple)*gust/sqrt(dot(gust,gust)+18.);
    pos.xz+=.29*shift*data.y;
    pos.y-=.088*length(shift)*data.y;
    ${unmask}
  `),false)
  // Pine silhouettes drawn into a small four-species atlas once. Distant
  // trees use facing cards. Cool ground haze breaks up the forest edge.
  const A=512,pines=new Uint8Array(A*A)
  function needles(x,y,b,value){
    for(let i=floor(y-b);i<=y+b;i++)for(let j=floor(x-b);j<=x+b;j++){
      if(j<0||j>=A||i<0||i>=A)continue
      const k=i*A+j
      pines[k]=max(pines[k],sat(1.05-((x-j)**2+(y-i)**2)/(b*b))*value)
    }
  }
  for(let tree=0;tree<4;tree++){
    const cx=128*tree+63,thick=rand(1.52,2.4),top=rand(474,500),width=rand(32,54),base=rand(16,54)
    const lean=rand(-7,7),trunk=y=>cx+lean*y/top+1.5*sin(y*.02)
    for(let y=0;y<top;y++)needles(trunk(y),y,.89+thick*(1-y/top),142)
    for(let j=0;j<248;j++){
      const y=rand(base,top),slack=pow((top-y)/top,.85)
      const w=width*slack*rand(.26,1.28)*(rnd()>.5?1:-1)
      const hue=rand(128,255)
      for(let k=0;k<24;k++){
        const f=k/24
        const tip=trunk(y)+w*f,drop=y-(.15*f+.12*sin(PI*f))*abs(w)*3.
        const x=tip+rand(-2.2,2.2), h=drop+rand(-6.9,6.6)*slack
        needles(x,h,rand(1.6,4.7)*(.48+slack),hue)
      }
    }
  }
  const silhouette=new T.DataTexture(pines,A,A,T.RedFormat)
  silhouette.generateMipmaps=true
  silhouette.magFilter=T.LinearFilter;silhouette.minFilter=T.LinearMipmapLinearFilter;silhouette.needsUpdate=true
  const trees=new Batch()
  for(let i=0;i<2570;i++){
    const a=rand(0,tau),r=rand(10.3,17.4)
    const x=r*cos(a),z=r*sin(a)
    const forest=fb(.19*x+13.22,z*.19+2)
    if(forest<.32)continue
    const base=height(x,z)-.72
    const h=rand(1.74,5.92)*(.22+.89*forest)*(.42+.64*ease(11.,16.8,r))
    const b=rnd()*4|0,edge=rand(.175,.31)
    const ix=trees.v(x,base,z,b+.01,0)
    trees.v(x,base,z,b+.99,0)
    trees.v(x,base+h,z,b+.99,1)
    trees.v(x,base+h,z,b+.01,1)
    trees.q(ix,ix+1,ix+2,ix+3)
    const w=2*h*edge
    for(let j=0;j<4;j++)trees.p[(ix+j)*3]+=[-.5,.5,.5,-.5][j]*w
  }
  const firMat=material(`
    uniform sampler2D grove;
    void main(){
      float a=texture2D(grove,vec2(.25*data.x,data.y)).r;
      if(a<.26)discard;
      float light=.49+.51*data.y;
      vec3 albedo=vec3(.021,.036,.029)*light*(.74+.61*a);
      vec3 col=albedo*(sunlight*.24+skylight*.64);
      float d=distance(pos,cameraPosition);
      gl_FragColor=vec4(aerial(col,pos,d),1.);END
    }
  `,`
    ${unmask}
    pos.y-=lower*data.y*1.6;
    float offset=normal.x;
    vec2 side=vec2(viewMatrix[0][0],viewMatrix[2][0]);
    pos.xz+=offset*(side-vec2(1.,0.));
    pos.xz+=data.y*data.y*.024*gust*sin(clock*.81+pos.x);
  `)
  firMat.uniforms={...params,grove:{value:silhouette}}
  const verts=trees.p.length/3, shift=new Float32Array(verts*3)
  for(let i=0;i<verts;i+=4){
    const w=(trees.p[(i+1)*3]-trees.p[i*3])*.5
    for(let j=0;j<4;j++)shift[(i+j)*3]=(j===1||j===2?w:-w)
  }
  const firs=trees.bake('Misty Forest',firMat,false)
  firs.geometry.setAttribute('normal',new T.BufferAttribute(shift,3))
  // Broken fog and thin descending shafts, in two successive air layers.
  for(let j=0;j<2;j++){
    const mist=addMesh('Valley Mist',new T.CylinderGeometry(11+j*7.8,11+j*7.8,16,96,1,true),material(`
      void main(){
        float d=distance(pos,cameraPosition);
        vec2 shift=vec2(.0038*clock,.0)+gust*.00125*sin(.21*clock);
        vec2 xy=vec2(pos.x+pos.z*.58,pos.y);
        vec4 a=texture2D(mineral,xy*vec2(.031,.126)-shift);
        vec4 b=texture2D(mineral,xy*vec2(.084,.21)+a.r*.14-shift*1.52);
        float fog=max(0.,.67*a.r+.26*b.r+.12*b.g-.22);
        float cloud=pow(1.-smoothstep(.0,4.8,abs(pos.y-1.-a.g)),1.6);
        float alpha=cloud*fog*.53;
        vec3 col=haze*(.69+.51*b.r);
        float bands=(pos.x+pos.y*.91);
        float light=texture2D(mineral,vec2(.113*bands,.49)-shift*.42).g;
        light+=.17*(texture2D(mineral,vec2(.5*bands,.45)-shift*.39).g-.5);
        float width=smoothstep(.0,.94,light);
        float shaft=smoothstep(0.,4.,pos.y)*(1.-smoothstep(5.,10.,pos.y));
        shaft*=max(0.,1.-.085*abs(pos.x+pos.y*.91+6.))*width*.092;
        float rays=shaft*smoothstep(2.,11.,-pos.z);
        col=mix(col,sunTint,rays/max(.001,rays+alpha));
        gl_FragColor=vec4(col,(rays+alpha)*smoothstep(12.,22.,d));END
      }
    `,'pos.y+=3.1;',{depthWrite:false,transparent:true,side:T.BackSide}))
    mist.renderOrder=-2-j
  }
  return {group,update,setMood,setPlatform}
}
