import {buildGeometry} from '../geometry/index.js'
import {limb,loft,merged,stone} from './solids.js'

// Long animals. A form gives the middle line `vec3 bodyAt(float k)` from the
// head (0) to the tail (1) and `vec3 bodyOut(float k)`, the way its back looks.
export const serpent=`
// Columns: side, back, forward.
mat3 bodyFrame(float k){
  vec3 go=normalize(bodyAt(k-.01)-bodyAt(k+.01)),up=bodyOut(k);
  up=normalize(up-go*dot(up,go));
  return mat3(cross(up,go),up,go);
}
vec3 tubeAt(vec2 u,float wide){
  float a=6.2832*u.x;
  return bodyAt(u.y)+bodyFrame(u.y)*vec3(cos(a)*wide,sin(a)*wide*1.1,0.);
}
`
// Overlapping scales, their tips look along +y: distance from the middle
// (1 at the rim), a number of its own, position along the scale (-1 to 1).
export const scales=`
vec3 scales(vec2 q){
  float first=ceil(2.*(q.y-.6));
  for(int i=0;i<3;i++){
    float row=first+float(i),shift=.5*mod(row,2.);
    vec2 c=vec2(floor(q.x+shift)+.5-shift,row*.5),d=(q-c)/vec2(.56,.6);
    if(dot(d,d)<1.)return vec3(length(d),cellular(vec3(c,3.)),d.y);
  }
  return vec3(1.,0.,1.);
}
`
// A dragon's head, +z along the snout, the neck joins at the origin.
// Parts: 0 skull, 1 jaw, 2 horns, 3 and 4 upper and lower teeth, 5 eyes.
// `jawed` opens the parts 1 and 4 around their hinge.
export const jawed=`
void jawed(inout vec3 p,inout vec3 n,float part,float open){
  if(abs(part-1.)>.1&&abs(part-4.)>.1)return;
  vec3 hinge=vec3(0.,-.07,.04);
  mat2 m=spun(open);
  p-=hinge;p.yz=m*p.yz;n.yz=m*n.yz;p+=hinge;
}
`
export function dragonHead(roll,{level=0,horns=2}={}){
  const pick=(a,b,c)=>[a,b,c][level],sides=pick(14,10,7),long=roll.range(.92,1.12)
  const skull=loft([[-.2,0,.17,.17,.17],[-.02,.01,.215,.2,.18],[.14,.02,.25,.215,.1],[.28,.02,.205,.17,.065],[.48*long,.005,.135,.11,.05],[.7*long,-.01,.115,.09,.05],[.84*long,-.01,.118,.105,.05],[.95*long,-.02,.07,.06,.035]],{sides})
  const jaw=loft([[0,-.11,.17,.05,.1],[.2,-.13,.15,.03,.09],[.45*long,-.115,.1,.02,.065],[.7*long,-.1,.085,.02,.055],[.86*long,-.085,.06,.035,.05],[.92*long,-.08,.02,.02,.02]],{sides:pick(12,8,6)})
  const pair=<Shape>(make:(side:number)=>Shape)=>[1,-1].map(make),thin={sides:pick(7,5,4),rows:pick(12,7,4)}
  const curve=roll.range(-.12,.3),reach=roll.range(.8,1.15)
  const horn=pair(s=>limb([[s*.1,.16,.06],[s*.17,.32,-.14],[s*(.25+.1*curve),.42+curve*.4,-.45*reach],[s*.22,.42+curve,-.85*reach]],{...thin,radius:v=>(.058*(1-v)+.004)*(1+.12*Math.sin(v*60))}))
  const more=horns>1?pair(s=>limb([[s*.19,.03,.0],[s*.31,.04,-.17],[s*.36,.13,-.42*reach]],{...thin,radius:v=>.04*(1-v)+.003})):[]
  const cheek=horns>2?pair(s=>limb([[s*.17,-.08,.03],[s*.28,-.13,-.1],[s*.33,-.12,-.28]],{...thin,radius:v=>.032*(1-v)+.003})):[]
  const brow=pair(s=>limb([[s*.06,.13,.44],[s*.14,.215,.27],[s*.215,.19,.08],[s*.23,.12,-.06]],{...thin,radius:v=>.014+.032*Math.sin(Math.PI*v)}))
  const nose=pair(s=>limb([[s*.045,.05,.72*long],[s*.06,.085,.82*long],[s*.05,.04,.91*long]],{sides:5,rows:4,radius:v=>.012+.026*Math.sin(Math.PI*v)}))
  const tooth=(down,count)=>pair(s=>Array.from({length:count},(_,i)=>{
    const v=i/(count-1),z=(.3+.56*v)*long,x=s*(.155-.075*v+(v>.8?-.02:.012)),big=.045+.05*Math.exp(-(((v-.86)/.12)**2))+.018*roll.next()
    return limb(down?[[x,-.045,z],[x*1.02,-.05-big*.6,z+.004],[x*.98,-.05-big,z-.012]]:[[x*.86,-.1,z],[x*.88,-.1+big*.55,z],[x*.84,-.1+big*.9,z-.012]],{sides:4,rows:2,radius:v=>.017*(1-v)+.002})
  })).flat()
  const teeth=pick(8,6,0)
  const eyes=pair(s=>stone(roll,{detail:pick(1,1,0),cuts:0,radius:.042}).translate(s*.178,.105,.27))
  const groups=[[skull,...brow,...nose],[jaw],[...horn,...more,...cheek],teeth?tooth(true,teeth):[],teeth?tooth(false,teeth-1):[],eyes]
  const list=groups.flatMap((g,part)=>g.map(body=>[body,part] as const))
  return merged(list.map(([body])=>body),(g,i,index)=>list[index][1])
}

