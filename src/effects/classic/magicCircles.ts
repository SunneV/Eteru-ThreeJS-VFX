import * as T from 'three'
import {coronet,inscription} from './sigils.js'
import {spanFeathers} from './wings.js'
import {stellarShock} from './nova.js'

const {sin,PI,cos,pow}=Math

export function portal(ctx){
  const {ease,wrap,push,child,opacity,plane,pool,seal,swirl,recipe}=ctx
  const slit=!!recipe.slitGate,flat=!!recipe.horizontalGate;
  const gate=child();
  gate.position.y=flat?.17:2.17;
  gate.rotation.x=flat?-PI/2:-.12;
  gate.scale.x=slit?.36:flat?1:.79;
  const aperture=plane(4.5,`
      vec2 v=p;
      float m=mist(rot(tm*.6)*p*3.1+vec2(tm*.14,.0));
      float dist=r+.056*(m-.5)*turb;
      float k=atan(p.y,p.x+.00001);
      vec2 q=rot(4.*r+tm*.56+1.25*m*turb)*v;
      float waves=mist(vec2(q.x*4.,q.y*3.)+vec2(0.,tm*.53));
      float wisps=sin(k*4.+dist*22.+tm*3.+turb*waves*9.)*.5+.5;
      float rift=smoothstep(.0,.85,dist);
      float halo=exp(-19.*abs(dist-.767));
      float peak=ink(dist-.765,.008);
      float filaments=pow(wisps,4.)*waves;
      float sh=hsh(floor(q*64.));
      float dots=step(.987,sh)*ink(length(fract(q*64.)-.5),.09);
      col=hue(.14+waves*.42+filaments*.29+rift*.13+halo*.38+peak*.38);
      col=mix(c0*.08,col,smoothstep(.03,.78,dist));
      col+=c2*(dots*.93+peak*.6);
      a=(1.-smoothstep(.72,.79,dist))+.7*halo*(1.-smoothstep(.9,1.,r));
    `,gate,1);
  const rim=seal(gate,4.59,false,-1); rim.rotation.set(0,0,0);rim.position.set(0,0,.01);
  if(slit)rim.visible=false;
  const ring=child(gate);ring.rotation.x=PI/2;
  swirl(ring,1.9,slit?3:5,.16);
  push((t,wx,wz)=>{
    const f=wrap(t,3.8,.24);
    const expand=recipe.pulseGate?ease(f*3.8)*(1-ease((f-.72)*4)):.97+.015*sin(3*t);
    gate.scale.set((slit?.36:flat?1:.79)*expand,expand,expand);
    gate.rotation.z=.026*wx*sin(.74*t)+.019*wz;
    if(recipe.flickerGate)opacity(aperture,.86+.13*sin(t*19));
  });
  pool(5);
}

