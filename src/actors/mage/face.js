import * as T from 'three'
import {headRadius} from '../dummyFace.js'

const {smoothstep,clamp}=T.MathUtils,bell=(x,at,wide)=>Math.exp(-(((x-at)/wide)**2))
// The mask of a mage: forehead, sockets, nose, lips and chin are modelled, the
// fine lines are drawn on it. `rest` keeps the place on the plain sphere, so
// drawing and modelling meet at the same points.
export function faceGeometry(){
  const geo=new T.SphereGeometry(1,120,132),p=geo.attributes.position,rest=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    rest.set([x,y,z],i*3)
    const f=Math.abs(x),h=y,down=smoothstep(-y,.16,1),front=smoothstep(z,-.1,.75)
    let out=-.075*bell(f,.34,.19)*bell(h,-.05,.11)+.030*bell(f,.355,.13)*bell(h,-.085,.075)+.024*bell(f,.33,.22)*bell(h,.10,.06)
    out+=.055*bell(x,0,.052)*bell(h,-.13,.17)+.125*bell(x,0,.070)*bell(h,-.325,.070)+.036*bell(f,.072,.036)*bell(h,-.350,.036)-.022*bell(x,0,.06)*bell(h,-.44,.04)
    out+=.042*bell(x,0,.15)*bell(h,-.572,.030)+.050*bell(x,0,.125)*bell(h,-.650,.036)-.022*bell(x,0,.17)*bell(h,-.608,.013)-.030*bell(x,0,.15)*bell(h,-.745,.050)+.045*bell(x,0,.17)*bell(h,-.885,.080)
    x*=(1-.34*down*down-.05*down-.035*bell(h,.22,.2))*(1+.030*bell(h,-.24,.15)*front)
    y-=.17*down*down
    z=z*(1-.055*front)*(1-.15*down*(1-front))+out*front
    p.setXYZ(i,x*headRadius,y*headRadius,z*headRadius)
  }
  geo.setAttribute('rest',new T.BufferAttribute(rest,3))
  geo.computeVertexNormals()
  return geo
}