// A bird that flies along +z: part 0 body and tail, 1 the wings, which spread
// to x = -1 and 1 and lie level. `flapped` beats them, `featherCut` parts the
// feathers at the rim, 1 is solid.
export function bird(roll,{level=0,neck=1,tail=1}={}){
  const sides=[9,7,5][level]
  const trunk=loft([[-.4,.01,.025,.016,.012],[-.26,0,.06,.042,.042],[-.04,0,.09,.066,.076],[.12,.012,.078,.064,.062],[.22*neck,.034,.05,.048,.044],[.31*neck,.052,.055,.052,.042],[.38*neck,.044,.032,.028,.024],[.52*neck,.018,.005,.006,.007]],{sides})
  const position=[],index=[],span=[14,9,5][level],fan=[9,7,5][level]
  const sheet=(rows,columns,at)=>{
    const from=position.length/3
    for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++)position.push(...at(i/rows,j/columns))
    for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){const a=from+i*(columns+1)+j,b=a+columns+1;index.push(a,b,a+1,a+1,b,b+1)}
  }
  for(const s of [1,-1])sheet(span,3,(u,v)=>{
    const x=.05+.95*u,front=.13+.16*Math.sin(Math.PI*Math.min(1,u*1.25))-.42*u**3,wide=(.4+.16*Math.sin(Math.PI*u))*(1-.72*u**5)
    return [s*x,.03*Math.sin(Math.PI*v)*(1-u)+.03,front-wide*v]
  })
  const wings=position.length/3
  sheet(2,fan-1,(u,v)=>[(v-.5)*(.09+.42*u)*tail,.005+.02*Math.cos((v-.5)*3),-.3-.36*u*tail+.12*Math.abs(v-.5)*u])
  const g=buildGeometry({position:[position,3]},index),flat=g.toNonIndexed(),part=Array.from(g.index.array,i=>i<wings?1:0)
  flat.computeVertexNormals();g.dispose()
  return merged([trunk,flat],(body,i,which)=>which?part[i]:0)
}
export const flapped=`
void flapped(inout vec3 p,inout vec3 n,float part,float beat,float glide){
  if(part<.5)return;
  float s=sign(p.x),x=abs(p.x);
  float a=(1.-glide)*.72*sin(beat)+.14,b=(1.-glide)*.62*sin(beat-1.1)-.1;
  // The hand of the wing sweeps back on the way up.
  p.z-=.16*max(0.,cos(beat))*(1.-glide)*x*x;
  float inner=min(x,.42),outer=max(0.,x-.42);
  vec2 q=inner*vec2(cos(a),sin(a))+outer*vec2(cos(a+b),sin(a+b));
  float t=x<.42?a:a+b;
  p=vec3(s*q.x,p.y+q.y,p.z);
  n=vec3(n.x*cos(t)-s*n.y*sin(t),s*n.x*sin(t)+n.y*cos(t),n.z);
}
// Folds the wings along the back, 0 spread .. 1 closed, and sets the bird up.
void perched(inout vec3 p,inout vec3 n,float part,float k){
  if(part>.5){
    float s=sign(p.x),x=abs(p.x),front=.13+.16*sin(3.1416*min(1.,x*1.25))-.42*x*x*x,c=max(0.,front-p.z);
    p=mix(p,vec3(s*(.092-.055*x*x),.085-.27*c-.03*x,.17-.62*x-.10*c),k);n=normalize(mix(n,vec3(s,.35,-.1),k));
  }
  float a=.5*k,b=a*(1.-smoothstep(.16,.36,p.z));mat2 m=mat2(cos(b),-sin(b),sin(b),cos(b));p.yz=m*p.yz;n.yz=m*n.yz;
}
float featherCut(vec3 rest,float part){
  float x=abs(rest.x);
  if(part>.5){
    // Long fingers at the tip, short ones along the back rim.
    vec2 q=vec2(x-.34,rest.z-.32);
    float a=atan(q.y,q.x),r=length(q),slot=abs(fract(a*4.6)-.5)*2.;
    float rim=.13+.16*sin(3.1416*min(1.,x*1.25))-.42*x*x*x-(.4+.16*sin(3.1416*x));
    float near=smoothstep(.13,.0,rest.z-rim)*smoothstep(.12,.25,x)+smoothstep(.46,.74,r)*step(.45,x);
    return step(.62*clamp(near,0.,1.),slot+.12);
  }
  float v=rest.z<-.42?abs(fract(rest.x/max(.05,.1-rest.z*.25)*7.)-.5)*2.:1.;
  return step(.45*smoothstep(-.46,-.66,rest.z),v);
}
`

