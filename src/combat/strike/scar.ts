import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {sat} from '../plan.js'
import {scarLife,scars} from './slots.js'

// The ring of dust streaks that runs over the floor in the first moment.
const burstRing=`
      float burstRing(float r,float torn,float t){
        float at=1.-exp(-t*9.),front=at*(.62+.36*torn);
        float tail=smoothstep(front-.34*at,front,r)*(1.-smoothstep(front,front+.035,r));
        return tail*pow(torn,2.6)*2.6*exp(-t*8.);
      }`

// What a strike leaves in the ground. The element draws the mark; its place,
// its length along the blow and its age are shared.
export function createScars(group,slots,colors,c,nature){
  const n=nature.scar,ring=n.ring??.35
  const place={value:Array.from({length:scars},()=>new T.Vector4(0,0,0,-1))}
  const shape={value:Array.from({length:scars},()=>new T.Vector4(1,0,1,1))}
  const trait={value:Array.from({length:scars},()=>new T.Vector4())}
  const plane=new T.InstancedBufferGeometry(),flat=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
  plane.index=flat.index
  plane.setAttribute('position',flat.attributes.position)
  plane.setAttribute('aSlot',new T.InstancedBufferAttribute(Float32Array.from({length:scars},(_,i)=>i),1))
  plane.instanceCount=scars
  const material=fxMaterial({
    uniforms:{uPlace:place,uShape:shape,uTrait:trait,uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      attribute float aSlot;
      uniform vec4 uPlace[${scars}],uShape[${scars}],uTrait[${scars}];
      varying vec2 p;
      varying vec4 trait;
      varying float age,reach;
      void main(){
        int k=int(aSlot);
        age=uPlace[k].w;
        trait=uTrait[k];
        if(age<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 s=uShape[k];
        reach=s.w;
        // Local x follows the blow. The mark is longer that way.
        p=position.xz*vec2(max(1.,s.z),1.);
        vec2 q=p*s.w;
        vec3 world=vec3(uPlace[k].x+q.x*s.x-q.y*s.y,uPlace[k].y+aSlot*.0006,uPlace[k].z+q.x*s.y+q.y*s.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore,uTip;
      varying vec2 p;
      varying vec4 trait;
      varying float age,reach;
      float seedOf;
      float n1(vec2 x){return noise(x);}
      ${n.mark}
      ${burstRing}
      void main(){
        float span=trait.z,seed=trait.x,kind=trait.y;
        seedOf=seed;
        // A cut or a beam leaves a trench, a blow a round mark.
        vec2 q=vec2(sign(p.x)*max(0.,abs(p.x)-(max(1.,span)-1.)),p.y);
        float r=length(q);
        if(r>1.)discard;
        float a=atan(p.y,p.x/max(1.,span));
        vec2 polar=vec2(cos(a),sin(a));
        float ray=noise(polar*5.5+seed),thin=noise(polar*17.+seed*1.7);
        float torn=.62*ray+.38*thin;
        float open=1.-exp(-age*30.);
        float limit=(.4+.42*torn)*open;
        float grain=fbm(p*reach*1.7+seed);
        float fade=1.-smoothstep(${(scarLife*.62).toFixed(2)},${scarLife.toFixed(2)},age+grain*.9);
        vec4 left=mark(q,p*reach,r,a,limit,grain,torn);
        vec3 light=left.rgb;
        // Light that lies on the floor around the hit for a moment.
        light+=(uBody*.9+uEdge*.45)*exp(-r*3.6)*exp(-age*6.5)*.75*trait.w;
        float ring=${ring.toFixed(2)}*burstRing(r,.35*torn+.65*noise(polar*(26.+r*9.)+seed*2.3),age);
        light+=(uEdge*.8+uCore*.35)*ring*trait.w;
        gl_FragColor=vec4(light*fade,left.a*open*fade*(1.-kind*.35)*(1.-.75*min(1.,ring)));
        if(gl_FragColor.a<.004&&max(light.r,max(light.g,light.b))<.004)discard;
      }`
  })
  const mesh=new T.Mesh(plane,material)
  mesh.name='Scars in the ground'
  mesh.frustumCulled=false
  mesh.renderOrder=1
  group.add(mesh)
  const low=c.type==='volley'||c.type==='bow'||c.type==='crossbow'
  function update(t){
    for(const p of place.value)p.w=-1
    let used=0
    for(let i=slots.strikes.length-1;i>=0&&used<scars;i--){
      const s=slots.strikes[i],{e}=s,age=t-e.contact
      if(age<0||age>scarLife||e.end.y>2.6)continue
      const k=s.index%scars
      if(place.value[k].w>=0)continue
      used++
      const d=e.heading,flat2=Math.hypot(d.x,d.z)
      const cos=flat2>.2?d.x/flat2:Math.cos(s.turn),sin=flat2>.2?d.z/flat2:Math.sin(s.turn)
      const long=e.end.y>3?1:c.type==='slash'?1.5:c.type==='beam'&&e.variant!=='pillar'?1.9:c.type==='wave'?1.35:1
      const reach=s.reach*(low?.62:.95)*(s.mode===1?.8:1)*sat(1.4-e.end.y*.22)
      place.value[k].set(e.end.x+cos*reach*(s.mode===1?-.2:.12),floorY+.012,e.end.z+sin*reach*(s.mode===1?-.2:.12),age)
      shape.value[k].set(cos,sin,long,reach)
      trait.value[k].set(s.seed,s.mode===1?1:0,long,s.share)
    }
    mesh.visible=used>0
  }
  return {mesh,update}
}
