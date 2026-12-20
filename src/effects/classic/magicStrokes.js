import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'

export function createStrokes({recipe,style,density,mod,shape,hash,root,cinematic,lod,detail,push,u,draw}){
  function ribbons(n,count,motion,weight=1,skin=0,parent=root) {
    const path=typeof motion==='function'?motion:motion.sample
    const prepare=motion.prepare
    // Refine analytical paths without moving indexed lightning joints or
    // shifting the seeded branches of a crack.
    if(!shape.fixedKnots&&count>=20){
      const ratio=detail?(cinematic&&lod===0?1.57:1.12):lod===3?.48:.73;
      count=Math.max(14,Math.ceil(count*ratio));
    }
    // Two vertices per knot, with shared positions and opposite edge signs.
    const len=(count+1)*n*2, pos=new Float32Array(len*3), tangent=new Float32Array(len*3);
    const uv=new Float32Array(len*2),data=new Float32Array(len*2),indices=[];
    const geometry=new T.BufferGeometry();
    for(let i=0,l=0;i<n;i++){
      for(let j=0;j<=count;j++,l+=2){
        uv[2*l]=uv[2*l+2]=j/count;uv[2*l+3]=1;
        if(j<count)indices.push(l,l+1,l+2,l+1,l+3,l+2);
      }
    }
    geometry.setIndex(indices);
    const attr=(name,array,k)=>geometry.setAttribute(name,new T.BufferAttribute(array,k).setUsage(T.DynamicDrawUsage));
    attr('position',pos,3);attr('normal',tangent,3);attr('uv',uv,2);attr('stroke',data,2);
    const strip=draw(geometry,`
      float d=abs(p.y);
      float pixel=clamp(.53*fwidth(p.y),.011,.23);
      float hard=mix(.14,.28,mode);
      float shine=1.-smoothstep(hard-pixel*.43,hard+.12+pixel*.41,d);
      float rim=1.-smoothstep(.25,.65,d);
      float glow=pow(max(0.,1.-d),1.6);
      float flick=.08*sin(tm*6.-uv0.x*32.);
      col=hue(.21+.48*rim+.37*shine+flick);
      a=shine*.71+rim*.28+glow*.92;
      if(skin>.5 && skin<1.5){
        float v=.33+.43*uv0.y+.1*sin(tm*3.-p.x*8.);
        col=hue(v+.32*ink(uv0.y-.845,.043));
        a=(1.-smoothstep(.8,1.,d))*(.12+uv0.y+.29*mode);
      }else if(skin>1.5){
        col=mix(c0*.24,hue(1.-d*2.),shine);
        a=1.-smoothstep(.68,.92,d);
      }
${cinematic?`
      vec2 along=vec2(uv0.x*6.-tm*2.7+variation,uv0.y*4.);
      float roll=vapor(along+vec2(.26*tm,1.3));
      float fiber=vapor(vec2(uv0.x*11.-tm*5.,uv0.y*19.+roll*3.1*turb));
      float bias=.88+.16*sin(uv0.x*8.+tm*5.)+.16*roll;
      float abrasion=pow(sat(1.-roll),2.);
      float off=p.y+(roll-.5)*.21*turb;
      float width=clamp(fwidth(off)*.58,.012,.22);
      ${detail?`
      float gust=noise2d(vec2(uv0.x*27.-tm*6.+variation,uv0.y*11.+fiber*1.21));
      float silk=ink(off-.27-.14*(roll-.5)-.08*(gust-.5),width+.014);
      float rimGrain=exp(-abs(fiber*.71+gust*.29-.51)*34.);
      `:'float gust=roll,silk=0.,rimGrain=0.;'}
      float hair=ink(off,width+.021);
      float vein1=ink(off+(.25-.11*roll),width+.012);
      float vein2=ink(off-(.41+.085*roll),width);
      float tail=pow(sat(1.-d),1.5);
      float wash=sat(1.4*tail-.4+fiber*.8)*smoothstep(.25,.68,roll);
      if(skin<.5){
        float filaments=ink(fiber-.54,.021)*tail;
        float energy=hair*.81+.21*vein1+.14*vein2+.76*exp(-abs(off)*9.)+.51*wash+.39*filaments;
        energy+=.22*silk*gust+.33*rimGrain*tail;
        a=energy*bias*(1.-smoothstep(.75,1.,d));
        col=plasma(.17+.65*energy+.31*hair+.19*fiber);
      }else if(skin<1.5){
        float spine=off-.59;
        float rimLit=ink(spine,.025+width);
        float tendril=ink(spine+.113+.03*roll,width)*.75;
        float fold=ink(spine+.67+.1*roll,width)*.34*smoothstep(.26,.65,fiber);
        float padding=smoothstep(-1.,.51,off)*(1.-smoothstep(.62,1.,off));
        float soot=smoothstep(.12,.94,fiber)*padding;
        float pulse2=exp(-abs(spine)*9.);
        float flow=exp(-abs(fiber-.57)*46.)*padding;
        float arc=ink(spine+.26+.072*gust+.09*fiber,width)*(.28+.73*gust);
        float heat=.32*wash+.22*flow+.39*soot+.59*pulse2+rimLit+.27*tendril+.22*fold;
        heat+=.3*arc+.19*rimGrain*padding;
        col=plasma(.91*heat*bias+.15+.09*roll);
        a=(.26*wash+soot+.61*pulse2+.39*flow+rimLit+.6*tendril+fold+.37*arc)
           *(.72+.49*roll)*(1.-smoothstep(.79,1.,d));
      }else{
        float split=abs(off)+.31*(fiber-.53);
        float depth=1.-smoothstep(.03,.61,split);
        float lava=exp(-split*split*70.)*smoothstep(.21,.57,roll);
        float heat=exp(-abs(split-.41)*22.)*.61*roll;
        col=mix(vec3(.006,.004,.003),plasma(.41*roll+.9*lava+.66*heat),sat(lava+.58*heat));
        a=sat(depth+heat+.28*wash)*(1.-smoothstep(.72,.93,d));
      }
`:''}
${!cinematic&&style!=='toon'?`
      float twine=noise2d(vec2(uv0.x*13.-tm*4.+variation,p.y*5.));
      float peel=ink(p.y+.32+.1*(twine-.5),.016+pixel);
      float braid=ink(p.y-.52+.17*(twine-.5),.021+pixel);
      col+=c2*(.22*peel+.14*braid)*(.37+twine);
      a*=.83+.28*twine;
`:''}
    `,{parent,order:4,vertex:`
      vec2 delta=(modelViewMatrix*vec4(normal,0.)).xy;
      vec2 side=vec2(-delta.y,delta.x)/max(.00001,length(delta));
      mv.xy+=side*stroke.x*length(modelViewMatrix[0].xyz);
      vis=stroke.y;
    `,attrs:'attribute vec2 stroke;',extra:{skin:u(skin)}});
    strip.frustumCulled=false;
    let offset,refreshStroke;
    function write(x,y,z,width,value=1){
      pos[offset*3]=pos[offset*3+3]=x;
      pos[offset*3+1]=pos[offset*3+4]=y;
      pos[offset*3+2]=pos[offset*3+5]=z;
      if(!refreshStroke)return
      data[offset*2]=-(data[offset*2+2]=width*weight*(cinematic?(skin===1?1.21:1.55):1));
      data[offset*2+1]=data[offset*2+3]=value;
    }
    push((t,wx,wz)=>{
      const change=prepare?prepare(t,wx,wz):'full'
      if(!change)return
      refreshStroke=change==='full'
      offset=0;
      for(let i=0;i<n;i++){
        for(let j=0;j<=count;j++,offset+=2)path(i,j/count,t,wx,wz,write,j);
      }
      for(let i=0,k=0;i<n;++i)for(let j=0;j<=count;j++,k+=6) {
        const a=j? k-6:k,b=j===count?k:k+6;
        for(let c=0;c<3;c++)tangent[k+c]=tangent[k+c+3]=pos[b+c]-pos[a+c];
      }
      geometry.attributes.position.needsUpdate=geometry.attributes.normal.needsUpdate=true;
      if(refreshStroke)geometry.attributes.stroke.needsUpdate=true;
    });
    const cinders=shape.cinders
    if(cinders&&(!shape.wingOnly||recipe.wingStyle))suspension(parent,cinders.style,cinders.count,strip)
    return strip;
  }

  // Persistent instanced cinders. A deterministic knot sample anchors each fleck
  // to the moving edge, including reverse playback and export at arbitrary times.
  function suspension(parent,styleCode,count,strip=null) {
    if(!cinematic||mod)return;
    const total=Math.max(32,Math.round(count*density));
    const geometry=instancedFromOwned(new T.PlaneGeometry(1,1));
    geometry.instanceCount=total;
    const flash=new Float32Array(total*4), origin=new Float32Array(total*4);
    for(let i=0;i<flash.length;i++)flash[i]=hash(i+526);
    geometry.setAttribute('flash',new T.InstancedBufferAttribute(flash,4));
    geometry.setAttribute('birth',new T.InstancedBufferAttribute(origin,4).setUsage(T.DynamicDrawUsage));
    const embers=draw(geometry,`
      float z=exp(-14.*p.x*p.x*(1.-.33*p.y)-3.*p.y*p.y);
      float heart=exp(-57.*p.x*p.x-8.*p.y*p.y);
      float flicker=.86+.14*sin(tm*13.+uv0.y*7.+vp.x*18.);
      a=(z*.92+heart*.85)*flicker*(1.-smoothstep(.76,1.,r));
      col=plasma(.37+.39*z+.56*heart+.11*vis);
    `,{parent,order:6,vertex:`
      float phase=fract(tm*(.41+flash.w*.38)+flash.x);
      float ang=6.283185*(flash.y+tm*.041);
      float size=.009+pow(flash.z,3.)*.039;
      float flashRate=sin(phase*3.141592);
      vec3 direction=vec3(cos(ang),flash.z-.32,sin(ang));
      vec3 loc=birth.xyz;
      if(profile<.5){
        float rr=.51+flash.w*1.69;
        loc=vec3(cos(ang)*rr,.06+4.12*phase,sin(ang)*rr);
        loc.xz+=wind*.14*phase*phase+vec2(sin(phase*19.+variation),cos(phase*13.+variation))*.11;
        direction.y=1.79;
        vis=flashRate*flashRate*(.42+.5*sin(tm*5.+flash.x*198.));
      }else if(profile<1.5){
        float elev=flash.w*2.-1.;
        float radius=2.14+.16*sin(phase*13.8);
        loc=radius*vec3(sqrt(max(.0,1.-elev*elev))*cos(ang),elev,sqrt(max(.0,1.-elev*elev))*sin(ang));
        loc.xz+=wind*.013*phase;
        vis=flashRate*flashRate;
      }else{
        float age=phase*phase;
        float space=profile<2.5?1.32:.79;
        loc+=direction*(.017+age*space);
        loc.xz+=.043*wind*age;
        loc.y+=age*(.57-.92*phase);
        vis=birth.w*(1.-age)*(.36+.85*flash.w);
      }
      vec2 lateral=(modelViewMatrix*vec4(direction,0.)).xy;
      lateral/=max(.0001,length(lateral));
      vec2 front=vec2(-lateral.y,lateral.x);
      float lengthAxis=profile<1.5?1.28:(1.6+4.8*flash.w);
      mv=modelViewMatrix*vec4(loc,1.);
      mv.xy+=(front*position.x+lateral*position.y*lengthAxis)*size*length(modelViewMatrix[0].xyz)*2.;
    `,attrs:'attribute vec4 flash,birth;uniform float profile;',extra:{profile:u(styleCode)}});
    embers.frustumCulled=false;
    embers.material.blending=T.AdditiveBlending;
    if(strip){
      const attrs=strip.geometry.attributes;
      const pos=attrs.position.array,d=attrs.stroke.array,knots=attrs.position.count/2;
      push(()=>{
        for(let i=0;i<total;i++) {
          const k=Math.floor(flash[i*4+1]*knots);
          origin[i*4]=pos[k*6];
          origin[i*4+1]=pos[k*6+1];
          origin[i*4+2]=pos[k*6+2];
          origin[i*4+3]=d[k*4+1];
        }
        geometry.attributes.birth.needsUpdate=true;
      });
    }
  }
  return {ribbons,suspension}
}
