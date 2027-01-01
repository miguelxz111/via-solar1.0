import {preview as service,installed} from './tuning'
import {studio} from './editor'
import {peopleView} from './people-view'
import {populate} from './pedestrians'
import {walking,foot,avatar} from './walk'
import {blocked,floorAt,places} from './district'
import {destination} from './guide'
import * as T from 'three'
import {V,ao,flat,mesh,texture,box,sign} from './util'
import {display,clearMotion} from './motion'
import {state as simulation,distance,route,clamp,gates,ghostTime,race,clearance,angle} from './road'
import {makeCar} from './car'
import {exhaustOffset} from './bodywork'
import {vehicle as createVehicle,integrate,bodyWidths} from './road'
import {environment,pavement} from './environment'
import {scenery,release} from './scenery'
import {fleet} from './fleet'
import {cabin} from './cabin'
import {tunnelAt} from './tracks'
import {effects} from './effects'
import {farol} from './orla'
import {cars,config,track,height,slope,clock,bots,traffic,ghost,cityLap,skyway,avenue,insideLane,nearest} from './road'
export const cameraNames=['Perseguição','Panorâmica','Cockpit','Capô','Para-choque']
export const optics={camera:0,ghost:true,back:false,orbit:0,vertical:0,garage:false,interior:false,zoom:1,angle:.78,
 seat:0,head:true,zoomSpeed:true,drivingBlur:false,fov:74,shake:true,blur:false,paint:cars.map(x=>x.paint),finish:cars.map(()=>0),rims:cars.map(()=>0)}
export const stats={calls:0,triangles:0}
export const shots=['Carro e pintura','Rua molhada','Árvores contra o sol','Cidade noturna','Cockpit','Faróis na chuva','Serra Dourada','Reflexos urbanos','Velocidade','Nitro','Bosque nevado','Lago congelado','Drift na Orla']
export const driftShot=shots.indexOf('Drift na Orla')

