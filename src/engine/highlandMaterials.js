import * as T from 'three'
import {fxMaterial} from '../core/material.js'

const moodPalette={
  day:{haze:0x829baa,zenith:0x44576b,sun:0xffdfae,clouds:0x495867},
  dusk:{haze:0xb57866,zenith:0x493e58,sun:0xffac69,clouds:0x6a5060},
  night:{haze:0x243650,zenith:0x0b1626,sun:0x263954,clouds:0x151f2c}
}
const daySun=0xffecd4,daySky=0xb7d2ef

const common=`
    uniform sampler2D mineral;
    uniform vec3 haze,zenith,sunTint,cloudTint,sunRay,skylight,sunlight,pointPos,pointFlux;
    uniform float clock,pointSize;
    uniform vec2 gust,wide,centre;
    varying vec3 pos,nrm;
    varying vec2 data;
    float sq(float a){return a*a;}
    vec3 aerial(vec3 col,vec3 p,float d){
      float layer=texture2D(mineral,p.xz*.011+vec2(-.0014*clock,.024)).r;
      float air=max(0.,d-14.)/mix(1.,wide.x,.75);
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
    // A light as strong as a sun reaches the peaks. The others end long before.
    vec3 farLight(vec3 p,vec3 n){return localLight(p)*(.18+.82*sat(dot(n,normalize(pointPos-p))));}
  `