export function orb(ctx){
  const {shape,tau,ease,wrap,push,child,opacity,plane,glint,pool,seal,suspension,core,swirl,recipe}=ctx
  const dark=!!recipe.darkOrb,{eclipse=false}=shape;
  const assembly=child();
  const radius=eclipse?1.52:dark?1.05:recipe.wideOrb?1.45:1.04;
  const o=core(assembly,radius,{black:dark||recipe.eclipseCore?1:0,shield:recipe.fluidOrb?1:0});
  if(recipe.eyeOrb){
    const gaze=child(assembly);
    const pupil=plane(1.43,`
        float s=atan(p.y,p.x+.0001);
        float iris=.4+.2*cos(s*44.+2.*tm)+.12*sin(s*65.)+.13*cos(16.*r);
        float slit=length(p*vec2(2.5,1.));
        float highlight=length(p-vec2(-.18,.27));
        col=mix(c0*.06,hue(iris+.24),smoothstep(.42,.48,slit));
        col+=c2*(1.-smoothstep(.07,.1,highlight));
        a=1.-smoothstep(.74,.88,r);
      `,gaze,5);
    pupil.position.z=radius;
    push(t=>{gaze.rotation.set(-.31+.12*sin(t),.27*sin(t*1.6),.04*cos(t))});
  }
  const halo=glint(assembly,0,0,0,radius*4.8);
  halo.renderOrder=1;
  if(eclipse||dark){
    const accretion=plane(radius*3.8,`
        float k=atan(p.y,p.x+.00001);
        float turbulence=mist(8.*rot(r*4.+tm*.24)*p+vec2(.0,tm*.88));
        float w=sin(k*41.+tm*3.+r*7.+turbulence*6.)*.5+.5;
        float line=exp(-abs(r-.548)*26.);
        col=hue(line*.94+turbulence*.5);
        a=step(.48,r)*sat(line+pow(w,3.)*turbulence*.72+
            .18)* (1.-smoothstep(.57,.84+.16*turbulence,r));
      `,assembly,1);
    accretion.rotation.x=-.31;
    if(dark&&!eclipse){
      const disk=child(assembly);disk.rotation.z=.28;
      swirl(disk,1.7,8,.13);
    }
  }else{
    swirl(assembly,radius*1.41,recipe.swirlArms??3,.88);
    const orbitRing=seal(assembly,radius*3.2,false,-1);
    orbitRing.rotation.x=.42;
    suspension(assembly,0,120);
    const stars=recipe.orbitStars?5:2;
    for(let i=0;i<stars;i++){
      const s=child(assembly);core(s,.12+i*.02);
      glint(s,0,0,0,1.3,.24);
      push(t=>{
        const a=t*(1.9+.3*(i%2))+i*tau/stars;
        s.position.set(1.69*cos(a),.75*sin(a*2),1.69*sin(a));
      });
    }
  }
  push((t,wx,wz)=>{
    assembly.position.set(.03*wx*cos(.81*t),2.34+.16*sin(.7*t+1),.03*wz*sin(.74*t));
    o.rotation.y=.53*t; assembly.rotation.z=.11*sin(.4*t);
    opacity(halo,.68+.23*sin(t*2.7));
    assembly.scale.setScalar(1+.033*sin(t*3));
    if(recipe.stoneOrb){
      const k=wrap(t,3.8,.4);
      assembly.position.set((k-.5)*5.92,radius+.03,.0);
      assembly.rotation.z=-k*tau;
      assembly.scale.setScalar((recipe.growingOrb?.44+.86*k:1)*ease(k*7)*(1-ease((k-.85)*7)));
    }
  });
  pool();
}

export function shield(ctx){
  const {tau,wrap,root,push,child,opacity,pool,seal,suspension,core,swirl,recipe}=ctx
  const hex=!!recipe.hexShield;
  const disc=!!recipe.discShield,dome=!!recipe.domeShield;
  const holder=child(),copies=recipe.shieldCopies??1;
  holder.position.y=dome?.45:1.94;
  const r=copies>1?1.1:dome?2.36:2.03;
  for(let i=0;i<copies;i++) {
    const field=child(holder);
    core(field,r,{shield:1,hex:hex?1:0});
    core(field,r*1.045,{shield:1,hex:hex?0:1});
    if(disc){
      const ring=seal(field,r*2,true);
      ring.rotation.x=0;ring.position.set(0,0,r+.01);
      field.scale.z=.16;
      const a=tau*i/copies;
      field.rotation.y=a;
      if(copies>1)field.position.set(1.52*sin(a),0,1.52*cos(a));
    }
  }
  if(!disc){swirl(holder,r*1.03,3,.68);suspension(holder,1,390)}
  else{suspension(holder,1,160)}
  if(recipe.clockIcon)icon(ctx,'clock');
  pool();
  const ring=seal(root,dome?4.95:3.64,false);
  push((t,wx,wz)=>{
    const shift=wrap(t,3,.16);
    const size=recipe.dismissShield?pow(1-shift,1.6)+.02:1;
    holder.scale.setScalar(size);
    holder.rotation.y=copies>1?.57*t:0;
    opacity(ring,.66+.25*sin(2*t));
    ring.scale.setScalar(1+.035*sin(2.4*t));
  });
}

