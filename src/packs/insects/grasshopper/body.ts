import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {bodyFrame,jointed,limbs} from '../armature.js'
import {shell,shanks} from './cuticle.js'

function form(detail){
  const m=model(detail)
  for(let i=0;i<9;i++){
    const u=i/8,r=1-.29*u-.29*u*u
    m.oval(0,[-.264-1.29*u,-.028+.034*u+.019*u*u,0],
      [.267-.09*u,.251*r,.266*r],-.098*u,0,detail.pick(26,16,9))
  }
  m.hull(1,[[-.44,.012,.242,.244,.21],[-.317,.033,.31,.248,.232],
    [-.15,.058,.335,.264,.296],[.29,.041,.308,.26,.282],[.538,.042,.244,.24,.214]])
  // Saddle-shaped pronotum with a raised keel and paired lateral carinae.
  m.hull(2,[[-.071,.149,.301,.238,.076],[.056,.138,.354,.25,.241],
    [.192,.133,.336,.203,.286],[.348,.14,.319,.209,.269],[.47,.152,.31,.225,.224]])
  m.line(2.2,[[-.106,.379,0],[.055,.4,0],[.203,.35,0],[.328,.36,0],[.49,.379,0]],
    u=>.028+.01*Math.sin(u*6.28),detail.pick(27,14,7))
  m.hull(3,[[.392,.139,.197,.138,.199],[.49,.125,.297,.255,.296],
    [.631,.141,.32,.298,.36],[.771,.141,.286,.292,.386],
    [.889,.074,.223,.261,.299],[.963,-.003,.128,.203,.172]])
  m.oval(3.2,[.916,-.065,0],[.081,.162,.169],.25)
  m.oval(8,[.93,.208,0],[.04,.046,.048])
  for(const s of [-1,1]){
    const path=(tag,pts,fn,rows?)=>m.line(tag,pts.map(([x,y,z])=>[x,y,z*s]),fn,rows)
    path(2.2,[[-.057,.267,.242],[.049,.291,.281],[.226,.267,.269],[.445,.282,.242]],()=>.019)
    m.oval(3.4,[.755,.238,s*.241],[.149,.192,.112],-.354,-s*.275,detail.pick(26,17,10))
    m.oval(4,[.774,.248,s*.256],[.143,.173,.124],-.334,-s*.281,detail.pick(35,21,11))
    m.oval(8,[.886,.142,s*.206],[.039,.044,.036])
    m.oval(5,[.881,.269,s*.112],[.073,.056,.053],.41,-s*.368)
    path(5,[[.87,.267,.109],[1.026,.394,.156],[1.341,.603,.248],
      [1.579,.841,.364],[1.714,.967,.453]],v=>(.032-.019*v)*(1+.17*Math.cos(v*109)),detail.pick(94,32,14))
    path(6,[[.799,-.111,.176],[.873,-.212,.139],[.935,-.217,.049],[.961,-.205,.024]],v=>.093-.06*v)
    path(7,[[.837,-.142,.201],[.912,-.219,.221],[1.001,-.203,.143]],
      v=>.023+.017*Math.pow(v,4))
    m.oval(9,[-.246,-.059,s*.304],[.151,.141,.148],.26)
    m.oval(10,[-.083,.277,.189*s],[.093,.069,.076],-.18,-.21*s)
    m.oval(11,[-.246,.221,.196*s],[.107,.057,.067],.096,-.147*s)
    path(0,[[-1.533,.043,.078],[-1.673,.071,.083],[-1.814,.114,.076]],v=>.045-.043*v)
  }
  return m.finish()
}

