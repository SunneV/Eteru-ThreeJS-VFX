import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {model} from '../../model.js'

// Both broad sides meet along the scalloped outline. Petal span grows
// towards the knee, and the back folds onto a raised axial vein.
function fan(d){
  const n=d.pick(42,26,13),m=d.pick(38,22,10),position=[],index=[]
  for(let i=0;i<=n;i++){
    const u=i/n,y=.038+.928*u
    const radius=Math.pow(Math.sin(Math.PI*u),.76)*(.179+.188*u)
    for(let j=0;j<m;j++){
      const a=j/m*2*Math.PI,v=Math.cos(a),r=Math.sin(a)
      const x=radius*(.997+.227*v)*v*(1+.073*Math.cos(u*22.63+v))
      const dip=x*x*(1.12-.45*u)+.014*Math.sin(16*u+v*1.6)*Math.abs(v)
      const z=radius*r*(.177-.139*v*v)+dip+.012
      position.push(x,y+.107*x,z)
      if(i){
        const l=(i-1)*m+j,next=(i-1)*m+(j+1)%m
        index.push(l,l+m,next,l+m,next+m,next)
      }
    }
  }
  const g=buildGeometry({position:[position,3]},index)
  g.computeVertexNormals()
  return g
}

export function legs(d){
  const m=model(d)
  m.add(.4,fan(d))
  m.oval(.1,[0,.022,0],[.088,.123,.079],.19)
  m.oval(.2,[0,.948,.001],[.064,.075,.061])
  m.line(0,[[0,.013,0],[.013,.435,-.015],[.006,.825,.015],[0,.992,0]],q=>.038+.026*Math.cos(q*2.7)**2)
  m.line(.21,[[.048,.13,.021],[.055,.51,.063],[.024,.866,.054],[.031,.951,.024]],v=>.013-.007*v)
  m.line(1,[[0,0,0],[.018,.419,0],[.004,.74,-.023],[0,1,0]],v=>.029-.011*v+.016*Math.pow(v,6))
  for(let j=0;j<5;j++){
    const u=.219+.137*j
    m.line(1.2,[[.012,u,.011],[.018,u+.021,.027],[.026,u+.037,.044]],t=>.008-.006*t,3,4)
  }
  for(const k of [2,3]){
    m.line(k,[[0,0,0],[.007,.5,.006],[0,1,0]],q=>.018+.004*Math.cos(q*18),d.pick(18,9,5))
    m.oval(k,[0,.09,0],[.028,.116,.024],0,0,d.pick(10,6,5))
  }
  for(const z of [-1,1])m.line(3.2,[[0,.66,0],[0,.87,z*.026],[.008,1,z*.023]],q=>.012-.009*q,4)
  return m.finish()
}

function tooth(m,d,k,y,span,z,lean,length){
  m.line(k+.4,[[span,y,z],[span+length*.577,y+lean*.28,z*1.08],[span+length,y+lean,z*.746]],
    t=>.001+(.009+.065*length)*(1-t),d.pick(7,4,3),d.pick(7,5,4))
}

// The offset rows of spines pass one another when the tibia folds back
// against the long femur. The terminal spine hooks over the heel.
export function pincers(d){
  const m=model(d)
  for(const k of [0,1,2]){
    const width=[.055,.067,.031][k]
    const bulge=[.027,.061,.018][k]
    const line=k===1?-.033:-.014
    m.line(k,[[0,0,0],[line,.297,0],[line*.71,.566,.01],[0,1,0]],
      y=>width+bulge*Math.sin(Math.PI*y),d.pick(31,18,8),d.pick(16,10,7))
    m.oval(k+.1,[0,.062,0],[width*1.2,.094,width*1.16],-.129,0,d.pick(20,12,8))
    m.oval(k+.1,[0,.94,0],[width*1.06,.107,width*1.16],.21,0,d.pick(17,11,7))
  }
  for(const s of [-1,1]){
    const z=s*.069
    m.line(1.22,[[-.013,.037,z],[.011,.353,1.75*z],[.017,.614,1.721*z],[.028,.864,1.21*z]],v=>.016-.006*v)
    m.line(.2,[[-.04,.086,.051*s],[-.029,.469,.074*s],[0,.817,.064*s]],()=>.009)
    for(let j=0;j<8;j++){
      const q=.158+.096*j+(s>0?.019:0)
      const span=.045+.022*Math.sin(Math.PI*q)
      tooth(m,d,1,q,span,z,.053,j%3===0?.116:.069)
      tooth(m,d,2,q+.034,.023,.34*z,.057,j%2===0?.067:.041)
    }
  }
  for(let i=0;i<5;i++)tooth(m,d,0,.224+.117*i,.061,.022,.042,.037)
  m.line(2.6,[[.013,.826,0],[.039,.974,0],[.09,1.07,0],[.128,1.085,0]],
    v=>.003+.027*(1-v),d.pick(16,10,6))
  m.line(3,[[0,0,0],[.027,.5,.01],[0,1,0]],v=>.017-.007*v+.004*Math.cos(v*24),d.pick(28,14,7))
  for(const z of [-1,1])m.line(3.2,[[0,.77,0],[-.007,.915,.017*z],[.012,1.046,.019*z]],v=>.013-.011*v,5)
  return m.finish()
}

export const frameOfLimb=`
uniform vec3 uBones[30];
uniform float uLobe;
void pose(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+int(part);
  vec3 start=uBones[i],arm=uBones[i+1]-start;
  vec3 y=normalize(arm),guide=vec3(0.,0.,1.);
  if(seat.x>1.5&&part<1.){
    guide=vec3(.11,1.,.017);
    float tilt=seat.y*(.464+uTools.w+seat.z*.19-.192*p.y);
    p.x*=uLobe;
    p.xz=spun(tilt)*p.xz;
    n.xz=spun(tilt)*n.xz;
  }
  vec3 x=normalize(cross(y,guide)+vec3(.00001,0.,0.)),z=cross(x,y);
  p=start+x*p.x+arm*p.y+z*p.z;
  n=normalize(mat3(x,y/max(.08,length(arm)),z)*n);
  carry(p,n);
}
`
