import {polar as glslPolar,frostHash21,frostNoise,frostCloud,hash11_volley} from '../../core/glsl/index.js'
import {flightCurve} from '../ballistics/plan.js'

const common=`
    uniform vec3 c0,c1,c2;
    uniform vec2 wind;
    uniform float clock,start,gap,duration,number,formation,chaos,variant,seed;
    const float tau=6.28318530718;
    ${hash11_volley}
    ${glslPolar}
    varying vec2 coord;
    varying vec3 vLocal,vEye,vNormal;
    varying vec4 vState;
    varying float vis,age0;
  `

export function volleyShaders(r,{guide,gates,film}){
  const [cvA,cvB,cvC]=flightCurve(r).map(n=>n.toFixed(5))
  const paths=`
    attribute vec4 originData,bendA,bendB,endData;
    #ifdef ACTION_ENDPOINTS
      attribute vec4 actorOrigin,actorTarget;
    #else
      const vec4 actorOrigin=vec4(0.), actorTarget=vec4(0.);
    #endif
    attribute float index0;
    attribute vec4 glyph;
    float dt,phase,seq=0.,angle=0.,bias=0.,norm,unit,charge,life,impact,archetype;
    vec3 authored(float t){
      float curve=4.*t*(1.-t);
${guide?`
      float extra=max(0.,t-1.);t=min(1.,t);curve=max(.0,curve);
      float g=1.-t;
      vec3 p=originData.xyz*(g*g*g)+bendA.xyz*(3.*g*g*t)+bendB.xyz*(3.*g*t*t)+endData.xyz*(t*t*t);
      p+=normalize(endData.xyz-bendB.xyz)*extra*8.;
      float phi=angle+tau*t*bendB.w;
      p.x+=.019*wind.x*curve;
      p.y+=curve*(sin(phi)*bendA.w+.047*chaos*sin(8.7*t+seq*13.));
      p.z+=curve*(cos(phi)*bendA.w+.027*wind.y);
    `:`
      float lift=.88+.16*mod(variant,5.);
      vec3 p;
      // Casting hand on the left. The camera sees the entire ballistic arc.
      if(formation<.5){
        p=vec3(mix(-3.17,3.01,t)-.21*abs(bias)*t,
          1.77+lift*curve+(1.46*t+.26)*bias,
          (.24+.86*t)*sin(angle));
      }else if(formation<1.5){
        p=vec3(mix(-3.21,3.08,t),mix(1.84,.39,t)+lift*curve,0.);
        p.y+=bias*(.97-.48*t);
        p.z+=sin(angle)*.52;
      }else if(formation<2.5){
        float a=angle+t*tau*(1.15+.16*mod(variant,4.));
        vec2 loop=polar(a)*(.6+.49*curve);
        p=vec3(mix(-3.13,3.11,t),1.87+.64*curve+loop.y,loop.x);
      }else if(formation<3.5){
        p=vec3(2.94*bias-1.42*(1.-t)+.67*curve,
          5.38*(1.-t)+.19+.26*curve,
          .99*sin(angle)+.48*cos(angle+2.2*t)*curve);
        p.x=clamp(p.x,-3.84,3.84);
      }else if(formation<4.5){
        float a=angle+t*5.7;
        p=vec3(mix(-3.01,2.93,t)+.45*sin(a*1.63)*curve,
           mix(2.36,1.39,t)+.7*curve+sin(a)*(1.-t)*1.62,
           cos(a)*1.62*(1.-t));
      }else{
        float a=angle-2.95*smoothstep(0.,.61,t);
        float radius=1.81*(1.-smoothstep(.22,1.,t));
        p=vec3(cos(a)*radius+mix(-.75,2.48,smoothstep(.13,1.,t)),
          mix(2.42,.84,smoothstep(.16,1.,t))+sin(a)*radius,
          sin(a+.83)*.72*curve+.4*bias);
      }
      ${gates?`
        float totalCols=min(5.,number);
        float row=step(4.5,seq);
        float cols=row>.5?number-5.:totalCols;
        float offset=seq-row*5.-.5*(cols-1.);
        float pitch=offset/max(1.,.5*(cols-1.));
        float crown=number>5.?3.88-row*1.83:3.31;
        float span=offset*min(1.71,6.42/max(1.,cols-1.));
        vec3 portal=vec3(span,crown-.42*pitch*pitch,-1.58+.21*abs(pitch));
        vec3 target=vec3(-2.87+2.42*bias,.29+.57*abs(sin(angle)),1.71);
        if(formation<.5)target.x=2.73*bias-.83;
        else if(formation<1.5)target.x=-.41+1.36*bias;
        else if(formation<2.5)target=vec3(-1.32,.19,1.76);
        else if(formation<3.5)target.x=span-1.47;
        else if(formation<4.5)target.x=.34*bias;
        else target.x=-2.24*bias;
        p=mix(portal,target,t);
        vec2 swirl=polar(angle+t*tau*1.4);
        if(formation>1.5&&formation<2.5)p.xy+=swirl*curve*.54;
        if(formation>3.5)p.xz+=swirl*curve*.48;
        p.x-=curve*(.54+.19*cos(angle));
        p.y+=curve*.26;
      `:''}
      float speed=.014+.007*mod(variant,3.);
      float scatter=hash(seq+seed*3.47);
      p.yz+=(vec2(scatter,hash(14.1+seq))-.5)*curve*.73;
      if(variant==17.)p.yz+=polar(2.1*angle+t*8.7+seed)*curve*.64;
      if(variant==26.)p.y-=.72*curve*(.59+scatter);
      if(variant==20.)p.z+=curve*.54*sin(seq*3.74+seed+t*3.14159);
      p.xz+=wind*(speed*t*t+.029*curve);
      p.xz=clamp(p.xz,vec2(-3.92,-1.97),vec2(3.92,1.97));
      p.y+=chaos*.071*sin(8.7*t+seq*13.+variant)*curve;
    `}
      return p;
    }
    vec3 travel(float t){
      vec3 p=authored(t);
      if(actorTarget.w>.5){
        // Keep the formation's bend relative to its original chord. The two
        // new endpoints are the actual socket at release and torso at impact.
        vec3 a=${guide?'originData.xyz':'authored(0.)'};
        vec3 b=${guide?'endData.xyz':'authored(1.)'};
        vec3 offset=p-mix(a,b,t);
        float rise=4.*t*(1.-t);
        offset.y=max(.17*rise,offset.y+.41*rise);
        return mix(mix(a,actorOrigin.xyz,actorOrigin.w),actorTarget.xyz,t)+offset;
      }
      // Rejoin the authored formation gradually. The impact and ricochet stay fixed.
      return mix(p,actorOrigin.xyz,actorOrigin.w*(1.-smoothstep(0.,.54,t)));
    }
    float progress(float u){
      ${guide?'if(u>1.&&endData.w>.5)return 1.+(u-1.)*1.41;':''}
      float h=sat(u);
      return h*(${cvA}+h*(${cvB}+h*${cvC}));
    }
    vec3 forward(float at){
      vec3 delta=travel(${guide?'endData.w>.5?at+.002:min(at+.002,1.)':'min(at+.002,1.)'})-travel(max(at-.002,0.));
      if(dot(delta.xy,delta.xy)<1e-12)delta.x=.00001;
      return normalize(delta);
    }
    void schedule(){
      seq=index0;
      bias=number>1.?2.*index0/(number-1.)-1.:0.;
      angle=index0*tau/number+.16*variant;
      norm=max(.12,duration-start-gap*(number-1.));
      dt=(clock-start-originData.w)/norm;
      phase=progress((dt-.184)/.515);
      charge=smoothstep(.0,.158,dt)*(1.-smoothstep(.18,.263,dt));
      impact=sat((dt-.699)/.301);
      life=smoothstep(.016,.14,dt)*(1.-smoothstep(.699,.756,dt));
      ${gates?`
        float castTime=(clock-start)/norm;
        life=smoothstep(.013,.16,castTime-seq*.004)*(1.-smoothstep(.699,.756,dt));
        charge*=.24;
      `:''}
      ${guide?'if(endData.w>.5){impact=0.;life=smoothstep(.016,.14,dt)*(1.-smoothstep(.88,.993,dt));}':''}
      unit=max(.515,1.12-.41*sqrt((number-1.)/9.));
      archetype=hash(seq+variant);
      vState=vec4(phase,charge,impact,archetype);
      age0=dt;
      coord=uv;
      vis=1.;
      vLocal=position;vNormal=normal;vEye=position;
    }
  `
  const shade=`
    ${frostHash21}
    ${frostNoise}
    ${frostCloud}
    vec3 heat(float v){
      ${r.style==='toon'?'v=floor(v*4.)*.25;':''}
      vec3 ramp=mix(c0,c1,smoothstep(.05,.56,v));
      ramp=mix(ramp,c2,smoothstep(.51,1.02,v));
      ramp=mix(ramp,vec3(1.),smoothstep(.87,1.5,v)*.41);
      return ramp*(.46+smoothstep(.06,.68,v)*.69+${film?'3.71':'1.1'}*smoothstep(.71,1.74,v));
    }
  `
  return {common,paths,shade}
}
