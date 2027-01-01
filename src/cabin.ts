import * as T from 'three'
import {box,mesh,standard,flat,texture,V,batch} from './util'
import {alloys,armors,fabrics,oniId,outfit,tones} from './look'
import {cars,clamp} from './road'

// A posição do motorista é relativa ao chassi. Os instrumentos usam uma só textura, atualizada em jogo.
export function cabin(scene){
 const root=new T.Group(),dash=new T.Group(),wheel=new T.Group()
 scene.add(root);root.add(dash,wheel)
 const leather=standard(0x171820,.7),metal=standard(0x858691,.28,.75),consoleMat=standard(0x303442,.55)
 const accent=flat(0xff8135),rubber=standard(0x111318,.87)
 const b=(m,x,y,z,w,h,d)=>box(dash,m,x,y,z,w,h,d)
 b(leather,.24,.62,-.66,2.13,.57,.61)
 b(consoleMat,.24,.88,-.662,2.17,.12,.65).rotation.x=.08
 b(accent,.23,.88,-.331,2.12,.012,.014)
 b(leather,.52,.52,-.07,.39,.36,1.36)
 b(metal,.52,.708,-.12,.37,.04,.61)
 b(rubber,.51,.73,-.13,.31,.038,.56)
 b(consoleMat,.51,.79,-.11,.094,.12,.1)
 b(leather,.51,.86,-.11,.128,.075,.09)
 b(leather,0,.861,-.358,.62,.187,.212)
 b(consoleMat,.43,.901,-.345,.28,.176,.07)
 for(const s of [-1,1]){
  const x=.24+s*1.02
  b(leather,x,1.27,-.69,.114,.94,.15).rotation.x=.58
  b(leather,x,.68,.11,.15,.47,1.68)
  b(metal,x-s*.083,.82,.08,.035,.045,.46)
  b(leather,.265+s*.438,.61,.49,.63,.27,.72)
  b(leather,.265+s*.438,1.02,.77,.61,.76,.2)
  b(leather,.265+s*.438,1.42,.82,.36,.26,.16)
  b(metal,s*.32,.82,-.294,.095,.115,.023)
  for(let j=0;j<5;j++)b(rubber,s*.32,.78+j*.02,-.277,.086,.014,.02)
 }
 b(leather,.23,1.655,.11,2.12,.095,1.62)
 b(rubber,.29,1.469,-.517,.026,.21,.03)
 b(rubber,.29,1.427,-.49,.414,.127,.039)
 const screen=texture(512,160,()=>{}),side=texture(256,144,()=>{})
 const plane=new T.PlaneGeometry()
 function panel(tex,x,y,z,w,h){
  const m=mesh(root,plane,new T.MeshBasicMaterial({map:tex,toneMapped:false}),x,y,z)
  m.scale.set(w,h,1);return m
 }
 panel(screen,0,.926,-.246,.52,.151)
 panel(side,.43,.907,-.303,.255,.15)
 const target=new T.WebGLRenderTarget(384,128),rear=new T.PerspectiveCamera(40,3,.15,280)
 target.texture.wrapS=T.RepeatWrapping;target.texture.repeat.x=-1
 const mirrors=[panel(target.texture,.29,1.427,-.466,.39,.104)]
 for(const s of [-1,1]){
  const x=.24+s*.936
  b(leather,x,1.067,-.84,.248,.139,.071)
  const wing=panel(target.texture,x,1.07,-.80,.221,.111)
  wing.geometry=plane.clone()
  const uv=wing.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.39+(s>0?.61:0))
  mirrors.push(wing)
 }
 wheel.position.set(0,.722,-.114);wheel.rotation.order='XYZ';wheel.rotation.x=-.22
 mesh(wheel,new T.TorusGeometry(.18,.022,12,64),rubber)
 mesh(wheel,new T.TorusGeometry(.155,.005,6,48),metal)
 const paddles=[-1,1].map(s=>box(wheel,metal,s*.134,.044,-.012,.023,.082,.013))
 const badge=mesh(wheel,new T.CircleGeometry(.032,6),accent,0,0,.031)
 const hub=mesh(wheel,new T.CylinderGeometry(.071,.071,.056,32),leather)
 hub.rotation.x=Math.PI/2
 for(let i=0;i<3;i++){
  const a=[.19,Math.PI-.19,Math.PI/2][i]
  box(wheel,consoleMat,Math.cos(a)*.107,-Math.sin(a)*.107,0,.121,.042,.017).rotation.z=-a
 }
 for(const s of [-1,1]){
  box(wheel,metal,s*.023,0,.031,.056,.009,.007).rotation.z=s*.6
  for(let j=0;j<3;j++)box(wheel,metal,s*(.086+.014*j),-.018,.014,.008,.013,.01)
 }
 box(wheel,accent,0,.18,0,.018,.045,.044)
 const hood=standard(0xc70c15,.24,.51)
 b(hood,.23,.826,-1.65,2.04,.128,1.66).rotation.x=-.11
 for(const s of [-1,1])b(hood,.23+s*.82,.894,-1.64,.21,.1,1.4).rotation.x=-.09
 const wipers=[-.39,.31].map(x=>{
  const pivot=new T.Group();root.add(pivot);pivot.position.set(x,.929,-.982)
  box(pivot,rubber,.33,0,0,.69,.012,.012)
  box(pivot,leather,.54,.015,0,.41,.021,.018)
  return pivot
 })
 batch(dash)
 const ctx=screen.image.getContext('2d'),aux=side.image.getContext('2d')
 let last='',frame=0
 const handMat=standard(0x212024,.57),armMat=standard(0x232127),cuffMat=standard(0x612530,.48),bandMat=standard(0xa77b48,.34,.58)
 let revision=-1
 const hands=[-1,1].map(s=>{
  const glove=new T.Group()
  root.add(glove)
  const palm=new T.SphereGeometry(1,12,8)
  mesh(glove,palm,handMat).scale.set(.043,.057,.037)
  mesh(glove,palm,handMat,-s*.026,.023,-.014).scale.set(.026,.035,.025)
  for(let i=0;i<4;i++)mesh(glove,palm,handMat,s*.009,.038-i*.024,-.022).scale.set(.036,.015,.026)
  batch(glove)
  const sleeve=mesh(root,new T.CylinderGeometry(.044,.067,1,10),armMat)
  const cuff=mesh(sleeve,new T.CylinderGeometry(.052,.065,.32,10),cuffMat,0,.285)
  mesh(cuff,new T.CylinderGeometry(.054,.055,.028,10),bandMat,0,.121)
  const from=V(.275*s,.52,.34),end=V()
  return {s,glove,sleeve,from,end}
 })
 const up=V(0,1,0)
 function update(c,col,clock,water){
  if(revision!==outfit.revision){
   revision=outfit.revision
   const p=outfit.saved,oni=p.id===oniId
   handMat.color.setHex(oni?0x1b191f:tones[p.skin])
   armMat.color.setHex(oni?0x202124:p.top>=2&&p.top!==4?fabrics[p.shirt]:tones[p.skin])
   cuffMat.color.setHex(oni?armors[p.armor]:fabrics[p.shirt])
   bandMat.color.setHex(oni?alloys[p.alloy]:0x33323c)
  }
  wheel.rotation.z=-c.steer*5.55;wheel.scale.set([1,1.05,.93,1.09,.96,1.16][c.id],c.id===1?.81:c.id===5?.74:1,1)
  for(const {s,glove,sleeve,from,end} of hands){
   end.set(s*.177,.043,.018).multiply(wheel.scale).applyEuler(wheel.rotation).add(wheel.position)
   glove.position.copy(end);glove.rotation.z=wheel.rotation.z
   sleeve.position.lerpVectors(from,end,.5);sleeve.scale.y=from.distanceTo(end)
   sleeve.quaternion.setFromUnitVectors(up,end.sub(from).normalize())
  }
  badge.rotation.z=c.id*.56
  for(const paddle of paddles)paddle.visible=[0,1,4].includes(c.id)
  leather.color.setHex([0x171820,0x27181a,0x1f2237,0x301f1c,0x151f1c,0x282a39][c.id])
  consoleMat.color.setHex([0x303442,0x543437,0x485273,0x674634,0x2f4233,0x81839c][c.id])
  hood.color.set(col);accent.color.set(col).multiplyScalar(1.65)
  for(const pivot of wipers)pivot.rotation.z=water?.77+.73*Math.sin(clock*(4+water*3)):.018
  const speed=Math.round(Math.abs(c.v)*3.6),gear=c.v<0?'R':c.spec===5?'D':String(c.gear)
  const rpm=clamp(c.rpm/(c.setup?.rpm??(c.spec===5?15500:7600))),label=[speed,gear,Math.floor(rpm*100),c.id,col].join('/')
  if(label===last)return
  last=label
  for(const g of [ctx,aux]){g.fillStyle='#090e19';g.fillRect(0,0,512,160);g.textAlign='center'}
  if(c.id===3||c.id===4){
   ctx.lineWidth=6
   for(const x of [68,430]){ctx.strokeStyle=c.id===3?'#eb8240':'#8ce28e';ctx.beginPath();ctx.arc(x,91,58,.4,5.88);ctx.stroke()}
  }
  ctx.fillStyle=['#ffffff','#ff963c','#b7ddff','#ffbb7a','#a3f1b9','#72ffef'][c.id];ctx.font='bold italic 92px Arial';ctx.fillText(speed,249,113)
  ctx.font='bold 21px Arial';ctx.fillText('KM/H',249,143)
  ctx.fillStyle='#72e7ff';ctx.font='bold 58px Arial';ctx.fillText(gear,430,111)
  ctx.font='bold 24px Arial';ctx.fillText(Math.round(c.rpm),68,89);ctx.fillText('RPM',68,119)
  for(let i=0;i<40;i++){ctx.fillStyle=i/40>rpm?'#263448':i>31?'#fe4729':'#63efda';ctx.fillRect(15+12*i,11,9,19)}
  aux.fillStyle='#ff9e50';aux.font='bold italic 32px Arial';aux.fillText(cars[c.id].name,128,54)
  aux.fillStyle='#ddd';aux.font='bold 20px Arial';aux.fillText('V I A   S O L A R',128,94)
  screen.needsUpdate=side.needsUpdate=true
 }
 function reflect(r,car,level,force){
  if(!force&&frame++%[5,3,2][level])return
  root.visible=false;rear.position.copy(car.localToWorld(V(0,1.29,.1)))
  rear.quaternion.copy(car.quaternion);rear.rotateY(Math.PI)
  r.setRenderTarget(target);r.render(scene,rear);r.setRenderTarget(null);r.shadowMap.autoUpdate=false
  root.visible=true
 }
 return {root,update,reflect}
}