import {model} from '../model.js'
import {buildGeometry} from '../../../core/geometry/attributes.js'

// Xylocopa carries a shaggy brush, not a hollow basket. Sweep the setae
// down the tibia and the proximal tarsus while leaving the teeth exposed.
function brush(count,radius){
  const position=[],normal=[]
  for(let i=0;i<count;i++){
    const t=.14+.724*(i+.5)/count,a=2.39996323*i
    const x=Math.cos(a),z=Math.sin(a),s=Math.sin(t*Math.PI)
    if(z>.52&&t>.282&&t<.655)continue
    const width=radius*(.532+.383*s)
    const length=radius*(1.363+.269*Math.sin(13.71*i)+.443*s)
    const root=x*width-.019*s
    position.push(root-.008*z,t,width*z+.008*x,root+.008*z,t,width*z-.008*x,
      x*length-.018*s,t+.146,z*length)
    for(let k=0;k<3;k++)normal.push(x,.07,z)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

export function scopa(detail){
  const m=model(detail)
  m.oval(4,[-.021,.571,.011],[.099,.437,.086],.022)
  for(const [x,y] of [[-.045,.386],[.017,.537]]){
    m.line(5,[[x,y,.042],[x-.013,y+.044,.106],[x+.014,y+.118,.165]],
      q=>.043-.039*q,detail.pick(6,4,3),detail.pick(7,5,4))
  }
  m.add(4.5,brush(detail.pick(193,93,33),.086))
  m.add(2.5,brush(detail.pick(94,47,19),.061))
  return m.finish()
}
