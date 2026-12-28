import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream} from '../plan.js'
import {flightGLSL,frontGLSL,hallGLSL,heatGLSL} from './glsl.js'

// Tide: a dome of running water. A blow makes a crater with a raised lip, the
// lip sends rings of short waves over the dome, the crater throws a jet back
// and closes. When it bursts the hole runs open with a fringed rim, and the
// rest is only water: it falls.
const sea=/* glsl */`
  uniform float after,wait,life,reachOf;
  uniform vec3 hole;
  // x height, yzw its slope along the wall.
  vec4 sway(vec3 q){
    vec4 sum=vec4(0.);
    for(int i=0;i<4;i++){
      float t=strikes[i].w;
      if(t<0.||t>2.4)continue;
      vec3 v=q-strikes[i].xyz;
      v-=blows[i].xyz*clamp(dot(v,blows[i].xyz),-blows[i].w,blows[i].w);
      float d=length(v),x=d-reachOf*(1.-exp(-t*2.3));
      vec3 way=v/max(d,.001);
      float cup=exp(-d*d*3.4)*(1.-exp(-t*42.))*exp(-t*3.6)*cos(t*12.5)*.52;
      float run=exp(-x*x*5.)*exp(-t*1.9)*.10*smoothstep(0.,.05,t);
      sum.x+=run*cos(x*15.)-cup;
      sum.yzw+=way*(run*(-15.*sin(x*15.)-10.*x*cos(x*15.))+cup*6.8*d);
    }
    return sum;
  }
  // Signed distance to the rim of the open hole, in radii. Fingers of water
  // hang into it.
  float brim(vec3 q){
    if(after<wait)return 1.;
    float t=after-wait,far=distance(q,hole)/length(hole);
    vec3 v=normalize(q-hole+.001);
    float finger=noise(vec2(atan(v.x,v.z)*4.+seed,v.y*5.))*.7+noise(vec2(atan(v.x,v.z)*13.,v.y*14.))*.3;
    return far-(.10+2.5*pow(t/life,.78)*(.72+.56*finger));
  }
  float dropAt(vec3 q){
    // Without the pull of the whole the wall comes down, the crown first.
    float t=max(0.,after-wait-.10-.10*distance(q,hole)/length(hole));
    return 4.9*t*t*.85;
  }
`

