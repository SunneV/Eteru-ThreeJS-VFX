import type {RenderNode} from '../../core/renderNode.js'
import * as T from 'three'
import {slashPath,flightPath,streamPath} from './trajectories.js'
import {forgedWeapon,fletchedArrow} from './munition.js'
import {telegraph} from './sigils.js'

const {sin,cos,pow,PI,abs,max,sqrt}=Math

export function fractures(ctx){
  const {shape,colors,seed,density,mod,tau,hash,ease,wrap,root,cinematic,detail,push,child,opacity,plane,glint,waves,ribbons,suspension,recipe}=ctx
  const {quake=false}=shape,vertical=!!recipe.verticalCrack;
  const g=child();
  if(vertical){g.rotation.x=PI*.41;g.position.y=2.36}
  const n=recipe.twinCrack?2:5+seed%4;
  ribbons(2*n,14,(i,u,t,wx,wz,set,j)=>{
    const branch=i>=n,s=i%n;
    const cycle=wrap(t,3.66,.25),f=ease(cycle*4);
    const a=s*tau/n+.5*hash(s+7),r=(branch?.43+.57*u:u);
    const split=branch?.57*u:0;
    const twirl=(hash((branch&&j?i:s)*65+((branch?6:0)+j))-.5)*.55*sin(r*PI);
    const d=(1.72+.65*hash(s))*r;
    const thickness=(1-r)*(.088+.065*hash(i))*(branch?.65:1);
    set(d*cos(a+split+twirl),.041+.01*sin(t+2*s),d*sin(a+split+twirl),thickness,ease((f-r)*9)*(1-ease((cycle-.8)*5)));
  },1,2,g);
  if(cinematic){
    const nicks=plane(5.73,`
        float open=smoothstep(.07,.38,fract(tm/3.66+.25));
        float keep=1.-smoothstep(.84,1.,fract(tm/3.66+.25));
        float m=vapor(p*9.+variation);
        float split=vein(p*6.2+1.25*m,45.);
        float rough=vein(p*17.+.5*m,57.);
        float grains=noise2d(p*129.);
        float fault=(split+.47*rough)*smoothstep(.21,.56,m);
        a=(fault+.29*m)*keep*(1.-smoothstep(.022,.94*open+.06,r));
        col=mix(vec3(.01,.008,.006),plasma(.35+.37*m+grains*.26),max(.01,fault));
      `,g,1);
    nicks.rotation.x=-PI/2;nicks.position.y=.02;
    if(!mod)suspension(g,0,175);
  }else if(!mod){suspension(g,0,90)}
  const spark=glint(g,0,.14,0,2.8,.7);
  push(t=>{opacity(spark,.35+.55*ease(wrap(t,3.66,.25)*4)*(1-ease((wrap(t,3.66,.25)-.72)*4)));});
  if(!mod&&!vertical&&quake)waves(2,2.48,2.36);
  if(quake){
    const n=Math.max(9,Math.round((cinematic?115:40)*density)),geo=new T.DodecahedronGeometry(1,cinematic&&detail?1:0);
    if(cinematic){
      const attr=geo.attributes.position;
      for(let i=0;i<attr.count;i++){
        const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
        const warp=.86+.19*sin(7.31*x-4.3*y+6.84*z);
        attr.setXYZ(i,x*warp,y*warp,z*warp);
      }
      geo.computeVertexNormals();
    }
    const rocks=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:colors[0],flatShading:true,roughness:.83}),n);
    const dummy=new T.Object3D();
    for(let i=0;i<n;++i)rocks.setColorAt(i,new T.Color(colors[0]).lerp(new T.Color(colors[2]),hash(i)*.5));
    rocks.material.color.set(0xffffff);rocks.frustumCulled=false;root.add(rocks);
    push((t,wx,wz)=>{
      for(let i=0;i<n;++i){
        const a=tau*i/n+t*.06,r=.51+hash(i)*1.52,f=wrap(t,1.73,hash(i+22)),h=4*f*(1-f);
        const s=cinematic?.019+.38*pow(hash(i+4),4):.11+.29*hash(i+4);
        dummy.position.set(r*cos(a)+wx*.029*h,h*(1.22+1.94*hash(i+5))-.31,r*sin(a)+wz*.029*h);
        dummy.rotation.set(i+t,f*3,2*t+i);
        dummy.scale.set(s*.8,s,s*.86);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
      }
      rocks.instanceMatrix.needsUpdate=true;
    });
  }
}

