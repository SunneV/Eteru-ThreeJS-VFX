import {defineBlock} from '../../core/blocks.js'
import {
  blockMeta,clamp,createTracker,lerp,makeBlockMaterial,paletteUniforms,
  smoothstep,timeState
} from '../shared.js'

const TAU=Math.PI*2

function cubicBezierPt(p0,p1,p2,p3,u,out){
  const inv=1-u
  const b0=inv*inv*inv,b1=3*inv*inv*u,b2=3*inv*u*u,b3=u*u*u
  out[0]=p0[0]*b0+p1[0]*b1+p2[0]*b2+p3[0]*b3
  out[1]=p0[1]*b0+p1[1]*b1+p2[1]*b2+p3[1]*b3
  out[2]=p0[2]*b0+p1[2]*b1+p2[2]*b2+p3[2]*b3
  return out
}

// 40. blk-butterfly-flower
// Triangulate each winding as authored. Mirroring the final surface can
// change the diagonal chosen for the membrane and the tube's tangent frame.
function butterflyWing(T,sign){
  const shape=new T.Shape()
  shape.moveTo(0,0.022)
  shape.bezierCurveTo(sign*0.085,0.095,sign*0.175,0.068,sign*0.16,0.002)
  shape.bezierCurveTo(sign*0.145,-0.028,sign*0.115,-0.042,sign*0.125,-0.072)
  shape.bezierCurveTo(sign*0.105,-0.12,sign*0.038,-0.10,0,-0.042)
  shape.closePath()
  const edge=shape.getPoints(10).map(p=>new T.Vector3(p.x,0,-p.y))
  const contour=new T.TubeGeometry(new T.CatmullRomCurve3(edge),38,0.0016,4,false)
  const surface=new T.ShapeGeometry(shape,12).rotateX(-Math.PI*0.5)
  return {contour,surface}
}

const stemShader={
  vertex:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment:`
    uniform float uEnv;
    varying vec2 vUv;
    void main(){
      float fold = pow(sat(1.-abs(vUv.x*2.-1.)),6.);
      vec3 col = mix(vec3(0.025,0.065,0.027),vec3(0.18,0.29,0.11),vUv.x*0.52+fold*0.42+vUv.y*0.2);
      gl_FragColor = vec4(col, sat(uEnv));
    }
  `
}

const petalShader={
  vertex:`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uEnv, uIntensity;
    varying vec2 vUv;
    void main(){
      float tip = sat(vUv.y);
      float vein = pow(0.5 + 0.5 * cos((vUv.x - 0.5) * 32.0), 4.0) * 0.14;
      vec3 deepViolet = vec3(0.048, 0.012, 0.15);
      vec3 softViolet = vec3(0.30, 0.16, 0.67);
      vec3 rimLilac = vec3(0.62, 0.45, 0.89);
      vec3 col = mix(deepViolet, softViolet, sat(tip * 0.75 + vein));
      col = mix(col, rimLilac, pow(tip, 3.6) * 0.32);
      gl_FragColor = vec4(col * clamp(uIntensity, 0.55, 0.96), sat(uEnv));
    }
  `
}

const stamenShader={
  vertex:`void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment:`uniform float uEnv; void main(){ gl_FragColor = vec4(0.92, 0.78, 0.34, sat(uEnv)); }`
}

const bodyShader={
  vertex:`void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment:`uniform float uEnv; void main(){ gl_FragColor = vec4(0.77, 0.83, 0.95, sat(uEnv * 0.7)); }`
}

