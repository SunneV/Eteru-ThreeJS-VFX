import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {sat,smooth,stream} from './plan.js'
import {eddy,volume} from './volume.js'

const up=new T.Vector3(0,1,0)
const uniform=value=>({value})

// Integrate only the expanding box. An initially dense fireball rolls into
// a broken torus and an ascending cap. The center cools as the outer lobes rise.
function cloud(root,uniforms){
  const material=fxMaterial({
    uniforms,transparent:true,side:T.BackSide,depthWrite:false,fragmentChunks:['hash21_a'],
    vertex:`
      varying vec3 eye,exitPoint;
      void main(){
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        exitPoint=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec3 eye,exitPoint;
      uniform mat4 projectionMatrix,modelViewMatrix;
      uniform float age,seed,nova,energy;
      uniform vec3 ash,body,edge,core;
      void main(){
        vec3 ray=normalize(exitPoint-eye);
        vec3 side=(exitPoint+sign(ray))/(ray+vec3(.000001));
        float span=min(length(exitPoint-eye),min(side.x,min(side.y,side.z)));
        if(span<=0.)discard;
        const int steps=36;
        vec3 stepRay=ray*(span/float(steps));
        vec3 p=exitPoint-ray*span+stepRay*(.21+.58*hash(gl_FragCoord.xy));
        vec3 color=vec3(0.),depthPos=p;
        float alpha=0.;
        float open=smoothstep(.04,.47,age);
        float cool=smoothstep(.31,1.16,age);
        float time=age*4.7+seed;
        for(int i=0;i<steps;i++){
          float r=length(p.xz);
          // The cylindrical falloff below vanishes outside this support.
          // Keep the jittered step and depth sample sequence unchanged.
          if(r>=1.||abs(p.y)>=1.){p+=stepRay;continue;}
          float cap=.075+.28*open+.12*cool;
          vec3 q=p*5.7+vec3(seed,-time*1.35,time*.43);
          q+=sin(q.zxy*1.28+time)*.66;
          float lobes=dot(sin(q),cos(q.zxy+sin(q.yzx*1.43)));
          float curl=dot(sin(q*2.85),cos(q.yzx*2.1));
          float grain=dot(sin(q*6.37),cos(q.zxy*5.6));
          float fold=.099*lobes+.057*curl+.031*grain;
          float ring=length(vec2(r-.38*open,(p.y-cap)*1.17))-(.54-.25*open-.11*cool);
          float stem=length(vec2(r*1.21,(p.y+.13)*.56))-(.39-.2*open+.06*nova);
          float skirt=length(vec2(r-.61*open,(p.y+.26)*1.37))-.185*(1.-cool);
          float d=min(ring,min(stem,skirt))+fold+.095*cool;
          float bounds=1.-smoothstep(.76,1.,max(r,abs(p.y)));
          float mass=(1.-smoothstep(-.085,.14,d))*bounds;
          if(mass>.001){
            float heat=clamp(.58-d*1.34+curl*.154+grain*.061-.27*p.y-.69*cool,0.,1.);
            float lace=exp(-abs(d-.014)*18.)*(1.-cool)*smoothstep(.32,.68,heat);
            vec3 soot=mix(ash*.37,vec3(.052,.04,.05),cool);
            vec3 c=mix(soot,body,smoothstep(.12,.59,heat));
            c=mix(c,edge,smoothstep(.48,.92,heat));
            c+=core*(pow(heat,6.)*(1.36+.56*nova)+lace*.33);
            float a=clamp(mass*(.2+.22*lace)*span,0.,1.);
            if(alpha<.04)depthPos=p;
            color+=(1.-alpha)*a*c;
            alpha+=(1.-alpha)*a;
            if(alpha>.99)break;
          }
          p+=stepRay;
        }
        if(alpha<.012)discard;
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(depthPos,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(color/max(alpha,.001),alpha*energy);
      }`
  })
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),material)
  mesh.name='Rolling fire cloud'
  mesh.renderOrder=3
  root.add(mesh)
  return mesh
}

