import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {streak} from '../../core/matter/blend.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// The small matter. A grain is a line while it is fast and a point when it is
// slow. trace() is the whole life of one grain, so any moment can be asked
// for: the tail of a line is the same grain a little earlier.
const grains={
  fire:{count:95,period:.8,size:[.012,.02],trail:.03,code:`
    vec3 v=way*speed*(.1+.3*q.x)+out3*size*(1.2+4.5*r.y*r.y)+vec3(0.,size*1.2,0.);
    vec3 at=born+v*(1.-exp(-5.*a))/5.;
    at.y+=.9*a*a-1.9*a*a*q.z;
    at.x+=.09*sin(a*19.+q.w*6.3)*a*3.;at.z+=.09*cos(a*23.+q.y*6.3)*a*3.;
    return at;`,
  tone:`mix(mix(uCore*3.,uEdge*2.6,smoothstep(0.,.3,life)),uBody*1.7,smoothstep(.3,.9,life))*(.7+.3*sin(age*70.+q.x*40.))`,cover:'0.'},
  // Glitter: it turns, so it flashes, and it falls like powder.
  ice:{count:80,period:1.1,size:[.013,.02],trail:.012,code:`
    vec3 v=out3*size*(2.+5.*r.y)+way*speed*.06*q.x;
    vec3 at=born+v*(1.-exp(-6.*a))/6.;
    at.y-=1.7*a*a*(.4+q.z);
    return at;`,
  tone:`mix(uEdge,uCore,q.y)*(.35+3.2*pow(abs(sin(age*(9.+9.*q.x)+q.w*6.3)),9.))*(1.-life*life)`,cover:'0.'},
  // Dust and grit from the ground, dragged up and round the empty middle.
  wind:{count:130,period:.75,size:[.013,.026],trail:.009,code:`
    float g=smoothstep(0.,.3,a),turn=6.2832*r.x-(age0+a)*25.;
    vec3 low=vec3(born.x,.03,born.z)+vec3(out3.x,0.,out3.z)*size*2.2;
    vec3 round1=born+(s*cos(turn)+u*sin(turn))*size*(.85+.7*r.y+2.2*a*a)+way*speed*.22*a;
    vec3 at=mix(round1,mix(low,round1,g),step(.35,q.w));
    at.y=max(.03,at.y);
    return at;`,
  tone:`mix(vec3(.05,.043,.034),uEdge*.9,step(.72,q.y))*(1.-life)`,cover:'.42*(1.-step(.72,q.y))'},
  light:{count:46,period:.7,size:[.012,.016],trail:.05,code:`
    float spoke=6.2832*floor(r.x*12.)/12.;
    vec3 o=s*cos(spoke)+u*sin(spoke);
    return born+o*size*(.3+2.6*(1.-exp(-3.2*a))*(.4+.6*q.x));`,
  tone:`mix(uCore*2.4,uBody*2.2,life)*(1.-life)`,cover:'0.'},
  // Drops of a sea without weight.
  lunar:{count:60,period:1.15,size:[.016,.034],trail:.02,code:`
    vec3 v=out3*size*(.9+1.4*r.y)-way*speed*.03;
    vec3 at=born+v*(1.-exp(-2.2*a))/2.2;
    at.y+=.35*a*q.z+.12*sin(a*2.6+q.w*6.3)*a;
    return at;`,
  tone:`mix(uEdge,uCore,.6*q.y)*(1.7+.9*sin(age*5.+q.x*6.))*smoothstep(0.,.12,life)*(1.-life)`,cover:'.1'},
  // Drawn in from all around, faster and faster.
  eclipse:{count:110,period:.6,size:[.009,.014],trail:.021,code:`
    float in1=a/span;in1=clamp(in1*in1*in1,0.,1.);
    vec3 far=born+out3*size*(1.7+2.6*q.x*q.x)+way*speed*.35*q.y;
    far.y=mix(.05,far.y,step(.45,q.w));
    float spin=(1.-in1)*3.1;
    vec3 swirl=(s*cos(spin+a0)+u*sin(spin+a0))*size*1.25*in1*(1.-in1)*4.;
    return mix(far,heart,in1)+swirl;`,
  tone:`mix(uBody*.7,uEdge*2.4+uCore*.7,life*life)*smoothstep(0.,.3,life)*(.25+.75*life)`,cover:'0.'}
}

export function createSparks(group,table,tones,skin,{compact=false,share=1,order=8}={}){
  const g=grains[skin],line=new T.PlaneGeometry(2,1).translate(0,-.5,0)
  const count=Math.max(4,Math.round(g.count*share*(compact?.35:1)))
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},
    vertex:tableChunk(table.slots)+`
      attribute float aOrder;
      uniform vec3 uBody,uEdge,uCore,uTip;
      varying vec2 p;
      varying vec4 tone;
      varying float cap;
      float age0,span,size,speed,a0;
      vec4 r,q;
      vec3 born,way,out3,s,u,heart;
      vec3 trace(float a){${g.code}}
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.),body=cell(row,1.);
        const float period=${g.period.toFixed(3)};
        float turn=floor((uTime-when.x)/period-aOrder);
        float birth=when.x+(turn+aOrder)*period;
        r=dice(aSeed,when.w+turn*3.1);q=dice(aSeed.wzyx,when.w+57.+turn*1.3);
        float age=uTime-birth;
        span=period*(.4+.6*r.w);
        float life=age/span;
        if(turn<0.||birth>=when.y||life>=1.){nowhere();return;}
        size=body.x*uMood[k].x;speed=body.w;age0=birth;
        born=flown(row,when,birth).xyz;
        way=flown(row,when,birth+.006).xyz-flown(row,when,birth-.006).xyz;
        way=dot(way,way)>1e-9?normalize(way):cell(row,2.).xyz;
        across(way,s,u);
        a0=6.2832*r.x;
        out3=s*cos(a0)+u*sin(a0);
        born+=out3*size*.5*r.z;
        heart=uHead[k].xyz;
        vec3 head=trace(age),tail=trace(max(0.,age-${g.trail.toFixed(3)}));
        vec3 line=head-tail;
        float run=length(line);
        line=run>.0005?line/run:vec3(0.,1.,0.);
        vec3 face=normalize(cross(line,normalize(cameraPosition-head))+vec3(0.,0.,.00001));
        float fat=(${g.size[0].toFixed(4)}+${g.size[1].toFixed(4)}*q.x*q.x*q.x*q.x)*(.6+.5*size)*(1.-.5*life)*1.35;
        // Never a hair, and never a stick across the lens.
        fat=clamp(fat,.0015*distance(cameraPosition,head)*step(.0005,fat),.0052*distance(cameraPosition,head));
        cap=clamp(fat*2./(run*1.4+fat*2.),.06,.5);
        vec3 world=head+line*(position.y*(run*1.4+fat*2.)+fat)+face*position.x*fat;
        p=vec2(position.x,position.y);
        tone=vec4(${g.tone},${g.cover});
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      varying vec2 p;
      varying vec4 tone;
      varying float cap;${streak}
      void main(){
        vec2 body=streak(p,cap);
        gl_FragColor=vec4(tone.rgb*(body.x*1.25+body.y),min(1.,body.x+body.y)*tone.a);
      }`})
  return layer(group,'Spell sparks',dealt(line,count,table.slots,7),material,order)
}
