import * as T from 'three'
import {human} from './human'
import {contact,mesh,standard,texture} from './util'
import {compatible,oniId,fields,outfit,presets,saveLook,type Look} from './look'
import {clamp} from './tracks'

export function studio(r){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.05,14)
 const key=new T.DirectionalLight(0xffdfb2,2.1),edge=new T.DirectionalLight(0xff8267,3.4)
 key.position.set(-3,4,2);edge.position.set(1,2,-2)
 scene.add(key,edge,new T.HemisphereLight(0xfff6ed,0xc6bcdc,1.75))
 scene.background=texture(1024,640,(ctx,w,h)=>{
  const bg=ctx.createLinearGradient(0,0,w,h)
  bg.addColorStop(0,'#643b53');bg.addColorStop(.56,'#272138');bg.addColorStop(1,'#141327')
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  const glow=ctx.createRadialGradient(280,285,10,280,285,436)
  glow.addColorStop(0,'#ea785c92');glow.addColorStop(1,'#ea785c00')
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
  ctx.lineWidth=1.6
  for(let i=0;i<14;i++){
   ctx.strokeStyle='rgba(255,202,150,'+(.22-i*.014)+')'
   ctx.beginPath();ctx.arc(290,298,200+13*i,0,Math.PI*2);ctx.stroke()
  }
 })
 mesh(scene,new T.CylinderGeometry(.8,.83,.09,64),standard(0x373043),0,-.05)
 mesh(scene,new T.CylinderGeometry(.82,.82,.013,64),new T.MeshBasicMaterial({color:0xff9047}),0,-.078)
 contact(scene,0,0,1.24,.97,.006)
 let model:ReturnType<typeof human>|undefined,revision=-1
 return (time:number)=>{
  if(!model||revision!==outfit.preview){
   model?.dispose();model=human(outfit.draft);scene.add(model.root);revision=outfit.preview
  }
  model.root.rotation.y=Math.PI+outfit.angle
  model.animate(time)
  const tall=innerHeight>innerWidth*1.09
  const width=tall?innerWidth:innerWidth-document.getElementById('wardrobe')!.offsetWidth-innerWidth*.06
  const height=tall?innerHeight*.51:innerHeight
  const d=(outfit.draft.id===oniId?4.47:4.27)*Math.max(innerHeight/height,innerHeight*.6/width)/outfit.zoom
  const h=(outfit.draft.id===oniId?.966:.91)+.65*(outfit.zoom-1)
  camera.position.set(0,h+.12,d);camera.lookAt(0,h,0)
  camera.setViewOffset(innerWidth,innerHeight,(innerWidth-width)*.5,(innerHeight-height)*.5,innerWidth,innerHeight)
  r.render(scene,camera)
 }
}

export function editor(change,notify){
 const $=(id:string)=>document.getElementById(id)!
 let barber=false,from='lobby',drag=-1,x=0
 const controls=new Map<string,HTMLSelectElement>()
 for(const [k,[title,values]] of Object.entries(fields)){
  const label=document.createElement('label'),select=document.createElement('select')
  label.textContent=title
  const swatch=document.createElement('i')
  for(const [i,v] of values.entries()){
   const names=k==='armor'?['Vinho','Índigo','Jade','Grafite']:k==='alloy'?['Bronze','Prata','Cobre']:k==='dye'?['Preto','Castanho','Cobre','Loiro','Ruivo','Prata']:['Tangerina','Creme','Turquesa','Marinho','Carvão','Cereja','Violeta','Ouro','Azul','Oliva']
   select.add(new Option(typeof v==='string'?v:k==='skin'?'Tom '+(i+1):names[i]))
  }
  if(typeof values[0]==='number')label.append(swatch)
  label.append(select);$('lookFields').append(label);controls.set(k,select)
  select.onchange=()=>{outfit.draft[k]=select.selectedIndex;refresh()}
 }
 function refresh(){
  outfit.preview++
  for(const [k,select] of controls){
   const hidden=!compatible(outfit.draft,k)||barber&&!['hair','beard','dye','brows','armor','alloy'].includes(k)
   select.parentElement!.hidden=select.disabled=hidden
   select.selectedIndex=outfit.draft[k]
   const color=fields[k][1][select.selectedIndex]
   if(typeof color==='number')(select.previousElementSibling as HTMLElement).style.background='#'+color.toString(16).padStart(6,'0')
  }
  $('presetName').textContent=outfit.draft.name
  $('lookCount').textContent=String(presets.findIndex(p=>p.id===outfit.draft.id)+1).padStart(2,'0')+' / '+String(presets.length).padStart(2,'0')
 }
 function choose(step:number){
  const i=presets.findIndex(p=>p.id===outfit.draft.id)
  outfit.draft={...presets[(i+step+presets.length)%presets.length]};refresh()
 }
 function open(origin:string,cut=false){
  barber=cut
  for(const id of ['prevLook','nextLook','randomLook','resetLook'])$(id).hidden=cut
  from=origin
  outfit.draft={...outfit.saved};outfit.angle=.19;outfit.zoom=1
  if(cut)outfit.zoom=1.78
  refresh();change('avatar')
 }
 $('character').onclick=()=>open('lobby')
 $('prevLook').onclick=()=>choose(-1);$('nextLook').onclick=()=>choose(1)
 $('resetLook').onclick=()=>choose(0)
 $('randomLook').onclick=()=>{
  for(const [k,[,values]] of Object.entries(fields))if(compatible(outfit.draft,k))outfit.draft[k]=Math.floor(Math.random()*values.length)
  refresh()
 }
 $('cancelLook').onclick=()=>change(from)
 $('saveLook').onclick=()=>{
  const ok=saveLook();change(from)
  if(!ok)notify('Aparência salva apenas nesta sessão')
 }
 const panel=$('avatar')
 panel.onpointerdown=e=>{
  if((e.target as HTMLElement).closest('button,#wardrobe'))return
  drag=e.pointerId;x=e.clientX;panel.setPointerCapture(drag)
 }
 panel.onpointermove=e=>{if(e.pointerId===drag){outfit.angle+=(e.clientX-x)*.014;x=e.clientX}}
 panel.onlostpointercapture=()=>drag=-1
 const zoom=(v:number)=>outfit.zoom=clamp(outfit.zoom+v,.82,1.92)
 panel.onwheel=e=>{if(!(e.target as HTMLElement).closest('#wardrobe'))zoom(-e.deltaY*.001)}
 $('lookIn').onclick=()=>zoom(.16);$('lookOut').onclick=()=>zoom(-.16)
 $('turnLook').onclick=()=>outfit.angle+=Math.PI/2
 return open
}