const lines=`
varying vec3 vRest;
uniform vec4 mien,look,wet;
uniform vec3 eyeCool,eyeHot,lipTone,shadeTone,blushTone,markTone,browTone,rimColor;
float drawn(float d){float a=fwidth(d)*.8+1e-5;return smoothstep(-a,a,d);}
float dome(float x,float k){return pow(max(0.,1.-x*x),k);}
vec3 faceGlow;float faceWet;
void paintFace(inout vec3 skin){
  faceGlow=vec3(0.);faceWet=0.;
  vec3 p=vRest;
  if(p.z<.02)return;
  vec2 f=vec2(abs(p.x),p.y);
  float own=p.x<0.?-1.:1.,open=clamp(mien.x,0.,1.45),furrow=mien.y,raise=mien.z,mana=mien.w;
  // Skin: warmer at the cheek and the tip of the nose, cooler round the eye.
  skin=mix(skin,blushTone,.34*exp(-pow((f.x-.43)/.17,2.)-pow((f.y+.33)/.13,2.))+.14*exp(-pow(p.x/.07,2.)-pow((p.y+.34)/.06,2.)));
  skin=mix(skin,shadeTone,.30*smoothstep(.45,.85,f.x)+.16*smoothstep(-.62,-1.,p.y));
  vec2 e=(f-vec2(.352,-.085))/vec2(.168,.118);
  e.y-=.20*e.x-.10*furrow*(1.-e.x)*.5*-1.;
  float arch=dome(clamp(e.x,-1.,1.),.60),low=-.46*arch*(1.+.22*e.x),high=mix(low+.05,.96*arch*(1.-.16*e.x)*max(1.,open)-.16*max(0.,furrow-.3)*(1.-e.x),min(1.,open));
  float lid=mix(high,.34*(e.x-.80),smoothstep(.80,1.02,e.x));
  skin=mix(skin,shadeTone,.62*exp(-pow((e.x-.25)/.95,2.)-pow((e.y-lid-.22)/.42,2.))*step(lid-.1,e.y)+.22*exp(-pow((e.x-.1)/.8,2.)-pow((e.y-low+.22)/.26,2.))*step(e.y,low));
  float within=drawn(min(high-e.y,e.y-low))*step(abs(e.x),.995);
  if(within>0.){
    float shade=smoothstep(-.05,.62,high-e.y);
    vec3 c=mix(vec3(.30,.26,.34),vec3(.88,.86,.90),shade)*(1.-.28*smoothstep(.55,1.,abs(e.x)));
    vec2 g=(p.xy-vec2(own*.350,-.076)-look.xy*vec2(1.8,1.4))/.092;
    float d=length(g*vec2(1.,.93)),a=atan(g.y,g.x),iris=drawn(1.-d);
    float fibre=.5+.5*sin(a*34.+4.*sin(a*5.+2.)),hole=.34+.10*wet.w;
    vec3 i=mix(eyeCool*.95,eyeCool*.16,smoothstep(-.35,.95,g.y))*(.72+.48*fibre*smoothstep(.35,.75,d));
    i=mix(i,eyeHot,.62*smoothstep(.15,-.85,g.y)*smoothstep(1.,.5,d));
    i*=1.-.80*smoothstep(.80,.98,d);
    i*=smoothstep(hole-.05,hole+.07,d);
    float ring=exp(-pow((d-hole-.10)/.07,2.));
    c=mix(c,i,iris);
    faceGlow+=iris*within*(i*(.85+2.6*mana)+eyeHot*ring*(.16+1.5*mana));
    float big=drawn(.25-length(g-vec2(-.34,.40))),small=drawn(.12-length(g-vec2(.34,-.36)));
    c=mix(c,vec3(1.),max(big,small*.8));
    faceGlow+=vec3(1.,.98,.96)*within*(big*.95+small*.45);
    faceWet=max(faceWet,within);
    skin=mix(skin,c,within);
  }
  vec3 ink=mix(browTone*.22,vec3(.018,.012,.02),.6);
  float thick=.23*smoothstep(-1.05,-.1,e.x)*(1.-smoothstep(.98,1.36,e.x))+.035;
  float comb=.05*abs(fract(e.x*4.5)-.5)*smoothstep(.0,.8,e.x);
  float lash=drawn(min(e.y-lid+.045,lid+thick+comb-e.y))*step(-1.03,e.x)*step(e.x,1.34);
  float under=(1.-smoothstep(.02,.07,abs(e.y-low+.02)))*smoothstep(-.7,.2,e.x)*step(e.x,1.0)*.62;
  float crease=(1.-smoothstep(.015,.07,abs(e.y-lid-.40-.10*open)))*smoothstep(-.95,-.2,e.x)*(1.-smoothstep(.75,1.15,e.x))*.50;
  skin=mix(skin,ink,max(lash,max(under,crease)));
  float bx=(f.x-.355)/.205,inner=.5-.5*bx,by=.112+.040*dome(clamp(bx,-1.,1.),1.)-.020*bx-(.095*furrow-.018)*inner+.085*raise*inner;
  float brow=drawn(.030*(1.-.74*smoothstep(-.4,1.,bx))-abs(f.y-by))*step(abs(bx),1.)*(.90+.10*sin((f.x*1.7+f.y*2.4)*64.))*(1.-.35*smoothstep(.2,1.,bx));
  skin=mix(skin,browTone*.42,brow*.92);
  // Nose and mouth.
  skin*=1.-.55*exp(-pow((f.x-.050)/.020,2.)-pow((p.y+.378)/.011,2.));
  skin+=.10*exp(-pow((p.x-.012)/.020,2.)-pow((p.y+.305)/.030,2.));
  float w=.162*(1.+.14*look.w-.10*look.z),mx=p.x/w,my=p.y+.608-.042*look.w*mx*mx-.006*cos(mx*5.);
  if(abs(mx)<1.05){
    float body=dome(clamp(mx,-1.,1.),.75),gap=look.z*.072*dome(clamp(mx,-1.,1.),.55),top=gap*.30,bottom=-gap;
    float upper=drawn(min(my-top,top+.047*body*(1.-.26*exp(-mx*mx/.018))-my)),lower=drawn(min(bottom-my,my-bottom+.060*body));
    vec3 lip=lipTone*(.86+.3*smoothstep(-.06,.0,my));
    skin=mix(skin,lip*.86,upper*.90);skin=mix(skin,lip*1.12,lower*.86);
    float inMouth=drawn(min(top-my,my-bottom))*step(.004,gap);
    skin=mix(skin,mix(vec3(.10,.022,.028),vec3(.80,.77,.76),smoothstep(-.012,.004,my-top+.022)),inMouth);
    skin=mix(skin,lipTone*.22,(1.-smoothstep(.002,.009,abs(my-top)))*body*(1.-inMouth)*.85);
    float gloss=exp(-pow((p.x-.03)/.030,2.)-pow((my-bottom+.028)/.009,2.));
    skin+=.22*gloss;faceWet=max(faceWet,.55*(upper+lower));
  }
  // A mark of the order between the brows and one under each eye.
  vec2 m=p.xy-vec2(0.,.250);
  float gem=drawn(.052-abs(m.x)*1.9-abs(m.y)),frame=drawn(.080-abs(m.x)*1.9-abs(m.y))-drawn(.066-abs(m.x)*1.9-abs(m.y));
  float cut=drawn(.0065-abs(f.x-.350-.10*(f.y+.24)))*smoothstep(-.42,-.30,f.y)*step(f.y,-.215)+drawn(.005-abs(f.x-.405-.10*(f.y+.24)))*smoothstep(-.34,-.28,f.y)*step(f.y,-.225);
  float mark=max(max(gem,frame),cut);
  skin=mix(skin,markTone,mark*.8);
  faceGlow+=markTone*mark*(.55+1.6*mana);
  // Tears: a rim of water on the lid, a wet track and the drop that draws it.
  if(wet.x>.05){
    float run=wet.y>.01?wet.y:fract(wet.z*.17+.23*own),at=-.20-.72*run,x=f.x-.372-.018*sin(p.y*8.+own)-.10*(p.y+.2)*.3;
    float pool=(1.-smoothstep(.03,.12,abs(e.y-low-.05)))*step(abs(e.x),.98);
    float track=exp(-pow(x/.013,2.))*step(p.y,-.175)*smoothstep(at-.01,at+.05,p.y);
    float drop=1.-smoothstep(.016,.028,length(vec2(x,(p.y-at)*(p.y>at?.55:1.))));
    float water=max(pool*.8,max(track*.65,drop))*smoothstep(.05,.45,wet.x);
    skin=mix(skin,skin*.82+vec3(.05,.08,.10),water);
    faceWet=max(faceWet,water);
    faceGlow+=vec3(.55,.78,1.)*water*(.16+.55*drop+.35*pool)*(.5+.5*exp(-pow((x+.006)/.006,2.)));
  }
}
`

