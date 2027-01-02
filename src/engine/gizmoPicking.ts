import * as T from 'three'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const rimPoints = Array.from({length:49},(_,i) => [Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)])

export function createGizmoPicker(canvas,getStage,handleTargets) {
  const raycaster = new T.Raycaster(), ndc = new T.Vector2()
  const cursor = new T.Vector2(), a = new T.Vector2(), b = new T.Vector2(), delta = new T.Vector2()
  const v = new T.Vector3(), rim = new T.Vector3()
  const intersections = []
  let rect
  function pointerToRay(e) {
    const camera = getStage?.()?.camera
    if (!camera || !canvas) return null
    rect = canvas.getBoundingClientRect()
    ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    raycaster.setFromCamera(ndc, camera)
    return raycaster.ray
  }

  function handleCursor(tag) {
    if (tag.startsWith('scale:')) return 'nwse-resize'
    if (tag === 'path:apex') return 'ns-resize'
    const shaft = handleTargets.find(mesh => mesh.userData.handleTag === tag && mesh.userData.span)
    if (!shaft) return tag.startsWith('rot:') ? 'grab' : 'move'
    // Match the projected direction after orbiting, including a rotated X axis.
    const camera = getStage().camera
    const a = v.copy(shaft.userData.span[0]).project(camera)
    const b = rim.copy(shaft.userData.span[1]).project(camera)
    const angle = Math.atan2(a.y-b.y,(b.x-a.x)*camera.aspect)
    return ['ew-resize','nwse-resize','ns-resize','nesw-resize'][(Math.round(angle*4/Math.PI)+4)%4]
  }
  // Prefer an actual intersection, then a short pixel tolerance around
  // narrow shafts so the hit area remains useful at every camera distance.
  function hitHandle(e,hovered) {
    const hit = raycaster.intersectObjects(handleTargets,false,intersections)[0]
    intersections.length = 0
    if (hit) return hit.object
    const camera = getStage().camera
    const toPixel = (vec,out) => {
      v.copy(vec).project(camera)
      return out.set((v.x+1)*rect.width/2+rect.left,(1-v.y)*rect.height/2+rect.top)
    }
    cursor.set(e.clientX,e.clientY)
    let best = e.pointerType === 'touch' ? 23 : 14, near
    const consider=(mesh,distance)=>{
      // Avoid flicker at intersections without stealing a direct hit.
      const score=distance-(hovered===mesh.userData.handleTag?2:0)
      if(score<best){best=score;near=mesh}
    }
    for (const mesh of handleTargets) {
      const span = mesh.userData.span
      if (mesh.userData.range) {
        // The torus can project to an almost straight line. Measure the
        // projected rim, never the filled ellipse or the back of the scene.
        for(let i=0;i<rimPoints.length;i++){
          const p=rimPoints[i]
          rim.set(p[0],p[1],0).applyMatrix4(mesh.matrixWorld).project(camera)
          b.set((rim.x+1)*rect.width/2+rect.left,(1-rim.y)*rect.height/2+rect.top)
          if(i&&rim.z<1){
            const dx=b.x-a.x,dy=b.y-a.y
            const u=clamp(((cursor.x-a.x)*dx+(cursor.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
            consider(mesh,Math.hypot(cursor.x-a.x-u*dx,cursor.y-a.y-u*dy))
          }
          a.copy(b)
        }
        continue
      }
      if (!span) {
        const dist=cursor.distanceTo(toPixel(mesh.position,b))
        consider(mesh,dist-(mesh.userData.handleTag==='angle:arc'?5:0))
        continue
      }
      toPixel(span[0],a)
      const d = toPixel(span[1],b).sub(a)
      const u = clamp(delta.copy(cursor).sub(a).dot(d)/(d.lengthSq() || 1),0,1)
      const dist = cursor.distanceTo(a.addScaledVector(d,u))
      consider(mesh,dist)
    }
    return near
  }
  return {raycaster,pointerToRay,hitHandle,handleCursor,get height() {return rect.height}}
}
