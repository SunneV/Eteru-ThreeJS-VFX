import {grain as glslGrain} from '../../core/glsl/noise.js'
import {fxMaterial} from '../../core/material.js'
import {LIMIT} from './plan.js'
import * as T from 'three'

const fieldInlay=(type) => type===1?`
        m=.34*grid+.066*fine+.045*rnd+.088*pow(1.-sat(border*2.),5.);
        float relay=smoothstep(.86,1.,sin(tick*5.-3.2*r+5.1*rnd));
        m+=relay*(.052+.41*grid);
        ornament=.25*step(.91,rnd)*ink(length(hex)-.3,.018);
      `:type===2?`
        m=.028*grid+.045*pow(.5+.5*sin(P.x*5.-3.*P.y+v0*.5),7.)+.135*pow(.5+.5*cos(P.x-1.6*P.y),53.);
        float facets=grain(P*1.72+v0*.62);
        m+=.096*exp(-abs(facets-.51)*21.)+.036*facets;
        ornament=.4*ink(clip+.21,.006)+.09*ink(clip+.27,.003);
      `:type===3?`
        float tile=abs(fract(a*4.45634)-.5);
        float glyph=abs(tile-.22)+abs(r-1.93)*1.1;
        m=.46*ink(glyph-.116,.009)+.23*ink(r-1.74,.01)+.37*ink(r-2.12,.01)+.09*grid;
        float seal=cos(6.*a+tick*1.28)*.39+1.23;
        ornament=.68*ink(r-seal,.011)+.36*ink(r-.55,.016);
        vec2 filigree=vec2(abs(fract(a*.95493+tick*.03395)-.5),r);
        ornament+=.34*ink(abs(filigree.x*.72)+abs(r-.67)-.34,.009);
      `:type===4?`
        float iceVein=grain(P*2.7+v0*1.47);
        m=.071+.16*pow(v1,3.)+.57*ink(iceVein-.44,.018)+.12*grid+.22*pow(1.-sat(-clip*1.8),4.);
        m+=.19*pow(sat(1.-abs(iceVein-.39)*4.),3.);
        ornament=.09*pow(abs(sin(17.*P.y+18.*iceVein)),9.);
      `:`
        float strands=abs(fract(P.x*2.+P.y+v0*.14)-.5);
        float crossbar=abs(fract(P.x*2.-P.y-v0*.14)-.5);
        m=.14*ink(strands,.012)+.23*ink(crossbar,.009)+.035*fine;
        ornament=.46*ink(strands+crossbar-.113,.022);
      `

const contactResponse=`float loss=0.,shock=0.,sizzle=0.,scar=0.,pulse=0.;
      float arcLight=0.,incoming=0.,feedback=0.,breach=0.;
      float arrivalWidth=.102*base;
      float cellWidth=max(.006,.82*fwidth(r));
      float reachSquared=reach*reach;
      float arcWidth=.014+cellWidth;
      float seamWidth=.004+cellWidth;
      float forkWidth=.006+cellWidth;
      float rippleGrain=.7*v0+.52*v1;
      for(int i=0;i<${LIMIT};++i){
        if(float(i)>=amount)break;
        vec4 eventData=contacts[i];
        float age=tick-eventData.z;
        if(age< -arrivalWidth)break;
        vec2 vec=P-eventData.xy;
        float r2=dot(vec,vec),u=r2/reachSquared;
        float radius=sqrt(r2);
        // A contracting iris catches reflected light from the approaching
        // tip. No fracture, recoil or integrity update until actual impact.
        if(age<0.){
          float t=-age/arrivalWidth;
          float d=abs(radius-(.14+1.12*t));
          incoming+=(1.-t)*(exp(-d*32.)*.91+exp(-d*7.)*.28+grid*exp(-r2*2.7));
          continue;
        }
        float one=power*exp(-1.42*u)*exp(-age*repair);
        loss+=one;
        if(eventData.w>63.){
          float hole=(.14+.24*smoothstep(.0,.16,age))*(1.-.49*smoothstep(.19,.62,age));
          breach=max(breach,(1.-smoothstep(hole*.72,hole,u))*exp(-repair*age*2.7));
        }
        if(age<.68){
          float front=age*6.92;
          float first=abs(radius-front),second=abs(radius-.66*front);
          feedback+=exp(-age*3.4)*exp(-first*1.62);
          float damper=exp(-age*5.62);
          shock+=damper*(1.31*exp(-first*28.)+.57*exp(-second*18.));
          float strobe=abs(second-.18*v0-.041*v1);
          arcLight+=exp(-strobe/arcWidth)*exp(-age*3.44);
          arcLight+=exp(-abs(radius-front-.11*v1)*8.)*damper*rippleGrain;
          pulse+=damper*exp(-r2*7.9)*1.84;
          sizzle+=grid*exp(-first*5.82)*damper*1.53;
        }
        if(u<3.86){
          float dir=atan(vec.y,vec.x+.0001);
          float angle=dir*1.59155+eventData.w*.578+.25*v1+v0*.61+.068*sin(37.*radius);
          float fissure=abs(fract(angle)-.5)*radius;
          float fork=abs(fract(angle+.36*v0+.097*sin(radius*24.))-.5)*radius;
          float seam=exp(-fissure/seamWidth)+.39*exp(-fork/forkWidth);
          scar+=one*3.12*seam*smoothstep(.0,.08,age-.057*radius);
        }
      }`

