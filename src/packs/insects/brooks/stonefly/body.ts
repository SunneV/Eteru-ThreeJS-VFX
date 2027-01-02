import {model} from '../../model.js'
import {carapace} from '../carapace.js'
import {legs} from '../limbs.js'

function tail(m,p,d){
  const length=.822*p.length
  for(let i=0;i<10;i++){
    const u=i*.1,x=-.246-u*length,l=.105*length
    const w=(.14-.048*u-.041*u**4)*p.girth,y=-.012-.038*u+.023*u**3
    m.hull(10+u,[[x-l,y,w*.847,w*.714,w*.624],[x-l*.917,y,w,.777*w,.614*w],
      [x-l*.461,y+.005,w,.797*w,.665*w],[x,y,w*.913,.692*w,.556*w]])
    for(const s of [-1,1])m.oval(9,[x-.53*l,y,w*.966*s],[l*.408,.029,.012],.093,0,d.pick(8,6,4))
  }
  for(const s of [-1,1]){
    const x=-.219-length
    const at=q=>[x-.447*q,-.041+.102*q*q,(.031+.182*q)*s]
    const path=[at(0),at(.37),at(.75),at(1)]
    m.line(11,path,q=>(.032-.024*q)*(.91+.101*Math.cos(23*Math.PI*q)),d.pick(43,27,13))
    for(let i=0;i<12;i++){
      const radius=.034-.00221*i
      m.oval(11,at(i/12),[radius*1.117,radius,radius],-.136,.276*s,d.pick(8,6,4))
    }
  }
}

function shield(m,d){
  m.hull(1,[[-.287,-.019,.134,.138,.093],[-.194,.007,.176,.151,.126],
    [-.109,.011,.16,.154,.118],[.031,.003,.184,.146,.137],
    [.162,.013,.142,.139,.111],[.224,.019,.121,.121,.094]])
  // Broad rectangular pronotum with a raised, rolled marginal ridge.
  m.hull(2,[[.139,.038,.153,.104,.099],[.167,.048,.193,.103,.119],
    [.241,.053,.198,.117,.127],[.374,.041,.201,.114,.117],[.407,.029,.179,.104,.098]])
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,s*z]
    m.line(2.42,[at(.163,.088,.173),at(.234,.087,.19),at(.356,.079,.191),
      at(.392,.072,.163)],q=>.013-.004*q,9)
    m.line(2.33,[at(.188,.143,.068),at(.246,.149,.112),at(.31,.142,.11),
      at(.355,.144,.059)],q=>.014-.008*q,9)
    for(const x of [.093,-.126]){
      m.oval(2.15,at(x,.112,.129),[.082,.054,.072],.238,-.143*s,d.pick(16,11,7))
      m.oval(2.52,at(x,.143,.144),[.059,.029,.059],.137,-.187*s,d.pick(13,9,6))
    }
    for(const [x,z] of [[-.182,.131],[.019,.14],[.254,.127]])
      m.oval(2.32,at(x,-.049,z),[.079,.077,.059],-.374,.116*s,d.pick(14,9,6))
  }
}

function face(m,d){
  m.hull(3,[[.36,.031,.072,.061,.072],[.413,.028,.147,.108,.107],
    [.522,.023,.203,.143,.118],[.64,.017,.19,.132,.113],[.728,.006,.117,.076,.083]])
  m.oval(3,[.692,-.023,0],[.105,.075,.144],-.281)
  m.oval(4,[.642,.143,0],[.029,.026,.03],0)
  for(const s of [-1,1]){
    const at=(x,y,z)=>[x,y,s*z]
    m.oval(3,at(.495,.051,.172),[.111,.101,.078],.119,.129*s)
    m.oval(4,at(.501,.069,.195),[.098,.089,.073],.148,.237*s,d.pick(31,18,11))
    m.oval(4,at(.526,.16,.071),[.03,.024,.026])
    m.oval(5,at(.63,.071,.148),[.061,.049,.043],.21,-.309*s)
    m.line(5,[at(.661,-.058,.096),at(.723,-.117,.067),at(.786,-.093,.009)],q=>.047-.042*q,8)
    m.line(6,[at(.633,-.044,.117),at(.698,-.12,.154),at(.811,-.136,.174),
      at(.862,-.11,.146)],q=>.023-.015*q,10)
    const points=[at(.635,.073,.158),at(.807,.126,.231),at(1.243,.181,.482),
      at(1.712,.155,.618),at(2.157,.053,.642)]
    m.line(7,points,q=>(.021-.015*q)*(.911+.102*Math.cos(58*Math.PI*q)),d.pick(98,58,27))
    m.oval(7,points[1],[.032,.021,.022],.332,-.355*s,d.pick(12,9,5))
  }
}

const finish=`
vec3 coat(Hit h){
  vec3 p=h.rest,n=h.normal;
  float grain=strata(118.*p+uPattern);
  float silk=smoothstep(.639,.924,lattice(p*vec3(19.,171.,107.)+uPattern));
  float tag=h.part;
  float amber=abs(tag-2.42)<.021||abs(tag-9.)<.012?.33:.048;
  float dark=.071+.186*grain;
  vec3 dye=mix(umber(),uBody,dark);
  if(abs(tag-2.)<.1||tag>9.92)dye=mix(dye,uBody,.093);
  if(tag>6.5&&tag<8.)dye=mix(dye,vec3(.11,.061,.023),.11+.072*sin(164.*p.x));
  if(abs(tag-5.)<.04||abs(tag-2.52)<.02)amber=.197;
  vec3 c=lacquer(h,mix(dye,vec3(.489,.229,.052),amber*grain),71.);
  c+=vec3(.102,.153,.217)*silk*(.262+.691*fresnel(n,h.view,1.5));
  return c+vec3(.297,.531,.719)*sky(n,h.view)*.31;
}
`
export function body(s){
  const m=model(s.detail)
  tail(m,s.own,s.detail)
  shield(m,s.detail)
  face(m,s.detail)
  carapace(s,m,{name:'Winter stonefly · pronotum, three ocelli and paired cerci',wet:true,
    neck:.399,base:-.252,whisker:[.703,2.127],roll:.543,finish})
  legs(s,[1.026,1.094,1.213],1.281,.07,true)
}
