import {DoubleSide} from 'three'
import {bodies} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {dice} from '../../../core/formKit/recipe.js'
import {strands} from '../filaments.js'
import {model} from '../model.js'
import {mounts} from '../hymenoptera/planform.js'
import {abdomen,face,thorax,jointPose} from '../bee/anatomy.js'
import {downwash} from '../bee/fur.js'
import {shell,pile} from './pigment.js'

// Each section locates a lap between two tergites. The coat is rooted on
// precisely this profile, including the seed's change in depth and length.
const shapes={
  bumblebee:[
    [-1.517,-.039,.042,.044,.036],[-1.458,-.037,.193,.196,.172],
    [-1.318,-.016,.299,.297,.257],[-1.149,.021,.345,.337,.313],
    [-.943,.046,.362,.364,.35],[-.743,.044,.348,.347,.326],
    [-.566,.015,.316,.311,.267],[-.402,-.018,.183,.217,.177],[-.321,-.043,.121,.113,.113]
  ],
  masonbee:[
    [-1.388,-.112,.037,.048,.042],[-1.281,-.051,.193,.165,.172],
    [-1.146,.001,.293,.255,.261],[-.982,.024,.346,.323,.32],
    [-.796,.037,.368,.348,.338],[-.626,.031,.339,.321,.317],
    [-.491,.012,.27,.273,.242],[-.358,-.031,.137,.138,.136],[-.293,-.045,.074,.088,.071]
  ],
  carpenter:[
    [-1.726,-.103,.026,.037,.028],[-1.661,-.057,.154,.156,.148],
    [-1.516,-.014,.263,.266,.221],[-1.316,.012,.323,.321,.29],
    [-1.089,.033,.372,.374,.337],[-.836,.047,.39,.39,.36],
    [-.62,.023,.34,.329,.32],[-.427,-.019,.203,.221,.192],[-.305,-.033,.132,.128,.097]
  ]
}

function build(m,form,detail){
  thorax(m,detail)
  face(m,detail)
  if(form==='masonbee'){
    // Two small facial projections frame the mouth, below the antennae.
    for(const z of [-1,1]){
      m.line(8,[[.799,-.104,.126*z],[.899,-.137,.109*z],[.97,-.162,.094*z],
        [.989,-.116,.074*z]],q=>.069-.055*q,detail.pick(13,9,6))
    }
    return
  }
  if(form==='bumblebee'){
    m.oval(0,[-.063,.041,0],[.506,.454,.442],.033,0,detail.pick(31,21,12))
    m.oval(2,[.666,-.139,0],[.224,.246,.235],-.39)
    m.line(7,[[.79,-.545,0],[.807,-.597,0],[.799,-.638,0]],q=>.021-.012*q)
    return
  }
  // Flat, broad jaws and a short ridge at the base of each hinged wing.
  m.oval(0,[-.044,.021,0],[.49,.431,.421],.036,0,detail.pick(31,21,12))
  m.oval(2,[.603,-.016,0],[.301,.349,.341])
  m.line(7,[[.813,-.361,0],[.82,-.441,0],[.807,-.557,0],[.784,-.617,0],[.777,-.657,0]],q=>.034-.014*q)
  m.oval(7,[.781,-.642,0],[.027,.023,.024])
  for(const z of [-1,1]){
    m.oval(1,[-.049,.239,z*.312],[.173,.103,.119],.123,.07*z)
    m.line(5,[[.687,-.224,.205*z],[.82,-.309,.149*z],[.923,-.318,.086*z],
      [.958,-.27,.016*z]],q=>.099-.086*q*q,detail.pick(16,12,8),detail.pick(10,7,5))
    m.line(5,[[.862,-.304,.141*z],[.925,-.252,.092*z],[.947,-.212,.076*z]],q=>.054-.045*q)
  }
}

function velvet(tuft,roll,form,detail){
  const round=form==='bumblebee',small=form==='masonbee'
  const long=round?.168:small?.114:.096
  const dx=round?.49:small?.451:.48,dy=round?.435:small?.387:.422
  const count=detail.pick(round?4790:4230,2210,691),head=detail.pick(1140,588,173)
  for(let i=0;i<count+head;i++){
    const a=roll.next()*Math.PI*2,u=roll.range(-1,1),r=Math.sqrt(1-u*u)
    const v=r*Math.cos(a),w=r*Math.sin(a)
    if(i<count){
      // A saddle of shorter hair leaves room for the articulated hinge.
      const seat=Math.abs(w)>.39&&v>.25&&v<.747&&Math.abs(u)<.28
      tuft(dx*u-(round?.041:.013),dy*v+.033,dy*w,u,v,w,long*(seat?.376:.853+.24*v),0)
    }else if(u<.056||Math.abs(w)<.378){
      tuft(.586+.282*u,-.011+.311*v,.319*w,u,v,w,round?.081:.063,2)
    }
  }
}

function fringes(tuft,rng,s,profile){
  const {detail,own,record:{form}}=s
  const round=form==='bumblebee',mason=form==='masonbee'
  const count=detail.pick(round?588:mason?492:127,round?257:163,round?91:48)
  for(let i=1;i<profile.length-1;i++){
    const a=profile[i-1],b=profile[i]
    for(let j=0;j<count;j++){
      const angle=rng.next()*Math.PI*2,y=Math.cos(angle),z=Math.sin(angle)
      const u=round||mason?rng.next():rng.range(.02,.18)
      const section=k=>a[k]+(b[k]-a[k])*u
      const x=section(0),v=section(1)+section(y>0?3:4)*y*own.waist,w=section(2)*z*own.waist
      const sweep=mason&&y<-.49
      const length=round?.121:sweep?.143:mason?.076:.034
      tuft(x,v,w,i<3?-.651:-.26,y,z,length,sweep?21:11)
    }
  }
}

export function insect(s){
  const {group,detail,own,uniforms,record:{form,short}}=s
  const profile=shapes[form].map(([x,...rest])=>[-.32+(x+.32)*own.length,...rest])
  const m=model(detail)
  build(m,form,detail)
  mounts(m,own,detail)
  abdomen(m,own,profile)
  bodies(group,{name:short+' · head, ocelli, thorax and abdominal plates',
    geometry:m.finish(),uniforms,detail,side:DoubleSide,paint:shell,
    pose:frame+jointPose+'void pose(inout vec3 p,inout vec3 n){articulate(p,n,part);}'})
  const roll=dice(s.recipe.seed,813),{tuft,finish}=strands(roll,detail)
  velvet(tuft,roll,form,detail)
  fringes(tuft,roll,s,profile)
  bodies(group,{name:short+' · down, guard hairs and fringes',
    geometry:finish(),uniforms,detail,side:DoubleSide,paint:pile,pose:downwash})
}
