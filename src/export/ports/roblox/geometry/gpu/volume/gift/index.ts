import {boxes} from './boxes.js'
import {fir} from './fir.js'
import {bulbs,garland} from './lights.js'

// Reuse the authored screen pattern, sampled along the local face normal.
// The shader's screen-space derivative becomes a constant object-space width.
function screen(fs,chips){
  const first=fs.indexOf('float cutSun('),last=fs.indexOf('vec4 paint(Hit',first)
  if(first<0||last<0||!fs.includes('vec3 screen('))return null
  const scene=fs.slice(first,last).replace('fwidth(g)','vec2(.042)')
  if(/\b(fwidth|dFdx|dFdy)\b/.test(scene))return null
  return scene+`
    void main(){
      vec3 p=position,n=normal;
      float t=now(),id=trait.w;
      ${chips?'':`if(uv.x>.5){
        vec3 inset=max(vec3(.24),.5-.006/max(trait.xyz,vec3(.001)));
        p=sign(p)*mix(inset,vec3(.5),abs(n));
      }`}
      pose(p,n);
      rbFlux=vec4(0.);
      if(dot(p,p)<1e-10)return;
      float dye=fract(id*13.);
      vec3 tone=dye<.33?vec3(1.,.15,.45):dye<.66?vec3(.1,.95,1.):glow;
      vec3 local=p/size-vec3(0.,2.15,0.);
      vec3 dir=normalize(-normalize(n)+.07*local+vec3(.003,.01,.004));
      float back=step(6.65,t),hot=exp(-2.4*max(0.,t-5.05))+.8*back*smoothstep(6.65,7.9,t);
      vec3 col;
      float alpha=1.;
      if(uv.x<.5)col=mix(tone,glow,.1+.3*hot)*(1.12+.8*hot);
      else{
        col=screen(local*${chips?'.35':'1.'},dir,id,${chips?'back>.5?6.65*2.-t:t':'reel(t)'});
        ${chips?`col*=.72+.65*hot;
        alpha=step(.16,fract(id*17.));`:`
        vec2 opening=frame(t);
        col=mix(glow*1.5,col,smoothstep(.02,.5,min(opening.x,opening.y)));
        float hold=step(4.75,t)*step(t,5.05);
        col=mix(col,(1.-min(col,vec3(1.)))*mix(glow,body,.3)*.8,hold*step(.45,fract(t*13.)));`}
      }
      ${chips?'if(fract(id*23.)<.14)col=vec3(dot(col,vec3(.3,.6,.1)))*glow;':''}
      rbFlux=vec4(col,alpha);
      gl_Position=modelMatrix*vec4(p,1.);
    }`
}

const ribbon=`
  float key(vec3 n){return .59+.42*dot(normalize(n),normalize(vec3(-.4,.8,.53)));}
  void main(){
    vec3 p=position,n=normal;
    float t=now();
    pose(p,n);
    vec3 q=p/size,warm=mix(body,glow,.45);
    float light=key(n);
`

const parcel='uniform vec3 dyes[4];'+ribbon+`
    float left=leftOf(q.y+.15*trait.z,lattice(q*7.),t),elapsed=t-seat.w;
    int a=int(trait.w),b=int(mod(trait.w+1.+floor(trait.z*2.),4.));
    float shine=lampsOn(q,t)+starOn(q,t);
    vec3 cloth1=mix(dyes[a],mix(dyes[b],glow,.22),uv.x);
    vec3 col=cloth1*(.71+.20*part+.48*uv.x)*(.35+light+.26*shine);
    col+=warm*(.06*uv.x+(.25+uv.x)*(1.-smoothstep(.41,1.36,elapsed)));
    rbFlux=vec4(col,step(0.,left)*step(0.,elapsed));
    gl_Position=modelMatrix*vec4(p,1.);
  }`

const chest='uniform vec3 cloth,trim,silk;'+ribbon+`
    float left=goneOf(q,t),lit=litOf(t);
    vec3 dye=mix(cloth,trim,.18+.14*sin(pattern+part*2.));
    vec3 col=mix(dye,silk,min(1.,uv.x))*(.48+.85*light)+warm*.14*lit;
    if(uv.x>1.5)col=vec3(.62,.31,.089)*(.62+.52*light)+warm*.65*lit;
    col+=warm*.48*max(0.,1.-abs(left)*14.);
    rbFlux=vec4(col,step(0.,left));
    gl_Position=modelMatrix*vec4(p,1.);
  }`

export function giftSurface(g,{uniforms:u,vertexShader:vs,fragmentShader:fs},count){
  if(!g.attributes.seat||!g.attributes.trait||!u.body||!u.glow||!u.size)return null
  vs=vs.replace(/vec3 eyePoint\(\)\{[^}]*\}/,'')
  if(u.garland&&u.beyond){
    if(u.sheet)return fir(g,vs,fs,count)
    if(vs.includes('vec4 mote(float l)'))return bulbs(g,vs)
    if(vs.includes('float twist=q*garland.x'))return garland(vs)
  }
  const start=vs.indexOf('void main()')
  if(start<0||!vs.includes('void pose(inout vec3 p,inout vec3 n)'))return null
  let parts,body,importance
  if(u.beats&&u.sun&&vs.includes('float fault(')&&fs.includes('fract(id*13.)')){
    const chips=vs.includes('float flown(')
    parts=1
    body=screen(fs,chips)
    importance=chips?5.3:6.25
  }else if(g.attributes.part&&u.garland&&u.dyes&&vs.includes('vec2 fallOf(')){
    parts=2
    body=parcel
    importance=7
  }else if(g.attributes.part&&u.lidWay&&u.silk&&u.trim&&u.cloth&&vs.includes('void standing(')){
    parts=6
    body=chest
    importance=2
  }
  if(!body)return null
  const geometry=boxes(g,parts)
  if(!geometry)return null
  const vertex=vs.slice(0,start)+'\nuniform vec3 deep,body,glow;\nvarying vec4 rbFlux;\n'+body
  return {geometry,vertex,importance,whole:true,emissive:parts===1}
}
