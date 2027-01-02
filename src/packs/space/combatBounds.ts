import * as T from 'three'

// The geometry is a unit strip. The vertex shader places it in the scene.
// Test the actual footprint without moving the bounds used for depth sorting.
// Leave one millisecond of slack around the shader's float time cutoffs.
const slack=.001
function check(mesh,intersects){
  mesh.frustumCulled=true
  mesh.intersectsFrustum=intersects
}

export function impactBounds(effect,flash,sparks,waves){
  const u=effect.uniforms,sphere=new T.Sphere()
  const count=u.count.value,delay=u.delay.value
  function layer(mesh,reach,life){
    check(mesh,frustum=>{
      for(let i=0;i<count;i++){
        const age=u.since.value-i*delay
        if(age< -slack||age>life+slack)continue
        const point=count>1?u.shockSites.value[i]:u.epicentre.value
        sphere.set(point,reach*u.shockSize.value).applyMatrix4(mesh.matrixWorld)
        if(frustum.intersectsSphere(sphere))return true
      }
      return false
    })
  }
  // Cover the corners of the billboard, the longest fragments and both
  // pressure rings including the delayed rear wave.
  layer(flash,3.8,1.08)
  layer(sparks,2.2,1.53)
  layer(waves,2.4,.97)
}

// Before impact this encloses both armour layers and the surface currents.
// Reserve additional room for the facets' spin and maximum outward impulse.
export function fieldBounds(effect,horizon){
  const u=effect.uniforms,sphere=new T.Sphere()
  for(const mesh of effect.group.children){
    check(mesh,frustum=>{
      const t=u.ruptured.value*Math.max(0,u.age.value)
      if(mesh===horizon&&t>.35+slack)return false
      const r=u.radii.value
      const shards=t>.024?2+5.8*t*u.shed.value:0
      const extent=1.17+.19*u.amplitude.value+shards
      sphere.set(u.centre.value,Math.max(r.x,r.y,r.z)*extent).applyMatrix4(mesh.matrixWorld)
      return frustum.intersectsSphere(sphere)
    })
  }
}

// A fixed launch solution follows a straight chord plus a bounded lateral
// offset. Enclose the recent part of the chord for wakes, the instantaneous
// position for solid heads and a separate flash at the moving gun.
export function flightBounds(effect,{flames,trail,exhaust,bore,rocket,profile}){
  const {uniforms:u,options:{path}}=effect
  if(!path)return
  const sphere=new T.Sphere(),position=new T.Vector3()
  const count=u.count.value,delay=u.delay.value,scale=u.unitSize.value
  const through=u.pierce.value*u.breach.value
  const advance=x=>rocket?.58*x+.42*x*x*x:x
  for(const mesh of effect.group.children){
    // Accelerator rings sit along the entire rail.
    if(mesh===bore)continue
    const history=mesh===trail?1.18:mesh===exhaust?.96:profile==='crescent'?.45:0
    const radius=scale*(history?6.8:5.4)
    check(mesh,frustum=>{
      const travel=u.travel.value
      for(let i=0;i<count;i++){
        const t=u.age.value-i*delay
        if(mesh===flames){
          if(t+travel< -.54-slack)continue
          if(t+travel<.24+slack){
            sphere.set(u.launch.value,2*scale).applyMatrix4(mesh.matrixWorld)
            if(frustum.intersectsSphere(sphere))return true
          }
          if(t+travel< -.09-slack||t>through+.13+slack)continue
        }
        if(mesh===exhaust&&t>.96+slack)continue
        if(mesh===trail&&(rocket&&t>through+.31+slack||profile==='pulse'&&t>through+.4+slack))continue
        // At contact the tip blends onto the live shield and then the hull.
        // Leave this short, three-point handoff entirely to the shader.
        if(t>=-slack)return true
        const start=path.releases[i],end=path.intercepts[i]
        const a=advance(Math.max(0,1+(t-history)/travel)),b=advance(Math.max(0,1+t/travel))
        position.lerpVectors(start,end,(a+b)*.5)
        sphere.set(position,radius+start.distanceTo(end)*(b-a)*.5).applyMatrix4(mesh.matrixWorld)
        if(frustum.intersectsSphere(sphere))return true
      }
      return false
    })
  }
}
