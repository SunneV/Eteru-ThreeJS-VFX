import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// The heart of a spell on one card that faces the camera. Each element has
// another thing in the middle: a rolling fire, a star, the moon, a hole.
const hearts={
  // A short march through a drop of boiling fire. The brow is white, the back
  // is torn open and lets the dark in.
  fire:{reach:1.75,code:`
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    vec3 up3=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    vec3 sum=vec3(0.);
    float cover=0.;
    const float step1=2.5/float(STEPS);
    float jitter=hash(gl_FragCoord.xy)*step1;
    for(int i=0;i<STEPS;i++){
      float z=1.25-float(i)*step1-jitter;
      vec3 q=right*p.x+up3*p.y+back*z;
      float along=dot(q,way);
      vec3 side=q-way*along;
      float fore=along>0.?along*1.12:along*.6;
      float r=sqrt(dot(side,side)+fore*fore);
      vec3 w=q*3.1+way*(uTime*7.5+seed)+seed;
      float n=dot(sin(w+1.7*sin(w.zxy*.7)),cos(w.yzx*1.3));
      n+=.52*dot(sin(w*2.3+n),cos(w.zxy*2.1));
      n+=.25*abs(dot(sin(w*5.1),cos(w.yzx*4.3)));
      float d=.6-r+n*(.075+.12*smoothstep(.35,-.9,along));
      if(d<=0.)continue;
      // Behind it is only what trails off, thin enough to see the tongues.
      float dense=smoothstep(0.,.13,d)*(1.-.85*smoothstep(.0,-.75,along));
      float hot=clamp(d*2.3+along*.62-.1*(1.-dense)+.09*n,0.,1.);
      vec3 c=mix(uBody*.35,uBody,smoothstep(.06,.3,hot));
      c=mix(c,uEdge*1.25,smoothstep(.28,.6,hot));
      c=mix(c,uCore*2.1,smoothstep(.62,1.,hot));
      float a=dense*step1*3.4*(1.-cover);
      sum+=c*a*(.45+1.1*mood.y);
      cover+=a;
      if(cover>.97)break;
    }
    if(cover<.01)discard;
    gl_FragColor=vec4(sum,cover*.95);`},
  // A star cut like a stone. Its rays stand at fixed angles and breathe one
  // after the other, never all together.
  light:{reach:2.6,code:`
    float r=length(p),a=atan(p.y,p.x)+uTime*.35;
    float sum=0.;
    for(int i=0;i<2;i++){
      float n=i==0?4.:12.,k=floor(a*n/6.2832+.5),b=a-k*6.2832/n;
      float tall=i==0?1.:(.42+.2*sin(uTime*9.+k*2.4));
      float x=abs(sin(b))*r,y=cos(b)*r/(2.45*tall);
      sum+=(i==0?1.2:.7)*exp(-x*x*(i==0?900.:1500.)/max(.02,1.-y))*pow(max(0.,1.-y),2.2);
    }
    // The stone itself: eight facets, each with its own brightness.
    float turn=uTime*2.2+seed;
    vec2 q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
    float stone=abs(q.x)+abs(q.y)*.72+.18*max(abs(q.x),abs(q.y));
    float face=.45+.55*hash(vec2(floor((atan(q.y,q.x)+3.1416)*1.2732),floor(uTime*7.)*.1+seed));
    float inside=1.-smoothstep(.27,.285,stone);
    float bevel=smoothstep(.16,.27,stone)*inside;
    vec3 c=uCore*(sum*1.5+inside*(.7+.9*face))+uEdge*(sum*.8+bevel*.7)+uBody*exp(-r*3.4)*.34;
    float edge=1.-smoothstep(2.1,2.6,r);
    gl_FragColor=vec4(c*edge*(.35+.9*mood.y),clamp(inside*.8+sum*.4,0.,1.)*edge);`},
  // The moon goes through its phases on the way: a sickle at the staff, full
  // at the hit. The night side stays dark and hides what is behind it.
  lunar:{reach:1.25,code:`
    float r=length(p)/.78;
    float rim=1.-smoothstep(.985,1.0,r);
    vec3 n=vec3(p/.78,sqrt(max(0.,1.-r*r)));
    float phase=mix(2.3,.35,smoothstep(0.,1.,mood.w));
    vec3 sun=normalize(vec3(sin(phase)*.93,sin(phase)*.36,cos(phase)));
    float lit=dot(n,sun);
    vec2 m=vec2(atan(n.x,n.z)+uTime*.3+seed,n.y*1.6);
    float seas=fbm(m*2.3+seed),grit=noise(m*11.);
    float pits=smoothstep(.62,.8,noise(m*6.3+seed))*.5;
    float ground=(.62+.38*smoothstep(.35,.62,seas))*(.86+.2*grit)-pits*.35*smoothstep(0.,.4,lit);
    float day=smoothstep(-.04,.1,lit+(grit-.5)*.12);
    vec3 silver=mix(uEdge,uCore,.72);
    vec3 c=silver*ground*day*(.28+1.05*max(0.,lit));
    c+=mix(uShade*.1,uShade*.55,seas)*(1.-day);
    float thin=pow(max(0.,1.-n.z),3.);
    c+=(uEdge*.7+uCore*.5)*thin*(.2+1.5*day);
    // A little air behind the bright limb, on that side only.
    float air=exp(-max(0.,r-1.)*9.)*(1.-rim)*max(0.,dot(normalize(p+.0001),sun.xy)+.25)*(1.-smoothstep(1.25,1.55,r));
    gl_FragColor=vec4((c*rim+(uEdge*.5+uCore*.25)*air*.8)*(.5+.75*mood.y),rim);`},
  // A hole. The light round it is torn off the edge and the dark reaches
  // further than the hole does.
  eclipse:{reach:2.5,code:`
    float r=length(p),a=atan(p.y,p.x);
    vec2 dir=p/max(.001,r);
    vec2 lead=(viewMatrix*vec4(way,0.)).xy;
    float fore=dot(dir,lead);
    float disc=.64+.012*sin(a*5.+uTime*11.);
    float star=noise(dir*3.4+seed+uTime*.7),fine=noise(dir*13.+seed*2.+uTime*1.9),hair=noise(dir*37.-uTime*1.3);
    float out1=max(0.,r-disc);
    float tall=.12+.95*pow(star*.75+fine*.35,2.6)*(1.1-.35*fore);
    float flame=exp(-out1/tall*2.3)*(.35+.9*fine)*(.5+.75*hair);
    float ring=exp(-abs(r-disc-.012)*46.);
    // One point of the edge lets the sun through.
    float gem=exp(-dot(p-lead*disc,p-lead*disc)*26.);
    float hole=1.-smoothstep(disc-.02,disc,r);
    float night=(1.-smoothstep(.5,2.4,r+.5*fine))*.55;
    float out2=1.-hole;
    vec3 c=(uBody*flame*1.15+uEdge*flame*flame*1.6+uEdge*ring*.7+uCore*(ring*(.35+.9*max(0.,fore))+gem*2.2))*out2;
    c*=1.-smoothstep(1.9,2.5,r);
    gl_FragColor=vec4(c*(.35+.9*mood.y),max(hole,night*(1.-.6*flame)));`}
}

