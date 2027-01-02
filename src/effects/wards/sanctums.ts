import {tau} from './surface.js'

const {PI,abs,sin,cos,sqrt,max}=Math
const sides=[-1,1]
const orbit=(angle,radius,height)=>[sin(angle)*radius,height,cos(angle)*radius]

// Make the ridge a single panel. Its facets move and break as one stone.
function spindle({panel},x,y,z,r,h,material,motion=0,strength=.63){
  panel(material,6,2,(u,v)=>{
    const w=r*(1-abs(2*v-1))
    return [x+w*cos(tau*u),y+h*(2*v-1),z+w*sin(tau*u)]
  },motion,strength)
}

// Each escutcheon follows the vault in both axes. The curled upper corners,
// long point and inset lozenge stay registered to their own bay on impact.
function heraldry({panel},vault,center,size){
  const at=(x,y,lift)=>vault(center+x*size*.34,.57+y*size*.26,lift)
  const width=v=>(1-.18*v)*sin(PI*.5*v)**.44
  panel('shade',6,10,(u,v)=>at((u-.5)*1.78*width(v),v*1.72-.93,.06),0,.41)
  for(const sign of sides){
    for(const scale of [1,.82]){
      const weight=scale===1?.93:.38
      panel('metal',2,14,(u,v)=>at(sign*width(v)*(scale+.076*(u-.5)),scale*(v*1.77-1),.093),0,weight)
      panel('metal',6,2,(u,v)=>at(sign*scale*.82*u,scale*(1-.23*u)+.08*(v-.5),.093),0,weight)
    }
    panel('ice',2,2,(u,v)=>at(sign*(1-abs(2*v-1))*(.33+.13*u),v*1.09-.55,.16),0,.77)
  }
  panel('silk',2,6,(u,v)=>at(.075*(u-.5),1.63*v-.8,.17),0,.78)
}

export function party(g){
  const {panel,ring,random}=g
  const bays=8,radius=2.84,height=3.64+.24*random(21)
  function vault(a,b,lift=0){
    return orbit(a,(radius+lift)*cos(b),.12+(height+lift)*sin(b))
  }
  for(let i=0;i<bays;i++){
    const a=tau*i/bays,span=tau/bays
    panel('glass',10,24,(u,v)=>vault(a+(u-.5)*span,.017+1.49*v,.049*sin(PI*u)),0,.36)
    panel('metal',2,22,(u,v)=>vault(a+span*.5+(u-.5)*.032,.018+v*1.43,.04),0,.53)
    panel('silk',14,2,(u,v)=>vault(a+(u-.5)*span,.96+.22*sin(PI*u)+.018*v,.035),0,.45)
    heraldry(g,vault,a,.89+.12*random(50+i))
    spindle(g,...vault(a,.12,.17) as [number,number,number],.102,.23,'ice',5)
  }
  ring(radius,.16,.135,0,0,6,'rune',.73)
  ring(radius-.38,.05,.083,0,0,0,'metal',.55)
  ring(.68,.114,height+.054,0,0,5,'rune',.66)
  spindle(g,0,height+.18,0,.24,.49,'ice',4)
}

// Three lancets wrap around a central rose. Set the panes slightly behind
// the ribs so the leadwork remains clear when viewed from the side.
function lancet({panel},point,width,spring,rise){
  const roof=x=>spring+rise*sqrt(max(0,(1-abs(x))*(1+.58*abs(x))))
  for(const sign of sides){
    panel('metal',5,4,(u,v)=>{
      const a=tau*u
      return point(sign*width+.082*cos(a),.21+v*(spring-.19),.04+.095*sin(a))
    },0,.44)
    panel('metal',3,20,(u,v)=>{
      const x=1-v*v
      return point(sign*(width*x+.069*(u-.5)),roof(x)+.074*(u-.5),.097)
    },0,.76)
    panel('glass',9,12,(u,v)=>point(sign*u*width,.27+v*(roof(u)-.28),-.061),0,.31)
  }
  panel('rune',24,2,(u,v)=>point((u*2-1)*width,.16+v*.17,.032),0,.66)
}