export function createWater(tracker,uniforms,{radius,compact,seed}){
  uniforms.reachOf={value:Math.min(3.6,radius*1.1)}
  const ball=new T.SphereGeometry(radius,compact?56:120,compact?22:46,0,Math.PI*2,0,Math.PI/2)
  const wall=tracker.mesh('Ward tide',ball,fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    chunks:['hash21_a','noise2d'],fragmentChunks:['fbm3'],
    vertex:`
      varying vec3 rest,spot;
      varying float swell1;
      uniform float clock,seed;
      ${frontGLSL}
      ${sea}
      void main(){
        rest=position;
        vec3 n=normalize(position);
        swell1=sway(position).x;
        float idle=sin(position.y*5.+clock*2.6+sin(position.x*1.9+clock))*cos(position.z*2.3-clock*1.4);
        float bead=after<wait?0.:exp(-max(0.,brim(position))*16.);
        vec3 at=position+n*(swell1+.025*idle+.12*bead);
        at.y=max(.01,at.y-dropAt(position));
        vec4 world=modelMatrix*vec4(at,1.);
        spot=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragment:`
      varying vec3 rest,spot;
      varying float swell1;
      uniform vec3 deep,body,pale;
      uniform float clock,rise,seed,damage,strain;
      ${frontGLSL}
      ${hallGLSL}
      ${heatGLSL}
      ${sea}
      void main(){
        vec3 n=normalize(rest),toEye=normalize(cameraPosition-spot);
        float open=brim(rest);
        if(open<0.)discard;
        vec4 h=sway(rest);
        vec3 wave=waves(rest);
        float a=atan(rest.x,rest.z);
        // It runs down the wall in uneven strands.
        vec2 lane=vec2(a*7.,rest.y*1.5+clock*1.9);
        float flow=fbm(lane+vec2(fbm(lane*.6)*1.3,0.));
        float e1=fbm(lane+vec2(.10,0.)+vec2(fbm(lane*.6)*1.3,0.)),e2=fbm(lane+vec2(0.,.10)+vec2(fbm(lane*.6)*1.3,0.));
        vec3 side=normalize(vec3(n.z,0.,-n.x)+vec3(.0001,0.,0.)),up3=cross(n,side);
        float busy=.35+1.1*min(1.,wave.x+wave.y)+strain;
        vec3 m=normalize(n-h.yzw*.9+(side*(flow-e1)+up3*(flow-e2))*3.2*busy);
        if(dot(m,toEye)<0.&&dot(n,toEye)<0.)m=-m;
        float edgeOn=pow(1.-abs(dot(m,toEye)),4.),graze=pow(1.-abs(dot(n,toEye)),3.);
        float mirror=hall(reflect(-toEye,m));
        // Caustics lie behind the wall: the same waves, seen through it.
        vec2 bent=lane*1.7+m.xy*1.6;
        float net=pow(1.-abs(noise(bent)*2.-1.),7.)+.6*pow(1.-abs(noise(bent*2.1+5.)*2.-1.),9.);
        float crest=smoothstep(.05,.24,h.x)+smoothstep(.12,.6,wave.x)*smoothstep(.55,.75,flow);
        float bead=after<wait?0.:exp(-open*15.);
        float torn=noise(lane*4.3+vec2(0.,clock*2.))*.6+noise(lane*11.)*.4;
        float foam=smoothstep(.45,.85,(crest+bead*1.2)*.8+torn*.55-.28)*min(1.,crest+bead);
        float fall=clamp(dropAt(rest)*.5,0.,1.);
        // Falling, the sheet thins and tears into strands.
        if(fall>0.&&noise(vec2(a*23.,rest.y*3.+seed))*.7+torn*.3<fall*1.05)discard;
        float lit=wave.x+strain*.5;
        vec3 water=mix(deep*.5,body,.25+.5*flow)*(.035+.5*lit+.25*graze+.35*bead);
        vec3 light=water+mix(body,pale,.75)*mirror*mirror*(.10+1.1*edgeOn+1.3*min(1.,abs(h.x)*5.+lit)+.8*bead);
        light+=mix(body,pale,.5)*net*(.012+.55*lit*lit+.10*graze+.3*bead)+pale*foam*(.42+.4*lit)+body*graze*.16;
        light+=heated(min(1.2,wave.x*1.1),deep,body,pale)*sq(max(0.,flow*1.5-.45))*wave.x*1.1;
        float hem=exp(-rest.y*(6.+6.*torn))*torn;
        light+=pale*hem*.35;
        float cover=.02+.26*graze+.42*min(1.,lit)*(.5+.5*flow)+.35*mirror*mirror*edgeOn+foam*.72+bead*.4+hem*.25+min(.4,abs(h.x)*1.5);
        gl_FragColor=vec4(light,min(1.,cover))*rise;
      }`
  }),4)
  const drops=createDrops(tracker,uniforms,{radius,rng:stream(seed,907),count:compact?150:760})
  return {wall,drops}
}

// Water that has left the wall: a crown at every blow, a shower at the end.
function createDrops(tracker,uniforms,{radius,rng,count}){
  const geometry=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
  geometry.index=plane.index
  geometry.setAttribute('position',plane.attributes.position)
  geometry.setAttribute('dice',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rng),4))
  geometry.setAttribute('spot0',new T.InstancedBufferAttribute(points(rng,count,radius),3))
  geometry.instanceCount=count
  return tracker.mesh('Ward spray',geometry,fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    chunks:['hash21_a','noise2d'],
    vertex:`
      attribute vec4 dice;
      attribute vec3 spot0;
      varying vec2 p;
      varying float lit,roll;
      uniform float clock,seed,ground;
      ${frontGLSL}
      ${sea}
      ${flightGLSL}
      void main(){
        bool shower=dice.w>.34&&after>=wait;
        vec3 from,v;
        float t,size=.007+.030*pow(dice.x,5.);
        if(shower){
          // Off the rim as the hole runs past, and out of the falling wall.
          from=spot0;
          float far=distance(from,hole)/length(hole);
          t=after-wait-life*pow(max(0.,far-.10)/2.5,1.28)*.9;
          vec3 off3=normalize(from-hole+.001);
          v=off3*(1.2+3.4*dice.y)+normalize(from)*(dice.z*2.2-.6)+vec3(0.,1.6*dice.y,0.);
          size*=1.5;
        }else{
          int k=int(floor(dice.w*11.9))%4;
          vec4 s=strikes[k];
          t=s.w<0.?-1.:s.w-.015-.10*dice.z*dice.z;
          vec3 n3=normalize(s.xyz+vec3(0.,.001,0.)),s3=normalize(cross(n3,vec3(.13,.98,.07))),u3=cross(s3,n3);
          float a=dice.x*6.2832+float(k)*2.;
          vec3 ring=s3*cos(a)+u3*sin(a);
          from=s.xyz+ring*(.16+.32*dice.y)+blows[k].xyz*blows[k].w*(dice.z*2.-1.);
          v=ring*(1.+2.8*dice.y)+n3*(1.4+4.4*dice.z)+vec3(0.,1.2,0.);
          size*=1.2;
        }
        float air,land,still;
        if(t<=0.||t>1.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 home=(modelMatrix*vec4(from,1.)).xyz;
        vec3 at=flown(home,v,t,ground+.01,air,land,still),was=flown(home,v,max(0.,t-.022),ground+.01,air,land,still);
        air=min(t,land);still=max(0.,t-land);
        vec3 way=at-was;
        float run=length(way);
        way=run>.0005?way/run:vec3(0.,1.,0.);
        // It lies down as a flat fleck and dries.
        size*=(1.-smoothstep(.0,.35,still));
        vec3 across=normalize(cross(way,normalize(cameraPosition-at)));
        at+=across*position.x*size+way*position.y*(size+run*.9);
        p=position.xy;roll=dice.y;lit=exp(-t*3.2);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:`
      varying vec2 p;
      varying float lit,roll;
      uniform vec3 deep,body,pale;
      uniform float rise;
      void main(){
        float d=dot(p,p);
        if(d>1.)discard;
        // A lens: dark ring, bright crescent below, a lamp above.
        float rim=smoothstep(.35,1.,d),lamp=smoothstep(.22,.05,length(p-vec2(-.3,.42))),low=smoothstep(.2,.9,-p.y)*(1.-rim);
        vec3 light=deep*.5*rim+body*(.12+.5*low+.5*lit)+pale*(lamp*1.1+low*.45+.5*lit*(1.-rim));
        gl_FragColor=vec4(light,.35+.45*rim)*min(1.,rise*2.);
      }`
  }),6)
}
function points(rng,count,radius){
  const out=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const y=rng(),a=rng()*6.2832,r=Math.sqrt(1-y*y)*radius
    out.set([Math.cos(a)*r,y*radius,Math.sin(a)*r],i*3)
  }
  return out
}
