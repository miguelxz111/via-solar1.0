import * as T from 'three'
import {V,mesh,texture,standard,seed,flat} from './util'
import {height,roads,clamp,clock,widths,hasBridge,insideLane,route} from './road'
import {lake} from './winter'
import {orlaPuddle,orlaShore,paintOrla} from './orla'

const noise=`
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`
export function environment(scene,renderer){
 const dir=V(.195,.196,-1).normalize()
 const sky=new T.Mesh(new T.SphereGeometry(560,36,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{sun:{value:dir},day:{value:2},alpine:{value:0},clouds:{value:0},tick:{value:0},coast:{value:0}},
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:noise+`
  varying vec3 ray;uniform vec3 sun;uniform float day,alpine;uniform float clouds,tick,coast;
  void main(){
   vec3 d=normalize(ray);float h=max(0.,d.y);
   float t=length(d-sun);
   vec3 c=mix(vec3(1.88,.42,.148),vec3(.44,.18,.35),smoothstep(.03,.37,h));
   c=mix(c,vec3(.105,.235,.52),smoothstep(.19,.67,h));
   vec2 uv=d.xz/(h+.06)*vec2(1.3,4.1)+vec2(tick*.011,0.);
   float n=noise(uv)*.62+noise(uv*2.2)*.25+noise(uv*5.)*.13;
   c=mix(c,vec3(1.5,.69,.44),smoothstep(.53,.74,n)*smoothstep(0.,.32,h)*.76);
   if(alpine>.5){
    vec3 polar=mix(vec3(1.4,.66,.42),vec3(.13,.24,.51),smoothstep(.01,.34,h));
    c=mix(polar,vec3(.61,.48,.64),smoothstep(.52,.72,n)*.65);
   }
   if(coast>.5&&day>1.5&&day<2.5){
    vec2 cloudUV=vec2(atan(d.x,-d.z)*3.8,d.y*14.5);
    cloudUV+=vec2(tick*.01,sin(cloudUV.x*.57)*.36);
    float banks=noise(cloudUV)*.58+noise(cloudUV*2.09)*.28+noise(cloudUV*4.22)*.14;
    float band=smoothstep(.095,.18,h)*(1.-smoothstep(.41,.72,h));
    float edge=smoothstep(.44,.67,banks)*band;
    c=mix(vec3(.076,.183,.39),c,1.-smoothstep(.24,.65,h)*.72);
    vec3 cloud=mix(vec3(.24,.16,.33),vec3(1.93,.72,.37),smoothstep(.43,.69,banks));
    c=mix(c,cloud,edge*.9);
   }
   c+=vec3(2.55,.76,.14)*exp(-5.*t)+vec3(4.,1.8,.49)*exp(-22.*t)+vec3(9.,9.,6.)*(1.-smoothstep(.042,.044,t));
   if(day<1.5){
    vec3 blue=mix(vec3(.78,1.21,1.72),vec3(.028,.245,.7),smoothstep(.02,.61,h));
    blue+=smoothstep(.48,.72,n)*vec3(.9,.92,1.);
    c=mix(c,blue+vec3(4.,3.8,3.)*exp(-16.*t),day<.5?.66:1.);
   }
   if(day>2.5){
    c=mix(vec3(.14,.04,.23),vec3(.001,.006,.036),smoothstep(.0,.42,h));
    c+=vec3(.53,.67,.93)*exp(-20.*t)+1.-smoothstep(.024,.025,t);
    c+=step(.997,hash(floor(uv*45.)))*smoothstep(.18,.72,h)*.73;
   }
   c=mix(c,vec3(dot(c,vec3(.22,.66,.12)))*.64,clouds);
   vec3 horizon=alpine>.5?(day>2.5?vec3(.018,.014,.044):vec3(.51,.61,.79)):vec3(.125,.097,.126);
   c=mix(horizon,c,smoothstep(alpine>.5?-.025:-.12,.025,d.y));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 const dome=new T.Scene();dome.add(sky)
 const gen=new T.PMREMGenerator(renderer)
 const skies=new Map()
 scene.add(sky);sky.renderOrder=-4
 const sun=new T.DirectionalLight(0xffc58b,3.8),fill=new T.HemisphereLight(0xffe8fc,0x9c98cc,.76)
 scene.add(fill,sun,sun.target);sun.castShadow=true
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.034;sun.shadow.bias=-.00035
 sun.shadow.camera.near=.5;sun.shadow.camera.far=190
 scene.fog=new T.FogExp2(0xffb394,.007)
 const ridges:any[]=[]
 const rnd=seed(82)
 for(let j=0;j<3;j++){
  const pts:number[]=[],idx:number[]=[]
  for(let i=0;i<=360;i++){
   let a=i*Math.PI/180,r=440-j*78,h=51-j*15+13*Math.sin(7*a+j)+10*Math.cos(14*a-j)+4*Math.sin(35*a)+rnd()*4
   for(let y of [-20,h])pts.push(r*Math.sin(a),y,-r*Math.cos(a))
   const k=i*2
   if(i)idx.push(k-2,k-1,k,k-1,k+1,k)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx)
  const mat=flat([0xde8d80,0xb26c71,0x764f66][j]);mat.side=T.DoubleSide;mat.fog=false
  const snowline={value:0}
  mat.userData.snowline=snowline
  mat.onBeforeCompile=s=>{
   s.uniforms.snowline=snowline
   s.vertexShader='varying vec3 ridge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridge=position;')
   s.fragmentShader=noise+'\nuniform float snowline;varying vec3 ridge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(snowline>0.){
     float face=ridge.x*.13+ridge.z*.07;
     float rock=noise(vec2(face+ridge.y*.093,ridge.y*.027));
     float streak=noise(vec2(face*3.-ridge.y*.22,ridge.y*.13));
     float peak=smoothstep(35.,38.,ridge.y+rock*18.+streak*7.);
     outgoingLight*=.65+.52*rock+.1*streak;
     outgoingLight=mix(outgoingLight,vec3(.98,.81,.78),peak*(.44+.38*rock)*snowline);
     outgoingLight=mix(outgoingLight,vec3(.51,.61,.79),1.-smoothstep(-12.,21.,ridge.y)*snowline);
    }
    #include <opaque_fragment>`)
  }
  ridges.push(mesh(scene,geo,mat,66))
 }
 const axis=V(),vertical=V(),up=V(0,1,0)
 let current=''
 return {sun,fill,follow(cam,c,level,time,weather,id,orla=false){
  const alpine=id===3
  const key=time+'-'+weather+'-'+alpine+'-'+orla
  if(key!==current){
   current=key
   sky.material.uniforms.day.value=time
   sky.material.uniforms.alpine.value=+alpine
   sky.material.uniforms.coast.value=+orla
   sky.material.uniforms.clouds.value=weather===0?0:weather===5?.16:weather===3?.88:.55
   dir.set([-.31,.18,orla?-.34:.195,.27][time],[.34,.89,alpine?.171:orla?.245:.196,.39][time],-1).normalize()
   if(!skies.has(key)){
    sky.position.set(0,0,0);dome.add(sky)
    if(skies.size>2){const oldest=skies.keys().next().value;skies.get(oldest).dispose();skies.delete(oldest)}
    skies.set(key,gen.fromScene(dome,0,.1,650));scene.add(sky)
   }
   scene.environment=skies.get(key).texture
   scene.fog.color.setHex(time===3?0x231c42:alpine?0xbdcee8:weather===4?0xb9c6d4:[0xe6c4bc,0x98caeb,0xffb394][time])
   ridges.forEach((m,i)=>m.material.color.setHex(time===3?[0x443158,0x302341,0x19132d][i]:alpine?[0xe6d1da,0xaca9c9,0x637a9d][i]:time===2?[0xde8d80,0xb26c71,0x764f66][i]:[0x98adc2,0x6b86a8,0x53728b][i]))
  }
  sky.material.uniforms.tick.value=clock
  sky.position.copy(cam.position)
  for(const m of ridges){
   m.position.set(cam.position.x,cam.position.y-(alpine?0:5),cam.position.z)
   m.material.userData.snowline.value=alpine&&time!==3?1:0
   m.scale.y=alpine?1.05:1
  }
  sun.target.position.set(c.x+Math.sin(c.a)*6,height(c.x,c.z,id),c.z-Math.cos(c.a)*6)
  const s=[16,24,34][level],texel=2*s/sun.shadow.mapSize.x
  axis.crossVectors(dir,up).normalize();vertical.crossVectors(axis,dir)
  for(const basis of [axis,vertical]){
   const d=sun.target.position.dot(basis)
   sun.target.position.addScaledVector(basis,Math.round(d/texel)*texel-d)
  }
  sun.position.copy(sun.target.position).addScaledVector(dir,88)
  Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s});sun.shadow.camera.updateProjectionMatrix()
 }}
}