function rose({panel,ring,random}){
  const count=12
  for(let i=0;i<count;i++){
    const a=tau*i/count,bend=.067*random(309+i)
    panel(i%2?'water':'ice',6,10,(u,v)=>{
      const angle=a+.42*(u-.5)*sin(PI*v)**.69+bend*v,r=.21+.72*v
      return [r*sin(angle),2.55+r*cos(angle),1.11+.074*sin(PI*u)*sin(PI*v)]
    },1,i%2?.54:.64)
    panel('metal',2,2,(u,v)=>{
      const r=1.09+.18*(v-.5),b=a+.19*(u-.5)*(1-abs(2*v-1))
      return [sin(b)*r,2.55+cos(b)*r,1.08]
    },2,.68)
  }
  ring(1,.067,2.55,PI/2,1.08,0,'metal',.91)
  ring(.195,.072,2.55,PI/2,1.26,1,'rune',.91)
}

export function cathedral(g){
  const {panel,random,ring}=g
  const nave=(x,y,z)=>[x,y,.95+z-.12*x*x]
  lancet(g,nave,1.24,3.32,1.68)
  rose(g)
  for(const side of sides){
    const angle=.76+.13*random(71),height=2.37+.2*random(91+side)
    const aisle=(x,y,z)=>[side*(1.22+x*cos(angle)+z*sin(angle)),y,.74-x*sin(angle)+z*cos(angle)]
    lancet(g,(x,y,z)=>aisle(x+.68,y,z),.61,height,1.35)
    for(let i=0;i<4;i++)panel(i%2?'water':'ice',4,4,(u,v)=>{
      const w=(1-abs(2*v-1))*.51
      return aisle(.68+(2*u-1)*w,.38+.68*i+.685*v,.036+.11*w)
    },0,.56)
    panel('metal',3,16,(u,v)=>aisle(1.37+.093*(u-.5),.35+v*3.06,-.67*sin(v*PI)),0,.69)
    spindle(g,...aisle(1.37,3.34,0) as [number,number,number],.142,.49,'ice',4,.54)
    panel('metal',3,4,(u,v)=>nave(side*(.67+.065*(u-.5)),.31+v*1.12,.1),0,.68)
  }
  // The gold cross sits above the circular tracery.
  panel('metal',3,6,(u,v)=>nave(.11*(u-.5),3.7+.93*v,.16),0,.9)
  panel('metal',8,2,(u,v)=>nave(.78*(u-.5),4.13+.108*v,.17),0,.91)
  ring(2.35,.116,.088,0,0,5,'rune',.45)
}


// The wave dies away toward the mute line. Broken concentric arcs and a
// suspended bell occupy the quiet space between the two wave trains.
export function silence(g){
  const {panel,shell,ring,random}=g
  shell(2.58,2.38,2.49,'shade',.54)
  for(const sign of sides){
    for(let i=0;i<3;i++)panel('metal',2,26,(u,v)=>{
      const r=1.03+.29*i+.086*u,a=(v-.5)*(2.06-.22*i)
      return [sign*r*cos(a),2.55+r*sin(a),1.78-.38*i+.19*cos(a)]
    },7,.86-i*.1)
    panel('silk',4,18,(u,v)=>{
      const r=.26+.5*(1-v)**3+.13*sin(PI*v)
      return [sign*(r+u*.068),1.94+1.22*v,2.18+.081*sin(v*PI)]
    },0,1.07)
  }
  panel('metal',16,2,(u,v)=>[.31*cos(PI*u),3.16+.26*sin(PI*u)+.073*v,2.19],0,.87)
  panel('metal',28,2,(u,v)=>[.8*cos(tau*u),1.95+.13*sin(tau*u)+.063*v,2.22+.21*sin(tau*u)],0,.74)
  spindle(g,0,1.87,2.22,.145,.186,'glass',4,1.02)
  panel('ice',2,20,(u,v)=>[2.15*v-1.08+.088*u,1.54+2.17*v,2.48-.24*(2*v-1)**2],0,.89)
  for(let i=0;i<56;i++){
    const a=tau*i/56,level=.052+abs(sin(a))**2*(.49+.76*random(95+i))
    panel('silk',2,5,(u,v)=>orbit(a+.034*(u-.5),2.59+.24*sin(PI*v),2.55+level*(2*v-1)),5,.63)
  }
  for(const sign of sides){
    panel('glass',66,2,(u,v)=>orbit(tau*u,2.04+.067*sin(6*tau*u),2.55+sign*(1.47+.042*v)),6,.96)
    ring(1.05,.14,2.56+sign*2.15,0,0,0,'rune',.57)
  }
  ring(1.9,.13,.11,0,0,5,'metal',.74)
}

