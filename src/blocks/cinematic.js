import {defineBlock} from '../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,blockMeta,clamp,
  createTracker,lerp,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

const TAU=Math.PI*2

function cubicBezierPt(p0,p1,p2,p3,u,out){
  const inv=1-u
  const b0=inv*inv*inv,b1=3*inv*inv*u,b2=3*inv*u*u,b3=u*u*u
  out[0]=p0[0]*b0+p1[0]*b1+p2[0]*b2+p3[0]*b3
  out[1]=p0[1]*b0+p1[1]*b1+p2[1]*b2+p3[1]*b3
  out[2]=p0[2]*b0+p1[2]*b1+p2[2]*b2+p3[2]*b3
  return out
}

// 39. blk-cloud-parting-blast. A shared, tileable density field is sampled
// along the sight line, at the advancing pressure front and in the cloud deck.
function densityVolume(ctx){
  const T=ctx.T,n=48,bytes=new Uint8Array(n*n*n)
  const random=ctx.jumpRng(71)
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(random()*256)
  const volume=new T.Data3DTexture(bytes,n,n,n)
  volume.format=T.RedFormat
  volume.minFilter=volume.magFilter=T.LinearFilter
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping
  volume.unpackAlignment=1
  volume.needsUpdate=true
  return volume
}

const blastField=`
  uniform highp sampler3D uVolume;
  uniform float uTime,uEnv,uIntensity,uAir,uRadius,uLift,uHeat,uWake,uOpen;
  uniform float uCloudY,uCloudR,uWave,uSteam,uMist,uCore;
  uniform vec3 uShadow,uMid,uHigh;
  float field(vec3 p){return texture(uVolume,p*(1./48.)).r;}
  float vapour(vec3 p){
    return .55*field(p)+.275*field(2.17*p.yzx+7.13)
      +.125*field(4.41*p.zxy-2.6)+.05*field(p*9.3);
  }
  float bell(float v){return exp(-v*v);}
`

