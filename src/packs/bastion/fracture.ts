// The same plane in both renderers, passing through the selected contact.
// An old project without a break style still sends its lance through.
export function fractureOf(r){
  if(r.shieldMode!=='break')return 'none'
  return ['cleave','implode'].includes(r.wardBreak)?r.wardBreak:'burst'
}

export function cutNormal(s){
  const angle=.57+.13*Math.sin((s.seed??s.id??1)*1.13)
  return [Math.sin(angle),Math.cos(angle)]
}

// The fragment clips opposite sides of the same original pane. This keeps
// the diagonal clean even on the coarsest mesh, without tearing triangles.
export function releaseVertex(kind){
  if(kind==='cleave')return `
    uniform float cutSide;
    uniform vec2 cutNormal;
    vec3 displaced(vec3 p){
      float split=smoothstep(.373,.565,cycle);
      float fall=smoothstep(.49,.81,cycle);
      vec3 d=p-site;
      d.xy=rot(cutSide*(split*.14+fall*.33))*d.xy;
      d.z+=cutSide*.32*split;
      d.xy+=cutSide*cutNormal*(.88*split+.66*fall);
      d.y-=fall*fall*2.7;
      return site+d;
    }`
  if(kind==='implode')return `
    vec3 displaced(vec3 p){
      vec3 d=p-site;
      float radius=length(d);
      float pull=smoothstep(.354,.655,cycle);
      float delay=smoothstep(.0,4.7,radius);
      float shrink=1.-pow(pull,1.+delay*.76);
      float angle=sign(pulse.x)*pull*(1.71+delay*.66);
      d.xy=rot(angle)*d.xy;
      d.z+=sin(pull*3.141593)*.35*radius;
      return site+d*max(.001,shrink);
    }`
  return 'vec3 displaced(vec3 p){return p;}'
}

export function releaseFragment(kind){
  if(kind==='cleave')return `
    uniform float cutSide;
    uniform vec2 cutNormal;
    float rupture(){
      vec2 d=P.xy-site.xy;
      float plane=dot(d,cutNormal);
      if(plane*cutSide<0.)discard;
      float traverse=abs(dot(d,vec2(cutNormal.y,-cutNormal.x)));
      float age=hit-traverse*.033;
      float nick=smoothstep(-.012,.013,age);
      float hot=exp(-max(0.,age)*1.49);
      return nick*hot*(2.1*exp(-abs(plane)*23.)+.47*exp(-abs(plane)*4.3));
    }`
  if(kind==='implode')return `
    float rupture(){
      float pull=smoothstep(.36,.65,cycle);
      float dist=length(P-site);
      float front=dist-(1.-pull)*4.65;
      float charge=sin(pull*3.141593);
      return charge*(.043+.49*exp(-abs(front)*3.1))+.15*pull;
    }`
  return 'float rupture(){return 0.;}'
}

// Detached fragments follow a curved inward path instead of gravity.
export const inwardDebris=`
  float delay=.366+.071*ra+.012*rad;
  float travel=smoothstep(delay,.649+.047*rb,cycle);
  vec3 d=p-site;
  d.xy=rot(sign(pulse.x)*travel*(2.1+ra*2.7))*d.xy;
  d.z+=.25*rad*sin(travel*3.141593);
  p=site+d*(1.-travel);
  alpha=smoothstep(.0,.11,travel)*(1.-smoothstep(.76,1.,travel))*.84;
  angle=rb*6.283185+travel*4.;
  extent=vec2(.073,.25+.18*ra)*alpha;
`
