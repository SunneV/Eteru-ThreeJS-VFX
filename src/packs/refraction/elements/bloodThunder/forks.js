import {AdditiveBlending,DoubleSide,Mesh,Vector3} from 'three'
import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {noise3} from '../../../../core/formKit/glsl.js'
import {fxMaterial} from '../../../../core/material.js'
import {frame} from '../matter.js'

// A return stroke retraces the ionized channel. The three pulses light the
// bank, the forked channel, the ground and the suspended dust in step.
export const storm=frame+`
float strike(float t){
  return peak(t*17.)+.76*peak((t-.186)*26.)+.55*peak((t-.424)*24.);
}
float rumble(float t){
  return .47*peak((t-.83)*9.)+.52*peak((t-1.6)*11.)+.7*peak((t-2.04)*10.);
}
vec2 origin(){
  float x=uLayout<.5?1.64:uLayout<1.5?.24:-1.51;
  return vec2(x*uDirection,.75*sin(uPattern))*uSize;
}
float rootAngle(float i){
  return TAU*i/uCount+uDirection*.21+uPattern;
}
`

// A stroke is stationary once the first leader has cut a conducting path.
// Generate the full-detail channel once. Smaller meshes just skip some of
// the bends. New roots land at knots retained at every level of detail.
function channels({roll,own,detail}){
  const pos=[],tangent=[],edge=[],seat=[],index=[]
  const stride=detail.pick(1,2,4)
  const {size,direction,layout,pattern,path,count}=own
  const head=new Vector3([1.64,.24,-1.51][layout]*direction*size,9.71,.75*Math.sin(pattern)*size)
  function add(points,type,start,delay){
    const first=pos.length/3,noise=roll.next()
    const n=points.length-1
    for(let i=0;i<=n;i+=stride){
      const p=points[i],v=i/n
      const t=points[Math.min(n,i+stride)].clone().sub(points[Math.max(0,i-stride)]).normalize()
      const width=[1.42,.74,.46,.64,.68][type]*(1-(type ? .74 : .22)*v)
      for(const side of [-.5,.5]){
        pos.push(p.x,p.y,p.z)
        tangent.push(t.x,t.y,t.z)
        edge.push(side*width,side*2,v)
        seat.push(type,start,delay,noise)
      }
      if(i){
        const k=first+(i/stride)*2
        index.push(k-2,k-1,k,k-1,k+1,k)
      }
    }
  }
  function line(n,from,to,scale,arch=0){
    const pts=Array.from({length:n+1},(_,i)=>from.clone().lerp(to,i/n))
    for(let step=n/2;step>=1;step/=2){
      const strength=scale*Math.pow(step/n,.72)
      for(let i=step;i<n;i+=2*step){
        const q=pts[i]
        q.copy(pts[i-step]).lerp(pts[i+step],.5)
        q.x+=roll.range(-1,1)*strength
        q.z+=roll.range(-1,1)*strength
        q.y+=roll.range(-.5,.5)*strength
      }
    }
    for(let i=1;i<n;i++)pts[i].y=Math.max(.067,pts[i].y+arch*Math.sin(Math.PI*i/n))
    return pts
  }
  const main=line(128,head,new Vector3(0,.1,0),2.72*size)
  for(let i=1;i<128;i++)main[i].x+=Math.sin(i*Math.PI/64)*direction*path*(layout===0 ? .37 : .89)
  add(main,0,0,0)
  const side=(p,a,r,h)=>new Vector3(p.x+r*Math.cos(a),Math.max(.093,p.y+h),p.z+r*Math.sin(a))
  for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count+pattern
    const k=4*Math.round((i+.58)*25/count),theta=a+roll.range(-.49,.49)
    const p=main[k],r=roll.range(2.6,5.3)*size
    const daughter=line(64,p,side(p,theta,r,-r*roll.range(.37,1.31)),1.54)
    add(daughter,1,k/128,0)
    const j=4*roll.int(4,11),q=daughter[j]
    const b=theta+roll.sign()*roll.range(.62,1.57)
    add(line(32,q,side(q,b,r*.57,-1.03),.96),2,k/128,j/64)
    const cloud=side(head,a,roll.range(4.4,6.6),-.86)
    add(line(64,head,cloud,1.8,-1.91),3,0,roll.next())
    const end=side(main[128],a+direction*.21,roll.range(2.84,5.71),.0)
    add(line(64,main[128],end,1.42,.37),4,0,roll.next())
  }
  return buildGeometry({position:[pos,3],aTangent:[tangent,3],aEdge:[edge,3],aSeat:[seat,4]},index)
}

