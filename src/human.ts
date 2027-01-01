import * as T from 'three'
import {armorLimb,eclipse,graphite} from './oni'
import {oniId,tones,fabrics,type Look} from './look'
import {contact} from './util'
import {tailor,leather,metal,cloth,skin,tint,fabric} from './skin-mesh'
import {portrait} from './portrait'
import {floorAt} from './district'

const ink=0x211c2a,ivory=0xfff5de
export function human(look:Look,low=false,hero=true){
 const m=tailor(low,hero),{bones,bone,form,oval,tube,plate,sides}=m
 const {top,extra,job}=look
 const oni=look.id===oniId
 const tone=oni?0x18171c:tones[look.skin],shirt=oni?graphite:fabrics[look.shirt]
 const trouser=oni?0x222027:fabrics[look.pants],shoe=oni?0x241e24:fabrics[look.shoes]
 const trim=job===3?0xff9137:[ivory,0x16716a,0xefac58,ivory,0x4effe5,0x302331][top]
 const long=oni||top>=2&&top!==4,width=1+(look.build-1)*.105
 const root=new T.Group(),hip=bone(-1,0,.912),chest=bone(hip,0,.111),head=bone(chest,0,.555)
 const face=oni?null:portrait(m,head,look)
 form(hip,trouser,[[-.09,.14,.076],[-.018,.18,.121],[.082,.16,.108]])
 form(chest,shirt,[[-.092,.17,.119,0,0,.86],[-.071,.184,.131,0,0,.68],[-.044,.177,.124,0,0,.48],
  [-.017,.183,.128,0,0,.27],[.115,.157,.111],[.218,.186*width,.126,-.008],[.298,.21*width,.141,-.009],
  [.36,.232*width,.119],[.396,.185*width,.099],[.427,.082,.073]],sides,cloth,hip)
 form(chest,tone,[[.38,.082,.072],[.445,.059,.061],[.521,.058,.058]],sides,skin)
 form(chest,tint(shirt,.52),[[.409,.106,.09],[.434,.083,.079]])
 if(oni)eclipse(m,look,head,chest,hip)
 else if(!low){
  form(chest,trim,[[.417,.101,.087],[.426,.095,.084]])
  if(long){
   form(chest,trim,[[-.069,.008,.012,-.13],[.122,.007,.01,-.118],[.294,.007,.011,-.15],[.418,.007,.012,-.09]])
   for(const s of [-1,1]){
    plate(chest,tint(shirt,.64),[[s*.075,.431,-.062],[s*.122,.389,-.095],[s*.051,.344,-.145],[0,.39,-.124]])
    plate(chest,tint(shirt,.79),[[s*.052,.298,-.15],[s*.144,.298,-.117],[s*.137,.226,-.106],[s*.09,.202,-.124],[s*.05,.225,-.137]])
    tube(chest,trim,[[s*.052,.289,-.154,.006],[s*.141,.289,-.126,.006]])
    oval(chest,ivory,s*.096,.267,-.147,.008,.008,.005,6,metal)
   }
  }
  if(top===1||top===4)for(const y of [.021,.056,.091]){
   const w=.183-.195*y,d=.129-.118*y
   form(chest,trim,[[y,w,d],[y+.012,w-.002,d-.001]])
  }
  if(extra===3){
   oval(chest,0x815037,0,.164,.16,.168,.213,.091)
   oval(chest,0xbb703f,0,.121,.229,.137,.096,.041)
   for(const s of [-1,1])tube(chest,ink,[[s*.112,.019,-.103,.017],[s*.114,.174,-.117,.017],[s*.124,.308,-.13,.019],[s*.132,.396,-.077,.021],[s*.132,.411,.043,.021],[s*.114,.329,.114,.02]])
  }
  if(top===0){
   // Camisa de corrida Solar, com o sol e as faixas na frente e nas costas.
   for(const z of [-1,1]){
    const d=z<0?-.148:.132
    oval(chest,ivory,0,.281,d,.064,.057,.012,14)
    for(let i=0;i<3;i++)tube(chest,shirt,[[-.069,.282-i*.017,d+z*.012,.004],[.069,.282-i*.017,d+z*.012,.004]])
    for(const s of [-1,1])tube(chest,ink,[[s*.106,.407,z*.066,.012],[s*.144,.34,z*.112,.014],[s*.153,.235,z*.094,.014],[s*.148,.079,z*.061,.013],[s*.151,-.057,z*.083,.016]])
   }
  }
  if(job===0){
   const apron=0x64352e
   form(chest,apron,[[-.206,.198,.137],[-.046,.186,.138],[.065,.177,.122]])
   plate(chest,apron,[[-.12,.321,-.15],[.12,.321,-.15],[.148,.012,-.114],[-.148,.012,-.114]])
   oval(chest,ivory,0,.233,-.155,.049,.045,.009)
   for(const s of [-1,1])tube(chest,apron,[[s*.101,.315,-.15,.012],[s*.094,.404,-.077,.012],[s*.099,.415,.052,.012]])
  }
  if(job===3)form(hip,0x3b292a,[[.003,.185,.127],[.047,.188,.139]],sides,leather)
 }
 const limbs=[-1,1].map(s=>{
  const thigh=bone(hip,s*.096,-.02),leg=bone(thigh,0,-.421),foot=bone(leg,0,-.388)
  const arm=bone(chest,s*.214*width,.343),elbow=bone(arm,s*.04,-.291),wrist=bone(elbow,0,-.251)
  form(thigh,trouser,[[-.433,.06,.066],[-.38,.073,.083],[-.344,.079,.079],[-.31,.073,.084],[-.119,.091,.104,0,0,.06],
   [-.017,.095,.11,0,0,.34],[.062,.071,.08,0,0,.83]],sides,cloth,hip)
  if(look.legs)form(leg,ivory,[[-.36,.066,.076],[-.314,.068,.077],[-.235,.07,.083,.008]])
  form(leg,look.legs?tone:trouser,[[-.36,.054,.064],[-.319,.063,.072],[-.3,.053,.068],[-.135,.07,.081,.016],
   [-.046,.066,.073,0,0,.15],[0,.07,.078,0,0,.51],[.052,.071,.079,0,0,.95]],sides,look.legs?skin:cloth,thigh)
  form(foot,shoe,[[-.059,.074,.142,-.057],[-.021,.075,.139,-.057],[.004,.068,.13,-.049],[.031,.065,.094,-.011],[.077,.059,.067]],sides,leather)
  form(foot,oni?0x141317:ivory,[[-.083,0,0,-.059],[-.082,.077,.145,-.059],[-.048,.078,.146,-.059],[-.04,.074,.139,-.059]])
  form(arm,shirt,[[-.187,.075,.075,0,s*.025],[-.165,.082,.078,0,s*.022],[-.107,.076,.081,0,s*.018],
   [-.031,.085,.096,0,s*.01,.07],[.022,.071,.081,0,0,.28],[.05,.03,.038,0,0,.71]],sides,cloth,chest)
  form(arm,long?shirt:tone,[[-.311,.046,.045,0,s*.04],[-.265,.052,.055,0,s*.04],[-.141,.065,.066,0,s*.022]],sides,long?cloth:skin)
  form(elbow,long?shirt:tone,[[-.26,.034,.038],[-.194,.038,.04],[-.082,.054,.056,-.008],
   [-.032,.049,.053,0,0,.1],[0,.049,.052,0,0,.53],[.045,.05,.053,0,0,.94]],sides,long?cloth:skin,arm)
  oval(wrist,tone,0,-.051,0,.036,.067,.048,low?5:9,skin)
  if(!low){
   tube(wrist,tone,[[-s*.015,-.031,-.034,.019],[-s*.029,-.054,-.049,.016],[-s*.031,-.081,-.049,.009]],skin)
   for(let i=0;i<4;i++){
    const z=i*.021-.032,y=.143-.008*Math.abs(1-i)
    tube(wrist,tone,[[0,-.074,z,.014],[-s*.006,-.111,z,.012],[-s*.022,-y,z,.009],[-s*.025,-y-.004,z,0]],skin,hero?8:5)
   }
   if(hero){
    const seam=tint(trouser,1.55)
    tube(thigh,seam,[[s*.088,-.084,-.023,.002],[s*.087,-.143,-.02,.002],[s*.072,-.306,-.012,.002],[s*.078,-.342,-.01,.002]])
    if(!look.legs)tube(leg,seam,[[s*.067,-.044,-.009,.002],[s*.069,-.136,.003,.002],[s*.055,-.294,0,.002]])
   }
   if(oni)armorLimb(m,look,s,arm,elbow,thigh,foot)
   else{
   form(arm,trim,[[-.182,.078,.078,0,s*.025],[-.164,.083,.08,0,s*.023]])
   form(elbow,s<0?ink:shirt,[[-.248,.041,.044],[-.203,.045,.047]],sides,leather)
   if(s<0)oval(elbow,0x9fa5ae,-.039,-.225,0,.009,.023,.023,8,metal)
   for(let i=0;i<(hero?4:2);i++)tube(foot,ink,[[-.036,.011+i*.009,-.142+i*.017,.004],[.036,.011+i*.009,-.142+i*.017,.004]])
   tube(foot,trim,[[s*.067,-.012,-.119,.008],[s*.074,.004,-.047,.009],[s*.056,.028,.03,.005]])
   if(job===3)oval(thigh,ink,s*.073,-.124,-.02,.04,.079,.06)
   }
  }
  return {thigh,leg,foot,arm,elbow,wrist,s}
 })
 const geom=m.build(),body=new T.SkinnedMesh(geom,fabric),skeleton=new T.Skeleton(bones)
 body.add(bones[0]);body.bind(skeleton)
 body.castShadow=!low;body.receiveShadow=true
 body.boundingSphere=new T.Sphere(new T.Vector3(0,.93,0),1.28)
 root.add(body)
 const shade=contact(root,0,0,.89,.69,.01)
 const hand=bones[limbs[1].wrist],size=1+(look.size-1)*.055
 const feet=limbs.map(()=>({x:0,z:0,plant:false,cycle:0}))
 // Calcula o braço em relação ao tronco, com o cotovelo mais baixo e para fora da mão.
 const dir=new T.Vector3(),pole=new T.Vector3(),target=new T.Vector3(),bind=new T.Vector3(),rot=new T.Quaternion()
 function grip(wheel:T.Group,amount:number){
  for(const {arm,elbow,wrist,s} of limbs){
   wheel.localToWorld(target.set(s*.16,.035,.01))
   bones[chest].worldToLocal(target).sub(bones[arm].position)
   const a=bones[elbow].position.length(),b=.311,d=Math.min(a+b-.001,Math.max(.04,target.length()))
   const along=(a*a-b*b+d*d)/(2*d)
   dir.copy(target).normalize()
   pole.set(s*.42,-1,-.15)
   pole.addScaledVector(dir,-pole.dot(dir)).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along)))
   pole.addScaledVector(dir,along)
   rot.setFromUnitVectors(bind.copy(bones[elbow].position).normalize(),dir.copy(pole).normalize())
   bones[arm].quaternion.slerp(rot,amount)
   dir.copy(target).sub(pole).normalize().applyQuaternion(rot.copy(bones[arm].quaternion).invert())
   bones[elbow].quaternion.slerp(rot.setFromUnitVectors(bind.set(0,-1,0),dir),amount)
   bones[wrist].rotation.x*=1-amount
  }
 }
 function animate(t:number,phase=0,speed=0,sit=0,gesture=0,jump=0,drive=false,land=0,duck=0,steer=0,reach=0,recline=.13,pass=0){
  const run=Math.min(1,Math.max(0,(speed-2.3)/3)),walk=Math.min(1,speed/1.7)*(1-jump)*(1-sit)
  const swing=Math.sin(phase)*walk,breathe=Math.sin(t*2.7),idle=(1-walk)*(1-sit)*(1-jump)
  body.scale.setScalar(size)
  const turn=.108*swing
  const drop=walk*(.06+.018*run+.034*Math.cos(2*phase))+land*.091
  bones[hip].position.set(.018*Math.sin(t*1.38)*idle,.912-drop+breathe*.003*idle,0)
  bones[hip].rotation.y=turn
  bones[chest].rotation.set(-.096*walk-.17*run+recline*sit+breathe*.012*idle-.23*land-duck,
   -.239*swing+.043*idle*Math.sin(t),.035*swing-.03*idle*Math.sin(t*1.38))
  bones[head].rotation.set(.081*walk+.14*run-recline*sit+Math.sin(t*5)*.045*gesture-duck*.42,.093*Math.sin(t*1.8)*(1-sit)+.076*swing,0)
  if(face&&!low){
   bones[face.eye].scale.y=Math.min(1,.06+Math.abs(((t+1.7)%3.9)-1.95)*12)
   bones[face.iris].position.x=.004*Math.sin(t*1.8)
   if(face.tail!==head)bones[face.tail].rotation.x=-.21*walk+.115*Math.sin(phase*2)*walk
  }
  for(let i=0;i<2;i++){
   const {thigh,leg,foot,arm,elbow,wrist,s}=limbs[i]
   const p=phase+(s<0?Math.PI:0),f=feet[i],cycle=Math.floor((p-Math.PI/2)/(Math.PI*2))
   const lift=Math.max(0,Math.cos(p))*walk
   let front=swing*s*(.34+.11*run),height=lift*(.135+.24*run)
   const canPlant=!low&&walk>.4&&jump<.04&&sit<.01&&!drive&&Math.cos(p)<0
   if(canPlant){
    const a=root.rotation.y+turn,sn=Math.sin(a),co=Math.cos(a),x=s*.096
    const dx=root.position.x,dz=root.position.z
    if(!f.plant||cycle!==f.cycle){
     f.x=dx+(x*co-front*sn)*size;f.z=dz-(x*sn+front*co)*size;f.cycle=cycle
    }
    const locked=((dx-f.x)*sn+(dz-f.z)*co)/size
    const lateral=((f.x-dx)*co+(dz-f.z)*sn)/size-x
    if(Math.abs(locked)<.54&&Math.abs(lateral)<.18){
     front=locked
     height=Math.max(-.08,Math.min(.21,(floorAt(f.x,f.z)-root.position.y)/size))
     bones[thigh].rotation.z=lateral/.81
     f.plant=true
    }else{f.plant=false;bones[thigh].rotation.z=0}
   }else{f.plant=false;bones[thigh].rotation.z=0}
   const down=.809-drop-height
   const bend=Math.acos(Math.max(-1,Math.min(.998,(front*front+down*down-.421**2-.388**2)/(2*.421*.388))))
   const pitch=Math.atan2(front,down)+Math.atan2(.388*Math.sin(bend),.421+.388*Math.cos(bend))
   bones[thigh].rotation.z+=s*(oni?.096:.039)*idle
   bones[thigh].rotation.x=pitch*(1-sit)+sit*(drive?1.65+.37*pass:1.54)+jump*(s>0?.9:.35)
   bones[leg].rotation.x=-bend*(1-sit)-sit*(drive?.77+.91*pass:1.5)-jump*.75
   bones[foot].rotation.x=(bend-pitch)*(1-sit)-lift*.3+.28*sit*Number(drive)-.61*pass
   const grab=Math.max(0,s*reach)
   bones[arm].rotation.set(-s*swing*(.46+.32*run)-.07+sit*(drive?.78-recline+.54*pass:.38)+gesture*(s>0?1:.23)+grab*.55-(drive?s*steer*.69:0),
    0,s*((oni?.145:.052)+.37*jump+.19*gesture+grab*.97-(drive?(oni?.31:.19)*sit:0)))
   bones[elbow].rotation.set(.18+.83*run+(drive?.89:.32)*sit+gesture*(.91+.38*Math.sin(t*8))+grab*.42,0,0)
   bones[wrist].rotation.x=drive?.23:0
  }
 }
 return {root,body,shade,hand,animate,size,grip,dispose(){skeleton.dispose();geom.dispose();root.removeFromParent()}}
}
