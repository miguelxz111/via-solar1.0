import * as T from 'three'
import {seed,V} from './util'
import {display} from './motion'
import {exhaustOffset} from './bodywork'
import {winterSurface} from './winter'
import {cars,clamp,height,skyway,track,wet,wheelOffset,bodyWidths,type Car,type Pilot} from './road'

const smoke=0,snow=1,spray=2,spark=3,vapor=4
const capacity=360
const limits=[96,206,capacity],ranges=[21**2,34**2,52**2]
const durations=[1.04,.64,.49,.23,.7],carry=[.14,.07,.04,.48,0],riseSpeed=[.62,1.7,1.2,2.8,.58]
const rates=[31,51,72]
const maxCars=[1,3,5]
const contact=()=>({x:0,z:0,amount:0,kind:-1})
function history(){
 return {wheels:[contact(),contact(),contact(),contact()],hit:0,travel:0,exhaust:0,frame:-1}
}
type History=ReturnType<typeof history>

// A textura de fumaça usa uma semente fixa. Duas amostras em movimento variam o contorno
// sem calcular ruído fractal para cada pixel transparente.
function cloudTexture(){
 const n=128,random=seed(4132),values=new Float32Array(n*n)
 for(let grid=4;grid<=64;grid*=2){
  const cells=Float32Array.from({length:grid*grid},random)
  const at=(x:number,y:number)=>cells[x%grid+grid*(y%grid)]
  const smooth=(x:number)=>x*x*(3-2*x)
  for(let i=0;i<n*n;i++){
   const x=(i%n)*grid/n,y=Math.floor(i/n)*grid/n
   const u=Math.floor(x),v=Math.floor(y),tx=smooth(x-u),ty=smooth(y-v)
   const a=at(u,v)*(1-tx)+at(u+1,v)*tx
   const b=at(u,v+1)*(1-tx)+at(u+1,v+1)*tx
   values[i]+=(a*(1-ty)+b*ty)*2/grid
  }
 }
 const tex=new T.DataTexture(Uint8Array.from(values,x=>255*x),n,n,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

export function trails(scene:T.Scene,print){
 const geo=new T.InstancedBufferGeometry()
 const plane=new T.PlaneGeometry()
 geo.setAttribute('position',plane.attributes.position)
 geo.setIndex(plane.index)
 const buffer=(name:string,size=4)=>{
  const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*size),size)
  attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,attr)
  return attr
 }
 const origin=buffer('origin'),shape=buffer('shape'),flow=buffer('flow'),ground=buffer('ground',1)
 const mat=new T.ShaderMaterial({
  uniforms:{noiseMap:{value:cloudTexture()},tint:{value:new T.Color()}},
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 origin,shape,flow;
   attribute float ground;
   varying float clearance;
   varying vec2 coord;
   varying vec4 info;
   void main(){
    vec4 eye=viewMatrix*vec4(origin.xyz,1.);
    vec2 dir=(viewMatrix*vec4(flow.xyz,0.)).xy;
    dir=normalize(dir+vec2(.0001,.0001));
    vec2 size=vec2(shape.x,origin.w);
    vec2 offset=position.xy*size;
    vec2 delta=offset.x*dir+offset.y*vec2(-dir.y,dir.x);
    eye.xy+=delta;
    clearance=(ground+dot(delta,viewMatrix[1].xy))/max(.35,origin.w);
    coord=position.xy;
    info=vec4(shape.y*smoothstep(.45,2.,-eye.z),shape.z,shape.w,flow.w);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform sampler2D noiseMap;
   uniform vec3 tint;
   varying float clearance;
   varying vec2 coord;
   varying vec4 info;
   void main(){
    float r=length(coord);
    if(r>.5)discard;
    vec2 uv=coord*.87+info.z;
    float age=info.w;
    float grain=texture2D(noiseMap,uv+vec2(age*.13,0.)).r;
    float density=texture2D(noiseMap,uv*1.93-vec2(0.,age*.28)).r;
    float edge=1.-smoothstep(.08,.5,r+.24*(.52-grain));
    float opacity=edge*info.x*smoothstep(.35,1.3,grain+density);
    vec3 col=tint*(.65+grain*.71);
    if(info.y>2.5&&info.y<3.5){
     col=vec3(4.,1.13,.14);opacity=info.x*(1.-smoothstep(.13,.49,r));
    }else if(info.y>.5&&info.y<2.5){
     col=vec3(.78,.89,1.1)*(.7+grain*.55);
     if(info.y>1.5)opacity*=.58+smoothstep(.54,.68,density);
    }
    gl_FragColor=vec4(col,opacity*smoothstep(.0,.29,clearance));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const cloud=new T.Mesh(geo,mat)
 cloud.frustumCulled=false;cloud.visible=false;cloud.renderOrder=3;scene.add(cloud)
 const particles=Array.from({length:capacity},()=>({pos:V(),vel:V(),kind:0,life:0,duration:1,strength:0,phase:0,base:0}))
 let states=new WeakMap<Car,History>(),serial=0,cursor=0,random=seed(571)
 let level=1
 function emit(c:Car,kind:number,x:number,z:number,side:number,strength:number,age:number){
  const p=particles[cursor++%limits[level]]
  const sn=Math.sin(c.a),cs=Math.cos(c.a)
  const lift=c.deck?skyway(x):0
  p.base=height(x,z)+lift
  p.pos.set(x,p.base+(kind===vapor?.27:kind===spark?.31:.122),z)
  p.kind=kind;p.strength=strength;p.phase=random()*12
  p.duration=durations[kind]*(.83+random()*.33)
  p.life=p.duration-age
  const speed=Math.abs(c.v)
  const forward=c.v*carry[kind]-(kind===vapor?1.5:0)
  const across=side*(.36+random()*.9+(kind===spray?speed*.048:0))+c.lat*.21
  const rise=riseSpeed[kind]*(.65+random()*.72)
  p.vel.set(sn*forward+cs*across,rise,-cs*forward+sn*across)
  p.pos.addScaledVector(p.vel,age)
 }
 function source(key:Car,c:Car,dt:number,hero:boolean){
  let h=states.get(key)
  if(!h){h=history();states.set(key,h)}
  const continuous=h.frame===serial-1&&Math.abs(c.travel-h.travel)<18
  h.travel=c.travel;h.frame=serial
  const speed=Math.abs(c.v),sn=Math.sin(c.a),cs=Math.cos(c.a)
  const strength=hero?1:.63
  for(let i=0;i<4;i++){
   const w=h.wheels[i],front=i<2,side=i%2?1:-1
   const axle=cars[c.id].base*(front?.5:-.5),lateral=wheelOffset(c.id)*side
   const x=c.x+axle*sn+lateral*cs,z=c.z-axle*cs+lateral*sn
   const skid=front?c.frontSkid:c.rearSkid
   const surface=track.id===3?winterSurface(x,z):null
   const powder=surface?.snow??0,ice=surface?.ice??0
   const water=wet(x,z)?surface?.asphalt??1:0
   const kind=powder>.12?snow:water>.1?spray:smoke
   const weight=kind===snow?powder:kind===spray?water:skid*(1-ice)
   const power=weight*clamp(speed/(kind===smoke?8:22))
   const linked=continuous&&w.kind===kind&&Math.hypot(x-w.x,z-w.z)<18
   if(!linked||power<.035)w.amount=0
   if(power>=.035){
    const rate=rates[level]*power*strength*(kind===smoke?1:front?.47:.8)
    w.amount+=dt*rate
    while(w.amount>=1){
     w.amount--
     const age=w.amount/rate
     const t=linked?age/dt:0
     emit(c,kind,x+(w.x-x)*t,z+(w.z-z)*t,side,strength*Math.sqrt(power),age)
    }
   }
   if(hero)print(i,x,z,c.deck,kind===snow?powder:kind===smoke?weight:0,kind===snow,linked)
   w.x=x;w.z=z;w.kind=kind
  }
  if(continuous&&c.wallHit>h.hit&&c.impact>.37){
   for(let j=0;j<Math.ceil(c.impact*8);j++)emit(c,spark,c.hitX,c.hitZ,j%2?1:-1,c.impact,0)
  }
  h.hit=c.wallHit
  if(hero&&c.id!==5&&track.id===3&&speed<11){
   h.exhaust+=dt*10
   while(h.exhaust>=1){
    h.exhaust--
    const d=2.36*cars[c.id].base/2.86
    for(const side of [-1,1]){
     const x=side*exhaustOffset(c.id)*bodyWidths[c.id]
     emit(c,vapor,c.x+cs*x-sn*d,c.z+sn*x+cs*d,side,.39*(1-speed/11),0)
    }
   }
  }
 }
 const near:Pilot[]=[]
 const buffers=[origin,shape,flow,ground]
 function update(key:Car,c:Car,drivers:Pilot[],alpha:number,dt:number,quality:number,night:boolean){
  if(!dt)return
  serial++;level=quality
  mat.uniforms.tint.value.setHex(night?0x8899bc:0xe4e1dd)
  let count=0
  for(const p of particles){
   if(p.life<=0)continue
   p.life-=dt
   p.pos.addScaledVector(p.vel,dt)
   if(p.kind===snow||p.kind===spray||p.kind===spark)p.vel.y-=dt*(p.kind===spark?14:6)
  }
  source(key,c,dt,true)
  near.length=0
  const dist=(p:Pilot)=>(p.car.x-c.x)**2+(p.car.z-c.z)**2
  for(const p of drivers){
   if(p.abandoned||p.finish||dist(p)>ranges[level])continue
   let i=near.length
   while(i&&dist(p)<dist(near[i-1]))i--
   if(i<maxCars[level]){
    near.splice(i,0,p)
    if(near.length>maxCars[level])near.pop()
   }
  }
  for(const p of near)source(p.car,display(p.car,alpha),dt,false)
  for(const p of particles){
   if(p.life<=0)continue
   const t=1-p.life/p.duration,k=p.kind
   let width=.64+3.7*t,depth=.48+3*t,opacity=.46*(1-t)**1.45
   if(k===snow){width=.48+1.48*t;depth=.31+1.22*t;opacity=.71*(1-t)}
   if(k===spray){width=.94+2.6*t;depth=.24+1.08*t;opacity=.47*(1-t)}
   if(k===spark){width=.22;depth=.037;opacity=1-t}
   if(k===vapor){width=depth=.27+t*1.17}
   origin.setXYZW(count,p.pos.x,p.pos.y,p.pos.z,depth)
   ground.setX(count,p.pos.y-p.base)
   shape.setXYZW(count,width,opacity*p.strength,k,p.phase)
   flow.setXYZW(count++,p.vel.x,p.vel.y,p.vel.z,t)
  }
  geo.instanceCount=count
  if(count)for(const attr of buffers){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true
  }
 }
 function clear(){
  for(const p of particles)p.life=0
  states=new WeakMap();geo.instanceCount=cursor=serial=0;random=seed(571)
 }
 clear()
 return {update,clear,cloud}
}