const wingShader={
  vertex:`
    varying vec2 vLocal;
    void main(){
      vLocal = position.xz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragment:`
    uniform float uEnv, uIntensity;
    varying vec2 vLocal;
    void main(){
      float rx = abs(vLocal.x) / 0.165;
      float ry = (vLocal.y + 0.045) / 0.145;
      float r = length(vec2(rx, ry * 0.82));
      float ang = atan(vLocal.y, abs(vLocal.x) + 0.004);
      float radialVein = pow(sat(0.5 + 0.5 * sin(ang * 16.0 + r * 4.2)), 17.0);
      float crossVein = pow(sat(0.5 + 0.5 * cos(r * 18.0 + sin(ang*8.))), 15.0) * 0.68;
      float filigree = sat((radialVein + crossVein) * smoothstep(0.02, 0.45, r));
      vec3 col = vec3(0.71, 0.76, 0.96) * uIntensity;
      float alpha = sat((0.14 + filigree * 0.64) * uEnv);
      if(alpha < 0.015) discard;
      gl_FragColor = vec4(col, alpha);
    }
  `
}

// One surviving wildflower and a butterfly touching down on its swaying crown.
defineBlock({
  ...blockMeta('blk-butterfly-flower'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const fScale=params.flowerScale??1.0
    const bScale=params.butterflyScale??1.0
    const appH=params.approachHeight??0.85
    const spread=params.approachSpread??1.15
    const landAt=params.landAt??0.48
    const flapHz=params.flapHz??8.5

    const uniforms={
      ...paletteUniforms(ctx)
    }
    uniforms.uIntensity.value=params.intensity??0.95

    const flowerGroup=new T.Group()
    flowerGroup.name='violet-wildflower'
    flowerGroup.scale.setScalar(fScale)
    tracker.add(flowerGroup)

    const stemMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      ...stemShader
    })

    // Basal grass/leaf blades
    const bladeGeo=new T.PlaneGeometry(0.037,0.135,4,8).translate(0,0.0675,0)
    const bPos=bladeGeo.attributes.position
    for(let i=0;i<bPos.count;i++){
      const y=bPos.getY(i),u=clamp(y/0.135,0,1)
      bPos.setX(i,bPos.getX(i)*Math.sin(Math.PI*u))
      bPos.setZ(i,0.059*u*u+Math.abs(bPos.getX(i))*0.47)
    }
    bladeGeo.computeVertexNormals()
    for(let b=0;b<6;b++){
      const ang=(b/6)*TAU+0.3
      const bm=tracker.mesh('flower-grass-'+b,bladeGeo,stemMat,3,flowerGroup)
      bm.position.set(0,0.005,0)
      bm.rotation.set(0.6+(b%3)*0.22,ang,0,'YXZ')
      bm.scale.setScalar(0.73+(b%3)*0.13)
    }

    const petalGeo=new T.PlaneGeometry(0.048,0.078,5,7)
    const pPos=petalGeo.attributes.position
    for(let i=0;i<pPos.count;i++){
      const px=pPos.getX(i),py=pPos.getY(i)+0.039
      const u=clamp(py/0.078,0,1)
      const widthPinch=Math.sin(Math.pow(u,1.14)*Math.PI)**0.65
      const cupZ=0.012*Math.sin(u*Math.PI)-(px*px)*3.2
      pPos.setXYZ(i,px*widthPinch*1.28,py,cupZ)
    }
    petalGeo.computeVertexNormals()

    const petalMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      ...petalShader
    })

    const pollenRadius=.009,bodyRadius=.004
    const stamenGeo=new T.SphereGeometry(pollenRadius,14,10)
    const stamenMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      ...stamenShader
    })

    const tip=new T.Vector3(-0.027,0.224,0.021)
    const stem=new T.CubicBezierCurve3(new T.Vector3(),new T.Vector3(0.015,0.093,0.006),
      new T.Vector3(0.022,0.269,-0.005),tip)
    tracker.mesh('flower-stem',new T.TubeGeometry(stem,22,0.0037,8,false),stemMat,3,flowerGroup)
    const crown=new T.Group()
    crown.position.copy(tip)
    crown.rotation.set(0.88,-0.62,0.44)
    flowerGroup.add(crown)
    for(let p=0;p<5;p++){
      const pm=tracker.mesh('petal-'+p,petalGeo,petalMat,4,crown)
      pm.rotation.set(-1.06+0.09*Math.sin(p*7.2),(p/5)*TAU+0.25,0,'YXZ')
    }
    const pollen=tracker.mesh('stamen',stamenGeo,stamenMat,5,crown)
    pollen.position.set(0,.006,0)

    const bfRoot=new T.Group()
    bfRoot.name='white-butterfly'
    bfRoot.scale.setScalar(bScale*0.58)
    tracker.add(bfRoot)

    const bodyGeo=new T.CapsuleGeometry(bodyRadius,0.068,4,8).rotateX(Math.PI*0.5)
    const bodyMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      ...bodyShader
    })
    tracker.mesh('butterfly-body',bodyGeo,bodyMat,6,bfRoot)

    const wingMat=makeBlockMaterial(ctx,{
      uniforms,
      ...wingShader
    })

    const wingPivotL=new T.Group();wingPivotL.name='butterfly-wing-L';bfRoot.add(wingPivotL)
    const wingPivotR=new T.Group();wingPivotR.name='butterfly-wing-R';bfRoot.add(wingPivotR)
    for(const [pivot,side,sign] of [[wingPivotL,'L',1],[wingPivotR,'R',-1]]){
      const {contour,surface}=butterflyWing(T,sign)
      tracker.mesh('wing-contour',contour,bodyMat,7,pivot)
      tracker.mesh('wing-mesh-'+side,surface,wingMat,7,pivot)
    }

    // Both siblings share the effect frame. Keep the abdomen tangent to the
    // stamen even with separate flower and insect scales, or a backwards seek.
    const perch=new T.Vector3(),normal=new T.Vector3()
    const resting=new T.Quaternion(),heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.33)
    const p0=[-spread*.48,tip.y*fScale+appH*.38,.08]
    const p1=[-spread*.29,tip.y*fScale+appH*.074,-.07]
    const p2=[0,0,0],p3=[0,0,0]
    const curPt=[0,0,0],nextPt=[0,0,0]

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p
        uniforms.uEnv.value=extra.actor?smoothstep(0,.06,st.p):st.env
        const age=Math.max(0,st.p-landAt)*st.dur
        flowerGroup.rotation.z=Math.sin(st.t*1.6)*.028+.028*Math.sin(age*12)*Math.exp(-5*age)
        flowerGroup.rotation.x=Math.cos(st.t*1.3)*0.02
        resting.multiplyQuaternions(flowerGroup.quaternion,crown.quaternion)
        normal.set(0,1,0).applyQuaternion(resting)
        perch.copy(pollen.position).applyQuaternion(crown.quaternion).add(tip)
          .multiplyScalar(fScale).applyQuaternion(flowerGroup.quaternion)
          .addScaledVector(normal,pollenRadius*fScale+bodyRadius*bfRoot.scale.y)
        perch.toArray(p3)
        p2[0]=p3[0]-spread*.09
        p2[1]=p3[1]+appH*.17
        p2[2]=p3[2]+spread*.095
        const flyU=smoothstep(0.06,landAt,st.p)
        cubicBezierPt(p0,p1,p2,p3,flyU,curPt)
        const settled=smoothstep(landAt*.72,landAt,st.p)
        const hoverBob=Math.sin(st.t*flapHz*1.4)*0.014*(1-settled)
        bfRoot.position.set(curPt[0],curPt[1]+hoverBob,curPt[2])
        cubicBezierPt(p0,p1,p2,p3,Math.min(1,flyU+.025),nextPt)
        bfRoot.rotation.set(.22,Math.atan2(nextPt[0]-curPt[0],nextPt[2]-curPt[2]),Math.sin(st.p*10)*.15)
        bfRoot.quaternion.slerp(resting.multiply(heading),settled)

        const flightFlap=0.15+Math.sin(st.t*TAU*flapHz)*0.92
        const foldedAngle=.96+.32*smoothstep(0,.6,age)+.055*Math.sin(age*5.5)*Math.exp(-age*.68)
        const wingAngle=lerp(flightFlap,foldedAngle,settled)
        wingPivotL.rotation.z=wingAngle
        wingPivotR.rotation.z=-wingAngle
      },
      dispose:()=>tracker.dispose()
    }
  }
})
