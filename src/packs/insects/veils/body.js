import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {bodyFrame,jointed,limbs} from '../armature.js'
import {coat,feet} from './cuticle.js'

// Tergites overlap like shallow cups. The waist, club and cerci stay
// visible in silhouette even when all pigment is removed.
const profiles={
  emperor:[.153,.184,.146,.119,.122,.128,.132,.128,.118,.098,.064],
  demoiselle:[.09,.106,.08,.07,.061,.061,.063,.065,.069,.083,.05],
  lacewing:[.145,.176,.194,.205,.211,.195,.162,.13,.087,.033]
}
function abdomen(m,p,form){
  const profile=profiles[form],lace=form==='lacewing',n=profile.length-1
  const reach=(lace?1.409:form==='emperor'?2.37:2.33)*p.length
  const section=(k,r)=>{
    const x=-.31-reach*k/n
    return [x,-.021,r,1.08*r,.923*r]
  }
  for(let i=0;i<n;i++){
    const a=profile[i]*p.girth,b=profile[i+1]*p.girth
    m.hull(10+i,[section(i+1.039,.94*b),section(i+.949,1.043*b),section(i+.63,.431*a+.622*b),
      section(i+.29,.734*a+.321*b),section(i+.091,1.028*a),section(i-.048,.956*a)])
  }
  if(!lace)for(const side of [-1,1]){
    const x=-.31-reach
    m.line(20,[[x+.04,-.003,.033*side],[x-.069,.029,.048*side],[x-.148,.004,.028*side]],
      u=>.033-.024*u*u)
    m.line(20,[[x+.023,-.046,.023*side],[x-.058,-.064,.047*side],[x-.098,-.018,.038*side]],
      u=>.024-.019*u)
  }
  return reach
}

function chest(m,form){
  const radius=form==='emperor'?.274:form==='demoiselle'?.184:.203
  m.hull(0,[[-.39,-.026,.111,.11,.11],[-.309,.014,radius*.81,radius*.86,radius*.914],
    [-.18,.023,radius,radius*1.04,radius],[.03,.024,radius*1.04,radius*1.07,radius],
    [.192,.023,radius*.89,radius,radius*.918],[.301,.034,radius*.68,radius*.83,radius*.857],
    [.372,.034,radius*.49,radius*.62,radius*.609]])
  m.oval(1,[-.021,.866*radius,0],[.233,.386*radius,.72*radius],-.047)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=.217-.211*i
      m.oval(2,[x,-.56*radius,s*.589*radius],[.108,.407*radius,.407*radius],-.344)
      m.oval(1,[x-.043,.06*radius,s*.805*radius],[.128,radius*.744,radius*.249],-.47)
      if(i<2)m.oval(2,[.131-.277*i,.882*radius,s*.59*radius],[.082,.074,.073],.26)
    }
  }
}

function skull(m,detail,form){
  const emperor=form==='emperor',lace=form==='lacewing'
  const head=emperor?.61:.52,size=emperor?.249:lace?.209:.174
  m.oval(3,[head,.047,0],[size,size*.939,size*1.312],-.14)
  m.oval(6,[head+.122,-.04,0],[size*.59,size*.68,size*.78],-.149)
  for(const side of [-1,1]){
    const offset=emperor?.18:lace?.24:.279
    if(!emperor)m.oval(3,[head,.103,side*offset*.63],[.14,.095,.154])
    const r=emperor?.23:lace?.127:.141
    m.oval(4,[head+.012,.117,side*offset],[r,r*1.08,r],-.172,0,detail.pick(35,21,11))
    if(!lace)m.oval(3,[head-.065,.089,side*offset*.917],[r*.837,r*1.031,r*.924],-.332)
    if(!lace)m.oval(5,[head+.133,.199,.043*side],[.044,.039,.037])
    m.line(6,[[head+.082,-.098,.089*side],[head+.159,-.158,.085*side],
      [head+.213,-.137,.023*side]],u=>.057-.041*u*u)
    m.line(6,[[head+.138,-.11,.115*side],[head+.193,-.16,.128*side],
      [head+.249,-.166,.074*side],[head+.267,-.132,.066*side]],u=>.026-.018*u)
    const x=head+.161
    if(lace){
      m.oval(7,[x,.14,.101*side],[.063,.059,.046],.44)
      m.line(7,[[x,.14,.097*side],[x+.164,.263,.147*side],[x+.56,.387,.301*side],
        [x+1.23,.359,.496*side],[x+1.76,.23,.694*side],[x+2.01,.018,.812*side]],
        u=>(.023-.015*u)*(.972+.12*Math.cos(172*u)),detail.pick(102,48,21))
    }else{
      m.line(7,[[x,.136,.075*side],[x+.096,.176,.112*side],[x+.176,.242,.159*side]],
        u=>.021-.018*u)
    }
  }
}

const pose=frame+bodyFrame+`
uniform float uAbdomen;
uniform vec3 uPin;
void pose(inout vec3 p,inout vec3 n){
  if(part>9.5){
    float u=clamp((-p.x-.31)/uAbdomen,0.,1.);
    float tilt=mix(uTools.x,uTools.y,u*u);
    float swing=uTools.z*u;
    vec3 base=vec3(-.31,-.021,0.);
    p-=base;
    p.xy=spun(tilt)*p.xy;n.xy=spun(tilt)*n.xy;
    p.xz=spun(swing)*p.xz;n.xz=spun(swing)*n.xz;
    p+=base;
    if(uJoints.w>0.){
      vec3 tip=vec3(-uAbdomen,0.,0.);
      tip.xy=spun(uTools.y)*tip.xy;
      tip.xz=spun(uTools.z)*tip.xz;
      vec3 drift=uPin-base-tip;
      p+=u*u*drift*uJoints.w;
      n.xy=spun(-1.6*u*drift.y*uJoints.w/uAbdomen)*n.xy;
    }
  }else if(part>2.5){
    if(part>6.5){
      float a=smoothstep(.71,2.77,p.x),s=sign(p.z);
      p.y+=a*(uJoints.z+.116*sin(uT*9.36+uPattern+s-3.1*a));
      p.z+=a*a*(uTools.w+.146*sin(uT*5.61+uPattern+s));
    }
    p.x-=.351;
    p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
    p.xz=spun(uJoints.x)*p.xz;n.xz=spun(uJoints.x)*n.xz;
    p.yz=spun(-.628*uEffort.z)*p.yz;n.yz=spun(-.628*uEffort.z)*n.yz;
    p.x+=.351;
  }
  carry(p,n);
}
`
export function body({record,group,own,uniforms,detail}){
  const {form}=record,m=model(detail)
  chest(m,form)
  skull(m,detail,form)
  uniforms.uAbdomen={value:abdomen(m,own,form)}
  bodies(group,{name:form+' · compound eyes and articulated abdomen',uniforms,detail,
    geometry:m.finish(),pose,paint:coat(form),side:DoubleSide})
  const girth=form==='emperor'?.61:form==='demoiselle'?.482:.445
  bodies(group,{name:form+' · six bristled legs and gripping feet',uniforms,detail,
    geometry:limbs(detail),pose:jointed,paint:feet(form),side:DoubleSide,
    copies:copiesOf(6,i=>[[i,i%2?1:-1,girth+.034*(i>>1),0],[0,0,0,0]])})
}
