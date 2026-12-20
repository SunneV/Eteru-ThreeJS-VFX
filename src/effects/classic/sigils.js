import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'

// Annuli are engraved in radial coordinates. The satellite sectors are
// transported in 3D so they visibly pass in front of and behind the face.
export function coronet({draw,glint,pool,push,root,child,opacity,filaments,suspension,recipe}){
  const {sin,cos,PI}=Math,halo=!!recipe.haloCoronet
  const crown=child(),plate=child(crown)
  const central=draw(new T.PlaneGeometry(5.42,5.42),`
    float az=atan(p.y,p.x+.00001);
    float phi=az/tau+.5;
    float parallax=.011*sin(az*7.+tm);
    float err=mist(vec2(az*3.-tm,r*13.)+variation);
    float slices=fract(phi*72.+.5)-.5;
    float dial=ink(r-.652,.007)+.83*ink(r-.691,.0024)+.47*ink(r-.619,.003);
    float engrave=ink(slices,.059)*smoothstep(.698,.71,r)*(1.-smoothstep(.74,.746,r));
    float lobe=fract(phi*12.+.5)-.5;
    float jewel=abs(lobe)*.32+abs(r-.725);
    float diamond=ink(jewel-.037,.004)+.81*(1.-smoothstep(.009,.013,jewel));
    float arch=length(vec2(lobe*.43,r-.545));
    float lattice=ink(arch-.132,.003)*smoothstep(.54,.65,r);
    float t=.5+.5*cos(phi*12.*tau);
    float flame=exp(-abs(lobe)*13.)*exp(-abs(r-.732)*(12.-4.*t));
    float shaft=ink(lobe*.3,.0028)*smoothstep(.73,.79,r)*(1.-smoothstep(.79,.871+.08*cos(4.*az),r));
    float dust=mist(vec2(az*16.,r*3.-tm*.44));
    float aura=exp(-abs(r-.662+parallax)*9.)*(.46+.47*err)*(.2+1.24*dust*dust);
    float pulse=pow(.5+.5*cos(az*3.-tm*2.7),15.);
    float planeLit=.28+.38*err+.71*pulse;
    float metal=.59*dial+.23*engrave+diamond*.58+.32*lattice+.21*shaft;
    float filigree=metal*(.69+.67*planeLit)+.18*flame;
    float thermal=filigree+.37*aura+.072*flame;
    col=mix(c0*.33,c1,.23+.61*sat(thermal));
    col=mix(col,c2,smoothstep(.22,.96,thermal))*(.42+.86*thermal);
    a=(.92*filigree+.45*aura+.29*flame)*(1.-smoothstep(.81,.985,r));
  `,{parent:plate,order:4})
  central.material.blending=T.AdditiveBlending
  const orbit=draw(new T.PlaneGeometry(5.16,5.16),`
    float ang=atan(p.y,p.x+.00001);
    float petal=cos(ang*6.);
    float theta=cos(ang*3.+tm*.67);
    float sweep=smoothstep(-.26,.4,theta);
    float spine=ink(r-.901,.004)+.43*ink(r-.873,.0019);
    float scallop=ink(r-.864-.029*petal,.0032);
    float inner=ink(r-.531,.0033)+.58*ink(r-.502,.0019);
    float soft=exp(-abs(r-.897)*44.);
    float pin=abs(fract(ang/tau*18.+.5)-.5);
    float key=ink(abs(r-.531)+pin*.17-.027,.004);
    float halo=.38*exp(-abs(r-.548)*11.)*pow(.5+.5*petal,6.);
    float trace=spine+.35*scallop+.29*soft;
    float heat=trace*sweep+inner*(1.-sweep)+key+halo;
    col=mix(c1,c2,sat(heat+.17))*1.12;
    a=.69*heat*(1.-smoothstep(.922,.99,r));
  `,{parent:plate,order:3})
  orbit.position.z=-.29
  orbit.material.blending=T.AdditiveBlending
  const n=halo?14:12
  const path=`
    vec4 evaluatePath(float t,float v,out float light){
      float a=strand.x+t*.56+(.74*v-.24);
      float crest=pow(bell(v),.7);
      float radius=(halo>.5?1.86:1.75)+.25*strand.z+.23*v;
      float elevation=halo>.5?.34*sin(3.*a+t*1.6)+.42*v:(.21+.53*strand.y)*crest*1.93;
      vec3 pos=vec3(radius*cos(a),radius*sin(a),elevation);
      if(halo<.5)pos.z+=.13*wind.y*v*v;
      float thickness=halo>.5?.032+.024*strand.z:.15;
      light=.53+.34*sin(t*2.4+strand.x*4.);
      return vec4(pos,thickness*crest);
    }
  `
  filaments({parent:plate,path,count:n,knots:32,spray:360,age:.89,speed:.52,
    data:i=>[i*2*PI/n,(i%3)*.5,sin(i*3.2),0],specs:{halo:+halo}})
  const light=glint(plate,0,0,.03,4.71,.26)
  const floor=pool(5.78,.056)
  if(halo){
    const lens=draw(new T.PlaneGeometry(3.21,4.89),`
      float cutoff=1.-smoothstep(.79,1.,r);
      float falloff=exp(-abs(p.x)*2.8);
      float rays=mist(vec2(p.x*24.+.14*sin(p.y+tm),p.y-tm*.27)+variation);
      float beam=pow(sat(rays*1.16),3.)*falloff*cutoff;
      col=mix(c0,c1,.19+.76*rays);
      a=.34*beam;
    `,{parent:crown,order:2})
    lens.material.blending=T.AdditiveBlending
    lens.position.y=-1.
    suspension(root,0,310)
  }
  push(t=>{
    crown.position.y=(halo?2.74:2.08)+.12*sin(t*1.31)
    plate.rotation.x=(halo?-.36:-PI*.49)+.11*sin(t*.71)
    plate.rotation.y=halo?.27*sin(t*.72):0
    central.rotation.z=.19*t
    orbit.rotation.z=-.31*t
    orbit.rotation.x=.18*sin(t*1.72)
    opacity(floor,.71+.14*sin(t*1.71))
    opacity(light,.35+.23*sin(t*1.96))
  })
}

