import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {sat} from '../plan.js'
import {scarLife,scars} from './slots.js'

// What a strike leaves in the ground: soot far beyond the light, a net of
// cracks that glows white, then in its own colour, then goes dark, and for the
// first moment a ring of dust streaks that runs over the floor.
export function createScars(group,slots,colors,c){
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
      // Distance to the nearest border between two cells: the net of cracks.
      vec3 net(vec2 x){
        vec2 n=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.);
        float best=8.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 g=vec2(float(i),float(j)),o=vec2(hash(n+g),hash(n+g+31.7));
          vec2 r=g+o-f;
          float d=dot(r,r);
          if(d<best){best=d;mr=r;mg=g;}
        }
        float edge=8.;
        for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
          vec2 g=mg+vec2(float(i),float(j)),o=vec2(hash(n+g),hash(n+g+31.7));
          vec2 r=g+o-f,d=r-mr;
          if(dot(d,d)>.0001)edge=min(edge,dot(.5*(mr+r),normalize(d)));
        }
        return vec3(edge,hash(n+mg),best);
      }
      void main(){
        float span=trait.z,seed=trait.x,kind=trait.y;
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
        float inside=1.-smoothstep(limit*.7,limit,r+.09*(grain-.5));
        float soot=(1.-smoothstep(limit*.55,limit*1.18,r+.16*(grain-.5)));
        float fade=1.-smoothstep(${(scarLife*.62).toFixed(2)},${scarLife.toFixed(2)},age+grain*.9);
        // Broad cracks first, a finer net between them.
        vec2 warp=p*reach+.35*vec2(grain,thin)-.2;
        vec3 broad=net(warp*.82+seed),fine=net(warp*2.3+seed*3.1);
        float radial=pow(abs(sin(a*(4.+floor(seed*.05))+3.*(ray-.5)+seed)),18.)*smoothstep(1.,.1,r/max(.05,limit));
        float crack=exp(-broad.x*26.)*.95+exp(-fine.x*34.)*.5*step(.28,fine.y)+radial*.4;
        // The rim keeps its heat longest, single plates go out one by one.
        float cool=age*(.75+.75*broad.y)+.55*(1.-smoothstep(limit*.3,limit,r));
        float heat=exp(-max(0.,cool-.12)*1.35);
        float flick=.82+.18*sin(age*17.+broad.y*40.);
        vec3 tone=mix(uTip*.35,uBody,smoothstep(.02,.3,heat));
        tone=mix(tone,uEdge,smoothstep(.3,.75,heat));
        tone=mix(tone,uCore,smoothstep(.78,1.,heat));
        vec3 light=tone*crack*inside*(.12+3.1*heat*heat+.8*heat)*flick;
        // Light that lies on the floor around the hit for a moment.
        light+=(uBody*.9+uEdge*.45)*exp(-r*3.6)*exp(-age*6.5)*.75*trait.w;
        float ring=burstRing(r,.35*torn+.65*noise(polar*(26.+r*9.)+seed*2.3),age);
        light+=(uEdge*.8+uCore*.35)*ring*trait.w;
        float rim=exp(-abs(r-limit*.93)*19.)*exp(-age*2.1)*smoothstep(.38,.7,thin+.2*grain);
        light+=mix(uBody,uEdge,heat)*rim*1.7;
        float dark=soot*(.86-.2*grain)*open;
        gl_FragColor=vec4(light*fade,(dark*fade*(1.-kind*.35))*(1.-.75*ring));
        if(gl_FragColor.a<.004&&max(light.r,max(light.g,light.b))<.004)discard;
      }`.replace('void main(){',`float burstRing(float r,float torn,float t){
        float at=1.-exp(-t*9.),front=at*(.62+.36*torn);
        float tail=smoothstep(front-.34*at,front,r)*(1.-smoothstep(front,front+.035,r));
        return tail*pow(torn,2.6)*2.6*exp(-t*8.);
      }
      void main(){`)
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
      if(age<0||age>scarLife)continue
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
