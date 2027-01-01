import {workshop} from './workshop'
import {effective,installed,restoreTunes,snapshot} from './tuning'
import {foot,avatar,walking} from './walk'
import {directions,destination} from './guide'
import {places} from './district'
import {stages,mastered} from './rota'
import {winterNames,loadGhost,farolTrial,path,defaultWeather,defaultTime,maps,modes,layouts as routes,variants,sectors,gates,player,bots,standings,race,config,cars,state as c,track,traits,traffic,conditions,times,mapChange,begin,free,enterOrla,bestRun,type Sample} from './road'
import {optics} from './view'
import {lake,winterSurface} from './winter'
import {orlaBounds,paintOrla} from './orla'
const $=(id:string)=>document.getElementById(id)!
const sel=(id:string)=>$(id) as HTMLSelectElement
export function options(id:string,data:any[]){
 sel(id).replaceChildren(...data.map((name,i)=>new Option(name,String(i))))
}
export function fmt(t:number){
 const centiseconds=Math.round(t*100)
 return Math.floor(centiseconds/6000)+':'+((centiseconds%6000)/100).toFixed(2).padStart(5,'0')
}
export const profile={wins:0,distance:0,car:0,map:0,weather:0,time:2,density:1,
 completed:{} as Record<string,boolean>,splits:{} as Record<string,{times:number[],gates:number[]}>,results:{} as Record<string,number>,ghosts:{} as Record<string,Sample[]>,cup:null as any,titles:0}