function springs(detail){
  const m=model(detail)
  // Rotate a loft onto the same root-to-knee axis as the IK chain.
  m.hull(0,[[0,0,.063,.064,.067],[.067,.006,.106,.114,.133],
    [.217,.006,.139,.159,.217],[.361,.01,.136,.173,.196],
    [.546,.011,.123,.14,.171],[.774,.009,.087,.081,.099],
    [.891,.0,.064,.068,.071],[.967,.0,.078,.073,.071],[1,0,.055,.061,.061]])
  const thigh=m.finish().rotateZ(Math.PI/2),g=model(detail)
  g.add(0,thigh)
  g.oval(.3,[0,.974,0],[.085,.103,.096],0,0,detail.pick(18,12,8))
  for(const z of [-1,1]){
    g.line(.1,[[.062,.081,.043*z],[.149,.232,.088*z],[.129,.483,.087*z],[.041,.891,.049*z]],
      t=>.018-.008*t,detail.pick(19,12,5))
    g.oval(.4,[0,.975,z*.079],[.055,.068,.026],0,0,detail.pick(15,9,6))
    g.line(1.3,[[.011,.922,.012*z],[.036,1,.028*z],[.088,1.083,.076*z]],v=>.026-.025*v,6)
    const n=detail.pick(12,9,5)
    for(let i=0;i<n;i++){
      const v=.132+.743*i/n+(z+.5)*.021
      g.line(1.3,[[.019,v,.009*z],[.093,v+.051,.032*z]],q=>(.016-.015*q)*(1+.16*Math.cos(i)),3,detail.pick(6,4,3))
    }
    g.line(3.1,[[0,.61,0],[.049,.917,z*.044],[.033,1,z*.038]],q=>.025-.023*q,5)
  }
  g.line(1,[[0,0,0],[.009,.28,0],[0,.8,0],[0,1,0]],q=>.031+.015*Math.cos(q*2.7)**2,detail.pick(20,14,7))
  for(const tag of [2,3]){
    g.line(tag,[[0,0,0],[-.018,.55,.009],[0,1,0]],q=>.036-.014*q)
    g.oval(tag,[0,.109,0],[.048,.153,.045])
  }
  return g.finish()
}

const pose=frame+bodyFrame+`
uniform float uGirth;
void pose(inout vec3 p,inout vec3 n){
  p.z*=uGirth;n.z/=uGirth;
  if(part<.5){
    float flex=uJoints.z*smoothstep(.15,1.72,-p.x);
    p.x+=.251;p.xy=spun(flex)*p.xy;n.xy=spun(flex)*n.xy;p.x-=.251;
  }
  if(part>=3.&&part<9.){
    float side=sign(p.z);
    if(part==5.){
      p-=vec3(.877,.264,side*.112*uGirth);
      float tip=smoothstep(.04,1.18,length(p));
      float a=tip*uJoints.x+.103*sin(5.1*uT+uPattern+side-2.1*tip);
      float b=.136*side*cos(6.6*uT+uPattern+side-1.91*tip);
      p.xy=spun(a)*p.xy;n.xy=spun(a)*n.xy;
      p.xz=spun(b)*p.xz;n.xz=spun(b)*n.xz;
      p+=vec3(.877,.264,side*.112*uGirth);
    }
    if(part==6.||part==7.)p.z+=side*.025*sin(16.*uT+uPattern+.141*side);
    p.xy-=vec2(.471,.103);
    p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
    p.xy+=vec2(.471,.103);
  }
  carry(p,n);
}
`

export function body({group,detail,uniforms}){
  const add=(name,geometry,paint,count,offset,width)=>bodies(group,{name,detail,uniforms,geometry,paint,
    side:DoubleSide,pose:frame+jointed,copies:copiesOf(count,i=>[[offset+i,i%2?1:-1,width,0],[0,0,0,0]])})
  bodies(group,{name:'Grasshopper · keeled saddle, layered flanks, ocelli and palps',
    detail,uniforms,geometry:form(detail),pose,paint:shell,side:DoubleSide})
  add('Walking legs · four grasping tarsi',limbs(detail),shanks,4,0,.694)
  add('Jumping legs · paired femoral springs, spurs and tibial spines',springs(detail),shanks,2,4,1)
}
