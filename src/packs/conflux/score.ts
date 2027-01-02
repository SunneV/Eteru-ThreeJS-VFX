// The same splines define the luminous sheets in WebGL and their projected
// silhouettes in Canvas. Parameter u is distance along a gesture, not time.
const {sin,cos,PI,max,min,pow}=Math,tau=2*PI
export const clamp=x=>max(0,min(1,x))
export function hash(n){
  const k=sin(n*91.0132+311.98)*12347.111
  return k-Math.floor(k)
}
export function generate(s,draw){
  const {launch:L,hit:H,wave:W,focus}=s.cine,[,y]=focus
  const src=s.sourceMotion,dst=s.reaction
  const seed=(s.seed??s.id)*.034,twist=(s.variant%5-2)*.24
  let serial=0
  function trail({color,width,start,reach,hold,end,texture=0},fn){
    draw({color,width,start,reach,hold,end,fn,texture,key:++serial+seed})
  }
  function helix(a,r,h){return [cos(a)*r,h,sin(a)*r]}
  // Two tides counterpropagate along different inclined planes.
  if(src===0){
    for(const sign of [-1,1]){
      const col=sign>0?1:0
      for(let j=0;j<7;j++){
        const angle=j*2.4,f=j/6
        trail({color:col,width:j===0?1.32:.44-f*.24,start:j*.014,reach:H-.016*(j===0?0:-1),hold:H+.028,end:W+.16},u=>{
          const k=sin(u*PI),h=u*y+.42*(1-u),phi=angle+u*(8+twist*5)*sign
          const d=(j?.26+f*.42:0)*pow(max(0,k),.55)
          return [sign*(5.1-5.1*u+.26*k*sin(phi)),h+k*(1.9+twist*sign+.6*sin(4.5*u+sign*.57))+d*cos(phi),
            .3*(1-u)+.87*k*sign + d*sin(phi)]
        })
      }
    }
  }
  // Lavabed is a lattice of rivulets cut by plunging shards.
  if(src===1){
    for(let i=0;i<11;i++){
      const a=i*tau/11
      trail({color:1,width:.27,start:.005*i,reach:L+.08,hold:H+.02,end:W+.19},u=>helix(a+1.6*u+.063*sin(u*31+i),4.3*(1-u),.15+.18*sin(PI*u)+y*pow(u,6)))
    }
    for(let i=-3;i<=3;i++){
      const x=i*1.41
      trail({color:0,width:i===0?1.12:.45,start:L*.43+.02*Math.abs(i),reach:H,hold:W-.03,end:W+.082},u=>[x*(1-u)+.36*sin(PI*u)*(twist+sin(i)),y+(5.9-y-.25*i*i)*(1-u*u),.88*(1-u)*cos(i*3)])
    }
  }
  // A conductive basalt core and a crown of descending leaders.
  if(src===2){
    for(let j=0;j<4;j++)trail({color:1,width:.15,start:.02*j,reach:L+.06,hold:H,end:W+.06},u=>helix(1.57*j+u*5,1.56*(1-u)+.12,.13+y*u))
    for(let j=-4;j<=4;j++){
      const scale=1-Math.abs(j)*.09
      trail({color:0,width:j===0?.34:.105*scale,start:L*(j===0?1:.4),reach:H,hold:W-.03,end:W+.09,texture:1},u=>{
        const r=sin(PI*u)
        return [(.6+j)*(1-u)+r*(sin(18*u+j)*.31+sin(54*u+j)*.16+sin(97*u)*.08),
          y+(6.35-y)*(1-u)+r*sin(u*46+j)*.13,(cos(j*17)-.9)*(1-u)+.4*r*sin(15*u+j)]
      })
    }
  }
  if(src===3){
    for(let i=0;i<16;i++){
      const high=i%4!==0,a=tau*i/16,dir=high?1:-1
      trail({color:high?i%2:0,width:i%3?.16:.52,start:.008*i,reach:H,hold:H+.07,end:W+.19},u=>{
        const angle=a+dir*u*(9+twist*6)
        const q=1-u,d=q*(1.5+q*1.4+.55*cos(i*7)+.18*sin(u*17))
        return helix(angle,d,y+((high?5.7:.17)-y)*q)
      })
    }
  }
  if(src===4){
    for(let j=0;j<4;j++){
      const sign=j%2===0?-1:1,up=j<2?1:-1
      for(let k=0;k<3;k++){
        trail({color:j%2,width:k===0?.73:.085,start:.05*k,reach:H,hold:H+.014,end:H+.16,texture:2},u=>{
          const a=PI*u,b=2.18+.14*k
          return [sign*(2.39+2.39*cos(a)), y+b*sin(a)*up*(up<0&&y<2.1?.61:1)+twist*sin(a*2), sin(a)*sign*(.7+twist)+sin(a*2)*.27]
        })
      }
    }
  }
  if(src===5){
    for(let i=0;i<12;i++){
      const a=i*tau/12
      trail({color:i%2,width:i%3?.127:.4,start:i*.012,reach:H,hold:H+.11,end:W+.26,texture:2},u=>{
        const radial=(1-u)*1.76+.66*sin(PI*u)*sin(2*PI*u)
        return helix(a+u*(3.25+twist*2),radial,.14+(y-.14)*u+.17*sin(4*PI*u))
      })
      const off=i%3
      if(off!==1)trail({color:i%2,width:.45,start:L*.8,reach:H+.01,hold:H+.16,end:W+.225,texture:2},u=>helix(a+1.1+u,.97+1.42*u,.1+y*(.25+.49*sin(u*2.37))))
    }
  }
  if(src===6){
    for(let i=0;i<9;i++){
      const a=tau*i/9
      trail({color:i%3,width:.17,start:i*.014,reach:H,hold:H+.063,end:W+.095,texture:2},u=>{
        const r=1-u
        const q=1-Math.abs(1-u*2)
        return [r*4.9*cos(a)+q*1.03*cos(a+2),y+r*(3.4+.47*sin(a*2)-y+1.85*sin(a))+q*1.3*sin(2*a),r*1.79*sin(a)+q*1.3*cos(a*3)]
      })
    }
  }
  if(src===7){
    for(let i=0;i<14;i++){
      const a=i*tau/14
      trail({color:i%2,width:i%3?.124:.51,start:.008*i,reach:H,hold:H+.02,end:W+.11},u=>{
        const r=(1-u),phi=a+u*(i%2?7:-7)*(1+twist)
        return [4.57*r*cos(phi),y+1.83*r*sin(phi)*cos(a)+.32*sin(PI*u),2.85*r*sin(phi)]
      })
    }
  }
  // The velocity and colour of the colliding media determine the wake.
  if(dst===0){
    for(let i=0;i<20;i++){
      const a=i*2.4,range=1.6+hash(i+seed)*3.9
      const high=4.62-y*.7+1.95*cos(a*7)
      trail({color:i%3,width:.09+.37*hash(i+5),start:H+.035*hash(i),reach:W+.15,hold:W+.18,end:.975},u=>helix(a+twist*u*.6,u*range,y*(1-u)+high*u*(1-u)*2.87))
    }
  }
  if(dst===1){
    for(let i=0;i<13;i++){
      const a=i*2.4
      trail({color:0,width:.077+hash(i)*.27,start:H,reach:W+.03,hold:W+.12,end:.93,texture:2},u=>helix(a,(.6+3.46*hash(i))*u,y+u*(4.76-y+1.18*cos(i))))
    }
  }
  if(dst===2){
    for(let i=0;i<17;i++){
      const a=i*2.4,high=i%3?5.5*hash(i+seed):0
      trail({color:i%4?0:2,width:i%4?.09:.21,start:H+.019*hash(i),reach:W,hold:W+.05+.076*hash(i+1),end:.87+.09*hash(i+6),texture:1},u=>{
        const r=sin(PI*u)
        const d=(3.47+hash(i)*1.71)*u+r*sin(55*u)*.115
        return helix(a+r*(.164*sin(18*u+i)+.048*sin(84*u+i)),d,y+(high-y)*u+.35*r*(sin(25*u)+.67*cos(u*62+i)))
      })
    }
  }
  if(dst===3){
    for(let i=0;i<14;i++){
      const a=i*tau/14
      trail({color:i%2,width:i%4?.185:.765,start:H+.01*(i%3),reach:W+.12,hold:.79,end:.975},u=>helix(a+u*(11+twist*6),u*(.54+2.37*u+.31*sin(u*9+i)),y+(6-y)*u))
    }
  }
  if(dst===4){
    for(let i=0;i<4;i++){
      const sign=i%2?-1:1,up=i<2?1:-1
      for(let j=0;j<4;j++)trail({color:i%2,width:j===0?.62:.074,start:H+.013*j,reach:W+.093,hold:W+.11,end:.93,texture:2},u=>[sign*5.89*u,y+up*(1.86+.125*j)*sin(1.49*u+twist*u),u*sign*up*(.96+.12*j)+sin(4.5*u)*.44])
    }
  }
  if(dst===5){
    const count=s.variant===18?6:8+(s.variant%5)
    for(let i=0;i<count;i++){
      const a=(i+.5)*tau/count
      for(let j=0;j<2;j++)trail({color:i%2,width:j?.13:.46,start:H+i*.002,reach:W+.117,hold:.815,end:.98,texture:2},u=>{
        const q=sin(u*PI),radius=q*(2.86+j*.28),b=a+.19*sin(2*u*PI)
        return [cos(b)*radius*1.36,y+sin(b)*radius*.83+.47*q,.51*sin(2*PI*u)+cos(a*3)*q*.92]
      })
    }
  }
  if(dst===6){
    for(let i=0;i<14;i++){
      const a=tau*i/14
      trail({color:i%3,width:i%3?.13:.36,start:H+.003*i,reach:W+.034,hold:.767+.034*cos(i),end:.943,texture:2},u=>[5.6*cos(a)*u,y+u*2.71*sin(a),1.38*sin(a*3)*u])
    }
  }
  if(dst===7){
    for(let i=0;i<14;i++){
      const a=tau*i/14
      trail({color:i%2,width:i%3?.08:.36,start:H-.09,reach:W,hold:W+.021,end:.87},u=>{
        const k=a+u*6.28,rad=4.32*(1-u)
        return [cos(k)*rad,y+sin(k)*rad*.53*cos(a),sin(k)*rad]
      })
    }
  }
}
