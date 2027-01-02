import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {softDepth} from '../../core/matter/blend.js'
import {createHeart} from './body.js'
import {grit,gritTile,crater} from '../../core/matter/grit.js'
import {bodies,fallen} from './masses.js'
import {dealt,layer,tableChunk} from './table.js'

// The body of a projectile and everything it drags behind it are one mass. The
// head runs over into the tail like something that is poured, the tail follows
// the way that was really flown, and what is too thin at its end lets go in
// drops. One march through one box, so there is no seam to hide.
//
// What the body is made of stands in masses.js, blades have their own shapes in
// blade/masses.js.
const f3=x=>Number(x).toFixed(3)

interface ProjectileMatter {
  wide:number,nose:number,shape:string,paint:string,span?:number,begin?:number,lift?:number,
  hollow?:boolean,vapour?:boolean,steps?:number,eps?:number,give?:number,own?:string,wall?:string
}
export function createMass(group,table,tones,skin,{compact=false,far=1,matter,blade=null,order=3}:{
  compact?:boolean,far?:number,order?:number,matter?:ProjectileMatter,
  blade?:{tilt?:import('three').IUniform,masses:Record<string,ProjectileMatter>,least:number,tail:number,bend:number}
}={}){
  const m=blade?blade.masses[skin]:matter,wide=f3(m.wide),nose=f3(m.nose),steps=compact?(m.hollow||m.vapour?18:24):(m.hollow||m.vapour?42:m.steps??46)
  const field=`
      uniform mat4 projectionMatrix;
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform float uTime;
      varying vec3 exitPoint,eye,fore,aside;
      varying vec4 state,mood,sag;
      // The pull is zero on the staff and one in full flight.
      varying vec2 rise;
      float share,grain,len,pull,seed,x,f,s;
${softDepth}
      float gyre(vec3 q){return dot(sin(q),cos(q.zxy));}
      float fold(vec3 q){return gyre(q)+.5*gyre(q*2.1+1.7);}
      float join(float a,float b,float k){float h=max(0.,k-abs(a-b))/k;return min(a,b)-h*h*k*.25;}
      // A shallow bowl with a bright lip.
${crater}      // A rope of the radius R that begins in the head and ends with the tail.
      float trail(float x,float l,float R){
        float over=max(max(0.,-x),x-len);
        return over>0.?length(vec2(max(0.,l-R),over)):l-R;
      }
${m.own?grit+'\n      '+m.own:''}
      float shape(vec3 q){
        x=q.x;f=clamp(x/len,0.,1.);s=state.z-x;
        vec2 c=(q.yz-sag.xy*4.*f*(1.-f)-rise*f*f);
        share=smoothstep(-.1,1.1,x);
        ${m.shape}
      }
      // Hit things are eaten from their thin places.
      float skin(vec3 q){return shape(q)+sag.w*(.55+.25*grain);}`
  // How much it gives. Stone and ice do not, a blade keeps its edge.
  const give=blade?0:m.give??1
  // The box in body sizes: behind the nose, and as wide as the bend of the way.
  const box=blade?`vec3 low=vec3(-.14,-1.14,-${wide}),high=vec3(state.x+${f3(blade.bend)}+.1,1.14,${wide});`:
    `vec3 low=vec3(-${nose},-vec2(${wide})+min(min(vec2(0.),sag.xy),rise)),high=vec3(state.x+.35,vec2(${wide})+max(max(vec2(0.),sag.xy),rise));`
  const start=`
        len=state.x;pull=smoothstep(1.2,2.8,len);seed=state.w;${m.begin??''}
        vec3 ray=normalize(exitPoint-eye),inv1=1./(ray+vec3(.000001)*(1.-abs(sign(ray))));
        ${box}
        vec3 a0=(low-eye)*inv1,a1=(high-eye)*inv1,near3=min(a0,a1),far3=max(a0,a1);
        float at=max(0.,max(near3.x,max(near3.y,near3.z))),end=min(far3.x,min(far3.y,far3.z));
        // sag.z is the pull along the flight. A step of the ray is longer in it.
        vec3 ray3=fore*-ray.x*sag.z+aside*ray.y+cross(aside,fore)*ray.z;
        float metre=length(ray3)*state.y;
        ray3=normalize(ray3);
        // One pixel, in body sizes, for a clean outline at any distance. On a side
        // of the box that is seen edge-on it would be huge and hit everything.
        float px=min(.75*length(fwidth(ray)),.004);`
  const solid=`
      void main(){${start}
        float best=9.,bestAt=at;
        bool hit=false;
        for(int i=0;i<STEPS;i++){
          float d=skin(eye+ray*at),rel=d/max(.0005,px*at);
          if(rel<best){best=rel;bestAt=at;}
          if(rel<.16){hit=true;break;}
          // The last steps grow, so a long way past a fold still ends.
          at+=max(d,${blade?'.002+.0002':'.008+.0011'}*float(i));
          if(at>end)break;
        }
        float cover=hit?1.:1.-smoothstep(.16,1.7,best);
        // The last step may have gone too deep. Uneven depth would show as rings.
        if(hit)for(int i=0;i<2;i++)bestAt+=skin(eye+ray*bestAt);
        if(cover<.02)discard;
        vec3 q=eye+ray*bestAt;
        const vec2 e=vec2(1.,-1.)*${f3(m.eps??.012)};
        vec4 near4=vec4(skin(q+e.xyy),skin(q+e.yyx),skin(q+e.yxy),skin(q+e.xxx));
        vec3 n=normalize(e.xyy*near4.x+e.yyx*near4.y+e.yxy*near4.z+e.xxx*near4.w+vec3(.000001));
        // How much of it lies behind this spot: thick is hot and thin is cool.
        float deep=clamp(-skin(q+ray*${blade?'.09)*13.':'.32)*3.2'},0.,1.);
        // The lit rim of a sharp fold is thinner than a pixel and would be a row of
        // dots. How sharp it is follows from the same four samples.
        float bend1=(near4.x+near4.y+near4.z+near4.w-4.*skin(q))/(2.*e.x*e.x);
        float seen=clamp(.17/max(.001,bend1*px*at),0.,1.);
        vec3 n3=normalize(fore*-n.x/sag.z+aside*n.y+cross(aside,fore)*n.z);
        float rim=(1.-abs(dot(n,ray)))*seen,heat=mood.y;
        vec3 light=vec3(0.);
        ${m.paint}
        ${blade?'cover*=1.-smoothstep(.72,1.,f);':''}
        gl_FragDepth=softDepth(ray3,bestAt*metre,cover);
        gl_FragColor=vec4(max(light,vec3(0.)),1.)*cover;
      }`
  const vapour=`
      void main(){${start}
        // Thick flame: the eye goes in until enough of it stands in the way.
        // Every pixel takes steps of its own length, or the steps show as rings.
        float own2=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),own1=.82+.36*own2,pace=${blade?'1.3':'2.6'}/float(STEPS)*own1;
        float cover=0.,heat=mood.y,body=-1.;
        vec3 sum=vec3(0.);
        at+=own2*pace;
        for(int i=0;i<STEPS;i++){
          vec3 q=eye+ray*at;
          ${m.wall?`if(${m.wall}){cover+=.0001;break;}`:''}
          float d=skin(q);
          if(d>.05){at+=max(d*.62,.03)*own1;if(at>end)break;continue;}
          float thick=smoothstep(.05,-.08,d)*${blade?'42.':'19.'};
          vec3 light=vec3(0.);
          ${m.paint}
          float a=(1.-exp(-thick*(d>-.09?pace*.45:pace)))*(1.-cover);
          sum+=max(light,vec3(0.))*a;cover+=a;
          if(body<0.&&cover>.12)body=at;
          if(cover>.985)break;
          at+=d>-.09?pace*.45:pace;
          if(at>end)break;
        }
        if(cover<.012)discard;
        if(body<0.)body=at;
        gl_FragDepth=softDepth(ray3,body*metre,cover);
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
        vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray3*body*metre,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(sum,cover);
      }`
  const material=fxMaterial({
    uniforms:{...table.uniforms,...tones,...(m.own&&{uGrit:{value:gritTile()}}),...(blade&&{uTilt:blade.tilt})},side:T.BackSide,transparent:true,depthWrite:!m.hollow,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    defines:{STEPS:steps,FINE:blade?'15.':'8.5'},fragmentChunks:['hash21_a'],
    vertex:tableChunk(table.slots)+`
      ${blade?`uniform vec4 uTilt[${table.slots}];`:''}
      varying vec3 exitPoint,eye,fore,aside;
      varying vec4 state,mood,sag;
      varying vec2 rise;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uMood[k].x<=0.){nowhere();return;}
        const float span=${f3(m.span*far)};
        vec4 when=cell(row,0.);
        // What meets a shield is stopped and spreads on it. What meets a body goes on
        // around it, so its tail runs into the hit and nothing is left in front.
        float through=step(1.5,cell(row,2.).w),late1=max(0.,uTime-when.z),ends=span*mix(1.,.5,through);
        float size=cell(row,1.).x*uMood[k].x,now=min(uTime,when.z),from=max(when.x,min(uTime-span+late1*through,when.z)),gone=clamp(late1/ends,0.,1.);
        if(gone>=1.){nowhere();return;}
        vec3 head=uTime<when.z?uHead[k].xyz:flown(row,when,when.z).xyz,tail=head,half1=head;
        float run=0.,pull1=1.;
        if(uTime>when.x){
          tail=flown(row,when,from).xyz;half1=flown(row,when,.5*(from+now)).xyz;
          run=flown(row,when,now).w/size;
          ${give?`// It is drawn long by its own speed, swings after the hand lets go and
          // is pressed flat against what it hits.
          float fast=(run-flown(row,when,max(when.x,now-.03)).w/size)/.03,free=uTime-when.x,hit=smoothstep(0.,.3,gone)*(1.-.8*through);
          pull1=1.+${f3(give)}*(.36*smoothstep(8.,55.,fast)+.3*exp(-free*8.)*sin(free*30.));
          pull1=mix(pull1,${f3(1-.6*give)},hit);size*=1.+${f3(.42*give)}*hit;run=flown(row,when,now).w/size;`:''}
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
        sag=vec4(${blade?'vec2(0.)':'clamp(vec2(dot(bend,aside),dot(bend,up2)),-3.,3.)'},pull1,gone*gone*(1.-.6*through)${blade?'*.5':''});
        // Heat rises, cold and heavy vapour sinks, and the end has done so longest.
        float aired=clamp(uTime-when.x,0.,span);
        rise=vec2(aside.y,up2.y)*${f3((m.lift??0)*.5)}*aired*aired/size;
        // What hits is pressed flat and wide before it is gone.
        size*=1.+.35*gone*(1.-through);
        mood=uMood[k];
        // The folds are left in the air, and the air holds most of them back.
        // At rest it is a drop as long as it is wide.
        state=vec4(${blade?f3(blade.least)+'+min('+f3(blade.tail)+',long1/size)':'max(1.15,long1/(size*pull1))'},size,run${blade?'/lean.w':''}*.82+uTime*.6,fract(when.w)*17.);
        ${box}
        exitPoint=mix(low,high,position+.5);
        vec3 seen=(cameraPosition-head)/size;
        eye=vec3(-dot(seen,fore)/pull1,dot(seen,aside),dot(seen,up2));
        vec3 world=head+(fore*-exitPoint.x*pull1+aside*exitPoint.y+up2*exitPoint.z)*size;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:field+(m.hollow?hollow:m.vapour?vapour:solid)})
  return layer(group,'Spell mass',dealt(new T.BoxGeometry(1,1,1),1,table.slots,29),material,order)
}

// The whole body of a spell: the mass and what is set into its head.
export function createBody(group,table,tones,skin,{compact=false,small=false,order=3,sky=false,layers=(sky?fallen[skin]:null)??bodies[skin],...rest}:{
  compact?:boolean,small?:boolean,order?:number,sky?:boolean,far?:number,
  layers?:(typeof bodies)[keyof typeof bodies]
}={}){
  // What is solid is drawn first. What pours off it ends where it begins.
  layers.forEach((matter,i)=>createMass(group,table,tones,skin,{compact:compact||small,matter,order:order-layers.length+1+i,...rest}))
  // A star burns through the gold, the light of a hole stands behind the tar.
  if(skin==='light')createHeart(group,table,tones,skin)
  if(skin==='eclipse')createHeart(group,table,tones,skin,{order:order-1})
}
