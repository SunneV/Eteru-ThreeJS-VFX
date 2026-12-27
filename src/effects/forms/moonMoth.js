import {flaps,flutters,mothBuild,mothOutline,mothPaint,mothUniforms,pinionPlan,pinions,shine} from '../../core/formKit/index.js'
import {copiesOf,surface} from '../../core/formKit/parts.js'

// A moth as wide as a house, with three pairs of wings. It moves them as moths
// do: they unfold, shiver, clap over the back and glide. Every wing swings on its
// own hinge, the front pair first. Each is one velvet sheet, and the seed draws
// its rim, tails, veins and what is painted on it. Silver scales come off with
// every flap, the hardest one throws off small moths, and at the end the whole
// moth falls apart into them.
export const plan=seed=>{
  const {layout,motif,tails,...build}=mothBuild(seed)
  return {...pinionPlan(seed,{count:[3,5]}),layout,signs:motif+1,tails,build:{layout,motif,...build},cut:build.wings.map(w=>[...w.cut,...w.rim])}
}
const place='vec3(hinge[int(seat.y+.5)].xy+mothPlace(int(seat.y+.5),seat.z,seat.w*.92),0.)'
// A sheet: seat (side, 0 front 1 middle 2 back).
const sheet=mothOutline+`
vec3 surface(vec2 u){
  float side=seat.x,k=seat.y,a=across1(u.x),v=u.y;
  int i=int(k+.5);
  vec4 c=cut[i],h=hinge[i],free=wingFree(k,side,second-.06*v);
  float open=free.z,tail=c.w*tailOf(i,a)*smoothstep(.45,1.,v),b=mix(c.x,c.y,a)+tail*free.y*.55,r=v*rimAt(i,a,v)*seat.z*(.30+.70*open);
  // A wing just unfolded is creased along its veins, then it lies in a shallow bowl.
  float crease=(.022+.16*(1.-open))*sin(a*37.7)*v*smoothstep(1.,.7,v),bowl=-.10*sin(3.1416*a)*v*(1.-v)*4.*.5;
  vec3 p=vec3(h.x+cos(b)*r,h.y+sin(b)*r,-.045*k+crease+bowl+tail*free.x*.9+.018*v*v*sin(6.2832*(life*floor(cycle*2.6+.5)+a*1.5)+k*2.+side));
  return borne(p,k,side,v,v,second);
}
`
const velvet=mothPaint+`
uniform float second,leaves,fades,opens,unfolds;
uniform vec4 strokes[5];
vec4 paint(Hit h){
  float a=across1(h.uv.x),v=h.uv.y,w=h.seat.y*.5,flush=0.;
  int i=int(h.seat.y+.5);
  for(int j=0;j<5;j++){float u=(second-strokes[j].x)/max(.1,strokes[j].y)+.22-.6*v;flush+=strokes[j].z*smoothstep(-.1,.02,u)*exp(-3.4*max(0.,u));}
  float n=strata(vec3(a*5.,v*4.,w*9.+pattern)),gone=clamp((second-leaves)/fades,0.,1.),left=1.1-1.5*gone-.35*v+.8*(n-.5),born=clamp((second-opens-.4*w*unfolds)/unfolds,0.,1.)*1.7-v*1.1+.5*(n-.5);
  if(opens<0.)born=1.;
  if(leaves<0.)left=1.;
  if(min(left,born)<=0.)discard;
  vec3 col=mothPaint(i,a,v,h.normal,flush);
  col+=mix(body,glow,.7)*(.35*smoothstep(.93,1.,v)+.25*fresnel(h.normal,h.view,3.))+glow*1.6*(exp(-22.*max(0.,left))*step(.001,gone)+exp(-22.*max(0.,born))*step(second,opens+1.9*unfolds));
  return vec4(col,1.);
}
`
// Down at the roots of the wings. seat: side, wing, across it, how far out.
// trait: dice, length, width, dice.
const fur=mothOutline+`
vec3 surface(vec2 u){
  float side=seat.x,k=seat.y,id=trait.x*31.,v=u.y,open=wingFree(k,side,second).z;
  int i=int(k+.5);
  float b=mix(cut[i].x,cut[i].y,seat.z),turn=b+(trait.w-.5)*.9+.5*v*(trait.x-.5)+.06*sin(6.2832*life*floor(cycle*1.7+.5)+id)*v;
  float grown=(1.-goneAt(k,.0,trait.x))*smoothstep(.1,.6,open),len=trait.y*grown;
  vec2 root=hinge[i].xy+vec2(cos(b),sin(b))*seat.w,go=vec2(cos(turn),sin(turn));
  vec3 p=vec3(root+go*len*v+vec2(-go.y,go.x)*(u.x-.5)*trait.z*grown*(1.-.85*v*v),-.045*k+.03+len*(.62*v-.42*v*v)*(.6+.9*trait.w));
  return borne(p,k,side,.1,.1,second-.10*v);
}
`
const down=`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float v=h.uv.y,lit=keyed(h.normal)*.55+.45;
  vec3 col=mix(mix(deep*.7+vec3(.012,.012,.03),body*.38,smoothstep(.1,.6,v)),mix(glow,vec3(.78,.76,1.),.6)*.62,smoothstep(.55,1.,v)*(.35+.65*h.trait.w));
  return vec4(col*lit*(.7+.6*h.trait.x),1.);
}
`
const scale=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float c=smoothstep(1.,.3,length(f*vec2(1.5,1.)));return vec4(mix(body,mix(glow,vec3(.9,.95,1.),.6),.5+.5*f.y)*1.5,c);}
`
const kind=({build:{wings}},size)=>{
  const high=[2.80,2.66,2.50]
  return {take:[.06,.52,.80],limb:{bend:.4,rise:.1,sweep:.1,lay:[-1.2,-.5]},rows:[],
    pairs:()=>wings.map(({cut},k)=>({lift:(cut.x+cut.y)*.5,spread:cut.z/3.6,high:high[k]})),
    hang:flaps(wings.map(({cut},k)=>[.09,high[k],[.24,0,-.30][k],cut.z*size])),
    dust:{count:760,size:[.010,.028],rise:-.35,air:2.3,spread:.9,stretch:.6,speck:scale},events:{many:[240,620,300],force:.8,fall:1.5}}
}

export default function moonMoth(group,recipe){
  const form=plan(recipe.seed),size=form.size*(.84+.08*form.shape),w=pinions(group,recipe,form,kind(form,size)),{detail}=w,wings=[2,1,0].flatMap(k=>[-1,1].map(side=>[side,k,size,0])),{roll}=form
  const uniforms={...w.uniforms,...mothUniforms(form.build)}
  surface(group,{name:'Wings',columns:detail.pick(64,36,18),rows:detail.pick(26,16,9),uniforms,detail,shape:w.sheets+sheet,paint:velvet,copies:copiesOf(wings.length,i=>[wings[i],[0,0,0,0]])})
  surface(group,{name:'Down',columns:1,rows:detail.pick(4,3,2),uniforms,detail,shape:w.sheets+fur,paint:down,copies:copiesOf(detail.copies(780,120),i=>[[i%2?1:-1,(i>>1)%3,roll.next(),.34*roll.next()**1.4*size],[roll.next(),roll.range(.20,.46)*size,roll.range(.016,.034)*[1,1.3,1.8][detail.level],roll.next()]])})
  flutters(group,w,{place,uniforms,code:mothOutline})
  shine(group,w,{light:.6})
  return w.tick
}
