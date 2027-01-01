import * as T from 'three'
import {box,V,standard,mesh} from './util'
import {outfit,randomLook} from './look'
import {human} from './human'
import {people,populationRevision} from './pedestrians'
import {avatar,previous,foot,walking,doorBusy,smooth,inCar,type Person} from './walk'
import {benches,at,places,blocked} from './district'
import {roofHeight,seatHeight} from './bodywork'
import {angle} from './tracks'

export function peopleView(scene){
 const group=new T.Group();scene.add(group)
 let revision=outfit.revision,player=human(outfit.saved);group.add(player.root)
 const actors:ReturnType<typeof human>[][]=[[],[]],ranked:typeof people=[]
 const treat=new T.Group(),cup=mesh(treat,new T.CylinderGeometry(.059,.045,.148,12),standard(0xffebc4))
 const cone=mesh(treat,new T.ConeGeometry(.061,.18,12),standard(0xe89438))
 cone.rotation.z=Math.PI
 const scoop=mesh(treat,new T.SphereGeometry(.078,10,8),standard(0xff8357),0,.097,0)
 const drink=mesh(treat,new T.CylinderGeometry(.054,.054,.005,12),standard(0x41201a),0,.075,0)
 const parcel=new T.Group()
 box(parcel,standard(0xc47938),0,0,0,.32,.26,.24)
 box(parcel,standard(0xffe6b2),0,0,0,.064,.27,.25)
 const bun=mesh(treat,new T.SphereGeometry(.096,10,7),standard(0xfda645))
 bun.scale.y=.62
 const last:number[]=[]
 let roster=-1,lastSort=-1,sortX=Infinity,sortZ=Infinity
 let space=1
 const point=V(),q=new T.Quaternion()
 function show(person:ReturnType<typeof human>,p:Person,time:number,alpha=1,animate=true){
  const {root,body,shade}=person
  root.visible=true
  const old=p===avatar?previous:p
  root.position.set(old.x+(p.x-old.x)*alpha,old.y+(p.y-old.y)*alpha,old.z+(p.z-old.z)*alpha)
  root.rotation.set(0,-old.a-angle(p.a-old.a)*alpha,0)
  shade.visible=p.jump<.2
  body.position.y=0
  if(animate)person.animate(time,old.phase+(p.phase-old.phase)*alpha,p.v,p.sit,Math.min(1,p.gesture),p.jump,false,p.land)
 }
 function draw(enabled,car,c,kind,time,dt,alpha,level,eye,target,reduced){
  // Retira os personagens da cena durante a corrida para poupar as atualizações dos ossos.
  if(!enabled&&group.parent)group.removeFromParent()
  if(enabled&&!group.parent)scene.add(group)
  group.visible=enabled
  for(const d of car.doors)d.rotation.y=0
  if(!enabled)return
  if(revision!==outfit.revision){player.dispose();player=human(outfit.saved);group.add(player.root);revision=outfit.revision}
  const w=walking,driver=player.root
  const focus=foot()?avatar:c
  if(Math.abs(focus.x-sortX)+Math.abs(focus.z-sortZ)>6||time-lastSort>.18||time<lastSort||ranked.length!==people.length||roster!==populationRevision){
   roster=populationRevision;ranked.length=0;lastSort=time;sortX=focus.x;sortZ=focus.z
   for(const n of people){n.dist=Math.hypot(n.x-focus.x,n.z-focus.z);ranked.push(n)}
   ranked.sort((a,b)=>a.dist-b.dist)
   ranked.forEach((n,i)=>n.detail=i<[6,10,14][level]&&n.dist<25)
  }
  for(const pool of actors)for(const model of pool)if(model)model.root.visible=false
  for(const n of people){
   if(n.dist>[47,65,82][level])continue
   const pool=actors[+n.detail],i=n.staff?n.job:18+n.i%45
   if(!pool[i]){
    const look=randomLook(i+1)
    if(n.staff)Object.assign(look,{job:i,top:3,extra:2,beard:i===3?2:0,shirt:[0,5,2,3,9,8][i%6],pants:4,legs:0})
    pool[i]=human(look,!n.detail,false);group.add(pool[i].root)
    last[i]=-1
   }
   const model=pool[i],animate=!model.root.parent||n.detail||time-last[i]>.081||time<last[i]
   if(animate)last[i]=time
   if(!model.root.parent)group.add(model.root)
   show(model,n,(reduced?0:time)+n.i*1.733,1,animate)
   model.shade.visible=n.dist<32
   if(n.sit)model.body.position.y=.534-.912*model.size
  }
  for(const pool of actors)for(const model of pool)if(model&&!model.root.visible&&model.root.parent)group.remove(model.root)
  if(treat.parent!==player.hand)player.hand.add(treat)
  if(parcel.parent!==player.hand)player.hand.add(parcel)
  parcel.visible=w.parcel>=0&&w.mode==='foot'&&!w.duration
  parcel.position.set(0,-.155,-.12)
  treat.visible=w.duration>0&&w.mode==='foot'
  if(treat.visible){
   const coffee=w.item===3
   cup.visible=drink.visible=coffee;bun.visible=w.item>=4;bun.material.color.setHex(w.item===5?0x8c492c:0xfda645);cone.visible=scoop.visible=!coffee&&!bun.visible
   if(cone.visible)scoop.material.color.setHex([0xff9eaa,0x673527,0xffae34][w.item])
   treat.position.set(-.04,-.071,-.052)
  }
  driver.visible=kind!==2&&kind!==4
  if(!driver.visible)return
  const opening=doorBusy(),t=w.mode==='enter'?1-w.t:w.mode==='exit'?w.t:foot()?1:0
  const step=smooth((t-.21)/.59)
  if(opening)car.doors[w.side<0?0:1].rotation.y=w.side*1.43*smooth(t/.25)*smooth((1-t)/.25)
  show(player,avatar,reduced?0:time,alpha,step===1)
  if(opening&&w.mode==='enter'){
   const approach=smooth((1-t)/.24)
   driver.position.lerp(point.set(w.approach.x,avatar.y,w.approach.z),approach)
   driver.rotation.y=-avatar.a-angle(c.a-avatar.a)*approach
  }
  if(step<1){
   const height=seatHeight(c.id),room=roofHeight(c.id)-height
   const recline=Math.max(.16,Math.acos(Math.min(1,((room-.06)/player.size-.405)/.555)))
   const seat=car.suspension.localToWorld(point.set(-.38,height,.148-.555*Math.sin(recline)))
   car.suspension.getWorldQuaternion(q)
   const rise=smooth((t-.55)/.25),pass=smooth(step/.34)*smooth((1-step)/.38)
   driver.position.lerpVectors(seat,driver.position,step)
   driver.position.y=seat.y*(1-rise)+avatar.y*rise-.044*pass
   driver.quaternion.copy(q);driver.rotateY(-w.side*Math.sin(step*Math.PI)*1.43)
   // Os pés ficam atrás da porta aberta enquanto o motorista gira para passar pela soleira.
   driver.position.addScaledVector(point.set(0,0,1).applyQuaternion(q),.23*pass)
   player.animate(reduced?0:time,0,0,1-rise,0,0,true,0,pass*(.42+recline),c.steer*(1-step),
    -w.side*smooth((t-.53)/.15)*smooth((.82-t)/.11),recline,pass)
   player.body.position.y=-(1-rise)*.912*player.size
   if(car.steering&&step<.21)player.grip(car.steering,smooth(1-step/.21))
   player.shade.visible=false
  }else if((w.room>=0||w.seat>=100)&&avatar.sit>0){
   const pos=w.seat>=100?benches[w.seat-100]:at(places[w.room],4,1.33)
   driver.position.lerp(point.set(pos.x,w.seat>=100?.12:.22,pos.z),avatar.sit)
   player.body.position.y=avatar.sit*(.531-.912*player.size)
  }
  // Compensa a rotação da mão para manter o copo em pé.
  if(treat.visible)player.hand.getWorldQuaternion(treat.quaternion).invert()
  if(!foot()){space=w.zoom;return}
  const blend=reduced?1:smooth(t)
  const dist=w.zoom*(w.room>=0?.78:1),pitch=w.pitch
  const dx=-Math.sin(w.yaw)*Math.cos(pitch),dz=Math.cos(w.yaw)*Math.cos(pitch),dy=Math.sin(pitch)
  const base=driver.position
  const h=base.y+1.16+.17*avatar.sit
  let arm=dist
  for(let l=.12;l<dist;l+=.105){
   const x=base.x+dx*l,z=base.z+dz*l,y=h+dy*l
   if(y<.29||blocked(x,z,.207,y-.17,.34)||(!opening&&y<roofHeight(c.id)+.17&&inCar(c,x,z,.19))){
    arm=Math.max(.08,l-.11);break
   }
  }
  space=Math.min(arm,space+(arm-space)*(1-Math.exp(-dt*5.6)))
  if(space<.49&&step===1)driver.visible=false
  target.lerp(point.set(base.x-dx*.45,h-dy*.45,base.z-dz*.45),blend)
  eye.lerp(point.set(base.x+dx*space,h+dy*space,base.z+dz*space),blend)
 }
 return {draw}
}