export function lightning(ctx){
  const {turbulence,mod,tau,hash,root,detail,opacity,glint,waves,ribbons,recipe}=ctx
  const horizontal=!!recipe.horizontalLightning,ground=!!recipe.groundLightning
  const n=mod?1:recipe.quadLightning?4:2
  const main=n*(mod?3:6),stride=detail?32:16,knots=stride+1
  const points=new Float32Array(n*knots*3)
  // Keep the original precision until the final position and stroke writes.
  const trunkOffset=new Float64Array(n*knots*2)
  const origins=new Uint16Array(main*knots),branchData=new Float64Array(main*knots*5)
  const zig=(a,k,t)=>hash(a*169+k*253+t*31)-.5
  const shock=glint(root,horizontal?2.36:0,ground?.14:horizontal?2.06:.31,0,3.8,.78)
  let lastTime,lastX,lastZ,lastStep
  // Rebuild by absolute step, including backwards seeks. Branch geometry,
  // width and opacity stay constant until the next 7 Hz discharge.
  function discharge(step){
    opacity(shock,.36+.56*hash(step+8))
    for(let i=0;i<main;i++){
      const trunk=i%n,branch=i>=n,seed=hash(i+step)
      const first=trunk*knots,origin=2+Math.floor(seed*(stride-5))
      const angle=i*2.7+step,c=cos(angle),s=sin(angle)
      for(let j=0;j<knots;j++){
        const f=j/stride,arc=sin(PI*f),index=i*knots+j
        if(!branch){
          const weight=arc*turbulence
          trunkOffset[index*2]=(zig(i,j,step)*.83+.44*sin(9*f+step+i))*weight
          trunkOffset[index*2+1]=(zig(i+2,j,step)*.94+.34*cos(9*f+step+i))*weight
        }
        origins[index]=(first+(branch?origin:j))*3
        const k=branch?f*(.65+1.36*seed):0,offset=index*5
        branchData[offset]=c*k+(branch?.5*zig(i,j,step)*turbulence*arc:0)
        branchData[offset+1]=ground?0:k*.66
        branchData[offset+2]=s*k+(branch?.7*zig(i+8,j,step)*turbulence*arc:0)
        branchData[offset+3]=(branch?.073*(1-f):trunk===0?.207:.126)*(.88+.43*hash(j+step+2))
        branchData[offset+4]=(.58+.39*seed)*(branch?1-f*.65:1)
      }
    }
  }
  function prepare(t,wx,wz){
    if(t===lastTime&&wx===lastX&&wz===lastZ)return
    const step=Math.floor(t*7),changed=step!==lastStep
    if(changed)discharge(step)
    lastStep=step;lastTime=t;lastX=wx;lastZ=wz
    // Wind and azimuth remain continuous between discharges.
    for(let i=0,v=0,k=0;i<n;++i){
      const phi=tau*i/n+sin(t*.72),c=cos(phi),s=sin(phi)
      for(let j=0;j<knots;++j){
        const f=j/stride,dx=trunkOffset[k++],dz=trunkOffset[k++]
        const spread=(i===0?0:1.55)*(recipe.evenLightningSpread?1:f)
        points[v++]=horizontal?5.4*(f-.5):dx+spread*c+wx*.046*f
        points[v++]=ground?.12+.06*abs(dx):horizontal?2.12+dx+.36*i:5.63*f
        points[v++]=spread*s+dz+wz*.052*f+(ground?5.1*(f-.5):0)
      }
    }
    return changed?'full':'positions'
  }
  function sample(i,_f,_t,_wx,_wz,set,j){
    const index=i*knots+j,p=origins[index],b=index*5
    set(points[p]+branchData[b],points[p+1]-branchData[b+1],points[p+2]+branchData[b+2],
      branchData[b+3],branchData[b+4])
  }
  ribbons(main,stride,{prepare,sample},mod?.69:1)
  if(!horizontal&&!mod)waves(2,2.52,1.94)
}