export function view(canvas:HTMLCanvasElement){
 let c=simulation
 const r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.08,660)
 const walkers=peopleView(scene)
 const env=environment(scene,r),road=pavement(scene),crowd=fleet(scene),inside=cabin(scene),fx=effects(scene,r)
 let variant=-1,comparing=false,mapId=-1,orlaScene=false,carKey='',town:any,vehicle:any,night=false,water=0,driveMode=false,shot=-1,motion=true,fog=.007
 function prepare(id:number,orla:boolean){
  if(mapId!==id||variant!==track.variant||orlaScene!==orla){
   variant=track.variant;orlaScene=orla
   if(town)release(town.root)
   town=scenery(scene,id,road.asphalt,orla);mapId=id;road.configure(id,orla)
  }
  const opening=orla&&!track.farol&&driveMode&&shot<0&&!race.active&&!race.done
  const setup=service.setup??installed[config.car],rims=service.style?.rims??optics.rims[config.car]
  const key=config.car+'-'+rims+'-'+opening+'-'+setup.visual
  if(key!==carKey){
   if(vehicle)release(vehicle.car)
   vehicle=makeCar(scene,config.car,rims,opening,setup);carKey=key
  }
 }
 r.info.autoReset=false
 const ghostFrame:[number,number,number,number]=[0,0,0,0]
 function sampleGhost(t:number){
  if(!optics.ghost||!race.active||!ghost.length||t>ghost[ghost.length-1][0])return null
  const i=Math.max(0,Math.floor((t-ghost[0][0])/.075))
  const a=ghost[i]||ghost[ghost.length-1],b=ghost[i+1]||a
  const f=clamp((t-a[0])/.075)
  ghostFrame[1]=a[1]+(b[1]-a[1])*f
  ghostFrame[2]=a[2]+(b[2]-a[2])*f
  ghostFrame[3]=a[3]+angle(b[3]-a[3])*f
  return ghostFrame
 }
 const gate=new T.Group();scene.add(gate)
 const glow=flat(0x36ffdd);glow.fog=false;glow.toneMapped=false
 for(let s of [-1,1])mesh(gate,new T.CylinderGeometry(.14,.14,3.8),glow,s*7,1.9)
 const ring=mesh(gate,new T.TorusGeometry(7,.135,6,50,Math.PI),glow)
 ring.scale.y=.36;ring.position.y=3.8
 const finish=new T.Group()
 scene.add(finish)
 const flags=texture(512,64,(ctx)=>{
  for(let i=0;i<32;i++)for(let j=0;j<4;j++){
   ctx.fillStyle=(i+j)%2?'#181423':'#fff2da'
   ctx.fillRect(16*i,16*j,16,16)
  }
 })
 box(finish,new T.MeshBasicMaterial({map:flags}),0,.045,0,20,.022,1.6)
 const dark=flat(0x211a2b)
 const board=sign('VIA SOLAR    ///    META','#25121a','#ffae45',43)
 box(finish,board,0,6,0,14.4,1.41,.22)
 for(const s of [-1,1]){
  box(finish,dark,8.6*s,6,0,3,1.41,.22)
  box(finish,flat(0xffa246),10*s,3,0,.22,6,.25)
 }

 const pin=mesh(scene,new T.RingGeometry(.94,1.06,36),flat(0xffb733))
 pin.rotation.x=-Math.PI/2
 const markers=new T.Group()
 const posts=new T.InstancedMesh(new T.CylinderGeometry(.09,.19,.72,6),flat(0xff8037),2*Math.ceil(farol.length/4))
 const turns=[sign('‹ ‹ ‹','#ffcc66','#1f1b2d',88),sign('› › ›','#ffcc66','#1f1b2d',88)]
 let n=0
 for(let s=0;s<farol.length;s+=4){
  for(const side of [-1,1]){
   const p=farol.point(s,side*farol.width)
   posts.setMatrixAt(n++,new T.Matrix4().makeTranslation(p.x,.36,p.z))
  }
  const p=farol.point(s)
  if(p.k&&s%8===0){
   const q=farol.point(s,-Math.sign(p.k)*farol.width)
   box(markers,turns[Number(p.k>0)],q.x,1.26,q.z,3.6,1,.15).rotation.y=-q.a+Math.sign(p.k)*.62
  }
 }
 markers.add(posts);scene.add(markers)
 const jets=[-1,1,-1,1].map(()=>mesh(scene,new T.ConeGeometry(.135,1,16,1,true),new T.MeshBasicMaterial({color:0x55eeff,transparent:true,opacity:.81,blending:T.AdditiveBlending,depthWrite:false})))
 for(const jet of jets)jet.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 flame;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   flame=vec2(uv.y,abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz))));
  `)
  shader.fragmentShader='varying vec2 flame;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float hot=pow(1.-flame.x,1.45)*smoothstep(.0,.68,flame.y);
   outgoingLight+=vec3(.74,.65,.48)*hot*hot;
   diffuseColor.a*=hot;
   #include <opaque_fragment>
  `)
 }
 let level=1,scale=1,blend=0,yaw=c.a
 const arm=V(),aim=V(),drivers:typeof bots=[]
 let warmGrid=false,trafficPass=-1
 let zoom=0,space=1,viewKey=-1
 function size(l=level,s=scale){
  level=l;scale=s
  const f=Math.min(devicePixelRatio,[1,1.35,1.8][level])*s
  const w=Math.floor(innerWidth*f),h=Math.floor(innerHeight*f)
  if(canvas.width!==w||canvas.height!==h)r.setSize(w,h,false)
  cam.aspect=innerWidth/innerHeight
  const n=[512,1024,1536][l]
  if(env.sun.shadow.mapSize.x!==n){
   env.sun.shadow.mapSize.set(n,n);env.sun.shadow.map?.dispose();env.sun.shadow.map=null
  }
 }
 const smooth=t=>clamp(t)**2*(3-2*clamp(t))
 const segment=(d,a,b)=>smooth((d-a)/15)*smooth((b-d)/15)

 // O comparador usa um carro à parte para repetir o drift de freio de mão.
 // Os dois lados desenham a mesma pose e reaproveitam as mesmas partículas.
 let demo=createVehicle(),step=0,remainder=0,showWake=false,showMarks=false
 function driftPreview(dt:number){
  if(shot!==driftShot||step>=400){
   fx.clear()
   demo=Object.assign(createVehicle(config.car),{x:-60,z:-3,a:Math.PI/2,v:21})
   remainder=shot===driftShot?0:131
   step=0
  }
  remainder+=dt*120
  while(remainder>=1){
   integrate(demo,{gas:step<66?.5:step<134?0:.65,hand:step>=66&&step<130,
    steer:step>=60&&step<108?.4:step>=108&&step<207?-1:0,brake:0},1/120,true)
   fx.wake.update(demo,demo,[],1,1/120,level,false)
   step++;remainder--
  }
  return demo
 }
 function pose(drive:boolean,dt:number,reduced:boolean,preset=-1,alpha=1){
  c=display(simulation,alpha)
  const drifting=preset===driftShot
  if(shot===driftShot&&!drifting)fx.clear()
  const preview=drifting?driftPreview(dt):null
  shot=preset;driveMode=drive;motion=!reduced
  const id=preset<0?track.id:[0,0,0,1,0,1,2,1,0,1,3,3,0][preset]
  const time=preset<0?track.time:[2,2,2,3,2,3,0,3,2,3,2,2,2][preset]
  const weather=preset<0?track.weather:preset===5?3:id===3?5:id===1?2:0
  water=weather===2?.5:weather===3?1:0;night=time===3
  fog=[.006,.008,.009,.012,.024,.0067][weather]
  prepare(id,drifting||preset<0&&track.orla)

  const garage=optics.garage&&preset<0
  const p=preview?preview:preset<0&&!garage?c:{...c,...(garage&&track.orla?{x:-55,z:38,a:0,k:0}:preset===1||preset===2?avenue(preset===1?423:161):route(garage?18:[32,423,161,44,20,80,645,80,400,380,56,326][preset],0,id)),steer:0,spin:0,rearSpin:0,v:0,slip:0,roll:0,pitch:0,lights:true}
  const inhabited=preset<0&&track.orla&&!track.farol&&drive&&!race.active&&!race.done&&!garage
  const walkingNow=inhabited&&foot()
  const focus=walkingNow?avatar:p
  if(inhabited)populate(level,focus)
  town.update(clock,focus,level)
  pin.visible=false
  if(inhabited&&walking.goal>=0&&walking.room<0){
   const target=destination(c),store=places[walking.goal]
   const x=target.x,z=target.z+(store?store.face*1.35:0)
   const d=Math.hypot(x-focus.x,z-focus.z)
   if(d>1.5&&d<63){
    pin.visible=true
    pin.position.set(x,floorAt(x,z)+.035,z)
    pin.scale.setScalar(store?.95:walking.course>=0?2.5:1.3)
    pin.rotation.x=-Math.PI/2+Math.atan(floorAt(x,z-.5)-floorAt(x,z+.5))
   }
  }
  const lift=p.lift||0
  const portrait=cam.aspect<.94
  const col=service.style?.paint??optics.paint[config.car]
  vehicle.update(p,id,inhabited,(service.setup??installed[config.car]).t.ride);vehicle.red.color.set(col)
  vehicle.car.position.y+=lift
  const y=vehicle.car.position.y
  jets.forEach((jet,i)=>{
   const electric=p.id===5,L=(electric?1.42:1.06)+(reduced?0:.18*Math.sin(clock*49+i))
   jet.material.color.setHex(electric?0x23ffff:0x5b8cff)
   const x=electric?.62:i>=2?.754:exhaustOffset(p.id)
   jet.position.set((i%2?1:-1)*x*bodyWidths[p.id],(electric?.255:.296)+vehicle.suspension.position.y-.025,(electric?2.28:2.33)*cars[p.id].base/2.86+L*.5).applyQuaternion(vehicle.car.quaternion).add(vehicle.car.position)
   jet.quaternion.copy(vehicle.car.quaternion);jet.rotateX(Math.PI/2);jet.scale.set(electric?1.84:.58,L,electric?.25:.58)
   jet.visible=false
  })
  if(lift&&Math.abs(p.x)>30)vehicle.car.rotateX(-Math.sign(p.x)*Math.sin(p.a)*.058)
  if(preset<0&&!garage){
   blend+=((drive?1:0)-blend)*(reduced?1:1-Math.exp(-dt*4.3))
   const slip=clamp(-c.slip,-.52,.52)*clamp(c.v/12)
   yaw+=angle(c.a+slip*.48-yaw)*(1-Math.exp(-dt*(portrait?13:10)))
   if(!drive||reduced)yaw=c.a

  }

  const elapsed=ghostTime()
  const ghostPose=sampleGhost(elapsed)
  crowd.root.visible=preset<0&&!garage
  drivers.length=0
  if(crowd.root.visible)drivers.push(...bots,...traffic)
  crowd.draw(drivers,walkingNow?{...p,...avatar}:p,ghostPose,alpha,level)
  if(preset<0&&!garage)fx.wake.update(simulation,c,drivers,alpha,dt,level,night)
  showWake=(drifting||preset<0&&!garage)&&fx.wake.cloud.geometry.instanceCount>0
  markers.visible=track.farol&&preset<0&&!garage
  finish.visible=(race.active||race.done)&&!garage&&preset<0
  if(finish.visible){
   const line=gates[gates.length-1]
   finish.position.set(line.x,height(line.x,line.z),line.z)
   finish.rotation.set(Math.atan(slope(line.x,line.z,line.a)),-line.a,Math.atan(slope(line.x,line.z,line.a+1.57)),'YXZ')
   finish.scale.x=track.width/10
  }
  gate.visible=race.active&&!garage&&race.index!==gates.length-1
  if(gate.visible){
   const g=gates[race.index]
   const extra=insideLane(nearest(g.x,g.z))/2
   const offset=config.reverse?-extra:extra
   gate.position.set(g.x+Math.cos(g.a)*offset,height(g.x,g.z)+.08,g.z+Math.sin(g.a)*offset)
   gate.rotation.y=-g.a;gate.scale.x=(track.width+extra)/7
  }
  const b=preset<0?blend:0
  const d=distance%(track.id?659:cityLap)
  const side=reduced||preset>=0?0:Math.max(segment(d,52,122),segment(d,379,457))
  const wide=reduced||preset>=0?0:Math.max(segment(d,179,276),segment(d,524,619))
  const a=p.a+(portrait?.364:.438)+side*.98-wide*.27
  function local(angle,x,h,z){
   const xx=p.x+Math.cos(angle)*x-Math.sin(angle)*z,zz=p.z+Math.sin(angle)*x+Math.cos(angle)*z
   return V(xx,height(xx,zz,id)+h+(lift?skyway(xx):0),zz)
  }
  const depth=portrait?Math.max(6.3,3.93/cam.aspect):Math.max(6.22,9.52/cam.aspect)
  let eye=local(a,0,1.32+wide*2,Math.min(depth+wide*2.2+side*1.55,11-2.3*side))
  let target=local(a,0,portrait?.64:1.21,0)
  let shift=portrait||preset>=0?0:Math.min(.14,cam.aspect*.106)+side*.017
  let fov=portrait?Math.max(66,2*Math.atan(.264/cam.aspect)*180/Math.PI):Math.max(44,2*Math.atan(.496/cam.aspect)*180/Math.PI)
  if(preset===1){eye=V(134.6,1.48,-7.3);target=V(127,1.16,4);fov=portrait?74:58}
  if(preset===2){eye=V(-3,1.6,-70);target=V(0,2.6,-80);fov=62}
  if(preset===5||preset===7){eye=local(a,0,2.65,portrait?11:8.8);target=local(p.a,0,.42,-3)}
  if(preset===11){eye=local(1.05,0,3.4,8.2);target=local(.7,0,.92,-1.1);fov=portrait?76:58}
  if(drifting){eye=local(Math.PI/2-.29,0,1.69,portrait?9:7.7);target=local(p.a,0,.51,.6);fov=portrait?71:53}
  if(preset===6){eye=local(a,0,4,10);target=local(p.a,0,1,-3)}
  const far=optics.camera===1,back=optics.back&&drive
  const orbit=back?Math.PI:optics.orbit
  const speedZoom=optics.zoomSpeed&&!reduced?clamp(Math.abs(c.v)/95):0
  // Ao sair do lobby, leva a câmera para trás do carro, mesmo se a prévia estiver de lado.
  const exploring=drive&&!race.active&&!race.done&&preset<0
  const approach=exploring?1.5*(1-b):0
  const key=drive?(back?5:optics.camera):-1
  const cut=key!==viewKey||!drive||preset>=0
  viewKey=key
  const damp=(rate:number)=>cut?1:1-Math.exp(-dt*rate)
  const push=optics.zoomSpeed&&!reduced?clamp(c.ax/12,-1,1)*1.6+(c.boosting?4.5:0):0
  zoom+=(speedZoom*16+push-zoom)*damp(5.5)
  const dir=yaw+orbit
  const radius=(far?9.75:portrait?7.35:6.52)+zoom*.077+approach
  const travel=back||reduced?0:clamp(-p.slip*.66+p.yaw*(.24+.16*speedZoom),-.48,.48)*clamp(p.v/14)
  const lead=back||reduced?0:clamp(p.steer*(portrait?.94:1.75),-.68,.68)
  const focal=local(p.a+orbit+travel,lead,1.01,-4-clamp(p.v/46)*1.9)
  const center=vehicle.car.position
  aim.lerp(focal.sub(center),damp(reduced?20:12))
  // Suaviza a distância em relação ao carro para que a câmera acompanhe bem nas retas rápidas.
  const desired=local(dir,0,(far?4.52:2.47)-speedZoom*.24+optics.vertical,radius).sub(center)
  desired.y=clamp(desired.y,1.35,6.7)
  const vertical=arm.y+(desired.y-arm.y)*damp(7)
  arm.lerp(desired,damp(reduced?26:16));arm.y=vertical
  let room=1
  if(drive&&b>0){
   const steps=Math.ceil(Math.hypot(arm.x,arm.z)/.36)
   const margin=.52+.14*speedZoom
   for(let j=1;j<=steps;j++){
    const t=j/steps,x=p.x+arm.x*t,z=p.z+arm.z*t
    const obstructed=inhabited?blocked(x,z,margin,y+.6+arm.y*t,.3):clearance(x,z,p.deck)<margin
    if(obstructed||height(x,z,id)>y+.6+arm.y*t){
     room=Math.max(.04,(j-1)/steps);break
    }
   }
  }
  space=room<space?room:space+(room-space)*damp(3.7)
  const chase=V().copy(center).addScaledVector(arm,space)
  chase.y=center.y+arm.y+(1-space)*1.36
  if(drive&&!track.orla&&!p.deck&&id<3&&chase.y-y>5){
   const roof=nearest(chase.x,chase.z)
   if(tunnelAt(roof,id)||tunnelAt(roof-4,id)||tunnelAt(roof+4,id))
    chase.y=Math.min(chase.y,height(chase.x,chase.z,id)+5.82)
  }
  const follow=exploring?1:b
  if(exploring)shift=0
  eye.lerp(chase,follow)
  target.lerp(focal.copy(center).addScaledVector(aim,.36+.64*space),follow)
  fov=T.MathUtils.lerp(fov,(portrait?68:55)+zoom,b)
  if(garage){
   eye=local(p.a+optics.angle,0,1.74+optics.vertical,depth*optics.zoom)
   target=local(p.a+optics.angle,0,portrait&&!service.setup?-1.09:.89,0)
   shift=portrait?0:service.setup?-.224:innerWidth<920?-.229:-.184
  }
  const cabinShot=!drive&&!reduced&&preset<0&&!garage&&d>295&&d<315
  const wheelShot=!drive&&!reduced&&preset<0&&!garage?segment(d,465,510):0
  if(wheelShot){
   eye.lerp(local(p.a,-4.4,.54,1.85),wheelShot)
   target.lerp(local(p.a,0,.69,.26),wheelShot)
  }
  if(race.active&&race.count>3&&drive&&!reduced&&preset<0){
   const intro=smooth((race.count-3)/1.8)
   eye.lerp(local(p.a+intro*1.4,0,2.9+intro*2,7),intro)
   target.lerp(local(p.a,0,.92,-.25),intro)
  }
  const kind=walkingNow?0:back||race.active&&race.count>3&&drive?0:preset===4||cabinShot||garage&&optics.interior?2:drive&&b>.55?optics.camera:0
  const fp=kind===2
  inside.root.visible=fp;vehicle.model.visible=!fp&&kind!==4
  for(const w of vehicle.wheels)w.pivot.visible=vehicle.model.visible
  if(kind>=2){
   const pitch=motion&&optics.head?p.pitch:0,roll=motion&&optics.head?p.roll:0
   inside.root.position.copy(vehicle.car.position)
   inside.root.position.y+=vehicle.suspension.position.y-.025
   inside.root.quaternion.copy(vehicle.car.quaternion)
   inside.root.rotateX(pitch*.55);inside.root.rotateZ(roll*.48)
   const mount=(x,y,z)=>V(x,y,z).applyQuaternion(inside.root.quaternion).add(inside.root.position)
   if(fp){
    inside.update(p,col,clock,water)
    eye=mount(roll*.51,1.216+pitch*.14+optics.seat*.005,.34+optics.seat*.009)
    target=mount(p.steer*.48,-.27,-8)
    fov=optics.fov+(portrait?13:0)+zoom*.375
   }else{
    const hood=kind===3
    eye=mount(0,hood?1.15:.48,hood?-1.09:-2.61);target=mount(0,.55,-12)
    fov=(portrait?77:64)+zoom*.75
   }
   shift=0
  }
  if(drive&&motion&&optics.shake){
   eye.y+=Math.sin(clock*84)*(.009*speedZoom+c.impact*.095)
   eye.x+=Math.sin(clock*59)*c.impact*.07
  }
  walkers.draw(inhabited,vehicle,p,kind,clock,dt,alpha,level,eye,target,reduced)
  if(walkingNow){fov=portrait?73:61;shift=0}
  cam.position.copy(eye);cam.lookAt(target);cam.fov=fov
  const tuning=garage&&service.setup
  const stacked=tuning&&(innerWidth<=570||innerHeight>=innerWidth)
  cam.setViewOffset(innerWidth,innerHeight,stacked?0:-shift*innerWidth*(tuning?1:1-b),stacked?innerHeight*.329:0,innerWidth,innerHeight)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  env.follow(cam,focus,level,time,weather,id,orlaScene)
  fx.weather(focus,clock,walkingNow&&walking.room>=0?0:water,level,dt,weather===5,reduced,garage||preset>=0&&!drifting)
  showMarks=fx.marks.visible
  for(const m of vehicle.beams)m.visible=(level===2||preset===5)&&p.lights&&(night||p.z< -50||water>0||weather>=4)
 }
 function draw(off='',compare=false){
  comparing=compare
  const on=(id)=>off!==id&&off!=='all'
  const light=on('color'),rough=on('rough'),damp=on('wet')&&(mapId===1||water)
  fx.wake.cloud.visible=showWake&&on('tires')
  fx.marks.visible=showMarks&&on('tires')
  r.info.reset()
  env.sun.castShadow=on('shadows')
  ao.opacity=on('contact')?.87:0
  road.asphalt.normalScale.setScalar(on('grain')?.25:0)
  road.asphalt.roughness=rough?(damp?.29:.81):.52
  road.water.roughness=rough?.115:.52
  road.asphalt.color.setHex(damp?0x323243:orlaScene?0x42454d:0x49444b)
  town.paint.roughness=town.gold.roughness=rough?.42:.52
  const finish=service.style?.finish??optics.finish[config.car]
  vehicle.red.metalness=on('paint')?[.46,.16,.12,.68][finish]:0
  vehicle.red.roughness=rough?[.23,.16,.75,.26][finish]:.52
  vehicle.red.clearcoat=on('coat')&&finish!==2?1:0
  vehicle.red.iridescence=finish===3?.85:0
  vehicle.glass.roughness=rough?.12:.52
  scene.environmentIntensity=on('env')?(night?.27:.57):0
  scene.fog.density=on('fog')?fog:0
  env.sun.intensity=night?.68:light?(orlaScene?3.05:3.5)-water*2.5:1.3
  env.fill.intensity=night?.88:light?orlaScene?1.62:mapId===3?1.26:1.16:1.6
  env.fill.color.setHex(night?0x90a5ff:mapId===3||orlaScene?0xb8d5ff:0xffe8fc)
  env.sun.color.setHex(night?0x5189fe:light?orlaScene?0xffb078:0xffc38a:0xffffff)
  r.toneMapping=on('grade')?T.ACESFilmicToneMapping:T.NoToneMapping;r.toneMappingExposure=1.08
  for(const lamp of vehicle.lamps)lamp.intensity=light&&(shot>=0||c.lights)?(night?162:80):0
  for(const m of vehicle.beams)m.material.opacity=light&&on('beam')?.047:0
  if(inside.root.visible)inside.reflect(r,vehicle.car,level,comparing)
  const interior=inside.root.visible
  inside.root.visible=false
  road.water.visible=mapId!==2&&on('wet')
  road.reflect(r,cam,on('reflection')&&on('wet'),level,comparing)
  inside.root.visible=interior
  const post=level>0||comparing
  if(drivers.length&&trafficPass!==+post){
   fx.warmup(cam,post,crowd.root)
   trafficPass=+post
  }
  if(warmGrid&&race.active&&race.count>0){
   warmGrid=false
   fx.warmup(cam,post)
  }
  const blur=motion&&on('motion')?(shot===8?.78:level===2&&!driveMode&&optics.blur&&shot===-1?.39:driveMode&&optics.drivingBlur?.69*clamp((Math.abs(c.v)-25)/65):0):0
  const boost=(shot===9||shot<0&&c.boosting)&&on('jets')&&!interior&&!optics.garage
  const pop=!boost&&shot<0&&!interior&&!optics.garage&&on('jets')&&level>0&&motion&&
   c.spec!==5&&c.setup?.t.exhaust===2&&c.shift>0&&c.gas>.76&&c.rpm>4400
  for(let i=0;i<jets.length;i++){
   jets[i].visible=(boost||pop)&&(i<2||config.car!==5&&config.car!==2)
   if(pop){jets[i].translateY(-jets[i].scale.y*.39);jets[i].scale.y*=.22}
  }

  fx.present(cam,post&&on('aa'),post&&on('bloom')?(night?.132:.071):0,blur,inside.root.visible?water:0,clock,post,(level===2||comparing)&&on('ao'))
  r.shadowMap.autoUpdate=true
  stats.calls=r.info.render.calls;stats.triangles=r.info.render.triangles
 }
 let portraitStudio:ReturnType<typeof studio>|undefined
 function edit(time:number){portraitStudio??=studio(r);r.info.reset();portraitStudio(time);stats.calls=r.info.render.calls;stats.triangles=r.info.render.triangles}
 return {draw,pose,size,framed(x:number,y:number,z:number){
  const p=V(x,y,z).project(cam)
  return Math.abs(p.x)<.88&&Math.abs(p.y)<.94&&p.z>0&&p.z<1
 },snap(drive){
  warmGrid=drive&&race.active&&race.count>0
  clearMotion();c=simulation;space=1;viewKey=-2;zoom=0
  blend=+drive;yaw=c.a;fx.clear()
 },edit}
}
