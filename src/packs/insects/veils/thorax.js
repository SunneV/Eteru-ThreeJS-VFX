import {Vector3} from 'three'
import {buildsOf} from './anatomy.js'

// Each leg leaves a real coxa. The solver and the breastplate share the
// same centre even in the middle of a hard bank.
export function hip(form,row,side,point){
  if(form==='lacewing')return point.set(.206-.185*row,-.137,.092*side)
  const r=buildsOf[form].radius
  return point.set(.191-.152*row,-r*(.748+.023*row),r*.578*side)
}

function saddle(m,form,s){
  const {hinge,radius:r}=buildsOf[form]
  const k=r/.181
  for(const [x,y,z] of hinge){
    const at=(a,b,c)=>[x+a*k,y+b*k,s*(z+c*k)]
    m.oval(1,at(-.016,-.035,-.028),[.092*k,.041*k,.062*k],.104)
    m.oval(2,at(.004,-.023,-.01),[.069*k,.027*k,.034*k],.124,-.242*s)
    // The collar surrounds the insertion. Both ends of the raised rim
    // return under the plate, including on the smaller damselfly.
    m.line(1,[at(-.066,-.036,-.02),at(-.052,-.007,-.009),
      at(-.028,.009,-.018),at(.011,.013,-.024),
      at(.046,.001,-.017),at(.061,-.026,-.016)],u=>k*(.005+.004*Math.sin(3.14*u)))
    if(form==='lacewing'){
      m.oval(1,at(0,.001,0),[.037*k,.018*k,.021*k],.063)
      m.oval(2,at(.002,.006,.003),[.028*k,.016*k,.016*k],.082)
    }else{
      // The pleural ridge forks under the humeral and axillary plates.
      // Both plates rock about the same fulcrum as the attached spar.
      for(const a of [-1,1]){
        m.line(2,[at(-.023,-.055,.019),at(-.021+.019*a,-.026,.018),
          at(-.006+.026*a,-.012,.011),at(-.002+.016*a,-.006,.002)],u=>k*(.012-.007*u))
      }
      m.oval(2.25,at(.013,.001,.002),[.024*k,.015*k,.028*k],.173,-.326*s)
      m.oval(2.375,at(-.026,-.002,-.006),[.029*k,.016*k,.032*k],-.088,.436*s)
      m.line(2.25,[at(.03,-.001,-.017),at(.023,.014,-.007),
        at(.016,.017,.007),at(.008,.003,.022)],u=>k*(.003+.002*Math.sin(Math.PI*u)))
    }
  }
}

// Follow the loft instead of drawing free-standing curves through it.
function pleura(m,sections,r,s){
  const at=(x,angle)=>{
    const i=sections.findIndex(row=>row[0]>=x)
    const a=sections[i-1],b=sections[i],t=(x-a[0])/(b[0]-a[0])
    const radius=k=>a[k]+(b[k]-a[k])*t
    return [x,radius(1)+Math.sin(angle)*radius(angle>0?3:4),s*radius(2)*Math.cos(angle)]
  }
  for(const a of [-.118,-.023,.074]){
    const points=[]
    for(let i=0;i<9;i++){
      const u=i/8
      points.push(at(a+r*(u*.79-.419),1.032-1.956*u))
    }
    m.line(1,points,u=>r*(.005+.029*Math.sin(u*Math.PI)),15)
  }
  m.oval(2,at(.118,.327),[.026,.009,.009],.827)
}

// A tapered coxa runs from inside the sternum to the femoral joint. Its
// flared rim and the narrower joint cap remain attached through a stride.
function socket(m,centre,r){
  const [x,y,z]=centre
  m.line(1.25,[[x-.041,y*.389,z*.59],[x-.027,y*.675,z*.829],
    [x-.014,y*.884,z*.941],centre],t=>r*(.267+.074*Math.sin(3.41*t)-.071*t**4),7,10)
  m.oval(2,centre,[r*.276,r*.226,r*.242],.39)
}

export function chest(m,form){
  const {base,radius:r,neck:x}=buildsOf[form]
  const reach=-base,pivot=new Vector3()
  const sections=[[base-.071,-.023,r*.448,r*.421,r*.406],
    [base-.008,-.013,.632*r,.605*r,.631*r],
    [base+.056,.001,.89*r,.88*r,.875*r],
    [-.443*reach,.01,r,1.04*r,.94*r],
    [-.081*reach,.012,.997*r,1.057*r,1.025*r],
    [.258*x,.012,.986*r,1.052*r,1.06*r],
    [.58*x,.02,.846*r,1.015*r,1.02*r],
    [.795*x,.022,.657*r,.744*r,.775*r],
    [x,.024,.456*r,.581*r,.642*r]]
  m.hull(0,sections)
  m.oval(0,[x+.013,.018,0],[.103,.534*r,.578*r],-.17)
  m.oval(1,[x-.034,.049,0],[.058,.571*r,.67*r],.31)
  for(const s of [-1,1]){
    saddle(m,form,s)
    for(let i=0;i<3;i++){
      const centre=hip(form,i,s,pivot).toArray()
      socket(m,centre,r)
    }
    pleura(m,sections,r,s)
    if(form==='emperor'){
      m.oval(1,[.143,.177,.054*s],[.041,.014,.025],-.457,-.309*s)
    }
  }
}
