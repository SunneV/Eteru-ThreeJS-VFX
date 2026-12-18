import * as T from 'three'

// A projected wake lies below the relief. The emitter owns the pressure front,
// the source position and the splinter cone, including during backwards seeks.
export function wake(group,uni){
  Object.assign(uni,{age:{value:-1},strength:{value:0},radius:{value:1},grain:{value:0}})
  const mat=new T.ShaderMaterial({
    uniforms:uni,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      varying vec2 ground;
      void main(){
        ground=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.078,position.y,1.);
      }`,
    fragmentShader:`
      uniform vec3 spark,low,gold,shine;
      uniform float now,phase,age,strength,life,radius,grain;
      varying vec2 ground;
      float hash(vec2 p){return fract(sin(dot(p,vec2(13.71,79.7)))*4356.72);}
      float dust(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=ground-spark.xz;
        float r=length(p),a=atan(p.y,p.x+.00001);
        float n=dust(p*3.+grain)*.65+dust(p*8.)*.26+dust(p*24.)*.09;
        float z=clamp(age,0.,1.4);
        float wave=(1.-exp(-3.3*z))*radius*1.72;
        float dist=r+.23*(n-.5)+.086*sin(a*7.+grain)+.04*sin(17.*a+z*4.)-wave;
        float far=1.-smoothstep(.21,1.3,z);
        float roll=exp(-abs(dist)*6.)*(.25+.75*n);
        float edge=exp(-abs(dist)*31.)*smoothstep(.23,.72,n);
        float pressure=strength*smoothstep(.0,.038,z)*far;
        float rays=pow(abs(sin(a*19.+grain+3.*n)),6.)*exp(-abs(dist+.33)*2.1);
        float bounce=exp(-r*r*.74)*(.3+.23*sin(now*2.)+.54*n);
        float shade=exp(-dot(ground,ground)*.29)*.64;
        vec3 col=low*.027+gold*bounce*.42;
        col+=pressure*(gold*(1.22*roll+rays)+shine*edge);
        float alpha=shade+.28*bounce+pressure*(roll+edge+rays);
        gl_FragColor=vec4(col,life*min(.92,alpha)*(1.-smoothstep(4.8,6.,length(ground))));
        #include <colorspace_fragment>
      }`
  })
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),mat)
  floor.name='Vault · ground response';floor.frustumCulled=false;floor.renderOrder=1;group.add(floor)
}

export function recoil({uni,random,sub,hor,polar,flare,stroke,line,tube,each,detail,k},at,age,rad,type){
  const cut=type==='cut',heavy=type==='quake'||type==='blast'
  const water=type==='splash'||type==='wave'
  const power=heavy?1.26:water?.91:cut?.83:.68
  uni.spark.value.set(...at);uni.age.value=age
  uni.strength.value=power;uni.radius.value=rad
  if(age<0||age>1.5)return
  const {min,max,sin,cos,exp,PI}=Math
  const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const hit=exp(-age*6.4),spread=1-exp(-age*4.31),fade=1-ramp(age,.14,1.13)
  const phi=(random(83)-.5)*.81
  flare(at,rad*(1.32+spread)*power,1.75*hit)
  for(const s of [-1,1]){
    const a=phi+(s<0?PI:0)
    stroke(9,.16*hit,1.16,f=>polar(at,rad*f*(.4+1.23*spread),a),.93)
  }
  if(!fade)return
  // Different impacts release a shearing fan, airborne shards or low waves.
  each(detail?31:15,(a,i)=>{
    const lane=random(i*3),roll=random(i+113)
    const duration=.39+roll*.71
    const f=min(1,max(0,(age-.096*lane)/duration))
    if(!f||f===1)return
    const angle=cut?phi+PI*(i%2)+.84*(lane-.5):a+.32*lane
    const distance=rad*(.59+1.41*lane)*power
    const lift=(.18+roll*roll*(water?2.16:heavy?1.94:.87))
    const path=x=>{
      const r=distance*x
      const p=cut?polar(at,r,angle,.91*x*(roll-.5)):hor(at,r,angle+.13*x)
      p[1]=max(.085,p[1]+4*x*(1-x)*lift-at[1]*x*x)
      return p
    }
    const p=path(f),q=path(max(0,f-.06))
    line(q,p,.025+roll*.04,fade*(1-f)*1.48)
    if(i%3===0)flare(p,.24*(1-f),.82)
    if(heavy||water){
      const size=(.021+lane*.067)*(1-ramp(f,.7,1))
      tube(p,sub(p,size*cos(f*21),size*(.84+sin(f*27)),size),size,size*.37,water?1.45:.34,5,f*17)
    }
  })
  for(let i=0;i<5;i++){
    const a=1.257*i+phi,offset=random(i+79),amp=rad*spread
    stroke(22,(.13+.14*offset)*fade,.87*fade,x=>{
      const f=a+x*(.62+offset*.71)
      const r=amp*(1.+.18*offset+.053*sin(13*f+k+.8*age))
      return cut?polar(at,r,f,.43*sin(f*2)):hor(at,r,f,.28*sin(3*f)*spread+.24*fade)
    },.97)
  }
}