// A narrow white leading edge tracks the same 12 m/s front that resolves
// secondary hits. Turbulent bands and the second, inclined ring trail it.
function wave(root,shared,corona){
  const rapid=uniform(0)
  const material=fxMaterial({
    uniforms:{...shared,rapid,tilted:uniform(Number(corona))},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    chunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      varying vec2 plane;
      void main(){
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec2 plane;
      uniform float age,rapid,seed,nova,tilted;
      uniform vec3 body,edge,core;
      void main(){
        float r=length(plane);
        if(r>1.17)discard;
        vec2 dir=plane/max(.001,r);
        float f=fbm(plane*7.-dir*age*6.+seed);
        float rush=fbm(dir*22.+r*5.+age);
        float torn=pow(fbm(dir*19.+seed)*1.35,3.);
        // The front runs out in lobes, so it is never a circle.
        float lobe=.42*(.62-fbm(dir*2.3+seed*1.7))*smoothstep(.05,.4,age);
        float wave=exp(-abs(r-.94-.07*f+lobe)*44.)*torn;
        float inner=exp(-abs(r-.8-.13*f+lobe*.7)*52.)*torn;
        float flame=exp(-abs(r-.71-.29*f)*12.)*rush;
        float spokes=pow(rush,4.)*smoothstep(.31,.77,r)*(1.-smoothstep(.83,1.12,r+lobe));
        float power=wave*(.75+f)+inner*.43+flame*.87+spokes*(1.+nova*1.56);
        vec3 col=mix(body,edge,clamp(f+.47*tilted,0.,1.))+core*(wave+inner*.69+spokes*2.);
        if(tilted>.5){
          // The star does not end in a hoop: its crown is made of tongues, every
          // one as long as it likes, with gaps where nothing left it.
          float swirl=atan(dir.y,dir.x)+.5*log(.1+r)-age*.7;
          vec2 turned=vec2(cos(swirl),sin(swirl));
          float mane=fbm(turned*3.1+seed),hair=noise(turned*17.+vec2(seed,-r*2.5+age*5.));
          float reach=.35+1.05*smoothstep(.3,.72,mane),tongue=1.-smoothstep(reach*.25,reach*.92,r);
          float d=tongue*(.45+.8*hair)-.34-.5*(1.-mane);
          power=smoothstep(0.,.35,d)*smoothstep(.16,.4,r);
          col=mix(body,edge,smoothstep(.05,.5,d))+core*smoothstep(.4,.8,d)*.8;
        }
        gl_FragColor=vec4(col,rapid*min(1.,power));
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2.4,2.4),material)
  mesh.name=corona?'Stellar corona':'Blast wave'
  mesh.renderOrder=5
  root.add(mesh)
  return (radius,angle,tilt,y,gain)=>{
    mesh.visible=gain>.002&&radius>.001
    mesh.scale.setScalar(radius)
    mesh.position.y=y
    mesh.rotation.set(-Math.PI/2+tilt,angle,0,'YXZ')
    rapid.value=gain
  }
}

export function createExplosion(group,colors,emit){
  const root=new T.Group()
  root.name='Orb detonation'
  root.visible=false
  group.add(root)
  const uniforms={age:uniform(0),nova:uniform(0),seed:uniform(0),energy:uniform(0),
    ash:uniform(colors[0]),body:uniform(colors[1]),edge:uniform(colors[2]),core:uniform(colors[3])}
  const smoke=cloud(root,uniforms),ground=wave(root,uniforms,false),ring=wave(root,uniforms,true)
  const kernel=volume(root,colors,0)
  const point=new T.Vector3(),dir=new T.Vector3()
  return function update(t,b,shots){
    const e=shots[0]
    root.visible=!!e&&e.blastRadius>0&&e.defense!=='evade'&&!e.groupWard&&t>=e.contact&&t<e.contact+1.2
    if(!root.visible)return
    root.position.copy(e.end)
    const age=t-e.contact,nova=e.variant==='supernova',limit=e.blastRadius
    const radius=Math.min(limit,age*12),progress=radius/limit
    const seed=(e.seed%541)*.067
    const fade=1-smooth((age-.37)/.83)
    const front=1-smooth((age-limit/12)/.35)
    const flash=1-smooth(age/.23)
    uniforms.age.value=age
    uniforms.energy.value=fade*.97
    uniforms.seed.value=seed
    uniforms.nova.value=Number(nova)
    const r=.29+radius*(nova?.79:.86)
    smoke.scale.set(r,r*(nova?1.1:.88),r)
    smoke.position.y=r*(.12+age*.37)
    ground(radius,seed,0,.041-e.end.y,front)
    ring(radius*.92,seed+age*.86,.28+age*.46,.23*r,nova?front*.76:0)
    point.set(0,.1*r,0)
    kernel(point,up,r,r,r*(nova?1.6:.93),age,flash,3,progress,e.seed)

    // Use the shared particle pool. Each shot keeps independent launch times,
    // so rewinding a combo never reorders or respawns an earlier spark.
    const random=stream(e.seed,173)
    for(let i=0;i<(nova?310:182);i++){
      const a=i*2.399963+seed,launch=random()*.105
      const speed=.4+random()*.83,lift=random(),size=random()
      const dt=age-launch
      if(dt<=0)continue
      const jet=nova&&i%5===0
      const reach=Math.min(age*12,limit*speed*(1-Math.exp(-dt*3.1)))
      dir.set(Math.cos(a),lift*.97-.28,Math.sin(a))
      if(jet)dir.set(.16*Math.sin(a),1.2+.29*lift,.16*Math.cos(a))
      point.copy(e.end).addScaledVector(dir,reach)
      point.y+=dt*(2.5-5.7*dt)
      eddy(point,age,e.seed,.13*sat(dt*5))
      if(point.y<0)continue
      dir.y-=dt*.79
      emit(point,dir,.009+.019*size,(.052+.41*size)*(1-.73*sat(age)),colors[i%4?2:3],fade*(1.15+size))
    }
    if(flash>.001)for(let i=0;i<19;i++){
      const a=seed+i*2.39996
      dir.set(Math.cos(a),Math.sin(a),Math.sin(a*5))
      emit(e.end,dir,.043*(.42+.58*flash),limit*(nova?.63:.54)*(.36+.64*flash),colors[3],flash*2.3)
    }
  }
}