// A ground telegraph. Its soft peripheral wash extends past the nominal
// dangerous rectangle without compromising the readability of its boundary.
export function telegraph({draw,filaments,root,push,recipe}){
  const lane=draw(new T.PlaneGeometry(3.84,8.36),`
    vec2 g=p*vec2(1.92,4.18);
    vec2 q=abs(g)-vec2(.879,2.93);
    float d=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-.14;
    float w=clamp(fwidth(d),.004,.12);
    float line=ink(d,.019+.14*w);
    float track=ink(d+.132,.006+.11*w);
    float field=1.-smoothstep(-.27,.0,d);
    float misty=mist(vec2(g.x*4.2,g.y*1.6+tm*.91));
    float index=g.y*1.11-tm*1.84;
    vec2 shaft=vec2(abs(g.x),fract(index+.5)-.5);
    float sd=shaft.y+.53*shaft.x-.22;
    float arrow=ink(sd,.051)*(1.-smoothstep(.47,.59,shaft.x));
    float tip=ink(sd+.156,.018)*(1.-smoothstep(.29,.49,shaft.x));
    float fire=exp(-abs(sd)*7.4)*(1.-smoothstep(.34,.61,shaft.x));
    float trackMarks=ink(fract(g.y*5.)-.5,.066)*ink(abs(g.x)-.927,.022);
    float phase=fract(tm*.56);
    float front=exp(-abs((.5+.16*g.y)-phase)*14.);
    float edge=exp(-abs(d)*6.)*(.5+.8*misty);
    float spill=exp(-abs(d)*3.)*misty;
    float light=line+.31*track+.58*trackMarks+.34*edge;
    float body=(.44*arrow+.36*tip+.31*fire+.26*front)*(.78+.51*front);
    float heat=light+.43*spill+field*body;
    col=mix(c0*.66,c1,.12+.73*sat(heat));
    col=mix(col,c2,.64*smoothstep(.42,1.39,heat))*(.67+.94*heat);
    a=(.29*field+.47*misty*field+heat)*(1.-smoothstep(.78,.97,max(abs(p.x),abs(p.y))));
  `,{parent:root,order:2})
  lane.rotation.x=-Math.PI*.5
  lane.position.y=.069
  const rim=draw(new T.PlaneGeometry(1,1),`
    float w=exp(-abs(p.y+1.)*1.9);
    float n=mist(vec2(p.x*27.-tm*1.9,p.y*1.8-tm));
    col=mix(c0*.61,c1,n);
    a=.73*w*n*(1.-smoothstep(.76,1.,abs(p.x)));
  `,{parent:root,order:3})
  rim.scale.set(6.6,1.23,1)
  rim.position.set(1.009,.67,0)
  rim.rotation.y=-Math.PI*.5
  const other=new T.Mesh(rim.geometry,rim.material).copy(rim)
  other.position.x=-1.009
  root.add(other)
  filaments({parent:root,path:`
    vec4 evaluatePath(float t,float u,out float light){
      float q=fract(t*.79+strand.y);
      float f=q-u*.23;
      float drift=.13*sin(3.3*f+4.*strand.z+t*2.);
      vec3 pos=vec3(strand.x*(1.027+drift),.14+.24*bell(q)*strand.z,5.83*(.5-f));
      light=.61*bell(q)*smoothstep(.0,.11,f);
      return vec4(pos,.048*bell(u));
    }`,count:12,knots:23,spray:215,age:.54,speed:.74,
    data:i=>[i%2===0?1:-1,i/12,Math.sin(i*7.9)*.5+.5,0]})
  push(t=>{
    lane.scale.x=.22+.78*T.MathUtils.smoothstep(t/(recipe.duration||2),0,.21)
    rim.position.x=lane.scale.x*1.009
    other.position.x=-rim.position.x
  })
}