// Two appearances of the same pressure front. Its sampling coordinates are
// object-space directions, so there is no half-sphere seam or polar pinch.
const furnaceVertex=blastField+`
  varying vec3 vSurface,vSight;
  void main(){
    vec3 n=position;
    vec3 d=n*3.9-vec3(.11,uTime*1.35,.2);
    float swell=vapour(d)-.5;
    float eddies=field(n*13.+swell*2.7-uTime*.66)-.5;
    float reach=1.+(.27*swell+.083*eddies)*(.62+.38*uAir);
    vec3 p=n*uRadius*reach;
    p.y=p.y*(.92+.08*uAir)+uLift;
    // Keep an unbroken rising column under the cap, even from a low camera.
    float stem=smoothstep(.12,.98,-n.y)*uAir;
    p.xz*=1.-.52*stem;
    p.y=mix(p.y,-.35,stem);
    vSurface=n*reach;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vSight=vec3(dot(-mv.xyz,modelViewMatrix[0].xyz),dot(-mv.xyz,modelViewMatrix[1].xyz),dot(-mv.xyz,modelViewMatrix[2].xyz));
    gl_Position=projectionMatrix*mv;
  }
`
function furnaceFragment(samples){
  return blastField+`
    varying vec3 vSurface,vSight;
    void main(){
      vec3 n=normalize(vSurface),eye=normalize(vSight);
      float mu=sat(dot(n,eye));
      float limb=1.-mu;
      vec3 flow=vec3(.17,-2.14,.28)*uTime;
      vec3 p=vSurface*vec3(4.4,6.1,4.4)+flow;
      float plume=vapour(p*.69);
      float curl=field(p*1.23+plume*2.8);
      vec3 shear=vec3(curl-plume,plume-.5,.49-curl);
      p+=shear*2.1;
      float grain=vapour(p*2.45-flow*1.2);
      float fissure=1.-smoothstep(.0,.075,abs(grain-.54));
      // Integrate an incandescent core behind several moving folds of soot.
      float transmittance=1.,light=0.;
      for(int i=0;i<${samples};i++){
        float depth=(float(i)+.5)/${samples}.;
        vec3 q=p-depth*eye*(.75+2.6*mu)+depth*shear;
        float density=.62*field(q)+.26*field(q*2.34)+.12*field(q*5.31);
        float extinction=smoothstep(.35,.68,density+limb*.09)*${(2.35/samples).toFixed(4)};
        light+=transmittance*extinction*sat(.28+depth*.46+grain*.34);
        transmittance*=1.-extinction;
      }
      float source=light+transmittance;
      float roll=vapour(p*1.47+grain*1.7);
      float charred=smoothstep(.51,.76,roll*.53+curl*.24+grain*.23+.19*limb);
      float arc=bell((mu-.69+(plume-.5)*.49+(grain-.5)*.23)*8.);
      float intensity=.16+source*.68+mu*.17+(grain-.5)*.66+(plume-.5)*.49;
      intensity+=.1*fissure+.095*arc+.11*uHeat-.54*charred;
      intensity-=.036+.08*uAir+.17*limb-.066*mu;
      intensity-=uAir*smoothstep(.24,.91,-n.y)*(.21+.48*uWake);
      intensity+=.17*(1.-uAir)*(1.-smoothstep(.0,.34,n.y));
      vec3 soot=vec3(.055,.007,.004)+.19*uShadow;
      vec3 flame=mix(soot,vec3(.71,.055,.005),smoothstep(.13,.41,intensity));
      flame=mix(flame,mix(vec3(1.11,.29,.034),uMid,.21),smoothstep(.39,.64,intensity));
      flame=mix(flame,vec3(1.38,.83,.37),smoothstep(.55,.82,intensity));
      flame=mix(flame,vec3(1.96,1.6,1.26),smoothstep(.76,1.02,intensity));
      flame+=uHigh*.41*fissure*smoothstep(.52,.81,intensity);
      // Fine, intermittent discharges live only in the cooler outer rind.
      float charge=floor(uTime*12.)*.19;
      float strand=abs(field(p*.91+charge)+.18*grain-.603);
      float discharge=bell(strand*104.)*smoothstep(.22,.63,charred)*uAir;
      flame+=vec3(.39,.21,1.4)*discharge;
      float alpha=uEnv*uCore*(1.-smoothstep(.89,1.,limb)*.38);
      if(alpha<.012)discard;
      gl_FragColor=vec4(flame*clamp(uIntensity,.41,1.65),alpha);
    }
  `
}

