import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {eyes,light} from '../../cuticle.js'
import {bodyFrame} from '../../armature.js'
import {velvet} from './hair.js'

function thorax(d){
  const m=model(d)
  m.hull(0,[[-.679,-.014,.261,.164,.218],[-.437,.004,.293,.276,.245],
    [-.153,.014,.317,.232,.264],[.174,-.029,.302,.179,.213],[.549,-.016,.218,.173,.147]])
  m.hull(1,[[-.12,.092,.271,.189,.118],[.009,.061,.346,.247,.199],
    [.192,.052,.377,.281,.237],[.433,.064,.352,.253,.241],
    [.609,.046,.277,.167,.162],[.684,.011,.172,.131,.119]])
  m.hull(2,[[.472,.016,.147,.122,.128],[.681,.013,.253,.188,.181],
    [.831,-.003,.244,.157,.16],[.976,-.066,.136,.096,.112],[1.014,-.127,.059,.067,.041]])
  for(let i=0;i<8;i++){
    const x=-1.477+.133*i,w=.172+.118*Math.sin(.421*i+.316)
    m.hull(3,[[x-.122,-.031,.64*w,.512*w,.533*w],[x-.071,-.034,w,.792*w,.758*w],
      [x+.023,-.026,w,.743*w,.813*w],[x+.116,-.037,.89*w,.747*w,.664*w]])
  }
  for(const s of [-1,1]){
    const path=(n,points,w,k?)=>m.line(n,points.map(([x,y,z])=>[x,y,s*z]),w,k)
    m.oval(4,[.812,.078,.204*s],[.087,.092,.061],-.317,-s*.229,d.pick(29,17,8))
    m.oval(5,[.881,.048,.161*s],[.081,.051,.041],-.21)
    path(5,[[.886,.059,.171],[1.091,.139,.321],[1.497,.289,.416],[1.839,.314,.626],
      [2.223,.279,.761]],q=>.028-.019*q+.003*Math.cos(161.*q),d.pick(113,64,26))
    path(6,[[.857,-.136,.129],[1.051,-.213,.097],[1.114,-.208,.023]],q=>.068-.062*q)
    path(6,[[.882,-.124,.155],[1.002,-.147,.244],[1.093,-.206,.199],[1.146,-.186,.144]],
      q=>.027+.008*Math.cos(14.*q))
    path(7,[[-1.458,-.034,.126],[-1.696,-.028,.168],[-2.001,.031,.286],[-2.314,.097,.37]],
      q=>.046-.037*q+.005*Math.cos(q*47.819),d.pick(41,25,11))
    path(1,[[.013,.064,.329],[.203,.049,.374],[.426,.073,.352],[.607,.034,.279]],
      q=>.018+.009*Math.sin(q*3.06))
    for(let i=0;i<8;i++){
      const x=-1.481+.132*i,w=.187+.106*Math.sin(.421*i+.316)
      m.oval(8,[x,-.06,s*w],[.046,.031,.016],-.166,0,d.pick(9,7,5))
    }
    m.oval(9,[.335,-.104,.219*s],[.223,.166,.151],-.041)
  }
  return m.finish()
}