export function cuts(ctx){
  const {hash,ease,wrap,root,attach,cinematic,detail,push,child,filaments,opacity,glint,recipe}=ctx
  const x=!!recipe.crossSlash||!!recipe.flurrySlash,claws=!!recipe.clawSlash,jabs=!!recipe.jabSlash;
  const ring=!!recipe.ringSlash,vertical=!!recipe.verticalSlash;
  const n=recipe.flurrySlash?16:claws||recipe.tripleJab?3:x?2:1;
  const period=recipe.slowSlash?1.74:1.28+hash(22)*.39;
  const pivot=child();
  pivot.position.y=2.27; pivot.rotation.x=ring?.12:claws?.09:.26;
  const tracking=n===1&&!recipe.noSlashTrack?attach():null;
  const scale=recipe.wideSlash?1.22:claws?.61:recipe.flurrySlash?.39:1;
  const whip=!!recipe.whipSlash;
  const loopArc=ring||!!recipe.loopSlash;
  const angle=j=>recipe.flurrySlash?j*1.168:vertical?1.39:claws?.84:x?(j?-.76:.76):whip?.14:.39+hash(15)*.27;
  const layers=recipe.flurrySlash?2:detail?5:3;
  filaments({
    parent:pivot,path:slashPath,count:layers*n,knots:detail?94:60,solids:n,
    spray:recipe.flurrySlash?860:495,age:.61,speed:whip?1.14:2.26,
    data:i=>{
      const j=i%n,band=Math.floor(i/n);
      return [angle(j),recipe.flurrySlash?.164*(j%5)+.011*Math.floor(j/5):(claws?.04*j:.164*j),band,hash(i+76),j,0,0,0];
    },
    specs:{period,looping:+!!recipe.loop,thrust:+jabs,claws:+claws,loopArc:+loopArc,whip:+whip,
      storm:+!!recipe.flurrySlash,crescent:+!!recipe.crescentSlash,thickness:scale,heightStep:0}
  });
  // CPU side only samples the leading edge for user-attached emitters.
  if(tracking){
    const theta=angle(0), tip=new T.Vector3();
    const position=(f,u,t,to)=>{
      const travel=ease(f/.56);
      const sweep=(-.82+travel*1.68-u*.91)*PI;
      let x=sin(sweep)*2.58,z=cos(sweep)*2.58,y=0;
      if(jabs){x=6.28*(travel-.5)-u*2.83;y=.09*sin(u*6);z=.49*sin(t*5+u)}
      if(whip){x=(travel-.49)*2.1+2.67-5.73*u;z=.67*sin(u*10-t*5);y=1.17*sin(u*8.15-t*6.6)*sin(2.84*u)}
      if(recipe.crescentSlash){x=sin((.5-u)*2.73)*2.36;y=cos((.5-u)*2.73)*2.53-1.6;z=3-5.4*ease((f-.32)/.68)}
      if(loopArc)to.set(x,.27*sin(sweep*2),z);
      else to.set(x*cos(theta)-y*sin(theta),x*sin(theta)+y*cos(theta),z);
      to.applyQuaternion(pivot.quaternion).add(pivot.position);
    };
    push(t=>{
      const f=recipe.loop?wrap(t,period,.271):t/period+.271;
      position(f,0,t,tracking.point);position(f,.01,t,tip);
      tracking.back.copy(tip).sub(tracking.point).normalize();
      tracking.strength=ease((f-.035)/.195)*(1-ease((f-.54)/.54))*.76;
    });
  }
  const burst=glint(pivot,0,0,.2,3.72,.69);
  if(cinematic&&tracking){
    const edge=glint(root,0,0,0,2.1,1.3);
    push(t=>{edge.position.copy(tracking.point);opacity(edge,tracking.strength*(.82+.17*sin(t*16.1)))});
  }
  push(t=>{opacity(burst,pow(sin(PI*wrap(t,period,.12)),8))});
}