// The moon and the hole are bodies: mist and light have to pass behind them.
const discs={lunar:.775,eclipse:.635}

export function createHeart(group,table,tones,skin,{compact=false,order=6}={}){
  const h=hearts[skin]
  if(!h)return null
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},
    defines:{STEPS:compact?11:20},fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:tableChunk(table.slots)+`
      varying vec2 p;
      varying vec3 way;
      varying vec4 mood;
      varying float seed;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uTime>=cell(row,0.).z||uMood[k].x<=0.){nowhere();return;}
        mood=uMood[k];
        way=normalize(uWay[k].xyz);
        seed=fract(cell(row,0.).w)*7.;
        p=position.xy*${h.reach.toFixed(2)};
        vec4 view=viewMatrix*vec4(uHead[k].xyz,1.);
        view.xy+=p*cell(row,1.).x*mood.x;
        // In front of the crystal it was grown on.
        view.z+=.18;
        gl_Position=projectionMatrix*view;
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore;
      uniform float uTime;
      varying vec2 p;
      varying vec3 way;
      varying vec4 mood;
      varying float seed;
      void main(){${h.code}
      }`})
  if(discs[skin])layer(group,'Spell disc',dealt(new T.CircleGeometry(discs[skin],40),1,table.slots,9),fxMaterial({
    uniforms:table.uniforms,side:T.DoubleSide,
    vertex:tableChunk(table.slots)+`
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uTime>=cell(row,0.).z||uMood[k].x<=0.){nowhere();return;}
        vec4 view=viewMatrix*vec4(uHead[k].xyz,1.);
        view.xy+=position.xy*cell(row,1.).x*uMood[k].x;
        view.z+=.16;
        gl_Position=projectionMatrix*view;
      }`,
    fragment:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'}),0)
  return layer(group,'Spell heart',dealt(new T.PlaneGeometry(2,2),1,table.slots,9),material,order)
}
