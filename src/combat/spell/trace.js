import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// What the ground gets from a flight: the light of the body as it passes and,
// below a low one, a trace that stays for a moment. q.x is across the way in
// metres, q.y along it, age the time since the body was above this spot.
export const marks={
  fire:`
    float burn=fbm(q*vec2(2.6,1.1)+seed),fine=noise(q*vec2(9.,3.4)+seed);
    float width=.5+.45*burn;
    float in1=1.-smoothstep(width*.55,width,abs(q.x)/reach);
    // Patches that caught fire: they glow from their edges inwards.
    float coal=noise(q*vec2(17.,11.)+seed*3.),hot=exp(-age*2.6);
    float patch1=smoothstep(.35,.95,burn*.75+fine*.4)*(.35+1.1*coal*coal);
    dark=in1*(.45+.4*burn)*low;
    light=mix(uBody,uEdge,patch1*hot)*patch1*in1*hot*1.5*low;`,
  ice:`
    // Rime grows out of the middle in feathers, branch by branch.
    float side=abs(q.x)/reach,torn=fbm(vec2(q.y*2.2,sign(q.x))+seed);
    float edge=(.45+.75*torn)*(1.-exp(-age*5.));
    vec2 s=vec2(q.y-abs(q.x)*.85+(q.x>0.?5.3:0.),abs(q.x))*2.2+seed;
    float plume=0.,w=.6;
    for(int i=0;i<3;i++){
      float n=noise(s*vec2(1.9,.45)+n1(s)*.7);
      plume+=w*pow(max(0.,1.-abs(n*2.-1.)),7.);
      s=mat2(.8,.6,-.6,.8)*s*1.9+3.1;w*=.62;
    }
    float in1=1.-smoothstep(edge*.6,edge,side),front=exp(-abs(side-edge*.85)*13.)*exp(-age*2.4);
    float worn=1.-smoothstep(.45,1.,age/span+.35*(torn-.5));
    light=(uEdge*(plume*.75+.1)+uCore*(plume*plume*.35+front*.35*torn))*in1*worn*low;
    dark=.4*in1*worn*(.3+plume)*low;`,
  wind:`
    // Combed dust: lines that bend outwards, and a clean lane in the middle.
    float side=abs(q.x)/reach;
    float comb=noise(vec2(q.x*13.+q.y*.7+seed,q.y*.9-age*3.)),wisp=noise(vec2(q.x*4.+seed,q.y*.5-age*2.));
    float lane=smoothstep(.15,.5,side)*(1.-smoothstep(.7,1.15,side-.35*age));
    float line=smoothstep(.55,.85,comb*.7+wisp*.4)*lane*exp(-age*3.2)*low;
    light=mix(vec3(.2,.19,.16),uEdge*.5,.35)*line;dark=line*.35;`,
  light:`
    // Light through a broken grille: five straight lanes, and in each of them
    // splinters of their own length, some of them missing.
    float x=q.x/reach*2.6,lane=floor(x+.5),off=abs(x-lane),h0=hash(vec2(lane*3.7,floor(seed*9.)));
    float n=q.y*(.26+.34*h0)+h0*7.,h1=hash(vec2(floor(n),lane+seed)),span1=.4+.58*h1;
    float f=fract(n)/span1,blade=f<1.?pow(max(0.,sin(3.1416*f)),.7)*(.35+.65*f):0.;
    float in1=(1.-smoothstep(blade*(.12+.24*h1),blade*(.12+.24*h1)+.03+fwidth(x),off))*step(abs(lane),2.)*step(.24,h1)*step(.02,blade);
    float on=step(age,.35+.12*(2.-abs(lane))+.3*hash(vec2(floor(n),lane)))*(1.-exp(-age*40.));
    light=(uBody*.8+uEdge*.45*blade+uCore*exp(-age*12.)*.6)*in1*on*exp(-age*2.4)*(1.-.2*abs(lane))*low;dark=in1*on*.2;`,
  lunar:`
    // Wet sand after a wave: a silver lip that draws back to the middle.
    float side=abs(q.x)/reach,wash=(.95+.3*noise(vec2(q.y*1.3,seed))*sin(q.y*2.+seed))*(1.-.75*(1.-exp(-age*2.2)));
    float lip=(exp(-abs(side-wash)*21.)+.4*exp(-abs(side-wash*.7)*17.))*pow(noise(vec2(q.y*2.3,side*2.+seed)),1.6)*2.;
    float wet=(1.-smoothstep(wash*.8,wash,side))*exp(-age*2.3);
    light=(uEdge*.7+uCore*.5)*lip*exp(-age*1.9)*low+uBody*wet*.22*low;dark=wet*.35*low;`,
  eclipse:`
    // The light is gone from the ground, and the hole in it smoulders.
    float torn=fbm(q*vec2(2.1,1.)+seed),side=abs(q.x)/reach;
    float width=.42+.55*torn,shut=width*(1.-smoothstep(.25,1.,age/span));
    float in1=1.-smoothstep(shut*.92,shut,side);
    float rim=exp(-abs(side-shut)*20.)*smoothstep(.3,.7,noise(q*vec2(6.,3.)+seed));
    dark=in1*.9*low;light=(uBody*1.2+uEdge*rim)*rim*low*(1.-age/span);`
}
export const spans={fire:1.15,ice:1.7,wind:.75,light:1.1,lunar:1.2,eclipse:1.2}
export const pools={fire:1.05,ice:.8,wind:.35,light:1,lunar:.7,eclipse:.55}

