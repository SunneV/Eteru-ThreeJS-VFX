import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {painter,painterChunks} from '../matter.js'
import {dealt,layer,premultiplied} from '../table.js'
import {laneChunk,speeds} from './lanes.js'

// What runs along a beam, comes off it, and breaks on what it hits. split:
// up to which share of the pieces ride on it, peel off, blow back at the
// mouth; the rest is thrown aside at the target.
const rides={
  fire:{count:66,split:[.24,.62,.72],period:.4,width:[.16,.3],
    ride:'ring=.55+.55*r.y;turn=6.2832*r.x+.7*sin(uTime*11.+r.z*6.);',
    peel:`
      at+=axis*3.6*burst(age,4.)+o*R*(.4+1.1*r.y)*burst(age,6.);at.y+=R*(1.2*age+9.*age*age);
      lie=normalize(mix(axis,vec3(0.,1.,0.)+axis*.3,smoothstep(.1,.8,v)));tall=R*(1.5+2.2*q.x)*(1.-.4*v);wide*=1.+v;`},
  ice:{count:60,split:[.12,.62,.7],period:.62,width:[.07,.12],
    ride:'ring=1.02+.3*r.y;turn=6.2832*r.x;',
    // Barbs that were grown, not thrown. They fall when the lance breaks.
    peel:`
      float drop=max(0.,age-.34-.2*q.y);
      lie=normalize(axis*(.65+.5*q.z)+o);tall=R*(1.+1.7*q.x*q.x)*burst(age,30.);
      at+=o*R*.45-vec3(0.,4.9*drop*drop,0.);v*=v;`},
  wind:{count:40,split:[.5,.78,.88],period:.34,width:[.1,.2],
    ride:'ring=1.2+.35*r.y;turn=6.2832*r.x+s1*1.5-uTime*23.;',
    peel:`
      float g=6.2832*r.x-age*19.;o=s*cos(g)+u*sin(g);
      at+=axis*5.*age+o*R*(1.+7.*age);lie=normalize(cross(axis,o)+axis*.3);tall=R*(1.5+1.5*q.x);`},
  light:{count:44,split:[.3,.5,.62],period:.32,width:[.035,.03],as:'thread',
    ride:'ring=1.25;turn=1.0472*floor(r.x*6.)+uTime*1.5;',
    peel:`
      o=s*cos(1.0472*floor(r.x*6.))+u*sin(1.0472*floor(r.x*6.));
      at+=o*R*(1.1+.9*burst(age,7.))+axis*9.*age;lie=axis;tall=R*3.*(1.-v);`},
  lunar:{count:26,split:[.42,.72,.8],period:.8,width:[.24,.4],
    ride:'ring=1.+.4*r.y;turn=6.2832*r.x+s1*.7-uTime*3.1;',
    peel:`
      float g=6.2832*r.x+age*2.4;o=s*cos(g)+u*sin(g);
      at+=axis*2.4*age+o*R*(1.+1.2*v)+vec3(0.,.5*age,0.);lie=normalize(cross(axis,o)+axis*.8);tall=R*(2.4+1.4*q.x);`},
  eclipse:{count:64,split:[.16,.72,.78],period:.36,width:[.04,.06],as:'thread',
    ride:'ring=.85+.3*r.y;turn=6.2832*r.x-uTime*7.;',
    // Drawn in from the side, bent by the flow, gone.
    peel:`
      float in1=v*v;
      at+=o*R*(4.6+3.*q.x)*(1.-in1)+axis*(5.*v*v-2.);at.y=max(.05,at.y);
      lie=normalize(-o*(1.-v*.7)+axis*(.2+1.5*v));tall=R*(1.1+3.2*v);wide*=1.2;v=.6-.6*v;`}
}
const splashes={fire:{rise:7,back:.35,bend:0,far:2.6},ice:{rise:-3,back:.5,bend:0,far:2.4},wind:{rise:0,back:.2,bend:3.4,far:3},
  light:{rise:0,back:.15,bend:0,far:3.4},lunar:{rise:.6,back:.3,bend:1.6,far:2.6},eclipse:{rise:0,back:.3,bend:0,far:2.6}}

