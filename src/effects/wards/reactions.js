import {tau} from './surface.js'

const {sin,cos,PI,abs,sqrt}=Math

// Stepped ribs carry the pressure front away from the contact and
// down to a ring of resonators mounted around the base.
export function resonator({ring,panel,shell,random}){
  shell(2.78,4.27,.14,'glass',.49,0,PI/2)
  for(let i=0;i<12;i++){
    const shift=random(31+i)
    panel('rune',3,26,(u,v)=>{
      const b=v*1.52,r=2.79*cos(b),a=tau*i/12+(u-.5)*.021+.147*sin(v*PI)
      return [r*sin(a),.16+4.29*sin(b),r*cos(a)]
    },0,i%2?.54:.95)
    panel('metal',9,4,(u,v)=>{
      const a=tau*(u*.87+i)/12,b=.029+.086*v+.031*sin(PI*u)
      const r=2.78+.086*sin(PI*u)+.056*shift
      return [r*sin(a),4.34*sin(b),r*cos(a)]
    },7,.86)
  }
  for(const height of [.21,.59,.97,1.34]){
    ring(2.81*cos(height),.08,.14+4.3*sin(height),0,0,0,'rune',.72)
  }
  ring(2.94,.085,.14,0,0,6,'metal')
}

// A forged kite with a folded spine, swept copper conductors and a
// central boss. Reflected lightning follows the strike instead of the rim.
export function conductor({panel,jewel,ring}){
  function face(u,v,s){
    const w=sin(PI*v*.64)**.83*(1.93-.21*v)
    return [s*w*u,.24+4.33*v+.41*(1-u)*v**6,.94-.87*u*u+.1*sin(PI*v)]
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)panel('metal',4,24,(u,v)=>face((u*.962+i)/4,v,s),0,.46+.1*(i%2))
    panel('rune',3,28,(u,v)=>face(.91+.086*u,v,s),0,.86)
    for(let i=0;i<3;i++)panel('glass',4,14,(u,v)=>{
      const [x,y,z]=face(.13+.69*v,.26+.2*i+.18*v+.048*u,s)
      return [x,y,z+.064*sin(PI*u)]
    },0,.84)
    panel('storm',6,16,(u,v)=>[s*(.55+1.27*v+.093*(u-.5)),2.61+v*.78+.12*sin(PI*v),1.11-.84*v*v],9,.83)
  }
  jewel(0,2.54,1.15,.42,.71,'ice',0,5)
  ring(.63,.094,2.55,PI/2,1.17,2,'metal')
}

// Seeded triangular ceramic plates share exactly the same corner samples.
// Each plate keeps a hairline gap and a separate hinge for the rupture.
export function fissure({panel,random,ring}){
  const n=13
  function vertex(i,j){
    const k=(i%n)+j*n,a=tau*(i+.33*(j%2)+.32*(random(k+23)-.5))/n
    const h=(j+(j&&j<5?.45*(random(k+163)-.5):0))*PI/10
    return [2.83*sin(a)*cos(h),.21+4.28*sin(h),2.83*cos(a)*cos(h)]
  }
  function triangle(a,b,c){
    panel('glass',4,5,(u,v)=>{
      const x=.027+.92*v
      return a.map((p,i)=>x*p+(1-x)*((1-u)*b[i]+u*c[i]))
    },7,.29)
  }
  for(let i=0;i<n;i++)for(let j=0;j<5;j++){
    const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1)
    triangle(c,a,b)
    if(j<4)triangle(b,c,d)
  }
  ring(2.92,.1,.11,0,0,5,'metal')
}

export function loom({panel,ring,random}){
  const n=11
  for(let i=0;i<n;i++)for(const s of [-1,1]){
    const f=random(i+19)*.19
    panel('silk',4,42,(u,v)=>{
      const a=tau*i/n+s*(v*3.86+u*.104)
      const d=(1.68+.98*sin(PI*v)-1.04*v**8)*(.97+.073*cos(11*a+f))
      return [d*sin(a),.16+4.54*v+.11*sin(PI*u),d*cos(a)]
    },0,.83)
  }
  for(const [r,y] of [[1.73,.14],[.68,4.73]])ring(r,.11,y,0,0,6,'rune')
}

export function rippleDisc({panel,ring}){
  for(let i=0;i<12;i++)panel('glass',54,5,(u,v)=>{
    const a=tau*u,d=.1+.19*(i+.956*v)
    return [d*sin(a),2.62+d*cos(a),.56+.51*cos(d*3.1)]
  },16,.53)
  for(let i=0;i<3;i++)ring(2.35+.077*i,.034,2.62,PI/2,.83+.069*i,i%2+1,'metal')
}

export function collapse({panel,shell,ring}){
  shell(2.24,2.29,2.6,'glass',.62)
  for(let i=0;i<6;i++)panel('rune',52,3,(u,v)=>{
    const a=u*tau,d=2.28+.07*v,sinTilt=sin(i*PI/6),cosTilt=cos(i*PI/6)
    return [d*cos(a),2.6+d*sin(a)*sinTilt,d*sin(a)*cosTilt]
  },12,.82)
  ring(1.34,.08,.16,0,0,5,'metal')
}

export function overload({panel,jewel,shell,ring,random}){
  shell(1.38,1.54,2.67,'glass',.24)
  jewel(0,2.67,0,.57,1.09,'ice',10)
  for(let i=0;i<6;i++){
    const phase=tau*i/6
    const bend=.34*random(i+71)
    panel('metal',4,20,(u,v)=>{
      const a=phase+.13*(2*u-1)*sqrt(sin(PI*v))+.41*sin(PI*v)
      const d=1.73+.64*sin(PI*v)+.14*sin(PI*u)
      return [d*sin(a),.29+4.56*v,d*cos(a)]
    },7,.83)
    for(const s of [-1,1])panel('storm',3,26,(u,v)=>{
      const a=phase+.13*(u-.5)+.34*v+bend*sin(v*PI)
      const d=.29+1.97*v
      return [d*sin(a),2.67+s*(.7+v*.55),d*cos(a)]
    },9,.93)
  }
  for(const s of [-1,1])ring(1.81,.16,2.55+s*2.33,0,0,5,'metal')
}