export function pavement(scene){
 const rnd=seed(817)
 const grain=texture(512,512,(ctx,w,h)=>{
  const img=ctx.createImageData(w,h)
  for(let i=0;i<img.data.length;i+=4){
   img.data[i]=rnd()*210+20;img.data[i+1]=rnd()*210+20;img.data[i+2]=238;img.data[i+3]=255
  }
  ctx.putImageData(img,0,0)
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(75,75);grain.colorSpace=T.NoColorSpace
 const asphalt=standard(0x49444b,.8)
 asphalt.userData.persistent=grain.userData.persistent=true
 asphalt.normalMap=grain;asphalt.normalScale.setScalar(.29)
 asphalt.onBeforeCompile=s=>{
  s.fragmentShader=noise+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=vNormalMapUv;
   diffuseColor.rgb*=.62+.38*noise(p*2.1)+.28*noise(p*.4)+.24*texture2D(normalMap,p).r;
  `)
 }
 const terrain={value:0},orlaTerrain={value:0}
 const mask=texture(2048,2048,()=>{})
 mask.colorSpace=T.NoColorSpace
 grain.repeat.set(160,160)
 const floor=mesh(scene,new T.PlaneGeometry(6000,6000,80,80),asphalt,1200,0,-1350)
 floor.rotation.x=-Math.PI/2;floor.castShadow=false
 const old=asphalt.onBeforeCompile
 asphalt.onBeforeCompile=s=>{
  old(s)
  s.uniforms.biome=terrain;s.uniforms.mask={value:mask}
  s.uniforms.orlaTerrain=orlaTerrain
  s.fragmentShader='uniform float orlaTerrain;\n'+s.fragmentShader
  s.fragmentShader='uniform float biome;uniform sampler2D mask;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 block=fract(p*vec2(.66,.39));
   float joint=1.-smoothstep(.001,.006,min(block.x,block.y));
   float repair=step(.83,hash(floor(p*vec2(.66,.39))));
   float damp=smoothstep(.65,.87,noise(p*.74)+noise(p*5.)*.08);
   diffuseColor.rgb*=1.-repair*.14-joint*(repair+.12)*.36-damp*.2;
   roughnessFactor*=1.-damp*.52;
   float turf=biome==2.?0.:texture2D(mask,p/1200.).r;
   if(orlaTerrain>.5){
    if(p.x<${((1800+orlaShore)/5).toFixed(2)}) discard;
   }else if(biome==0. && (p.x<345. || (p.x<410. && p.y>370. && p.y<435. || p.x<380. && p.y>665. && p.y<860.)) && turf>.95) discard;
   vec3 land=biome==2.?vec3(.125,.166,.057):vec3(.093,.081,.102);
   diffuseColor.rgb=mix(diffuseColor.rgb,land*(.53+.64*noise(p*2.)),turf);
   roughnessFactor=mix(roughnessFactor,.95,turf);
   if(orlaTerrain>.5){
    vec2 metres=vec2(5.*p.x-1800.,1650.-5.*p.y);
    float plaza=1.-smoothstep(.38,1.,abs((metres.y-10.)/5.8));
    plaza*=smoothstep(-109.,-105.,metres.x)*(1.-smoothstep(-32.,-28.,metres.x));
    float walk=1.-smoothstep(3.9,4.3,abs(metres.x+105.2));
    vec2 grid=metres*vec2(2.3,1.9);
    vec2 cell=fract(grid);
    float seam=(1.-smoothstep(.01,.083,min(min(cell.x,1.-cell.x),min(cell.y,1.-cell.y))));
    seam*=1.-smoothstep(.08,.32,length(fwidth(grid)));
    float wave=sin(metres.y*.47+sin(metres.x*.65)*1.13);
    vec3 mosaic=mix(vec3(.11,.22,.24),vec3(.62,.47,.31),smoothstep(-.24,.22,wave));
    mosaic*=1.-.18*seam+.16*(hash(floor(grid))-.5);
    float mosaicMask=max(walk*turf,plaza*.87);
    vec3 garden=mix(vec3(.135,.192,.081),vec3(.29,.249,.15),noise(metres*.079));
    diffuseColor.rgb=mix(diffuseColor.rgb,garden*(.85+.28*noise(p*2.3)),turf);
    diffuseColor.rgb=mix(diffuseColor.rgb,mosaic,mosaicMask);
    roughnessFactor=mix(roughnessFactor,.86,mosaicMask);
   }
   `)
 }
 grain.repeat.set(1200,1200)
 const target=new T.WebGLRenderTarget(512,320)
 const mirror=new T.PerspectiveCamera(),proj=new T.Matrix4()
 const water=standard(0x343041,.116,.15)
 const enabled={value:1},puddleCenter={value:new T.Vector2(130,0)}
 water.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{neonCity:terrain,roadMask:{value:mask},mirrorTex:{value:target.texture},proj:{value:proj},enabled})
  s.uniforms.puddleCenter=puddleCenter
  s.fragmentShader='uniform vec2 puddleCenter;\n'+s.fragmentShader
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader=noise+'\nuniform float neonCity;uniform sampler2D roadMask;uniform mat4 proj;uniform sampler2D mirrorTex;uniform float enabled;varying vec3 wp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=wp.xz;
   float f=length((p-puddleCenter)/vec2(6.6,9.8))+.16*noise(p*1.3)+.08*noise(p*5.);
   if(neonCity==1.){
    f=texture2D(roadMask,(vec2(p.x,-p.y)+vec2(1800.,1650.))/6000.).r+distance(cameraPosition.xz,p)/53.+noise(p*2.)*.16;
   }
   if(neonCity==3.){
    f=length((p-puddleCenter)/vec2(${lake.rx}.,${lake.rz}.))+.034*noise(p*.29);
   }
   if(f>1.) discard;
   vec4 clip=proj*vec4(wp,1.);
   vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
   uv.y+=.003*(noise(p*vec2(4.,27.))-.5);
   vec3 ref=texture2D(mirrorTex,uv).rgb;
   float strength=neonCity==1.?(.14+.21*noise(p*vec2(2.,10.))):.77;
   if(neonCity==3.){
    float fresnel=pow(1.-clamp(normalize(cameraPosition-wp).y,0.,1.),4.);
    float frost=smoothstep(.42,.87,noise(p*.32)*.6+noise(p*3.)*.4);
    strength=(.21+.61*fresnel)*(1.-.47*frost);
    outgoingLight+=vec3(.065,.16,.22)*(.5+frost);
   }
   float edge=smoothstep(0.,.042,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   outgoingLight=mix(outgoingLight*.78,ref,edge*enabled*strength*(1.-smoothstep(.79,1.,f)));
   #include <opaque_fragment>`)
 }
 const puddle=mesh(scene,new T.PlaneGeometry(14,20),water,130,.014,0)
 puddle.rotation.x=-Math.PI/2;puddle.castShadow=false
 const dir=V(),up=V(0,1,0),clip=new T.Vector4(),q=new T.Vector4(),plane=new T.Plane()
 const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Box3()
 let age=0,valid=false
 return {water,asphalt,configure(id,orla=false){
  terrain.value=id;orlaTerrain.value=+orla
  valid=false;floor.visible=id!==3
  floor.position.y=id===2?-140:0
  puddle.position.set(lake.x,lake.y,lake.z)
  puddle.scale.set(lake.rx/7,lake.rz/10,1)
  puddleCenter.value.set(lake.x,lake.z)
  water.color.setHex(id===3?0x56879a:0x343041)
  if(id>=2){puddle.visible=id===3;return}
  const ctx=mask.image.getContext("2d")
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="white";ctx.fillRect(0,0,2048,2048)
  ctx.scale(2048/6000,2048/6000);ctx.translate(1800,4350)
  const x=orla?orlaPuddle.x:130,z=orla?orlaPuddle.z:0
  puddleCenter.value.set(x,z)
  puddle.visible=id!==2;puddle.position.set(x,.014,z);puddle.scale.setScalar(id===1?7:1)
  if(orla){paintOrla(ctx,'black',.15);mask.needsUpdate=true;return}
  ctx.strokeStyle="black";ctx.lineJoin="round";ctx.lineWidth=widths[id]*2+2
  ctx.beginPath();roads[id].forEach((p,i)=>ctx[i?"lineTo":"moveTo"](p.x,p.z));ctx.closePath();ctx.stroke()
  if(!id){
   ctx.beginPath();ctx.arc(-50,0,50,0,6.2832);ctx.stroke()
   ctx.beginPath();ctx.roundRect(0,-110,132,220,26);ctx.moveTo(0,0);ctx.lineTo(132,0);ctx.moveTo(66,-110);ctx.lineTo(66,110);ctx.stroke()
  }
  if(!id||id===1){
   ctx.lineWidth=widths[id]*2
   ctx.beginPath()
   for(let s=0;s<roads[id].length;s+=5){
    const off=insideLane(s,id)
    if(off){const p=route(s,off,id);ctx.lineTo(p.x,p.z)}
   }
   ctx.stroke()
  }
  if(hasBridge(id)){ctx.strokeRect(-260,-910,520,320);ctx.beginPath();ctx.moveTo(-260,-750);ctx.lineTo(260,-750);ctx.stroke()}
  mask.needsUpdate=true
 },reflect(r,cam,active,level,force=false){
  const id=terrain.value,ice=id===3
  if(id===1)puddle.position.set(cam.position.x,.012,cam.position.z)
  enabled.value=0
  if(!puddle.visible||!active||!water.visible||(!level&&!force)){valid=false;return}
  if(id!==1){
   const distance=cam.position.distanceToSquared(puddle.position)
   bounds.setFromObject(puddle)
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   if(distance>(ice?235:41)**2||!frustum.intersectsBox(bounds)){valid=false;return}
  }
  enabled.value=1
  const w=Math.min(r.domElement.width,[256,384,640][level])
  const h=Math.max(120,Math.round(w/clamp(cam.aspect,.7,2)))
  if(valid&&!force&&level===1&&++age%2&&target.width===w&&target.height===h)return
  target.setSize(w,h);valid=true
  mirror.copy(cam)
  const y=puddle.position.y
  mirror.position.y=2*y-cam.position.y
  cam.getWorldDirection(dir);dir.y*=-1
  mirror.up.copy(up).applyQuaternion(cam.quaternion);mirror.up.y*=-1
  mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld()

  // O plano da água vira o plano de corte próximo da câmera do reflexo.
  plane.set(up,-y).applyMatrix4(mirror.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(mirror.projectionMatrixInverse)
  clip.multiplyScalar(2/clip.dot(q))
  const m=mirror.projectionMatrix.elements
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  proj.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  floor.visible=puddle.visible=false
  r.setRenderTarget(target);r.render(scene,mirror);r.setRenderTarget(null)
  r.shadowMap.autoUpdate=false
  floor.visible=id!==3;puddle.visible=true
 }}
}
