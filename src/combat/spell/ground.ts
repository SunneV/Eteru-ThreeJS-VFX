import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {glory} from './aureole.js'
import {layer,premultiplied} from './table.js'

// What a cast does to the floor under the caster. q lies in the unit disc,
// grow goes from 0 to 1 while the power comes in, out1 from 0 to 1 after it
// has left, clock is the time. Answers in light and in darkness.
const floors={
  // The floor catches fire from the rim inwards: tongues lie flat on it.
  fire:`
    float bend=a+.55*sin(r*7.-clock*2.6+seed)*.35,lick=noise(vec2(cos(bend),sin(bend))*4.3+vec2(seed,r*2.2+clock*1.9));
    float fine=noise(vec2(cos(bend),sin(bend))*13.+vec2(-seed,r*5.+clock*3.6));
    float edge=mix(.3,.86,grow)*(.72+.5*lick),n=.62*lick+.38*fine;
    float hair=noise(vec2(cos(bend),sin(bend))*31.+vec2(seed,r*3.+clock*4.));
    float d=(1.-smoothstep(edge*.45,edge,r))*smoothstep(edge*.2,edge*.7,r)-(1.-n*.8-hair*.2)*.78-out1*.8;
    float body=smoothstep(0.,.14,d),hot=smoothstep(.06,.4,d);
    float coal=pow(noise(at*9.+seed),4.)*(1.-smoothstep(edge*.7,edge,r));
    light=mix(uBody*.6,uEdge,hot*(.4+.6*hair))*body*(.55+.5*hair)+uCore*hot*hot*hair*.4+mix(uBody,uEdge,.4)*coal*1.5*(1.-out1);
    dark=(1.-smoothstep(edge*.6,edge*1.08,r+.12*(fine-.5)))*.62*(1.-out1);`,
  // Frost creeps out of the feet in feathers and stops at the power's end.
  ice:`
    float creep=mix(.06,.95,grow)*(.78+.36*noise(vec2(cos(a),sin(a))*3.+seed)),plume=0.,w=.62;
    vec2 s1=at*1.7+seed;
    for(int i=0;i<3;i++){
      float n=noise(vec2(cos(a),sin(a))*(4.+3.5*float(i))+(noise(s1)-.5)*1.3+r*.8);
      plume+=w*pow(max(0.,1.-abs(n*2.-1.)),7.);s1=s1*2.1+3.7;w*=.6;
    }
    float in1=1.-smoothstep(creep*.7,creep,r),front=exp(-abs(r-creep*.88)*22.)*(1.-smoothstep(.85,1.,grow));
    float keep=step(out1,.12+.9*noise(at*2.3+seed)+.25*(plume-.4));
    light=(mix(uBody*.6,uEdge,plume)*(.12+.85*plume)*in1+uCore*(plume*plume*.35*in1+front*.4*plume))*keep;
    dark=in1*(.25+.35*plume)*keep;`,
  // The dust is combed round the feet. Nothing is drawn, only moved.
  wind:`
    float coil=a+2.3*log(.12+r)-clock*2.8*(1.+grow),comb=noise(vec2(cos(coil),sin(coil))*7.+seed);
    float thin=noise(vec2(cos(coil),sin(coil))*21.+vec2(seed,r*2.));
    float lane=smoothstep(.2,.42,r)*(1.-smoothstep(.55,1.,r+.2*(comb-.5)));
    float line=smoothstep(.5,.85,comb*.62+thin*.45)*lane*grow*(1.-out1);
    light=mix(vec3(.24,.23,.19),uEdge*.7,.4)*line*(.6+.8*thin);dark=line*.4;`,
  // The same glory as in the air, laid into the floor ray by ray.
  light:`
    vec4 g=glory(q*1.02,seed,grow,clock*.22,.6+.8*grow);
    float leave=smoothstep(out1*1.25-.2,out1*1.25,r);
    light=g.rgb*.72*leave*(.45+.75*grow);dark=g.a*.8*leave;`,
  // Silver water: the tide comes in with the power and shows one moon in it.
  lunar:`
    float tide=mix(.2,.92,grow)*(1.-.6*out1),wave=0.;
    // Sickles, never whole rings: each lip is broad on one side and gone on
    // the other.
    for(int i=0;i<3;i++){
      float k=float(i),side=max(0.,cos(a-clock*(.9-.5*k)-k*2.4-seed));
      float thick=.2*side*side*(1.-.25*k),ring=tide*(1.-.26*k)-.09*(1.-side);
      float d=(ring-r)/max(.004,thick);
      wave=max(wave,smoothstep(-.06,.03,d)*exp(-max(0.,d)*2.6)*smoothstep(.1,.7,side)*(1.-.22*k));
    }
    float glass=(1.-smoothstep(tide*.85,tide,r)),drift=noise(at*1.3+seed+clock*.3);
    // Moonlight on water lies in long broken lines, bent by the swell.
    float shine=.6*noise(vec2(at.x*1.1+clock*.5+drift*2.,at.y*5.+drift*4.+seed))+.4*noise(vec2(at.x*2.9-clock*.4,at.y*11.+drift*7.));
    light=(uEdge*.75+uCore*.55)*wave*(1.-out1)+uBody*glass*(.1+.3*smoothstep(.5,.78,shine))*(1.-out1);
    dark=glass*.5*(1.-out1);`,
  // The floor is taken away. What glows runs towards the feet.
  eclipse:`
    float coil=a+1.7*log(.1+r)+clock*1.1,pull=noise(vec2(cos(coil),sin(coil))*5.+seed),fine=noise(vec2(cos(coil),sin(coil))*16.+seed*2.);
    float hole=mix(.08,.6,grow)*(.86+.3*pull)*(1.-out1),flow=noise(vec2(r*7.+clock*5.+pull*5.,seed));
    float streak=pow(.6*pull+.5*fine,3.2)*3.*(.4+.9*flow)*smoothstep(hole*.95,hole*1.1,r)*(1.-smoothstep(.55,1.,r+.2*(fine-.5)));
    float rim=exp(-abs(r-hole)*(26.+12.*fine))*(.3+1.3*pull*pull);
    light=(mix(uBody,uEdge,streak)*streak+mix(uBody,uEdge,pull)*rim*1.5+uCore*rim*rim*.5)*grow*(1.-out1);
    dark=max(smoothstep(hole*1.03,hole*.92,r),.55*(1.-smoothstep(.5,1.,r)))*min(1.,grow*3.)*(1.-out1);`
}

