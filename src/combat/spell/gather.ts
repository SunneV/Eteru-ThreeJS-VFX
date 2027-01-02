import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {painter,painterChunks} from './matter.js'
import {dealt,layer,premultiplied} from './table.js'

// How each element is called. come() is the whole way of one piece, from
// where it lay (v=0) to the focus (v=1).
const calls={
  // Coals jump off the ground, catch fire and are twisted up into the hand.
  fire:{count:34,tail:.3,width:[.05,.075],code:`
    float a=6.2832*r.x+3.4*v*v+.35*sin(v*9.+q.x*6.),far=(1.15+1.3*r.y)*pow(1.-v,1.25);
    vec3 low=vec3(0.,(uFeet.y+.06-aim0.y)*(1.-smoothstep(0.,.75,v))*step(.3,r.z),0.);
    return aim0+vec3(cos(a),(.5*r.w-.1)*step(r.z,.3),sin(a))*far*uSize+low;`},
  // Needles shoot in along straight lines, stop dead in the air, go on.
  ice:{count:30,tail:.34,width:[.03,.04],code:`
    float jerk=v<.45?1.-pow(1.-v/.45,4.):0.,way=mix(1.,.42,jerk);
    if(v>.6)way=.42*(1.-pow((v-.6)/.4,3.));
    float a=6.2832*r.x,b=r.y*2.-1.;
    return aim0+vec3(cos(a)*sqrt(1.-b*b),b*.8,sin(a)*sqrt(1.-b*b))*(1.1+1.2*r.z)*way*uSize;`},
  // The air of the whole place begins to turn round the caster.
  wind:{count:22,tail:.42,width:[.07,.12],code:`
    float a=6.2832*r.x+5.6*v,far=(1.5+1.5*r.y)*pow(1.-v,.8);
    vec3 at=mix(uFeet,aim0,smoothstep(.1,.95,v));
    at.y=mix(uFeet.y+.12+1.1*r.z,aim0.y,v*v);
    return at+vec3(cos(a),0.,sin(a))*far*uSize;`},
  // Ranks of rays: a whole crown arrives at once, then the next.
  light:{count:24,tail:.36,width:[.022,.008],as:'thread',even:12,code:`
    float a=6.2832*floor(r.x*12.)/12.+.2618*rank;
    vec3 s,u;across(uAim,s,u);
    return aim0+(s*cos(a)+u*sin(a)-uAim*.12)*2.1*(1.-v*v)*uSize;`},
  // Two arms of a tide, wide and slow, that lift off the ground.
  lunar:{count:12,tail:.5,width:[.12,.16],code:`
    float arm=step(.5,r.x)*3.1416,a=arm+.7*r.y+3.6*v,far=(1.5+.9*r.z)*(1.-v*v);
    vec3 at=aim0+vec3(cos(a),.42*sin(a*.5+r.w*3.)*(1.-v),sin(a))*far*uSize;
    at.y=mix(uFeet.y+.15+.3*r.w,at.y,smoothstep(0.,.7,v));
    return at;`},
  // It does not call. It pulls, and whatever is near falls in.
  eclipse:{count:40,tail:.3,width:[.018,.03],as:'thread',code:`
    float a=6.2832*r.x+1.1*v*v*v,b=r.y*2.-1.,in1=v*v*v;
    vec3 at=aim0+vec3(cos(a)*sqrt(1.-b*b),b,sin(a)*sqrt(1.-b*b))*(1.6+2.2*r.z)*(1.-in1)*uSize;
    at.y=max(uFeet.y+.04,at.y);
    return at;`}
}

// What is sent up to open the sky: it climbs round the caster in three arms,
// goes over their head and bends into the eye above the target.
const ascent={count:30,tail:.27,width:[.06,.11],code:`
    float arm=floor(r.x*3.)*2.0944+.7*(r.y-.5),a=arm+10.5*v+uCharge.w,climb=pow(v,1.9);
    float far=(.8+1.15*pow(1.-v,2.2))*(.82+.36*r.z)*(1.-.35*smoothstep(.4,.8,v));
    vec3 at=uFeet+vec3(cos(a)*far,.05+5.6*climb,sin(a)*far);
    float over=smoothstep(.5,1.,v);
    at=mix(at,uSky,over*over);
    at.y+=2.1*over*(1.-over);
    return at;`}

