import {model} from '../../model.js'

// Wingless female with separate dorsal shields. The short posterior
// appendages have two articles and bend independently on the return run.
export function trunk(d){
  const m=model(d)
  m.hull(0,[[-1.683,-.027,.073,.051,.041],[-1.392,-.044,.182,.121,.092],
    [-1.124,-.026,.218,.153,.107],[-.745,0,.224,.15,.131],[-.489,.021,.189,.144,.103],
    [-.283,.022,.184,.128,.139],[.037,.018,.167,.129,.124],[.401,0,.143,.091,.119],
    [.571,.011,.147,.106,.108],[.681,0,.119,.099,.108]])
  for(let i=0;i<10;i++){
    const u=i/9,x=-.423-1.177*u,y=.016-.041*u
    const radius=.198+.056*Math.sin(3.479*u)-.062*u*u
    const q=.974+.124*Math.sin(u*3.97)-.326*u*u
    m.hull(1+i*.047,[[x-.098,y,radius*.817,q*.131,q*.12],[x-.063,y+.014,radius,.14*q,.151*q],
      [x+.006,y+.016,radius,.138*q,.167*q],[x+.053,y+.011,radius*.944,.118*q,.146*q],
      [x+.079,y,radius*.81,.095*q,.108*q]])
    for(const s of [-1,1]){
      const z=radius*s
      m.line(1.6,[[x-.071,y+.031,.928*z],[x-.047,y+.119,.718*z],
        [x-.037,y+.142,.33*z],[x-.031,y+.163,0]],t=>.009-.005*t,d.pick(13,7,4),5)
      m.oval(1.7,[x+.008,y+.017,z],[.017,.012,.008],0,0,d.pick(9,6,5))
      m.line(1.84,[[x+.018,y+.042,z*.872],[x-.04,y+.096,z],[x-.146,y+.166,z*1.087]],
        q=>.006-.005*q,4,4)
    }
  }
  for(const s of [-1,1]){
    m.line(2,[[-1.598,-.017,.091*s],[-1.731,.016,.147*s],[-1.847,.037,.199*s]],
      q=>.039-.016*q)
    m.line(2.2,[[-1.842,.037,.198*s],[-1.981,.044,.226*s],[-2.103,.091,.217*s]],
      q=>.031-.023*q)
    for(let i=0;i<7;i++){
      const u=i/7
      m.line(2.34,[[-1.746-.347*u,.039,.159*s],[-1.799-.327*u,.063,.221*s],
        [-1.833-.321*u,.128,.271*s]],t=>.005-.0045*t,4,4)
    }
  }
  for(let i=0;i<3;i++){
    const x=-.219+.328*i,r=.195-.017*i
    m.hull(3+i*.2,[[x-.189,0,.119,.082,.093],[x-.154,.031,r*.977,.156,.118],
      [x-.039,.043,r*1.068,.173,.151],[x+.092,.027,r,.158,.138],
      [x+.137,.029,r*.772,.124,.116],[x+.148,.018,r*.681,.096,.073]])
    for(const s of [-1,1]){
      m.oval(3.51,[x,-.06,r*.714*s],[.111,.101,.082],.309,.047*s)
      m.line(3.62,[[x-.139,.124,r*.65*s],[x-.066,.16,r*.61*s],[x+.071,.128,r*.651*s]],
        t=>.018-.009*t,8,6)
    }
  }
  return m.finish()
}

export const curl=`
uniform float uCurl;
void pose(inout vec3 p,inout vec3 n){
  float lengthwise=smoothstep(.223,1.94,-p.x);
  float tail=smoothstep(1.641,2.127,-p.x);
  float shift=.49*uJoints.x*uCurl*lengthwise;
  p.xz=spun(shift)*(p.xz+vec2(.23,0.))-vec2(.23,0.);
  n.xz=spun(1.58*shift)*n.xz;
  p.y+=lengthwise*(.049*sin(uJoints.y*4.761+3.*lengthwise)-.054*uTools.x);
  p.y+=tail*(.088*sin(9.*uT+sign(p.z))+.132*uTools.x);
  p.z+=tail*.096*sin(6.7*uT+sign(p.z)*1.71);
  carry(p,n);
}
`
export function face(d){
  const m=model(d)
  m.hull(0,[[.542,.016,.112,.091,.088],[.617,.024,.191,.132,.146],
    [.741,.049,.245,.173,.178],[.841,.037,.251,.166,.187],[.971,.002,.221,.147,.139],
    [1.029,-.021,.17,.134,.109],[1.078,-.051,.109,.098,.053]])
  m.oval(.1,[1.011,.016,0],[.073,.089,.148],-.351)
  for(const s of [-1,1]){
    m.oval(.3,[.847,.063,s*.212],[.093,.096,.069],-.31,0,d.pick(20,12,8))
    m.oval(.4,[.859,.073,s*.239],[.081,.073,.061],-.31,-.191*s,d.pick(29,17,10))
    m.line(.21,[[.651,.144,s*.083],[.768,.193,s*.112],[.892,.157,s*.156],[.982,.103,s*.139]],t=>.017-.011*t)
    m.oval(.5,[.979,.063,s*.16],[.056,.059,.071],-.219)
    m.line(1,[[1.015,-.061,s*.131],[1.076,-.084,s*.138],[1.184,-.133,s*.081],
      [1.179,-.157,s*.014]],t=>.069-.064*t,d.pick(18,9,5),d.pick(11,7,5))
    m.line(1.2,[[.993,-.104,s*.155],[1.041,-.168,s*.168],[1.13,-.171,s*.177],
      [1.231,-.139,s*.14]],q=>.019+.006*Math.cos(q*23),d.pick(19,12,7))
    m.line(2,[[.984,.06,s*.164],[1.166,.108,s*.266],[1.452,.227,s*.312],
      [1.71,.245,s*.461],[1.947,.194,s*.53]],
    t=>(.029-.015*t)*(.92+.166*Math.cos(t*121)),d.pick(116,51,21),d.pick(9,6,5))
  }
  return m.finish()
}

export const watch=`
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  if(part>1.91){
    float reach=clamp(p.x-.987,0.,1.02);
    float push=sin(uT*6.37-3.05*reach+side*2.08);
    p.y+=reach*(uTools.y+.163*push+.091*uTools.x);
    p.z+=side*reach*.182*cos(uT*4.735+2.01*reach+side);
  }else if(part>.931){
    p.z+=side*.034*sin(uT*27.43+side)*smoothstep(1.011,1.23,p.x);
  }
  p.x-=.564;
  p.xy=spun(uJoints.w)*p.xy;
  p.xz=spun(uJoints.z)*p.xz;
  n.xy=spun(uJoints.w)*n.xy;
  n.xz=spun(uJoints.z)*n.xz;
  p.x+=.564;
  carry(p,n);
}
`