export function beam(ctx){
  const {shape,density,mod,tau,hash,root,push,child,draw,opacity,glint,pool,waves,ribbons,pillar,recipe}=ctx
  if(shape.laser){
    const prism=!!recipe.prismLaser,n=prism?5:3;
    ribbons(n,42,(i,u,t,wx,wz,set)=>{
      const a=(u*12.-t*8)+tau*i/n;
      const r=i===0?0:prism?(i-2.5)*u:.25*sin(PI*u);
      set((u-.5)*5.8,2.1+(u-.5)*.8+(prism?r:r*sin(a))+.012*wx*sin(9*u+t),r*cos(a)*.5+wz*.047*sin(u*PI),
        (i===0?.44:.102)*(1+.12*sin(34*u+6*t)), .95);
    });
    glint(root,-2.74,1.72,0,3.7,1);glint(root,2.8,2.5,0,2.8,.7);
    return;
  }
  const loot=!!recipe.lootBeam;
  if(!mod&&recipe.sunbeamRays){
    const rays=recipe.sunbeamRays;
    for(let j=0;j<rays;++j){
      const sun=child(),tilt=.64+(recipe.reverseRayTilt?-.28:.16)*hash(j);
      sun.position.set((j/(rays-1)-.5)*3.76,0,hash(j+5)*2.-1.);
      const b=pillar(sun,.32+hash(j+8)*.67,7.85,.49);
      push((t,wx,wz)=>{
        sun.rotation.z=tilt+.026*sin(t*.71+j)+.011*wx;
        sun.rotation.x=.021*wz;
        opacity(b,.33+.17*sin(t*.73+j));
      });
    }
    pool();return;
  }
  const multiple=!!recipe.multiBeam,n=multiple?6:1;
  for(let i=0;i<n;++i){
    const c=child();if(i)c.position.set(1.9*cos(i*tau/(n-1)),0,1.9*sin(i*tau/(n-1)));
    pillar(c,i?.46:loot?.39:1.1,5.7,mod?.67:1);
    if(!i&&!mod)glint(c,0,.33,0,3.8,.61);
  }
  pool(4.87);
  if(mod)return;
  if(loot){
    const token=draw(new T.OctahedronGeometry(.27),`
        col=hue(.61+normalize(vn).x*.36+.12*sin(4.*tm));
      `,{parent:root,order:5});
    token.scale.y=1.36;token.material.depthWrite=true;
    push(t=>{token.rotation.y=t*1.6;token.position.y=1.03+.16*sin(2*t)});
  }
  const m=3+Math.round(4*density);
  ribbons(m,42,(i,u,t,wx,wz,set)=>{
    const phase=t*(1.1+hash(i)*.67)+i*tau/m;
    const a=phase+u*5.2;
    const width=(loot?.31:1)*(.51+hash(i)*.72);
    set(width*cos(a)+wx*.022*u,.04+5.25*u,width*sin(a)+wz*.022*u,.05+.06*hash(i+1),sin(PI*u)*.8);
  },1,1);
  if(!loot)waves(2,2.43);
}

