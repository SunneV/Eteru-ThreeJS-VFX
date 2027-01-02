import {SphereGeometry} from 'three'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {reshaped} from '../../../core/formKit/solids.js'

// The emperor's two eyes wrap around the vertex and meet above the
// forehead. Leave the underside open for the face and the labrum.
function crown(m,side,detail){
  const n=detail.pick(44,27,15)
  const globe=new SphereGeometry(1,n,Math.round(n*.76))
  const eye=reshaped(globe,(x,y,z)=>{
    const cheek=Math.max(0,-y+.62*x)
    const lateral=.113+.155*z*side+.051*cheek
    const front=.418+.143*x+.023*y-.034*cheek
    return [front,.081+.152*y-.014*x,side*Math.max(.0008,lateral)]
  })
  m.add(4,eye)
}

// The side whiskers grow from the pad under each antenna. Narrow wedges
// keep the silhouette soft without alpha sorting against the eyes.
function fringe(detail,x,k){
  const count=detail.pick(74,38,12),position=[],normal=[]
  for(let i=0;i<count;i++){
    const a=2.39996323*i,t=Math.sin(a),s=Math.cos(a)
    const length=.019+.011*Math.sin(i*37.091)
    const w=detail.pick(.0017,.002,.003)
    const j=i%3,dx=x+k*(.157-.018*j)
    const y=k*(-.048+(.028+.006*j)*s),z=k*(.102+.009*j)*t
    position.push(dx,y-w*t,z+w*s,dx,y+w*t,z-w*s,dx+length*1.41,y+length*(s-.58),z+length*t*1.69)
    for(let n=0;n<3;n++)normal.push(.778,s,t)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

function face(m,emperor,x,detail){
  const k=emperor?1:.77
  m.oval(3,[x+.094*k,.018*k,0],[.086*k,.084*k,.151*k],-.213,0,detail.pick(34,20,11))
  m.oval(6,[x+.094*k,-.042*k,0],[.091*k,.061*k,.14*k],-.193,0,detail.pick(32,18,10))
  m.oval(6,[x+.128*k,-.099*k,0],[.049*k,.036*k,.099*k],.05)
  m.add(8,fringe(detail,x,k))
  m.oval(7,[x+.129*k,.09*k,0],[.041*k,.025*k,.05*k],-.53)
  for(const s of [-1,1]){
    const at=(a,b,c)=>[x+a*k,b*k,c*k*s]
    m.oval(6,at(.068,-.081,.089),[.076*k,.055*k,.055*k],.312,-.213*s)
    m.line(6,[at(.038,-.061,.093),at(.087,-.116,.073),at(.123,-.129,.048),
      at(.15,-.119,.022)],t=>k*(.031-.024*t*t))
    m.oval(5,at(.129,.108,.024),[.012*k,.012*k,.011*k])
    m.oval(7,at(.138,.067,.067),[.021*k,.02*k,.015*k],-.24)
    m.line(7,[at(.146,.071,.068),at(.178,.088,.082),at(.21,.132,.104),
      at(.242,.154,.139)],u=>k*(.009-.007*u),10)
  }
  m.oval(5,[x+.154*k,.087*k,0],[.013*k,.012*k,.011*k])
}

export function head(m,form,detail){
  const emperor=form==='emperor'
  if(form==='lacewing')return greenHead(m,detail)
  const x=emperor?.425:.392
  const size=emperor?.141:.105
  m.oval(3,[x,.024,0],[size*1.064,size,size*1.397],-.14,0,detail.pick(27,18,10))
  for(const s of [-1,1]){
    if(emperor)crown(m,s,detail)
    else{
      m.oval(3,[x-.02,.041,.131*s],[.086,.072,.077],-.18)
      m.oval(4,[x-.009,.061,.185*s],[.084,.089,.092],-.14,0,detail.pick(28,19,10))
      m.oval(3,[x-.04,.038,.181*s],[.069,.08,.079],-.18)
    }
  }
  face(m,emperor,x,detail)
}

function greenHead(m,detail){
  m.oval(3,[.462,.035,0],[.157,.159,.217],-.084)
  m.oval(3,[.555,-.041,0],[.092,.095,.134],-.37)
  m.oval(6,[.599,-.103,0],[.057,.05,.083],-.21)
  for(const s of [-1,1]){
    m.oval(4,[.495,.078,s*.204],[.106,.108,.106],-.04,0,detail.pick(28,16,10))
    m.line(6,[[.492,-.031,s*.153],[.547,-.11,s*.091],[.603,-.136,s*.056],
      [.634,-.12,s*.017]],u=>.027-.02*u)
    m.line(7,[[.571,.034,s*.155],[.602,-.019,s*.128],[.617,-.066,s*.098]],
      t=>.011-.009*t)
    m.oval(7,[.575,.127,s*.083],[.054,.031,.033],.504)
    m.line(7,[[.583,.139,s*.079],[.764,.253,s*.138],[1.055,.365,s*.267],
      [1.737,.376,s*.476],[2.358,.216,s*.701],[2.682,.079,s*.841]],
      u=>(.015-.011*u)*(.963+.162*Math.cos(172*u)),detail.pick(113,64,24))
  }
}
