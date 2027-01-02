import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'

const {sin,cos,pow,PI}=Math

function links(ctx){
  const {colors,density,root,push,pool}=ctx
  const n=28+Math.round(10*density);
  const geo=new T.TorusGeometry(.098,.027,6,13),mat=new T.MeshBasicMaterial({color:colors[1]});
  const mesh=new T.InstancedMesh(geo,mat,n),dummy=new T.Object3D();
  mesh.frustumCulled=false;root.add(mesh);
  const c=new T.Color(colors[2]),b=new T.Color(colors[1]);
  mesh.setColorAt(0,c);
  mat.color.set(0xffffff);
  function at(u,t,wx,wz,to){
    const a=u*9.17+t*1.18;
    return to.set(1.51*cos(a)+wx*.061*u,.58+3.1*u+.27*sin(a+1.23),1.51*sin(a)+wz*.086*u);
  }
  const q=new T.Vector3(),v=new T.Vector3();
  const shade=new T.Color();
  push((t,wx,wz)=>{
    for(let j=0;j<n;++j){
      const f=j/n;
      at(f,t,wx,wz,dummy.position);
      at(f+1/n,t,wx,wz,q);
      v.copy(q).sub(dummy.position);
      dummy.lookAt(q);
      dummy.rotateY(PI/2);if(j%2)dummy.rotateX(PI/2);
      dummy.scale.set(v.length()*6.85,1.21,1.07);
      dummy.updateMatrix();
      mesh.setMatrixAt(j,dummy.matrix);
      mesh.setColorAt(j,shade.copy(b).lerp(c,pow(.5+.5*sin(j*.64-t*3.1),4.)));
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  });
  pool();
}

export function fabric(ctx){
  const {shape,mod,root,cinematic,u,draw,suspension,recipe}=ctx
  const {flag=false,rainbow=false,sheets=1}=shape;
  const count=rainbow&&recipe.doubleRainbow?2:sheets;
  if(flag){
    const pole=new T.Mesh(new T.CylinderGeometry(.051,.086,4.76,9),new T.MeshStandardMaterial({color:0x68401e}));
    pole.position.set(-1.59,2.38,0);root.add(pole);
    const knob=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshStandardMaterial({color:0xffd978}));
    knob.position.set(-1.59,4.77,0);root.add(knob);
  }
  for(let i=0;i<count;i++) {
    const o=draw(new T.PlaneGeometry(1,1,86,18),`
        float x=uv0.x, y=uv0.y;
        if(fabricMode<.5){
          float v=.21+.13*cos(p.x*11.+tm*4.)+.24*y;
          float edge=step(.94,abs(p.y))+step(.964,abs(p.x));
          vec2 b=p*vec2(1.33,1.);
          float emblem=ink(abs(b.x)+abs(b.y)-.54,.034)+ink(length(b)-.29,.025);
          col=hue(v+.62*sat(edge+emblem));
          a=1.;
          if(torn>.1) a*=step(x,.94+.15*noise2d(vec2(y*31.,variation)));
${cinematic?`
          float grime=vapor(p*4.+variation);
          float grain=noise2d(uv0*187.);
          float warp=vapor(vec2(x*19.,y*3.1)+variation);
          float relief=.61+.34*sin(p.x*11.+tm*4.+warp);
          float braid=ink(abs(p.y)-.876,.009)*step(.46,fract(x*120.));
          float edgeFade=1.-smoothstep(.74,.97,x);
          col=mix(c0*.17,c1*.77,sat(.3+grime-.41*warp))*relief*(.56+.38*grain);
          col+=c2*(.57*emblem+.13*sat(edge)+.49*braid)*(.32+.68*warp);
          a*=step(.28,warp+edgeFade);
`:''}
        }else if(fabricMode<1.5){
          vec3 rainbow=.5+.5*cos((y*.81+vec3(.21,-.12,-.45))*tau);
          col=mix(pow(rainbow,vec3(2.2)),c1,.19)+.05;
          a=(1.-pow(abs(p.y),7.))*.81*smoothstep(.0,.13,x)*smoothstep(.0,.13,1.-x);
${cinematic?`
          float grain=vapor(vec2(x*15.,y*3.)+vec2(tm*.15,0.));
          a*=pow(1.-abs(p.y),1.23)*(.22+.53*grain);
          col=mix(col,vec3(.78),.18);
`:''}
        }else{
          float wave=mist(vec2(x*17.+tm,y*1.3));
          float veil=pow(1.-y,1.8);
          float lines=pow(noise2d(vec2(x*155.,tm*1.6)),4.);
          col=hue(.12+.37*veil+.6*wave+.15*cos(x*8.));
          a=(.58+.29*wave+.52*lines)*veil*smoothstep(.0,.05,y)*(1.-pow(abs(p.x),5.));
${cinematic?`
          float glow=vapor(vec2(x*48.+.48*y+tm*.085,y*2.1+tm*.21));
          float particle=noise2d(vec2(x*244.+wave,tm*.37));
          float curtain=pow(glow*particle,1.61);
          float body=exp(-abs(y-.16+.18*glow)*7.);
          col=plasma(.21+.31*wave+.36*curtain+.15*veil+.22*body);
          a*=(.15+.81*curtain+.53*body);
`:''}
        }
      `,{parent:root,order:2+i,vertex:`
        float f=uv.x;
        if(fabricMode<.5){
          float s=sin(11.*f-tm*(2.+.55*length(wind))+uv.y*.7);
          vp.x=-1.59+f*3.47;
          vp.y=2.53+2.01*uv.y+(.16*s-.08)*f;
          vp.z=(wind.y*.09+.39*s)*f;
${cinematic?`
          vp.y+=.087*sin(uv.y*9.+f*4.-tm*5.)*f-.37*f*f/(1.+.43*length(wind));
          vp.z+=.076*cos(uv.y*6.+f*24.-tm*6.)*f+.131*sin(uv.y*7.+f*16.-tm*3.1)*f;
`:''}
        }else if(fabricMode<1.5){
          float theta=(1.-f)*3.14159265;
          float rad=2.35+uv.y*.91+offset*.98;
          vp=vec3(rad*cos(theta),rad*sin(theta)+.16,.22*offset+.11*cos(tm*.7+f*5.));
        }else{
          float theta=f*8.+offset*1.31+tm*.52;
          vp.x=position.x*7.15+wind.x*.16*uv.y;
          vp.y=.53+offset*.51+.58*sin(theta)+3.6*uv.y;
          vp.z=1.28*cos(theta)+.35*sin(2.4*theta)-offset*.48+wind.y*.14*uv.y;
        }
        mv=modelViewMatrix*vec4(vp,1.);
      `,attrs:'uniform float fabricMode,offset,torn;',extra:{fabricMode:u(flag?0:rainbow?1:2),offset:u(i),torn:u(recipe.tornFlag?1:0)}});

    o.frustumCulled=false;
  }
  if(!mod)suspension(root,0,flag?70:110);
}

