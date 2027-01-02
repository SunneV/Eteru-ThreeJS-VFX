import {tau} from './surface.js'

const {sin,cos,PI,abs}=Math
const center=2.55

// A raised boss, inner star and two independent bands of runes.
export function buckler({panel,ring,jewel,seal}){
  seal(2.06,center,.14,18)
  for(let i=0;i<8;i++){
    panel('metal',4,10,(u,v)=>{
      const a=tau*(i+u)/8,d=.31+1.36*v
      return [cos(a)*d,center+sin(a)*d,.72-.51*v+.093*sin(PI*u)]
    },2,.68)
    panel('rune',4,6,(u,v)=>{
      const a=tau*i/8+(u-.5)*.81*(1-v),d=.37+1.21*v
      return [d*sin(a),center+d*cos(a),.91-.33*v]
    },1,1.08)
  }
  for(const [d,z] of [[.49,.94],[1.16,.83],[1.58,.5]])ring(d,.063,center,PI/2,z,2)
  jewel(0,center,.96,.33,.41,'ice',1,8)
}

export function prism({panel,jewel,ring}){
  // Separate panes share the same leadwork. The outer lobes are scalloped,
  // the inner rose remains raised above the slowly rotating ribs.
  for(let i=0;i<12;i++){
    const t=tau*i/12
    panel('stained',8,14,(u,v)=>{
      const a=t+u*tau/12,d=.67+v*(1.39+.34*sin(PI*u))
      return [d*cos(a),center+d*sin(a),.62-.39*v+.17*sin(PI*u)]
    },1,.94)
    for(const side of [-1,1])panel('metal',2,14,(u,v)=>{
      const a=t+tau/24+side*(.21*sin(PI*v)+.024*u),d=.66+1.63*v
      return [d*cos(a),center+d*sin(a),.83-.38*v]
    },1,.82)
    panel('stained',5,9,(u,v)=>{
      const a=t+.49*sin(PI*v)*(u-.5),d=.07+.82*v
      return [d*cos(a),center+d*sin(a),.94+.14*sin(PI*v)]
    },2,1.12)
  }
  ring(.73,.097,center,PI/2,1.,2,'metal')
  ring(2.45,.065,center,PI/2,.13,1)
  jewel(0,center,1.08,.21,.27,'glass',2)
}

export function mirror({panel,jewel,ring}){
  // Feathered silver vanes direct the reflected projectile back out.
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)panel('ice',4,17,(u,v)=>{
      const a=i/6,w=(u-.5)*sin(PI*v)**.59
      const x=.49+.47*a+(2.57-1.42*a)*v+.49*w
      const y=center+.58*sin(v*PI)+.61-.17*i+v*(1.74-3.49*a)-.41*w
      return [side*x,y,.47-.76*v+.14*sin(PI*u)]
    },8,.67)
  }
  for(let i=0;i<6;i++)panel('glass',4,12,(u,v)=>{
    const a=tau*(i+u)/6,d=v*(1.02+.18*sin(PI*u))
    return [d*sin(a),center+1.93*d*cos(a),.87-.32*v]
  },0,1.29)
  panel('metal',6,2,(u,v)=>{
    const a=tau*u,d=1.09+.13*v
    return [d*sin(a),center+1.88*d*cos(a),.83]
  },0,1.26)
  ring(.54,.075,center,PI/2,1.12,2)
  jewel(0,center,1.17,.23,.69,'ice',4)
}

export function well({panel,jewel,ring,random}){
  for(let i=0;i<16;i++){
    const a=tau*i/16,stretch=random(i)*.26
    panel(i%2?'stained':'silk',4,38,(u,v)=>{
      const angle=a+v*3.82+(u-.5)*(.16+.27*v)
      const r=.33+v*(1.94+stretch)
      return [r*cos(angle),center+r*sin(angle),1.09-1.63*v*v+.13*sin(PI*u)]
    },1,.83)
  }
  for(let i=0;i<4;i++)ring(.46+.62*i,.069,center,PI/2,1.21-.49*i,2,'rune')
  jewel(0,center,1.29,.34,.54,'stained',2,8)
}

