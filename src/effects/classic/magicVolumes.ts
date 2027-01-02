import * as T from 'three'

const {sin,cos,PI}=Math

export function createVolumes({recipe,seed,shape,tau,hash,clamp,root,cinematic,lod,detail,push,u,draw,opacity,ribbons}){
  function core(parent,radius=1,opts:{shield?:number,black?:number,hex?:number}={}) {
    const {shield=0,black=0,hex=0}=opts;

    const rocky=cinematic&&!!recipe.rockyCore;
    const slices=detail?(cinematic?68:48):lod===3?20:32;
    const geo=rocky?new T.IcosahedronGeometry(radius,[12,9,6,4][lod]??9):new T.SphereGeometry(radius,slices,Math.floor(slices*.625));
    if(rocky){
      const attr=geo.attributes.position;
      for(let j=0;j<attr.count;++j){
        const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j);
        const rock=1+.088*sin(x*11+seed)*sin(y*14-z*3)+.069*cos(y*7-x+z*24)+.041*sin(61*y+x*53-z*26);
        attr.setXYZ(j,x*rock,y*rock,z*rock);
      }
      geo.computeVertexNormals();
    }
    const orb=draw(geo,`
      vec3 v=normalize(vp);
      float edge=pow(1.-sat(dot(normalize(vn),normalize(ve))),1.45);
      float a1=atan(v.x,v.z+.00001);
      vec2 coord=vec2(a1*2.+tm,v.y*6.-tm*.4);
      float spirals=mist(rot(tm*.22+v.y*2.)*v.xz*4.5+v.y+vec2(tm*.21,v.y-tm*.28));
      float veins=.5+.5*sin(v.y*14.+a1*3.+turb*spirals*9.-tm*2.);
      float glint=pow(max(0.,dot(normalize(vn),normalize(vec3(-.32,.56,1.)))),40.);
      float pattern=0.;
      if(hex>.5){
        const vec2 S=vec2(1.,1.73205);
        vec2 grid=vec2(uv0.x*30.,uv0.y*15.);
        vec2 x=mod(grid,S)-S*.5;
        vec2 y=mod(grid+S*.5,S)-S*.5;
        vec2 g=abs(dot(x,x)<dot(y,y)?x:y);
        float dist=max(g.x,dot(g,vec2(.5,.866025)));
        pattern=ink(dist-.49,.016);
      }
      if(shield>.5) {
        float ring=exp(-28.*abs(length(v-vec3(.26,.26,.93))-fract(tm*.41)*2.));
        float scan=pow(.5+.5*sin(v.y*3.-tm*2.5),12.);
        float detail=pattern*(.3+.3*spirals+.42*scan);
        col=hue(.22+edge*.78+detail*.69+scan*.21+ring*.8+glint);
        a=.18+.69*edge+detail+.14*spirals+glint*.5+ring*.73+.05*veins;
      } else {
        float color=(.21+spirals*.56+.15*veins+.58*glint)*(1.-black);
        col=mix(hue(color),c0*.065,black)+c2*pow(edge,3.);
        col+=c1*edge*1.1;
      }
${cinematic?`
      vec2 sheet=v.xy*3.1+v.z*vec2(1.63,-1.37);
      float cloud=vapor(sheet*1.8-vec2(tm*.14,tm*.27));
      float striation=vapor(sheet*4.+cloud*2.7+tm*.41);
      float filigrain=noise2d(sheet*41.);
      float discharge=vein((sheet+.39*cloud)*4.3+tm*.16,28.);
      if(shield>.5){
        float arc=length(v-vec3(.26,.26,.93));
        float surge=abs(arc+.13*(cloud-.5)-fract(tm*.41)*2.);
        float front=exp(-surge*18.);
        float blast=pow(sat(1.-surge),8.)*discharge;
        float crackle=discharge*pow(sat(cloud*1.46),3.)*striation;
        float grain=step(.73,filigrain)*striation*edge;
        float mesh=pattern*(.09+.59*cloud*cloud+.79*front+.24*edge);
        float glancing=pow(edge,.63)*(.4+.47*cloud);
        float sparkle=pow(edge,4.)*2.;
        float charge=sat(mesh+.19*front+.57*blast+glancing+.48*crackle+.38*grain);
        col=plasma(.11+.83*charge+.23*edge+.25*discharge+.64*blast)+c2*(sparkle+.34*glint);
        a=.042+.49*mesh+.17*cloud*striation+.86*glancing+glint*.43+.33*crackle+.56*front+.42*blast;
      }else if(rock>.5){
        vec2 st=(vp.xy+vec2(.73,.45)*vp.z)*4.1;
        float coarse=vapor(st);
        float slag=vapor(st*3.3+coarse*2.2);
        float pit=vein(st*1.33+slag,28.);
        vec3 N=normalize(cross(dFdx(ve),dFdy(ve)));
        float diffuse=.09+max(0.,dot(N,normalize(vec3(-.5,.9,.8))));
        float temperature=smoothstep(.34,.8,coarse+.12*slag);
        float cracks=pit*smoothstep(.25,.65,coarse);
        float emission=sat(temperature*.91+cracks*.76+edge*.54)*.98;
        vec3 mineral=mix(vec3(.021,.017,.014),c0*.16,coarse)*diffuse*(.17+.91*slag);
        col=mineral+plasma(emission+.18)*emission*(.07+hotStone*1.63);
      }else if(nova>.5){
        float shell=pow(edge,1.32);
        float filament=vein(sheet*2.6+tm*.28+striation,21.);
        float impact=cloud*striation*1.47+.63*filament*striation;
        col=plasma(impact+.29+.45*shell);
        a=(.092+.18*cloud+.62*shell+.71*filament*striation)*smoothstep(.17,.57,cloud+.21*filament);
      }else{
        float whorl=vapor(rot(2.4*cloud+tm*.33)*sheet*1.78+vec2(.51,tm*.37));
        float plume=vapor(sheet*2.2+1.6*whorl+vec2(-tm*.28,.16));
        float fold=exp(-abs(plume-.57)*23.);
        float corona=sat(whorl*.53+striation*.33+fold*.35+.45*edge);
        col=mix(plasma(.21+corona),c0*.024+vec3(.003),black);
        col+=plasma(.57+edge*.41)*pow(edge,2.)*(.54+.71*cloud);
        a=black>.1?1.:sat(.51+plume+.4*discharge-edge*.31);
      }
`:''}
    `,{parent,order:2,vertex:'',attrs:'',extra:{shield:u(shield),hex:u(hex),black:u(black),rock:u(rocky?1:0),hotStone:u(recipe.hotStone?1:0),nova:u(shape.shock?1:0)}});
    orb.material.side=T.FrontSide;
    return orb;
  }
  function swirl(parent,radius=1.5,count=3,tilt=.42) {
    ribbons(count,54,(i,f,t,wx,wz,set)=>{
      const phi=i*tau/count+t*(1.9+.3*hash(i))-f*4.7;
      const r=radius*(1+(cinematic?.04:.12)*sin(2*phi+t*.7+i*2.1));
      const a=cos(phi)*r,b=sin(phi)*r,ang=tilt*sin(3.84*i+.37*t+2);
      set(a,b*sin(ang)+.15*sin(t*2+i*4.1),b*cos(ang),(.08+.07*hash(i))*sin(PI*f)*(cinematic?.37:1),cinematic?.52:.9);
    },1,1,parent);
  }
  function pillar(parent=root,width=1.2,height=5.75,weight=1) {
    const ray=draw(new T.CylinderGeometry(width*.77,width, height,48,1,true),`
      float up=uv0.y;
      float face=abs(dot(normalize(vn),normalize(ve)));
      float v=.5+.5*cos(tau*uv0.x*19.+up*.17*turb*sin(tm*.7));
      float bands=pow(v,8.)*(.44+.56*sin(tau*uv0.x*5.-tm*1.4));
      float pulse=.5+.5*sin(up*6.-tm*2.);
      float rays=pow(face,6.);
      float core=pow(face,24.);
      col=hue(.21+.31*rays+.38*core+.28*bands+.1*pulse);
      a=(.14+rays*.34+core*.55+bands*.29+pulse*.11)
        *smoothstep(.06,.68,face)*(1.-smoothstep(.62,1.,up));
${cinematic?`
      float n=vapor(vec2(uv0.x*95.+variation+sin(up*7.-tm)*.5,up*3.6-tm*.48));
      float thread=vapor(vec2(uv0.x*188.+6.*n,up*1.6-tm*.68));
      float ribbon=pow(thread,3.)*4.;
      float charge=.23*n+.54*ribbon+.63*core;
      a*=.68*(.21+1.31*thread)*smoothstep(.28,.71,n)+.18*core;
      col=plasma(charge+.2*up);
`:''}
    `,{parent,order:3});
    ray.material.side=T.FrontSide;
    ray.position.y=height/2;
    push((t,wx,wz)=>{
      const w=1+.07*sin(t*3.1)+.035*sin(8*t);
      ray.scale.set(w,1,w);
      ray.rotation.y=t*.27;
      const rx=.003*wz,rz=-.003*wx;
      ray.rotation.x=rx;ray.rotation.z=rz;
      ray.position.x=-rz*height*.5;ray.position.z=rx*height*.5;
      opacity(ray,weight);
    });
    return ray;
  }
  function pressure(at,x,y,z,size,duration=.43){
    const ground=shape.groundCrack&&y<1||shape.fall
    const lens=draw(new T.PlaneGeometry(size,size),`
      float age=contactAge;
      float theta=atan(p.y,p.x+.00001);
      float noiseS=mist(6.6*p+vec2(age*1.6,variation));
      float front=r-.82*sqrt(age)+.094*(noiseS-.51);
      float edge=ink(front,.018+.017*noiseS);
      float fine=ink(front+.061+.015*noiseS,.007);
      float shell=exp(-abs(front)*8.);
      float rays=pow(.5+.5*cos(theta*27.+noiseS*8.6),13.);
      float core=exp(-5.4*r)*pow(1.-age,3.)*2.7;
      float cloud=.37*shell*(noiseS+.71*rays);
      a=(edge*.54+fine*.36+cloud+core)*(1.-age)*(1.-smoothstep(.74,1.,r));
      col=hue(.47+.41*edge+.25*rays+.56*core);
      ${cinematic?`
      float debris=vein(p*13.4+noiseS*2.1,19.)*shell;
      a+=debris*.45*(1.-age)*(1.-smoothstep(.74,1.,r));
      col=plasma(.38+.41*edge+.38*debris+.4*cloud+.41*core);
      `:''}
    `,{parent:root,order:6,vertex:ground?'':`
      mv=modelViewMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=position.xy*length(modelViewMatrix[0].xyz);
    `,attrs:'',extra:{contactAge:u(0)}});
    lens.material.blending=T.AdditiveBlending
    lens.position.set(x,ground?.063:y,z)
    if(ground)lens.rotation.x=-PI*.5
    if(shape.slashPressure)opacity(lens,recipe.softSlashPressure?.26:.53)
    lens.frustumCulled=false
    push(t=>{
      const age=(t-at*(recipe.duration||1))/duration
      lens.visible=age>=0&&age<1
      lens.material.uniforms.contactAge.value=clamp(age)
    })
  }
  return {core,swirl,pillar,pressure}
}
