import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {createHeart} from './body.js'
import {createCrystals} from './crystals.js'
import {masses,rock} from './masses.js'
import {dealt,layer,tableChunk} from './table.js'

// The body of a projectile and everything it drags behind it are one mass. The
// head runs over into the tail like something that is poured, the tail follows
// the way that was really flown, and what is too thin at its end lets go in
// drops. One march through one box, so there is no seam to hide.
//
// What the body is made of stands in masses.js, blades have their own shapes in
// blade/masses.js.
const f3=x=>Number(x).toFixed(3)

export function createMass(group,table,tones,skin,{compact=false,far=1,stone=false,slim=1,blade=null,order=3}={}){
  // A slim one is drawn out to a point: the same matter, shot from a bow.
  const m=blade?blade.masses[skin]:stone?rock:masses[skin],wide=f3(m.wide/slim),nose=f3(m.nose*slim),steps=compact?(m.hollow||m.vapour?18:24):(m.hollow||m.vapour?42:m.steps??46)
  const field=`
      uniform mat4 projectionMatrix;
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform float uTime;
      varying vec3 exitPoint,eye,fore,aside;
      varying vec4 state,mood,sag;
      // The pull is zero on the staff and one in full flight.
      float share,grain,len,pull,seed,x,f,s;
      float gyre(vec3 q){return dot(sin(q),cos(q.zxy));}
      float fold(vec3 q){return gyre(q)+.5*gyre(q*2.1+1.7);}
      float join(float a,float b,float k){float h=max(0.,k-abs(a-b))/k;return min(a,b)-h*h*k*.25;}
      // A shallow bowl with a bright lip.
      float crater(vec3 g){
        vec3 i=floor(g);
        vec2 r=vec2(hash(i.xy+i.z*7.3),hash(i.yz+i.x*3.9));
        float l=length(g-i-.5-.3*vec3(r-.5,r.x*r.y-.25)),wide=.12+.24*r.y;
        return .22*exp(-pow((l-wide)*17.,2.))-.24*(1.-smoothstep(wide*.55,wide,l));
      }
      // A rope of the radius R that begins in the head and ends with the tail.
      float trail(float x,float l,float R){
        float over=max(max(0.,-x),x-len);
        return over>0.?length(vec2(max(0.,l-R),over)):l-R;
      }
      float shape(vec3 q){
        x=q.x${slim>1?`<0.?q.x*${f3(1/slim)}:q.x`:''};f=clamp(x/len,0.,1.);s=state.z-x;
        vec2 c=(q.yz-sag.xy*4.*f*(1.-f))${slim>1?`*${f3(slim)}*(1.+.7*max(0.,-x))`:''};
        share=smoothstep(-.1,1.1,x);
        ${m.shape}
      }
      // Hit things are eaten from their thin places.
      float skin(vec3 q){return (shape(q)+sag.w*(.55+.25*grain))${slim>1?'*'+f3(1/slim):''};}`
  // The box in body sizes: behind the nose, and as wide as the bend of the way.
  const box=blade?`vec3 low=vec3(-.14,-1.14,-${wide}),high=vec3(state.x+${f3(blade.bend)}+.1,1.14,${wide});`:
    `vec3 low=vec3(-${nose},-vec2(${wide})+min(vec2(0.),sag.xy)),high=vec3(state.x+.35,vec2(${wide})+max(vec2(0.),sag.xy));`
  const start=`
        len=state.x;pull=smoothstep(1.2,2.8,len);seed=state.w;
        vec3 ray=normalize(exitPoint-eye),inv1=1./(ray+vec3(.000001)*(1.-abs(sign(ray))));
        ${box}
        vec3 a0=(low-eye)*inv1,a1=(high-eye)*inv1,near3=min(a0,a1),far3=max(a0,a1);
        float at=max(0.,max(near3.x,max(near3.y,near3.z))),end=min(far3.x,min(far3.y,far3.z));
        if(end<=at)discard;
        vec3 ray3=fore*-ray.x+aside*ray.y+cross(aside,fore)*ray.z;
        // One pixel, in body sizes, for a clean outline at any distance.
        float px=.75*length(fwidth(ray));`
  const solid=`
      void main(){${start}
        float best=9.,bestAt=at;
        bool hit=false;
        for(int i=0;i<STEPS;i++){
          float d=skin(eye+ray*at),rel=d/max(.0005,px*at);
          if(rel<best){best=rel;bestAt=at;}
          if(rel<.6){hit=true;break;}
          // The last steps grow, so a long way past a fold still ends.
          at+=max(d,${blade?'.002+.0002':'.008+.0011'}*float(i));
          if(at>end)break;
        }
        float cover=hit?1.:1.-smoothstep(.6,2.2,best);
        // Where one fold ends in front of another, a lit rim would be a row of
        // single pixels. The outline itself has no such step.
        float jump=smoothstep(.15,.5,fwidth(bestAt));
        if(cover<.02)discard;
        vec3 q=eye+ray*bestAt;
        const vec2 e=vec2(1.,-1.)*.012;
        vec3 n=normalize(e.xyy*skin(q+e.xyy)+e.yyx*skin(q+e.yyx)+e.yxy*skin(q+e.yxy)+e.xxx*skin(q+e.xxx)+vec3(.000001));
        // How much of it lies behind this spot: thick is hot and thin is cool.
        float deep=clamp(-skin(q+ray*${blade?'.09)*13.':'.32)*3.2'},0.,1.);
        skin(q);
        vec3 n3=normalize(fore*-n.x+aside*n.y+cross(aside,fore)*n.z);
        float rim=(1.-abs(dot(n,ray)))*(1.-.6*jump),heat=mood.y;
        vec3 light=vec3(0.);
        ${m.paint}
        ${blade?'cover*=1.-smoothstep(.72,1.,f);':''}
        vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray3*bestAt*state.y,1.);
        // Only what covers the pixel hides the mist behind it.
        gl_FragDepth=cover>.5?.5+.5*clip.z/clip.w:gl_FragCoord.z;
        gl_FragColor=vec4(max(light,vec3(0.)),1.)*cover;
      }`
  const vapour=`
      void main(){${start}
        // Thick flame: the eye goes in until enough of it stands in the way.
        const float pace=${blade?'1.3':'2.6'}/float(STEPS);
        float cover=0.,heat=mood.y,body=end;
        vec3 sum=vec3(0.);
        at+=hash(gl_FragCoord.xy)*pace;
        for(int i=0;i<STEPS;i++){
          vec3 q=eye+ray*at;
          float d=skin(q);
          if(d>.05){at+=max(d*.62,.03);if(at>end)break;continue;}
          float thick=smoothstep(.05,-.08,d)*${blade?'42.':'19.'};
          vec3 light=vec3(0.);
          ${m.paint}
          float a=(1.-exp(-thick*(d>-.09?pace*.45:pace)))*(1.-cover);
          sum+=max(light,vec3(0.))*a;cover+=a;
          if(cover>.45)body=min(body,at);
          if(cover>.985)break;
          at+=d>-.09?pace*.45:pace;
          if(at>end)break;
        }
        if(cover<.012)discard;
        vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray3*body*state.y,1.);
        gl_FragDepth=cover>.5?.5+.5*clip.z/clip.w:gl_FragCoord.z;
        gl_FragColor=vec4(sum,cover);
      }`
  const hollow=`
      void main(){${start}
        // Only its walls are seen, so the way goes on through all of them.
        float cover=0.,heat=mood.y,jitter=hash(gl_FragCoord.xy),body=-1.;
        vec3 sum=vec3(0.);
        at+=jitter*.05;
        for(int i=0;i<STEPS;i++){
          vec3 q=eye+ray*at;
          float d=skin(q),wall=exp(-abs(d)*(d>0.?34.:15.)),way1=max(abs(d)*.8,.03);
          if(wall>.02){
            vec3 light=vec3(0.);
            ${m.paint}
            float a=min(.4,wall*way1*4.4)*(1.-cover);
            sum+=max(light,vec3(0.))*a*1.5;cover+=a*.5;
            if(body<0.)body=at;
            if(cover>.95)break;
          }
          at+=way1;
          if(at>end)break;
        }
        if(cover<.01)discard;
        vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray3*body*state.y,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(sum,cover);
      }`
  const material=fxMaterial({
    uniforms:{...table.uniforms,...tones,...(blade&&{uTilt:blade.tilt})},side:T.BackSide,transparent:true,depthWrite:!m.hollow,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    defines:{STEPS:steps,SLIM:slim>1?1:0,FINE:blade?'15.':'8.5'},fragmentChunks:['hash21_a'],
    vertex:tableChunk(table.slots)+`
      ${blade?`uniform vec4 uTilt[${table.slots}];`:''}
      varying vec3 exitPoint,eye,fore,aside;
      varying vec4 state,mood,sag;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uMood[k].x<=0.){nowhere();return;}
        const float span=${f3(m.span*far)};
        vec4 when=cell(row,0.);
        float size=cell(row,1.).x*uMood[k].x,now=min(uTime,when.z),from=max(when.x,min(uTime-span,when.z)),gone=clamp((uTime-when.z)/span,0.,1.);
        if(gone>=1.){nowhere();return;}
        vec3 head=uTime<when.z?uHead[k].xyz:flown(row,when,when.z).xyz,tail=head,half1=head;
        float run=0.;
        if(uTime>when.x){
          tail=flown(row,when,from).xyz;half1=flown(row,when,.5*(from+now)).xyz;
          run=flown(row,when,now).w/size;
        }
        vec3 back=head-tail;
        float long1=length(back);
        fore=long1>.02*size?back/long1:normalize(uWay[k].xyz);
        vec3 up2;across(fore,aside,up2);
        up2=cross(aside,fore);
        ${blade?`vec4 lean=uTilt[k];
        float angle=lean.x+lean.y*clamp((now-when.x)/max(.001,when.y-when.x),0.,1.);
        aside=normalize(cell(row,3.).xyz*cos(angle)+vec3(0.,1.,0.)*sin(angle));
        aside=normalize(aside-fore*dot(aside,fore));up2=cross(aside,fore);
        size*=lean.w;`:''}
        vec3 bend=(half1-.5*(head+tail))/size;
        sag=vec4(${blade?'vec2(0.)':'clamp(vec2(dot(bend,aside),dot(bend,up2)),-3.,3.)'},0.,gone*gone${blade?'*.5':''});
        // What hits is pressed flat and wide before it is gone.
        size*=1.+.35*gone;
        mood=uMood[k];
        // The folds are left in the air, and the air holds most of them back.
        // At rest it is a drop as long as it is wide.
        state=vec4(${blade?f3(blade.least)+'+min('+f3(blade.tail)+',long1/size)':'max(1.15,long1/size)'},size,run${blade?'/lean.w':''}*.82+uTime*.6,fract(when.w)*17.);
        ${box}
        exitPoint=mix(low,high,position+.5);
        vec3 seen=(cameraPosition-head)/size;
        eye=vec3(-dot(seen,fore),dot(seen,aside),dot(seen,up2));
        vec3 world=head+(fore*-exitPoint.x+aside*exitPoint.y+up2*exitPoint.z)*size;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:field+(m.hollow?hollow:m.vapour?vapour:solid)})
  return layer(group,'Spell mass',dealt(new T.BoxGeometry(1,1,1),1,table.slots,29),material,order)
}

// The whole body of a spell: the mass and what is set into its head.
export function createBody(group,table,tones,skin,{compact=false,small=false,crystals=30,order=3,...rest}={}){
  createMass(group,table,tones,skin,{compact:compact||small,order,...rest})
  if(skin==='ice')createCrystals(group,table,tones,{count:Math.round(crystals*(compact?.47:1))})
  // A star burns through the gold, the light of a hole stands behind the tar.
  if(skin==='light')createHeart(group,table,tones,skin)
  if(skin==='eclipse')createHeart(group,table,tones,skin,{order:order-1})
}