// Sink only the nearby landscape that could occlude the emitter on a
// low and distant orbit. Distant crests and forests remain untouched.
const unmask=`
    vec2 cAt=cameraPosition.xz-centre,pAt=pos.xz-centre;
    float cR=length(cAt);
    float ahead=dot(cAt,pAt)/max(.01,cR);
    float facing=ahead/max(.1,length(pAt));
    float lower=smoothstep(.72,.93,facing)*smoothstep(5.,11.,ahead)*(wide.x>1.?step(length(pAt),cR):1.);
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

export function highlandMaterials(scene,mineral){
  const params={
    mineral:{value:mineral},
    clock:{value:0},gust:{value:new T.Vector2()},wide:{value:new T.Vector2(1,1)},centre:{value:new T.Vector2()},haze:{value:new T.Color()},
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
    const light=Object.hasOwn(moodPalette,name)?moodPalette[name]:moodPalette.day
    params.haze.value.setHex(light.haze)
    params.zenith.value.setHex(light.zenith)
    params.sunTint.value.setHex(light.sun)
    params.cloudTint.value.setHex(light.clouds)
  }
  function update(t,wx=0,wz=0){
    params.clock.value=t
    params.gust.value.set(wx,wz)
    if(sun){
      params.sunRay.value.copy(sun.position).normalize()
      params.sunlight.value.copy(sun.color).multiplyScalar(sun.intensity)
    }else params.sunlight.value.setHex(daySun).multiplyScalar(1.65)
    if(ambient)params.skylight.value.copy(ambient.color).multiplyScalar(ambient.intensity)
    else params.skylight.value.setHex(daySky).multiplyScalar(1.05)
    if(glow){
      params.pointPos.value.copy(glow.position)
      params.pointFlux.value.copy(glow.color).multiplyScalar(glow.visible?glow.intensity:0)
      params.pointSize.value=glow.distance||48
    }
  }
  setMood('day');update(0)

  function material(body,head='',opts={}){
    return fxMaterial({
      uniforms:params,side:T.DoubleSide,chunks:['sat'],vertex:vertex(head),
      fragment:common+body.replace(/END/g,''),
      ...opts
    })
  }

  const sky=()=>material(`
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
  `,'pos+=cameraPosition;',{side:T.BackSide,depthWrite:false})

  const ridge=()=>material(`
    void main(){
      vec3 N=normalize(nrm);
      vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
      N=normalize(mix(N,face,.18));
      float d=distance(pos,cameraPosition);
      vec2 uv=vec2(atan(pos.x,-pos.z)*5.5*(2.5+data.x),pos.y*.64+pos.z*.072);
      // What lies flat is seen from above: wound round the middle it would only be streaks.
      float lies=smoothstep(.22,.60,max(normalize(nrm).y,.94*abs(face.y)));
      vec2 above=mat2(.83,-.55,.55,.83)*pos.xz*.42;
      vec4 strata=mix(texture2D(mineral,uv*.08+vec2(.11,.6)),texture2D(mineral,above*.11+vec2(.37,.2)),lies);
      vec4 grit=mix(texture2D(mineral,uv*.29+strata.r*.048),texture2D(mineral,above*.41+strata.r*.048),lies);
      vec4 micro=mix(texture2D(mineral,uv*.95+grit.rg*.064),texture2D(mineral,above*1.7+grit.rg*.064),lies);
      vec4 ice=texture2D(mineral,(uv+vec2(pos.y*.2,-pos.x*.09))*vec2(.165,.042)+strata.a*.02);
      N=normalize(N+.59*(grit.agr-.5)+.31*(micro.rgb-.5));
      float pitch=N.y+.52*(strata.g-.5)+.37*(grit.a-.5)+.45*(ice.r-.5);
      float snow=smoothstep(4.5,9.3,pos.y/wide.y+strata.r*2.2)*smoothstep(.65,.94,pitch);
      snow=max(snow,smoothstep(8.,11.,pos.y/wide.y)*smoothstep(.31,.53,pitch)*micro.r*.63);
      vec3 rock=mix(vec3(.026,.034,.039),vec3(.16,.15,.13),strata.r*grit.b*1.65);
      vec3 albedo=mix(rock,vec3(.54,.61,.66),snow);
      vec3 key=normalize(vec3(-.84,.5,-.33));
      float light=sat(dot(N,key))*(.35+.95*shadowCloud(pos))*(.23+1.04*grit.g);
      vec3 col=albedo*(sunlight*light+skylight*(.18+.19*pitch));
      col+=albedo*farLight(pos,N);
      col*=.33+1.07*micro.a;
      // Stones and wet earth right before the lens.
      float close=lies*smoothstep(26.,5.,d);
      if(close>.01){vec4 sand=texture2D(mineral,pos.xz*1.9+micro.rg*.03),slab=texture2D(mineral,above*.62+.4);col*=mix(1.,(.30+1.1*sand.a)*(.25+1.25*smoothstep(.28,.66,slab.a))*(.62+.5*grit.a),close);}
      col=aerial(col,pos,d);
      gl_FragColor=vec4(col,1.);END
    }`,'pos*=wide.xyx;nrm/=wide.xyx;pos.xz+=centre;'+unmask)

  function soil(ao){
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
      // A puddle mirrors a strong light in its colour and never burns out to white.
      vec3 mirror=localLight(pos)*streak*(.03+.19*puddle+.21*wetness)*(.32+grit.b);
      col+=mirror*min(1.,.9/max(.0001,max(mirror.r,max(mirror.g,mirror.b))));
      col*=contact;
      gl_FragColor=vec4(aerial(col,pos,length(pos-cameraPosition)),1.);END
    }`)
    soilMat.uniforms={...params,occlusion:{value:ao},platform}
    soilMat.vertexShader='uniform float platform;\n'+soilMat.vertexShader.replace(
      'pos=position;', 'pos=position;pos.y-=.14*platform*(1.-smoothstep(2.42,2.77,length(pos.xz)));')
    return soilMat
  }

  const scree=()=>material(wet+`
    void main(){
      vec3 v=cameraPosition-pos;
      vec3 norm=normalize(nrm),face=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 N=normalize(mix(dot(v,norm)<0.?-norm:norm,face,.63));

      vec3 w=pow(abs(N),vec3(3.));
      w/=max(.001,w.x+w.y+w.z);
      vec4 slate=texture2D(mineral,pos.yz*.7)*w.x+texture2D(mineral,pos.xz*.7)*w.y+texture2D(mineral,pos.xy*.7)*w.z;
      vec4 moss=texture2D(mineral,vec2(pos.x+pos.z,pos.y*2.66+pos.x*.4)*.26);
      vec4 fleck=texture2D(mineral,pos.yz*2.8)*w.x+texture2D(mineral,pos.xz*2.8)*w.y+texture2D(mineral,pos.xy*2.8)*w.z;
      // Faults split the block, and what stands beside them is worn pale.
      vec4 fault=texture2D(mineral,pos.yz*.23+.31)*w.x+texture2D(mineral,pos.xz*.23+.31)*w.y+texture2D(mineral,pos.xy*.23+.31)*w.z;
      float split=smoothstep(.40,.20,fault.a),worn=smoothstep(.50,.74,fault.a)*fleck.a;
      N=normalize(N+.84*(slate.gba-.5)+.34*(fleck.bga-.5)+.95*(fault.gba-.5));
      float lichen=smoothstep(.44,.8,moss.r+.15*slate.g)*sat(N.y);
      vec3 stone=mix(vec3(.037,.045,.056),vec3(.12,.12,.11),data.x*slate.r*1.68);
      stone=mix(stone,vec3(.086,.098,.054),lichen)*(.21+fleck.g*.81+slate.a*.78)*smoothstep(.15,.55,slate.a);
      stone*=(1.-.82*split)*(.72+1.25*worn);
      float layer=smoothstep(.13,.74,data.y);
      vec3 col=surface(stone,N,normalize(v),.40+.30*slate.r*(1.-split),.12+.16*worn);
      col*=.21+.79*layer;
      gl_FragColor=vec4(aerial(col,pos,length(v)),1.);END
    }`,unmask)

  const meadow=()=>material(`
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
  `)

  function pines(silhouette){
    const firMat=material(`
    uniform sampler2D grove;
    void main(){
      float a=texture2D(grove,vec2(.25*data.x,data.y)).r;
      if(a<.26)discard;
      float light=.49+.51*data.y;
      vec3 albedo=vec3(.021,.036,.029)*light*(.74+.61*a);
      vec3 col=albedo*(sunlight*.24+skylight*.64);
      col+=albedo*localLight(pos)*.6;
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
    return firMat
  }

  const mist=()=>material(`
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
    `,'pos.y+=3.1;',{depthWrite:false,transparent:true,side:T.BackSide})

  return {wide:params.wide.value,centre:params.centre.value,setMood,setPlatform,update,sky,ridge,soil,scree,meadow,pines,mist}
}