// A wolf about 1.45 high and 2.4 long from nose to tail, paws on the ground,
// facing +z. Sources for `shattered` or parts of one body: 0 trunk, 1 neck and
// head, 2 fore legs, 3 hind legs, 4 tail. The neck turns about (0,.95,.42).
export function wolf({level=0,lean=0}={}){
  const pick=(a,b,c)=>[a,b,c][level],sides=pick(14,10,7),leg={sides:pick(9,7,5),rows:pick(13,8,5)},pair=<Shape>(make:(side:number)=>Shape)=>[1,-1].map(make),thin=1-.16*lean
  const dense=list=>list.flatMap((a,i)=>i<list.length-1&&!level?[a,a.map((v,k)=>(v+list[i+1][k])/2)]:[a])
  const trunk=loft(dense([[-.76,.87,.06,.05,.05],[-.64,.87,.135,.12,.15],[-.44,.87,.165*thin,.15,.18*thin],[-.16,.85,.155*thin,.14,.15*thin],[.12,.84,.185,.17,.22],[.34,.87,.205,.20,.28],[.52,.94,.165,.19,.24],[.62,.99,.10,.12,.14]]),{sides})
  const neck=limb([[0,.90,.34],[0,1.06,.56],[0,1.18,.74],[0,1.22,.86]],{sides,rows:pick(8,5,3),radius:v=>.235-.085*v})
  const head=loft(dense([[.66,1.24,.12,.10,.12],[.78,1.275,.158,.128,.135],[.89,1.265,.150,.108,.125],[.97,1.225,.092,.068,.068],[1.07,1.205,.070,.052,.048],[1.17,1.200,.050,.042,.036]]),{sides})
  const jaw=loft([[.82,1.155,.095,.03,.065],[.97,1.145,.068,.02,.042],[1.11,1.142,.044,.014,.028]],{sides:pick(9,7,5)})
  const ears=pair(s=>limb([[s*.09,1.34,.76],[s*.125,1.44,.75],[s*.135,1.54,.73]],{sides:5,rows:pick(5,3,2),flat:.55,radius:v=>.078*(1-v)**.75+.003}))
  // Tufts on the cheeks.
  const cheeks=pair(s=>[0,1].map(k=>limb([[s*.12,1.26-.09*k,.80-.03*k],[s*.175,1.20-.09*k,.72-.02*k],[s*.20,1.13-.09*k,.62-.02*k]],{sides:5,rows:pick(5,3,2),flat:.7,radius:v=>.085*(1-v)**.8+.003}))).flat()
  const fore=pair(s=>[limb([[s*.125,.86,.36],[s*.14,.56,.31],[s*.13,.30,.35],[s*.13,.05,.33]],{...leg,radius:v=>.125-.075*v+.014*Math.sin(v*9)}),limb([[s*.13,.05,.31],[s*.13,.045,.40],[s*.13,.03,.47]],{sides:leg.sides,rows:4,flat:1.3,radius:v=>.052*(1-.35*v)})]).flat()
  const hind=pair(s=>[limb([[s*.115,.90,-.54],[s*.15,.62,-.43],[s*.145,.36,-.66],[s*.14,.05,-.60]],{...leg,radius:v=>.145-.150*Math.min(1,v*1.25)+.055*Math.max(0,v*1.25-1)+.045*v}),limb([[s*.14,.05,-.62],[s*.14,.045,-.52],[s*.14,.03,-.45]],{sides:leg.sides,rows:4,flat:1.3,radius:v=>.052*(1-.35*v)})]).flat()
  const tail=limb([[0,.90,-.70],[0,.82,-.92],[0,.60,-1.06],[0,.40,-1.18]],{sides:leg.sides,rows:pick(12,7,4),radius:v=>.05+.105*Math.sin(Math.PI*v**.8)*(1-.2*v)-.04*v})
  return [trunk,merged([neck,merged([head,jaw,...ears,...cheeks]).translate(0,-1.2,-.7).scale(1.22,1.22,1.10).translate(0,1.2,.7)]),merged(fore),merged(hind),tail]
}
