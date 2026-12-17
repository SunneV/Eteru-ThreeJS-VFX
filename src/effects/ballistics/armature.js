import * as T from 'three'
import {wallCenter} from './plan.js'

// This is a separate structural rail. Its SDF is evaluated on two planes
// separated along the shield normal. The collision chart never changes.
export function armature(group,uniforms,square,material){
  const geom=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  geom.instanceCount=2
  const shell=new T.Mesh(geom,new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      varying vec2 uv0;
      varying float front;
      void main(){
        front=float(gl_InstanceID);
        uv0=3.12*position.xy;
        vec3 p=vec3(${wallCenter.map(x=>x.toFixed(4)).join(',')});
        p+=vec3(.8*uv0.x,uv0.y,.6*uv0.x)+vec3(-.6,.0,.8)*mix(-.22,.14,front);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 uv0;
      varying float front;
      uniform float tick,base,flare;
      uniform vec3 tint,white;
      float sat(float x){return clamp(x,0.,1.);}
      float stroke(float x,float w){
        float aa=max(.002,.67*fwidth(x));
        return min(1.,w*1.7/aa)*(1.-smoothstep(max(.0,w-aa),w+aa,abs(x)));
      }
      void main(){
        vec2 P=uv0;
        float a=atan(P.y,P.x+1.e-5);
        vec2 box=abs(P)-vec2(2.07);
        float h=${square?'length(max(box,vec2(0.)))+min(max(box.x,box.y),0.)-.28':'length(P)-2.345'};
        float d=h-mix(.068,.164,front);
        float u=a/6.2831853+.5;
        float on=smoothstep(.04,.16,tick/base);
        // Rigid quads on glass, running tessellations around the curved
        // shields. Counter-rotation is purely emissive.
        float cell=fract(u*${square?'8.':'12.'}+.5${square?'':'+.135*tick*(2.*front-1.)'});
        float glyph=abs(cell-.5);
        float spark=pow(.5+.5*cos(3.*a+tick*3.1),8.);
        float window=1.-smoothstep(.295,.397,glyph);
        float rail=stroke(d,.009)*(.24+.54*window);
        float trim=stroke(d-.066,.006)*window;
        float label=stroke(abs(d-.034)+.42*glyph-.078,.013);
        float fringe=stroke(glyph-.326,.021)*(1.-smoothstep(.105,.18,abs(d)));
        float timer=abs(fract(u*96.)-.5);
        float ticks=(1.-smoothstep(.04,.17,timer))*(1.-smoothstep(.028,.052,abs(d-.033)));
        float halo=exp(-abs(d)*11.);
        float fire=pow(.5+.5*cos(6.*a-${material===3?'2.6':'4.2'}*tick+front*2.7),15.);
        float sparkEdge=halo*(.18+.48*spark+.61*fire);
        float border=rail+.57*trim+.36*fringe+.42*ticks;
        float opacity=sat(border+label+.34*sparkEdge);
        if(h<-.046||opacity<.005)discard;
        vec3 cold=mix(.29*tint,.64*tint+.22*white,front);
        vec3 hot=mix(tint,white,.48);
        vec3 col=cold*(.42+.67*border+.56*sparkEdge)+hot*(.46*label+.53*fire+.76*flare);
        gl_FragColor=vec4(col,opacity*on);
        #include <colorspace_fragment>
      }`
  }))
  shell.name='Pressure rail'
  shell.renderOrder=3;shell.frustumCulled=false;group.add(shell)
}
