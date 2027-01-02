import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// What shines out of the middle of a spell, on one card that faces the camera:
// the star in the gold and the torn light around a hole. The body itself, and
// every other element, is made in mass.js.
const hearts={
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

export function createHeart(group,table,tones,skin,{order=6}={}){
  const h=hearts[skin]
  if(!h)return null
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},
    fragmentChunks:['hash21_a','noise2d'],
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
  return layer(group,'Spell heart',dealt(new T.PlaneGeometry(2,2),1,table.slots,9),material,order)
}
