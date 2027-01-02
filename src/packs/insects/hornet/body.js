import {DoubleSide} from 'three'
import {bodies} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {mounts} from '../hymenoptera/planform.js'
import {bonePlacement,limbs} from '../armature.js'
import {images,reflection} from './mirror.js'
import {shell,foot} from './chitin.js'

// x points towards the mandibles. Follow the narrowing petiole into a
// series of overlapping abdominal plates, then a short capped tip.
export const sections=[
  [-.417,-.071,.058,.081,.059],[-.574,-.082,.103,.119,.09],
  [-.752,-.073,.226,.208,.18],[-.952,-.041,.316,.305,.256],
  [-1.163,-.026,.374,.39,.336],[-1.408,-.031,.382,.406,.351],
  [-1.644,-.073,.331,.358,.316],[-1.842,-.114,.231,.237,.217],
  [-2.016,-.163,.118,.128,.097],[-2.139,-.18,.013,.024,.016]
]

function abdomen(m,p,profile=sections){
  const rings=profile.map(([x,y,a,b,c])=>[-.41+(x+.41)*p.length,y,a*p.girth,b*p.girth,c*p.girth])
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i]
    const section=(u,bulge)=>a.map((v,k)=>(v+u*(b[k]-v))*(k<2?1:bulge))
    m.hull(10+i,[section(1.09,.927),section(.981,1.02),section(.718,1.045),
      section(.313,1.039),section(.057,.99),section(-.068,.92)])
  }
  m.oval(10,[-.379,-.048,0],[.195,.132,.134],.16)
}
function thorax(m,detail){
  m.hull(0,[[-.55,-.078,.089,.092,.077],[-.441,.007,.264,.217,.227],
    [-.326,.054,.336,.289,.292],[-.085,.06,.403,.325,.359],
    [.186,.068,.361,.298,.344],[.327,.039,.266,.221,.28],[.391,.012,.188,.169,.187]])
  m.oval(1,[-.048,.266,0],[.323,.142,.289],-.039)
  for(const s of [-1,1]){
    m.oval(2,[.207,.191,s*.209],[.14,.167,.144],.4,s*.39)
    m.oval(2,[-.269,.102,s*.259],[.148,.168,.104],.156,-s*.168)
    m.oval(1,[-.03,-.014,s*.288],[.216,.198,.093],-.588,0,detail.pick(22,14,9))
    m.oval(2,[.048,.16,s*.329],[.114,.086,.061],.38)
    for(let i=0;i<3;i++)m.oval(1,[.242-.247*i,-.165,s*.191],[.113,.113,.087],-.31)
  }
}
function head(m,detail){
  m.hull(3,[[.303,.011,.094,.116,.112],[.406,.066,.296,.294,.31],[.525,.076,.368,.352,.33],
    [.676,.035,.376,.348,.365],[.79,-.014,.317,.285,.331],[.859,-.082,.214,.221,.237],[.897,-.133,.078,.091,.087]])
  m.oval(9,[.825,-.095,0],[.101,.182,.183],.283)
  for(const s of [-1,1]){
    m.oval(4,[.718,.083,s*.292],[.172,.268,.122],-.417,-s*.592,detail.pick(31,20,12))
    m.oval(4,[.789,-.052,s*.277],[.119,.174,.077],-.276,-s*.609)
    m.oval(3,[.827,.059,s*.206],[.052,.07,.07],-.23)
    m.oval(5,[.558,.399,s*.079],[.054,.049,.051],-.15)
    m.line(6,[[.73,-.193,.186*s],[.851,-.312,.149*s],[.959,-.362,.063*s],
      [.984,-.302,-.019*s]],q=>.085-.072*q*q,detail.pick(19,12,8),detail.pick(9,6,4))
    m.line(6,[[.853,-.274,.116*s],[.918,-.276,.082*s],[.934,-.246,.05*s]],q=>.041-.032*q)
    m.line(7,[[.783,-.277,.169*s],[.822,-.352,.204*s],[.912,-.406,.142*s]],q=>.027-.016*q)
    m.line(8,[[.841,.131,.118*s],[.978,.266,.142*s],[1.125,.386,.199*s],
      [1.32,.427,.284*s],[1.526,.347,.402*s],[1.616,.203,.491*s],[1.612,.097,.526*s]],
      q=>(.032-.019*q*q)*(.958+.14*Math.cos(21.*Math.PI*q)),detail.pick(51,26,12))
    m.oval(8,[1.125,.386,s*.199],[.048,.043,.041])
  }
  m.oval(5,[.65,.366,0],[.047,.044,.043])
}

function poseOf(custom){
  return frame+reflection+`${custom?'uniform vec4 uWatch;':''}
void pose(inout vec3 p,inout vec3 n){
  if(part>10.){
    float at=smoothstep(.419,2.073,-p.x);
    float tilt=mix(uJoints.z,uJoints.w,at*at);
    float swing=mix(uTools.x,uTools.y,at*at);
    float bend=tilt+.031*at*sin(uT*9.24+uPattern);
    p.x+=.407;p.y+=.064;
    p.xy=spun(bend)*p.xy;n.xy=spun(bend)*n.xy;
    p.xz=spun(swing)*p.xz;n.xz=spun(swing)*n.xz;
    p.x-=.407;p.y-=.064;
  }else if(part>2.5&&part<9.5){
    float side=sign(p.z);
    if(part==8.){
      float along=smoothstep(.85,1.625,p.x);
      float a=along*(.334*uJoints.y+.066*sin(uT*12.7+side+uPattern));
      ${custom?'p.y-=.168*(side>0.?uWatch.y:uWatch.z)*smoothstep(.84,1.223,p.x);':''}p.x-=.839;
      p.xy=spun(a)*p.xy;n.xy=spun(a)*n.xy;
      p.z+=along*along*(side*.079*cos(uT*7.68+side)+.17*uTools.y);
      p.x+=.839;
    }
    if(part==6.||part==7.)p.z+=side*.034*sin(uT*12.44+uPattern);
    p.x-=.375;
    p.xy=spun(uJoints.x)*p.xy;n.xy=spun(uJoints.x)*n.xy;
    p.yz=spun(-.66*uEffort.z)*p.yz;n.yz=spun(-.66*uEffort.z)*n.yz;
    ${custom?'p.xz=spun(uWatch.x)*p.xz;n.xz=spun(uWatch.x)*n.xz;':''}p.x+=.375;
  }
  carry(p,n);
  imageOf(p,n);
}
`
}
export const jointPose=poseOf(false),observing=poseOf(true)

export function body({group,detail,own,uniforms},study){
  const m=model(detail)
  abdomen(m,own,study?.sections)
  thorax(m,detail)
  mounts(m,own,detail)
  head(m,detail)
  study?.details(m,detail)
  bodies(group,{name:study?.name??'Hornet · copper head, thorax and nine nested plates',detail,uniforms,
    side:DoubleSide,pose:study?observing:jointPose,geometry:m.finish(),paint:study?.shell??shell,copies:images(1,()=>[0,0,0,0])})
  const bones=bonePlacement+`
void pose(inout vec3 p,inout vec3 n){placeLimb(p,n);imageOf(p,n);}
`
  bodies(group,{name:study?'Hinged tarsi and water contact':'Hornet · articulated legs and water contact',detail,uniforms,
    geometry:limbs(detail),side:DoubleSide,pose:frame+reflection+bones,paint:study?.foot??foot,
    copies:images(6,i=>[i,i%2?1:-1,(.813+.12*(i>>1))*(study?.width??1),0])})
}