// The two wings of the manuscript share the spine. Every page curls about
// its own hinge, while the lines of script stay on the main spread.
function manuscript({panel,random}){
  for(const side of sides){
    const page=(u,v,lift)=>{
      const bend=sin(u*PI)
      return [side*(.058+u*.99),1.33+1.45*v+.18*u+.085*bend,.98+.31*bend+.11*u+.23*(1-v)+lift]
    }
    panel('metal',8,6,(u,v)=>page(1.067*u,1.1*v-.052,-.15),0,.57)
    panel('glass',11,8,(u,v)=>page(u,v,0),0,.52)
    panel('bone',3,7,(u,v)=>page(1+.054*u,v,-u*.13),0,.54)
    for(let i=0;i<6;i++){
      const length=.41+random(147+i+side)*.32
      panel('rune',18,2,(u,v)=>page(.127+u*length,.17+i*.12+v*.039,.043),0,.66)
    }
    for(let i=0;i<8;i++){
      const index=i/7,extent=2.27-.37*index+.15*random(i+97)
      panel(i%3?'silk':'glass',5,16,(u,v)=>{
        const curl=sin(PI*v),width=(u-.5)*(.31+.19*curl)*(1-v**4)
        const x=.53+v*extent+.24*curl+width*(.69-index)
        const y=2.1-.34*index+v*(2.53-3.46*index)+.39*curl+width
        return [side*x,y,.55-.89*v+.38*curl-.104*i+.14*sin(PI*u)]
      },8,.49)
    }
  }
  panel('metal',6,6,(u,v)=>[.074*cos(tau*u),1.26+1.62*v,1.11+.081*sin(tau*u)],0,.46)
}

export function library(g){
  const {panel,ring,random}=g
  manuscript(g)
  for(let i=0;i<7;i++){
    const a=tau*i/7,altitude=2.55+1.52*cos(2*a+.35),size=.44+.16*random(37+i)
    // Each orbiting book is one folded surface, including its binding.
    panel('silk',12,6,(u,v)=>{
      const edge=abs(u*2-1),angle=a+(u*2-1)*size*.46
      return orbit(angle,2.48+size*(.35*sin(PI*edge)+.24*edge),altitude+size*(v*1.35-.75+.38*edge))
    },5,.72)
  }
  for(let i=0;i<21;i++){
    const a=i*2.39996,h=.54+random(101+i)*3.94
    panel(i%3?'glass':'rune',4,5,(u,v)=>orbit(a+.079*u+.12*v,2.31+.16*sin(PI*v),h+.31*v+.1*u),6,.46)
  }
  ring(1.64,.137,.126,0,0,6,'rune',.64)
  ring(2.35,.052,.11,0,0,0,'metal',.45)
}


// Separate the front and back faces of the four diagonal chains. Half of
// each link passes through the next one rather than forming a flat braid.
function chain({panel},sx,sy,random){
  const slope=.88+.16*random
  for(let i=0;i<6;i++)panel('metal',18,3,(u,v)=>{
    const a=tau*u,d=.86+.31*i+(.208+.038*v)*cos(a),w=(.072+.035*v)*sin(a)
    const twist=i%2?.91:-.68
    return [sx*(.754*d-w*cos(twist)),2.55+sy*(.734*d*slope+w*cos(twist)),1.28-.234*d+w*sin(twist)]
  },8,.67)
}