export function ritual(ctx){
  const {shape,seed,density,mod,hash,root,detail,push,child,draw,filaments,opacity,glint,pool,seal,suspension,pillar,recipe}=ctx
  if(!mod&&recipe.coronetSigil){
    coronet({draw,glint,pool,push,root,child,opacity,filaments,suspension,recipe});
    return;
  }
  const {heal=false,runes=false}=shape;
  const up=!mod&&!!recipe.uprightSigil;
  const style=child();
  if(up){style.rotation.x=1.27;style.position.y=2.24}
  const emblem=recipe.sigilEmblem??'';
  const glyph=seal(style,mod?4.36:4.7,!emblem&&(runes||heal),1,recipe.runeGrow?3.7:0);
  if(mod)return;
  if(emblem) icon(ctx,emblem);
  if(runes||heal)inscription({draw,parent:style,recipe,hash,heal,up});
  suspension(root,0,350);
  pool(5.36);
  if(up) {
    glint(style,0,0,0,3.44,.37);
    const g=seal(style,recipe.wideInnerSeal?3.7:2.85,false,-1);
    g.position.y=.23;
    push((t,wx,wz)=>{style.rotation.z=wx*.018;style.position.y=2.28+.11*cos(t*1.9)+wz*.011});
  }
  if(!up) {
    pillar(root,1.84,3.8,.37);
    const m=Math.max(2,Math.round((runes?3:6)*density));
    const down=!!recipe.descendingSigil;
    const profile=runes?0:heal?1:seed%4+2;
    filaments({
      parent:root,count:m,path:`
          vec4 evaluatePath(float t,float v,out float light) {
            float phase=fract(strand.x+t*(.24+.17*strand.w));
            float height=descending>.5?1.-phase:phase;
            float theta=TAU_*strand.x+t*1.28-v*3.64;
            float r=1.16+.47*strand.z+.17*sin(t+v*6.);
            float h=.13+3.69*height-.75*(v-.5)*(1.-2.*descending);
            if(profile>1.5 && profile<2.5){
              r*=.7+.35*bell(v);h=.21+3.61*v;
              theta+=2.72*sin(phase*TAU_);
            }else if(profile>2.5 && profile<3.5){
              r+=.33*sin(v*4.7+strand.y+t);
              h=.23+3.63*bell(v)*(.53+.47*strand.z);
            }else if(profile>3.5 && profile<4.5){
              h=.14+4.*v;
              r*=.57+.56*bell(1.-v);
              theta=TAU_*strand.x+t*.62+1.57*bell(v);
            }else if(profile>4.5){
              h=.39+1.73*bell(v)+1.2*phase;
              r+=.37*sin(v*6.+t);
              theta+=3.8*phase;
            }
            vec3 loc=vec3(r*cos(theta),h,r*sin(theta));
            loc.xz+=.033*wind*h;
            float width=(.083+.098*strand.w)*bell(v);
            light=.79*bell(phase)*smoothstep(.0,.21,h);
            return vec4(loc,width);
          }`,
      data:i=>[i/m,hash(127+i),hash(83+i),hash(113+i)],
      specs:{descending:+down,profile},knots:56,spray:detail?137:0,age:.72,speed:.51
    });
  }
  push(t=>{glyph.scale.setScalar(.97+.026*sin(t*1.7))});
}

