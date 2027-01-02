import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// The point of an arrow. Something this small and this fast is read by its
// outline alone, so every element has its own. q.x runs across and q.y along
// the way, one is the tip.
const points={
  // A tongue pressed flat by the speed, torn open at the back.
  fire:`
    float back=1.-q.y,n=noise(vec2(q.x*3.+seed,q.y*2.2+clock*8.)),m=noise(vec2(q.x*8.-seed,q.y*3.7+clock*13.));
    float d=.5*pow(max(0.,back),.6)-.13*back*back-abs(q.x+.16*back*(n-.5))-(.34*n+.2*m)*max(0.,back-.35);
    cover=smoothstep(0.,.07,d);
    light=mix(uBody,uEdge,smoothstep(.03,.24,d))+uCore*smoothstep(.17,.36,d+.12*(1.-back))*1.1;
    light*=cover;`,
  // A spearhead of two ground faces, one of them in the light.
  ice:`
    float half1=min((1.-q.y)*.3,(q.y+1.1)*.42),d=half1-abs(q.x);
    float face=step(0.,q.x+.05*sin(q.y*9.+seed)),flute=abs(fract(q.y*2.3+q.x*(face>.5?2.:-3.)+seed)-.5);
    cover=smoothstep(0.,.02,d)*.92;
    light=mix(uShade*1.4,mix(uBody,uEdge,.6),face)*(.6+.7*flute)
      +uCore*(smoothstep(.045,.0,abs(q.x))*(.5+.5*q.y)+(1.-smoothstep(0.,.045,d))*.75);
    light*=cover;`,
  // Pressure: three bows of air, each wider and fainter than the one before.
  wind:`
    for(int i=0;i<3;i++){
      float k=float(i),bow=q.y-.86+k*.52+1.9*q.x*q.x*(1.+.3*k)+.05*sin(clock*31.+k*2.);
      float wide=.52+.2*k,taper=1.-smoothstep(wide*.45,wide,abs(q.x));
      float line=(1.-smoothstep(0.,.045+.05*taper,abs(bow)))*taper*smoothstep(.0,.13,abs(q.x)+.1*k);
      cover+=line*(.75-.2*k);light+=mix(uEdge,uCore,(1.-.4*k)*taper*.6)*line*(1.1-.28*k);
    }
    float hair=(1.-smoothstep(.0,.035,abs(q.x)))*smoothstep(-1.,.9,q.y)*step(q.y,.98);
    cover+=hair*.6;light+=uCore*hair*.9;`,
  // A needle, and on it two short bars, exactly spaced.
  light:`
    float needle=1.-smoothstep(.2,1.,abs(q.x)/(.012+.05*max(0.,1.-q.y)*max(0.,q.y+1.)));
    float at0=q.y-.42,at1=q.y-.02;
    float bars=(1.-smoothstep(.016,.032,abs(at0+abs(q.x)*.35)))*step(abs(q.x),.42)*step(.09,abs(q.x))
      +(1.-smoothstep(.016,.032,abs(at1+abs(q.x)*.35)))*step(abs(q.x),.62)*step(.13,abs(q.x));
    float star=exp(-abs(q.x)*26.)*exp(-abs(q.y-.7)*3.4)+exp(-abs(q.y-.7)*42.)*exp(-abs(q.x)*5.5);
    cover=min(1.,needle+bars*.85);
    light=uCore*needle*1.2+mix(uBody,uEdge,.7)*bars*1.2+mix(uEdge,uCore,.6)*star*1.5;`,
  // A young moon flies with its back to the target and pulls its light along.
  lunar:`
    vec2 a=q-vec2(0.,.22),b=q-vec2(0.,-.1);
    float d=min(.7-length(a),length(b)-.66),silk=noise(vec2(q.x*7.+seed,q.y*1.6+clock*4.));
    cover=smoothstep(0.,.04,d);
    light=mix(uBody,uEdge,smoothstep(.0,.13,d))+uCore*smoothstep(.1,.24,d)*.9;
    light*=cover;
    float veil=smoothstep(.62,.0,abs(q.x))*smoothstep(-1.,.2,q.y)*step(q.y,.4+.3*(1.-q.x*q.x))*(1.-cover)*silk;
    cover+=veil*.3;light+=uBody*veil*.7;`,
  // A splinter of nothing. Only its burning edge shows where it is.
  eclipse:`
    float half1=min(pow(max(0.,1.-q.y),.8)*.34,(q.y+1.15)*.4),n=noise(vec2(q.y*4.+clock*7.,sign(q.x)*3.+seed));
    float d=half1-abs(q.x)+(n-.5)*.09*(1.-q.y);
    float rim=exp(-abs(d-.015)*(d>0.?34.:19.));
    cover=max(smoothstep(0.,.03,d),rim*.5);
    light=mix(uBody,uEdge,rim)*rim*(1.+.8*smoothstep(-.2,1.,q.y))+uCore*pow(rim,3.)*smoothstep(.1,.95,q.y);`
}
const metres={fire:[1.75,1.15],ice:[1.7,1.2],wind:[1.7,1.75],light:[2.5,1.35],lunar:[1.35,1.35],eclipse:[2.1,1.3]}

export function createPoint(group,table,tones,skin,{order=9}={}){
  const [length,width]=metres[skin]
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},fragmentChunks:['hash21_a','noise2d'],
    vertex:tableChunk(table.slots)+`
      varying vec2 q;
      varying float seed,heat,clock;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uTime>=cell(row,0.).z||uMood[k].x<=0.){nowhere();return;}
        float size=cell(row,1.).x*uMood[k].x;
        vec3 way=normalize(uWay[k].xyz),at=uHead[k].xyz+way*(.32-${length.toFixed(2)}*.86)*size;
        // Always turned to the eye, and never quite a dot when it comes at it.
        vec3 view=normalize(cameraPosition-at),flat1=way-view*dot(way,view);
        float seen=length(flat1);
        flat1=seen>.001?flat1/seen:vec3(0.,1.,0.);
        vec3 side=normalize(cross(view,flat1));
        q=position.xy;
        seed=fract(cell(row,0.).w)*19.;heat=uMood[k].y;clock=uTime;
        at+=flat1*q.y*max(seen,.45)*${length.toFixed(2)}*size+side*q.x*${width.toFixed(2)}*size;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      varying vec2 q;
      varying float seed,heat,clock;
      void main(){
        float cover=0.;
        vec3 light=vec3(0.);
        ${points[skin]}
        light*=.55+.55*heat;
        cover=clamp(cover,0.,1.);
        if(cover<.004&&max(light.r,max(light.g,light.b))<.004)discard;
        gl_FragColor=vec4(light,cover);
      }`})
  return layer(group,'Spell point',dealt(new T.PlaneGeometry(2,2),1,table.slots,17),material,order)
}
