import {COLUMNS,ROWS} from './flight.js'
import {mulberry32} from '../../core/rng.js'

// Single feathers in the air. Each one slides down its own slope, is braked,
// tips over to the other side and slides back, so it swings while it falls.
// A stroke of a wing nearby throws them up and away, after that they sink again.
const {PI,sin,cos,exp,max,min,sqrt,ceil}=Math
const eased=x=>{const u=min(1,max(0,x));return u*u*(3-2*u)}

// `centres`: where each feather hangs in the picture, [x,y,z,length], 31 at the
// most. `gusts`: [moment, strength, x, y, z of where the draught comes from].
// Rows: the way from its place (x,y,z) and its tilt. The last row keeps the
// centres. It is in its place `rests` of the flight after the start, there the
// effect is at its brightest.
export function sailFeathers({seed=1,seconds=undefined,centres=undefined,gusts=[],loop=false,rests=.36}){
  const roll=mulberry32(Math.imul(seed|0,2246822519)^0x3c6ef3),range=(a,b)=>a+(b-a)*roll()
  const data=new Float32Array(COLUMNS*ROWS*4),span=seconds/(loop?COLUMNS:COLUMNS-1),steps=max(1,ceil(span*60)),dt=span/steps
  const before=loop?min(COLUMNS-1,ceil(1.6/span)):0,blows=(loop?[-1,0,1]:[0]).flatMap(turn=>gusts.map(([at,...g])=>[at+turn*seconds,...g]))
  centres.slice(0,ROWS-1).forEach(([cx,cy,cz,long=1],i)=>{
    const swings=range(.24,.36),fast=range(3.5,4.8)/sqrt(max(.5,long)),heading=range(-.5,.5)+(roll()<.5?PI:0),dx=cos(heading),dz=sin(heading),falls=range(.5,.95),arc=range(.10,.2)
    let a=range(-.5,.5),q=range(-1.5,1.5),u=0,x=0,z=0,y=0,v=0,wx=0,wz=0
    const path=new Float64Array((COLUMNS+before+1)*4)
    for(let n=0;n<=COLUMNS+before;n++){
      const t0=(n-before)*span
      path.set([x,y+arc*(a/(2*swings))**2,z,a],n*4)
      for(let k=0;k<steps;k++){
        const t=t0+k*dt
        let ax=0,ay=0,az=0
        for(const [at,power,ox,oy,oz] of blows){
          if(t<at||t>at+2.4)continue
          const px=cx+x-ox,py=cy+y-oy,pz=cz+z-oz,far=sqrt(px*px+py*py+pz*pz)+.4,age=t-at-far*.045
          if(age<=0)continue
          const g=power*11*(1-exp(-age*22))*exp(-age*3.6)/(1+.3*far)
          ax+=g*px/far;ay+=g*(.62+.5*py/far);az+=g*pz/far
        }
        const slip=u-ax*dx-az*dz
        q+=dt*(-fast*fast*a-1.1*slip*(ax||az?1:0)-1.7*((a/swings)**2-1)*q);a+=q*dt
        u+=dt*(8.6*sin(a)-1.5*u)
        wx+=dt*3.2*(ax-wx);wz+=dt*3.2*(az-wz)
        v+=dt*4.2*(ay-falls-v)
        x+=(u*dx+wx)*dt;z+=(u*dz*.6+wz)*dt;y+=v*dt
      }
    }
    // A loop loses what it drifted, and its end melts into the run in.
    const last=(COLUMNS+before)*4,first=before*4,off=loop?[0,1,2].map(c=>(path[last+c]-path[first+c])/COLUMNS):[0,0,0]
    const at=(n,c)=>path[(n+before)*4+c]-(c<3?off[c]*n:0),out=new Float64Array(COLUMNS*4)
    for(let n=0;n<COLUMNS;n++)for(let c=0;c<4;c++){
      const m=n-COLUMNS+before,w=loop&&m>0?eased(m/before):0
      out[n*4+c]=w?at(n,c)*(1-w)+at(n-COLUMNS,c)*w:at(n,c)
    }
    const rest=[0,1,2].map(c=>{if(!loop)return out[Math.round(rests*(COLUMNS-1))*4+c];let sum=0;for(let n=0;n<COLUMNS;n++)sum+=out[n*4+c];return sum/COLUMNS})
    for(let n=0;n<COLUMNS;n++){
      const o=(i*COLUMNS+n)*4
      for(let c=0;c<4;c++)data[o+c]=out[n*4+c]-(c<3?rest[c]:0)
    }
    data.set([cx,cy,cz,long],((ROWS-1)*COLUMNS+i)*4)
  })
  return data
}

// GLSL: `sailCarry(p,which,along,t)` carries a point of the resting feather
// `which`; `along` runs from its quill (0) to its tip (1), the tip comes late.
export const sailCarry=(name='sail')=>`
uniform sampler2D ${name}Map;
uniform vec4 ${name}Take;
vec4 ${name}Row(float which,float t){
  float x=${name}Take.y>.5?t/${name}Take.x*${COLUMNS}.:clamp(t/${name}Take.x,0.,1.)*${COLUMNS-1}.;
  return textureLod(${name}Map,vec2((x+.5)/${COLUMNS}.,(which+.5)/${ROWS}.),0.);
}
vec3 ${name}Carry(vec3 p,float which,float along,float t){
  vec4 at=${name}Row(which,t);
  vec3 c=texelFetch(${name}Map,ivec2(int(which+.5),${ROWS-1}),0).xyz,q=p-c;
  float a=mix(at.w,${name}Row(which,t-.16).w,along);
  q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z+.35*a*q.y);
  return c+q+at.xyz;
}
`