const canopyVertex=blastField+`
  varying vec2 vXZ;
  varying float vLift;
  void main(){
    vec2 xz=position.xz*uCloudR;
    float r=length(xz),k=length(position.xz);
    float rim=bell((r-uOpen-1.6)*.17);
    float n=vapour(vec3(xz*.084,uTime*.17));
    float billow=field(vec3(xz*.25,n*2.+uTime*.23));
    vLift=.64*n+.36*billow;
    float y=uCloudY-3.1*k*k+5.4*(vLift-.51)+rim*(1.9+3.1*n);
    vXZ=xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(xz.x,y,xz.y,1.);
  }
`
const canopyFragment=blastField+`
  varying vec2 vXZ;
  varying float vLift;
  void main(){
    float r=length(vXZ);
    if(r>uCloudR)discard;
    vec2 direction=vXZ/max(.01,r);
    vec2 pushed=direction*(r-uOpen*.46);
    float ridge=bell((r-uOpen-2.)*.096);
    pushed+=vec2(-direction.y,direction.x)*ridge*(3.2+uTime*.54);
    vec3 coord=vec3(pushed*.105,uTime*.142);
    float bank=vapour(coord);
    vec3 rolling=vec3(pushed*.29,bank*2.91-uTime*.46);
    float lobe=vapour(rolling+bank*1.91);
    float fine=vapour(rolling*3.74+lobe*2.8);
    float texture0=.42*bank+.35*lobe+.23*fine;
    float cut=r-uOpen+(bank-.5)*11.+(lobe-.5)*6.8+(fine-.5)*3.1;
    float hole=mix(1.,smoothstep(-1.3,1.1,cut),smoothstep(.0,3.5,uOpen));
    float edge=1.-smoothstep(.74,1.,r/uCloudR);
    float alpha=uEnv*uMist*edge*hole;
    if(alpha<.015)discard;
    float shadow=field(rolling+vec3(direction*.59,.31)+bank*1.91);
    float shade=sat(.49+2.5*(texture0-.5)+.78*(vLift-.51)+.43*(lobe-shadow));
    vec3 sky=mix(vec3(.019,.011,.036)+.19*uShadow,vec3(.245,.19,.28),shade);
    vec3 soot=mix(vec3(.054,.012,.013),vec3(.43,.11,.041),shade);
    vec3 radiance=mix(vec3(.85,.16,.032),vec3(1.4,.74,.34),shade);
    float fire=bell(r/(uRadius+6.3))*(1.-smoothstep(.46,.69,uWake));
    float cliff=bell((cut-2.5)*.16)*smoothstep(.15,.55,uWake);
    float lining=exp(-abs(cut-.31)*.72)*smoothstep(.31,.77,texture0);
    float flame=bell((r-uWave)*.195)*uSteam;
    float rim=sat(fire+cliff*.87+flame*.65);
    vec3 col=mix(sky,soot,sat(rim*1.48+flame*.24));
    col+=radiance*(fire*(.07+.74*shade)+cliff*(.08+.61*shade)+flame*shade*.76);
    col+=uHigh*(1.07*lining+.23*bell((cut-4.)*.52)*fine)*smoothstep(.34,.61,uWake);
    col+=vec3(.16,.066,.028)*exp(-r*.027)*smoothstep(.46,.79,uWake);
    gl_FragColor=vec4(col,alpha*(.84+.16*shade));
  }
`

const waveVertex=blastField+`
  varying vec2 vRadial;
  varying float vBand;
  void main(){
    float band=(length(position.xz)-1.)*3.;
    vec2 axis=normalize(position.xz);
    float curl=field(vec3(axis*7.,uTime*.79))-.5;
    float fold=field(vec3(axis*19.,band-uTime*.66))-.5;
    float radius=uWave*(1.+.06*curl+.028*fold)+band*min(8.,uWave*.39);
    vBand=band;
    vRadial=axis*radius;
    float crest=bell((band+.11)*2.)*(.92+1.17*curl+.72*fold);
    float height=mix(.14+.97*crest,uCloudY+1.24+2.55*crest+fold*1.2,uAir);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(vRadial.x,height,vRadial.y,1.);
  }
`
const waveFragment=blastField+`
  varying vec2 vRadial;
  varying float vBand;
  void main(){
    vec3 sheet=vec3(vRadial*.48,vBand*2.7-uTime*1.8);
    float eddy=vapour(sheet);
    float lace=vapour(sheet*2.9+eddy*2.);
    float fold=vBand+(eddy-.5)*.51+(lace-.5)*.26;
    float pressure=bell(fold*8.)+.42*bell((fold+.27)*12.);
    float vapor=bell(fold*2.15)*smoothstep(.21,.76,.58*eddy+.42*lace);
    float alpha=uEnv*uSteam*(.86*vapor+.54*pressure*lace)*(1.-smoothstep(.68,.98,abs(vBand)));
    if(alpha<.012)discard;
    vec3 hot=mix(vec3(.44,.07,.015),vec3(1.48,.61,.23),lace);
    vec3 steam=mix(hot,vec3(1.32,.93,.58),sat(pressure*.65+vapor*.68));
    steam=mix(steam,vec3(.23,.084,.043),smoothstep(.13,.41,fold)*.84);
    gl_FragColor=vec4(steam*clamp(uIntensity,.52,1.43),alpha);
  }
`

