import {bodyAt,wingAt,wingCarry,wingFlight} from '../../shared/wings/index.js'

// Raven wings: two panes on one rail. Every row of a pane is a long feather that
// hangs on the rail at its own height, so the inner edges keep standing while the
// wings breathe, unfold and give way. The pattern, the picks and the contact stay
// in the resting shape, only what is drawn is carried.
const {sin,cos,exp,abs,min,max,PI}=Math,J=7,reach=3.8
const held=x=>min(1,max(0,x)),ease=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
export const isRaven=r=>r.variant===6&&!!r.shieldMode&&r.shieldMode!=='still'

export function ravenFlight(r){
  const seconds=r.duration||6,build={name:'raven',seed:r.seed??r.id??1,seconds,size:6.4,lead:.5,trail:-.35,loose:.3,high:1.25,low:-.75}
  // Raised, it falls open under its own weight, swings over and settles. In all
  // other modes it stands from the first moment on and only breathes.
  return r.shieldMode==='raise'
    ?wingFlight({...build,size:9,opens:.05*seconds,leaves:.8*seconds,fold:-1.15,swing:.3,beats:2})
    :wingFlight({...build,loop:true,swing:.2,beats:2})
}

// The blow of a lance: an arm that is struck swings back like a spring that is
// slack at its tip. The shock runs outward, so the tips answer last. Before it
// lands the wings lift a little against it. `side` struck away from the hit gives
// way less.
const dip=(s,age)=>{const a=age-.12*s;return a>0?-s*(1.25-.25*s)*exp(-2.1*a)*sin((8.4-3*s)*a):0}
const brace=age=>ease(-.85,-.12,age)*(1-ease(0,.24,age))
export const ravenCode=fine=>`
  ${wingCarry('raven',fine)}
  uniform float poise;
  float swung(float s,float side,float age){
    float a=age-.12*s,far=step(side*target.x,0.)*smoothstep(.2,1.5,abs(target.x));
    float d=a>0.?-s*(1.25-.25*s)*exp(-2.1*a)*sin((8.4-3.*s)*a):0.;
    float up=smoothstep(-.85,-.12,age)*(1.-smoothstep(0.,.24,age));
    return force*(.58*d*(1.-.4*far)+.1*s*up)-.42*s*s*fracture;
  }
  vec2 rowOf(vec3 p){
    float u=clamp((abs(p.x)-.12)/3.46,0.,1.),notch=.55*u*abs(sin(18.8495559*u));
    return vec2(u,clamp((p.y-.47-1.6*u+notch)/(3.48+notch),0.,1.));
  }
  vec3 poised(vec3 p,float t,float age){
    vec2 at=rowOf(p);
    float s=at.x,v=1.-at.y,side=p.x<0.?-1.:1.;
    vec3 rail=vec3(side*.12,.47+3.48*at.y,.62);
    // The lowest rows have the ground under them and give less.
    vec3 q=mix(p,ravenCarry(p,rail,side,${reach.toFixed(1)},s,v,t-.09*v),1.-.55*v*v);
    float turn=swung(s,side,age-.05*v)*(1.-.5*v*v),a=turn*side;
    q-=rail;
    q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z+1.5*turn*s);
    q+=rail;
    q.y=max(.05,q.y);
    return q;
  }
`

// The same in JavaScript for one moment: for the flat picture and for the place
// where the lance meets the glass. Gives a function from a resting point.
export function ravenPose(flight,{t,age,force,fracture=0,target=0}){
  const rows=[-1,1].map(side=>[0,1].map(tip=>Array.from({length:J},(_,j)=>wingAt(flight,side,(j+1)/J,tip,t-.09*tip))))
  const [height,lean,,tilt]=bodyAt(flight,t)
  return (x,y,z)=>{
    const s=held((abs(x)-.12)/3.46),notch=.55*s*abs(sin(6*PI*s)),up=held((y-.47-1.6*s+notch)/(3.48+notch)),v=1-up,side=x<0?-1:1
    const [arm,tips]=rows[side<0?0:1],k=min(J-1,max(0,s*J-1)),i=min(J-2,k|0),u=k-i
    const at=c=>(arm[i][c]*(1-u)+arm[i+1][c]*u)*(1-v)+(tips[i][c]*(1-u)+tips[i+1][c]*u)*v
    const X=side*.12,Y=.47+3.48*up,Z=.62,a=at(0)*side,l=1+at(2),dx=x-X,dy=y-Y,keep=1-.55*v*v
    let qx=l*(dx*cos(a)-dy*sin(a)),qy=l*(dx*sin(a)+dy*cos(a)),qz=z-Z+at(1)*Math.hypot(dx,dy)
    ;[qy,qz]=[qy-lean*qz,qz+lean*qy];[qx,qy]=[qx-tilt*qy,qy+tilt*qx];qy+=height*reach
    qx=dx+(qx-dx)*keep;qy=dy+(qy-dy)*keep;qz=z-Z+(qz-z+Z)*keep
    const far=side*target<=0?ease(.2,1.5,abs(target)):0,late=age-.05*v
    const turn=(force*(.58*dip(s,late)*(1-.4*far)+.1*s*brace(late))-.42*s*s*fracture)*(1-.5*v*v),b=turn*side
    return [X+qx*cos(b)-qy*sin(b),max(.05,Y+qx*sin(b)+qy*cos(b)),Z+qz+1.5*turn*s]
  }
}