// A cylindrical inscription carried on separated slabs of light. Geometry is
// generated from a single quad and static instances, including restoration
// crosses, so the ascent remains smooth at very low LOD.
export function inscription({draw,parent,recipe,hash,heal=false,up=false}){
  const count=heal?11:up?15:19
  const n=Math.max(5,Math.round(count*(.37+.63*(recipe.density||1))))
  const glyphs=instancedFromOwned(new T.PlaneGeometry(1,1))
  const parameters=new Float32Array(n*4)
  glyphs.instanceCount=n
  for(let i=0;i<n;i++)parameters.set([i/n,hash(i+412),hash(i+19),hash(i+54)],i*4)
  glyphs.setAttribute('signature',new T.InstancedBufferAttribute(parameters,4))
  const pattern=draw(glyphs,`
    vec2 g=abs(p);
    float phase=vp.x;
    float variant=floor(7.*vp.y);
    float feather=max(.032,.72*fwidth(p.y));
    float thin=.034+.023*mode;
    float body=ink(g.x,thin)*(1.-smoothstep(.51,.57,g.y));
    float limb=ink(p.y-.047*variant+.61*g.x,thin)*(1.-smoothstep(.37,.45,g.x));
    float loop=ink(.76*g.x+abs(p.y-.17)-.29,thin);
    float base=ink(.84*g.x+abs(p.y+.34)-.17,thin);
    float gem=ink(length(vec2(p.x,p.y-.57))-.084,thin);
    float prong=ink(.84*g.x+abs(p.y)-.42,thin)*(1.-smoothstep(.09,.18,abs(p.y)));
    float radial=ink(r-.696,.021);
    float power=step(.51,vp.z);
    float rune=body;
    if(variant<1.5)rune+=limb+base+.41*radial;
    else if(variant<3.5)rune+=loop+base+.34*radial;
    else if(variant<4.5)rune+=prong+gem;
    else rune+=loop+.41*gem+.81*prong;
    if(isHeal>.5){
      float d=min(max(g.x-.132,g.y-.49),max(g.x-.49,g.y-.132));
      rune=1.-smoothstep(-feather,feather,d);
      rune+=.51*ink(r-.68,.021)*power;
    }
    float halo=exp(-r*r*5.);
    float beat=.63+.37*sin(phase*6.28+tm*2.9);
    col=mix(c1,c2,sat(.25+beat*.38+.33*rune))*(.81+.69*beat);
    a=(.61*sat(rune)+.29*halo)*(1.-smoothstep(.73,.96,r));
  `,{parent,order:5,vertex:`
    float age=fract(signature.x+tm*(isHeal>.5?.47:.21));
    float angle=6.283185*signature.x+tm*.52;
    float radius=raised>.5?2.54:1.97;
    float wave=.78+.22*sin(4.*angle+tm*1.3);
    float rise=raised>.5?.24+.31*sin(3.*angle-tm):.53+.12*sin(2.*angle+tm*.61);
    float size=raised>.5?.63:.54;
    if(isHeal>.5){
      float lift=age*age*(3.-2.*age);
      radius=.73+.63*signature.z+.33*lift;
      rise=.13+4.38*lift;
      angle+=.47*sin(age*4.73+signature.z*6.28);
      size=.51+.36*signature.y;
      vis=sin(3.14159*age);
    }
    vec3 loc=vec3(cos(angle)*radius,rise,sin(angle)*radius);
    vec3 side=vec3(-sin(angle),0.,cos(angle));
    vec3 upwards=vec3(.0,1.,.0);
    if(isHeal>.5){
      loc.xz+=wind*(.11*age*age);
      side=vec3(cos(angle*.36),0.,sin(angle*.36));
    }
    if(raised>.5)upwards=vec3(cos(angle),0.,sin(angle));
    loc+=size*(position.x*side+position.y*upwards);
    vis*=wave;
    vp=signature.xyz;
    mv=modelViewMatrix*vec4(loc,1.);
  `,attrs:'attribute vec4 signature;uniform float isHeal,raised;',extra:{isHeal:{value:+heal},raised:{value:+up}}})
  pattern.frustumCulled=false
  pattern.material.blending=T.AdditiveBlending
  return pattern
}
