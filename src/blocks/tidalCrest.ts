import {makeBlockMaterial,BILLBOARD_VERT_PREFIX} from './shared.js'

// Shared parametric surface for the water skin, whitecaps and ejected spray.
// The swept cross section leans outward and folds over near the crest.
const surface=`
  uniform float uTime,uPhase,uRadius,uCoilH,uTurns;
  vec3 waterAt(float u,float a,float launch){
    float front=smoothstep(.0,.56,uPhase)*1.12;
    float curl=smoothstep(.64,1.,u);
    float theta=u*uTurns+sin(7.*u-uTime*2.)*.18;
    float signWave=sin(a),side=cos(a);
    vec3 outwards=vec3(cos(theta),0.,sin(theta));
    float flow=u*37.-uTime*7.;
    float chop=sin(flow+1.3*sin(13.*u-uTime*2.7))*.58+
      .3*sin(2.4*flow+a*3.)+.12*sin(5.6*flow-2.*a);
    float wave=.9+.2*sin(12.*u-uTime*3.4)+.19*chop;
    float taper=.5+.5*sin(u*3.14159);
    float r=uRadius*(.98-.48*u+.23*curl+.047*chop);
    float strength=smoothstep(-.02,.16,front-u)*taper;
    float breadth=uRadius*strength*wave;
    r+=breadth*(.19*side+.16*signWave+.16*pow(max(signWave,0.),4.));
    float y=.11+uCoilH*(pow(max(0.,u),.85)-.12*curl);
    y+=breadth*(.4*signWave+.09*chop+.06*sin(3.*a+flow));
    vec3 p=outwards*r;
    p.y=max(.055,y)+launch;
    return p;
  }
`
export function tidalCrest(ctx,tracker,holder,uniforms,steps,turns){
  const T=ctx.T
  uniforms.uTurns={value:turns*Math.PI*2}
  const seg=Math.max(9,Math.ceil(18*ctx.lodFactor))
  const geo=new T.PlaneGeometry(1,1,steps*2,seg)
  const mat=makeBlockMaterial(ctx,{
    uniforms,blending:T.NormalBlending,
    vertex:surface+`
      varying vec3 vPoint;
      varying vec2 vUV;
      void main(){
        vUV=uv;
        vec3 p=waterAt(uv.x,uv.y*6.283185,0.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vPoint=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`
      uniform float uTime,uPhase,uIntensity,uEnv,uSeed;
      uniform vec3 uShadow,uMid,uHigh;
      varying vec3 vPoint;
      varying vec2 vUV;
      void main(){
        float u=vUV.x,a=vUV.y*6.283185;
        float head=smoothstep(0.,.56,uPhase)*1.12;
        float mask=smoothstep(0.,.052,head-u)*smoothstep(-.08,.09,u-.8*smoothstep(.58,1.,uPhase));
        vec3 n=normalize(cross(dFdx(vPoint),dFdy(vPoint)));
        vec3 v=normalize(-vPoint);
        float crest=sin(a);
        vec2 st=vec2(23.*u-3.1*uTime,3.*cos(a)+.77*sin(19.*u-uTime));
        float folds=fbm(st+uSeed);
        float grain=fbm(st*vec2(3.4,6.1)+folds*3.+vec2(0.,uTime));
        float veins=pow(sat(1.-7.*abs(folds-grain)),2.);
        float foam=smoothstep(.79,1.05,crest+.72*(grain-.52)+.24*sin(55.*u-uTime*6.));
        float fres=pow(1.-sat(abs(dot(n,v))),2.1);
        vec3 normal=normalize(n+.17*vec3(grain-.5,folds-.5,veins));
        float glint=pow(sat(dot(normal,normalize(v+vec3(-.25,.78,.47)))),21.);
        float thin=sat(.26+crest*.17+.16*folds+.34*veins+.3*fres);
        vec3 body=mix(uShadow*.84,uMid,thin*thin);
        vec3 tint=mix(body,uHigh,sat(.77*foam+.49*fres+.16*veins));
        vec3 spec=uHigh*(glint*2.5+veins*foam*.83+fres*.43);
        gl_FragColor=vec4((tint+spec)*uIntensity,sat((.6+fres*.29+.28*foam)*mask*uEnv));
      }`
  })
  tracker.mesh('water-serpent-coil',geo,mat,5,holder)

  const count=Math.max(100,Math.round(940*ctx.lodFactor))
  const spray=ctx.geo.instancedPlane({count,attributes:{aSeed:[ctx.geo.seededArray(count,4,ctx.jumpRng(381)),4]}})
  const droplets=makeBlockMaterial(ctx,{
    uniforms,
    vertex:surface+BILLBOARD_VERT_PREFIX+`
      attribute vec4 aSeed;
      varying vec2 vUV;
      varying float vLight;
      void main(){
        vUV=uv;
        float t=fract(aSeed.y+uTime*(.8+1.25*aSeed.w));
        float u=fract(aSeed.x+uTime*.15);
        float a=1.57+(aSeed.z-.5)*1.8;
        vec3 p=waterAt(u,a,0.);
        vec3 flow=normalize(waterAt(u+.002,a,0.)-p);
        vec3 outward=normalize(vec3(p.x,.01,p.z));
        p+=uRadius*(outward*t*.34*aSeed.y+flow*t*.21);
        p.y+=uRadius*t*(.96*aSeed.w-1.09*t);
        vLight=sin(t*3.14159)*smoothstep(0.,.11,smoothstep(.0,.56,uPhase)*1.12-u);
        float size=uRadius*(.0028+.009*aSeed.z);
        gl_Position=projectionMatrix*streakMV(p,flow+vec3(0.,1.-t*3.,0.),position.xy,size,size*(1.9+2.*aSeed.w));
      }`,
    fragment:`
      uniform float uEnv,uIntensity;
      uniform vec3 uHigh;
      varying vec2 vUV;
      varying float vLight;
      void main(){
        vec2 q=vUV*2.-1.;
        float drop=1.-smoothstep(.15,.95,dot(q,q));
        gl_FragColor=vec4(uHigh*2.1*uIntensity,drop*vLight*uEnv);
      }`
  })
  tracker.mesh('water-serpent-whitecaps',spray,droplets,7,holder)
}