function armament(ctx,parent,hammer=false){
  const {detail,draw,recipe}=ctx
  return forgedWeapon(draw,parent,recipe,detail,hammer);
}

export function projectiles(ctx){
  const {shape,style,density,mod,tau,fract,hash,clamp,ease,wrap,root,attach,cinematic,detail,push,child,draw,filaments,opacity,glint,waves,ribbons,core,recipe,group}=ctx
  const sword=!!recipe.swordProjectile;
  const {fall=false}=shape,arrow=!!recipe.arrowProjectile;
  const many=!!recipe.showerProjectiles;
  const m=many?Math.max(3,Math.round(9*density)):(recipe.projectileCount??1);
  const period=fall?1.39+hash(23):2.32+hash(47)*.44;
  const size=sword?(many?.53:recipe.largeSword?1.21:.91):(many?.37:1)*(arrow?1.05:recipe.largeBoulder?.82:.57);
  const targets=Array.from({length:m},()=>new T.Object3D());
  const carrier=targets[0],parts=[];
  let arrowBody=null;
  {
    if(sword){
      armament(ctx,carrier,!!recipe.hammerWeapon);
    }else if(arrow){
      arrowBody=fletchedArrow(draw,carrier,recipe,detail);
    }else{
      const o=core(carrier,recipe.slimCore?.57:.87,{black:recipe.darkCore?1:0});
      if(recipe.elongatedCore)o.scale.x=1.84;
    }
  }
  // One instance buffer per component, regardless of shower density.
  if(m>1){
    for(const obj of [...carrier.children]){
      obj.updateMatrix();
      const mesh=new T.InstancedMesh((obj as RenderNode).geometry,(obj as RenderNode).material,m);
      mesh.renderOrder=obj.renderOrder;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(mesh);carrier.remove(obj);
      parts.push({mesh,local:obj.matrix});
    }
  }
  root.add(carrier);
  const star=glint(carrier,arrow?.33:0,0,0,arrow?1.38:3.58,arrow?.23:.51);
  const tracking=m===1?attach():null;
  const soloFlight=tracking&&shape.flightAnchor&&!mod;
  if(soloFlight)carrier.name='Flight anchor';
  const bounce=!!recipe.reboundPath,lead=recipe.heavyTripleMeteor?-3.8:(recipe.flatProjectile||sword)?.08:1.95;
  const local=new T.Matrix4();
  function path(i,f,wx,wz,to){
    if(fall){
      const spread=many?hash(i)*3.9-1.95:0;
      const length=6.1+hash(i+4)*.68;
      const far=(reach-1)*max(0,.88-f);
      to.set(spread+(f-.9-far)*lead+wx*f*.091,length*(1-f+far),wz*f*.105+(many?3.4*hash(i+93)-1.7:0));
      if(recipe.ringMeteor)to.set(1.75*cos(i*tau/m),length*(1-f),1.75*sin(i*tau/m));
    }else{
      const h=bounce?abs(sin(tau*f*1.5))*(2.99-.89*f)-.9:sin(PI*f)*(1.12+.55*hash(i+7));
      const offset=m>1?(hash(i+8)-.5)*2.21:0;
      to.set((f-.5)*6.92*reach,1.31+offset+h+.018*wx*f,.41*sin(tau*f)+wz*f*.11+offset*.55);
    }
  }
  const p1=new T.Vector3();
  const recycle=!!(recipe.loop||m>1||mod),reach=recipe.take?.reach??1;
  const contact=fall?.41:recipe.earlyContact?.42:.79;
  const distanceAtHit=fall?.88:.89;
  const phase=(i,t)=>{
    if(recycle)return wrap(t,period,.47+i*(recipe.ringMeteor?.021:.61803));
    const p=t/period;
    if(bounce)return p<.19666667?p/.59:p<.86333333?1/3+(p-.19666667)*.5:2/3+(p-.86333333)/.41;
    const r=clamp(p/contact);
    return (r*.82+.18*r*r)*distanceAtHit+max(p-contact,0)*1.3;
  };
  const flight=new T.Vector3(1,0,0);
  // At handoff the visible arrow takes the nocked shaft's length and its
  // tip sits on the grip socket. Fade into the authored curve over launch.
  // Standalone playback, looping showers and impacts keep their own scale.
  let handoff=0,authoredScale=0;
  if(arrowBody&&soloFlight&&!recycle){
    arrowBody.geometry.computeBoundingBox();
    const {min:tail,max:tip}=arrowBody.geometry.boundingBox;
    const length=.96/(tip.x-tail.x);
    group.userData.setArrowRelease=active=>{
      const weight=active?handoff:0;
      carrier.scale.setScalar(authoredScale+length*weight);
      arrowBody.position.x=-tip.x*weight;
      star.position.x=.33*(1-weight);
    };
  }
  push((t,wx,wz)=>{
    for(let i=0;i<m;i++){
      const f=phase(i,t);
      path(i,f,wx,wz,targets[i].position);path(i,f+.001,wx,wz,p1);
      p1.sub(targets[i].position);
      targets[i].quaternion.setFromUnitVectors(flight,p1.normalize());
      targets[i].scale.setScalar(size*(.001+ease(f*7)*(1-ease((f-.83)*5.99))));
      if(arrowBody&&soloFlight&&!recycle){
        handoff=1-ease(f*7);
        authoredScale=carrier.scale.x;
        arrowBody.position.x=0;
        star.position.x=.33;
      }
      if(tracking){
        tracking.point.copy(targets[i].position);
        tracking.back.copy(p1).normalize().negate();
        tracking.strength=targets[i].scale.x*(arrow?.85:1.55);
      }
      if(m>1){
        targets[i].updateMatrix();
        for(const part of parts)part.mesh.setMatrixAt(i,local.multiplyMatrices(targets[i].matrix,part.local));
      }
    }
    for(const part of parts)part.mesh.instanceMatrix.needsUpdate=true;
    opacity(star,.84+.11*sin(t*11));
  });
  const tail=detail?(many?4:7):3;
  filaments({
    path:flightPath,count:m*tail,spray:many?550:330,age:fall?.43:.76,speed:fall?2.36:.83,knots:52,
    specs:{period,reach,gravity:+fall,lean:lead,tipSize:size,bodyWidth:arrow?.21:sword?.39:.89,
      circle:+!!recipe.ringMeteor,contact,recycle:+recycle,rebound:+bounce,distanceAtHit,tailLife:arrow?.58:.54,shaft:+arrow},
    data:i=>{
      const j=i%m,k=Math.floor(i/m);
      const h=fall?6.1+hash(j+4)*.68:1.12+.55*hash(j+7);
      const off=fall?(many?hash(j)*3.9-1.95:0):m>1?(hash(j+8)-.5)*2.21:0;
      const x=recipe.ringMeteor?1.75*cos(j*tau/m):off;
      const z=recipe.ringMeteor?1.75*sin(j*tau/m):many?3.4*hash(j+93)-1.7:0;
      return [j*(recipe.ringMeteor?.021:.61803),h,x,z,k,hash(i+3),hash(i+6),0];
    }
  });
  if((cinematic||style==='natural')&&fall&&m===1){
    // A discrete secondary event follows the terminal point of each descent.
    const blast=child(),flare=glint(blast,0,.36,0,6.7,1.17);
    waves(2,2.9,period,false,blast);
    const burst=ribbons(Math.round(31*density),14,(i,q,t,wx,wz,set)=>{
      const u=(recycle?fract(phase(0,t)+.12):clamp(t/period-contact));
      const travel=clamp(2.72*u-.26*q);
      const theta=hash(i+19)*tau;
      const r=(.69+hash(i+41)*1.69)*sqrt(travel);
      const h=.07+travel*(1.-travel)*(1.37+hash(i+67)*5.3);
      set(cos(theta)*r+wx*.041*travel,h,sin(theta)*r+wz*.041*travel,.105*(1.-q)*sin(PI*travel),1.-travel);
    },1,0,blast);
    push((t,wx,wz)=>{
      const f=(recycle?fract(phase(0,t)+.12):clamp(t/period-contact));
      path(0,.92,wx,wz,blast.position);
      blast.position.y=.02;
      blast.visible=(recycle||t/period>=contact)&&f<.57;
      burst.visible=f<.48;
      opacity(flare,pow(1.-f,9.)*1.33);
      const wave=blast.children[1],second=blast.children[2];
      for(let i=0;i<2;++i){
        const q=clamp(f*1.8-i*.158);
        (i?second:wave).scale.setScalar(.03+sqrt(q));
        opacity(i?second:wave,sin(PI*q));
      }
    });
  }else if(fall&&!many)waves(1,2.65,period);
}

