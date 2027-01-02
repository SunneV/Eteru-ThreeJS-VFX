import {loft} from '../../../../core/formKit/solids.js'
import {model} from '../../model.js'

// Mesothorax and metathorax. The small plates at the sides are the
// developing wing pads of the nymph, not adult wings.
function mantle(m,d){
  m.hull(0,[[-.407,0,.135,.091,.094],[-.31,.028,.182,.128,.145],
    [-.224,.013,.224,.183,.156],[-.146,.001,.219,.164,.158],[-.048,.013,.207,.158,.17],
    [.033,.015,.19,.147,.162],[.157,.034,.146,.119,.099],[.228,.04,.108,.103,.08]])
  for(const s of [-1,1]){
    for(const x of [-.26,.092]){
      m.oval(.1,[x,-.05,s*.139],[.098,.089,.093],-.18)
      m.oval(.2,[x+.008,.07,s*.138],[.153,.076,.065],.142,-.14*s)
    }
    m.line(.21,[[-.354,.115,s*.158],[-.253,.187,s*.072],[-.112,.153,s*.13],[.015,.15,s*.083]],()=>.016)
  }
  // The head and both large front coxae move with this long swivel.
  m.hull(1,[[-.081,0,.118,.098,.127],[.041,0,.134,.119,.136],[.164,0,.096,.104,.113],
    [.341,.012,.102,.079,.102],[.481,.004,.119,.099,.111],[.57,.013,.187,.124,.142],
    [.633,.024,.223,.122,.181],[.707,.021,.194,.126,.184],[.761,.031,.113,.09,.157],
    [.874,.033,.098,.085,.109]])
  m.line(1.1,[[0,.121,0],[.341,.091,0],[.511,.114,0],[.63,.151,0],[.782,.112,0]],q=>.008+.008*q)
  for(const s of [-1,1]){
    m.oval(1.2,[.695,-.089,s*.123],[.109,.102,.083],.132,0,d.pick(19,13,7))
    m.line(1.3,[[.375,.021,s*.096],[.55,.026,s*.183],[.626,.016,s*.223],[.73,.019,s*.161]],
      q=>.006+.011*Math.sin(Math.PI*q))
  }
}

function abdomen(m,d){
  // Each tergum overlaps the next in the curl. A varying keel and
  // paired lateral flanges give the apparent fifth petal a real underside.
  const path=t=>[-.225-.924*Math.sin(1.894*t),.022+.818*(1-Math.cos(1.817*t))]
  for(let i=0;i<8;i++){
    const u=(i+.5)/8,[x,y]=path(u),[a,b]=path(u+.014)
    const r=.82+.181*Math.sin(3.41*u)
    const length=.229-.126*u+.094*u*u
    const width=t=>.137*(1-t)+.37*Math.pow(Math.max(0,Math.sin(t*3.077)),.753)+.026
    const w=width(u),g=loft([
      [-length*.794,0,width(u-.062)*.792,.091*r,.091*r],
      [-length*.326,.013,width(u-.03),.124*r,.126*r],
      [length*.077,.012,w*1.05,.133*r,.152*r],
      [length*.411,.019,width(u+.037)*1.046,.101*r,.159*r],
      [length*.689,.011,width(u+.061)*.917,.057*r,.137*r]
    ],{sides:d.pick(44,26,13)})
    const angle=Math.atan2(b-y,a-x)
    m.add(8+i*.1,g.rotateY(Math.PI*.5).rotateZ(angle).translate(x,y,0))
    for(const s of [-1,1]){
      const flank=(dx,dy,z)=>[x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle),s*z*w]
      m.line(8+i*.1,[flank(-.075,.034,.79),flank(.021,.017,1.008),flank(.094,-.014,.996)],
        v=>.023-.019*v,d.pick(10,6,3))
      if(i<7)m.oval(9,flank(.044,-.035,.989),[.018,.013,.012],angle,0,d.pick(9,6,5))
    }
  }
  const [x,y]=path(1)
  for(const s of [-1,1])m.line(9.1,[[x-.038,y-.049,s*.063],[x+.017,y+.061,s*.08],
    [x+.088,y+.121,s*.114]],v=>.021-.018*v)
}

export function trunk(d){
  const m=model(d)
  mantle(m,d)
  abdomen(m,d)
  return m.finish()
}

export const placeTrunk=`
uniform mat3 uNeck;
uniform float uReach;
void pose(inout vec3 p,inout vec3 n){
  if(part>7.){
    float angle=-uTools.x*(.52+.62*smoothstep(0.,1.15,p.y));
    p.xy=vec2(-.239,.017)+spun(angle)*(p.xy-vec2(-.239,.017));
    n.xy=spun(angle)*n.xy;
    p.z+=.37*uTools.w*max(0.,-p.x-.27);
  }else if(part>=1.){
    p.x*=uReach;
    p=vec3(.08,.063,0.)+uNeck*p;
    n=uNeck*n;
  }
  carry(p,n);
}
`