export function fieldMaterial(uniforms,s,{square,type,simple}){
  return fxMaterial({uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:false,toneMapped:false,fragmentChunks:['sat','hash21_e'],vertex:`
    varying vec2 P;
    varying float edgeLight;
    void main(){
      P=(uv-.5)*4.72;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      edgeLight=pow(1.-clamp(abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz))),.0,1.),2.);
      gl_Position=projectionMatrix*mv;
    }`,fragment:`
    varying vec2 P;
    varying float edgeLight;
    uniform vec4 contacts[${LIMIT}];
    uniform float tick,amount,power,repair,reach,base;
    uniform vec3 tint,wound,white;
    ${glslGrain}
    float ink(float d,float w){
      float a=max(.001,.7*fwidth(d));
      return (1.-smoothstep(max(.0,w-a),w+a,abs(d)))*min(1.,1.98*w/a);
    }
    float gleam(float d,float w){return w/(abs(d)+w);}
    void main(){
      // Build the field from its natural boundary inwards. Only optics
      // animate. The physical face stays fixed for picking and ballistics.
      float r=length(P),a=atan(P.y,P.x+.00001);
      vec2 q=abs(P)-vec2(2.07);
      float clip=${square?'length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-.28':'r-2.345'};
      if(clip>.001)discard;
      vec2 pq=P*${type===5?'4.2':'3.19'};
      vec2 cell=vec2(1.,1.7320508);
      vec2 h1=mod(pq,cell)-.5*cell,h2=mod(pq+.5*cell,cell)-.5*cell;
      vec2 hex=dot(h1,h1)<dot(h2,h2)?h1:h2;
      vec2 center=pq-hex;
      float rnd=hash(floor(center*3.1));
      vec2 d=abs(hex);
      float border=.5-max(d.x,dot(d,vec2(.5,.8660254)));
      float grid=ink(border,.009);
      float fine=ink(border-.078,.005);
      float v0=grain(P*6.6);
      float v1=${simple?'v0':'grain(P*21.+v0*1.72)'};
      float ornament=0.;
      float m=0.;
      ${fieldInlay(type)}
      float rim=ink(clip+.036,.019)+.41*ink(clip+.128,.008)+.24*gleam(clip+.05,.052);
      rim+=step(-.166,clip)*step(.77,fract((a+3.141592)*15.2789))*.27;
      ${contactResponse}
      float broken=loss+(.106*v1+.052*rnd-.079)*min(1.,loss);
      float lip=exp(-abs(broken-1.)*15.);
      float torn=max(smoothstep(.968,1.031,broken),breach*smoothstep(.48,.82,loss));
      float energy=max(.0,1.-loss);
      float edge=rim+ornament;
      // Opposite travelling sweeps partition the rim into a luminous rail
      // and a denser inner seal, with highlights relayed from each hit.
      float hotArc=pow(.5+.5*cos(a*3.+tick*2.63),10.);
      float trail=exp(-abs(clip+.075)*7.)*(.25+hotArc);
      float depth=exp(-abs(clip+.22)*5.);
      float reflectBand=exp(-abs(dot(P,vec2(.55,.835))+sin(tick*1.34)*2.1)*6.);
      float activation=smoothstep(.0,.187,tick/base);
      float arrival=2.85*activation;
      float scan=exp(-abs(clip+arrival)*12.)*(1.-activation);
      float engage=smoothstep(.0,.1,activation)*(.12+.88*smoothstep(.0,.36,clip+arrival+.16));
      float glow=.109+edge*.79+.47*edgeLight+1.24*m;
      float fracture=sat(scar+lip+(1.-energy)*grid*.82);
      vec3 ice=tint*(.31+glow*.84)+vec3(.016,.038,.071);
      vec3 col=mix(ice,vec3(.012,.009,.038),sat(loss)*.88);
      col+=tint*(shock+sizzle)*.94+vec3(.73,.92,1.)*rim*.39;
      col+=mix(wound,white,.43)*(fracture*1.17+min(.9,pulse));
      col+=white*min(1.05,shock)*.41;
      col+=tint*(.61*trail+.21*depth+.17*reflectBand)+vec3(.69,.85,.98)*rim*hotArc*.56;
      col+=tint*(.21+.83*m+.47*rim)*min(1.,feedback);
      col+=mix(tint,white,.48)*(min(1.,arcLight)*.89+scan*2.14);
      col+=mix(wound,tint,.64)*min(1.,incoming)*1.02;
      float alpha=sat(.092+.136*edgeLight+m+edge+.17*(1.-energy)+.6*fracture+.64*shock+sizzle+pulse)*(1.-torn);
      alpha=sat(alpha+.14*trail+.11*depth+.065*reflectBand+.52*scan+
        min(.81,.29*feedback+.68*arcLight+.49*incoming)*(1.-torn))*(1.-torn*.27);
      alpha*=engage*(1.-smoothstep(-.018,.001,clip))*(1.-torn);
      col*=.84+.16*engage;
      ${s.style==='toon'?'col=floor(col*4.+.45)/4.;alpha=ceil(alpha*6.)/6.;':''}
      ${s.style==='natural'?'alpha*=.85;col*=.91;':''}
      gl_FragColor=vec4(col,alpha);
    }`})
}