export function invincible({panel,ring,shell,jewel}){
  shell(2.12,2.38,center,'glass',.54)
  for(const side of [-1,1]){
    // A flat fuller runs down the centre of each crossed sword.
    function at(x,y,z){return [side*(.56*y+.83*x),center+.83*y-.56*x,z+1.89+side*.1]}
    panel('metal',6,17,(u,v)=>{
      const x=(u-.5)*(.53-.24*v)*Math.min(1,8*(1-v))
      return at(x,-1.47+4.14*v,.17*(1-abs(u*2-1)))
    },0,1.56)
    panel('rune',3,20,(u,v)=>at(.067*(u-.5),-1.35+v*3.54,.21),0,1.08)
    panel('metal',12,3,(u,v)=>at((u-.5)*1.57,-1.47+.28*sin(PI*u)+.18*v,.16),0,1.29)
    panel('bone',4,8,(u,v)=>at((u-.5)*.21,-2.14+.88*v,.09*sin(PI*u)),0,1.31)
    jewel(...at(0,-2.27,.09),.22,.31,'metal',0,4)
    for(let i=0;i<10;i++)panel('silk',4,12,(u,v)=>{
      const k=i/9,d=(u-.5)*sin(PI*v)**.68
      return [side*(1.08+v*(1.57-.92*k)+.21*d),2.77-k*1.83+v*(1.89-k*1.61)+.52*d,1.16-.74*v]
    },8,.67)
  }
  ring(1.37,.17,4.76,.17,0,5)
  ring(1.84,.22,.21,0,0,6)
}

export function orbiting({panel,ring,jewel}){
  for(let i=0;i<3;i++){
    const a=tau*i/3
    function at(x,y,z){
      const d=2+z-.23*x*x
      return [d*sin(a)+x*cos(a),center+y,d*cos(a)-x*sin(a)]
    }
    function crest(u,v,lift){
      const w=sin(PI*v*.55)**.57
      return at(u*1.28*w,3.54*v-1.91+.43*v*(1-abs(u)),lift+.11*sin(PI*v))
    }
    panel('glass',14,17,(u,v)=>crest(2*u-1,v,0),5,1.35)
    for(const sign of [-1,1]){
      panel('metal',2,16,(u,v)=>crest(sign*(.93+.09*u),v,.03),5,1.14)
      panel('metal',7,2,(u,v)=>crest(sign*u,.96+.04*v,.06),5,1.14)
      panel('rune',2,10,(u,v)=>at(sign*(.56*(1-abs(2*v-1))+.1*u),2*v-1,.17),5,1.29)
    }
    jewel(...at(0,0,.26),.23,.51,'ice',5,4)
  }
  ring(2.18,.15,.13,0,0,5)
  ring(1.47,.07,4.63,0,0,6)
}

// Three corollas turn against each other. Each petal cups around the
// stamen and folds along a pale midrib as the flower drinks a spell.
export function peony({panel,jewel,random}){
  for(let level=0;level<3;level++){
    const n=[11,8,5][level]
    for(let i=0;i<n;i++){
      const sign=level%2?-1:1,theta=tau*i/n+.25*level
      const length=2.26-level*.61+.27*random(21*level+i)
      panel('silk',12,18,(u,v)=>{
        const x=2*u-1,b=sin(PI*v*.91)**.68
        const a=theta+sign*(x*b*.43+.37*v)
        const d=.11+v*length-.24*x*x*v**4+.12*sin(PI*v)
        const z=level*.46+.71*b+.33*x*x-.21*v+.09*cos(x*PI*2)
        return [cos(a)*d,center+sin(a)*d,z]
      },level===1?2:1,level===0?.97:.72)
    }
  }
  for(let i=0;i<17;i++){
    const a=i*2.39996,r=.35*Math.sqrt(i/17)
    jewel(r*sin(a),center+r*cos(a),1.61+.28*random(i),.064,.122,'metal',2,4)
  }
}