// One indexed batch for vortices on the silhouette and ejected embers.
// Evaluate the age of each element from the absolute clock, including on seeks.
function ejecta(ctx,tracker,uniforms){
  const T=ctx.T,n=Math.max(51,Math.round(270*ctx.lodFactor))
  const random=ctx.jumpRng(361)
  const data=new Float32Array(16*n),uv=new Float32Array(8*n)
  const vertices=new Float32Array(12*n),indices=new Uint16Array(6*n)
  for(let i=0;i<n;i++){
    const seed=[i*.61803399%1,random(),random(),i%3===0?-random():random()]
    for(let j=0;j<4;j++)data.set(seed,16*i+4*j)
    uv.set([0,0,1,0,1,1,0,1],8*i)
    const a=4*i
    indices.set([a,a+1,a+2,a,a+2,a+3],6*i)
  }
  const geo=ctx.geo.buildGeometry({position:[vertices,3],uv:[uv,2],aSeed:[data,4]},indices)
  const mat=makeBlockMaterial(ctx,{
    uniforms,blending:T.NormalBlending,
    vertex:blastField+BILLBOARD_VERT_PREFIX+`
      attribute vec4 aSeed;
      varying vec2 vPosition;
      varying vec4 vState;
      void main(){
        float smoke=step(aSeed.w,0.);
        float age=fract(uTime*(.59+.47*aSeed.z)+abs(aSeed.w));
        float a=6.283185*aSeed.x+.086*age;
        float slope=mix(.03,1.42,aSeed.y*aSeed.y);
        vec3 axis=vec3(cos(a)*cos(slope),sin(slope),sin(a)*cos(slope));
        float size=uRadius*(.91+age*(.49+.41*aSeed.z));
        size=mix(size,uRadius*(1.015+.25*age),smoke);
        vec3 pos=axis*size+vec3(0.,uLift,0.);
        vec3 v=axis;
        pos.y+=age*(1.-age)*uRadius*.43;
        v.y+=.21-.48*age;
        float fade=smoothstep(.0,.13,age)*(1.-smoothstep(.52,1.,age));
        vec3 sight=normalize((modelViewMatrix*vec4(pos,1.)).xyz);
        vec3 radial=normalize((modelViewMatrix*vec4(axis,0.)).xyz);
        // Keep soft vapour on the silhouette. Near the core a billboard
        // cutting through a solid front would show an artificial straight seam.
        fade*=1.-smoke*.79*smoothstep(.49,.85,abs(dot(sight,radial)));
        float width=uRadius*mix(.0016,.0062,aSeed.z);
        float len=width*(2.+7.*aSeed.y);
        vec2 corner=uv*2.-1.;
        float scale=length(modelViewMatrix[0].xyz);
        vec4 mv=streakMV(pos,v,corner,width*scale,len*scale);
        vec4 haze=billboardMV(pos,corner*uRadius*scale*mix(.138,.38,age));
        vState=vec4(age,smoke,fade,aSeed.z);
        vPosition=corner;
        gl_Position=projectionMatrix*mix(mv,haze,smoke);
      }
    `,
    fragment:blastField+`
      varying vec2 vPosition;
      varying vec4 vState;
      void main(){
        float r=length(vPosition);
        if(r>1.)discard;
        float age=vState.x,alpha;
        vec3 color;
        if(vState.y>.5){
          vec3 plume=vec3(vPosition*2.,age*1.6)+vState.w*36.;
          float folds=vapour(plume);
          float detail=vapour(plume*3.4+folds*2.3);
          float density=.64*folds+.36*detail-r*.38;
          float hot=smoothstep(.26,.65,density+.07-.24*age);
          color=mix(vec3(.039,.007,.004),vec3(.84,.13,.017),hot);
          color+=uHigh*(hot*hot*.54+smoothstep(.61,.86,detail)*.1);
          alpha=smoothstep(.09,.36,density)*(1.-smoothstep(.24,1.,r))*.84;
        }else{
          float ember=smoothstep(.11,.41,vState.w);
          color=mix(vec3(.041,.009,.006),vec3(2.4,1.01,.26)+uHigh*(1.-r),ember);
          alpha=smoothstep(.0,.3,1.-r)*(.82+.18*ember);
        }
        alpha*=vState.z*uEnv*uCore;
        if(alpha<.009)discard;
        gl_FragColor=vec4(color,alpha);
      }
    `
  })
  return tracker.mesh('blast-ejecta',geo,mat,8)
}