export function trail(ctx){
  const {density,tau,hash,root,attach,push,child,draw,filaments,opacity,glint,pool,recipe}=ctx
  if(recipe.slashTrail){cuts(ctx);return}
  if(recipe.projectileTrail){projectiles(ctx);return}
  if(recipe.weaponTrail){
    const grip=child();
    armament(ctx,grip);
    const tracking=attach();
    filaments({
      parent:grip,path:`
          vec4 evaluatePath(float t,float v,out float light) {
            float q=fract(t*.47+strand.y);
            float a=strand.x+v*5.87+q*6.28;
            float radius=.17+.12*bell(v)+.051*sin(7.*v-t+strand.x);
            vec3 p=vec3(-1.56+1.87*v,radius*cos(a),radius*sin(a));
            light=bell(q)*(.43+.41*strand.w);
            return vec4(p,bell(v)*.09);
          }`,count:8,data:i=>[i*tau/8,hash(i+1),hash(i+3),hash(i+66)],
        spray:190,age:.78,speed:.42,knots:40
    });
    const tip=glint(grip,.37,0,0,1.43,.57);
    push(t=>{
      grip.position.set(.9,3.8+.14*sin(t*1.6),.21);grip.rotation.z=.93;
      grip.rotation.x=.38*sin(1.7*t);grip.scale.setScalar(1.56);
      tracking.point.set(-1.17,0,0).applyQuaternion(grip.quaternion).add(grip.position);
      tracking.back.set(1,0,0).applyQuaternion(grip.quaternion);
      tracking.strength=.72;
      opacity(tip,.39+.28*sin(3.21*t));
    });
    pool(4.01);
    return;
  }
  if(recipe.telegraphTrail){
    telegraph({draw,filaments,root,push,recipe});
    return;
  }
  const arc=!!recipe.archedTrail;
  const floor=!!recipe.groundedTrail;
  const n=Math.max(2,Math.round(5*density));
  filaments({
    path:streamPath,count:n,knots:78,spray:218,age:.85,speed:.58,
    data:i=>[i*tau/n,hash(i+177),i,hash(i+12)],
    specs:{period:recipe.duration||2,looping:+!!recipe.loop,grounded:+floor,arched:+arc,reversePath:+!!recipe.reverseTrail}
  });
}