export function faceMaterial(look){
  const color=x=>({value:new T.Color(x)}),uniforms={mien:{value:new T.Vector4(1,.18,0,0)},look:{value:new T.Vector4()},wet:{value:new T.Vector4()},
    eyeCool:color(look.eye),eyeHot:color(look.eyeHot),lipTone:color(look.lip),shadeTone:color(look.shade),blushTone:color(look.blush),markTone:color(look.rune),browTone:color(look.hairColor),rimColor:color(look.rim)}
  const material=new T.MeshStandardMaterial({color:look.face,roughness:.52})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='attribute vec3 rest;varying vec3 vRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;')
    shader.fragmentShader=lines+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\npaintFace(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.10,faceWet);')
      // Skin never goes dead grey in the shade of a hood.
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float turned=1.-abs(dot(normal,normalize(vViewPosition)));
        totalEmissiveRadiance+=faceGlow+diffuseColor.rgb*vec3(.21,.165,.155)+diffuseColor.rgb*vec3(.30,.09,.05)*smoothstep(.25,.75,turned)*(1.-turned)+rimColor*.26*pow(turned,3.2);`)
  }
  material.customProgramCacheKey=()=>'mage-face'
  return {material,update(state={},time=0){
    const furrow=clamp(state.browFurrow??.18,0,1.25),mouth=clamp(state.mouth??0,0,1)
    uniforms.mien.value.set(clamp(state.eyeOpen??1,0,1.45),furrow,clamp(state.browRaise??0,0,1),clamp(state.manaSpark??0,0,1.2))
    uniforms.look.value.set(state.gazeX??0,state.gazeY??0,mouth*(state.talk?.55+.45*Math.sin(time*11)*Math.sin(time*6.1+1):1),clamp(state.smile??0,-1,1))
    uniforms.wet.value.set(clamp(state.tears??0,0,1),clamp(state.tearDrop??0,0,1),time,clamp(state.pupil??0,0,1))
  }}
}

// Hair on the skull. Its border is a hairline, cut in the material.
export function capGeometry(){
  const geo=new T.SphereGeometry(1.055,72,44),p=geo.attributes.position,uv=geo.attributes.uv,edge=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),comb=1+.010*Math.sin(a*31+Math.sin(y*4)*1.5),down=smoothstep(-y,.16,1),k=headRadius*comb*(1-.24*down*down)
    edge[i]=y-(.52-1.45*smoothstep(Math.abs(a),.62,1.70))
    p.setXYZ(i,x*k,y*headRadius*comb,z*k)
    uv.setXY(i,a/(Math.PI*2)+.5,.08+.24*(1-y)/2)
  }
  geo.setAttribute('edge',new T.BufferAttribute(edge,1))
  geo.computeVertexNormals()
  return geo
}

// Locks that fall from a parting over the forehead to the temples.
export function fringeGeometry(seed,part=.16,count=17){
  const roll=n=>{const x=Math.sin(n*91.7+seed*3.1)*43758.5453;return x-Math.floor(x)},rows=11,across=4,position=[],uv=[],index=[],at=new T.Vector3()
  const put=(polar,turn,r)=>{
    const s=Math.sin(polar),y=Math.cos(polar),down=smoothstep(-y,.16,1),narrow=1-.26*down*down
    return at.set(s*Math.sin(turn)*r*narrow,y*r-.06*down,s*Math.cos(turn)*r*(1-.05*down)).multiplyScalar(headRadius)
  }
  for(let n=0;n<count;n++){
    const f=n/(count-1)*2-1,end=f*1.42,side=end<part?-1:1,away=Math.min(1,Math.abs(end-part)/1.3),base=position.length/3
    const from=part+(end-part)*.30,last=1.12+.98*away**1.35+.16*(roll(n)-.5),wide=.150+.055*roll(n+7),lift=.060+.035*roll(n+3)
    for(let j=0;j<=rows;j++){
      const v=j/rows,polar=.30+(last-.30)*v,turn=from+(end-from)*v**.72+side*.10*Math.sin(v*Math.PI)*(.4+roll(n+11)),w=wide*Math.min(1,.45+1.9*v)*(1-v)**.55*(1-.1*v)+.004
      for(let i=0;i<=across;i++){
        const u=i/across*2-1,r=1.070+lift*Math.sin(v*2.5)*(1-.62*u*u)+.018*(n%3)+.030*v*v
        put(polar,turn+u*w/Math.max(.35,Math.sin(polar)),r)
        position.push(at.x,at.y,at.z)
        uv.push((n+.5+u*.32)/count*1.37+.11,.10+.74*v)
        if(j<rows&&i<across){const k=base+j*(across+1)+i;index.push(k,k+across+1,k+1,k+1,k+across+1,k+across+2)}
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
