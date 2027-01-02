import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {web} from './web.js'
import {spars} from './spars.js'
import {light} from '../cuticle.js'
import {steps,elbowFor,wrist} from './fan.js'
import {veinMap} from './veins.js'

const shape=web+'vec3 surface(vec2 q){return world(membrane(q));}\n'
const paint=light+`
uniform float uBreed,uFirstFold;
uniform vec4 uEffort,uHinges;
uniform vec3 uLamp;
uniform sampler2D uBranches;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  vec4 node=texture2D(uBranches,h.uv);
  float edge=min(min(v,1.-v),min(s,1.-s)*2.1);
  float outer=ink(edge,.008+.012*(1.-v));
  float spine=max(outer,max(node.r,.883*node.g));
  float rim=max(.0,node.b-spine);
  float fold=min(abs(s-uFirstFold),abs(s-${wrist/steps}));
  float crease=ink(fold,.0037);
  float hair=fract(37.1*s-2.37*v+.341*sin(v*7.+s*11.))-.5;
  float fibres=ink(hair,.047)*smoothstep(.597,.927,v);
  float key=keyed(n),edgeLight=fresnel(n,eye,2.1);
  float oil=dot(n,eye)*10.13+5.73*s+1.473*v+.45*sin(v*11.+s*24.)+.792*node.a;
  vec3 prism=.5+.5*cos(oil+vec3(.31,2.36,4.27));
  vec3 tint=uBreed<.5?vec3(.717,1.,.823):uBreed<1.5?vec3(1.,.761,.542):
    uBreed<2.5?vec3(.649,.811,1.):vec3(.799,1.,.586);
  float open=.284+.716*uHinges.y;
  vec3 c=(vec3(.149,.127,.121)+.274*prism+.23*edgeLight)*(.66+.56*key)*tint;
  c*=.886+.228*node.a;
  c+=vec3(.742,.871,.947)*(.681*sky(n,eye)+.462*gloss(n,eye,35.));
  c+=vec3(.172,.171,.187)*(.54*fibres+.993*rim+.927*crease);
  c+=tint*(.106+.194*edgeLight)*outer;
  vec3 vein=mix(vec3(.146,.069,.037),uGlow,.089+.269*key+.193*edgeLight);
  if(uBreed>1.5&&uBreed<2.5)vein=mix(vein,vec3(.423,.337,.226),.413);
  vein+=vec3(.241,.199,.097)*node.r*(.493+.5*key);
  c=mix(c,vein,spine)*(.677+.323*open);
  vec3 delta=h.pos-uLamp;
  c+=uGlow*uEffort.w*.101/(.136+dot(delta,delta));
  float opacity=.281+.193*edgeLight+.661*spine+.173*crease+.107*rim+.083*fibres+.099*node.a;
  return vec4(c,clamp(opacity,.259,.986));
}
`

export function wings({group,detail,uniforms,record:{form}}){
  const map=veinMap(form,detail.pick(384,256,128))
  uniforms.uBranches={value:map}
  uniforms.uFirstFold={value:elbowFor(form)/steps}
  spars(group,detail,uniforms)
  surface(group,{name:'Beetle · folded fans, radial veins and yielding tips',detail,uniforms,shape,paint,
    columns:detail.pick(90,54,36),rows:detail.pick(33,21,12),transparent:true,order:4,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]])})
}