export function createStreams(group,uniforms,tones,skin,count,{compact=false,share=1,order=7}={}){
  const g=rides[skin],hit=splashes[skin],per=Math.max(6,Math.round(g.count*share*(compact?.45:1)))
  const material=fxMaterial({...premultiplied,uniforms:{...uniforms,...tones},fragmentChunks:painterChunks,
    vertex:laneChunk(count)+`
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,hot;
      void main(){
        int k=int(aSlot);
        vec4 a=uFrom[k],b=uTo[k],m=uBeam[k];
        if(m.x<0.||m.y>=1.){nowhere();return;}
        vec3 axis=b.xyz-a.xyz,s,u;
        float far=length(axis),R=max(.12,a.w)*step(.001,a.w);axis/=max(.001,far);across(axis,s,u);
        if(R<=0.){nowhere();return;}
        const float period=${g.period.toFixed(3)};
        float kind=aOrder,own=fract(aSeed.x*7.31+aSeed.y*3.7),clock=uTime/period-own,turn0=floor(clock);
        vec4 r=dice(aSeed,b.w+turn0*2.3),q=dice(aSeed.wzyx,b.w+31.+turn0*1.7);
        float v=fract(clock),age=v*period,f=1.-position.y;
        // Born before the wide beam was there, or after it was cut: not at all.
        float front=uWide[k].x-R;
        if(m.x<age||front<=0.){nowhere();return;}
        float g0=6.2832*r.x,tall,wide=R*(${g.width[0].toFixed(3)}+${g.width[1].toFixed(3)}*q.y);
        vec3 o=s*cos(g0)+u*sin(g0),at=a.xyz,lie=axis;
        hot=.75;life=v;
        if(kind<${g.split[0].toFixed(2)}){
          float speed=${(speeds[skin]*.8).toFixed(1)},s0=far*(r.w*1.15-.15),len=(1.2+2.4*q.x)*${skin==='lunar'?'1.':'.9'};
          float s1=clamp(s0+speed*age-f*len*min(1.,v*4.),0.,min(far,front)),ring,turn;
          ${g.ride}
          // Everything enters by the mouth and closes on the target.
          ring*=min(1.,.35+s1/(R*3.))*min(1.,.25+(far-s1)/(R*2.));
          at+=axis*s1+(s*cos(turn)+u*sin(turn))*ring*R;
          float s2=s1+.05,t2=turn;{float s1=s2,turn;${g.ride}t2=turn;}
          lie=normalize(axis*.05+(s*(cos(t2)-cos(turn))+u*(sin(t2)-sin(turn)))*ring*R);
          tall=0.;life=.55*max(0.,v*1.6-.6);hot=.95;
        }else if(kind<${g.split[1].toFixed(2)}){
          if(far*(.04+.94*r.w)>front){nowhere();return;}
          at+=axis*far*(.04+.94*r.w)+o*R*.35;
          ${g.peel}
          hot=.8*(1.-v);life=v;
        }else if(kind<${g.split[2].toFixed(2)}){
          // The mouth spits a little of it back over the hand.
          float open=burst(age,11.);
          lie=normalize(o*(1.-.4*v)-axis*(.25+.6*r.y)*(.4+v));
          at+=o*R*.4;tall=R*(1.1+1.6*q.x)*open*(1.-.35*v);hot=.9*(1.-v);
        }else{
          if(m.w<age){nowhere();return;}
          float open=burst(age,9.),far1=R*${hit.far.toFixed(2)}*(.55+.9*q.x);
          at=b.xyz-axis*R*.3;
          vec3 side1=normalize(o-axis*(${hit.back.toFixed(2)}+.7*r.y*r.y));
          float w=${hit.bend.toFixed(2)}*(open-.35*f);
          side1=normalize(side1*cos(w)+cross(axis,side1)*sin(w));
          lie=side1;at+=side1*far1*open*.55*v;tall=far1*open*(1.-.55*v);wide*=1.15;
          at.y+=${hit.rise.toFixed(2)}*age*age;hot=1.05*(1.-v);
          ${skin==='eclipse'?'at=b.xyz+side1*far1*1.8*(1.-v*v);lie=-side1;tall=far1*(.4+v);hot=v;life=.6-.6*v;':''}
        }
        vec3 world=at+lie*tall*position.y;
        world.y=max(.03,world.y);
        vec3 face=normalize(cross(lie,normalize(cameraPosition-world))+vec3(0.,.00001,0.));
        ${skin==='lunar'?'wide*=pow(max(0.,sin(3.1416*min(1.,f*.96+.02))),.8);':''}
        wide*=min(1.,.62/R);world+=face*position.x*max(wide,.0013*distance(cameraPosition,world)*step(.001,wide));
        // The root of a rider is its front; the others are hot where they start.
        girth=max(.0005,wide);
        p=vec2(position.x*girth,kind<${g.split[0].toFixed(2)}?f:position.y);
        roll=q;run=(kind<${g.split[0].toFixed(2)}?f*2.:position.y*tall*1.6)+r.z*9.-age*3.;
        life=max(life,m.y*1.2);hot*=m.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:painter(g.as??skin)+`
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,hot;
      void main(){
        vec4 c=matter(vec2(p.x/girth,p.y),run,roll,life,hot);
        if(c.a<.004)discard;
        gl_FragColor=c;
      }`})
  return layer(group,'Beam streams',dealt(new T.PlaneGeometry(2,1,1,compact?6:10).translate(0,.5,0),per,count,29),material,order)
}
