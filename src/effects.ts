import * as T from 'three'

import {seed} from './util'
import {trails} from './trails'
import {height,slope,skyway} from './road'

export function effects(scene,r){
 const screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const target=new T.WebGLRenderTarget(1,1,{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const shader=new T.ShaderMaterial({
  uniforms:{depthView:{value:target.depthTexture},occlude:{value:0},image:{value:target.texture},px:{value:new T.Vector2()},glow:{value:0},aa:{value:0},blur:{value:0},flow:{value:0},wet:{value:0},tick:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D image,depthView;uniform float occlude;uniform vec2 px;uniform float glow,aa,blur,wet,tick,flow;
  float distanceAt(vec2 uv){return 52.8/(660.-texture2D(depthView,uv).r*659.92);}
  float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 col(vec2 u){return texture2D(image,u).rgb;}
  void main(){
   vec2 uv=v;
   float rim=smoothstep(.2,.67,length(v-.5));
   if(wet>0.){
    vec2 grid=vec2(47.,29.);
    vec2 p=v*grid;p.y+=tick*.82-flow*.013; p.x+=sign(v.x-.5)*flow*.009;
    vec2 cell=floor(p);
    float h=fract(sin(dot(cell,vec2(73.3,211.9)))*9547.);
    vec2 f=fract(p)-.5;
    float drop=(1.-smoothstep(.075,.19,length(f)))*step(.77,h)*wet;
    uv+=f*drop*.036;
   }
   vec3 c=col(uv);
   if(occlude>0.){
    float z=distanceAt(uv),occ=0.;
    for(int i=0;i<8;i++){
     float a=float(i)*2.4;
     vec2 off=vec2(cos(a),sin(a))*px*(2.+float(i))*clamp(8./z,.35,1.45);
     float dz=z-distanceAt(uv+off);
     occ+=smoothstep(.02,.18,dz)*(1.-smoothstep(.22,1.26,dz));
    }
    c*=1.-occ*.054*(1.-smoothstep(12.,35.,z));
   }
   if(aa>0.){
    vec3 n=col(uv+vec2(0.,px.y)),s=col(uv-vec2(0.,px.y)),w=col(uv-vec2(px.x,0.)),e=col(uv+vec2(px.x,0.));
    vec2 grad=vec2(luma(w)-luma(e),luma(n)-luma(s));
    if(length(grad)>.16){
     vec2 d=normalize(vec2(grad.y,grad.x))*px*.75;
     c=mix(c,(col(uv+d)+col(uv-d))*.5,.63);
    }
   }
   if(glow>0.){
    vec3 g=vec3(0.);
    for(int i=0;i<8;i++){
     float a=float(i)*2.4;
     vec3 light=col(uv+vec2(cos(a),sin(a))*px*(1.+float(i)*1.16));
     g+=min(light,vec3(3.5))*smoothstep(.86,1.82,max(light.r,max(light.g,light.b)));
    }
    c+=g*glow/8.;
   }
   if(blur>0.)c=mix(c,.5*(col(uv+(uv-.5)*.023)+col(uv-(uv-.5)*.023)),blur*rim*smoothstep(.34,.56,length(uv-.5)));
   gl_FragColor=vec4(c*(1.-rim*.095),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader);quad.frustumCulled=false;screen.add(quad)
 function present(cam,aa,glow,blur,wet,tick,force,occlude){
  if(!(aa||glow||blur||wet||force)){r.render(scene,cam);return}
  const w=r.domElement.width,h=r.domElement.height
  target.setSize(w,h)
  const u=shader.uniforms
  u.occlude.value=+occlude
  u.px.value.set(1/w,1/h);u.aa.value=+aa;u.glow.value=glow;u.blur.value=blur;u.wet.value=wet;u.tick.value=tick
  r.setRenderTarget(target);r.render(scene,cam);r.setRenderTarget(null);r.render(screen,camera)
 }
 const positions=new Float32Array(1200*6)
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3))
 const drops=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xb5d9ff,opacity:.42,transparent:true,depthWrite:false}))
 drops.frustumCulled=false;scene.add(drops)
 // Os flocos se repetem numa região em torno da câmera, mas ficam alinhados com o mundo quando o carro vira.
 const flakeGeo=new T.BufferGeometry(),flakes=new Float32Array(2300*3)
 const random=seed(524)
 for(let i=0;i<flakes.length;i++)flakes[i]=random()*50
 flakeGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
 const snow=new T.Points(flakeGeo,new T.ShaderMaterial({
  uniforms:{elapsed:{value:0},opacity:{value:1}},
  transparent:true,depthWrite:false,
  vertexShader:`
   uniform float elapsed;
   varying float fade;
   void main(){
    vec3 wind=vec3(elapsed*.78+sin(position.y+elapsed),-elapsed*(1.8+position.x*.027),elapsed*.25);
    vec3 cell=vec3(49.,19.,49.);
    vec3 offset=mod(position+wind-cameraPosition,cell)-cell*.5;
    vec4 v=viewMatrix*vec4(cameraPosition+offset,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(28./max(1.,-v.z),1.7,5.6);
    fade=smoothstep(.45,2.,-v.z)*(1.-smoothstep(11.,24.,length(offset)));
   }`,
  fragmentShader:`
   uniform float opacity;
   varying float fade;
   void main(){
    float soft=1.-smoothstep(.13,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(1.48,1.72,2.,opacity*soft*fade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 snow.frustumCulled=false;scene.add(snow)

 // O buffer recicla as marcas mais antigas. Cada nova marca liga a posição anterior do pneu
 // à atual, para cobrir a distância que o carro de fato andou entre quadros.
 const capacity=480,stamp=new T.PlaneGeometry()
 const birth=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
 stamp.setAttribute('birth',birth)
 const now={value:0}
 const imprint=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
 stamp.setAttribute('imprint',imprint)
 const tread=new T.MeshStandardMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 tread.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{now})
  shader.vertexShader='attribute float birth;attribute vec2 imprint;varying vec2 trace; varying vec3 printUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nprintUV=vec3(uv,birth);trace=imprint;')
  shader.fragmentShader='uniform float now;varying vec2 trace; varying vec3 printUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   float winter=trace.x;float side=printUV.x-.5;
   float edge=abs(side);
   float raised=smoothstep(.2,.42,edge);
   float pattern=.92+.08*step(.4,fract(printUV.y*5.+abs(side)));
   diffuseColor.rgb=mix(vec3(.008,.006,.012),mix(vec3(.19,.31,.48),vec3(.88,.94,1.),raised)*pattern,winter);
   diffuseColor.a=(1.-smoothstep(.4,.5,edge))*(1.-smoothstep(9.,14.,now-printUV.z))*mix(.63,.77,winter)*trace.y;
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.45,.87,raised);')
    .replace('#include <normal_fragment_maps>','normal=normalize(normal+vec3(side*.53,0.,0.)*winter);')
 }
 const marks=new T.InstancedMesh(stamp,tread,capacity)
 marks.count=0;marks.frustumCulled=false;marks.receiveShadow=true;scene.add(marks)
 const wheels=Array.from({length:4},()=>({x:0,z:0,linked:false}))
 let index=0,lastPrint=-20
 const part=new T.Object3D()
 function weather(c,tick,water,level,dt,falling,reduced,preview){
  snow.visible=falling
  snow.material.uniforms.elapsed.value=tick
  snow.material.uniforms.opacity.value=reduced?.44:.89
  flakeGeo.setDrawRange(0,[480,1180,2300][level])
  if(!preview)now.value+=dt
  marks.visible=!preview&&now.value-lastPrint<14
  shader.uniforms.flow.value=c.travel||0
  drops.visible=water>0
  if(water){
   const n=[260,620,1200][level]*water
   const base=height(c.x,c.z)
   for(let i=0;i<n;i++){
    const k=i*6
    positions[k]=c.x+(i*73.162%40)-20;positions[k+1]=base+16-((tick*19+i*.743)%18);positions[k+2]=c.z+(i*53.981%40)-20
    positions[k+3]=positions[k]+.07-c.v*.007*Math.sin(c.a);positions[k+4]=positions[k+1]-.42;positions[k+5]=positions[k+2]+c.v*.007*Math.cos(c.a)
   }
   geo.setDrawRange(0,n*2);geo.attributes.position.needsUpdate=true
  }
 }
 function print(i:number,x:number,z:number,deck:boolean,strength:number,snowy:boolean,continuous:boolean){
  const w=wheels[i]
  if(strength<.1){w.linked=false;return}
  const dx=x-w.x,dz=z-w.z,len=Math.hypot(dx,dz)
  if(continuous&&w.linked&&len<.32)return
  if(continuous&&w.linked&&len<18){
   const a=Math.atan2(dx,-dz),midX=(x+w.x)/2,midZ=(z+w.z)/2
   const rise=deck?(skyway(x)-skyway(w.x))/len:slope(midX,midZ,a)
   part.position.set(midX,height(midX,midZ)+(deck?skyway(midX):0)+.036,midZ)
   part.rotation.set(Math.atan(rise),-a,Math.atan(slope(midX,midZ,a+Math.PI/2)),'YXZ')
   part.rotateX(-Math.PI/2)
   part.scale.set(snowy?.32:.24,len*Math.hypot(1,rise)+.042,1);part.updateMatrix()
   const slot=index++%capacity
   marks.setMatrixAt(slot,part.matrix);birth.setX(slot,now.value);imprint.setXY(slot,+snowy,Math.sqrt(strength))
   lastPrint=now.value;marks.count=Math.min(capacity,index)
   birth.needsUpdate=imprint.needsUpdate=marks.instanceMatrix.needsUpdate=true
  }
  w.x=x;w.z=z;w.linked=true
 }
 const wake=trails(scene,print)
 // Compila também os efeitos ocultos durante a contagem da largada para tê-los prontos na corrida.
 function warmup(cam,post,objects=scene){
  const previous=r.getRenderTarget()
  if(post)r.setRenderTarget(target)
  r.compile(objects,cam,scene)
  r.setRenderTarget(previous)
 }
 return {present,weather,warmup,wake,marks,clear(){
  wake.clear();marks.count=index=0;lastPrint=-20
  for(const w of wheels)w.linked=false
 }}
}