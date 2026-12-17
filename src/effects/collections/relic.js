import * as T from 'three'

// One indexed mesh, including the wire-wrapped leather, the four branches
// of the crossguard, two nested bezels, channelled blade and cut stones.
// Each section is closed, so the blade retains a silhouette edge-on.
export function relic(group,uniforms,lod=0){
  const count=lod<2?24:12
  const p=[],indices=[],surface=[]
  function loft(n,m,kind,point){
    const first=p.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m
      const [x,y,z,bevel=0]=point(u,v*2*Math.PI,i,j)
      p.push(x,y,z);surface.push(u,v,kind,bevel)
      if(i===n||j===m)continue
      const k=first+i*(m+1)+j
      indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)
    }
  }
  function lathe(profile,kind){
    loft(profile.length-1,count,kind,(u,a,i)=>{
      const [y,r]=profile[i]
      return [r*Math.cos(a),y,r*Math.sin(a),0]
    })
  }
  lathe([[.046,.01],[.139,.166],[.237,.139],[.292,.093],[.315,.096]],2)
  lathe([[.27,.086],[.304,.095],[.463,.089],[.712,.082],[.963,.107],[1.08,.111]],1)
  for(const [h,r] of [[.244,.134],[.312,.114],[.368,.111],[.894,.109],[.954,.119],[1.029,.146]]){
    lathe([[h-.032,r*.77],[h-.016,r],[h+.013,r],[h+.028,r*.79]],2)
  }
  // Helical wire is built as a continuous tube to avoid band seams.
  loft(count*7,6,2,(u,a)=>{
    const phi=2*Math.PI*7*u
    const radius=.093+.009*Math.cos(2*Math.PI*u)+.009*Math.cos(a)
    return [Math.cos(phi)*radius,.37+.53*u+.009*Math.sin(a),Math.sin(phi)*radius]
  })
  const blade=[[1.24,.177],[1.49,.332],[1.62,.341],[1.73,.269],[2.22,.228],[3.89,.148],[4.43,.101],[4.86,.003]]
  const section=[[0,.68],[.14,.72],[.28,1],[.46,.92],[.79,.49],[.93,.27],[1,0]]
  const quadrant=section.length-1
  loft(blade.length-1,4*quadrant,0,(u,a,i,j)=>{
    const part=Math.floor(j/quadrant),q=j%quadrant
    const [x,z]=section[part%2?q:quadrant-q]
    const [y,width]=blade[i]
    return [x*width*Math.sign(Math.cos(a)),y,z*Math.sign(Math.sin(a))*(.12-.06*u)*Math.min(1,width*24),x]
  })
  for(const sign of [-1,1]){
    for(const level of [0,1]){
      loft(count,count/2,2,(u,a)=>{
        const lift=level?.81:.39
        const reach=level?.7:1.04
        const radius=(level?.084:.143)*(1-u**1.3)*(.83+.27*Math.cos(6.7*u))
        const b=Math.sin(a)*radius
        return [sign*(reach*u-.56*u*b),1.25+.094*level+.21*Math.sin(Math.PI*u*1.72)+lift*u*u+b,
          radius*Math.cos(a)+level*.087*(1.-u),Math.abs(Math.sin(a))]
      })
    }
    // Raised star-shaped frame and faceted central cabochon, on both sides.
    for(let j=0;j<3;j++){
      const radius=[.36,.259,.175][j]
      loft(4,16,j===2?3:2,(u,a)=>{
        const profile=[.012,.81,1,.81,.012][Math.round(4*u)]
        const reach=radius*profile*(.81+.19*Math.cos(a*4.))
        return [Math.cos(a)*reach,1.306+Math.sin(a)*reach*1.41,sign*(.09+j*.061+u*.104),profile]
      })
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('finish',new T.Float32BufferAttribute(surface,4))
  geo.setIndex(indices);geo.computeVertexNormals()
  const common=`
    uniform vec3 ink,mid,tip;
    uniform float tempo,gain,launch,style,release;
    varying vec4 metal;
    varying vec3 localPos,facing,view;
  `
  const shader=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:true,forceSinglePass:true,
    vertexShader:common+`
      attribute vec4 finish;
      void main(){
        float phi=.67*sin(tempo*1.49+.46)+.41*(1.-launch);
        float c=cos(phi),s=sin(phi);
        mat2 turn=mat2(c,s,-s,c);
        vec3 p=position;
        p.xz=turn*p.xz;
        p.y+=.21+.068*cos(tempo*2.7);
        p*=.39+.61*launch;
        metal=finish;
        localPos=position;
        vec3 n=normal;
        n.xz=turn*n.xz;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        facing=normalMatrix*n;view=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:common+`
      float stroke(float d,float w){
        float aa=clamp(.65*fwidth(d),.001,.041);
        return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,1.4*w/aa);
      }
      void main(){
        vec3 N=normalize(facing+vec3(.00001)),V=normalize(view);
        if(dot(N,V)<0.)N=-N;
        vec3 R=reflect(-V,N);
        float horizon=smoothstep(-.19,.51,R.y);
        float rim=pow(1.-clamp(dot(N,V),.0,1.),2.);
        float key=pow(max(0.,dot(R,normalize(vec3(-.72,.42,.49)))),21.);
        float band=exp(-19.*abs(R.y+.41*R.x-.36))+.34*exp(-41.*abs(R.y+.26));
        float y=localPos.y;
        float glint=exp(-12.*abs(y-5.73*fract(tempo*.46)+.71*localPos.x));
        float reveal=launch*5.26-y;
        if(reveal<-.21)discard;
        float shine=.13+.63*horizon+.51*rim+.77*band+1.36*key;
        vec3 col;
        if(metal.z<.5){
          float x=metal.w;
          float bevel=smoothstep(.71,.91,x);
          float seam=stroke(x-.31,.026);
          float line=stroke(x,.044);
          float cycle=fract(y*2.76);
          float glyph=stroke(abs(cycle-.5)+x*1.17-.212,.031);
          float symbols=(line*.53+glyph)*smoothstep(1.69,1.96,y)*(1.-smoothstep(3.41,4.1,y));
          vec3 steel=mix(ink*.22,vec3(.51,.56,.63)+.11*mid,shine);
          col=mix(steel,ink*.06+mid*.06,1.-smoothstep(.19,.28,x));
          col+=mid*(.28+seam*1.11)+tip*(1.97*bevel+symbols*2.2+glint*1.91);
          col*=.82+.18*cos(22.*x);
        }else if(metal.z<1.5){
          col=ink*.058+vec3(.019,.011,.008)*shine;
        }else if(metal.z<2.5){
          col=mix(ink*.28,mid*.83,shine)+tip*(.4*shine*shine+glint);
        }else{
          float cuts=.5+.5*cos(50.27*metal.y);
          col=mix(mid,tip,smoothstep(.23,.76,cuts*.38+shine))*(1.24+release);
        }
        col+=tip*exp(-abs(reveal)*16.)*4.;
        if(style>2.5)col=floor(col*5.+.4)*.2;
        gl_FragColor=vec4(col,gain*smoothstep(-.2,.02,reveal));
        #include <colorspace_fragment>
      }`
  })
  const model=new T.Mesh(geo,shader)
  model.name='Nasycenie · inkrustowana klinga'
  model.frustumCulled=false;model.renderOrder=8
  group.add(model)
}