const profileVersion=5,seriesPrefix='v'+profileVersion+'/'
let readable=true
try{
 const raw=localStorage.getItem('solar-profile')
 const data=JSON.parse(raw||'{}')
 if(raw&&![3,4,profileVersion].includes(data.version)&&data.profile){
  // Os portões mudaram. Guarda os resultados e fantasmas antigos em uma cópia do perfil.
  if(data.version>profileVersion)throw Error()
  try{localStorage.setItem('solar-profile-v2',raw)}catch{readable=false}
  if(data.profile.map>2)Object.assign(data.profile,{map:0,time:2,weather:0})
  Object.assign(data.profile,{results:{},ghosts:{},cup:null})
 }
 Object.assign(profile,data.profile)
 Object.assign(optics,data.optics)
 restoreTunes(data.tuning)
}catch{readable=false}
export function store(){
 const {camera,rims,paint,finish,fov,shake,blur,seat,zoomSpeed,head,drivingBlur,ghost}=optics
 const data={version:profileVersion,profile,tuning:snapshot(),optics:{camera,rims,paint,finish,fov,shake,blur,seat,zoomSpeed,head,drivingBlur,ghost}}
 const payload=JSON.stringify(data)
 try{
  if(!readable)throw Error()
  localStorage.setItem('solar-profile',payload)
  $('storageWarning').hidden=true
 }catch{
  // Se o navegador recusar a gravação, oferece o perfil para baixar como backup.
  $('storageWarning').hidden=false
  $('backup').onclick=()=>{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([payload],{type:'application/json'}))
   link.download='via-solar-perfil.json';link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),2000)
  }
 }
}
const layouts=routes.map(group=>group.map(road=>{
 const xs=road.map(p=>p.x),zs=road.map(p=>p.z)
 const left=Math.min(-102,...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs)
 return {cx:(left+right)/2,cz:(top+bottom)/2,span:Math.max(right-left,bottom-top)}
}))
// O gelo fica no mesmo trecho da pista quando o minimapa gira.
const icePaths=routes.map(group=>{
 const path=new Path2D(),road=group[3]
 for(let i=0;i<road.length;i+=6){
  const p=road[i]
  if(winterSurface(p.x,p.z).ice>.45)path.lineTo(p.x,p.z)
  else path.moveTo(p.x,p.z)
 }
 return path
})
let trialPath:Path2D|undefined
export function chart(canvas:HTMLCanvasElement,id:number,live=false,reverse=false,variant=track.variant){
 const ctx=canvas.getContext('2d')!,w=canvas.width,h=canvas.height
 const expanded=live&&canvas.parentElement?.classList.contains('expanded')
 const orla=live&&track.orla
 const {cx,cz,span}=orla?track.farol?{cx:8,cz:0,span:252}:orlaBounds:layouts[variant][id],local=live&&!expanded
 const focus=orla&&foot()?avatar:c
 const scale=local?w/((orla?156:440)+Math.abs(c.v)*3):Math.min(w,h)*(orla?.83:live?.64:.81)/span
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h)
 ctx.setTransform(scale,0,0,scale,w/2,h/2)
 // O minimapa acompanha a direção no passeio. No mapa aberto e na corrida, o norte fica para cima.
 if(local&&!race.active&&!race.done)ctx.rotate(foot()?-walking.yaw:-c.a)
 ctx.translate(local?-focus.x:-cx,local?-focus.z:-cz)
 const line=(color:string,width:number)=>{ctx.lineWidth=width/scale;ctx.strokeStyle=color;ctx.stroke()}
 const dot=(x,z,r,color)=>{
  ctx.beginPath();ctx.arc(x,z,r/scale,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
 }
 ctx.lineCap=ctx.lineJoin='round'
 const road=routes[variant][id]
 if(orla){
  paintOrla(ctx,'#1b132a',2.2)
  paintOrla(ctx,'#dacfd8')
  if(track.farol){
   if(!trialPath){
    trialPath=new Path2D()
    for(const p of path)trialPath.lineTo(p.x,p.z)
    trialPath.closePath()
   }
   ctx.lineWidth=13/scale;ctx.strokeStyle='#12283b';ctx.stroke(trialPath)
   ctx.lineWidth=7/scale;ctx.strokeStyle='#23e0bb';ctx.stroke(trialPath)
  }else dot(-30,47,10,'#ff751a')
 }else{
  if(id===3){
   ctx.beginPath();ctx.ellipse(lake.x,lake.z,lake.rx,lake.rz,0,0,Math.PI*2)
   ctx.fillStyle='#61c9fc7a';ctx.fill()
  }
  if(!id){
   ctx.beginPath();ctx.arc(-50,0,50,0,Math.PI*2)
   ctx.moveTo(0,0);ctx.lineTo(132,0);ctx.moveTo(66,-110);ctx.lineTo(66,110)
   line('#948a9b',7)
  }
  ctx.beginPath()
  for(let i=0;i<road.length;i+=local?9:16)ctx[i?'lineTo':'moveTo'](road[i].x,road[i].z)
  ctx.closePath();line('#1b132a',17);line(live?'#dacfd8':'#ffad60',live?10:6)
  if(id===3){
   ctx.lineWidth=(live?9:6)/scale;ctx.strokeStyle='#68dcff'
   ctx.stroke(icePaths[variant])
  }
  if(!id){
   ctx.beginPath();ctx.roundRect(0,-110,132,220,26);line('#c79575',5)
  }
  if(id<2&&(variant===0||variant===2)){
   ctx.beginPath();ctx.rect(-260,-910,520,320);ctx.moveTo(-260,-750);ctx.lineTo(260,-750);line('#96889c',4)
  }
 }
 if(live){
  if(race.active){
   for(let i=race.index;i<Math.min(gates.length,race.index+(local?4:0));i++){
    const g=gates[i];dot(g.x,g.z,4,'#13a373')
   }
   const g=gates[race.index];dot(g.x,g.z,17,'#063044');dot(g.x,g.z,11,'#44ffcd')
  }
  for(const p of traffic)dot(p.car.x,p.car.z,4,'#79657a')
  for(const p of bots)if(!p.finish&&!p.abandoned){dot(p.car.x,p.car.z,10,'#191323');dot(p.car.x,p.car.z,7,'#'+p.color.toString(16).padStart(6,'0'))}
  if(orla&&!track.farol){
   for(const [i,s] of places.entries()){
    const goal=i===walking.goal
    dot(s.x,s.z,11,'#191628')
    dot(s.x,s.z,8,goal?'#ffb348':'#42e5c2')
   }
   const way=directions(focus,c,!foot()),target=destination(c)
   ctx.beginPath()
   for(const p of way)ctx.lineTo(p.x,p.z)
   line('#211b36',7);line('#fd9641',4)
   dot(target.x,target.z,10,'#24162e');dot(target.x,target.z,7,'#ffd057')
   if(expanded){
    ctx.save()
    for(const [label,x,z] of [['Centro',13,50],['Praça',231,66],['Marina',-12,-246],['Vila Mirante',227,-246]] as const){
     ctx.save();ctx.translate(x,z);ctx.scale(1/scale,1/scale)
     ctx.fillStyle='#fff';ctx.font='bold 19px Arial';ctx.textAlign='center'
     ctx.strokeStyle='#171322';ctx.lineWidth=5
     ctx.strokeText(label,0,0);ctx.fillText(label,0,0);ctx.restore()
    }
    ctx.restore()
   }
   if(foot()){dot(c.x,c.z,12,'#150e22');dot(c.x,c.z,8,'#ffb348')}
  }
  ctx.translate(focus.x,focus.z);ctx.rotate(focus.a)
 }else{
  const p=road[id?55:48]
  ctx.translate(p.x,p.z);ctx.rotate(p.a+(reverse?Math.PI:0))
 }
 ctx.scale(1/scale,1/scale)
 ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(14,14);ctx.lineTo(0,8);ctx.lineTo(-14,14);ctx.closePath()
 ctx.fillStyle=live?'#ff833d':'#fff';ctx.fill();line('#271828',3*scale)
}
export function events(game,change){
 let serviceDraft:ReturnType<typeof workshop>|undefined
 let stage=-1,returnTo='lobby',garageStage=-1
 let test=false,pristine=0,baseKey=''
 const tracks=[0,2,1],counts=[1,3,5,7,11,15]
 const series=[[0,2,0],[3,0,4],[2,3,2]] // mapa, hora, clima
 const val=(id:string)=>sel(id).selectedIndex
 const set=(id:string,i:number)=>sel(id).selectedIndex=i
 const rules=[
  'Explore as ruas. Use C para trocar de câmera e M para ampliar o mapa.',
  'Uma volta com largada no grid. A primeira pessoa a cruzar a linha vence.',
  'Complete os arcos em ordem. R recoloca o carro no último ponto validado.',
  'Sprint até o último arco, em um percurso de 76% da volta.',
  'Supere sua melhor volta. O fantasma aparece depois da primeira volta válida.',
  'Entre nas curvas com o freio de mão. Encadeie derrapagens para aumentar o multiplicador.',
  'Três etapas valendo pontos. Baía ao pôr do sol, serra com neblina e neon na chuva.'
 ]
 options('variant',variants);options('mode',modes);options('map',maps);options('weather',conditions);options('hourSelect',times)
 options('pick',cars.map(s=>s.name))
 options('opponents',counts);options('skill',['Fácil','Normal','Difícil','Especialista'])
 options('laps',[1,2,3,4,5,6,7,8,9,10]);options('density',['Desligado','Baixo','Médio','Alto'])
 options('finish',['Metálica','Brilhante','Fosca','Perolizada']);options('rims',['Original','Cinco raios','Grafite','Bronze'])
 set('opponents',2);set('skill',1);set('laps',1)
 function restoreHome(){
  test=false;config.nitro=true;config.car=profile.car;config.traffic=profile.density
  stage=-1;garageStage=-1
  enterOrla()
  $('medals').textContent=Object.keys(profile.completed).length+' / '+stages.length
  optics.garage=false;optics.interior=false;optics.vertical=optics.orbit=0;game.snap(false)
 }
 restoreHome()
 function home(){restoreHome();change('lobby');store()}
 function showSetup(mode=1){
  set('mode',mode);set('variant',track.variant);set('map',track.orla?profile.map:track.id);set('pick',profile.car)
  set('weather',track.orla?profile.weather:track.weather);set('hourSelect',track.orla?profile.time:track.time)
  set('density',mode===0?profile.density:0)
  update();change('setup')
 }
 function update(){
  const mode=val('mode'),solo=mode===0||mode===4||mode===5
  const cup=mode===6&&profile.cup
  if(mode===6){
   const round=cup?.round||0
   set('map',tracks[round])
   const [v,hour,sky]=series[round]
   set('variant',v);set('hourSelect',hour);set('weather',sky);set('direction',round===1?1:0)
   if(cup){set('equal',cup.equal?0:1);set('nitro',cup.nitro?0:1)}
   if(cup){set('pick',cup.car);set('opponents',counts.indexOf(cup.rivals));set('skill',cup.skill);set('laps',cup.laps-1)}
  }
  for(const id of ['laps','direction','skill','opponents','map','density','weather','hourSelect','pick','variant','equal','nitro']){
   sel(id).parentElement!.hidden=(['opponents','skill','equal'].includes(id)&&solo)||(id==='laps'&&[0,1,3].includes(mode))||(id==='direction'&&!mode)
   sel(id).disabled=(mode===6&&['map','variant','weather','hourSelect','direction'].includes(id))||!!cup&&['pick','opponents','skill','laps','equal','nitro'].includes(id)
  }
  const id=val('map')
  const names=id===3?winterNames:variants
  names.forEach((name,i)=>sel('variant').options[i].text=name)
  sel('weather').options[5].hidden=sel('weather').options[5].disabled=id!==3
  if(id!==3&&val('weather')===5)set('weather',defaultWeather[id])
  chart($('previewRoute') as HTMLCanvasElement,id,false,mode!==0&&!!val('direction'),val('variant'))
  $('trackName').textContent=maps[id]
  const len=routes[val('variant')][id].length*(mode===3?.76:1)
  $('trackInfo').textContent=(len/1000).toFixed(2).replace('.',',')+' km · '+(mode===6?'Etapa '+(tracks.indexOf(id)+1)+' de 3':times[val('hourSelect')])
  const tip=id===3?'O azul na pista do mapa indica gelo. Freie antes de entrar. ':''
  const goal=id===3&&mode===0?'Siga as balizas até o mirante do lago.':rules[mode]
  $('rules').textContent=tip+goal+(mode===0?'  '+(profile.distance/1000).toFixed(1)+' km · '+profile.wins+' vitórias · '+profile.titles+' títulos':'')
  $('launch').textContent=mode===6&&cup?'Continuar campeonato':mode===0?'Explorar':'Largar'
 }
 for(const e of document.querySelectorAll<HTMLSelectElement>('#setup select'))e.onchange=()=>{
  if(e.id==='map'||e.id==='mode'&&val('mode')===6){
   const i=val('mode')===6?profile.cup?.round||0:val('map')
   set('hourSelect',defaultTime[i]);set('weather',defaultWeather[i])
  }
  if(e.id==='mode')set('density',!val('mode')?profile.density:0)
  update()
 }

 $('quitSetup').onclick=()=>{if(pristine)change('paused');else home()}
 $('setupPause').onclick=()=>{pristine=1;showSetup(race.active?config.mode:0)}
 $('events').onclick=()=>{pristine=0;showSetup(1)}
 $('mapBtn').onclick=()=>{pristine=0;showSetup(0)}
 function openTrip(from:string){
  returnTo=from
  $('stageList').replaceChildren(...stages.map((s,i)=>{
   const b=document.createElement('button'),number=document.createElement('b'),label=document.createElement('span'),goal=document.createElement('small')
   number.textContent=profile.completed[s.id]?'✓':String(i+1).padStart(2,'0')
   label.textContent=s.name;goal.textContent=s.theme+' · '+s.goal
   label.append(goal);b.append(number,label)
   b.onclick=()=>launchStage(i)
   return b
  }))
  const old=Object.entries(profile.results).filter(([key])=>!key.startsWith(seriesPrefix))
  $('history').hidden=!old.length
  $('archive').replaceChildren(...old.map(([key,value])=>{
   const row=document.createElement('p')
   const [map,v,nitro,direction,car,mode,weather]=key.replace(/^v4\//,'').split('/')
   const label=key.startsWith('v4/')?'v4':'v3'
   const layout=map==='3'?winterNames:variants
   row.textContent=map==='farol'?[label,'Volta do Farol',cars[+v]?.name,fmt(value)].join(' · '):
    [label,maps[+map],layout[+v],cars[+car]?.name,modes[+mode],conditions[+weather],direction==='true'?'Inverso':'Normal',nitro==='true'?'Nitro':'Sem nitro',+mode===5?value+' pts':fmt(value)].join(' · ')
   return row
  }))
  change('stages')
 }
 function launchStage(i:number){
  stage=i;test=false;optics.orbit=optics.vertical=0
  const s=stages[i]
  config.car=profile.car
  if(!i){
   farolTrial();prepareStart();return
  }
  Object.assign(config,{mode:s.mode,laps:s.laps,rivals:s.rivals,skill:1,nitro:false,reverse:false,seed:21+i,open:false,equal:true,traffic:0})
  mapChange(s.map,s.map===1?3:undefined,undefined,s.variant);start()
 }
 $('roadTrip').onclick=()=>openTrip('lobby')
 $('tripPause').onclick=()=>openTrip('paused')
 $('leaveTrip').onclick=()=>change(returnTo)
 function start(){begin();prepareStart()}
 function prepareStart(){
  const key=[track.id,track.variant,config.nitro,config.reverse,config.car,config.mode,track.weather,track.time,
   config.open?config.traffic:0,...(bots.length?[config.rivals,config.skill,config.equal]:[]),config.laps]
  baseKey=seriesPrefix+(track.farol?'farol/'+config.car:key.join('/'))+(c.setup?'/t1/'+c.setup.signature:'')
  race.record=profile.results[baseKey]||0
  if(config.mode===4)loadGhost(profile.ghosts[baseKey]||[],profile.splits[baseKey]?.gates)
  game.snap(true);change('drive')
 }
 $('launch').onclick=()=>{
  stage=-1;test=false
  Object.assign(config,{mode:val('mode'),nitro:!val('nitro'),equal:!val('equal'),car:val('pick'),seed:Math.floor(Math.random()*1e6),laps:val('mode')===1?1:val('laps')+1,
   rivals:counts[val('opponents')],open:val('density')>0,traffic:val('density'),skill:val('skill'),reverse:!!val('direction')})
  if(config.mode===6){
   profile.cup??={round:0,points:{},nitro:config.nitro,equal:config.equal,seed:config.seed,car:config.car,skill:config.skill,rivals:config.rivals,laps:config.laps}
   config.seed=profile.cup.seed
  }
  profile.car=config.car
  if(config.mode===0)profile.density=config.traffic
  profile.map=val('map');profile.time=val('hourSelect');profile.weather=val('weather')
  mapChange(profile.map,profile.weather,profile.time,val('variant'));store()
  if(config.mode)start()
  else{if(track.id===3)c.v=0;game.snap(true);change('drive')}
 }
 $('home').onclick=$('lobbyResult').onclick=home
 $('farol').onclick=$('tryFarol').onclick=()=>launchStage(0)
 $('skip').onclick=()=>$('invitation').hidden=true
 $('again').onclick=()=>start()
 $('backOrla').onclick=$('play').onclick=()=>{
  stage=-1;test=false
  config.car=profile.car;config.nitro=true;config.traffic=profile.density
  $('invitation').hidden=false
  enterOrla();game.snap(true);change('drive')
 }
 $('free').onclick=()=>{if(track.farol){$('play').click();return}stage=-1;free();change('drive')}
 $('race').onclick=$('restart').onclick=()=>race.active?start():(pristine=1,showSetup(1))
 $('replay').onclick=()=>{
  if(config.mode===6)return
  start()
 }
 $('nextRound').onclick=()=>{
  if(config.mode!==6||!profile.cup){showSetup(1);pristine=0;return}
  const n=profile.cup.round,[v,hour,sky]=series[n]
  config.reverse=n===1;mapChange(tracks[n],sky,hour,v);start()
 }
 function results(){
  const drift=config.mode===5,rank=race.position,cup=config.mode===6?profile.cup:null
  const record=track.farol?player.finish:drift?Math.round(race.score):race.best
  const improved=!race.record||(drift?record>race.record:record<race.record)
  if(improved){profile.results[baseKey]=record;if(config.mode===4)profile.ghosts[baseKey]=bestRun}
  if(rank===1&&bots.length)profile.wins++
  if(cup){
   const points=[25,18,15,12,10,8,6,4,2,1]
   standings.forEach((p,i)=>cup.points[p.name]=(cup.points[p.name]||0)+(p.abandoned?0:points[i]??0))
   cup.round++
  }
  const final=cup&&cup.round>=3
  const table=cup?Object.keys(cup.points).sort((a,b)=>cup.points[b]-cup.points[a]):[]
  if(final){
   if(table[0]==='Você')profile.titles++
   profile.cup=null
  }
  $('winner').textContent=final?(table[0]==='Você'?'Campeão!':'Fim do campeonato'):drift?Math.round(race.score)+' pontos':bots.length?rank+'º lugar':'Prova completa'
  $('summary').textContent=fmt(race.time)+'  ·  Melhor volta '+fmt(race.best)+'  ·  '+Math.round(race.peak)+' km/h'+(sectors.times.length?'\nSetores  ·  '+sectors.times.map(fmt).join('   '):'')+(bots.length?'\nVolta mais rápida · '+race.fastName+'  '+fmt(race.fastest):'')+(improved?'\nNovo recorde!':'')+(cup?'\nGeral  ·  '+table.map(name=>name+' '+cup.points[name]).join('   '):'')
  $('ranking').innerHTML=standings.map((p,i)=>{
   const remaining=Math.max(1,Math.round(race.total-p.progress))
   const status=p.abandoned?'Abandonou':p.finish?fmt(p.finish):remaining+' m restantes'
   const name=p===player?'<b>Você</b>':p.name
   const car=cars[p.car.id].name+(p===player?'':' · '+traits[p.trait])
   return '<div><span>'+(i+1)+'º  '+name+'<br><small>'+car+'</small></span><span>'+status+'</span></div>'
  }).join('')
  const trial=track.farol
  $('backOrla').hidden=!trial
  $('again').hidden=$('afterStage').hidden=$('objective').hidden=stage<0
  $('nextRound').hidden=stage>=0
  if(stage>=0){
   const s=stages[stage]
   const success=mastered(s.id,rank,player.stops,c.hit,player.finish,race.last)
   if(success)profile.completed[s.id]=true
   const next=stages.slice(stage+1).find(t=>!profile.completed[t.id])||stages.find(t=>!profile.completed[t.id])
   $('objective').textContent=(success?'✓ Desafio completo':'Meta pendente')+' · '+s.goal
   $('progression').textContent=next===s?'Rota Solar':next?'Próxima · '+next.name:'Rota Solar ✓'
   $('progression').onclick=()=>next&&next!==s?launchStage(stages.indexOf(next)):openTrip('result')
  }
  if(trial){
   const old=profile.splits[baseKey]
   const delta=(t:number)=>'  '+(t<0?'−':'+')+Math.abs(t).toFixed(2)+' s'
   $('winner').textContent='Volta do Farol'
   $('summary').textContent=fmt(record)+(improved?'  ·  Nova marca!':'')+
    (race.record?'\nAnterior  '+fmt(race.record)+delta(record-race.record):'\nSeu fantasma está pronto para a próxima tentativa.')
   $('ranking').replaceChildren(...sectors.times.map((t,i)=>{
    const row=document.createElement('div'),value=document.createElement('span')
    row.textContent='Setor '+(i+1)
    value.textContent=fmt(t)+(old?delta(t-old.times[i]):'')
    if(old)value.style.color=t<old.times[i]?'#74ffce':'#ffc785'
    row.append(value)
    return row
   }))
   if(old){
    const loss=sectors.times.map((t,i)=>t-old.times[i])
    const tips=['Freie em linha reta antes da primeira curva.','Alivie o acelerador antes dos esses.','Endireite o volante antes de acelerar rumo ao farol.']
    $('objective').textContent=tips[loss.indexOf(Math.max(...loss))]
   }
   if(improved)profile.splits[baseKey]={times:sectors.times.slice(),gates:player.times.slice()}
  }
  $('nextRound').textContent=cup&&!final?'Próxima etapa':'Outra corrida'
  $('replay').hidden=!!cup||stage>=0
  store();change('result')
 }
 // Na garagem, o carro do perfil só muda depois de confirmar.
 function exhibit(i:number){
  config.car=(i+cars.length)%cars.length
  const k=config.car,s=installed[k].spec
  $('model').textContent=s.name
  $('spec').textContent=s.type+' · '+s.drive+' · '+s.m+' kg'
  $('bars').innerHTML=[[Math.round(s.hp)+' cv',s.hp/1120],[Math.round(s.top)+' km/h',s.top/400],['Aderência',s.grip/1.34]].map(([name,f])=>'<div style="--bar:'+Math.min(100,Math.round(+f*100))+'%">'+name+'</div>').join('')
  ;($('color') as HTMLInputElement).value=optics.paint[k]
  set('finish',optics.finish[k]);set('rims',optics.rims[k])
 }
 $('swap').onclick=()=>{garageStage=stage;openGarage()}
 $('quickGarage').onclick=()=>{garageStage=-1;openGarage()}
 $('garageBtn').onclick=()=>{garageStage=-1;openGarage()}
 function service(){
  if(!foot()||walking.room!==3||!track.orla||track.farol||race.active||race.done||serviceDraft)return
  config.car=c.id
  serviceDraft=workshop(c.id,optics,closeService)
  garageStage=-1;openGarage();$('packages').focus({preventScroll:true})
 }
 function closeService(apply:boolean){
  if(!serviceDraft)return
  serviceDraft(apply)
  c.setup=effective(c.id)
  serviceDraft=undefined;optics.garage=optics.interior=false;optics.vertical=0
  change('drive');game.snap(true);if(apply)store()
 }
 function openGarage(){
  for(const id of ['tryCar','prevCar','nextCar','compareCar'])$(id).hidden=!!serviceDraft
  if(race.active||race.done||!track.orla)enterOrla()
  $('choose').textContent=serviceDraft?'Aplicar no carro':garageStage>=0?'Selecionar e repetir':'Selecionar carro'
  optics.garage=true;optics.angle=.78;optics.zoom=innerWidth/innerHeight<1?1:innerWidth<920?1.32:1.16;optics.interior=false;$('inside').textContent='Interior';exhibit(serviceDraft?config.car:profile.car);change('garage')}
 $('leaveGarage').onclick=()=>serviceDraft?closeService(false):home()
 $('prevCar').onclick=()=>exhibit(config.car-1);$('nextCar').onclick=()=>exhibit(config.car+1)
 $('choose').onclick=()=>{
  if(serviceDraft){closeService(true);return}
  profile.car=config.car
  if(garageStage<0){home();return}
  optics.garage=optics.interior=false;optics.vertical=0
  store();launchStage(garageStage)
 }
 $('tryCar').onclick=()=>{test=true;optics.garage=false;optics.interior=false;optics.vertical=0;stage=-1;enterOrla();game.snap(true);change('drive')}
 $('inside').onclick=()=>{optics.interior=!optics.interior;$('inside').textContent=optics.interior?'Exterior':'Interior'}
 $('closer').onclick=()=>optics.zoom=Math.max(.62,optics.zoom-.12)
 $('farther').onclick=()=>optics.zoom=Math.min(1.42,optics.zoom+.12)
 $('color').oninput=()=>optics.paint[config.car]=($('color') as HTMLInputElement).value
 sel('finish').onchange=()=>optics.finish[config.car]=val('finish')
 sel('rims').onchange=()=>optics.rims[config.car]=val('rims')
 $('compareCar').onclick=()=>{
  $('specs').innerHTML=installed.map(({spec:s})=>'<div><b>'+s.name+'</b><small>'+s.hp+' cv · '+s.m+' kg · '+Math.round(s.top)+' km/h · '+s.drive+'</small></div>').join('')
  change('chart')
 }
 $('dismiss').onclick=()=>change('garage')
 function challenge(){
  if(stage<0)return ''
  const s=stages[stage]
  return s.name+'  /  '+s.goal
 }
 return {results,home,service,challenge,test:()=>test}
}