const pose=frame+bodyFrame+`
uniform vec4 uCut;
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  if(part==5.){
    float q=smoothstep(.911,2.24,p.x);
    float wave=sin(7.173*uT+uPattern+side-2.46*q);
    float swing=cos(4.937*uT+uPattern+side-3.71*q);
    float space=max(.119,(uCut.x-uDirection*uChest.x)/uChest.w-.978);
    float wall=outAt(2.424,2.916,uCut.x);
    float turn=max(0.,p.x-.894);
    float stop=space*(1.-exp(-turn/space));
    float flex=wall*(turn-stop);
    p.x-=flex+.061*q*wave;
    p.y+=q*(.196*wave+.227*wall);
    p.z+=side*(.379*flex+.187*q*swing);
  }
  if(part==6.)p.z+=side*.029*sin(23.163*uT);
  if((part>=2.&&part<=6.&&part!=3.)||(part==10.&&p.x>.67)){
    p.x-=.59;
    p.xy=spun(uJoints.x)*p.xy;n.xy=spun(uJoints.x)*n.xy;
    p.x+=.59;
  }
  if(p.x<-.628){
    float lag=smoothstep(.612,2.33,-p.x);
    float a=lag*(uJoints.y+.071*sin(7.141*uT+side-lag*3.281));
    p.x+=.63;p.xz=spun(a)*p.xz;n.xz=spun(a)*n.xz;p.x-=.63;
    p.y+=lag*lag*.127*cos(8.*uT+side);
  }
  carry(p,n);
}
`
const paint=eyes+`
vec4 paint(Hit h){
  float k=floor(h.part+.5);
  if(k==4.)return vec4(glass(h),1.);
  vec3 p=h.rest;
  float grain=lattice(118.*p+uPattern);
  float flute=sin(86.*p.x+63.*p.y+grain*6.37);
  float pale=outAt(-.211,.053,p.y);
  vec3 base=mix(umber(),uBody,.32+.488*grain);
  if(k<=3.)base=mix(base,uGlow*.46,pale);
  if(k==1.){
    float lip=ink(.118+p.x,.016)+ink(p.x-.583,.031);
    float cup=length(vec2(p.x-.218,abs(p.z)-.134));
    float arch=ink(cup-.073,.018)+.57*ink(p.x-.057-p.z*p.z*.589,.019);
    float ridge=ink(p.y-.076-.023*sin(p.x*7.),.016);
    base=mix(uBody*.315,uGlow,.023+.073*grain+.31*lip+.152*ridge);
    base*=.821+.36*grain-.324*ink(p.z,.022)-.394*arch;
  }
  if(k==2.)base*=.79-.426*ink(p.x-.687,.017);
  if(k==3.){
    float ring=fract((p.x+1.549)/.133);
    base*=.426+.358*smoothstep(.18,.628,ring);
    base+=uGlow*.127*ink(ring-.31,.091);
  }
  if(k==5.||k==7.)base=mix(uBody*.573,uGlow,.092+.147*flute);
  if(k==8.)base=umber();
  if(k==10.)base=mix(uBody*.517,uGlow,.108+.239*grain);
  vec3 c=lacquer(h,base,k==1.?89.:47.);
  c+=vec3(.437,.584,.739)*sky(h.normal,h.view)*(.339+.362*grain);
  c+=vec3(.217,.409,.683)*fresnel(h.normal,h.view,2.4)*smoothstep(-.07,.154,p.y);
  c*=.632+.373*smoothstep(-.195,.049,p.y);
  return vec4(c,1.);
}
`
const shape=frame+bodyFrame+`
vec3 surface(vec2 q){
  float longWing=seat.y,s=q.x,v=q.y;
  float phi=v*(1.391-.657*longWing);
  float w=(.291+.018*sin(s*4.12))*(1.-longWing*.66*s*s-.29*pow(s,7.));
  float x=-.048-(.879+1.056*longWing)*s+.12*s*v*v;
  float gain=smoothstep(.596,1.842,-x);
  float pleat=.008*cos(6.283185*7.*v);
  float y=.049+(.258-.034*longWing-.104*s)*cos(phi)+pleat-.047*s+.04*gain;
  y+=gain*uJoints.z*.346;
  float z=.001+sin(phi)*w+longWing*.047;
  vec3 p=vec3(x,y,z*seat.x+gain*uJoints.y*x);
  return world(p);
}
`
const veins=light+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float grain=strata(vec3(67.*s,51.*v,uPattern));
  float spar=ink(sin(21.991*v+.813*s),.125);
  float net=ink(sin(29.*s+6.6*v+grain),.173);
  float rim=ink(v,.037)+ink(1.-s,.034);
  vec3 c=mix(uBody*.302,uGlow,.074+.092*grain+.097*spar+.056*net+.131*rim);
  c*=.503+.637*grain;
  c*=1.-.251*ink(v-.032,.019);
  c+=vec3(.119,.056,.013)*ink(1.-s,.031);
  return vec4(lacquer(h,c,98.),1.);
}
`

export function body({group,detail,uniforms,recipe,own}){
  bodies(group,{name:'Mole cricket · velvet, pronotal shield and paired cerci',detail,uniforms,
    geometry:velvet(thorax(detail),detail,recipe,own),pose,paint,side:DoubleSide})
  surface(group,{name:'Mole cricket · short forewings and folded flight wings',detail,uniforms,shape,
    paint:veins,copies:copiesOf(4,i=>[[i%2?1:-1,i>>1,0,0],[0,0,0,0]]),
    columns:detail.pick(46,27,17),rows:detail.pick(31,20,12)})
}
