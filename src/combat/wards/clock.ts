import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream} from '../plan.js'
import {heatGLSL} from './glsl.js'

// Time dodge: a dial of standing numerals around the feet of the defender.
// Its hands race, slow down as the blow comes near and stand still while it
// passes. Then the lost time is caught up with, and the numerals fall over one
// after the other in the wake of the hand.
export const hours=['#1a0b3d','#7d3cf0','#ffe6b8']
export const dialRadius=1.5

// The hand in radians. Negative seconds lead up to the passing of the blow.
export const handAt=(t,still)=>t<0?-2.6*Math.pow(-t,1.7)*4:t<still?.03*Math.sin(t*90)*Math.exp(-t*14):Math.pow(t-still,2)*16

const numeralGLSL=/* glsl */`
  float bar(vec2 q,vec2 a,vec2 b,float w){
    vec2 v=b-a,u=q-a;
    float h=clamp(dot(u,v)/dot(v,v),0.,1.);
    float serif=smoothstep(.12,.0,min(h,1.-h));
    return length(u-v*h)-w*(1.+.7*serif);
  }
  // I to XII from three parts: strokes before, the V or the X, strokes after.
  float numeral(vec2 q,float n){
    float five=n>8.5?2.:n>3.5?1.:0.,base=n>8.5?10.:five>.5?5.:0.;
    float before=max(0.,base-n),after1=max(0.,n-base);
    float sum=before*.3+(five>.5?.72:0.)+after1*.3,x=-sum*.5,d=9.;
    for(int i=0;i<1;i++)if(before>.5){d=min(d,bar(q,vec2(x+.15,-.8),vec2(x+.15,.8),.055));x+=.3;}
    if(five>1.5){d=min(d,min(bar(q,vec2(x+.06,-.8),vec2(x+.66,.8),.06),bar(q,vec2(x+.66,-.8),vec2(x+.06,.8),.04)));x+=.72;}
    else if(five>.5){d=min(d,min(bar(q,vec2(x+.06,.8),vec2(x+.36,-.8),.065),bar(q,vec2(x+.66,.8),vec2(x+.36,-.8),.04)));x+=.72;}
    for(int i=0;i<3;i++){
      if(float(i)>=after1)break;
      d=min(d,bar(q,vec2(x+.15,-.8),vec2(x+.15,.8),.055));x+=.3;
    }
    return d;
  }
`
// what: 0 dial on the floor, 1 numeral, 2 minute blade, 3 hand and its echoes
function pieces(compact,rng){
  const what=[],dice=[]
  const add=(...v)=>{what.push(...v);dice.push(rng(),rng(),rng(),rng())}
  add(0,0,0,0)
  for(let i=0;i<12;i++)add(1,i/12*Math.PI*2,i||12,0)
  const blades=compact?36:96
  for(let i=0;i<blades;i++)add(2,(i+(rng()-.5)*.7)/blades*Math.PI*2,i%(blades/12)<1?1:0,0)
  const echoes=compact?5:12
  for(let k=echoes-1;k>=0;k--){add(3,0,0,k);add(3,0,1,k)}
  return {what,dice}
}

