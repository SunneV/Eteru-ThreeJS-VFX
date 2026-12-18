import * as T from 'three'
import {wake} from './response.js'
export function surfaces(group,r){
  const {sin:S,min,max}=Math,tau=2*Math.PI
  const k=r.variant??0,film=r.style==='cinematic',ink=r.style==='toon',paint=r.style==='stylized',real=r.style==='natural'
  const lod=max(0,min(3,r.lod|0)),steps=[52,38,26,18][lod],detail=lod<2
  const density=r.density??1,U=x=>({value:x})
  const [base,mid,tip]=r.colors.map(c=>new T.Color(c))
  const uni={low:U(base),gold:U(mid),shine:U(tip),now:U(0),periodic:U(r.loop?1:0),phase:U(0),life:U(1),spark:U(new T.Vector3()),force:U(new T.Vector2()),noise:U(r.turbulence??1),mode:U(ink?3:paint?2:real?1:0)}
  wake(group,uni)
  const head=`
    uniform vec3 low,gold,shine,spark;
    uniform vec2 force;
    uniform float now,age,strength,periodic,phase,life,noise,mode;
    float sat(float x){return clamp(x,0.,1.);}
    float hash(float a){return fract(sin(a*137.21+94.27)*6210.53);}
    vec3 tint(float v){return mix(mix(low,gold,smoothstep(.01,.57,v)),shine,smoothstep(.47,1.12,v));}
  `
  function draw(g,v,f,order,add=false){
    const material=new T.ShaderMaterial({uniforms:uni,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      depthWrite:order===5,blending:add?T.AdditiveBlending:T.NormalBlending,
      vertexShader:head+v,fragmentShader:head+f.replace('FINAL','\n#include <colorspace_fragment>\n')})
    const m=new T.Mesh(g,material);m.name='Vault · '+(order===11?'sparks':order===8?'filigree':order===4?'halo':g===stone?'relief':'globe')
    group.add(m);m.renderOrder=order;m.frustumCulled=false
    return m
  }
  const lines=new T.BufferGeometry(),stone=new T.BufferGeometry()
  const capacity=[8704,7168,6144,5632][lod]
  const triCap=(k===48?[65536,51072,26880,20736]:[45312,38912,26368,23808])[lod]
  const positions=new Float32Array(capacity*6),offset=new Float32Array(capacity*6),amount=new Float32Array(capacity*8),indices=new Uint16Array(capacity*6)
  const verts=new Float32Array(triCap*3),types=new Float32Array(triCap*2)
  function dyn(g,key,arr,n){g.setAttribute(key,new T.BufferAttribute(arr,n).setUsage(T.DynamicDrawUsage))}
  dyn(lines,'position',positions,3);dyn(lines,'tangent3',offset,3);dyn(lines,'amount',amount,4)
  dyn(stone,'position',verts,3);dyn(stone,'shading',types,2)
  for(let i=0;i<capacity;i++){
    const a=2*i
    indices.set([a,a+1,a+2,a+2,a+1,a+3],6*i)
  }
  lines.setIndex(new T.BufferAttribute(indices,1))
  const rays=draw(lines,`
    attribute vec3 tangent3; attribute vec4 amount; varying vec4 style;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec2 dir=(mat3(modelViewMatrix)*tangent3).xy;
      vec2 normal=vec2(-dir.y,dir.x)/max(.00001,length(dir));
      bool flare=amount.w<0.;
      float width=amount.y*(flare?1.:(mode==3.?1.18:mode==2.?1.48:mode==1.?.64:1.));
      mv.xy+=normal*width*length(modelViewMatrix[0].xyz);
      style=amount;
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 style;
    void main(){
      float d=abs(style.x),s=style.z,f=style.w;
      float wiggle=.5+.5*sin(s*36.-now*4.+3.*sin(s*16.+now*3.));
      float ripple=.5+.5*sin(s*161.+now*10.)*noise;
      float w=clamp(d+.076*wiggle+.047*ripple,.0,1.);
      float intensity=exp(-5.3*w*w);
      float a=pow(max(0.,1.-d),1.2);
      float v=.58+intensity*.39+.13*wiggle;
      vec3 col=tint(v)*(1.26+intensity*1.63);
      if(mode==0.){col+=shine*exp(-d*39.)*2.14; a*=.75+.23*ripple;}
      if(mode==1.){col=mix(low,col,.48);a*=.64+.32*wiggle;}
      if(mode==2.){a*=.73+.27*cos(d*14.+s*7.);col+=tint(.46)*.51;}
      if(mode==3.){a=step(d,.53);col=mix(gold,shine,step(d,.17));}
      if(f<0.){
        float rad=length(vec2(style.x,2.*s-1.));
        a=pow(max(0.,1.-rad),3.)+.18*exp(-abs(2.*s-1.)*80.-abs(style.x)*3.2);
        col=mix(gold,shine,exp(-8.*rad))*(.47+2.7*exp(-rad*14.));
        if(mode==3.)a=floor(a*4.)*.25;
      }
      a*=abs(f)*life*.88;
      if(a<.002) discard;
      gl_FragColor=vec4(col,min(1.,a));FINAL
    }
  `,8,true)
  const relics=draw(stone,`
    attribute vec2 shading; varying vec3 local,view; varying vec2 tone;
    void main(){local=position;vec4 p=modelViewMatrix*vec4(position,1.);view=p.xyz;tone=shading;gl_Position=projectionMatrix*p;}
  `,`
    varying vec3 local,view;varying vec2 tone;
    void main(){
      float a=tone.y*life;
      if(a<.012)discard;
      vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(0.,0.,.0000001));
      vec3 v=normalize(-view),l=normalize(vec3(-.53,.81,.65));
      float rim=pow(1.-sat(dot(v,n)),2.);
      float broad=pow(sat(dot(normalize(v+l),n)),14.);
      float hot=pow(sat(dot(reflect(-l,n),v)),44.);
      float engrave=smoothstep(.88,.96,sin(local.y*97.+sin(local.x*32.)+9.*local.z));
      float br=.19+.26*dot(n,l)+tone.x*.5+.14*broad;
      if(mode==3.)br=floor(br*3.)/3.;
      vec3 col=tint(br)*(.36+.83*tone.x)+shine*(hot*1.8+broad*.2+rim*.27);
      if(mode==0.)col+=gold*(engrave*.05+rim*.16);
      // Faceted enamel and relief pick up a moving strip of sky and the
      // light from the actual collision. The back face stays in shadow.
      vec3 r=reflect(-v,n);
      float strip=pow(sat(.5+.5*cos(r.x*5.+r.y*8.+.33*sin(now))),14.);
      float reflection=.11+.69*smoothstep(-.46,.83,r.y)+.41*strip;
      float pointLight=exp(-length(local-spark)*1.44)*strength*exp(-abs(age)*5.);
      if(tone.x>1.){
        float glass=pow(sat(.5+.5*sin(r.x*6.-r.y*3.+tone.x*7.+local.y*1.6)),4.);
        col=mix(low*.27,gold,.19+.48*glass+.23*rim);
        col+=shine*(.82*strip+.36*rim+hot+.17*broad)+gold*pointLight;
        if(tone.x>1.8){
          float ridge=sin(14.*local.y+7.*local.x+3.*sin(4.*local.z+now));
          col+=gold*(.18+smoothstep(.82,.99,ridge)*.29)+shine*(.33*rim+.18*strip);
          a*=.54+.29*rim;
        }
      }else if(tone.x>=0.&&mode!=3.){
        vec3 alloy=mix(low*.28,gold*.59,clamp(tone.x,.0,1.));
        col=mix(col*.5,alloy*reflection,.53)+shine*(.39*strip+.074*broad+.23*rim+.93*hot);
        col+=gold*(.27*rim+.081*engrave+pointLight)+shine*.12*pointLight;
      }
      if(mode==1.)col*=.72+.1*engrave;
      if(mode==2.)col=mix(col,tint(tone.x),.43);
      if(mode==3.)col=mix(col,low*.15,step(.49,rim));
      if(tone.x<0.){
        float polish=-tone.x;
        vec3 steel=mix(vec3(.09,.134,.18),shine*.48+vec3(.39,.425,.51),polish);
        vec3 reflection=reflect(-v,n);
        float sky=smoothstep(-.31,.53,reflection.y);
        float band=pow(abs(sin(reflection.x*4.+reflection.y*1.6+now*.5)),17.);
        float pattern=sin(local.y*52.+8.*sin(local.x*6.+local.y*4.)+sin(local.x*31.+local.z*5.));
        col=steel*(.11+sky*.27+polish*.21+polish*band*.5+.019*pattern)+hot*shine+rim*gold*.24;
        col=mix(col,low,.11);
        if(mode==3.)col=floor(col*8.)/8.;
      } else col*=.74;
      gl_FragColor=vec4(col,a); FINAL
    }
  `,5)
  // Project the same animated relief onto the floor. High surfaces cast a
  // weaker shadow, so a moving link can be seen separating from the ground.
  if(detail){
    const shadow=draw(stone,`
      varying float shade;
      void main(){
        float height=max(0.,position.y);
        vec2 p=position.xz+height*vec2(.31,-.23);
        shade=.21*exp(-height*.64);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.083,p.y,1.);
      }
    `,`
      varying float shade;
      void main(){gl_FragColor=vec4(.001,.002,.006,life*shade);FINAL}
    `,2)
    shadow.name='Vault · projected shadow'
  }
  const drift=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const n=Math.max(42,Math.round((film?418:ink?117:243)*density))
  let seed=r.seed??2701
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  drift.instanceCount=n
  drift.setAttribute('props',new T.InstancedBufferAttribute(Float32Array.from({length:4*n},rng),4))
  draw(drift,`
    attribute vec4 props;
    varying vec2 coord;varying vec2 light;
    void main(){
      float x=props.x,y=props.y,z=props.z,w=props.w;
      float eventAge=age;float particleAge=fract(x+mix(now*(.16+.29*z),phase*(1.+floor(z*2.)),periodic));
      vec3 p,vel;
      float a=6.283*y+particleAge*(1.9+z)+now*mix(.4,1.,periodic);
      float rad=(.33+1.97*w)*(.7+.43*sin(particleAge*3.14));
      float f=sin(particleAge*3.14159);
      float width=.004+.018*pow(w,3.);
      if(z<.71&&strength>.01){
        particleAge=sat((eventAge-.081*x)/(.74+.47*z));
        a=6.2831853*y;
        vec3 axis=vec3(cos(a),sin(a),z*2.-.56);
        float speed=(.91+2.88*w)*strength;
        p=spark+axis*speed*particleAge+vec3(0.,2.31*particleAge-3.98*particleAge*particleAge,0.);
        vel=axis*speed+vec3(0.,2.31-7.96*particleAge,0.);
        f=smoothstep(.0,.08,particleAge)*(1.-smoothstep(.15,.98,particleAge));
        p.y=max(.092,p.y);width*=1.33;
      }else{
        p=vec3(rad*cos(a),.12+4.71*particleAge,rad*sin(a))+.36*vec3(spark.x,0.,spark.z);f*=.54;
        vel=vec3(-rad*sin(a),1.7,rad*cos(a));
      }
      p.xz+=force*particleAge*particleAge*.13+noise*.048*vec2(sin(now*4.+y*29.),cos(x*79.+now*5.));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 dir=(mat3(modelViewMatrix)*vel).xy;dir/=max(.01,length(dir));
      mv.xy+=(dir*position.y*(mode==3.?1.4:2.2+x*2.5)+vec2(-dir.y,dir.x)*position.x)*width*length(modelViewMatrix[0].xyz)*(mode==3.?2.:1.);
      gl_Position=projectionMatrix*mv;
      coord=position.xy;light=vec2(f,.36+.67*w);
    }
  `,`
    varying vec2 coord;varying vec2 light;
    void main(){
      float d=abs(coord.x)+coord.y*coord.y;
      float a=mode==3.?step(d,.91):exp(-3.2*d);
      gl_FragColor=vec4(tint(light.y)*3.1,light.x*a*life);FINAL
    }
  `,11,true)

  // Large pearls and moons retain a spherical silhouette at every angle.
  // Their microrelief, eclipsed hemisphere and corona are all seekable.
  const orbitalSet=new Set([34,70,71,72,75,78,97])
  const lunar=k===72,orbital=orbitalSet.has(k)
  let orb,corona
  if(orbital){
    uni.shadow=U(lunar?1:0)
    const crust=`
      uniform float shadow;
      float stoneNoise(vec3 p){
        vec3 a=floor(p),b=fract(p);
        b=b*b*(3.-2.*b);
        float n=dot(a,vec3(1.,57.,113.));
        return mix(mix(mix(hash(n),hash(n+1.),b.x),mix(hash(n+57.),hash(n+58.),b.x),b.y),
          mix(mix(hash(n+113.),hash(n+114.),b.x),mix(hash(n+170.),hash(n+171.),b.x),b.y),b.z);
      }
    `
    orb=draw(new T.SphereGeometry(1,[80,56,40,28][lod],[48,36,26,18][lod]),`
      varying vec3 local,eye,normalV;
      void main(){
        local=position;normalV=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;gl_Position=projectionMatrix*mv;
      }
    `,crust+`
      varying vec3 local,eye,normalV;
      void main(){
        vec3 p=normalize(local),n=normalize(normalV),v=normalize(eye);
        float cloud=stoneNoise(p*3.4)+.48*stoneNoise(p*8.6)+.28*stoneNoise(p*19.4);
        float strata=stoneNoise(p*38.1)+.57*stoneNoise(p*88.3);
        float scar=pow(1.-abs(sin(cloud*13.+p.y*6.)),4.)*strata;
        vec2 rough=vec2(dFdx(strata),dFdy(strata));
        vec3 dent=normalize(n+vec3(rough*(shadow>.5?.76:.17),0.));
        float angle=sat(dot(v,n));
        float edge=pow(1.-angle,3.);
        vec3 L=normalize(vec3(-.92,.36,-.31+.8*(1.-shadow)));
        float light=sat(dot(dent,L));
        float rim=sat(dot(n,normalize(vec3(-.95,.23,-.33))));
        vec3 color;
        if(shadow>.5){
          float ridge=pow(rim,2.4);
          vec3 surface=vec3(.004,.003,.008)+mix(low,gold,.12)*(.03+.19*light)*cloud;
          surface+=low*.21*scar+vec3(.073,.021,.024)*strata*light;
          color=surface+gold*(.18*ridge+edge*(.47+rim))*(.44+cloud*.62);
          color+=shine*pow(1.-angle,8.)*(.25+.64*ridge);
          color+=gold*scar*pow(light,4.)*.52;
        }else{
          float sheen=pow(sat(dot(normalize(v+L),dent)),45.);
          color=mix(low,gold,.17+.36*light+.19*cloud);
          color+=shine*(sheen+.28*edge)+gold*(.06*scar+.38*edge);
        }
        if(mode==3.)color=floor(color*9.)/9.;
        if(mode==1.)color*=.76;
        if(mode==2.)color+=gold*.33*edge;
        gl_FragColor=vec4(color,life);FINAL
      }
    `,5)
    if(lunar)corona=draw(new T.PlaneGeometry(2,2),`
      varying vec2 uv0;
      void main(){
        uv0=position.xy;
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy+=uv0*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*mv;
      }
    `,crust+`
      varying vec2 uv0;
      void main(){
        vec2 u=uv0;
        float r=length(u),a=atan(u.y,u.x+.00001);
        vec3 q=vec3(u/max(.001,r),now*.43);
        float shape=stoneNoise(q*3.4)+.53*stoneNoise(q*7.77)+.31*stoneNoise(q*19.9);
        float sun=stoneNoise(vec3(u*8.7,now*.44))+.41*stoneNoise(vec3(u*22.,now*.91));
        float radius=.529+.006*shape;
        float d=r-radius;
        float halo=exp(-abs(d)*9.)*pow(max(0.,shape),2.);
        float threads=pow(abs(sin(72.*a+shape*17.+now)),9.)*halo;
        float upper=exp(-abs(d)*68.)+exp(-abs(d-.048*shape)*116.)*.59;
        vec3 c=gold*(halo*.54+threads*.32+upper*.92)+shine*exp(-abs(d)*149.)*1.41;
        c+=mix(low,gold,sun)*(.6+sun)*(1.-smoothstep(-.02,.0,d));
        c+=gold*exp(-abs(u.y+.072)*57.)*exp(-abs(d)*5.)*.46;
        float opacity=(1.-smoothstep(.76,1.,r))*life;
        if(mode==3.)c=floor(c*6.)/6.;
        if(mode==1.)c*=.75;
        gl_FragColor=vec4(c,opacity);FINAL
      }
    `,4,true)
  }
  function globe(p,R){
    orb.position.set(...p);orb.scale.setScalar(R)
    orb.rotation.y=r.loop?tau*uni.phase.value:uni.now.value*.26
    orb.rotation.z=.21*S(uni.now.value)
  }


  function upload(m,q){
    lines.setDrawRange(0,m*6);stone.setDrawRange(0,q)
    lines.index.clearUpdateRanges();lines.index.addUpdateRange(0,m*6);lines.index.needsUpdate=true
    for(const g of [lines,stone])for(const attr of Object.values(g.attributes)){
      const cnt=(g===lines?m*2:q)*attr.itemSize
      attr.clearUpdateRanges()
      if(cnt>0){attr.addUpdateRange(0,cnt);attr.needsUpdate=true}
    }
    rays.visible=m>0;relics.visible=q>0
  }
  return {uni,steps,detail,globe,corona,capacity,triCap,lines,stone,positions,offset,amount,indices,verts,types,upload}
}