// The same drawing also hangs in the sky, as the hole a pillar comes through,
// and stands upright as the door somebody steps out of.
const hangs={sky:'Gate in the sky',door:'Passage'}
export function createGround(group,uniforms,tones,skin,{order=1,span=.5,sky=false,door=false}={}){
  const material=fxMaterial({...premultiplied,uniforms:{...uniforms,...tones,uClock:{value:0},uGrow:{value:new T.Vector4(0,0,2,0)}},
    fragmentChunks:['hash21_a','noise2d'],...(sky||door?{}:{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
    vertex:`
      uniform vec3 uFeet;
      uniform vec4 uGrow;
      varying vec2 q;
      ${door?'uniform vec3 uFace;':''}
      void main(){
        q=position.xz;
        ${door?`vec3 side=normalize(cross(vec3(0.,1.,0.),uFace));
        gl_Position=projectionMatrix*viewMatrix*vec4(uFeet+(side*q.x*.72+vec3(0.,1.,0.)*q.y)*uGrow.z,1.);
        return;`:''}
        gl_Position=projectionMatrix*viewMatrix*vec4(uFeet.x+q.x*uGrow.z,${sky?'uFeet.y':(floorY+.014).toFixed(4)},uFeet.z+q.y*uGrow.z,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform vec4 uGrow;
      uniform float uClock;
      varying vec2 q;
      ${skin==='light'?glory:''}
      void main(){
        float r=length(q);
        if(r>=1.)discard;
        float a=atan(q.y,q.x),grow=uGrow.x,out1=uGrow.y,seed=uGrow.w,clock=uClock,dark=0.;
        vec2 at=q*uGrow.z;
        vec3 light=vec3(0.);
        ${floors[skin]}
        float hem=1.-smoothstep(.9,1.,r);
        gl_FragColor=vec4(light*hem,clamp(dark,0.,1.)*hem);
        if(gl_FragColor.a<.003&&max(light.r,max(light.g,light.b))<.003)discard;
      }`})
  const mesh=layer(group,hangs[sky?'sky':door?'door':'']??'Ground under the cast',new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),material,order)
  const {uGrow,uClock}=material.uniforms
  // grow: 0..1, after: seconds since the release (negative before it).
  function update(t,grow,after,radius,seed){
    const out=after<=0?0:Math.min(1,after/span)
    mesh.visible=grow>.004&&out<1
    if(!mesh.visible)return
    uGrow.value.set(grow,out,radius,seed%97*.13)
    uClock.value=t
  }
  return {mesh,update}
}
