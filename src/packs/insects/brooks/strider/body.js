import {model} from '../../model.js'
import {carapace} from '../carapace.js'
import {legs} from '../limbs.js'

function abdomen(m,p,d){
  const small=d.pick(10,7,5)
  for(let i=0;i<8;i++){
    const u=i/8,x=-.259-u*.797*p.length,l=.109*p.length
    const w=(.113-.018*u-.072*u**3)*p.girth,y=.068*u*u-.021
    m.hull(10+u,[[x-l,y,w*.864,w*.756,w*.557],[x-l*.917,y,w,.77*w,.612*w],
      [x-l*.493,y+.005,w*1.031,.798*w,.66*w],[x,y,w*.913,.638*w,.536*w]])
    for(const s of [-1,1]){
      m.oval(9,[x-.53*l,y+.015,w*.963*s],[.064,.014,.017],-.031,.021*s,small)
      m.oval(9.49,[x-.71*l,y-.013,w*.979*s],[.009,.008,.006],0,0,d.pick(7,5,4))
    }
  }
  for(const s of [-1,1]){
    const x=-.248-.793*p.length
    m.line(11,[[x+.054,.056,.042*s],[x-.023,.067,.041*s],[x-.087,.105,.054*s]],q=>.021-.019*q,5)
  }
}

function torso(m,p,d){
  m.hull(1,[[-.33,-.011,.088,.072,.062],[-.266,-.006,.129,.114,.092],
    [-.174,-.002,.154,.132,.115],[.043,.006,.144,.139,.118],[.201,.018,.112,.105,.101],
    [.34,.026,.097,.097,.107],[.436,.033,.078,.073,.064]])
  m.hull(2,[[.114,.033,.074,.096,.033],[.153,.047,.129,.092,.057],
    [.243,.062,.133,.097,.076],[.384,.053,.122,.098,.064],[.413,.054,.096,.081,.047]])
  m.line(2.4,[[-.245,.108,0],[-.096,.137,0],[.096,.144,0],[.19,.137,0]],q=>.012-.007*q,8)
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,s*z]
    m.line(2.56,[at(-.327,.008,.095),at(-.186,.042,.147),at(.049,.053,.138),
      at(.196,.061,.118),at(.344,.068,.115),at(.406,.071,.089)],q=>.021-.008*q,22)
    m.line(2.43,[at(-.201,.091,.102),at(-.108,.104,.09),at(.042,.117,.086),
      at(.168,.129,.068),at(.279,.131,.078),at(.381,.115,.076)],q=>.012-.007*q,14)
    for(const [x,z,r] of [[-.19,.112,.075],[.028,.128,.081],[.361,.088,.049]]){
      m.oval(2.19,at(x,-.041,z),[r*1.144,r*.966,r],-.23,s*.28,d.pick(17,11,7))
      m.oval(2.3,at(x,-.036,z+r*.413),[r*.883,r*.711,r*.707],-.23,s*.28,d.pick(12,9,5))
    }
  }
  abdomen(m,p,d)
}

function face(m,d){
  m.hull(3,[[.371,.053,.072,.061,.072],[.442,.052,.109,.089,.104],
    [.53,.046,.118,.123,.103],[.603,.028,.106,.112,.084],[.683,.012,.049,.074,.069]])
  m.line(6,[[.671,-.001,0],[.651,-.089,0],[.565,-.121,0],[.391,-.147,0]],q=>.032-.019*q,16)
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,s*z]
    m.oval(3,at(.491,.058,.103),[.113,.092,.073],.135,.24*s)
    m.oval(4,at(.511,.071,.119),[.103,.097,.079],.148,.237*s,d.pick(30,18,11))
    m.line(5,[at(.517,.161,.035),at(.569,.144,.055),at(.613,.107,.079)],q=>.013-.009*q,7)
    m.oval(5,at(.623,.049,.086),[.039,.034,.033],-.147,0,d.pick(15,9,6))
    const path=[at(.635,.056,.093),at(.958,.191,.213),at(1.089,.223,.326),at(1.277,.237,.411),at(1.49,.187,.518)]
    for(let i=0;i<4;i++){
      const a=path[i],b=path[i+1],r=.016-.0025*i
      m.line(7,[a,[(a[0]+b[0])/2,.5*(a[1]+b[1])+.015,.5*(a[2]+b[2])],b],q=>r*(1-.37*q),8)
      m.oval(7,a,[1.34*r,r*1.2,r*1.2],.24,0,d.pick(9,6,4))
    }
  }
}

const finish=`
vec3 coat(Hit h){
  vec3 p=h.rest,n=h.normal;
  float grain=strata(79.*p+uPattern);
  float silk=smoothstep(.54,.91,lattice(p*vec3(19.,171.,107.)+uPattern));
  float amber=.114+.21*grain;
  vec3 dye=mix(umber(),uBody,amber);
  float tag=h.part;
  float line=ink(tag-9.,.031)+ink(tag-2.56,.024);
  if(abs(tag-2.43)<.051||abs(tag-5.)<.03)dye=honey()*.671;
  if(abs(tag-2.)<.1)dye=mix(dye,uBody,.18+.14*grain);
  if(tag>9.9){
    float edge=ink(fract(tag)-.71,.141);
    float seam=ink(abs(p.z)-.024-.011*sin(14.*p.x),.006);
    float puncture=ink(sin(p.x*53.+1.2),.21)*smoothstep(.069,.129,abs(p.z));
    dye=mix(dye,uBody,.062+.192*edge+.143*seam);
    dye=mix(dye,umber(),.59*puncture);
  }
  if(tag>6.5&&tag<8.)dye=mix(dye,umber(),.533);
  dye=mix(dye,vec3(.811,.78,.63),min(1.,line)*(.722+.22*grain));
  vec3 c=lacquer(h,dye,81.);
  c+=vec3(.12,.19,.23)*silk*(.262+.783*fresnel(n,h.view,1.5));
  float edge=fresnel(n,h.view,1.87);
  return c+.236*honey()*sky(n,h.view)+edge*vec3(.224,.145,.081);
}
`
export function body(s){
  const m=model(s.detail)
  torso(m,s.own,s.detail)
  face(m,s.detail)
  carapace(s,m,{name:'Water strider · silver flank, rostrum and eight plates',wet:true,
    neck:.399,base:-.252,whisker:[.658,1.491],roll:.543,finish})
  legs(s,[1.011,1.055,.964],1.187,.087,true)
}