export function web(ctx){
  const {mod,hash,root,cinematic,detail,push,child,u,draw,filaments,plane,suspension,pillar,recipe}=ctx
  if(recipe.chainLinks){links(ctx);return}
  if(recipe.causticWeb){
    const floor=plane(7.86,`
        // The circular mask is exactly zero outside r=1. Keep neighbouring
        // derivative lanes live for the final antialiased edge.
        if(r>1.+2.*fwidth(r))discard;
        vec2 st=p*5.31+wind*.017;
        float z=mist(st*.71+tm*.24);
        st+=.21*turb*vec2(sin(st.y*2.7+tm*1.1),cos(st.x*1.8-tm*.87));
        st+=.23*vec2(z,mist(st.yx*.97+tm*.16));
        vec2 lattice=floor(st),cell=fract(st);
        float nearCell=8.,nextCell=8.;
        for(int x=-1;x<=1;x++){
          for(int y=-1;y<=1;y++){
            vec2 k=vec2(float(x),float(y));
            float a0=hsh(k+lattice);
            float a1=hsh(k+lattice+vec2(27.5,2.7));
            vec2 warp=.5+.38*sin(tau*vec2(a0,a1)+vec2(.71,-.58)*tm);
            float d=length(k-cell+warp);
            nextCell=min(nextCell,max(nearCell,d));
            nearCell=min(nearCell,d);
          }
        }
        float d=nextCell-nearCell;
        float soft=clamp(.42*fwidth(d),.017,.19);
        float caustic=1.-smoothstep(.0,.058+soft,d);
        vec2 axis=rot(tm*.046)*st;
        float secondary=mist(axis*1.46+tm*.13);
        float light=exp(-d*7.)*(.44+.63*secondary)+.56*caustic;
        float ripple=ink(secondary-.49,.017);
        float shine=light*(.67+.12*z+.43*ripple)+.29*ripple;
        a=(.14+.26*z+.61*shine)*(1.-smoothstep(.51,1.,r));
        col=mix(c0*.26,c1,sat(.27+.77*shine));
        col=mix(col,c2,sat(.69*shine))* (.41+1.23*shine);
      `,root,2);
    floor.rotation.x=-PI/2;floor.position.y=.059;
    const rays=pillar(root,2.46,4.14,.11);
    rays.material.blending=T.AdditiveBlending;
    return;
  }
  if(recipe.starMapWeb){
    const orbit=child();
    // A branching stellar map with depth offsets and an independently
    // turning celestial sphere. The endpoints stay fixed in map space.
    const stars=[[-2.63,1.27,.1],[-1.88,.18,.61],[-1.22,.58,.97],[-.51,.13,.69],
      [.26,.72,.23],[1.14,1.71,-.37],[1.72,.89,-.62],[2.65,.43,-.29],
      [.94,-.44,-.16],[1.59,-1.47,.36],[.21,-.93,.36],[-1.01,-1.68,.67],[-1.48,-.64,.18]];
    const links=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[4,6],[6,7],[6,8],[8,9],[8,10],[3,10],[10,11],[11,12],[12,1]];
    filaments({
      parent:orbit,count:links.length,path:`
          vec4 evaluatePath(float t,float v,out float light){
            vec3 loc=mix(strand.xyz,loomId.xyz,v);
            float hot=exp(-abs(fract(t*.27+strand.w)-v)*14.);
            light=.31+.64*hot;
            return vec4(loc,.024+.021*hot);
          }`,data:i=>[...stars[links[i][0]],hash(i),...stars[links[i][1]],0],
      knots:11,spray:detail?177:0,speed:.47,age:1.13
    });
    const cloud=plane(7.72,`
        float az=atan(p.y,p.x+.0001);
        float arms=sin(az*3.+r*13.-tm*.39);
        vec2 q=rot(r*1.41-.19*tm)*p;
        float s=mist(q*4.86+variation+.12*tm);
        float grain=mist(q*18.6+s*2.1);
        float veil=pow(sat(.47*s+.41*grain+.31*arms),3.);
        float arc=ink(r-.713,.0021)+ink(r-.749,.0017);
        float gauge=ink(fract(az*21.)-.5,.067)*smoothstep(.69,.71,r)*(1.-smoothstep(.73,.74,r));
        float radial=pow(sat(.5+.5*arms),2.);
        float ring=arc*radial+.46*gauge;
        col=mix(c0*.34,c1,.21+.68*grain)+c2*ring*.36;
        a=(.72*veil+.74*ring+.13*grain)*(1.-smoothstep(.54,.91,r));
      `,orbit,2);
    cloud.position.z=-1.38;
    cloud.material.blending=T.AdditiveBlending;
    const points=instancedFromOwned(new T.PlaneGeometry(1,1));
    points.instanceCount=stars.length;
    points.setAttribute('starLocation',new T.InstancedBufferAttribute(new Float32Array(stars.flat()),3));
    const lights=draw(points,`
        float hot=exp(-156.*r*r);
        float halo=exp(-8.*r);
        float u=exp(-84.*abs(p.x)-4.5*abs(p.y));
        float v=exp(-116.*abs(p.y)-3.6*abs(p.x));
        float light=hot+halo+.57*u+.74*v;
        col=mix(c1,c2,sat(.13+1.21*light))*(.62+1.83*light);
        a=light*(1.-smoothstep(.66,.93,r));
      `,{parent:orbit,order:5,vertex:`
        float pulse=.5+.5*sin(tm*2.3+starLocation.x*3.93);
        mv=modelViewMatrix*vec4(starLocation,1.);
        mv.xy+=position.xy*(.91+.91*pulse)*length(modelViewMatrix[0].xyz);
      `,attrs:'attribute vec3 starLocation;'});
    lights.material.blending=T.AdditiveBlending;lights.frustumCulled=false;
    orbit.position.y=2.48;
    push(t=>{orbit.rotation.y=.35*sin(.54*t)});
    return;
  }
  const trap=!!recipe.netTrap;
  const cloth=draw(new T.PlaneGeometry(4.6,4.6,45,45),`
      float phi=atan(p.y,p.x+.00001)*1.909859;
      float d=(fract(phi+.5)-.5);
      float lines=ink(d*max(.1,r),.008);
      float silk=ink(fract(r*9.-d*d+.5)-.5,.037);
      if(net>.1){
        vec2 mesh=fract(p*5.)-.5;
        silk=ink(mesh.x,.04);
        lines=ink(mesh.y,.04);
      }
      float glitter=pow(.5+.5*sin(p.x*4.+p.y*6.-tm*2.),9.);
      a=sat(lines+silk)*(.62+.37*glitter)*(1.-smoothstep(.93,1.,r));
      col=hue(.65+.35*glitter);
${cinematic?`
      float highlights=pow(vapor(p*11.-tm*.09),9.);
      float beads=length(vec2(d*.35,fract(r*9.+.5)-.5));
      float pearl=exp(-beads*26.)*smoothstep(.24,.74,glitter);
      float dew=exp(-beads*72.)*smoothstep(.52,.89,glitter);
      float cut=smoothstep(.03,.13,r)*(1.-smoothstep(.83,.97,r));
      a*=.47+.41*mist(p*3.4+.12*tm)+.56*highlights;
      a+=cut*(.72*pearl+.51*dew);
      col=plasma(.32+.41*glitter+highlights+.43*pearl+dew);
`:''}
    `,{parent:root,order:2,vertex:`
      vp.z+=.24*sin(tm*2.+position.x*2.)*cos(position.y*2.+tm)+.021*wind.y;
      vp.x+=.056*wind.x*uv.y;
      mv=modelViewMatrix*vec4(vp,1.);
    `,attrs:'',extra:{net:u(trap?1:0)}});

  cloth.position.y=2.34;cloth.rotation.x=-.19;cloth.rotation.z=trap?.72:.09;
  if(!mod)suspension(root,0,85);
}
