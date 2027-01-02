import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {
  blockMeta,clamp,createTracker,lerp,makeBlockMaterial,paletteUniforms,
  smoothstep,timeState
} from '../shared.js'
import {SOFT} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {release} from '../spells/places.js'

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

// The low sun stands behind the flower, so petals and leaves glow through.
const litVertex=`
  varying vec2 vUv;varying vec3 vNormalV,vEyeV,vPlaceL;
  void main(){
    vUv=uv;vPlaceL=position;vNormalV=normalMatrix*normal;
    vec4 own=vec4(position,1.);
    #ifdef USE_INSTANCING
      own=instanceMatrix*own;
    #endif
    vec4 mv=modelViewMatrix*own;vEyeV=-mv.xyz;
    gl_Position=projectionMatrix*mv;
  }`
const litHead=`
  varying vec2 vUv;varying vec3 vNormalV,vEyeV,vPlaceL;
  // x: light on this side, y: light that comes through, z: turned edge.
  vec3 lightOn(vec3 n,vec3 e){
    if(dot(n,e)<0.)n=-n;
    vec3 low=normalize((viewMatrix*vec4(-.34,.52,-.78,0.)).xyz);
    return vec3(max(0.,dot(n,low)),pow(max(0.,dot(-n,low))*.55+.45*pow(max(0.,dot(-e,low)),3.),1.2),pow(1.-abs(dot(n,e)),3.));
  }
`
const stemShader={vertex:litVertex,fragment:`
  uniform float uEnv;
  ${litHead}
  void main(){
    vec3 n=normalize(vNormalV),e=normalize(vEyeV),l=lightOn(n,e);
    float middle=1.-smoothstep(0.,.09,abs(vUv.x-.5)),ribs=.5+.5*cos((abs(vUv.x-.5)*2.+vUv.y*.9)*46.);
    vec3 leaf=mix(vec3(.030,.085,.030),vec3(.10,.23,.055),.35+.4*vUv.y+.25*ribs*ribs);
    leaf=mix(leaf,vec3(.20,.34,.12),middle*.6);
    vec3 col=leaf*(.42+1.15*l.x+vec3(.10,.12,.20)*(.6+.4*n.y))+vec3(.36,.62,.08)*l.y*(.55+.35*ribs)+vec3(.75,.85,.70)*l.z*.16;
    gl_FragColor=vec4(col,sat(uEnv));
  }`}
const petalShader={vertex:litVertex,fragment:`
  uniform vec3 uShadow,uMid,uHigh;uniform float uEnv,uIntensity,uTime;
  ${litHead}
  void main(){
    vec3 n=normalize(vNormalV),e=normalize(vEyeV),l=lightOn(n,e);
    float along=vUv.y,across=(vUv.x-.5)*2.,fan=across*(1.15-.55*along);
    float vein=pow(.5+.5*cos(fan*21.),7.)*(1.-smoothstep(.55,1.,along)),fine=pow(.5+.5*cos(fan*64.+3.*sin(along*9.)),5.)*smoothstep(.15,.6,along)*(1.-smoothstep(.8,1.,along));
    float mottle=fbm(vec2(across*3.,along*5.)+dot(vPlaceL,vec3(7.)));
    vec3 col=mix(uShadow*.75,uMid*vec3(.92,.82,1.),smoothstep(.06,.62,along)+.22*(mottle-.5));
    col=mix(col,uHigh,.55*smoothstep(.72,1.02,along+.10*mottle));
    // Pale throat with dark guide lines that lead to the pollen.
    float throat=1.-smoothstep(.10,.34,along+.06*mottle);
    col=mix(col,vec3(.95,.90,.78),throat*.85);
    col=mix(col,uShadow*.55,max(vein*.62,fine*.24)*(.45+.55*smoothstep(.05,.3,along)));
    vec3 lit=col*(.44+1.05*l.x+vec3(.06,.08,.18))+mix(uMid,vec3(1.,.42,.90),.35)*l.y*(1.05-.55*vein)*(.55+.45*along)+uHigh*l.z*.28;
    // Dew that catches the sun.
    vec2 cell=vec2(across*3.6,along*7.),own=floor(cell);float drop=length(fract(cell)-.5-.28*(vec2(hash(own),hash(own+7.))-.5)),has=step(.80,hash(own+3.));
    lit+=has*(smoothstep(.17,.10,drop)*.10+smoothstep(.075,.02,length(fract(cell)-.44))*1.6*(.7+.3*sin(uTime*1.7+own.x*9.)));
    gl_FragColor=vec4(lit*(.62+.5*uIntensity),sat(uEnv));
  }`}