export function gatherUniforms(){
  return {uMuzzle:{value:new T.Vector3()},uHilt:{value:new T.Vector3()},uAim:{value:new T.Vector3(0,0,1)},
    uFeet:{value:new T.Vector3()},uCharge:{value:new T.Vector4(0,-1,1,0)},uSize:{value:1}}
}

// uCharge: how much has flowed in, seconds since the release, the number of
// waves in all, and the seed of this cast.
export function createGather(group,uniforms,tones,skin,{compact=false,blade=false,rise=false,share=1,order=5}={}){
  const g=rise?{...ascent,as:calls[skin].as}:calls[skin],count=Math.max(6,Math.round(g.count*share*(compact?.45:1)))
  const material=fxMaterial({...premultiplied,uniforms:{...uniforms,...tones},fragmentChunks:painterChunks,
    vertex:`
      attribute vec4 aSeed;
      attribute float aSlot,aOrder;
      uniform vec3 uMuzzle,uHilt,uAim,uFeet${rise?',uSky':''};
      uniform vec4 uCharge;
      uniform float uSize;
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,heat;
      vec4 r,q;
      vec3 aim0;
      float rank;
      vec4 dice(vec4 s,float seed){return fract(s*vec4(1.,1.7,2.3,3.1)+seed*vec4(.7548,.5698,.3819,.2360)+s.wxyz*.61);}
      void across(vec3 f,out vec3 s,out vec3 u){
        s=normalize(cross(f,abs(f.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
        u=cross(s,f);
      }
      vec3 come(float v){${g.code}}
      void main(){
        // Every piece has its turn. The last wave ends at the held breath.
        float order1=${g.even?`(floor(aOrder*${(count/g.even).toFixed(1)})+.02*aSeed.y)/${(count/g.even).toFixed(1)}`:'aOrder'};
        float flow=uCharge.x*uCharge.z-order1;
        rank=floor(flow);
        float v=fract(flow);
        if(uCharge.x<=0.||flow<0.||rank+1.+order1>uCharge.z+.001||uCharge.y>0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        r=dice(aSeed,uCharge.w+rank*3.3);q=dice(aSeed.zwxy,uCharge.w+rank*1.9+11.);
        ${g.even?`r.x=fract(aOrder*${(count/g.even).toFixed(1)});`:''}
        aim0=${blade?'mix(uHilt,uMuzzle,.12+.88*q.w)':'uMuzzle'};
        float f=1.-position.y,tail=${g.tail.toFixed(3)}*(.35+.65*v);
        float at0=max(0.,v-f*tail),a1=min(1.,at0+.02),a0=max(0.,at0-.02);
        vec3 world=come(at0),way=normalize(come(a1)-come(a0)+vec3(0.,.00002,0.));
        vec3 face=normalize(cross(way,normalize(cameraPosition-world))+vec3(0.,.00001,0.));
        float wide=(${g.width[0].toFixed(4)}+${g.width[1].toFixed(4)}*q.y)*uSize*smoothstep(0.,.12,v)*(1.-.55*v*v)*${blade?'.75':'1.'};
        ${skin==='lunar'&&!rise?'wide*=pow(max(0.,sin(3.1416*min(1.,f*.98+.01))),.7);':''}
        world+=face*position.x*max(wide,.0013*distance(cameraPosition,world)*step(.001,wide));
        world.y=max(uFeet.y+.02,world.y);
        girth=max(.0005,wide);
        p=vec2(position.x*girth,f);
        roll=q;run=f*tail*3.2+r.z*7.-v*2.;
        life=.3*(1.-v);heat=.25+.9*v*v;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:painter(g.as??skin)+`
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        vec4 c=matter(vec2(p.x/girth,p.y),run,roll,life,heat);
        if(c.a<.004)discard;
        gl_FragColor=c;
      }`})
  return layer(group,rise?'Call to the sky':'Spell gather',dealt(new T.PlaneGeometry(2,1,1,compact?7:12).translate(0,.5,0),count,1,21),material,order)
}
