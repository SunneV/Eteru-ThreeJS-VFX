import * as T from 'three'
import {frame,skin} from './skin.js'

// Silent Script: rows of signs around the hull. Every sign is written stroke
// by stroke when the wake reaches it, so the text spells itself outwards from
// the hit in both directions of each line.
const head=`
  uniform vec3 pageX,pageY,pageZ;
  uniform float rows,wide;
  float stroke(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a,q=p-a;
    return length(q-d*clamp(dot(q,d)/max(.0001,dot(d,d)),0.,1.));
  }
`
const body=`
    vec3 page=vec3(dot(dir,pageX),dot(dir,pageY),dot(dir,pageZ));
    float pitch=3.14159265/rows,tilt=acos(clamp(page.y,-.9999,.9999));
    float row=min(rows-1.,floor(tilt/pitch)),v=tilt/pitch-row;
    float mid=(row+.5)*pitch,signs=max(3.,floor(6.2831853*sin(mid)/(pitch*wide)));
    float turn=(atan(page.z,page.x)/6.2831853+.5)*signs;
    float slot=min(signs-1.,floor(turn)),u=turn-slot;
    float a=((slot+.5)/signs-.5)*6.2831853;
    vec3 seat=pageX*sin(mid)*cos(a)+pageY*cos(mid)+pageZ*sin(mid)*sin(a);
    vec2 key=vec2(slot,row)+vec2(seed,seed*.37);
    float luck=hash(key*1.31+9.7);
    vec3 part=openAt(seat,.112,.05*luck,.02);
    float told=max(part.z/.11,step(.02,max(bare,rouse))*9.);
    float lit=bare+hold*min(1.,part.x+rouse);
    // Strokes join points of a small grid. Half of the signs are mirrored.
    vec2 p=vec2(mix(u,.5-abs(u-.5),step(.45,luck)),v);
    float d=9.;
    for(int j=0;j<4;j++){
      float k=float(j);
      vec2 h=vec2(hash(key+k*3.17),hash(key.yx+k*5.31));
      vec2 g=vec2(hash(key*1.7+k*2.3),hash(key.yx*1.3+k*7.9));
      vec2 from=.22+.28*floor(h*2.999),to=.22+.28*floor(g*2.999);
      to=mix(to,vec2(from.x,to.y),step(.55,h.x*1.7-h.y*.4));
      float grown=clamp(told*4.-k,0.,1.);
      d=min(d,mix(9.,stroke(p,from,mix(from,to,grown)),step(.001,grown)));
    }
    float px=1.4*length(fwidth(dir))/pitch,w=.034;
    float mark=(1.-smoothstep(w,w+px,d))*min(1.,1.8*w/px);
    float halo=exp(-13.*d);
    // Some rows are rules with ticks instead of signs.
    float rule=step(hash(vec2(row,seed+3.)),.2);
    float bar=min(abs(v-.36),abs(v-.64)),tick=max(abs(u-.5)-.03,abs(v-.5)-.2);
    float ruled=1.-smoothstep(.02,.02+px,min(bar,max(0.,tick)));
    mark=mix(mark,ruled*min(1.,.08/px),rule);
    halo=mix(halo,exp(-16.*min(bar,max(0.,tick))),rule);
    float frameLine=(1.-smoothstep(.012,.012+px,min(v,1.-v)))*min(1.,.03/px);
    f=lit*(.92*mark+.2*halo+.1*frameLine+.03+.2*rim)+part.y*(1.1*mark+.55*halo+.05);
    color=mix(ink,hue,sat(.25+mark+.5*halo));
    white=sat(part.y*1.3*mark+.28*mark*lit);
`
export function script(fx,rng){
  const y=new T.Vector3((rng()-.5)*1.1,1,(rng()-.5)*.9).normalize()
  if(rng()<.4)y.set(1,(rng()-.5)*.6,(rng()-.5)*.6).normalize()
  const x=new T.Vector3(.31,.2,1).cross(y).normalize(),z=new T.Vector3().crossVectors(x,y)
  const simple=fx.options.lod>=2||fx.options.quality==='eco'
  frame(fx.uniforms,{pageX:x,pageY:y,pageZ:z,rows:(simple?8:11)+Math.floor(rng()*(simple?3:7)),wide:.72+rng()*.4})
  skin(fx,'Written shell',{head,body})
  return []
}