defineBlock({
  ...blockMeta('blk-cloud-parting-blast'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const domeR=params.domeRadius??16
    const cloudR=params.cloudRadius??95
    const cloudY=params.cloudAltitude??20
    const partR=params.partRadius??46
    const peakAt=params.peakAt??.26
    const whiteoutPeak=params.whiteoutPeak??.12
    const seg=Math.max(16,Math.round(46*ctx.lodFactor))
    const lean=ctx.lodFactor<=.2
    const volume=densityVolume(ctx)
    const uniforms={
      ...paletteUniforms(ctx),uVolume:{value:volume},uCloudR:{value:cloudR},uCloudY:{value:cloudY},
      uAir:{value:0},uRadius:{value:0},uLift:{value:0},uHeat:{value:0},uWake:{value:0},
      uOpen:{value:0},uWave:{value:0},uSteam:{value:0},uMist:{value:0},uCore:{value:1}
    }
    uniforms.uIntensity.value=params.intensity??1.35
    const dome=tracker.mesh('blast-ground-dome',
      new T.SphereGeometry(1,seg,Math.round(seg*.52),0,TAU,0,Math.PI),
      makeBlockMaterial(ctx,{uniforms,side:T.FrontSide,blending:T.NormalBlending,depthWrite:true,
        vertex:furnaceVertex,fragment:furnaceFragment(ctx.lodFactor>.6?4:2)}),6)
    const cloudSeg=Math.max(15,Math.round(seg*.91))
    const canopy=tracker.mesh('blast-cloud-sea',
      new T.PlaneGeometry(2,2,cloudSeg,cloudSeg).rotateX(-Math.PI*.5),
      makeBlockMaterial(ctx,{uniforms,blending:T.NormalBlending,depthWrite:true,
        vertex:canopyVertex,fragment:canopyFragment}),5)
    const ring=lean?null:tracker.mesh('blast-wilson-ring',
      new T.RingGeometry(2/3,4/3,Math.max(32,seg*2),6).rotateX(-Math.PI*.5),
      makeBlockMaterial(ctx,{uniforms,blending:T.NormalBlending,vertex:waveVertex,fragment:waveFragment}),7)
    const fragments=lean?null:ejecta(ctx,tracker,uniforms)
    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vLight=new T.Vector3()
    return {
      update(t){
        const {t:time,p,env}=timeState(t,ctx,params,'once')
        const wake=clamp((p-peakAt)/(1-peakAt),0,1)
        const air=smoothstep(.014,.19,wake)
        const rise=smoothstep(.015,.39,wake)
        const ground=Math.min(domeR,cloudY*.87)*(.19+.86*Math.sqrt(smoothstep(0,peakAt*.84,p)))
        const aerial=Math.min(13.9,domeR*.77)*(.34+.68*Math.sqrt(rise))
        const flash=Math.exp(-Math.pow((p-peakAt)/.08,2))
        uniforms.uTime.value=time
        uniforms.uPhase.value=p
        uniforms.uEnv.value=env
        uniforms.uAir.value=air
        uniforms.uWake.value=wake
        uniforms.uHeat.value=lerp(.42+.55*flash,.73+.24*rise,air)
        uniforms.uCore.value=1-smoothstep(.452,.49,wake)
        uniforms.uRadius.value=lerp(ground,aerial,air)
        uniforms.uLift.value=air*(cloudY+1.22+1.19*rise)
        uniforms.uMist.value=smoothstep(.01,.08,wake)
        uniforms.uOpen.value=partR*smoothstep(.245,.88,wake)
        uniforms.uWave.value=lerp(ground*1.12,aerial*.91+partR*.91*smoothstep(.046,.59,wake),air)
        uniforms.uSteam.value=lerp(1,smoothstep(.046,.2,wake)*(1-smoothstep(.46,.79,wake)),air)
        dome.visible=env>.001&&uniforms.uCore.value>.001
        canopy.visible=env>.001&&uniforms.uMist.value>.001&&(!lean||!dome.visible)
        if(ring)ring.visible=env>.001&&uniforms.uSteam.value>.001
        if(fragments)fragments.visible=dome.visible
        if(flash>.03&&whiteoutPeak>.01&&ctx.emitPost){
          ctx.emitPost({whiteout:flash*whiteoutPeak,bloomSpike:flash*1.4,exposureBoost:1+flash*.35})
        }
        if(env>.02){
          vLight.set(0,Math.max(3,cloudY*.65),0)
          if(ctx.group?.parent){
            ctx.group.updateWorldMatrix(true,false)
            ctx.group.localToWorld(vLight)
          }
          ctx.emitLight({color:lightHex,position:[vLight.x,vLight.y,vLight.z],intensity:(3.2+9*flash)*env,distance:Math.max(24,domeR*2.8)})
        }
      },
      dispose(){tracker.dispose();volume.dispose()}
    }
  }
})