const stamenShader={vertex:litVertex,fragment:`
  uniform float uEnv;
  ${litHead}
  void main(){
    vec3 n=normalize(vNormalV),l=lightOn(n,normalize(vEyeV));
    float grain=noise(vUv*vec2(46.,30.));
    gl_FragColor=vec4(mix(vec3(.62,.34,.05),vec3(1.,.82,.28),grain)*(.55+.8*l.x+.5*l.y)+vec3(1.,.8,.4)*l.z*.4,sat(uEnv));
  }`}
const bodyShader={vertex:litVertex,fragment:`
  uniform float uEnv;
  ${litHead}
  void main(){
    vec3 l=lightOn(normalize(vNormalV),normalize(vEyeV));
    gl_FragColor=vec4(vec3(.42,.44,.58)*(.35+.9*l.x)+vec3(.95,.93,1.)*(l.z*.9+l.y*.5),sat(uEnv));
  }`}
const wingShader={vertex:litVertex,fragment:`
  uniform float uEnv,uIntensity,uTime;
  ${litHead}
  void main(){
    vec3 n=normalize(vNormalV),e=normalize(vEyeV),l=lightOn(n,e);
    vec2 p=vec2(abs(vPlaceL.x),vPlaceL.z);
    float r=length(vec2(p.x/.165,(p.y+.045)/.145*.82)),a=atan(p.y,p.x+.004);
    float ray=pow(sat(.5+.5*sin(a*15.+r*4.2)),15.),cross1=pow(sat(.5+.5*cos(r*17.+sin(a*8.))),13.)*.6,web=sat((ray+cross1)*smoothstep(.02,.4,r));
    // Colour of a thin film turns with the view, like on a real scale.
    float film=abs(dot(n,e))*1.4+r*.75+.05*sin(uTime*2.);
    vec3 sheen=.5+.5*cos(6.2832*(film+vec3(0.,.31,.64)));
    float margin=smoothstep(.72,1.02,r),spot=smoothstep(.10,.05,length(vec2(fract(a*2.3)-.5,(r-.86)*2.6)));
    vec3 col=mix(vec3(.80,.86,1.),sheen,.34)*(.62+.65*l.x)+vec3(1.,.90,.78)*l.y*.95;
    col=mix(col,vec3(.36,.30,.62),margin*.42)+vec3(1.)*web*.38+vec3(1.,.92,.80)*spot*.55;
    gl_FragColor=vec4(col*(.62+.42*uIntensity),sat(.70+.26*web+.22*margin+.3*l.z)*sat(uEnv));
  }`}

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
    const bladeGeo=new T.PlaneGeometry(0.037,0.135,8,14).translate(0,0.0675,0)
    const bPos=bladeGeo.attributes.position
    for(let i=0;i<bPos.count;i++){
      const y=bPos.getY(i),u=clamp(y/0.135,0,1)
      bPos.setX(i,bPos.getX(i)*Math.sin(Math.PI*u))
      bPos.setZ(i,0.059*u*u+Math.abs(bPos.getX(i))*0.47)
    }
    bladeGeo.computeVertexNormals()
    for(let b=0;b<8;b++){
      const ang=(b/8)*TAU+0.3+.22*Math.sin(b*5.1)
      const bm=tracker.mesh('flower-grass-'+b,bladeGeo,stemMat,3,flowerGroup)
      bm.position.set(0,0.005,0)
      bm.rotation.set(0.42+(b%3)*0.30,ang,0,'YXZ')
      bm.scale.setScalar(0.66+(b%3)*0.20)
    }

    const petalGeo=new T.PlaneGeometry(0.048,0.078,18,24)
    const pPos=petalGeo.attributes.position
    for(let i=0;i<pPos.count;i++){
      const px=pPos.getX(i),py=pPos.getY(i)+0.039
      const u=clamp(py/0.078,0,1)
      const widthPinch=Math.sin(Math.pow(u,1.14)*Math.PI)**0.65
      const ruffle=.0030*Math.sin(px*330+1.3)*smoothstep(.45,1,u)*smoothstep(.003,.02,Math.abs(px))+.0022*Math.sin(px*190+u*9)*u*u
      const cupZ=0.012*Math.sin(u*Math.PI)-(px*px)*3.2+ruffle-.010*u*u*u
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
    // A smaller, darker ring inside and the threads that carry the pollen.
    for(let p=0;p<5;p++){
      const pm=tracker.mesh('inner-petal-'+p,petalGeo,petalMat,4,crown)
      pm.rotation.set(-.66+.07*Math.sin(p*5.3),((p+.5)/5)*TAU+.25,0,'YXZ')
      pm.scale.set(.52,.50,.8)
    }
    const threads=[]
    for(let i=0;i<13;i++){
      const a=i*2.399,r=.010+.007*Math.sqrt(i/13),h=.017+.006*Math.sin(i*4.7)
      threads.push([Math.cos(a)*r,h,Math.sin(a)*r])
    }
    const threadGeo=new T.InstancedMesh(new T.SphereGeometry(.0021,8,6),stamenMat,threads.length*4),seat=new T.Matrix4()
    threads.forEach(([x,y,z],i)=>{for(let k=0;k<4;k++){const u=(k+1)/4,q=k===3?1:.42;threadGeo.setMatrixAt(i*4+k,seat.makeScale(q,k===3?1.3:2.2,q).setPosition(x*u,.003+y*u,z*u))}})
    threadGeo.name='flower-threads';threadGeo.renderOrder=5
    tracker.trackGeo(threadGeo.geometry)
    crown.add(threadGeo)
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
      blending:T.NormalBlending,
      ...wingShader
    })

    for(const side of [1,-1]){
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(side*.002,.002,.036),new T.Vector3(side*.012,.022,.052),new T.Vector3(side*.026,.020,.074))
      tracker.mesh('butterfly-feeler',new T.TubeGeometry(curve,10,.0007,4,false),bodyMat,6,bfRoot)
    }

    const wingPivotL=new T.Group();wingPivotL.name='butterfly-wing-L';bfRoot.add(wingPivotL)
    const wingPivotR=new T.Group();wingPivotR.name='butterfly-wing-R';bfRoot.add(wingPivotR)
    for(const [pivot,side,sign] of [[wingPivotL,'L',1],[wingPivotR,'R',-1]]){
      const {contour,surface}=butterflyWing(T,sign)
      tracker.mesh('wing-contour',contour,bodyMat,7,pivot)
      tracker.mesh('wing-mesh-'+side,surface,wingMat,7,pivot)
    }

    // Where it lands it shakes out pollen, and motes keep rising in the sun.
    const landing={value:new T.Vector3(0,.23,.02)},dust=formAccent(ctx,ctx.group,{spots:'uniform vec3 landing;vec3 spot(float k,float t){return k<.5?landing:vec3(0.,.02,0.);}\n',style:SOFT,colors:{landing},palette:['#7a4a10','#ffc85a','#fff4cc']})
    dust.sparks([{mode:'burst',spot:0,at:landAt,count:46,span:2.2},{mode:'rise',spot:1,at:.02,count:40,span:ctx.duration*.8},{mode:'rise',spot:1,at:landAt*.8,count:40,span:ctx.duration*.4}],
      {throwOf:[.16*fScale,.9,1.2,.1],airOf:[.42*fScale,.34*fScale,.6,.06],grain:[.0010,.0026],stretch:1})

    // Both siblings share the effect frame. Keep the abdomen tangent to the
    // stamen even with separate flower and insect scales, or a backwards seek.
    const perch=new T.Vector3(),normal=new T.Vector3()
    const resting=new T.Quaternion(),heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.33)
    const p0=[-spread*.48,tip.y*fScale+appH*.38,.08]
    const p1=[-spread*.29,tip.y*fScale+appH*.074,-.07]
    const p2=[0,0,0],p3=[0,0,0]
    const curPt=[0,0,0],nextPt=[0,0,0]

    return {
      update(t,extra:BlockFrame={}){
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
        landing.value.copy(perch)
        dust.tick(Math.min(t,ctx.duration*.9999))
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
      dispose:release(ctx,dust)
    }
  }
})