export function createTrace(group,table,tones,skin,{compact=false,wide=1,low=1,pool=1}={}){
  const cells=compact?14:28,span=spans[skin]
  const lane=new T.PlaneGeometry(2,1,1,cells).translate(0,.5,0)
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},fragmentChunks:['hash21_a','noise2d','fbm3'],
    polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
    vertex:tableChunk(table.slots)+`
      varying vec2 q;
      varying float age,high,reach,seed,power,born;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.),body=cell(row,1.);
        float from=max(when.x,uTime-${span.toFixed(2)}),to=min(when.z,uTime);
        if(uTime<=when.x||from>=to){nowhere();return;}
        // The last cell reaches ahead of the body, so the light has a front.
        float f=position.y,tau=mix(from,to,min(1.,f*${(cells/(cells-1)).toFixed(4)}));
        vec4 at=flown(row,when,tau);
        // A strip this wide folds over itself if it turns with a corkscrew.
        // It keeps to the straight way and is only pushed aside.
        vec2 way=cell(row,2.).xz;
        way=dot(way,way)>1e-5?normalize(way):vec2(0.,1.);
        reach=body.x*(1.35+.12*at.y)*${wide.toFixed(2)};
        q=vec2(position.x*reach*1.7,at.w);
        vec2 spot=at.xz+vec2(-way.y,way.x)*q.x;
        if(f>.999){spot+=way*reach*1.7;q.y+=reach*1.7;}
        age=max(0.,uTime-tau)-(f>.999?.09:0.);
        high=at.y;seed=fract(when.w)*17.;born=tau-when.x;
        power=uMood[k].y*(uTime<when.z?1.:0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(spot.x,${(floorY+.02).toFixed(4)},spot.y,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      varying vec2 q;
      varying float age,high,reach,seed,power,born;
      float n1(vec2 p){return noise(p*.7+4.3)-.5;}
      const float span=${span.toFixed(2)};
      void main(){
        float low=clamp(1.5-high*.62,0.,1.)*${low.toFixed(2)},dark=0.;
        vec3 light=vec3(0.);
        if(age>=0.&&low>.01){${marks[skin]}
          float out1=(1.-smoothstep(.6,1.,age/span))*smoothstep(0.,.14,born)*smoothstep(0.,.05,age);
          light*=out1;dark*=out1;
        }
        // The pool of light under the body, broken up by the grain of the floor.
        float x=q.x/(reach*(.75+.25*high)),y=age*9.;
        float pool=exp(-x*x*2.1-(y>0.?y*${(.75/pool).toFixed(3)}:y*y*22.))/(1.+.42*high*high);
        float grain=.55+.9*fbm(q*3.1+seed);
        pool*=smoothstep(-.02,.1,born);
        light+=(uBody*.75+uEdge*.3)*pool*grain*power*${(pools[skin]*pool**.5).toFixed(2)};
        float side1=1.-smoothstep(.72,1.,abs(q.x)/(reach*1.7));
        gl_FragColor=vec4(light*side1,dark*side1);
        if(gl_FragColor.a<.003&&max(light.r,max(light.g,light.b))<.003)discard;
      }`})
  return layer(group,'Trace on the ground',dealt(lane,1,table.slots,15),material,2)
}