// 40. blk-butterfly-flower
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
    })

    const pollenRadius=.009,bodyRadius=.004
    const stamenGeo=new T.SphereGeometry(pollenRadius,14,10)
    const stamenMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment:`uniform float uEnv; void main(){ gl_FragColor = vec4(0.92, 0.78, 0.34, sat(uEnv)); }`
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
      vertex:`void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment:`uniform float uEnv; void main(){ gl_FragColor = vec4(0.77, 0.83, 0.95, sat(uEnv * 0.7)); }`
    })
    tracker.mesh('butterfly-body',bodyGeo,bodyMat,6,bfRoot)

    const makeWingGeo=(sideSign,pivot)=>{
      const shape=new T.Shape()
      shape.moveTo(0,0.022)
      shape.bezierCurveTo(sideSign*0.085,0.095,sideSign*0.175,0.068,sideSign*0.16,0.002)
      shape.bezierCurveTo(sideSign*0.145,-0.028,sideSign*0.115,-0.042,sideSign*0.125,-0.072)
      shape.bezierCurveTo(sideSign*0.105,-0.12,sideSign*0.038,-0.10,0,-0.042)
      shape.closePath()
      const edge=shape.getPoints(10).map(p=>new T.Vector3(p.x,0,-p.y))
      const curve=new T.CatmullRomCurve3(edge)
      tracker.mesh('wing-contour',new T.TubeGeometry(curve,38,0.0016,4,false),bodyMat,7,pivot)
      const g=new T.ShapeGeometry(shape,12)
      g.rotateX(-Math.PI*0.5)
      return g
    }
    const wingMat=makeBlockMaterial(ctx,{
      uniforms,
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
    })

    const wingPivotL=new T.Group();wingPivotL.name='butterfly-wing-L';bfRoot.add(wingPivotL)
    const wingPivotR=new T.Group();wingPivotR.name='butterfly-wing-R';bfRoot.add(wingPivotR)
    tracker.mesh('wing-mesh-L',makeWingGeo(1,wingPivotL),wingMat,7,wingPivotL)
    tracker.mesh('wing-mesh-R',makeWingGeo(-1,wingPivotR),wingMat,7,wingPivotR)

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
