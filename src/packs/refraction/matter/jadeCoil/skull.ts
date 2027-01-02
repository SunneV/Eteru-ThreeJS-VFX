import {joinParts} from '../../../../core/geometry/joinParts.js'
import {SphereGeometry} from 'three'
import {loft,limb} from '../../../../core/formKit/solids.js'

// The mandible, teeth and beard share one hinge. The group id also paints
// each piece, so close-ups keep the segmented horns and eyelids in one draw.
const skin=0,bone=1,socket=2,antler=3,iris=4,mane=5,ivory=6,brass=7
const jaw=8,tongue=9,fanged=10,beard=11
export function sculpt({detail,own}){
  const parts=[],tints=[]
  function add(id,shape){
    parts.push(shape);tints.push(id)
  }
  const face=detail.pick(30,18,11),round=detail.pick(12,9,6)
  function dome(id,centre,radii,tilt=0,turn=0){
    const g=new SphereGeometry(1,round,round-1).scale(...radii as [number,number,number]).rotateX(tilt).rotateY(turn)
    add(id,g.translate(...centre as [number,number,number]))
  }
  function sweep(id,r,points,flat=1){
    const rows=Math.max(points.length,detail.pick(13,9,5))
    const rib=v=>id===antler?1+.087*Math.cos(23*v):1
    add(id,limb(points,{sides:round,rows,flat,radius:v=>r*(.035+.965*(1-v*v))*rib(v)}))
  }
  // The ridged nose bridge narrows behind the nostrils, then flares at the lip.
  add(skin,loft([[-.54,0,.165,.19,.19],[-.34,.039,.37,.31,.32],[-.11,.065,.411,.332,.314],
    [.073,.06,.402,.349,.27],[.18,.047,.353,.296,.234],[.31,.016,.318,.218,.153],
    [.44,-.008,.275,.155,.112],[.58,-.04,.234,.135,.087],[.71,-.026,.256,.139,.118],
    [.826,.013,.253,.159,.165],[.92,.025,.168,.114,.133],[.963,.015,.083,.061,.092]],{sides:face}))
  add(jaw,loft([[-.072,-.131,.186,.075,.123],[.13,-.191,.296,.086,.117],
    [.29,-.227,.28,.066,.132],[.48,-.247,.233,.047,.099],[.695,-.255,.204,.039,.101],
    [.8,-.226,.202,.045,.089],[.9,-.195,.132,.026,.067]],{sides:face}))
  add(tongue,loft([[.096,-.18,.201,.102,.049],[.29,-.177,.22,.07,.07],
    [.52,-.216,.143,.044,.036],[.79,-.205,.102,.038,.023]],{sides:round}))
  add(socket,loft([[.03,-.127,.196,.112,.088],[.235,-.148,.237,.086,.058],
    [.415,-.111,.176,.05,.019],[.829,-.126,.165,.036,.027]],{sides:face}))
  for(const s of [-1,1]){
    const curl=(id,r,points,flat?)=>sweep(id,r,points.map(([x,y,z])=>[s*x,y,z]),flat)
    dome(socket,[s*.312,.119,.23],[.1,.105,.174],.36,-s*.31)
    dome(iris,[s*.352,.131,.255],[.062,.07,.128],.35,-s*.35)
    curl(bone,.072,[[.212,.139,.419],[.283,.182,.331],[.346,.243,.22],[.427,.288,.043],[.574,.426,-.318]],.8)
    curl(brass,.027,[[.242,.108,.41],[.337,.076,.326],[.392,.057,.207],[.495,.108,-.036]],.61)
    curl(antler,.048,[[.213,.162,.377],[.26,.28,.167],[.23,.36,.011],[.277,.392,-.285]])
    curl(bone,.069,[[.204,-.061,.583],[.295,-.048,.348],[.343,-.061,.162],[.511,.026,-.143],[.658,.269,-.478]],.64)
    // Raised alae, dark inset openings and a thin golden moustache at the lip.
    dome(skin,[s*.167,.082,.828],[.108,.104,.114],-.38,s*.24)
    dome(socket,[s*.182,.131,.889],[.058,.061,.063],-.46,s*.58)
    curl(brass,.025,[[.172,-.095,.862],[.249,-.086,.764],[.251,-.093,.501],[.308,-.104,.283]])
    curl(ivory,.054,[[.179,-.083,.798],[.193,-.183,.791],[.189,-.276,.758],[.154,-.343,.681]])
    curl(fanged,.044,[[.177,-.249,.577],[.177,-.165,.603],[.163,-.111,.633]])
    for(let i=0;i<detail.pick(5,4,2);i++){
      const z=.67-.076*i,x=.182+.011*i
      curl(ivory,.027,[[x,-.095,z],[x,-.153,z-.008],[x-.027,-.222,z-.045]])
    }
    const tip=.76+.12*own.layout
    curl(antler,.095,[[.228,.285,-.091],[.308,.468,-.236],[.425,.507,-.487],
      [.53,.72,-.689],[.564,tip,-.98]])
    curl(antler,.053,[[.312,.469,-.226],[.311,.612,-.278],[.243,.801,-.332]])
    curl(antler,.051,[[.415,.486,-.454],[.599,.511,-.591],[.726,.59,-.803]])
    if(own.layout!==0)curl(antler,.038,[[.496,.68,-.65],[.388,.795,-.735],[.331,.933,-.964]])
    for(let i=0;i<6;i++){
      const v=i/5,h=.23-v*.5,x=.43+.19*Math.sin(Math.PI*v)
      curl(i%3===0?bone:mane,.106,[[.298,h*.87,.027],[x*.86,h,-.16],
        [x,h*1.72-.04,-.48],[x+.175,h*2.7+.072,-.84-.38*v]],.47)
      if(i%2===0)curl(brass,.028,[[.367,h,.034],[x*.94,h+.024,-.216],[x+.106,h*2.3,-.67]],.6)
    }
    curl(beard,.052,[[.109,-.308,.734],[.169,-.472,.584],[.152,-.552,.347],[.114,-.64,.173]])
  }
  sweep(bone,.075,[[0,.106,.676],[0,.16,.435],[0,.343,.215],[0,.372,-.192]],.68)
  sweep(antler,.099,[[0,.334,.136],[0,.401,-.089],[0,.578,-.467],[0,.623,-.891]],.58)
  sweep(beard,.089,[[0,-.309,.819],[0,-.487,.685],[0,-.698,.354],[0,-.67,.086]],.6)
  return joinParts(parts,tints)
}