const view=`
varying vec4 vSeat;
varying vec2 vEdge;
`
const channel=view+`
uniform float uSize;
attribute vec3 aTangent,aEdge;
attribute vec4 aSeat;
void main(){
  vec3 p=(modelViewMatrix*vec4(position,1.)).xyz;
  vec3 side=normalize(cross(mat3(modelViewMatrix)*aTangent,-p)+vec3(1e-5));
  p+=side*aEdge.x*length(modelViewMatrix[0].xyz)*uSize;
  vEdge=aEdge.yz;
  vSeat=aSeat;
  gl_Position=projectionMatrix*vec4(p,1.);
}
`

const stroke=view+storm+noise3+`
float strengthOf(vec4 a,float v){
  float t=uT-uHit;
  if(a.x>3.5){
    float away=t-v*(.12+.29*a.z);
    return smoothstep(-.02,.022,away)*(.77+strike(away))*exp(-5.4*max(0.,away));
  }
  if(a.x>2.5){
    float sheet=uT-.064*v-.025*a.z;
    float pulse=smoothstep(1.16,1.31,sheet)+smoothstep(1.78,1.92,sheet);
    float gate=.18+.82*smoothstep(.22,.62,fract(a.w*2.83+pulse*.41));
    return (rumble(sheet)*gate*1.72+strike(t-.044*v))*(.26+.54*a.w);
  }
  float along=a.x<.5?v:a.y+.24*(a.x<1.5?v:a.z+v*.63);
  // Each step creates a bright advancing tip and leaves a narrower
  // ionized channel for the return stroke.
  float step1=16.*pow(smoothstep(-.68,.0,t),1.27);
  float spear=.79*(floor(step1)+smoothstep(.34,.97,fract(step1)))/16.;
  float rise=1.-.21*pow(smoothstep(-.28,.0,t),1.75);
  float leader=1.-smoothstep(spear-.019,spear+.004,along);
  if(a.x<.5)leader=max(leader,smoothstep(rise-.004,rise+.016,along));
  float tip=peak((spear-along)*55.)*smoothstep(-.64,-.51,t)*(1.-smoothstep(-.08,.0,t));
  if(a.x<.5)tip+=peak((rise-along)*62.)*peak((t+.115)*7.6);
  float return1=(1.-smoothstep(.0,.118,abs(along-.79)))*peak(t*18.);
  float after=smoothstep(-.004,.055,t)*exp(-2.61*max(0.,t));
  float energy=.46*leader*smoothstep(-.64,-.51,t)*(1.-smoothstep(-.04,.02,t))+return1;
  energy+=strike(t-.044*abs(.79-along))*1.13+after+tip*.69;
  return energy*(a.x<.5?1.:a.x<1.5?.79:.69);
}
void main(){
  float x=abs(vEdge.x),v=vEdge.y;
  float s=strengthOf(vSeat,v);
  if(s<.015)discard;
  float flicker=lattice(vec3(v*41.,vSeat.w*14.,uT*16.));
  float r=x/(.57+flicker*.45+.19*s);
  float grain=pow(max(0.,1.-x),2.2);
  float tight=peak(11.*r),hot=peak(4.5*r);
  float core=peak(20.*r);
  float mainStroke=1.-smoothstep(.5,1.5,vSeat.x);
  vec3 c=(uDeep*.11+uBody*.71)*grain+uBody*hot*1.58+uGlow*tight*(.054+.17*flicker);
  c+=mix(uBody,uGlow,.74)*core*mainStroke*(.28+.18*s);
  gl_FragColor=vec4(c*uPower*s*1.62,sat((grain+hot+tight)*s*1.3));
}
`

export function forks(work){
  const mesh=new Mesh(channels(work),fxMaterial({
    vertex:channel,fragment:stroke,defines:{OCTAVES:1},uniforms:work.uniforms,
    side:DoubleSide,transparent:true,depthWrite:false,blending:AdditiveBlending
  }))
  mesh.name='Stepped leaders and returns'
  mesh.frustumCulled=false
  mesh.renderOrder=6
  work.group.add(mesh)
  return mesh
}
