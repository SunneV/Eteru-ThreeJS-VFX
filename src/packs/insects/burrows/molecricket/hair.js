import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {pointsOn} from '../../../../core/formKit/solids.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {model} from '../../model.js'

// Grow the velvet on the loft itself, including around the shield's
// curved sides. Reject the polished eyes, exposed joints and tegmina.
export function velvet(body,d,recipe,own){
  const m=model(d)
  m.add(0,body)
  const roll=dice(recipe.seed,817)
  const count=Math.floor(own.hairs*d.pick(4786,1641,426))
  const points=pointsOn(roll,body,count,{accept:p=>p[6]<=3})
  const position=[],normal=[]
  for(const [x,y,z,nx,ny,nz] of points){
    const len=roll.range(.018,.051),w=roll.range(.003,.007)
    const a=x-.003*nx,b=y-.003*ny,c=z-.003*nz
    position.push(a,b+w*nz,c-w*ny,a,b-w*nz,c+w*ny,x+len*(nx-.631),y+len*ny,z+len*nz)
    for(let i=0;i<3;i++)normal.push(nx,ny,nz)
  }
  m.add(10,buildGeometry({position:[position,3],normal:[normal,3]}))
  const shell=body.attributes.part.array
  const mesh=m.finish()
  mesh.attributes.part.array.set(shell)
  return mesh
}