export function createClock(root,{seed,compact}){
  const rng=stream(seed,353),{what,dice}=pieces(compact,rng)
  const uniforms={
    clock:{value:0},rise:{value:0},gone:{value:0},turn:{value:rng()*6.28},seed:{value:seed%97},
    // Where the long hand stands now and up to eleven moments ago.
    hands:{value:new Float32Array(12)},pulse:{value:0},passed:{value:-1},
    deep:{value:new T.Color(hours[0])},body:{value:new T.Color(hours[1])},pale:{value:new T.Color(hours[2])}
  }
  const geometry=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
  geometry.index=plane.index
  geometry.setAttribute('position',plane.attributes.position)
  geometry.setAttribute('what',new T.InstancedBufferAttribute(new Float32Array(what),4))
  geometry.setAttribute('dice',new T.InstancedBufferAttribute(new Float32Array(dice),4))
  geometry.instanceCount=what.length/4
  const material=fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      attribute vec4 what,dice;
      uniform float clock,rise,gone,turn,hands[12],pulse,passed;
      varying vec2 p;
      varying vec4 roll;
      varying float kind,extra,lit,echo,hand;
      void main(){
        kind=what.x;extra=what.z;roll=dice;lit=0.;echo=0.;
        hand=turn+hands[0];
        p=position.xy;
        vec3 at;
        if(kind<.5)at=vec3(p.x*${dialRadius.toFixed(2)}*1.12,.012,p.y*${dialRadius.toFixed(2)}*1.12);
        else if(kind<2.5){
          float a=what.y+turn,behind=mod(a-hand+31.4159,6.28318);
          // Struck by the hand: each lights up as it goes by.
          lit=exp(-behind*2.2)*(.45+.55*rise);
          float grown=clamp(rise*2.2-dice.x*.5-what.y*.11,0.,1.);
          grown=1.-pow(1.-grown,3.);
          // Dominoes: a numeral falls outward once the hand has passed it.
          float tip=clamp((gone*1.9-behind*.11-.1*dice.y)*1.6,0.,1.);
          tip=tip*tip*1.45;
          vec2 out2=vec2(sin(a),-cos(a)),side=vec2(cos(a),sin(a));
          float big=kind<1.5?1.:0.;
          float tall=mix(.10+.13*dice.y*dice.y+.09*extra,.4,big),wide=mix(.006+.006*dice.z,.27,big);
          float r=mix(1.12+.05*dice.w,1.36,big)*${(dialRadius/1.5).toFixed(3)}+pulse*.05*sin(a*3.+dice.x*6.);
          float lean=mix(.32,.18,big)+tip,up=position.y*.5+.5;
          float high=tall*grown*(up*2.);
          at=vec3(out2.x*r+side.x*p.x*wide,0.,out2.y*r+side.y*p.x*wide);
          at.xz+=out2*high*sin(lean);
          at.y=.02+high*cos(lean)+.05*big*grown*(1.-min(1.,tip))*(1.+.3*sin(clock*2.4+what.y*2.));
          if(kind<1.5){
            p.x*=.84;
            // Seen from outside the dial it would be written backwards.
            vec3 there=(modelMatrix*vec4(at,1.)).xyz,away=mat3(modelMatrix)*vec3(out2.x,0.,out2.y);
            if(dot(cameraPosition-there,away)>0.)p.x=-p.x;
          }
        }else{
          int k=int(what.w);
          float a=turn+(extra>.5?hands[k]/12.+.7:hands[k]),far=extra>.5?.72:1.14;
          echo=what.w/12.;
          vec2 out2=vec2(sin(a),-cos(a)),side=vec2(cos(a),sin(a));
          float u=position.y*.5+.5;
          at.xz=out2*mix(-.2,far,u)+side*p.x*(extra>.5?.085:.06);
          at.y=(extra>.5?.09:.15)+.05*u*(1.-echo);
          at.xz*=min(1.,rise*1.4)*${(dialRadius/1.5).toFixed(3)};
          lit=1.-echo;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      uniform float clock,rise,gone,turn,pulse,seed,passed;
      varying vec2 p;
      varying vec4 roll;
      varying float kind,extra,lit,echo,hand;
      ${heatGLSL}
      ${numeralGLSL}
      void main(){
        vec3 light=vec3(0.);
        float cover=0.,fade=1.-smoothstep(.55,1.,gone+.3*(roll.x-.5));
        if(kind<.5){
          vec2 q=p*1.12;
          float r=length(q),a=atan(q.x,-q.y);
          vec2 polar=vec2(cos(a),sin(a));
          float grain=noise(q*19.+seed),slow=fbm(q*3.1+seed);
          // The swept sector behind the hand still glows, the rest is engraving.
          float behind=mod(a-hand+31.4159,6.28318),sweep1=exp(-behind*1.25)*step(r,.98)*smoothstep(.12,.35,r);
          float teeth=12.+floor(fract(seed*.37)*5.)*4.;
          float gear=.50+.035*smoothstep(-.35,.35,sin((a-hand*.25)*teeth)),gear2=.27+.03*smoothstep(-.35,.35,sin((a+hand*.5)*teeth*.5));
          float ink=.25+1.2*slow*slow;
          float line=(1.-smoothstep(.002,.006+.012*slow+fwidth(r),abs(r-gear)))+(1.-smoothstep(.002,.005+.01*grain+fwidth(r),abs(r-gear2)));
          float spoke=smoothstep(.94,1.,abs(cos((a-hand*.25)*3.)))*smoothstep(.28,.31,r)*(1.-smoothstep(.44,.49,r));
          float ray=pow(noise(polar*27.+seed)*.6+noise(polar*71.+seed)*.4,2.6)*2.2;
          float reach=.80+.27*noise(polar*11.+seed*3.);
          float outer=smoothstep(.62,.95,r)*(1.-smoothstep(reach,reach+.05,r))*ray*1.5;
          // Sixty graduations and a coil that winds in, cut into the ground.
          float grad=smoothstep(.86,.97,abs(cos(a*30.)))*step(.60,r)*(1.-smoothstep(.64+.05*step(.9,abs(cos(a*6.))),.66+.05*step(.9,abs(cos(a*6.))),r));
          float coil=(1.-smoothstep(.01,.05+fwidth(r)*9.,abs(fract(log(r+.04)*2.6-a*.15915+hand*.04)-.5)))*(1.-smoothstep(.20,.24,r));
          float heat=.16+sweep1*.55+pulse*1.1*exp(-abs(r-.98*(1.-exp(-max(0.,passed)*9.)))*7.);
          vec3 vein=heated(heat*(.6+.7*slow),deep,body,pale);
          float etched=line*ink+spoke*.45*ink+outer*(.35+heat)+grad*ink*.8+coil*.5*ink;
          light=vein*etched*(.5+1.3*heat)+vein*sweep1*(.08+.5*pow(grain,3.)+.35*ray);
          float disc=1.-smoothstep(.9,1.02+.08*slow,r);
          cover=disc*(.30+.18*slow)+etched*.3;
          // Written outward from the feet.
          float open=smoothstep(r-.06,r+.05,rise*1.3+.12*(slow-.5));
          light*=open;cover*=open;
          float keep=smoothstep(gone*1.1-.05,gone*1.1+.12,slow*.75+.25*grain);
          light*=keep;cover*=keep;fade=1.;
        }else if(kind<1.5){
          float d=numeral(p*vec2(1.25,1.),extra),aa=min(.05,fwidth(d)+.003);
          float back=1.-smoothstep(-aa,aa,numeral(p*vec2(1.25,1.)+vec2(.05,.045),extra));
          float face=1.-smoothstep(-aa,aa,d),bevel=smoothstep(-.045,0.,d)*face;
          float heat=.38+lit*.9+pulse*.5;
          vec3 hot=heated(heat,deep,body,pale);
          light=hot*face*(.45+.8*heat)+pale*bevel*(.18+.7*lit)+deep*back*(1.-face)*1.4;
          light+=body*exp(-max(0.,d)*9.)*(1.-face)*lit*.5*(1.-smoothstep(.7,1.,max(abs(p.x),abs(p.y))));
          cover=face*.9+back*(1.-face)*.75;
        }else if(kind<2.5){
          float w=(1.-abs(p.x))*smoothstep(1.,.2,p.y);
          float heat=.2+lit*.95+.25*extra;
          light=heated(heat,deep,body,pale)*(.4+1.1*heat);
          float shape=smoothstep(0.,.35,w);
          light*=shape;cover=shape*.75;
        }else{
          // A blade: long tip, hollow middle, a counterweight behind the axis.
          float u=p.y*.5+.5,x=abs(p.x);
          float blade=mix(.24,1.,smoothstep(1.,.45,u))*smoothstep(0.,.03,1.-u)*smoothstep(0.,.05,u);
          float shape=blade-x;
          float hollow=extra>.5?smoothstep(.0,.1,.5*blade-x)*smoothstep(.3,.36,u)*smoothstep(.72,.66,u):0.;
          float body1=smoothstep(0.,.10+fwidth(shape),shape)*(1.-hollow);
          float ghost=exp(-echo*5.)*(echo>.01?.42:1.);
          vec3 hot=mix(heated(.62+.5*pulse,deep,body,pale)*1.15,body*1.1,smoothstep(0.,.5,echo));
          // Ground to an edge: one side faces the light, the other does not.
          float facet=p.x>0.?1.25:.38;
          light=hot*body1*(.35*facet+.8*smoothstep(.16,0.,shape))*ghost;
          cover=body1*ghost*(echo>.01?.35:.95);
        }
        light*=fade*min(1.,rise*2.);cover*=fade*min(1.,rise*2.);
        if(cover<.004&&max(light.r,max(light.g,light.b))<.004)discard;
        gl_FragColor=vec4(light,clamp(cover,0.,1.));
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Dial of time'
  mesh.frustumCulled=false
  mesh.renderOrder=3
  root.add(mesh)
  return {mesh,uniforms}
}