export function icon(ctx,name){
  const {root,cinematic,push,plane,glint}=ctx
  const code={
    skull:`
        vec2 q=vec2(abs(p.x),p.y);
        float face=max(length((q-vec2(.0,.17))*vec2(1.,1.09))-.77,-q.y-.41);
        float jaw=max(q.x-.46,abs(q.y+.5)-.28);
        float teeth=max(q.y+.59,abs(fract(q.x*4.+.55)-.5)-.07);
        float hole=length(rot(.4)*(q-vec2(.32,.08))*vec2(.87,1.1))-.19;
        float nose=q.x+abs(q.y+.27)*.62-.104;
        float empty=min(teeth,min(hole,nose));
        float d=min(face,jaw);
        col=mix(c0*.18,hue(.73+.19*q.y),smoothstep(-.02,.0,empty));
        col=mix(c0*.38,col,1.-smoothstep(-.03,.0,d));
        a=1.-smoothstep(.032,.048,d);
      `,
    heart:`
        vec2 q=p*1.16;
        float d=length(vec2(q.x,q.y+.24-.72*sqrt(abs(q.x))))-.84;
        col=hue(.37-d*.83+.17*q.y);
        a=1.-smoothstep(-.01,.01,d);
      `,
    clock:`
        float ang=atan(p.x,p.y+.00001);
        float speed=1.+.25*variation;
        float longHand=max(abs((rot(tm*speed)*p).x)-.023,abs((rot(tm*speed)*p).y-.31)-.32);
        float shortHand=max(abs((rot(.144*tm*speed+2.)*p).x)-.04,abs((rot(.144*tm*speed+2.)*p).y-.23)-.23);
        float ticks=ink(fract(ang*12./tau+.5)-.5,.043)*step(.69,r)*step(r,.81);
        float lines=ink(r-.89,.018)+ticks+1.-smoothstep(-.005,.008,min(shortHand,longHand));
        col=hue(.09+.79*lines);a=lines+.41*step(r,.92);
      `,
    mark:`
        float circle=ink(r-.7,.04)+ink(r-.18,.032);
        float mark=step(.49,r)*step(r,.97)*ink(min(abs(p.x),abs(p.y)),.0625);
        a=sat(circle+mark)+.28*step(r,.68);col=hue(.12+.86*(circle+mark));
      `,
    shield:`
        vec2 q=vec2(abs(p.x),p.y);
        float s=max(max(q.x-.66,q.y-.85+.39*q.x),-q.y-.85+.84*q.x*q.x);
        float seam=abs(p.x-.12*sin(7.*p.y));
        col=mix(hue(.64+.17*s+.22*p.y),c2,ink(s+.13,.038));
        a=step(s,.0)*smoothstep(.018,.05,seam);
      `,
    cross:`
        float d=min(max(abs(p.x)-.13,abs(p.y)-.91),max(abs(p.y-.18)-.14,abs(p.x)-.67));
        col=hue(.7-.26*d+.16*sin(4.*tm));
        a=1.-smoothstep(.0,.019,d);
      `
  }[name];
  const item=plane(name==='clock'?3.74:2.63,cinematic?code+`
      float erosion=vapor(uv0*19.+vec2(tm*.24,1.));
      float detail=vein(p*8.+erosion,28.);
      a*=.61*erosion+.31*detail+.28;
      col=mix(col,plasma(.71+detail*.32),.58*detail)*(.27+.84*erosion+.22*detail);
    `:code,root,6);
  item.rotation.x=-.31;
  push((t,wx,wz)=>{
    item.position.set(wx*.025,2.24+.095*sin(t*2.7),.24+wz*.032);
    item.scale.setScalar(name==='heart'?1+.19*pow(.5+.5*sin(6.7*t),6):1+.02*sin(t*2.3));
  });
  if(name==='heart')glint(root,0,2.24,0,4,.27);
}

export function wings(ctx){
  const {hash,root,detail,push,draw,filaments,glint,pool,seal,ribbons,recipe}=ctx
  const phoenix=recipe.wingStyle==='phoenix';
  const {rise}=spanFeathers({recipe,draw,root,detail,hash,filaments});
  if(phoenix){
    ribbons(7,28,(i,f,t,wx,wz,set)=>{
      const a=t*3.8+i*1.81+f*5.2;
      set((i-3)*.33*f+wx*.1*f,2.38-2.27*f,.33*sin(a)*f+wz*.21*f,.19*sin(PI*f));
    },1,1);
  }
  if(recipe.wingStyle!=='boots'){
    const heart=glint(root,0,2.18,0,4.32,.42);
    const crown=seal(root,1.56,false);
    // Both hang on the body between the wings, the ring follows a moment later.
    push(t=>{heart.position.y=2.18+rise(t);crown.position.y=3.12+.05*sin(2.4*t)+rise(t-.13)});
  }
  pool();
}

export function shock(ctx){
  stellarShock(ctx)
  if(ctx.recipe.clockIcon)icon(ctx,'clock')
}
