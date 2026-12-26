import {tau} from './surface.js'

const {sin,cos,PI}=Math

// Long overlapping ribbons curl back into an empty hood. The outermost
// strands lift off the ground in a separate layer of torn streamers.
export function shroud({panel,random}){
  for(let i=0;i<19;i++){
    const start=random(i+53),end=random(i+41),sweep=random(i+67)
    const inner=i<13
    panel('smoke',8,25,(u,v)=>{
      const h=inner?4.63:3.96
      const a=.27+(tau-.54)*(i%13+.92*(u-.5))/13
      const hem=(.097+.67*end)*(.5+.5*sin(u*8.6+7.13*i))
      const y=h*v+hem*(1-v)
      const shoulder=.49*Math.exp(-((y-3.63)**2)*7.)
      const d=(inner?1:1.26)*(.63+1.06*(1-v)**1.4+shoulder+.18*sin(PI*u))
      const angle=a+sweep*(1.62-1.6*v)+.19*sin(v*9.+start*5.)
      return [d*sin(angle),y,-d*cos(angle)]
    },17,inner?.74:.53)
  }
  for(let i=0;i<8;i++){
    panel('smoke',5,18,(u,v)=>{
      const a=tau*(u+i)/8,r=.79*cos(PI*v/2)
      return [r*sin(a),4.37+.91*sin(v*PI/2),r*cos(a)-.11*v]
    },17,.81)
  }
  for(const s of [-1,1])panel('silk',4,24,(u,v)=>{
    const y=.38+4.82*v,r=.21+1.91*(1-v)**1.3+.11*u
    return [s*r,y,.91-.68*v**5+.14*sin(y*2.7)]
  },17,.74)
}
