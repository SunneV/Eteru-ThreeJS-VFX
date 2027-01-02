import * as T from 'three'

const half=Math.PI*.5
export const angles={
  model:[.69,.41],orbit:[.69,.41],front:[half,0],side:[0,0],back:[-half,0],top:[0,half],bottom:[0,-half],flight:[-.82,.29]
}

export function fitLens(camera,points,aspect,yaw,pitch,zoom,flight=false){
  const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.sin(pitch),u=Math.cos(pitch)
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(let i=0;i<points.length;i+=3){
    const x=points[i],y=points[i+1],z=points[i+2]
    const right=c*x-s*z,up=u*y-v*(s*x+c*z)
    x0=Math.min(x0,right)
    x1=Math.max(x1,right)
    y0=Math.min(y0,up)
    y1=Math.max(y1,up)
  }
  const span=Math.max((x1-x0)/aspect,y1-y0,.01)
  const h=span*(flight?.89:.604)/zoom
  const dx=(x0+x1)/2-(flight?.19*h:0),dy=(y0+y1)/2
  camera.left=dx-h*aspect
  camera.right=dx+h*aspect
  camera.top=dy+h
  camera.bottom=dy-h
  camera.position.set(s*u,v,c*u).multiplyScalar(44)
  camera.up.set(-s*v,u,-c*v)
  camera.lookAt(0,0,0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export function camera(){
  return new T.OrthographicCamera(-1,1,1,-1,.1,95)
}