export function lock(g){
  const {panel,ring,random}=g
  for(const side of sides){
    const leaf=(x,y,lift)=>[side*(.04+1.79*x),.16+4.4*y, .56-.84*x+lift]
    panel('shade',6,10,(u,v)=>leaf(u,v,0),0,.41)
    panel('rune',32,2,(u,v)=>leaf(.968+.059*v,u,.076),0,.83)
    for(const dir of sides){
      panel('metal',16,2,(u,v)=>leaf(u,(dir===1?.982:0)+.026*v,.02),0,.66)
      chain(g,side,dir,random(61+side*7+dir))
      for(let i=-1;i<=3;i++){
        const start=max(0,-i*.25),length=Math.min(.5,1-start,.99-i*.25)
        panel('metal',2,5,(u,v)=>{
          const x=start+v*length
          const y=i*.25+x+(u-.5)*.021
          return leaf(v*length*2,dir===1?y:1-y,.038)
        },0,.35)
      }
    }
    spindle(g,...leaf(1,1,.057) as [number,number,number],.17,.41,'ice',0,.54)
  }
  ring(1.02,.16,2.55,PI/2,1.08,1,'rune',.76)
  ring(.815,.064,2.55,PI/2,1.12,2,'metal',.78)
  for(let i=0;i<8;i++)panel('metal',3,4,(u,v)=>{
    const a=tau*i/8+(u-.5)*.27*(1-v*.65),r=1.09+.23*v
    return [sin(a)*r,2.55+cos(a)*r,1.08+.096*sin(PI*v)]
  },1,.61)
  // Stop the aperture at the stem to leave a readable keyhole in the seal.
  panel('metal',36,4,(u,v)=>{
    const a=(u-.5)*5.37,r=.301+.082*v
    return [sin(a)*r,2.77+cos(a)*r,1.29+.047*sin(PI*v)]
  },0,.8)
  for(const side of sides)panel('metal',3,4,(u,v)=>[side*(.13+.119*v+.073*u),2.49-.55*v,1.31],0,.91)
  panel('metal',6,2,(u,v)=>[(u-.5)*.615,1.937+.054*v,1.32],0,.84)
  ring(1.89,.114,.079,0,0,6,'rune',.49)
}

function hearth(g){
  const {panel,random}=g
  for(let i=0;i<11;i++){
    const a=tau*i/11
    spindle(g,...orbit(a,.64,.21) as [number,number,number],.155,.145,'bone',0,.42)
  }
  for(let i=0;i<7;i++){
    const a=tau*i/7,h=.83+random(i)*1.13
    panel('fire',5,14,(u,v)=>{
      const w=(.14+.27*sin(PI*v))*(1-v*.63)
      return orbit(a+(u-.5)*1.84+2.79*v,w,.24+v*h)
    },3,.49)
  }
}

export function camp(g){
  const {panel,ring,random}=g
  hearth(g)
  const n=9,roof=3.65+random(115)*.27
  for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n,h=1.13+random(71+i)*.49
    panel('bone',6,4,(u,v)=>{
      const w=.074+.056*(1-v)
      return [2.67*sin(a)+w*sin(tau*u),.092+h*v,2.67*cos(a)+w*cos(tau*u)]
    },0,.29)
    spindle(g,...orbit(a,2.67,h+.23) as [number,number,number],.157,.298,'ice',4,.48)
    panel('silk',4,24,(u,v)=>{
      const q=PI*v*.49,w=(u-.5)*.052
      return orbit(a+w+.52*v,2.67*cos(q),h+.22+(roof-h-.22)*sin(q))
    },0,.43)
    panel('glass',10,20,(u,v)=>{
      const q=PI*v*.49
      return orbit(a+tau*u/n+.52*v,2.61*cos(q),1.25+(roof-1.25)*sin(q)-.29*sin(PI*u)*cos(q))
    },0,.22)
    panel('rune',24,3,(u,v)=>orbit(a+tau*u/n,2.62-.51*sin(PI*u),h+.081*v-.65*sin(PI*u)),0,.51)
  }
  for(let i=0;i<15;i++){
    const a=tau*random(317+i),r=.61+.83*random(337+i)
    spindle(g,...orbit(a,r,.71+random(357+i)*2.1) as [number,number,number],.027,.103,'fire',5,.48)
  }
  ring(2.69,.211,.116,0,0,6,'rune',.62)
  ring(2.28,.071,.129,0,0,5,'metal',.45)
  ring(.54,.117,roof-.047,0,0,5,'rune',.48)
  spindle(g,0,roof+.07,0,.196,.396,'ice',4,.5)
}
