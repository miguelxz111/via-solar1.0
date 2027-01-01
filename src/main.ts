import {destination,directions,isBusy} from './guide'
import {outings} from './outings'
import {editor} from './editor'
import {avatar,foot,walking as w,clearWalk,doorBusy,resetFoot,interaction,useCar,useSeat} from './walk'
import {people} from './pedestrians'
import {places} from './district'
import {clearMotion,remember,stick} from './motion'
import {view,optics,stats,cameraNames,shots,driftShot} from './view'
import {chart,events,options,profile,fmt,store} from './events'
import {assist,brakeCue,traffic,rules,analog,track,config,standings,player,maps,shift,bots,ghost,ghostDelta,sectors} from './road'
import {state as c,keys,step,reset,race,gates,clamp,groundSpeed,type Car} from './road'
import {orlaName,neighborhoods,zone} from './orla'
import {engine} from './audio'
import {tutorial} from './tutorial'
const $=(id:string)=>document.getElementById(id)!
const input=(id:string)=>$(id) as HTMLInputElement
const list=(id:string)=>$(id) as HTMLSelectElement
const icons={
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.6 2.55Q12 12.4 12 14m0 3v.1"/>',
 car:'<path d="M2 18v-6l3-3 2-5h10l2 5 3 3v6H2Zm3-9h14m-14 5h3m8 0h3M5 18v2m14-2v2"/>',
 cam:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
 eye:'<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 play:'<path fill="currentColor" d="M5 3v18l15-9Z"/>',
 next:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
 split:'<path d="M12 2v20M8 5H3v14h5M16 5h5v14h-5M16 9l4-4m-4 9 5-5m-5 10 5-5"/>',
 gear:'<circle cx="12" cy="12" r="3.4"/><path d="M10 2h4l.7 2.4 2.1.9 2.3-1.1 2.2 3.6-1.7 2 .1 2.6 1.9 1.9-2 4-2.5-.6-2.2 1.2L14 22h-4l-.9-2.8-2.2-1.4-2.5.6-2-3.8 2-2-.1-2.6-1.6-2.2 2.2-3.6 2.3 1.1 2.1-.9Z"/>',
 sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',reset:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
 flag:'<path d="M4 22V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0"/>',
 left:'<path d="M16 4l-8 8 8 8"/>',right:'<path d="M8 4l8 8-8 8"/>',up:'<path d="M5 15l7-7 7 7"/>',
 x:'<path d="M5 5l14 14M19 5 5 19"/>',
 on:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12"/>',
 off:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6"/>'
}
const icon=(key)=>'<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[key]+'</svg>'
document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const world=$('world') as HTMLCanvasElement
const fail=()=>{
 document.querySelectorAll('section').forEach(e=>e.hidden=true)
 $('loading').hidden=false
 $('loading').textContent='Não foi possível iniciar o 3D. Ative a aceleração gráfica e abra o jogo em um navegador com WebGL 2.'
}
function run(){
 const game=view(world)
 let mode='lobby',origin='lobby',last=performance.now(),debt=0
 const settings={steering:0,size:100,opacity:88,dead:.12,metrics:false,motor:90,effects:80,ambient:60,ui:65,quality:0,sound:false,volume:56,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
 try{Object.assign(settings,JSON.parse(localStorage.getItem('via-solar')||'{}'))}catch{}
 try{Object.assign(assist,JSON.parse(localStorage.getItem('solar-assist')||'{}'))}catch{}
 let audio:ReturnType<typeof engine>|undefined
 const live=()=>mode==='drive'||mode==='lobby'||mode==='garage'
 const updateSound=()=>audio?.update(live()&&mode!=='garage'&&settings.sound&&!document.hidden?settings.volume/100:0,settings,optics.camera===2&&mode==='drive')
 function unlock(){
  if(settings.sound&&window.AudioContext){
   audio??=engine();audio.resume();updateSound()
  }
 }
 function save(){
  try{localStorage.setItem('via-solar',JSON.stringify(settings));localStorage.setItem('solar-assist',JSON.stringify(assist))}catch{}
  store()
  $('sound').innerHTML=icon(settings.sound?'on':'off')+(settings.sound?'Som ligado':'Som desligado')
  input('audio').checked=settings.sound;input('reduced').checked=settings.reduced
  input('volume').value=String(settings.volume);list('quality').selectedIndex=settings.quality
  updateSound()
 }
 save()
 document.addEventListener('pointerdown',unlock,{passive:true})
 $('sound').onclick=()=>{settings.sound=!settings.sound;unlock();save()}
 input('audio').onchange=()=>{settings.sound=input('audio').checked;unlock();save()}
 input('volume').oninput=()=>{settings.volume=+input('volume').value;save()}
 input('reduced').onchange=()=>{settings.reduced=input('reduced').checked;save()}
 const low=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4
 let level=low?0:1,scale=1,frames=0,elapsed=0,stable=0
 function quality(){
  level=settings.quality?settings.quality-1:low?0:1
  scale=[.8,1,1][level];elapsed=frames=stable=0;game.size(level,scale)
 }
 quality()
 list('quality').onchange=()=>{settings.quality=list('quality').selectedIndex;quality();save();game.pose(origin==='paused',0,settings.reduced);game.draw()}
 function optimize(dt){
  if(settings.quality)return
  elapsed+=dt;frames++
  if(elapsed<3)return
  const ms=1000*elapsed/frames
  if(ms>(low?36:21)){
   const oldLevel=level,oldScale=scale
   stable=0
   if(level>0){level--;scale=level?1:.8}
   else scale=Math.max(.55,scale-.1)
   if(oldLevel!==level||oldScale!==scale)game.size(level,scale)
  }else if(ms<(low?27:16.95)&&++stable>=3){
   stable=0
   if(scale<1){scale=Math.min(1,scale+.08);game.size(level,scale)}
   else if(level<2&&!low)game.size(++level,scale)
  }else if(ms>=(low?27:16.95))stable=0
  elapsed=frames=0
 }
 let touchX=0,touchY=0,stickId=-1,centerTime=0,transition=false,neutral=false
 const held=new Map<number,HTMLElement>(),keyboard=new Set<string>()
 const mapping={ShiftLeft:'boost',ShiftRight:'boost',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'brake',KeyV:'view',KeyH:'horn'}
 function sync(){
  keys.clear()
  for(const k of keyboard)keys.add(mapping[k])
  document.querySelectorAll('[data-key]').forEach(e=>e.classList.remove('held'))
  for(const el of held.values()){keys.add(el.dataset.key!);el.classList.add('held')}
 }
 function release(){
  touchX=touchY=centerTime=0;stickId=-1
  $('stick').firstElementChild!.removeAttribute('style')
  clearWalk();keyboard.clear();held.clear();sync()
  Object.assign(analog,{steer:0,gas:0,brake:0,hand:false,boost:false})
  wheelTurn=tilt=0;optics.back=false;dragging=null
  if(mode==='drive'&&!race.active&&!race.done)optics.orbit=optics.vertical=0
 }
 function change(m:string){
  clearMotion();mode=m;release();updateSound();last=performance.now();debt=0
  document.querySelectorAll('section').forEach(e=>e.hidden=e.id!==mode)
  $('restart').innerHTML=icon('flag')+'Reiniciar prova';$('restart').hidden=!race.active
  if(mode!=='drive')$('miniBtn').classList.remove('expanded')
  if(mode==='paused'||mode==='lobby')store()
  $('tryFarol').hidden=!track.orla||race.active||foot()
  $('quickGarage').hidden=race.active||foot()
  $('free').hidden=!race.active&&!race.done
  if(live()){
   (document.activeElement as HTMLElement)?.blur()
   hud()
  }
  if(m!=='drive'){
   const primary=$(m)?.querySelector<HTMLElement>('button.primary:not([hidden]),#exitFilm')
   const focus=m==='stages'?$('stageList').firstElementChild as HTMLElement:
    m==='setup'?$('mapCards').querySelector<HTMLButtonElement>('[aria-pressed=true]:enabled')??$('mode'):primary
   focus?.focus({preventScroll:true})
  }
  if(m==='paused'||m==='options'){
   game.pose(m==='paused'||origin==='paused',0,settings.reduced)
   game.draw()
  }
 }
 for(const el of document.querySelectorAll<HTMLElement>('[data-key]')){
  el.onpointerdown=e=>{
   e.preventDefault();el.setPointerCapture(e.pointerId);held.set(e.pointerId,el);sync()
  }
  el.onpointermove=e=>{
   if(held.has(e.pointerId)&&!el.contains(document.elementFromPoint(e.clientX,e.clientY))){
    held.delete(e.pointerId);sync()
   }
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{held.delete(e.pointerId);sync()}
  el.oncontextmenu=e=>e.preventDefault()
 }
 const session=events(game,change)
 const guide=tutorial(change,icon)
 let dragging:number|null=null,dragX=0,dragY=0,wheelTurn=0,tilt=0
 const notify=(text:string)=>{
  $('notice').textContent=text;clearTimeout(noticeTimer)
  noticeTimer=window.setTimeout(()=>$('notice').textContent='',1500)
 }
 let noticeTimer=0
 const openEditor=editor(change,notify)
 const trips=outings(change,notify,openEditor,c,chart,game)
 function visit(inspect=false){
  if(trips.service())return
  if(places[w.room].id==='guia'){trips.map(0);return}
  const room=w.room
  if(places[room].id==='brisa'){openEditor('drive');return}
  if(places[room].id==='solar'){session.service();return}
  $('shopTitle').textContent=places[room].name
  $('greeting').textContent=[
   'Olá! Café passado na hora. O que vai querer?',
   'Hoje tem três sabores. Escolha uma casquinha.','','',
   inspect?'Produtos da região. Escolha um para examinar.':'Oi! Procurando alguma coisa?'
  ][room]
  const items=[['Um café, por favor','Alguma dica de passeio?'],['Morango','Chocolate','Manga'],[],[],
   inspect?['Café da serra','Goiabada','Sal marinho']:['Onde fica o café?', 'Como chego ao farol?']][room]
  $('choices').replaceChildren(...items.map((text,i)=>{
   const b=document.createElement('button');b.textContent=text
   if(!i)b.className='primary'
   b.onclick=()=>{
    change('drive')
    avatar.gesture=1.52
    if(room===4)notify(inspect?['Grãos da Serra Dourada · Torra média','Goiabada feita na vila','Flor de sal das salinas'][i]:['O Café Oca fica atrás do estacionamento.','Siga o calçadão até a torre listrada.'][i])
    else if(!room&&i)notify('Siga as palmeiras para ver o pôr do sol no farol.')
    else{w.item=room?i:3;w.duration=2.8;notify(room?text+'  ·  Bom proveito!':'Seu café está pronto!')}
   }
   return b
  }))
  change('visit')
 }
 $('endVisit').onclick=()=>{trips.cleanup();change('drive')}
 function interact(){
  if(mode!=='drive'||!track.orla||track.farol||race.active||doorBusy())return
  const action=interaction(c)
  if(!action){trips.nearby()?.run();return}
  if(!foot()||action?.kind==='car'){
   if(foot()&&isBusy()){notify('Conclua ou cancele o passeio no mapa');return}
   const error=useCar(c,people,traffic)
   if(error){notify(error);return}
   if(w.goal===-1)w.goal=6
   release();$('invitation').hidden=true
  }else if(action?.kind==='order'||action?.kind==='inspect'){
   visit(action.kind==='inspect');return
  }else if(action){useSeat();if(w.seat>=0)trips.sit()}
  hud()
 }
 $('interact').onclick=interact
 $('jump').onclick=()=>w.jump=true
 const joy=$('stick')
 const moveStick=(e:PointerEvent)=>{
  if(stickId!==e.pointerId)return
  const b=joy.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=b.top+b.height/2-e.clientY
  const d=Math.max(38,Math.hypot(x,y))
  touchX=x/d;touchY=y/d
  ;(joy.firstElementChild as HTMLElement).style.transform='translate('+touchX*31+'px,'+(-touchY*31)+'px)'
 }
 joy.onpointerdown=e=>{stickId=e.pointerId;joy.setPointerCapture(stickId);moveStick(e)}
 joy.onpointermove=moveStick
 joy.onlostpointercapture=e=>{
  if(e.pointerId!==stickId)return
  touchX=touchY=0;stickId=-1;joy.firstElementChild!.removeAttribute('style')
 }
 function camera(){
  if(foot()){centerTime=.48;return}
  optics.camera=(optics.camera+1)%5;notify(cameraNames[optics.camera]);store()
 }
 $('parking').onclick=()=>$('quickGarage').click()
 $('camera').onclick=camera
 $('miniBtn').onclick=()=>{
  if(track.orla&&!track.farol&&!race.active){
   const p=foot()?avatar:c
   if(!doorBusy())trips.map(zone(p.x,p.z))
  }else $('miniBtn').classList.toggle('expanded')
 }
 $('plus').onclick=()=>shift(c,1);$('minus').onclick=()=>shift(c,-1)
 const wheel=$('wheelPad')
 wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);dragX=e.clientX}
 wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))wheelTurn=clamp((e.clientX-dragX)/52,-1,1)}
 wheel.onlostpointercapture=()=>wheelTurn=0
 const controlLayout=()=>{
  $('shiftPad').hidden=!assist.manual
  $('steerPad').hidden=settings.steering!==0
  wheel.style.display=settings.steering===1?'flex':'none'
  document.documentElement.style.setProperty('--opacity',String(settings.opacity/100))
  document.documentElement.style.setProperty('--padScale',String(settings.size/100))
  $('metrics').hidden=!settings.metrics
 }
 window.addEventListener('deviceorientation',e=>{
  if(mode!=='drive'||settings.steering!==2)return
  const a=screen.orientation?.angle||0
  const value=a===90?e.beta:a===270?-(e.beta||0):e.gamma
  tilt=clamp((value||0)/27,-1,1)
 })
 function addGroup(name:string,entries:any[][]){
  const block=document.createElement('details'),title=document.createElement('summary')
  title.textContent=name;block.append(title);$('advanced').append(block)
  for(const [obj,key,label,min,max,inc] of entries){
   const row=document.createElement('label');row.textContent=label;block.append(row)
   if(Array.isArray(min)){
    const el=document.createElement('select')
    for(const name of min)el.add(new Option(name))
    el.selectedIndex=obj[key];row.append(el)
    el.onchange=async()=>{
     if(key==='steering'&&el.selectedIndex===2){
      try{
       const api=(window as any).DeviceOrientationEvent
       if(!api||api.requestPermission&&await api.requestPermission()!=='granted')throw Error()
      }catch{el.selectedIndex=0;title.textContent='Toque • sensor indisponível'}
     }
     obj[key]=el.selectedIndex;controlLayout();save()
    }
   }else{
    const el=document.createElement('input'),flag=typeof obj[key]==='boolean'
    if(flag){el.type='checkbox';el.checked=obj[key]}
    else{el.type='range';el.min=min;el.max=max;el.step=inc||1;el.value=obj[key]}
    el.oninput=()=>{obj[key]=flag?el.checked:+el.value;controlLayout();save()}
    row.append(el)
   }
  }
 }
 addGroup('Direção e assistências',[[assist,'sensitivity','Sensibilidade',.4,1.6,.05],[assist,'stability','Estabilidade',0,1,.05],[assist,'abs','ABS'],[assist,'traction','Tração assistida'],[assist,'manual','Marchas manuais'],[settings,'dead','Zona morta',.02,.36,.01]])
 addGroup('Câmera e imagem',[[optics,'camera','Câmera',cameraNames],[optics,'fov','Visão interna',58,96],[optics,'seat','Posição do banco',-8,8],[optics,'head','Movimento da cabeça'],[optics,'zoomSpeed','Visão dinâmica'],[optics,'drivingBlur','Desfoque periférico'],[optics,'shake','Vibração da câmera'],[optics,'ghost','Mostrar fantasma'],[optics,'blur','Desfoque no lobby (Alta)'],[settings,'metrics','Estatísticas de FPS']])
 addGroup('Controles de toque',[[settings,'steering','Direção',['Setas','Volante','Inclinação']],[settings,'size','Tamanho',75,115],[settings,'opacity','Opacidade',30,100]])
 addGroup('Mixagem',[[settings,'motor','Motor',0,100],[settings,'effects','Efeitos',0,100],[settings,'ambient','Ambiente',0,100],[settings,'ui','Interface',0,100]])
 controlLayout()
 document.addEventListener('click',e=>{if((e.target as Element).closest('button')&&settings.sound)audio?.beep()})
 function orbitStart(e:PointerEvent){
  if(dragging!==null||(mode!=='drive'&&mode!=='garage')||(e.target as HTMLElement).closest('button,.panel'))return
  dragging=e.pointerId;dragX=e.clientX;dragY=e.clientY
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
 }
 world.onpointerdown=$('garage').onpointerdown=orbitStart
 window.addEventListener('pointermove',e=>{
  if(e.pointerId!==dragging)return
  const dx=(e.clientX-dragX)*.009
  if(mode==='drive'&&foot()){
   const dy=e.pointerType==='mouse'?e.clientY-dragY:dragY-e.clientY
   centerTime=0;w.yaw+=dx;w.pitch=clamp(w.pitch+dy*.006,-.18,.82)
   dragX=e.clientX;dragY=e.clientY;return
  }
  if(mode==='garage')optics.angle+=dx;else optics.orbit+=dx
  optics.vertical=clamp(optics.vertical+(e.clientY-dragY)*.013,-.86,3)
  dragX=e.clientX;dragY=e.clientY
 })
 function endOrbit(e:PointerEvent){if(e.pointerId===dragging)dragging=null}
 window.addEventListener('pointerup',endOrbit)
 window.addEventListener('pointercancel',endOrbit)
 window.addEventListener('lostpointercapture',endOrbit)
 $('garage').onwheel=e=>{if(!(e.target as HTMLElement).closest('.panel'))optics.zoom=clamp(optics.zoom+e.deltaY*.001,.62,1.42)}
 world.onwheel=e=>{if(foot())w.zoom=clamp(w.zoom+e.deltaY*.002,1.7,5.9)}
 let padActive=false
 $('setup').addEventListener('pointerdown',()=>$('setup').classList.remove('padFocus'))
 const previous:boolean[]=[]
 function menuMove(step:number,adjust=false){
  const fields=Array.from($(mode).querySelectorAll<HTMLElement>('button,select,input,summary'))
   .filter(e=>!e.matches(':disabled')&&e.getClientRects().length>0)
  const target=document.activeElement as HTMLElement
  if(mode==='setup'&&target.parentElement===$('mapCards')){
   const cards=Array.from($('mapCards').querySelectorAll('button'))
   const i=cards.indexOf(target as HTMLButtonElement)
   const columns=cards[2].offsetTop===cards[0].offsetTop?4:2
   const next=adjust?cards[(i+step+cards.length)%cards.length]:cards[i+step*columns]
   const focus=next??$(step>0?'mode':'quitSetup')
   focus.focus()
   return
  }
  if(adjust&&target instanceof HTMLInputElement&&target.type==='color'){
   const colors=['#ef4138','#e69832','#dfe8ff','#26bad0','#42b876','#34295c','#1b1b28']
   const i=colors.indexOf(target.value)
   target.value=colors[i<0?0:(i+step+colors.length)%colors.length]
   target.dispatchEvent(new Event('input'))
  }else if(adjust&&target instanceof HTMLSelectElement){
   let n=target.selectedIndex
   do{n+=step}while(target.options[n]?.disabled)
   if(target.options[n]){
    target.selectedIndex=n;target.dispatchEvent(new Event('change'))
   }
  }else if(adjust&&target instanceof HTMLInputElement&&target.type==='range'){
   target.stepUp(step);target.dispatchEvent(new Event('input'))
  }else if(fields.length){
   const i=fields.indexOf(target)
   fields[i<0?0:(i+step+fields.length)%fields.length].focus()
  }
 }
 let lastHit=0
 function controls(dt:number){
  let pad:Gamepad|undefined
  try{pad=navigator.getGamepads?.()?.find((p):p is Gamepad=>!!p?.connected)}catch{}
  const held=(i:number)=>!!pad?.buttons[i]?.pressed
  if(!pad&&padActive){
   padActive=false;previous.length=0;release()
   if(mode==='drive')pause()
   return
  }
  padActive=!!pad
  const edge=(i:number)=>{const down=held(i),hit=down&&!previous[i];previous[i]=down;return hit}
  const accept=edge(0),cancel=edge(1),up=edge(12),down=edge(13),left=edge(14),right=edge(15)
  if(edge(9)){if(mode==='drive')pause();else if(mode==='paused')change('drive');return}
  if(mode==='visit'&&trips.mini.playing()==='game'&&(left||right)){trips.mini.press(left?-1:1);return}
  if(mode!=='drive'){
   if(mode==='setup'&&(up||down||left||right||accept))$('setup').classList.add('padFocus')
   if(cancel)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))
   else if(up||down)menuMove(up?-1:1)
   else if(left||right)menuMove(left?-1:1,true)
   else if(accept){
    const target=document.activeElement
    if(target instanceof HTMLSelectElement||target instanceof HTMLInputElement&&target.type==='color')menuMove(1,true)
    else if(target instanceof HTMLElement&&$(mode).contains(target))target.click()
    else menuMove(1)
   }
   return
  }
  if(neutral){
   if(pad&&(Math.abs(pad.axes[0]||0)>settings.dead||Math.abs(pad.axes[1]||0)>settings.dead||held(0)||held(6)||held(7)||held(11)))return
   neutral=false
  }
  if(edge(8)){$('miniBtn').click();return}
  if(left){interact();return}
  if(foot()){
   if(doorBusy())return
   if(cancel)restore()
   if(edge(3))camera()
   if(accept)w.jump=true
   if(centerTime>0){
    const t=settings.reduced?1:Math.min(1,dt*10)
    w.yaw+=Math.atan2(Math.sin(avatar.a-w.yaw),Math.cos(avatar.a-w.yaw))*t
    w.pitch+=(.24-w.pitch)*t;centerTime-=dt
   }
   w.run=Math.hypot(touchX,touchY)>.83||keys.has('boost')||held(11)||held(7)
   w.x=touchX+Number(keys.has('right'))-Number(keys.has('left'))+stick(pad?.axes[0]||0,settings.dead)
   w.z=touchY+Number(keys.has('up'))-Number(keys.has('down'))-stick(pad?.axes[1]||0,settings.dead)
   w.yaw+=stick(pad?.axes[2]||0,settings.dead)*dt*3.4
   w.pitch=clamp(w.pitch-stick(pad?.axes[3]||0,settings.dead)*dt*2,-.18,.82)
   return
  }
  const invite=track.orla&&!race.active&&!$('invitation').hidden
  if(invite&&up){$('farol').click();return}
  if(invite&&down)$('skip').click()
  if(edge(3))camera()
  if(cancel)restore()
  if(assist.manual){if(edge(4))shift(c,-1);if(edge(5))shift(c,1)}
  const x=pad?.axes[0]||0
  analog.steer=wheelTurn||tilt||stick(x,settings.dead)
  analog.gas=pad?.buttons[7]?.value||0;analog.brake=pad?.buttons[6]?.value||0;analog.hand=held(0);analog.boost=held(11)
  optics.back=keys.has('view')||held(2)
  if(dragging===null){optics.orbit*=Math.exp(-dt*6);optics.vertical*=Math.exp(-dt*6)}
  if(settings.steering===1)wheel.style.transform='rotate('+analog.steer*94+'deg)'
  if(pad&&!settings.reduced&&c.hit>lastHit&&c.impact>.47){
   pad.vibrationActuator?.playEffect?.('dual-rumble',{duration:160,strongMagnitude:c.impact,weakMagnitude:.44}).catch(()=>{})
  }
  lastHit=c.hit
 }
 const restore=()=>{release();debt=0;if(foot()){if(w.course>=0)trips.cancel();resetFoot();return}reset();game.snap(true)}
 const pause=()=>{if(mode==='drive')change('paused')}
 $('resume').onclick=()=>change('drive')
 $('restore').onclick=restore;$('pause').onclick=pause
 options('shot',shots)
 for(const [key,label] of Object.entries({paint:'Pintura automotiva',coat:'Verniz',env:'Reflexos de ambiente',bloom:'Bloom',fog:'Névoa',beam:'Fachos dos faróis',grade:'Correção de cor',aa:'Anti-aliasing',wet:'Piso molhado',ao:'Oclusão ambiente',motion:'Desfoque periférico',jets:'Nitro',tires:'Fumaça e marcas'}))list('effect').add(new Option(label,key))
 $('settings').onclick=$('settings2').onclick=()=>{origin=mode;change('options');($('advanced').querySelectorAll('select')[0]).selectedIndex=optics.camera}
 $('back').onclick=()=>change(origin)
 let previewTime=0
 function capture(dt=0){
  game.pose(origin==='paused',dt,settings.reduced,origin==='paused'?-1:list('shot').selectedIndex)
  for(const name of ['before','after']){
   game.draw(name==='before'?list('effect').value:'',true)
   const canvas=$(name) as HTMLCanvasElement
   if(canvas.width!==world.width||canvas.height!==world.height){canvas.width=world.width;canvas.height=world.height}
   canvas.getContext('2d')!.drawImage(world,0,0)
  }
 }
 $('compare').onclick=$('compare2').onclick=()=>{
  origin=mode;list('shot').hidden=origin==='paused'
  change('comparison');capture()
 }
 $('close').onclick=()=>{
  change(origin)
  game.pose(mode==='paused',0,settings.reduced);game.draw()
  for(const id of ['before','after'])($(id) as HTMLCanvasElement).width=1
 }
 list('shot').onchange=()=>{
  if(list('shot').selectedIndex===driftShot)list('effect').value='tires'
  else if(list('effect').value==='tires')list('effect').value='all'
  capture()
 }
 list('effect').onchange=()=>{
  if(origin!=='paused'){
   const proposed={reflection:1,beam:5,bloom:3,wet:7,fog:6,motion:8,jets:9,tires:driftShot}
   const id=proposed[list('effect').value]
   if(id!==undefined)list('shot').selectedIndex=id
  }
  capture()
 }
 const slider=input('slider')
 slider.oninput=()=>document.documentElement.style.setProperty('--split',(+slider.value/10)+'%')
 function drag(e:PointerEvent){
  slider.value=String(clamp(e.clientX/innerWidth)*1000);slider.dispatchEvent(new Event('input'))
 }
 slider.onpointerdown=e=>{e.preventDefault();slider.setPointerCapture(e.pointerId);drag(e)}
 slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))drag(e)}
 onkeydown=e=>{
  if(mode==='visit'){
   if(e.code==='KeyM'&&$('choices').classList.contains('atlas')){$('endVisit').click();return}
   const playing=trips.mini.playing()
   if(playing==='game'&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
    e.preventDefault();if(!e.repeat)trips.mini.press(['ArrowLeft','KeyA'].includes(e.code)?-1:1);return
   }
   if(playing==='fish'&&['Space','KeyT'].includes(e.code)){e.preventDefault();if(!e.repeat)trips.mini.press(0);return}
  }
  if(mode==='setup'&&e.code==='Tab'){
   const start=e.shiftKey?'quitSetup':'launch'
   if(document.activeElement===$(start)){
    e.preventDefault()
    $(e.shiftKey?'launch':'quitSetup').focus()
   }
   return
  }
  if(mode!=='drive'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&
     !(document.activeElement instanceof HTMLSelectElement||document.activeElement instanceof HTMLInputElement)){
   e.preventDefault()
   menuMove(e.code==='ArrowUp'||e.code==='ArrowLeft'?-1:1,mode==='setup'&&(e.code==='ArrowLeft'||e.code==='ArrowRight'))
   return
  }
  if(mode==='tutorial'){guide(e);return}
  if(e.repeat)return
  unlock()
  if(e.code==='Escape'){
   if(mode==='drive')pause()
   else if(mode==='paused')change('drive')
   else if(mode==='avatar')$('cancelLook').click()
   else if(mode==='visit')$('endVisit').click()
   else if(mode==='garage')$('leaveGarage').click()
   else if(mode==='stages')$('leaveTrip').click()
   else if(mode==='setup')$('quitSetup').click()
   else if(mode==='cinema')$('exitFilm').click()
   else if(mode==='result')session.home()
   else if(mode==='chart')change('garage')
   else if(mode==='options'||mode==='comparison')$(mode==='options'?'back':'close').click()
  }else if(mode==='drive'){
   if(e.code==='KeyT'){interact();return}
   if(doorBusy())return
   if(foot()){
    if(e.code==='KeyR')restore()
    if(e.code==='KeyC')camera()
    if(e.code==='KeyM')$('miniBtn').click()
    if(e.code==='Space'){e.preventDefault();w.jump=true;return}
    if(mapping[e.code]){e.preventDefault();keyboard.add(e.code);sync()}
    return
   }
   if(track.orla&&!race.active&&!$('invitation').hidden){
    if(e.code==='Enter'){e.preventDefault();$('farol').click();return}
    if(e.code==='KeyX')$('skip').click()
   }
   if(e.code==='KeyG'&&!$('parking').hidden){$('parking').click();return}
   if(e.code==='KeyR')restore()
   if(e.code==='KeyC')camera()
   if(e.code==='KeyM')$('miniBtn').click()
   if(e.code==='KeyF'){c.lights=!c.lights;notify('Faróis '+(c.lights?'ligados':'desligados'))}
   if(assist.manual&&['KeyQ','KeyE'].includes(e.code))shift(c,e.code==='KeyQ'?-1:1)
   if(mapping[e.code]){e.preventDefault();keyboard.add(e.code);sync()}
  }
 }
 onkeyup=e=>{keyboard.delete(e.code);sync()}
 onblur=()=>{release();pause()}
 document.onvisibilitychange=()=>{last=performance.now();release();if(document.hidden)pause();updateSound()}
 onresize=()=>{
  release();game.size()
  if(mode==='comparison')capture()
  else if(!live()){game.pose(mode==='paused'||origin==='paused'&&mode==='options',0,settings.reduced);game.draw()}
 }
 const film:{cars:Car[],time:number}[]=[]
 let playback=0,recorded=0
 function record(){
  if(!race.active&&!race.done)return
  if(race.count>0){film.length=recorded=0;return}
  if(race.time-recorded<1/30&&!race.done)return
  recorded=race.time
  const frame=film.length>=120?film.shift()!:{cars:[],time:0}
  frame.time=race.time
  const fleet=[player,...bots,...traffic]
  fleet.forEach((p,i)=>frame.cars[i]=Object.assign(frame.cars[i]||{},p.car))
  film.push(frame)
 }
 function applyFrame(frame:typeof film[number]){
  if(!frame)return
  race.time=frame.time
  ;[player,...bots,...traffic].forEach((p,i)=>Object.assign(p.car,frame.cars[i]))
 }
 $('watchFinish').onclick=()=>{
  if(!film.length)return
  playback=0;change('cinema')
  applyFrame(film[0]);game.snap(true)
 }
 $('exitFilm').onclick=()=>{
  applyFrame(film[film.length-1]);game.snap(true);game.pose(true,0,settings.reduced);game.draw()
  change('result')
 }
 let circle=0,lastAngle=NaN
 function explore(){
  const radius=Math.hypot(c.x+81,c.z)
  if(radius>=9.6&&radius<=22.4){
   const a=Math.atan2(c.z,c.x+81)
   if(Number.isFinite(lastAngle))circle+=Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle))
   lastAngle=a
   return Math.abs(circle)>=Math.PI*2?'✓ Treino completo':'Rotatória · '+Math.floor(Math.abs(circle)*50/Math.PI)+'%'
  }
  circle=0;lastAngle=NaN
  if(c.x< -41&&c.z>16)return session.test()?'Teste de direção':orlaName
  if(c.x<0&&c.z>68)return 'Vista do Farol'
  const dest=destination(c)
  return neighborhoods[zone(c.x,c.z)]+' · '+dest.name+' '+Math.round(Math.hypot(c.x-dest.x,c.z-dest.z))+' m'
 }
 const speed=$('speed').querySelector('strong')!
 function hud(){
  if(mode==='lobby'){
   $('place').textContent=track.orla?orlaName:maps[track.id]
   $('hour').textContent=['08:30','12:10','18:42','22:18'][track.time]
   return
  }
  const action=track.orla&&!track.farol&&!race.active?interaction(c)??trips.nearby():null
  $('drive').classList.toggle('walking',foot())
  $('interact').hidden=!action
  $('miniBtn').classList.toggle('orlaGuide',track.orla&&!track.farol)
  if(action)$('interact').textContent=(padActive?'←  ':matchMedia('(pointer:coarse)').matches?'':'T  ·  ')+action.text
  if(w.message){notify(w.message);w.message=''}
  if(foot()){
   $('parking').hidden=true
   const dest=destination(c),route=directions(avatar,c,false)
   const dx=dest.x-avatar.x,dz=dest.z-avatar.z,dist=Math.round(Math.hypot(dx,dz))
   const toward=route.find(p=>Math.hypot(p.x-avatar.x,p.z-avatar.z)>3)??dest
   const a=Math.atan2(toward.x-avatar.x,avatar.z-toward.z)-w.yaw
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)%8+8)%8]
   $('progress').textContent=w.room>=0?places[w.room].name:trips.status()+arrow+'  '+dest.name+'  ·  '+dist+' m'
   chart($('mini') as HTMLCanvasElement,track.id,true)
   return
  }
  if(!track.orla||race.active)$('invitation').hidden=true
  $('parking').hidden=mode!=='drive'||!track.orla||race.active||c.x>=-41||c.z<=16||Math.abs(c.v)>1.5
  if(!$('invitation').hidden){
   const pad=padActive,touch=matchMedia('(pointer:coarse)').matches
   const controls=pad?['RT acelera','LT freia · Analógico vira']:touch?['↑ para acelerar','Freie e vire à direita']:['W acelera','S freia · A e D viram']
   $('lesson').textContent=c.travel>45?'2 voltas  ·  Contra o relógio':controls[Number(c.travel>4)]
   $('farol').textContent='Volta do Farol'+(pad?'  ↑':touch?'':'  ↵')
   if(c.travel>130)$('invitation').hidden=true
  }
  speed.textContent=(c.v<0?'R ':'')+Math.round(groundSpeed(c)*3.6)

  $('braking').textContent=brakeCue()
  $('boost').hidden=!rules.nitro
  $('boost').style.setProperty('--fuel',(100*c.boost).toFixed(1)+'%')
  $('boost').classList.toggle('firing',c.boosting)
  $('gear').classList.toggle('shiftNow',c.spec!==5&&c.rpm>(c.setup?.rpm??7600)*.908)
  let left=false,right=false
  for(const o of [...traffic,...bots]){
   if(o.finish||o.abandoned)continue
   const x=o.car.x-c.x,z=o.car.z-c.z
   const side=x*Math.cos(c.a)+z*Math.sin(c.a),forward=x*Math.sin(c.a)-z*Math.cos(c.a)
   if(Math.abs(side)<7&&forward<2&&forward>-8){
    if(side<0)left=true
    else right=true
   }
  }
  $('blindL').hidden=!left||race.count>0
  $('blindR').hidden=!right||race.count>0
  $('gridInfo').textContent=race.active&&race.count>3?
   (session.challenge()||maps[track.id]+'  /  '+(bots.length?standings.map(p=>p.name).join('   ·   '):'Prova solo')):''
  $('gear').textContent=c.v<0?'R':c.spec===5?'D':String(c.gear)
  $('speed').style.setProperty('--rpm',clamp(c.rpm/(c.setup?.rpm??(c.spec===5?15500:7600)))*100+'%')
  chart($('mini') as HTMLCanvasElement,track.id,true)
  $('count').textContent=race.active?(race.count>3?'':race.count>0?String(Math.ceil(race.count)):race.time<.68?'VAI!':''):''
  $('count').classList.toggle('go',race.count<=0)
  $('count').style.setProperty('--lit',Math.min(84,28*(4-Math.ceil(race.count)))+'px')
  if(race.active){
   const p=gates[race.index],a=Math.atan2(p.x-c.x,c.z-p.z)-c.a
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)%8+8)%8]
   const rank=bots.length?race.position+'º / '+standings.length+'   ·   ':''
   const lap='Volta '+(1+Math.floor(player.gate/gates.length))+'/'+race.laps
   const leader=standings[race.position===1?1:race.position-2]
   const gate=leader?Math.min(leader.gate,player.gate)-1:-1
   const diff=leader?'   '+(race.position===1?'+':'−')+(gate>=0?Math.abs(player.times[gate]-leader.times[gate]).toFixed(2)+' s':Math.round(Math.abs(player.progress-leader.progress))+' m'):''
   const info=track.farol?(race.record?'\nMelhor '+fmt(race.record):''):config.mode===5?'\n'+Math.floor(race.score)+' pts  ×'+race.combo.toFixed(1):
    (race.best?'\nMelhor '+fmt(race.best):race.record?'\nRecorde '+fmt(race.record):'')
   const delta=optics.ghost&&config.mode===4&&ghost.length&&!race.count?ghostDelta():0
   const sector=sectors.index?'\nS'+(1+(sectors.index-1)%3)+' '+fmt(sectors.times[(sectors.index-1)%3]):''
   const ghostInfo=optics.ghost&&delta?'\nFantasma '+(delta<0?'−':'+')+Math.abs(delta).toFixed(2)+' s':''
   const missed=player.missedGate?'\nVolte ao arco ou use o reset':''
   $('progress').textContent=rank+lap+diff+'\n'+arrow+'  '+Math.round(race.total-player.progress)+' m  ·  '+fmt(race.time)+info+sector+ghostInfo+missed
  }else $('progress').textContent=track.orla?explore():session.test()?'Teste de direção':track.id===3?maps[3]:''
  $('race').querySelector('span')!.textContent=race.active?'Reiniciar':'Corridas'
 }
 let ms=16,persist=0,garageIdle=0,hudTime=0
 function frame(now:number){
  const dt=Math.max(0,(now-last)/1000);last=now
  if(!document.hidden)controls(Math.min(.1,dt))
  if(mode==='comparison'&&origin!=='paused'&&!settings.reduced&&!document.hidden&&list('shot').selectedIndex===driftShot){
   previewTime+=Math.min(dt,.1)
   if(previewTime>=1/30){capture(previewTime);previewTime=0}
  }
  if(mode==='visit'&&!document.hidden)trips.mini.update(dt)
  if(mode==='cinema'&&!document.hidden){
   playback+=Math.min(.17,dt)
   const frame=film.find(f=>f.time>=film[0].time+playback)
   if(!frame)$('exitFilm').click()
   else{
    const previous=film[film.indexOf(frame)-1]||frame
    applyFrame(frame)
    ;[player,...bots,...traffic].forEach((p,i)=>remember(p.car,previous.cars[i]))
    const t=frame===previous?1:clamp((film[0].time+playback-previous.time)/(frame.time-previous.time))
    game.pose(true,Math.min(dt,.14),settings.reduced,-1,t);game.draw()
   }
  }
  if(mode==='avatar'&&!document.hidden)game.edit(settings.reduced?0:now/1000)
  if(live()&&!document.hidden){
   const fixed=1/120,delta=Math.min(.14,dt)
   debt+=delta
   if(mode==='garage'){
    if(dragging!==null)garageIdle=0
    else if((garageIdle+=delta)>2&&!settings.reduced)optics.angle+=delta*.21
    debt=0
   }
   while(debt>=fixed){
    const before=c.travel
    if(debt<2*fixed){
     remember(c)
     for(const p of bots)remember(p.car)
     for(const p of traffic)remember(p.car)
    }
    transition=doorBusy()
    step(fixed,mode==='lobby')
    if(w.course>=0&&mode==='drive')trips.advance(fixed)
    if(transition&&!doorBusy()){release();neutral=padActive}
    if(mode==='drive'){profile.distance+=Math.max(0,c.travel-before);record()}
    debt-=fixed
    if(mode==='drive'&&race.done)break
   }
   if(dt>0&&dt<.25)optimize(dt)
   game.pose(mode==='drive',delta,settings.reduced,-1,race.done?1:debt/fixed)
   game.draw()
   if(mode!=='garage'&&(now>=hudTime||race.done)){
    hud();hudTime=now+(mode==='lobby'?250:1000/40)
   }
   updateSound()
   if(settings.metrics){
    ms=ms*.88+dt*120
    $('metrics').textContent=Math.round(1000/ms)+' FPS · '+ms.toFixed(1)+' ms · '+stats.calls+' chamadas · '+stats.triangles+' tri'
   }
   if(!(mode==='garage'&&foot())&&(persist+=delta)>12){persist=0;store()}
   if(mode==='drive'&&race.done)session.results()
  }
  requestAnimationFrame(frame)
 }
 window.addEventListener('pagehide',()=>{if(!(mode==='garage'&&foot()))store()})
 change('lobby');$('loading').hidden=true
 world.addEventListener("webglcontextlost",e=>{e.preventDefault();change("lost");fail()})
 world.addEventListener("webglcontextrestored",()=>location.reload())
 frame(performance.now())
}
try{run()}catch(error){console.error(error);fail()}
